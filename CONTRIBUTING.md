# Contributing to Dotforge

Rules for every Tailstory repository are at [docs.tailstory.dev/conventions](https://docs.tailstory.dev/conventions/). The checks to run before a pull request, and the rules of this repository, are in [AGENTS.md](AGENTS.md).

## Set up

Dotforge needs the Node version in `.nvmrc`.

```bash
npm ci
npm run dev
```

The editor opens at `http://localhost:4321`.

## Tests

The tests drive the editor in Chromium, Firefox and WebKit. Playwright starts the dev server itself, or uses the one already running.

```bash
npx playwright install      # once, and after a Playwright update
npm test
npm test -- --project=chromium
npm run test:ui             # pick tests and watch them run
```

On GitHub the same tests run against the production build. When one fails there, the run's `playwright-report` artifact shows what happened.

## Pull requests

- The title is a [Conventional Commit](https://www.conventionalcommits.org/), such as `feat: add barcodes`. Pull requests are squash-merged, so it becomes the commit.
- A change in what the editor does comes with a test.
- Look at a visual change in each theme.

## Deploys

Cloudflare builds every branch and gives its pull request a preview. A merge to `main` goes live at [dotforge.tailstory.dev](https://dotforge.tailstory.dev/). The commit in the page's bottom corner says which build you are looking at.
