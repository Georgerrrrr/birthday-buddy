"use client";

import { Cake, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocale, useT } from "@/lib/i18n/client";
import { monthNames } from "@/lib/i18n/dict";

const ROW = 44;

function daysIn(month: number, year: number | null) {
  return new Date(Date.UTC(year ?? 2000, month, 0)).getUTCDate(); // 2000 is leap: Feb 29 allowed when no year
}

type Opt = { value: number | null; label: string };

/** One scroll wheel. Snaps to rows; tap a row or use the arrow keys too. */
function Wheel({ label, options, value, onChange }: { label: string; options: Opt[]; value: number | null; onChange: (v: number | null) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const index = Math.max(0, options.findIndex((o) => o.value === value));

  useEffect(() => {
    const el = ref.current;
    if (el && Math.abs(el.scrollTop - index * ROW) > 2) el.scrollTo({ top: index * ROW, behavior: "smooth" });
  }, [index]);

  const settle = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      const i = Math.min(options.length - 1, Math.max(0, Math.round(el.scrollTop / ROW)));
      if (options[i].value !== value) onChange(options[i].value);
    }, 90);
  };

  return (
    <div className="relative flex-1">
      <p className="mb-1 text-center text-xs font-bold tracking-wide text-muted uppercase">{label}</p>
      <div className="pointer-events-none absolute inset-x-1 top-[calc(1.25rem+88px)] h-11 rounded-xl bg-soft" aria-hidden />
      <div
        ref={ref}
        role="listbox"
        aria-label={label}
        tabIndex={0}
        onScroll={settle}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const i = Math.min(options.length - 1, Math.max(0, index + (e.key === "ArrowDown" ? 1 : -1)));
            onChange(options[i].value);
          }
        }}
        className="wheel relative h-[220px] snap-y snap-mandatory overflow-y-auto overscroll-contain py-[88px] outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        {options.map((o, i) => {
          const d = Math.abs(i - index);
          return (
            <button
              key={String(o.value)}
              type="button"
              role="option"
              aria-selected={i === index}
              onClick={() => onChange(o.value)}
              className="block h-11 w-full snap-center truncate px-1 text-center transition-all duration-150"
              style={{
                fontWeight: i === index ? 800 : 600,
                fontSize: i === index ? "1.25rem" : "1rem",
                opacity: d === 0 ? 1 : d === 1 ? 0.55 : 0.25,
                color: i === index ? "var(--color-on-soft)" : undefined,
              }}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DatePicker({ name, initial }: { name: string; initial?: { day: number; month: number; year: number | null } }) {
  const t = useT();
  const locale = useLocale();
  const months = monthNames(locale);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(initial);
  const [draft, setDraft] = useState(initial ?? { day: 1, month: 1, year: null as number | null });
  const [pop, setPop] = useState(0);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const thisYear = new Date().getFullYear();
  const max = daysIn(draft.month, draft.year);
  const day = Math.min(draft.day, max);

  const preview = (() => {
    const now = new Date();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    let y = now.getFullYear();
    let next = Date.UTC(y, draft.month - 1, day);
    if (next < today) next = Date.UTC(++y, draft.month - 1, day);
    const d = Math.round((next - today) / 86400000);
    return [t.ui.pick.inDays(d), draft.year ? t.ui.pick.turns(y - draft.year) : null].filter(Boolean).join(" · ");
  })();

  const label = value ? `${value.day} ${months[value.month - 1].toLowerCase()}${value.year ? ` ${value.year}` : ""}` : null;

  return (
    <div>
      <span className="label" id="birthday-label">{t.ui.birthdayDm}</span>
      <button
        id="birthday"
        type="button"
        aria-labelledby="birthday-label"
        aria-haspopup="dialog"
        onClick={() => {
          setDraft({ day: value?.day ?? 1, month: value?.month ?? new Date().getMonth() + 1, year: value?.year ?? null });
          setOpen(true);
        }}
        className={`flex min-h-[58px] w-full items-center gap-3 rounded-xl border-2 px-4 text-left transition active:scale-[0.98] ${value ? "border-accent bg-soft" : "border-dashed border-line bg-surface hover:border-accent"}`}
      >
        <span key={pop} className={`grid size-9 shrink-0 place-items-center rounded-full bg-accent text-on-accent ${pop ? "animate-pop" : ""}`}>
          <Cake size={18} aria-hidden />
        </span>
        <span className={value ? "text-lg font-extrabold text-on-soft" : "font-bold text-muted"}>{label ?? t.ui.pick.tap}</span>
      </button>
      <input type="hidden" name="birthDay" value={value?.day ?? ""} />
      <input type="hidden" name="birthMonth" value={value?.month ?? ""} />
      <input type="hidden" name="birthYear" value={value?.year ?? ""} />
      {/* The browser checks a date was picked before sending. */}
      <input tabIndex={-1} aria-hidden className="sr-only" value={value ? "ok" : ""} onChange={() => {}} required onInvalid={() => setOpen(true)} />

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.ui.pick.title}
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet w-full max-w-md rounded-t-[28px] bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[28px]"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line sm:hidden" aria-hidden />
            <p className="text-center text-sm font-bold text-muted">{name ? `${name} · ` : ""}{t.ui.pick.title}</p>
            <p className="mt-1 text-center text-2xl font-extrabold" aria-live="polite">
              {day} {months[draft.month - 1].toLowerCase()}{draft.year ? ` ${draft.year}` : ""}
            </p>
            <p className="text-center text-sm font-bold text-accent">{preview}</p>
            <div className="mt-3 flex gap-1">
              <Wheel
                label={t.ui.pick.day}
                value={day}
                onChange={(v) => setDraft((d) => ({ ...d, day: v ?? 1 }))}
                options={Array.from({ length: max }, (_, i) => ({ value: i + 1, label: String(i + 1) }))}
              />
              <div className="flex-[1.6]">
                <Wheel
                  label={t.ui.pick.month}
                  value={draft.month}
                  onChange={(v) => setDraft((d) => ({ ...d, month: v ?? 1 }))}
                  options={months.map((m, i) => ({ value: i + 1, label: m }))}
                />
              </div>
              <Wheel
                label={t.ui.pick.year}
                value={draft.year}
                onChange={(v) => setDraft((d) => ({ ...d, year: v }))}
                options={[{ value: null, label: t.ui.pick.noYear }, ...Array.from({ length: thisYear - 1919 }, (_, i) => ({ value: thisYear - i, label: String(thisYear - i) }))]}
              />
            </div>
            <button
              type="button"
              className="btn-primary mt-4 h-[54px] w-full text-base"
              onClick={() => {
                setValue({ day, month: draft.month, year: draft.year });
                setPop((p) => p + 1);
                setOpen(false);
                navigator.vibrate?.(15);
              }}
            >
              <Check size={20} aria-hidden />{t.ui.pick.done}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
