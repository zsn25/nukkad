// Turns a plain-language request into something OpenStreetMap understands.
// OpenStreetMap labels places with tags, e.g. a pharmacy is amenity=pharmacy.

import { isHindi, readHindi } from "./hindi.ts";

export type Tag = [key: string, value: string];
export type Category = {
  id: string;
  label: string;
  words: string[]; // in a phrase, a few other words may come between: "fix phone" also finds "fix my old phone"
  tags: Tag[];
  only?: Tag; // the place must also have this tag, such as religion=hindu for a temple
  match?: string; // its name, cuisine or speciality must say this; the first word is also what the backup service searches
  also?: Tag[]; // these count whatever their name is
  says?: Tag[]; // or one of these tags says it; the value is a pattern, such as diet:vegan = yes|only
  not?: string; // its name must not say this
  base?: Category; // for "vegan restaurant": all restaurants
  detail?: string; // and "vegan"
};

export const CATEGORIES: Category[] = [
  { id: "pharmacy", label: "Pharmacies", words: ["pharmacy", "pharmacies", "chemist", "medicine", "medicines", "medical store", "drugstore", "dawai", "dawa", "first aid", "bandage", "painkiller", "headache", "cough syrup"], tags: [["amenity", "pharmacy"], ["shop", "chemist"], ["shop", "medical_supply"]] },
  { id: "hospital", label: "Hospitals", words: ["hospital", "emergency room", "emergency", "accident", "ambulance", "chest pain", "broken arm", "broken leg", "nursing home"], tags: [["amenity", "hospital"]] },
  { id: "doctor", label: "Doctors", words: ["doctor", "clinic", "physician", "fever", "sick", "unwell", "not feeling well", "feel ill", "cold and cough", "stomach pain", "stomach ache", "vomiting", "injury"], tags: [["amenity", "doctors"], ["amenity", "clinic"]] },
  { id: "dentist", label: "Dentists", words: ["dentist", "dental", "tooth", "teeth", "toothache", "tooth pain", "braces"], tags: [["amenity", "dentist"]] },
  { id: "grocery", label: "Groceries", words: ["grocery", "groceries", "supermarket", "kirana", "vegetables", "fruit", "milk", "rice", "eggs", "sabzi", "snacks"], tags: [["shop", "supermarket"], ["shop", "convenience"], ["shop", "greengrocer"], ["shop", "dairy"]] },
  { id: "restaurant", label: "Restaurants", words: ["restaurant", "food", "eat", "dinner", "lunch", "breakfast", "hungry", "starving", "meal", "dhaba", "thali", "fish and chips"], tags: [["amenity", "restaurant"], ["amenity", "fast_food"]] },
  { id: "cafe", label: "Cafes", words: ["cafe", "coffee", "tea", "chai", "wifi", "place to work"], tags: [["amenity", "cafe"]] },
  { id: "bakery", label: "Bakeries", words: ["bakery", "bakeries", "cake", "birthday cake", "bread"], tags: [["shop", "bakery"]] },
  { id: "atm", label: "ATMs and banks", words: ["atm", "cash", "bank", "withdraw money", "need money", "need cash"], tags: [["amenity", "atm"], ["amenity", "bank"]] },
  { id: "phone", label: "Phone shops and repair", words: ["phone", "mobile", "fix my phone", "phone repair", "mobile repair", "fix phone", "phone broken", "broken phone", "phone screen", "cracked screen", "phone not working", "recharge", "sim card"], tags: [["shop", "mobile_phone"], ["craft", "electronics_repair"], ["shop", "electronics"]] },
  { id: "salon", label: "Salons", words: ["salon", "haircut", "barber", "beauty parlour", "hairdresser", "hair cut", "cut hair", "beauty parlor", "parlour", "shave", "beard", "facial", "manicure", "waxing"], tags: [["shop", "hairdresser"], ["shop", "beauty"]] },
  { id: "laundry", label: "Laundry", words: ["laundry", "dry cleaner", "dry cleaning", "wash clothes", "dirty clothes", "ironing"], tags: [["shop", "laundry"], ["shop", "dry_cleaning"]] },
  { id: "gym", label: "Gyms", words: ["gym", "fitness", "workout", "yoga", "exercise"], tags: [["leisure", "fitness_centre"]] },
  { id: "hotel", label: "Hotels", words: ["hotel", "hostel", "guest house", "place to stay", "somewhere to stay", "room tonight", "lodge", "oyo", "place to sleep", "somewhere to sleep"], tags: [["tourism", "hotel"], ["tourism", "guest_house"], ["tourism", "hostel"]] },
  { id: "fuel", label: "Fuel stations", words: ["petrol", "fuel", "diesel", "petrol pump", "gas station", "cng", "fuel station", "out of petrol"], tags: [["amenity", "fuel"]] },
  { id: "car", label: "Vehicle repair", words: ["mechanic", "garage", "car repair", "bike repair", "puncture", "tyre", "tire", "car broke", "car broken", "bike broke", "bike broken", "car not starting", "car service", "bike service", "scooter repair", "fix car", "fix bike", "car battery"], tags: [["shop", "car_repair"], ["shop", "motorcycle_repair"], ["shop", "tyres"], ["shop", "motorcycle"]] },
  { id: "clothes", label: "Clothes shops", words: ["clothes", "clothing", "dress", "boutique", "shirt", "saree", "kurta", "jeans", "lehenga", "suit", "uniform", "school uniform"], tags: [["shop", "clothes"], ["shop", "boutique"]] },
  { id: "tailor", label: "Tailors", words: ["tailor", "stitching", "alteration", "darzi", "stitch"], tags: [["shop", "tailor"], ["craft", "tailor"]] },
  { id: "hardware", label: "Hardware shops", words: ["hardware", "paint", "tools", "cement", "hammer", "screwdriver"], tags: [["shop", "hardware"], ["shop", "doityourself"], ["shop", "paint"]] },
  { id: "repair", label: "Plumbers and electricians", words: ["plumber", "plumbing", "electrician", "leaking tap", "tap leaking", "pipe leaking", "leaking pipe", "tap broken", "fix tap", "blocked drain", "no electricity", "power cut", "fan not working", "wiring"], tags: [["craft", "plumber"], ["craft", "electrician"], ["shop", "electrical"]] },
  { id: "books", label: "Books and stationery", words: ["book", "bookshop", "stationery", "bookstore", "notebook", "pen"], tags: [["shop", "books"], ["shop", "stationery"]] },
  { id: "school", label: "Schools", words: ["school"], tags: [["amenity", "school"]] },

  { id: "ev", label: "EV charging points", words: ["ev charging", "ev charger", "electric charging", "charging station", "charging point", "car charging", "charge car", "charge ev", "charge scooter"], tags: [["amenity", "charging_station"]] },
  { id: "parking", label: "Parking", words: ["parking", "car park", "park car", "park bike"], tags: [["amenity", "parking"], ["amenity", "motorcycle_parking"]] },
  { id: "carwash", label: "Car washes", words: ["car wash", "wash car", "bike wash"], tags: [["amenity", "car_wash"]] },
  { id: "rental", label: "Car and bike rental", words: ["car rental", "rent car", "bike rental", "rent bike", "rent scooter", "self drive"], tags: [["amenity", "car_rental"], ["shop", "car_rental"], ["amenity", "motorcycle_rental"], ["shop", "rental"]] },
  { id: "bicycle", label: "Bicycle shops", words: ["bicycle", "cycle", "cycle repair"], tags: [["shop", "bicycle"]] },
  { id: "bus", label: "Bus stops", words: ["bus", "bus stop", "bus station", "bus stand"], tags: [["highway", "bus_stop"], ["amenity", "bus_station"]] },
  { id: "metro", label: "Metro and train stations", words: ["metro", "metro station", "subway station"], tags: [["railway", "station"]] },
  { id: "train", label: "Railway stations", words: ["train", "train station", "railway", "railway station"], tags: [["railway", "station"], ["railway", "halt"]] },
  { id: "taxi", label: "Taxi stands", words: ["taxi", "taxi stand", "auto stand", "cab"], tags: [["amenity", "taxi"]] },
  { id: "police", label: "Police stations", words: ["police", "police station", "lost wallet", "lost passport", "stolen phone", "phone stolen", "theft", "robbed"], tags: [["amenity", "police"]] },
  { id: "fire", label: "Fire stations", words: ["fire station", "fire brigade"], tags: [["amenity", "fire_station"]] },
  { id: "post", label: "Post offices", words: ["post office", "speed post", "send letter", "postal"], tags: [["amenity", "post_office"]] },
  { id: "courier", label: "Couriers and post offices", words: ["courier", "send parcel", "parcel"], tags: [["office", "courier"], ["shop", "courier"], ["amenity", "post_office"]] },
  { id: "government", label: "Government offices", words: ["government office", "passport office", "municipal office", "aadhaar"], tags: [["office", "government"], ["amenity", "townhall"]] },
  { id: "toilet", label: "Toilets", words: ["toilet", "public toilet", "washroom", "restroom", "bathroom", "loo"], tags: [["amenity", "toilets"]] },
  { id: "water", label: "Drinking water", words: ["drinking water", "water tap", "fill bottle"], tags: [["amenity", "drinking_water"], ["amenity", "water_point"]] },
  { id: "library", label: "Libraries", words: ["library", "libraries", "place to study", "quiet place"], tags: [["amenity", "library"]] },
  { id: "college", label: "Colleges and universities", words: ["college", "university", "universities"], tags: [["amenity", "college"], ["amenity", "university"]] },
  { id: "nursery", label: "Nurseries and playschools", words: ["kindergarten", "playschool", "play school", "creche", "daycare", "day care"], tags: [["amenity", "kindergarten"], ["amenity", "childcare"]] },
  { id: "temple", label: "Temples", words: ["temple", "mandir"], tags: [["amenity", "place_of_worship"]], only: ["religion", "hindu"] },
  { id: "mosque", label: "Mosques", words: ["mosque", "masjid", "namaz"], tags: [["amenity", "place_of_worship"]], only: ["religion", "muslim"] },
  { id: "church", label: "Churches", words: ["church"], tags: [["amenity", "place_of_worship"]], only: ["religion", "christian"] },
  { id: "gurdwara", label: "Gurdwaras", words: ["gurdwara", "gurudwara"], tags: [["amenity", "place_of_worship"]], only: ["religion", "sikh"] },
  { id: "worship", label: "Places of worship", words: ["pray", "prayer", "place of worship"], tags: [["amenity", "place_of_worship"]] },
  { id: "park", label: "Parks", words: ["park", "garden", "morning walk", "jogging", "picnic"], tags: [["leisure", "park"], ["leisure", "garden"]] },
  { id: "playground", label: "Playgrounds and parks", words: ["playground", "park kids", "kids play", "play kids", "children play"], tags: [["leisure", "playground"], ["leisure", "park"]] },
  { id: "cinema", label: "Cinemas", words: ["cinema", "movie", "movies", "movie theatre", "movie theater", "film", "multiplex"], tags: [["amenity", "cinema"]] },
  { id: "museum", label: "Museums", words: ["museum", "art gallery"], tags: [["tourism", "museum"], ["tourism", "gallery"]] },
  { id: "sights", label: "Places to see", words: ["sightseeing", "tourist", "tourist attraction", "things to do", "places to visit", "things to see", "monument"], tags: [["tourism", "attraction"], ["tourism", "museum"], ["tourism", "viewpoint"], ["tourism", "zoo"], ["tourism", "theme_park"]] },
  { id: "mall", label: "Shopping malls", words: ["mall", "shopping mall", "shopping centre", "department store"], tags: [["shop", "mall"], ["shop", "department_store"]] },
  { id: "market", label: "Markets", words: ["market", "bazaar"], tags: [["amenity", "marketplace"]] },
  { id: "vet", label: "Vets", words: ["vet", "veterinary", "veterinarian", "animal doctor", "animal hospital", "pet doctor", "pet clinic", "dog", "cat", "puppy", "sick pet", "dog sick", "sick dog", "cat sick", "sick cat", "dog doctor", "doctor dog", "cat doctor", "doctor cat", "dog vaccine", "cat vaccine"], tags: [["amenity", "veterinary"]] },
  { id: "pets", label: "Pet shops", words: ["pet shop", "pet food", "dog food", "cat food", "pet store", "train dog", "dog training"], tags: [["shop", "pet"], ["shop", "pet_grooming"]] },
  { id: "optician", label: "Opticians", words: ["optician", "glasses", "spectacles", "specs", "sunglasses", "contact lens"], tags: [["shop", "optician"]] },
  { id: "jewellery", label: "Jewellers", words: ["jewellery", "jewelry", "jeweller", "gold shop", "buy gold", "gold ring", "necklace"], tags: [["shop", "jewelry"]] },
  { id: "furniture", label: "Furniture shops", words: ["furniture", "sofa", "mattress", "wardrobe"], tags: [["shop", "furniture"], ["shop", "bed"]] },
  { id: "computer", label: "Computer shops and repair", words: ["computer", "laptop", "laptop repair", "fix laptop", "fix computer", "laptop broken", "printer"], tags: [["shop", "computer"], ["craft", "electronics_repair"], ["shop", "electronics"]] },
  { id: "electronics", label: "Electronics shops", words: ["electronics", "tv", "television", "charger", "headphones", "earphones", "appliance", "fridge", "washing machine"], tags: [["shop", "electronics"], ["shop", "appliance"], ["shop", "hifi"]] },
  { id: "shoes", label: "Shoe shops", words: ["shoe", "school shoes", "footwear", "sandal", "sneaker", "chappal"], tags: [["shop", "shoes"]] },
  { id: "cobbler", label: "Shoe repair", words: ["shoe repair", "fix shoe", "cobbler"], tags: [["shop", "shoe_repair"], ["craft", "shoemaker"]] },
  { id: "flowers", label: "Florists", words: ["flower", "florist", "bouquet"], tags: [["shop", "florist"]] },
  { id: "gifts", label: "Gift and toy shops", words: ["gift", "toy", "birthday present"], tags: [["shop", "gift"], ["shop", "toys"]] },
  { id: "sports", label: "Sports shops", words: ["sports shop", "sports goods", "cricket bat", "football shoes"], tags: [["shop", "sports"]] },
  { id: "spa", label: "Spas and massage", words: ["spa", "massage"], tags: [["leisure", "spa"], ["shop", "massage"], ["amenity", "spa"]] },
  { id: "pool", label: "Swimming pools", words: ["swimming", "swimming pool", "swim"], tags: [["leisure", "swimming_pool"], ["leisure", "sports_centre"]], match: "swim|pool|aqua" },
  { id: "travel", label: "Travel agents", words: ["travel agent", "travel agency", "travel agencies", "flight tickets", "book ticket", "visa"], tags: [["shop", "travel_agency"], ["office", "travel_agent"]] },
  { id: "property", label: "Estate agents", words: ["estate agent", "real estate", "property dealer", "flat rent", "rent flat", "house rent", "room rent", "rent room"], tags: [["office", "estate_agent"]] },
  { id: "lawyer", label: "Lawyers and notaries", words: ["lawyer", "advocate", "notary", "legal advice"], tags: [["office", "lawyer"], ["office", "notary"]] },
  { id: "accountant", label: "Accountants", words: ["accountant", "chartered accountant", "tax return", "income tax"], tags: [["office", "accountant"], ["office", "tax_advisor"]] },
  { id: "exchange", label: "Currency exchange", words: ["currency exchange", "money exchange", "exchange money", "forex"], tags: [["amenity", "bureau_de_change"]] },
  { id: "money", label: "Money transfer", words: ["money transfer", "send money", "western union"], tags: [["amenity", "money_transfer"]] },
  { id: "coworking", label: "Coworking spaces", words: ["coworking", "co working", "desk rent"], tags: [["amenity", "coworking_space"], ["office", "coworking"]] },
  { id: "print", label: "Print and photocopy shops", words: ["photocopy", "xerox", "print", "printing", "printout", "passport photo"], tags: [["shop", "copyshop"], ["shop", "photo"], ["craft", "photographer"]] },
  { id: "lab", label: "Labs and scans", words: ["blood test", "lab test", "pathology", "x ray", "xray", "mri", "ct scan", "ultrasound", "diagnostic"], also: [["healthcare", "laboratory"]], tags: [["amenity", "clinic"], ["amenity", "hospital"], ["shop", "medical_supply"]], match: "lab|diagnos|patho|scan|imaging" },
  { id: "blood", label: "Blood banks", words: ["blood bank", "donate blood", "blood donation", "need blood"], tags: [["healthcare", "blood_donation"], ["healthcare", "blood_bank"]] },
  { id: "physio", label: "Physiotherapists", words: ["physiotherapy", "physiotherapist", "physio", "back pain"], tags: [["healthcare", "physiotherapist"]] },
  { id: "eyes", label: "Eye doctors", words: ["eye doctor", "eye hospital", "eye clinic", "eye test", "eye pain", "ophthalmologist"], tags: [["amenity", "doctors"], ["amenity", "clinic"], ["amenity", "hospital"]], match: "eye|netra|opht|vision|retina" },
  { id: "skin", label: "Skin doctors", words: ["skin doctor", "skin clinic", "dermatologist", "skin rash", "acne"], tags: [["amenity", "doctors"], ["amenity", "clinic"], ["amenity", "hospital"]], match: "skin|derma" },
  { id: "child", label: "Child doctors", words: ["child doctor", "children doctor", "baby doctor", "paediatrician", "pediatrician", "doctor baby", "doctor child"], tags: [["amenity", "doctors"], ["amenity", "clinic"], ["amenity", "hospital"]], match: "child|paed|pedia|kids" },
  { id: "women", label: "Maternity and women's clinics", words: ["gynaecologist", "gynecologist", "maternity", "pregnant", "pregnancy"], tags: [["amenity", "doctors"], ["amenity", "clinic"], ["amenity", "hospital"]], match: "maternity|matern|gyn|women|mother" },
  { id: "sweets", label: "Sweet shops", words: ["sweets", "sweet shop", "mithai", "dessert", "chocolate", "jalebi", "gulab jamun"], tags: [["shop", "confectionery"], ["shop", "sweets"], ["shop", "pastry"], ["shop", "chocolate"]] },
  { id: "butcher", label: "Meat and fish shops", words: ["butcher", "meat", "mutton", "meat shop", "chicken shop", "fish shop", "raw chicken"], tags: [["shop", "butcher"], ["shop", "seafood"]] },
  { id: "bar", label: "Bars and pubs", words: ["bar", "pub", "beer", "cocktail", "nightlife", "drinks", "nightclub"], tags: [["amenity", "bar"], ["amenity", "pub"], ["amenity", "nightclub"], ["amenity", "biergarten"]] },
  { id: "alcohol", label: "Liquor shops", words: ["liquor", "alcohol", "wine", "wine shop", "beer shop", "liquor shop"], tags: [["shop", "alcohol"], ["shop", "wine"]] },
  { id: "venue", label: "Wedding and event halls", words: ["wedding hall", "marriage hall", "banquet", "banquet hall", "party hall", "function hall"], tags: [["amenity", "events_venue"], ["amenity", "conference_centre"]] },

  // Dishes: food places whose name or cuisine says they serve it.
  { id: "dish-pizza", label: "Pizza places", words: ["pizza"], tags: [["amenity", "restaurant"], ["amenity", "fast_food"], ["amenity", "cafe"]], match: "pizza|domino" },
  { id: "dish-burger", label: "Burger places", words: ["burger"], tags: [["amenity", "restaurant"], ["amenity", "fast_food"], ["amenity", "cafe"]], match: "burger|mcdonald|kfc" },
  { id: "dish-biryani", label: "Biryani places", words: ["biryani", "biriyani"], tags: [["amenity", "restaurant"], ["amenity", "fast_food"], ["amenity", "cafe"]], match: "biryani|biriyani|briyani" },
  { id: "dish-icecream", label: "Ice cream shops", words: ["ice cream", "icecream", "gelato", "kulfi"], tags: [["amenity", "restaurant"], ["amenity", "fast_food"], ["amenity", "cafe"]], also: [["amenity", "ice_cream"], ["shop", "ice_cream"]], match: "ice cream|ice.?cream|gelato|kulfi|baskin|naturals" },
  { id: "dish-dosa", label: "South Indian food", words: ["dosa", "idli", "south indian", "vada"], tags: [["amenity", "restaurant"], ["amenity", "fast_food"], ["amenity", "cafe"]], match: "dosa|idli|south.?indian|udupi|tiffin" },
  { id: "dish-chinese", label: "Chinese food", words: ["chinese", "noodles", "momos", "chinese food"], tags: [["amenity", "restaurant"], ["amenity", "fast_food"], ["amenity", "cafe"]], match: "chinese|china|noodle|momo|wok" },
  { id: "dish-juice", label: "Juice shops", words: ["juice", "smoothie", "lassi"], tags: [["amenity", "restaurant"], ["amenity", "fast_food"], ["amenity", "cafe"], ["shop", "beverages"]], match: "juice|smoothie|lassi" },
  { id: "dish-kebab", label: "Kebab places", words: ["kebab", "kabab", "shawarma"], tags: [["amenity", "restaurant"], ["amenity", "fast_food"], ["amenity", "cafe"]], match: "keb[a]b|kabab|shawarma" },
  { id: "dish-sushi", label: "Japanese food", words: ["sushi", "japanese", "ramen"], tags: [["amenity", "restaurant"], ["amenity", "fast_food"], ["amenity", "cafe"]], match: "sushi|japan|ramen" },
  { id: "dish-italian", label: "Italian food", words: ["italian", "pasta"], tags: [["amenity", "restaurant"], ["amenity", "fast_food"], ["amenity", "cafe"]], match: "italian|pasta" },
];

// Words that change which place is right, and how the map can tell: by the name, the cuisine or a tag.
// `of` lists the categories they belong to; none means every category.
type Detail = { say: string; words: string[]; of?: string[]; match?: string; says?: Tag[]; alone?: string };
const FOOD = ["restaurant", "cafe", "bakery"];
const CARE = ["doctor", "hospital"];
const cuisine = (word: string, ...more: string[]): Detail => ({ say: word, words: [word, ...more], of: ["restaurant"], match: [word, ...more].join("|") });
const DETAILS: Detail[] = [
  { say: "vegan", words: ["vegan", "plant based"], of: FOOD, alone: "restaurant", match: "vegan", says: [["diet:vegan", "yes|only"]] },
  { say: "vegetarian", words: ["vegetarian", "pure veg", "veg"], of: FOOD, alone: "restaurant", match: "veg", says: [["diet:vegetarian", "yes|only"]] },
  { say: "halal", words: ["halal"], of: [...FOOD, "butcher"], match: "halal", says: [["diet:halal", "yes|only"]] },
  { say: "gluten-free", words: ["gluten free"], of: FOOD, match: "gluten", says: [["diet:gluten_free", "yes|only"]] },
  { say: "Jain", words: ["jain"], of: FOOD, match: "jain", says: [["diet:jain", "yes|only"]] },
  ...["indian", "punjabi", "mughlai", "gujarati", "rajasthani", "bengali", "kerala", "andhra", "hyderabadi", "thai", "korean", "mexican", "french", "vietnamese", "lebanese", "arabic", "continental", "tandoori"].map((c) => ({ ...cuisine(c), say: c[0].toUpperCase() + c.slice(1) })),
  { say: "seafood", words: ["seafood", "sea food"], of: ["restaurant"], match: "sea.?food|fish" },
  { say: "barbecue", words: ["barbecue", "barbeque", "bbq", "grill"], of: ["restaurant"], match: "barbe|bbq|grill" },
  { say: "rooftop", words: ["rooftop"], of: ["restaurant", "cafe", "bar"], match: "roof.?top|terrace" },
  { say: "outdoor", words: ["outdoor", "outdoor seating"], of: ["restaurant", "cafe", "bar"], says: [["outdoor_seating", "yes"]] },
  { say: "home delivery", words: ["home delivery", "delivery"], of: ["restaurant", "cafe", "bakery", "grocery", "pharmacy"], says: [["delivery", "yes|only"]] },
  { say: "pet-friendly", words: ["pet friendly", "dog friendly", "pets allowed"], of: ["restaurant", "cafe", "bar", "hotel"], says: [["dog", "yes|leashed|outside"], ["pets", "yes"]] },
  { say: "takeaway", words: ["takeaway", "take away"], of: FOOD, says: [["takeaway", "yes|only"]] },
  { say: "wedding", words: ["wedding", "bridal", "bride", "marriage"], of: ["clothes", "jewellery", "tailor"], match: "wedding|brid[ae]|marriage|vivah|shaadi", says: [["clothes", "wedding|bridal"]] },
  { say: "children's", words: ["kids", "kid", "children", "childrens", "baby"], of: ["clothes", "shoes"], match: "kid|child|baby|junior", says: [["clothes", "child|bab|kid"]] },
  { say: "women's", words: ["women", "womens", "ladies", "girls"], of: ["clothes", "shoes", "salon", "gym"], match: "women|lad(y|ies)|girl", says: [["clothes", "women"], ["female", "yes"]] },
  { say: "men's", words: ["men", "mens", "gents", "boys"], of: ["clothes", "shoes", "salon"], match: "(^|[^o])men|gent|boy", says: [["clothes", "(^|;)men"], ["male", "yes"]] },
  { say: "second-hand", words: ["second hand", "used", "thrift"], of: ["clothes", "books", "furniture", "phone", "computer"], match: "second.?hand|used|thrift", says: [["second_hand", "yes|only"]] },
  { say: "organic", words: ["organic"], of: ["grocery"], match: "organic", says: [["organic", "yes|only"]] },
  { say: "yoga", words: ["yoga"], of: ["gym"], match: "yoga", says: [["sport", "yoga"]] },
  { say: "24-hour", words: ["24 hour", "24 hrs", "24x7", "24 7", "all night", "24hr", "247"], of: ["pharmacy", "hospital", "restaurant", "cafe", "fuel", "gym", "grocery", "atm"], says: [["opening_hours", "24/7"]] },
  { say: "five-star", words: ["5 star", "five star"], of: ["hotel"], says: [["stars", "^5"]] },
  { say: "wheelchair-friendly", words: ["wheelchair", "wheelchair accessible"], says: [["wheelchair", "yes"]] },
  { say: "government", words: ["government", "govt", "public"], of: ["hospital", "school", "college"], match: "gov|district|civil|municipal|public", says: [["operator:type", "government|public"]] },
  { say: "heart", words: ["heart", "cardiologist", "cardiac", "cardiology"], of: CARE, match: "heart|cardi", alone: "doctor" },
  { say: "bone", words: ["bone", "orthopaedic", "orthopedic", "ortho"], of: CARE, match: "ortho|bone|joint", alone: "doctor" },
  { say: "ear, nose and throat", words: ["ent", "ear", "throat", "nose"], of: CARE, match: "(^|[^a-z])ent([^a-z]|$)|ear.?nose|otolaryng", alone: "" },
  { say: "cancer", words: ["cancer", "oncologist", "oncology"], of: CARE, match: "cancer|onco", alone: "hospital" },
  { say: "kidney", words: ["kidney", "nephrologist", "urologist", "dialysis"], of: CARE, match: "kidney|neph|uro|dialysis", alone: "hospital" },
  { say: "brain and nerve", words: ["brain", "neurologist", "neuro"], of: CARE, match: "neuro|brain", alone: "doctor" },
  { say: "mental health", words: ["mental", "mental health", "psychiatrist", "psychologist"], of: CARE, match: "psych|mental|mind", alone: "doctor" },
  { say: "homeopathic", words: ["homeopathic", "homeopathy", "homoeopathy"], of: [...CARE, "pharmacy"], match: "hom(o)?eo", alone: "doctor" },
  { say: "ayurvedic", words: ["ayurvedic", "ayurveda"], of: [...CARE, "pharmacy", "spa"], match: "ayur", alone: "doctor" },
];

export type Intent =
  // `unchecked` are words we understood nothing about, so the page can say so instead of dropping them.
  | { kind: "category"; category: Category; text: string; place: string | null; unchecked?: string }
  | { kind: "name"; text: string; place: string | null }
  | { kind: "empty"; text: ""; place: string | null };

// Well-known names that contain an everyday word. People who type these want that business, not any burger or any cafe.
const NAMES = /^(burger king|burger singh|pizza hut|la pinoz pizza|cafe coffee day|third wave coffee|gold s? ?gym|golds gym|kfc|pizza express)( |$)/;

const FILLER = new Set(
  "a an the i im me my we us need want find show get some any somewhere someone something place places shop shops store stores to for of near nearby nearest closest around here in at is are where can please best good open now looking buy".split(" "),
);

/** Whole-word match that also accepts simple plurals, and up to two words inside a phrase: "tap leaking" finds "my tap is leaking". */
function contains(text: string, phrase: string): boolean {
  return new RegExp(`(^| )${phrase.split(" ").join("(s|es)?( [^ ]+){0,2} ")}(s|es)?( |$)`).test(text);
}

/** One letter missing, extra, wrong or swapped: "resturant" is still "restaurant". */
export function nearly(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i)
    || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

// Long words only, because short ones are too alike: "bar" and "car".
const LONG_WORDS = CATEGORIES.flatMap((category) => category.words.filter((w) => w.length >= 7 && !w.includes(" ")).map((word) => ({ word, category })));

/** Did they ask for places that are open, as in "medicine open now"? */
export const wantsOpen = (text: string) => /\bopen\b|खुल[ाीे]/i.test(text);

// Words that say nothing about the kind of place.
const PLAIN = new Set("class classes fresh with and or from nice great top local area areas centre center office station service services room rooms house home hour hours today tonight tomorrow right away quick quickly urgent urgently very small big old electric item items thing things type kind buy order visit go going take help me it that this you your some any all out down up please near cost price near by which who what how do does did will would could should there called name named".split(" "));
// "My car broke down" tells a story. Its other words are not demands, so we don't comment on them.
const STORY = /\b(my|our|is|are|was|have|has|had|am|im|feel|feeling|broke|not|lost|stolen|cant|cannot|wont|doesnt|isnt|need to|want to)\b/;

const same = (a: string, b: string) => a === b || a === `${b}s` || a === `${b}es` || b === `${a}s` || (a.length >= 7 && nearly(a, b));

/** Keep the words that change the answer: filter by them if the map can tell, and otherwise say we couldn't. */
function withDetail(found: Category, clean: string, nonVeg: boolean): { category: Category; unchecked?: string } {
  // "Chinese restaurant" means Chinese food, not every restaurant.
  const dish = found.id === "restaurant" ? CATEGORIES.find((c) => c.id.startsWith("dish-") && c.words.some((w) => contains(clean, w))) : undefined;
  let category = dish ?? found;
  const detail = category.match || category.only ? undefined
    : DETAILS.find((d) => (!d.of || d.of.includes(found.id)) && !(nonVeg && d.say === "vegetarian") && d.words.some((w) => contains(clean, w)));
  if (detail) {
    const { say, match, says } = detail;
    category = { ...found, id: `${found.id}+${say}`, label: `${say[0].toUpperCase()}${say.slice(1)} ${found.label.toLowerCase()}`, also: undefined, match, says, not: say === "vegetarian" ? "non.?veg" : undefined, base: found, detail: say };
  }
  const known = [...found.words, ...(dish?.words ?? []), ...(category.id.startsWith("dish-") ? CATEGORIES.find((c) => c.id === "restaurant")!.words : []), ...(detail?.words ?? [])].flatMap((w) => w.split(" "));
  const left = clean.split(" ").filter((w) => w && !FILLER.has(w) && !PLAIN.has(w) && !known.some((k) => same(w, k)));
  // Someone's own words about a problem are left alone, unless one is a detail we know, such as "vegan".
  const important = STORY.test(clean) ? left.filter((w) => DETAILS.some((d) => d.words.includes(w))) : left;
  return { category, ...(important.length && { unchecked: important.join(" ") }) };
}

export function parseRequest(raw: string): Intent {
  let text = raw.trim().replace(/\s+/g, " ").slice(0, 120);

  // "cafes in Banjara Hills" -> look around Banjara Hills, not the current location.
  let place: string | null = null;
  const match = text.match(/^(.+?)\s+(?:in|near|around)\s+(?!(?:me|here|my|by)\b)(.{3,})$/i);
  if (match) {
    text = match[1];
    place = match[2].replace(/[?.!]+$/, "");
  }

  // Hindi letters: look for the English words that mean the same, but keep showing what was typed.
  const hindi = isHindi(text) ? readHindi(text) : null;
  if (hindi) {
    text = hindi.text;
    place = hindi.place ?? place;
  }

  // Keep letters from any language (Hindi vowel signs are "marks", \p{M}).
  // Accents are dropped, so "café" is "cafe".
  const clean = (hindi?.english ?? text).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").replace(/[^\p{L}\p{M}\p{N}& ]/gu, "").trim();

  // The longest matching phrase wins: "phone repair" beats "phone".
  let best: { category: Category; length: number } | null = null;
  const nonVeg = /\bnon ?veg/.test(clean);
  for (const category of NAMES.test(clean) ? [] : CATEGORIES) {
    for (const word of category.words) {
      if (contains(clean, word) && word.length > (best?.length ?? 0)) best = { category, length: word.length };
    }
  }
  const found = best?.category ?? (NAMES.test(clean) ? undefined : LONG_WORDS.find(({ word }) => clean.split(" ").some((w) => nearly(w, word)))?.category);
  if (found) return { kind: "category", ...withDetail(found, clean, nonVeg), text, place };

  // "cardiologist": only a detail, but it is clear what they need.
  const alone = NAMES.test(clean) ? undefined : DETAILS.find((d) => d.alone && !(nonVeg && d.say === "vegetarian") && d.words.some((w) => contains(clean, w)));
  if (alone) return { kind: "category", ...withDetail(CATEGORIES.find((c) => c.id === alone.alone)!, clean, nonVeg), text, place };

  // Not in our list: search business names instead, e.g. "Haldiram".
  const name = clean.split(" ").filter((w) => w && !FILLER.has(w)).join(" ");
  return name ? { kind: "name", text: name, place } : { kind: "empty", text: "", place };
}

/** The kind of business for a type on the map, such as "fast food" -> "restaurant". */
export function kindOf(type: string): string | null {
  const tag = type.replace(/ /g, "_");
  return CATEGORIES.find((c) => c.tags.some(([, value]) => value === tag))?.id ?? null;
}
