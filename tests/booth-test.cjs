// Booth mode, end to end: attract screen, any key to play, coached short levels, on-screen keyboard,
// today's board, idle reset, locked visitor controls and the staff menu.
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
  const p = await b.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
  await p.setViewport({ width: 1366, height: 768 });
  await p.evaluateOnNewDocument(fixHelper);
  // a returning device that already did the practice crates: booth must still coach
  await p.evaluateOnNewDocument(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('gatekeeper-proto', JSON.stringify({ theme: 'dark', sfx: false, coached: { 0: true, 1: true, 2: true, 3: true } })); } });
  await p.goto(file + '?booth'); await wait(700);
  const ev = (fn, ...a) => p.evaluate(fn, ...a);

  check(await ev(() => document.documentElement.dataset.booth === 'on'), '?booth turns booth mode on');
  check(await ev(() => ['bTheme', 'bSound', 'bMusic'].every((id) => getComputedStyle(document.getElementById(id)).display === 'none')), 'theme, sound and music buttons are hidden from visitors');
  check(await ev(() => !!document.querySelector('.press') && document.getElementById('cardTitle').textContent === 'GATEKEEPER'), 'attract screen shows "tap or press any key"');
  check(await ev(() => musicOn === false), 'music starts off in booth mode');
  await p.screenshot({ path: `${out}/booth-title.png` });

  await ev(() => { cardSince -= 13000; }); await wait(150);
  check(await ev(() => document.getElementById('cardTitle').textContent.startsWith('Today')), 'attract screen swaps to today\'s board after 12 s');
  await ev(() => { cardSince -= 13000; }); await wait(150);
  check(await ev(() => document.getElementById('cardTitle').textContent === 'GATEKEEPER'), '…and back to the title');

  await p.keyboard.press('l'); await wait(200);
  check(await ev(() => theme === 'dark'), 'L doesn\'t switch the theme for visitors');
  check(await ev(() => S.mode === 'intro' && S.coachQ.length > 0), 'any key starts a game, with the practice crate even on a returning device');
  check(await ev(() => lvCount() === 5), 'booth level 1 is 5 crates');
  check(await ev(() => S.run.map((l) => l.id).join() === '1-1,2-1,3-1,4-3' && S.counts.join() === '5,6,6,6'), 'the booth mix is the dock\'s 1-1, the rail yard\'s 2-1, the foundry\'s 3-1 and the outpost\'s 4-3 (5, 6, 6 and 6 crates)');

  check(await ev(() => document.getElementById('cardTitle').textContent === 'Three steps for every crate'), 'every visitor gets the three-step How to play card first');
  await ev(() => [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Got it').click());
  // play level 1 right, then lose on purpose to reach the results
  await ev(() => [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Open the gate').click());
  // The moves below go in through evaluate(), which the idle timer can't see, so each one also counts as
  // input, as a visitor's taps would. Otherwise a slow runner can pass 45 s here and the "Still there?"
  // overlay comes up and later eats the tap on the attract screen.
  for (let i = 0; i < 1500; i++) {
    const m = await ev(() => { lastInput = performance.now(); solveAll(); const c = current(); if (S.mode === 'play' && c && atScanner(c)) decide(S.level === 0 || c.coach ? needed(c) : needed(c) === 'allow' ? 'block' : 'allow'); const adv = () => { const why = [...document.querySelectorAll('#card button')].find((e) => e.textContent === 'Got it'); if (why) { cardSince = 0; why.click(); return; } if (S.rv) { const q = document.querySelector('.quiz button:not([disabled])'); if (q) { q.click(); return; } const n = [...document.querySelectorAll('#card .btns button')].find((x) => /Next question|Continue/.test(x.textContent)); if (n) { n.click(); return; } } const b = document.querySelector('.perk') || [...document.querySelectorAll('#card button')].find((e) => e.textContent === 'Open the gate'); if (b) b.click(); }; if (!document.getElementById('screen').hidden && S.mode !== 'over') adv(); return S.mode; });
    if (m === 'over') break; await wait(80);
  }
  await wait(400); await ev(() => { lastInput = performance.now(); });
  check(await ev(() => S.mode === 'over' && !!document.querySelector('.osk')), 'results show the on-screen keyboard');
  check(await ev(() => !document.querySelector('#card .facts a') && !!document.querySelector('#card .doclink')), 'fact cards have no outbound links in booth mode');
  check(await ev(() => document.querySelectorAll('#card .facts figure.qr svg').length === 4), 'each of the four booth fact cards shows a QR code to scan instead');
  check(await ev(() => document.getElementById('nm').value === ''), 'the name box starts empty (no previous player\'s name)');
  await p.screenshot({ path: `${out}/booth-results.png` });
  for (const k of ['B', 'O', 'O', 'T', 'H', 'Space', '7']) await ev((k) => [...document.querySelectorAll('.osk button')].find((x) => x.textContent === k).click(), k);
  await ev(() => [...document.querySelectorAll('.osk button')].find((x) => x.textContent === 'Done').click()); await wait(200);
  const st = await ev(() => ({ title: document.getElementById('cardTitle').textContent, me: document.querySelector('.board tr.me td:nth-child(2)')?.textContent, saved: (JSON.parse(localStorage.getItem('gatekeeper-proto')).boothBoard || []).length, home: (JSON.parse(localStorage.getItem('gatekeeper-proto')).board || []).length }));
  check(st.title.startsWith('Today') && st.me === 'BOOTH 7', `name typed on the on-screen keyboard is on today's board (${st.me})`);
  check(st.saved === 1 && st.home === 0, 'booth scores are kept apart from the home leaderboard');
  await ev(() => [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Done').click()); await wait(150);
  check(await ev(() => S.attract && document.getElementById('cardTitle').textContent === 'GATEKEEPER'), 'Done goes back to the attract screen');

  // idle reset
  check(await ev(() => document.getElementById('idle').hidden), 'no "Still there?" overlay over the attract screen');
  await p.mouse.click(683, 300); await wait(200);
  check(await ev(() => S.mode === 'intro'), 'a tap on the attract screen starts a game');
  await ev(() => { lastInput = performance.now() - 50000; }); await wait(150);
  check(await ev(() => !document.getElementById('idle').hidden), 'after 45 s idle a "Still there?" countdown shows');
  await p.screenshot({ path: `${out}/booth-idle.png` });
  await p.keyboard.press('Shift'); await wait(100);
  check(await ev(() => document.getElementById('idle').hidden && S.mode === 'intro'), 'any key cancels the countdown');
  await ev(() => { lastInput = performance.now() - 56000; }); await wait(150);
  check(await ev(() => S.attract && document.getElementById('cardTitle').textContent === 'GATEKEEPER'), 'after 55 s idle the game goes back to the start');

  // staff menu
  await p.keyboard.down('Control'); await p.keyboard.down('Alt'); await p.keyboard.press('s'); await p.keyboard.up('Alt'); await p.keyboard.up('Control'); await wait(150);
  check(await ev(() => document.getElementById('cardTitle').textContent === 'Booth settings'), 'Ctrl+Alt+S opens the staff menu');
  await p.screenshot({ path: `${out}/booth-staff.png` });
  await ev(() => { lastInput = performance.now() - 60000; }); await wait(150);
  check(await ev(() => document.getElementById('cardTitle').textContent === 'Booth settings'), 'the staff menu is never reset by the idle timer');
  await ev(() => [...document.querySelectorAll('#card button')].find((x) => x.textContent.startsWith('Clear')).click());
  await ev(() => [...document.querySelectorAll('#card button')].find((x) => x.textContent.startsWith('Press again')).click());
  check(await ev(() => (JSON.parse(localStorage.getItem('gatekeeper-proto')).boothBoard || []).length === 0), 'clearing today\'s board needs two presses, then empties it');
  await ev(() => [...document.querySelectorAll('#card button')].find((x) => x.textContent.startsWith('All worlds')).click());
  check(await ev(() => store.allWorlds === true && unlocked(1)), 'staff can unlock every world (for a demo)');
  await ev(() => [...document.querySelectorAll('#card button')].find((x) => x.textContent.startsWith('Booth mode')).click());
  check(await ev(() => document.documentElement.dataset.booth === 'off' && getComputedStyle(document.getElementById('bTheme')).display !== 'none'), 'staff can turn booth mode off');
  await ev(() => [...document.querySelectorAll('#card button')].find((x) => x.textContent === 'Close').click()); await wait(150);
  check(await ev(() => !document.querySelector('.press') && [...document.querySelectorAll('#card button')].some((x) => x.textContent === 'Leaderboard')), 'with booth mode off the normal title is back');

  // the hold-to-open path and a touch-sized check
  await ev(() => setBooth(true)); await ev(() => title());
  await p.setViewport({ width: 768, height: 1024 }); await wait(300);
  await p.mouse.move(24, 24); await p.mouse.down(); await wait(1000); await p.mouse.up(); await wait(150);
  check(await ev(() => cardKind !== 'staff'), 'a short press in the corner doesn\'t open the staff menu');
  await ev(() => title()); await wait(100);
  await p.mouse.move(24, 24); await p.mouse.down(); await wait(3200); await p.mouse.up(); await wait(150);
  check(await ev(() => document.getElementById('cardTitle').textContent === 'Booth settings'), 'holding the top-left corner for 3 s opens the staff menu, even over the attract screen');
  await ev(() => title()); await wait(200);
  await p.screenshot({ path: `${out}/booth-title-768.png` });
  const m = await ev(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, sh: document.documentElement.scrollHeight, ih: innerHeight }));
  check(m.sw <= m.iw && m.sh <= m.ih + 1, 'nothing spills off a 768×1024 tablet in booth mode');

  await b.close();
  check(!errs.length, `no page errors${errs.length ? ': ' + errs.join(' | ') : ''}`);
  console.log(fails.length ? `\n${fails.length} failed` : '\nall booth checks passed');
  if (fails.length) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });
