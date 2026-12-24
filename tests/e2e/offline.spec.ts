import { expect, test } from "@playwright/test";

test("no connection: friendly page, then the site comes back by itself", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // Reload once so the worker controls the page.
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);

  await context.setOffline(true);
  await page.goto("/", { waitUntil: "domcontentloaded" }).catch(() => {});
  await expect(page.locator("html[data-offline]")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "No connection" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();

  // The connection returns: the page notices and loads the real site without a tap.
  await context.setOffline(false);
  await expect(page.locator("html[data-offline]")).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator("main")).toBeVisible();
});
