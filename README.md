# mexitechie-dice-roller

A browser-based roller for polyhedral dice (d4 to d100). It works offline after
the first visit and can be installed to a phone's home screen.

**[Open the dice roller](https://mexitechie-dice-roller.aztech.science/)**

Built with [Preact](https://preactjs.com/), [Vite](https://vite.dev/) and
[Tailwind CSS](https://tailwindcss.com/).

## Development

Requires the Node.js version in `.node-version` and [pnpm](https://pnpm.io/).

```sh
pnpm install
pnpm dev      # start the dev server
pnpm test     # run the tests
pnpm build    # run the tests, then build to dist/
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

- **Tests:** `test/` uses Node's built-in test runner. They run as part of
  `pnpm build`, so a failing test stops the Cloudflare deploy.

## Possible future features

Ideas only; none of these are planned.

- **Keep dice after a refresh:** save the dice on the table in `localStorage`,
  like the settings, so a reload doesn't clear them.
- **Undo for "Clear":** briefly offer to bring the dice back after clearing them,
  in case of a mis-tap.
- **Roll history:** list recent rolls with their dice and totals.

## License

[MIT](LICENSE)

[Edit on StackBlitz ⚡️](https://stackblitz.com/edit/dice-roller-xvuw6m)
