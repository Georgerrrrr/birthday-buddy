
import { eq } from "drizzle-orm";
import nodemailer, { type Transporter } from "nodemailer";
import { Resend } from "resend";
import twilio from "twilio";
import * as webpush from "web-push";
import { db } from "@/db";
import { pushSubscriptions, type User } from "@/db/schema";
import { dicts } from "./i18n/dict";
import { escapeHtml, pushContent, pushImageText, renderEmail, type EmailCard } from "./email-template";
import { signPushImage } from "./push-image";
import { seenDicts } from "./i18n/seen";

export type Channel = "email" | "push" | "telegram" | "sms" | "call";
export type Message = {
  subject: string;
  text: string;
  spoken: string;
  url?: string;
  card?: EmailCard;
  /** Personal link that confirms "Seen" (stops the repeat reminders). */
  seenUrl?: string;
  /** A repeat of an earlier reminder: short and plain. */
  repeat?: boolean;
};

export const appUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Which providers have keys configured on this server. */
export function providers() {
  return {
    email: Boolean(smtpConfigured() || process.env.RESEND_API_KEY),
    push: Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY),
    telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_BOT_USERNAME),
    sms: Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER),
    call: Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER),
  } satisfies Record<Channel, boolean>;
}

/** Channels this user has turned on and has the details for. */
export async function userChannels(user: User, opts: { onTheDay: boolean }): Promise<Channel[]> {
  const out: Channel[] = [];
  if (user.notifyEmail) out.push("email");
  if (user.notifyPush) {
    const subs = await db.select({ id: pushSubscriptions.id }).from(pushSubscriptions).where(eq(pushSubscriptions.userId, user.id)).limit(1);
    if (subs.length) out.push("push");
  }
  if (user.notifyTelegram && user.telegramChatId) out.push("telegram");
  // SMS and calls only when Twilio is really set up, so nobody counts on a message that cannot arrive.
  const p = providers();
  if (p.sms && user.notifySms && user.phone) out.push("sms");
  if (p.call && user.notifyCall && user.phone && opts.onTheDay) out.push("call");
  return out;
}

/** Gmail (or any SMTP server) when SMTP_USER/SMTP_PASS are set; otherwise Resend. */
/**
 * Which email provider sends: EMAIL_PROVIDER ("resend" | "smtp") if set,
 * otherwise Resend when it has a key (it can send from your own domain), else SMTP.
 */
function shouldUseSmtp() {
  const choice = process.env.EMAIL_PROVIDER?.toLowerCase();
  if (choice === "smtp") return smtpConfigured();
  if (choice === "resend") return false;
  return !process.env.RESEND_API_KEY && smtpConfigured();
}

function smtpConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

let mailer: Transporter | null = null;
function smtp() {
  if (!mailer) {
    const port = Number(process.env.SMTP_PORT ?? 465);
    mailer = nodemailer.createTransport({
      host: process.env.SMTP_HOST ?? "smtp.gmail.com",
      port,
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
      auth: { user: process.env.SMTP_USER!, pass: process.env.SMTP_PASS!.replace(/\s+/g, "") },
    });
  }
  return mailer;
}

let resend: Resend | null = null;
let tw: ReturnType<typeof twilio> | null = null;
let vapidReady = false;

export async function telegramApi(method: string, body: unknown) {
  const base = process.env.TELEGRAM_API_BASE ?? "https://api.telegram.org";
  const res = await fetch(`${base}/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as { ok?: boolean; description?: string };
  if (!res.ok || !json.ok) throw new Error(`Telegram ${method} failed: ${json.description ?? res.status}`);
  return json;
}

/**
 * Delivers one message to a user over one channel. When the provider isn't
 * configured the message is logged instead, so everything can be tried
 * locally without accounts.
 */
export async function deliver(user: User, channel: Channel, msg: Message) {
  const link = msg.url ?? `${appUrl()}/dashboard`;
  if (!providers()[channel]) {
    console.log(`[notify:${channel}] (provider not configured) user=${user.id}\n${msg.subject}\n${msg.text}`);
    return;
  }

  switch (channel) {
    case "email": {
      const mail = composeEmail(user, msg, link);
      if (shouldUseSmtp()) {
        // Gmail only sends "from" the account itself, so default to it.
        const from = process.env.EMAIL_FROM?.includes(process.env.SMTP_USER!)
          ? process.env.EMAIL_FROM
          : `Birthday Buddy <${process.env.SMTP_USER}>`;
        await smtp().sendMail({
          from,
          replyTo: process.env.SMTP_USER,
          to: user.email,
          subject: msg.subject,
          text: mail.text,
          html: mail.html,
          headers: mail.headers(process.env.SMTP_USER!),
        });
        return;
      }
      resend ??= new Resend(process.env.RESEND_API_KEY);
      const from = process.env.EMAIL_FROM ?? "Birthday Buddy <onboarding@resend.dev>";
      const { error } = await resend.emails.send({
        from,
        to: user.email,
        subject: msg.subject,
        text: mail.text,
        html: mail.html,
        headers: mail.headers(from.match(/<([^>]+)>/)?.[1] ?? from),
      });
      if (error) throw new Error(`Email failed: ${error.message}`);
      return;
    }
    case "push": {
      if (!vapidReady) {
        webpush.setVapidDetails(
          process.env.VAPID_SUBJECT ?? appUrl(),
          process.env.VAPID_PUBLIC_KEY!,
          process.env.VAPID_PRIVATE_KEY!,
        );
        vapidReady = true;
      }
      const subs = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, user.id));
      const payload = JSON.stringify(withSeen(
        msg.card
          ? {
              ...pushContent(user.locale, msg.card),
              url: link,
              tag: `bb-${msg.card.name}-${msg.card.date.month}-${msg.card.date.day}`,
              image: `${appUrl()}/api/push-image?${signPushImage(pushImageText(user.locale, msg.card))}`,
              loud: true,
            }
          : msg.repeat
            ? { title: msg.subject, body: msg.text, url: link, tag: `bb-repeat-${msg.seenUrl}`, loud: true }
            : { title: msg.subject, body: msg.text, url: link },
        msg,
        user,
      ));
      let delivered = 0;
      for (const s of subs) {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { urgency: "high", TTL: 60 * 60 * 24 });
          delivered++;
        } catch (err) {
          const status = (err as { statusCode?: number }).statusCode;
          // The browser unsubscribed: forget this device.
          if (status === 404 || status === 410) {
            await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, s.id));
          } else {
            console.error("Push failed", err);
          }
        }
      }
      if (subs.length && !delivered) throw new Error("Push failed on every device");
      return;
    }
    case "telegram": {
      await telegramApi("sendMessage", {
        chat_id: user.telegramChatId,
        text: `${msg.subject}\n\n${msg.text}\n\n${link}${msg.seenUrl ? `\n\n${seenDicts[user.locale].tgLine(msg.seenUrl)}` : ""}`,
      });
      return;
    }
    case "sms":
    case "call": {
      tw ??= twilio(process.env.TWILIO_ACCOUNT_SID!, process.env.TWILIO_AUTH_TOKEN!);
      const from = process.env.TWILIO_FROM_NUMBER!;
      if (channel === "sms") {
        await tw.messages.create({ to: user.phone!, from, body: `${msg.text}\n${link}` });
      } else {
        const say = msg.spoken.replace(/[<>&]/g, "");
        await tw.calls.create({
          to: user.phone!,
          from,
          twiml: `<Response><Pause length="1"/><Say language="${user.locale === "bg" ? "bg-BG" : "en-US"}">${say}</Say><Pause length="1"/><Say language="${user.locale === "bg" ? "bg-BG" : "en-US"}">${say}</Say></Response>`,
        });
      }
      return;
    }
  }
}

/** Adds the "Seen" button and its confirm address to a push payload. */
function withSeen(payload: Record<string, unknown>, msg: Message, user: User) {
  if (!msg.seenUrl) return payload;
  const actions = Array.isArray(payload.actions) ? (payload.actions as unknown[]) : [];
  return {
    ...payload,
    loud: payload.loud ?? true,
    actions: [{ action: "seen", title: seenDicts[user.locale].button }, ...actions],
    ackUrl: msg.seenUrl.replace("/seen/", "/api/seen?t="),
  };
}

/** Temporary or local addresses look suspicious to spam filters, so emails leave them out. */
export function isTemporaryUrl(url: string) {
  try {
    const host = new URL(url).hostname;
    return /(^|\.)(trycloudflare\.com|ngrok(-free)?\.(app|io|dev)|loca\.lt)$/.test(host) || host === "localhost" || /^(127\.|10\.|192\.168\.)/.test(host);
  } catch {
    return true;
  }
}


/** A plain, personal-looking email: text + simple HTML, a reason footer and unsubscribe headers. */
export function composeEmail(user: Pick<User, "locale" | "name">, msg: Message, link: string) {
  const r = dicts[user.locale].reminder;
  const settingsUrl = new URL("/settings", link).toString();
  const showLinks = !isTemporaryUrl(link);
  const headers = (sender: string): Record<string, string> => {
    const unsubscribe = [`<mailto:${sender}?subject=unsubscribe>`];
    if (showLinks) unsubscribe.unshift(`<${settingsUrl}>`);
    return { "List-Unsubscribe": unsubscribe.join(", ") };
  };
  if (msg.card) {
    const { html, text } = renderEmail({
      locale: user.locale,
      userName: user.name,
      subject: msg.subject,
      card: msg.card,
      link: showLinks ? link : null,
      settingsUrl: showLinks ? settingsUrl : null,
      assetBase: showLinks ? new URL(link).origin : null,
      seenUrl: msg.seenUrl ?? null,
    });
    return { text: msg.seenUrl ? `${text}\n\n${seenDicts[user.locale].emailBtn}: ${msg.seenUrl}` : text, html, headers };
  }
  const sd = seenDicts[user.locale];
  const textParts = [msg.text, ...(msg.seenUrl ? [`${sd.emailBtn}: ${msg.seenUrl}`] : []), showLinks ? `${r.open}: ${link}` : r.emailOpenApp, "--", r.emailFooter];
  if (showLinks) textParts.push(settingsUrl);
  const text = textParts.join("\n\n");
  const para = (t: string) => `<p style="margin:0 0 16px">${escapeHtml(t).replace(/\n/g, "<br>")}</p>`;
  const html = `<!doctype html><html lang="${user.locale}"><body style="margin:0;padding:24px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#111">
${para(msg.text)}
${msg.seenUrl ? `<p style="margin:0 0 20px"><a href="${escapeHtml(msg.seenUrl)}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#ec4f63;color:#ffffff;font-weight:bold;text-decoration:none">✅ ${escapeHtml(sd.emailBtn)}</a><br><span style="font-size:13px;color:#666">${escapeHtml(sd.emailHint)}</span></p>` : ""}
${showLinks ? `<p style="margin:0 0 24px"><a href="${escapeHtml(link)}" style="color:#111">${escapeHtml(r.open)}</a></p>` : para(r.emailOpenApp)}
<p style="margin:24px 0 0;font-size:13px;color:#666">${escapeHtml(r.emailFooter)}${showLinks ? ` <a href="${escapeHtml(settingsUrl)}" style="color:#666">${escapeHtml(settingsUrl)}</a>` : ""}</p>
</body></html>`;
  return { text, html, headers };
}
