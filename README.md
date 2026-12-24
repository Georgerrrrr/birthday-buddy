# 🎂 Birthday Buddy

Never forget the birthday of someone you love. Sign up, add your loved ones' birthdays,
and Birthday Buddy reminds you by **email, text message or phone call**, then helps you make
the day special with **gift ideas, plans and birthday wishes** written by Claude.

![Landing page](docs/landing.png)

## Features

- Public landing page, sign up (name, email, phone) and log in
- Add, edit and remove loved ones: name, relationship, birthday (year optional), interests and a free-text description
- Dashboard sorted by the next birthday, with a countdown and the age they're turning
- Reminder settings: email, SMS, a phone call on the day; when (2 weeks, 1 week, 3 days, 1 day before, on the day); time zone
- Hourly reminder job that sends from 9 AM in each user's time zone and never sends the same reminder twice
- "Make it special": 5 gift ideas with price ranges, 3 ways to celebrate and 3 birthday wishes, based on the person's description

## Stack

Next.js 16 (App Router, server actions) · TypeScript · Tailwind CSS 4 · Drizzle ORM on SQLite/libSQL (Turso in production) ·
Resend (email) · Twilio (SMS and calls) · Claude API (`claude-opus-5-5`) for ideas.

## Run it locally

```bash
npm install
cp .env.example .env          # then set SESSION_SECRET (openssl rand -base64 32) and CRON_SECRET
npm run db:migrate            # creates local.db
npm run dev                   # http://localhost:3000
```

Without Resend or Twilio keys, reminders are printed to the server log instead of being sent,
so you can try the whole flow without any accounts. Without `ANTHROPIC_API_KEY`, the ideas
panel explains that it isn't set up yet.

Trigger the reminder job by hand:

```bash
CRON_SECRET=... npm run reminders
```

Run the tests: `npm test` (unit) and `npm run build && npm run test:e2e` (browser, uses fake Telegram/push services).

On Windows with Smart App Control, the default compiler may be blocked; use `npm run build:compat` instead of `npm run build`.

The site is in **Bulgarian and English**. It picks the visitor's browser language and has a БГ/EN switch in the header; reminders are sent in each user's language.

## Deploying

1. Create a [Turso](https://turso.tech) database and set `DATABASE_URL` / `DATABASE_AUTH_TOKEN`, then run `npm run db:migrate`.
2. Deploy to Vercel and set every variable from `.env.example`.
3. `vercel.json` calls `/api/cron/reminders` every hour; Vercel sends `CRON_SECRET` automatically.
   (Hourly crons need a paid Vercel plan. On the free plan, change the schedule to once a day, e.g. `0 9 * * *`,
   or call the endpoint from any external scheduler.)
4. Email: verify a sending domain in Resend and set `EMAIL_FROM`.
5. SMS and calls: buy a Twilio number and set the `TWILIO_*` variables.

## Sign in with Google

1. Open https://console.cloud.google.com, create a project and open **APIs & Services**.
2. **OAuth consent screen**: choose External, then add the app name, a support email and your domain.
3. **Credentials > Create credentials > OAuth client ID > Web application**. Under *Authorized redirect URIs*, add `<APP_URL>/api/auth/google/callback`.
4. Put the client ID and secret in `.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, then restart.

The "Continue with Google" button appears on sign-up and log-in once both are set. Accounts with the same email are linked automatically.
