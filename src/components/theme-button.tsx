"use client";

import { Palette } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { setTheme } from "@/app/actions/theme";
import { useT } from "@/lib/i18n/client";
import { THEME_META, THEMES, type Theme } from "@/lib/theme/themes";

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_META[theme].bg);
}

function currentTheme(): Theme {
  const t = document.documentElement.dataset.theme as Theme | undefined;
  return t && THEMES.includes(t) ? t : "peach";
}

/** One tap cycles Peach → Confetti → Evening and shows which one is on. */
export function ThemeButton() {
  const t = useT();
  const [, start] = useTransition();
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const cycle = () => {
    const next = THEMES[(THEMES.indexOf(currentTheme()) + 1) % THEMES.length];
    applyTheme(next);
    start(() => setTheme(next));
    setToast(t.ui.themeChanged(t.ui.themeNames[next]));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 1800);
  };

  return (
    <>
      <button
        type="button"
        onClick={cycle}
        aria-label={t.ui.theme}
        title={t.ui.theme}
        className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-ink transition hover:border-accent"
      >
        <Palette size={20} strokeWidth={2.2} aria-hidden />
      </button>
      {toast && (
        <div role="status" className="fixed inset-x-0 top-20 z-50 flex justify-center px-4">
          <span className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-bg shadow-lg">{toast}</span>
        </div>
      )}
    </>
  );
}

/** The theme row in Settings: three choices with their colours. */
export function ThemePicker({ initial }: { initial: Theme }) {
  const t = useT();
  const [theme, set] = useState<Theme>(initial);
  const [, start] = useTransition();
  return (
    <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t.ui.theme}>
      {THEMES.map((name) => (
        <button
          key={name}
          type="button"
          role="radio"
          aria-checked={theme === name}
          onClick={() => {
            set(name);
            applyTheme(name);
            start(() => setTheme(name));
          }}
          className={`flex min-h-14 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 bg-surface px-2 py-2 text-sm font-bold text-ink transition ${theme === name ? "border-accent" : "border-line"}`}
        >
          <span className="flex gap-1" aria-hidden>
            <span className="h-4 w-4 rounded-full border border-black/10" style={{ background: THEME_META[name].bg }} />
            <span className="h-4 w-4 rounded-full" style={{ background: THEME_META[name].accent }} />
          </span>
          {t.ui.themeNames[name]}
        </button>
      ))}
    </div>
  );
}
