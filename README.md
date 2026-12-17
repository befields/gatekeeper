<div align="center">

<img src="docs/screenshots/district.webp" alt="Gatekeeper: Lumen Bay, Market Row at night in 3D: shop buildings lit from inside, a switch in the middle of the street joined to them by copper cables, and two glowing packets on their way to the bank kiosk; the radio, the goal and the traffic tickets on the left, the device list on the right" width="720">

# Gatekeeper: Lumen Bay

**A storm took the city offline. You're the network engineer on the night shift. Bring it back, district by district, and hold the Gate until sunrise.**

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

A Red Hat arcade game about networking, from the cable up. A storm takes the city of Lumen Bay offline at 10 p.m. You're the network engineer on the night shift, and you have until sunrise. Each hour is one district of the city, shown in 3D, and each district teaches one layer of the network: cables and Wi-Fi at the harbour, switches and VLANs on Market Row, IP addresses and DHCP in Old Town, routers on the Twin Isles, ports at the Stadium, DNS and TLS downtown, then automation with Ansible and OpenShift at the Works. At 5 a.m. the uplink comes back, and Static, the botnet that rode in with the storm, attacks the Gate. You hold it with a firewall and an Event-Driven Ansible rulebook.

The game never tells you which button to press. You build a network, run real traffic through it, and read what happened: a packet stops at the device where it broke, with the reason.

## What you'll learn

The game shows these objectives on the title screen and on every hour's intro card.

| Hour | District · topic | You'll learn to… |
| --- | --- | --- |
| 1 · 10 p.m. | The Harbor · Physical links | pick copper, fiber or Wi-Fi for a link, and know copper Ethernet stops at 100 m · read a link light: no light, no network · find a broken link and route around it |
| 2 · 11 p.m. | Market Row · Switches, MAC addresses and VLANs | explain how a switch learns MAC addresses, and why it floods frames it can’t place yet · split one switch into separate networks with VLANs · spot a switching loop and stop the broadcast storm |
| 3 · Midnight | Old Town · IP addresses and DHCP | give devices IP addresses and a mask so they share a network · size a DHCP pool so every laptop gets an address · track down two devices with the same address |
| 4 · 1 a.m. | Twin Isles · Routers, gateways and TTL | connect two networks with a router and set each side’s default gateway · add static routes and a default route · read TTL to find a routing loop |
| 5 · 2 a.m. | The Stadium · Ports, TCP and UDP | open only the ports a service needs · tell TCP (handshake, every byte arrives) from UDP (no guarantee) · recognise a SYN flood and the kernel setting that resists it |
| 6 · 3 a.m. | Downtown · DNS, the web and TLS | add DNS records so names reach the right server · set a client’s DNS server · spot a look-alike site by its TLS certificate |
| 7 · 4 a.m. | The Works · Automation and platforms | configure many switches at once with an Ansible playbook and a resource module · explain why running a playbook twice changes nothing the second time · expose an app with a Route and fence its database with a NetworkPolicy |
| 8 · 5 a.m. | The Gate · Firewalls and automatic defence | allow only the services the city serves, in a firewalld zone · use rich rules: allow by source, drop a bad sender · block attackers automatically with an Event-Driven Ansible rule |

Every fact the game states is in the in-game **Field guide** with its source, and in [`docs/facts.md`](docs/facts.md) with the page it was checked against.

## 🎮 How to play

1. **Read the radio.** Marlo, the day-shift engineer, tells you what's broken. The goal says what to do.
2. **Pick something.** Click a building, a device, a cable or a glowing pad in the city, or choose it from the device list.
3. **Build and set.** Place switches, routers and access points on pads, run cables, and set addresses, VLANs, routes, ports and DNS records. Everything costs budget; finishing under par earns a star. The inspector shows each change as the Linux command that would make it (`nmcli`, `bridge`, `sysctl`, `firewall-cmd`).
4. **Run traffic** (the Run button, or R). Each ticket is something the city needs to do, like "Customs gate clears a ship with the Harbor office". Packets travel through your network in 3D. A ticket that fails stops where it broke, and a **why card** says what broke, what to check and the fact behind it, with its source. It stays until you dismiss it.
5. **Fix it and run again.** Each failed run gives Static more of a foothold. Finish a level to push it back. If Static reaches 100%, it takes the city.
6. **Answer the case review.** After each level a question checks you understood. The options are shuffled, a wrong answer shows the right one and why, and a missed question comes back at the next review.

Three levels make an hour. In hours 1 to 6 the third level has a **twist**: once your network works, something breaks (a cable cut, a stray cable that makes a loop, a duplicate address) and you find it from the evidence. Hour 7 swaps the city for a playbook editor (write it, run it, then predict what a second run and a hand-made change will show) and an OpenShift cluster. Hour 8 ends in a live finale: three waves of traffic hit the Gate, your firewalld zone and rich rules decide what gets in, and your rulebook blocks scanners as they appear. Blocking every https source turns the city's customers away, so you lose that way too.

**Stars:** finish the level; spend no more than par; fail at most one run. **Modes:** *Apprentice* picks values from lists; *Engineer* has you type every value (addresses, ports, record names) and scores half as much again. **Continue** picks up where you left off. **The city map** lights each district as you clear it, and lets you practise any cleared hour. **Night Shift** (after hour 4) is a 120-second shift of broken networks: each one is a twist level already built and already broken, and three strikes end it.

**Controls:** Tab moves between controls, Enter or Space presses, R runs traffic, Esc opens the pause menu (with How to play and the Field guide). Drag the city to turn it, pinch or scroll to zoom. L switches light and dark, M pauses motion, O turns sound effects off and Shift+O the music. A gamepad works too: the d-pad moves, A presses, Y runs traffic, Start opens the menu.

### Leaderboard

Scores are saved on the device (the best 100, in the browser's local storage; the board shows the top 20), each with a name or nickname. **Export scores** saves them as JSON. Nothing is sent anywhere.

## 📸 Screenshots

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/city.webp" alt="The city map: Lumen Bay in 3D at night, the eight districts labelled with their hour, and a list showing the Harbor, Market Row and Old Town online, the Twin Isles reached and the rest still dark"><br><sub>The city map: eight districts, eight hours</sub></td>
    <td align="center" width="50%"><img src="docs/screenshots/why.webp" alt="A why card over the harbour after a failed run: the customs gate isn't plugged into anything, what to check, and the fact that copper Ethernet stops at 100 m with its source, and Static gaining a foothold"><br><sub>A failed run says what broke, and why</sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/gate.webp" alt="Hour 8, the Gate: a tower ringed in red above the lit city, the uplink arriving as a glowing line, the radio and the Gate's traffic tickets on the left, and on the right the services the firewalld zone allows, two rich rules and the firewall-cmd commands they make"><br><sub>The Gate: a firewalld zone and rich rules</sub></td>
    <td align="center" width="50%"><img src="docs/screenshots/phone.webp" alt="The game on a phone-sized screen in light mode: Old Town in 3D on top, with the radio, the goal, the ticket and the Run traffic button below"><br><sub>Phones, tablets and desktops, dark and light</sub></td>
  </tr>
</table>

## Two editions

- `gatekeeper.html` is the Red Hat edition, with the official Red Hat logo and Red Hat product names (Red Hat Enterprise Linux, Red Hat OpenShift, Red Hat Ansible Automation Platform).
- `gatekeeper-open.html` is the general edition: the same game, with no Red Hat logo and community names (Linux, OKD, Ansible).
- Both are built from `src/` by `npm run build`. Don't edit either HTML file by hand.

The screenshots above are from the general edition.

## Booth mode

For a conference screen that runs all day with nobody looking after it. Open the game with `?booth` at the end of its address (`gatekeeper.html?booth`), or turn it on in the staff menu. It stays on for that browser until it's turned off (`?booth=off` or the staff menu).

- **Attract screen:** "Tap or press any key to play", swapping with today's top scores every 12 seconds.
- **Resets itself:** after 45 seconds with no input, a countdown appears; after 10 more seconds it goes back to the attract screen.
- **Short:** four levels, one each from the Harbor (*First light*), Old Town (*Same street, same network*), the Stadium (*Kick-off*) and the Gate (*Open for business*), each with its hour's intro, the why cards and a case review question, then the teaching end screen.
- **Today's board:** names go on a board for today only, typed on the on-screen keyboard if there's no physical one. Booth scores are kept apart from the home leaderboard.
- **Locked down:** visitors can't change the theme, sound, music or motion. Doc pages are named, not linked, and each shows a **QR code** so visitors can open it on their own phone. The codes are made in the game itself (no network), and the tests check every one against `qrencode`.
- **Staff menu:** press **Ctrl+Alt+S**, or hold the top-left corner for 3 seconds. Staff can switch booth mode, music, sound effects, theme and motion; export today's scores or all booth scores as JSON; clear today's board; and set an optional 4-digit **staff PIN** (three wrong tries lock the keypad for a minute). The PIN is a deterrent for curious visitors, not real security: it's a salted hash in the browser's local storage, and clearing the browser's data for the game removes it.

For a booth, run it full screen with no browser frame:

```bash
google-chrome --kiosk --app="file://$HOME/Games/Gatekeeper/gatekeeper.html?booth"
```

On Linux, `tools/install-linux.sh` adds a **Gatekeeper Booth** launcher entry that does exactly that. Leave kiosk mode with Alt+F4.

## 🛠 Run it, build it, test it

**Play:** open `gatekeeper.html` (or `gatekeeper-open.html`) in a browser. That's all: no server, no network.

**Build** after editing anything in `src/`:

```bash
npm ci
npm run build          # writes gatekeeper.html, then gatekeeper-open.html
```

The build bundles `src/` and three.js with rolldown into one script, inlines it with the fonts and the logo into `src/index.html`, refuses to write a file that contains a network call, and then makes the general edition with `tools/brand.cjs`. `npm run brand:check` says if `gatekeeper-open.html` is out of date.

### Install on Linux (app launcher)

```bash
tools/install-linux.sh
```

This copies the game to `~/Games/Gatekeeper`, installs the icon, and adds two launcher entries: **Gatekeeper**, which opens in its own Chrome app window, and **Gatekeeper Booth**, which opens booth mode full screen in kiosk mode.

### Tests

The tests drive the built game in headless Chrome, one group per process, two groups at a time (`GK_JOBS=4` for more).

| Group | File | What it checks |
| --- | --- | --- |
| `play` | `tests/play-test.cjs play` | The 3D view starts; the title and hour 1 say what you'll learn; a new player's first level through the real controls (pick, cable menu, R to run), stars, the case review, the next level and Continue; then every one of the 24 levels solved through the game |
| `sizes-dark`, `sizes-light` | `tests/play-test.cjs shots dark` (or `light`) | Every screen at phone, tablet, laptop and desktop sizes, with nothing spilling off the screen and stacked panels never overlapping; then a walk through every card and all 24 levels in Apprentice and Engineer modes, opening every device and cable, running traffic and finishing each level: every text and every dropdown option meets WCAG AA contrast against what's behind it, nothing sticks out of a panel, and every device in a level has its own MAC address |
| `worlds` | `tests/worlds-test.cjs` | The simulator's own tests (`tests/sim-test.cjs`: every level fails as built, passes when solved, and teaches its lesson), then each hour's intro and levels in the browser and the city map lighting districts |
| `booth` | `tests/booth-test.cjs` | Booth mode: `?booth`, the attract screen, a booth run, the idle countdown and reset, the teaching end screen with QR codes and no links out, the on-screen keyboard, today's board, the staff menu, the PIN (salted hash, lockout), the corner hold, `?booth=off` |
| `settings` | `tests/settings-test.cjs` | Theme, motion, sound and music keys and buttons, remembered after a reload; 44 px HUD buttons; reduced motion respected; Esc and the pause menu; Tab staying in dialogs; keyboard-only play; Engineer mode typing values and the nmcli preview; the sound card; a gamepad |
| `cases` | `tests/case-test.cjs` | The case review: shuffled options, a wrong answer explained, Static for a wrong answer, the missed question coming back, and the end screen listing it with the answer |
| `learning` | `tests/learning-test.cjs` | The learning standard: objectives on the title, on every hour card and in this README; why cards held for over 5 s, saying what broke, where to look and the fact with its source; a bot that guesses loses; blocking all https loses the finale; every end screen teaches; How to play in the pause menu; every fact has a source; no network requests |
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

CI runs every test group on both editions on every pull request and every push to main, rebuilds the general edition and checks the committed `gatekeeper-open.html` matches, and runs the security scans (CodeQL, dependency review and a gitleaks secret scan; an OWASP ZAP baseline scan runs on pushes to main and weekly). See [`SECURITY.md`](SECURITY.md) to report a problem.

## How it's made

The game is written as ES modules in `src/` and built into one HTML file. The 3D city is drawn with [three.js](https://threejs.org/) (bundled into the file, MIT licence), with bloom, shadows and a day-to-night palette that follows light and dark mode. The network is a small simulator written for the game: links, switches that learn MAC addresses, VLANs, loops, IP addressing, DHCP, routing with TTL, ports, DNS and TLS checks, Ansible playbook runs, OpenShift Routes and NetworkPolicies, and firewalld zones with rich rules. The music and sound effects are synthesised with WebAudio. There are no network calls: the fonts and the logo are embedded as `data:` URLs, and the page's Content Security Policy blocks connections. Development tools: `rolldown` (the bundler), `three` and `puppeteer-core` (the tests). Security notes are in [`docs/security.md`](docs/security.md).

### What's in the repo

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
| `icon/` | The app icon and `make-icon.py`, which draws it |
| `tests/` | The tests (see Tests) and `run-all.cjs`, which runs them in parallel |
| `.github/`, `.zap/` | The CI and security workflows, Dependabot settings and the OWASP ZAP rules |
| `SECURITY.md` | How to report a security problem |
| `docs/facts.md` | Every fact the game states, with the page it was checked against |
| `docs/security.md` | Security notes |
| `docs/screenshots/` | The screenshots in this README |
| `NOTICE.md`, `licenses/` | Red Hat fonts and logo, and three.js: where they come from and their terms |

### Standards it keeps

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

## 🤝 Contribute

Pull requests are welcome; small ones with one idea each are easiest to review. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) first for the house rules (one offline file, every fact checked against the official docs, original work only, both editions kept working).

**Help wanted:**

- More levels and twists for an hour
- IPv6, a later night
- Translations

**Found a bug or a wrong fact?** [Open an issue](https://github.com/befields/gatekeeper/issues) with the browser, the screen size, the hour and level, and what you expected to happen. For a fact, include the documentation page that says otherwise.

## Part of the Red Hat Arcade Remix

Gatekeeper is one of the games in the [Red Hat Arcade Remix](https://befields.github.io/arcade-remix/), a collection of small open source games about Red Hat and open source technology that you can play in the browser. The arcade's source is at [github.com/befields/arcade-remix](https://github.com/befields/arcade-remix).

## Licence


Apache License 2.0 for the code and original content (see `LICENSE`); the exceptions are listed in `NOTICE.md`. These are not covered by it and keep their own terms:

- the official Red Hat logo (a Red Hat trademark);
- the Red Hat Display and Red Hat Text fonts (SIL Open Font License 1.1, see `licenses/`);
- three.js, bundled into the game (MIT licence, see `licenses/three.js-LICENSE`).

The game code, the 3D city, the levels, the icon and the music are original work made for this game. three.js keeps its MIT licence (see `licenses/`). To help, see `CONTRIBUTING.md`.
