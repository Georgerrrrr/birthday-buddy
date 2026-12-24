import Link from "next/link";
import { addLovedOne } from "@/app/actions/people";
import { InviteCard } from "@/components/invite-card";
import { PersonForm } from "@/components/person-form";
import { requireUser } from "@/lib/dal";
import { getDict } from "@/lib/i18n/server";
import { inviteDicts } from "@/lib/i18n/invite";
import { ensureInviteCode, invitePath } from "@/lib/invite";

export default async function NewPerson({ searchParams }: PageProps<"/people/new">) {
  const user = await requireUser();
  const { t, locale } = await getDict();
  const inv = inviteDicts[locale];
  const { mode } = await searchParams;

  if (mode === "manual") {
    return (
      <div className="mx-auto max-w-xl px-4 pt-6 pb-10">
        <title>{`${t.person.addTitle} · Birthday Buddy`}</title>
        <h1 className="text-3xl font-extrabold tracking-tight">{t.person.addTitle}</h1>
        <div className="mt-6">
          <PersonForm action={addLovedOne} defaultRemindDays={user.reminderDays} />
        </div>
        <Link href="/people/import" className="btn-ghost mt-6">{t.importer.link}</Link>
      </div>
    );
  }

  if (mode === "link") {
    const code = await ensureInviteCode(user);
    return (
      <div className="mx-auto max-w-xl px-4 pt-6 pb-10">
        <title>{`${inv.cardTitle} · Birthday Buddy`}</title>
        <Link href="/people/new" className="text-sm font-bold text-accent">← {inv.back}</Link>
        <InviteCard
          origin={process.env.APP_URL ?? "https://birthdaybuddy.party"}
          code={invitePath(user.name, code)}
          userName={user.name}
          nameConfirmed={user.nameConfirmed}
          birthday={user.birthMonth && user.birthDay ? { day: user.birthDay, month: user.birthMonth, year: user.birthYear } : null}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 pt-6 pb-10">
      <title>{`${inv.chooseTitle} · Birthday Buddy`}</title>
      <h1 className="text-3xl font-extrabold tracking-tight">{inv.chooseTitle}</h1>
      <div className="mt-6 grid gap-3">
        <Link href="/people/new?mode=link" className="card block p-5">
          <span className="block text-lg font-extrabold">{inv.chooseLink}</span>
          <span className="mt-1 block text-sm text-muted">{inv.chooseLinkHint}</span>
        </Link>
        <Link href="/people/new?mode=manual" className="card block p-5">
          <span className="block text-lg font-extrabold">{inv.chooseManual}</span>
          <span className="mt-1 block text-sm text-muted">{inv.chooseManualHint}</span>
        </Link>
      </div>
    </div>
  );
}
