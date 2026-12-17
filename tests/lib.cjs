// Shared helpers for the browser tests: headless Chrome with software WebGL, a fresh page per check.
const puppeteer = require('puppeteer-core');
const path = require('path');
const FILE = process.env.GK_FILE || path.join(__dirname, '..', 'gatekeeper.html');
const url = (q = '') => 'file://' + FILE + q;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
async function browser() {
  return puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
}
// A page with a given saved state. Records page errors and console errors.
async function page(b, store = {}, { q = '', w = 1366, h = 800, media = [] } = {}) {
  const p = await b.newPage(); p.errs = [];
  p.on('pageerror', (e) => p.errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') p.errs.push(m.text()); });
  await p.setViewport({ width: w, height: h });
  if (media.length) await p.emulateMediaFeatures(media);
  await p.evaluateOnNewDocument((s) => { if (sessionStorage.getItem('gk-init')) return; sessionStorage.setItem('gk-init', '1'); if (s) localStorage.setItem('gatekeeper-lumen-bay', JSON.stringify(s)); else localStorage.removeItem('gatekeeper-lumen-bay'); }, store === null ? null : { music: false, sfx: false, motion: 'paused', ...store });
  await p.goto(url(q)); await wait(700);
  return p;
}
// Click the button in the open card whose text matches.
const clickCard = (p, re) => p.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('#card button')].find((x) => r.test(x.textContent)); if (!b) return false; b.click(); return true; }, re.source);
const cardText = (p) => p.evaluate(() => (document.getElementById('screen').hidden ? '' : document.getElementById('card').textContent));
// Solve a level through the same actions a player takes, and finish it (twist included).
const SOLVE = async (id) => {
  const sl = (ms) => new Promise((r) => setTimeout(r, ms));
  const cta = () => { const c = document.querySelector('#card .cta'); if (c) c.click(); };
  const L = GK.levelById(id);
  GK.startLevel(id); await sl(50);
  if (L.kind === 'playbook') GK.setPlay({ ...L.solution, vlans: L.solution.vlans.map((v) => ({ ...v })) });
  else if (L.kind === 'openshift') GK.setOs({ route: 'web', select: 'db', from: 'web', port: '5432' });
  else if (L.kind === 'gate') { if (L.live) GK.setEda({ ...L.solution.eda, on: true }); else GK.setFw({ services: L.solution.services.slice(), rich: L.solution.rich.map((r) => ({ ...r })) }); }
  else for (const a of L.solution) GK.act(a);
  if (L.kind === 'playbook') {
    await GK.run(); await sl(50);
    for (let k = 0; k < 2; k++) { const right = [...document.querySelectorAll('#card .answer')].find((b) => /changed=0|only/.test(b.textContent)); right.click(); await sl(20); cta(); await sl(50); if (k === 0) { await GK.run(); await sl(50); } }
    for (let t = 0; t < 60 && GK.card() !== 'levelEnd'; t++) await sl(50);
    return GK.card();
  }
  if (L.live) { for (let w = 0; w < 3; w++) { if (GK.card() === 'wave') cta(); await GK.run(); for (let t = 0; t < 1200 && GK.S.liveOn; t++) await sl(100); } return GK.card(); }
  await GK.run(); await sl(50);
  if (GK.card() === 'twist') { cta(); await sl(100); for (let t = 0; t < 40 && GK.busy(); t++) await sl(50); if (GK.card() !== 'why') return 'twist did not fail'; cta(); for (const a of L.fix) GK.act(a); await GK.run(); await sl(50); }
  return GK.card();
};
function done() { console.log(fails.length ? `\n${fails.length} failed:\n${fails.join('\n')}` : '\nall passed'); if (fails.length) process.exitCode = 1; }
module.exports = { browser, page, wait, check, fails, clickCard, cardText, SOLVE, done, url, FILE };
