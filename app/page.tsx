"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { NAME } from "../lib/brand.ts";
import type { Location } from "../lib/geocode.ts";
import type { ProblemCode } from "../lib/http.ts";
import { TILES } from "../lib/icons.ts";
import { parseRequest, wantsOpen } from "../lib/intent.ts";
import type { Place, PlacesResult } from "../lib/places.ts";
import { skyAt, type Sky } from "../lib/sky.ts";
import { keepSaved, loadSaved, toggleSaved } from "../lib/saved.ts";
import About from "./About.tsx";
import Directions from "./Directions.tsx";
import Icon from "./Icon.tsx";
import Problem, { type ProblemInfo } from "./Problem.tsx";
import Results, { distance, Loading, stateOf } from "./Results.tsx";
import Saved from "./Saved.tsx";
import Signpost from "./Signpost.tsx";

// The map library needs a browser, so it is not loaded on the server.
const PlaceMap = dynamic(() => import("./PlaceMap.tsx"), { ssr: false, loading: () => <div className="size-full bg-asphalt" /> });

type Answer = PlacesResult & { understoodAs: string; searchText: string; note: string | null; askedPlace: string | null; showAll: string | null; movedTo: Location | null };
type Trouble = ProblemCode | "denied" | "no-fix";

const EXAMPLES = ["I have a toothache", "cash nearby", "medicine open now"];
const CITIES = ["Hyderabad", "Bengaluru", "Delhi", "Mumbai", "Pune", "Chennai", "Kolkata"];
const DISTANCES = [1000, 2000, 5000, 10000];

/** Ask our own server. Throws one of the known problem codes. */
async function ask<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  const data = await res.json();
  if (!res.ok) throw new Error(data.code);
  return data as T;
}

export default function NearbyPage() {
  const [need, setNeed] = useState(""); // the two boxes
  const [where, setWhere] = useState("");
  const [query, setQuery] = useState(""); // the last search sent; empty means first visit
  const [location, setLocation] = useState<Location | null>(null);
  const [options, setOptions] = useState<Location[]>([]); // other matches for a typed place
  const [radius, setRadius] = useState<number | null>(null); // null: the server widens until it finds enough
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [attempt, setAttempt] = useState(0); // goes up to repeat the same search
  const [now, setNow] = useState(() => new Date());
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [onlyPhone, setOnlyPhone] = useState(false);
  const [saved, setSaved] = useState<Place[]>([]);
  const [showSaved, setShowSaved] = useState(false);
  const [trip, setTrip] = useState<{ place: Place; paint: number } | null>(null); // the place we show directions to
  const onTrip = useRef(false);
  const alreadyShown = useRef<string | null>(null);
  const knownPlace = useRef(""); // the place text that `location` belongs to
  const placeLink = useRef<Record<string, string>>({}); // the same place, as it is written in the web address
  const [sky, setSky] = useState<Sky | null>(null); // set after loading, because the server does not know the local time
  const quick = useRef<HTMLElement>(null);
  const needBox = useRef<HTMLInputElement>(null);
  const whereBox = useRef<HTMLInputElement>(null);

  const shown = useMemo(
    () => (answer?.places ?? []).filter((p) => (!onlyOpen || stateOf(p, now)?.open) && (!onlyPhone || p.phone)),
    [answer, onlyOpen, onlyPhone, now],
  );

  // Slide the quick searches so the one in use can be seen.
  useEffect(() => {
    const bar = quick.current;
    const used = bar?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (bar && used) bar.scrollLeft = used.offsetLeft - (bar.clientWidth - used.offsetWidth) / 2;
  }, [query, answer, showSaved]);

  // The web address carries the search, as in /?q=cafes&near=Pune, so it survives a refresh and can be shared.
  useEffect(() => {
    openAddress();
    setSaved(loadSaved());
    setSky(skyAt(new Date().getHours()));
    const back = () => (onTrip.current ? endTrip() : openAddress()); // the browser's Back button goes one screen back
    window.addEventListener("popstate", back);
    const clock = setInterval(() => setNow(new Date()), 60_000); // keeps "Open now" right
    return () => { clearInterval(clock); window.removeEventListener("popstate", back); };
  }, []);

  // Runs whenever the location, search or distance changes. This is the "dynamic update".
  useEffect(() => {
    if (!query) return;
    const key = JSON.stringify([location?.lat, location?.lon, query, radius, attempt]);
    if (alreadyShown.current === key) return;

    const stop = new AbortController(); // cancels an old search so it can't replace a newer one
    const params = new URLSearchParams({ q: query });
    if (location) {
      params.set("lat", String(location.lat));
      params.set("lon", String(location.lon));
    }
    if (radius) params.set("radius", String(radius));
    setBusy("Looking nearby");
    setTrouble(null);
    ask<Answer>(`/api/places?${params}`, stop.signal)
      .then((result) => {
        setAnswer(result);
        setSelected(null);
        setNow(new Date());
        if (result.movedTo) {
          // The request named a place ("cafes in Pune"), so make it the current location.
          const { movedTo, searchText } = result;
          alreadyShown.current = JSON.stringify([movedTo.lat, movedTo.lon, searchText, radius, attempt]);
          moveTo(movedTo, movedTo.label.split(",")[0], [], { near: result.askedPlace ?? movedTo.label });
          setQuery(searchText);
          setNeed(searchText);
        }
        setBusy(null);
      })
      .catch((e: Error) => { if (!stop.signal.aborted) fail(e); });
    return () => stop.abort();
  }, [location, query, radius, attempt]);

  // Keep the web address the same as what is on screen.
  useEffect(() => {
    if (!query || !location) return;
    const parts = new URLSearchParams({ q: query, ...placeLink.current, ...(radius && { km: String(radius / 1000) }) });
    window.history.replaceState(window.history.state, "", `/?${parts}`);
  }, [query, location, radius]);

  /** Show what the web address says. A plain address is the first page. */
  function openAddress() {
    const parts = new URLSearchParams(window.location.search);
    const [q, near, at] = ["q", "near", "at"].map((k) => parts.get(k)?.trim() ?? "");
    if (!q) return goHome();
    const wanted = DISTANCES.find((d) => d === Number(parts.get("km")) * 1000) ?? null;
    setNeed(q);
    const [lat, lon] = at.split(",").map(Number);
    if (at && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
      moveTo({ lat, lon, label: near || "Point on the map" }, near.split(",")[0] || "this point", [], near ? { near, at } : { at });
    } else if (near === "me") return useMyLocation(q, wanted); // each person's own location, never the sender's
    else if (near) {
      setWhere(near); // shown while we look it up
      return void go(q, near, wanted);
    }
    search(q, wanted, false);
  }

  function fail(e: Error) {
    const known: ProblemCode[] = ["need", "where", "place", "busy"];
    setAnswer(null);
    setBusy(null);
    setTrouble(known.find((c) => c === e.message) ?? "down");
  }

  function moveTo(next: Location, text: string, others: Location[], link: Record<string, string>) {
    placeLink.current = link;
    knownPlace.current = text;
    setWhere(text);
    setOptions(others);
    setLocation(next);
  }

  function showWay(place: Place, number = 1) {
    window.history.pushState(null, "");
    onTrip.current = true;
    setSelected(place.id); // so the list is at the same place afterwards
    setTrip({ place, paint: (number - 1) % 3 });
  }
  function endTrip() {
    onTrip.current = false;
    setTrip(null);
  }

  /** Back to the first page. The place stays, so the next search is one tap. */
  function goHome() {
    setQuery("");
    setAnswer(null);
    setTrouble(null);
    setBusy(null);
    setNeed("");
    alreadyShown.current = null;
  }

  /** From the title: a new step in the browser's history, so Back returns to the results. */
  function leave() {
    window.history.pushState(null, "", "/");
    goHome();
  }

  function search(text: string, wanted: number | null = null, isNew = true) {
    if (!query && isNew) window.history.pushState(null, ""); // so the browser's Back button returns to the first page
    setNeed(text);
    setQuery(text);
    setRadius(wanted);
    setOnlyOpen(false);
    setOnlyPhone(false);
    setAttempt((n) => n + 1);
  }

  function save(place: Place) {
    const next = toggleSaved(saved, place);
    setSaved(next);
    keepSaved(next);
  }

  function useMyLocation(text = need.trim(), wanted: number | null = null) {
    if (!navigator.geolocation) return setTrouble("no-fix");
    setBusy("Finding your location");
    setTrouble(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBusy(null);
        moveTo({ lat: coords.latitude, lon: coords.longitude, label: "My location" }, "my location", [], { near: "me" });
        if (text) search(text, wanted, !window.location.search);
        else needBox.current?.focus();
      },
      (e) => {
        setBusy(null);
        setTrouble(e.code === e.PERMISSION_DENIED ? "denied" : "no-fix");
      },
      { timeout: 10_000, maximumAge: 60_000 },
    );
  }

  function submit(event?: React.FormEvent) {
    event?.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur(); // closes the phone keyboard
    void go(need.trim(), where.trim());
  }

  /** Search for `text` around `place`. The place is looked up only if it was changed. */
  async function go(text: string, place: string, wanted: number | null = null) {
    if (!text) return setTrouble("need");
    if (!place || place === knownPlace.current) return search(text, wanted, !window.location.search);
    setBusy("Finding that place");
    setTrouble(null);
    try {
      const { locations } = await ask<{ locations: Location[] }>(`/api/geocode?q=${encodeURIComponent(place)}`);
      if (!locations.length) throw new Error("place");
      moveTo(locations[0], place, locations, { near: place });
      search(text, wanted, !window.location.search);
    } catch (e) {
      fail(e as Error);
    }
  }

  // A tapped need and a tapped city work in either order: the second tap searches.
  function tapNeed(text: string) {
    setNeed(text);
    setTrouble(null);
    if (where.trim()) return void go(text, where.trim());
    whereBox.current?.focus();
  }
  function tapCity(city: string) {
    setWhere(city);
    setTrouble(null);
    if (need.trim()) void go(need.trim(), city);
  }

  const typeArea = () => { setTrouble(null); whereBox.current?.focus(); whereBox.current?.select(); };
  const typeNeed = () => { setTrouble(null); needBox.current?.focus(); needBox.current?.select(); };
  // The same search again keeps the chosen distance.
  const again = () => (query && query === need.trim() && where.trim() === knownPlace.current ? setAttempt((n) => n + 1) : submit());
  const problems: Record<Trouble, ProblemInfo> = {
    need: { title: "What do you need?", text: "Type a shop, a service or a problem, such as “I have a toothache”.", action: "Type what you need", onAction: typeNeed },
    where: { title: "Where should we look?", text: "Type an area or city, or use your location.", action: "Type your area", onAction: typeArea },
    place: { title: "We couldn't find that place", text: "Check the spelling, or add the city.", action: "Change the area", onAction: typeArea },
    denied: { title: "Your location is blocked", text: "This browser isn't sharing your location with us. You can still search by typing an area.", action: "Type your area", onAction: typeArea },
    "no-fix": { title: "We couldn't find your location", text: "Your phone didn't answer in time. You can still search by typing an area.", action: "Type your area", onAction: typeArea },
    busy: { title: "Too many searches right now", text: "The free map service has asked us to slow down. Please wait a moment.", action: "Try again", wait: 20, onAction: again },
    down: { title: "The map service isn't answering", text: "Your search is still here. Check your connection, then send it again.", action: "Try again", onAction: again },
  };
  const problem = trouble && <Problem key={`${trouble}-${attempt}`} {...problems[trouble]} />;

  const field = "min-h-12 w-full min-w-0 rounded-xl bg-white px-4 text-lg text-asphalt placeholder:text-dust";
  const needInput = { ref: needBox, value: need, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setNeed(e.target.value), autoComplete: "off", enterKeyHint: "search" as const, className: field };
  const whereInput = { ref: whereBox, value: where, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setWhere(e.target.value), autoComplete: "off", enterKeyHint: "search" as const, placeholder: "Area or city", className: field };

  const placeName = where && where === knownPlace.current ? where : knownPlace.current;
  const nearWhere = placeName === "my location" ? "your location" : placeName === "this point" ? "the point you tapped" : placeName;
  const startName = nearWhere.startsWith("the point") || nearWhere === "your location" ? nearWhere : `the centre of ${nearWhere}`;

  if (trip) return <Directions {...trip} from={location && { ...location, label: startName }} onClose={() => window.history.back()} />;
  if (showSaved) return <Saved places={saved} from={location} now={now} onSave={save} onClose={() => setShowSaved(false)} onGo={showWay} />;

  if (!location || !query) {
    const chip = "min-h-11 rounded-full bg-black/60 px-4 font-semibold text-white backdrop-blur-md transition-colors select-none hover:bg-black/85";
    const bar = "min-h-14 w-full min-w-0 bg-transparent px-4 text-lg font-semibold text-white placeholder:text-white/85";
    return (
      <main className="on-sign min-h-dvh bg-asphalt text-white">
        {/* A real street, photographed at about this time of day. */}
        <div className="relative isolate overflow-hidden">
          {sky && <img src={`/photos/street-${sky}.webp`} alt="" className="absolute inset-0 -z-10 size-full object-cover" />}
          <div className="shade absolute inset-0 -z-10" />
          <div className="mx-auto max-w-7xl px-4 pt-3 sm:px-8 sm:pt-5 lg:min-h-[max(46rem,92dvh)]">
            <div className="flex items-center justify-between">
              <p className="painted flex items-center gap-2 text-3xl"><Logo />{NAME}</p>
              <button type="button" onClick={() => setShowSaved(true)} className={chip}>Saved{saved.length > 0 && ` (${saved.length})`}</button>
            </div>
            <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-x-12">
              <form onSubmit={submit} className="min-w-0 pt-12 sm:pt-20 lg:pt-28">
                <h1 className="painted text-[3.5rem] leading-[0.95] text-balance sm:text-7xl lg:text-[6.5rem]"><label htmlFor="need">What do you need?</label></h1>
                <div className="glass mt-7 grid rounded-3xl border border-white/45 bg-black/35 p-2 shadow-2xl shadow-black/40 backdrop-blur-[3px] sm:grid-cols-[1.25fr_1fr_auto] lg:mt-9">
                  <input id="need" {...needInput} aria-label="What do you need?" placeholder="Shop, service or problem" className={bar} />
                  <input id="where" {...whereInput} aria-label="Where?" placeholder="Where? Area or city" className={`${bar} border-t border-white/35 sm:border-t-0 sm:border-l`} />
                  <button disabled={busy !== null} className="mt-2 min-h-14 rounded-2xl bg-sign px-8 text-xl font-extrabold text-white transition-colors hover:bg-asphalt sm:mt-0">{busy ? `${busy}…` : "Search"}</button>
                </div>
                <ul aria-label="Quick places" className="slide -mx-4 mt-4 px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
                  <li><button type="button" onClick={() => useMyLocation()} className={`${chip} flex items-center gap-2`}><Target />Use my location</button></li>
                  {CITIES.map((c) => <li key={c}><button type="button" aria-pressed={where === c} onClick={() => tapCity(c)} className={`${chip} ${where === c ? "bg-pick! text-asphalt!" : ""}`}>{c}</button></li>)}
                </ul>
                {problem && <div className="mt-4">{problem}</div>}
              </form>
              <div className="pt-10 lg:pt-20"><Signpost boards={TILES.slice(0, 7)} chosen={need} onPick={tapNeed} /></div>
            </div>
          </div>
        </div>

        <div className="px-4 pt-10 pb-12 sm:px-8">
          <div className="mx-auto max-w-7xl">
            <h2 className="painted mb-5 text-4xl lg:text-5xl">What's around the corner?</h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
              {TILES.map((t) => {
                const on = need === t.query;
                return (
                  <li key={t.icon}>
                    <button type="button" aria-pressed={on} onClick={() => tapNeed(t.query)} onPointerMove={lean} className={`card group relative isolate block aspect-[4/5] w-full overflow-hidden rounded-3xl text-left select-none sm:aspect-square ${on ? "ring-6 ring-pick" : ""}`}>
                      <img src={`/photos/${t.icon}.webp`} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-500 group-hover:scale-112 motion-reduce:scale-100!" />
                      <span className="absolute inset-0 -z-10 bg-linear-to-t from-black/90 via-black/45 via-35% to-transparent to-65%" />
                      <span className={`painted absolute inset-x-4 bottom-3 flex items-end justify-between gap-2 text-[1.75rem] leading-tight lg:inset-x-5 lg:bottom-4 lg:text-4xl ${on ? "text-pick" : ""}`}>{t.label}{on && <Tick />}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <h2 className="painted mt-10 mb-4 text-3xl">Or say it your way</h2>
            <ul className="flex flex-wrap gap-2">
              {EXAMPLES.map((e) => <li key={e}><button type="button" onClick={() => tapNeed(e)} className="min-h-11 rounded-full bg-white/12 px-5 font-semibold select-none hover:bg-white/25">{e}</button></li>)}
            </ul>
            <About />
          </div>
        </div>
      </main>
    );
  }

  const intent = parseRequest(query);
  const category = intent.kind === "category" ? intent.category.id : null;
  const mapChip = "flex min-h-11 items-center gap-1.5 rounded-full bg-asphalt/90 px-4 font-bold text-white shadow-md shadow-black/40 backdrop-blur-md transition-colors select-none hover:bg-black";
  const filter = (on: boolean) => `min-h-11 rounded-full px-4 font-bold select-none transition-colors ${on ? "bg-pick text-asphalt" : "bg-white/15 hover:bg-white/30"}`;
  const slim = "min-h-12 w-full min-w-0 bg-transparent px-3 text-base font-semibold sm:px-4 sm:text-lg";
  const openCount = answer?.places.filter((p) => stateOf(p, now)?.open).length ?? 0;
  const phoneCount = answer?.places.filter((p) => p.phone).length ?? 0;
  const wider = answer && DISTANCES.find((d) => d > answer.radius);


  return (
    <div className="on-sign bg-asphalt text-white lg:h-dvh lg:overflow-hidden lg:bg-transparent lg:p-4">
     <div className="contents lg:relative lg:z-20 lg:flex lg:h-full lg:w-[30rem] lg:flex-col lg:overflow-hidden lg:rounded-3xl lg:bg-asphalt lg:shadow-2xl lg:shadow-black/60">
      <header className="flex items-center gap-1 p-2 lg:bg-asphalt lg:p-4 lg:pb-2">
        <h1 className="shrink-0"><button type="button" onClick={leave} aria-label={`${NAME}, back to the first page`} title="Back to the first page" className="flex size-12 items-center justify-center rounded-full hover:bg-white/20"><Logo /></button></h1>
        <form onSubmit={submit} className="search grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] rounded-2xl bg-white p-1 text-asphalt">
          <input {...needInput} aria-label="What do you need?" placeholder="What?" className={slim} />
          <input {...whereInput} aria-label="Where?" placeholder="Where?" className={`${slim} border-l border-line`} />
          <button aria-label="Search" title="Search" className="flex size-12 items-center justify-center rounded-xl bg-sign text-white transition-colors hover:bg-asphalt"><svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 fill-none stroke-current stroke-[2.5]"><circle cx="10.500" cy="10.500" r="6.500" /><path d="m15.500 15.500 5 5" strokeLinecap="round" /></svg></button>
        </form>
      </header>

      {/* Stays in the upper third on phones, and fills the right side on wide screens. */}
      <div className="sticky top-0 z-10 h-[27dvh] min-h-48 lg:fixed lg:inset-0 lg:-z-10 lg:h-dvh">
        <PlaceMap center={location} places={shown} selected={selected} onSelect={setSelected}
          onMove={(lat, lon) => moveTo({ lat, lon, label: "Point on the map" }, "this point", [], { at: `${lat.toFixed(4)},${lon.toFixed(4)}` })} />
        <nav ref={quick} aria-label="Quick searches" className="slide absolute inset-x-0 top-0 z-10 p-2 lg:left-[32rem] lg:p-4">
          <button type="button" onClick={() => setShowSaved(true)} className={mapChip}>Saved{saved.length > 0 && ` (${saved.length})`}</button>
          {TILES.map((t) => (
            <button key={t.icon} type="button" aria-pressed={category === t.icon} onClick={() => search(t.query)} className={`${mapChip} ${category === t.icon ? "bg-pick! text-asphalt!" : ""}`}><Icon name={t.icon} className="size-6" />{t.label}</button>
          ))}
        </nav>
        <button type="button" onClick={() => useMyLocation()} aria-label="Use my location" title="Use my location" className="absolute bottom-7 left-2.5 z-10 flex size-11 items-center justify-center rounded-full bg-asphalt/90 text-white shadow-md shadow-black/40 transition-colors hover:bg-black lg:right-2.5 lg:bottom-32 lg:left-auto"><Target /></button>
        <span aria-hidden="true" className="absolute inset-x-0 -bottom-px h-5 rounded-t-3xl bg-asphalt lg:hidden" />
      </div>

      <main aria-busy={busy !== null} className="relative isolate min-h-[60dvh] px-3 pt-1 pb-12 sm:px-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:bg-asphalt lg:pt-3">
        {/* The street from the first page fades out behind the title. */}
        {sky && <img src={`/photos/street-${sky}.webp`} alt="" className="fade absolute inset-x-0 top-0 -z-10 h-64 w-full object-cover" />}
        {busy ? <Loading text={busy} /> : problem || (answer && (
          <>
            <h2 role="status" className="painted px-1 text-[1.625rem] leading-[1.05] sm:text-[2.125rem] text-balance lg:pt-4 lg:text-[2.75rem]">{answer.understoodAs} near {nearWhere}</h2>
            <p className="mt-1 px-1 sm:text-lg">{answer.places.length === 60 ? "The 60 nearest" : `${answer.places.length} found`}, within {distance(answer.radius)}</p>
            {answer.note && (
              <p className="mt-2 rounded-xl bg-white/12 px-3 py-2">
                {answer.note}
                {answer.showAll && <button type="button" onClick={() => search(answer.showAll!)} className="ml-2 min-h-11 font-bold underline underline-offset-4">Show all</button>}
              </p>
            )}
            <div className="slide -mx-3 mt-3 px-3 py-1 sm:-mx-4 sm:px-4 lg:mx-0 lg:flex-wrap lg:px-0">
              <div role="group" aria-label="Change the distance" className="flex rounded-full bg-white/15">
                {DISTANCES.map((d) => (
                  <button key={d} type="button" aria-pressed={d === answer.radius} onClick={() => setRadius(d)} className={`min-h-11 rounded-full px-3 font-bold whitespace-nowrap select-none ${d === answer.radius ? "bg-pick text-asphalt" : "hover:bg-white/20"}`}>{distance(d)}</button>
                ))}
              </div>
              {(openCount > 0 || onlyOpen) && <button type="button" aria-pressed={onlyOpen} onClick={() => setOnlyOpen(!onlyOpen)} className={filter(onlyOpen)}>Open now ({openCount})</button>}
              {(phoneCount > 0 || onlyPhone) && <button type="button" aria-pressed={onlyPhone} onClick={() => setOnlyPhone(!onlyPhone)} className={filter(onlyPhone)}>Has phone ({phoneCount})</button>}
            </div>
            {(onlyOpen || onlyPhone) && shown.length > 0 && <p role="status" className="mt-2">Showing {shown.length} of {answer.places.length}. The rest {onlyOpen ? "are closed or don't list their hours" : "don't list a phone number"}.</p>}
            {answer.stale && <p className="mt-3">These are saved results, because the map service isn't answering.</p>}
            <div className="mt-3">
              {shown.length
                ? <Results places={shown} from={location} openFirst={wantsOpen(query) && !onlyOpen} now={now} selected={selected} onSelect={setSelected} saved={saved} onSave={save} onGo={showWay} />
                : answer.places.length
                ? <Problem title="No match for this filter" text={onlyOpen ? "None of these places list hours that say they are open now." : "None of these places list a phone number."} action={`Show all ${answer.places.length}`} onAction={() => { setOnlyOpen(false); setOnlyPhone(false); }} />
                : <Problem title="Nothing listed here" text="The free map may be missing some places." action={wider ? `Search within ${distance(wider)}` : "Try another word"} onAction={() => (wider ? setRadius(wider) : typeNeed())} />}
            </div>
            {options.length > 1 && (
              <label className="mt-6 flex items-center gap-3">
                <span className="shrink-0">Wrong area?</span>
                <select value={options.findIndex((o) => o === location)} onChange={(e) => { const o = options[Number(e.target.value)]; placeLink.current = { near: o.label, at: `${o.lat.toFixed(4)},${o.lon.toFixed(4)}` }; setLocation(o); }} className="min-h-11 w-full min-w-0 rounded-xl bg-white px-2 text-asphalt">
                  {options.map((o, i) => <option key={i} value={i}>{o.label}</option>)}
                </select>
              </label>
            )}
            <p className="mt-5 px-1 text-sm">Source: {answer.source}. Distances are straight lines, and walking times are estimates.</p>
          </>
        ))}
      </main>
     </div>
    </div>
  );
}

/** Tells a photo card where the cursor is, so it can lean that way. Fingers don't lean it. */
function lean(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType === "touch") return;
  const card = e.currentTarget, box = card.getBoundingClientRect();
  card.style.setProperty("--ry", `${(((e.clientX - box.left) / box.width - 0.5) * 16).toFixed(1)}deg`);
  card.style.setProperty("--rx", `${((0.5 - (e.clientY - box.top) / box.height) * 12).toFixed(1)}deg`);
}

/** A line with stops, like the results. */
function Logo() {
  return <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8"><path d="M8 7v18M17 8h11M17 24h7" className="stroke-white stroke-3" /><circle cx="8" cy="8" r="5" className="fill-white" /><circle cx="8" cy="24" r="5" className="fill-white" /></svg>;
}

function Tick() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="size-8 shrink-0 fill-none stroke-current stroke-4"><path d="m4 13 5 5L20 6" /></svg>;
}

function Target() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 shrink-0 fill-none stroke-current stroke-2"><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="1.5" className="fill-current" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" /></svg>;
}
