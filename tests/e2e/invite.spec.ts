import { expect, test } from "@playwright/test";
import { db, pickDate } from "./helpers";

const stamp = Date.now();
const inviter = { name: "Ivan Inviter", email: `inv-${stamp}@example.com`, password: "supersecret1" };
const friend = { name: "Petya Friend", email: `fr-${stamp}@example.com`, password: "supersecret1" };

test("invite link: friend leaves a birthday, signs up, and both end up in each other's lists", async ({ browser }) => {
  const a = await (await browser.newContext({ storageState: { cookies: [], origins: [] } })).newPage();
  await a.goto("/signup");
  await a.locator("#name").fill(inviter.name);
  await a.locator("#email").fill(inviter.email);
  await a.locator("#password").fill(inviter.password);
  await a.getByRole("button", { name: /Create|Създай/ }).click();
  await a.waitForURL(/\/dashboard/);
  await a.goto("/people/new");
  await a.getByRole("link", { name: /Invite with a link/ }).click();
  await a.locator("#myName").fill("Ivan");
  await a.getByRole("button", { name: "Save", exact: true }).click();
  await pickDate(a, { month: 3, day: 14 });
  await a.getByRole("button", { name: "Save", exact: true }).click();
  const copy = a.getByRole("button", { name: "Copy link" });
  await expect(copy).toBeVisible();
  const row = await db().execute({ sql: "select invite_code from users where email=?", args: [inviter.email] });
  const code = String(row.rows[0].invite_code);

  const b = await (await browser.newContext({ storageState: { cookies: [], origins: [] } })).newPage();
  await b.goto(`/en/join/ivan-${code}`);
  await expect(b.getByRole("heading", { name: /Ivan invites you/ })).toBeVisible();
  await b.locator("#name").fill(friend.name);
  await pickDate(b, { month: 7, day: 2 });
  await b.getByRole("button", { name: "Send my birthday" }).click();
  await expect(b.getByText("Ivan now has your birthday")).toBeVisible();
  await b.getByRole("link", { name: "Create free account" }).click();
  await b.locator("#name").fill(friend.name);
  await b.locator("#email").fill(friend.email);
  await b.locator("#password").fill(friend.password);
  await b.getByRole("button", { name: /Create|Създай/ }).click();
  await b.waitForURL(/\/dashboard/);
  await expect(b.getByText("Ivan", { exact: true }).first()).toBeVisible();

  await a.goto("/dashboard");
  await expect(a.getByText("Petya Friend").first()).toBeVisible();
  const n = await db().execute({ sql: "select count(*) c from loved_ones where linked_user_id is not null", args: [] });
  expect(Number(n.rows[0].c)).toBe(2);
  const dup = await db().execute({ sql: "select count(*) c from loved_ones where name='Petya Friend'", args: [] });
  expect(Number(dup.rows[0].c)).toBe(1);

  // A new link kills the old one.
  await a.goto("/people/new?mode=link");
  a.on("dialog", (d) => d.accept());
  await a.getByRole("button", { name: "Get a new link" }).click();
  await expect.poll(async () => {
    const r = await db().execute({ sql: "select invite_code from users where email=?", args: [inviter.email] });
    return String(r.rows[0].invite_code) !== code;
  }).toBe(true);
  const c = await (await browser.newContext({ storageState: { cookies: [], origins: [] } })).newPage();
  await c.goto(`/en/join/${code}`);
  await expect(c.getByText("doesn't work any more")).toBeVisible();
});
