import { defineConfig, devices } from "@playwright/test";
import { generateVAPIDKeys } from "web-push";

// End-to-end tests run the real production build against fake Telegram and
// push services, with a fresh database.
const vapid = generateVAPIDKeys();
export const E2E_DB = "/tmp/birthday-buddy-e2e.db";
const env = {
  PORT: "3100",
  APP_URL: "http://localhost:3100",
  SESSION_SECRET: "e2e-secret-e2e-secret-e2e-secret-123",
  CRON_SECRET: "e2e-cron",
  DATABASE_URL: `file:${E2E_DB}`,
  SCHEDULER: "off",
  REMINDER_HOUR: "0",
  TELEGRAM_BOT_TOKEN: "e2e-token",
  TELEGRAM_BOT_USERNAME: "bb_e2e_bot",
  TELEGRAM_WEBHOOK_SECRET: "e2e-webhook",
  TELEGRAM_API_BASE: "http://localhost:4010",
  VAPID_PUBLIC_KEY: vapid.publicKey,
  VAPID_PRIVATE_KEY: vapid.privateKey,
  VAPID_SUBJECT: "mailto:e2e@example.com",
  ANTHROPIC_API_KEY: "",
  NODE_EXTRA_CA_CERTS: "/tmp/bb-mock-cert.pem",
  NO_PROXY: "localhost,127.0.0.1",
  no_proxy: "localhost,127.0.0.1",
  RESEND_API_KEY: "",
  SMTP_HOST: "localhost",
  SMTP_PORT: "2525",
  SMTP_SECURE: "false",
  SMTP_USER: "birthdaybuddy.test@gmail.com",
  SMTP_PASS: "abcd efgh ijkl mnop",
  TWILIO_ACCOUNT_SID: "",
  GOOGLE_CLIENT_ID: "e2e-google-client",
  GOOGLE_CLIENT_SECRET: "e2e-google-secret",
  GOOGLE_AUTH_URL: "http://localhost:4012/auth",
  GOOGLE_TOKEN_URL: "http://localhost:4012/token",
  GOOGLE_JWKS_URL: "http://localhost:4012/certs",
};

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3100",
    trace: "off",
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : undefined,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], timezoneId: "Europe/Sofia" }, testMatch: /(app|bulgarian|google|push-image|invite|friends|update|offline|setup)\.spec/ },
    { name: "phone", use: { ...devices["Pixel 7"] }, testMatch: /(mobile|import)\.spec/ },
  ],
  webServer: [
    { command: "node tests/e2e/mock-providers.cjs", port: 4011, reuseExistingServer: false },
    {
      command: `rm -f ${E2E_DB}* && node .next/standalone/server.js`,
      port: 3100,
      env,
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
