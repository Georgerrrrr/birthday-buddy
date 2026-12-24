import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cardEnabled } from "@/lib/card";
import { CardMaker } from "@/components/card-maker";
import { getCurrentUser, listLovedOnes } from "@/lib/dal";
import { builtinIdeas } from "@/lib/ideas-builtin";
import { growthDicts } from "@/lib/i18n/growth";
import { getLocale } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = growthDicts[await getLocale()];
  return { title: `${t.makeTitle} · Birthday Buddy`, description: t.makeLead, robots: { index: false, follow: true } };
}

export default async function NewCard({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!cardEnabled()) notFound();
  const sp = await searchParams;
  const locale = await getLocale();
  const t = growthDicts[locale];
  const me = await getCurrentUser();
  const unlocked = me ? (await listLovedOnes(me.id)).length >= 3 : false;
  const to = (typeof sp.to === "string" ? sp.to : "").slice(0, 40);
  // Only warm wishes for a card: no jokes about age or hangovers.
  const warm = new Set<string>();
  for (let i = 0; i < 12 && warm.size < 3; i++) {
    for (const w of builtinIdeas({ name: to, relationship: "", interests: "", notes: "", turning: null }, locale).wishes) {
      if (/Сърдечно|Топло|Кратко|Heartfelt|Warm|Short/.test(w.tone)) warm.add(w.text);
    }
  }
  const wishes = [...warm].slice(0, 3);
  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <h1 className="text-3xl font-extrabold tracking-tight">{t.makeTitle}</h1>
      <p className="mt-2 mb-6 text-muted">{t.makeLead}</p>
      <CardMaker
        initialTo={to}
        initialFrom={me?.name?.trim().split(" ")[0] ?? ""}
        wishes={wishes}
        unlocked={unlocked}
        startSpecial={sp.special === "1"}
      />
    </div>
  );
}
