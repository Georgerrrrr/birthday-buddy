import { runReminders } from "@/lib/reminders";

// Called hourly by a scheduler (see vercel.json). Protected by CRON_SECRET.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await runReminders();
  return Response.json(result);
}
