import { Cake, ChevronRight, Gift, MessageCircleHeart } from "lucide-react";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { passkeys } from "@/db/schema";
import { PasskeyPrompt } from "@/components/passkey";
import { Confetti } from "@/components/confetti";
import { FirstReminderPrompt } from "@/components/first-reminder";
import { providers } from "@/lib/notify";
import { Avatar, PersonRow } from "@/components/people-ui";
import { hourIn, nextBirthday, todayIn } from "@/lib/birthdays";
import { InviteCard } from "@/components/invite-card";
import { ensureInviteCode } from "@/lib/invite";
import { listLovedOnes, requireUser } from "@/lib/dal";
import { getDict } from "@/lib/i18n/server";

function longDate(locale: string, d: { year: number; month: number; day: number }) {
  const s = new Intl.DateTimeFormat(locale === "bg" ? "bg-BG" : "en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(d.year, d.month - 1, d.day)),
  );
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default async function Home({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireUser();
  const { locale, t } = await getDict();
  const { added } = await searchParams;
  const today = todayIn(user.timezone);
  const people = (await listLovedOnes(user.id))
    .map((p) => ({ ...p, next: nextBirthday(p, today) }))
    .sort((a, b) => a.next.daysUntil - b.next.daysUntil);
  const hasPasskey = (await db.$count(passkeys, eq(passkeys.userId, user.id))) > 0;
  const first = people[0];
  const vapidKey = providers().push ? (process.env.VAPID_PUBLIC_KEY ?? null) : null;
  const newcomer = typeof added === "string" ? people.filter((p) => p.name === added).sort((a, b) => b.id - a.id)[0] : undefined;
  const inviteCode = await ensureInviteCode(user);
  const inviteCard = (
    <InviteCard
      origin={process.env.APP_URL ?? "https://birthdaybuddy.party"}
      code={inviteCode}
      userName={user.name}
      birthday={user.birthMonth && user.birthDay ? { day: user.birthDay, month: user.birthMonth, year: user.birthYear } : null}
    />
  );
  const inMonth = people.filter((p) => p.next.daysUntil <= 31).length;

  return (
    <div className="mx-auto max-w-2xl px-4 pt-6 pb-10">
      <title>{`${t.ui.home} · Birthday Buddy`}</title>
      {!hasPasskey && <PasskeyPrompt />}
      {newcomer && (
        <>
          <Confetti />
          {people.length === 1 && (
            <FirstReminderPrompt name={newcomer.name} email={user.email} vapidKey={vapidKey} />
          )}
          <Link href={`/people/${newcomer.id}`} className="animate-sheet mb-5 block rounded-card bg-soft px-5 py-4 text-on-soft" role="status">
            <span className="block text-lg font-extrabold">{t.ui.celebrate(newcomer.name, newcomer.next.daysUntil)}</span>
            <span className="mt-0.5 block text-sm font-semibold opacity-80">{t.ui.celebrateLead}</span>
          </Link>
        </>
      )}
      <h1 className="text-3xl font-extrabold tracking-tight">{t.ui.greeting(hourIn(user.timezone))}</h1>
      <p className="mt-1 text-muted">{t.ui.monthCount(inMonth)}</p>

      {!first ? (
        <>
          <FirstReminderPrompt demo name={t.ui.first.demoName} email={user.email} vapidKey={vapidKey} />
          <div className="card mt-5 text-center">
            <p className="text-lg font-extrabold">{t.dash.emptyTitle}</p>
            <p className="mt-1 text-sm text-muted">{t.dash.emptyText}</p>
            <Link href="/people/new" className="btn-primary mt-5">{t.dash.emptyCta}</Link>
          </div>
          {inviteCard}
        </>
      ) : (
        <>
          <section className="relative mt-6 rounded-card bg-hero p-5 text-on-hero shadow-lg transition active:scale-[0.99] sm:p-6" aria-label={t.ui.nextBirthday}>
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-extrabold tracking-wider uppercase opacity-90">{t.ui.nextBirthday}</p>
              <ChevronRight size={22} className="shrink-0 opacity-80" aria-hidden />
            </div>
            <div className="mt-3 flex items-center gap-4">
              <Avatar name={first.name} id={first.id} size={64} />
              <div className="min-w-0">
                {/* The whole card opens the person; the buttons below stay their own links. */}
                <Link href={`/people/${first.id}`} className="text-2xl leading-tight font-extrabold break-words after:absolute after:inset-0 after:rounded-card after:content-['']">
                  {first.name}
                </Link>
                <p className="mt-0.5 text-base font-semibold opacity-90">{longDate(locale, first.next.date)}</p>
              </div>
            </div>
            <div className="mt-4 flex items-end gap-3">
              <span className="text-[64px] leading-none font-extrabold tracking-tight">
                {first.next.daysUntil === 0 ? <Cake size={60} strokeWidth={2.2} aria-hidden /> : first.next.daysUntil}
              </span>
              <span className="pb-1.5 text-lg leading-tight font-extrabold">
                {first.next.daysUntil === 0 ? t.ui.today : first.next.daysUntil === 1 ? t.ui.day : t.ui.days}
                {first.next.turning ? <span className="block text-base font-bold opacity-90">{t.dash.turns(first.next.turning)}</span> : null}
              </span>
            </div>
            <div className="relative z-10 mt-5 grid grid-cols-2 gap-2.5">
              <Link href={`/people/${first.id}#gifts`} className="btn bg-hero-b1 py-3 text-on-hero-b1 hover:brightness-105"><Gift size={18} aria-hidden />{t.ui.gift}</Link>
              <Link href={`/people/${first.id}#wishes`} className="btn bg-hero-b2 py-3 text-on-hero-b2 hover:brightness-105"><MessageCircleHeart size={18} aria-hidden />{t.ui.wish}</Link>
            </div>
          </section>

          <div className="mt-8 flex items-baseline justify-between">
            <h2 className="text-xl font-extrabold">{t.ui.soon}</h2>
            <Link href="/calendar" className="text-sm font-bold text-accent">{t.ui.seeAll}</Link>
          </div>
          <ul className="card mt-3 divide-y divide-line overflow-hidden p-0 sm:p-0">
            {people.slice(0, 6).map((p) => (
              <PersonRow key={p.id} p={{ ...p, daysUntil: p.next.daysUntil, turning: p.next.turning }} t={t} locale={locale} />
            ))}
          </ul>
          {inviteCard}
        </>
      )}
    </div>
  );
}
