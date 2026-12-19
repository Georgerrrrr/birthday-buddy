import Link from "next/link";
import { InstallButton } from "@/components/pwa";
import { getCurrentUser } from "@/lib/dal";
import { getDict } from "@/lib/i18n/server";

export default async function Home() {
  const user = await getCurrentUser();
  const { t } = await getDict();
  return (
    <div className="mx-auto max-w-3xl px-4">
      <section className="py-20 text-center sm:py-28">
        <p className="text-5xl" aria-hidden>🎂</p>
        <h1 className="mt-6 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{t.home.title}</h1>
        <p className="mx-auto mt-4 max-w-md text-lg text-muted">{t.home.lead}</p>
        <div className="mt-8 flex flex-col items-center gap-3">
          <Link href={user ? "/dashboard" : "/signup"} className="btn-primary px-8 py-3 text-base">
            {user ? t.home.ctaUser : t.home.ctaNew}
          </Link>
          <InstallButton className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline" label={t.home.getApp} />
        </div>
      </section>

      <section className="border-t border-line py-16">
        <ol className="grid gap-8 sm:grid-cols-3">
          {t.home.steps.map(([title, text], i) => (
            <li key={title}>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white">{i + 1}</span>
              <h2 className="mt-4 font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer className="border-t border-line py-8 text-center text-sm text-muted">{t.home.footer}</footer>
    </div>
  );
}
