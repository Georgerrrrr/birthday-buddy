"use client";

import Link from "next/link";
import { Gift } from "lucide-react";
import { useState } from "react";
import { Confetti } from "@/components/confetti";
import { useLocale } from "@/lib/i18n/client";
import { growthDicts } from "@/lib/i18n/growth";

export type CardData = { to: string; from: string; msg: string; special: boolean };

/** The card itself. `preview` shows it open at once (no envelope, no sign-up hook). */
export function CardView({ card, preview = false }: { card: CardData; preview?: boolean }) {
  const t = growthDicts[useLocale()];
  const [open, setOpen] = useState(preview);
  const msg = card.msg || t.cardDefault(card.to);
  const style = card.special
    ? { background: "linear-gradient(135deg,#7a1f4d 0%,#c2185b 45%,#f5b942 100%)" }
    : undefined;

  if (!open) {
    return (
      <div className="py-16 text-center">
        <p className="text-lg font-bold text-muted">{t.cardFor(card.to)}</p>
        <button type="button" className="btn-primary mt-6 h-[60px] px-8 text-lg" onClick={() => setOpen(true)}>
          <Gift size={22} aria-hidden /> {t.cardOpen}
        </button>
      </div>
    );
  }
  return (
    <div>
      {!preview && <Confetti pieces={card.special ? 120 : 70} />}
      <article
        className={`animate-sheet rounded-card p-7 text-center shadow-xl ${card.special ? "text-white" : "bg-hero text-on-hero"}`}
        style={style}
        aria-label={t.cardFor(card.to)}
      >
        <p className="text-5xl" aria-hidden>{card.special ? "✨🎂✨" : "🎂"}</p>
        {card.to && <h1 className="mt-4 text-3xl leading-tight font-extrabold break-words">{card.to}</h1>}
        <p className="mt-4 text-lg leading-relaxed font-semibold break-words whitespace-pre-line">{msg}</p>
        {card.from && <p className="mt-6 text-base font-extrabold opacity-90">{t.cardFrom(card.from)}</p>}
      </article>
      {!preview && (
        <section className="card mt-5 text-center">
          <p className="text-xl font-extrabold">{t.cardHookTitle}</p>
          <p className="mt-1 text-sm text-muted">{t.cardHookText}</p>
          <Link href="/#try" className="btn-primary mt-4 h-[54px] w-full text-base">{t.cardHookCta}</Link>
          <p className="mt-3 text-xs text-muted">{t.cardHookMade}</p>
        </section>
      )}
    </div>
  );
}
