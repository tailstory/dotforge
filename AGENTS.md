# Dotforge

Rules for every Tailstory repository are at [docs.tailstory.dev/conventions](https://docs.tailstory.dev/conventions/). Setup, tests and deploys are in [CONTRIBUTING.md](CONTRIBUTING.md).

## Checks

```bash
npm ci
npm run lint          # npm run format fixes what it can
npm run type-check
npm test
npm run build
```

## Where things live

- `src/components/DocumentEditor.tsx` holds the open label and every change to it. The components around it draw it and report what was done.
- `src/lib/dotforge.ts` creates, reads and saves labels.
- `src/components/PrintedLabels.tsx` is what the printer gets.
- `src/lib/elementStyle.ts` places elements and fits text to its width.
- `src/lib/barcode.ts` draws barcodes and says when a value cannot be one.
- `src/lib/spreadsheet.ts` reads a CSV or Excel file into rows of text.
- `src/lib/units.ts` turns millimetres into the chosen unit and back.
- `src/lib/theme.ts` and `src/styles/themes.css` are the themes.
- `tests/` drives the editor in a browser.
- `cloudflare.config.ts` is the Worker: its domain, bindings and logging.

## Rules

- **Labels stay in the browser.** The page is prerendered, and nothing a person makes is sent anywhere.
- **The file format belongs to `@dotforge/core`.** A change to what a `.dotforge` file holds, or what counts as a valid one, starts there. The `id` on an element is the editor's own.
- **A file is opened with `openDocument`**, and one it refuses leaves the open label as it was.
- **A spreadsheet is read as it looks.** A price, a date or a leading zero reaches the label the way the spreadsheet shows it.
- **Measurements are millimetres** in the file and in the code. A field for one is a `LengthField`, which shows it in the unit the person chose.
- **Print goes through the browser.** Each label is a page of its own size, and an element is placed by `elementStyle` on screen and on paper alike.
- **A theme is a class in `themes.css`**, and no other file holds a theme's colors. The script in `BaseLayout.astro` sets the saved class before the first paint, as `applyTheme` in `src/lib/theme.ts` does later.
- **What the browser does, the browser does:** the menus are popovers, and the themes and units are radio buttons.
- **A control works from the keyboard** and has a name a screen reader can say.
- **Tests find things the way a person does**, by role and label.
- **This repository is public.** It names no customer or private system.
