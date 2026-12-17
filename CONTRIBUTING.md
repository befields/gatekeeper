# Contributing to Gatekeeper

Thanks for helping. Small pull requests are easiest to review: one idea per pull request.

## Good ways to help

- More levels and twists for an hour
- IPv6, a later night
- Translations

## Build and test

Open `gatekeeper.html` in a browser to play. The game's source is in `src/`: `npm ci`, then `npm run build` writes both editions and `npm test` runs the headless tests; see "Tests" in [`docs/development.md`](docs/development.md). `npm run test:sim` checks every level in Node, without a browser.

## Two editions

Edit `src/`, never the built files, then run `npm run build`: it writes `gatekeeper.html` and the general edition, `gatekeeper-open.html`, and commit both. Both editions must keep working: the Red Hat edition shows the official Red Hat logo and Red Hat product names, the general one shows no Red Hat logo and uses community names (see `NAMES` in `src/facts.js`).

## House rules

- One offline file. No network calls, no tracking, no external scripts.
- Every fact is checked against the official documentation. Add the page you checked to the pull request, to the fact's source in `src/facts.js` and to `docs/facts.md`.
- Addresses and names come from the ranges set aside for examples: `10.x` inside the city, `198.51.100.0/24` and `203.0.113.0/24` outside, `.example` names.
- Original art, music, levels and ideas only. No characters, art or levels from other games, and nothing generated from someone else's work.
- Keyboard, touch, light and dark modes, Pause motion and reduced motion must keep working, and every device must be reachable without the 3D view.
- Official logos and fonts are used unaltered.

## Found a bug or a wrong fact?

[Open an issue](https://github.com/befields/gatekeeper-lumen-bay/issues) with the browser, the screen size, the hour and level, and what you expected to happen. For a fact, include the documentation page that says otherwise.

## Licence

By sending a pull request you agree that your contribution is licensed under the Apache License 2.0, the same as the rest of this repository (see `LICENSE`).
