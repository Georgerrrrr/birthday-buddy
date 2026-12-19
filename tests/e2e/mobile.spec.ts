import { expect, test } from "@playwright/test";

test("phone: install button and app-style bottom navigation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: /Get the app on your phone/ })).toBeVisible();
  await page.getByRole("button", { name: /Get the app on your phone/ }).click();
  await expect(page.getByRole("dialog", { name: "Add Birthday Buddy to your home screen" })).toBeVisible();
  await page.getByRole("button", { name: "Got it" }).click();

  await page.goto("/signup");
  await page.locator("#name").fill("Phone User");
  await page.locator("#email").fill(`phone-${Date.now()}@example.com`);
  await page.locator("#password").fill("supersecret1");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  const tabs = page.getByRole("navigation").last();
  await expect(tabs.getByRole("link", { name: /Birthdays/ })).toBeVisible();
  await tabs.getByRole("link", { name: /Settings/ }).click();
  await expect(page).toHaveURL(/\/settings/);
  await expect(page.getByRole("heading", { name: "Reminder settings" })).toBeVisible();

  // Nothing overflows sideways on a phone.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
