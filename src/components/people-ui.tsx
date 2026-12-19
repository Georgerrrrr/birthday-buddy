import Link from "next/link";
import type { Dict } from "@/lib/i18n/dict";

const AV = ["var(--av1)", "var(--av2)", "var(--av3)", "var(--av4)"];

export function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0]?.toUpperCase() ?? "").join("") || "?";
}

export function Avatar({ name, id, size = 44 }: { name: string; id: number; size?: number }) {
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-full font-extrabold text-av-text"
      style={{ width: size, height: size, background: AV[id % AV.length], fontSize: size * 0.38 }}
    >
      {initials(name)}
    </span>
  );
}

export function DaysPill({ t, days }: { t: Dict; days: number }) {
  return <span className={`pill ${days === 0 ? "bg-accent text-on-accent" : ""}`}>{t.ui.inDays(days)}</span>;
}

export function shortDate(locale: string, month: number, day: number) {
  return new Intl.DateTimeFormat(locale === "bg" ? "bg-BG" : "en-GB", { day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(2000, month - 1, day)),
  );
}

export type Row = { id: number; name: string; relationship: string; birthMonth: number; birthDay: number; daysUntil: number; turning?: number | null };

export function PersonRow({ p, t, locale }: { p: Row; t: Dict; locale: string }) {
  return (
    <li>
      <Link href={`/people/${p.id}`} className="flex min-h-[68px] items-center gap-3.5 px-4 py-3 transition hover:bg-soft/50">
        <Avatar name={p.name} id={p.id} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-extrabold">{p.name}</p>
          <p className="text-sm text-muted">
            {shortDate(locale, p.birthMonth, p.birthDay)}
            {p.turning ? <> · <span className="font-bold text-ink">{t.dash.turns(p.turning)}</span></> : null}
          </p>
          {p.relationship && p.relationship.toLowerCase() !== p.name.toLowerCase() && <p className="truncate text-xs text-muted">{p.relationship}</p>}
        </div>
        <DaysPill t={t} days={p.daysUntil} />
      </Link>
    </li>
  );
}
