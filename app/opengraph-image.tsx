import { readFile } from "node:fs/promises";
import path from "node:path";

import { ImageResponse } from "next/og";

export const alt = "CertiProf AI Governance Professional certification (AIGPC™)";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function dataUri(file: string): Promise<string> {
  const bytes = await readFile(path.join(process.cwd(), "public", "brand", file));
  return "data:image/png;base64," + bytes.toString("base64");
}

export default async function OpenGraphImage() {
  const [logo, ansi, itcc] = await Promise.all([
    dataUri("certiprof-logo-white.png"),
    dataUri("ansi-member.png"),
    dataUri("itcc-member.png"),
  ]);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #05092D 0%, #05092D 55%, #003BC8 140%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <img src={logo} width={300} height={60} alt="CertiProf" />
        <div style={{ display: "flex", flexDirection: "column", fontSize: 76, fontWeight: 700, lineHeight: 1.02, letterSpacing: -2 }}>
          <div style={{ display: "flex", color: "#14C4ED", fontSize: 30, letterSpacing: 4, marginBottom: 18 }}>AIGPC™ CERTIFICATION</div>
          <div style={{ display: "flex" }}>AI Governance</div>
          <div style={{ display: "flex" }}>Professional</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 22, background: "#FFFFFF", borderRadius: 16, padding: "10px 22px" }}>
            <img src={ansi} width={136} height={56} alt="ANSI Member" />
            <img src={itcc} width={83} height={56} alt="ITCC" />
          </div>
          <div style={{ display: "flex", fontSize: 24, color: "#C9D6F2" }}>ANSI Member · IT Certification Council Member</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
