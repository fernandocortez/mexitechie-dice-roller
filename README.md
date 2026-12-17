# mexitechie's Dice Roller

A dice roller for tabletop games that runs in the browser, on phones and
desktops. There are no accounts, no tracking and no server: every roll happens on
your device.

**[Open the dice roller](https://mexitechie-dice-roller.aztech.science/)**

## Features

- **Dice:** d4, d6, d8, d10, d12, d20, d30 and d100, in any combination.
- **Rolling:** adding a die rolls it. Tap a die to reroll it, or use "Roll All".
- **Totals:** shows the total, highest and lowest result.
- **Left- or right-handed layout:** choose the side and order of the buttons under
  ⚙. Your choices are remembered on that device.
- **Works offline:** after the first visit, it opens without a connection. Add it
  to your phone's home screen to use it full screen, like an app.
- **Light and dark mode:** follows your device's setting.

Dice on the table aren't saved, so reloading the page clears them.

## Development

Requires [Node.js](https://nodejs.org/) (version in `.node-version`) and
[pnpm](https://pnpm.io/) (version in `package.json`).

```sh
pnpm install
pnpm dev      # start the dev server
pnpm test     # run the tests
pnpm build    # run the tests, then build to dist/
pnpm preview  # serve the production build
```

Offline support only runs in the production build. To try it, use `pnpm build`
and then `pnpm preview`.

For supply-chain safety, pnpm only installs package versions that are at least
three weeks old. This is set in `pnpm-workspace.yaml`.

## How it works

Built with [Preact](https://preactjs.com/), [Vite](https://vite.dev/) and
[Tailwind CSS](https://tailwindcss.com/).

| Path | Purpose |
| --- | --- |
| `src/app.jsx` | The main screen: dice, totals and buttons |
| `src/settings.jsx` | The settings screen |
| `src/lib/generators.js` | Random rolls, using the browser's `crypto` API |
| `src/lib/Die.js` | A single die: its sides and result |
| `src/lib/options.js` | Saves settings in the browser's `localStorage` |
| `src/sw.js` | Service worker that saves the app's files for offline use |
| `vite.config.js` | Build setup; adds the file list and version to `sw.js` |
| `public/` | Icons and the web manifest for home screen installs |
| `test/` | Tests, using Node's built-in test runner |

When online, the app always loads the latest version. It uses the saved copy when
offline, when the server has an error, or when the page takes over three seconds
to load.

## Deployment

The site is hosted on [Cloudflare Workers](https://workers.cloudflare.com/) and
configured in `wrangler.jsonc`. Every push to `main` builds and deploys it. The
tests are part of the build, so a failing test stops the deploy.

## Possible future features

Ideas only; none of these are planned.

- **Keep dice after a refresh:** save the dice on the table in `localStorage`,
  like the settings, so a reload doesn't clear them.
- **Undo for "Clear":** briefly offer to bring the dice back after clearing them,
  in case of a mis-tap.
- **Roll history:** list recent rolls with their dice and totals.

## License

[MIT](LICENSE)
