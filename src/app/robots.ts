import type { MetadataRoute } from "next";

const base = (process.env.APP_URL ?? "https://birthdaybuddy.party").replace(/\/$/, "");

// Search and AI crawlers are welcome on the public pages; private screens are off limits.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/dashboard", "/calendar", "/people", "/settings", "/login", "/signup", "/card", "/bg/card", "/en/card"] }],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
