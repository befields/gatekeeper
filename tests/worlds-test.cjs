// Worlds 4 and 5, end to end: the Outpost's image and Secret rules and the Night Shift's runtime rules,
// with a perfect run through both worlds on a device that has already cleared worlds 1 to 3.
const puppeteer = require('puppeteer-core');
const path = require('path'), fs = require('fs');
const file = 'file://' + (process.env.GK_FILE || path.join(__dirname, '..', 'gatekeeper.html'));
const out = path.join(__dirname, '..', 'shots'); fs.mkdirSync(out, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fails = [];
const fixHelper = require('./fix-helper.cjs');
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };

(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: 'new' });
  const errs = [];
  const p = await b.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.setViewport({ width: 1366, height: 768 });
  await p.evaluateOnNewDocument(fixHelper);
  await p.evaluateOnNewDocument(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('gatekeeper-proto', JSON.stringify({ theme: 'dark', music: false, sfx: false, howSeen: true, cleared: { 0: true, 1: true, 2: true } })); } });
  await p.goto(file + '?booth=off'); await wait(600);
  const ev = (fn, ...a) => p.evaluate(fn, ...a);
  const clickText = (t) => ev((t) => { const x = [...document.querySelectorAll('#card button')].find((e) => e.textContent.trim() === t); if (!x) throw new Error('no button ' + t); x.click(); }, t);
  // the case review after each level: answer every question right through the buttons
  const answerReview = async () => { for (let k = 0; k < 4; k++) { if (!(await ev(() => !!S.rv))) break;
    await ev(() => { const q = S.rv.qs[S.rv.i]; document.querySelectorAll('.quiz button')[q.opts.findIndex((o) => o.ok)].click(); }); await wait(80);
    await ev(() => [...document.querySelectorAll('#card .btns button')].find((x) => /Next question|Continue/.test(x.textContent)).click()); await wait(150); } };
  const playLevel = async (seen) => {
    await clickText('Open the gate');
    for (let i = 0; i < 2000; i++) {
      const st = await ev(() => { solveAll(); const c = current(); let act = null; if (S.mode === 'play' && c && atScanner(c)) { act = needed(c); decide(act); solveAll(); } return { mode: S.mode, act, hidden: document.getElementById('screen').hidden }; });
      if (st.act === 'rebuild') seen.mid++; if (st.act === 'block') seen.held++;
      if (st.mode === 'levelEnd' && !st.hidden) break;
      await wait(70);
    }
    await wait(300);
    await answerReview();
    seen.levels.push(await ev(() => ({ id: L().id, correct: S.correct, decisions: S.decisions, card: document.getElementById('card').innerText })));
  };

  await ev(() => worldMap()); await wait(200);
  const lock = await ev(() => [...document.querySelectorAll('.world')].map((w) => w.getAttribute('aria-disabled')).join());
  check(lock === 'false,false,false,false,true', `after World 3 the Outpost is open and Night Shift is locked (${lock})`);
  check(await ev(() => !document.querySelector('.world:nth-child(4)').textContent.includes('Coming later')), 'the Outpost tile is a real world now, not "coming later"');

  // ---- World 4: the Outpost ----
  await ev(() => document.querySelectorAll('.world')[3].click()); await wait(200);
  check(await ev(() => sceneNow() === 'outpost' && S.trips === null && !/trips/.test(document.getElementById('card').innerText)), 'level 4-1 starts at the outpost, with no trip budget');
  await p.screenshot({ path: `${out}/w-outpost-intro.png` });
  const seen4 = { mid: 0, held: 0, levels: [] };
  for (let lv = 0; lv < 4; lv++) {
    if (lv === 0) {
      const hudOk = await ev(() => ({ mid: document.getElementById('bRebuild').textContent, block: document.getElementById('bBlock').textContent, chip: !!document.querySelector('#rules .trips') }));
      check(hudOk.mid === '↓ Fixopen it, fix the line' && hudOk.block === '← Blockhold it at the gate' && !hudOk.chip, `outpost buttons, and no trips chip: ${JSON.stringify(hudOk)}`);
    }
    await playLevel(seen4);
    if (lv < 3) await ev(() => document.querySelector('.perk').click()); else await clickText('See your results');
    await wait(250);
  }
  check(seen4.levels.length === 4 && seen4.levels.every((l) => l.correct === l.decisions), `perfect run through the Outpost (${seen4.levels.map((l) => `${l.id} ${l.correct}/${l.decisions}`).join(', ')})`);
  check(seen4.mid > 0 && seen4.held > 0, `specs were fixed (${seen4.mid}) and lookalike registries blocked (${seen4.held})`);
  check(await ev(() => { const t = document.getElementById('card').innerText; return t.includes('Pin the image') && t.includes('Passwords belong in Secrets') && [...document.querySelectorAll('#card button')].some((x) => x.textContent === 'Next: Night Shift'); }), 'the Outpost results show the image and Secret facts and offer Night Shift');
  await p.screenshot({ path: `${out}/w-outpost-results.png` });

  // the Outpost's rules on their own: :latest and a typed password are fixed, a lookalike registry is blocked, block wins
  const r4 = await ev(() => { const base = { rules: ['latest', 'secret', 'reg'], bad: {}, needs: {}, fixed: {} }; return [needed(base), needed({ ...base, bad: { latest: true } }), needed({ ...base, bad: { secret: true } }), needed({ ...base, bad: { reg: true } }), needed({ ...base, bad: { latest: true, reg: true } })]; });
  check(r4.join() === 'allow,rebuild,rebuild,block,block', `outpost rules: clean ship, :latest fix, password fix, lookalike block, both block (${r4})`);
  const fixLatest = await ev(() => { newGame(false, WORLDS[3].levels, 3); S.mode = 'play'; hideCard(); const c = makeCrate('latest'); c.x = ARCH_X; S.crates = [c]; decide('rebuild'); const lines = [...document.querySelectorAll('#card .spec button')].map((x) => x.textContent); solveFix(); const opts = [...document.querySelectorAll('#card .quiz button')].map((x) => x.textContent); solveFix(); return { lines, opts, toast: document.getElementById('toast').textContent, mode: S.mode }; });
  check(fixLatest.lines.some((t) => /:latest$/.test(t)) && fixLatest.opts.some((t) => /:stable/.test(t)) && /exact version/.test(fixLatest.toast) && fixLatest.mode === 'play', `fixing :latest: the line, the choices (a moving tag is a wrong one) and what the fix did (${JSON.stringify(fixLatest)})`);
  await ev(() => title()); await wait(150);

  // ---- World 5: Night Shift ----
  await ev(() => { store.cleared = { ...store.cleared, 3: true }; save(); worldMap(); }); await wait(150);
  await ev(() => document.querySelectorAll('.world')[4].click()); await wait(200);
  check(await ev(() => sceneNow() === 'night' && S.trips === null), 'Night Shift has no trip budget');
  const seen5 = { mid: 0, held: 0, levels: [] };
  for (let lv = 0; lv < 4; lv++) {
    if (lv === 1) {
      const n = await ev(() => ({ mid: document.getElementById('bRebuild').textContent, block: document.getElementById('bBlock').textContent, allow: document.getElementById('bAllow').textContent }));
      check(n.mid === '↓ Kill poda healthy copy replaces it' && n.block === '← Blockdeny the request' && n.allow === 'Allow →let it keep running', `night buttons: ${JSON.stringify(n)}`);
    }
    await playLevel(seen5);
    if (lv === 0) await p.screenshot({ path: `${out}/w-night-levelend.png` });
    if (lv < 3) await ev(() => document.querySelector('.perk').click()); else await clickText('See your results');
    await wait(250);
  }
  check(seen5.levels.length === 4 && seen5.levels.every((l) => l.correct === l.decisions), `perfect run through Night Shift (${seen5.levels.map((l) => `${l.id} ${l.correct}/${l.decisions}`).join(', ')})`);
  check(seen5.mid > 0, `pods were killed and replaced (${seen5.mid})`);
  const end = await ev(() => ({ text: document.getElementById('card').innerText, next: [...document.querySelectorAll('#card button')].some((x) => x.textContent.startsWith('Next:')), cleared: JSON.parse(localStorage.getItem('gatekeeper-proto')).cleared }));
  check(end.text.includes('Watch what runs') && end.text.includes('Deny the request') && !end.next && end.cleared[4], 'Night Shift results: both runtime facts, no next world, World 5 saved as cleared');
  await p.screenshot({ path: `${out}/w-night-results.png` });
  // the readout and the rules: a pod running netcat needs killing, an exec request needs denying, both at once: deny
  const r5 = await ev(() => { const base = { rules: ['netcat', 'miner', 'exec'], bad: {}, needs: {}, fixed: {}, proc: 'nginx' }; return [needed(base), needed({ ...base, bad: { netcat: true } }), needed({ ...base, bad: { exec: true } }), needed({ ...base, bad: { netcat: true, exec: true } })]; });
  check(r5.join() === 'allow,rebuild,block,block', `runtime rules: clean allow, netcat kill, exec deny, both deny (${r5})`);

  await b.close();
  check(!errs.length, `no page errors${errs.length ? ': ' + errs.join(' | ') : ''}`);
  console.log(fails.length ? `\n${fails.length} failed` : '\nall world 4 and 5 checks passed');
  if (fails.length) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });
