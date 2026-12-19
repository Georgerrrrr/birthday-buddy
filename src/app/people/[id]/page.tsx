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
    <div className="mx-auto max-w-6xl px-5 py-10">
      <Link href="/dashboard" className="text-sm text-muted hover:text-rose">← All birthdays</Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold">{person.name}</h1>
          <p className="mt-1 text-muted">
            {monthName(person.birthMonth)} {person.birthDay}
            {person.birthYear ? `, ${person.birthYear}` : ""} ·{" "}
            <b className="text-ink">{describeDaysUntil(next.daysUntil)}</b>
            {next.turning ? ` · turning ${next.turning}` : ""}
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_24rem]">
        <IdeasPanel personId={person.id} name={person.name} />
        <aside className="space-y-4">
          <div className="card">
            <h2 className="font-display text-xl font-semibold">Details</h2>
            <div className="mt-4">
              <PersonForm action={updateLovedOne.bind(null, person.id)} person={person} submitLabel="Save changes" />
            </div>
          </div>
          <form action={deleteLovedOne.bind(null, person.id)}>
            <button className="btn-danger w-full">Remove {person.name}</button>
          </form>
        </aside>
      </div>
    </div>
  );
}
