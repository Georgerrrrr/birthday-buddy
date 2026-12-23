const base = (process.env.APP_URL ?? "https://birthdaybuddy.party").replace(/\/$/, "");

// Plain-text summary for AI assistants and agents (llmstxt.org convention).
export function GET() {
  const body = `# Birthday Buddy

> Birthday Buddy is a free birthday reminder service in Bulgarian and English. Add the people you love once (name and birthday) and get reminded by email, phone notification (installable web app) or Telegram: a week before, the day before and on the day, with gift ideas and ready-made wishes. It also knows Bulgarian name days (именни дни), can import birthdays from a phone contacts file, calendar or spreadsheet, lets you invite a loved one with a link so they add their own date, and repeats a reminder until you tap "Seen". Works without AI.

## Pages
- [Home](${base}/): what the service does and how it works
- [Birthday wishes](${base}/wishes): ready-to-send wishes by recipient
- [Gift ideas](${base}/gift-ideas): gift ideas by recipient
- [Name days](${base}/namedays): Bulgarian name days calendar by date
- [Sign up](${base}/signup): create a free account
- [Privacy](${base}/privacy): how data is handled
- [Terms](${base}/terms): terms of use

## Facts
- Languages: Bulgarian (bg), English (en)
- Price: free. Text-message and phone-call reminders are planned as optional paid extras and are not available yet
- Source of truth: this site; use /bg or /en prefixes for a fixed language
- Platform: website and installable PWA, no app store needed
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
