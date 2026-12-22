const base = (process.env.APP_URL ?? "https://birthdaybuddy.party").replace(/\/$/, "");

// Plain-text summary for AI assistants and agents (llmstxt.org convention).
export function GET() {
  const body = `# Birthday Buddy

> Birthday Buddy is a free birthday reminder service in Bulgarian and English. Add the people you love once (name and birthday) and get reminded by email, phone notification (installable web app), Telegram, SMS or a call: a week before, the day before and on the day, with gift ideas and ready-made wishes. Works without AI.

## Pages
- [Home](${base}/): what the service does and how it works
- [Birthday wishes](${base}/wishes): ready-to-send wishes by recipient
- [Gift ideas](${base}/gift-ideas): gift ideas by recipient
- [Sign up](${base}/signup): create a free account
- [Privacy](${base}/privacy): how data is handled
- [Terms](${base}/terms): terms of use

## Facts
- Languages: Bulgarian (bg), English (en)
- Price: free core reminders; SMS and calls are optional paid extras
- Platform: website and installable PWA, no app store needed
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
