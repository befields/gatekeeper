// Case files: the case brief on each world's first level, neutral scanner evidence unless colour
// hints are on, what a breach did and why, what a rebuild does, and the case review after each level.
const puppeteer = require('puppeteer-core');
const path = require('path'), fs = require('fs');
const file = 'file://' + (process.env.GK_FILE || path.join(__dirname, '..', 'gatekeeper.html'));
const out = path.join(__dirname, '..', 'shots'); fs.mkdirSync(out, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };

(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: 'new' });
  const errs = [];
  const p = await b.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.setViewport({ width: 1366, height: 768 });
  await p.evaluateOnNewDocument(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('gatekeeper-proto', JSON.stringify({ theme: 'dark', music: false, sfx: false, howSeen: true, cleared: { 0: true, 1: true, 2: true, 3: true } })); } });
  await p.goto(file + '?booth=off'); await wait(600);
  const ev = (fn, ...a) => p.evaluate(fn, ...a);
  const card = () => ev(() => document.getElementById('card').innerText);
  const clickText = (t) => ev((t) => { const x = [...document.querySelectorAll('#card button')].find((e) => e.textContent.trim() === t); if (!x) throw new Error('no button ' + t); x.click(); }, t);

  // ---- the data: every rule has a consequence, a fix step where it has a fix, and two questions ----
  const data = await ev(() => {
    const bad = [];
    for (const [r, x] of Object.entries(RULES)) {
      if (!x.attack) bad.push(`${r}: no attack`);
      if (x.act === 'fix' && !x.step && r !== 'cve') bad.push(`${r}: no step`);
      if (!QUIZ[r] || QUIZ[r].length !== 2) bad.push(`${r}: needs 2 questions`);
      for (const q of QUIZ[r] || []) if (q.a.length !== 3 || !q.why || new Set(q.a).size !== 3) bad.push(`${r}: bad question ${q.q}`);
    }
    const qs = Object.values(QUIZ).flat().map((q) => q.q);
    if (new Set(qs).size !== qs.length) bad.push('duplicate question');
    for (const w of WORLDS) if (!w.case || !w.case.from || !w.case.situation || !w.case.orders) bad.push(`${w.name}: no case`);
    for (const l of WORLDS.flatMap((w) => w.levels)) if (!l.id.endsWith('-1') && !l.brief) bad.push(`${l.id}: no brief`);
    return bad;
  });
  check(data.length === 0, `every rule has a consequence, a fix step and two questions; every world a case; every later level a brief ${data.join('; ')}`);

  // quizPick: two different questions with exactly one right answer, for every level
  const picks = await ev(() => {
    const bad = [];
    for (let wi = 0; wi < WORLDS.length; wi++) { newGame(false, WORLDS[wi].levels, wi);
      for (let li = 0; li < 4; li++) { S.level = li; S.asked = {}; const qs = quizPick(L());
        if (qs.length !== 2 || qs[0].q === qs[1].q) bad.push(`${L().id}: ${qs.length} questions`);
        for (const q of qs) { if (q.opts.filter((o) => o.ok).length !== 1) bad.push(`${L().id}: right answers`); if (!L().rules.includes(q.r)) bad.push(`${L().id}: off-level question ${q.r}`); } } }
    // a new rule is asked about first
    newGame(false, WORLDS[0].levels, 0); S.level = 1; S.asked = {}; const first = quizPick(L())[0].r;
    return { bad, first };
  });
  check(picks.bad.length === 0, `every level gets two different questions from its own rules, one right answer each ${picks.bad.join('; ')}`);
  check(picks.first === 'cve', `level 1-2 asks about its new rule first (${picks.first})`);

  // ---- the case file on World 1, level 1 ----
  await ev(() => { store.coached = {}; startWorld(0); }); await wait(250);
  let t = await card();
  check(/Case file · from: Platform team/.test(t) && /What happened:/.test(t) && /Your orders:/.test(t), 'level 1-1 opens with the case file: who it’s from, what happened, your orders');
  await p.screenshot({ path: `${out}/case-file-1366.png` });
  await clickText('Open the gate');

  // the practice crate keeps its colours; after it, the scanner is neutral
  await p.waitForFunction(() => { const c = current(); return c && atScanner(c) && c.coach; }, { timeout: 20000 });
  check(await ev(() => { const c = current(); c.signed = false; lastInspect = ''; inspectPanel(); const r = !!document.querySelector('#irow .tag.risk') && !document.querySelector('#irow .tag.good, #irow .tag.bad, #irow .tag.fix'); c.signed = true; lastInspect = ''; inspectPanel(); return r; }), 'the practice crate marks a risky reading, without the button colours');
  for (let i = 0; i < 400; i++) { const st = await ev(() => { const c = current(); if (c && atScanner(c)) { if (c.coach) { decide(needed(c)); return 'coach'; } return 'real'; } return 'wait'; }); if (st === 'real') break; await wait(60); }
  await wait(80);
  check(await ev(() => document.querySelectorAll('#irow .tag.n').length > 0 && !document.querySelector('#irow .tag.good, #irow .tag.bad, #irow .tag.fix, #irow .tag.risk')), 'after practice the scanner readings are neutral: you read the evidence');
  await ev(() => { store.hints = true; const c = current(); c.signed = false; lastInspect = ''; }); await wait(120);
  check(await ev(() => !!document.querySelector('#irow .tag.risk') && !document.querySelector('#irow .tag.good, #irow .tag.bad, #irow .tag.fix')), 'with Colour hints on, a risky reading is marked as a risk, never with a button colour');
  await ev(() => { store.hints = false; lastInspect = ''; });

  // a breach says what happened and why
  const breach = await ev(() => { const c = current(); c.signed = false; decide('allow'); return { card: document.getElementById('card').innerText, mode: S.mode, last: S.lastMsg }; });
  check(breach.mode === 'why' && /Breach/i.test(breach.card) && /The unsigned image had been swapped/.test(breach.card) && /Why it was risky: it isn’t signed/.test(breach.card), `a breach pauses the belt and says what happened and why: ${JSON.stringify(breach.card)}`);
  check(/^Breach: .*Why it was risky/.test(breach.last), 'the results remember the breach and its reason');
  await ev(() => whyDone());
  await p.screenshot({ path: `${out}/case-breach-1366.png` });

  // ---- level 1-2: a case update, and a rebuild shows what it does ----
  await ev(() => { S.level = 1; S.shields = 3; intro(); }); await wait(250);
  t = await card();
  check(/Case update: The scan results are in/.test(t) && !/Case file · from/.test(t), 'level 1-2 has a case update, not the full case file');
  await clickText('Open the gate');
  for (let i = 0; i < 500; i++) { const st = await ev(() => { const c = current(); if (c && atScanner(c)) { if (c.coach) { decide(needed(c)); return 'coach'; } return 'real'; } return 'wait'; }); if (st === 'real') break; await wait(60); }
  const step = await ev(() => { const c = current(); c.cve = 9.5; c.fixable = true; c.signed = true; decide('rebuild'); return document.getElementById('toast').textContent; });
  check(/patched base image: new digest, signed again/.test(step), `a rebuild says what the pipeline does: ${JSON.stringify(step)}`);
  const trip = await ev(() => { newGame(false, WORLDS[3].levels, 3); S.level = 1; S.trips = 4; S.mode = 'play'; const c = makeCrate('cve'); c.x = ARCH_X; c.signed = true; c.mirrored = true; S.crates = [c]; decide('rebuild'); return document.getElementById('toast').textContent; });
  check(/connected side, carried across the gap/.test(trip), `at the outpost, a patch rides the next trip: ${JSON.stringify(trip)}`);

  // ---- the case review after a level ----
  await ev(() => { newGame(false, WORLDS[0].levels, 0); S.level = 1; S.asked = {}; S.decisions = 4; S.correct = 4; S.score = 1000; S.mode = 'levelEnd'; levelEnd(); }); await wait(200);
  t = await card();
  check(/Case review · question 1 of 2/i.test(t) && (await ev(() => document.querySelectorAll('.quiz button').length)) === 3, 'after a level, the case review asks question 1 of 2 with three answers');
  check(await ev(() => document.activeElement && document.activeElement.closest('.quiz') !== null), 'the first answer has keyboard focus');
  await p.screenshot({ path: `${out}/case-review-1366.png` });
  const wrong = await ev(() => { const q = S.rv.qs[0], i = q.opts.findIndex((o) => !o.ok); document.querySelectorAll('.quiz button')[i].click(); const bs = [...document.querySelectorAll('.quiz button')];
    return { score: S.score, why: document.querySelector('.qwhy')?.textContent, marks: bs.map((x) => x.textContent.slice(0, 1)).join(''), disabled: bs.every((x) => x.disabled), right: !!document.querySelector('.quiz button.right'), wrongCls: !!document.querySelector('.quiz button.wrong') }; });
  check(wrong.score === 1000 && /^Not quite\./.test(wrong.why) && wrong.disabled && wrong.right && wrong.wrongCls && /✓/.test(wrong.marks) && /✗/.test(wrong.marks), `a wrong answer shows ✗, the right one ✓, and why, with no points (${JSON.stringify(wrong)})`);
  await p.screenshot({ path: `${out}/case-review-answer-1366.png` });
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
  await ev(() => [...document.querySelectorAll('#card button')].find((x) => x.textContent.startsWith('Colour hints')).click()); await wait(120);
  check(await ev(() => store.hints === true && JSON.parse(localStorage.getItem('gatekeeper-proto')).hints === true), 'Settings turns colour hints on, and it’s saved');
  await ev(() => { newGame(false, WORLDS[0].levels, 0); S.decisions = 2; S.correct = 2; S.mode = 'levelEnd'; levelEnd(); }); await wait(150);
  check(await ev(() => !S.rv && !!document.querySelector('.perk')), 'with the review off, the level card comes straight away');

  // booth mode: quick run, colour hints on, no review
  check(await ev(() => { const was = booth; booth = true; const r = !hintsOn() && reviewOn(); booth = was; return r; }), 'booth mode reads neutral evidence too, and keeps a check question');

  // the end of a world reports the review total
  await ev(() => { store.review = true; newGame(false, WORLDS[0].levels, 0); S.level = 3; S.quizAsked = 8; S.quizRight = 7; S.mode = 'play'; endGame(true); }); await wait(200);
  check(/case review 7 of 8 right/.test(await card()), 'the results card reports the review total');

  // phones: the case file and the review fit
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
