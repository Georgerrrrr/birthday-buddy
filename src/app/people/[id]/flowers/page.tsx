import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FlowerOrder } from "@/components/flower-order";
import { nextBirthday, todayIn } from "@/lib/birthdays";
import { builtinIdeas } from "@/lib/ideas-builtin";
import { getLovedOne, requireUser } from "@/lib/dal";
import { flowersEnabled, flowerTexts } from "@/lib/flowers";
import { getLocale } from "@/lib/i18n/server";

export default async function FlowersPage({ params }: PageProps<"/people/[id]/flowers">) {
  const user = await requireUser();
  if (!flowersEnabled(user.email)) notFound();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const person = await getLovedOne(user.id, id);
  if (!person) notFound();
  const locale = await getLocale();
  const t = flowerTexts(locale);
  const first = person.name.trim().split(" ")[0];
  const today = todayIn(user.timezone);
  const bd = nextBirthday(person, today).date;
  const pad = (n: number) => String(n).padStart(2, "0");
  const iso = (d: { year: number; month: number; day: number }) => `${d.year}-${pad(d.month)}-${pad(d.day)}`;
  const warm = new Set<string>();
  for (let i = 0; i < 12 && warm.size < 3; i++) {
    for (const w of builtinIdeas({ name: first, relationship: person.relationship ?? "", interests: "", notes: "", turning: null }, locale).wishes) {
      if (/Сърдечно|Топло|Кратко|Heartfelt|Warm|Short/.test(w.tone)) warm.add(w.text);
    }
  }
  return (
    <div className="mx-auto max-w-2xl px-4 pt-5 pb-10">
      <title>{`${t.title(first)} · Birthday Buddy`}</title>
      <Link href={`/people/${person.id}`} className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-muted hover:text-ink">
        <ChevronLeft size={18} aria-hidden />{person.name}
      </Link>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight">💐 {t.title(first)}</h1>
      <p className="mt-1 text-muted">{t.lead}</p>
      <FlowerOrder locale={locale} minDate={iso(today)} birthday={iso(bd)} wishes={[...warm].slice(0, 3)} />
    </div>
  );
}
