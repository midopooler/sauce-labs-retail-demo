import { test, expect, Page } from "@playwright/test";

// The demo login accepts any non-empty username and password.
async function openInventory(page: Page) {
  await page.goto("./");
  await page.getByLabel("Username").fill("store-associate");
  await page.getByLabel("Password").fill("demo");
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page.getByRole("heading", { name: "Select an Application" })).toBeVisible();
  await page.getByRole("heading", { name: "Inventory", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Inventory Management" })).toBeVisible();
}

test("associate can log in and see the full inventory", async ({ page }) => {
  await openInventory(page);

  await expect(page.getByText("16 items • 0 low stock")).toBeVisible();
  await expect(page.getByText("4 Categories")).toBeVisible();
  await expect(page.getByTestId(/^inventory-item-/)).toHaveCount(16);
});

test("search filters products by name", async ({ page }) => {
  await openInventory(page);

  await page.getByPlaceholder("Search items, categories, ID, or barcode...").fill("juice");

  const cards = page.getByTestId(/^inventory-item-/);
  await expect(cards).toHaveCount(3);
  await expect(cards.getByRole("heading")).toHaveText(["Apple Juice", "Cranberry Juice", "Orange Juice"]);
  await expect(page.getByText("1 Categories")).toBeVisible();
});

test("reducing stock to 10 flags the item as low stock", async ({ page }) => {
  await openInventory(page);

  const cranberry = page.getByTestId("inventory-item-BEV002");
  const decrease = page.getByRole("button", { name: "Decrease count for Cranberry Juice" });

  await expect(cranberry.getByTestId("item-count")).toHaveText("12");
  await decrease.click();
  await decrease.click();

  await expect(cranberry.getByTestId("item-count")).toHaveText("10");
  await expect(cranberry.getByText("Low Stock")).toBeVisible();
  await expect(page.getByText("16 items • 1 low stock")).toBeVisible();
});
