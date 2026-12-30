import { isHindi, cityInEnglish } from "./hindi.ts";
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

/** "Cochin" is a village in Canada and also the city of Kochi. If the first match is a village, a city goes before it. */
export function citiesFirst(features: PhotonResult["features"]): PhotonResult["features"] {
  const isCity = (f: (typeof features)[number]) => f.properties.osm_value === "city";
  if (!/^(village|hamlet|isolated_dwelling|locality)$/.test(features[0]?.properties.osm_value ?? "")) return features;
  return [...features.filter(isCity), ...features.filter((f) => !isCity(f))];
}

/** Turn a typed place into up to 5 possible locations. The user can switch between them. */
export async function findLocations(query: string): Promise<Location[]> {
  // The map still lists this city under its older name; "Gurugram" finds a village 250 km away.
  const q = cityInEnglish(query.trim().slice(0, 120)).replace(/gurugram/i, "Gurgaon");
  const { value } = await cached(`geo:${q.toLowerCase()}`, DAY, async () => {
    const photon = async () => {
      const data = await fetchJson<PhotonResult>(`https://photon.komoot.io/api/?limit=5&lang=en&q=${encodeURIComponent(q)}`);
      return citiesFirst(data.features).map((f) => ({
        lat: f.geometry.coordinates[1],
        lon: f.geometry.coordinates[0],
        label: photonLabel(f.properties),
      }));
    };
    const nominatim = async () => {
      const rows = await fetchJson<NominatimResult>(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=en&q=${encodeURIComponent(q)}`,
      );
      return rows.map((r) => ({ lat: Number(r.lat), lon: Number(r.lon), label: r.display_name }));
    };
    // Photon reads Hindi letters badly: for "पुणे" it finds a village in Nepal. So it never gets them.
    if (isHindi(q)) return nominatim();
    try {
      const found = await photon();
      if (found.length) return found;
    } catch {
      // fall through to the backup service
    }
    return nominatim();
  });
  return value;
}
