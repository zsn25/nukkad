"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { distanceMetres, type Place, type Point } from "../lib/places.ts";
import { type By, googleLink, howLong, type Route, type Step, tooFar } from "../lib/route.ts";
import Problem from "./Problem.tsx";
import { distance } from "./Results.tsx";

const RouteMap = dynamic(() => import("./RouteMap.tsx"), { ssr: false, loading: () => <div className="size-full bg-asphalt" /> });

export type Start = Point & { label: string };
type Props = { place: Place; paint: number; from: Start | null; onClose: () => void };
type Found = Route | "loading" | "failed";

const WAYS: { by: By; label: string }[] = [{ by: "foot", label: "Walk" }, { by: "car", label: "Drive" }];

/** How to get to one place: the route on the map, the time, and each turn in words. */
export default function Directions({ place, paint, from, onClose }: Props) {
  const [start, setStart] = useState(from);
  const [by, setBy] = useState<By>("foot");
  const [found, setFound] = useState<Record<By, Found>>({ foot: "loading", car: "loading" });
  const [focus, setFocus] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => { window.scrollTo(0, 0); }, []);

  useEffect(() => {
    if (!start) return;
    const stop = new AbortController();
    setFound({ foot: "loading", car: "loading" });
    setFocus(null);
    setBy(distanceMetres(start.lat, start.lon, place.lat, place.lon) > 2000 ? "car" : "foot");
    for (const way of ["foot", "car"] as const) {
      fetch(`/api/route?from=${start.lat},${start.lon}&to=${place.lat},${place.lon}&by=${way}`, { signal: stop.signal })
        .then(async (res) => { if (!res.ok) throw new Error(); return (await res.json()) as Route; })
        .then((route) => setFound((f) => ({ ...f, [way]: route })))
        .catch(() => { if (!stop.signal.aborted) setFound((f) => ({ ...f, [way]: "failed" })); });
    }
    return () => stop.abort();
  }, [start, place, attempt]);

  function fromHere() {
    setBlocked(false);
    if (!navigator.geolocation) return setBlocked(true);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setLocating(false); setStart({ lat: coords.latitude, lon: coords.longitude, label: "your location" }); },
      () => { setLocating(false); setBlocked(true); },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
    );
  }

  const now = found[by];
  const route = typeof now === "object" ? now : null;
  const far = start !== null && tooFar(start, place);
  const google = (look: string, words: string) => <a href={googleLink(place, by)} target="_blank" rel="noreferrer" className={`flex min-h-14 items-center justify-center gap-2 rounded-full px-5 text-lg font-extrabold transition-colors select-none ${look}`}>{words}</a>;

  return (
    <div className="on-sign bg-asphalt text-white lg:h-dvh lg:overflow-hidden lg:bg-transparent lg:p-4">
      <div className="contents lg:relative lg:z-20 lg:flex lg:h-full lg:w-[30rem] lg:flex-col lg:overflow-hidden lg:rounded-3xl lg:shadow-2xl lg:shadow-black/60">
        <header className="flex items-center gap-2 p-2 lg:bg-asphalt lg:p-4">
          <button type="button" autoFocus onClick={onClose} aria-label="Back to the list" title="Back to the list" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/30"><svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 fill-none stroke-current stroke-[2.5]"><path d="M20 12H5M11 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
          <h1 className={`shopsign paint-${paint} flex min-h-14 min-w-0 flex-1 items-center rounded-2xl py-2 pr-4 pl-7 text-[1.35rem] leading-[1.15] wrap-anywhere`}><span><span className="sr-only">Directions to </span>{place.name}</span></h1>
        </header>

        <div className="sticky top-0 z-10 h-[42dvh] min-h-60 lg:fixed lg:inset-0 lg:-z-10 lg:h-dvh">
          <RouteMap from={start} to={place} line={route?.line ?? null} walking={by === "foot"} focus={focus === null ? null : (route?.steps[focus]?.at ?? null)} />
          <span aria-hidden="true" className="absolute inset-x-0 -bottom-px h-5 rounded-t-3xl bg-asphalt lg:hidden" />
        </div>

        <main className="min-h-[55dvh] px-3 pb-12 sm:px-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:bg-asphalt">
          {start && !far && (
            <div role="group" aria-label="How you travel" className="grid grid-cols-2 gap-1 rounded-full bg-white/15 p-1">
              {WAYS.map((w) => {
                const r = found[w.by];
                return (
                  <button key={w.by} type="button" aria-pressed={by === w.by} onClick={() => { setBy(w.by); setFocus(null); }} className={`flex min-h-12 items-center justify-center gap-2 rounded-full px-3 text-lg font-bold select-none ${by === w.by ? "bg-pick text-asphalt" : "hover:bg-white/20"}`}>
                    {w.label}{typeof r === "object" && <span className="font-extrabold">{howLong(r.seconds)}</span>}
                  </button>
                );
              })}
            </div>
          )}

          {!start || far
            ? <Ask title={far ? "This place is far away" : "Where do you start?"} text={far ? "It is more than 200 km from the start, so Google Maps will do this better." : "Use your location to see the route and every turn."} />
            : now === "failed"
            ? <div className="mt-4"><Problem title="We couldn't get this route" text="The free route service isn't answering, or no path is mapped here. You can still use Google Maps below." action="Try again" onAction={() => setAttempt((n) => n + 1)} /></div>
            : !route
            ? <div role="status" className="mt-5"><p className="painted text-3xl">Finding the way…</p><div aria-hidden="true" className="wait mt-4 space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-14 rounded-2xl bg-white/15" />)}</div></div>
            : (
              <div className="mt-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-1 px-1">
                <p role="status" className="painted text-6xl leading-[0.9]">{howLong(route.seconds)}</p>
                <p className="text-right text-lg leading-snug"><strong className="block text-2xl leading-tight font-extrabold">{distance(route.metres)}</strong>{by === "foot" ? "on foot" : "without traffic"}</p>
              </div>
            )}

          <p className="mt-4 px-1 text-lg">{start && <>From {start.label}. </>}{blocked && <strong role="alert">We couldn't get your location. Allow it in your browser, then try again.</strong>}</p>
          <div className="mt-3 grid gap-2">
            {start?.label !== "your location" && <button type="button" onClick={fromHere} disabled={locating} className="min-h-14 rounded-full bg-white/15 px-5 text-lg font-bold transition-colors select-none hover:bg-white/30">{locating ? "Finding your location…" : "Start from my location"}</button>}
            {google("bg-white text-asphalt hover:bg-line", "Start in Google Maps")}
            <p className="px-1 text-sm">Google Maps guides you live, from where you are standing.</p>
          </div>

          {route && start && !far && (
            <>
              <h2 className="painted mt-7 mb-3 px-1 text-3xl">Every turn</h2>
              <ol className="steps relative">
                {route.steps.map((s, i) => (
                  <li key={`${by}${i}`}>
                    <button type="button" aria-pressed={focus === i} onClick={() => setFocus(focus === i ? null : i)} className={`flex min-h-16 w-full items-center gap-4 rounded-2xl p-2 text-left transition-colors ${focus === i ? "bg-white/20" : "hover:bg-white/10"}`}>
                      <span className={`turn shopsign relative flex size-13 shrink-0 items-center justify-center rounded-xl paint-${focus === i ? "on" : s.turn === "arrive" ? 1 : 0}`}><Arrow turn={s.turn} /></span>
                      <span className="min-w-0 flex-1 text-lg leading-snug font-bold wrap-anywhere">{s.text}</span>
                      {s.turn !== "arrive" && <span className="shrink-0 font-semibold whitespace-nowrap">{distance(s.metres)}</span>}
                    </button>
                  </li>
                ))}
              </ol>
              {route.short > 40 && <p className="mt-3 px-1">The mapped path stops about {distance(route.short)} from the place. Ask someone nearby for the last part.</p>}
              <p className="mt-5 px-1 text-sm">Tap a turn to see it on the map. Route by OSRM and FOSSGIS from OpenStreetMap. Times are estimates, and roads can change.</p>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

const Ask = ({ title, text }: { title: string; text: string }) => <div className="mt-2 px-1"><p className="painted text-4xl leading-tight">{title}</p><p className="mt-1 text-lg">{text}</p></div>;

function Arrow({ turn }: { turn: Step["turn"] }) {
  const paths: Record<Step["turn"], string> = {
    straight: "M12 21V4M6 10l6-6 6 6",
    right: "M6 21v-8q0-4 4-4h9M14 4l5 5-5 5",
    left: "M18 21v-8q0-4-4-4H5M10 4L5 9l5 5",
    back: "M7 21V9q0-5 5-5t5 5v7M12 12l5 5 5-5",
    arrive: "M12 21s7-6.500 7-12A7 7 0 0 0 5 9c0 5.500 7 12 7 12M12 8v2",
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="size-8 fill-none stroke-current stroke-[2.8]"><path d={paths[turn]} strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
