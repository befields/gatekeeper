# Playing Gatekeeper: Lumen Bay

The full rules. The short version is in the [README](../README.md#how-to-play).

## How to play

1. **Read the radio.** Marlo, the day-shift engineer, tells you what's broken. The goal says what to do.
2. **Pick something.** Click a building, a device, a cable or a glowing pad in the city, or choose it from the device list.
3. **Build and set.** Place switches, routers and access points on pads, run cables, and set addresses, VLANs, routes, ports and DNS records. Everything costs budget; finishing under par earns a star. The inspector shows each change as the Linux command that would make it (`nmcli`, `bridge`, `sysctl`, `firewall-cmd`).
4. **Run traffic** (the Run button, or R). Each ticket is something the city needs to do, like "Customs gate clears a ship with the Harbor office". Packets travel through your network in 3D. A ticket that fails stops where it broke, and a **why card** says what broke, what to check and the fact behind it, with its source. It stays until you dismiss it.
5. **Fix it and run again.** Each failed run gives Static more of a foothold. Finish a level to push it back. If Static reaches 100%, it takes the city.
6. **Answer the case review.** After each level a question checks you understood. The options are shuffled, a wrong answer shows the right one and why, and a missed question comes back at the next review.

Three levels make an hour. In hours 1 to 6 the third level has a **twist**: once your network works, something breaks (a cable cut, a stray cable that makes a loop, a duplicate address) and you find it from the evidence. Hour 7 swaps the city for a playbook editor (write it, run it, then predict what a second run and a hand-made change will show) and an OpenShift cluster. Hour 8 ends in a live finale: three waves of traffic hit the Gate, your firewalld zone and rich rules decide what gets in, and your rulebook blocks scanners as they appear. Blocking every https source turns the city's customers away, so you lose that way too.

**Stars:** finish the level; spend no more than par; fail at most one run. **Modes:** *Apprentice* picks values from lists; *Engineer* has you type every value (addresses, ports, record names) and scores half as much again. **Continue** picks up where you left off. **The city map** lights each district as you clear it, and lets you practise any cleared hour. **Night Shift** (after hour 4) is a 120-second shift of broken networks: each one is a twist level already built and already broken, and three strikes end it.

**Controls:** Tab moves between controls, Enter or Space presses, R runs traffic, Esc opens the pause menu (with How to play and the Field guide). Drag the city to turn it, pinch or scroll to zoom. L switches light and dark, M pauses motion, O turns sound effects off and Shift+O the music. A gamepad works too: the d-pad moves, A presses, Y runs traffic, Start opens the menu.

## Attract mode

Leave the title screen alone for 20 seconds and the game plays itself, like an arcade cabinet: it opens the Harbor, cables the Customs gate and the Pier office, runs traffic, answers the case review, then does the next level (fiber for the far crane room, copper for the close warehouse). It plays through the game's real controls and takes about 40 seconds, then goes back to the title, and the 20 seconds start again. A **DEMO · press any key** label shows while it runs.

- **Any key, click, tap or gamepad button** ends it at once and goes back to the title. That press does nothing else: it doesn't start a game or press a button on the title.
- **Nothing is saved** while it runs (no score, progress, review answers or settings), and it makes **no sound**.
- **Pause motion or reduced motion** (`prefers-reduced-motion`): it never starts by itself.
- **`?demo=1`** at the end of the address starts it right away and loops it: two seconds of the title, then the demo, again and again. It's for recording the game or showing it on a screen, and it works with reduced motion too. Add **`&label=0`** to hide the label. After someone presses a key, the loop waits for the normal 20 seconds of quiet before it plays again.

It works in booth mode too: the demo plays from the attract screen and goes back to it.

## Leaderboard

Scores are saved on the device (the best 100, in the browser's local storage; the board shows the top 20), each with a name or nickname. **Export scores** saves them as JSON. Nothing is sent anywhere.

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
