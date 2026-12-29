import { expect, type Page, test } from "@playwright/test";

function field(page: Page, name: string) {
  return page.getByRole("spinbutton", { name });
}

function paper(page: Page) {
  return page.getByTestId("artboard-paper");
}

async function ready(page: Page) {
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll("astro-island")).every(
      (island) => !island.hasAttribute("ssr"),
    ),
  );
}

async function chooseUnit(page: Page, name: string) {
  await page
    .locator("astro-island")
    .getByRole("button", { name: "Menu" })
    .click();
  await page.getByRole("button", { name: "Settings…" }).click();
  // The radio itself is hidden, and its label is what a person clicks.
  await page.getByRole("dialog", { name: "Settings" }).getByText(name).click();
  await expect(page.getByRole("radio", { name })).toBeChecked();
  await page.keyboard.press("Escape");
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await ready(page);
});

test("inches show the same label in inches", async ({ page }) => {
  await chooseUnit(page, "Inches");
  await expect(field(page, "W in")).toHaveValue("3.937");
  await expect(paper(page)).toHaveAttribute("style", /width:\s*100mm/);
  await chooseUnit(page, "Millimeters");
  await expect(field(page, "W mm")).toHaveValue("100");
});

test("a size typed in inches is that size", async ({ page }) => {
  await chooseUnit(page, "Inches");
  await field(page, "W in").fill("2");
  await field(page, "W in").press("Enter");
  await field(page, "H in").fill("1.5");
  await field(page, "H in").press("Enter");
  await expect(paper(page)).toHaveAttribute(
    "style",
    /width: 50.8mm; height: 38.1mm/,
  );
  await field(page, "W in").press("ArrowUp");
  await expect(field(page, "W in")).toHaveValue("2.05");
});

test("properties are in the chosen unit", async ({ page }) => {
  await page.getByRole("button", { name: "Text element" }).click();
  await chooseUnit(page, "Inches");
  await field(page, "Font size in").fill("0.25");
  await expect(
    page.getByRole("button", { name: "Text element" }),
  ).toHaveAttribute("style", /font-size: 6.35mm/);
});

test("the unit is kept across a reload", async ({ page }) => {
  await chooseUnit(page, "Inches");
  await page.reload();
  await expect(field(page, "W in")).toBeVisible();
});
