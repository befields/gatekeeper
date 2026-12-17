// play: a new player's first level through the real controls, then every level solved;
// shots: every screen at phone, tablet and desktop sizes, in one theme, with no overflow; then a walk through
// every card and every level, opening every device and cable, with every text and dropdown option legible.
const { browser, page, ready, wait, check, clickCard, cardText, SOLVE, LEGIBLE, done } = require('./lib.cjs');
const mode = process.argv[2] || 'play', theme = process.argv[3] || 'dark';
(async () => {
  const b = await browser();
  if (mode === 'play') {
    const p = await page(b, null);
    check(await p.evaluate(() => GK.gl), 'the 3D view starts (WebGL)');
    check(/What you’ll learn/.test(await cardText(p)) && /Start the night shift/.test(await cardText(p)), 'the title says what you will learn and how to start');
    await clickCard(p, /Start the night shift/); await wait(200);
    check(/In The Harbor you’ll learn to/.test(await cardText(p)), 'hour 1 opens with what you will learn in it');
    await clickCard(p, /^Go$/); await wait(300);
    check(await p.evaluate(() => document.getElementById('screen').hidden && !document.getElementById('play').hidden), 'the level is on screen within seconds of starting');
    // the real controls: pick Customs gate, connect to the Harbor switch with copper
    const cable = async (name) => {
      await p.evaluate((n) => [...document.querySelectorAll('#inspect .dev')].find((x) => x.textContent === n).click(), name); await wait(50);
      await p.select('#inspect select', 'SW'); await wait(50);
      return p.evaluate(() => { const b = [...document.querySelectorAll('#inspect .media button')].find((x) => /Copper/.test(x.textContent)); b.click(); return document.querySelectorAll('#inspect .cables li').length; });
    };
    check(await cable('Customs gate') === 1, 'a cable from Customs gate to the switch, with the device list and the cable menu');
    await p.evaluate(() => document.querySelector('#inspect .link').click());
    await cable('Pier office');
    await p.keyboard.press('r'); await wait(200); for (let t = 0; t < 150 && await p.evaluate(() => GK.busy()); t++) await wait(100);
    check(await p.evaluate(() => GK.card()) === 'levelEnd', 'R runs traffic; both tickets deliver and the level ends');
    check(/★/.test(await cardText(p)), 'the level end shows stars');
    await clickCard(p, /Case review/); await wait(100);
    const q = await p.evaluate(() => { const id = GK.levelById('1-1').review[0], R = GK.REVIEW[id]; return R.options[R.answer]; });
    await p.evaluate((t) => [...document.querySelectorAll('#card .answer')].find((b) => b.textContent.endsWith(t)).click(), q); await wait(100);
    check(/Right/.test(await cardText(p)), 'the case review accepts the right answer and explains it');
    await clickCard(p, /Next/); await wait(400);
    check(await p.evaluate(() => GK.S.level && GK.S.level.id === '1-2'), 'the next level starts');
    check(await p.evaluate(() => JSON.parse(localStorage.getItem('gatekeeper-lumen-bay')).progress.levelId) === '1-2', 'progress is saved for Continue');
    check(!p.errs.length, `no page errors ${p.errs.join(' | ')}`);
    await p.close();
    // every level, solved with the worked solution through the game's own actions
    const q2 = await page(b, {});
    for (const L of await q2.evaluate(() => GK.LEVELS.map((l) => l.id))) {
      const r = await q2.evaluate(SOLVE, L);
      check(r === 'levelEnd', `${L} can be finished (${r})`);
      await q2.evaluate(() => { document.getElementById('screen').hidden = true; });
    }
    check(!q2.errs.length, `no page errors while playing every level ${q2.errs.slice(0, 3).join(' | ')}`);
  } else {
    const sizes = [[390, 844, 'phone'], [844, 390, 'phone landscape'], [768, 1024, 'tablet'], [1366, 768, 'laptop'], [1920, 1080, 'desktop']];
    for (const [w, h, name] of sizes) {
      const p = await page(b, { theme }, { w, h });
      const fit = () => p.evaluate(() => { const c = document.getElementById('card'), r = c.getBoundingClientRect(); const L = document.getElementById('left'), R = document.getElementById('right'), lr = L.getBoundingClientRect(), rr = R.getBoundingClientRect(); const stacked = lr.width && rr.width && lr.left < rr.right - 1 && rr.left < lr.right - 1; return { panels: !stacked || (lr.bottom <= rr.top + 1 && L.scrollHeight <= L.clientHeight + 1), x: document.documentElement.scrollWidth <= innerWidth + 1, card: document.getElementById('screen').hidden || (r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1), small: [...document.querySelectorAll('button')].filter((x) => x.offsetParent && x.getBoundingClientRect().height < 32 && !x.closest('.cables')).map((x) => x.textContent).slice(0, 3) }; });
      const screens = [['title', async () => {}], ['hour', async () => { await clickCard(p, /Start the night shift/); }], ['level', async () => { await clickCard(p, /^Go$/); }],
        ['why', async () => { await p.evaluate(() => GK.run()); await wait(300); }], ['inspector', async () => { await p.evaluate(() => { document.querySelector('#card .cta').click(); GK.startLevel('4-2'); document.querySelectorAll('#inspect .dev')[2].click(); }); }],
        ['playbook', async () => { await p.evaluate(() => GK.startLevel('7-2')); }], ['gate', async () => { await p.evaluate(() => GK.startLevel('8-2')); }], ['finale', async () => { await p.evaluate(() => GK.startLevel('8-3')); }], ['end', async () => { await p.evaluate(() => GK.end('quit')); }]];
      for (const [s, go] of screens) { await go(); await wait(250); const f = await fit(); check(f.x && f.card && f.panels && !f.small.length, `${theme} ${name} ${w}×${h} ${s}: fits, no sideways scroll, stacked panels don’t overlap, controls big enough ${f.small.join(',')}`); }
      check(!p.errs.length, `${name}: no page errors ${p.errs.join(' | ')}`);
      await p.close();
    }
    const p = await page(b, { theme });
    const t = await p.evaluate(() => document.documentElement.dataset.theme);
    check(t === theme, `the ${theme} theme applies`);
    // the walk: every card, then every level with every device and cable opened, all legible
    const legible = async (what) => { const bad = await p.evaluate(LEGIBLE); check(!bad.length, `${theme} ${what}: every text and option legible ${bad.join(' | ')}`); };
    await legible('title');
    for (const [name, re] of [['How to play', /How to play/], ['City map', /City map/], ['Field guide', /Field guide/], ['Leaderboard', /Leaderboard/], ['Sound', /^Sound$/]]) {
      await p.evaluate(() => GK.title()); await wait(50); await clickCard(p, re); await wait(100); await legible(name);
    }
    for (const mode of ['apprentice', 'engineer']) {
      await p.evaluate((m) => { GK.S || GK.newRun('story'); localStorage.setItem('gatekeeper-lumen-bay', JSON.stringify({ ...JSON.parse(localStorage.getItem('gatekeeper-lumen-bay') || '{}'), mode: m })); }, mode);
      await p.reload(); await ready(p);
      const ids = await p.evaluate(() => GK.LEVELS.map((l) => l.id));
      for (const id of mode === 'apprentice' ? ids : ids.filter((x) => /^[1-6]-/.test(x))) {
        await p.evaluate((x) => { GK.newRun('story'); GK.startLevel(x); }, id); await wait(120);
        await legible(`${mode} ${id}`);
        const n = await p.evaluate(() => document.querySelectorAll('#inspect .dev').length);
        const macs = [];
        for (let i = 0; i < n; i++) {
          const name = await p.evaluate((k) => { const d = document.querySelectorAll('#inspect .dev')[k]; if (!d) return null; const t = d.textContent; d.click(); return t; }, i); if (!name) continue;
          await wait(40);
          check(await p.evaluate(() => !!document.querySelector('#inspect h3, #inspect h4')), `${mode} ${id} ${name}: its settings open`);
          await legible(`${mode} ${id} ${name}`);
          const mac = await p.evaluate(() => ((document.querySelector('#inspect') || {}).textContent || '').match(/MAC ([0-9A-F:]{17})/)); if (mac) macs.push(mac[1]);
          const cables = await p.evaluate(() => [...document.querySelectorAll('#inspect button.link')].filter((x) => !/All devices/.test(x.textContent)).length);
          for (let c = 0; c < cables; c++) {
            await p.evaluate((k) => [...document.querySelectorAll('#inspect button.link')].filter((x) => !/All devices/.test(x.textContent))[k]?.click(), c); await wait(30);
            await legible(`${mode} ${id} ${name} cable ${c + 1}`);
            await p.evaluate((k) => { const back = [...document.querySelectorAll('#inspect button.link')].find((x) => /All devices/.test(x.textContent)); back && back.click(); document.querySelectorAll('#inspect .dev')[k]?.click(); }, i); await wait(30);
          }
          await p.evaluate(() => [...document.querySelectorAll('#inspect button.link')].find((x) => /All devices/.test(x.textContent))?.click()); await wait(30);
        }
        check(new Set(macs).size === macs.length, `${mode} ${id}: every device has its own MAC address ${macs.join(' ')}`);
        if (mode === 'apprentice') {
          if (!/^[78]-/.test(id)) { await p.evaluate(() => GK.run()); for (let k = 0; k < 40 && await p.evaluate(() => GK.busy()); k++) await wait(50); await wait(50); if (await p.evaluate(() => GK.card() === 'why')) await legible(`${id} why card`); }
          const end = await p.evaluate(SOLVE, id);
          if (end === 'levelEnd') { await legible(`${id} level end`); await clickCard(p, /Case review|Continue|Next/); await wait(80); await legible(`${id} after the level`); }
          await p.evaluate(() => { const m = document.querySelector('#card .cta'); if (GK.card() === 'why' && m) m.click(); });
        }
      }
    }
    await p.evaluate(() => { GK.newRun('story'); GK.startLevel('1-1'); }); await p.keyboard.press('Escape'); await wait(80); await legible('pause menu');
    for (const how of ['won', 'lost', 'quit']) { await p.evaluate((h) => GK.end(h), how); await wait(80); await legible(`end screen (${how})`); }
    check(!p.errs.length, `${theme} walk: no page errors ${p.errs.join(' | ')}`);
  }
  await b.close(); done();
})().catch((e) => { console.error(e); process.exit(1); });
