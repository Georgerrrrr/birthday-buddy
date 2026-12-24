import { ChevronDown, ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteLovedOne, updatePersonBasics, withLinks } from "@/app/actions/people";
import { Avatar, shortDate } from "@/components/people-ui";
import { PersonForm } from "@/components/person-form";
import { cardEnabled } from "@/lib/card";
import { flowersEnabled } from "@/lib/flowers";
import { AboutCard, IdeasHub, PersonTabs, PlanCard, PrepChecklist, RemindCard } from "@/components/person-hub";
import { nextBirthday, parseReminderDays, todayIn } from "@/lib/birthdays";
import { getLovedOne, requireUser } from "@/lib/dal";
import { nextNameDay } from "@/lib/namedays";
import { getDict } from "@/lib/i18n/server";
import { shotsMode } from "@/lib/profile-gifts";
import { builtinIdeas } from "@/lib/ideas-builtin";

export default async function PersonPage({ params }: PageProps<"/people/[id]">) {
  const user = await requireUser();
  const { locale, t } = await getDict();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const person = await getLovedOne(user.id, id);
  if (!person) notFound();
  const next = nextBirthday(person, todayIn(user.timezone));
  const nameDay = nextNameDay(person.name, todayIn(user.timezone));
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

      {nameDay && (
        <p className="mt-3 rounded-card bg-surface px-4 py-2 text-sm font-semibold" data-testid="name-day">
          🌸 {t.reminder.ndLabel(nameDay.title, shortDate(locale, nameDay.date.month, nameDay.date.day), t.reminder.when(nameDay.daysUntil))}
        </p>
      )}

      <section id="countdown" className="mt-5 rounded-card bg-hero px-6 py-5 text-on-hero" aria-live="polite">
        {isToday ? (
          <p className="text-3xl font-extrabold">{t.hub.todayTitle}</p>
        ) : (
          <div className="flex items-center gap-4">
            <span className="text-6xl leading-none font-extrabold tabular-nums" data-testid="days-left">{next.daysUntil}</span>
            <span className="text-lg leading-tight font-bold">
              {t.hub.daysLeft(next.daysUntil)}
              <span className="block text-base font-semibold opacity-85">{t.hub.until(person.name)}</span>
            </span>
          </div>
        )}
      </section>

      {flowersEnabled(user.email) && (
        <Link href={`/people/${person.id}/flowers`} className="btn-primary mt-4 w-full">
          💐 {locale === "bg" ? "Изпрати цветя с картичка" : "Send flowers with a card"}
        </Link>
      )}

      <div className="mt-4">
        <PersonTabs
          panels={[
            { id: "gifts", label: t.hub.tabs.gifts, content: <IdeasHub show="gifts" personId={person.id} name={person.name} initial={ideas} shots={shotsMode(user.email)} /> },
            { id: "wishes", label: t.hub.tabs.wishes, content: <IdeasHub show="wishes" personId={person.id} name={person.name} initial={ideas} cards={cardEnabled()} /> },
            {
              id: "prep",
              label: t.hub.tabs.prep,
              content: (
                <>
                  <PrepChecklist personId={person.id} year={next.date.year} daysUntil={next.daysUntil} />
                  <PlanCard plan={ideas.plan} title={t.hub.plan} />
                </>
              ),
            },
            {
              id: "settings",
              label: t.hub.tabs.settings,
              content: (
                <>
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
                </>
              ),
            },
          ]}
        />
      </div>
    </div>
  );
}
