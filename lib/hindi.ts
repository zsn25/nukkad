// Reads requests typed in Hindi letters, such as "दवा की दुकान", by turning the words we know into the English ones in intent.ts.

const MEANS: Record<string, string> = {
  // shops
  "दुकान": "shop", "दुकानें": "shop", "शॉप": "shop", "स्टोर": "shop", "दवा": "medicine", "दवाई": "medicine", "दवाइयां": "medicine", "दवाखाना": "clinic", "मेडिकल": "medicine", "मेडिकल स्टोर": "medicine", "केमिस्ट": "chemist", "फार्मेसी": "pharmacy",
  "किराना": "kirana", "किराने": "kirana", "राशन": "grocery", "सब्जी": "vegetables", "सब्जियां": "vegetables", "फल": "fruit", "दूध": "milk", "अंडे": "eggs", "चावल": "rice", "सुपरमार्केट": "supermarket",
  "कपड़े": "clothes", "कपड़ों": "clothes", "कपड़ा": "clothes", "साड़ी": "saree", "साड़ियां": "saree", "लहंगा": "lehenga", "कुर्ता": "kurta", "यूनिफॉर्म": "uniform", "जूते": "shoe", "जूता": "shoe", "जूतों": "shoe", "चप्पल": "chappal", "मोची": "cobbler",
  "गहने": "jewellery", "गहनों": "jewellery", "ज्वेलरी": "jewellery", "सोना": "buy gold", "सोने की दुकान": "gold shop", "सुनार": "jeweller", "चश्मा": "glasses", "चश्मे": "glasses", "किताब": "book", "किताबें": "book", "किताबों": "book", "स्टेशनरी": "stationery",
  "मिठाई": "sweets", "मिठाइयां": "sweets", "मांस": "meat", "मटन": "mutton", "मछली की दुकान": "fish shop", "फूल": "flower", "फूलों": "flower", "खिलौने": "toy", "खिलौनों": "toy", "गिफ्ट": "gift", "तोहफा": "gift", "फर्नीचर": "furniture", "हार्डवेयर": "hardware", "पेंट": "paint", "सीमेंट": "cement", "शराब": "liquor",
  "बाजार": "market", "मार्केट": "market", "मॉल": "mall", "दर्जी": "tailor", "सिलाई": "stitching", "फोटोकॉपी": "photocopy", "प्रिंट": "print",
  // food
  "खाना": "food", "खाने": "food", "भोजन": "food", "भूख": "hungry", "नाश्ता": "breakfast", "रेस्टोरेंट": "restaurant", "रेस्तरां": "restaurant", "रेस्टोरेंटों": "restaurant", "ढाबा": "dhaba", "ढाबे": "dhaba", "थाली": "thali", "चाय": "chai", "कॉफी": "coffee", "कैफे": "cafe", "बेकरी": "bakery", "केक": "cake", "ब्रेड": "bread", "बिरयानी": "biryani", "पिज्जा": "pizza", "बर्गर": "burger", "डोसा": "dosa", "इडली": "idli", "मोमोज": "momos", "चाइनीज": "chinese", "आइसक्रीम": "ice cream", "कुल्फी": "kulfi", "जूस": "juice", "लस्सी": "lassi", "कबाब": "kebab",
  "शाकाहारी": "vegetarian", "शुद्ध शाकाहारी": "pure veg", "वेज": "veg", "मांसाहारी": "non veg", "नॉन वेज": "non veg", "वीगन": "vegan", "हलाल": "halal", "जैन": "jain",
  // health
  "अस्पताल": "hospital", "अस्पतालों": "hospital", "हॉस्पिटल": "hospital", "एम्बुलेंस": "ambulance", "एंबुलेंस": "ambulance", "दुर्घटना": "accident", "डॉक्टर": "doctor", "डाक्टर": "doctor", "चिकित्सक": "doctor", "वैद्य": "ayurvedic doctor", "क्लीनिक": "clinic", "क्लिनिक": "clinic", "बुखार": "fever", "बीमार": "sick", "तबीयत खराब": "sick", "खांसी": "cold and cough", "जुकाम": "cold and cough", "चोट": "injury", "उल्टी": "vomiting", "दर्द": "pain",
  "दांत": "tooth", "दांतों": "teeth", "डेंटिस्ट": "dentist", "आंख": "eye", "आंखों": "eye", "त्वचा": "skin", "पेट": "stomach", "सिर दर्द": "headache", "सिरदर्द": "headache", "सरदर्द": "headache", "सिर में दर्द": "headache", "सिर": "headache", "कमर": "back", "पीठ": "back", "दिल": "heart", "हड्डी": "bone", "हड्डियों": "bone", "कान": "ear", "गर्भवती": "pregnant", "महिला डॉक्टर": "gynaecologist", "खून की जांच": "blood test", "ब्लड टेस्ट": "blood test", "ब्लड बैंक": "blood bank", "एक्स रे": "x ray", "होम्योपैथिक": "homeopathic", "आयुर्वेदिक": "ayurvedic", "सरकारी": "government",
  "पशु": "animal", "जानवर": "animal", "जानवरों": "animal", "कुत्ता": "dog", "कुत्ते": "dog", "बिल्ली": "cat",
  // money, travel, services
  "एटीएम": "atm", "बैंक": "bank", "पैसे": "need money", "पैसा": "need money", "नकद": "cash", "पेट्रोल": "petrol", "पेट्रोल पंप": "petrol pump", "डीजल": "diesel", "सीएनजी": "cng", "मैकेनिक": "mechanic", "गैरेज": "garage", "पंचर": "puncture", "पंक्चर": "puncture", "टायर": "tyre", "गाड़ी": "car", "कार": "car", "बाइक": "bike", "मोटरसाइकिल": "bike", "स्कूटर": "scooter", "स्कूटी": "scooter", "साइकिल": "bicycle", "पार्किंग": "parking", "चार्जिंग स्टेशन": "charging station",
  "बस": "bus", "बस स्टैंड": "bus stand", "बस अड्डा": "bus stand", "बस स्टॉप": "bus stop", "मेट्रो": "metro", "मेट्रो स्टेशन": "metro station", "ट्रेन": "train", "रेलवे": "railway", "रेलवे स्टेशन": "railway station", "स्टेशन": "railway station", "टैक्सी": "taxi", "ऑटो": "auto stand",
  "होटल": "hotel", "लॉज": "lodge", "धर्मशाला": "guest house", "गेस्ट हाउस": "guest house", "कमरा": "place to stay", "ठहरने": "place to stay", "रुकने": "place to stay",
  "फोन": "phone", "मोबाइल": "mobile", "रिचार्ज": "recharge", "लैपटॉप": "laptop", "कंप्यूटर": "computer", "कम्प्यूटर": "computer", "टीवी": "tv", "फ्रिज": "fridge", "चार्जर": "charger", "ठीक": "repair", "रिपेयर": "repair", "रिपेयरिंग": "repair", "मरम्मत": "repair", "खराब": "broken", "टूट": "broken", "टूटा": "broken", "टूटी": "broken",
  "प्लंबर": "plumber", "नलसाज": "plumber", "नल": "tap", "टपक": "leaking", "बिजली मिस्त्री": "electrician", "इलेक्ट्रीशियन": "electrician", "बिजली नहीं": "no electricity", "बिजली": "electrician", "पंखा": "fan", "नाई": "barber", "सैलून": "salon", "बाल": "hair", "बाल कटवाने": "haircut", "बाल काटने": "haircut", "ब्यूटी पार्लर": "beauty parlour", "पार्लर": "parlour", "मालिश": "massage", "धोबी": "laundry", "लॉन्ड्री": "laundry", "ड्राई क्लीन": "dry cleaning", "जिम": "gym", "योग": "yoga", "योगा": "yoga", "वकील": "lawyer", "कूरियर": "courier",
  // public places
  "पुलिस": "police", "थाना": "police station", "पुलिस स्टेशन": "police station", "डाकघर": "post office", "डाकखाना": "post office", "पोस्ट ऑफिस": "post office", "शौचालय": "toilet", "टॉयलेट": "toilet", "पीने का पानी": "drinking water", "पानी": "drinking water", "पुस्तकालय": "library", "लाइब्रेरी": "library", "स्कूल": "school", "विद्यालय": "school", "कॉलेज": "college", "विश्वविद्यालय": "university", "पार्क": "park", "बगीचा": "garden", "सिनेमा": "cinema", "फिल्म": "movie", "संग्रहालय": "museum", "घूमने": "places to visit",
  "मंदिर": "temple", "मस्जिद": "mosque", "नमाज": "namaz", "गुरुद्वारा": "gurdwara", "चर्च": "church", "गिरजाघर": "church",
  // words that change the answer
  "शादी": "wedding", "शादी का हॉल": "wedding hall", "मैरिज हॉल": "marriage hall", "दुल्हन": "bridal", "बच्चे": "children", "बच्चों": "children", "महिला": "women", "महिलाओं": "women", "लेडीज": "ladies", "पुरुष": "men", "पुरुषों": "men", "घंटे": "hour", "घंटा": "hour", "पुराना": "used", "पुरानी": "used", "पुराने": "used",
  "खुला": "open", "खुली": "open", "खुले": "open",
};

// Small words that carry no meaning for the search.
const SMALL = "का की के को से में पर है हैं हो हूं था थी मैं मुझे मुझको मेरा मेरी मेरे हम हमें हमारा हमारी हमारे चाहिए चाहता चाहती कोई कुछ एक और या भी ही तो अभी आज यहां यहीं कहां किधर पास पासवाला आसपास नजदीक नजदीकी करीब निकट सबसे अच्छा अच्छी अच्छे बढ़िया सस्ता सस्ती सस्ते बताओ बताइए दिखाओ दिखाएं ढूंढो खोजो खोज जगह वाला वाली वाले लिए लगी लगा रहा रही रहे गया गई गए करना करवाना कराना करने करवाने खरीदना खरीदने लेना जाना होना मिलेगा मिलेगी कहीं नहीं घर कृपया प्लीज रात दिन सुबह शाम बहुत जल्दी बड़ा बड़ी छोटा छोटी".split(" ");

// The same word is often typed with or without these dots, so ignore the difference: "नज़दीक" and "नजदीक", "यहाँ" and "यहां".
const even = (text: string) => text.normalize("NFD").replace(/\u093c/g, "").replace(/\u0901/g, "\u0902").normalize("NFC");

const KNOWN = new Map([...SMALL.map((w): [string, string] => [even(w), ""]), ...Object.entries(MEANS).map(([w, m]): [string, string] => [even(w), m])]);
const LONGEST = 4; // words in the longest phrase above

type Piece = { words: string[]; means: string | null }; // null: we don't know it, so it may be a place or a business name

/** The longest phrase we know goes first: "पेट्रोल पंप" before "पेट्रोल". */
function pieces(words: string[]): Piece[] {
  const out: Piece[] = [];
  for (let i = 0; i < words.length;) {
    let n = Math.min(LONGEST, words.length - i);
    while (n > 1 && !KNOWN.has(even(words.slice(i, i + n).join(" ")))) n--;
    const part = words.slice(i, i + n);
    out.push({ words: part, means: KNOWN.get(even(part.join(" "))) ?? null });
    i += n;
  }
  return out;
}

const said = (parts: Piece[]) => parts.flatMap((p) => p.words).join(" ");
const english = (parts: Piece[]) => parts.map((p) => p.means ?? p.words.join(" ")).filter(Boolean).join(" ");

export const isHindi = (text: string) => /[\u0900-\u097f]/.test(text);

// Big cities, and an area the map has no Hindi name for, so they are found even when the only service that reads Hindi is down.
const CITIES = new Map(Object.entries({
  "बंजारा हिल्स": "Banjara Hills", "दिल्ली": "Delhi", "नई दिल्ली": "New Delhi", "मुंबई": "Mumbai", "बंबई": "Mumbai", "पुणे": "Pune", "पूना": "Pune", "हैदराबाद": "Hyderabad", "बेंगलुरु": "Bengaluru", "बैंगलोर": "Bengaluru", "बंगलौर": "Bengaluru", "चेन्नई": "Chennai", "कोलकाता": "Kolkata", "अहमदाबाद": "Ahmedabad", "सूरत": "Surat", "जयपुर": "Jaipur", "लखनऊ": "Lucknow", "कानपुर": "Kanpur", "नागपुर": "Nagpur", "इंदौर": "Indore", "भोपाल": "Bhopal", "पटना": "Patna", "आगरा": "Agra", "वाराणसी": "Varanasi", "बनारस": "Varanasi", "प्रयागराज": "Prayagraj", "इलाहाबाद": "Prayagraj", "मेरठ": "Meerut", "नोएडा": "Noida", "गाजियाबाद": "Ghaziabad", "गुरुग्राम": "Gurgaon", "गुड़गांव": "Gurgaon", "फरीदाबाद": "Faridabad", "चंडीगढ़": "Chandigarh", "रांची": "Ranchi", "रायपुर": "Raipur", "देहरादून": "Dehradun", "अमृतसर": "Amritsar",
}).map(([hindi, name]): [string, string] => [even(hindi), name]));

export const cityInEnglish = (place: string) => CITIES.get(even(place.trim())) ?? place;

/** "पुणे में दवा की दुकान" -> { text: "दवा की दुकान", english: "medicine shop", place: "पुणे" } */
export function readHindi(raw: string): { text: string; english: string; place: string | null } {
  const words = raw.replace(/[।॥?!.,]/g, " ").trim().split(/\s+/);
  const at = (i: number) => even(words[i] ?? "");
  for (let i = 1; i < words.length; i++) {
    // "पुणे में" is "in Pune", and "चारमीनार के पास" is "near Charminar".
    const near = at(i) === "के" && /^(पास|नजदीक|करीब|निकट|आसपास)$/.test(at(i + 1));
    if (at(i) !== "में" && !near) continue;
    const before = pieces(words.slice(0, i));
    const after = pieces(words.slice(i + (near ? 2 : 1)));
    const hasNeed = after.some((p) => p.means !== "");
    let start = before.length;
    if (near && hasNeed) {
      // Whatever stands before "near" is the place, even if we know the word: "रेलवे स्टेशन के पास होटल".
      start = before.findIndex((p) => p.means !== "");
      if (start < 0) continue; // "मेरे पास"
    } else {
      while (start > 0 && before[start - 1].means === null) start--;
      if (start === before.length) continue; // "दांत में दर्द" is not a place
      if (!hasNeed && !before.slice(0, start).some((p) => p.means !== "")) start = before.length - 1; // "हल्दीराम पुणे में"
    }
    const need = [...before.slice(0, start), ...after];
    if (need.some((p) => p.means !== "")) return { text: said(need), english: english(need), place: said(before.slice(start)) };
  }
  const all = pieces(words);
  return { text: raw, english: english(all), place: null };
}
