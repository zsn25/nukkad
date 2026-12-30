# Nukkad: live nearby marketplace

Nukkad means "street corner" in Hindi. It is a working prototype that finds real shops and services around you. Ask in plain words, such as "somewhere to fix my phone", and see the nearest matches in a list and on a map.

Live: https://nukkad-phi.vercel.app

## Run it

You need Node.js 22.18 or newer. No API key is needed.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Try these

- Search `pharmacies in Banjara Hills`, then change the place to `Pune`
- `somewhere to fix my phone in Connaught Place Delhi`
- Everyday sentences: `my car broke down`, `my dog is sick`, `my tap is leaking`, `biryani`, `temple`
- Words that matter: `vegan restaurant`, `wedding dress`, `heart hospital`, `24 hour pharmacy`, `romantic restaurant`
- In Hindi: `पुणे में दवा की दुकान`, `मुझे दांत में दर्द है`
- Copy the web address after a search: it carries the search, so it survives a refresh and can be shared, as in `/?q=pharmacy&near=Pune`
- Tap a sign, such as **Medicine**, then a city. The second tap searches
- Tap **Use my location**, or tap anywhere on the map to search from that point
- Tap the bookmark next to a place, then open **Saved**
- `medicine open now in Indiranagar`, then choose 5 km

The results refresh whenever the search, the location or the distance changes.

## Where the data comes from

| Data | Service | Why |
|---|---|---|
| Finding a place | Photon, with Nominatim as backup | Free, no key |
| Businesses | OpenStreetMap through Overpass, with Photon as backup | Free, no key or billing account |
| Real photos of known places | Wikidata and Wikimedia Commons | Free licences, no key |
| Map | OpenStreetMap | Free for light use |
| Walking and driving routes | OSRM, run by FOSSGIS | Free for light use, no key |

Google Places has richer data, such as ratings, but needs a billing account.

## How the code is organised

- `lib/intent.ts`: turns a sentence into one of 97 kinds of place, a detail such as "vegan", and a location. It allows small spelling mistakes
- `lib/hindi.ts`: reads requests typed in Hindi letters
- `lib/geocode.ts`: finds a typed place, with real cities before villages of the same name
- `lib/places.ts`: finds businesses, widens the search from 2 to 5 to 10 km, switches to the backup
- `lib/route.ts`: gets a route and puts each turn into plain words
- `lib/photos.ts`: finds a place's own photo
- `lib/hours.ts`: works out "Open now" from the listed hours
- `lib/icons.ts`: the sign pictures (Mapbox Maki, public domain) and the needs people can tap
- `lib/saved.ts`: saved places, kept in the browser only
- `lib/http.ts`: timeouts, saved results, shared requests, error types
- `lib/brand.ts`: the app's name, in one place
- `app/api/*`: the server routes
- `app/page.tsx`: the search and the screen; `app/Results.tsx`, `app/PlaceMap.tsx`, `app/Directions.tsx`, `app/RouteMap.tsx`, `app/Signpost.tsx`, `app/Saved.tsx` and `app/Problem.tsx`: its parts (styled with Tailwind)

Run the logic tests with `npm test`.

## Known limits

- OpenStreetMap is written by volunteers, so some shops, phone numbers and opening hours are missing.
- Requests are understood with a word list (97 kinds of place), not AI. Other words become a business-name search.
- Hindi is also a word list, of about 300 common words. Place names in Hindi letters are found only if the map has them. Other Indian languages are not understood yet.
- Dishes and specialities, such as "pizza" or "eye doctor", find places whose name or listed cuisine says so. A restaurant that serves it without saying so is missed.
- Details such as "vegan", "wedding" or "24-hour" filter by the place's name, cuisine and map tags. Few places are tagged, so if none match, the page shows all of them and says so. For a word it can't check, such as "romantic", it says "we couldn't check for" that word.
- When the main place service is down, the backup answers for the next two minutes. It has no phone numbers or hours.
- "Check hours" searches Google Maps for the name at that spot. It may show a different shop with a similar name.
- Few places list their hours, so "open now" puts known open places first and keeps the others as "Hours unknown".
- Public holidays and unusual hours are not understood. Open or closed uses your device's clock, so it is hidden for places in a far time zone.
- The "Open now" and "Has phone" filters only find places that list those details.
- Saved places keep the details from the day they were saved.
- At most 60 places are shown, nearest first.
- Distances in the list are straight lines. The directions page shows the real distance along streets.
- Driving times are without traffic. For live guidance, "Start in Google Maps" opens Google Maps from where you are.
- For a route, the start and the place are sent to the free route service.
- Saved results live in memory: they are lost on restart and not shared between servers.
- The free public map servers are not meant for heavy traffic. A real launch needs a paid or self-hosted service.

## Photos

The photos in `public/photos` come from Wikimedia Commons and were cropped and made smaller. The photographers, licences (CC0, CC BY and CC BY-SA) and links are in `lib/credits.ts`, and the app shows them at `/credits`, linked as "Photos" at the bottom of the first page. They show the kind of place, and results mark them "Example photo". When a place has a Wikidata record at the same spot (within 500 m), the card shows that place's own photo from Wikimedia Commons instead, marked "Real photo" with its credit. Most small shops have none.
