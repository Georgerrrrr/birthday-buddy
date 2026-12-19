import { createClient } from "@libsql/client";
import { createECDH, randomBytes } from "node:crypto";
import type { Page } from "@playwright/test";

export const MOCK = "http://localhost:4010";
export const db = () => createClient({ url: "file:/tmp/birthday-buddy-e2e.db" });

export async function mockCalls(): Promise<{ url: string; body: string; headers: Record<string, string> }[]> {
  return (await fetch(`${MOCK}/_calls`)).json();
}
export async function resetMock() {
  await fetch(`${MOCK}/_reset`);
}

/** Calendar date N days from today in Europe/Sofia (the test browser's zone). */
export function daysFromNow(n: number) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Sofia", year: "numeric", month: "numeric", day: "numeric" })
    .formatToParts(new Date())
    .reduce<Record<string, number>>((a, p) => (p.type !== "literal" ? { ...a, [p.type]: Number(p.value) } : a), {});
  const d = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + n));
  return { month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/** A real-looking browser push subscription that points at the mock push service. */
export function fakeSubscription(path: string) {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return {
    endpoint: `https://localhost:4011/push/${path}`,
    p256dh: ecdh.getPublicKey().toString("base64url"),
    auth: randomBytes(16).toString("base64url"),
  };
}

export async function addPerson(
  page: Page,
  p: { name: string; relationship?: string; month: number; day: number; year?: number; interests?: string; notes?: string },
) {
  await page.goto("/people/new");
  const form = page.locator("main");
  await form.locator("#name").fill(p.name);
  await form.locator("#relationship").fill(p.relationship ?? "");
  await form.locator("select[name=birthMonth]").selectOption(String(p.month));
  await form.locator("input[name=birthDay]").fill(String(p.day));
  await form.locator("input[name=birthYear]").fill(p.year ? String(p.year) : "");
  await form.locator("#interests").fill(p.interests ?? "");
  await form.locator("#notes").fill(p.notes ?? "");
  await form.getByRole("button", { name: "Add birthday" }).click();
  await page.getByText(`${p.name} added.`).waitFor();
  await page.waitForURL(/\/dashboard/);
}
