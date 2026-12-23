import { expect, test, type Page } from "@playwright/test";

async function signUp(page: Page) {
  await page.goto("/signup");
  await page.locator("#name").fill("Настройка");
  await page.locator("#email").fill(`setup-${Date.now()}@example.com`);
  await page.locator("#password").fill("supersecret1");
  await page.getByRole("button").filter({ hasText: /Създай|Create/ }).first().click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test("guided setup: a clear way out, and help when notifications are blocked", async ({ page }) => {
  await signUp(page);
  await page.goto("/settings");
  await page.getByRole("button", { name: /Set up loud reminders/ }).click();
  const dialog = page.getByRole("dialog");
  // The test browser reports notifications as blocked, so we see how to undo a block (a real phone
  // starts at "Allow notifications" with one big button).
  await expect(dialog.getByRole("heading", { name: /blocked/i })).toBeVisible();
  await expect(dialog.getByText("Step 1 of 3")).toBeVisible();
  await dialog.getByRole("button", { name: "Skip for now" }).click();
  await expect(dialog).toHaveCount(0);
});

test.describe("iPhone before the app is on the Home Screen", () => {
  test.use({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" });
  test("it explains the Home Screen step first", async ({ page }) => {
    await signUp(page);
    await page.goto("/settings");
    await page.getByRole("button", { name: /Set up loud reminders/ }).click();
    await expect(page.getByRole("dialog").getByRole("heading", { name: /Home Screen/ })).toBeVisible();
  });
});
