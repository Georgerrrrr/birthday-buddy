import Link from "next/link";
import { addLovedOne } from "@/app/actions/people";
import { PersonForm } from "@/components/person-form";
import { listLovedOnes, requireUser } from "@/lib/dal";
import { describeDaysUntil, monthName, nextBirthday, parseReminderDays, todayIn } from "@/lib/birthdays";

export const metadata = { title: "Dashboard · Birthday Buddy" };

function pillClass(days: number) {
  if (days === 0) return "bg-rose text-white";
  if (days <= 7) return "bg-sun/70 text-ink";
  if (days <= 30) return "bg-mint text-ink";
  return "bg-cream text-muted border border-line";
}

export default async function Dashboard({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireUser();
  const { welcome } = await searchParams;
  const today = todayIn(user.timezone);
  const people = (await listLovedOnes(user.id))
    .map((p) => ({ ...p, next: nextBirthday(p, today) }))
    .sort((a, b) => a.next.daysUntil - b.next.daysUntil);
  const soon = people.filter((p) => p.next.daysUntil <= 30);

  const channels = [
    user.notifyEmail && "email",
    user.notifySms && user.phone && "text",
    user.notifyCall && user.phone && "a call on the day",
  ].filter(Boolean);
  const days = parseReminderDays(user.reminderDays);

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      {welcome && (
        <div className="mb-6 rounded-2xl bg-peach/60 px-5 py-4">
          <p className="font-semibold">Welcome, {user.name}! 🎉</p>
          <p className="text-sm text-muted">Add the first person whose birthday you never want to miss.</p>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold">Hi {user.name.split(" ")[0]} 👋</h1>
          <p className="mt-1 text-muted">
            {soon.length === 0
              ? "No birthdays in the next 30 days."
              : `${soon.length} ${soon.length === 1 ? "birthday" : "birthdays"} in the next 30 days.`}
          </p>
        </div>
        <Link href="/settings" className="rounded-2xl border border-line bg-white px-4 py-2.5 text-sm hover:border-rose">
          🔔 Reminders by <b>{channels.length ? channels.join(", ") : "nothing yet"}</b>
          {days.length > 0 && <span className="text-muted"> · {days.map((d) => (d === 0 ? "on the day" : `${d}d before`)).join(", ")}</span>}
        </Link>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_24rem]">
        <section>
          <h2 className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">Your people</h2>
          {people.length === 0 ? (
            <div className="card text-center text-muted">
              <p className="text-4xl">🎈</p>
              <p className="mt-2">Nobody here yet. Add someone with the form.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {people.map((p) => (
                <li key={p.id}>
                  <Link href={`/people/${p.id}`} className="card flex items-center gap-4 p-4 transition hover:border-rose">
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-peach/70 leading-none">
                      <span className="text-[10px] font-semibold uppercase">{monthName(p.birthMonth).slice(0, 3)}</span>
                      <span className="text-lg font-bold">{p.birthDay}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{p.name}</p>
                      <p className="truncate text-sm text-muted">
                        {[p.relationship, p.next.turning && `turning ${p.next.turning}`].filter(Boolean).join(" · ") || "Birthday"}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${pillClass(p.next.daysUntil)}`}>
                      {describeDaysUntil(p.next.daysUntil)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside id="add" className="card h-fit scroll-mt-24 lg:sticky lg:top-24">
          <h2 className="font-display text-xl font-semibold">Add someone</h2>
          <div className="mt-4">
            <PersonForm action={addLovedOne} submitLabel="Add birthday" resetOnSuccess />
          </div>
        </aside>
      </div>
    </div>
  );
}
