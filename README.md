# Gatekeeper

A Red Hat arcade game about the container supply chain. You guard the gate to a mission's OpenShift cluster. Container images roll in as crates at the dock, rail cars in the yard, parts in the foundry and supplies at an air-gapped outpost, and then run as pods on the night shift. At the scanner you decide whether to **let each one through**, **send it back to be fixed**, or **block** it.

One HTML file, fully offline: open `gatekeeper.html` in Chrome, Firefox, Edge or Safari. No install, no network, no account.

![Gatekeeper icon](icon/gatekeeper-512.png)

## How to play

| Move | Keys | Touch | When |
| --- | --- | --- | --- |
| Allow → | → or D | Allow button, swipe right | The image is clean: ship it to the city |
| ↓ Rebuild / ↓ Fix | ↓ | Middle button, swipe down | Fixable. At the dock: a critical CVE (CVSS 9.0+) goes back to be rebuilt. In the rail yard: a `:latest` tag or a secret in an environment variable goes back to have its manifest fixed. In the foundry: no SBOM goes back to be rebuilt in the pipeline. At the outpost (**↓ Next trip**): an image that isn't mirrored, or a fixable CVE, rides the next supply trip, and you only get a few. On the night shift (**↓ Kill pod**): a pod running netcat, a crypto miner, a shell started by Java or the package manager is shut down and a healthy copy replaces it |
| ← Block | ← or A | Block button, swipe left | Unsigned, from a lookalike registry, runs as root, privileged, from an unknown builder, a critical CVE with no fix yet, or a request to exec into a pod (Block denies it). At the outpost with no trips left, anything that still needs a trip is held with Block. Blocking wins if a crate breaks two rules |
| Slow time | ↑ | Slow button | Once per level (more with an upgrade) |

- **Esc** (or ☰, or a gamepad's Start): pause menu, or quit from any screen.
- **L** light or dark, **M** pause motion, **O** sound effects, **Shift+O** music. **Sound** on the title and in the pause menu has a volume slider each for music and effects.
- Tab stays inside whatever card is open, so keyboard and screen-reader users never land behind it.
- A gamepad's d-pad works too.

### Worlds

**Start** opens the world map. Each world is one stop on an image's way to the cluster, with its own scene, cargo, music and rules: three levels and a boss (*Inspection Day*: every rule so far, faster, with more crates that break two rules). Clearing a world unlocks the next one. The map shows your best stars for every level and your best score for every world.

| World | Scene and cargo | Levels | New rules |
| --- | --- | --- | --- |
| 1. The Dock (build gate) | Harbor at night, crates, containers and drums; the robot wears a hard hat | *Signed or not?*, *Patch, don't panic*, *Trust the source*, boss | Unsigned (Block), critical CVE (Rebuild), lookalike registry (Block) |
| 2. The Rail Yard (deploy gate) | Freight yard under floodlights, boxcars, tank cars and hoppers; each car's badges are its **manifest** on a clipboard, and the robot wears a rail cap | *Least privilege*, *Pin it down*, *Keep secrets secret*, boss | Runs as root (Block), privileged (Block), `:latest` tag (Fix), secret in an environment variable (Fix); the boss mixes in unsigned images |
| 3. The Foundry (provenance) | Foundry at night with smokestacks and a furnace glow, parts boxes, canisters and ingots whose barcode label is their SBOM; badges are a work order tag, and the robot wears welding goggles | *Who built this?*, *What's inside?*, *No fix yet*, boss | Unknown builder (Block), no SBOM (Rebuild), critical CVE with a fix (Rebuild) or with no fix yet (Block); the boss mixes in lookalike registries |
| 4. The Outpost (edge and air gap) | A snowy edge site with an aurora at night, a radar dome and a landing pad; rugged cases, strapped pallets and air-drop pods; a supply drone carries images across the gap, and the robot wears a knit hat | *Across the gap*, *Patch on the far side*, *Small site, big blast radius*, boss | Not mirrored (Next trip), critical CVE (Next trip), privileged (Block); each level has a **trip budget** (3 to 5): when it runs out, hold what still needs a trip with Block, and every unused trip is a 100-point bonus; the boss mixes in runs as root |
| 5. Night Shift (runtime) | The city at night (dusk in light mode) with searchlights and neon; pods ride a skyway as capsule cars and the robot wears a headlamp; the readout shows what each pod is running | *Watch what runs*, *Hands off the pods*, *Signs of a break-in*, boss (*Inspection Night*) | Netcat running, crypto miner, Java started a shell, package manager ran (Kill pod), exec into pod (Block: deny the request) |

The first crate of each new rule is a coached practice crate. Between levels you pick one of three upgrades. Let a risky crate through and you lose a shield. Lose all three and the city is breached.

### Leaderboard

Scores are saved on the device (the top 10 for each world, in the browser's local storage), each with a name or nickname. The leaderboard has a tab for each world. **Export scores** saves them as JSON, so they can be uploaded to an online board later. Nothing is sent anywhere.

## Booth mode

For a conference screen that runs all day with nobody looking after it. Open the game with `?booth` at the end of its address (`gatekeeper.html?booth`), or turn it on in the staff menu. It stays on for that browser until it's turned off (`?booth=off` or the staff menu).

- **Attract screen:** "Tap or press any key to play", swapping with today's top 10 every 12 seconds while the demo crates roll behind it.
- **Resets itself:** after 45 seconds with no input on any screen, a "Still there?" countdown appears; after 10 more seconds it goes back to the attract screen.
- **Short and coached:** a fixed mix of four short levels with no map: World 1's *Signed or not?* (5 crates) and *Patch, don't panic* (6), the rail yard's *Least privilege* (6 cars) and the foundry's *Who built this?* (6), about three minutes. Every player gets the practice crates, because every visitor is new.
- **Today's board:** names go on a board for today only. The on-screen keyboard works without a physical keyboard, and the name box never shows the previous player's name. Booth scores are kept apart from the home leaderboard.
- **Locked down:** visitors can't change the theme, sound, music or motion (L, M, O and those buttons are off). The fact cards name their doc page instead of linking to it, so nobody browses the web on the booth screen, and each one shows a **QR code** so visitors can open the page on their own phone. The codes are made in the game itself (no network), and the tests check every one against `qrencode`.
- **Booth sized:** bigger buttons and text, and quieter music, off by default.
- **Staff menu:** press **Ctrl+Alt+S**, or hold the top-left corner (the Red Hat logo) for 3 seconds. From there staff can switch booth mode, music, sound effects, theme and Pause motion, and set the volume; unlock every world (handy for a demo on a fresh device); export today's scores or every booth score as JSON; clear today's board (two presses); and set an optional 4-digit **staff PIN**. With a PIN set, the staff menu asks for it first (on-screen keypad or number keys); three wrong tries lock the keypad for a minute. The PIN is a deterrent for curious visitors, not real security: it's a salted hash in the browser's local storage, and clearing the browser's data for the game removes it.

For a booth, run it full screen with no browser frame:

```bash
google-chrome --kiosk --app="file://$HOME/Games/Gatekeeper/gatekeeper.html?booth"
```

On Linux, `tools/install-linux.sh` adds a **Gatekeeper Booth** launcher entry that does exactly that. Leave kiosk mode with Alt+F4.

## Install on Linux (app launcher)

```bash
tools/install-linux.sh
```

This copies the game to `~/Games/Gatekeeper`, installs the icon, and adds two launcher entries: **Gatekeeper**, which opens in its own Chrome app window, and **Gatekeeper Booth**, which opens booth mode full screen in kiosk mode.

## Tests

The tests drive the game in headless Chrome, one group per process, two groups at a time (`GK_JOBS=3` for more), so no single run takes more than a few minutes.

| Group | File | What it checks |
| --- | --- | --- |
| `play` | `tests/play-test.cjs play` | The world map and its lock, a perfect run through worlds 1 to 3 (stars saved, each next world unlocked, the Fix button in the rail yard, the no-fix rule in the foundry), the coached crates, name entry and the per-world leaderboard, every way to quit, a losing run, the sound toggles |
| `sizes-dark`, `sizes-light` | `tests/play-test.cjs shots dark` (or `light`) | Every screen size from 390×844 to 2560×1440: title, map, the dock and the busiest level of every other world, with nothing spilling off the screen and a scanner panel that never grows mid-level |
| `worlds` | `tests/worlds-test.cjs` | Worlds 4 and 5: unlocking, the trip budget (refused with no trips, one trip per send, the bonus), the outpost and night buttons, a perfect run through both, the runtime rules, the results facts |
| `booth` | `tests/booth-test.cjs` | Booth mode as a visitor and as staff: the attract screen, any key to play, the four-level mix, the on-screen keyboard, today's board, QR codes on the fact cards, the idle reset, the locked controls and the staff menu |
| `settings` | `tests/settings-test.cjs` | The Sound card and its volumes, Tab staying inside an open card, and the staff PIN (set, confirm, wrong tries, lockout, re-lock) |
| `qr` | `tests/qr-test.cjs` | The QR encoder matches `qrencode` module for module for every doc link and for every size from version 1 to 10 |

```bash
npm ci
npm test               # every group
npm run test:worlds    # one group (also test:play, test:sizes, test:booth, test:settings, test:qr)
node tests/run-all.cjs booth qr   # any groups by name
```

They need Node.js 22+, Google Chrome at `/usr/bin/google-chrome` (set `CHROME_PATH` for another location) and, for the `qr` group, `qrencode` (Fedora: `dnf install qrencode`). `GK_FILE=/path/to/gatekeeper.html` tests another copy of the game. Screenshots go to `shots/`, which git ignores.

## Two editions

- `gatekeeper.html` is the Red Hat edition, with the official Red Hat and product logos.
- `gatekeeper-open.html` is the general edition: the same game and facts, with no logos. Characters keep their red hats.
- Edit only `gatekeeper.html`, then run `npm run brand` to rebuild the general edition. Tests take `GK_FILE=gatekeeper-open.html` to run against it.

## What's in the repo

| Path | What |
| --- | --- |
| `gatekeeper.html` | The whole game: pixel scene on a canvas, UI, original chiptune music (WebAudio), embedded fonts and logos |
| `gatekeeper-open.html` | The general edition: the same game without the Red Hat and product logos. Built from `gatekeeper.html` by `tools/brand.cjs`; don't edit it by hand |
| `tools/brand.cjs` | Writes `gatekeeper-open.html` (`npm run brand`); `npm run brand:check` says if it is out of date |
| `icon/` | The app icon (`gatekeeper.svg`, a 512 px PNG) and `make-icon.py`, which draws it |
| `tests/` | The headless tests (see Tests) and `run-all.cjs`, which runs them in parallel |
| `tools/install-linux.sh` | Launcher install for Linux |
| `docs/facts.md` | Every fact the game states, with the page it was checked against |
| `docs/security.md` | Security notes |
| `NOTICE.md`, `licenses/` | Red Hat fonts and logos: where they come from and their terms |

## Standards it keeps

It keeps these standards:
- one offline file;
- dark by default, a true light mode;
- Pause motion and `prefers-reduced-motion` respected;
- nothing flashes more than three times a second;
- touch targets of at least 44 px;
- responsive from phone to ultrawide;
- official Red Hat brand assets, unchanged;
- every claim checked against the official docs.

## Licence

Apache License 2.0 for the code and original content (see `LICENSE`); the exceptions are listed in `NOTICE.md`. To help, see `CONTRIBUTING.md`.
