/** Reads birthdays out of a contacts file (.vcf), a calendar file (.ics) or a spreadsheet (.csv). Pure code, no I/O. */
export type Candidate = { name: string; month: number; day: number; year: number | null };

const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function make(name: string, y: number | null, m: number, d: number): Candidate | null {
  name = name.replace(/\s+/g, " ").trim().slice(0, 100);
  if (!name || !(m >= 1 && m <= 12) || !(d >= 1 && d <= DAYS[m - 1])) return null;
  const year = y && y >= 1900 && y <= 2100 ? y : null;
  return { name, month: m, day: d, year };
}

/** 1990-05-17, 19900517, --0517, --05-17, 17.05.1990, 05/17/1990 (month first). */
export function parseDate(raw: string): { y: number | null; m: number; d: number } | null {
  const s = raw.trim().replace(/T.*$/, "");
  let r: RegExpMatchArray | null;
  if ((r = s.match(/^(\d{4})-?(\d{2})-?(\d{2})$/))) {
    const y = +r[1];
    return { y: y === 1604 ? null : y, m: +r[2], d: +r[3] };
  }
  if ((r = s.match(/^--(\d{2})-?(\d{2})$/))) return { y: null, m: +r[1], d: +r[2] };
  if ((r = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/))) {
    const a = +r[1], b = +r[2];
    // 17.05.1990 is day first; with a slash and a first part <= 12 treat as US month first.
    return s.includes("/") && a <= 12 ? { y: +r[3], m: a, d: b } : { y: +r[3], m: b, d: a };
  }
  return null;
}

function unfold(text: string): string[] {
  return text.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split("\n");
}

function unescapeText(v: string): string {
  return v.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1");
}

export function parseVcf(text: string): Candidate[] {
  const out: Candidate[] = [];
  let fn = "", n = "", bday = "";
  for (const line of unfold(text)) {
    const i = line.indexOf(":");
    if (i < 0) continue;
    const key = line.slice(0, i).split(";")[0].toUpperCase().replace(/^ITEM\d+\./, "");
    const val = line.slice(i + 1);
    if (key === "BEGIN") (fn = ""), (n = ""), (bday = "");
    else if (key === "FN") fn = unescapeText(val);
    else if (key === "N") {
      const [family = "", given = ""] = val.split(";");
      n = `${given} ${family}`;
    } else if (key === "BDAY") bday = val;
    else if (key === "END" && /VCARD/i.test(val) && bday) {
      const d = parseDate(bday);
      const c = d && make(fn || n, d.y, d.m, d.d);
      if (c) out.push(c);
    }
  }
  return out;
}

const BDAY_WORDS = /(birthday|b-?day|рожден\w*\s*ден|рожден\w*|р\.?\s*д\.?)/i;

/** Pulls the person's name out of titles like "Ivan's birthday", "Birthday: Ivan", "Рожден ден на Иван", "Иван - рожден ден". */
export function nameFromSummary(summary: string): string | null {
  const s = summary.trim();
  if (!BDAY_WORDS.test(s)) return null;
  let r: RegExpMatchArray | null;
  if ((r = s.match(/^(.+?)['’]s\s+(?:\d+(?:st|nd|rd|th)\s+)?birthday/i))) return r[1];
  if ((r = s.match(/рожден\w*\s+ден\s+на\s+(.+)$/i))) return r[1];
  if ((r = s.match(/birthday\s*(?:of|[:\-–—])\s*(.+)$/i))) return r[1];
  if ((r = s.match(/^(?:🎂|🎉)?\s*(.+?)\s*[-–—:(]\s*(?:birthday|рожден)/i))) return r[1];
  if ((r = s.match(/^рожден\w*\s+ден\s*[:\-–—]\s*(.+)$/i))) return r[1];
  const stripped = s.replace(BDAY_WORDS, "").replace(/[🎂🎉🎈:()\-–—]/gu, " ").trim();
  return stripped || null;
}

export function parseIcs(text: string): Candidate[] {
  const out: Candidate[] = [];
  let inEvent = false, summary = "", start = "";
  for (const line of unfold(text)) {
    const i = line.indexOf(":");
    if (i < 0) continue;
    const key = line.slice(0, i).split(";")[0].toUpperCase();
    const val = line.slice(i + 1);
    if (key === "BEGIN" && /VEVENT/i.test(val)) (inEvent = true), (summary = ""), (start = "");
    else if (!inEvent) continue;
    else if (key === "SUMMARY") summary = unescapeText(val);
    else if (key === "DTSTART") start = val;
    else if (key === "END" && /VEVENT/i.test(val)) {
      inEvent = false;
      const name = nameFromSummary(summary);
      const d = start ? parseDate(start) : null;
      // Calendar events usually carry the first occurrence, not the birth year, so the year is left out.
      const c = name && d ? make(name, null, d.m, d.d) : null;
      if (c) out.push(c);
    }
  }
  return out;
}

function csvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  const t = text.replace(/^\uFEFF/, "");
  const delim = (t.split("\n", 1)[0].match(/;/g)?.length ?? 0) > (t.split("\n", 1)[0].match(/,/g)?.length ?? 0) ? ";" : ",";
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) {
      if (ch === '"' && t[i + 1] === '"') (cell += '"'), i++;
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === delim) (row.push(cell), (cell = ""));
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && t[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((c) => c.trim())) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim())) rows.push(row);
  return rows;
}

export function parseCsv(text: string): Candidate[] {
  const rows = csvRows(text);
  if (rows.length < 2) return [];
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const find = (...names: string[]) => head.findIndex((h) => names.some((n) => h === n || h.includes(n)));
  const bi = find("birthday", "birth", "bday", "рожден", "дата");
  if (bi < 0) return [];
  const ni = head.findIndex((h) => h === "name" || h === "display name" || h === "име");
  const fi = find("first name", "given name", "име");
  const li = find("last name", "family name", "surname", "фамилия");
  const out: Candidate[] = [];
  for (const r of rows.slice(1)) {
    const name = (ni >= 0 && r[ni]?.trim()) || [r[fi], r[li]].filter(Boolean).join(" ");
    const d = parseDate(r[bi] ?? "");
    const c = d && make(name ?? "", d.y, d.m, d.d);
    if (c) out.push(c);
  }
  return out;
}

export function parseAny(text: string, filename = ""): Candidate[] {
  const f = filename.toLowerCase();
  let list: Candidate[];
  if (f.endsWith(".csv") || (!/BEGIN:V(CARD|CALENDAR)/i.test(text) && f.endsWith(".txt"))) list = parseCsv(text);
  else if (/BEGIN:VCARD/i.test(text)) list = parseVcf(text);
  else if (/BEGIN:VCALENDAR/i.test(text)) list = parseIcs(text);
  else list = parseCsv(text);
  const seen = new Set<string>();
  return list.filter((c) => {
    const k = `${c.name.toLowerCase()}|${c.month}|${c.day}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 500);
}
