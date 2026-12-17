<div align="center">

<img src="docs/screenshots/dock.webp" alt="Gatekeeper at the dock: a pixel-art robot in a hard hat stands at the scanner on a rainy harbour at night while container crates roll past, and a coach line says the unsigned crate must be blocked" width="720">

# Gatekeeper

**Guard the gate to the cluster. Let each container image through, send it back to be fixed, or block it before it reaches production.**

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

A Red Hat arcade game about the container supply chain. You guard the gate to a mission's OpenShift cluster. Container images roll in as crates at the dock, rail cars in the yard, parts in the foundry and supplies at an air-gapped outpost, and then run as pods on the night shift. At the scanner you decide whether to **let each one through**, **send it back to be fixed**, or **block** it.

One HTML file, fully offline: open `gatekeeper.html` in Chrome, Firefox, Edge or Safari. No install, no network, no account. A run takes 3 to 10 minutes, for one player, with keyboard, touch or a gamepad.

## What you'll learn

After a run you can decide whether a container image may run, and say why. The game shows these objectives on the title screen and on every level card:

| World | You'll learn to… |
| --- | --- |
| 1. The Dock | tell a signed image from an unsigned one, and say what a signature proves · read a CVSS score: 9.0 and up is critical, and a fix means rebuild · spot a registry name that is one letter off |
| 2. The Rail Yard | read a manifest: runAsUser 0 and privileged: true never run · say why :latest and plain-text secrets get fixed, not blocked · explain least privilege at the deploy gate |
| 3. The Foundry | tell a signature (who signed it) from provenance (how and where it was built) · say what an SBOM is for · decide when a rebuild helps: a fix exists, or it doesn't |
| 4. The Outpost | explain how an air-gapped cluster gets images: its mirror registry · spend a few supply trips on what matters · know which risks no trip can fix |
| 5. Night Shift | recognise processes that should never run in a container · choose between killing a pod and denying a request · say what runtime enforcement does |

A signature proves who signed an image and that it hasn't changed since; it doesn't say how or where the image was built (that's provenance), or what's inside (that's the scan and the SBOM). The game is built so you can only win by knowing this: the screen shows the evidence and the policy, never which button to press.

Every fact the game states is listed in [`docs/facts.md`](docs/facts.md) with the page it was checked against.

## 🎮 How to play

Every crate is three steps: **read the scanner** (the panel under the belt says what it found), **check your policy** (listed at the bottom of the screen) and **make the call** with one of three buttons. The crate under the scanner shows its badge at twice the size in dark ink (a closed lock is signed, an open lock is not), and the panel spells the reading out in words. In levels where nothing can be fixed, such as the first, the yellow button stays on screen but greyed out, and ↓ says why. A first-time player, and every visitor in booth mode, sees these three steps on a card before the first level; each level card lists its controls, and each practice crate names every button on offer, equally, without saying which one is right.

| Move | Keys | Touch | When |
| --- | --- | --- | --- |
| Allow → | → or D | Allow button, swipe right | It meets every policy: ship it |
| ↓ Rebuild / ↓ Fix | ↓ | Middle button, swipe down | It breaks a policy, and fixing it makes it safe: a rebuild at the dock and the foundry, a manifest fix in the rail yard, a supply trip at the outpost (**↓ Next trip**, only a few per level), a fresh pod on the night shift (**↓ Kill pod**) |
| ← Block | ← or A | Block button, swipe left | It breaks a policy, and nothing here can make it safe; on the night shift, Block denies a request. If an image breaks two policies and one can't be fixed, blocking wins |
| Slow time | ↑ | Slow button | Once per level (more with an upgrade) |

- **Esc** (or ☰, or a gamepad's Start): pause menu, or quit from any screen.
- **L** light or dark, **M** pause motion, **O** sound effects, **Shift+O** music. **Sound** on the title and in the pause menu has a volume slider each for music and effects.
- Tab stays inside whatever card is open, so keyboard and screen-reader users never land behind it.
- A gamepad's d-pad works too.

In the game the bottom of the screen shows your **policy** (for example "Only signed images run"), not which button each reading needs: knowing that is the game.

**The goal:** the first crate of each new rule is a practice crate. It asks "What would you do?"; a wrong try says why and asks again, and a second wrong try shows the answer. After it, a wrong call pauses the belt on a card that says what happened, why, and the right call, and stays until you press **Got it**. Each crate you get wrong comes back later in the same level for a second try. Some crates mislead on first reading: a CVE scored 8.9 (high, not critical), one scored exactly 9.0, a registry name one letter off, or an image signed with a team key but built on a laptop. The better your streak, the more of them turn up. Between levels you pick one of three upgrades. Let a risky crate through and you lose a shield. Lose all three and the city is breached.

### Worlds

**Start** opens the world map. Each world is one stop on an image's way to the cluster, with its own scene, cargo, music and rules: three levels and a boss (*Inspection Day*: every rule so far, faster, with more crates that break two rules). Clearing a world unlocks the next one. The map shows your best stars for every level and your best score for every world.

| World | Scene and cargo | Levels | New rules |
| --- | --- | --- | --- |
| 1. The Dock (build gate) | Harbor at night, crates, containers and drums; the robot wears a hard hat | *Signed or not?*, *Patch, don't panic*, *Trust the source*, boss | Unsigned (Block), critical CVE (Rebuild), lookalike registry (Block) |
| 2. The Rail Yard (deploy gate) | Freight yard under floodlights, boxcars, tank cars and hoppers; each car's badges are its **manifest** on a clipboard, and the robot wears a rail cap | *Least privilege*, *Pin it down*, *Keep secrets secret*, boss | Runs as root (Block), privileged (Block), `:latest` tag (Fix), secret in an environment variable (Fix); the boss mixes in unsigned images |
| 3. The Foundry (provenance) | Foundry at night with smokestacks and a furnace glow, parts boxes, canisters and ingots whose barcode label is their SBOM; badges are a work order tag, and the robot wears welding goggles | *Who built this?*, *What's inside?*, *No fix yet*, boss | Unknown builder (Block), no SBOM (Rebuild), critical CVE with a fix (Rebuild) or with no fix yet (Block); the boss mixes in lookalike registries |
| 4. The Outpost (edge and air gap) | A snowy edge site with an aurora at night, a radar dome and a landing pad; rugged cases, strapped pallets and air-drop pods; a supply drone carries images across the gap, and the robot wears a knit hat | *Across the gap*, *Patch on the far side*, *Small site, big blast radius*, boss | Not mirrored (Next trip), critical CVE (Next trip), privileged (Block); each level has a **trip budget** (3 to 5): when it runs out, hold what still needs a trip with Block, and every unused trip is a 100-point bonus; the boss mixes in runs as root |
| 5. Night Shift (runtime) | The city at night (dusk in light mode) with searchlights and neon; pods ride a skyway as capsule cars and the robot wears a headlamp; the readout shows what each pod is running | *Watch what runs*, *Hands off the pods*, *Signs of a break-in*, boss (*Inspection Night*) | Netcat running, crypto miner, Java started a shell, package manager ran (Kill pod), exec into pod (Block: deny the request) |

### Case files: learn why, not just which button

Outside booth mode, each world opens with a **case file**: a short message from a made-up mission team (who it's from, what happened, your orders), and each later level adds a one-line **case update**. After the practice crate, the scanner readings and the badges over the crates are **neutral**: one colour, plain facts (the registry name, the CVE score and whether a fix exists, who built it, what the pod is running), so you decide from the evidence. A CVE reading shows the score, not the word "critical": you need to know where critical starts. **Colour hints** in Settings marks a risky reading with a dashed ⚠ outline, but never says which button it needs.

When something gets through, the game says **what happened** (for example, the unsigned image had been swapped on the way for one with a backdoor) and **why it was risky**. When you send something back, it says what the fix actually does: a rebuild on the patched base image with a new digest and a fresh signature, a pinned manifest, a Secret instead of plain text, a supply trip into the outpost's mirror registry, or a healthy pod in place of the bad one.

After each level comes a two-question **case review** about the rules you just used, each answer explained, worth 100 points for a right one; the wrong answers are common misconceptions, not jokes. A question you miss comes back at the end of the review for a second try (50 points). The review counts toward the level's stars. Turn it off in Settings. Booth mode asks one question before the results, about a rule the visitor missed if there was one.

**Every end screen teaches**, whether you win, lose or quit: two or three "You can now…" lines from the rules you played, every call you got wrong with the right call and why (and whether you got it on the second try), any missed review question with its answer, the next step (the next world, or Signed & Sealed in the arcade for how signing and verification work), and the docs.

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
- **Short and coached:** a fixed mix of four short levels with no map: World 1's *Signed or not?* (5 crates) and *Patch, don't panic* (6), the rail yard's *Least privilege* (6 cars) and the foundry's *Who built this?* (6), about three minutes. Every player gets the practice crates, because every visitor is new. The lesson stays: neutral readings, the why card on every mistake, a CVE near the critical line in level 2 and a signed laptop build in level 4, one check question before the results, and the teaching end screen.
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
| `play` | `tests/play-test.cjs play` | The world map and its lock, a perfect run through worlds 1 to 3 (stars saved, each next world unlocked, the Fix button in the rail yard, the no-fix rule in the foundry), the coached crates, name entry and the per-world leaderboard, every way to quit, a losing run, the sound toggles |
| `sizes-dark`, `sizes-light` | `tests/play-test.cjs shots dark` (or `light`) | Every screen size from 390×844 to 2560×1440: title, map, the dock and the busiest level of every other world, with nothing spilling off the screen and a scanner panel that never grows mid-level |
| `worlds` | `tests/worlds-test.cjs` | Worlds 4 and 5: unlocking, the trip budget (refused with no trips, one trip per send, the bonus), the outpost and night buttons, a perfect run through both, the runtime rules, the results facts |
| `booth` | `tests/booth-test.cjs` | Booth mode as a visitor and as staff: the attract screen, any key to play, the four-level mix, the on-screen keyboard, today's board, QR codes on the fact cards, the idle reset, the locked controls and the staff menu |
| `settings` | `tests/settings-test.cjs` | The Sound card and its volumes, Tab staying inside an open card, the staff PIN (set, confirm, wrong tries, lockout, re-lock), and a page where a permissions policy blocks gamepads (no errors, the game keeps running) |
| `cases` | `tests/case-test.cjs` | Case files: every rule has a consequence, a fix step and two review questions; the case file and case updates; neutral readings after the practice crate and colour hints in Settings; what a breach did and why; what a rebuild or a trip does; the case review (right and wrong answers, points, focus, the result on the level card and results card, off in Settings, one question in booth mode); phones in dark and light |
| `learning` | `tests/learning-test.cjs` | The learning standard: objectives on the title, every level card and in this README; a first-time player gets the three-step How to play card once (every visitor in booth mode), and it fits on phones; level cards list the controls; the legend never names a button, and practice crates ask without singling one out while naming every control on offer; badge icons in one neutral colour; a bot that follows on-screen prompts can't win any level (while the old colour cues would have); the misleading crates; a wrong practice try explains, the second shows the answer; a mistake holds a why card for over 5 s with the belt stopped; the missed crate comes back in the same level; the review counts toward stars; a loss, a quit and a win each end on a teaching screen; booth keeps the key mistakes, one check and the teaching end screen; phones in dark and light |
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
