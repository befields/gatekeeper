<div align="center">

<img src="docs/screenshots/title.webp" alt="Gatekeeper: Lumen Bay title screen in dark mode: the game's name over the darkened 3D city, the storm story in two lines, What you'll learn as the eight districts and their network layers, and the Start the night shift, How to play, City map, Field guide, Leaderboard and Sound buttons" width="800">

# Gatekeeper: Lumen Bay

**A storm took the city offline. You're the network engineer on the night shift: bring it back, district by district, and hold the Gate until sunrise.**

[![Play in your browser](https://img.shields.io/badge/play-in_your_browser-ee0000)](https://befields.github.io/arcade-remix/#play=gatekeeper)
[![Licence: Apache-2.0](https://img.shields.io/badge/licence-Apache--2.0-blue)](LICENSE)
[![One HTML file](https://img.shields.io/badge/one-HTML_file-555)](gatekeeper.html)
[![Works offline](https://img.shields.io/badge/works-offline-2e7d32)](#run-build-test)

### [▶ Play now](https://befields.github.io/arcade-remix/#play=gatekeeper)

</div>

## What it is

Lumen Bay goes dark at 10 p.m., and you have until sunrise. Each hour is one district of a 3D city and one layer of the network, from copper cables at the harbour to firewalls at the Gate. You build it, run real traffic through it, and when a packet dies you see exactly where, and why. Then Static, the botnet that rode in with the storm, comes for the Gate.

## What you'll learn

- Cables, link lights, switches, MAC addresses and VLANs, and how to stop a broadcast storm.
- IP addresses, masks, DHCP, routers, default gateways and TTL.
- Ports, TCP and UDP, DNS records, and spotting a fake site by its TLS certificate.
- Configuring many switches at once with an Ansible playbook, and fencing an app with an OpenShift NetworkPolicy.
- firewalld zones and rich rules, and blocking attackers automatically with Event-Driven Ansible.

<details>
<summary>Every hour's objectives, as the game shows them</summary>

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

</details>

Every fact has its source in the in-game **Field guide** and in [`docs/facts.md`](docs/facts.md).

## How to play

| Do this | Keyboard | Mouse or touch | Gamepad |
| --- | --- | --- | --- |
| Pick a device, cable or pad | Tab, then Enter or Space | Click or tap it, or use the device list | D-pad, then A |
| Run traffic | R | Run traffic | Y |
| Pause menu (How to play, Field guide) | Esc | ☰, top right | Start |
| Turn or zoom the city | | Drag; pinch or scroll | |
| Light or dark, Pause motion | L, M | Buttons, top right | |
| Sound effects, music | O, Shift+O | Buttons, top right | |

**The goal:** get every traffic ticket through, read the why card when a run fails, and pass the case review. Three levels make an hour, eight hours make the night, and too many failed runs hand the city to Static. **Modes:** *Apprentice* picks values from lists, *Engineer* has you type them, and **Night Shift** is a 120-second rush of broken networks. **Attract mode:** leave the title alone for 20 seconds and the game plays its first two levels by itself; any key, click, tap or gamepad button takes you back to the title. `?demo=1` starts it at once and loops it, and `&label=0` hides its DEMO label. Stars, twists, the finale, attract mode and booth mode: [`docs/playing.md`](docs/playing.md).

## Screenshots

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/gameplay.webp" alt="Hour 2, Market Row in 3D at night: a switch in the middle of the street cabled to three card readers and the bank kiosk, packets glowing on their way, the radio and the traffic tickets on the left, the device list on the right"><br><sub>Build it, then run real traffic</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/learning.webp" alt="A why card after a failed run at the harbour: the customs gate isn't plugged into anything, where it stopped, what to check, and the fact that copper Ethernet stops at 100 m with its source"><br><sub>A failed run says what broke, and why</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/results.webp" alt="The end screen after two hours: 1,800 points, five You can now lines about links, switches and VLANs, the next district, and links to the documentation"><br><sub>The end screen: what you can now do</sub></td>
  </tr>
</table>

## Editions

The Red Hat edition (`gatekeeper.html`) shows the official Red Hat logo and Red Hat product names; the general edition (`gatekeeper-open.html`) has no logo and uses community names (Linux, OKD, Ansible).

## Run, build, test

Open `gatekeeper.html` in a browser to play: no server, no network. To change it, edit `src/` and rebuild:

```bash
npm ci
npm run build           # src/ → gatekeeper.html, then gatekeeper-open.html
npm test                # every test group in headless Chrome
npm run test:sim        # the network simulator alone, in Node
tools/install-linux.sh  # Linux launchers: Gatekeeper and Gatekeeper Booth
```

Test groups, how it's made and the repo layout: [`docs/development.md`](docs/development.md). To help, read [`CONTRIBUTING.md`](CONTRIBUTING.md); to report a security problem, see [`SECURITY.md`](SECURITY.md).

## Part of the Arcade Remix

One of the games in the [Red Hat Arcade Remix](https://befields.github.io/arcade-remix/): small open source games about Red Hat and open source tech that you play in the browser.

## Credits and license

Created by Benny Fields, with the help of AI tools.

Apache License 2.0 for the code and original content (see [`LICENSE`](LICENSE)). The game code, the 3D city, the levels, the icon and the music are original work made for this game. These keep their own terms (details in [`NOTICE.md`](NOTICE.md)):

- the official Red Hat logo (a Red Hat trademark), in the Red Hat edition only;
- the Red Hat Display and Red Hat Text fonts (SIL Open Font License 1.1, see `licenses/`);
- [three.js](https://threejs.org/), bundled into the game (MIT licence, see `licenses/three.js-LICENSE`).
