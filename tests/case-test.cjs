// Case files: the case brief on each floor's first level, the neutral label panel, the why card after a
// wrong chute (the label, the table row, the reason), and the case review after each level.
const puppeteer = require('puppeteer-core');
const path = require('path'), fs = require('fs');
const file = 'file://' + (process.env.GK_FILE || path.join(__dirname, '..', 'gatekeeper.html'));
const out = path.join(__dirname, '..', 'shots'); fs.mkdirSync(out, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fails = [];
const playHelper = require('./play-helper.cjs');
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };

(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: 'new' });
  const errs = [];
  const p = await b.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.setViewport({ width: 1366, height: 768 });
  await p.evaluateOnNewDocument(playHelper);
  await p.evaluateOnNewDocument(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('gatekeeper-proto', JSON.stringify({ theme: 'dark', music: false, sfx: false, howSeen: true, cleared: { 0: true, 1: true, 2: true, 3: true, 4: true } })); } });
  await p.goto(file + '?booth=off'); await wait(600);
  const ev = (fn, ...a) => p.evaluate(fn, ...a);
  const card = () => ev(() => document.getElementById('card').innerText);
  const clickText = (t) => ev((t) => { const x = [...document.querySelectorAll('#card button')].find((e) => e.textContent.trim() === t); if (!x) throw new Error('no button ' + t); x.click(); }, t);

  // ---- the data: every row has a reason, every topic two questions and a "you can now" line ----
  const data = await ev(() => {
    const bad = [];
    for (const [id, r] of Object.entries(ROWS)) {
      if (!r.why || r.why.length < 30) bad.push(`${id}: no why`);
      if (!r.dynamic && !r.when) bad.push(`${id}: no table text`);
      if (!r.dynamic && !r.to && !r.toText) bad.push(`${id}: no chute`);
      if (r.to && !CHUTES[r.to]) bad.push(`${id}: unknown chute ${r.to}`);
      if (!QUIZ[r.topic] || QUIZ[r.topic].length !== 2) bad.push(`${r.topic}: needs 2 questions`);
      if (!CAN[r.topic]) bad.push(`${r.topic}: no “you can now” line`);
    }
    for (const [t, qs] of Object.entries(QUIZ)) for (const q of qs) if (q.a.length !== 3 || !q.why || new Set(q.a).size !== 3) bad.push(`${t}: bad question ${q.q}`);
    const qs = Object.values(QUIZ).flat().map((q) => q.q);
    if (new Set(qs).size !== qs.length) bad.push('duplicate question');
    for (const w of WORLDS) { if (!w.case || !w.case.from || !w.case.situation || !w.case.orders) bad.push(`${w.name}: no case`); if (!w.device || !w.gate) bad.push(`${w.name}: no device or layer`); }
    for (const l of WORLDS.flatMap((w) => w.levels)) {
      if (!l.id.endsWith('-1') && !l.brief) bad.push(`${l.id}: no brief`);
      for (const r of l.rows) if (!ROWS[r]) bad.push(`${l.id}: unknown row ${r}`);
      for (const ch of l.chutes) if (!CHUTES[ch]) bad.push(`${l.id}: unknown chute ${ch}`);
      for (const r of l.rows) if (ROWS[r].to && !l.chutes.includes(ROWS[r].to)) bad.push(`${l.id}: row ${r} needs ${ROWS[r].to}, missing`);
      for (const ch of l.chutes) if (!l.rows.some((r) => ROWS[r].to === ch || (r === 'hboth'))) bad.push(`${l.id}: chute ${ch} has no row`);
      if (l.chutes.length > 5) bad.push(`${l.id}: more than 5 chutes`);
    }
    return bad;
  });
  check(data.length === 0, `every row has a reason, every topic two questions, every floor a case, every chute a row ${data.join('; ')}`);

  // quizPick: two different questions with exactly one right answer, for every level
  const picks = await ev(() => {
    const bad = [];
    for (let wi = 0; wi < WORLDS.length; wi++) { newGame(false, WORLDS[wi].levels, wi);
      for (let li = 0; li < 4; li++) { S.level = li; S.asked = {}; const qs = quizPick(L());
        if (qs.length !== 2 || qs[0].q === qs[1].q) bad.push(`${L().id}: ${qs.length} questions`);
        for (const q of qs) { if (q.opts.filter((o) => o.ok).length !== 1) bad.push(`${L().id}: right answers`); if (!L().rules.includes(q.r)) bad.push(`${L().id}: off-level question ${q.r}`); } } }
    newGame(false, WORLDS[0].levels, 0); S.level = 1; S.asked = {}; const first = quizPick(L())[0].r;
    return { bad, first };
  });
  check(picks.bad.length === 0, `every level gets two different questions from its own rules, one right answer each ${picks.bad.join('; ')}`);
  check(picks.first === 'link', `level 1-2 asks about its new rule first (${picks.first})`);

  // ---- the case file on floor 1, level 1 ----
  await ev(() => { store.coached = {}; startWorld(0); }); await wait(250);
  let t = await card();
  check(/Case file · from: Facilities/.test(t) && /What happened:/.test(t) && /Your orders:/.test(t) && /You are the network card/.test(t), 'level 1-1 opens with the case file and says which device you are');
  check(/New on the wall table:/.test(t) && /If the label says Signal: light → press 1 Fiber/.test(t) && /Chutes: 1 Fiber · 2 Copper · 3 Wi-Fi/.test(t), 'the level card lists the new rows and the numbered chutes');
  await p.screenshot({ path: `${out}/case-file-1366.png` });
  await clickText('Open the gate');

  // the worked example: the coach names the label, the row and the chute, and lights them
  await p.waitForFunction(() => { const c = current(); return c && atScanner(c) && c.coach; }, { timeout: 20000 });
  const ex = await ev(() => { const c = current(); return { coach: document.getElementById('coach').textContent, glow: document.querySelector('.chute.glow')?.dataset.ch, need: c.need, hi: document.querySelector('#table .trow.hi')?.dataset.key, row: c.row, chips: [...document.querySelectorAll('#irow .tag')].map((x) => x.className) }; });
  check(/Watch first/.test(ex.coach) && ex.glow === ex.need && ex.hi === ex.row && /press/.test(ex.coach), `a worked example names the label, the row and the chute, and lights both (${ex.coach})`);
  check(ex.chips.length && ex.chips.every((c) => c === 'tag yaml n'), 'the label panel is neutral: no colour hints at the answer');
  const nudge = await ev(() => { const c = current(); decide(wrongChute(c)); return { still: current() === c && !c.choice, coach: document.getElementById('coach').textContent, shields: S.shields }; });
  check(nudge.still && /The row says/.test(nudge.coach) && nudge.shields === 5, `a wrong press on a worked example only points back at the row, with no shield lost (${nudge.coach})`);
  await ev(() => playStep());
  check(/^Right\./.test(await ev(() => document.getElementById('toast').textContent)), 'the right chute on a worked example explains why it was right');
  for (let i = 0; i < 400; i++) { const st = await ev(() => { const c = current(); if (c && atScanner(c)) { if (c.coach) { playStep(); return 'coach'; } return 'real'; } return 'wait'; }); if (st === 'real') break; await wait(60); }

  // ---- a wrong chute: the why card shows the label, the table row and the reason ----
  const miss = await ev(() => { const c = current(); const need = c.need, ch = wrongChute(c); decide(ch); return { mode: S.mode, title: document.getElementById('cardTitle').textContent, card: document.getElementById('card').innerText, need: chName(need), ch: chName(ch), row: rowWhen(c.key), why: ROWS[c.row].why, last: S.lastMsg, hi: S.hiKey === c.key }; });
  check(miss.mode === 'why' && miss.title === `That one goes to ${miss.need}, not ${miss.ch}.` && /the label/i.test(miss.card) && /the table row/i.test(miss.card) && miss.card.includes(miss.row) && miss.card.includes(miss.why), `a wrong chute pauses on a why card: the label, the row, the reason (${miss.title})`);
  check(miss.hi && miss.last.includes(miss.row), 'the row is lit on the table, and the results remember the miss');
  await p.screenshot({ path: `${out}/case-why-1366.png` });
  await ev(() => whyDone());
  // too slow says so
  const slow = await ev(() => { hideCard(); S.mode = 'play'; S.coachQ = []; const c = makeCrate('radio'); c.x = ARCH_X; S.crates = [c]; decide(null, true); return document.getElementById('cardTitle').textContent; });
  check(slow === 'Too slow: that one goes to Wi-Fi.', `running out of time is a miss too (${slow})`);
  await ev(() => whyDone());

  // ---- level 1-2: a brief, not the full case file ----
  await ev(() => { S.level = 1; S.shields = 3; intro(); }); await wait(250);
  t = await card();
  check(/Today: Some sockets in the basement have gone dark/.test(t) && !/Case file · from/.test(t), 'level 1-2 has a brief, not the full case file');

  // ---- the case review after a level ----
  await ev(() => { newGame(false, WORLDS[0].levels, 0); S.level = 1; S.asked = {}; S.decisions = 4; S.correct = 4; S.score = 1000; S.mode = 'levelEnd'; levelEnd(); }); await wait(200);
  t = await card();
  check(/Case review · question 1 of 2/i.test(t) && (await ev(() => document.querySelectorAll('.quiz button').length)) === 3, 'after a level, the case review asks question 1 of 2 with three answers');
  check(await ev(() => document.activeElement && document.activeElement.closest('.quiz') !== null), 'the first answer has keyboard focus');
  await p.screenshot({ path: `${out}/case-review-1366.png` });
  const wrong = await ev(() => { const q = S.rv.qs[0], i = q.opts.findIndex((o) => !o.ok); document.querySelectorAll('.quiz button')[i].click(); const bs = [...document.querySelectorAll('.quiz button')];
    return { score: S.score, why: document.querySelector('.qwhy')?.textContent, marks: bs.map((x) => x.textContent.slice(0, 1)).join(''), disabled: bs.every((x) => x.disabled), right: !!document.querySelector('.quiz button.right'), wrongCls: !!document.querySelector('.quiz button.wrong') }; });
  check(wrong.score === 1000 && /^Not quite\./.test(wrong.why) && wrong.disabled && wrong.right && wrong.wrongCls && /✓/.test(wrong.marks) && /✗/.test(wrong.marks), `a wrong answer shows ✗, the right one ✓, and why, with no points (${JSON.stringify(wrong)})`);
  await clickText('Next question'); await wait(120);
  const right = await ev(() => { const q = S.rv.qs[1]; document.querySelectorAll('.quiz button')[q.opts.findIndex((o) => o.ok)].click(); return { score: S.score, why: document.querySelector('.qwhy')?.textContent }; });
  check(right.score === 1100 && /^Right\. \+100/.test(right.why), `a right answer is worth 100 points (${right.score})`);
  await clickText('Next question'); await wait(120);
  const again = await ev(() => ({ t: document.getElementById('card').innerText, q: S.rv.qs[2].q === S.rv.qs[0].q }));
  check(/second try/i.test(again.t) && again.q, 'the missed question comes back for a second try at the end of the review');
  const r2 = await ev(() => { const q = S.rv.qs[2]; document.querySelectorAll('.quiz button')[q.opts.findIndex((o) => o.ok)].click(); return S.score; });
  check(r2 === 1150, `a right second try is worth 50 (${r2})`);
  await clickText('Continue'); await wait(200);
  t = await card();
  check(/case review 1 of 2/.test(t) && (await ev(() => !!document.querySelector('.perk'))), 'then the level card shows the review result and the upgrades');

  // the review can be turned off in Settings; then the level card comes straight away
  await ev(() => soundCard(title)); await wait(150);
  await ev(() => [...document.querySelectorAll('#card button')].find((x) => x.textContent.startsWith('Case review after each level')).click()); await wait(120);
  check(await ev(() => store.review === false && [...document.querySelectorAll('#card button')].some((x) => x.textContent === 'Case review after each level: off')), 'Settings turns the case review off');
  check(await ev(() => ![...document.querySelectorAll('#card button')].some((x) => /Colour hints/.test(x.textContent))), 'there is no colour-hints setting: the answer is always on the wall table, never in a colour');
  await ev(() => { newGame(false, WORLDS[0].levels, 0); S.decisions = 2; S.correct = 2; S.mode = 'levelEnd'; levelEnd(); }); await wait(150);
  check(await ev(() => !S.rv && !!document.querySelector('.perk')), 'with the review off, the level card comes straight away');
  check(await ev(() => { const was = booth; booth = true; const r = reviewOn(); booth = was; return r; }), 'booth mode keeps a check question');

  // the end of a floor reports the review total
  await ev(() => { store.review = true; newGame(false, WORLDS[0].levels, 0); S.level = 3; S.quizAsked = 8; S.quizRight = 7; S.mode = 'play'; endGame(true); }); await wait(200);
  check(/case review 7 of 8 right/.test(await card()), 'the results card reports the review total');

  // phones: the case file, the why card and the review fit
  for (const [w, hh] of [[390, 844], [844, 390]]) for (const theme of ['dark', 'light']) {
    await p.setViewport({ width: w, height: hh, isMobile: w < 600, hasTouch: true });
    await ev((th) => { setTheme(th); store.coached = {}; startWorld(0); }, theme); await wait(300);
    const o1 = await ev(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
    await p.screenshot({ path: `${out}/case-file-${w}x${hh}-${theme}.png` });
    await ev(() => { S.level = 2; S.asked = {}; S.decisions = 3; S.correct = 3; S.mode = 'levelEnd'; S.reviewed = false; levelEnd(); }); await wait(200);
    await ev(() => { const q = S.rv.qs[0]; document.querySelectorAll('.quiz button')[q.opts.findIndex((o) => !o.ok)].click(); }); await wait(150);
    const o2 = await ev(() => { const c = document.getElementById('card').getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, iw: innerWidth, cardFits: c.left >= 0 && c.right <= innerWidth + 1 }; });
    await p.screenshot({ path: `${out}/case-review-${w}x${hh}-${theme}.png` });
    check(o1.sw <= o1.iw && o2.sw <= o2.iw && o2.cardFits, `${w}×${hh} ${theme}: the case file and review fit with no sideways scroll`);
  }

  check(errs.length === 0, `no page errors ${errs.join(' | ')}`);
  await b.close();
  console.log(fails.length ? `\n${fails.length} failed` : '\nall case-file checks passed');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
