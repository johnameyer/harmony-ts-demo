# harmony-ts-demo

A web demo for [harmony-ts](https://github.com/johnameyer/harmony-ts): enter a key and (optionally) roman numerals, a soprano or bass line, and it part-writes a four-voice chorale, renders it and plays it back.

Live at https://johnmeyer.dev/harmony-ts-demo/.

## Development

Requires Node 22.22+ or 24.15+ and [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm start        # dev server at http://localhost:4200/
pnpm build        # production build into dist/
```

The solver runs in a web worker (`src/app/app.worker.ts`) so long searches don't block the page.
