// The Arcade learning standard: you can only win by understanding, mistakes teach and come back,
// every end screen teaches (win, loss or quit), and booth mode keeps the lesson.
const puppeteer = require('puppeteer-core');
const path = require('path'), fs = require('fs');
const file = 'file://' + (process.env.GK_FILE || path.join(__dirname, '..', 'gatekeeper.html'));
const out = path.join(__dirname, '..', 'shots'); fs.mkdirSync(out, { recursive: true });
const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
const BUTTONISH = /←|→|↓|\bBlock\b|\bAllow\b|\bRebuild\b|\bFix\b|Kill pod|Next trip|\bPress\b/;

(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: 'new' });
  const errs = [];
  const open = async (query, seed) => {
    const p = await b.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.setViewport({ width: 1366, height: 768 });
    await p.evaluateOnNewDocument((s) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('gatekeeper-proto', JSON.stringify(s)); } }, seed);
    await p.goto(file + query); await wait(600); return p;
  };
  const p = await open('?booth=off', { theme: 'dark', music: false, sfx: false, howSeen: true, cleared: { 0: true, 1: true, 2: true, 3: true } });
  const ev = (fn, ...a) => p.evaluate(fn, ...a);
  const card = () => ev(() => document.getElementById('card').innerText);

  // ---- 2. says what you'll learn: the title, every level card, and the README ----
  check(/You’ll learn to decide whether a container image may run/.test(await card()), 'the title screen says what you’ll learn');
  const learn = await ev(() => { const bad = []; for (let wi = 0; wi < WORLDS.length; wi++) { if ((WORLDS[wi].learn || []).length < 2 || WORLDS[wi].learn.length > 3) bad.push(`${WORLDS[wi].name}: ${WORLDS[wi].learn?.length} objectives`);
    for (let li = 0; li < 4; li++) { newGame(false, WORLDS[wi].levels, wi); S.level = li; intro(); const t = document.getElementById('card').innerText; if (!t.includes(`In ${WORLDS[wi].name} you’ll learn to:`) || !WORLDS[wi].learn.every((x) => t.includes(x))) bad.push(`${L().id} card`); } } return { bad, lines: WORLDS.flatMap((w) => w.learn) }; });
  check(learn.bad.length === 0, `every world has 2–3 objectives, shown on every level card ${learn.bad.join('; ')}`);
  const norm = (t) => t.replace(/[’']/g, "'");
  const missingReadme = learn.lines.filter((l) => !norm(readme).includes(norm(l)));
  check(missingReadme.length === 0, `README “What you’ll learn” lists every world objective ${missingReadme.join(' | ')}`);

  // ---- 6. you can only win by understanding ----
  // The legend is the policy, never a reading-to-button lookup; the coach asks instead of naming the button.
  const legend = await ev(() => { const bad = []; for (let wi = 0; wi < WORLDS.length; wi++) { newGame(false, WORLDS[wi].levels, wi); for (let li = 0; li < 4; li++) { S.level = li; hud(); const t = document.getElementById('rules').innerText.replace('Esc: menu or quit', ''); bad.push(t); } } return bad; });
  check(legend.every((t) => !BUTTONISH.test(t)) && legend.every((t) => /policy/i.test(t)), `the HUD legend states the policy and never names a button (${legend.find((t) => BUTTONISH.test(t)) || 'clean'})`);
  const coach = await ev(() => WORLDS.flatMap((w) => w.levels.flatMap((l) => l.coach.map((c) => c.text))));
  check(coach.every((t) => !BUTTONISH.test(t.replace(/<[^>]+>/g, '')) && /What would you do\?/.test(t)), `every practice crate asks “What would you do?” and names no button (${coach.find((t) => BUTTONISH.test(t.replace(/<[^>]+>/g, ''))) || 'clean'})`);
  // Badge icons in play are one neutral colour: no icon colour can say which button.
  const icons = await ev(() => { const bad = []; for (const k in ICONS) { const cv = SPRN[k], d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, cols = new Set();
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) cols.add(`${d[i]},${d[i + 1]},${d[i + 2]}`);
    const N = '21,27,43'; for (const c of cols) if (c !== N && c !== '5,7,15' && c !== '255,255,255') bad.push(`${k}:${c}`); } return bad; });
  check(icons.length === 0, `every badge icon in play is drawn in one neutral colour (${icons.slice(0, 4).join(' ')})`);
  // …and that colour is dark ink, easy to read on the white icon chips and pale badge labels (contrast with white of 7:1 or more)
  const ink = await ev(() => { const lum = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }; return 1.05 / (lum('#151b2b') + .05); });
  check(ink >= 7, `badge icons are dark ink on a light label: contrast ${ink.toFixed(1)}:1`);
  // the crate under the scanner shows its badge at twice the size
  const big = await ev(() => { newGame(false, WORLDS[0].levels, 0); S.mode = 'play'; hideCard(); const calls = []; const o = ctx.drawImage; ctx.drawImage = function (...a) { calls.push(a); return o.apply(this, a); };
    const c = makeCrate('sign'); c.x = ARCH_X; drawBadge(c); const at = calls.map((a) => a[3]); calls.length = 0; c.x = ARCH_X - 80; drawBadge(c); const away = calls.map((a) => a[3]); ctx.drawImage = o; return { at, away }; });
  check(big.at.length && big.at.every((w, i) => w === 2 * big.away[i]), `the badge on the crate at the scanner is doubled (${big.at} vs ${big.away})`);
  // level 1 keeps the yellow button on screen, greyed out, and ↓ says why
  const mid = await ev(() => { startWorld(0); hideCard(); S.mode = 'play'; hud(); const b = document.getElementById('bRebuild'); const r = { hidden: b.hidden, disabled: b.disabled, txt: b.textContent }; S.crates = [Object.assign(makeCrate('sign'), { x: ARCH_X })]; decide('rebuild'); r.toast = document.getElementById('toast').textContent; r.decided = !!S.crates[0].choice; return r; });
  check(!mid.hidden && mid.disabled && /nothing here can be fixed/.test(mid.txt) && /Nothing in this level can be fixed/.test(mid.toast) && !mid.decided, `level 1 shows the yellow button greyed out, and ↓ explains instead of acting (${mid.txt} / ${mid.toast})`);
  // A bot that follows on-screen prompts (reading colour → button) can't win; with the old colour cues it would have.
  const bot = await ev(() => {
    const res = [];
    for (let wi = 0; wi < WORLDS.length; wi++) for (let li = 0; li < 4; li++) {
      newGame(false, WORLDS[wi].levels, wi); S.level = li; S.mode = 'play'; S.trips = L().trips ?? null;
      let neutral = 0, coloured = 0, n = 0;
      for (let i = 0; i < 300; i++) { const c = makeCrate(); const need = needed(c);
        const play = () => { const cls = inspectKids(c, true).map((k) => k.className); return cls.some((x) => /\bbad\b/.test(x)) ? 'block' : cls.some((x) => /\bfix\b/.test(x)) ? 'rebuild' : 'allow'; };
        if (play() === need) neutral++;
        S.attract = true; if (play() === need) coloured++; S.attract = false; n++; }
      res.push({ id: L().id, neutral: neutral / n, coloured: coloured / n });
    }
    return res;
  });
  check(bot.every((r) => r.neutral < 0.75), `following the on-screen prompts alone doesn’t win any level: best ${Math.max(...bot.map((r) => r.neutral)).toFixed(2)} (a star needs 0.75)`);
  check(bot.every((r) => r.coloured > 0.9), `…while the old colour cues alone would have won every level: worst ${Math.min(...bot.map((r) => r.coloured)).toFixed(2)}`);
  check(await ev(() => { newGame(false, WORLDS[0].levels, 0); S.level = 1; S.mode = 'play'; const c = makeCrate('trap:near'); const neutralTxt = inspectKids(c, true).map((k) => k.textContent).join(' '); return !/critical|high/.test(neutralTxt) && /CVE 8\.9/.test(neutralTxt); }), 'a CVE reading shows the score, not the severity word: you need to know where critical starts');

  // ---- 4. readings that mislead: every level with the rule gets one ----
  const traps = await ev(() => { const r = {}; newGame(false, WORLDS[0].levels, 0); S.level = 2; S.mode = 'play';
    for (const [lvl, t] of [[1, 'near'], [1, 'edge'], [2, 'oneoff']]) { S.level = lvl; const c = makeCrate('trap:' + t); r[t] = needed(c); }
    newGame(false, WORLDS[2].levels, 2); S.mode = 'play'; const c = makeCrate('trap:laptop'); r.laptop = needed(c); r.laptopTxt = inspectKids(c, true).map((k) => k.textContent).join(' ');
    const bad = []; for (let wi = 0; wi < WORLDS.length; wi++) for (let li = 0; li < 4; li++) { newGame(false, WORLDS[wi].levels, wi); S.level = li; intro(); if (trapsFor(L()).length && !Object.keys(S.trapAt).length) bad.push(L().id); }
    r.bad = bad; return r; });
  check(traps.near === 'allow' && traps.edge === 'rebuild' && traps.oneoff === 'block' && traps.laptop === 'block', `the misleading crates: CVE 8.9 ships, 9.0 is rebuilt, a one-letter-off registry and a signed laptop build are blocked (${JSON.stringify(traps)})`);
  check(/signed · team key/.test(traps.laptopTxt) && /a dev laptop/.test(traps.laptopTxt), `the laptop build reads as signed first: ${traps.laptopTxt}`);
  check(traps.bad.length === 0, `every level whose rules have a misleading case schedules one ${traps.bad.join(', ')}`);

  // ---- the practice crate: asks, explains a wrong try, shows the answer only after two ----
  await ev(() => { store.coached = {}; startWorld(0); }); await wait(200);
  await ev(() => { L().speed = 140; [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Open the gate').click(); });
  await p.waitForFunction(() => { const c = current(); return c && atScanner(c) && c.coach; }, { timeout: 20000 });
  const c1 = await ev(() => { const k = document.getElementById('coach'), ctl = k.querySelector('.ctl'); const vis = ['bBlock', 'bRebuild', 'bAllow'].filter((id) => !document.getElementById(id).hidden && !document.getElementById(id).disabled).map((id) => document.getElementById(id).firstChild.textContent);
    return { coach: k.textContent, ask: k.textContent.replace(ctl ? ctl.textContent : '', ''), ctl: ctl ? ctl.textContent : '', vis, glow: !!document.querySelector('.big.glow') }; });
  check(/What would you do\?/.test(c1.ask) && !BUTTONISH.test(c1.ask) && !c1.glow, `the first practice crate asks, with no button singled out and none glowing: ${c1.ask}`);
  check(c1.vis.length >= 2 && c1.vis.every((t) => c1.ctl.includes(t)), `the practice crate names every control on offer, equally: ${c1.ctl}`);
  await ev(() => decide('block')); // the first crate is clean
  const c2 = await ev(() => ({ coach: document.getElementById('coach').textContent, glow: !!document.querySelector('.big.glow'), still: !!current() && !current().choice }));
  check(c2.still && /Not quite\. That image was clean/.test(c2.coach) && /Try again/.test(c2.coach) && !c2.glow, `a wrong try explains why and asks again: ${c2.coach}`);
  await ev(() => decide('block'));
  const c3 = await ev(() => ({ coach: document.getElementById('coach').textContent, glow: document.querySelector('.big.glow')?.id }));
  check(/The right call: Allow →/.test(c3.coach) && c3.glow === 'bAllow', `the second wrong try shows the answer (${c3.glow})`);
  await ev(() => decide('allow'));
  check(/^Right\./.test(await ev(() => document.getElementById('toast').textContent)), 'the right call on a practice crate explains why it was right');

  // ---- 7. a mistake pauses the belt and holds a why card; 10. the miss comes back ----
  await p.waitForFunction(() => { const c = current(); return c && atScanner(c) && c.coach; }, { timeout: 20000 });
  await ev(() => decide('block')); // the unsigned practice crate
  await p.waitForFunction(() => { const c = current(); return c && atScanner(c) && !c.coach; }, { timeout: 20000 });
  const miss = await ev(() => { const c = current(); c.signed = false; c.trap = null; const x = c.x; decide('allow'); return { mode: S.mode, x, card: document.getElementById('card').innerText, misses: S.misses.length, queued: S.comebackQ.length }; });
  check(miss.mode === 'why' && /Breach/i.test(miss.card) && /Why it was risky/.test(miss.card) && /The right call: ← Block/.test(miss.card), `a breach pauses play on a why card with the reason and the right call: ${JSON.stringify(miss.card.slice(0, 160))}`);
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
    back = await ev(() => { const c = current(); if (S.mode === 'why') { whyDone(); return null; } if (c && atScanner(c)) { const id = c.missId; const txt = document.getElementById('irow').innerText; decide(needed(c)); if (id != null) return { id, txt, second: S.misses[0].second }; } return null; });
    if (!back) await wait(50);
  }
  check(!!back && back.second === true && /Second try/i.test(back.txt) && /not signed/.test(back.txt), `the missed crate came back in the same level for a second try, and the right call was recorded (${JSON.stringify(back)})`);
  check(await ev(() => S.comebackQ.length === 0), 'nothing is left waiting to come back');

  // ---- stars count the case review ----
  const stars = await ev(() => { newGame(false, WORLDS[0].levels, 0); S.decisions = 4; S.correct = 4; S.rvAsked = 2; S.rvRight = 0; S.reviewed = true; S.mode = 'levelEnd'; levelEnd(); return document.querySelector('.stars').getAttribute('aria-label'); });
  check(stars === '1 of 3 stars', `perfect calls but a missed review is not a three-star level (${stars})`);

  // ---- 5. lose on purpose in the first level: the end screen still teaches ----
  await ev(() => { store.coached = { '1-1': true }; startWorld(0); }); await wait(200);
  await ev(() => { L().speed = 140; [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Open the gate').click(); });
  for (let i = 0; i < 800; i++) { const m = await ev(() => { if (S.mode === 'why') { whyDone(); return S.mode; } const c = current(); if (S.mode === 'play' && c && atScanner(c)) { c.signed = false; c.trap = null; decide('allow'); } return S.mode; }); if (m === 'over') break; await wait(40); }
  await wait(300);
  const lost = await card();
  check(/The city was breached/i.test(lost) && /You can now…/.test(lost) && /say what a signature proves/.test(lost), 'after a loss in level 1, the end screen says what you can now do');
  check(/Calls to look at again/.test(lost) && /the right call was ← Block/.test(lost) && /Why: it isn’t signed/.test(lost), 'it lists every miss with the right call and why');
  check(/Next step:/.test(lost) && /Go deeper: the docs/.test(lost), 'it names the next step and the docs');
  await p.screenshot({ path: `${out}/learning-lost-1366.png`, fullPage: true });

  // ---- a quit teaches too ----
  await ev(() => { startWorld(0); }); await wait(150);
  await ev(() => { L().speed = 140; [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Open the gate').click(); });
  await p.waitForFunction(() => { const c = current(); return c && atScanner(c); }, { timeout: 20000 });
  await ev(() => { const c = current(); c.signed = true; c.trap = null; decide('block'); });
  await ev(() => { if (S.mode === 'why') whyDone(); menu(true); [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Quit to main menu').click(); }); await wait(150);
  const quit = await card();
  check(/You left the gate/i.test(quit) && /You can now…/.test(quit) && /That image was clean/.test(quit) && /Next step:/.test(quit), 'quitting mid-level shows what you can now do, your misses and the next step');
  await ev(() => [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Main menu').click()); await wait(100);
  check(await ev(() => S.attract && document.getElementById('cardTitle').textContent === 'GATEKEEPER'), '…then goes to the main menu');
  // a win names the next world
  await ev(() => { newGame(false, WORLDS[0].levels, 0); S.level = 3; S.mode = 'play'; S.seen = { sign: true, cve: true, reg: true }; S.got = { sign: true, cve: true }; endGame(true); }); await wait(150);
  const won = await card();
  check(/You can now…/.test(won) && /Next step: The Rail Yard/.test(won) && /none/.test(won), 'a win says what you can now do and names the next world');

  // ---- 3. says how to play: a first-time player gets three steps before the first level, once ----
  const f = await open('?booth=off', { theme: 'dark', music: false, sfx: false });
  const fev = (fn, ...a) => f.evaluate(fn, ...a);
  await fev(() => startWorld(0)); await wait(150);
  const how = await fev(() => ({ title: document.getElementById('cardTitle').textContent, t: document.getElementById('card').innerText }));
  check(how.title === 'Three steps for every crate' && /Read the scanner/.test(how.t) && /Check your policy/.test(how.t) && /Make the call/.test(how.t) && /Allow →/.test(how.t) && /← Block/.test(how.t) && /↓ Rebuild/.test(how.t), 'a first-time player gets the three steps and the three buttons before the first level');
  await fev(() => [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Got it').click()); await wait(100);
  const lvc = await fev(() => ({ open: [...document.querySelectorAll('#card button')].some((x) => x.textContent === 'Open the gate'), t: document.getElementById('card').innerText, seen: JSON.parse(localStorage.getItem('gatekeeper-proto')).howSeen }));
  check(lvc.open && /Controls: ← Block · Allow →/.test(lvc.t) && lvc.seen === true, `Got it opens the level card, which lists the controls (${(lvc.t.match(/Controls:.*/) || [''])[0]})`);
  await fev(() => startWorld(0)); await wait(100);
  check(await fev(() => document.getElementById('cardTitle').textContent !== 'Three steps for every crate'), 'the three steps show once, not every level');
  await f.close();

  // ---- 8. booth mode keeps the lesson: the key mistake, one check, the teaching end screen ----
  const q = await open('?booth', { theme: 'dark', sfx: false });
  const bev = (fn, ...a) => q.evaluate(fn, ...a);
  await bev(() => startGame()); await wait(150);
  check(await bev(() => document.getElementById('cardTitle').textContent === 'Three steps for every crate'), 'booth: every visitor gets the three steps first');
  await bev(() => [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Got it').click()); await wait(100);
  const bt = await bev(() => { const r = {}; r.hints = hintsOn(); S.level = 1; intro(); r.trap = Object.values(S.trapAt); S.level = 3; intro(); r.trap3 = Object.values(S.trapAt); S.level = 0; intro(); r.learn = /you’ll learn to:/.test(document.getElementById('card').innerText); return r; });
  check(!bt.hints && bt.learn, 'booth reads neutral evidence and shows the objectives on its level cards');
  check(['near', 'edge'].some((t) => bt.trap.includes(t)) && bt.trap3.includes('laptop'), `booth keeps the key mistakes: a CVE near the line (${bt.trap}) and a signed laptop build (${bt.trap3})`);
  await bev(() => { lastInput = performance.now(); [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Open the gate').click(); L().speed = 140; });
  for (let i = 0; i < 800; i++) { const m = await bev(() => { lastInput = performance.now(); if (S.mode === 'why') { whyDone(); return S.mode; } if (S.rv) return 'check'; const c = current(); if (S.mode === 'play' && c && atScanner(c)) { if (c.coach) decide(needed(c)); else { c.signed = false; c.trap = null; decide('allow'); } } return S.mode; }); if (m === 'check' || m === 'over') break; await wait(40); }
  const chk = await bev(() => ({ rv: !!S.rv, t: document.getElementById('card').innerText, mode: S.mode, shields: S.shields, level: S.level, spawned: S.spawned }));
  check(chk.rv && /Case review · question 1 of 1/i.test(chk.t), `a booth loss still gets one check question before the results (${JSON.stringify({ ...chk, t: chk.t.slice(0, 80) })})`);
  await bev(() => { const qq = S.rv.qs[0]; document.querySelectorAll('.quiz button')[qq.opts.findIndex((o) => !o.ok)].click(); });
  await bev(() => { [...document.querySelectorAll('#card .btns button')].find((x) => /Next question|Continue/.test(x.textContent)).click(); });
  await bev(() => { const qq = S.rv && S.rv.qs[S.rv.i]; if (qq) { document.querySelectorAll('.quiz button')[qq.opts.findIndex((o) => o.ok)].click(); [...document.querySelectorAll('#card .btns button')].find((x) => /Continue/.test(x.textContent)).click(); } }); await wait(200);
  const boothEnd = await bev(() => ({ mode: S.mode, t: document.getElementById('card').innerText, osk: !!document.querySelector('.osk'), qr: document.querySelectorAll('#card .facts figure.qr svg').length }));
  check(boothEnd.mode === 'over' && /You can now…/.test(boothEnd.t) && /the right call was ← Block/.test(boothEnd.t) && /Case review:/.test(boothEnd.t) && /Next step:/.test(boothEnd.t), 'the booth end screen teaches: what you can do, the misses, the missed check question and the next step');
  check(boothEnd.osk && boothEnd.qr === 4, 'and keeps the on-screen keyboard and the QR codes');
  await q.screenshot({ path: `${out}/learning-booth-end-1366.png`, fullPage: true });

  // phones: the why card and the end screen fit
  for (const [w, hh] of [[390, 844], [844, 390]]) for (const th of ['dark', 'light']) {
    await p.setViewport({ width: w, height: hh, isMobile: w < 600, hasTouch: true });
    await ev((t) => { setTheme(t); buildSprites(); store.coached = { '1-1': true }; startWorld(0); S.mode = 'play'; hideCard(); const c = makeCrate('sign'); c.x = ARCH_X; S.crates = [c]; decide('allow'); }, th); await wait(200);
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
