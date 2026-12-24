"use client";

import { Gift, MessageCircleHeart, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { tryOut, type TryResult } from "@/app/actions/try";
import { DatePicker } from "@/components/date-wheel";
import { useLocale, useT } from "@/lib/i18n/client";
import { growthDicts } from "@/lib/i18n/growth";

/** Try the site before signing up: name and date in, days left, a gift idea and a ready wish out. */
export function TryOut({ shots, cards = false }: { shots: boolean; cards?: boolean }) {
  const t = growthDicts[useLocale()];
  const g = useT();
  const [name, setName] = useState("");
  const [res, setRes] = useState<TryResult | null>(null);
  const [pending, start] = useTransition();
  const [seed, setSeed] = useState(0);

  const ok = res?.ok ? res : null;
  return (
    <section id="try" className="scroll-mt-24 pb-14">
      <div className="card mx-auto max-w-xl">
        <span className="pill">{t.tryPill}</span>
        <h2 className="mt-3 text-2xl font-extrabold">{t.tryTitle}</h2>
        {!ok ? (
          <form
            key={seed}
            className="mt-4 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              start(async () => setRes(await tryOut(fd)));
            }}
          >
            <p className="text-muted">{t.tryLead}</p>
            <div>
              <label className="label" htmlFor="try-name">{t.tryName}</label>
              <input id="try-name" name="name" className="input" placeholder={t.tryNamePh} value={name} maxLength={100} onChange={(e) => setName(e.target.value)} required />
            </div>
            <DatePicker name={name} />
            {res && !res.ok && <p className="error">{g.errors.checkDate}</p>}
            <button className="btn-primary h-[54px] w-full text-base" disabled={pending}>
              <Sparkles size={20} aria-hidden /> {pending ? t.tryWorking : t.tryGo}
            </button>
          </form>
        ) : (
          <div className="animate-sheet mt-4 space-y-4" role="status">
            <div className="rounded-card bg-hero p-5 text-on-hero">
              <p className="text-3xl font-extrabold">{t.tryDays(ok.days)}</p>
              <p className="mt-1 font-semibold opacity-90">{t.tryUntil(ok.name)}{ok.turning ? ` (${ok.turning})` : ""}</p>
            </div>
            <div className="rounded-2xl bg-soft p-4 text-on-soft">
              <p className="flex items-center gap-2 text-sm font-extrabold uppercase"><Gift size={16} aria-hidden /> {t.tryGift}</p>
              <p className="mt-1 font-extrabold">{ok.gift.title}</p>
              <p className="text-sm">{ok.gift.why}</p>
            </div>
            <div className="rounded-2xl bg-soft p-4 text-on-soft">
              <p className="flex items-center gap-2 text-sm font-extrabold uppercase"><MessageCircleHeart size={16} aria-hidden /> {t.tryWish}</p>
              <p className="mt-1 whitespace-pre-line">{ok.wish}</p>
            </div>
            {shots && <p className="text-sm font-bold text-muted">{t.tryShots}</p>}
            <div className="border-t border-line pt-4 text-center">
              <p className="text-xl font-extrabold">{t.tryAsk}</p>
              <p className="mt-1 text-sm text-muted">{t.tryAskLead(ok.name)}</p>
              <Link href="/signup" className="btn-primary mt-4 h-[54px] w-full text-base">{t.tryRemind}</Link>
              {cards && <Link href={`/card/new?to=${encodeURIComponent(ok.name.split(" ")[0])}`} className="btn-ghost mt-2 w-full">🎂 {t.tryCard}</Link>}
              <button type="button" className="mt-2 min-h-11 w-full text-sm font-bold text-muted" onClick={() => { setRes(null); setName(""); setSeed((s) => s + 1); }}>{t.tryAnother}</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
