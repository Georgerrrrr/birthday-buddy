export const THEMES = ["peach", "confetti", "evening"] as const;
export type Theme = (typeof THEMES)[number];
export const DEFAULT_THEME: Theme = "peach";

/**
 * The theme choice is switched off for now: everyone sees the default (Peach).
 * Saved choices and the theme code are kept; set this to true to bring it back.
 */
export const THEMES_ENABLED = false;
export const THEME_COOKIE = "bb-theme";
export const isTheme = (v: unknown): v is Theme => typeof v === "string" && (THEMES as readonly string[]).includes(v);

/** Colours the browser chrome and the two dots in the picker use. */
export const THEME_META: Record<Theme, { bg: string; accent: string }> = {
  peach: { bg: "#FFF7F0", accent: "#C2461F" },
  confetti: { bg: "#F4F1FF", accent: "#5B3FD9" },
  evening: { bg: "#1C1726", accent: "#F2B84B" },
};
