import { BellRing, ClipboardList, Gift, Heart, MessageCircleHeart, UserPlus } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Avatar } from "@/components/people-ui";
import { InstallButton } from "@/components/pwa";
import { getCurrentUser } from "@/lib/dal";
import { cardEnabled } from "@/lib/card";
import { tryEnabled } from "@/lib/try";
import { TryOut } from "@/components/try-out";
import { growthDicts } from "@/lib/i18n/growth";
import { getDict } from "@/lib/i18n/server";

export default async function Landing() {
  if (await getCurrentUser()) redirect("/dashboard");
  const { t, locale } = await getDict();
  const g = growthDicts[locale];
  // The try-out without sign-up is switched off for now (TRY_ENABLED=1 turns it back on).
  const tryOn = tryEnabled();
  // The screenshot gifts are promoted only once the Gemini key is on the paid plan (Google's terms for EU users).
  const shots = process.env.GEMINI_PAID === "1" && Boolean(process.env.GEMINI_API_KEY);
  const u = t.ui;
  const icons = [UserPlus, BellRing, Gift];
  const whyIcons = [BellRing, ClipboardList, Heart];
  const site = (process.env.APP_URL ?? "https://birthdaybuddy.party").replace(/\/$/, "");
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: "Birthday Buddy", url: site, description: t.home.lead },
      {
        "@type": "WebApplication",
        name: "Birthday Buddy",
        url: site,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Web, Android, iOS",
        description: t.home.lead,
        offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
      },
    ],
  };

  return (
    <div className="mx-auto max-w-5xl px-4">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <section className="grid items-center gap-10 py-12 md:grid-cols-[1.1fr_1fr] md:py-20">
        <div>
          <span className="pill">{u.landingPill}</span>
          <h1 className="mt-5 text-[40px] leading-[1.05] font-extrabold tracking-tight text-balance md:text-[58px]">
            {u.landingTitle1} <span className="text-accent">{u.landingTitle2}</span>
          </h1>
          <p className="mt-5 max-w-md text-lg text-muted">{u.landingLead}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className="btn-primary h-[54px] px-7 text-base">{u.startFree}</Link>
            <InstallButton label={u.getApp} className="btn-ghost h-[54px] px-6 text-base" />
          </div>
          <p className="mt-4 text-sm text-muted">{u.landingNote}</p>
          {tryOn && (
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm font-bold">
              <a href="#try" className="text-accent underline-offset-4 hover:underline">{g.tryPill} →</a>
            </div>
          )}
        </div>

        <div aria-hidden className="mx-auto w-full max-w-sm">
          <div className="rounded-card bg-hero p-5 text-on-hero shadow-xl">
            <p className="text-sm font-extrabold tracking-wider uppercase opacity-90">{u.nextBirthday}</p>
            <div className="mt-3 flex items-center gap-4">
              <div className="leading-none">
                <span className="text-[64px] font-extrabold tracking-tight">7</span>
                <p className="mt-1 text-sm font-extrabold uppercase">{u.days}</p>
              </div>
              <div className="ml-auto flex items-center gap-3 text-right">
                <div>
                  <p className="text-lg font-extrabold">{u.turns(u.previewName, 30)}</p>
                  <p className="text-sm opacity-90">{u.previewRel}</p>
                </div>
                <Avatar name={u.previewName} id={0} size={52} />
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <span className="btn bg-hero-b1 py-3 text-on-hero-b1"><Gift size={18} />{u.gift}</span>
              <span className="btn bg-hero-b2 py-3 text-on-hero-b2"><MessageCircleHeart size={18} />{u.wish}</span>
            </div>
          </div>
          <ul className="card mt-3 divide-y divide-line p-0 sm:p-0">
            {u.previewOthers.map(([name, rel, d], i) => (
              <li key={name} className="flex items-center gap-3.5 px-4 py-3">
                <Avatar name={name} id={i + 1} />
                <div className="flex-1">
                  <p className="font-extrabold">{name}</p>
                  <p className="text-sm text-muted">{rel}</p>
                </div>
                <span className="pill">{u.inDays(d)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {tryOn && <TryOut shots={shots} cards={cardEnabled()} />}

      <section id="how" className="scroll-mt-24 pb-16">
        <h2 className="text-2xl font-extrabold">{u.howItWorks}</h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          {t.home.steps.map(([title, text], i) => {
            const Icon = icons[i];
            return (
              <li key={title} className="card">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-soft text-on-soft"><Icon size={24} aria-hidden /></span>
                <h3 className="mt-4 text-lg font-extrabold">{title}</h3>
                <p className="mt-1 text-sm text-muted">{text}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section id="why" className="scroll-mt-24 pb-16">
        <h2 className="text-2xl font-extrabold">{u.whyTitle}</h2>
        <p className="mt-2 max-w-2xl text-muted">{u.whyLead}</p>
        <ul className="mt-5 grid gap-4 md:grid-cols-3">
          {u.whyItems.map(([title, text], i) => {
            const Icon = whyIcons[i];
            return (
              <li key={title} className="card">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-soft text-on-soft"><Icon size={24} aria-hidden /></span>
                <h3 className="mt-4 text-lg font-extrabold">{title}</h3>
                <p className="mt-1 text-sm text-muted">{text}</p>
              </li>
            );
          })}
        </ul>
        <p className="mt-5 text-sm text-muted">{u.whyNote}</p>
      </section>
    </div>
  );
}
