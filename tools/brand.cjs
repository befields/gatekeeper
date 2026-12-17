#!/usr/bin/env node
// Make the general (unbranded) edition of Gatekeeper: Lumen Bay.
//
// gatekeeper.html is the Red Hat edition, built from src/ by tools/build.mjs. This script
// writes gatekeeper-open.html: the same game without the Red Hat logo, with the upstream
// project names (Ansible, OKD) where the Red Hat edition names Red Hat products.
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
  // The edition settings: the Red Hat logo goes, and product names switch to the upstream projects.
  [/window\.GK_EDITION=\{name:'redhat',logo:\["data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+","data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+"\]\};/,
   "window.GK_EDITION={name:'open',logo:null};"],
  ['<title>Gatekeeper: Lumen Bay · A Red Hat arcade game</title>', '<title>Gatekeeper: Lumen Bay · An open source arcade game</title>'],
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
