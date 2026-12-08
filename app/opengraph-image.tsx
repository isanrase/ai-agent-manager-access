import { ImageResponse } from "next/og";

export const alt = "Free AI Agent Manager certification by Ismael Ramírez";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: "#f4f7fb",
          color: "#122033",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: "#003BC8",
              color: "#00C9A7",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
              fontWeight: 700,
              fontFamily: "sans-serif",
            }}
          >
            IR
          </div>
          <div style={{ display: "flex", fontSize: 28, fontFamily: "sans-serif" }}>
            AI Agent Manager
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 76, lineHeight: 1, letterSpacing: -2 }}>
          <div style={{ display: "flex" }}>Free access to the</div>
          <div style={{ display: "flex", color: "#003BC8" }}>AI Agent Manager</div>
          <div style={{ display: "flex" }}>
            certification
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 28, fontFamily: "sans-serif", color: "#5c6d82" }}>
          Follow @xIsmaelRamirez · created by Ismael Ramírez · CertiProf
        </div>
      </div>
    ),
    { ...size },
  );
}
