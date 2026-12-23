import type { Locale } from "./dict";

// Texts for the "Seen" confirmation and the repeat reminders. Always fully in the user's language.
const en = {
  button: "✅ Seen",
  emailBtn: "I saw it",
  emailHint: "Press it and we stop reminding you about this birthday.",
  pageTitle: (n: string) => `Did you see the reminder about ${n}?`,
  pageLead: "Press the button and we will stop repeating it.",
  done: (n: string) => `Thank you! We won't remind you about ${n} again this time.`,
  invalid: "This link is not valid any more.",
  repeatSubject: (n: string, d: number) => (d === 0 ? `🔔 Don't forget: it's ${n}'s birthday today` : `🔔 Don't forget: ${n}'s birthday is tomorrow`),
  repeatText: (u: string, n: string, d: number) =>
    `Hi ${u}! ${d === 0 ? `It's ${n}'s birthday today.` : `${n}'s birthday is tomorrow.`} Press "Seen" and we'll stop reminding you.`,
  tgLine: (url: string) => `✅ Seen: ${url}`,
};
export type SeenDict = typeof en;

const bg: SeenDict = {
  button: "✅ Видях",
  emailBtn: "Видях",
  emailHint: "Натисни и спираме да ти напомняме за този рожден ден.",
  pageTitle: (n) => `Видя ли напомнянето за ${n}?`,
  pageLead: "Натисни бутона и спираме да го повтаряме.",
  done: (n) => `Благодарим! Този път няма да ти напомняме повече за ${n}.`,
  invalid: "Този линк вече не е валиден.",
  repeatSubject: (n, d) => (d === 0 ? `🔔 Не забравяй: днес е рожденият ден на ${n}` : `🔔 Не забравяй: утре е рожденият ден на ${n}`),
  repeatText: (u, n, d) =>
    `Здравей, ${u}! ${d === 0 ? `Днес е рожденият ден на ${n}.` : `Утре е рожденият ден на ${n}.`} Натисни „Видях“ и спираме да ти напомняме.`,
  tgLine: (url) => `✅ Видях: ${url}`,
};

export const seenDicts: Record<Locale, SeenDict> = { en, bg };
