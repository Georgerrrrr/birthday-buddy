import Link from "next/link";
import { PersonRow } from "@/components/people-ui";
import { nextBirthday, todayIn } from "@/lib/birthdays";
import { listLovedOnes, requireUser } from "@/lib/dal";
import { monthNames } from "@/lib/i18n/dict";
import { getDict } from "@/lib/i18n/server";

export default async function CalendarPage() {
  const user = await requireUser();
  const { locale, t } = await getDict();
  const months = monthNames(locale);
  const today = todayIn(user.timezone);
  const people = (await listLovedOnes(user.id))
    .map((p) => { const n = nextBirthday(p, today); return { ...p, daysUntil: n.daysUntil, turning: n.turning }; })
    .sort((a, b) => a.daysUntil - b.daysUntil);
  // Group by month, starting from this month.
  const groups: { month: number; people: typeof people }[] = [];
  for (const p of people) {
    const g = groups.find((x) => x.month === p.birthMonth);
    if (g) g.people.push(p);
    else groups.push({ month: p.birthMonth, people: [p] });
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pt-6 pb-10">
      <title>{`${t.ui.calendar} · Birthday Buddy`}</title>
      <h1 className="text-3xl font-extrabold tracking-tight">{t.ui.calendar}</h1>
      {groups.length === 0 ? (
        <div className="card mt-6 text-center">
          <p className="text-lg font-extrabold">{t.dash.emptyTitle}</p>
          <Link href="/people/new" className="btn-primary mt-5">{t.dash.emptyCta}</Link>
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.month} className="mt-7">
            <h2 className="px-1 text-xs font-extrabold tracking-widest text-muted uppercase">{months[g.month - 1]}</h2>
            <ul className="card mt-2 divide-y divide-line overflow-hidden p-0 sm:p-0">
              {g.people.map((p) => <PersonRow key={p.id} p={p} t={t} locale={locale} />)}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
