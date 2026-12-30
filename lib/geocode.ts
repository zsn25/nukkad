import { cached, fetchJson } from "./http.ts";

export type Location = { lat: number; lon: number; label: string };

type PhotonResult = {
  features: { properties: Record<string, string>; geometry: { coordinates: [number, number] } }[];
};
type NominatimResult = { lat: string; lon: string; display_name: string }[];

const DAY = 24 * 60 * 60 * 1000;

function photonLabel(p: Record<string, string>): string {
  const parts = [p.name, p.street, p.district, p.city, p.state, p.country].filter(Boolean);
  return [...new Set(parts)].join(", ");
}

/** Turn a typed place into up to 5 possible locations. The user can switch between them. */
export async function findLocations(query: string): Promise<Location[]> {
  const q = query.trim().slice(0, 120);
  const { value } = await cached(`geo:${q.toLowerCase()}`, DAY, async () => {
    try {
      const data = await fetchJson<PhotonResult>(`https://photon.komoot.io/api/?limit=5&lang=en&q=${encodeURIComponent(q)}`);
      if (data.features.length) {
        return data.features.map((f) => ({
          lat: f.geometry.coordinates[1],
          lon: f.geometry.coordinates[0],
          label: photonLabel(f.properties),
        }));
      }
    } catch {
      // fall through to the backup service
    }
    const rows = await fetchJson<NominatimResult>(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=en&q=${encodeURIComponent(q)}`,
    );
    return rows.map((r) => ({ lat: Number(r.lat), lon: Number(r.lon), label: r.display_name }));
  });
  return value;
}
