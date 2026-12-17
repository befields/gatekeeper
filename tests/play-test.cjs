const puppeteer = require('puppeteer-core');
const path = require('path'), fs = require('fs');
const file = 'file://' + (process.env.GK_FILE || path.join(__dirname, '..', 'gatekeeper.html'));
const out = path.join(__dirname, '..', 'shots'); fs.mkdirSync(out, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fixHelper = require('./fix-helper.cjs');
const only = process.argv[2]; // 'shots' or 'play' to run one part
const themeOnly = process.argv[3]; // with 'shots': 'dark' or 'light' to run half the size matrix
(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const errs = [];
  const page = async (w, h, store) => {
    const p = await b.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.setViewport({ width: w, height: h });
    await p.evaluateOnNewDocument(fixHelper);
    await p.evaluateOnNewDocument((s) => localStorage.setItem('gatekeeper-proto', JSON.stringify({ howSeen: true, ...s })), store);
    await p.goto(file); await wait(700); return p;
  };
  const overflow = async (p, tag) => { const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, sh: document.documentElement.scrollHeight, ih: innerHeight })); if (m.sw > m.iw || m.sh > m.ih + 1) errs.push(`overflow ${tag} ${JSON.stringify(m)}`); };
  const clickText = (p, t) => p.evaluate((t) => { const x = [...document.querySelectorAll('#card button')].find((e) => e.textContent.trim() === t); if (!x) throw new Error('no button ' + t); x.click(); }, t);
  // Start opens the world map; pick a world tile by number
  const startWorld = async (p, i) => { await clickText(p, 'Start'); await wait(200); await p.evaluate((i) => document.querySelectorAll('.world')[i].click(), i); await wait(200); };
  // play one level with the right call every time; returns what it saw
  // the case review after each level: answer every question right through the buttons
  const answerReview = async (p) => { for (let k = 0; k < 4; k++) { if (!(await p.evaluate(() => !!S.rv))) break;
    await p.evaluate(() => { const q = S.rv.qs[S.rv.i]; document.querySelectorAll('.quiz button')[q.opts.findIndex((o) => o.ok)].click(); }); await wait(80);
    await p.evaluate(() => [...document.querySelectorAll('#card .btns button')].find((x) => /Next question|Continue/.test(x.textContent)).click()); await wait(150); } };
  const playLevel = async (p, seen, shot) => {
    await clickText(p, 'Open the gate');
    for (let i = 0; i < 2000; i++) {
      const st = await p.evaluate(() => { solveAll(); const c = current(); let coach = false, act = null; if (S.mode === 'play' && c && atScanner(c)) { coach = !!c.coach; act = needed(c); decide(act); solveAll(); } return { mode: S.mode, coach, act }; });
      if (st.coach) seen.coach++; if (st.act === 'rebuild') seen.rebuild++;
      if (shot && i === 60) await p.screenshot({ path: shot });
      if (st.mode === 'levelEnd' && !(await p.evaluate(() => document.getElementById('screen').hidden))) break;
      await wait(70);
    }
    await wait(300);
    await answerReview(p);
    seen.levels.push(await p.evaluate(() => ({ id: L().id, score: S.score, correct: S.correct, decisions: S.decisions, shields: S.shields })));
  };

  if (only !== 'play') {
    const sizes = [[390, 844], [844, 390], [768, 1024], [1024, 768], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]];
    for (const theme of ['dark', 'light'].filter((t) => !themeOnly || t === themeOnly)) for (const [w, h] of sizes) {
      const p = await page(w, h, { theme, motion: 'on', music: false, sfx: false });
      const tag = `${theme}-${w}x${h}`;
      await p.screenshot({ path: `${out}/title-${tag}.png` }); await overflow(p, 'title ' + tag);
      await clickText(p, 'Start'); await wait(200);
      await p.screenshot({ path: `${out}/map-${tag}.png` }); await overflow(p, 'map ' + tag);
      await p.evaluate(() => document.querySelectorAll('.world')[0].click()); await wait(200);
      await clickText(p, 'Open the gate'); await p.waitForFunction(() => !document.getElementById('coach').hidden, { timeout: 15000 }); await wait(300);
      await p.screenshot({ path: `${out}/coach-${tag}.png` }); await overflow(p, 'coach ' + tag);
      await p.evaluate(() => { decide(needed(current())); solveAll(); }); await wait(5000);
      await p.screenshot({ path: `${out}/play-${tag}.png` }); await overflow(p, 'play ' + tag);
      // the fix step: the opened crate, then the safe values, fit on every screen
      await p.evaluate(() => { store.allWorlds = true; startWorld(1); S.level = 3; intro(); hideCard(); S.mode = 'play'; const c = makeCrate('hostpath'); Object.assign(c.bad, { root: true, priv: true }); c.x = ARCH_X; S.crates = [c]; decide('rebuild'); }); await wait(200);
      if ((await p.evaluate(() => S.mode)) !== 'fix') errs.push('the fix step did not open ' + tag);
      await p.screenshot({ path: `${out}/fix-line-${tag}.png` }); await overflow(p, 'fix line ' + tag);
      if (await p.evaluate(() => { const r = document.getElementById('card').getBoundingClientRect(); return r.top < -1 || r.bottom > innerHeight + 1 || r.left < -1 || r.right > innerWidth + 1; })) errs.push('the fix card spills off the screen ' + tag);
      await p.evaluate(() => solveFix()); await wait(150);
      await p.screenshot({ path: `${out}/fix-value-${tag}.png` }); await overflow(p, 'fix value ' + tag);
      await p.evaluate(() => { solveAll(); title(); }); await wait(150);
      // the rail yard at its busiest: the World 2 boss, five rules on every car
      await p.evaluate(() => { store.allWorlds = true; startWorld(1); S.level = 3; intro(); }); await wait(200);
      await p.screenshot({ path: `${out}/yard-intro-${tag}.png` }); await overflow(p, 'yard intro ' + tag);
      await clickText(p, 'Open the gate'); await wait(5000);
      for (let i = 0; i < 3; i++) { await p.evaluate(() => { const c = current(); if (c && atScanner(c)) { decide(needed(c)); solveAll(); } }); await wait(1200); }
      const grew = await p.evaluate(() => { const r = document.getElementById('irow'); return r.scrollHeight > r.getBoundingClientRect().height + 1; });
      if (grew) errs.push('scanner panel overflowed its fitted height ' + tag);
      await p.screenshot({ path: `${out}/yard-${tag}.png` }); await overflow(p, 'yard ' + tag);
      // the foundry boss: the longest pod specs
      await p.evaluate(() => { startWorld(2); S.level = 3; intro(); }); await wait(200);
      await clickText(p, 'Open the gate'); await wait(5000);
      for (let i = 0; i < 3; i++) { await p.evaluate(() => { const c = current(); if (c && atScanner(c)) { decide(needed(c)); solveAll(); } }); await wait(1200); }
      if (await p.evaluate(() => { const r = document.getElementById('irow'); return r.scrollHeight > r.getBoundingClientRect().height + 1; })) errs.push('foundry scanner panel overflowed ' + tag);
      await p.screenshot({ path: `${out}/foundry-${tag}.png` }); await overflow(p, 'foundry ' + tag);
      // the outpost boss and the night shift boss (process readouts)
      for (const [wi, name] of [[3, 'outpost'], [4, 'night']]) {
        await p.evaluate((wi) => { startWorld(wi); S.level = 3; intro(); }, wi); await wait(200);
        await clickText(p, 'Open the gate'); await wait(4500);
        for (let i = 0; i < 3; i++) { await p.evaluate(() => { const c = current(); if (c && atScanner(c)) { decide(needed(c)); solveAll(); } }); await wait(1100); }
        if (await p.evaluate(() => { const r = document.getElementById('irow'); return r.scrollHeight > r.getBoundingClientRect().height + 1; })) errs.push(`${name} scanner panel overflowed ` + tag);
        await p.screenshot({ path: `${out}/${name}-${tag}.png` }); await overflow(p, `${name} ` + tag);
      }
      await p.close();
    }
  }
  if (only !== 'shots') {
    // full run through all three worlds with the right call every time
    const p = await page(1366, 768, { theme: 'dark', motion: 'on', music: true, sfx: true });
    await clickText(p, 'How to play'); await wait(200); await p.screenshot({ path: `${out}/howto.png` }); await clickText(p, 'Got it'); await wait(100);
    // the map: World 2 is locked until World 1 is cleared
    await clickText(p, 'Start'); await wait(200); await p.screenshot({ path: `${out}/map.png` });
    const lock = await p.evaluate(() => [...document.querySelectorAll('.world')].map((w) => w.getAttribute('aria-disabled')));
    await p.evaluate(() => document.querySelectorAll('.world')[1].click()); await wait(150);
    const stillMap = await p.evaluate(() => document.getElementById('cardTitle').textContent);
    if (lock.join() !== 'false,true,true,true,true' || stillMap !== 'Choose a world') errs.push(`world lock wrong: ${lock} / ${stillMap}`);
    await p.evaluate(() => document.querySelectorAll('.world')[0].click()); await wait(200);
    const seen = { coach: 0, rebuild: 0, levels: [] };
    for (let lv = 0; lv < 4; lv++) {
      await p.screenshot({ path: `${out}/intro-1-${lv + 1}.png` });
      await playLevel(p, seen, lv === 1 ? `${out}/dock-play.png` : null);
      await p.screenshot({ path: `${out}/levelend-1-${lv + 1}.png` });
      if (lv < 3) await p.evaluate(() => document.querySelector('.perk').click()); else await clickText(p, 'See your results');
      await wait(250);
    }
    const w1 = await p.evaluate(() => ({ cleared: JSON.parse(localStorage.getItem('gatekeeper-proto')).cleared, stars: JSON.parse(localStorage.getItem('gatekeeper-proto')).stars, next: [...document.querySelectorAll('#card button')].map((x) => x.textContent).includes('Next: The Rail Yard') }));
    if (!w1.cleared || !w1.cleared[0] || !w1.next || ['1-1', '1-2', '1-3', '1-B'].some((id) => w1.stars[id] !== 3)) errs.push('World 1 clear did not save stars, unlock World 2 or offer it: ' + JSON.stringify(w1));
    await p.screenshot({ path: `${out}/results-world1.png` });
    await clickText(p, 'Next: The Rail Yard'); await wait(200);
    const yardFix = await p.evaluate(() => ({ scene: sceneNow(), off: document.getElementById('bRebuild').disabled || document.getElementById('bRebuild').hidden }));
    if (yardFix.scene !== 'yard' || yardFix.off) errs.push('World 2 level 1 should be the rail yard with ↓ Fix on offer: ' + JSON.stringify(yardFix));
    for (let lv = 0; lv < 4; lv++) {
      await p.screenshot({ path: `${out}/intro-2-${lv + 1}.png` });
      if (lv === 1) { const fx = await p.evaluate(() => ({ hidden: document.getElementById('bRebuild').hidden || document.getElementById('bRebuild').disabled, text: document.getElementById('bRebuild').firstChild.textContent })); if (fx.hidden || fx.text !== '↓ Fix') errs.push('World 2 level 2 should show ↓ Fix: ' + JSON.stringify(fx)); }
      await playLevel(p, seen, lv === 2 ? `${out}/yard-play.png` : null);
      if (lv < 3) await p.evaluate(() => document.querySelector('.perk').click()); else await clickText(p, 'See your results');
      await wait(250);
    }
    if (!(await p.evaluate(() => [...document.querySelectorAll('#card button')].some((x) => x.textContent === 'Next: The Foundry')))) errs.push('World 2 clear did not offer World 3');
    await clickText(p, 'Next: The Foundry'); await wait(200);
    const fdy = await p.evaluate(() => ({ scene: sceneNow(), off: document.getElementById('bRebuild').disabled, text: document.getElementById('bRebuild').firstChild.textContent }));
    if (fdy.scene !== 'foundry' || fdy.off || fdy.text !== '↓ Fix') errs.push('World 3 level 1 should be the foundry with ↓ Fix on offer: ' + JSON.stringify(fdy));
    for (let lv = 0; lv < 4; lv++) {
      await p.screenshot({ path: `${out}/intro-3-${lv + 1}.png` });
      if (lv === 2) { const nf = await p.evaluate(() => { const app = { rules: ['priv', 'capadd'], bad: { priv: true }, needs: {}, fixed: {} }, tool = { ...app, needs: { priv: true } }, both = { ...app, bad: { priv: true, capadd: true }, needs: { priv: true } }; return [needed(app), needed(tool), needed(both), needed({ ...app, bad: {} })]; }); if (nf.join() !== 'rebuild,block,block,allow') errs.push('host rule wrong (an app that asks for privileged is fixed, a node tool that needs it is blocked, block wins): ' + nf); }
      await playLevel(p, seen, lv === 1 ? `${out}/foundry-play.png` : null);
      if (lv < 3) await p.evaluate(() => document.querySelector('.perk').click()); else await clickText(p, 'See your results');
      await wait(250);
    }
    await p.screenshot({ path: `${out}/results-won.png` });
    // name entry: empty name shows an error, then save
    await p.evaluate(() => { document.getElementById('nm').value = ''; document.querySelector('.namebox').requestSubmit(); });
    const errText = await p.evaluate(() => document.querySelector('.err').textContent);
    await p.type('#nm', 'Booth <b>Tester</b>'); await p.evaluate(() => document.querySelector('.namebox').requestSubmit()); await wait(200);
    await p.screenshot({ path: `${out}/board.png` });
    const boardState = await p.evaluate(() => ({ rows: document.querySelectorAll('.board tbody tr').length, name: document.querySelector('.board tr.me td:nth-child(2)')?.textContent, stored: JSON.parse(localStorage.getItem('gatekeeper-proto')).board }));
    console.log('levels', JSON.stringify(seen));
    if (seen.levels.length !== 12 || seen.levels.some((l) => l.correct !== l.decisions) || !seen.coach || !seen.rebuild) errs.push('perfect run did not clear all three worlds cleanly');
    if (boardState.stored.some((e) => e.world !== 2) || !(await p.evaluate(() => document.querySelector('.tabs [aria-pressed=true]')?.textContent === 'World 3'))) errs.push('World 3 score not on the World 3 board');
    if (!boardState.rows || !errText) errs.push('leaderboard or name check failed');
    console.log('nameError', JSON.stringify(errText), 'board', JSON.stringify(boardState));
    // pause menu and exit to main menu
    await clickText(p, 'Back'); await wait(100); await clickText(p, 'Play again'); await wait(200);
    if ((await p.evaluate(() => L().id)) !== '3-1') errs.push('Play again should restart World 3');
    await clickText(p, 'Open the gate'); await wait(500);
    await p.keyboard.press('Escape'); await wait(200); await p.screenshot({ path: `${out}/pause.png` });
    const pm = await p.evaluate(() => ({ mode: S.mode, buttons: [...document.querySelectorAll('#card button')].map((x) => x.textContent) }));
    await clickText(p, 'Quit to main menu'); await wait(200);
    console.log('pause', JSON.stringify(pm), 'after main menu', await p.evaluate(() => S.mode + ' / ' + document.getElementById('cardTitle').textContent));
    // Esc from the level intro: quit card, Esc again goes back, then quit for real
    await startWorld(p, 0);
    await p.keyboard.press('Escape'); await wait(100);
    const q1 = await p.evaluate(() => S.mode + ' / ' + document.getElementById('cardTitle').textContent);
    await p.keyboard.press('Escape'); await wait(100);
    const q2 = await p.evaluate(() => S.mode + ' / ' + document.getElementById('cardTitle').textContent);
    await p.keyboard.press('Escape'); await wait(100); await p.screenshot({ path: `${out}/quit.png` }); await p.keyboard.press('Enter'); await wait(200);
    const q3 = await p.evaluate(() => S.mode + ' / ' + document.getElementById('cardTitle').textContent);
    // Esc mid-coach: pause menu (a fresh device so the practice crate comes back)
    await p.evaluate(() => { store.coached = {}; }); await startWorld(p, 0); await clickText(p, 'Open the gate'); await wait(1500);
    await p.keyboard.press('Escape'); await wait(100); const q4 = await p.evaluate(() => S.mode);
    await p.keyboard.press('Escape'); await wait(100); const q5 = await p.evaluate(() => S.mode);
    await p.click('#bPause'); await wait(100); await clickText(p, 'Quit to main menu'); await wait(100);
    console.log('escape', JSON.stringify({ q1, q2, q3, q4, q5, end: await p.evaluate(() => S.mode) }));
    if (!q1.startsWith('quit /') || !q2.startsWith('intro /') || q3 !== 'title / GATEKEEPER' || q4 !== 'paused' || q5 !== 'play') errs.push('escape paths wrong: ' + JSON.stringify({ q1, q2, q3, q4, q5 }));
    // robot poses, frozen for a look
    for (const pose of ['idle', 'allow', 'block', 'rebuild', 'wrong', 'breach', 'cheer', 'coach']) {
      await p.evaluate((pose) => { hideCard(); setPose(pose, 50); }, pose); await wait(150);
      const r = await p.evaluate(() => { const b = document.getElementById('c').getBoundingClientRect(), k = b.width / 384; return { x: b.left + 170 * k, y: b.top + 112 * k, width: 76 * k, height: 78 * k }; });
      await p.screenshot({ path: `${out}/pose-${pose}.png`, clip: r });
    }
    await p.evaluate(() => title());
    // losing run: allow everything bad
    await startWorld(p, 0); await clickText(p, 'Open the gate');
    for (let i = 0; i < 1500; i++) { const st = await p.evaluate(() => { solveAll(); const c = current(); if (S.mode === 'play' && c && atScanner(c)) { decide(c.coach ? needed(c) : needed(c) === 'allow' ? 'block' : 'allow'); solveAll(); } const adv = () => { const why = [...document.querySelectorAll('#card button')].find((e) => e.textContent === 'Got it'); if (why) { cardSince = 0; why.click(); return; } if (S.rv) { const q = document.querySelector('.quiz button:not([disabled])'); if (q) { q.click(); return; } const n = [...document.querySelectorAll('#card .btns button')].find((x) => /Next question|Continue/.test(x.textContent)); if (n) { n.click(); return; } } const b = document.querySelector('.perk') || [...document.querySelectorAll('#card button')].find((e) => e.textContent === 'Open the gate'); if (b) b.click(); }; if (!document.getElementById('screen').hidden && S.mode !== 'over') adv(); return S.mode; }); if (st === 'over') break; await wait(80); }
    await wait(500); await p.screenshot({ path: `${out}/results-lost.png` });
    if ((await p.evaluate(() => S.mode)) !== 'over') errs.push('losing run did not end the game');
    console.log('lost', await p.evaluate(() => JSON.stringify({ mode: S.mode, score: S.score, shields: S.shields, kicker: document.querySelector('.kicker').textContent })));
    await p.evaluate(() => document.activeElement.blur());
    // Shift+O toggles music only, O toggles effects only
    await p.keyboard.down('Shift'); await p.keyboard.press('O'); await p.keyboard.up('Shift'); await p.keyboard.press('o');
    console.log('toggles', await p.evaluate(() => JSON.stringify({ music: musicOn, sfx: sfxOn })));
  }
  await b.close();
  console.log('errors', errs.length ? errs : 'none');
  if (errs.length) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });
