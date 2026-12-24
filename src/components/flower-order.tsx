"use client";

import { useEffect, useRef, useState } from "react";
import { flowerTexts } from "@/lib/flowers";
import type { Locale } from "@/lib/i18n/dict";

const prices = [19, 29, 45];
const fmt = (iso: string) => iso.split("-").reverse().join(".");
const palettes = [["#f5a3b8", "#fbd0dc", "#f7c6a0"], ["#e2574c", "#f08a5d", "#f5a3b8"], ["#e2574c", "#f5b942", "#f08a5d", "#fbd0dc", "#9b7bd1"]];
/** Our own simple bouquet drawing: more blooms for a bigger bouquet. */
function Bouquet({ size }: { size: number }) {
  const cols = palettes[size];
  const spots = [[50, 34], [34, 44], [66, 44], [42, 26], [58, 26], [26, 34], [74, 34]].slice(0, 3 + size * 2);
  return (
    <svg viewBox="0 0 100 100" className="mx-auto h-20 w-20" aria-hidden>
      <g stroke="#5f9a5a" strokeWidth="3" strokeLinecap="round">
        {spots.map(([x, y], i) => <line key={i} x1={x} y1={y} x2="50" y2="78" />)}
      </g>
      <path d="M30 56 L70 56 L56 92 L44 92 Z" fill="#fff1e6" stroke="#e8c7a8" strokeWidth="2" strokeLinejoin="round" />
      <path d="M44 74 L56 74 L50 84 Z" fill="#e2574c" />
      {spots.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={9 + (i === 0 ? 2 : 0)} fill={cols[i % cols.length]} />
          <circle cx={x} cy={y} r="3" fill="#fff6d8" />
        </g>
      ))}
    </svg>
  );
}
const hours = Array.from({ length: 11 }, (_, i) => `${String(9 + i).padStart(2, "0")}:00`);

type GPay = {
  PaymentsClient: new (o: { environment: "TEST" | "PRODUCTION" }) => {
    isReadyToPay(r: unknown): Promise<{ result: boolean }>;
    loadPaymentData(r: unknown): Promise<unknown>;
    createButton(o: { onClick: () => void; buttonType: string; buttonSizeMode: string; buttonLocale: string }): HTMLElement;
  };
};
const base = { apiVersion: 2, apiVersionMinor: 0 };
const methods = [{
  type: "CARD",
  parameters: { allowedAuthMethods: ["PAN_ONLY", "CRYPTOGRAM_3DS"], allowedCardNetworks: ["MASTERCARD", "VISA"] },
  // Test gateway: no real money moves. A real provider replaces "example" later.
  tokenizationSpecification: { type: "PAYMENT_GATEWAY", parameters: { gateway: "example", gatewayMerchantId: "exampleGatewayMerchantId" } },
}];


/** One screen, three short steps. Nothing is sent or stored yet: payment is not connected. */
export function FlowerOrder({ locale, minDate, birthday, wishes }: { locale: Locale; minDate: string; birthday: string; wishes: string[] }) {
  const t = flowerTexts(locale);
  const [pick, setPick] = useState(1);
  const [msg, setMsg] = useState("");
  const [day, setDay] = useState(birthday < minDate ? minDate : birthday);
  const price = `${prices[pick]}.00`;
  const [hour, setHour] = useState("12:00");
  const [note, setNote] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const el = document.createElement("script");
    el.src = "https://pay.google.com/gp/p/js/pay.js";
    el.async = true;
    el.onload = async () => {
      const g = (window as unknown as { google?: { payments?: { api?: GPay } } }).google?.payments?.api;
      if (!g || !box.current) return;
      const client = new g.PaymentsClient({ environment: "TEST" });
      try {
        const ok = await client.isReadyToPay({ ...base, allowedPaymentMethods: methods });
        if (!ok.result) return setNote(t.gpayNone);
      } catch {
        return setNote(t.gpayNone);
      }
      box.current.replaceChildren(client.createButton({
        buttonType: "pay", buttonSizeMode: "fill", buttonLocale: document.documentElement.lang === "bg" ? "bg" : "en",
        onClick: () => {
          if (!form.current?.reportValidity()) return;
          client.loadPaymentData({
            ...base,
            allowedPaymentMethods: methods,
            merchantInfo: { merchantName: "Birthday Buddy" },
            transactionInfo: { totalPriceStatus: "FINAL", totalPrice: price, currencyCode: "EUR", countryCode: "BG" },
          }).then(() => setNote(t.testPaid), (e: { statusCode?: string }) => { if (e?.statusCode !== "CANCELED") setNote(t.notReady); });
        },
      }));
    };
    document.head.appendChild(el);
    return () => el.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale, price]);
  const h2 = "text-xl font-extrabold";
  return (
    <form
      ref={form}
      className="mt-5 space-y-4"
      onSubmit={(e) => e.preventDefault()}
    >
      <section className="card">
        <h2 className={h2}>{t.s1}</h2>
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {t.bouquets.map(([n, d], i) => (
            <button key={n} type="button" aria-pressed={pick === i} onClick={() => setPick(i)}
              className={`rounded-2xl border-2 p-3 text-center ${pick === i ? "border-accent bg-soft" : "border-line"}`}>
              <Bouquet size={i} />
              <span className="mt-1 block text-sm font-extrabold break-words">{n}</span>
              <span className="block text-xs text-muted">{d}</span>
              <span className="mt-1 block text-sm font-extrabold">€{prices[i]}</span>
              <span className="block text-[11px] text-muted">{t.examplePrice}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="card space-y-3">
        <h2 className={h2}>{t.s2}</h2>
        <p className="text-sm font-bold text-muted">{t.wishPick}</p>
        <div className="flex flex-col gap-2">
          {wishes.map((w) => (
            <button key={w} type="button" onClick={() => setMsg(w)} className="rounded-2xl bg-soft/60 p-3 text-left text-sm hover:bg-soft">{w}</button>
          ))}
        </div>
        <textarea className="input min-h-28" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={t.cardPh} maxLength={300} required />
        <input className="input" placeholder={t.cardFrom} maxLength={40} />
      </section>
      <section className="card space-y-3">
        <h2 className={h2}>{t.s3}</h2>
        <input className="input" placeholder={t.street} maxLength={120} required autoComplete="street-address" />
        <select className="input" defaultValue="" required aria-label={t.city}><option value="" disabled>{t.city}</option>{t.cities.map((c) => <option key={c}>{c}</option>)}</select>
        <input className="input" type="tel" placeholder={t.phone} maxLength={20} required />
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm font-bold text-muted">{t.date}
            <input className="input mt-1" type="date" lang={locale} min={minDate} value={day} onChange={(e) => setDay(e.target.value)} required />
          </label>
          <label className="text-sm font-bold text-muted">{t.hour}
            <select className="input mt-1" value={hour} onChange={(e) => setHour(e.target.value)}>
              {hours.map((x) => <option key={x}>{x}</option>)}
            </select>
          </label>
        </div>
        <p className="text-sm font-bold">{fmt(day)}{day === birthday ? " 🎂" : ""}</p>
        <p className="text-xs text-muted">{t.deliverOn(fmt(birthday))} {t.priceNote} {t.privacy}</p>
      </section>
      <p className="rounded-2xl bg-soft p-3 text-center text-sm font-bold">{t.testBanner(price)}</p>
      <div ref={box} className="min-h-14"><button type="button" disabled className="btn-primary w-full min-h-14 text-lg opacity-60">{t.pay}</button></div>
      {note && <p role="status" className="rounded-2xl bg-soft p-3 text-center font-bold">{note}</p>}
    </form>
  );
}
