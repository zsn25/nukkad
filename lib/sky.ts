export type Sky = "day" | "evening" | "night";

/** The street photo follows the time on the visitor's device. */
export function skyAt(hour: number): Sky {
  if (hour >= 19 || hour < 6) return "night";
  return hour >= 17 ? "evening" : "day";
}
