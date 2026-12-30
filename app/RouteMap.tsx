"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";
import type { Point } from "../lib/places.ts";
import { baseMap, panel } from "./base-map.ts";

type Props = { from: Point | null; to: Point; line: [number, number][] | null; walking: boolean; focus: [number, number] | null };

/** The route on the street map: a painted line from the start to the pin. */
export default function RouteMap({ from, to, line, walking, focus }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const drawing = useRef<L.LayerGroup | null>(null);
  const spot = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const m = baseMap(box.current!, [to.lat, to.lon]);
    drawing.current = L.layerGroup().addTo(m);
    spot.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => { m.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const m = map.current;
    const layer = drawing.current;
    if (!m || !layer) return;
    layer.clearLayers();
    const end: L.LatLngTuple = [to.lat, to.lon];
    const start: L.LatLngTuple | null = from && [from.lat, from.lon];
    if (line && start) {
      // Thin dashes join the street to the exact start and end, where no path is mapped.
      const gap = { color: "#2b2f36", weight: 3, dashArray: "2 8", interactive: false };
      L.polyline([start, line[0]], gap).addTo(layer);
      L.polyline([line[line.length - 1], end], gap).addTo(layer);
      L.polyline(line, { color: "#fff", weight: 12, interactive: false }).addTo(layer);
      L.polyline(line, { color: "#0b4fa0", weight: 7, interactive: false, className: walking ? "" : "drive", ...(walking && { dashArray: "1 11" }) }).addTo(layer);
    }
    if (start) L.circleMarker(start, { radius: 8, color: "#2b2f36", weight: 5, fillColor: "#fff", fillOpacity: 1, interactive: false }).addTo(layer);
    L.marker(end, { icon: L.divIcon({ className: "pin pin-chosen paint-on", iconSize: [36, 44], iconAnchor: [18, 44], html: "" }), interactive: false, keyboard: false }).addTo(layer);
    m.fitBounds(L.latLngBounds([end, ...(start ? [start] : []), ...(line ?? [])]), { paddingTopLeft: [panel() + 40, 76], paddingBottomRight: [64, 56], maxZoom: 17, animate: false });
  }, [from, to, line, walking]);

  // Show the step that was tapped.
  useEffect(() => {
    const m = map.current;
    spot.current?.clearLayers();
    if (!m || !focus) return;
    L.circleMarker(focus, { radius: 12, color: "#2b2f36", weight: 4, fillColor: "#ffc72c", fillOpacity: 1, interactive: false }).addTo(spot.current!);
    const zoom = Math.max(17, m.getZoom());
    const middle = m.project(focus, zoom).subtract([panel() / 2, 0]);
    m.setView(m.unproject(middle, zoom), zoom, { animate: !matchMedia("(prefers-reduced-motion: reduce)").matches });
  }, [focus]);

  return <div ref={box} className="isolate size-full" role="region" aria-label="Map of the route" />;
}
