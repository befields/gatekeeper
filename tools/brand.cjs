#!/usr/bin/env node
// Make the general (unbranded) edition of Gatekeeper.
//
// gatekeeper.html is the Red Hat edition and stays the source of truth. This script
// writes gatekeeper-open.html: the same game without Red Hat logos or Red Hat wording in
// the game's own branding. Facts that name Red Hat products stay, because
// they are facts about those products. Characters keep their red hats.
//
//   node tools/brand.cjs          write gatekeeper-open.html
//   node tools/brand.cjs --check  fail if gatekeeper-open.html is out of date
//
// Each rule must match exactly once, so a change to gatekeeper.html that breaks a
// rule stops the script instead of silently shipping a logo.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'gatekeeper.html');
const OUT = path.join(ROOT, 'gatekeeper-open.html');

// [match (string or RegExp), replacement]
const RULES = [
  // All official logos (Red Hat and product logos): drop the embedded SVGs.
  [/const LOGOS = \{\n  rh: \[[^\n]*\n  tas: [^\n]*\n  acs: [^\n]*\n  ocp: [^\n]*\n  pipe: [^\n]*\n\};\nfunction logo\(k, cls, alt\) \{[^\n]*\}/,
   'const LOGOS = {};\nfunction logo() { return \'\'; } // general edition: no logos'],
  ['// ================= brand: official Red Hat logos (reverse on dark, standard on light) =================',
   '// ================= brand: general edition, no logos ================='],
  ['<title>Gatekeeper · A Red Hat arcade game</title>', '<title>Gatekeeper · An open source arcade game</title>'],
  ['<h2 class="sr">Gatekeeper, a Red Hat container supply-chain arcade game</h2>',
   '<h2 class="sr">Gatekeeper, a container supply-chain arcade game</h2>'],
  ['hold the top-left corner (where the Red Hat logo and the score are)', 'hold the top-left corner (where the score is)'],
];

function build() {
  let s = fs.readFileSync(SRC, 'utf8');
  for (const [m, rep] of RULES) {
    const rx = m instanceof RegExp ? new RegExp(m.source, m.flags.replace('g', '') + 'g')
      : new RegExp(m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
    const n = (s.match(rx) || []).length;
    if (n !== 1) { console.error(`brand.cjs: rule matched ${n} times, expected 1: ${String(m).slice(0, 80)}`); process.exit(1); }
    s = s.replace(rx, () => rep);
  }
  for (const bad of ['svg+xml']) {
    if (s.includes(bad)) { console.error(`brand.cjs: still contains ${bad}`); process.exit(1); }
  }
  return s;
}

const out = build();
if (process.argv.includes('--check')) {
  const ok = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === out;
  console.log(ok ? 'gatekeeper-open.html is up to date' : 'gatekeeper-open.html is out of date');
  process.exit(ok ? 0 : 1);
}
fs.writeFileSync(OUT, out);
console.log('wrote gatekeeper-open.html');
