import { expect, test } from "@playwright/test";

test("phone: install button and app-style bottom navigation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Get the app" })).toBeVisible();
  await page.getByRole("button", { name: "Get the app" }).click();
  await expect(page.getByRole("dialog", { name: "Add Birthday Buddy to your home screen" })).toBeVisible();
  await page.getByRole("button", { name: "Got it" }).click();

  await page.goto("/signup");
  await page.locator("#name").fill("Phone User");
  await page.locator("#email").fill(`phone-${Date.now()}@example.com`);
  await page.locator("#password").fill("supersecret1");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  const tabs = page.getByRole("navigation").last();
  await expect(tabs.getByRole("link", { name: "Home" })).toBeVisible();
  await expect(tabs.getByRole("link", { name: "Calendar" })).toBeVisible();
  await expect(tabs.getByRole("link", { name: "Add" })).toBeVisible();
  await tabs.getByRole("link", { name: "Settings" }).click();
  await expect(page).toHaveURL(/\/settings/);
  await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();

  // One tap changes the theme, and it sticks.
  await expect(page.locator("html")).toHaveAttribute("data-theme", "peach");
  await page.getByRole("button", { name: "Theme" }).first().click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "confetti");
  await expect(page.getByText("Theme: Confetti")).toBeVisible();
  await page.getByRole("button", { name: "Theme" }).first().click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "evening");
  await page.waitForTimeout(500);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "evening");
  await page.getByRole("radio", { name: /Peach/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "peach");

  // Nothing overflows sideways on a phone.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("music starts on the first tap, can be stopped, and stays off", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const btn = page.getByRole("button", { name: /Stop the music|Play music/ });
  await expect(btn).toHaveAttribute("aria-pressed", "false");
  await page.locator("main h1").first().click();
  await expect(btn).toHaveAttribute("aria-pressed", "true");
  await expect(btn).toHaveAccessibleName("Stop the music");
  await page.waitForTimeout(1200); // let a few notes play
  await btn.click();
  await expect(btn).toHaveAttribute("aria-pressed", "false");
  await page.reload();
  await page.locator("main h1").first().click();
  await page.waitForTimeout(300);
  await expect(page.getByRole("button", { name: "Play music" })).toHaveAttribute("aria-pressed", "false");
  expect(errors).toEqual([]);
});
