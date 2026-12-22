import type { MetadataRoute } from "next";

const base = (process.env.APP_URL ?? "https://birthdaybuddy.party").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/wishes`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/gift-ideas`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];
}
