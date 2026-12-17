# Notices

## Red Hat fonts

`gatekeeper.html` and `gatekeeper-open.html` embed **Red Hat Display** (Bold, Black) and **Red Hat Text** (Medium, Bold), unchanged, as published by Red Hat. They are licensed under the SIL Open Font License 1.1, with Reserved Font Name "Red Hat"; see [`licenses/Red-Hat-fonts-OFL.txt`](licenses/Red-Hat-fonts-OFL.txt).

## Red Hat logo

The Red Hat edition, `gatekeeper.html`, shows the official Red Hat logo, unchanged, in the reverse version on dark and the standard version on light. It is a trademark of Red Hat, Inc., used under Red Hat's brand standards, and isn't covered by any license of this repository. The general edition, `gatekeeper-open.html`, leaves it out.

## three.js

Both editions bundle [three.js](https://threejs.org/) (the `three` package, version 0.187.0) for the 3D city. It is licensed under the MIT License; see [`licenses/three.js-LICENSE`](licenses/three.js-LICENSE). Its licence comment is kept in the built files. One change is made at build time: `generateUUID()` draws its random numbers from Web Crypto (`crypto.getRandomValues`) instead of `Math.random()` (see `tools/build.mjs`).

## Everything else

The game code, the 3D city, the levels, the icon and the music are original work made for this game.

## Licence

The code, original art, music, sound effects, levels and text in this repository are licensed under the Apache License 2.0 (see `LICENSE`). These are not covered by it and keep their own terms:
- the official Red Hat logo (a Red Hat trademark);
- the Red Hat Display and Red Hat Text fonts (SIL Open Font License 1.1, see `licenses/`);
- three.js (MIT License, see `licenses/`).
