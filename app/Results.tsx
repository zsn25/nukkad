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
    <ol className="space-y-4">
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
  const action = "flex min-h-12 min-w-0 flex-1 basis-24 items-center justify-center gap-1.5 rounded-full bg-white/20 px-3 font-bold backdrop-blur-sm transition-colors select-none hover:bg-white/30";
  const about = (
    <>
      {number && <span className="shrink-0 text-3xl leading-none opacity-90">{number}</span>}
      <span className="min-w-0 flex-1 text-[1.4rem] leading-[1.15] wrap-anywhere group-hover:underline">{p.name}</span>
      {from && <span className="shrink-0 text-2xl leading-none whitespace-nowrap">{distance(p.distance)}</span>}
    </>
  );
  const board = `shopsign paint-${selected ? "on" : ((number ?? 1) - 1) % 3} flex min-h-17 w-full items-center gap-3 rounded-t-2xl py-3 pr-4 pl-6 text-left select-none`;
  const example = p.photo ? null : examplePhoto(p.type, number ?? p.id.length + p.name.length);
  const tag = "absolute right-2 bottom-2 max-w-[calc(100%-1rem)] rounded-lg bg-black/60 text-xs font-semibold";
  return (
    // On phones the map stays at the top, so leave room for it when scrolling here.
    <li ref={row} className="scroll-mt-[calc(max(36dvh,13rem)+0.5rem)] scroll-mb-4 lg:scroll-mt-4">
      <article className={`group/card relative isolate overflow-hidden rounded-2xl bg-asphalt shadow-lg shadow-black/40 ${selected ? "ring-4 ring-pick" : ""}`}>
        {onSelect
          ? <button type="button" onClick={() => onSelect(p.id)} aria-pressed={selected} className={`group ${board}`}>{about}</button>
          : <div className={board}>{about}</div>}
        <div className="relative isolate">
        {(p.photo || example) && (
          <>
            {/* If a photo can't load, the card stays plain and readable. */}
            <img src={p.photo?.url ?? example!} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} className="absolute inset-x-0 top-0 -z-10 h-72 w-full object-cover transition-transform duration-500 group-hover/card:scale-105 motion-reduce:scale-100!" />
            <span className="absolute inset-0 -z-10 bg-linear-to-b from-black/10 from-[6rem] via-black/80 via-[11.5rem] to-[#15171b] to-[18rem]" />
          </>
        )}
        {p.photo
          ? <div className="relative h-40"><a href={p.photo.page} target="_blank" rel="noreferrer" className={`${tag} flex items-center gap-1 px-2 py-1 after:absolute after:-inset-2.5 hover:underline`}><Mark path="M2 5h3l1-2h4l1 2h3v8H2zM8 6.500a2.300 2.300 0 1 0 .1 0" /><span className="line-clamp-2">Real photo by {p.photo.by}, {p.photo.license}</span></a></div>
          : example && <div className="relative h-40"><span className={`${tag} px-2 py-1`}>Example photo</span></div>}
        <div className="p-4">
          <p className="text-lg leading-snug wrap-anywhere first-letter:uppercase">{p.address ?? p.type}</p>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
            <Status state={state} listed={p.hours} />
            {from && <Fact path="M9 2.500a1.200 1.200 0 1 0 .1 0M6 14.500l2-4-1.500-2.500.5-3 3 1.500 2.500.5M8 10.500l2.500 1.500.5 2.500M7 5L4.500 6.500V9">{wayTo(from, p)}</Fact>}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" aria-label={`Directions to ${p.name}`} onClick={() => onGo(p, number)} className="flex min-h-12 flex-1 basis-32 items-center justify-center gap-1.5 rounded-full bg-white px-3 font-extrabold text-asphalt transition-colors select-none hover:bg-line"><Mark path="M8 1.500l6.500 6.500L8 14.500 1.500 8zM6 10V7.500h4M8.500 5.500l2 2-2 2" />Directions</button>
            {p.phone && <a href={`tel:${p.phone.split(";")[0].replace(/[^\d+]/g, "")}`} aria-label={`Call ${p.name}`} className={action}><Mark path="M3 2h3l1.500 3.500L6 7q1 2 3 3l1.500-1.500L14 10v3q0 1-1 1Q3 13 2 3q0-1 1-1z" />Call</a>}
            {!p.hours && !p.name.startsWith("Unnamed") && <a href={hoursLink(p)} target="_blank" rel="noreferrer" aria-label={`Check hours of ${p.name} on Google Maps`} className={action}><Mark path="M8 1.500a6.500 6.500 0 1 0 .1 0M8 4.500V8l2.500 2" />Hours</a>}
            {p.website && <a href={p.website} target="_blank" rel="noreferrer" aria-label={`Website of ${p.name}`} className={action}><Mark path="M8 1.500a6.500 6.500 0 1 0 .1 0M1.500 8h13M8 1.500q-5 6.500 0 13M8 1.500q5 6.500 0 13" />Website</a>}
            <button type="button" aria-pressed={saved} aria-label={`Save ${p.name}`} title={saved ? "Remove from saved" : "Save"} onClick={() => onSave(p)} className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/30">
              <svg viewBox="0 0 24 24" aria-hidden="true" className={`size-6 stroke-current stroke-2 ${saved ? "fill-current" : "fill-none"}`}><path d="M6 3h12v18l-6-5-6 5z" strokeLinejoin="round" /></svg>
            </button>
          </div>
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
            <div className={`shopsign paint-${i} h-17 rounded-t-2xl opacity-60`} />
            <div className="p-4"><div className="h-5 w-3/5 rounded bg-white/20" /><div className="mt-5 h-12 rounded-full bg-white/20" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
