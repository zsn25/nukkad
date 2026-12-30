import L from "leaflet";

const PANEL = 512; // on wide screens the list covers this much of the left side
export const panel = () => (matchMedia("(min-width: 1024px)").matches ? PANEL : 0);

/** The street map that both the results and the directions are drawn on. */
export function baseMap(box: HTMLElement, center: L.LatLngTuple): L.Map {
  const m = L.map(box, { zoomControl: false }).setView(center, 14);
  L.control.zoom({ position: "bottomright" }).addTo(m);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(m);
  return m;
}
