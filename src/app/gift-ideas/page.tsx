import type { Metadata } from "next";
import Link from "next/link";
import { getDict } from "@/lib/i18n/server";
import { giftIdeas as pages } from "@/lib/content";
import { giftTopics as topics } from "@/lib/content-more";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getDict();
  return { title: pages[locale].title, description: pages[locale].description };
}

export default async function Page() {
  const { locale, t } = await getDict();
  const p = pages[locale];
  return (
    <article className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-semibold">{p.title}</h1>
      <p className="mt-3 leading-relaxed text-muted">{p.intro}</p>
      <ul className="mt-6 flex flex-wrap gap-2">
        {topics[locale].map((x) => (
          <li key={x.slug}><Link href={`/gift-ideas/${x.slug}`} className="btn-ghost inline-flex">{x.title}</Link></li>
        ))}
      </ul>
      {p.groups.map((g) => (
        <section key={g.h} className="mt-8">
          <h2 className="text-lg font-semibold">{g.h}</h2>
          <ul className="mt-3 space-y-3">
            {g.items.map((i) => (
              <li key={i} className="rounded-2xl border border-line bg-surface p-4 leading-relaxed">{i}</li>
            ))}
          </ul>
        </section>
      ))}
      <aside className="mt-10 rounded-2xl bg-accent p-5 text-on-accent">
        <p className="font-semibold">{p.cta}</p>
        <Link href="/signup" className="btn-ghost mt-3 inline-flex">{t.ui.startFree}</Link>
      </aside>
    </article>
  );
}
