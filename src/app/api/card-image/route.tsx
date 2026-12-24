import { readFileSync } from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { isLocale } from "@/lib/i18n/dict";
import { growthDicts } from "@/lib/i18n/growth";

// Preview picture for a shared card link. Shows the name and the sender only, never the message.
const asset = (rel: string) => readFileSync(path.join(/* turbopackIgnore: true */ process.cwd(), rel));
const font = (f: string) => ({ name: f.startsWith("cyrillic") ? "InterCyrillic" : "Inter", data: asset(`assets/fonts/inter-${f}-normal.woff`), weight: 800 as const, style: "normal" as const });
const clip = (v: string | null) => (v ?? "").trim().slice(0, 40);

export async function GET(req: NextRequest) {
  if (process.env.CARD_ENABLED !== "1") return new Response("Not found", { status: 404 });
  const p = req.nextUrl.searchParams;
  const l = p.get("l");
  const t = growthDicts[isLocale(l) ? l : "bg"];
  const to = clip(p.get("n"));
  const from = clip(p.get("f"));
  const special = p.get("s") === "1";
  const balloon = (left: number | null, right: number | null, top: number, color: string, size: number) => (
    <div style={{ position: "absolute", top, ...(left !== null ? { left } : { right: right ?? 0 }), display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ width: size, height: size * 1.25, borderRadius: "50%", background: color, display: "flex" }} />
      <div style={{ width: 3, height: size * 0.9, background: "rgba(255,255,255,0.7)", display: "flex" }} />
    </div>
  );
  const cols = special ? ["#f5b942", "#ffd98a", "#fff1c9", "#e89b1c"] : ["#ff8fab", "#ffd54a", "#7bd3ea", "#b48cff"];
  const hero = `data:image/jpeg;base64,${asset("public/email/hero.jpg").toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Inter, InterCyrillic" }}>
        <img src={hero} alt="" width={1200} height={630} style={{ position: "absolute", inset: 0, objectFit: "cover" }} />
        <div style={{ position: "absolute", inset: 0, background: special ? "rgba(90,20,60,0.55)" : "rgba(60,10,30,0.5)", display: "flex" }} />
        {balloon(40, null, 40, cols[0], 120)}
        {balloon(170, null, 250, cols[1], 90)}
        {balloon(60, null, 400, cols[2], 70)}
        {balloon(null, 50, 50, cols[3], 110)}
        {balloon(null, 190, 280, cols[0], 85)}
        {balloon(null, 70, 410, cols[1], 75)}
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center", width: "100%", padding: "0 330px", color: "white" }}>
          <svg width="140" height="140" viewBox="0 0 64 64" style={{ display: "flex" }}>
            <rect x="29" y="6" width="6" height="14" rx="3" fill="#ffd54a" />
            <path d="M32 2c3 3 3 6 0 8-3-2-3-5 0-8z" fill="#ff9f1c" />
            <rect x="10" y="22" width="44" height="14" rx="5" fill="#fff" />
            <path d="M10 30c4 5 8 5 11 0 3 5 7 5 11 0 4 5 8 5 11 0 3 5 7 5 11 0v-3a5 5 0 0 0-5-5H15a5 5 0 0 0-5 5z" fill={special ? "#f5b942" : "#ff8fab"} />
            <rect x="6" y="36" width="52" height="20" rx="6" fill={special ? "#ffd98a" : "#ffb3c6"} />
            <rect x="6" y="44" width="52" height="4" fill="#fff" opacity="0.7" />
          </svg>
          <div style={{ fontSize: 56, fontWeight: 800, lineHeight: 1.15, marginTop: 10, display: "flex", textAlign: "center" }}>{t.cardFor(to)}</div>
          {from ? <div style={{ fontSize: 38, fontWeight: 800, opacity: 0.92, marginTop: 24, display: "flex" }}>{t.cardFrom(from)}</div> : null}
          <div style={{ fontSize: 30, fontWeight: 800, opacity: 0.85, marginTop: 28, display: "flex" }}>birthdaybuddy.party</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: [font("latin-800"), font("cyrillic-800")], headers: { "Cache-Control": "public, max-age=3600" } },
  );
}
