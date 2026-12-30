"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";
import type { Place } from "../lib/places.ts";
import { baseMap, panel } from "./base-map.ts";

type Props = {
  center: { lat: number; lon: number };
  places: Place[];
  selected: string | null;
  onSelect: (id: string) => void;
  onMove: (lat: number, lon: number) => void;
};

const APART = 46; // pins closer than this many pixels would cover each other, so they share one pin
const TOUCH = 24; // a tap this many pixels from a pin still counts, so pins are easy to hit

/** A map pin with the same number and paint as in the list. "+2" means two more places share the pin. */
const pin = (index: number, more: number, chosen = false) => L.divIcon({
  className: `pin ${chosen ? "pin-chosen paint-on" : `paint-${index % 3}`}`, iconSize: [36, 44], iconAnchor: [18, 44],
  html: `<b>${index + 1}</b>${more ? `<i>+${more}</i>` : ""}`,
});
type Group = { spot: L.Point; index: number; members: Place[] };

export default function PlaceMap({ center, places, selected, onSelect, onMove }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const pins = useRef<L.LayerGroup | null>(null);
  const draw = useRef(() => {});
  const groups = useRef<Group[]>([]);
  const latest = useRef({ places, onSelect, onMove });
  useEffect(() => { latest.current = { places, onSelect, onMove }; });

  // Create the map once.
  useEffect(() => {
    const m = baseMap(box.current!, [center.lat, center.lon]);
    m.on("click", (e) => {
      // A pin stands above its point, so measure from the middle of its head as well.
      const away = (g: Group) => Math.min(g.spot.distanceTo(e.layerPoint), g.spot.subtract([0, 26]).distanceTo(e.layerPoint));
      const near = groups.current.filter((g) => away(g) <= TOUCH).sort((a, b) => away(a) - away(b))[0];
      if (near && near.members.length > 1 && m.getZoom() < 18) {
        const bounds = L.latLngBounds(near.members.map((p): L.LatLngTuple => [p.lat, p.lon]));
        return void m.fitBounds(bounds, { paddingTopLeft: [panel() + 50, 110], paddingBottomRight: [70, 50], maxZoom: Math.min(18, m.getZoom() + 3) });
      }
      if (near) return latest.current.onSelect(near.members[0].id);
      const point = e.latlng.wrap();
      latest.current.onMove(point.lat, point.lng);
    });
    m.on("zoomend", () => draw.current()); // zooming in makes room for more pins
    pins.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => { m.remove(); map.current = null; };
  }, []);

  // Fit the view when the results or the location change.
  useEffect(() => {
    const points: L.LatLngTuple[] = [[center.lat, center.lon], ...places.slice(0, 8).map((p): L.LatLngTuple => [p.lat, p.lon])];
    map.current?.fitBounds(L.latLngBounds(points), { paddingTopLeft: [panel() + 34, panel() ? 108 : 96], paddingBottomRight: [64, panel() ? 48 : 14], maxZoom: 16, animate: false });
  }, [center, places.map((p) => p.id).join()]);

  // Draw the pins, the selected one last so it sits on top.
  useEffect(() => {
    draw.current = () => {
      const m = map.current;
      const layer = pins.current;
      if (!m || !layer) return;
      layer.clearLayers();
      const found: Group[] = [];
      places.forEach((p, index) => {
        const spot = m.latLngToLayerPoint([p.lat, p.lon]);
        const beside = p.id !== selected && found.find((g) => g.members[0].id !== selected && g.spot.distanceTo(spot) < APART);
        if (beside) beside.members.push(p);
        else found.push({ spot, index, members: [p] });
      });
      groups.current = found;
      for (const { index, members: [p, ...more] } of found) {
        if (p.id === selected) continue;
        L.marker([p.lat, p.lon], { icon: pin(index, more.length), interactive: false, keyboard: false }).addTo(layer);
      }
      L.circleMarker([center.lat, center.lon], { radius: 7, color: "#2b2f36", weight: 5, fillColor: "#fff", fillOpacity: 1, interactive: false }).addTo(layer);
      const i = places.findIndex((p) => p.id === selected);
      if (i < 0) return;
      const label = document.createElement("span");
      label.textContent = places[i].name; // plain text, so a business name can't add code to the page
      L.marker([places[i].lat, places[i].lon], { icon: pin(i, 0, true), interactive: false, keyboard: false, zIndexOffset: 1000 })
        .bindTooltip(label, { permanent: true, direction: "top", offset: [0, -56] })
        .addTo(layer);
    };
    draw.current();
  }, [center, places, selected]);

  // Bring the selected place to the middle of the part you can see.
  useEffect(() => {
    const chosen = places.find((p) => p.id === selected);
    if (!chosen) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const m = map.current;
    if (!m) return;
    const middle = m.project([chosen.lat, chosen.lon]).subtract([panel() / 2, 20]);
    m.panTo(m.unproject(middle), { animate: !still });
  }, [center, places, selected]);

  return <div ref={box} className="isolate size-full" role="region" aria-label="Map of the results. Tap a pin to select a place, or tap elsewhere to search from that point." />;
}
