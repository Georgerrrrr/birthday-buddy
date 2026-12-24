import type { Metadata } from "next";
import { CardView } from "@/components/card-view";
import { notFound } from "next/navigation";
import { cardEnabled, readCard } from "@/lib/card";
import { getLocale } from "@/lib/i18n/server";
import { growthDicts } from "@/lib/i18n/growth";

type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const c = readCard(await searchParams);
  const locale = await getLocale();
  const t = growthDicts[locale];
  const base = process.env.APP_URL ?? "https://birthdaybuddy.party";
  const q = new URLSearchParams({ l: locale, ...(c.to ? { n: c.to } : {}), ...(c.from ? { f: c.from } : {}), ...(c.look === "gold" ? { s: "1" } : {}) });
  const image = `${base}/api/card-image?${q}`;
  const title = t.cardMeta(c.from);
  // Not for search engines: a card is private to whoever got the link. The preview shows only name and sender, never the message.
  return {
    title,
    description: t.cardMetaLead,
    robots: { index: false, follow: false },
    openGraph: { title, description: t.cardMetaLead, type: "website", siteName: "Birthday Buddy", images: [{ url: image, width: 1200, height: 630, alt: title }] },
    twitter: { card: "summary_large_image", title, description: t.cardMetaLead, images: [image] },
  };
}

export default async function CardPage({ searchParams }: { searchParams: SP }) {
  if (!cardEnabled()) notFound();
  const card = readCard(await searchParams);
  return (
    <CardView card={card} />
  );
}
