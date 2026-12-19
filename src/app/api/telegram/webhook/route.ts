import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { appUrl, telegramApi } from "@/lib/notify";

type Update = { message?: { chat: { id: number }; text?: string } };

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

  let reply: string;
  if (command === "/start" && arg) {
    const user = await db.query.users.findFirst({ where: eq(users.telegramLinkCode, arg) });
    if (user) {
      await db
        .update(users)
        .set({ telegramChatId: chatId, telegramLinkCode: null, notifyTelegram: true })
        .where(eq(users.id, user.id));
      reply = `🎉 Connected, ${user.name}! You'll get birthday reminders here. Send /stop to turn them off.`;
    } else {
      reply = `That link has expired. Open ${appUrl()}/settings and press "Connect Telegram" again.`;
    }
  } else if (command === "/stop") {
    await db.update(users).set({ telegramChatId: null }).where(eq(users.telegramChatId, chatId));
    reply = "Done. You won't get reminders here any more.";
  } else {
    reply = `Hi! I'm Birthday Buddy. To get reminders here, open ${appUrl()}/settings and press "Connect Telegram".`;
  }

  try {
    await telegramApi("sendMessage", { chat_id: chatId, text: reply });
  } catch (err) {
    console.error(err);
  }
  return Response.json({ ok: true });
}
