import { expect, type Page, test } from "@playwright/test";
import { writeXlsx } from "hucre";

const TICKETS = `Style No,Color,Size,Note
0042,Navy,S,
0042,Navy,XL,"Fold, then bag"

0043,Red,M,
`;

function panel(page: Page) {
  return page.getByRole("region", { name: "Spreadsheet" });
}

function element(page: Page, text: string) {
  return page.getByRole("button", { name: `Text element: ${text}` });
}

function field(page: Page, name: string) {
  return panel(page).getByRole("button", { name, exact: true });
}

async function openSpreadsheet(page: Page, name: string, contents: Uint8Array) {
  await page.locator('input[type="file"][accept*=".csv"]').setInputFiles({
    name,
    mimeType: "application/octet-stream",
    buffer: Buffer.from(contents),
  });
}

async function openTickets(page: Page) {
  await openSpreadsheet(page, "tickets.csv", Buffer.from(TICKETS));
  await expect(panel(page)).toBeVisible();
}

/** Put text on the label in place of what is there. */
async function setText(page: Page, text: string) {
  await element(page, "Hello Dotforge").click();
  await page.getByRole("textbox", { name: "Text" }).fill(text);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll("astro-island")).every(
      (island) => !island.hasAttribute("ssr"),
    ),
  );
});

test("the label shows each row in turn", async ({ page }) => {
  await openTickets(page);
  await setText(page, "{{Style No}} {{ Size }}");
  await expect(element(page, "0042 S")).toBeVisible();

  const previous = panel(page).getByRole("button", { name: "Previous row" });
  const next = panel(page).getByRole("button", { name: "Next row" });
  await expect(previous).toBeDisabled();
  await next.click();
  await expect(element(page, "0042 XL")).toBeVisible();
  // The blank line is not a row.
  await next.click();
  await expect(element(page, "0043 M")).toBeVisible();
  await expect(next).toBeDisabled();

  const row = panel(page).getByRole("spinbutton", { name: "Row of 3" });
  await expect(row).toHaveValue("3");
});

test("a row can be gone to by its number", async ({ page }) => {
  await openTickets(page);
  await setText(page, "{{Size}}");
  const row = panel(page).getByRole("spinbutton", { name: "Row of 3" });
  await row.fill("2");
  await row.press("Enter");
  await expect(element(page, "XL")).toBeVisible();
});

test("a column is added to the label as a field", async ({ page }) => {
  await openTickets(page);
  await field(page, "Color").click();
  await expect(element(page, "Navy")).toBeVisible();
  // It is selected, so the next one joins it.
  await field(page, "Size").click();
  await expect(element(page, "Navy S")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Text" })).toHaveValue(
    "{{Color}} {{Size}}",
  );
});

test("a field that is blank for a row can still be selected", async ({
  page,
}) => {
  await openTickets(page);
  await setText(page, "{{Note}}");
  await page.getByTestId("artboard-paper").click({ position: { x: 5, y: 5 } });
  await element(page, "{{Note}}").click();
  await expect(page.getByRole("textbox", { name: "Text" })).toHaveValue(
    "{{Note}}",
  );
});

test("a field without a column is pointed out", async ({ page }) => {
  await openTickets(page);
  await setText(page, "{{Size}} {{Price}}");
  await expect(panel(page).getByText("No column for Price")).toBeVisible();
  await expect(element(page, "S {{Price}}")).toBeVisible();
});

test("the file keeps the fields, not the row", async ({ page }) => {
  await openTickets(page);
  await setText(page, "{{Size}}");
  await expect(element(page, "S")).toBeVisible();
  const downloading = page.waitForEvent("download");
  await page
    .locator("astro-island")
    .getByRole("button", { name: "Menu" })
    .click();
  await page.getByRole("button", { name: "Download .dotforge" }).click();
  const path = await (await downloading).path();
  const { readFile } = await import("node:fs/promises");
  expect(JSON.parse(await readFile(path, "utf-8")).elements[0].text).toBe(
    "{{Size}}",
  );
});

test("closing the spreadsheet shows the fields again", async ({ page }) => {
  await openTickets(page);
  await setText(page, "{{Size}}");
  await panel(page).getByRole("button", { name: "Close spreadsheet" }).click();
  await expect(panel(page)).not.toBeVisible();
  await expect(element(page, "{{Size}}")).toBeVisible();
});

test("an Excel file is read as Excel shows it", async ({ page }) => {
  const workbook = await writeXlsx({
    sheets: [
      { name: "Cover", rows: [["Nothing to print"]] },
      {
        name: "Tickets",
        rows: [
          ["Tickets for the week"],
          [],
          ["UPC", "Price", "Ships", "Size", "Size"],
          [
            { value: 12345678905, style: { numFmt: "000000000000" } },
            { value: 80, style: { numFmt: '"$"#,##0.00' } },
            { value: new Date("2026-01-15"), style: { numFmt: "m/d/yyyy" } },
            10,
            "Tall",
          ],
        ],
      },
    ],
  });
  await openSpreadsheet(page, "tickets.xlsx", workbook);
  await panel(page)
    .getByRole("combobox", { name: "Sheet" })
    .selectOption("Tickets");
  const header = panel(page).getByRole("spinbutton", {
    name: "Row with the column names",
  });
  await expect(header).toHaveValue("1");
  await header.fill("3");
  await header.press("Enter");

  await setText(page, "{{UPC}} {{Price}} {{Ships}} {{Size}} {{Size 2}}");
  await expect(
    element(page, "012345678905 $80.00 1/15/2026 10 Tall"),
  ).toBeVisible();
});

test("a CSV that Excel saved in the Windows encoding is read", async ({
  page,
}) => {
  await openSpreadsheet(
    page,
    "names.csv",
    Buffer.from("Name\nZo\u00eb\n", "latin1"),
  );
  await setText(page, "{{Name}}");
  await expect(element(page, "Zo\u00eb")).toBeVisible();
});

test("a file that is not a spreadsheet is refused", async ({ page }) => {
  await openTickets(page);
  for (const [name, contents] of [
    ["photo.xlsx", "\u0000\u0001\u0002"],
    ["empty.csv", "\n\n"],
  ] as const) {
    const dialog = page.waitForEvent("dialog");
    const opening = openSpreadsheet(page, name, Buffer.from(contents));
    const shown = await dialog;
    expect(shown.message()).toContain(`Failed to open ${name}`);
    await shown.accept();
    await opening;
  }
  await expect(panel(page)).toContainText("tickets.csv");
});
