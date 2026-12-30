"use client";

import { distanceMetres, type Place } from "../lib/places.ts";
import { PlaceRow, stateOf } from "./Results.tsx";

type Props = { places: Place[]; from: { lat: number; lon: number } | null; now: Date; onSave: (p: Place) => void; onClose: () => void; onGo: (p: Place) => void };

/** Places the person kept, nearest first when we know where they are. */
export default function Saved({ places, from, now, onSave, onClose, onGo }: Props) {
  const rows = from
    ? places.map((p) => ({ ...p, distance: Math.round(distanceMetres(from.lat, from.lon, p.lat, p.lon)) })).sort((a, b) => a.distance - b.distance)
    : places;
  return (
    <div className="on-sign min-h-dvh bg-asphalt text-white">
      <header className="px-4 pt-4">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
          <h1 className="painted text-3xl">Saved places</h1>
          <button type="button" autoFocus onClick={onClose} className="min-h-11 rounded-full bg-white/15 px-5 font-bold transition-colors hover:bg-white/30">Back</button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-5">
        {rows.length ? (
          <>
            <ul className="space-y-4">{rows.map((p) => <PlaceRow key={p.id} place={p} state={stateOf(p, now)} from={from} saved onSave={onSave} onGo={(place) => onGo(place)} />)}</ul>
            <p className="mt-6 text-sm">Saved in this browser only. Details are from the day you saved them, so check before a long trip.</p>
          </>
        ) : (
          <section className="place rounded-2xl bg-white p-5 text-asphalt">
            <h2 className="text-2xl font-bold">Nothing saved yet</h2>
            <p className="mt-2 text-lg">Tap the bookmark next to a place to keep it here.</p>
            <button type="button" onClick={onClose} className="mt-4 min-h-12 rounded-xl bg-sign px-6 text-lg font-bold text-white hover:bg-asphalt">Find a place</button>
          </section>
        )}
      </main>
    </div>
  );
}
