import { readFileSync } from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { getLocale } from "@/lib/i18n/server";
import { inviteDicts } from "@/lib/i18n/invite";
import { findInviter } from "@/lib/invite";

// Preview picture when the link is shared in Messenger, Facebook, WhatsApp and so on.
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
const asset = (rel: string) => readFileSync(path.join(/* turbopackIgnore: true */ process.cwd(), rel));

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const t = inviteDicts[await getLocale()];
  const inviter = await findInviter(code);
  const name = inviter?.name.split(" ")[0] ?? "Birthday Buddy";
  const hero = `data:image/jpeg;base64,${asset("public/email/hero.jpg").toString("base64")}`;
  const font = (f: string, weight: 800) => ({ name: f.startsWith("cyrillic") ? "InterCyrillic" : "Inter", data: asset(`assets/fonts/inter-${f}-normal.woff`), weight, style: "normal" as const });
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Inter, InterCyrillic" }}>
        <img src={hero} alt="" width={1200} height={630} style={{ position: "absolute", inset: 0, objectFit: "cover" }} />
        <div style={{ position: "absolute", inset: 0, background: "rgba(40,10,20,0.55)", display: "flex" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, color: "white" }}>
          <div style={{ fontSize: 40, fontWeight: 800, opacity: 0.9, display: "flex" }}>🎂 Birthday Buddy</div>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.1, marginTop: 24, display: "flex" }}>{t.joinTitle(name)}</div>
        </div>
      </div>
    ),
    { ...size, fonts: [font("latin-800", 800), font("cyrillic-800", 800)] },
  );
}
