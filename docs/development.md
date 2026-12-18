# Developing Gatekeeper: Lumen Bay

How the game is built, tested and laid out. To play, open `gatekeeper.html`; the [README](../README.md) has the short version.

## Build

After editing anything in `src/`:

```bash
npm ci
npm run build          # writes gatekeeper.html, then gatekeeper-open.html
```

The build bundles `src/` and three.js with rolldown into one script, inlines it with the fonts and the logo into `src/index.html`, refuses to write a file that contains a network call, and then makes the general edition with `tools/brand.cjs`. `npm run brand:check` says if `gatekeeper-open.html` is out of date.

## Install on Linux (app launcher)

```bash
tools/install-linux.sh
```

This copies the game to `~/Games/Gatekeeper`, installs the icon, and adds two launcher entries: **Gatekeeper**, which opens in its own Chrome app window, and **Gatekeeper Booth**, which opens booth mode full screen in kiosk mode.

## Tests

The tests drive the built game in headless Chrome, one group per process, two groups at a time (`GK_JOBS=4` for more).

| Group | File | What it checks |
| --- | --- | --- |
| `play` | `tests/play-test.cjs play` | The 3D view starts; the title and hour 1 say what you'll learn; a new player's first level through the real controls (pick, cable menu, R to run), stars, the case review, the next level and Continue; then every one of the 24 levels solved through the game |
| `sizes-dark`, `sizes-light` | `tests/play-test.cjs shots dark` (or `light`) | Every screen at phone, tablet, laptop and desktop sizes, with nothing spilling off the screen and stacked panels never overlapping; then a walk through every card and all 24 levels in Apprentice and Engineer modes, opening every device and cable, running traffic and finishing each level: every text and every dropdown option meets WCAG AA contrast against what's behind it, nothing sticks out of a panel, and every device in a level has its own MAC address |
| `worlds` | `tests/worlds-test.cjs` | The simulator's own tests (`tests/sim-test.cjs`: every level fails as built, passes when solved, and teaches its lesson), then each hour's intro and levels in the browser and the city map lighting districts |
| `booth` | `tests/booth-test.cjs` | Booth mode: `?booth`, the attract screen, a booth run, the idle countdown and reset, the teaching end screen with QR codes and no links out, the on-screen keyboard, today's board, the staff menu, the PIN (salted hash, lockout), the corner hold, `?booth=off`. Attract mode: `?demo=1` plays real levels (cables run, tickets delivered, the review answered), its label shows (and hides with `&label=0`) with AA contrast in dark and light, a key, a click or a gamepad button goes back to the title without starting a game, storage is byte-identical after a demo, it starts after 20 s idle (the `GK.idle` test hook), in booth mode too, but never with Pause motion or `prefers-reduced-motion`, and `?demo=1` still plays with reduced motion |
| `settings` | `tests/settings-test.cjs` | Theme, motion, sound and music keys and buttons, remembered after a reload; 44 px HUD buttons; reduced motion respected; Esc and the pause menu; Tab staying in dialogs; keyboard-only play; Engineer mode typing values and the nmcli preview; the sound card; a gamepad |
| `cases` | `tests/case-test.cjs` | The case review: shuffled options, a wrong answer explained, Static for a wrong answer, the missed question coming back, and the end screen listing it with the answer |
| `learning` | `tests/learning-test.cjs` | The learning standard: objectives on the title, on every hour card and in the README; why cards held for over 5 s, saying what broke, where to look and the fact with its source; a bot that guesses loses; blocking all https loses the finale; every end screen teaches; How to play in the pause menu; every fact has a source; no network requests |
| `qr` | `tests/qr-test.cjs` | The QR encoder matches `qrencode` module for module for every doc link in the game |

```bash
npm ci
npm run build
npm test               # every group
npm run test:sim       # the simulator alone, in Node (no browser)
npm run test:worlds    # one group (also test:play, test:sizes, test:booth, test:settings, test:qr, test:cases, test:learning)
node tests/run-all.cjs booth qr   # any groups by name
```

They need Node.js 22+, Google Chrome at `/usr/bin/google-chrome` (set `CHROME_PATH` for another location) and, for the `qr` group, `qrencode` (Fedora: `dnf install qrencode`). The 3D view runs in headless Chrome with its software renderer. `GK_FILE=/path/to/gatekeeper-open.html` tests another copy of the game.

CI runs every test group on both editions on every pull request and every push to main, rebuilds the general edition and checks the committed `gatekeeper-open.html` matches, and runs the security scans (CodeQL, dependency review and a gitleaks secret scan; an OWASP ZAP baseline scan runs on pushes to main and weekly). See [`SECURITY.md`](../SECURITY.md) to report a problem.

## README screenshots

`node tools/readme-shots.cjs [out-dir]` captures the four README screenshots (title, gameplay, a why card, the end screen) from the built Red Hat edition at 1280 × 800 in dark mode, as PNG files in `shots/` by default. Convert each one with `magick shots/<name>.png -resize 1280x -strip -quality 82 docs/screenshots/<name>.webp`.

## How it's made

The game is written as ES modules in `src/` and built into one HTML file. The 3D city is drawn with [three.js](https://threejs.org/) (bundled into the file, MIT licence), with bloom, shadows and a day-to-night palette that follows light and dark mode. The network is a small simulator written for the game: links, switches that learn MAC addresses, VLANs, loops, IP addressing, DHCP, routing with TTL, ports, DNS and TLS checks, Ansible playbook runs, OpenShift Routes and NetworkPolicies, and firewalld zones with rich rules. The music and sound effects are synthesised with WebAudio. There are no network calls: the fonts and the logo are embedded as `data:` URLs, and the page's Content Security Policy blocks connections. Development tools: `rolldown` (the bundler), `three` and `puppeteer-core` (the tests). Security notes are in [`docs/security.md`](security.md).

## What's in the repo

| Path | What |
| --- | --- |
| `gatekeeper.html` | The built game, Red Hat edition |
| `gatekeeper-open.html` | The built game, general edition (no Red Hat logo, community names) |
| `src/index.html` | The page: layout, styles for dark and light, the HUD and panels |
| `src/sim.js` | The network simulator (no browser code; the Node tests use it directly) |
| `src/levels.js` | The eight hours, 24 levels with their solutions and twists, and the case review questions |
| `src/actions.js`, `src/modes.js` | What the player can do to a network; the playbook, OpenShift, firewall and live-finale modes |
| `src/scene.js` | The 3D city, districts, racks, cluster and Gate (three.js) |
| `src/game.js` | Every screen, the level loop, booth mode, the leaderboard and input |
| `src/facts.js` | The Field guide: every fact with its source, and the product names for each edition |
| `src/audio.js`, `src/store.js`, `src/qr.js` | Music and sound, saved progress, the QR encoder |
| `src/assets/` | The embedded Red Hat fonts and the official Red Hat logo |
| `tools/build.mjs` | Builds `gatekeeper.html` (`npm run build`) |
| `tools/brand.cjs` | Writes `gatekeeper-open.html` from it |
| `tools/install-linux.sh` | Launcher install for Linux |
| `tools/readme-shots.cjs` | Captures the README screenshots |
| `icon/` | The app icon and `make-icon.py`, which draws it |
| `tests/` | The tests (see Tests) and `run-all.cjs`, which runs them in parallel |
| `.github/`, `.zap/` | The CI and security workflows, Dependabot settings and the OWASP ZAP rules |
| `SECURITY.md` | How to report a security problem |
| `docs/facts.md` | Every fact the game states, with the page it was checked against |
| `docs/playing.md` | The full rules, the leaderboard and booth mode |
| `docs/development.md` | This page |
| `docs/security.md` | Security notes |
| `docs/screenshots/` | The screenshots in the README |
| `NOTICE.md`, `licenses/` | Red Hat fonts and logo, and three.js: where they come from and their terms |

## Standards it keeps

- one offline file, no network calls;
- dark by default, a true light mode;
- Pause motion and `prefers-reduced-motion` respected;
- nothing flashes more than three times a second;
- touch targets of at least 44 px;
- keyboard, touch and gamepad;
- responsive from phone to ultrawide;
- official Red Hat brand assets, unchanged, and only in the Red Hat edition;
- made-up places, people and addresses (documentation address ranges and `.example` names);
- every claim checked against the official docs.
