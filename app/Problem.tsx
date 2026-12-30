"use client";

import { useEffect, useState } from "react";

export type ProblemInfo = { title: string; text: string; action: string; wait?: number; onAction: () => void };

/** What happened, and one clear next step. `wait` is a countdown in seconds before trying again. */
export default function Problem({ title, text, action, wait = 0, onAction }: ProblemInfo) {
  const [left, setLeft] = useState(wait);
  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);
  return (
    <section className="rounded-2xl bg-white p-5 text-asphalt">
      <div role="alert">
        <h2 className="text-2xl leading-tight font-bold">{title}</h2>
        <p className="mt-2 text-lg leading-snug">{text}</p>
      </div>
      <button type="button" disabled={left > 0} onClick={onAction} className="mt-4 min-h-12 rounded-xl bg-sign px-6 text-lg font-bold text-white hover:underline focus-visible:outline-asphalt! disabled:bg-dust disabled:no-underline">
        {left > 0 ? `${action} in ${left} s` : action}
      </button>
    </section>
  );
}
