import { expect, type Page, test } from "@playwright/test";

const SAMPLE_TEXT = "Hello Dotforge";

function sampleElement(page: Page) {
  return page.getByRole("button", { name: `Text element: ${SAMPLE_TEXT}` });
}

function paper(page: Page) {
  return page.getByTestId("artboard-paper");
}

function propertiesPanel(page: Page) {
  return page.getByRole("group", { name: "Text properties" });
}

function textTool(page: Page) {
  return page.getByRole("button", { name: "Text", exact: true });
}

function labelInput(page: Page) {
  return page.locator('input[type="file"][accept*=".dotforge"]');
}

async function openFile(page: Page, name: string, contents: unknown) {
  await labelInput(page).setInputFiles({
    name,
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(contents)),
  });
}

function textElement(text: string, x: number, y: number) {
  return { type: "text", text, x, y, fontSize: 5 };
}

function menuItem(page: Page, name: string) {
  return page.getByRole("button", { name });
}

// Astro's dev toolbar, outside the island, has a "Menu" button too.
function menuButton(page: Page) {
  return page.locator("astro-island").getByRole("button", { name: "Menu" });
}

async function openMenu(page: Page) {
  await menuButton(page).click();
  await expect(menuItem(page, "Open…")).toBeVisible();
}

function settings(page: Page) {
  return page.getByRole("dialog", { name: "Settings" });
}

async function openSettings(page: Page) {
  await openMenu(page);
  await menuItem(page, "Settings…").click();
  await expect(settings(page)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  // Astro strips the `ssr` attribute from an island once it hydrates.
  // Interacting with the server-rendered DOM before that loses the events.
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll("astro-island")).every(
      (island) => !island.hasAttribute("ssr"),
    ),
  );
});

test("selecting an element opens the properties panel", async ({ page }) => {
  await sampleElement(page).click();
  await expect(propertiesPanel(page)).toBeVisible();
});

test("clicking empty canvas deselects", async ({ page }) => {
  await sampleElement(page).click();
  await expect(propertiesPanel(page)).toBeVisible();
  await paper(page).click({ position: { x: 5, y: 5 } });
  await expect(propertiesPanel(page)).not.toBeVisible();
});

test("text tool places an element that stays selected", async ({ page }) => {
  await page.getByRole("button", { name: "Text", exact: true }).click();
  await paper(page).click({ position: { x: 150, y: 200 } });

  await expect(
    page.getByRole("button", { name: "Text element: Text" }),
  ).toBeVisible();
  // Regression: the click used to bubble to the canvas and immediately
  // deselect the new element, so the properties panel never opened.
  await expect(propertiesPanel(page)).toBeVisible();
  // The tool switches back to select after placing.
  await expect(
    page.getByRole("button", { name: "Select", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("text tool works on top of an existing element", async ({ page }) => {
  await page.getByRole("button", { name: "Text", exact: true }).click();
  // Regression: clicks landing on an existing element were swallowed.
  await sampleElement(page).click();
  await expect(
    page.getByRole("button", { name: "Text element: Text" }),
  ).toBeVisible();
});

test("editing text updates the artboard", async ({ page }) => {
  await sampleElement(page).click();
  await page.getByRole("textbox", { name: "Text" }).fill("Updated label");
  await expect(
    page.getByRole("button", { name: "Text element: Updated label" }),
  ).toBeVisible();
});

test("editing font size updates the element", async ({ page }) => {
  await sampleElement(page).click();
  await page.getByRole("spinbutton", { name: "Font size" }).fill("6");
  await expect(sampleElement(page)).toHaveAttribute("style", /font-size: 6mm/);
});

test("delete button removes the selected element", async ({ page }) => {
  await sampleElement(page).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(sampleElement(page)).not.toBeVisible();
});

test("delete key removes the selected element", async ({ page }) => {
  await sampleElement(page).click();
  await page.keyboard.press("Delete");
  await expect(sampleElement(page)).not.toBeVisible();
});

test("dragging moves an element", async ({ page }) => {
  const el = sampleElement(page);
  const before = await el.evaluate((node) => node.style.left);
  const box = await el.boundingBox();
  if (!box) throw new Error("element has no bounding box");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    box.x + box.width / 2 + 60,
    box.y + box.height / 2 + 40,
    { steps: 5 },
  );
  await page.mouse.up();
  await expect
    .poll(() => el.evaluate((node) => node.style.left))
    .not.toBe(before);
});

test("right-click neither selects nor drags an element", async ({ page }) => {
  const el = sampleElement(page);
  const before = await el.evaluate((node) => node.style.left);
  const box = await el.boundingBox();
  if (!box) throw new Error("element has no bounding box");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2);
  await page.mouse.up({ button: "right" });
  await expect(propertiesPanel(page)).not.toBeVisible();
  expect(await el.evaluate((node) => node.style.left)).toBe(before);
});

test("dragging past the edge keeps the element inside the paper", async ({
  page,
}) => {
  const el = sampleElement(page);
  const box = await el.boundingBox();
  if (!box) throw new Error("element has no bounding box");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  // Way past the right/bottom edge of the 100x150mm paper.
  await page.mouse.move(box.x + 2000, box.y + 2000, { steps: 5 });
  await page.mouse.up();
  const left = await el.evaluate((node) => Number.parseFloat(node.style.left));
  const top = await el.evaluate((node) => Number.parseFloat(node.style.top));
  expect(left).toBeLessThan(100);
  expect(top).toBeLessThan(150);
});

test("arrow keys nudge a focused element", async ({ page }) => {
  const el = sampleElement(page);
  await el.focus();
  await page.keyboard.press("Enter"); // select via keyboard
  await expect(propertiesPanel(page)).toBeVisible();
  // Sample element starts at x=5mm; one nudge moves it 1mm right.
  await page.keyboard.press("ArrowRight");
  await expect(el).toHaveAttribute("style", /left: 6mm/);
  await page.keyboard.press("Escape");
  await expect(propertiesPanel(page)).not.toBeVisible();
});

test("W/H inputs resize the artboard", async ({ page }) => {
  const width = page.getByRole("spinbutton", { name: "W mm" });
  await width.fill("120");
  await width.blur();
  await expect(paper(page)).toHaveAttribute("style", /width: 120mm/);

  const height = page.getByRole("spinbutton", { name: "H mm" });
  await height.fill("90");
  await height.press("Enter");
  await expect(paper(page)).toHaveAttribute("style", /height: 90mm/);
});

test("typing a page size keeps elements where they are", async ({ page }) => {
  // Regression: every keystroke used to resize the page, so the "1" on the
  // way to "120" squeezed the paper to 1mm and clamped the sample element
  // (at x=5mm) to the left edge for good.
  const width = page.getByRole("spinbutton", { name: "W mm" });
  await width.selectText();
  await width.pressSequentially("120");
  await width.press("Tab");
  await expect(paper(page)).toHaveAttribute("style", /width: 120mm/);
  await expect(sampleElement(page)).toHaveAttribute("style", /left:\s*5mm/);
});

test("values outside the input range are not committed", async ({ page }) => {
  // W takes 1–10000mm; out-of-range values must not resize the artboard,
  // and the field falls back to the current size.
  // (\s* because the untouched SSR style attribute has no space.)
  const width = page.getByRole("spinbutton", { name: "W mm" });
  for (const value of ["0.5", "20000"]) {
    await width.fill(value);
    await width.blur();
    await expect(paper(page)).toHaveAttribute("style", /width:\s*100mm/);
    await expect(width).toHaveValue("100");
  }
});

test("download/upload round-trips the document", async ({ page }) => {
  // Edit first so the round-trip carries a change.
  await sampleElement(page).click();
  await page.getByRole("textbox", { name: "Text" }).fill("Round trip");

  const downloadPromise = page.waitForEvent("download");
  await openMenu(page);
  await menuItem(page, "Download .dotforge").click();
  const download = await downloadPromise;
  const path = await download.path();
  const fs = await import("node:fs/promises");
  const raw = await fs.readFile(path, "utf-8");
  const doc = JSON.parse(raw);
  expect(doc.width).toBe(100);
  expect(doc.height).toBe(150);
  expect(doc.elements).toHaveLength(1);
  expect(doc.elements[0].text).toBe("Round trip");

  // Re-upload the same file and confirm the document loads.
  await labelInput(page).setInputFiles({
    name: "roundtrip.dotforge",
    mimeType: "application/json",
    buffer: Buffer.from(raw),
  });
  await expect(
    page.getByRole("button", { name: "Text element: Round trip" }),
  ).toBeVisible();
});

test("malformed upload shows an error and keeps the editor alive", async ({
  page,
}) => {
  const dialogPromise = page.waitForEvent("dialog");
  await labelInput(page).setInputFiles({
    name: "broken.dotforge",
    mimeType: "application/json",
    buffer: Buffer.from('{"width":10,"height":10,"elements":[null]}'),
  });
  const dialog = await dialogPromise;
  expect(dialog.message()).toContain("Failed to load .dotforge file");
  await dialog.accept();
  // The previous document is still rendered and interactive.
  await sampleElement(page).click();
  await expect(propertiesPanel(page)).toBeVisible();
});

test("theme selection applies and persists across reload", async ({ page }) => {
  await openSettings(page);
  await page.getByTitle("Dark").click();
  await expect(page.locator("html")).toHaveClass(/theme-dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/theme-dark/);
});

test("an unknown stored theme follows the system", async ({ page }) => {
  await page.evaluate(() =>
    localStorage.setItem("dotforge-theme", "definitely-not-a-theme"),
  );
  await page.reload();
  await openSettings(page);
  await expect(page.getByRole("radio", { name: "System" })).toBeChecked();
});

test("the system theme follows light and dark", async ({ page }) => {
  const canvas = () =>
    page
      .locator("html")
      .evaluate((node) => getComputedStyle(node).backgroundColor);
  await page.emulateMedia({ colorScheme: "light" });
  const light = await canvas();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(canvas).not.toBe(light);

  // A chosen theme stays put.
  await openSettings(page);
  await page.getByTitle("Light").click();
  expect(await canvas()).toBe(light);
  // The browser's bar matches the page.
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    "content",
    light,
  );
});

test("text tool shows a placement hint", async ({ page }) => {
  const hint = page.getByText("Click the page to place text");
  await expect(hint).not.toBeVisible();
  await page.getByRole("button", { name: "Text", exact: true }).click();
  await expect(hint).toBeVisible();
  await page.getByRole("button", { name: "Select", exact: true }).click();
  await expect(hint).not.toBeVisible();
});

test("main menu is keyboard operable", async ({ page }) => {
  const trigger = menuButton(page);
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(menuItem(page, "Open…")).toBeFocused();
  await menuItem(page, "Settings…").focus();
  await page.keyboard.press("Enter");
  await expect(menuItem(page, "Open…")).not.toBeVisible();
  await expect(settings(page)).toBeFocused();
  await page.getByRole("radio", { name: "System" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Light" })).toBeChecked();
  await expect(page.locator("html")).toHaveClass(/theme-light/);
  await page.keyboard.press("Escape");
  await expect(settings(page)).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test("keys pressed in the menu leave the selection alone", async ({ page }) => {
  await sampleElement(page).click();
  await expect(propertiesPanel(page)).toBeVisible();
  await openMenu(page);
  // Neither reaches the editor's window shortcuts while the menu has focus.
  await page.keyboard.press("Delete");
  await page.keyboard.press("Escape");
  await expect(menuItem(page, "Open…")).not.toBeVisible();
  await expect(sampleElement(page)).toBeVisible();
  await expect(propertiesPanel(page)).toBeVisible();
});

test("clicking outside the menu closes it", async ({ page }) => {
  await openMenu(page);
  await paper(page).click({ position: { x: 5, y: 5 } });
  await expect(menuItem(page, "Open…")).not.toBeVisible();
});

test("opening a file asks before losing unsaved changes", async ({ page }) => {
  const other = {
    width: 50,
    height: 50,
    elements: [textElement("Other", 5, 5)],
  };
  const edited = page.getByRole("button", { name: "Text element: Unsaved" });
  const opened = page.getByRole("button", { name: "Text element: Other" });
  await sampleElement(page).click();
  await page.getByRole("textbox", { name: "Text" }).fill("Unsaved");

  page.once("dialog", (dialog) => dialog.dismiss());
  await openFile(page, "other.dotforge", other);
  await expect(edited).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await openFile(page, "other.dotforge", other);
  await expect(opened).toBeVisible();
  await expect(edited).not.toBeVisible();
});

test("a downloaded file keeps the name it was opened under", async ({
  page,
}) => {
  await openFile(page, "shipping.dotforge", {
    width: 50,
    height: 50,
    elements: [textElement("Ship", 5, 5)],
  });
  await expect(
    page.getByRole("button", { name: "Text element: Ship" }),
  ).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await openMenu(page);
  await menuItem(page, "Download .dotforge").click();
  expect((await downloadPromise).suggestedFilename()).toBe("shipping.dotforge");
});

test("text outside the page is brought back when a file opens", async ({
  page,
}) => {
  await openFile(page, "lost.dotforge", {
    width: 100,
    height: 100,
    elements: [textElement("Lost", 500, -500)],
  });
  const lost = page.getByRole("button", { name: "Text element: Lost" });
  await lost.click();
  await expect(propertiesPanel(page)).toBeVisible();
});

test("elements that share an id are edited apart", async ({ page }) => {
  await openFile(page, "twins.dotforge", {
    width: 100,
    height: 100,
    elements: [
      { ...textElement("One", 5, 5), id: "same" },
      { ...textElement("Two", 5, 40), id: "same" },
    ],
  });
  await page.getByRole("button", { name: "Text element: One" }).click();
  await page.getByRole("textbox", { name: "Text" }).fill("Changed");
  await expect(
    page.getByRole("button", { name: "Text element: Changed" }),
  ).toHaveCount(1);
  await expect(
    page.getByRole("button", { name: "Text element: Two" }),
  ).toBeVisible();
});

test("Enter places text once the text tool is on", async ({ page }) => {
  await textTool(page).focus();
  await page.keyboard.press("Enter");
  await expect(textTool(page)).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: "Text element: Text" }),
  ).toBeVisible();
});

test("Enter presses a button while the text tool is on", async ({ page }) => {
  await textTool(page).click();
  await menuButton(page).focus();
  await page.keyboard.press("Enter");
  await expect(menuItem(page, "Download .dotforge")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Text element: Text" }),
  ).toHaveCount(0);
});

test("Escape leaves the text tool", async ({ page }) => {
  await textTool(page).click();
  await page.keyboard.press("Escape");
  await expect(textTool(page)).toHaveAttribute("aria-pressed", "false");
});

test("a cancelled drag puts the element back", async ({ page }) => {
  const el = sampleElement(page);
  const before = await el.boundingBox();
  if (!before) throw new Error("element has no bounding box");
  await page.mouse.move(before.x + 10, before.y + 5);
  await page.mouse.down();
  await page.mouse.move(before.x + 70, before.y + 45, { steps: 5 });
  expect(await el.boundingBox()).not.toEqual(before);
  await el.dispatchEvent("pointercancel");
  await expect.poll(() => el.boundingBox()).toEqual(before);
  await page.mouse.up();
  expect(await el.boundingBox()).toEqual(before);
});

test("the editor works when site storage is blocked", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
  });
  await page.reload();
  await expect(async () => {
    await sampleElement(page).click();
    await expect(propertiesPanel(page)).toBeVisible({ timeout: 500 });
  }).toPass();
});
