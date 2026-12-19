import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_THEME, isTheme, THEME_COOKIE, type Theme } from "./themes";

/** The theme cookie wins (works logged out); otherwise the account's saved theme. */
export async function getTheme(saved?: string | null): Promise<Theme> {
  const c = (await cookies()).get(THEME_COOKIE)?.value;
  if (isTheme(c)) return c;
  return isTheme(saved) ? saved : DEFAULT_THEME;
}
