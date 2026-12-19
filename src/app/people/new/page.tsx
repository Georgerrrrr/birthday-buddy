import Link from "next/link";
import { addLovedOne } from "@/app/actions/people";
import { PersonForm } from "@/components/person-form";
import { requireUser } from "@/lib/dal";
import { getDict } from "@/lib/i18n/server";

export default async function NewPerson() {
  await requireUser();
  const { t } = await getDict();
  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <title>{`${t.person.addTitle} · Birthday Buddy`}</title>
      <Link href="/dashboard" className="text-sm text-muted hover:text-ink">{t.person.back}</Link>
      <h1 className="mt-3 text-2xl font-semibold">{t.person.addTitle}</h1>
      <div className="mt-6">
        <PersonForm action={addLovedOne} submitLabel={t.person.addButton} />
      </div>
    </div>
  );
}
