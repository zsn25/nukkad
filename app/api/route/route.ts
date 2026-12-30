import { problem, serviceProblem } from "../../../lib/http.ts";
import type { Point } from "../../../lib/places.ts";
import { findRoute, tooFar } from "../../../lib/route.ts";

/** Reads "17.36,78.47". */
function point(text: string | null): Point | null {
  const [lat, lon, ...rest] = (text || "x").split(",").map((n) => (n.trim() ? Number(n) : NaN));
  return !rest.length && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const from = point(params.get("from"));
  const to = point(params.get("to"));
  if (!from || !to || tooFar(from, to)) return problem("where", 400);
  try {
    return Response.json(await findRoute(from, to, params.get("by") === "car" ? "car" : "foot"));
  } catch (error) {
    return serviceProblem(error);
  }
}
