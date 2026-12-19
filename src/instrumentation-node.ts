import path from "node:path";
import { migrate } from "drizzle-orm/libsql/migrator";
import { db } from "./db";
import { runReminders } from "./lib/reminders";

export async function start() {
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });

  if (process.env.SCHEDULER === "off" || process.env.VERCEL) return;
  const tick = async () => {
    try {
      const r = await runReminders();
      if (r.sent || r.failed) console.log(`[scheduler] reminders sent=${r.sent} failed=${r.failed}`);
    } catch (err) {
      console.error("[scheduler] reminder run failed", err);
    }
  };
  setTimeout(tick, 15_000);
  setInterval(tick, 60 * 60 * 1000).unref();
  console.log("[scheduler] hourly reminder job started");
}
