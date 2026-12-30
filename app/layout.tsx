import type { Metadata, Viewport } from "next";
import "@fontsource-variable/overpass/index.css";
import "@fontsource/yatra-one/latin.css";
import "leaflet/dist/leaflet.css";
import { NAME, TAGLINE } from "../lib/brand.ts";
import "./globals.css";

export const metadata: Metadata = {
  title: `${NAME}. ${TAGLINE}`,
  description: "Find real shops and services around you by asking in plain words.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b4fa0" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-white font-sans text-base leading-normal text-tar">{children}</body>
    </html>
  );
}
