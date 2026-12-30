// Reads the common ways OpenStreetMap writes opening hours, such as
// "Mo-Fr 09:00-13:00,16:00-20:00; Su off". Anything unusual gives null ("hours unknown"),
// because a wrong "Open now" is worse than no answer.

const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const DAY = 24 * 60;
type Span = [number, number]; // minutes after midnight; the end can pass 24:00

function parseDays(text: string): number[] | null {
  const days: number[] = [];
  for (const part of text.split(",")) {
    const [from, to = from] = part.split("-").map((d) => DAYS.indexOf(d));
    if (from < 0 || to < 0) return null;
    for (let d = from; ; d = (d + 1) % 7) {
      days.push(d);
      if (d === to) break;
    }
  }
  return days;
}

function parseTimes(text: string): Span[] | null {
  if (text === "off" || text === "closed") return [];
  const spans: Span[] = [];
  for (const part of text.split(",")) {
    const m = part.match(/^(\d{1,2}):(\d\d)-(\d{1,2}):(\d\d)$/);
    if (!m) return null;
    const [h1, m1, h2, m2] = m.slice(1).map(Number);
    const start = h1 * 60 + m1;
    const end = h2 * 60 + m2;
    spans.push([start, end <= start ? end + DAY : end]); // "18:00-02:00" ends the next day
  }
  return spans;
}

/** Opening times for each day, Sunday first, or null if we can't be sure. */
export function parseHours(raw: string): Span[][] | null {
  const text = raw.replace(/"[^"]*"/g, "").trim();
  const week: Span[][] = DAYS.map(() => []);
  if (text === "24/7") return week.map(() => [[0, DAY]]);
  for (const rule of text.split(";").map((r) => r.trim().replace(/\s*([,-])\s*/g, "$1")).filter(Boolean)) {
    if (/^(PH|SH)\b/.test(rule)) continue; // public and school holidays: we don't know the dates
    const m = rule.replace(/,PH\b/, "").match(/^(?:([A-Z][a-z][A-Za-z,-]*):? )?(\S+)$/);
    if (!m) return null;
    const days = m[1] ? parseDays(m[1]) : DAYS.map((_, i) => i);
    const times = parseTimes(m[2]);
    if (!days || !times) return null;
    for (const d of days) week[d] = times; // a later rule replaces an earlier one
  }
  return week;
}

const clock = (minutes: number) => {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
};

export type OpenState = { open: boolean; note: string };

/** Is it open at this moment? `now` uses the phone's clock, so see `sameTimeZone`. */
export function openState(raw: string | null, now: Date): OpenState | null {
  const week = raw ? parseHours(raw) : null;
  if (!week) return null;
  const minute = now.getHours() * 60 + now.getMinutes();
  const today = week[now.getDay()];
  const lateLastNight = week[(now.getDay() + 6) % 7].map(([a, b]): Span => [a - DAY, b - DAY]);
  const current = [...today, ...lateLastNight].find(([a, b]) => minute >= a && minute < b);
  if (current) return { open: true, note: current[1] - current[0] >= DAY ? "24 hours" : `until ${clock(current[1])}` };
  const next = today.map(([a]) => a).filter((a) => a > minute).sort((a, b) => a - b)[0];
  return { open: false, note: next === undefined ? "" : `opens ${clock(next)}` };
}

/** The phone's clock is only right for places near the phone's own time zone. */
export function sameTimeZone(lon: number, now: Date): boolean {
  const difference = Math.abs(lon / 15 + now.getTimezoneOffset() / 60);
  return Math.min(difference, 24 - difference) < 2;
}
