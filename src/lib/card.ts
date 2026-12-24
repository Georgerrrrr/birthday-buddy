import type { CardData } from "@/components/card-view";

const clip = (v: string | string[] | undefined, n: number) => (Array.isArray(v) ? v[0] : (v ?? "")).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);

/** A card lives entirely in its link: nothing is stored, and only what the sender typed is shown. */
export function readCard(sp: Record<string, string | string[] | undefined>): CardData {
  return { to: clip(sp.n, 40), from: clip(sp.f, 40), msg: clip(sp.m, 400), look: sp.s === "1" ? "gold" : sp.k === "c" ? "candle" : "balloons" };
}

export function cardQuery(c: CardData) {
  const q = new URLSearchParams();
  if (c.to) q.set("n", c.to);
  if (c.from) q.set("f", c.from);
  if (c.msg) q.set("m", c.msg);
  if (c.look === "gold") q.set("s", "1");
  if (c.look === "candle") q.set("k", "c");
  return q.toString();
}

/** The card is built but switched off until the owner says so (CARD_ENABLED=1). */
export const cardEnabled = () => process.env.CARD_ENABLED === "1";
