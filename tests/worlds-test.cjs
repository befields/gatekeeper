// worlds: the simulator's own checks (every level, every lesson), then each hour in the browser:
// its intro says what you'll learn, its levels load, and the city map lights districts as hours clear.
const { execFileSync } = require('child_process');
const path = require('path');
const { browser, page, wait, check, clickCard, cardText, done } = require('./lib.cjs');
(async () => {
  let simOk = true; try { console.log(execFileSync(process.execPath, [path.join(__dirname, 'sim-test.cjs')], { encoding: 'utf8' }).trim().split('\n').slice(-3).join('\n')); } catch (e) { simOk = false; console.log(e.stdout); }
  check(simOk, 'the simulator tests pass (tests/sim-test.cjs)');
  const b = await browser();
  const p = await page(b, {});
  const hours = await p.evaluate(() => GK.HOURS.map((h) => ({ n: h.n, name: h.name, learn: h.learn })));
  for (const hr of hours) {
    await p.evaluate((n) => { GK.newRun('practice'); }, hr.n);
    await p.evaluate(() => GK.title()); await wait(50);
    await clickCard(p, /City map/); await wait(50);
    const t = await cardText(p);
    check(t.includes(hr.name), `the city map lists ${hr.name}`);
    await p.evaluate((n) => { const s = JSON.parse(localStorage.getItem('gatekeeper-lumen-bay')); }, hr.n);
  }
  const p2 = await page(b, { allHours: true });
  for (const hr of hours) {
    await p2.evaluate(() => GK.title()); await clickCard(p2, /City map/); await wait(50);
    await p2.evaluate((name) => [...document.querySelectorAll('#card .hourlist button')].find((b) => b.textContent.includes(name)).click(), hr.name); await wait(100);
    const t = await cardText(p2);
    check(t.includes(`In ${hr.name} you’ll learn to:`) && hr.learn.every((l) => t.includes(l)), `${hr.name}: the intro lists all ${hr.learn.length} things you'll learn`);
    await clickCard(p2, /^Go$/); await wait(200);
    const lv = await p2.evaluate(() => ({ id: GK.S.level.id, goal: document.getElementById('goal').textContent, radio: document.getElementById('radio').textContent }));
    check(lv.id.startsWith(hr.n + '-') && lv.goal.length > 20 && lv.radio.length > 20, `${hr.name}: level ${lv.id} loads with its goal and Marlo's radio`);
  }
  check(!p.errs.length, `no page errors ${p.errs.join(' | ')}`);
  // districts light up on the map as hours are cleared
  const q = await page(b, { cleared: [1, 2, 3] });
  await clickCard(q, /City map/); await wait(50);
  const online = await q.evaluate(() => [...document.querySelectorAll('#card .hourlist button')].filter((b) => /online ✓/.test(b.textContent)).length);
  check(online === 3, `three cleared hours show online on the map (${online})`);
  const open = await q.evaluate(() => [...document.querySelectorAll('#card .hourlist button')].filter((b) => !b.disabled).length);
  check(open === 4, `cleared hours and the next one can be played (${open}); later hours stay dark`);
  await b.close(); done();
})().catch((e) => { console.error(e); process.exit(1); });
