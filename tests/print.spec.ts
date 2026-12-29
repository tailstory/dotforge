import { expect, type Page, test } from "@playwright/test";

const TICKETS = `Size,Qty
S,2
M,
L,"1,0"
XL,x
`;

async function setLabel(page: Page, contents: unknown) {
  await page.locator('input[type="file"][accept*=".dotforge"]').setInputFiles({
    name: "ticket.dotforge",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(contents)),
  });
}

async function openTickets(page: Page) {
  await page.locator('input[type="file"][accept*=".csv"]').setInputFiles({
    name: "tickets.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(TICKETS),
  });
}

function printButton(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

/** The text of each page the browser would print. */
async function printedPages(page: Page) {
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  const pages = await page.locator(".df-print-page").allTextContents();
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  await expect(page.locator(".df-print-page")).toHaveCount(0);
  return pages;
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll("astro-island")).every(
      (island) => !island.hasAttribute("ssr"),
    ),
  );
  await setLabel(page, {
    width: 50.8,
    height: 38.1,
    elements: [
      { type: "text", x: 5, y: 5, text: "Size {{Size}}", fontSize: 5 },
    ],
  });
  await expect(page.getByTestId("artboard-paper")).toContainText("Size");
});

test("a label prints by itself", async ({ page }) => {
  expect(await printedPages(page)).toEqual(["Size {{Size}}"]);
});

test("a spreadsheet prints one label per row", async ({ page }) => {
  await openTickets(page);
  await expect(printButton(page, "Print 4 labels")).toBeVisible();
  expect(await printedPages(page)).toEqual([
    "Size S",
    "Size M",
    "Size L",
    "Size XL",
  ]);
});

test("a column says how many of each to print", async ({ page }) => {
  await openTickets(page);
  await page.getByRole("combobox", { name: "Copies" }).selectOption("Qty");
  await expect(printButton(page, "Print 12 labels")).toBeVisible();
  // No number means no labels.
  expect(await printedPages(page)).toEqual([
    ...Array(2).fill("Size S"),
    ...Array(10).fill("Size L"),
  ]);

  await page.getByRole("combobox", { name: "Copies" }).selectOption("Size");
  await expect(printButton(page, "Print 0 labels")).toBeDisabled();
});

test("the print buttons open the browser's print window", async ({ page }) => {
  await page.evaluate(() => {
    window.print = () => document.body.append("Printing");
  });
  await openTickets(page);
  await printButton(page, "Print 4 labels").click();
  await page
    .locator("astro-island")
    .getByRole("button", { name: "Menu" })
    .click();
  await printButton(page, "Print…").click();
  await expect(page.locator("body")).toContainText("PrintingPrinting");
});

test("each label is a page of its own size", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium can save a PDF.");
  await openTickets(page);
  await expect(printButton(page, "Print 4 labels")).toBeVisible();
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString("latin1");
  const sizes = Array.from(
    pdf.matchAll(/\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/g),
    ([, width, height]) => [Number(width) / 72, Number(height) / 72],
  );
  expect(sizes).toHaveLength(4);
  for (const [width, height] of sizes) {
    expect(width).toBeCloseTo(2, 1);
    expect(height).toBeCloseTo(1.5, 1);
  }
});
