import { expect, type Page, test } from "@playwright/test";

function element(page: Page, text = "Hello Dotforge") {
  return page.getByRole("button", { name: `Text element: ${text}` });
}

function fontSize(page: Page, text?: string) {
  return element(page, text).evaluate((node) =>
    Number.parseFloat((node as HTMLElement).style.fontSize),
  );
}

/** How far the text itself is from each side of its element, in pixels. */
function gaps(page: Page, text?: string) {
  return element(page, text).evaluate((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    const inner = range.getBoundingClientRect();
    const outer = node.getBoundingClientRect();
    return {
      left: inner.left - outer.left,
      right: outer.right - inner.right,
    };
  });
}

function fit(page: Page) {
  return page.getByRole("checkbox", { name: "Fit to a width" });
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll("astro-island")).every(
      (island) => !island.hasAttribute("ssr"),
    ),
  );
  await element(page).click();
});

test("text can be bold", async ({ page }) => {
  await page.getByRole("checkbox", { name: "Bold" }).check();
  await expect(element(page)).toHaveCSS("font-weight", "700");
});

test("text that is too long for its width gets smaller", async ({ page }) => {
  await fit(page).check();
  await page.getByRole("spinbutton", { name: "Width" }).fill("40");
  // Room enough, so the size stays as it was set.
  expect(await fontSize(page)).toBe(3);

  const long = "A description that goes on for much longer than the label";
  await page.getByRole("textbox", { name: "Text" }).fill(long);
  expect(await fontSize(page, long)).toBeLessThan(3);
  const { left, right } = await gaps(page, long);
  expect(left).toBeGreaterThanOrEqual(0);
  expect(right).toBeGreaterThanOrEqual(0);
  // It takes all the room there is.
  expect(right).toBeLessThan(5);
  await expect(page.getByRole("spinbutton", { name: "Font size" })).toHaveValue(
    "3",
  );

  await fit(page).uncheck();
  expect(await fontSize(page, long)).toBe(3);
});

test("text is centered on the label", async ({ page }) => {
  await fit(page).check();
  // The element starts 5mm in, so it ends 5mm before the other side.
  await expect(page.getByRole("spinbutton", { name: "Width" })).toHaveValue(
    "90",
  );
  await page.getByRole("button", { name: "Align center" }).click();
  const centered = await gaps(page);
  expect(Math.abs(centered.left - centered.right)).toBeLessThan(1);

  await page.getByRole("button", { name: "Align right" }).click();
  const right = await gaps(page);
  expect(right.right).toBeLessThan(right.left);
});

test("text is printed as it is on screen", async ({ page }) => {
  await page.getByRole("checkbox", { name: "Bold" }).check();
  await fit(page).check();
  await page.getByRole("spinbutton", { name: "Width" }).fill("10");
  await page.getByRole("button", { name: "Align center" }).click();
  const styleOf = (selector: string) =>
    page.locator(selector).evaluate((node) => {
      const { fontSize, fontWeight, textAlign, width } = (node as HTMLElement)
        .style;
      return { fontSize, fontWeight, textAlign, width };
    });
  const shown = await styleOf(".df-paper .df-element");
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  expect(await styleOf(".df-print-page .df-element")).toEqual(shown);
});
