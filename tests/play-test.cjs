const puppeteer = require('puppeteer-core');
const path = require('path'), fs = require('fs');
const file = 'file://' + (process.env.GK_FILE || path.join(__dirname, '..', 'gatekeeper.html'));
const out = path.join(__dirname, '..', 'shots'); fs.mkdirSync(out, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const playHelper = require('./play-helper.cjs');
const only = process.argv[2]; // 'shots' or 'play' to run one part
const themeOnly = process.argv[3]; // with 'shots': 'dark' or 'light' to run half the size matrix
(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const errs = [];
  const page = async (w, h, store) => {
    const p = await b.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.setViewport({ width: w, height: h });
    await p.evaluateOnNewDocument(playHelper);
    await p.evaluateOnNewDocument((s) => localStorage.setItem('gatekeeper-proto', JSON.stringify({ howSeen: true, ...s })), store);
    await p.goto(file); await wait(700); return p;
  };
  const overflow = async (p, tag) => { const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, sh: document.documentElement.scrollHeight, ih: innerHeight })); if (m.sw > m.iw || m.sh > m.ih + 1) errs.push(`overflow ${tag} ${JSON.stringify(m)}`); };
  // the label panel and the wall table are sized for the biggest they can get, so neither may outgrow its box mid-level
  const grew = async (p, tag) => { const g = await p.evaluate(() => ['irow', 'table'].filter((id) => { const r = document.getElementById(id); return r.scrollHeight > r.getBoundingClientRect().height + 1; })); if (g.length) errs.push(`${g.join(' and ')} outgrew the fitted height ${tag}`); };
  const clickText = (p, t) => p.evaluate((t) => { const x = [...document.querySelectorAll('#card button')].find((e) => e.textContent.trim() === t); if (!x) throw new Error('no button ' + t); x.click(); }, t);
  // Start opens the tower map; pick a floor tile by number
  const startWorld = async (p, i) => { await clickText(p, 'Start'); await wait(200); await p.evaluate((i) => document.querySelectorAll('.world')[i].click(), i); await wait(200); };
  // the case review after each level: answer every question right through the buttons
  const answerReview = async (p) => { for (let k = 0; k < 4; k++) { if (!(await p.evaluate(() => !!S.rv))) break;
    await p.evaluate(() => { const q = S.rv.qs[S.rv.i]; document.querySelectorAll('.quiz button')[q.opts.findIndex((o) => o.ok)].click(); }); await wait(80);
    await p.evaluate(() => [...document.querySelectorAll('#card .btns button')].find((x) => /Next question|Continue/.test(x.textContent)).click()); await wait(150); } };
  // play one level with the right chute every time, pressing the chute's button like a player
  const playLevel = async (p, seen, shot) => {
    await clickText(p, 'Open the gate');
    for (let i = 0; i < 3000; i++) {
      const st = await p.evaluate(() => { const c = current(); let coach = false, ch = null; if (S.mode === 'play' && c && atScanner(c)) { coach = !!c.coach; ch = c.need; document.querySelector(`#chutes [data-ch="${ch}"]`).click(); } return { mode: S.mode, coach, drop: !!ch && dropOf(ch) === 'block' }; });
      if (st.coach) seen.coach++; if (st.drop) seen.drop++;
      if (shot && i === 60) await p.screenshot({ path: shot });
      if (st.mode === 'levelEnd' && !(await p.evaluate(() => document.getElementById('screen').hidden))) break;
      await wait(60);
    }
    await wait(300);
    await answerReview(p);
    seen.levels.push(await p.evaluate(() => ({ id: L().id, score: S.score, correct: S.correct, decisions: S.decisions, shields: S.shields })));
  };
  // jump straight to a level's card
  const goLevel = async (p, wi, lvl) => { await p.evaluate((wi, lvl) => { store.allWorlds = true; startWorld(wi); S.level = lvl; intro(); }, wi, lvl); await wait(200); };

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
      // the worked example leaves the lit chute on screen and big enough to tap
      if (!(await p.evaluate(() => { const g = document.querySelector('.chute.glow'); if (!g) return false; const r = g.getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 && r.height >= 44; }))) errs.push('the lit chute is off screen or too small ' + tag);
      await p.evaluate(() => playStep()); await wait(5000);
      await p.screenshot({ path: `${out}/play-${tag}.png` }); await overflow(p, 'play ' + tag);
      // a wrong chute: the why card fits
      await p.evaluate(() => { hideCard(); S.mode = 'play'; S.coachQ = []; const c = makeCrate('radio'); c.x = ARCH_X; S.crates = [c]; decide('fiber'); }); await wait(200);
      await p.screenshot({ path: `${out}/why-${tag}.png` }); await overflow(p, 'why ' + tag);
      if (await p.evaluate(() => { const r = document.getElementById('card').getBoundingClientRect(); return r.top < -1 || r.bottom > innerHeight + 1 || r.left < -1 || r.right > innerWidth + 1; })) errs.push('the why card spills off the screen ' + tag);
      await p.evaluate(() => whyDone());
      // the busiest table on every floor: the switch with three learned rows, then each boss
      for (const [wi, lvl, name] of [[1, 2, 'switch'], [2, 3, 'router'], [3, 3, 'gate'], [4, 3, 'top'], [5, 3, 'help']]) {
        await goLevel(p, wi, lvl);
        await p.screenshot({ path: `${out}/${name}-intro-${tag}.png` }); await overflow(p, `${name} intro ` + tag);
        await clickText(p, 'Open the gate'); await wait(4000);
        for (let i = 0; i < 4; i++) { await p.evaluate(() => playStep()); await wait(900); }
        if (wi === 1) await p.evaluate(() => { S.learned = [0x21, 0x22, 0x23].map((n, i) => ({ mac: MAC(n), port: ['p1', 'p2', 'p3'][i] })); renderTable(); });
        await grew(p, `${name} ` + tag);
        await p.screenshot({ path: `${out}/${name}-${tag}.png` }); await overflow(p, `${name} ` + tag);
      }
      await p.close();
    }
  }
  if (only !== 'shots') {
    // full run through the first three floors with the right chute every time
    const p = await page(1366, 768, { theme: 'dark', motion: 'on', music: true, sfx: true });
    await clickText(p, 'How to play'); await wait(200); await p.screenshot({ path: `${out}/howto.png` }); await clickText(p, 'Got it'); await wait(100);
    // the map: floor 2 is locked until floor 1 is cleared
    await clickText(p, 'Start'); await wait(200); await p.screenshot({ path: `${out}/map.png` });
    const lock = await p.evaluate(() => [...document.querySelectorAll('.world')].map((w) => w.getAttribute('aria-disabled')));
    await p.evaluate(() => document.querySelectorAll('.world')[1].click()); await wait(150);
    const stillMap = await p.evaluate(() => document.getElementById('cardTitle').textContent);
    if (lock.join() !== 'false,true,true,true,true,true' || stillMap !== 'Choose a floor') errs.push(`floor lock wrong: ${lock} / ${stillMap}`);
    await p.evaluate(() => document.querySelectorAll('.world')[0].click()); await wait(200);
    const seen = { coach: 0, drop: 0, levels: [] };
    const floor = async (wi, nextName) => {
      for (let lv = 0; lv < 4; lv++) {
        await p.screenshot({ path: `${out}/intro-${wi + 1}-${lv + 1}.png` });
        const chs = await p.evaluate(() => [[...document.querySelectorAll('#chutes .chute')].map((x) => x.dataset.ch).join(), L().chutes.join(), L().id]);
        if (chs[0] !== chs[1]) errs.push(`chute buttons ${chs[0]} don't match level ${chs[2]}`);
        await playLevel(p, seen, lv === 1 ? `${out}/floor${wi + 1}-play.png` : null);
        await p.screenshot({ path: `${out}/levelend-${wi + 1}-${lv + 1}.png` });
        if (lv < 3) await p.evaluate(() => document.querySelector('.perk').click()); else await clickText(p, 'See your results');
        await wait(250);
      }
      const w = await p.evaluate((wi) => { const st = JSON.parse(localStorage.getItem('gatekeeper-proto')); return { cleared: !!(st.cleared || {})[wi], stars: WORLDS[wi].levels.map((l) => (st.stars || {})[l.id]), buttons: [...document.querySelectorAll('#card button')].map((x) => x.textContent) }; }, wi);
      if (!w.cleared || w.stars.some((s) => s !== 3) || (nextName && !w.buttons.includes(`Next: ${nextName}`))) errs.push(`floor ${wi + 1} clear did not save three stars per level, mark it cleared or offer the next floor: ${JSON.stringify(w)}`);
    };
    await floor(0, 'The Switch Room');
    await p.screenshot({ path: `${out}/results-floor1.png` });
    await clickText(p, 'Next: The Switch Room'); await wait(200);
    if ((await p.evaluate(() => sceneNow() + ' ' + L().chutes.join())) !== 'yard p1,p2,p3') errs.push('floor 2 level 1 should be the rail yard switch with three ports');
    await floor(1, 'The Router');
    await clickText(p, 'Next: The Router'); await wait(200);
    await floor(2, 'The Port Gate');
    await p.screenshot({ path: `${out}/results-won.png` });
    // name entry: empty name shows an error, then save
    await p.evaluate(() => { document.getElementById('nm').value = ''; document.querySelector('.namebox').requestSubmit(); });
    const errText = await p.evaluate(() => document.querySelector('.err').textContent);
    await p.type('#nm', 'Booth <b>Tester</b>'); await p.evaluate(() => document.querySelector('.namebox').requestSubmit()); await wait(200);
    await p.screenshot({ path: `${out}/board.png` });
    const boardState = await p.evaluate(() => ({ rows: document.querySelectorAll('.board tbody tr').length, name: document.querySelector('.board tr.me td:nth-child(2)')?.textContent, stored: JSON.parse(localStorage.getItem('gatekeeper-proto')).board }));
    console.log('levels', JSON.stringify(seen));
    if (seen.levels.length !== 12 || seen.levels.some((l) => l.correct !== l.decisions) || !seen.coach || !seen.drop) errs.push('perfect run did not clear all three floors cleanly');
    if (boardState.stored.some((e) => e.world !== 2 || e.expert) || !(await p.evaluate(() => document.querySelector('.tabs [aria-pressed=true]')?.textContent === 'Floor 3'))) errs.push('floor 3 score not on the floor 3 board');
    if (!boardState.rows || !errText || boardState.name !== 'Booth bTester') errs.push('leaderboard or name check failed');
    console.log('nameError', JSON.stringify(errText), 'board', JSON.stringify(boardState));
    // pause menu and exit to main menu
    await clickText(p, 'Back'); await wait(100); await clickText(p, 'Play again'); await wait(200);
    if ((await p.evaluate(() => L().id)) !== '3-1') errs.push('Play again should restart floor 3');
    await clickText(p, 'Open the gate'); await wait(500);
    await p.keyboard.press('Escape'); await wait(200); await p.screenshot({ path: `${out}/pause.png` });
    const pm = await p.evaluate(() => ({ mode: S.mode, buttons: [...document.querySelectorAll('#card button')].map((x) => x.textContent) }));
    if (pm.mode !== 'paused' || !pm.buttons.includes('Resume')) errs.push('Esc did not pause: ' + JSON.stringify(pm));
    await clickText(p, 'Quit to main menu'); await wait(200);
    // Esc from the level intro: quit card, Esc again goes back, then quit for real
    await startWorld(p, 0);
    await p.keyboard.press('Escape'); await wait(100);
    const q1 = await p.evaluate(() => S.mode + ' / ' + document.getElementById('cardTitle').textContent);
    await p.keyboard.press('Escape'); await wait(100);
    const q2 = await p.evaluate(() => S.mode + ' / ' + document.getElementById('cardTitle').textContent);
    await p.keyboard.press('Escape'); await wait(100); await p.screenshot({ path: `${out}/quit.png` }); await p.keyboard.press('Enter'); await wait(200);
    const q3 = await p.evaluate(() => S.mode + ' / ' + document.getElementById('cardTitle').textContent);
    // Esc during a worked example: pause menu (a fresh device so the worked example comes back)
    await p.evaluate(() => { store.coached = {}; }); await startWorld(p, 0); await clickText(p, 'Open the gate'); await wait(1500);
    await p.keyboard.press('Escape'); await wait(100); const q4 = await p.evaluate(() => S.mode);
    await p.keyboard.press('Escape'); await wait(100); const q5 = await p.evaluate(() => S.mode);
    await p.click('#bPause'); await wait(100); await clickText(p, 'Quit to main menu'); await wait(100);
    console.log('escape', JSON.stringify({ q1, q2, q3, q4, q5, end: await p.evaluate(() => S.mode) }));
    if (!q1.startsWith('quit /') || !q2.startsWith('intro /') || q3 !== 'title / GATEKEEPER' || q4 !== 'paused' || q5 !== 'play') errs.push('escape paths wrong: ' + JSON.stringify({ q1, q2, q3, q4, q5 }));
    // keys: 1 to 5 pick the chute in that place, ← ↓ → pick chutes 1 to 3
    const keys = [];
    for (const [k, i] of [['1', 0], ['3', 2], ['4', 3], ['ArrowLeft', 0], ['ArrowDown', 1], ['ArrowRight', 2]]) {
      await p.evaluate(() => { if (S.mode === 'why') whyDone(); store.allWorlds = true; startWorld(0); S.level = 2; intro(); hideCard(); S.mode = 'play'; S.coachQ = []; const c = makeCrate('light'); c.x = ARCH_X; S.crates = [c]; });
      await p.keyboard.press(k); await wait(50);
      keys.push(await p.evaluate((i) => S.crates[0].sent === L().chutes[i], i));
    }
    if (keys.some((x) => !x)) errs.push('number and arrow keys did not pick the right chutes: ' + keys);
    await p.evaluate(() => { if (S.mode === 'why') whyDone(); title(); });
    // robot poses, frozen for a look
    for (const pose of ['idle', 'allow', 'block', 'wrong', 'breach', 'cheer', 'coach']) {
      await p.evaluate((pose) => { hideCard(); setPose(pose, 50); }, pose); await wait(150);
      const r = await p.evaluate(() => { const b = document.getElementById('c').getBoundingClientRect(), k = b.width / 384; return { x: b.left + 170 * k, y: b.top + 112 * k, width: 76 * k, height: 78 * k }; });
      await p.screenshot({ path: `${out}/pose-${pose}.png`, clip: r });
    }
    await p.evaluate(() => title());
    // losing run: always the wrong chute
    await startWorld(p, 0); await clickText(p, 'Open the gate');
    for (let i = 0; i < 1500; i++) { const st = await p.evaluate(() => { playStep('wrong'); if (!document.getElementById('screen').hidden && S.mode !== 'over' && S.mode !== 'why') { if (S.rv) { const q = document.querySelector('.quiz button:not([disabled])'); if (q) q.click(); else [...document.querySelectorAll('#card .btns button')].find((x) => /Next question|Continue/.test(x.textContent))?.click(); } else (document.querySelector('.perk') || [...document.querySelectorAll('#card button')].find((e) => e.textContent === 'Open the gate'))?.click(); } return S.mode; }); if (st === 'over') break; await wait(80); }
    await wait(500); await p.screenshot({ path: `${out}/results-lost.png` });
    const lost = await p.evaluate(() => ({ mode: S.mode, shields: S.shields, kicker: document.querySelector('.kicker').textContent }));
    if (lost.mode !== 'over' || lost.kicker !== 'The network went down') errs.push('losing run did not end the game: ' + JSON.stringify(lost));
    await p.evaluate(() => document.activeElement.blur());
    // Shift+O toggles music only, O toggles effects only
    await p.keyboard.down('Shift'); await p.keyboard.press('O'); await p.keyboard.up('Shift'); await p.keyboard.press('o');
    const tg = await p.evaluate(() => ({ music: musicOn, sfx: sfxOn }));
    if (tg.music || tg.sfx) errs.push('Shift+O and O did not turn music and effects off: ' + JSON.stringify(tg));
  }
  await b.close();
  console.log('errors', errs.length ? errs : 'none');
  if (errs.length) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });
