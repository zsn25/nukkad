import { findLocations, type Location } from "../../../lib/geocode.ts";
import { problem, serviceProblem } from "../../../lib/http.ts";
import { parseRequest } from "../../../lib/intent.ts";
import { findWithDetail, RADII } from "../../../lib/places.ts";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const intent = parseRequest(params.get("q") ?? "");
  if (intent.kind === "empty") return problem("need", 400);

  // Number(null) is 0, a real point in the sea, so check that the values were sent.
  const lat = params.has("lat") ? Number(params.get("lat")) : NaN;
  const lon = params.has("lon") ? Number(params.get("lon")) : NaN;
  let location: Location | null =
    Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon, label: "" } : null;

  try {
    let movedTo: Location | null = null;
    if (intent.place) {
      movedTo = (await findLocations(intent.place))[0] ?? null;
      if (!movedTo) return problem("place", 404);
      location = movedTo;
    }
    if (!location) return problem("where", 400);

    const { category, ...result } = await findWithDetail(intent, location.lat, location.lon, RADII.find((r) => r === Number(params.get("radius"))));
    return Response.json({
      ...result,
      understoodAs: category ? category.label : `Names containing “${intent.text}”`,
      searchText: intent.text,
      showAll: category?.base?.words[0] ?? null,
      movedTo,
      askedPlace: intent.place,
    });
  } catch (error) {
    return serviceProblem(error);
  }
}
