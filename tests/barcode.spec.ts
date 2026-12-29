import { expect, type Page, test } from "@playwright/test";

function barcode(page: Page, text: string) {
  return page.getByRole("button", { name: `Barcode: ${text}`, exact: true });
}

function properties(page: Page) {
  return page.getByRole("group", { name: "Barcode properties" });
}

function spreadsheet(page: Page) {
  return page.getByRole("region", { name: "Spreadsheet" });
}

async function addBarcode(page: Page) {
  await page.getByRole("button", { name: "Barcode", exact: true }).click();
  await page.keyboard.press("Enter");
  await expect(properties(page)).toBeVisible();
}

async function setText(page: Page, text: string) {
  await properties(page).getByRole("textbox", { name: "Text" }).fill(text);
}

async function openCodes(page: Page, ...codes: string[]) {
  await page.locator('input[type="file"][accept*=".csv"]').setInputFiles({
    name: "codes.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(["Item,UPC", ...codes].join("\n")),
  });
  await expect(spreadsheet(page)).toBeVisible();
}

/** The barcode's drawing, for telling one from another. */
function drawing(page: Page, text: string) {
  return barcode(page, text).locator("svg").innerHTML();
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll("astro-island")).every(
      (island) => !island.hasAttribute("ssr"),
    ),
  );
});

test("the barcode tool places a barcode", async ({ page }) => {
  await page.getByRole("button", { name: "Barcode", exact: true }).click();
  await expect(
    page.getByText("Click the page to place a barcode"),
  ).toBeVisible();
  await page
    .getByTestId("artboard-paper")
    .click({ position: { x: 90, y: 90 } });
  await expect(barcode(page, "012345678905").locator("svg")).toBeVisible();
  await expect(properties(page)).toBeVisible();
});

test("a barcode is as wide as its bars", async ({ page }) => {
  await addBarcode(page);
  const drawn = barcode(page, "012345678905").locator(".df-barcode");
  // A UPC is 113 bars wide with its margins.
  await expect(drawn).toHaveAttribute("style", /width: 42.375mm/);
  await page.getByRole("spinbutton", { name: "Narrowest bar" }).fill("0.25");
  await expect(drawn).toHaveAttribute("style", /width: 28.25mm/);
});

test("a UPC without its check digit gets one", async ({ page }) => {
  await addBarcode(page);
  const whole = await drawing(page, "012345678905");
  await setText(page, "01234567890");
  expect(await drawing(page, "01234567890")).toBe(whole);
});

test("a value that cannot be a barcode says why", async ({ page }) => {
  await addBarcode(page);
  await setText(page, "012345678900");
  await expect(barcode(page, "012345678900")).toContainText("check digit");
  await setText(page, "PO-1234");
  await expect(barcode(page, "PO-1234")).toContainText("11 or 12 digits");
  await page.getByRole("combobox", { name: "Type" }).selectOption("Code 128");
  await expect(barcode(page, "PO-1234").locator("svg")).toBeVisible();
});

test("each row gets its own barcode", async ({ page }) => {
  await openCodes(page, "Cap,012345678905", "Scarf,036000291452", "Bag,");
  await addBarcode(page);
  await spreadsheet(page).getByRole("button", { name: "UPC" }).click();
  await expect(page.getByRole("textbox", { name: "Text" })).toHaveValue(
    "{{UPC}}",
  );
  const first = await drawing(page, "012345678905");
  const next = spreadsheet(page).getByRole("button", { name: "Next row" });
  await next.click();
  expect(await drawing(page, "036000291452")).not.toBe(first);
  // A row with nothing in the column has no barcode, and that is no mistake.
  await next.click();
  await expect(barcode(page, "{{UPC}}").locator("svg")).toHaveCount(0);
  await expect(spreadsheet(page)).not.toContainText("can't be made");
});

test("rows with a bad barcode are pointed out", async ({ page }) => {
  await openCodes(
    page,
    "Cap,012345678905",
    "Hat,12",
    "Bag,036000291452",
    "Tie,x",
  );
  await addBarcode(page);
  await setText(page, "{{UPC}}");
  await expect(spreadsheet(page)).toContainText(
    "2 rows have a barcode that can't be made.",
  );
  const show = spreadsheet(page).getByRole("button", { name: "Show next" });
  await show.click();
  await expect(barcode(page, "12")).toBeVisible();
  await show.click();
  await expect(barcode(page, "x")).toBeVisible();
});

test("a barcode is kept in the file", async ({ page }) => {
  await addBarcode(page);
  const downloading = page.waitForEvent("download");
  await page
    .locator("astro-island")
    .getByRole("button", { name: "Menu" })
    .click();
  await page.getByRole("button", { name: "Download .dotforge" }).click();
  const path = await (await downloading).path();
  await page.reload();
  await page
    .locator('input[type="file"][accept*=".dotforge"]')
    .setInputFiles(path);
  await expect(barcode(page, "012345678905").locator("svg")).toBeVisible();
});
