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
// Wait until the game has started (it sets window.GK last), not a guessed number of milliseconds:
// on a slow machine the 1 MB page and its software-rendered 3D view take longer to start.
async function ready(p) { await p.waitForFunction(() => window.GK && document.getElementById('screen'), { timeout: 20000 }); await wait(100); }
async function page(b, store = {}, { q = '', w = 1366, h = 800, media = [] } = {}) {
  const p = await b.newPage(); p.errs = [];
  p.on('pageerror', (e) => p.errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') p.errs.push(m.text()); });
  await p.setViewport({ width: w, height: h });
  if (media.length) await p.emulateMediaFeatures(media);
  // Seed the saved state before the game's first load only: the script is removed once the page is up,
  // so a reload keeps whatever the game saved (it doesn't depend on sessionStorage surviving a reload).
  const seed = await p.evaluateOnNewDocument((s) => { if (s) localStorage.setItem('gatekeeper-lumen-bay', JSON.stringify(s)); else localStorage.removeItem('gatekeeper-lumen-bay'); }, store === null ? null : { music: false, sfx: false, motion: 'paused', ...store });
  await p.goto(url(q)); await p.removeScriptToEvaluateOnNewDocument(seed.identifier); await ready(p);
  return p;
}
// Click the button in the open card whose text matches.
const clickCard = (p, re) => p.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('#card button')].find((x) => r.test(x.textContent)); if (!b) return false; b.click(); return true; }, re.source);
const cardText = (p) => p.evaluate(() => (document.getElementById('screen').hidden ? '' : document.getElementById('card').textContent));
// Solve a level through the same actions a player takes, and finish it (twist included).
const SOLVE = async (id, nextWave = false) => {
  const sl = (ms) => new Promise((r) => setTimeout(r, ms));
  const cta = () => { const c = document.querySelector('#card .cta'); if (c) c.click(); };
  const L = GK.levelById(id);
  // a live wave: start it and return once it is running; solve() waits for it to end with short polls
  if (L.live && nextWave) { if (GK.card() === 'wave') cta(); GK.run().catch(() => {}); for (let t = 0; t < 40 && !GK.S.liveOn; t++) await sl(50); return GK.S.liveOn; }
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
  // the finale's waves run from solve(), so no single browser call lasts for minutes
  if (L.live) return 'live';
  await GK.run(); await sl(50);
  if (GK.card() === 'twist') { cta(); await sl(100); for (let t = 0; t < 40 && GK.busy(); t++) await sl(50); if (GK.card() !== 'why') return 'twist did not fail'; cta(); for (const a of L.fix) GK.act(a); await GK.run(); await sl(50); }
  return GK.card();
};

// In-page: every visible piece of text, and every option of every select, against what is actually behind it.
// Returns a list of problems: text below WCAG AA contrast (4.5:1, or 3:1 for large text).
const LEGIBLE = () => {
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return [0, 0, 0, 0]; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; };
  const over = (top, bot) => { const a = top[3]; return [top[0] * a + bot[0] * (1 - a), top[1] * a + bot[1] * (1 - a), top[2] * a + bot[2] * (1 - a), 1]; };
  const lum = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const root = parse(getComputedStyle(document.body).backgroundColor)[3] ? parse(getComputedStyle(document.body).backgroundColor) : (document.documentElement.dataset.theme === 'light' ? [223, 231, 243, 1] : [5, 10, 22, 1]);
  // every colour the text can sit on: the backgrounds behind it, blended, and each stop of a gradient background
  const bgsOf = (el) => { const stack = []; let grad = null; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (!grad && /gradient/.test(cs.backgroundImage) && !/text/.test(cs.backgroundClip + (cs.webkitBackgroundClip || ''))) { grad = (cs.backgroundImage.match(/rgba?\([^)]+\)/g) || []).map(parse); if (grad.length && grad.every((g) => g[3] >= 1)) break; } const c = parse(cs.backgroundColor); if (c[3] > 0) { stack.push(c); if (c[3] >= 1) break; } } let bg = root; for (let i = stack.length - 1; i >= 0; i--) bg = over(stack[i], bg); return grad && grad.length ? grad.map((g) => over(g, bg)) : [bg]; };
  const bgOf = (el) => bgsOf(el)[0];
  const bad = [];
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    const el = t.parentElement; if (!t.textContent.trim() || !el || seen.has(el)) continue; seen.add(el);
    if (el.closest('option, script, style, .sr, [hidden], [aria-hidden=true], button:disabled, svg')) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    const col = parse(cs.color); if (col[3] === 0) continue; // gradient text (background-clip)
    const size = parseFloat(cs.fontSize), weight = +cs.fontWeight || 400;
    const need = size >= 24 || (size >= 18.66 && weight >= 700) ? 3 : 4.5, got = Math.min(...bgsOf(el).map((bg) => ratio(over(col, bg), bg)));
    if (got < need) bad.push(`${t.textContent.trim().slice(0, 40)} (${got.toFixed(2)})`);
  }
  for (const s of document.querySelectorAll('select')) {
    if (!s.offsetParent) continue;
    const scs = getComputedStyle(s), sbg = bgOf(s), sfg = over(parse(scs.color), sbg);
    if (ratio(sfg, sbg) < 4.5) bad.push(`select ${s.id || s.getAttribute('aria-label') || ''} (${ratio(sfg, sbg).toFixed(2)})`);
    const popup = /dark/.test(scs.colorScheme) ? [59, 59, 59, 1] : [255, 255, 255, 1]; // the browser's own list colour when an option sets none
    for (const o of s.options) { const cs = getComputedStyle(o), bg = over(parse(cs.backgroundColor), popup), fg = over(parse(cs.color), bg); if (ratio(fg, bg) < 4.5 && !o.disabled) bad.push(`option ${o.textContent.slice(0, 30)} (${ratio(fg, bg).toFixed(2)})`); }
  }
  // nothing sticks out of the side panels or the open card (a code block may scroll instead)
  for (const box of [document.getElementById('left'), document.getElementById('right'), document.getElementById('screen').hidden ? null : document.getElementById('card')]) {
    if (!box || !box.offsetParent) continue; const br = box.getBoundingClientRect();
    for (const el of box.querySelectorAll('button, select, input, span, small, a, p, li, h2, h3, h4')) {
      if (!el.offsetParent || el.closest('.cmd')) continue; const r = el.getBoundingClientRect(); if (!r.width) continue;
      if (r.right > br.right + 1 || r.left < br.left - 1) bad.push(`sticks out of ${box.id}: ${(el.textContent || el.tagName).trim().slice(0, 30)}`);
    }
  }
  return [...new Set(bad)].slice(0, 12);
};
// Solve a level from Node: one browser call per level, or per live wave in the finale.
async function solve(p, id) {
  const r = await p.evaluate(SOLVE, id, false);
  if (r !== 'live') return r;
  for (let w = 0; w < 3; w++) {
    if (!(await p.evaluate(SOLVE, id, true))) return `wave ${w + 1} did not start`;
    await p.waitForFunction(() => !GK.S.liveOn, { polling: 200, timeout: 150000 });
  }
  return p.evaluate(() => GK.card());
}
function done() { console.log(fails.length ? `\n${fails.length} failed:\n${fails.join('\n')}` : '\nall passed'); if (fails.length) process.exitCode = 1; }
module.exports = { browser, page, ready, wait, check, fails, clickCard, cardText, SOLVE, solve, LEGIBLE, done, url, FILE };
