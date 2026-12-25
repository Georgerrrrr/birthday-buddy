import { NextResponse, type NextRequest } from "next/server";

// Public pages also live under /bg and /en so search engines can index each language at its own address.
// The unprefixed address keeps working and follows the visitor's cookie or browser language.
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const m = pathname.match(/^\/(bg|en)(\/.*)?$/);
  const headers = new Headers(req.headers);
  if (!m) {
    headers.set("x-site-path", pathname);
    return NextResponse.next({ request: { headers } });
  }
  const [, lang, rest] = m;
  const cookie = req.cookies.get("lang")?.value;
  // A visitor who chose another language is sent to that language's address.
  if ((cookie === "bg" || cookie === "en") && cookie !== lang) {
    const url = req.nextUrl.clone();
    url.pathname = `/${cookie}${rest ?? ""}`;
    return NextResponse.redirect(url);
  }
  const path = rest ?? "/";
  headers.set("x-site-locale", lang);
  headers.set("x-site-path", path);
  const url = req.nextUrl.clone();
  url.pathname = path;
  url.search = search;
  return NextResponse.rewrite(url, { request: { headers } });
}

export const config = {
  matcher: ["/((?!_next/|api/|.*\\..*).*)"],
};
