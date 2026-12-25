import { expect, test, type Page } from "@playwright/test";

async function signUp(page: Page) {
  await page.goto("/signup");
  await page.locator("#name").fill("Обновяване");
  await page.locator("#email").fill(`upd-${Date.now()}@example.com`);
  await page.locator("#password").fill("supersecret1");
  await page.getByRole("button").filter({ hasText: /Създай|Create/ }).first().click();
  await expect(page).toHaveURL(/\/dashboard/);
}

/** Pretend the server now runs a newer build, then bring the app back to the foreground. */
async function newVersionAndComeBack(page: Page) {
  await page.route("**/api/version", (route) =>
    route.fulfill({ json: { build: "a-newer-build" }, headers: { "cache-control": "no-store" } }),
  );
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
}

test("an open page moves to the new version by itself, but never over unsaved text", async ({ page }) => {
  await signUp(page);
  await expect(page.locator("main")).toBeVisible();
  await page.waitForTimeout(500);

  // 1) Nothing half filled in: it reloads on its own.
  await page.evaluate(() => ((window as unknown as { __old: boolean }).__old = true));
  await newVersionAndComeBack(page);
  await expect.poll(() => page.evaluate(() => (window as unknown as { __old?: boolean }).__old === true)).toBe(false);

  // 2) A form page: never reloaded by itself, a bar offers the update instead.
  await page.unroute("**/api/version");
  await page.goto("/people/new");
  await page.waitForTimeout(500);
  await page.evaluate(() => ((window as unknown as { __old: boolean }).__old = true));
  await newVersionAndComeBack(page);
  await expect(page.getByRole("status").filter({ hasText: /new version|нова версия/i })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __old?: boolean }).__old)).toBe(true);

  // 3) The bar's button does move to the new version.
  await page.getByRole("button", { name: /Update|Обнови/ }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __old?: boolean }).__old === true)).toBe(false);
});

test("the server reports the id of the running build", async ({ request }) => {
  const res = await request.get("/api/version");
  expect(res.ok()).toBe(true);
  expect(res.headers()["cache-control"]).toContain("no-store");
  const { build } = await res.json();
  expect(typeof build).toBe("string");
  expect(build.length).toBeGreaterThan(3);
});
