"use client";

import { CalendarDays, House, Plus, SlidersHorizontal, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useT } from "@/lib/i18n/client";
import { friendsDicts } from "@/lib/i18n/friends";

const TABS = [
  { href: "/dashboard", key: "home", Icon: House },
  { href: "/calendar", key: "calendar", Icon: CalendarDays },
  { href: "/people/new", key: "add", Icon: Plus },
  { href: "/friends", key: "friends", Icon: Users },
  { href: "/settings", key: "settings", Icon: SlidersHorizontal },
] as const;

function isActive(href: string, path: string) {
  if (href === "/dashboard") return path === "/dashboard" || /^\/people\/\d/.test(path);
  if (href === "/friends") return path === href || path.startsWith("/friends/");
  return path === href;
}

function useLabel() {
  const t = useT();
  const f = friendsDicts[useLocale()];
  return (key: string) => (key === "friends" ? f.tab : t.ui[key as "home"]);
}

/** Phone: fixed bottom tab bar. */
export function BottomNav() {
  const path = usePathname();
  const label = useLabel();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Birthday Buddy">
      <ul className="grid h-[84px] grid-cols-5 items-center">
        {TABS.map(({ href, key, Icon }) => {
          const active = isActive(href, path);
          const add = key === "add";
          return (
            <li key={key}>
              <Link href={href} aria-current={active ? "page" : undefined} className={`flex flex-col items-center gap-1 text-xs font-bold ${active ? "text-accent" : "text-muted"}`}>
                {add ? (
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent text-on-accent shadow-md"><Icon size={24} strokeWidth={2.6} aria-hidden /></span>
                ) : (
                  <Icon size={24} strokeWidth={2.2} aria-hidden />
                )}
                {label(key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Desktop: the same four places across the top. */
export function TopNav() {
  const path = usePathname();
  const label = useLabel();
  return (
    <ul className="hidden items-center gap-1 md:flex">
      {TABS.map(({ href, key }) => {
        const active = isActive(href, path);
        return (
          <li key={key}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={`rounded-full px-4 py-2.5 text-sm font-bold transition ${key === "add" ? "bg-accent text-on-accent hover:brightness-110" : active ? "bg-soft text-on-soft" : "text-muted hover:text-ink"}`}
            >
              {key === "add" ? `+ ${label("add")}` : label(key)}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
