// The booth's QR codes: the game's own encoder must match the system's qrencode (libqrencode)
// module for module, for every documentation link in the game and a few edge sizes.
// Needs qrencode on the PATH (Fedora: dnf install qrencode).
const { execFileSync } = require('child_process');
const { browser, page, check, done } = require('./lib.cjs');
const reference = (text) => execFileSync('qrencode', ['-8', '-l', 'L', '-m', '0', '-t', 'ASCII', '-o', '-', text], { encoding: 'utf8' })
  .split('\n').filter((l) => l.length).map((l) => Array.from({ length: l.length / 2 }, (_, i) => l[i * 2] === '#'));
(async () => {
  const b = await browser();
  const p = await page(b, {});
  const urls = await p.evaluate(() => [...new Set([...Object.values(GK.FACTS).flatMap((f) => f.src.map((s) => s[1])), ...GK.NEXT.map((n) => n[1])])]);
  const extra = ['A', 'x'.repeat(17), 'x'.repeat(18), 'x'.repeat(32), 'x'.repeat(53), 'x'.repeat(106), 'x'.repeat(152), 'x'.repeat(190), 'x'.repeat(228), 'x'.repeat(271), 'Gatekeeper · Lumen Bay 🙂'];
  for (const text of [...urls, ...extra]) {
    const ref = reference(text);
    const out = await p.evaluate((t, n) => { const res = []; for (let m = 0; m < 8; m++) { const q = GK.QR.encode(t, m); res.push(q && q.size === n ? q.mod.map((r) => r.map((x) => (x ? 1 : 0)).join('')).join('/') : null); } const free = GK.QR.encode(t); return { forced: res, free: free && { size: free.size, version: free.version } }; }, text, ref.length);
    const refStr = ref.map((r) => r.map((x) => (x ? 1 : 0)).join('')).join('/');
    const m = out.forced.indexOf(refStr);
    check(m >= 0 && out.free && out.free.size === ref.length, `${text.length} chars → version ${out.free && out.free.version} matches qrencode${m >= 0 ? ` with mask ${m}` : ''}: ${text.slice(0, 70)}`);
  }
  check(await p.evaluate(() => GK.QR.encode('x'.repeat(272)) === null), 'text too long for version 10 returns null instead of a broken code');
  check(await p.evaluate(() => { const s = GK.qrSvg('https://example.com/'); return s && s.querySelector('rect').getAttribute('fill') === '#ffffff' && s.querySelector('path').getAttribute('fill') === '#000000'; }), 'QR codes are black on white in both themes, so phones read them');
  check(!p.errs.length, `no page errors ${p.errs.join(' | ')}`);
  await b.close(); done();
})().catch((e) => { console.error(e); process.exit(1); });
