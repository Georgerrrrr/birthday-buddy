import { readFileSync } from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { isLocale } from "@/lib/i18n/dict";
import { inviteDicts } from "@/lib/i18n/invite";
import { findInviter } from "@/lib/invite";

// Preview picture for a shared invite link (Messenger, Facebook, WhatsApp...): who invites, and what for.
const asset = (rel: string) => readFileSync(path.join(/* turbopackIgnore: true */ process.cwd(), rel));
const font = (f: string) => ({ name: f.startsWith("cyrillic") ? "InterCyrillic" : "Inter", data: asset(`assets/fonts/inter-${f}-normal.woff`), weight: 800 as const, style: "normal" as const });

export async function GET(req: NextRequest) {
  const l = req.nextUrl.searchParams.get("l");
  const t = inviteDicts[isLocale(l) ? l : "bg"];
  const inviter = await findInviter(req.nextUrl.searchParams.get("c") ?? "");
  const name = inviter?.name.trim().split(" ")[0] ?? "";
  const hero = `data:image/jpeg;base64,${asset("public/email/hero.jpg").toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Inter, InterCyrillic" }}>
        <img src={hero} alt="" width={1200} height={630} style={{ position: "absolute", inset: 0, objectFit: "cover" }} />
        <div style={{ position: "absolute", inset: 0, background: "rgba(60,10,30,0.5)", display: "flex" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center", width: "100%", padding: "0 90px", color: "white" }}>
          <svg width="140" height="140" viewBox="0 0 64 64" style={{ display: "flex" }}>
            <rect x="29" y="6" width="6" height="14" rx="3" fill="#ffd54a" />
            <path d="M32 2c3 3 3 6 0 8-3-2-3-5 0-8z" fill="#ff9f1c" />
            <rect x="10" y="22" width="44" height="14" rx="5" fill="#fff" />
            <path d="M10 30c4 5 8 5 11 0 3 5 7 5 11 0 4 5 8 5 11 0 3 5 7 5 11 0v-3a5 5 0 0 0-5-5H15a5 5 0 0 0-5 5z" fill="#ff8fab" />
            <rect x="6" y="36" width="52" height="20" rx="6" fill="#ffb3c6" />
            <rect x="6" y="44" width="52" height="4" fill="#fff" opacity="0.7" />
          </svg>
          <div style={{ fontSize: 66, fontWeight: 800, lineHeight: 1.15, marginTop: 10, display: "flex", textAlign: "center" }}>{t.joinTitle(name)}</div>
          <div style={{ fontSize: 34, fontWeight: 800, opacity: 0.92, marginTop: 28, display: "flex" }}>birthdaybuddy.party - {t.free}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: [font("latin-800"), font("cyrillic-800")], headers: { "Cache-Control": "public, max-age=3600" } },
  );
}
