// The booth's QR codes: the game's own encoder must match the system's qrencode (libqrencode)
// module for module, for every documentation link on the fact cards and a few edge sizes.
// Needs qrencode on the PATH (Fedora: dnf install qrencode).
const puppeteer = require('puppeteer-core');
const { execFileSync } = require('child_process');
const path = require('path');
const file = 'file://' + (process.env.GK_FILE || path.join(__dirname, '..', 'gatekeeper.html'));
const fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
// qrencode in 8-bit (byte) mode, level L, smallest version, no margin, as rows of booleans
const reference = (text) => execFileSync('qrencode', ['-8', '-l', 'L', '-m', '0', '-t', 'ASCII', '-o', '-', text], { encoding: 'utf8' })
  .split('\n').filter((l) => l.length).map((l) => Array.from({ length: l.length / 2 }, (_, i) => l[i * 2] === '#'));

(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: 'new' });
  const p = await b.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(file + '?booth=off');
  const urls = await p.evaluate(() => [...new Set(Object.values(FACT).flatMap((f) => [...f.matchAll(/href="([^"]+)"/g)].map((m) => m[1])))]);
  const extra = ['A', 'x'.repeat(17), 'x'.repeat(18), 'x'.repeat(32), 'x'.repeat(53), 'x'.repeat(106), 'x'.repeat(152), 'x'.repeat(190), 'x'.repeat(228), 'x'.repeat(271), 'Gatekeeper · Red Hat 🙂'];
  for (const text of [...urls, ...extra]) {
    const ref = reference(text);
    // find the mask qrencode chose, then force ours to it: every module must then match exactly
    const out = await p.evaluate((t, n) => { const res = []; for (let m = 0; m < 8; m++) { const q = QR.encode(t, m); res.push(q && q.size === n ? q.mod.map((r) => r.map((x) => (x ? 1 : 0)).join('')).join('/') : null); } const free = QR.encode(t); return { forced: res, free: free && { size: free.size, version: free.version } }; }, text, ref.length);
    const refStr = ref.map((r) => r.map((x) => (x ? 1 : 0)).join('')).join('/');
    const m = out.forced.indexOf(refStr);
    check(m >= 0 && out.free && out.free.size === ref.length, `${text.length} chars → version ${out.free && out.free.version} (${ref.length}×${ref.length}) matches qrencode${m >= 0 ? ` with mask ${m}` : ''}: ${text.slice(0, 60)}`);
  }
  check(await p.evaluate(() => QR.encode('x'.repeat(272)) === null), 'text too long for version 10 returns null instead of a broken code');
  // booth fact cards get one QR code per fact, with a caption
  await p.evaluate(() => { setBooth(true); }); 
  const n = await p.evaluate(() => { const ul = factList(['scc', 'images', 'runtime']); return { lis: ul.querySelectorAll('li').length, qrs: ul.querySelectorAll('figure.qr svg path').length, links: ul.querySelectorAll('a').length }; });
  check(n.lis === 3 && n.qrs === 3 && n.links === 0, `booth fact cards: ${n.qrs} QR codes for ${n.lis} facts, no outbound links`);
  await p.evaluate(() => { setBooth(false); });
  const n2 = await p.evaluate(() => { const ul = factList(['pss']); return { qrs: ul.querySelectorAll('figure.qr').length, links: ul.querySelectorAll('a').length }; });
  check(n2.qrs === 0 && n2.links === 1, 'outside booth mode the fact cards keep their links and show no QR codes');
  await b.close();
  check(!errs.length, `no page errors${errs.length ? ': ' + errs.join(' | ') : ''}`);
  console.log(fails.length ? `\n${fails.length} failed` : '\nall QR checks passed');
  if (fails.length) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });
