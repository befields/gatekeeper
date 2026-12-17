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

// three.js names every object with generateUUID(), which draws on Math.random(). The game never uses
// those ids for anything secret, but code scanning reads them as security values, so the build draws
// them from Web Crypto instead. This is the only change made to three.js (see NOTICE.md).
const RAND = 'Math.random() * 0xffffffff | 0';
const cryptoUuid = {
  name: 'three-uuid-crypto',
  transform(code, id) {
    if (!/[\\/]three[\\/]build[\\/]three\.core\.js$/.test(id)) return null;
    const n = code.split(RAND).length - 1;
    if (n !== 4) throw new Error(`build: expected 4 Math.random() calls in three's generateUUID, found ${n}`);
    return code.replace('function generateUUID() {', 'function generateUUID() {\n\tconst _r = crypto.getRandomValues( new Int32Array( 4 ) );')
      .replace('const d0 = ' + RAND, 'const d0 = _r[ 0 ]').replace('const d1 = ' + RAND, 'const d1 = _r[ 1 ]')
      .replace('const d2 = ' + RAND, 'const d2 = _r[ 2 ]').replace('const d3 = ' + RAND, 'const d3 = _r[ 3 ]');
  },
};
const bundle = await rolldown({ input: src('game.js'), treeshake: true, logLevel: 'warn', plugins: [cryptoUuid] });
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
