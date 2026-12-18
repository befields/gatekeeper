# Security notes (OWASP Top 10:2025 and ASVS 5.0 lens), 2026-12-14

Gatekeeper is a single static HTML file with no server, no network calls and no third-party scripts.

| Area | How it's handled |
| --- | --- |
| A01 Broken access control / A07 Authentication | Nothing to protect: no accounts, no server, no API. |
| A02 Security misconfiguration | No external resources. Fonts and logos are embedded as `data:` URLs. The doc links open with `target="_blank" rel="noopener"`. |
| A03 Software supply chain | No runtime dependencies. The only dev dependency is `puppeteer-core` (pinned, tests only, never shipped). |
| A05 Injection (XSS) | The only user input is the leaderboard name. It is limited to letters, digits, spaces and `. _ ' -`, cut to 16 characters, and only ever shown with `textContent`. Every `innerHTML` in the code takes fixed strings from the game itself. |
| Data at rest | The browser's local storage holds settings and the local top 10 (name, score, level, date). There is no personal data beyond the nickname a player types. **Export scores** writes that same JSON to a file the player chooses to download. |
| A10 Exceptional conditions | Local storage reads are wrapped in `try`. Audio fails silently when blocked. A breach or quit mid-level can't leave a stuck screen (Esc always works). |
| Accessibility and safety | Pause motion (M) and `prefers-reduced-motion`. No flashing above 3 per second. Readable contrast in dark and light. Screen-reader announcements through an `aria-live` region. |

**Future:** an online leaderboard would be the first network call and needs its own review: input validation on the server, rate limits, and no personal data beyond a nickname.

## Addendum, 2026-12-14: booth mode

| Area | How it's handled |
| --- | --- |
| Switching it on | `?booth` / `?booth=off` only sets a flag in local storage. No other query parameter is read, and nothing from the URL is ever put on the page. |
| Visitor lockdown | Theme, sound, music and motion controls are hidden and their keys ignored. Outbound doc links become plain text, so a visitor can't open the web from the booth screen. Kiosk mode (`--kiosk`) is recommended so the browser frame and address bar aren't reachable. |
| Staff menu | Opened with Ctrl+Alt+S, or a 3-second hold in the top-left corner. This is a convenience, not a security boundary: there is no PIN, and anyone who knows the gesture can open it. The worst they can do is change settings, export the scores or clear today's board. A PIN is a possible next step if a booth needs one. |
| Names on a shared screen | The name box starts empty, so one visitor never sees another's name, and the previous player's name isn't remembered in booth mode. Names follow the same character rules as before and are shown only with `textContent`. The on-screen keyboard only appends characters to the input. |
| Data | Booth scores (name, score, level, date) are kept in local storage on that device, capped at the last 2,000. Staff export them as JSON. Nothing is sent anywhere. |
| Idle reset | It never interrupts the staff menu, and it can't lose a saved score (scores are saved the moment Save or Done is pressed). |

## Addendum, 2026-12-14: worlds, the map and the rail yard

| Area | How it's handled |
| --- | --- |
| New data at rest | Local storage now also holds per-level best stars (`stars`), cleared worlds (`cleared`), the best score per world (`best`), coached levels by id (`coached`) and the staff "all worlds unlocked" flag (`allWorlds`). Leaderboard entries gain a `world` number. None of these hold personal data, and every read still goes through the existing `try`/`catch` loader, so a corrupted value at worst resets progress. |
| Output | Map tiles, pips, leaderboard tabs and the scanner readouts are built with `textContent`. The new fact cards and coach lines are fixed strings in the game, the same as before. No new `innerHTML` takes data from the player or the URL. |
| Links | The two new doc links (ACS default policies, OpenShift secrets) open with `target="_blank" rel="noopener"`, and become plain text in booth mode like the others. |
| Unlock flag | "All worlds unlocked" sits in the staff menu, which has no PIN (see above). It only skips the World 1 clear on that device; it changes no scores. |
| Network | Still none. The map, scenes and music are drawn and played locally. |

## Addendum, 2026-12-14: World 3, the Foundry

| Area | How it's handled |
| --- | --- |
| New content | New rules, levels, scene and cargo drawn on the canvas; the scanner readouts (builder names, SBOM, fix available) are fixed strings built with `textContent`. Builder names are made up on the reserved `example` domain. |
| New logo | The official Red Hat OpenShift Pipelines technology icon (white on dark, standard on light), embedded unchanged as a `data:` URL like the other logos. |
| Links | Three new doc links (two OpenShift Pipelines pages, the ACS policy criteria) open with `target="_blank" rel="noopener"` and become plain text in booth mode. |
| Data and network | No new storage keys beyond the per-level stars and per-world best score already described. Still no network. |

## Addendum, 2026-12-14: worlds 4 and 5, settings, the staff PIN and QR codes

| Area | How it's handled |
| --- | --- |
| New content | The Outpost and Night Shift add rules, levels, scenes and cargo drawn on the canvas. Scanner readouts (mirror status, process names, exec requests) are fixed strings built with `textContent`. The trip budget lives only in memory during a level. |
| Links | Three new doc links (the OpenShift mirror registry page, two anchors on the ACS Operating page) open with `target="_blank" rel="noopener"` and become plain text in booth mode. |
| Sound settings | Two numbers (`vol.music`, `vol.sfx`, 0 to 100) in local storage, clamped on every read, so a hand-edited value can't push the volume out of range. |
| Focus | Tab and Shift+Tab stay inside the open card (it is already a modal `role="dialog"`), which fixes focus slipping behind it. |
| Staff PIN | Optional, 4 digits, set from the staff menu (it must be typed twice). Stored as `{ salt, hash }`: a random salt and a 2,000-round FNV-1a hash, never the digits. Since the Lumen Bay rewrite the salt comes from `crypto.getRandomValues`. Three wrong tries lock the keypad for 60 seconds (kept in local storage, so a reload doesn't reset it). Leaving the staff menu any way locks it again. **This is a deterrent, not a security boundary:** four digits are guessable offline by anyone who can read local storage, and anyone with the browser's developer tools or the right to clear its data can remove the PIN. It protects nothing valuable: the worst a visitor could do inside is change settings, export or clear the booth's scores. Kiosk mode stays the real protection for a booth. |
| QR codes | Made in the page by the game's own encoder (byte mode, level L, versions 1 to 10) from the doc links already in the game's fixed fact strings. Nothing from the player or the URL is ever encoded. The SVG is built with `createElementNS` and `setAttribute` (numbers and a path string only), not `innerHTML`. The encoder is tested against `qrencode` module for module. No network: a visitor's phone opens docs.redhat.com itself, not the booth. |
| Network | Still none. |

The booth-mode note above ("there is no PIN") is superseded by the staff PIN row here.

## Addendum, 2026-12-16: case files and the case review

| Area | How it's handled |
| --- | --- |
| New content | Case files, case updates, breach consequences, fix steps and 32 review questions are fixed strings in the game. The case file, the review explanation and the case update are rendered with `innerHTML` from those fixed strings only, the same as the existing intro and fact cards; answer buttons, kickers and questions use `textContent`. Nothing from the player, the URL or storage is ever written into the page as HTML. |
| New data at rest | Two booleans in local storage: `hints` (colour hints, off by default) and `review` (the case review, on unless set to `false`). Read as strict comparisons, so any other value falls back to the default. |
| Randomness | The review picks and shuffles questions with `Math.random`, kept apart from the seeded generator that drives the crates, so the crate sequence is unchanged. |
| Accessibility | Answers are real buttons in a labelled group; the first answer gets focus; a picked answer is marked with ✓ or ✗ as well as colour; the explanation is a `role="status"` region and is also spoken by the screen-reader announcer. Card focus no longer scrolls the card, and each card opens at its top, so a long case file is read from the start on short screens. |
| Network | Still none. |

## Addendum, 2026-12-17: the Lumen Bay rewrite

The game was rewritten as a 3D networking game. Everything above about the container worlds, their logos and their links no longer applies; booth mode, the staff PIN, the QR codes and the case review carry over as described. What changed:

| Area | How it's handled |
| --- | --- |
| Build | The game is now ES modules in `src/`, bundled with `rolldown` into one inline script by `tools/build.mjs`. The output is still one HTML file with no external resources. The build fails if the bundle (outside string literals) contains `fetch(`, `XMLHttpRequest`, `WebSocket`, `EventSource` or `sendBeacon`, so a three.js loader that could reach the network can't slip in. |
| Content Security Policy | The page sets `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'`. Inline script and style are needed because the game is one file; `connect-src 'none'` means the page can't make a network request even if code tried. The `learning` test also checks that no request leaves the page during play. |
| A03 Software supply chain | Three pinned dev dependencies: `puppeteer-core` (tests), `rolldown` (bundler) and `three` (3D, MIT licence). Only three.js ships, bundled into the HTML file at a fixed version; nothing is fetched at runtime. Dependabot and dependency review cover all three. |
| A05 Injection (XSS) | Every element is built with `createElement` and `textContent`; no game code writes `innerHTML`. Device labels in the 3D view are HTML elements filled with `textContent`. The values a player types in Engineer mode (addresses, ports, names) are parsed and checked by the simulator and shown back only as text. The leaderboard name keeps letters, digits, spaces and `. _ ' -`, up to 16 characters. In booth mode the name box always starts empty and the name isn't remembered. |
| Data at rest | One local storage key, `gatekeeper-lumen-bay`, holds settings, progress (the next level, the score, the Static meter), cleared hours, up to eight missed review questions, the best 100 scores and, in booth mode, the last 2,000 booth scores. All of it is read through a `try`/`catch` loader, so a corrupted value at worst resets progress. No personal data beyond the nickname a player types. |
| WebGL | The 3D view uses WebGL through three.js. If WebGL is blocked, the game says so and stays playable from the panels and the device list. No shaders or textures are loaded from outside the file; the city is built from code. |
| Links | The doc links open with `target="_blank" rel="noopener noreferrer"`, and become plain text with a QR code in booth mode. Every link is a fixed string in `src/facts.js`. |
| Accessibility and safety | Pause motion (M) and `prefers-reduced-motion` (motion starts paused) stop camera moves, packet animation and the districts' light-up fades. Every device in the 3D view can also be reached from the device list with the keyboard. |
| Network | Still none. |

## Addendum, 2026-12-17: attract mode

| Area | How it's handled |
| --- | --- |
| New inputs | Two URL parameters, read as strict comparisons: `demo` (`1` starts the demo and loops it) and `label` (`0` hides the label). Any other value is ignored. Nothing from the URL is written into the page. |
| Data at rest | None added. While the demo runs, `save()` in `src/store.js` returns without writing (one `demoActive` flag), and the in-memory settings are put back from a copy taken when the demo started, so a demo can't change scores, progress, the missed-question queue or settings. The `booth` test checks that localStorage, sessionStorage and cookies are byte-identical before and after a demo. |
| Inputs during a demo | The first trusted key, pointer, touch, wheel or gamepad press ends the demo; it and the rest of that press (keyup, mouseup, click, within one second) are stopped in the capture phase with `preventDefault` and `stopImmediatePropagation`, so it can't start a game or press a title button. The demo's own clicks are untrusted `click()` calls on the game's own buttons, so they are never mistaken for a player. |
| Robustness | Leaving a level while packets are in flight (the demo ending, or a restart) now resolves the packets the scene drops and ends that run quietly, instead of leaving the Run button busy. |
| Accessibility and safety | The demo never starts by itself with Pause motion or `prefers-reduced-motion`; the label is a `role="status"` region with AA contrast in both themes; the demo is muted. |
| Network | Still none. |
