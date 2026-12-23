// Bulgarian name days (именни дни). Pure functions, no database needed.
// Fixed dates follow the Bulgarian Orthodox calendar (same days as the civil
// calendar since 1968); movable ones are counted from Orthodox Easter.
import { daysBetween, type CalendarDate } from "./birthdays";

type Entry = { key: string; title: string; names: string };

/** key is "MM-DD" or "E+n" / "E-n" (days from Orthodox Easter). Names are lowercase Cyrillic. */
const ENTRIES: Entry[] = [
  { key: "01-01", title: "Васильовден", names: "васил василка васка васко васил василена василин веселин веселина весела весо" },
  { key: "01-06", title: "Йордановден", names: "йордан йорданка йорданa йорданa богдан богдана божидар божидара" },
  { key: "01-07", title: "Ивановден", names: "иван ивана иванка ивайло ваня ванко ванка йоан йоана йоанна иванина жана жани" },
  { key: "01-17", title: "Антоновден", names: "антон антония антоан тони антоний" },
  { key: "01-18", title: "Атанасовден", names: "атанас атанаска атанасия наско танас" },
  { key: "01-20", title: "Евтимий", names: "евтим евтимий ефтим" },
  { key: "01-25", title: "Григоровден", names: "григор григорий гриша" },
  { key: "02-10", title: "Свети Харалампий", names: "харалампи харалан харалампий валентин валентина" },
  { key: "02-01", title: "Трифон Зарезан", names: "трифон трифонка лозан лозанка" },
  { key: "02-14", title: "Свети Валентин", names: "валентин валентина вальо валя" },
  { key: "03-01", title: "Свети Евдокия", names: "евдокия марта" },
  { key: "03-17", title: "Свети Алексий", names: "алексей алекси алексий" },
  { key: "03-25", title: "Благовещение", names: "благой благовест благовеста благойка благомир блага бонка бончо евангелина евангелия" },
  { key: "04-14", title: "Свети Мартин", names: "мартин мартина" },
  { key: "05-02", title: "Свети Борис", names: "борис борислав борислава боряна боби" },
  { key: "05-06", title: "Гергьовден", names: "георги гергана гергин гергина георгина гошо жоро жорж гоце гого герго ганчо геновева гина" },
  { key: "05-11", title: "Св. Кирил и Методий", names: "кирил методи методий кирчо мето" },
  { key: "05-21", title: "Св. Константин и Елена", names: "константин константина костадин костадинка коста костa елена еленка лена ленка елеонора" },
  { key: "06-24", title: "Еньовден", names: "енчо еньо енко янко янка" },
  { key: "06-29", title: "Петровден", names: "петър пешо петьо павел павлин павлина" },
  { key: "07-01", title: "Свети Козма и Дамян", names: "козма дамян дамяна кузман" },
  { key: "07-17", title: "Света Марина", names: "марина" },
  { key: "07-20", title: "Илинден", names: "илия илиян илияна илко илка илина илиана илийчо" },
  { key: "07-22", title: "Света Мария Магдалина", names: "магдалена мадлен" },
  { key: "07-25", title: "Света Анна", names: "ана анна анка аня" },
  { key: "07-27", title: "Свети Пантелей", names: "пантелей пантелеймон" },
  { key: "08-15", title: "Голяма Богородица", names: "мария мариана мариян мариела марио марийка мими мариета мариана" },
  { key: "08-30", title: "Свети Александър", names: "александър александра алекс алеко сашо саша" },
  { key: "09-01", title: "Симеоновден", names: "симеон симо симон" },
  { key: "09-14", title: "Кръстовден", names: "кръстьо кръстю кръсто кръстина кръстин" },
  { key: "09-17", title: "Вяра, Надежда, Любов и София", names: "вяра надежда любов софи софия надя надка люба любка вера" },
  { key: "10-14", title: "Петковден", names: "петка петко параскева параскев пенка пенко петя петранка" },
  { key: "10-18", title: "Свети Лука", names: "лука люк" },
  { key: "10-26", title: "Димитровден", names: "димитър димитрина димитрийка димо димка димчо митко митьо" },
  { key: "11-01", title: "Свети Козма и Дамян", names: "козма дамян дамяна" },
  { key: "11-08", title: "Архангеловден", names: "михаил михаела мишо гавраил гаврил рафаил ангел ангелина ангелин анжела анжелика" },
  { key: "11-16", title: "Свети Матей", names: "матей матео" },
  { key: "11-24", title: "Света Екатерина", names: "катя катерина екатерина ката" },
  { key: "11-30", title: "Андреевден", names: "андрей андрея андриана дрей" },
  { key: "12-09", title: "Света Анна", names: "ана анна анета анелия аня" },
  { key: "11-23", title: "Свети Александър Невски", names: "александър александра сашо сашка" },
  { key: "12-04", title: "Света Варвара", names: "варвара варя" },
  { key: "12-05", title: "Свети Сава", names: "сава савка" },
  { key: "12-06", title: "Никулден", names: "никола николай николина нина ники николета нико кольо колю" },
  { key: "12-12", title: "Свети Спиридон", names: "спиридон" },
  { key: "12-17", title: "Свети Даниил", names: "даниел даниела данаил данчо" },
  { key: "12-20", title: "Игнажден", names: "игнат игнатий" },
  { key: "12-22", title: "Света Анастасия", names: "анастасия настя настасия" },
  { key: "12-25", title: "Рождество Христово", names: "христо христина христиан кристиян кристина кристиана христофор христомир христослав" },
  { key: "12-27", title: "Стефановден", names: "стефан стефка стефания стефчо стефи стоян стоянка" },
  // Movable, from Orthodox Easter. Checked against imenata.com's 2026 calendar and Wikipedia's
// "Name days in Bulgaria". Sources differ on Игнажден (some say 19 Dec; the folk and church
// date 20 Dec is used) and Трифон is kept on 1 Feb only (imenata.com and karlen.bg agree). Марк, Олга, Адам/Ева and 6 Oct Тома were dropped: neither source lists them.
  { key: "E-43", title: "Тодоровден", names: "тодор тодорка тодора теодор теодора дора тошо тошко тео теди тодорин божидар божидара" },
  { key: "E-8", title: "Лазаровден", names: "лазар лазарина лазарин лазо" },
  { key: "E-7", title: "Цветница", names: "цветан цветана цвета цветка цветелина цветелин цветомир цветослав цвятко виолета лилия лиляна роза ружа невена маргарита билян биляна явор камелия ралица калина" },
  { key: "E+0", title: "Великден", names: "велико велика велин велина велислав велислава велизар велизара величко величка вела" },
  { key: "E+5", title: "Живоприемен източник", names: "живко живка живомир" },
  { key: "E+7", title: "Томина неделя", names: "томислав томислава" },
  { key: "E+39", title: "Спасовден", names: "спас спаска спасимир" },
];

const LATIN: Record<string, string> = {
  a: "а", b: "б", v: "в", w: "в", g: "г", d: "д", e: "е", z: "з", i: "и", y: "й", k: "к", l: "л",
  m: "м", n: "н", o: "о", p: "п", r: "р", s: "с", t: "т", u: "у", f: "ф", h: "х", c: "ц", j: "дж", q: "к", x: "кс",
};
const LATIN_MULTI: [string, string][] = [
  ["shch", "щ"], ["sht", "щ"], ["zh", "ж"], ["ch", "ч"], ["sh", "ш"], ["ts", "ц"], ["yu", "ю"], ["ya", "я"], ["ju", "ю"], ["ja", "я"],
];

/** Lowercase Cyrillic form of a first name, also from Latin spelling ("Georgi" → "георги"). */
export function normalizeName(raw: string): string {
  const first = raw.trim().toLowerCase().split(/[\s-]+/)[0] ?? "";
  if (!/[a-z]/.test(first)) return first.replace(/ѝ/g, "и");
  let s = first;
  for (const [l, c] of LATIN_MULTI) s = s.split(l).join(c);
  return [...s].map((ch) => LATIN[ch] ?? ch).join("");
}

const INDEX = new Map<string, Entry[]>();
for (const e of ENTRIES) {
  for (const n of e.names.split(/\s+/)) {
    if (!n) continue;
    const list = INDEX.get(n) ?? [];
    if (!list.includes(e)) list.push(e);
    INDEX.set(n, list);
  }
}

/** Orthodox Easter Sunday (Gregorian date) for the given year, Meeus algorithm. */
export function orthodoxEaster(year: number): CalendarDate {
  const a = year % 4, b = year % 7, c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const m = Math.floor((d + e + 114) / 31);
  const day = ((d + e + 114) % 31) + 1;
  const julian = new Date(Date.UTC(year, m - 1, day));
  const shift = Math.floor(year / 100) - Math.floor(year / 400) - 2; // Julian → Gregorian
  const g = new Date(julian.getTime() + shift * 86_400_000);
  return { year: g.getUTCFullYear(), month: g.getUTCMonth() + 1, day: g.getUTCDate() };
}

function dateOf(entry: Entry, year: number): CalendarDate {
  if (entry.key.startsWith("E")) {
    const easter = orthodoxEaster(year);
    const t = new Date(Date.UTC(easter.year, easter.month - 1, easter.day) + Number(entry.key.slice(1)) * 86_400_000);
    return { year, month: t.getUTCMonth() + 1, day: t.getUTCDate() };
  }
  const [m, d] = entry.key.split("-").map(Number);
  return { year, month: m, day: d };
}

export type NameDay = { title: string; date: CalendarDate; daysUntil: number };

/** The next name day for a first name, or null when the name isn't in our list. */
export function nextNameDay(name: string, today: CalendarDate): NameDay | null {
  const entries = INDEX.get(normalizeName(name));
  if (!entries) return null;
  let best: NameDay | null = null;
  for (const entry of entries) {
    for (const year of [today.year, today.year + 1]) {
      const date = dateOf(entry, year);
      const daysUntil = daysBetween(today, date);
      if (daysUntil >= 0 && (!best || daysUntil < best.daysUntil)) best = { title: entry.title, date, daysUntil };
    }
  }
  return best;
}

/** Public list for the name days page: fixed dates in calendar order, movable ones separately. */
export function listNameDays() {
  const pretty = (e: Entry) => ({ title: e.title, names: [...new Set(e.names.split(/\s+/).filter(Boolean))].map((n) => n[0].toUpperCase() + n.slice(1)) });
  const fixed = ENTRIES.filter((e) => /^\d\d-\d\d$/.test(e.key)).sort((a, b) => a.key.localeCompare(b.key));
  return {
    fixed: fixed.map((e) => ({ month: Number(e.key.slice(0, 2)), day: Number(e.key.slice(3)), ...pretty(e) })),
    movable: ENTRIES.filter((e) => !/^\d\d-\d\d$/.test(e.key)).map(pretty),
  };
}
