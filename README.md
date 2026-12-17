<div align="center">

<img src="docs/screenshots/dock.webp" alt="Gatekeeper at the dock: a pixel-art robot in a hard hat stands at the scanner on a rainy harbour at night while container crates roll past, and a coach line says the unsigned crate must be blocked" width="720">

# Gatekeeper

**Guard the admission gate to the cluster. Read each pod spec, then let it run, fix the one wrong line, or block it.**

[![Play in your browser](https://img.shields.io/badge/play-in_your_browser-ee0000)](https://befields.github.io/arcade-remix/#play=gatekeeper)
[![Licence: Apache-2.0](https://img.shields.io/badge/licence-Apache--2.0-blue)](LICENSE)
[![One HTML file](https://img.shields.io/badge/one-HTML_file-555)](gatekeeper.html)
[![Works offline](https://img.shields.io/badge/works-offline-2e7d32)](#-run-it-build-it-test-it)
[![CI](https://github.com/befields/gatekeeper/actions/workflows/ci.yml/badge.svg)](https://github.com/befields/gatekeeper/actions/workflows/ci.yml)
[![CodeQL](https://github.com/befields/gatekeeper/actions/workflows/codeql.yml/badge.svg)](https://github.com/befields/gatekeeper/actions/workflows/codeql.yml)
[![Security](https://github.com/befields/gatekeeper/actions/workflows/security.yml/badge.svg)](https://github.com/befields/gatekeeper/actions/workflows/security.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/befields/gatekeeper/badge)](https://scorecard.dev/viewer/?uri=github.com/befields/gatekeeper)

### [▶ Play now](https://befields.github.io/arcade-remix/#play=gatekeeper)

</div>

## What it is

A Red Hat arcade game about pod security. You guard the admission gate to a mission's OpenShift cluster. Every crate, rail car, parts box or supply case on the belt carries a pod spec: the settings a team wants its app to run with. At the scanner you read the spec and decide whether to **let it run**, **open it and fix the one wrong line**, or **block** it. On the night shift the pods are already running, and you watch what they do.

One HTML file, fully offline: open `gatekeeper.html` in Chrome, Firefox, Edge or Safari. No install, no network, no account. A run takes 3 to 10 minutes, for one player, with keyboard, touch or a gamepad.

## What you'll learn

After a run you can read a pod spec and say whether it may run, and why. The game shows these objectives on the title screen and on every level card:

| World | You'll learn to… |
| --- | --- |
| 1. The Dock | spot a container that runs as root, and set an ordinary user · say what runAsNonRoot: true does · explain why allowPrivilegeEscalation must be false |
| 2. The Rail Yard | explain why privileged mode hands a container nearly the whole node · swap a hostPath volume for the app's own emptyDir · tell an app that forgot a line from a node tool that doesn't belong |
| 3. The Foundry | write capabilities: drop: [ALL], then add back only what's needed · tell a risky capability like SYS_ADMIN from NET_BIND_SERVICE · set seccompProfile to RuntimeDefault |
| 4. The Outpost | pin an image to an exact version instead of :latest · move a password out of the pod spec into a Secret · check a registry name letter by letter |
| 5. Night Shift | recognise processes that should never run in a container · choose between killing a pod and denying a request · say what runtime enforcement does |

The rules come from the Kubernetes Pod Security Standards (Baseline and Restricted) and OpenShift's default `restricted-v2` security context constraint. The hard part is judgment: `privileged: true` on a web app is a mistake you fix, while a node debugger that only works privileged doesn't belong in an app's space at all, so you block it. The game is built so you can only win by knowing this: the screen shows the spec and the policy, never which button to press.

Every fact the game states is listed in [`docs/facts.md`](docs/facts.md) with the page it was checked against.

## 🎮 How to play

Every crate is three steps: **read the pod spec** (the panel under the belt shows it line by line, with a note on what the app does), **check your policy** (listed at the bottom of the screen) and **make the call** with one of three buttons. The badge over each crate is a plain clipboard, one bar per spec line, the same on every crate. A first-time player, and every visitor in booth mode, sees these three steps on a card before the first level; each level card lists its controls, and each practice crate names every button on offer, equally, without saying which one is right.

| Move | Keys | Touch | When |
| --- | --- | --- | --- |
| Allow → | → or D | Allow button, swipe right | It meets every policy: let it run |
| ↓ Fix | ↓ | Middle button, swipe down | One line breaks a policy, and the app works without it. The crate opens: tap the wrong line, then pick the safe value (↑ ↓ and Enter, or 1 to 3). The belt waits while you fix. On the night shift the button is **↓ Kill pod**: a healthy copy replaces the pod |
| ← Block | ← or A | Block button, swipe left | Nothing here can make it safe: a node tool that only works with the host's privileges, an image from a registry you don't trust, or (on the night shift) a request to exec into a pod. If a spec breaks two policies and one can't be fixed, blocking wins |
| Slow time | ↑ | Slow button | Once per level (more with an upgrade) |

- **Esc** (or ☰, or a gamepad's Start): pause menu, or quit from any screen. In the fix step, Esc asks whether to quit, and going back returns to the same step.
- **L** light or dark, **M** pause motion, **O** sound effects, **Shift+O** music. **Sound** on the title and in the pause menu has a volume slider each for music and effects.
- Tab stays inside whatever card is open, so keyboard and screen-reader users never land behind it.
- A gamepad's d-pad works too, including in the fix step (up and down move, A picks).

In the game the bottom of the screen shows your **policy** (for example "Containers run as a non-root user"), not which button each spec needs: knowing that is the game.

**The goal:** the first crate of each new rule is a practice crate. It asks "What would you do?"; a wrong try says why and asks again, and a second wrong try shows the answer. After it, a wrong call pauses the belt on a card that says what happened, why, and the right call, and stays until you press **Got it**. In the fix step, a wrong line or a wrong value says why it's wrong; after two wrong tries the right one is marked, and a fix that took several tries scores less. Each crate you get wrong comes back later in the same level for a second try. Some specs mislead on first reading: `runAsNonRoot: true` with `runAsUser: 0`, an added `NET_BIND_SERVICE` (the one capability that's allowed back), a hostPath marked read-only, a password in base64, or a registry name one letter off. The better your streak, the more of them turn up. Between levels you pick one of three upgrades. Let a risky pod through and you lose a shield. Lose all three and the city is breached.

### Worlds

**Start** opens the world map. Each world teaches one part of a safe pod spec, with its own scene, cargo, music and rules: three levels and a boss (*Inspection Day*: every rule so far, faster, with more specs that break two rules). Clearing a world unlocks the next one. The map shows your best stars for every level and your best score for every world.

| World | Scene and cargo | Levels | New rules |
| --- | --- | --- | --- |
| 1. The Dock (who runs it) | Harbor at night, crates, containers and drums; the robot wears a hard hat | *Not as root*, *Say it out loud*, *No climbing*, boss | `runAsUser: 0`, `runAsNonRoot: false`, `allowPrivilegeEscalation: true` (all Fix) |
| 2. The Rail Yard (keys to the node) | Freight yard under floodlights, boxcars, tank cars and hoppers; the robot wears a rail cap | *Keys to the node*, *Not your disk*, *Stay in your lane*, boss | `privileged`, `hostPath`, `hostNetwork`, `hostPID`: Fix for an app that doesn't need them, Block for a node tool that only works with them; the boss mixes in root |
| 3. The Foundry (powers) | Foundry at night with smokestacks and a furnace glow, parts boxes, canisters and ingots; the robot wears welding goggles | *Too much power*, *Drop them all*, *Filter the calls*, boss | an added capability such as `SYS_ADMIN`, `drop: []`, `seccompProfile: Unconfined` (all Fix); the boss mixes in escalation and privileged |
| 4. The Outpost (what a pod carries) | A snowy edge site with an aurora at night, a radar dome and a landing pad; rugged cases, strapped pallets and air-drop pods; a supply drone carries fixed specs back, and the robot wears a knit hat | *Pin it down*, *Keep secrets secret*, *Trust the source*, boss | `:latest` (Fix), a password typed into the spec (Fix), a lookalike registry (Block); the boss mixes in root and privileged |
| 5. Night Shift (runtime) | The city at night (dusk in light mode) with searchlights and neon; pods ride a skyway as capsule cars and the robot wears a headlamp; the readout shows what each pod is running | *Watch what runs*, *Hands off the pods*, *Signs of a break-in*, boss (*Inspection Night*) | Netcat running, crypto miner, Java started a shell, package manager ran (Kill pod), exec into pod (Block: deny the request) |

### Case files: learn why, not just which button

Outside booth mode, each world opens with a **case file**: a short message from a made-up mission team (who it's from, what happened, your orders), and each later level adds a one-line **case update**. After the practice crate, the spec lines are **neutral**: one colour, plain values, so you decide from the evidence. A root container reads `runAsUser: 0`, never the word "root": you need to know user 0 is root. **Colour hints** in Settings marks a risky line with a dashed ⚠ outline, but never says which button it needs.

When something gets through, the game says **what happened** (for example, an attacker broke into the app and, running as root, took over everything the container could touch) and **why it was risky**. When you fix a line, it says what the fix does; when you block a node tool, it says where that tool belongs instead.

After each level comes a two-question **case review** about the rules you just used, each answer explained, worth 100 points for a right one; the wrong answers are common misconceptions, not jokes. A question you miss comes back at the end of the review for a second try (50 points). The review counts toward the level's stars. Turn it off in Settings. Booth mode asks one question before the results, about a rule the visitor missed if there was one.

**Every end screen teaches**, whether you win, lose or quit: two or three "You can now…" lines from the rules you played, every call you got wrong with the right call and why (and whether you got it on the second try), any wrong value in a fix step, any missed review question with its answer, the next step, and the docs.

### Leaderboard

Scores are saved on the device (the top 10 for each world, in the browser's local storage), each with a name or nickname. The leaderboard has a tab for each world. **Export scores** saves them as JSON, so they can be uploaded to an online board later. Nothing is sent anywhere.

## 📸 Screenshots

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/rail-yard.webp" alt="World 2, the Rail Yard boss: rail cars carry manifest badges on clipboards, and the scanner reads signed, runAsNonRoot true, privileged false, a pinned image tag and a secret taken from a Secret, with Block, Fix and Allow buttons below"><br><sub>The Rail Yard: read the manifest, then Block, Fix or Allow</sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/outpost.webp" alt="World 4, the Outpost boss on a phone-shaped screen: a snowy edge site under an aurora, a supply drone overhead, two trips left and a Next trip button"><br><sub>The Outpost: spend your supply trips wisely</sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/night-shift.webp" alt="World 5, the Night Shift boss on a phone-shaped screen: pods ride a skyway as capsule cars and the scanner shows a pod running node server.js, with a Kill pod button"><br><sub>Night Shift: watch what each pod runs</sub></td>
  </tr>
</table>

## Two editions

- `gatekeeper.html` is the Red Hat edition, with the official Red Hat and product logos.
- `gatekeeper-open.html` is the general edition: the same game and facts, with no logos. Characters keep their red hats.
- Edit only `gatekeeper.html`, then run `npm run brand` to rebuild the general edition. Tests take `GK_FILE=gatekeeper-open.html` to run against it.

The screenshots above are from the general edition.

## Booth mode

For a conference screen that runs all day with nobody looking after it. Open the game with `?booth` at the end of its address (`gatekeeper.html?booth`), or turn it on in the staff menu. It stays on for that browser until it's turned off (`?booth=off` or the staff menu).

- **Attract screen:** "Tap or press any key to play", swapping with today's top 10 every 12 seconds while the demo crates roll behind it.
- **Resets itself:** after 45 seconds with no input on any screen, a "Still there?" countdown appears; after 10 more seconds it goes back to the attract screen.
- **Short and coached:** a fixed mix of four short levels with no map: the dock's *Not as root* (5 crates), the rail yard's *Keys to the node* (6 cars), the foundry's *Too much power* (6) and the outpost's *Trust the source* (6), about three minutes. Every player gets the practice crates, because every visitor is new. The lesson stays: neutral specs, the fix step, the why card on every mistake, a `runAsNonRoot: true` spec with user 0 in level 1 and a lookalike registry or an encoded password in level 4, one check question before the results, and the teaching end screen.
- **Today's board:** names go on a board for today only. The on-screen keyboard works without a physical keyboard, and the name box never shows the previous player's name. Booth scores are kept apart from the home leaderboard.
- **Locked down:** visitors can't change the theme, sound, music or motion (L, M, O and those buttons are off). The fact cards name their doc page instead of linking to it, so nobody browses the web on the booth screen, and each one shows a **QR code** so visitors can open the page on their own phone. The codes are made in the game itself (no network), and the tests check every one against `qrencode`.
- **Booth sized:** bigger buttons and text, and quieter music, off by default.
- **Staff menu:** press **Ctrl+Alt+S**, or hold the top-left corner (the Red Hat logo) for 3 seconds. From there staff can switch booth mode, music, sound effects, theme and Pause motion, and set the volume; unlock every world (handy for a demo on a fresh device); export today's scores or every booth score as JSON; clear today's board (two presses); and set an optional 4-digit **staff PIN**. With a PIN set, the staff menu asks for it first (on-screen keypad or number keys); three wrong tries lock the keypad for a minute. The PIN is a deterrent for curious visitors, not real security: it's a salted hash in the browser's local storage, and clearing the browser's data for the game removes it.

For a booth, run it full screen with no browser frame:

```bash
google-chrome --kiosk --app="file://$HOME/Games/Gatekeeper/gatekeeper.html?booth"
```

On Linux, `tools/install-linux.sh` adds a **Gatekeeper Booth** launcher entry that does exactly that. Leave kiosk mode with Alt+F4.

## 🛠 Run it, build it, test it

**Play:** open `gatekeeper.html` (or `gatekeeper-open.html`) in a browser. That's all: no server, no build step.

**Rebuild the general edition** after editing `gatekeeper.html`:

```bash
npm run brand          # writes gatekeeper-open.html
npm run brand:check    # says if gatekeeper-open.html is out of date
```

### Install on Linux (app launcher)

```bash
tools/install-linux.sh
```

This copies the game to `~/Games/Gatekeeper`, installs the icon, and adds two launcher entries: **Gatekeeper**, which opens in its own Chrome app window, and **Gatekeeper Booth**, which opens booth mode full screen in kiosk mode.

### Tests

The tests drive the game in headless Chrome, one group per process, two groups at a time (`GK_JOBS=3` for more), so no single run takes more than a few minutes.

| Group | File | What it checks |
| --- | --- | --- |
| `play` | `tests/play-test.cjs play` | The world map and its lock, a perfect run through worlds 1 to 3 (stars saved, each next world unlocked, the Fix button on offer, the host rule: fix an app, block a node tool), the coached crates, name entry and the per-world leaderboard, every way to quit, a losing run, the sound toggles |
| `sizes-dark`, `sizes-light` | `tests/play-test.cjs shots dark` (or `light`) | Every screen size from 390×844 to 2560×1440: title, map, the dock, the fix step (the spec and the values) and the busiest level of every other world, with nothing spilling off the screen and a scanner panel that never grows mid-level |
| `worlds` | `tests/worlds-test.cjs` | Worlds 4 and 5: unlocking, the outpost and night buttons, a perfect run through both, the outpost rules and fixing `:latest`, the runtime rules, the results facts |
| `booth` | `tests/booth-test.cjs` | Booth mode as a visitor and as staff: the attract screen, any key to play, the four-level mix, the on-screen keyboard, today's board, QR codes on the fact cards, the idle reset, the locked controls and the staff menu |
| `settings` | `tests/settings-test.cjs` | The Sound card and its volumes, Tab staying inside an open card, the staff PIN (set, confirm, wrong tries, lockout, re-lock), and a page where a permissions policy blocks gamepads (no errors, the game keeps running) |
| `cases` | `tests/case-test.cjs` | Case files: every rule has a consequence, a fix step with a safe value and two wrong ones that say why, and two review questions; the case file and case updates; neutral readings after the practice crate and colour hints in Settings; what a breach did and why; the fix step (the belt waits, a fine line or a wrong value says why, the answer is marked after two tries, the number keys, Esc, two broken lines, fewer points after wrong tries, a node tool that can't be fixed); the case review (right and wrong answers, points, focus, the result on the level card and results card, off in Settings, one question in booth mode); phones in dark and light |
| `learning` | `tests/learning-test.cjs` | The learning standard: objectives on the title, every level card and in this README; a first-time player gets the three-step How to play card once (every visitor in booth mode), and it fits on phones; level cards list the controls; the legend never names a button, and practice crates ask without singling one out while naming every control on offer; every crate's badge drawn in the same neutral colours, doubled at the scanner; the fix step marks nothing up front and moves the safe value around; a bot that follows on-screen prompts can't win any level; root shown as `runAsUser: 0`; the misleading specs; a wrong practice try explains, the second shows the answer; a mistake holds a why card for over 5 s with the belt stopped; the missed crate comes back in the same level; the review counts toward stars; a loss, a quit and a win each end on a teaching screen; booth keeps the key mistakes, one check and the teaching end screen; phones in dark and light |
| `qr` | `tests/qr-test.cjs` | The QR encoder matches `qrencode` module for module for every doc link and for every size from version 1 to 10 |

```bash
npm ci
npm test               # every group
npm run test:worlds    # one group (also test:play, test:sizes, test:booth, test:settings, test:qr, test:cases, test:learning)
node tests/run-all.cjs booth qr   # any groups by name
```

They need Node.js 22+, Google Chrome at `/usr/bin/google-chrome` (set `CHROME_PATH` for another location) and, for the `qr` group, `qrencode` (Fedora: `dnf install qrencode`). `GK_FILE=/path/to/gatekeeper.html` tests another copy of the game. Screenshots go to `shots/`, which git ignores.

CI runs everything on every pull request and every push to main, on GitHub-hosted runners: it rebuilds the general edition and checks the committed `gatekeeper-open.html` matches, runs every test group above in headless Chrome (one job per group), and runs the security scans (CodeQL, dependency review and a gitleaks secret scan; an OWASP ZAP baseline scan of the game runs on pushes to main and weekly). See [`SECURITY.md`](SECURITY.md) to report a problem.

## How it's made

The whole game is one HTML file: a pixel scene drawn on a canvas, the UI, original chiptune music played with WebAudio, and the fonts and logos embedded as `data:` URLs. There are no runtime dependencies and no network calls; the only dev dependency is `puppeteer-core`, for the tests. Security notes are in [`docs/security.md`](docs/security.md).

### What's in the repo

| Path | What |
| --- | --- |
| `gatekeeper.html` | The whole game: pixel scene on a canvas, UI, original chiptune music (WebAudio), embedded fonts and logos |
| `gatekeeper-open.html` | The general edition: the same game without the Red Hat and product logos. Built from `gatekeeper.html` by `tools/brand.cjs`; don't edit it by hand |
| `tools/brand.cjs` | Writes `gatekeeper-open.html` (`npm run brand`); `npm run brand:check` says if it is out of date |
| `icon/` | The app icon (`gatekeeper.svg`, a 512 px PNG) and `make-icon.py`, which draws it |
| `tests/` | The headless tests (see Tests) and `run-all.cjs`, which runs them in parallel |
| `tools/install-linux.sh` | Launcher install for Linux |
| `.github/`, `.zap/` | The CI and security workflows, Dependabot settings and the OWASP ZAP rules |
| `SECURITY.md` | How to report a security problem |
| `docs/facts.md` | Every fact the game states, with the page it was checked against |
| `docs/security.md` | Security notes |
| `docs/screenshots/` | The screenshots in this README |
| `NOTICE.md`, `licenses/` | Red Hat fonts and logos: where they come from and their terms |

### Standards it keeps

- one offline file;
- dark by default, a true light mode;
- Pause motion and `prefers-reduced-motion` respected;
- nothing flashes more than three times a second;
- touch targets of at least 44 px;
- responsive from phone to ultrawide;
- official Red Hat brand assets, unchanged;
- every claim checked against the official docs.

## 🤝 Contribute

Pull requests are welcome; small ones with one idea each are easiest to review. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) first for the house rules (one offline file, every fact checked against the official docs, original work only, both editions kept working).

**Help wanted:**

- New cargo shapes and scenes
- More rule levels for a world
- Fact cards for more Red Hat products
- Translations

**Found a bug or a wrong fact?** [Open an issue](https://github.com/befields/gatekeeper/issues) with the browser, the screen size, the world and level, and what you expected to happen. For a fact, include the documentation page that says otherwise.

## Part of the Red Hat Arcade Remix

Gatekeeper is one of the games in the [Red Hat Arcade Remix](https://befields.github.io/arcade-remix/), a collection of small open source games about Red Hat and open source technology that you can play in the browser. The arcade's source is at [github.com/befields/arcade-remix](https://github.com/befields/arcade-remix).

## Licence

Apache License 2.0 for the code and original content (see `LICENSE`); the exceptions are listed in `NOTICE.md`. These are not covered by it and keep their own terms:

- the official Red Hat and Red Hat product logos (Red Hat trademarks);
- the Red Hat Display and Red Hat Text fonts (SIL Open Font License 1.1, see `licenses/`).

The game code, the pixel art (scene, robot, badges, icon) and the music are original work made for this game. To help, see `CONTRIBUTING.md`.
