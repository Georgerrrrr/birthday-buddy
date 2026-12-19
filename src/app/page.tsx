import Link from "next/link";
import { InstallButton } from "@/components/pwa";
import { getCurrentUser } from "@/lib/dal";

const steps = [
  { emoji: "✍️", title: "Sign up in a minute", text: "Add your email and phone number so we know how to reach you." },
  { emoji: "👨‍👩‍👧", title: "Add your people", text: "Names, birthdays, and a few things they love. That's it." },
  { emoji: "🔔", title: "We remind you", text: "By email, text message or a phone call, a week ahead, the day before and on the day." },
];

const features = [
  { emoji: "📧", title: "Email reminders", text: "A friendly heads-up in your inbox with time to plan." },
  { emoji: "💬", title: "Text messages", text: "A short SMS so you see it even when you're busy." },
  { emoji: "📞", title: "A phone call", text: "On the big day we can call you, so it's impossible to forget." },
  { emoji: "🎁", title: "Gift ideas", text: "Personal gift suggestions based on what they love, with price ranges." },
  { emoji: "🗓️", title: "Plans for the day", text: "Ideas for how to celebrate, from small gestures to big surprises." },
  { emoji: "💌", title: "The right words", text: "A warm birthday message drafted for you to send or tweak." },
];

export default async function Home() {
  const user = await getCurrentUser();
  const cta = user ? { href: "/dashboard", label: "Go to your dashboard" } : { href: "/signup", label: "Start for free" };

  return (
    <>
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-peach/60 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute top-40 -left-24 h-72 w-72 rounded-full bg-sun/30 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-2 md:pt-28 md:pb-36">
          <div>
            <p className="mb-4 inline-flex rounded-full bg-white px-3 py-1 text-sm font-medium text-rose shadow-sm">
              Never miss a birthday again
            </p>
            <h1 className="font-display text-5xl leading-[1.05] font-semibold tracking-tight md:text-6xl">
              Remember every birthday of the people you love.
            </h1>
            <p className="mt-6 max-w-lg text-lg text-muted">
              Add their birthdays once. We&apos;ll remind you by email, text or phone call, and help you
              pick the perfect gift and plan a day they&apos;ll remember.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={cta.href} className="btn-primary px-7 py-3 text-base">{cta.label}</Link>
              {!user && <Link href="/login" className="btn-ghost px-7 py-3 text-base">I have an account</Link>}
            </div>
            <div className="mt-4">
              <InstallButton className="text-sm font-medium text-rose hover:underline" label="Get the app on your phone" />
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-sm">
            <div className="card rotate-2 space-y-3 p-5">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">Coming up</p>
              {[
                ["Mom", "Today! 🎉", "bg-rose text-white"],
                ["Alex", "Tomorrow", "bg-sun/70"],
                ["Grandpa", "In 6 days", "bg-mint"],
              ].map(([name, when, pill]) => (
                <div key={name} className="flex items-center justify-between rounded-2xl border border-line px-4 py-3">
                  <span className="font-medium">{name}</span>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${pill}`}>{when}</span>
                </div>
              ))}
            </div>
            <div className="card absolute -bottom-24 -left-6 w-60 -rotate-3 p-4 text-sm shadow-lg">
              <p className="font-semibold">💬 Birthday Buddy</p>
              <p className="mt-1 text-muted">It&apos;s Mom&apos;s birthday today, turning 60! Give her a call 💐</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="font-display text-center text-3xl font-semibold md:text-4xl">How it works</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {steps.map((s, i) => (
            <div key={s.title} className="card">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-peach text-xl">{s.emoji}</span>
                <span className="text-sm font-semibold text-muted">Step {i + 1}</span>
              </div>
              <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
              <p className="mt-1 text-muted">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white/60 py-16">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="font-display text-center text-3xl font-semibold md:text-4xl">More than a reminder</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-muted">
            Remembering is step one. Birthday Buddy also helps you make the day special.
          </p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="rounded-3xl border border-line bg-cream p-6">
                <span className="text-3xl" aria-hidden>{f.emoji}</span>
                <h3 className="mt-3 font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-muted">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="rounded-[2rem] bg-rose px-8 py-14 text-center text-white">
          <h2 className="font-display text-3xl font-semibold md:text-4xl">Make someone&apos;s day this year.</h2>
          <p className="mx-auto mt-3 max-w-lg text-white/85">It takes two minutes to add the people who matter most.</p>
          <Link href={cta.href} className="btn mt-8 bg-white px-7 py-3 text-base text-rose hover:bg-cream">{cta.label}</Link>
        </div>
      </section>
    </>
  );
}
