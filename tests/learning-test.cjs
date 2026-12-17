// The Arcade learning standard: you can only win by understanding, mistakes teach and come back,
// every end screen teaches (win, loss or quit), booth mode keeps the lesson, and expert mode stays fair.
const puppeteer = require('puppeteer-core');
const path = require('path'), fs = require('fs');
const file = 'file://' + (process.env.GK_FILE || path.join(__dirname, '..', 'gatekeeper.html'));
const out = path.join(__dirname, '..', 'shots'); fs.mkdirSync(out, { recursive: true });
const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fails = [];
const playHelper = require('./play-helper.cjs');
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };

(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: 'new' });
  const errs = [];
  const open = async (query, seed) => {
    const p = await b.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.setViewport({ width: 1366, height: 768 });
    await p.evaluateOnNewDocument(playHelper);
    await p.evaluateOnNewDocument((s) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('gatekeeper-proto', JSON.stringify(s)); } }, seed);
    await p.goto(file + query); await wait(600); return p;
  };
  const p = await open('?booth=off', { theme: 'dark', music: false, sfx: false, howSeen: true, cleared: { 0: true, 1: true, 2: true, 3: true, 4: true } });
  const ev = (fn, ...a) => p.evaluate(fn, ...a);
  const card = () => ev(() => document.getElementById('card').innerText);
  const openGate = () => ev(() => [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Open the gate').click());

  // ---- 2. says what you'll learn: the title, every level card, and the README ----
  check(/You’ll learn the seven layers from the bottom up/.test(await card()), 'the title screen says what you’ll learn');
  const learn = await ev(() => { const bad = []; for (let wi = 0; wi < WORLDS.length; wi++) { if ((WORLDS[wi].learn || []).length < 2 || WORLDS[wi].learn.length > 3) bad.push(`${WORLDS[wi].name}: ${WORLDS[wi].learn?.length} objectives`);
    for (let li = 0; li < 4; li++) { newGame(false, WORLDS[wi].levels, wi); S.level = li; intro(); const t = document.getElementById('card').innerText; if (!t.includes(`On ${WORLDS[wi].name} you’ll learn to:`) || !WORLDS[wi].learn.every((x) => t.includes(x))) bad.push(`${L().id} card`); } } return { bad, lines: WORLDS.flatMap((w) => w.learn) }; });
  check(learn.bad.length === 0, `every floor has 2–3 objectives, shown on every level card ${learn.bad.join('; ')}`);
  const norm = (t) => t.replace(/[’']/g, "'");
  const missingReadme = learn.lines.filter((l) => !norm(readme).includes(norm(l)));
  check(missingReadme.length === 0, `README “What you’ll learn” lists every floor objective ${missingReadme.join(' | ')}`);

  // ---- 6. you can only win by understanding ----
  // The label never names the chute: you read the label, then find its row.
  const names = await ev(() => { const bad = []; for (const [wi, w] of WORLDS.entries()) for (const [li, lv] of w.levels.entries()) { newGame(false, w.levels, wi); S.level = li; S.mode = 'play';
    for (let i = 0; i < 60; i++) { const c = makeCrate(); const n = chName(c.need); if (new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(c.plain.join(' '))) bad.push(`${lv.id} ${c.row}: “${c.plain.join(' · ')}” names ${n}`); } } return [...new Set(bad)]; });
  check(names.length === 0, `no label names its own chute ${names.slice(0, 4).join('; ')}`);
  // Pressing the same chute every time can't earn a star: each level's parcels are spread across its chutes.
  const same = await ev(() => { const res = []; for (const [wi, w] of WORLDS.entries()) for (const [li, lv] of w.levels.entries()) { let worst = 0, sum = 0; const runs = 200;
    for (let k = 0; k < runs; k++) { newGame(false, w.levels, wi); S.level = li; const prev = li > 0 ? w.levels[li - 1].rows : [], fresh = lv.boss ? [] : lv.rows.filter((r) => !prev.includes(r));
      const all = [...fresh, ...makePlan(lv, lv.count - fresh.length, fresh)], tally = {}; for (const r of all) { const to = r === 'hboth' ? 'x' : ROWS[r].to; tally[to] = (tally[to] || 0) + 1; }
      const share = Math.max(...Object.values(tally)) / all.length; sum += share; worst = Math.max(worst, share); }
    res.push({ id: lv.id, mean: +(sum / runs).toFixed(2), worst: +worst.toFixed(2) }); } return res; });
  const sameBad = same.filter((r) => r.mean >= 0.65);
  check(sameBad.length === 0, `pressing one chute every time averages under 65% on every level, short of two stars (75%): highest ${JSON.stringify(same.reduce((a, r) => (r.mean > a.mean ? r : a)))}`);
  // No chute lights up except on a worked example, and boss levels make you remember the general rows.
  const lit = await ev(() => { const bad = []; for (const [wi, w] of WORLDS.entries()) for (const [li, lv] of w.levels.entries()) { newGame(false, w.levels, wi); S.level = li; intro(); hideCard(); S.mode = 'play'; S.coachQ = []; const c = makeCrate(); c.x = ARCH_X; S.crates = [c]; hud(); inspectPanel(); if (document.querySelector('.chute.glow')) bad.push(lv.id); } return bad; });
  check(lit.length === 0, `no chute is lit for a parcel that isn’t a worked example ${lit.join(', ')}`);
  const boss = await ev(() => { newGame(false, WORLDS[0].levels, 0); S.level = 3; intro(); hideCard(); S.mode = 'play'; renderTable(); return [...document.querySelectorAll('#table .trow')].map((x) => x.classList.contains('faded')).join(); });
  check(boss === 'true,true,true,true,true', `a boss level starts with the general rows faded: you have to remember them (${boss})`);
  // Tables that need careful reading: the first match wins, so some labels look like one row but belong to another.
  const traps = await ev(() => { const r = {};
    newGame(false, WORLDS[0].levels, 0); S.level = 2; let c = makeCrate('far'); r.far = { need: c.need, label: c.plain.join(' · ') };
    newGame(false, WORLDS[3].levels, 3); S.level = 2; c = makeCrate('scan'); r.scan = { need: c.need, label: c.plain.join(' · ') };
    newGame(false, WORLDS[2].levels, 2); S.level = 1; c = makeCrate('r4'); r.r4 = { need: c.need, label: c.plain.join(' · ') };
    newGame(false, WORLDS[5].levels, 5); S.level = 2; c = makeCrate('hboth'); r.hboth = { need: c.need, label: c.plain.join(' · ') };
    const hdr = []; for (const [wi, w] of WORLDS.entries()) { newGame(false, w.levels, wi); S.level = 1; renderTable(); hdr.push(document.querySelector('#table .th').textContent); } r.hdr = hdr; return r; });
  check(traps.far.need === 'fiber' && /Signal: electricity/.test(traps.far.label), `a copper signal on a long run goes to fiber: the 100 m row is above the electricity row (${traps.far.label})`);
  check(traps.scan.need === 'block' && /To port: (22|443)/.test(traps.scan.label), `a scanner knocking on an open port is still blocked: the scanner row comes first (${traps.scan.label})`);
  check(traps.r4.need === 'local' && /198\.51\.100\./.test(traps.r4.label), `198.51.100.64 to .127 goes Local, not Office: the most specific route wins (${traps.r4.label})`);
  check(['hw', 'hs', 'hr', 'hp'].includes(traps.hboth.need) && traps.hboth.label.includes(' · '), `a ticket with two symptoms goes to the lower floor (${traps.hboth.label} → ${traps.hboth.need})`);
  check(traps.hdr.every((h) => /first row that matches wins|most specific|first|lower floor|row/.test(h)) && traps.hdr[2] === 'Two rows match? The most specific one wins.', `every table says how to read it (${traps.hdr.join(' | ')})`);

  // ---- the worked example: shows, then a wrong press only points back ----
  await ev(() => { store.coached = {}; startWorld(0); }); await wait(200);
  await ev(() => { L().speed = 140; }); await openGate();
  await p.waitForFunction(() => { const c = current(); return c && atScanner(c) && c.coach; }, { timeout: 20000 });
  const c1 = await ev(() => ({ coach: document.getElementById('coach').textContent, glow: document.querySelector('.chute.glow')?.dataset.ch, need: current().need, patience: document.querySelector('#patience').firstChild.style.width }));
  check(/Watch first/.test(c1.coach) && c1.glow === c1.need && c1.patience === '0%', `the first parcel of a new row is a worked example with no timer: ${c1.coach}`);
  await ev(() => { decide(wrongChute(current())); });
  check(await ev(() => /The row says/.test(document.getElementById('coach').textContent) && S.shields === 5), 'a wrong press on a worked example points back at the row and costs nothing');
  await ev(() => playStep());
  check(/^Right\./.test(await ev(() => document.getElementById('toast').textContent)), 'the right chute on a worked example explains why it was right');

  // ---- 7. a mistake pauses the belt and holds a why card; 10. the miss comes back ----
  for (let i = 0; i < 400; i++) { const st = await ev(() => { const c = current(); if (c && atScanner(c)) { if (c.coach) { playStep(); return 'coach'; } return 'real'; } return 'wait'; }); if (st === 'real') break; await wait(60); }
  const miss = await ev(() => { const c = current(); decide(wrongChute(c)); return { mode: S.mode, card: document.getElementById('card').innerText, misses: S.misses.length, queued: S.comebackQ.length, label: labelText(c) }; });
  check(miss.mode === 'why' && /Wrong chute/i.test(miss.card) && /the table row/i.test(miss.card), `a wrong chute pauses play on a why card with the row and the reason: ${JSON.stringify(miss.card.slice(0, 160))}`);
  await p.screenshot({ path: `${out}/learning-why-1366.png` });
  const belt = await ev(() => S.crates.map((c) => Math.round(c.x)).join());
  await wait(5500);
  const held = await ev(() => ({ mode: S.mode, open: !document.getElementById('screen').hidden, belt: S.crates.map((c) => Math.round(c.x)).join() }));
  check(held.mode === 'why' && held.open && held.belt === belt, 'the why card holds for more than 5 seconds with the belt stopped');
  await ev(() => document.activeElement.click()); await wait(100);
  check(await ev(() => S.mode === 'play' && document.getElementById('screen').hidden), 'Got it (focused, so Enter works) goes back to the belt');
  check(miss.misses === 1 && miss.queued === 1, 'the miss is recorded and queued to come back');
  let back = null;
  for (let i = 0; i < 600 && !back; i++) {
    back = await ev(() => { const c = current(); if (S.mode === 'why') { whyDone(); return null; } if (c && atScanner(c)) { const id = c.missId; const txt = document.getElementById('irow').innerText, label = labelText(c); playStep(); if (id != null) return { id, txt, label, second: S.misses[0].second }; } return null; });
    if (!back) await wait(50);
  }
  check(!!back && back.second === true && /Second try/i.test(back.txt) && back.label === miss.label, `the missed parcel came back in the same level with the same label for a second try (${JSON.stringify(back)})`);
  check(await ev(() => S.comebackQ.length === 0), 'nothing is left waiting to come back');

  // ---- stars count the case review ----
  const stars = await ev(() => { newGame(false, WORLDS[0].levels, 0); S.decisions = 4; S.correct = 4; S.rvAsked = 2; S.rvRight = 0; S.reviewed = true; S.mode = 'levelEnd'; levelEnd(); return document.querySelector('.stars').getAttribute('aria-label'); });
  check(stars === '1 of 3 stars', `perfect chutes but a missed review is not a three-star level (${stars})`);

  // ---- 5. lose on purpose in the first level: the end screen still teaches ----
  await ev(() => { store.coached = { '1-1': true }; startWorld(0); }); await wait(200);
  await ev(() => { L().speed = 140; }); await openGate();
  for (let i = 0; i < 800; i++) { const m = await ev(() => { if (S.mode === 'why') { whyDone(); return S.mode; } playStep('wrong'); return S.mode; }); if (m === 'over') break; await wait(40); }
  await wait(300);
  const lost = await card();
  check(/The network went down/i.test(lost) && /You can now…/.test(lost) && /tell fiber, copper and Wi-Fi apart/.test(lost), 'after a loss in level 1, the end screen says what you can now do');
  check(/Parcels to look at again/.test(lost) && /the right chute was/.test(lost) && /Why: /.test(lost), 'it lists every miss with the right chute and why');
  check(/Next step:/.test(lost) && /Go deeper: the docs/.test(lost) && /Seven layers/.test(lost), 'it names the next step and the docs');
  await p.screenshot({ path: `${out}/learning-lost-1366.png`, fullPage: true });

  // ---- a quit teaches too ----
  await ev(() => { startWorld(0); }); await wait(150);
  await ev(() => { L().speed = 140; }); await openGate();
  await p.waitForFunction(() => { const c = current(); return c && atScanner(c); }, { timeout: 20000 });
  await ev(() => playStep('wrong'));
  await ev(() => { if (S.mode === 'why') whyDone(); menu(true); [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Quit to main menu').click(); }); await wait(150);
  const quit = await card();
  check(/You left the tower/i.test(quit) && /You can now…/.test(quit) && /the right chute was/.test(quit) && /Next step:/.test(quit), 'quitting mid-level shows what you can now do, your misses and the next step');
  await ev(() => [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Main menu').click()); await wait(100);
  check(await ev(() => S.attract && document.getElementById('cardTitle').textContent === 'GATEKEEPER'), '…then goes to the main menu');
  // a win names the next floor
  await ev(() => { newGame(false, WORLDS[0].levels, 0); S.level = 3; S.mode = 'play'; S.seen = { signal: true, link: true, distance: true }; S.got = { signal: true, link: true }; endGame(true); }); await wait(150);
  const won = await card();
  check(/You can now…/.test(won) && /Next step: The Switch Room/.test(won) && /none/.test(won), 'a win says what you can now do and names the next floor');

  // ---- expert mode: no worked examples, harder, still teaches ----
  const ex = await ev(() => { store.expert = true; store.coached = {}; startWorld(1); const r = { coach: S.coachQ.length, shields: S.shields, card: document.getElementById('card').innerText }; store.expert = false; return r; });
  check(ex.coach === 0 && ex.shields === 3 && /expert mode/.test(ex.card) && /On The Switch Room you’ll learn to:/.test(ex.card), `expert mode skips the worked examples and has 3 shields, but still shows the objectives (${JSON.stringify({ coach: ex.coach, shields: ex.shields })})`);

  // ---- 3. says how to play: a first-time player gets three steps before the first level, once ----
  const f = await open('?booth=off', { theme: 'dark', music: false, sfx: false });
  const fev = (fn, ...a) => f.evaluate(fn, ...a);
  await fev(() => startWorld(0)); await wait(150);
  const how = await fev(() => ({ title: document.getElementById('cardTitle').textContent, t: document.getElementById('card').innerText }));
  check(how.title === 'Three steps for every parcel' && /Read the label/.test(how.t) && /Find its row/.test(how.t) && /Press the chute/.test(how.t) && /don’t need to know anything about networks/.test(how.t), 'a first-time player gets the three steps before the first level, and is told no knowledge is needed');
  await fev(() => [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Got it').click()); await wait(100);
  const lvc = await fev(() => ({ open: [...document.querySelectorAll('#card button')].some((x) => x.textContent === 'Open the gate'), t: document.getElementById('card').innerText, seen: JSON.parse(localStorage.getItem('gatekeeper-proto')).howSeen }));
  check(lvc.open && /Chutes: 1 Fiber · 2 Copper · 3 Wi-Fi/.test(lvc.t) && lvc.seen === true, `Got it opens the level card, which lists the chutes (${(lvc.t.match(/Chutes:.*/) || [''])[0]})`);
  await fev(() => startWorld(0)); await wait(100);
  check(await fev(() => document.getElementById('cardTitle').textContent !== 'Three steps for every parcel'), 'the three steps show once, not every level');
  await f.close();

  // ---- 8. booth mode keeps the lesson: worked examples, one check, the teaching end screen ----
  const q = await open('?booth', { theme: 'dark', sfx: false });
  const bev = (fn, ...a) => q.evaluate(fn, ...a);
  await bev(() => startGame()); await wait(150);
  check(await bev(() => document.getElementById('cardTitle').textContent === 'Three steps for every parcel'), 'booth: every visitor gets the three steps first');
  await bev(() => [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Got it').click()); await wait(100);
  const bt = await bev(() => { const r = { coach: [] }; for (let i = 0; i < 4; i++) { S.level = i; intro(); r.coach.push(S.coachQ.length); } S.level = 0; intro(); r.learn = /you’ll learn to:/.test(document.getElementById('card').innerText); return r; });
  check(bt.learn && bt.coach.every((n) => n >= 3), `booth shows the objectives and a worked example for every row of every level (${bt.coach})`);
  await bev(() => { lastInput = performance.now(); [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Open the gate').click(); L().speed = 140; });
  for (let i = 0; i < 800; i++) { const m = await bev(() => { lastInput = performance.now(); if (S.mode === 'why') { whyDone(); return S.mode; } if (S.rv) return 'check'; if (S.mode === 'levelEnd') { document.querySelector('.perk')?.click(); return S.mode; } if (S.mode === 'intro') { [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Open the gate')?.click(); L().speed = 140; return S.mode; } playStep('wrong'); return S.mode; }); if (m === 'check' || m === 'over') break; await wait(40); }
  const chk = await bev(() => ({ rv: !!S.rv, t: document.getElementById('card').innerText, mode: S.mode, shields: S.shields }));
  check(chk.rv && /Case review · question 1 of 1/i.test(chk.t), `a booth loss still gets one check question before the results (${JSON.stringify({ ...chk, t: chk.t.slice(0, 80) })})`);
  await bev(() => { const qq = S.rv.qs[0]; document.querySelectorAll('.quiz button')[qq.opts.findIndex((o) => !o.ok)].click(); });
  await bev(() => { [...document.querySelectorAll('#card .btns button')].find((x) => /Next question|Continue/.test(x.textContent)).click(); });
  await bev(() => { const qq = S.rv && S.rv.qs[S.rv.i]; if (qq) { document.querySelectorAll('.quiz button')[qq.opts.findIndex((o) => o.ok)].click(); [...document.querySelectorAll('#card .btns button')].find((x) => /Continue/.test(x.textContent)).click(); } }); await wait(200);
  const boothEnd = await bev(() => ({ mode: S.mode, t: document.getElementById('card').innerText, osk: !!document.querySelector('.osk'), qr: document.querySelectorAll('#card .facts figure.qr svg').length }));
  check(boothEnd.mode === 'over' && /You can now…/.test(boothEnd.t) && /the right chute was/.test(boothEnd.t) && /Case review:/.test(boothEnd.t) && /Next step:/.test(boothEnd.t), 'the booth end screen teaches: what you can do, the misses, the missed check question and the next step');
  check(boothEnd.osk && boothEnd.qr === 4, `and keeps the on-screen keyboard and the QR codes (${boothEnd.qr})`);
  await q.screenshot({ path: `${out}/learning-booth-end-1366.png`, fullPage: true });

  // phones: the why card and the three-step card fit
  for (const [w, hh] of [[390, 844], [844, 390]]) for (const th of ['dark', 'light']) {
    await p.setViewport({ width: w, height: hh, isMobile: w < 600, hasTouch: true });
    await ev((t) => { setTheme(t); buildSprites(); store.coached = { '1-1': true }; startWorld(0); S.mode = 'play'; hideCard(); const c = makeCrate('radio'); c.x = ARCH_X; S.crates = [c]; decide('fiber'); }, th); await wait(200);
    const o = await ev(() => { const r = document.getElementById('card').getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, iw: innerWidth, fits: r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 }; });
    await p.screenshot({ path: `${out}/learning-why-${w}x${hh}-${th}.png` });
    check(o.sw <= o.iw && o.fits, `${w}×${hh} ${th}: the why card fits with no sideways scroll`);
    await ev(() => { whyDone(); quickHow(() => {}); }); await wait(150);
    const hw = await ev(() => { const c = document.getElementById('card'), r = c.getBoundingClientRect(), g = [...c.querySelectorAll('button')].find((x) => x.textContent === 'Got it'); return { sw: document.documentElement.scrollWidth, iw: innerWidth, fits: r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1, focus: document.activeElement === g }; });
    await p.screenshot({ path: `${out}/learning-how-${w}x${hh}-${th}.png` });
    check(hw.sw <= hw.iw && hw.fits && hw.focus, `${w}×${hh} ${th}: the three-step card fits with no sideways scroll, Got it focused`);
  }

  check(errs.length === 0, `no page errors ${errs.join(' | ')}`);
  await b.close();
  console.log(fails.length ? `\n${fails.length} failed` : '\nall learning checks passed');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
