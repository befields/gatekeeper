// learning: the Arcade learning standard, checked in the browser.
// What you'll learn (title, hour cards, README), how to play from pause, held why cards,
// you only win by understanding (bots lose), end screens that teach, facts with sources.
const fs = require('fs');
const path = require('path');
const { browser, page, wait, check, clickCard, cardText, done } = require('./lib.cjs');
(async () => {
  const b = await browser();
  const p = await page(b, {});
  const hours = await p.evaluate(() => GK.HOURS);
  // 1. says what you'll learn: title, every hour card, README
  const t = await cardText(p);
  check(hours.every((h) => t.includes(h.name) && t.includes(h.topic)), 'the title lists every hour and its topic');
  const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
  const sec = (readme.split(/^## What you.ll learn/m)[1] || '').split(/^## /m)[0];
  check(hours.every((h) => h.learn.every((l) => sec.includes(l))), 'README “What you’ll learn” has every hour’s objectives, word for word');
  // 2. why cards stay until dismissed (at least 5 s)
  await p.evaluate(() => { GK.newRun('story'); GK.startLevel('1-1'); }); await p.evaluate(() => GK.run()); await wait(5600);
  check(await p.evaluate(() => GK.card() === 'why' && !document.getElementById('screen').hidden), 'a failure’s why card is still up after 5 s');
  const why = await cardText(p);
  check(/isn’t plugged into anything/.test(why) && /What to check/.test(why) && /Source:/.test(why), 'the why card says what broke, where to look, and the fact with its source');
  // 3. you can only win by understanding: a bot that picks the first option and keeps pressing Run loses
  const bot = await page(b, {});
  // one browser call per step, and live waves are waited for with short polls, so no call runs for minutes
  await bot.evaluate(() => { GK.newRun('story'); GK.S.list = GK.LEVELS.map((l) => l.id); });
  for (let guard = 0; guard < 400; guard++) {
    const step = await bot.evaluate(async () => {
      const sl = (ms) => new Promise((r) => setTimeout(r, ms));
      const c = GK.card();
      if (c === 'end') return 'end';
      if (c === 'why' || c === 'twist' || c === 'levelEnd' || c === 'hour' || c === 'hourDone' || c === 'wave') { document.querySelector('#card .cta').click(); await sl(10); return c; }
      if (c === 'review') { const a = document.querySelector('#card .answer'); if (a) a.click(); else document.querySelector('#card .cta').click(); await sl(10); return c; }
      if (!GK.S.level) GK.startLevel(GK.S.list[0]);
      // follow the prompts literally: every list gets its first option, every first device gets a cable
      for (const s of document.querySelectorAll('#inspect select')) { if (s.options.length > 1 && !s.value) { s.value = s.options[1].value; s.dispatchEvent(new Event('change')); await sl(1); } }
      const pad = [...document.querySelectorAll('#inspect .dev.pad')][0]; if (pad) { pad.click(); const pl = document.querySelector('#inspect .cta.wide'); if (pl) pl.click(); }
      if (GK.S.level.live) { GK.run().catch(() => {}); for (let t = 0; t < 40 && !GK.S.liveOn; t++) await sl(50); return 'live'; }
      await GK.run(); await sl(20); return 'run';
    });
    if (step === 'end') break;
    if (step === 'live') await bot.waitForFunction(() => !GK.S.liveOn, { polling: 200, timeout: 150000 });
  }
  const res = await bot.evaluate(() => ({ card: GK.card(), text: document.getElementById('card').textContent.slice(0, 80), static: GK.S.static, reached: GK.S.level && GK.S.level.id, won: !!GK.S.won }));
  check(res.card === 'end' && !res.won && /Static took the city|The Gate fell/.test(res.text), `a bot that follows prompts and picks first options loses (reached ${res.reached}, Static ${res.static}%)`);
  // the finale can't be won without the right rulebook (a bot that blocks every https source loses customers)
  const fin = await page(b, {});
  await fin.evaluate(() => { GK.newRun('story'); GK.startLevel('8-3'); GK.setEda({ condition: 'https', action: 'block', on: true }); });
  for (let w = 0; w < 3; w++) {
    const going = await fin.evaluate(async () => {
      const sl = (ms) => new Promise((r) => setTimeout(r, ms));
      if (GK.card() === 'wave') document.querySelector('#card .cta').click();
      if (GK.card() === 'end') return false;
      GK.run().catch(() => {}); for (let t = 0; t < 40 && !GK.S.liveOn; t++) await sl(50); return true;
    });
    if (!going) break;
    await fin.waitForFunction(() => !GK.S.liveOn, { polling: 200, timeout: 150000 });
  }
  const f = await fin.evaluate(() => ({ card: GK.card(), text: document.getElementById('card').textContent.slice(0, 40) }));
  check(f.card === 'end' && /The Gate fell/.test(f.text), 'in the finale, a rule that blocks every https source turns customers away and loses');
  // 4. end screens teach: won, lost, quit
  for (const how of ['won', 'lost', 'quit']) {
    const e = await page(b, {});
    const txt = await e.evaluate(async (how) => { GK.newRun('story'); GK.startLevel('1-1'); for (const a of GK.levelById('1-1').solution) GK.act(a); await GK.run(); await new Promise((r) => setTimeout(r, 50)); GK.S.hoursDone.add(1); GK.S.misses.push({ id: 'r1a' }); GK.end(how); return document.getElementById('card').textContent; }, how);
    check(/You can now/.test(txt) && /Worth another look/.test(txt) && /100 m/.test(txt) && /Next step/.test(txt) && /docs|Ansible|NetworkManager|Linux/.test(txt), `the ${how} end screen says what you can now do, what you missed with the answer, and the next step with docs`);
    if (how !== 'won') check(/Next: Market Row: Switches, MAC addresses and VLANs\./.test(txt), `the ${how} end screen names the next hour with its topic as written (acronyms kept)`);
    await e.close();
  }
  // 5. how to play: from the title and from pause
  await p.evaluate(() => { document.querySelector('#card .cta').click(); }); await p.keyboard.press('Escape'); await wait(50);
  check(/How to play/.test(await cardText(p)), 'How to play is in the pause menu');
  // 6. every fact has an official source
  const facts = await p.evaluate(() => Object.entries(GK.FACTS).map(([k, f]) => [k, f.src.length, f.src.every((s) => /^https:\/\//.test(s[1]))]));
  check(facts.every(([, n, ok]) => n > 0 && ok), `all ${facts.length} Field guide facts link an official source`);
  check(await p.evaluate(() => GK.HOURS.every((h) => h.facts.every((k) => GK.FACTS[k]))), 'every hour’s facts exist in the Field guide');
  // 7. no network: the page makes no requests beyond itself
  const n = await page(b, {}); const reqs = []; n.on('request', (r) => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) reqs.push(r.url()); });
  await n.evaluate(async () => { GK.startLevel('6-2'); await GK.run(); }); await wait(300);
  check(!reqs.length, `no network requests ${reqs.join(' ')}`);
  check(![p, bot, fin, n].some((x) => x.errs.length), `no page errors ${[p, bot, fin, n].flatMap((x) => x.errs).join(' | ')}`);
  await b.close(); done();
})().catch((e) => { console.error(e); process.exit(1); });
