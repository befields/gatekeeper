// booth: the attract screen, a booth run (four hours), the idle reset, name entry with the
// on-screen keyboard, today's board, the staff menu and its PIN.
const { browser, page, wait, check, clickCard, cardText, SOLVE, done } = require('./lib.cjs');
(async () => {
  const b = await browser();
  const p = await page(b, {}, { q: '?booth' });
  check(await p.evaluate(() => document.documentElement.dataset.booth === 'on'), '?booth turns booth mode on');
  check(/Tap to start/.test(await cardText(p)), 'the attract screen says how to start');
  await p.mouse.click(30, 300); await wait(200);
  check(/In The Harbor you’ll learn to/.test(await cardText(p)), 'a tap anywhere starts a booth game, which still says what you will learn');
  check(await p.evaluate(() => GK.S.kind === 'booth' && GK.S.list.join() === '1-1,3-1,5-1,8-1'), 'the booth run is four short levels: cables, addresses, ports, the Gate');
  await clickCard(p, /^Go$/); await wait(100);
  // idle: a countdown after 45 s, back to the start after 55 s
  await p.evaluate(() => GK.idle(46));
  await p.waitForFunction(() => !document.getElementById('idle').hidden, { timeout: 5000 }).catch(() => {});
  check(await p.evaluate(() => !document.getElementById('idle').hidden), 'after 45 s idle a countdown appears');
  await p.evaluate(() => GK.idle(56));
  // the idle reset runs on the next animation frame, which a slow software-rendered frame can delay: wait for it
  await p.waitForFunction(() => GK.S === null && /Tap to start|Tonight’s best/.test(document.getElementById('card').textContent), { timeout: 5000 }).catch(() => {});
  check(/Tap to start|Tonight’s best/.test(await cardText(p)) && await p.evaluate(() => GK.S === null), 'after 55 s idle the game goes back to the attract screen');
  // play the booth run through: the lesson survives booth mode
  await p.mouse.click(30, 300); await wait(100); await clickCard(p, /^Go$/);
  for (const id of ['1-1', '3-1', '5-1', '8-1']) {
    await p.evaluate(() => GK.idle(0));
    const res = await p.evaluate(async (id) => {
      const sl = (ms) => new Promise((r) => setTimeout(r, ms));
      const L = GK.levelById(id), i = GK.S.list.indexOf(id);
      if (GK.S.level.id !== id) return 'wrong level ' + GK.S.level.id;
      if (L.kind === 'gate') GK.setFw({ services: L.solution.services.slice(), rich: [] }); else for (const a of L.solution) GK.act(a);
      await GK.run(); await sl(50);
      const end = GK.card();
      document.querySelector('#card .cta').click(); await sl(50);
      const rv = GK.card(); const q = GK.REVIEW[L.review[0]];
      [...document.querySelectorAll('#card .answer')].find((b) => b.textContent.endsWith(q.options[q.answer])).click(); await sl(30);
      document.querySelector('#card .cta').click(); await sl(100);
      return `${end}/${rv}`;
    }, id);
    check(res === 'levelEnd/review', `booth ${id}: finished, then a case review (${res})`);
    if (id !== '8-1') { for (let t = 0; t < 5 && await p.evaluate(() => GK.card() === 'hour' || GK.card() === 'hourDone'); t++) { await p.evaluate(() => document.querySelector('#card .cta').click()); await wait(100); } }
  }
  const end = await cardText(p);
  check(/You can now/.test(end) && /Next step/.test(end), 'the booth end screen teaches: what you can now do, and the next step');
  check(await p.evaluate(() => document.querySelectorAll('#card .qr svg').length === 3 && !document.querySelector('#card a[href]')), 'booth end screen shows QR codes for the docs, and no links that leave the game');
  await clickCard(p, /Add my score/); await wait(100);
  check(await p.evaluate(() => document.querySelectorAll('#card .osk button').length >= 40), 'name entry has an on-screen keyboard');
  await p.evaluate(() => { for (const k of ['A', 'D', 'A']) [...document.querySelectorAll('#card .osk button')].find((b) => b.textContent === k).click(); [...document.querySelectorAll('#card .osk button')].find((b) => b.textContent === 'Done').click(); }); await wait(100);
  const board = await cardText(p);
  check(/Tonight’s best engineers/.test(board) && /ADA/.test(board), 'the score goes on today’s board');
  check(await p.evaluate(() => JSON.parse(localStorage.getItem('gatekeeper-lumen-bay')).boothBoard.length === 1), 'booth scores are kept on this device');
  // staff menu: Ctrl+Alt+S, set a PIN, lock out after three wrong tries
  await p.keyboard.down('Control'); await p.keyboard.down('Alt'); await p.keyboard.press('s'); await p.keyboard.up('Alt'); await p.keyboard.up('Control'); await wait(100);
  check(/Booth settings/.test(await cardText(p)), 'Ctrl+Alt+S opens the staff menu');
  await clickCard(p, /Set a PIN/); for (const d of '4321') await p.keyboard.press(d); await wait(50); for (const d of '4321') await p.keyboard.press(d); await wait(100);
  check(/Booth settings/.test(await cardText(p)) && await p.evaluate(() => !!JSON.parse(localStorage.getItem('gatekeeper-lumen-bay')).staffPin), 'a staff PIN can be set (stored as a salted hash)');
  check(await p.evaluate(() => !localStorage.getItem('gatekeeper-lumen-bay').includes('4321')), 'the PIN itself is never stored');
  await clickCard(p, /^Close$/); await wait(100);
  await p.keyboard.down('Control'); await p.keyboard.down('Alt'); await p.keyboard.press('s'); await p.keyboard.up('Alt'); await p.keyboard.up('Control'); await wait(100);
  check(/Staff PIN/.test(await cardText(p)), 'with a PIN set, the staff menu asks for it');
  for (let i = 0; i < 3; i++) { for (const d of '0000') await p.keyboard.press(d); await wait(50); }
  check(/Locked for/.test(await cardText(p)), 'three wrong PINs lock the pad for a minute');
  // hold the top-left corner for 3 s
  const q = await page(b, {}, { q: '?booth' });
  await q.mouse.move(20, 20); await q.mouse.down(); await wait(3300); await q.mouse.up(); await wait(100);
  check(/Booth settings/.test(await cardText(q)), 'holding the top-left corner for 3 s opens the staff menu');
  await clickCard(q, /Booth mode: on/); await wait(50);
  check(await q.evaluate(() => document.documentElement.dataset.booth === 'off'), 'staff can turn booth mode off');
  const r = await page(b, { booth: true }, { q: '?booth=off' });
  check(await r.evaluate(() => document.documentElement.dataset.booth === 'off'), '?booth=off turns it off');
  check(![...[p, q, r]].some((x) => x.errs.length), `no page errors ${[p, q, r].flatMap((x) => x.errs).join(' | ')}`);
  await b.close(); done();
})().catch((e) => { console.error(e); process.exit(1); });
