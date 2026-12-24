import { readFileSync } from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { verifyPushImage } from "@/lib/push-image";

// A big festive picture for push notifications: the countdown, name and date.
// Assets live in the project folder, which is the working directory in every way we start it.
const asset = (rel: string) => readFileSync(path.join(/* turbopackIgnore: true */ process.cwd(), rel));

let cache: { fonts: { name: string; data: Buffer; weight: 600 | 800; style: "normal" }[]; hero: string; heroToday: string } | undefined;
function assets() {
  if (cache) return cache;
  const font = (f: string, weight: 600 | 800) => ({ name: f.startsWith("cyrillic") ? "InterCyrillic" : "Inter", data: asset(`assets/fonts/inter-${f}-normal.woff`), weight, style: "normal" as const });
  const img = (f: string) => `data:image/jpeg;base64,${asset(`public/email/${f}`).toString("base64")}`;
  cache = {
    fonts: [font("latin-600", 600), font("latin-800", 800), font("cyrillic-600", 600), font("cyrillic-800", 800)],
    hero: img("hero.jpg"),
    heroToday: img("hero-today.jpg"),
  };
  return cache;
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  if (!verifyPushImage(q)) return new Response("Not found", { status: 404 });
  const d = Number(q.get("d") ?? 0);
  const big = q.get("big") ?? String(d);
  const unit = q.get("u") ?? "";
  const line = q.get("t") ?? "";
  const meta = q.get("m") ?? "";
  const a = assets();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "InterCyrillic, Inter" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={d === 0 ? a.heroToday : a.hero} width={1200} height={600} style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 600, objectFit: "cover" }} alt="" />
        <div style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 600, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#ffffff", textAlign: "center", padding: "0 260px" }}>
          <div style={{ fontSize: d === 0 ? 120 : 220, fontWeight: 800, lineHeight: 1, letterSpacing: -6, textShadow: "0 6px 24px rgba(120,20,40,0.35)" }}>{big}</div>
          {unit ? <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: 8, textTransform: "uppercase", marginTop: 6 }}>{unit}</div> : null}
          <div style={{ fontSize: 44, fontWeight: 800, marginTop: 22, lineHeight: 1.15 }}>{line}</div>
          {meta ? <div style={{ fontSize: 30, fontWeight: 600, marginTop: 14, opacity: 0.92 }}>{meta}</div> : null}
        </div>
      </div>
    ),
    { width: 1200, height: 600, fonts: a.fonts, headers: { "cache-control": "public, max-age=86400, immutable" } },
  );
}
