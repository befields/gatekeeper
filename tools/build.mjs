// Build gatekeeper.html (the Red Hat edition) from src/: bundle the game with rolldown,
// then inline it, the embedded fonts and the edition settings into one offline HTML file.
// Then tools/brand.cjs writes gatekeeper-open.html, the general edition.
//
//   node tools/build.mjs
import { rolldown } from 'rolldown';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = (f) => path.join(ROOT, 'src', f);

const bundle = await rolldown({ input: src('game.js'), treeshake: true, logLevel: 'warn' });
const { output } = await bundle.generate({ format: 'iife', minify: true });
await bundle.close();
let js = output[0].code;
if (/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource/.test(js.replace(/["'`][^"'`]*["'`]/g, ''))) {
  // three.js has loaders that use fetch; the game imports none of them, so they must have been tree-shaken away.
  const hits = js.match(/.{40}\bfetch\(.{40}/g) || [];
  if (hits.length) { console.error('build: the bundle contains network calls:\n' + hits.join('\n')); process.exit(1); }
}
js = js.replace(/<\/script/gi, '<\\/script');

const logo = readFileSync(src('assets/rh-logo.txt'), 'utf8').trim().split('\n');
const edition = `window.GK_EDITION={name:'redhat',logo:${JSON.stringify(logo)}};`;
let html = readFileSync(src('index.html'), 'utf8');
const put = (marker, text) => { const n = html.split(marker).length - 1; if (n !== 1) { console.error(`build: ${marker} found ${n} times`); process.exit(1); } html = html.replace(marker, () => text); };
put('/*@FONTS@*/', readFileSync(src('assets/fonts.css'), 'utf8').trim());
put('/*@EDITION@*/', edition);
put('/*@GAME@*/', js);
writeFileSync(path.join(ROOT, 'gatekeeper.html'), html);
console.log(`wrote gatekeeper.html (${Math.round(html.length / 1024)} KB)`);
execFileSync(process.execPath, [path.join(ROOT, 'tools/brand.cjs')], { stdio: 'inherit' });
