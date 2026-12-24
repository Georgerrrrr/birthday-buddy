import type { CardData } from "@/components/card-view";

const clip = (v: string | string[] | undefined, n: number) => (Array.isArray(v) ? v[0] : (v ?? "")).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);

/** A card lives entirely in its link: nothing is stored, and only what the sender typed is shown. */
export function readCard(sp: Record<string, string | string[] | undefined>): CardData {
  return { to: clip(sp.n, 40), from: clip(sp.f, 40), msg: clip(sp.m, 400), special: sp.s === "1" };
}

export function cardQuery(c: CardData) {
  const q = new URLSearchParams();
  if (c.to) q.set("n", c.to);
  if (c.from) q.set("f", c.from);
  if (c.msg) q.set("m", c.msg);
  if (c.special) q.set("s", "1");
  return q.toString();
}
