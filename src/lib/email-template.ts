// The reminder email is the product: a festive, clear, email-client-safe design.
// Tables + inline styles only, system fonts, one hosted background image with a colour fallback.
import type { Gift, Plan } from "./ideas-builtin";
import { dicts, type Locale } from "./i18n/dict";
import { seenDicts } from "./i18n/seen";

export type EmailCard = {
  name: string;
  relationship?: string | null;
  date: { year: number; month: number; day: number };
  daysUntil: number;
  turning: number | null;
  gifts: Gift[];
  plan?: Plan | null;
  wish: string | null;
  isTest?: boolean;
};

const C = {
  page: "#f6efe9",
  ink: "#1f1a17",
  muted: "#6f655e",
  soft: "#fbf7f3",
  line: "#efe5db",
  accent: "#ec4f63",
  accentDark: "#c2356b",
  gold: "#f6b13a",
  green: "#2f9e62",
};
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

const COPY = {
  en: {
    reminder: "Birthday reminder",
    example: "Example reminder",
    day: "day",
    days: "days",
    today: "Today",
    until: (n: string) => `until ${n}'s birthday`,
    isToday: (n: string) => `It's ${n}'s birthday!`,
    turning: (a: number) => `turning ${a}`,
    timeline: "How long is left",
    stages: ["A week before", "The day before", "Birthday"],
    todo: "What to do now",
    todoWeek: ["Order a gift today, delivery takes 2–3 days.", "Book a table or tickets if you're planning a surprise.", "Tell anyone who might want to join."],
    todoSoon: ["Get the gift ready and wrapped today.", "Write your message so it's ready in the morning.", "Check if anyone is organising a get-together."],
    todoToday: ["Call or write early. It means more in the morning.", "Send the wish below, or make it your own.", "Raise a glass tonight 🥂"],
    gifts: "Gift ideas",
    giftsFor: (n: string) => `Chosen for ${n}`,
    plan: "An idea for the day",
    wish: "A wish, ready to send",
    whatsapp: "Send on WhatsApp",
    pushIdeas: "🎁 Gift ideas",
    pushWish: "💬 Send a wish",
    pushTap: "Tap for gift ideas and a ready wish",
    cta: "Open in Birthday Buddy",
    testTitle: "Everything works! 🎉",
    testText: (n: string) => `This is a test. Your email reminders are on. Here's exactly how a reminder about ${n} will look:`,
  },
  bg: {
    reminder: "Напомняне за рожден ден",
    example: "Примерно напомняне",
    day: "ден",
    days: "дни",
    today: "Днес",
    until: (n: string) => `до рождения ден на ${n}`,
    isToday: (n: string) => `Рожденият ден на ${n} е!`,
    turning: (a: number) => `навършва ${a}`,
    timeline: "Колко остава",
    stages: ["Седмица преди", "Ден преди", "Рожден ден"],
    todo: "Какво да направиш сега",
    todoWeek: ["Поръчай подарък днес, доставката отнема 2–3 дни.", "Запази маса или билети, ако готвиш изненада.", "Кажи на хората, които биха искали да се включат."],
    todoSoon: ["Приготви и опаковай подаръка днес.", "Напиши пожеланието си, за да е готово сутринта.", "Провери дали някой организира събиране."],
    todoToday: ["Обади се или пиши още сутринта, значи повече.", "Изпрати пожеланието отдолу или го направи свое.", "Вдигни тост довечера 🥂"],
    gifts: "Идеи за подарък",
    giftsFor: (n: string) => `Подбрани за ${n}`,
    plan: "Идея за деня",
    wish: "Пожелание, готово за изпращане",
    whatsapp: "Изпрати в WhatsApp",
    pushIdeas: "🎁 Идеи за подарък",
    pushWish: "💬 Изпрати пожелание",
    pushTap: "Натисни за идеи за подарък и готово пожелание",
    cta: "Отвори в Birthday Buddy",
    testTitle: "Всичко работи! 🎉",
    testText: (n: string) => `Това е проба. Имейл напомнянията ти са включени. Ето точно как ще изглежда напомнянето за ${n}:`,
  },
} satisfies Record<Locale, unknown>;

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function dateLabel(locale: Locale, d: EmailCard["date"]) {
  const s = new Intl.DateTimeFormat(locale === "bg" ? "bg-BG" : "en-GB", {
    weekday: "long", day: "numeric", month: "long", timeZone: "UTC",
  }).format(new Date(Date.UTC(d.year, d.month - 1, d.day)));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const AVATAR = ["#f2546a", "#f6a23a", "#4fb6e8", "#9b7cf0", "#2f9e62", "#ee6fb6"];
function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "🎂";
}

export function renderEmail(opts: {
  locale: Locale;
  userName: string;
  subject: string;
  card: EmailCard;
  link: string | null;
  settingsUrl: string | null;
  /** Public site origin for the background image; null keeps the email image-free. */
  assetBase?: string | null;
  /** Personal "Seen" confirm link; adds a button under the greeting. */
  seenUrl?: string | null;
}) {
  const { locale, userName, subject, card, link, settingsUrl, assetBase, seenUrl } = opts;
  const k = COPY[locale];
  const r = dicts[locale].reminder;
  const e = escapeHtml;
  const d = card.daysUntil;
  const today = d === 0;
  const date = dateLabel(locale, card.date);
  const meta = [date, card.turning ? k.turning(card.turning) : null].filter(Boolean).join(" · ");
  const gifts = card.gifts.slice(0, 3);
  const stage = today ? 2 : d <= 2 ? 1 : 0;
  const todo = today ? k.todoToday : d <= 2 ? k.todoSoon : k.todoWeek;
  const headline = today ? k.isToday(card.name) : `${d} ${d === 1 ? k.day : k.days} ${k.until(card.name)}`;
  const avatarColor = AVATAR[[...card.name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % AVATAR.length];
  const heroImg = assetBase ? `${assetBase}/email/${today ? "hero-today" : "hero"}.jpg` : null;
  const label = (t: string, color = C.accent) =>
    `<div style="font-size:12px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:${color}">${e(t)}</div>`;
  const section = (inner: string, pad = "28px 28px 0") => `<tr><td style="padding:${pad}">${inner}</td></tr>`;

  // ---- Hero: big countdown over the festive image ----
  const bigNumber = today
    ? `<div style="font-size:64px;line-height:1">🎂</div>
       <div style="margin-top:10px;font-size:40px;line-height:1;font-weight:900;letter-spacing:2px;text-transform:uppercase;color:#ffffff">${e(k.today)}</div>`
    : `<div style="font-size:104px;line-height:0.95;font-weight:900;color:#ffffff;letter-spacing:-3px">${d}</div>
       <div style="margin-top:2px;font-size:22px;font-weight:800;letter-spacing:3px;text-transform:uppercase;color:#ffffff">${e(d === 1 ? k.day : k.days)}</div>`;
  const hero = `<tr><td align="center" bgcolor="${C.accent}" style="background-color:${C.accent};${heroImg ? `background-image:url('${heroImg}');` : `background-image:linear-gradient(135deg,#ff8a7a 0%,${C.accent} 50%,${C.accentDark} 100%);`}background-size:cover;background-position:center;border-radius:28px 28px 0 0;padding:34px 24px 38px">
      <div><span style="display:inline-block;padding:6px 14px;border-radius:999px;background:rgba(255,255,255,0.24);font-size:12px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;color:#ffffff">${e(card.isTest ? k.example : k.reminder)}</span></div>
      <div style="margin-top:20px">${bigNumber}</div>
      <div style="margin-top:14px;font-size:24px;line-height:1.3;font-weight:800;color:#ffffff">${e(today ? k.isToday(card.name) : k.until(card.name))}</div>
      <div style="margin-top:8px;font-size:15px;color:#fff3ee">${e(meta)}</div>
    </td></tr>`;

  // ---- Timeline: three stages, the current one lit ----
  const dot = (i: number) => {
    const done = i < stage, active = i === stage;
    const bg = active ? C.accent : done ? "#f7b6bf" : "#ffffff";
    const border = active || done ? C.accent : "#e3d7cc";
    const inner = i === 2 ? "🎂" : active ? "●" : done ? "✓" : "";
    return `<td width="33%" align="center" valign="top" style="padding:0 4px">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr><td align="center" width="${active ? 40 : 30}" height="${active ? 40 : 30}" style="width:${active ? 40 : 30}px;height:${active ? 40 : 30}px;border-radius:999px;background:${bg};border:2px solid ${border};font-size:${i === 2 ? 16 : 12}px;line-height:1;color:#ffffff">${inner}</td></tr></table>
      <div style="margin-top:8px;font-size:12px;line-height:1.3;font-weight:${active ? 800 : 600};color:${active ? C.ink : C.muted}">${e(k.stages[i])}</div>
    </td>`;
  };
  const pct = [12, 55, 100][stage];
  const timeline = section(`
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid ${C.line};border-radius:20px">
      <tr><td style="padding:20px 20px 6px">${label(k.timeline)}
        <div style="margin-top:6px;font-size:20px;font-weight:800;color:${C.ink}">${e(headline)}</div>
        <div style="margin-top:2px;font-size:14px;color:${C.muted}">${e(date)}</div>
      </td></tr>
      <tr><td style="padding:14px 20px 0">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3e8df;border-radius:999px"><tr>
          <td width="${pct}%" height="8" style="height:8px;border-radius:999px;background:${C.accent};background-image:linear-gradient(90deg,${C.gold},${C.accent});font-size:0;line-height:0">&nbsp;</td>
          ${pct < 100 ? `<td style="font-size:0;line-height:0">&nbsp;</td>` : ""}
        </tr></table>
      </td></tr>
      <tr><td style="padding:14px 12px 20px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${dot(0)}${dot(1)}${dot(2)}</tr></table></td></tr>
    </table>`, "0 20px 0");

  // ---- Greeting + what to do now ----
  const todoRows = todo
    .map((t, i) => `<tr><td width="34" valign="top" style="padding:${i ? 10 : 0}px 0 0"><div style="width:24px;height:24px;border-radius:999px;background:${C.green};color:#ffffff;font-size:13px;font-weight:800;line-height:24px;text-align:center">${i + 1}</div></td>
      <td valign="top" style="padding:${i ? 10 : 0}px 0 0;font-size:15px;line-height:1.5;color:${C.ink}">${e(t)}</td></tr>`)
    .join("");
  const todoBlock = section(`
    <div style="font-size:17px;font-weight:800;color:${C.ink}">${e(r.emailHi(userName))}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;background:#eef8f1;border:1px solid #cfead8;border-radius:18px">
      <tr><td style="padding:18px 18px 18px">${label(k.todo, C.green)}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px">${todoRows}</table>
      </td></tr>
    </table>`);

  const sd = seenDicts[locale];
  const seenBlock = seenUrl
    ? section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:4px 0">
        <a href="${e(seenUrl)}" style="display:inline-block;padding:14px 30px;border-radius:999px;background:${C.green};color:#ffffff;font-size:16px;font-weight:800;text-decoration:none">✅ ${e(sd.emailBtn)}</a>
        <div style="margin-top:8px;font-size:13px;color:${C.muted}">${e(sd.emailHint)}</div></td></tr></table>`)
    : "";

  // ---- Person ----
  const person = section(`
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td width="60" valign="middle"><div style="width:52px;height:52px;border-radius:999px;background:${avatarColor};color:#ffffff;font-size:20px;font-weight:800;line-height:52px;text-align:center">${e(initials(card.name))}</div></td>
      <td valign="middle" style="padding-left:6px">
        <div style="font-size:18px;font-weight:800;color:${C.ink}">${e(card.name)}</div>
        <div style="margin-top:2px;font-size:14px;color:${C.muted}">${e([card.relationship, card.turning ? k.turning(card.turning) : null].filter(Boolean).join(" · ") || date)}</div>
      </td>
    </tr></table>`);

  // ---- Gifts ----
  const giftIcons = ["🎁", "✨", "💝"];
  const giftRows = gifts
    .map((g, i) => `<tr><td style="padding:${i ? 12 : 0}px 0 0">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.soft};border:1px solid ${C.line};border-radius:18px"><tr>
        <td width="56" valign="top" style="padding:16px 0 16px 16px"><div style="width:40px;height:40px;border-radius:12px;background:#ffffff;border:1px solid ${C.line};font-size:20px;line-height:40px;text-align:center">${giftIcons[i] ?? "🎁"}</div></td>
        <td valign="top" style="padding:15px 16px 15px 12px">
          <div style="font-size:16px;line-height:1.35;font-weight:800;color:${C.ink}">${e(g.title)}</div>
          <div style="margin-top:4px;font-size:14px;line-height:1.5;color:${C.muted}">${e(g.why)}</div>
          <div style="margin-top:8px"><span style="display:inline-block;padding:3px 10px;border-radius:999px;background:#fff4dc;border:1px solid #f8deaa;font-size:12px;font-weight:700;color:#8a5a00">${e(g.priceRange)}</span></div>
        </td>
      </tr></table></td></tr>`)
    .join("");
  const giftsBlock = gifts.length
    ? section(`${label(k.gifts)}<div style="margin-top:4px;font-size:14px;color:${C.muted}">${e(k.giftsFor(card.name))}</div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px">${giftRows}</table>`)
    : "";

  // ---- Plan ----
  const planBlock = card.plan
    ? section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1edff;border:1px solid #ddd3ff;border-radius:18px"><tr>
        <td width="52" valign="top" style="padding:18px 0 18px 18px;font-size:26px;line-height:1">🗓️</td>
        <td valign="top" style="padding:16px 18px 16px 8px">${label(k.plan, "#6a4fd1")}
          <div style="margin-top:6px;font-size:16px;font-weight:800;color:${C.ink}">${e(card.plan.title)}</div>
          <div style="margin-top:4px;font-size:14px;line-height:1.5;color:${C.muted}">${e(card.plan.details)}</div>
        </td></tr></table>`)
    : "";

  // ---- Wish ----
  const wa = card.wish ? `https://wa.me/?text=${encodeURIComponent(card.wish)}` : "";
  const wishBlock = card.wish
    ? section(`${label(k.wish)}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;background:#fff8ea;border:1px solid #f6e2b5;border-radius:20px"><tr>
        <td style="padding:22px 22px 8px">
          <div style="font-size:44px;line-height:0.6;color:${C.gold};font-family:Georgia,serif">“</div>
          <div style="margin-top:6px;font-size:17px;line-height:1.6;color:${C.ink};font-style:italic">${e(card.wish)}</div>
        </td></tr>
        <tr><td style="padding:12px 22px 22px">
          <table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:999px;background:#25d366">
            <a href="${e(wa)}" style="display:inline-block;padding:11px 20px;font-size:14px;font-weight:800;color:#ffffff;text-decoration:none;border-radius:999px">💬 ${e(k.whatsapp)}</a>
          </td></tr></table>
        </td></tr>
      </table>`)
    : "";

  const cta = link
    ? `<tr><td align="center" style="padding:32px 28px 0">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:999px;background:${C.accent};background-image:linear-gradient(135deg,#ff7a6e,${C.accent} 60%,${C.accentDark})">
          <a href="${e(link)}" style="display:inline-block;padding:17px 36px;font-size:17px;font-weight:800;color:#ffffff;text-decoration:none;border-radius:999px">${e(k.cta)} →</a>
        </td></tr></table>
      </td></tr>`
    : `<tr><td align="center" style="padding:28px 28px 0;font-size:14px;color:${C.muted}">${e(r.emailOpenApp)}</td></tr>`;

  const testBanner = card.isTest
    ? `<tr><td style="padding:0 0 18px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:2px solid #bfe5cb;border-radius:22px"><tr>
          <td style="padding:20px 22px">
            <div style="font-size:22px;font-weight:900;color:${C.green}">${e(k.testTitle)}</div>
            <div style="margin-top:6px;font-size:15px;line-height:1.55;color:${C.ink}">${e(k.testText(card.name))}</div>
          </td></tr></table>
      </td></tr>`
    : "";

  const preheader = today ? `${k.isToday(card.name)} ${meta}` : `${headline} · ${meta}`;

  const html = `<!doctype html>
<html lang="${locale}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">
<title>${e(subject)}</title>
<style>@media (max-width:480px){.px{padding-left:12px!important;padding-right:12px!important}}</style>
</head>
<body style="margin:0;padding:0;background:${C.page};font-family:${FONT};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${e(preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.page}">
<tr><td align="center" class="px" style="padding:26px 12px 36px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
    <tr><td align="center" style="padding:0 0 18px;font-size:14px;font-weight:800;letter-spacing:2.4px;text-transform:uppercase;color:${C.ink}">🎂&nbsp; Birthday Buddy</td></tr>
    ${testBanner}
    <tr><td style="background:#ffffff;border-radius:28px;box-shadow:0 10px 30px rgba(120,60,40,0.10)">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${hero}
        <tr><td style="padding:20px 0 0"></td></tr>
        ${timeline}
        ${todoBlock}
        ${seenBlock}
        ${person}
        ${giftsBlock}
        ${planBlock}
        ${wishBlock}
        ${cta}
        <tr><td style="padding:34px 28px 0"><div style="height:1px;background:${C.line};font-size:0;line-height:0">&nbsp;</div></td></tr>
        <tr><td align="center" style="padding:16px 28px 26px;font-size:13px;color:${C.muted}">💛 Birthday Buddy</td></tr>
      </table>
    </td></tr>
    <tr><td align="center" style="padding:22px 24px 0;font-size:12px;line-height:1.6;color:${C.muted}">
      ${e(r.emailFooter)}${settingsUrl ? `<br><a href="${e(settingsUrl)}" style="color:${C.muted}">${e(dicts[locale].nav.settings)}</a>` : ""}
    </td></tr>
  </table>
</td></tr>
</table>
</body></html>`;

  const lines: string[] = [];
  if (card.isTest) lines.push(k.testTitle, k.testText(card.name), "");
  lines.push(r.emailHi(userName), "", today ? `🎂 ${k.isToday(card.name)}` : `⏳ ${headline}`, meta, "", `${k.todo}:`);
  todo.forEach((t, i) => lines.push(`${i + 1}. ${t}`));
  if (gifts.length) {
    lines.push("", `${k.gifts}:`);
    for (const g of gifts) lines.push(`• ${g.title} (${g.priceRange}): ${g.why}`);
  }
  if (card.plan) lines.push("", `${k.plan}: ${card.plan.title}. ${card.plan.details}`);
  if (card.wish) lines.push("", `${k.wish}:`, `“${card.wish}”`);
  lines.push("", link ? `${k.cta}: ${link}` : r.emailOpenApp, "", "--", r.emailFooter);
  if (settingsUrl) lines.push(settingsUrl);
  return { html, text: lines.join("\n").trim() };
}

/** Eye-catching phone/browser notification for the same reminder, in one language. */
export function pushContent(locale: Locale, card: EmailCard) {
  const k = COPY[locale];
  const d = card.daysUntil;
  const today = d === 0;
  const title = today
    ? `🎂 ${k.isToday(card.name)} 🎉`
    : `⏳ ${d} ${d === 1 ? k.day : k.days} ${k.until(card.name)} 🎈`;
  const lines = [[dateLabel(locale, card.date), card.turning ? k.turning(card.turning) : null].filter(Boolean).join(" · ")];
  if (card.gifts[0]) lines.push(`🎁 ${card.gifts[0].title}`);
  lines.push(`👉 ${k.pushTap}`);
  return {
    title: card.isTest ? `${k.example}: ${title}` : title,
    body: lines.join("\n"),
    actions: [
      { action: "ideas", title: k.pushIdeas },
      ...(card.wish ? [{ action: "wish", title: k.pushWish }] : []),
    ],
    wishUrl: card.wish ? `https://wa.me/?text=${encodeURIComponent(card.wish)}` : null,
  };
}

/** Text drawn on the push notification picture. */
export function pushImageText(locale: Locale, card: EmailCard): Record<string, string> {
  const k = COPY[locale];
  const d = card.daysUntil;
  return {
    d: String(d),
    big: d === 0 ? k.today : String(d),
    u: d === 0 ? "" : d === 1 ? k.day : k.days,
    t: d === 0 ? k.isToday(card.name) : k.until(card.name),
    m: [dateLabel(locale, card.date), card.turning ? k.turning(card.turning) : null].filter(Boolean).join(" · "),
  };
}
