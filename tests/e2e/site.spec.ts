import { expect, test, type Page } from "@playwright/test";

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

for (const path of ["/", "/support", "/privacy", "/changelog", "/press"]) {
  test(`${path} loads without errors`, async ({ page }) => {
    const errors = collectErrors(page);
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });
}

test("unknown pages show the 404", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This page snoozed for good." })).toBeVisible();
});

test("the snooze editor recalculates when you are up", async ({ page }) => {
  await page.goto("/#try");
  const editor = page.locator(".ladder");
  const wake = editor.locator(".ladder-wake");
  await expect(wake).toHaveText("6:55 AM");

  await editor.getByRole("radio", { name: "Linear" }).click();
  // Linear keeps the last limit of 2: 15 + 15 minutes.
  await expect(wake).toHaveText("7:00 AM");

  await editor.getByRole("radio", { name: "Divide" }).click();
  // 15 minutes, then half: 8 rounded up.
  await expect(wake).toHaveText("6:53 AM");

  await editor.getByRole("button", { name: "More alarm" }).click();
  await expect(wake).toHaveText("6:58 AM");

  await editor.getByRole("radio", { name: "Off" }).click();
  await expect(editor.getByText("Snooze off")).toBeVisible();
  await expect(wake).toHaveText("6:35 AM");
});

test("the appearance toggle persists", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Switch to light appearance" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("the press kit downloads", async ({ request }) => {
  const zip = await request.get("/press/alarming-press-kit.zip");
  expect(zip.status()).toBe(200);
  expect((await zip.body()).subarray(0, 4)).toEqual(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
  const icon = await request.get("/press/alarming-icon.png");
  expect(icon.headers()["content-type"]).toContain("image/png");
});
