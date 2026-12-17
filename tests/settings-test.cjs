// Settings: the Sound card (two volume sliders that persist), Tab staying inside an open card,
// and the optional staff PIN (set, confirm, wrong tries, lockout, re-lock on close).
const puppeteer = require('puppeteer-core');
const path = require('path');
const file = 'file://' + (process.env.GK_FILE || path.join(__dirname, '..', 'gatekeeper.html'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };

(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: 'new' });
  const errs = [];
  const p = await b.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
  await p.setViewport({ width: 1366, height: 768 });
  await p.evaluateOnNewDocument(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('gatekeeper-proto', JSON.stringify({ theme: 'dark', music: false, sfx: false, howSeen: true })); } });
  await p.goto(file + '?booth=off'); await wait(500);
  const ev = (fn, ...a) => p.evaluate(fn, ...a);
  const clickText = (t) => ev((t) => { const x = [...document.querySelectorAll('#card button')].find((e) => e.textContent.trim() === t); if (!x) throw new Error('no button ' + t); x.click(); }, t);
  const titleNow = () => ev(() => document.getElementById('cardTitle').textContent);
  const staffKeys = async () => { await p.keyboard.down('Control'); await p.keyboard.down('Alt'); await p.keyboard.press('s'); await p.keyboard.up('Alt'); await p.keyboard.up('Control'); await wait(150); };
  const digits = async (d) => { for (const k of d) await p.keyboard.press(k); await wait(150); };

  // ---- Sound ----
  await clickText('Sound'); await wait(150);
  check((await titleNow()) === 'Sound' && (await ev(() => document.querySelectorAll('#card input[type=range]').length)) === 2, 'the title has a Sound card with two volume sliders');
  await ev(() => { const s = document.getElementById('vol-music'); s.value = '30'; s.dispatchEvent(new Event('input')); const e = document.getElementById('vol-sfx'); e.value = '55'; e.dispatchEvent(new Event('input')); });
  check(await ev(() => store.vol.music === 30 && store.vol.sfx === 55 && Math.abs(vol('music') - .3) < 1e-9 && document.querySelector('label[for=vol-music]').textContent.includes('30%')), 'moving the sliders sets and shows the music and effects volumes');
  await p.focus('#vol-music'); await p.keyboard.press('Escape'); await wait(150);
  check((await titleNow()) === 'GATEKEEPER', 'Esc on a slider goes back');
  await p.reload(); await wait(500);
  check(await ev(() => vol('music') === .3 && vol('sfx') === .55), 'the volumes survive a reload');
  await clickText('Start'); await wait(150); await ev(() => document.querySelectorAll('.world')[0].click()); await wait(150); await clickText('Open the gate'); await wait(400);
  await p.keyboard.press('Escape'); await wait(150);
  check(await ev(() => [...document.querySelectorAll('#card button')].some((x) => x.textContent === 'Sound')), 'the pause menu has Sound too');
  await clickText('Sound'); await wait(100); await clickText('Done'); await wait(100);
  check((await titleNow()) === 'Paused' && (await ev(() => S.mode)) === 'paused', 'Done on the Sound card goes back to the pause menu, still paused');
  await clickText('Quit to main menu'); await wait(150);

  // ---- Tab stays inside the card ----
  const inside = [];
  for (let i = 0; i < 9; i++) { await p.keyboard.press('Tab'); inside.push(await ev(() => document.getElementById('card').contains(document.activeElement))); }
  await p.keyboard.down('Shift'); for (let i = 0; i < 9; i++) { await p.keyboard.press('Tab'); inside.push(await ev(() => document.getElementById('card').contains(document.activeElement))); } await p.keyboard.up('Shift');
  check(inside.every(Boolean), 'Tab and Shift+Tab never leave the open card');
  await ev(() => { const f = [...document.querySelectorAll('#card button')]; f[f.length - 1].focus(); }); await p.keyboard.press('Tab');
  check(await ev(() => document.activeElement === document.querySelector('#card button')), 'Tab from the last button wraps to the first');

  // ---- Staff PIN ----
  await staffKeys();
  check((await titleNow()) === 'Booth settings', 'with no PIN set, Ctrl+Alt+S opens the staff menu straight away');
  await clickText('Set a PIN'); await wait(100);
  await digits('1234'); check((await titleNow()) === 'Enter it again', 'four digits move on to the confirmation');
  await digits('9999'); check((await titleNow()) === 'Choose a PIN' && (await ev(() => document.querySelector('#card .err').textContent)).includes('didn’t match'), 'a different confirmation starts over with a message');
  await digits('1234'); await digits('1234');
  const saved = await ev(() => ({ t: document.getElementById('cardTitle').textContent, pin: store.staffPin, raw: localStorage.getItem('gatekeeper-proto') }));
  check(saved.t === 'Booth settings' && saved.pin && saved.pin.hash && !saved.raw.includes('"1234"') && !saved.raw.includes(':1234'), 'the PIN is saved as a salted hash, never as the digits');
  await clickText('Close'); await wait(150);
  await staffKeys();
  check((await titleNow()) === 'Staff PIN', 'with a PIN set, Ctrl+Alt+S asks for it');
  await ev(() => [...document.querySelectorAll('.pinpad button')].find((x) => x.textContent === '5').click());
  check(await ev(() => document.querySelectorAll('.pindots span.on').length === 1), 'the on-screen keypad fills the dots');
  await ev(() => [...document.querySelectorAll('.pinpad button')].find((x) => x.getAttribute('aria-label') === 'Delete').click());
  check(await ev(() => document.querySelectorAll('.pindots span.on').length === 0), 'Delete takes a digit back');
  await digits('0000');
  check((await ev(() => document.querySelector('#card .err').textContent)).includes('2 tries left'), 'a wrong PIN says how many tries are left');
  await digits('0000'); await digits('0000');
  const locked = await ev(() => ({ msg: document.querySelector('#card .err').textContent, dis: [...document.querySelectorAll('.pinpad button')].every((x) => x.disabled) }));
  check(locked.msg.includes('Locked for') && locked.dis, 'three wrong tries lock the keypad for a minute');
  await digits('1234');
  check((await titleNow()) === 'Staff PIN', 'the right PIN does nothing while locked');
  await ev(() => { store.pinLock = 0; save(); }); await clickText('Cancel'); await wait(100); await staffKeys();
  await digits('1234');
  check((await titleNow()) === 'Booth settings', 'the right PIN opens the staff menu');
  await clickText('Volume'); await wait(100); await clickText('Done'); await wait(100);
  check((await titleNow()) === 'Booth settings', 'Volume and back stays in the staff menu without asking again');
  await p.keyboard.press('Escape'); await wait(150); await staffKeys();
  check((await titleNow()) === 'Staff PIN', 'leaving the staff menu any way locks it again');
  await digits('1234'); await clickText('Remove the PIN'); await wait(100);
  check(await ev(() => !store.staffPin && !JSON.parse(localStorage.getItem('gatekeeper-proto')).staffPin), 'staff can remove the PIN');

  // ---- Gamepads blocked by a permissions policy (an embed without allow="gamepad"): no errors, the game keeps running ----
  const gp = await b.newPage(); const gpErrs = []; gp.on('pageerror', (e) => gpErrs.push(String(e)));
  await gp.evaluateOnNewDocument(() => { navigator.getGamepads = () => { throw new DOMException("Failed to execute 'getGamepads' on 'Navigator': Access to the feature \"gamepad\" is disallowed by permissions policy.", 'SecurityError'); }; });
  await gp.goto(file + '?booth=off'); await wait(600);
  const t0 = await gp.evaluate(() => last); await wait(300); const t1 = await gp.evaluate(() => last);
  check(!gpErrs.length && t1 > t0, `with gamepads blocked by a permissions policy the frame loop keeps running with no page errors${gpErrs.length ? ': ' + gpErrs[0] : ''}`);
  await gp.close();

  await b.close();
  check(!errs.length, `no page errors${errs.length ? ': ' + errs.join(' | ') : ''}`);
  console.log(fails.length ? `\n${fails.length} failed` : '\nall settings checks passed');
  if (fails.length) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });
