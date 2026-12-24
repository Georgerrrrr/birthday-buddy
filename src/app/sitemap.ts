import type { MetadataRoute } from "next";
import { giftTopics, wishTopics } from "@/lib/content-more";

const base = (process.env.APP_URL ?? "https://birthdaybuddy.party").replace(/\/$/, "");
const pages: [string, MetadataRoute.Sitemap[number]["changeFrequency"], number][] = [
  ["", "weekly", 1],
  ["/wishes", "monthly", 0.8],
  ["/gift-ideas", "monthly", 0.8],
  ["/namedays", "monthly", 0.8],
  ...wishTopics.en.map((x) => [`/wishes/${x.slug}`, "monthly", 0.7] as [string, "monthly", number]),
  ...giftTopics.en.map((x) => [`/gift-ideas/${x.slug}`, "monthly", 0.7] as [string, "monthly", number]),
  ["/privacy", "yearly", 0.2],
  ["/terms", "yearly", 0.2],
];

// Every page is listed once per language, each pointing at its translation (hreflang).
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return pages.flatMap(([p, changeFrequency, priority]) =>
    (["bg", "en"] as const).map((l) => ({
      url: `${base}/${l}${p}`,
      lastModified: now,
      changeFrequency,
      priority,
      alternates: { languages: { bg: `${base}/bg${p}`, en: `${base}/en${p}` } },
    })),
  );
}
