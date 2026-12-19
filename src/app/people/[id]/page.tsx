import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteLovedOne, updateLovedOne } from "@/app/actions/people";
import { IdeasPanel } from "@/components/ideas-panel";
import { PersonForm } from "@/components/person-form";
import { describeDaysUntil, monthName, nextBirthday, todayIn } from "@/lib/birthdays";
import { getLovedOne, requireUser } from "@/lib/dal";

export default async function PersonPage({ params }: PageProps<"/people/[id]">) {
  const user = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const person = await getLovedOne(user.id, id);
  if (!person) notFound();
  const next = nextBirthday(person, todayIn(user.timezone));

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <Link href="/dashboard" className="text-sm text-muted hover:text-ink">← Birthdays</Link>
      <h1 className="mt-3 text-3xl font-semibold">{person.name}</h1>
      <p className="mt-1 text-muted">
        {monthName(person.birthMonth)} {person.birthDay}
        {" · "}
        <span className={next.daysUntil <= 7 ? "font-medium text-ink" : ""}>{describeDaysUntil(next.daysUntil)}</span>
        {next.turning ? ` · turns ${next.turning}` : ""}
      </p>

      <div className="mt-8">
        <IdeasPanel personId={person.id} name={person.name} />
      </div>

      <details className="card mt-6 group">
        <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
          Edit details
          <span className="text-muted transition group-open:rotate-180" aria-hidden>⌄</span>
        </summary>
        <div className="mt-5">
          <PersonForm action={updateLovedOne.bind(null, person.id)} person={person} submitLabel="Save changes" />
        </div>
        <form action={deleteLovedOne.bind(null, person.id)} className="mt-6 border-t border-line pt-4">
          <button className="text-sm text-red-600 hover:underline">Remove {person.name}</button>
        </form>
      </details>
    </div>
  );
}
