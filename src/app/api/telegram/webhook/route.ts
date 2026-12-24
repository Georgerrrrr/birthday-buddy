import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { appUrl, telegramApi } from "@/lib/notify";
import { dicts } from "@/lib/i18n/dict";

type Update = { message?: { chat: { id: number }; text?: string; from?: { language_code?: string } } };

// Telegram calls this for every message sent to the bot.
// Register it with `npm run telegram:setup`.
export async function POST(request: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || request.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const update = (await request.json().catch(() => ({}))) as Update;
  const msg = update.message;
  if (!msg?.text) return Response.json({ ok: true });
  const chatId = String(msg.chat.id);
  const [command, arg] = msg.text.trim().split(/\s+/, 2);

  let r = dicts[msg.from?.language_code === "bg" ? "bg" : "en"].reminder;
  let reply: string;
  if (command === "/start" && arg) {
    const user = await db.query.users.findFirst({ where: eq(users.telegramLinkCode, arg) });
    if (user) {
      r = dicts[user.locale].reminder;
      await db
        .update(users)
        .set({ telegramChatId: chatId, telegramLinkCode: null, notifyTelegram: true })
        .where(eq(users.id, user.id));
      reply = r.tgConnected(user.name);
    } else {
      reply = r.tgExpired(appUrl());
    }
  } else if (command === "/stop") {
    await db.update(users).set({ telegramChatId: null }).where(eq(users.telegramChatId, chatId));
    reply = r.tgStopped;
  } else {
    reply = r.tgHello(appUrl());
  }

  try {
    await telegramApi("sendMessage", { chat_id: chatId, text: reply });
  } catch (err) {
    console.error(err);
  }
  return Response.json({ ok: true });
}
