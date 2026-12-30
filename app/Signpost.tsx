"use client";

import { useEffect, useRef } from "react";
import Icon from "./Icon.tsx";

type Board = { icon: string; label: string; query: string };
type Props = { boards: Board[]; chosen: string; onPick: (query: string) => void };

/** How each board leans from flat, in degrees, so the post looks like people added boards over the years. */
const LEAN = [14, -20, 24, -12, 18, -26, 10, -16];

/** Hand-cut boards are not all the same length. */
const LONG = [1, 0.86, 0.9, 0.95, 1.02, 0.92, 1];

/** A street signpost in 3D. Drag to turn it, tap a board to search. Both sides of every board can be read. */
export default function Signpost({ boards, chosen, onPick }: Props) {
  const stage = useRef<HTMLUListElement>(null);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const spin = useRef({ turn: -300, speed: 0 }); // starts turned away, then swings round once

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) spin.current.turn = 0;
    const start = performance.now();
    let frame = 0;
    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      const s = spin.current;
      if (!drag.current) {
        // Pull towards the nearest half turn, where every board can be read, with some swing left in it.
        const home = Math.round((s.turn + s.speed * 12) / 180) * 180;
        s.speed = (s.speed + (home - s.turn) * 0.006) * 0.93;
        s.turn += s.speed;
      }
      const sway = still ? 0 : Math.sin((now - start) / 1900) * 5; // a light wind
      stage.current?.querySelectorAll<HTMLElement>("[data-board]").forEach((el, i) => {
        const side = i % 2 ? 180 : 0; // boards point right and left in turn
        el.style.transform = `rotateY(${(s.turn + side + LEAN[i % LEAN.length] + sway * (i % 3 ? 1 : 0.6)).toFixed(2)}deg)`;
      });
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="signpost relative mx-auto touch-pan-y cursor-grab select-none active:cursor-grabbing"
      onPointerDown={(e) => { drag.current = { x: e.clientX, moved: false }; }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const by = e.clientX - d.x;
        if (!d.moved && Math.abs(by) < 6) return;
        if (!d.moved) e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, moved: true };
        spin.current.speed = by * 0.5;
        spin.current.turn += by * 0.5;
      }}
      onPointerUp={() => { const moved = drag.current?.moved; setTimeout(() => { drag.current = null; }, moved ? 30 : 0); }}
      onPointerCancel={() => { drag.current = null; }}
      onPointerLeave={(e) => { if (!e.currentTarget.hasPointerCapture(e.pointerId)) drag.current = null; }}>
      <ul ref={stage} aria-label="Signpost" className="pointer-events-none relative size-full transform-3d">
        <li aria-hidden="true" className="post" />
        {boards.map((b, i) => {
          const on = chosen === b.query;
          const face = <><Icon name={b.icon} className="size-6 sm:size-7" /><span>{b.label}</span></>;
          return (
            <li key={b.icon} data-board className="absolute left-1/2 h-14 transform-3d" style={{ top: `${5 + i * 12.6}%`, width: `calc(var(--board) * ${LONG[i % LONG.length]})`, transformOrigin: "0 50%" }}>
              <button type="button" aria-pressed={on} aria-label={b.label} onClick={() => { if (!drag.current?.moved) onPick(b.query); }} className={`board pointer-events-auto paint-${on ? "on" : i % 3}`}>
                {/* Layers of bare wood between the two painted sides give the board its thickness. */}
                {[-4, -2, 0, 2, 4].map((z) => <span key={z} aria-hidden="true" className="edge" style={{ transform: `translateZ(${z}px)` }} />)}
                <span className="face">{face}</span>
                <span aria-hidden="true" className="face face-back">{face}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
