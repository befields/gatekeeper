// Floors 4 to 6, end to end, on a device that has already cleared floors 1 to 3,
// plus every row of every wall table: the label it makes and the chute it needs.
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
  await p.evaluateOnNewDocument(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('gatekeeper-proto', JSON.stringify({ theme: 'dark', music: false, sfx: false, howSeen: true, cleared: { 0: true, 1: true, 2: true } })); } });
  await p.goto(file + '?booth=off'); await wait(600);
  const ev = (fn, ...a) => p.evaluate(fn, ...a);
  const clickText = (t) => ev((t) => { const x = [...document.querySelectorAll('#card button')].find((e) => e.textContent.trim() === t); if (!x) throw new Error('no button ' + t); x.click(); }, t);
  const answerReview = async () => { for (let k = 0; k < 4; k++) { if (!(await ev(() => !!S.rv))) break;
    await ev(() => { const q = S.rv.qs[S.rv.i]; document.querySelectorAll('.quiz button')[q.opts.findIndex((o) => o.ok)].click(); }); await wait(80);
    await ev(() => [...document.querySelectorAll('#card .btns button')].find((x) => /Next question|Continue/.test(x.textContent)).click()); await wait(150); } };
  const playLevel = async (seen) => {
    await clickText('Open the gate');
    for (let i = 0; i < 2500; i++) {
      const st = await ev(() => { const ch = playStep(); return { mode: S.mode, drop: !!ch && ch !== 'why' && dropOf(ch) === 'block', hidden: document.getElementById('screen').hidden }; });
      if (st.drop) seen.drop++;
      if (st.mode === 'levelEnd' && !st.hidden) break;
      await wait(70);
    }
    await wait(300);
    await answerReview();
    seen.levels.push(await ev(() => ({ id: L().id, correct: S.correct, decisions: S.decisions })));
  };
  const floor = async (wi, next, results) => {
    const seen = { drop: 0, levels: [] };
    for (let lv = 0; lv < 4; lv++) {
      const chs = await ev(() => [[...document.querySelectorAll('#chutes .chute')].map((x) => x.dataset.ch).join(), L().chutes.join(), L().id]);
      check(chs[0] === chs[1], `level ${chs[2]} shows its own chutes (${chs[0]})`);
      await playLevel(seen);
      if (lv < 3) await ev(() => document.querySelector('.perk').click()); else await clickText('See your results');
      await wait(250);
    }
    check(seen.levels.length === 4 && seen.levels.every((l) => l.correct === l.decisions), `perfect run through floor ${wi + 1} (${seen.levels.map((l) => `${l.id} ${l.correct}/${l.decisions}`).join(', ')})`);
    if (wi < 5) check(seen.drop > 0, `floor ${wi + 1} sent some parcels to its drop chute (${seen.drop})`);
    const card = await ev(() => ({ text: document.getElementById('card').innerText, buttons: [...document.querySelectorAll('#card button')].map((x) => x.textContent) }));
    check(results.every((t) => card.text.includes(t)) && (next ? card.buttons.includes(`Next: ${next}`) : !card.buttons.some((x) => x.startsWith('Next:'))), `floor ${wi + 1} results show its facts${next ? ' and offer ' + next : ' and no next floor'}`);
    await p.screenshot({ path: `${out}/w-floor${wi + 1}-results.png` });
  };

  await ev(() => worldMap()); await wait(200);
  const lock = await ev(() => [...document.querySelectorAll('.world')].map((w) => w.getAttribute('aria-disabled')).join());
  check(lock === 'false,false,false,false,true,true', `after floor 3 the Port Gate is open and floors 5 and 6 are locked (${lock})`);
  const gates = await ev(() => [...document.querySelectorAll('.world .wn')].map((x) => x.textContent).join('|'));
  check(gates === 'Floor 1 · Physical|Floor 2 · Data link|Floor 3 · Network|Floor 4 · Transport|Floors 5 to 7 · Session, Presentation, Application|All floors', `the map names every OSI layer, bottom to top (${gates})`);

  await ev(() => document.querySelectorAll('.world')[3].click()); await wait(200);
  check(await ev(() => sceneNow() === 'outpost' && L().id === '4-1'), 'floor 4 starts at level 4-1 at the outpost');
  await p.screenshot({ path: `${out}/w-gate-intro.png` });
  await floor(3, 'The Top Floors', ['Well-known ports', 'Firewalls block by default', 'three-way handshake']);
  await clickText('Next: The Top Floors'); await wait(200);
  check(await ev(() => sceneNow() === 'night' && L().chutes.join() === 'web,dns,mail'), 'floor 5 starts with the web, DNS and mail chutes');
  await floor(4, 'The Help Desk', ['Encrypt the conversation', 'Sessions expire', 'Four layers in practice']);
  await clickText('Next: The Help Desk'); await wait(200);
  await floor(5, null, ['Seven layers', 'Four layers in practice']);

  // ---- every row: the label it makes and the chute it needs ----
  const rows = await ev(() => {
    const bad = [], num = (t, re) => +((t.match(re) || [0, -1])[1]);
    for (const expert of [false, true]) for (const [wi, w] of WORLDS.entries()) for (const [li, lv] of w.levels.entries()) {
      newGame(false, w.levels, wi); S.expert = expert; S.level = li; S.mode = 'play'; hideCard();
      for (const r of lv.rows) for (let k = 0; k < 12; k++) {
        const c = makeCrate(r), t = c.label.join(' | ');
        if (!c.label.length || c.label.some((x) => !x)) bad.push(`${lv.id} ${r}: empty label`);
        if (!lv.chutes.includes(c.need)) bad.push(`${lv.id} ${r}: needs ${c.need}, not on this level`);
        if (r !== 'hboth' && c.need !== ROWS[r].to) bad.push(`${lv.id} ${r}: needs ${c.need}, row says ${ROWS[r].to}`);
        if (c.label !== (expert ? c.tech : c.plain)) bad.push(`${lv.id} ${r}: wrong label kind for expert=${expert}`);
        // a parcel must match only its own row (or none above it), or the table would send it somewhere else
        if (r === 'r2') { const n = num(t, /198\.51\.100\.(\d+)/); if (n >= 64 && n <= 127) bad.push(`${lv.id} r2 made .${n}, which the .64 to .127 row owns`); }
        if (r === 'r4') { const n = num(t, /198\.51\.100\.(\d+)/); if (n < 64 || n > 127) bad.push(`${lv.id} r4 made .${n}, outside .64 to .127`); }
        if (r === 'def' && /192\.0\.2\.|198\.51\.100\./.test(t)) bad.push(`${lv.id} def made a listed network: ${t}`);
        if (r === 'ttl' && !/TTL: 1\b|ttl=1\b/.test(t)) bad.push(`${lv.id} ttl label without TTL 1: ${t}`);
        if (lv.rows.includes('ttl') && r !== 'ttl' && /TTL: 1\b|ttl=1\b/.test(t)) bad.push(`${lv.id} ${r} label has TTL 1: ${t}`);
        if (r === 'far' && num(t, /(\d+) m/) <= 100) bad.push(`${lv.id} far run is not over 100 m: ${t}`);
        if (lv.rows.includes('far') && r === 'elec' && num(t, /(\d+) m/) > 100) bad.push(`${lv.id} elec run over 100 m: ${t}`);
        if (lv.rows.includes('broken') && r !== 'broken' && /✗|FCS bad/.test(t)) bad.push(`${lv.id} ${r} has a bad checksum: ${t}`);
        if (r === 'unknown' && Object.values(SITE).some((m) => t.includes(m) || t.includes(m.toLowerCase()))) bad.push(`${lv.id} unknown used a known MAC: ${t}`);
        if (lv.rows.includes('scan') && r !== 'scan' && /tried \d+ doors|tried \d+ ports/.test(t)) bad.push(`${lv.id} ${r} looks like a scanner: ${t}`);
        if (r === 'other' && /\b(22|53|443)\b/.test(t)) bad.push(`${lv.id} other used an open port: ${t}`);
        if (lv.rows.includes('expired') && r !== 'expired' && /expired/.test(t)) bad.push(`${lv.id} ${r} has an expired session: ${t}`);
        if (lv.rows.includes('plain') && r !== 'plain' && /http:\/\/|http, port 80/.test(t)) bad.push(`${lv.id} ${r} uses plain http: ${t}`);
        if (r === 'hboth') { const [a, z] = c.pair, f = ['hw', 'hs', 'hr', 'hp', 'ht']; if (c.need !== HELP_TO[a] || f.indexOf(HELP_TO[a]) >= f.indexOf(HELP_TO[z])) bad.push(`${lv.id} hboth ${c.pair} needs ${c.need}`); }
      }
    }
    return bad;
  });
  check(!rows.length, `every row of every table makes a label that only its own row matches, in normal and expert mode${rows.length ? ': ' + rows.slice(0, 8).join('; ') : ''}`);

  // ---- the switch learns: a flooded unknown frame adds a learned row; later frames can use it ----
  const sw = await ev(() => { newGame(false, WORLDS[1].levels, 1); S.level = 1; S.mode = 'play'; hideCard(); S.coachQ = [];
    const c = makeCrate('unknown'); c.x = ARCH_X; S.crates = [c]; decide('flood'); renderTable();
    const learnedRows = [...document.querySelectorAll('#table .trow.learned')].map((x) => x.textContent);
    const l = makeCrate('learned'); l.x = ARCH_X; S.crates = [l]; const port = S.learned[0].port, need = l.need; decide(need);
    return { learned: S.learned.map((e) => e.mac), mac: c.mac, learnedRows, port, need, right: S.correct }; });
  check(sw.learned[0] === sw.mac && sw.learnedRows.length === 1 && sw.learnedRows[0].includes(sw.mac) && sw.learnedRows[0].includes('learned') && sw.need === sw.port && sw.right === 2, `flooding an unknown address teaches the switch a row, and a frame for it goes to that port (${JSON.stringify(sw)})`);

  // ---- fading and expert mode on the wall table ----
  const fade = await ev(() => { newGame(false, WORLDS[0].levels, 0); S.level = 0; S.mode = 'play'; hideCard(); S.coachQ = [];
    for (let i = 0; i < 3; i++) { const c = makeCrate('light'); c.x = ARCH_X; S.crates = [c]; decide('fiber'); }
    renderTable(); const light = document.querySelector('#table .trow[data-key=light]');
    const r = { faded: light.classList.contains('faded') && light.textContent.includes('· · ·') };
    const c = makeCrate('light'); c.x = ARCH_X; S.crates = [c]; decide('copper'); whyDone(); renderTable();
    const back = document.querySelector('#table .trow[data-key=light]'); r.back = !back.classList.contains('faded') && back.classList.contains('hi'); return r; });
  check(fade.faded && fade.back, `a general row fades after three right answers and comes back, lit, after a mistake (${JSON.stringify(fade)})`);
  const site = await ev(() => { newGame(false, WORLDS[2].levels, 2); S.level = 0; S.mode = 'play'; hideCard(); S.coachQ = [];
    for (let i = 0; i < 5; i++) { const c = makeCrate('r1'); c.x = ARCH_X; S.crates = [c]; decide('local'); } renderTable();
    return !document.querySelector('#table .trow[data-key=r1]').classList.contains('faded'); });
  check(site, 'a site row (the routing table) never fades: it is looked up, not memorized');
  const ex = await ev(() => { store.expert = true; newGame(false, WORLDS[3].levels, 3); const r = { expert: S.expert, shields: S.shields }; S.level = 2; S.mode = 'play'; hideCard(); renderTable();
    const t = document.getElementById('table'); r.rows = [...t.querySelectorAll('.trow:not(.note)')].map((x) => x.dataset.key).join(); r.note = t.querySelector('.note')?.textContent;
    r.label = makeCrate('p443').label.join(' | '); store.expert = false; return r; });
  check(ex.expert && ex.shields === 3 && ex.rows === 'p443,p22,p53,other' && /Expert mode: 2 general rules not shown/.test(ex.note || '') && /dport 443/.test(ex.label), `expert mode: 3 shields, general rows hidden with a note, raw labels (${JSON.stringify(ex)})`);
  const exTable = await ev(() => { store.expert = true; newGame(false, WORLDS[2].levels, 2); S.level = 1; S.mode = 'play'; hideCard(); renderTable(); const t = [...document.querySelectorAll('#table .trow .when')].map((x) => x.textContent).join('|'); store.expert = false; return t; });
  check(exTable === '192.0.2.0/24|198.51.100.0/24|198.51.100.64/26|0.0.0.0/0', `expert routing table is in prefix form (${exTable})`);

  await b.close();
  check(!errs.length, `no page errors${errs.length ? ': ' + errs.join(' | ') : ''}`);
  console.log(fails.length ? `\n${fails.length} failed` : '\nall floor checks passed');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
