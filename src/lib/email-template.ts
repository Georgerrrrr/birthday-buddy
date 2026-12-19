// Beautiful, email-client-safe HTML for reminders: tables, inline styles, no images.
import type { Gift } from "./ideas-builtin";
import { dicts, type Locale } from "./i18n/dict";

export type EmailCard = {
  name: string;
  date: { year: number; month: number; day: number };
  daysUntil: number;
  turning: number | null;
  gifts: Gift[];
  wish: string | null;
  isTest?: boolean;
};

const C = {
  page: "#f4efe9",
  card: "#ffffff",
  ink: "#1f1a17",
  muted: "#6f655e",
  soft: "#fbf6f1",
  line: "#eee4da",
  accent: "#e8505b",
  accentDark: "#c93c48",
  gold: "#f6b94a",
};

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function dateLabel(locale: Locale, d: EmailCard["date"]) {
  const s = new Intl.DateTimeFormat(locale === "bg" ? "bg-BG" : "en-GB", {
    weekday: "long", day: "numeric", month: "long", timeZone: "UTC",
  }).format(new Date(Date.UTC(d.year, d.month - 1, d.day)));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function renderEmail(opts: {
  locale: Locale;
  userName: string;
  subject: string;
  card: EmailCard;
  link: string | null;
  settingsUrl: string | null;
}) {
  const { locale, userName, subject, card, link, settingsUrl } = opts;
  const r = dicts[locale].reminder;
  const e = escapeHtml;
  const today = card.daysUntil === 0;
  const headline = r.emailHeadline(card.name, card.daysUntil);
  const meta = [dateLabel(locale, card.date), card.turning ? r.emailTurning(card.turning) : null].filter(Boolean).join(" · ");
  const gifts = card.gifts.slice(0, 3);

  const countdown = today
    ? `<div style="font-size:44px;line-height:1">🎉</div>
       <div style="margin-top:6px;font-size:13px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#ffffff">${e(r.emailTodayBadge)}</div>`
    : `<div style="font-size:52px;line-height:1;font-weight:800;color:#ffffff">${card.daysUntil}</div>
       <div style="margin-top:6px;font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#ffe9e3">${e(r.emailDaysWord(card.daysUntil))}</div>`;

  const testBanner = card.isTest
    ? `<tr><td style="padding:0 0 16px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eaf7ee;border:1px solid #bfe5cb;border-radius:14px">
          <tr><td style="padding:14px 18px;font-size:14px;line-height:1.5;color:#1d5b33">✅ ${e(r.emailTestBanner)}</td></tr>
        </table>
      </td></tr>`
    : "";

  const giftRows = gifts
    .map(
      (g, i) => `<tr><td style="padding:${i ? "14px" : "0"} 0 0">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.soft};border:1px solid ${C.line};border-radius:14px">
          <tr>
            <td width="44" valign="top" style="padding:16px 0 16px 16px;font-size:22px;line-height:1">${["🎁", "✨", "💝"][i] ?? "🎁"}</td>
            <td valign="top" style="padding:14px 16px 14px 10px">
              <div style="font-size:16px;font-weight:700;color:${C.ink};line-height:1.35">${e(g.title)}</div>
              <div style="margin-top:4px;font-size:14px;color:${C.muted};line-height:1.5">${e(g.why)}</div>
              <div style="margin-top:8px"><span style="display:inline-block;padding:3px 10px;border-radius:999px;background:#ffffff;border:1px solid ${C.line};font-size:12px;font-weight:600;color:${C.ink}">${e(g.priceRange)}</span></div>
            </td>
          </tr>
        </table>
      </td></tr>`,
    )
    .join("");

  const wishBlock = card.wish
    ? `<tr><td style="padding:32px 32px 0">
        <div style="font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:${C.accent}">${e(r.emailWish)}</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;border-left:4px solid ${C.gold};background:#fff9ec;border-radius:0 14px 14px 0">
          <tr><td style="padding:18px 20px;font-size:16px;line-height:1.6;color:${C.ink};font-style:italic">“${e(card.wish)}”</td></tr>
        </table>
        <div style="margin-top:8px;font-size:13px;color:${C.muted}">${e(r.emailWishHint)}</div>
      </td></tr>`
    : "";

  const cta = link
    ? `<tr><td align="center" style="padding:32px 32px 0">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
          <td style="border-radius:999px;background:${C.accent}">
            <a href="${e(link)}" style="display:inline-block;padding:15px 34px;font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px">${e(r.emailCta)} →</a>
          </td>
        </tr></table>
      </td></tr>`
    : `<tr><td align="center" style="padding:28px 32px 0;font-size:14px;color:${C.muted}">${e(r.emailOpenApp)}</td></tr>`;

  const html = `<!doctype html>
<html lang="${locale}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">
<title>${e(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${C.page};font-family:${FONT};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${e(headline)} · ${e(meta)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.page}">
<tr><td align="center" style="padding:28px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
    <tr><td align="center" style="padding:0 0 18px;font-size:14px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${C.ink}">🎂 Birthday Buddy</td></tr>
    ${testBanner}
    <tr><td style="background:${C.card};border-radius:24px;overflow:hidden">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr><td align="center" style="background:${C.accent};background-image:linear-gradient(135deg,#f0716a 0%,${C.accent} 55%,${C.accentDark} 100%);border-radius:24px 24px 0 0;padding:36px 24px 32px">
          ${card.isTest ? `<div style="margin-bottom:14px"><span style="display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(255,255,255,0.22);font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#ffffff">${e(r.emailTestSample)}</span></div>` : ""}
          <table role="presentation" cellpadding="0" cellspacing="0"><tr>
            <td align="center" width="128" height="128" style="width:128px;height:128px;border-radius:999px;background:rgba(255,255,255,0.16);border:2px solid rgba(255,255,255,0.45)">${countdown}</td>
          </tr></table>
          <div style="margin-top:22px;font-size:26px;line-height:1.25;font-weight:800;color:#ffffff">${e(headline)}</div>
          <div style="margin-top:8px;font-size:15px;color:#ffe9e3">${e(meta)}</div>
        </td></tr>
        <tr><td style="padding:28px 32px 0;font-size:16px;line-height:1.6;color:${C.ink}">
          <div style="font-weight:700">${e(r.emailHi(userName))}</div>
          <div style="margin-top:6px;color:${C.muted}">${e(today ? r.nudgeToday : card.daysUntil <= 2 ? r.nudgeSoon : r.nudgeLater)}</div>
        </td></tr>
        ${gifts.length ? `<tr><td style="padding:28px 32px 0">
          <div style="font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:${C.accent};padding-bottom:12px">${e(r.emailGifts)}</div>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${giftRows}</table>
        </td></tr>` : ""}
        ${wishBlock}
        ${cta}
        <tr><td style="padding:36px 32px 0"><div style="height:1px;background:${C.line}"></div></td></tr>
        <tr><td align="center" style="padding:18px 32px 30px;font-size:13px;color:${C.muted}">💛 Birthday Buddy</td></tr>
      </table>
    </td></tr>
    <tr><td align="center" style="padding:20px 24px 0;font-size:12px;line-height:1.6;color:${C.muted}">
      ${e(r.emailFooter)}${settingsUrl ? `<br><a href="${e(settingsUrl)}" style="color:${C.muted}">${e(dicts[locale].nav.settings)}</a>` : ""}
    </td></tr>
  </table>
</td></tr>
</table>
</body></html>`;

  const lines = [
    card.isTest ? `✅ ${r.emailTestBanner}\n` : "",
    r.emailHi(userName),
    "",
    `${headline}`,
    meta,
    "",
    today ? r.nudgeToday : card.daysUntil <= 2 ? r.nudgeSoon : r.nudgeLater,
  ];
  if (gifts.length) {
    lines.push("", `${r.emailGifts}:`);
    for (const g of gifts) lines.push(`• ${g.title} (${g.priceRange}): ${g.why}`);
  }
  if (card.wish) lines.push("", `${r.emailWish}:`, `“${card.wish}”`);
  lines.push("", link ? `${r.emailCta}: ${link}` : r.emailOpenApp, "", "--", r.emailFooter);
  if (settingsUrl) lines.push(settingsUrl);
  return { html, text: lines.filter((l, i) => !(l === "" && i === 0)).join("\n").trim() };
}
