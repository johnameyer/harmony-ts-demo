# harmony-ts-demo

A web demo for [harmony-ts](https://github.com/johnameyer/harmony-ts): enter a key and (optionally) roman numerals, a soprano or bass line, and it part-writes a four-voice chorale, renders it and plays it back.

Live at https://johnmeyer.dev/harmony-ts-demo/.

## Development

Requires Node 22.22+ or 24.15+ and [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm start        # dev server at http://localhost:4200/
pnpm build        # production build into dist/
pnpm lint         # lint and check formatting (pnpm format fixes it)
pnpm test         # unit tests (Vitest)
pnpm e2e          # end-to-end tests (Playwright) in Chromium, Firefox and WebKit
```

Before the first `pnpm e2e`, install the browsers with `pnpm exec playwright install` (add `--with-deps` to also install the system libraries they need, which requires sudo). The e2e tests start their own dev server on port 4201, so they can run alongside `pnpm start`.

The solver runs in a web worker (`src/app/app.worker.ts`) so long searches don't block the page.
