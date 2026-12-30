import { cached, fetchJson } from "./http.ts";
import { distanceMetres, type Point } from "./places.ts";

/** A photo of the place itself, from Wikimedia Commons, with the credit its licence asks for. */
export type Photo = { url: string; by: string; license: string; page: string };

const NEAR = 500; // metres. A record farther away is about something else, such as a bank's head office
const DAY = 24 * 60 * 60 * 1000;
const WAIT = 4000; // photos are an extra, so never hold up the results for long

export type Records = { entities?: Record<string, { claims?: Record<string, { mainsnak: { datavalue?: { value: unknown } } }[]> }> };

/** The photo's file name, only if the public record is about a place at this very spot. */
export function photoFile(records: Records, id: string, at: Point): string | null {
  const claims = records.entities?.[id]?.claims;
  const value = (key: string) => claims?.[key]?.[0]?.mainsnak.datavalue?.value;
  const file = value("P18");
  const spot = value("P625") as { latitude: number; longitude: number } | undefined;
  return typeof file === "string" && spot && distanceMetres(at.lat, at.lon, spot.latitude, spot.longitude) <= NEAR ? file : null;
}

type FileInfo = { title: string; imageinfo?: { thumburl?: string; descriptionurl: string; extmetadata?: Record<string, { value: string }> }[] };
const plain = (html = "") => html.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim().slice(0, 60);

/** Real photos for the places that have a Wikidata record. Returns place id -> photo. */
export async function findPhotos(places: (Point & { id: string; wikidata: string })[]): Promise<Map<string, Photo>> {
  const found = new Map<string, Photo>();
  const known = places.filter((p) => /^Q\d+$/.test(p.wikidata)).slice(0, 50);
  if (!known.length) return found;
  const ids = [...new Set(known.map((p) => p.wikidata))].sort().join("|");
  try {
    const { value: records } = await cached(`records:${ids}`, DAY, () =>
      fetchJson<Records>(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids=${encodeURIComponent(ids)}`, {}, WAIT));
    const files = known.flatMap((p) => { const file = photoFile(records, p.wikidata, p); return file ? [{ id: p.id, title: `File:${file}` }] : []; });
    if (!files.length) return found;
    const titles = [...new Set(files.map((f) => f.title))].sort().join("|");
    const { value: info } = await cached(`files:${titles}`, DAY, () =>
      fetchJson<{ query: { pages: Record<string, FileInfo> } }>(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiextmetadatafilter=Artist|LicenseShortName&iiurlwidth=960&titles=${encodeURIComponent(titles)}`, {}, WAIT));
    const pages = Object.values(info.query.pages);
    for (const { id, title } of files) {
      const image = pages.find((p) => p.title === title.replace(/_/g, " "))?.imageinfo?.[0];
      const license = plain(image?.extmetadata?.LicenseShortName?.value);
      if (image?.thumburl && license) found.set(id, { url: image.thumburl.split("?")[0], by: plain(image.extmetadata?.Artist?.value).replace(/^No machine-readable author provided\. (\S+).*/, "$1") || "an unnamed photographer", license, page: image.descriptionurl });
    }
  } catch { /* the places are still useful without photos */ }
  return found;
}
