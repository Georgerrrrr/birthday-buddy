import { cookies, headers } from "next/headers";
import { dicts, isLocale, type Locale } from "./dict";

export const LOCALE_COOKIE = "lang";

/** Cookie first, then the browser's language; Bulgarian for bg, otherwise English. */
export async function getLocale(): Promise<Locale> {
  const h = await headers();
  const forced = h.get("x-site-locale"); // set by the proxy for /bg and /en addresses
  if (isLocale(forced)) return forced;
  const c = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(c)) return c;
  const accept = h.get("accept-language") ?? "";
  return /^\s*bg\b/i.test(accept) || /(^|,)\s*bg\b/i.test(accept.split(",")[0]) ? "bg" : "en";
}

export async function getDict() {
  const locale = await getLocale();
  return { locale, t: dicts[locale] };
}
