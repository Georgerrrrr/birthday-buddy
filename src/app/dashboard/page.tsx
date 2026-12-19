import Link from "next/link";
import { listLovedOnes, requireUser } from "@/lib/dal";
import { nextBirthday, todayIn } from "@/lib/birthdays";
import { daysLabel, monthNames } from "@/lib/i18n/dict";
import { getDict } from "@/lib/i18n/server";

export default async function Dashboard({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireUser();
  const { locale, t } = await getDict();
  const months = monthNames(locale);
  const { added } = await searchParams;
  const today = todayIn(user.timezone);
  const people = (await listLovedOnes(user.id))
    .map((p) => ({ ...p, next: nextBirthday(p, today) }))
    .sort((a, b) => a.next.daysUntil - b.next.daysUntil);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <title>{`${t.dash.title} · Birthday Buddy`}</title>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{t.dash.title}</h1>
        <Link href="/people/new" className="btn-primary">{t.dash.add}</Link>
      </div>

      {typeof added === "string" && <p className="mt-4 rounded-xl bg-mint px-4 py-3 text-sm" role="status">{t.dash.added(added)}</p>}

      {people.length === 0 ? (
        <div className="mt-16 text-center">
          <p className="text-4xl" aria-hidden>🎈</p>
          <p className="mt-3 font-medium">{t.dash.emptyTitle}</p>
          <p className="mt-1 text-sm text-muted">{t.dash.emptyText}</p>
          <Link href="/people/new" className="btn-primary mt-6">{t.dash.emptyCta}</Link>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-line rounded-2xl border border-line">
          {people.map((p) => (
            <li key={p.id}>
              <Link href={`/people/${p.id}`} className="flex items-center gap-4 px-4 py-4 transition hover:bg-cream">
                <div className="w-12 shrink-0 text-center leading-tight">
                  <p className="text-xs text-muted uppercase">{months[p.birthMonth - 1].slice(0, 3)}</p>
                  <p className="text-xl font-semibold">{p.birthDay}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{p.name}</p>
                  <p className="truncate text-sm text-muted">
                    {[p.relationship, p.next.turning && t.dash.turns(p.next.turning)].filter(Boolean).join(" · ") || "\u00a0"}
                  </p>
                </div>
                <span className={`shrink-0 text-sm ${p.next.daysUntil === 0 ? "font-semibold text-rose" : p.next.daysUntil <= 7 ? "font-medium" : "text-muted"}`}>
                  {daysLabel(t, p.next.daysUntil)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
