import { cached, fetchJson, HttpError } from "./http.ts";
import type { Category, Intent, Tag } from "./intent.ts";
import { findPhotos, type Photo } from "./photos.ts";

export type Place = {
  id: string;
  name: string;
  type: string;
  lat: number;
  lon: number;
  distance: number; // metres
  address: string | null;
  phone: string | null;
  hours: string | null;
  website: string | null;
  osmUrl: string;
  wikidata?: string; // the place's public record, if it has one
  photo?: Photo; // a real photo of this very place
};
export type Point = { lat: number; lon: number };
export type PlacesResult = { places: Place[]; radius: number; source: string; stale: boolean };
type Raw = { osmType: string; osmId: number; lat: number; lon: number; tags: Record<string, string> };

export const RADII = [1000, 2000, 5000, 10000]; // the distances people can choose
const WIDEN = [2000, 5000, 10000]; // if they don't choose, widen the search until we find enough
const ENOUGH = 5;
const LIMIT = 500; // the most places we ask Overpass for at once
const TEN_MINUTES = 10 * 60 * 1000;
const BUSINESS_KEYS = ["shop", "amenity", "craft", "healthcare", "office", "leisure", "tourism"];

/** Straight-line distance in metres between two points (haversine formula). */
export function distanceMetres(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const h =
    Math.sin(rad(bLat - aLat) / 2) ** 2 +
    Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(rad(bLon - aLon) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];

/** Degrees clockwise from north, as a word. */
export const compass = (degrees: number) => COMPASS[((Math.round(degrees / 45) % 8) + 8) % 8];

/** Such as "About 3 min walk, east". Streets bend, so a walk is taken as 1.3 times the straight line, at 75 m a minute. */
export function wayTo(from: Point, to: Point): string {
  const metres = distanceMetres(from.lat, from.lon, to.lat, to.lon);
  const east = (to.lon - from.lon) * Math.cos((from.lat * Math.PI) / 180);
  const way = compass((Math.atan2(east, to.lat - from.lat) * 180) / Math.PI);
  return metres > 3000 ? `Towards the ${way}` : `About ${Math.max(1, Math.round((metres * 1.3) / 75))} min walk, ${way}`;
}

const SAME_SPOT = 40; // metres

/**
 * Volunteers sometimes map one place twice, as a building and as a point. Keep the first, and fill its gaps from the second.
 * An unnamed place right beside a named one of the same type is taken to be the same place.
 */
export function withoutRepeats(places: Place[]): Place[] {
  const plain = (p: Place) => p.name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "");
  const unnamed = (p: Place) => p.name.startsWith("Unnamed");
  const close = (a: Place, b: Place) => distanceMetres(a.lat, a.lon, b.lat, b.lon) <= SAME_SPOT;
  const kept: Place[] = [];
  for (const p of places) {
    if (unnamed(p)) {
      if (!places.some((o) => !unnamed(o) && o.type === p.type && close(o, p))) kept.push(p);
      continue;
    }
    const i = kept.findIndex((k) => plain(k) === plain(p) && close(k, p));
    if (i < 0) kept.push(p);
    else kept[i] = { ...kept[i], address: kept[i].address ?? p.address, phone: kept[i].phone ?? p.phone, hours: kept[i].hours ?? p.hours, website: kept[i].website ?? p.website, wikidata: kept[i].wikidata ?? p.wikidata };
  }
  return kept;
}

const SAYS = ["name", "cuisine", "healthcare:speciality"];

/** Is this place really what was asked for? The backup service leaves out some details, so then the name has to say it. */
export function fits(category: Category, t: Record<string, string>): boolean {
  const { id, only, match, words, also, says, not, base } = category;
  if (base && !fits(base, t)) return false;
  if (also?.some(([k, v]) => t[k] === v)) return true;
  if (id === "pharmacy") return sellsMedicine(t);
  if (not && new RegExp(not, "i").test(t.name ?? "")) return false;
  if (match || says) return whatSays(category).some(([k, v]) => new RegExp(v, "i").test(t[k] ?? ""));
  if (only) return t[only[0]] ? t[only[0]] === only[1] : words.some((w) => (t.name ?? "").toLowerCase().includes(w));
  return true;
}
/** The tags that can say it, each with the pattern to look for. */
const whatSays = ({ match, says = [] }: Category): Tag[] => [...(match ? SAYS.map((k): Tag => [k, match]) : []), ...says];

/** Overpass has its own query language. User text is escaped so it can't change the query. */
export function overpassQuery(intent: Intent, lat: number, lon: number, radius: number): string {
  const around = `(around:${radius},${lat},${lon})`;
  let body: string;
  if (intent.kind === "category") {
    const { tags, only, match, says, also = [] } = intent.category;
    const extra = only ? [`["${only[0]}"="${only[1]}"]`] : match || says ? whatSays(intent.category).map(([k, v]) => `["${k}"~"${v}",i]`) : [""];
    body = tags.flatMap(([k, v]) => extra.map((e) => `nwr["${k}"="${v}"]${e}${around};`)).concat(also.map(([k, v]) => `nwr["${k}"="${v}"]${around};`)).join("");
  } else {
    const safe = intent.text.replace(/[^\p{L}\p{M}\p{N} ]/gu, ".").replace(/(?<=\p{L})s( |$)/gu, ".?s$1"); // "dominos" also finds "Domino's"
    body = `nwr["name"~"${safe}",i]${around};`;
  }
  return `[out:json][timeout:8];(${body});out center tags ${LIMIT};`;
}

/**
 * Overpass does not sort by distance, so a full answer may be missing the nearest places.
 * If that happens, look in a smaller circle: everything in it is nearer than what we leave out.
 */
export async function nearestFirst<T>(load: (radius: number) => Promise<T[]>, radius: number): Promise<T[]> {
  const found = await load(radius);
  return found.length < LIMIT || radius < 300 ? found : nearestFirst(load, Math.round(radius * 0.4));
}

const fromOverpass = (intent: Intent, lat: number, lon: number, radius: number) => nearestFirst((r) => askOverpass(intent, lat, lon, r), radius);

async function askOverpass(intent: Intent, lat: number, lon: number, radius: number): Promise<Raw[]> {
  type Element = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };
  const data = await fetchJson<{ elements: Element[]; remark?: string }>(
    "https://overpass-api.de/api/interpreter",
    { method: "POST", body: new URLSearchParams({ data: overpassQuery(intent, lat, lon, radius) }) },
    9_000, // it usually answers in 1 to 3 seconds; after this the backup is quicker
  );
  // Overpass can time out yet still answer 200; the reason is in "remark".
  if (data.remark?.includes("error")) throw new Error(data.remark);
  return data.elements.flatMap((e) => {
    const point = e.center ?? (e.lat !== undefined ? { lat: e.lat, lon: e.lon! } : null);
    return point ? [{ osmType: e.type, osmId: e.id, ...point, tags: e.tags ?? {} }] : [];
  });
}

/** A square around a point, as west,south,east,north. */
function boxAround(lat: number, lon: number, metres: number): string {
  const up = metres / 111_320;
  const across = up / Math.max(0.01, Math.cos((lat * Math.PI) / 180));
  return [lon - across, lat - up, lon + across, lat + up].map((n) => n.toFixed(5)).join(",");
}

/** Backup: a different service using the same map data. It has fewer details (no phone or hours). */
async function fromPhoton(intent: Intent, lat: number, lon: number, radius: number): Promise<Raw[]> {
  type Feature = { properties: Record<string, string> & { osm_id: number }; geometry: { coordinates: [number, number] } };
  const filter = (tags: Tag[]) => tags.map(([k, v]) => `&osm_tag=${k}:${v}`).join("");
  const nearest = (tags: Tag[]) => `https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}&radius=${radius / 1000}&limit=50${filter(tags)}`;
  const named = (words: string, tags: Tag[]) =>
    `https://photon.komoot.io/api/?q=${encodeURIComponent(words)}${filter(tags)}&lat=${lat}&lon=${lon}&bbox=${boxAround(lat, lon, radius)}&limit=50`;
  const { tags, match, also } = intent.kind === "category" ? intent.category : {};
  // A dish or a speciality is searched by its word, such as "biryani": the nearest 50 restaurants may not serve it.
  const urls = !tags ? [named(intent.text, [])] : match ? [named(match.split("|")[0], tags), ...(also ? [nearest(also)] : [])] : [nearest(tags)];
  const answers = await Promise.all(urls.map((url) => fetchJson<{ features: Feature[] }>(url)));
  const data = { features: [...new Map(answers.flatMap((a) => a.features).map((f) => [`${f.properties.osm_type}${f.properties.osm_id}`, f])).values()] };
  const types: Record<string, string> = { N: "node", W: "way", R: "relation" };
  return data.features.map(({ properties: p, geometry }) => ({
    osmType: types[p.osm_type],
    osmId: p.osm_id,
    lat: geometry.coordinates[1],
    lon: geometry.coordinates[0],
    tags: {
      [p.osm_key]: p.osm_value,
      ...(p.name && { name: p.name }),
      ...(p.street && { "addr:street": p.street }),
      ...(p.district && { "addr:suburb": p.district }),
      ...(p.city && { "addr:city": p.city }),
    },
  }));
}

function safeUrl(url: string | undefined): string | null {
  if (!url) return null;
  const full = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  return URL.canParse(full) ? full : null;
}

/** Opens Google Maps searching for this name around this spot, where hours are often listed. */
export function hoursLink(p: Pick<Place, "name" | "lat" | "lon">): string {
  return `https://www.google.com/maps/search/${encodeURIComponent(p.name)}/@${p.lat},${p.lon},17z`;
}

/** Volunteers write addresses in several ways; use whichever parts exist. */
export function addressOf(t: Record<string, string>): string | null {
  const area = t["addr:street"] ?? t["addr:place"] ?? t["addr:hamlet"];
  const parts = [area && t["addr:housename"], area && t["addr:housenumber"], area, t["addr:suburb"], t["addr:city"]].filter(Boolean);
  return parts.length && (area || t["addr:suburb"]) ? parts.join(", ") : (t["addr:full"] ?? (parts.join(", ") || null));
}

/** Indian medical shops are often mapped as "medical supply", but so are places that sell no medicine. */
export function sellsMedicine(t: Record<string, string>): boolean {
  return t.shop !== "medical_supply" || t.amenity === "pharmacy" || /medic|pharma|chemist|drug/i.test(t["name:en"] ?? t.name ?? "");
}

function toPlace(raw: Raw, lat: number, lon: number): Place | null {
  const t = raw.tags;
  // Tracks and roads use these two tags as well, so only take stations and stops.
  const stop = /^(station|halt)$/.test(t.railway ?? "") ? "railway" : t.highway === "bus_stop" ? "highway" : undefined;
  const key = stop ?? BUSINESS_KEYS.find((k) => t[k]);
  if (!key) return null; // a road or area, not a business
  const type = t[key].replace(/_/g, " ");
  return {
    id: `${raw.osmType}/${raw.osmId}`,
    name: t["name:en"] ?? t.name ?? t.brand ?? (key === "shop" ? `Unnamed shop (${type})` : `Unnamed ${type}`),
    type,
    lat: raw.lat,
    lon: raw.lon,
    distance: Math.round(distanceMetres(lat, lon, raw.lat, raw.lon)),
    address: addressOf(t),
    phone: t.phone ?? t["contact:phone"] ?? t["contact:mobile"] ?? t.mobile ?? null,
    hours: t.opening_hours ?? null,
    website: safeUrl(t.website ?? t["contact:website"]),
    osmUrl: `https://www.openstreetmap.org/${raw.osmType}/${raw.osmId}`,
    ...(t.wikidata && { wikidata: t.wikidata }),
  };
}

const TWO_MINUTES = 2 * 60 * 1000;
let mainDownUntil = 0; // after the main server fails, go straight to the backup for a while, so people don't wait each time

export async function findPlaces(intent: Intent, latIn: number, lonIn: number, chosen?: number): Promise<PlacesResult> {
  // About 10 m precision, so tiny GPS movements reuse saved results.
  const lat = Number(latIn.toFixed(4));
  const lon = Number(lonIn.toFixed(4));
  const what = intent.kind === "category" ? intent.category.id : `name:${intent.text}`;

  const { value, stale } = await cached(`places:${what}:${lat}:${lon}:${chosen ?? "auto"}`, TEN_MINUTES, async () => {
    const BACKUP = "OpenStreetMap (Photon backup, fewer details)";
    let load = Date.now() < mainDownUntil ? fromPhoton : fromOverpass;
    let source = load === fromPhoton ? BACKUP : "OpenStreetMap (Overpass)";
    let places: Place[] = [];
    // Few places are listed as vegan or 24-hour, so look further at once.
    const steps = chosen ? [chosen] : intent.kind === "category" && intent.category.base ? WIDEN.slice(1) : WIDEN;
    let radius = steps[0];
    let limited: unknown = null; // set if the main server said "too many requests"
    for (radius of steps) {
      let raw: Raw[];
      try {
        raw = await load(intent, lat, lon, radius);
      } catch (error) {
        if (load === fromPhoton) throw limited ?? error;
        if (error instanceof HttpError && error.status === 429) limited = error;
        load = fromPhoton; // main server failed: use the backup from now on
        source = BACKUP;
        mainDownUntil = Date.now() + TWO_MINUTES;
        raw = await load(intent, lat, lon, radius).catch((e) => { throw limited ?? e; });
      }
      places = withoutRepeats(raw
        .filter((r) => intent.kind !== "category" || fits(intent.category, r.tags))
        .map((r) => toPlace(r, lat, lon))
        .filter((p): p is Place => p !== null && p.distance <= radius)
        .sort((a, b) => a.distance - b.distance))
        .slice(0, 60);
      if (places.length >= ENOUGH) break;
    }
    return { places, radius, source };
  });
  // Asked separately, so if the photo service is slow today the places are saved and photos are tried again next time.
  const photos = await findPhotos(value.places.flatMap((p) => (p.wikidata ? [{ ...p, wikidata: p.wikidata }] : [])));
  return { ...value, places: value.places.map((p) => (photos.has(p.id) ? { ...p, photo: photos.get(p.id) } : p)), stale };
}

/**
 * If the map lists nobody as "vegan" here, show every restaurant rather than an empty page. `note` always says which list this is.
 */
export async function findWithDetail(intent: Intent, lat: number, lon: number, chosen?: number): Promise<PlacesResult & { category: Category | null; note: string | null }> {
  const found = await findPlaces(intent, lat, lon, chosen);
  if (intent.kind !== "category") return { ...found, category: null, note: null };
  const { category, unchecked } = intent;
  const { base, detail } = category;
  if (base && !found.places.length) {
    return { ...(await findPlaces({ ...intent, category: base }, lat, lon, chosen)), category: base, note: `Showing all ${plainLabel(base)}; we found none here marked “${detail}”. Ask before you go.` };
  }
  const notes = [
    ...(base ? [`Only places the map marks as “${detail}”. Others may be too.`] : []),
    ...(unchecked ? [`Showing all ${plainLabel(category)}; we couldn't check for “${unchecked}”.`] : []),
  ];
  return { ...found, category, note: notes.join(" ") || null };
}
/** "Restaurants" -> "restaurants", but "ATMs" and "EV charging points" stay. */
const plainLabel = ({ label }: Category) => (/^[A-Z]{2}/.test(label) || /^(South|Chinese|Japanese|Italian)/.test(label) ? label : label[0].toLowerCase() + label.slice(1));
