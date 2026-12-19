import Link from "next/link";
import { addLovedOne } from "@/app/actions/people";
import { PersonForm } from "@/components/person-form";
import { requireUser } from "@/lib/dal";

export const metadata = { title: "Add a birthday · Birthday Buddy" };

export default async function NewPerson() {
  await requireUser();
  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <Link href="/dashboard" className="text-sm text-muted hover:text-ink">← Birthdays</Link>
      <h1 className="mt-3 text-2xl font-semibold">Add a birthday</h1>
      <div className="mt-6">
        <PersonForm action={addLovedOne} submitLabel="Add birthday" />
      </div>
    </div>
  );
}
