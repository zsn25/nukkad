import type { Place } from "./places.ts";

const KEY = "nukkad-saved"; // kept in this browser only, never sent anywhere

export function loadSaved(): Place[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((p) => p && typeof p.id === "string" && typeof p.name === "string" && Number.isFinite(p.lat) && Number.isFinite(p.lon)) : [];
  } catch {
    return [];
  }
}

/** Adds the place, or removes it if it was already saved. */
export function toggleSaved(list: Place[], place: Place): Place[] {
  return list.some((p) => p.id === place.id) ? list.filter((p) => p.id !== place.id) : [place, ...list];
}

export function keepSaved(list: Place[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage can be full or blocked. The list still works until the page closes.
  }
}
