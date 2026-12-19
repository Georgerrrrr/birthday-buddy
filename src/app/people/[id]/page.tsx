import { Bell, ChevronDown, ChevronLeft, Gift, MessageCircleHeart } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteLovedOne, updatePersonBasics, withLinks } from "@/app/actions/people";
import { Avatar, shortDate } from "@/components/people-ui";
import { PersonForm } from "@/components/person-form";
import { AboutCard, IdeasHub, PrepChecklist, RemindCard } from "@/components/person-hub";
import { nextBirthday, parseReminderDays, todayIn } from "@/lib/birthdays";
import { getLovedOne, requireUser } from "@/lib/dal";
import { getDict } from "@/lib/i18n/server";
import { builtinIdeas } from "@/lib/ideas-builtin";

export default async function PersonPage({ params }: PageProps<"/people/[id]">) {
  const user = await requireUser();
  const { locale, t } = await getDict();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const person = await getLovedOne(user.id, id);
  if (!person) notFound();
  const next = nextBirthday(person, todayIn(user.timezone));
  const remindDays = parseReminderDays(person.remindDays ?? user.reminderDays);
  const ideas = await withLinks(
    {
      ...builtinIdeas(
        {
          name: person.name,
          relationship: person.relationship ?? "",
          interests: person.interests ?? "",
          notes: person.notes ?? "",
          turning: next.turning,
        },
        locale,
      ),
      source: "builtin",
    },
    locale,
  );
  const isToday = next.daysUntil === 0;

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
      </div>

      <section id="countdown" className="mt-5 rounded-card bg-hero p-6 text-on-hero" aria-live="polite">
        {isToday ? (
          <p className="text-3xl font-extrabold">{t.hub.todayTitle}</p>
        ) : (
          <div className="flex items-end gap-3">
            <span className="text-7xl leading-none font-extrabold tabular-nums" data-testid="days-left">{next.daysUntil}</span>
            <span className="pb-1.5 text-lg leading-tight font-bold">
              {t.hub.daysLeft(next.daysUntil)}
              <br />
              <span className="font-semibold opacity-85">{t.hub.until(person.name)}</span>
            </span>
          </div>
        )}
        <div className="mt-5 grid grid-cols-3 gap-2">
          <a href="#gifts" className="btn min-h-14 flex-col gap-1 bg-white/20 px-1 text-xs text-on-hero hover:bg-white/30 sm:text-sm"><Gift size={18} aria-hidden />{t.ui.gift}</a>
          <a href="#wishes" className="btn min-h-14 flex-col gap-1 bg-white/20 px-1 text-xs text-on-hero hover:bg-white/30 sm:text-sm"><MessageCircleHeart size={18} aria-hidden />{t.ui.wish}</a>
          <a href="#remind" className="btn min-h-14 flex-col gap-1 bg-white/20 px-1 text-xs text-on-hero hover:bg-white/30 sm:text-sm"><Bell size={18} aria-hidden />{t.hub.remindShort}</a>
        </div>
      </section>

      <div className="mt-6 space-y-6">
        <PrepChecklist personId={person.id} year={next.date.year} daysUntil={next.daysUntil} />
        <IdeasHub personId={person.id} name={person.name} initial={ideas} />
        <RemindCard personId={person.id} name={person.name} initial={remindDays} />
        <AboutCard
          personId={person.id}
          name={person.name}
          interests={person.interests ?? ""}
          notes={person.notes ?? ""}
          labels={{
            title: t.hub.about,
            interests: t.person.interests,
            interestsPh: t.person.interestsPh,
            description: t.person.description,
            descriptionPh: t.person.descriptionPh,
            save: t.hub.save,
            saved: t.person.saved,
          }}
        />

        <details className="card group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-extrabold">
            {t.hub.details}
            <ChevronDown size={20} className="text-muted transition group-open:rotate-180" aria-hidden />
          </summary>
          <div className="mt-5">
            <PersonForm basicsOnly action={updatePersonBasics.bind(null, person.id)} person={person} submitLabel={t.person.save} />
          </div>
          <form action={deleteLovedOne.bind(null, person.id)} className="mt-6 border-t border-line pt-4">
            <button className="min-h-11 text-sm font-bold text-red-500 hover:underline">{t.person.remove(person.name)}</button>
          </form>
        </details>
      </div>
    </div>
  );
}
