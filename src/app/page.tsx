import Link from "next/link";
import { InstallButton } from "@/components/pwa";
import { getCurrentUser } from "@/lib/dal";

const steps = [
  ["Add the people you love", "Their name and birthday. That's all."],
  ["Choose how to be reminded", "Email, Telegram, phone notification, text or a call."],
  ["Never miss a birthday", "We remind you a week before, the day before and on the day, with gift ideas."],
];

export default async function Home() {
  const user = await getCurrentUser();
  return (
    <div className="mx-auto max-w-3xl px-4">
      <section className="py-20 text-center sm:py-28">
        <p className="text-5xl" aria-hidden>🎂</p>
        <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl">Never forget a birthday again.</h1>
        <p className="mx-auto mt-4 max-w-md text-lg text-muted">
          Add your loved ones once. We remind you in time and help you make their day special.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3">
          <Link href={user ? "/dashboard" : "/signup"} className="btn-primary px-8 py-3 text-base">
            {user ? "Open my birthdays" : "Get started, it's free"}
          </Link>
          <InstallButton className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline" label="Get the app on your phone" />
        </div>
      </section>

      <section className="border-t border-line py-16">
        <ol className="grid gap-8 sm:grid-cols-3">
          {steps.map(([title, text], i) => (
            <li key={title}>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white">{i + 1}</span>
              <h2 className="mt-4 font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer className="border-t border-line py-8 text-center text-sm text-muted">
        Birthday Buddy · Made so nobody&apos;s birthday gets forgotten
      </footer>
    </div>
  );
}
