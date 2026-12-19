import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteLovedOne, updateLovedOne } from "@/app/actions/people";
import { IdeasPanel } from "@/components/ideas-panel";
import { PersonForm } from "@/components/person-form";
import { nextBirthday, todayIn } from "@/lib/birthdays";
import { getLovedOne, requireUser } from "@/lib/dal";
import { daysLabel, monthNames } from "@/lib/i18n/dict";
import { getDict } from "@/lib/i18n/server";

export default async function PersonPage({ params }: PageProps<"/people/[id]">) {
  const user = await requireUser();
  const { locale, t } = await getDict();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const person = await getLovedOne(user.id, id);
  if (!person) notFound();
  const next = nextBirthday(person, todayIn(user.timezone));
  const month = monthNames(locale)[person.birthMonth - 1];

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <title>{`${person.name} · Birthday Buddy`}</title>
      <Link href="/dashboard" className="text-sm text-muted hover:text-ink">{t.person.back}</Link>
      <h1 className="mt-3 text-3xl font-semibold">{person.name}</h1>
      <p className="mt-1 text-muted">
        {locale === "bg" ? `${person.birthDay} ${month.toLowerCase()}` : `${month} ${person.birthDay}`}
        {" · "}
        <span className={next.daysUntil <= 7 ? "font-medium text-ink" : ""}>{daysLabel(t, next.daysUntil)}</span>
        {next.turning ? ` · ${t.dash.turns(next.turning)}` : ""}
      </p>

      <div className="mt-8">
        <IdeasPanel personId={person.id} name={person.name} />
      </div>

      <details className="card group mt-6">
        <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
          {t.person.edit}
          <span className="text-muted transition group-open:rotate-180" aria-hidden>⌄</span>
        </summary>
        <div className="mt-5">
          <PersonForm action={updateLovedOne.bind(null, person.id)} person={person} submitLabel={t.person.save} />
        </div>
        <form action={deleteLovedOne.bind(null, person.id)} className="mt-6 border-t border-line pt-4">
          <button className="text-sm text-red-600 hover:underline">{t.person.remove(person.name)}</button>
        </form>
      </details>
    </div>
  );
}
