# mexitechie-dice-roller

A browser-based roller for polyhedral dice (d4 to d100). It works offline after
the first visit and can be installed to a phone's home screen.

Built with [Preact](https://preactjs.com/), [Vite](https://vite.dev/) and
[Tailwind CSS](https://tailwindcss.com/).

## Development

Requires the Node.js version in `.node-version` and [pnpm](https://pnpm.io/).

```sh
pnpm install
pnpm dev      # start the dev server
pnpm build    # build to dist/
pnpm preview  # serve the production build
```

The service worker only runs in the production build, so use `pnpm build` and
`pnpm preview` to try offline support.

## How it works

- **Offline support:** `src/sw.js` saves the app's files in the browser. The
  plugin in `vite.config.js` fills in the file list and version on each build.
- **Settings:** button layout choices are saved in the browser's `localStorage`.
- **Deployment:** pushing to `main` builds and deploys the site on Cloudflare
  Workers, using the pnpm version pinned in `package.json`.

[Edit on StackBlitz ⚡️](https://stackblitz.com/edit/dice-roller-xvuw6m)
