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
- `src/lib/theme.ts` and `src/styles/themes.css` are the themes.
- `tests/` drives the editor in a browser.
- `cloudflare.config.ts` is the Worker: its domain, bindings and logging.

## Rules

- **Labels stay in the browser.** The page is prerendered, and nothing a person makes is sent anywhere.
- **The file format belongs to `@dotforge/core`.** A change to what a `.dotforge` file holds starts there. The `id` on an element is the editor's own.
- **An uploaded file goes through `parseDocument`**, and one it refuses leaves the open label as it was.
- **Measurements are millimetres.**
- **The script in `BaseLayout.astro` sets the theme before the first paint**, so it repeats `applyResolvedTheme` from `src/lib/theme.ts`. Change both together. The colors in `theme.ts` match each theme's `--bg` in `themes.css`.
- **A control works from the keyboard** and has a name a screen reader can say.
- **Tests find things the way a person does**, by role and label.
- **This repository is public.** It names no customer or private system.
