import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { giftTopics as topics } from "@/lib/content-more";
import { getDict } from "@/lib/i18n/server";

const ROOT = "/gift-ideas";

async function find(slug: string) {
  const { locale, t } = await getDict();
  const topic = topics[locale].find((x) => x.slug === slug);
  return { locale, t, topic, all: topics[locale] };
}

export async function generateMetadata({ params }: PageProps<"/gift-ideas/[slug]">): Promise<Metadata> {
  const { topic } = await find((await params).slug);
  return topic ? { title: topic.title, description: topic.description } : {};
}

export default async function Page({ params }: PageProps<"/gift-ideas/[slug]">) {
  const slug = (await params).slug;
  const { locale, t, topic, all } = await find(slug);
  if (!topic) notFound();
  const pre = locale === "bg" ? "Още" : "More";
  return (
    <article className="mx-auto max-w-2xl px-4 py-12">
      <Link href={ROOT} className="text-sm font-bold text-muted hover:text-ink">← {locale === "bg" ? "Всички" : "All"}</Link>
      <h1 className="mt-3 text-3xl font-semibold">{topic.title}</h1>
      <p className="mt-3 leading-relaxed text-muted">{topic.intro}</p>
      <ul className="mt-6 space-y-3">
        {topic.items.map((i) => (
          <li key={i} className="rounded-2xl border border-line bg-surface p-4 leading-relaxed">{i}</li>
        ))}
      </ul>
      <p className="mt-6 rounded-2xl bg-surface p-4 leading-relaxed"><strong>{locale === "bg" ? "Съвет: " : "Tip: "}</strong>{topic.tip}</p>
      <h2 className="mt-10 text-lg font-semibold">{pre}</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {all.filter((x) => x.slug !== slug).map((x) => (
          <li key={x.slug}><Link href={`${ROOT}/${x.slug}`} className="btn-ghost inline-flex">{x.title}</Link></li>
        ))}
      </ul>
      <aside className="mt-10 rounded-2xl bg-accent p-5 text-on-accent">
        <p className="font-semibold">{locale === "bg" ? "Birthday Buddy ти напомня навреме и пази идеите за всеки близък. Безплатно." : "Birthday Buddy reminds you in time and keeps ideas for every loved one. Free."}</p>
        <Link href="/signup" className="btn-ghost mt-3 inline-flex">{t.ui.startFree}</Link>
      </aside>
    </article>
  );
}
