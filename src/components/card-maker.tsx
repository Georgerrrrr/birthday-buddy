"use client";

import { Lock, Send } from "lucide-react";
import { useState } from "react";
import { CardView, type CardData } from "@/components/card-view";
import { cardQuery } from "@/lib/card";
import { useLocale } from "@/lib/i18n/client";
import { growthDicts } from "@/lib/i18n/growth";

export function CardMaker({ initialTo, initialFrom, wishes, unlocked, startSpecial }: { initialTo: string; initialFrom: string; wishes: string[]; unlocked: boolean; startSpecial: boolean }) {
  const locale = useLocale();
  const t = growthDicts[locale];
  const [to, setTo] = useState(initialTo);
  const [from, setFrom] = useState(initialFrom);
  const [msg, setMsg] = useState("");
  const [look, setLook] = useState<CardData["look"]>(unlocked && startSpecial ? "gold" : "balloons");
  const [note, setNote] = useState("");

  const card = { to: to.trim(), from: from.trim(), msg: msg.trim(), look };
  const send = async () => {
    const url = `${location.origin}/${locale}/card?${cardQuery(card)}`;
    if (navigator.share) {
      try {
        await navigator.share({ text: t.makeShareText(card.to), url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${t.makeShareText(card.to)}\n${url}`);
      setNote(t.makeCopied);
    } catch {
      setNote(url);
    }
  };

  return (
    <div className="space-y-5">
      <div className="card space-y-4">
        <div>
          <label className="label" htmlFor="c-to">{t.makeTo}</label>
          <input id="c-to" className="input" maxLength={40} placeholder={t.makeToPh} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="c-from">{t.makeFrom}</label>
          <input id="c-from" className="input" maxLength={40} placeholder={t.makeFromPh} value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="c-msg">{t.makeMsg}</label>
          <textarea id="c-msg" className="input min-h-28" maxLength={400} placeholder={t.cardDefault(to.trim())} value={msg} onChange={(e) => setMsg(e.target.value)} />
          {wishes.length > 0 && (
            <div className="mt-2">
              <p className="text-xs font-bold text-muted">{t.makeIdeas}</p>
              <div className="mt-1.5 flex flex-col gap-2">
                {wishes.map((w) => (
                  <button key={w} type="button" className="rounded-xl bg-soft px-3 py-2 text-left text-sm font-semibold text-on-soft" onClick={() => setMsg(w)}>{w}</button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div>
          <span className="label">{t.makeStyle}</span>
          <div className="grid grid-cols-3 gap-2">
            {([["balloons", t.lookBalloons], ["candle", t.lookCandle], ["gold", t.lookGold]] as const).map(([k, label]) => (
              <button key={k} type="button" aria-pressed={look === k} disabled={k === "gold" && !unlocked} className={`btn h-12 px-2 text-sm ${look === k ? "btn-primary" : "btn-ghost"}`} onClick={() => setLook(k)}>
                {k === "gold" && !unlocked && <Lock size={14} aria-hidden />} {label}
              </button>
            ))}
          </div>
          {!unlocked && <p className="mt-1.5 text-xs text-muted">{t.styleLocked}</p>}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-bold text-muted">{t.makePreview}</p>
        <CardView card={card} preview />
      </div>

      <button type="button" className="btn-primary h-[56px] w-full text-base" onClick={send}><Send size={20} aria-hidden /> {t.makeSend}</button>
      {note && <p className="text-center text-sm font-bold break-all" role="status">{note}</p>}
      <p className="text-center text-xs text-muted">{t.makeNote}</p>
    </div>
  );
}
