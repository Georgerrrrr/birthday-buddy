// Where a gift idea can be bought. Affiliate-ready: set the env vars and every link earns.
//   EMAG_LINK_TEMPLATE  e.g. "https://event.2performant.com/events/click?ad_type=quicklink&aff_code=XXX&unique=YYY&redirect_to={url}"
//   AMAZON_TAG          e.g. "birthdaybuddy-21"
import type { Locale } from "./i18n/dict";

export type ShopLink = { label: string; url: string };

function wrap(template: string | undefined, url: string) {
  return template?.includes("{url}") ? template.replace("{url}", encodeURIComponent(url)) : url;
}

export function shopLinks(title: string, locale: Locale): ShopLink[] {
  const q = encodeURIComponent(title);
  if (locale === "bg") {
    return [
      { label: "eMAG", url: wrap(process.env.EMAG_LINK_TEMPLATE, `https://www.emag.bg/search/${q}`) },
      { label: "Google", url: `https://www.google.com/search?tbm=shop&q=${q}` },
    ];
  }
  const tag = process.env.AMAZON_TAG ? `&tag=${encodeURIComponent(process.env.AMAZON_TAG)}` : "";
  return [
    { label: "Amazon", url: `https://www.amazon.com/s?k=${q}${tag}` },
    { label: "Google", url: `https://www.google.com/search?tbm=shop&q=${q}` },
  ];
}
