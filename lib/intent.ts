// Turns a plain-language request into something OpenStreetMap understands.
// OpenStreetMap labels places with tags, e.g. a pharmacy is amenity=pharmacy.

export type Tag = [key: string, value: string];
export type Category = { id: string; label: string; words: string[]; tags: Tag[] };

export const CATEGORIES: Category[] = [
  { id: "pharmacy", label: "Pharmacies", words: ["pharmacy", "pharmacies", "chemist", "medicine", "medicines", "medical store", "drugstore"], tags: [["amenity", "pharmacy"], ["shop", "chemist"], ["shop", "medical_supply"]] },
  { id: "hospital", label: "Hospitals", words: ["hospital", "emergency room"], tags: [["amenity", "hospital"]] },
  { id: "doctor", label: "Doctors", words: ["doctor", "clinic", "physician"], tags: [["amenity", "doctors"], ["amenity", "clinic"]] },
  { id: "dentist", label: "Dentists", words: ["dentist", "dental", "tooth", "teeth", "toothache"], tags: [["amenity", "dentist"]] },
  { id: "grocery", label: "Groceries", words: ["grocery", "groceries", "supermarket", "kirana", "vegetables", "fruit", "milk"], tags: [["shop", "supermarket"], ["shop", "convenience"], ["shop", "greengrocer"], ["shop", "dairy"]] },
  { id: "restaurant", label: "Restaurants", words: ["restaurant", "food", "eat", "dinner", "lunch", "biryani", "hungry"], tags: [["amenity", "restaurant"], ["amenity", "fast_food"]] },
  { id: "cafe", label: "Cafes", words: ["cafe", "coffee", "tea", "chai"], tags: [["amenity", "cafe"]] },
  { id: "bakery", label: "Bakeries", words: ["bakery", "bakeries", "cake", "bread"], tags: [["shop", "bakery"]] },
  { id: "atm", label: "ATMs and banks", words: ["atm", "cash", "bank", "withdraw money"], tags: [["amenity", "atm"], ["amenity", "bank"]] },
  { id: "phone", label: "Phone shops and repair", words: ["phone", "mobile", "fix my phone", "phone repair", "mobile repair"], tags: [["shop", "mobile_phone"], ["craft", "electronics_repair"], ["shop", "electronics"]] },
  { id: "salon", label: "Salons", words: ["salon", "haircut", "barber", "beauty parlour", "hairdresser"], tags: [["shop", "hairdresser"], ["shop", "beauty"]] },
  { id: "laundry", label: "Laundry", words: ["laundry", "dry cleaner", "dry cleaning", "wash clothes"], tags: [["shop", "laundry"], ["shop", "dry_cleaning"]] },
  { id: "gym", label: "Gyms", words: ["gym", "fitness", "workout"], tags: [["leisure", "fitness_centre"]] },
  { id: "hotel", label: "Hotels", words: ["hotel", "hostel", "guest house", "place to stay"], tags: [["tourism", "hotel"], ["tourism", "guest_house"], ["tourism", "hostel"]] },
  { id: "fuel", label: "Fuel stations", words: ["petrol", "fuel", "diesel", "petrol pump", "gas station", "cng"], tags: [["amenity", "fuel"]] },
  { id: "car", label: "Vehicle repair", words: ["mechanic", "garage", "car repair", "bike repair", "puncture", "tyre"], tags: [["shop", "car_repair"], ["shop", "motorcycle_repair"], ["shop", "tyres"], ["shop", "motorcycle"]] },
  { id: "clothes", label: "Clothes shops", words: ["clothes", "clothing", "dress", "boutique", "shirt"], tags: [["shop", "clothes"], ["shop", "boutique"]] },
  { id: "tailor", label: "Tailors", words: ["tailor", "stitching", "alteration"], tags: [["shop", "tailor"], ["craft", "tailor"]] },
  { id: "hardware", label: "Hardware shops", words: ["hardware", "paint", "tools"], tags: [["shop", "hardware"], ["shop", "doityourself"], ["shop", "paint"]] },
  { id: "repair", label: "Plumbers and electricians", words: ["plumber", "plumbing", "electrician", "leaking tap"], tags: [["craft", "plumber"], ["craft", "electrician"], ["shop", "electrical"]] },
  { id: "books", label: "Books and stationery", words: ["book", "bookshop", "stationery", "bookstore"], tags: [["shop", "books"], ["shop", "stationery"]] },
  { id: "school", label: "Schools", words: ["school"], tags: [["amenity", "school"]] },
];

export type Intent =
  | { kind: "category"; category: Category; text: string; place: string | null }
  | { kind: "name"; text: string; place: string | null }
  | { kind: "empty"; text: ""; place: string | null };

const FILLER = new Set(
  "a an the i im me my we us need want find show get some any somewhere someone something place places shop shops store stores to for of near nearby nearest closest around here in at is are where can please best good open now looking buy".split(" "),
);

/** Whole-word match that also accepts a simple plural: "cafe" matches "cafes". */
function contains(text: string, phrase: string): boolean {
  return new RegExp(`(^| )${phrase}(s|es)?( |$)`).test(text);
}

/** Did they ask for places that are open, as in "medicine open now"? */
export const wantsOpen = (text: string) => /\bopen\b/i.test(text);

export function parseRequest(raw: string): Intent {
  let text = raw.trim().replace(/\s+/g, " ").slice(0, 120);

  // "cafes in Banjara Hills" -> look around Banjara Hills, not the current location.
  let place: string | null = null;
  const match = text.match(/^(.+?)\s+(?:in|near|around)\s+(?!(?:me|here|my|by)\b)(.{3,})$/i);
  if (match) {
    text = match[1];
    place = match[2].replace(/[?.!]+$/, "");
  }

  // Keep letters from any language (Hindi vowel signs are "marks", \p{M}).
  const clean = text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}& ]/gu, "").trim();

  // The longest matching phrase wins: "phone repair" beats "phone".
  let best: { category: Category; length: number } | null = null;
  for (const category of CATEGORIES) {
    for (const word of category.words) {
      if (contains(clean, word) && word.length > (best?.length ?? 0)) best = { category, length: word.length };
    }
  }
  if (best) return { kind: "category", category: best.category, text, place };

  // Not in our list: search business names instead, e.g. "Haldiram".
  const name = clean.split(" ").filter((w) => w && !FILLER.has(w)).join(" ");
  return name ? { kind: "name", text: name, place } : { kind: "empty", text: "", place };
}

/** The kind of business for a type on the map, such as "fast food" -> "restaurant". */
export function kindOf(type: string): string | null {
  const tag = type.replace(/ /g, "_");
  return CATEGORIES.find((c) => c.tags.some(([, value]) => value === tag))?.id ?? null;
}
