"use client";

import { useEffect, useRef, useState } from "react";
import { flowerTexts } from "@/lib/flowers";
import type { Locale } from "@/lib/i18n/dict";

const emoji = ["🌷", "🌹", "💐"];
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
const TEST_PRICE = "25.00";

/** One screen, three short steps. Nothing is sent or stored yet: payment is not connected. */
export function FlowerOrder({ locale }: { locale: Locale }) {
  const t = flowerTexts(locale);
  const [pick, setPick] = useState(1);
  const [msg, setMsg] = useState("");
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
            transactionInfo: { totalPriceStatus: "FINAL", totalPrice: TEST_PRICE, currencyCode: "EUR", countryCode: "BG" },
          }).then(() => setNote(t.testPaid), (e: { statusCode?: string }) => { if (e?.statusCode !== "CANCELED") setNote(t.notReady); });
        },
      }));
    };
    document.head.appendChild(el);
    return () => el.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);
  const h2 = "text-xl font-extrabold";
  return (
    <form
      ref={form}
      className="mt-5 space-y-4"
      onSubmit={(e) => e.preventDefault()}
    >
      <section className="card">
        <h2 className={h2}>{t.s1}</h2>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {t.bouquets.map(([n, d], i) => (
            <button key={n} type="button" aria-pressed={pick === i} onClick={() => setPick(i)}
              className={`rounded-2xl border-2 p-3 text-center ${pick === i ? "border-accent bg-soft" : "border-line"}`}>
              <span className="block text-4xl">{emoji[i]}</span>
              <span className="mt-1 block font-extrabold">{n}</span>
              <span className="block text-xs text-muted">{d}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="card space-y-3">
        <h2 className={h2}>{t.s2}</h2>
        <textarea className="input min-h-28" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={t.cardPh} maxLength={300} required />
        <input className="input" placeholder={t.cardFrom} maxLength={40} />
      </section>
      <section className="card space-y-3">
        <h2 className={h2}>{t.s3}</h2>
        <input className="input" placeholder={t.street} maxLength={120} required autoComplete="street-address" />
        <input className="input" placeholder={t.city} maxLength={60} required />
        <input className="input" type="tel" placeholder={t.phone} maxLength={20} required />
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm font-bold text-muted">{t.date}
            <input className="input mt-1" type="date" required />
          </label>
          <label className="text-sm font-bold text-muted">{t.hour}
            <select className="input mt-1" value={hour} onChange={(e) => setHour(e.target.value)}>
              {hours.map((x) => <option key={x}>{x}</option>)}
            </select>
          </label>
        </div>
        <p className="text-xs text-muted">{t.priceNote} {t.privacy}</p>
      </section>
      <p className="rounded-2xl bg-soft p-3 text-center text-sm font-bold">{t.testBanner(TEST_PRICE)}</p>
      <div ref={box} className="min-h-14"><button type="button" disabled className="btn-primary w-full min-h-14 text-lg opacity-60">{t.pay}</button></div>
      {note && <p role="status" className="rounded-2xl bg-soft p-3 text-center font-bold">{note}</p>}
    </form>
  );
}
