"use client";

import { useEffect, useRef } from "react";
import { type OpenState, openState, sameTimeZone } from "../lib/hours.ts";
import { examplePhoto } from "../lib/credits.ts";
import { hoursLink, type Place, type Point, wayTo } from "../lib/places.ts";

/** Rounded, because "about 170 m" in a straight line is as exact as we can honestly be. */
export const distance = (metres: number) => (metres < 995 ? `${Math.max(10, Math.round(metres / 10) * 10)} m` : `${(metres / 1000).toFixed(1).replace(".0", "")} km`);

/** Open, closed or unknown (null) right now, if this device's clock fits the place. */
export const stateOf = (p: Place, now: Date) => (sameTimeZone(p.lon, now) ? openState(p.hours, now) : null);

type Go = { onGo: (p: Place, number?: number) => void };
type Saving = { saved: Place[]; onSave: (p: Place) => void };
type Props = { places: Place[]; from: Point; openFirst: boolean; now: Date; selected: string | null; onSelect: (id: string) => void } & Saving & Go;

export default function Results({ places, from, openFirst, now, selected, onSelect, saved, onSave, onGo }: Props) {
  // The number is the place's position by distance, the same as on its map pin.
  const rows = places.map((place, i) => ({ place, state: stateOf(place, now), number: i + 1 }));
  const known = rows.filter((r) => r.state).length;
  const list = (some: typeof rows) => (
    <ol className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-1">
      {some.map(({ place, state, number }) => <PlaceRow key={place.id} place={place} state={state} number={number} from={from} selected={place.id === selected} onSelect={onSelect} saved={saved.some((p) => p.id === place.id)} onSave={onSave} onGo={onGo} />)}
    </ol>
  );
  if (!openFirst) return list(rows);

  const groups = [
    { title: "Open now", rows: rows.filter((r) => r.state?.open) },
    { title: "Hours unknown", rows: rows.filter((r) => !r.state) },
    { title: "Closed now", rows: rows.filter((r) => r.state && !r.state.open) },
  ];
  return (
    <>
      <p className="mb-4">{known ? `Only ${known} of these ${rows.length} list their hours. Open ones come first. For the rest, tap “Hours”.` : "None of these list their hours. Tap “Hours” before you go."}</p>
      {groups.filter((g) => g.rows.length).map((g) => (
        <section key={g.title} className="mb-7">
          <h3 className="painted mb-2 text-2xl">{g.title}</h3>
          {list(g.rows)}
        </section>
      ))}
    </>
  );
}

type RowProps = { place: Place; state: OpenState | null; number?: number; from: Point | null; selected?: boolean; onSelect?: (id: string) => void; saved: boolean; onSave: (p: Place) => void } & Go;

/** One place: how far, what it is, and what you can do next. Also used, without a number, in the saved list. */
export function PlaceRow({ place: p, state, number, from, selected = false, onSelect, saved, onSave, onGo }: RowProps) {
  const row = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (selected) row.current?.scrollIntoView({ block: "nearest" });
  }, [selected]);
  const round = "flex size-11 shrink-0 items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/30";
  const about = (
    <>
      {number && <span className="shrink-0 text-2xl leading-none opacity-90">{number}</span>}
      <span className="line-clamp-2 min-w-0 flex-1 text-xl leading-tight wrap-anywhere group-hover:underline">{p.name}</span>
      {from && <span className="shrink-0 text-lg leading-none whitespace-nowrap">{distance(p.distance)}</span>}
    </>
  );
  const board = `shopsign paint-${selected ? "on" : ((number ?? 1) - 1) % 3} flex min-h-11 w-full items-center gap-2.5 rounded-t-2xl py-1 pr-3.5 pl-6 text-left select-none`;
  const photo = p.photo?.url ?? examplePhoto(p.type, number ?? p.id.length + p.name.length);
  return (
    // On phones the map stays at the top, so leave room for it when scrolling here.
    <li ref={row} className="scroll-mt-[calc(max(27dvh,12rem)+0.5rem)] scroll-mb-4 lg:scroll-mt-4">
      <article className={`overflow-hidden rounded-2xl bg-[#262a31] shadow-lg shadow-black/40 ${selected ? "ring-4 ring-pick" : ""}`}>
        {onSelect
          ? <button type="button" onClick={() => onSelect(p.id)} aria-pressed={selected} className={`group ${board}`}>{about}</button>
          : <div className={board}>{about}</div>}
        <div className="px-3 py-2.5">
          <div className="flex gap-3">
            {photo && (
              <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-white/10">
                {/* If a photo can't load, the card stays plain and readable. */}
                <img src={photo} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} className="size-full object-cover" />
                <span className="absolute inset-x-0 bottom-0 bg-black/75 py-0.5 text-center text-[0.6875rem] font-semibold">{p.photo ? "Real photo" : "Example photo"}</span>
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="truncate leading-snug first-letter:uppercase">{p.address ?? p.type}</p>
              <Status state={state} listed={p.hours} />
              {from && <Fact path="M9 2.500a1.200 1.200 0 1 0 .1 0M6 14.500l2-4-1.500-2.500.5-3 3 1.500 2.500.5M8 10.500l2.500 1.500.5 2.500M7 5L4.500 6.500V9">{wayTo(from, p)}</Fact>}
            </div>
          </div>
          {p.photo && <a href={p.photo.page} target="_blank" rel="noreferrer" className="relative mt-1.5 block truncate text-xs text-white/80 underline underline-offset-2 after:absolute after:-inset-y-2.5 after:inset-x-0">Photo by {p.photo.by}, {p.photo.license}</a>}
          <div className="mt-2 flex gap-1.5">
            <button type="button" aria-label={`Directions to ${p.name}`} onClick={() => onGo(p, number)} className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-3 font-extrabold text-asphalt transition-colors select-none hover:bg-line"><Mark path="M8 1.500l6.500 6.500L8 14.500 1.500 8zM6 10V7.500h4M8.500 5.500l2 2-2 2" />Directions</button>
            {p.phone && <a href={`tel:${p.phone.split(";")[0].replace(/[^\d+]/g, "")}`} aria-label={`Call ${p.name}`} title="Call" className={round}><Mark path="M3 2h3l1.500 3.500L6 7q1 2 3 3l1.500-1.500L14 10v3q0 1-1 1Q3 13 2 3q0-1 1-1z" /></a>}
            {!p.hours && !p.name.startsWith("Unnamed") && <a href={hoursLink(p)} target="_blank" rel="noreferrer" aria-label={`Check hours of ${p.name} on Google Maps`} title="Check hours" className={round}><Mark path="M8 1.500a6.500 6.500 0 1 0 .1 0M8 4.500V8l2.500 2" /></a>}
            {p.website && <a href={p.website} target="_blank" rel="noreferrer" aria-label={`Website of ${p.name}`} title="Website" className={round}><Mark path="M8 1.500a6.500 6.500 0 1 0 .1 0M1.500 8h13M8 1.500q-5 6.500 0 13M8 1.500q5 6.500 0 13" /></a>}
            <button type="button" aria-pressed={saved} aria-label={`Save ${p.name}`} title={saved ? "Remove from saved" : "Save"} onClick={() => onSave(p)} className={round}>
              <svg viewBox="0 0 24 24" aria-hidden="true" className={`size-5 stroke-current stroke-2 ${saved ? "fill-current" : "fill-none"}`}><path d="M6 3h12v18l-6-5-6 5z" strokeLinejoin="round" /></svg>
            </button>
          </div>
        </div>
      </article>
    </li>
  );
}

const Mark = ({ path }: { path: string }) => <svg viewBox="0 0 16 16" aria-hidden="true" className="size-5 shrink-0 fill-none stroke-current stroke-[1.6]"><path d={path} strokeLinecap="round" strokeLinejoin="round" /></svg>;

const Fact = ({ path, look = "", children }: { path: string; look?: string; children: React.ReactNode }) => <span className={`flex items-start gap-1.5 leading-snug ${look}`}><Mark path={path} /><span className="min-w-0 wrap-anywhere">{children}</span></span>;

/** Always words plus an icon, so colour is never the only sign. */
function Status({ state, listed }: { state: OpenState | null; listed: string | null }) {
  const note = state?.note && `, ${state.note}`;
  if (state?.open) return <Fact path="M3 8.500l3.500 3.500L13 5" look="font-bold text-park">Open now{note}</Fact>;
  if (state) return <Fact path="M4 4l8 8M12 4l-8 8" look="font-bold">Closed now{note}</Fact>;
  return <Fact path="M8 1.500a6.500 6.500 0 1 0 .1 0M8 4.500V8l2.500 2">{listed ? `Listed hours: ${listed}` : "Hours not listed"}</Fact>;
}

/** Empty cards in the same shape as the real ones. */
export function Loading({ text }: { text: string }) {
  return (
    <div role="status">
      <p className="painted mb-4 text-3xl">{text}</p>
      <div aria-hidden="true" className="wait space-y-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-2xl bg-black/45">
            <div className={`shopsign paint-${i} h-12 rounded-t-2xl opacity-60`} />
            <div className="p-3"><div className="flex gap-3"><div className="size-22 rounded-xl bg-white/20" /><div className="h-5 w-1/2 rounded bg-white/20" /></div><div className="mt-2.5 h-11 rounded-full bg-white/20" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
