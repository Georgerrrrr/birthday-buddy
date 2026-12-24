"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useState } from "react";
import { Confetti } from "@/components/confetti";
import { useLocale } from "@/lib/i18n/client";
import { growthDicts } from "@/lib/i18n/growth";

export type CardData = { to: string; from: string; msg: string; look: "balloons" | "candle" | "gold" };

const SCENES = {
  balloons: { bg: "linear-gradient(180deg,#ff9a8b 0%,#ff6a88 45%,#c2185b 100%)", balloons: ["#ffd54a", "#7bd3ea", "#b48cff", "#ffffff", "#ff8fab", "#8be28b"] },
  candle: { bg: "linear-gradient(180deg,#1b1240 0%,#3a1c5e 55%,#7a2a5a 100%)", balloons: ["#ffd54a", "#ff8fab", "#b48cff"] },
  gold: { bg: "linear-gradient(160deg,#4a0f35 0%,#8e1b4d 40%,#d8892b 100%)", balloons: ["#f5b942", "#ffd98a", "#fff1c9", "#e89b1c", "#f7c873"] },
};
const POS = ["left-[6%] top-[9%]", "right-[8%] top-[14%]", "left-[14%] top-[52%]", "right-[5%] top-[58%]", "left-[42%] top-[4%]", "right-[30%] top-[40%]"];

function Balloons({ colors }: { colors: string[] }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {colors.map((c, i) => (
        <div key={i} className={`animate-float absolute flex flex-col items-center ${POS[i % POS.length]}`} style={{ animationDelay: `${i * 0.7}s`, opacity: 0.92 }}>
          <div style={{ background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,.65), ${c} 55%)`, width: 54 + (i % 3) * 14, height: 68 + (i % 3) * 17, borderRadius: "50% 50% 50% 50% / 58% 58% 42% 42%" }} />
          <div className="h-16 w-px bg-white/60" />
        </div>
      ))}
    </div>
  );
}

function Envelope({ gold, opening, onTap, label }: { gold: boolean; opening: boolean; onTap: () => void; label: string }) {
  const body = gold ? "#fff1c9" : "#fff3e6";
  const flap = gold ? "#f5b942" : "#ffc7d4";
  return (
    <button type="button" onClick={onTap} className="relative block active:scale-95" aria-label={label} style={{ perspective: 600 }}>
      <div className="relative h-44 w-64 rounded-2xl shadow-2xl" style={{ background: body }}>
        <div className="absolute inset-x-0 top-0 h-28 origin-top transition-transform duration-700" style={{ background: flap, clipPath: "polygon(0 0,100% 0,50% 100%)", transform: opening ? "rotateX(180deg)" : "none", borderRadius: "16px 16px 0 0" }} />
        <span className={`absolute top-[78px] left-1/2 grid size-12 -translate-x-1/2 place-items-center rounded-full text-white shadow-lg transition-opacity duration-300 ${opening ? "opacity-0" : "animate-pulse"}`} style={{ background: gold ? "#b8741a" : "#e0245e" }}>
          <Heart size={22} fill="currentColor" aria-hidden />
        </span>
      </div>
    </button>
  );
}

function CakeCandle({ lit }: { lit: boolean }) {
  return (
    <svg width="220" height="220" viewBox="0 0 64 64" aria-hidden>
      <rect x="30" y="14" width="4" height="12" rx="2" fill="#fff" />
      {lit ? (
        <g className="animate-flame"><path d="M32 3c4 4 4 8 0 11-4-3-4-7 0-11z" fill="#ff9f1c" /><path d="M32 7c2 2 2 4 0 6-2-2-2-4 0-6z" fill="#ffe27a" /></g>
      ) : (
        <path d="M32 12c-2-3 2-4 0-8" stroke="#ffffff88" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      )}
      <rect x="10" y="26" width="44" height="12" rx="5" fill="#fff" />
      <path d="M10 33c4 5 8 5 11 0 3 5 7 5 11 0 4 5 8 5 11 0 3 5 7 5 11 0v-3a5 5 0 0 0-5-5H15a5 5 0 0 0-5 5z" fill="#ff8fab" />
      <rect x="6" y="38" width="52" height="18" rx="6" fill="#ffb3c6" />
      <rect x="6" y="45" width="52" height="3" fill="#fff" opacity="0.7" />
    </svg>
  );
}

/** The card: a festive full-screen scene, a small opening moment (envelope or candle), then the name as the hero. */
export function CardView({ card, preview = false }: { card: CardData; preview?: boolean }) {
  const t = growthDicts[useLocale()];
  const [stage, setStage] = useState<"closed" | "opening" | "open">(preview ? "open" : "closed");
  const scene = SCENES[card.look];
  const msg = card.msg || t.cardDefault(card.to);
  const gold = card.look === "gold";
  const candle = card.look === "candle";
  const go = () => {
    if (stage !== "closed") return;
    setStage("opening");
    window.setTimeout(() => setStage("open"), candle ? 900 : 750);
  };
  const frame = preview ? "relative min-h-[560px] overflow-hidden rounded-card" : "fixed inset-0 z-[60] overflow-y-auto";

  return (
    <div className={frame} style={{ background: scene.bg }}>
      <Balloons colors={scene.balloons} />
      {stage === "open" && !preview && <Confetti pieces={gold ? 130 : 80} />}
      <div className="relative mx-auto flex min-h-full max-w-md flex-col items-center px-5 py-10 text-center text-white">
        {stage !== "open" ? (
          <div className="my-auto flex flex-col items-center gap-6 py-16">
            <p className="text-xl font-extrabold drop-shadow">{t.cardFor(card.to)}</p>
            {candle ? (
              <button type="button" onClick={go} className="active:scale-95" aria-label={t.blowCandle}><CakeCandle lit={stage === "closed"} /></button>
            ) : (
              <Envelope gold={gold} opening={stage === "opening"} onTap={go} label={t.tapEnvelope} />
            )}
            <p className="animate-pulse font-bold opacity-90">{candle ? t.blowCandle : t.tapEnvelope}</p>
          </div>
        ) : (
          <>
            <div className="animate-rise my-auto w-full py-8">
              <p className="text-6xl" aria-hidden>{gold ? "✨" : candle ? "🕯️" : "🎈"}</p>
              {card.to && <h1 className="mt-3 text-[52px] leading-none font-extrabold break-words drop-shadow-lg">{card.to}</h1>}
              <p className="mt-6 rounded-3xl bg-white/15 px-5 py-5 text-xl leading-relaxed font-semibold break-words whitespace-pre-line shadow-lg backdrop-blur-sm">{msg}</p>
              {card.from && <p className="mt-6 text-lg font-extrabold drop-shadow">{t.cardFrom(card.from)}</p>}
            </div>
            {!preview && (
              <section className="animate-rise w-full rounded-card bg-surface p-5 text-ink shadow-xl" style={{ animationDelay: "1.2s" }}>
                <p className="text-xl font-extrabold">{t.cardHookTitle}</p>
                <p className="mt-1 text-sm text-muted">{t.cardHookText}</p>
                <Link href="/#try" className="btn-primary mt-4 h-[54px] w-full text-base">{t.cardHookCta}</Link>
                <p className="mt-3 text-xs text-muted">{t.cardHookMade}</p>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
