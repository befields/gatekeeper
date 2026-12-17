// Captures the four README screenshots from the built game in headless Chrome:
// title, gameplay, learning (a why card) and results (the end screen).
// Usage: node tools/readme-shots.cjs [out-dir]   (PNG files; then, for each one,
//   magick out/<name>.png -resize 1280x -strip -quality 82 docs/screenshots/<name>.webp)
// GK_FILE picks another copy of the game; CHROME_PATH another Chrome.
const fs = require('fs');
const path = require('path');
const { browser, page, wait, solve } = require('../tests/lib.cjs');

const OUT = path.resolve(process.argv[2] || 'shots');
const W = 1280, H = 800;
const settle = async (p, ms = 1500) => { await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await wait(ms); };
const shot = async (p, name) => { await settle(p); await p.screenshot({ path: path.join(OUT, name + '.png') }); console.log('wrote ' + name + '.png'); };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await browser();
  try {
    // 1. the title screen, as a new player sees it
    let p = await page(b, { motion: 'on', theme: 'dark' }, { w: W, h: H });
    await shot(p, 'title');
    await p.close();

    // 2. gameplay: Market Row with traffic on its way through the network
    p = await page(b, { motion: 'on', theme: 'dark' }, { w: W, h: H });
    await p.evaluate(() => { GK.newRun('story'); GK.startLevel('2-1'); document.getElementById('screen').hidden = true; });
    await settle(p, 800);
    await p.evaluate((id) => { const L = GK.levelById(id); for (const a of L.solution) GK.act(a); GK.run().catch(() => {}); }, '2-1');
    await wait(900);
    await p.screenshot({ path: path.join(OUT, 'gameplay.png') }); console.log('wrote gameplay.png');
    await p.close();

    // 3. learning: a failed run's why card in the first hour
    p = await page(b, { motion: 'on', theme: 'dark' }, { w: W, h: H });
    await p.evaluate(() => { GK.newRun('story'); GK.startLevel('1-1'); });
    await p.evaluate(() => GK.run());
    for (let t = 0; t < 60 && await p.evaluate(() => GK.busy()); t++) await wait(100);
    await shot(p, 'learning');
    await p.close();

    // 4. results: two hours played for real, then the end screen
    p = await page(b, { motion: 'on', theme: 'dark' }, { w: W, h: H });
    await p.evaluate(() => GK.newRun('story'));
    for (const id of ['1-1', '1-2', '1-3', '2-1', '2-2', '2-3']) {
      await solve(p, id);
      await p.evaluate(() => { document.getElementById('screen').hidden = true; });
    }
    await p.evaluate(() => { GK.S.hoursDone.add(1); GK.S.hoursDone.add(2); GK.end('quit'); });
    await shot(p, 'results');
    await p.close();
  } finally { await b.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
