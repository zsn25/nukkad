import { cached, fetchJson } from "./http.ts";
import { compass, distanceMetres, type Point } from "./places.ts";

export type By = "foot" | "car";
export type Turn = "left" | "right" | "straight" | "back" | "arrive";
export type Step = { text: string; turn: Turn; metres: number; at: [number, number] };
export type Route = { metres: number; seconds: number; line: [number, number][]; steps: Step[]; short: number };

type OsrmStep = {
  distance: number;
  name: string;
  maneuver: { type: string; modifier?: string; exit?: number; bearing_after: number; location: [number, number] };
};
export type OsrmAnswer = {
  routes: { distance: number; duration: number; geometry: { coordinates: [number, number][] }; legs: { steps: OsrmStep[] }[] }[];
  waypoints: { distance: number }[];
};

const FARTHEST = 200_000; // metres

export const tooFar = (from: Point, to: Point) => distanceMetres(from.lat, from.lon, to.lat, to.lon) > FARTHEST;

function turnOf({ type, modifier = "straight" }: OsrmStep["maneuver"]): Turn {
  if (type === "arrive") return "arrive";
  if (type === "depart") return "straight";
  if (modifier === "uturn") return "back";
  return modifier.includes("left") ? "left" : modifier.includes("right") ? "right" : "straight";
}

function say(step: OsrmStep): string {
  const { type, modifier = "straight", exit, bearing_after } = step.maneuver;
  const side = modifier.includes("left") ? "left" : modifier.includes("right") ? "right" : "";
  const onto = step.name && ` onto ${step.name}`;
  if (type === "arrive") return side ? `You have arrived. It is on your ${side}` : "You have arrived";
  if (type === "depart") return `Head ${compass(bearing_after)}${step.name && ` on ${step.name}`}`;
  if (type === "roundabout" || type === "rotary") return `At the roundabout, take exit ${exit ?? 1}${onto}`;
  if (modifier === "uturn") return `Make a U-turn${onto}`;
  if (!side) return `Go straight${step.name && ` on ${step.name}`}`;
  if (type === "fork" || type === "merge" || type.includes("ramp") || modifier.startsWith("slight")) return `Keep ${side}${onto}`;
  return `Turn ${modifier.startsWith("sharp") ? "sharp " : ""}${side}${onto}`;
}

/** Turns the route service's answer into plain instructions. */
export function readRoute(answer: OsrmAnswer): Route {
  const [best] = answer.routes;
  const steps: Step[] = [];
  let road = "";
  for (const s of best.legs.flatMap((l) => l.steps)) {
    const turn = turnOf(s.maneuver);
    const last = steps.at(-1);
    // "Go straight" on the same road is not something to do, so add it to the step before.
    if (last && turn === "straight" && !s.maneuver.type.startsWith("ro") && (!s.name || s.name === road)) last.metres += s.distance;
    // Leaving a roundabout is already part of "take exit 2".
    else if (last && s.maneuver.type.startsWith("exit ro")) last.metres += s.distance;
    else steps.push({ text: say(s), turn, metres: s.distance, at: [s.maneuver.location[1], s.maneuver.location[0]] });
    road = s.name || road;
  }
  return {
    metres: best.distance,
    seconds: best.duration,
    line: best.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
    steps,
    short: Math.round(answer.waypoints.at(-1)?.distance ?? 0), // how far from the place the mapped path stops
  };
}

/** A real route along streets, from the free OSRM service run by the German OpenStreetMap association. */
export async function findRoute(from: Point, to: Point, by: By): Promise<Route> {
  const at = (p: Point) => `${p.lon.toFixed(5)},${p.lat.toFixed(5)}`;
  const path = `${at(from)};${at(to)}`;
  const { value } = await cached(`route:${by}:${path}`, 60 * 60 * 1000, async () =>
    readRoute(await fetchJson<OsrmAnswer>(`https://routing.openstreetmap.de/routed-${by}/route/v1/driving/${path}?overview=full&geometries=geojson&steps=true`)));
  return value;
}

/** Google Maps with live navigation. No start is sent, so it begins from where the person really is. */
export function googleLink(to: Point, by: By): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${to.lat},${to.lon}&travelmode=${by === "foot" ? "walking" : "driving"}&dir_action=navigate`;
}

/** "7 min", "1 h 5 min". */
export function howLong(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  const h = Math.floor(minutes / 60);
  return h ? `${h} h${minutes % 60 ? ` ${minutes % 60} min` : ""}` : `${minutes} min`;
}
