import Link from "next/link";
import { addLovedOne } from "@/app/actions/people";
import { PersonForm } from "@/components/person-form";
import { requireUser } from "@/lib/dal";
import { getDict } from "@/lib/i18n/server";

export default async function NewPerson() {
  const user = await requireUser();
  const { t } = await getDict();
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
