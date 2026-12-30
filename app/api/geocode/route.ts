import { findLocations } from "../../../lib/geocode.ts";
import { problem, serviceProblem } from "../../../lib/http.ts";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return problem("where", 400);
  try {
    return Response.json({ locations: await findLocations(q) });
  } catch (error) {
    return serviceProblem(error);
  }
}
