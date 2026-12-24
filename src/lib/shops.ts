// Where a gift idea can be bought. Affiliate-ready: set the env vars and every link earns.
//   PROFITSHARE_API_USER + PROFITSHARE_API_KEY  eMAG.bg via Profitshare: each target URL gets its own
//     short tracking link from the Profitshare API (cached in memory). Falls back to the plain URL.
//   EMAG_LINK_TEMPLATE  alternative for networks with deeplinks, e.g. "https://...&redirect_to={url}"
//   AMAZON_TAG          e.g. "birthdaybuddy-21"
// eMAG forbids these links in emails, Telegram and messenger groups: use them only on the website.
import { createHmac } from "node:crypto";
import type { Locale } from "./i18n/dict";

export type ShopLink = { label: string; url: string };

const PS_SERVER = process.env.PROFITSHARE_API_URL ?? "https://api.profitshare.bg/";
const psCache = new Map<string, string>();

function wrap(template: string | undefined, url: string) {
  return template?.includes("{url}") ? template.replace("{url}", encodeURIComponent(url)) : url;
}

async function profitshare(name: string, url: string): Promise<string | null> {
  const user = process.env.PROFITSHARE_API_USER;
  const key = process.env.PROFITSHARE_API_KEY;
  if (!user || !key) return null;
  const cached = psCache.get(url);
  if (cached) return cached;
  try {
    const path = "affiliate-links";
    const date = new Date().toUTCString();
    const auth = createHmac("sha1", key).update(`POST${path}/?padding/${user}${date}`).digest("hex");
    const res = await fetch(`${PS_SERVER}${path}/?padding`, {
      method: "POST",
      headers: {
        Date: date,
        "Content-Type": "application/x-www-form-urlencoded",
        "X-PS-Client": user,
        "X-PS-Accept": "json",
        "X-PS-Auth": auth,
      },
      body: new URLSearchParams({ "0[name]": name.slice(0, 100), "0[url]": url }),
      signal: AbortSignal.timeout(4000),
    });
    const json = JSON.stringify(await res.json());
    const link = json.match(/"ps_url"\s*:\s*"([^"]+)"/)?.[1]?.replace(/\\\//g, "/");
    if (!link?.startsWith("https://")) {
      console.warn("profitshare: no link", res.status, json.slice(0, 200));
      return null;
    }
    psCache.set(url, link);
    return link;
  } catch (e) {
    console.warn("profitshare:", e);
    return null;
  }
}

export async function shopLinks(title: string, locale: Locale): Promise<ShopLink[]> {
  const q = encodeURIComponent(title);
  if (locale === "bg") {
    const emag = `https://www.emag.bg/search/${q}`;
    const url = (await profitshare(`BB ${title}`, emag)) ?? wrap(process.env.EMAG_LINK_TEMPLATE, emag);
    return [
      { label: "eMAG", url },
      { label: "Google", url: `https://www.google.com/search?tbm=shop&q=${q}` },
    ];
  }
  const tag = process.env.AMAZON_TAG ? `&tag=${encodeURIComponent(process.env.AMAZON_TAG)}` : "";
  return [
    { label: "Amazon", url: `https://www.amazon.com/s?k=${q}${tag}` },
    { label: "Google", url: `https://www.google.com/search?tbm=shop&q=${q}` },
  ];
}
