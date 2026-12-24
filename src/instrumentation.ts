// Runs once when the server starts. On a self-hosted server this:
//  1. applies database migrations, so a fresh server just works, and
//  2. runs the reminder job every hour (no external cron needed).
// Set SCHEDULER=off when an external scheduler (e.g. Vercel Cron) calls /api/cron/reminders.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { start } = await import("./instrumentation-node");
    await start();
  }
}
