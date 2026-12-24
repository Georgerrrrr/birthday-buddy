import { expect, test } from "@playwright/test";
import { db } from "./helpers";

const stamp = Date.now();
const mk = (n: string) => ({ name: n, email: `${n.toLowerCase()}-${stamp}@example.com`, password: "supersecret1" });
const ana = mk("Ana");
const boris = mk("Boris");
const cora = mk("Cora");

async function signup(browser: import("@playwright/test").Browser, u: ReturnType<typeof mk>) {
  const page = await (await browser.newContext({ storageState: { cookies: [], origins: [] } })).newPage();
  await page.goto("/en/signup");
  await page.locator("#name").fill(u.name);
  await page.locator("#email").fill(u.email);
  await page.locator("#password").fill(u.password);
  await page.getByRole("button", { name: /Create|Създай/ }).click();
  await page.waitForURL(/\/dashboard/);
  const r = await db().execute({ sql: "select id from users where email=?", args: [u.email] });
  return { page, id: Number(r.rows[0].id) };
}
async function link(a: number, b: number, nameB: string, nameA: string) {
  for (const [u, o, n] of [[a, b, nameB], [b, a, nameA]] as const)
    await db().execute({ sql: "insert into loved_ones (user_id, linked_user_id, name, birth_month, birth_day) values (?,?,?,5,5)", args: [u, o, n] });
}

test("friends: list, chat, tic-tac-toe, block, strangers cannot reach each other", async ({ browser }) => {
  const A = await signup(browser, ana);
  const B = await signup(browser, boris);
  const C = await signup(browser, cora);
  await link(A.id, B.id, "Boris", "Ana");

  await A.page.goto("/en/friends");
  await expect(A.page.getByText("Boris")).toBeVisible();
  await expect(A.page.getByText("Cora")).toHaveCount(0);
  // a stranger is not reachable by id
  expect((await A.page.request.get(`/api/friends/${C.id}`)).status()).toBe(404);
  await A.page.goto(`/en/friends/${C.id}`);
  await expect(A.page.getByRole("heading", { name: /Cora/ })).toHaveCount(0);

  // chat
  await A.page.goto(`/en/friends/${B.id}`);
  await A.page.getByLabel("Write a message…").fill("Hello Boris");
  await A.page.getByRole("button", { name: "Send" }).click();
  await B.page.goto(`/en/friends`);
  await expect(B.page.getByText("1 new")).toBeVisible();
  await B.page.goto(`/en/friends/${A.id}`);
  await expect(B.page.getByText("Hello Boris")).toBeVisible();
  await B.page.getByLabel("Write a message…").fill("Hi Ana!");
  await B.page.getByRole("button", { name: "Send" }).click();
  await expect(A.page.getByText("Hi Ana!")).toBeVisible({ timeout: 10_000 });

  // game: Ana is x and plays first; Boris cannot move out of turn
  await A.page.getByRole("button", { name: "Play tic-tac-toe" }).click();
  await expect(A.page.getByText("Your turn")).toBeVisible();
  await expect(B.page.getByText(/Ana is thinking|Your turn/).first()).toBeVisible({ timeout: 10_000 });
  const g = await db().execute("select id from friend_games order by id desc limit 1");
  const gid = Number(g.rows[0].id);
  const cell = (p: typeof A.page, i: number) => p.getByRole("button", { name: new RegExp(`^${i + 1}( |$)`) });
  for (const [p, i] of [[A.page, 0], [B.page, 3], [A.page, 1], [B.page, 4], [A.page, 2]] as const) {
    await expect(cell(p, i)).toBeEnabled({ timeout: 10_000 });
    await cell(p, i).click();
    await expect.poll(async () => String((await db().execute({ sql: "select board from friend_games where id=?", args: [gid] })).rows[0].board)[i]).not.toBe("-");
  }
  await expect(A.page.getByText("You won!")).toBeVisible();
  await expect(B.page.getByText("Ana won this round")).toBeVisible({ timeout: 10_000 });
  await expect(A.page.getByText("You 1 : 0 Boris")).toBeVisible();

  // block
  B.page.on("dialog", (d) => d.accept());
  await B.page.getByRole("button", { name: "Block" }).click();
  await B.page.waitForURL(/friends/);
  await B.page.goto("/en/friends");
  await expect(B.page.getByText("Blocked")).toBeVisible();
  expect((await A.page.request.get(`/api/friends/${B.id}`)).status()).toBe(404);
  await A.page.goto("/en/friends");
  await expect(A.page.getByText("Boris")).toHaveCount(0);
  await B.page.getByRole("button", { name: "Unblock" }).click();
  await B.page.goto("/en/friends");
  await expect(B.page.getByText("Ana")).toBeVisible();
});
