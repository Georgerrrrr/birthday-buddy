import "server-only";
import { Resend } from "resend";
import twilio from "twilio";

export type Channel = "email" | "sms" | "call";

const appUrl = () => process.env.APP_URL ?? "http://localhost:3000";

let resend: Resend | null = null;
let tw: ReturnType<typeof twilio> | null = null;

function twilioClient() {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token || !process.env.TWILIO_FROM_NUMBER) return null;
  tw ??= twilio(sid, token);
  return tw;
}

export function channelAvailable(channel: Channel) {
  if (channel === "email") return Boolean(process.env.RESEND_API_KEY);
  return twilioClient() !== null;
}

/**
 * Sends one reminder. When a provider isn't configured the message is
 * logged instead, so the whole flow can be tried locally without keys.
 */
export async function send(
  channel: Channel,
  to: string,
  msg: { subject: string; text: string; spoken: string },
) {
  if (!channelAvailable(channel)) {
    console.log(`[notify:${channel}] (provider not configured) to=${to}\n${msg.subject}\n${msg.text}`);
    return;
  }

  if (channel === "email") {
    resend ??= new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: process.env.EMAIL_FROM ?? "Birthday Buddy <reminders@example.com>",
      to,
      subject: msg.subject,
      text: `${msg.text}\n\nOpen Birthday Buddy: ${appUrl()}/dashboard`,
    });
    if (error) throw new Error(`Email failed: ${error.message}`);
    return;
  }

  const client = twilioClient()!;
  const from = process.env.TWILIO_FROM_NUMBER!;
  if (channel === "sms") {
    await client.messages.create({ to, from, body: `${msg.text}\n${appUrl()}/dashboard` });
  } else {
    const say = msg.spoken.replace(/[<>&]/g, "");
    await client.calls.create({
      to,
      from,
      twiml: `<Response><Pause length="1"/><Say voice="alice">${say}</Say><Pause length="1"/><Say voice="alice">${say}</Say></Response>`,
    });
  }
}
