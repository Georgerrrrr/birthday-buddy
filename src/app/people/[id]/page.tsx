import { ChevronDown, ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteLovedOne, updateLovedOne } from "@/app/actions/people";
import { IdeasPanel } from "@/components/ideas-panel";
import { Avatar, DaysPill, shortDate } from "@/components/people-ui";
import { PersonForm } from "@/components/person-form";
import { nextBirthday, todayIn } from "@/lib/birthdays";
import { getLovedOne, requireUser } from "@/lib/dal";
import { getDict } from "@/lib/i18n/server";

export default async function PersonPage({ params }: PageProps<"/people/[id]">) {
  const user = await requireUser();
  const { locale, t } = await getDict();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const person = await getLovedOne(user.id, id);
  if (!person) notFound();
  const next = nextBirthday(person, todayIn(user.timezone));

  return (
    <div className="mx-auto max-w-2xl px-4 pt-5 pb-10">
      <title>{`${person.name} · Birthday Buddy`}</title>
      <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-muted hover:text-ink">
        <ChevronLeft size={18} aria-hidden />{t.ui.home}
      </Link>
      <div className="mt-2 flex items-center gap-4">
        <Avatar name={person.name} id={person.id} size={64} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-3xl font-extrabold tracking-tight">{person.name}</h1>
          <p className="mt-0.5 text-muted">
            {[person.relationship, shortDate(locale, person.birthMonth, person.birthDay), next.turning ? t.dash.turns(next.turning) : null].filter(Boolean).join(" · ")}
          </p>
        </div>
        <DaysPill t={t} days={next.daysUntil} />
      </div>

      <div id="ideas" className="mt-6 scroll-mt-24">
        <IdeasPanel personId={person.id} name={person.name} />
      </div>

      <details className="card group mt-6">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-extrabold">
          {t.person.edit}
          <ChevronDown size={20} className="text-muted transition group-open:rotate-180" aria-hidden />
        </summary>
        <div className="mt-5">
          <PersonForm action={updateLovedOne.bind(null, person.id)} person={person} submitLabel={t.person.save} defaultRemindDays={user.reminderDays} />
        </div>
        <form action={deleteLovedOne.bind(null, person.id)} className="mt-6 border-t border-line pt-4">
          <button className="min-h-11 text-sm font-bold text-red-500 hover:underline">{t.person.remove(person.name)}</button>
        </form>
      </details>
    </div>
  );
}
