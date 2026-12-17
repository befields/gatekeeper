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
| Staff PIN | Optional, 4 digits, set from the staff menu (it must be typed twice). Stored as `{ salt, hash }`: a random salt and a 2,000-round FNV-1a hash, never the digits. Three wrong tries lock the keypad for 60 seconds (kept in local storage, so a reload doesn't reset it). Leaving the staff menu any way locks it again. **This is a deterrent, not a security boundary:** four digits are guessable offline by anyone who can read local storage, and anyone with the browser's developer tools or the right to clear its data can remove the PIN. It protects nothing valuable: the worst a visitor could do inside is change settings, export or clear the booth's scores. Kiosk mode stays the real protection for a booth. |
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

## Addendum, 2026-12-16: the networking rebuild

| Area | How it's handled |
| --- | --- |
| New content | Labels, wall-table rows, why cards, case files, help-desk tickets and review questions are fixed strings in the game, filled with numbers the game picks itself. Every address is a documentation address (RFC 5737, RFC 9542, example.com). Labels and table rows are built with `textContent`; the why card and the misses list pass their text through `esc()` before it goes into HTML. |
| Logos | The four product logos the pod security version carried are gone; only the Red Hat logo remains in the Red Hat edition, and the general edition has none. |
| New data at rest | One boolean in local storage, `expert` (off unless set to `true`, read with a strict comparison). Leaderboard entries can carry `expert: true`. The `hints` setting is no longer read. |
| Links | The fact links (RFC Editor, ITU, IEEE 802, IANA, firewalld.org, kernel.org) open with `target="_blank" rel="noopener"` and become plain text with a QR code in booth mode. |
| Network | Still none. |
