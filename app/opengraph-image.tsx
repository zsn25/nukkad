import { ImageResponse } from "next/og";
import { NAME, TAGLINE } from "../lib/brand.ts";

// The picture shown when someone shares a link to the app.
export const alt = `${NAME}. ${TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", padding: 28, background: "#0b4fa0", color: "#fff" }}>
      <div style={{ width: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 56, border: "6px solid #fff", borderRadius: 48 }}>
        <div style={{ display: "flex", fontSize: 44 }}>{NAME}</div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 96, lineHeight: 1.15 }}>
          <span>Say what you need.</span>
          <span style={{ color: "#fff" }}>See who's near.</span>
        </div>
      </div>
    </div>,
    size,
  );
}
