import { photoFile } from "../lib/photos.ts";
import { googleLink, howLong, readRoute } from "../lib/route.ts";
import { existsSync } from "node:fs";
import { CREDITS, examplePhoto } from "../lib/credits.ts";
import { skyAt } from "../lib/sky.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { openState, parseHours, sameTimeZone } from "../lib/hours.ts";
import { citiesFirst } from "../lib/geocode.ts";
import { cityInEnglish } from "../lib/hindi.ts";
import { CATEGORIES, parseRequest } from "../lib/intent.ts";
import { addressOf, distanceMetres, fits, hoursLink, findWithDetail, nearestFirst, overpassQuery, sellsMedicine, wayTo, withoutRepeats } from "../lib/places.ts";
import type { Place } from "../lib/places.ts";
import { ICONS, iconFor, TILES } from "../lib/icons.ts";
import { toggleSaved } from "../lib/saved.ts";

function category(text: string) {
  const intent = parseRequest(text);
  return intent.kind === "category" ? intent.category.id : intent.kind;
}

test("plain-language requests map to the right category", () => {
  assert.equal(category("pharmacies near me"), "pharmacy");
  assert.equal(category("somewhere to fix my phone"), "phone");
  assert.equal(category("I need a haircut"), "salon");
  assert.equal(category("I have a toothache!"), "dentist");
  assert.equal(category("best cafes nearby"), "cafe");
  assert.equal(category("near me"), "empty");
});

test("everyday sentences find the right kind of place", () => {
  const asked: Record<string, string> = {
    "my car broke down": "car", "my tap is leaking": "repair", "I have a fever": "doctor", "I need a vet for my dog": "vet", "my dog is sick": "vet",
    "dog food": "pets", "eye doctor": "eyes", "parking near me": "parking", "electric car charging": "ev", "I lost my wallet": "police",
    "mandir": "temple", "metro station": "metro", "place to work with wifi": "cafe", "get my hair cut": "salon", "fix my laptop": "computer",
    "pizza": "dish-pizza", "biryani": "dish-biryani", "resturant": "restaurant", "pharmcy": "pharmacy", "café": "cafe",
    "Burger King": "name", "Gold's Gym": "name", "Apollo": "name", // names of businesses stay names
  };
  for (const [text, id] of Object.entries(asked)) assert.equal(category(text), id, text);
  assert.equal(new Set(CATEGORIES.map((c) => c.id)).size, CATEGORIES.length);
});

test("temples and dishes ask the map for exactly that, and the backup service's answers are checked", () => {
  const find = (id: string) => CATEGORIES.find((c) => c.id === id)!;
  const query = (id: string) => overpassQuery({ kind: "category", category: find(id), text: "", place: null }, 1, 2, 3);
  assert.ok(query("temple").includes('["amenity"="place_of_worship"]["religion"="hindu"]'));
  assert.ok(query("dish-pizza").includes('["cuisine"~"pizza|domino",i]'));
  assert.equal(fits(find("temple"), { religion: "muslim" }), false);
  assert.equal(fits(find("temple"), { name: "Shiv Mandir" }), true);
  assert.equal(fits(find("dish-pizza"), { name: "Pizza Hut" }), true);
  assert.equal(fits(find("dish-pizza"), { name: "Paradise" }), false);
});

test("a village with the same name never hides the city", () => {
  const f = (name: string, osm_value: string) => ({ properties: { name, osm_value }, geometry: { coordinates: [0, 0] as [number, number] } });
  assert.deepEqual(citiesFirst([f("Cochin", "village"), f("Airport", "aerodrome"), f("Kochi", "city")]).map((x) => x.properties.name), ["Kochi", "Cochin", "Airport"]);
  assert.deepEqual(citiesFirst([f("Banjara Hills", "suburb"), f("Banjara", "city")]).map((x) => x.properties.name), ["Banjara Hills", "Banjara"]);
  assert.deepEqual(citiesFirst([]), []);
});

test("a place inside the request is picked out", () => {
  assert.equal(parseRequest("cafes in Banjara Hills").place, "Banjara Hills");
  assert.equal(parseRequest("cafes near me").place, null);
  assert.equal(parseRequest("cafes near my home").place, null);
});

test("unknown words become a name search, and can't break the map query", () => {
  const intent = parseRequest("Haldiram near me");
  assert.deepEqual([intent.kind, intent.text], ["name", "haldiram"]);
  const nasty = overpassQuery({ kind: "name", text: '"];out;(', place: null }, 1, 2, 3);
  assert.ok(!nasty.includes('"];out;('));
});

test("distance is right: Delhi to Hyderabad is about 1,250 km", () => {
  const km = distanceMetres(28.6139, 77.209, 17.385, 78.4867) / 1000;
  assert.ok(km > 1240 && km < 1270, String(km));
});

test("opening hours are read, and unusual ones stay unknown", () => {
  const at = (day: number, time: string) => new Date(`2026-12-${27 + day}T${time}:00`); // 27 December 2026 is a Sunday
  const split = "Mo-Sa 10:00-13:00,16:00-20:00";
  assert.deepEqual(openState(split, at(1, "12:00")), { open: true, note: "until 1 pm" });
  assert.deepEqual(openState(split, at(1, "14:00")), { open: false, note: "opens 4 pm" });
  assert.deepEqual(openState(split, at(0, "12:00")), { open: false, note: "" });
  assert.deepEqual(openState("Mo-Su 11:30-03:30", at(2, "02:00")), { open: true, note: "until 3:30 am" });
  assert.deepEqual(openState('24/7 "atm"', at(3, "02:00")), { open: true, note: "24 hours" });
  assert.equal(openState("Mo-Sa 10:00-20:30; Su 10:00-14:00; PH off", at(0, "15:00"))?.open, false);
  assert.equal(openState("11:00-23:00", at(4, "12:00"))?.open, true);
  for (const odd of ["Mo-Fr 09:30-16:00; Sa[2,4] off", "sunrise-sunset", "Mo-Fr", "by appointment", "10:00+"]) assert.equal(parseHours(odd), null, odd);
  assert.equal(openState(null, at(1, "12:00")), null);
});

test("the phone's clock is trusted only near its own time zone", () => {
  const india = { getTimezoneOffset: () => -330 } as Date;
  assert.ok(sameTimeZone(72.8, india) && sameTimeZone(91.7, india)); // Mumbai, Guwahati
  assert.ok(!sameTimeZone(-0.1, india)); // London
});

test("addresses and medical shops are read in the ways volunteers write them", () => {
  assert.equal(addressOf({ "addr:housenumber": "12", "addr:street": "Road No 3", "addr:city": "Hyderabad" }), "12, Road No 3, Hyderabad");
  assert.equal(addressOf({ "addr:full": "270, 3rd Cross, Domlur", "addr:city": "Bengaluru" }), "270, 3rd Cross, Domlur");
  assert.equal(addressOf({ "addr:city": "Hyderabad" }), "Hyderabad");
  assert.equal(addressOf({ "addr:housenumber": "12" }), null);
  assert.ok(sellsMedicine({ shop: "chemist", name: "Balaji" }));
  assert.ok(sellsMedicine({ shop: "medical_supply", name: "Mahaveer Medicals" }));
  assert.ok(!sellsMedicine({ shop: "medical_supply", name: "Rehabilitation Aids Workshop" }));
  assert.ok(!sellsMedicine({ shop: "medical_supply" }));
});

test("Check hours searches Google Maps for the name at the right spot", () => {
  assert.equal(hoursLink({ name: "A&B / Medicals", lat: 12.97, lon: 77.64 }), "https://www.google.com/maps/search/A%26B%20%2F%20Medicals/@12.97,77.64,17z");
});

test("every sign has a picture and searches for its own category", () => {
  for (const t of TILES) {
    const intent = parseRequest(t.query);
    assert.ok(ICONS[t.icon]);
    assert.equal(intent.kind === "category" && intent.category.id, t.icon);
  }
  for (const [name, path] of Object.entries(ICONS)) assert.match(path, /^[MmLlHhVvCcSsQqTtAaZz0-9., -]+$/, name); // drawable everywhere
  assert.equal(iconFor("fast food"), "restaurant");
  assert.equal(iconFor("viewpoint"), "other");
});

test("saving a place twice removes it again", () => {
  const place = { id: "node/1", name: "A" } as Place;
  assert.deepEqual(toggleSaved([], place), [place]);
  assert.deepEqual(toggleSaved([place], { ...place }), []);
});

test("a cut-off answer is asked again in a smaller circle, so the nearest places are never missed", async () => {
  const asked: number[] = [];
  const found = await nearestFirst(async (radius) => {
    asked.push(radius);
    return Array(Math.min(500, radius / 4)).fill(radius);
  }, 5000);
  assert.deepEqual(asked, [5000, 2000, 800]);
  assert.equal(found.length, 200);
});

test("the street photo follows the time, and every photo exists with a credit", () => {
  assert.deepEqual([5, 6, 16, 17, 18, 19, 23].map(skyAt), ["night", "day", "day", "evening", "evening", "night", "night"]);
  const files = [...TILES.map((t) => t.icon), "street-day", "street-evening", "street-night"];
  for (const f of files) assert.ok(existsSync(new URL(`../public/photos/${f}.webp`, import.meta.url)), f);
  // The kinds folder holds our own copies of some first-page photos too, so check that each other one has its credit.
  for (const c of CREDITS) assert.ok(c.by && c.license && c.page.startsWith("https://commons.wikimedia.org/"), c.photo);
  assert.ok(files.length < CREDITS.length);
  for (const type of ["hospital", "clinic", "fuel", "dentist", "fast food", "bank", "bakery"]) {
    for (let n = 1; n <= 6; n++) assert.ok(existsSync(new URL(`../public${examplePhoto(type, n)}`, import.meta.url)), `${type} ${n}`);
  }
  assert.equal(examplePhoto("school", 1), null); // no photo of this kind, so the card stays plain
});

test("a place mapped twice is shown once, with the details of both", () => {
  const at = (id: string, name: string, lat: number, more: Partial<Place> = {}): Place => ({ id, name, type: "dentist", lat, lon: 78, distance: 0, address: null, phone: null, hours: null, website: null, osmUrl: "", ...more });
  const list = withoutRepeats([
    at("a", "Dezy", 17), at("b", "DEZY", 17.0001, { phone: "040" }), at("c", "Dezy", 17.01),
    at("d", "Unnamed dentist", 17.0002), at("e", "Unnamed dentist", 17.02), at("f", "Unnamed bank", 17.0002, { type: "bank" }),
  ]);
  assert.deepEqual(list.map((p) => p.id), ["a", "c", "e", "f"]);
  assert.equal(list[0].phone, "040");
});

test("the way to a place gives a walking time and a direction", () => {
  const from = { lat: 17, lon: 78 };
  assert.equal(wayTo(from, { lat: 17.0045, lon: 78 }), "About 9 min walk, north");
  assert.equal(wayTo(from, { lat: 17, lon: 77.999 }), "About 2 min walk, west");
  assert.equal(wayTo(from, { lat: 16.9, lon: 78.105 }), "Towards the south-east");
});

test("a route is told in plain words, without steps that ask for nothing", () => {
  const step = (type: string, modifier: string, name: string, distance: number) => ({ distance, name, maneuver: { type, modifier, exit: 2, bearing_after: 193, location: [78, 17] as [number, number] } });
  const route = readRoute({
    routes: [{ distance: 500, duration: 400, geometry: { coordinates: [[78, 17], [78.1, 17.1]] }, legs: [{ steps: [
      step("depart", "right", "Charminar Road", 100), step("new name", "straight", "Charminar Road", 50), step("turn", "sharp left", "", 20),
      step("roundabout", "right", "MG Road", 30), step("exit roundabout", "right", "MG Road", 300), step("arrive", "left", "", 0),
    ] }] }],
    waypoints: [{ distance: 3 }, { distance: 61.4 }],
  });
  assert.deepEqual(route.steps.map((s) => `${s.text} (${s.metres})`), ["Head south on Charminar Road (150)", "Turn sharp left (20)", "At the roundabout, take exit 2 onto MG Road (330)", "You have arrived. It is on your left (0)"]);
  assert.deepEqual(route.line[1], [17.1, 78.1]);
  assert.equal(route.short, 61);
  assert.deepEqual([20, 400, 3600, 3900].map(howLong), ["1 min", "7 min", "1 h", "1 h 5 min"]);
});

test("Google Maps gets the exact spot and starts from where the person is", () => {
  const url = new URL(googleLink({ lat: 17.3568, lon: 78.4738 }, "foot"));
  assert.equal(url.searchParams.get("destination"), "17.3568,78.4738");
  assert.equal(url.searchParams.get("travelmode"), "walking");
  assert.equal(url.searchParams.has("origin"), false);
});

test("a photo is used only if its record is at the same spot", () => {
  const record = (lat: number) => ({ entities: { Q1: { claims: { P18: [{ mainsnak: { datavalue: { value: "Osmania Hospital.jpg" } } }], P625: [{ mainsnak: { datavalue: { value: { latitude: lat, longitude: 78.47 } } } }] } } } });
  const here = { lat: 17.37, lon: 78.47 };
  assert.equal(photoFile(record(17.371), "Q1", here), "Osmania Hospital.jpg");
  assert.equal(photoFile(record(19.07), "Q1", here), null); // a bank's head office in another city
  assert.equal(photoFile({ entities: { Q1: {} } }, "Q1", here), null);
});

test("an important word is used as a filter, or the page says it couldn't be checked", () => {
  const read = (text: string) => { const i = parseRequest(text); return i.kind === "category" ? [i.category.id, i.unchecked ?? null] : [i.kind]; };
  assert.deepEqual(read("Vegan restaurant"), ["restaurant+vegan", null]);
  assert.deepEqual(read("wedding dress"), ["clothes+wedding", null]);
  assert.deepEqual(read("chinese restaurant"), ["dish-chinese", null]); // not every restaurant
  assert.deepEqual(read("heart hospital"), ["hospital+heart", null]);
  assert.deepEqual(read("cardiologist"), ["doctor+heart", null]);
  assert.deepEqual(read("romantic restaurant"), ["restaurant", "romantic"]);
  assert.deepEqual(read("vegan pizza"), ["dish-pizza", "vegan"]);
  assert.deepEqual(read("non veg restaurant"), ["restaurant", "non veg"]);
  for (const story of ["my car broke down", "I have a fever", "my old phone screen is cracked", "best cafes nearby", "somewhere to fix my phone"]) assert.equal(read(story)[1], null, story);

  const vegan = parseRequest("vegan restaurant");
  assert.ok(vegan.kind === "category");
  assert.ok(overpassQuery(vegan, 1, 2, 3).includes('nwr["amenity"="restaurant"]["diet:vegan"~"yes|only",i]'));
  assert.ok(fits(vegan.category, { amenity: "restaurant", name: "Greens", "diet:vegan": "yes" }) && fits(vegan.category, { name: "The Vegan Cafe" }));
  assert.ok(!fits(vegan.category, { amenity: "restaurant", name: "Paradise" }));
  const veg = parseRequest("veg restaurant");
  assert.ok(veg.kind === "category" && fits(veg.category, { name: "Sri Veg" }) && !fits(veg.category, { name: "Sri Non-Veg" }));
  const night = parseRequest("24 hour pharmacy");
  assert.ok(night.kind === "category" && !fits(night.category, { shop: "medical_supply", name: "Aids", opening_hours: "24/7" }) && fits(night.category, { amenity: "pharmacy", opening_hours: "24/7" }));
});

test("if nobody is marked vegan, every restaurant is shown and the page says so", async (t) => {
  const element = (id: number, tags: Record<string, string>) => ({ type: "node", id, lat: 10, lon: 20, tags: { amenity: "restaurant", ...tags } });
  let vegan = [element(1, { name: "Greens", "diet:vegan": "yes" })];
  t.mock.method(globalThis, "fetch", async (_: string, init: RequestInit) => {
    const filtered = new URLSearchParams(String(init.body)).get("data")!.includes("diet:vegan");
    return Response.json({ elements: filtered ? vegan : [element(1, { name: "Greens" }), element(2, { name: "Paradise" })] });
  });
  const some = await findWithDetail(parseRequest("vegan restaurant"), 10, 20);
  assert.deepEqual([some.places.map((p) => p.name), some.category?.label, some.note], [["Greens"], "Vegan restaurants", "Only places the map marks as “vegan”. Others may be too."]);
  vegan = [];
  const none = await findWithDetail(parseRequest("vegan restaurant"), 10, 20.01, 5000);
  assert.deepEqual([none.places.length, none.category?.label, none.note], [2, "Restaurants", "Showing all restaurants; we found none here marked “vegan”. Ask before you go."]);
  const odd = await findWithDetail(parseRequest("romantic restaurant"), 10, 20);
  assert.deepEqual([odd.places.length, odd.note], [2, "Showing all restaurants; we couldn't check for “romantic”."]);
});

test("requests in Hindi letters are understood, with or without a place", () => {
  const read = (text: string) => { const i = parseRequest(text); return [i.kind === "category" ? i.category.id : i.kind, i.place]; };
  assert.deepEqual(read("दवा की दुकान"), ["pharmacy", null]);
  assert.deepEqual(read("पुणे में दवा की दुकान"), ["pharmacy", "पुणे"]);
  assert.deepEqual(read("दवा की दुकान पुणे में"), ["pharmacy", "पुणे"]);
  assert.deepEqual(read("चारमीनार के पास होटल"), ["hotel", "चारमीनार"]);
  assert.deepEqual(read("मुझे दांत में दर्द है"), ["dentist", null]); // a tooth is not a place
  assert.deepEqual(read("सिर में दर्द"), ["pharmacy", null]);
  assert.deepEqual(read("रात में खुला मेडिकल स्टोर"), ["pharmacy", null]);
  assert.deepEqual(read("मेरे पास एटीएम"), ["atm", null]);
  assert.deepEqual(read("नज़दीकी अस्पताल"), read("नजदीकी अस्पताल")); // typed with or without the dot
  assert.deepEqual(read("शाकाहारी रेस्टोरेंट"), ["restaurant+vegetarian", null]);
  assert.deepEqual(read("हल्दीराम"), ["name", null]);
});

test("common Hindi words each find a kind of place", () => {
  for (const word of ["किराना", "कपड़े", "जूते", "किताबें", "मिठाई", "दर्जी", "नाई", "प्लंबर", "पंचर", "डाकघर", "थाना", "शौचालय", "मंदिर", "मस्जिद", "गुरुद्वारा", "चर्च", "पार्क", "सिनेमा", "स्कूल", "चश्मा", "धोबी", "जिम", "वकील", "फूल", "फर्नीचर", "लैपटॉप", "बिरयानी", "चाय", "केक", "बाजार"]) {
    assert.equal(parseRequest(word).kind, "category", word);
  }
});

test("Hindi city names are looked up in English", () => {
  assert.equal(cityInEnglish("पुणे"), "Pune"); // the place service took it for a village in Nepal
  assert.equal(cityInEnglish("चंडीगढ़"), "Chandigarh");
  assert.equal(cityInEnglish("कोरमंगला"), "कोरमंगला");
});
