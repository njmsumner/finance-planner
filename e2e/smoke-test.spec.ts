import { test, expect } from "@playwright/test";

const BASE_URL = "http://localhost:5173/finance-planner";

// Routes registered in src/App.jsx
const ROUTES = ["/", "/planner", "/plans", "/results", "/tools", "/import"];

test("smoke test: app shell loads on root", async ({ page }) => {
  const response = await page.goto(`${BASE_URL}/`);
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("Finance Planner");
  await expect(page.locator("div#root")).toBeAttached();
});

test("smoke test: every registered route returns HTTP 200", async ({
  page,
}) => {
  for (const route of ROUTES) {
    const url = `${BASE_URL}${route === "/" ? "/" : route}`;
    const response = await page.goto(url);
    expect(response?.status(), `route ${route} should return 200`).toBe(200);
    await expect(
      page.locator("div#root"),
      `route ${route} app shell`,
    ).toBeAttached();
  }
});
