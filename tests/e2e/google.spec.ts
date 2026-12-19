import { expect, test } from "@playwright/test";

const account = { sub: `g-${Date.now()}`, email: `g${Date.now()}@gmail.com`, name: "Petya Google" };

test.describe("Google sign-in", () => {
  test.beforeAll(async () => {
    const q = new URLSearchParams(account);
    await fetch(`http://localhost:4012/_google?${q}`);
  });

  test("new user signs up with one tap and lands on their birthdays", async ({ page }) => {
    await page.goto("/signup");
    await page.getByRole("link", { name: "Continue with Google" }).click();
    await expect(page).toHaveURL(/\/dashboard\?welcome=1/);
    await page.goto("/settings");
    await expect(page.locator("body")).toContainText(account.email);
  });

  test("returning user logs in with Google, same account", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Continue with Google" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("a tampered sign-in is refused", async ({ page }) => {
    await page.goto("/api/auth/google/callback?code=fake&state=fake");
    await expect(page).toHaveURL(/\/login\?error=google/);
    await expect(page.getByText("Google sign-in didn't work")).toBeVisible();
  });
});
