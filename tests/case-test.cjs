// cases: the case review. Options are shuffled (the answer isn't always first), a wrong answer
// shows the right one and why, a missed question comes back at the next review, and the end
// screen lists what you missed with the answer.
const { browser, page, wait, check, cardText, SOLVE, done } = require('./lib.cjs');
(async () => {
  const b = await browser();
  const p = await page(b, {});
  await p.evaluate(() => { GK.newRun('story'); });
  const r1 = await p.evaluate(SOLVE, '1-1');
  check(r1 === 'levelEnd', 'level 1-1 finished');
  await p.evaluate(() => document.querySelector('#card .cta').click()); await wait(50);
  const q = await p.evaluate(() => { const id = GK.levelById('1-1').review[0], R = GK.REVIEW[id]; const b = [...document.querySelectorAll('#card .answer')]; return { id, right: R.options[R.answer], wrong: R.options.find((o, i) => i !== R.answer), at: b.findIndex((x) => x.textContent.endsWith(R.options[R.answer])), n: b.length }; });
  check(q.n === 3, 'the review offers three answers');
  await p.evaluate((w) => [...document.querySelectorAll('#card .answer')].find((b) => b.textContent.endsWith(w)).click(), q.wrong); await wait(50);
  const t = await cardText(p);
  check(/Not quite/.test(t) && t.includes(q.right) && t.includes('come back'), 'a wrong answer shows the right one, why, and that it will come back');
  check(await p.evaluate(() => GK.S.static) > 0, 'a wrong answer gives Static a little more foothold');
  await p.evaluate(() => document.querySelector('#card .cta').click()); await wait(300);
  // next level's review starts with the missed one
  const r2 = await p.evaluate(SOLVE, '1-2');
  await p.evaluate(() => document.querySelector('#card .cta').click()); await wait(50);
  const t2 = await cardText(p);
  check(/one you missed earlier/.test(t2), 'the missed question comes back at the next review');
  const back = await p.evaluate((id) => document.getElementById('card').textContent.includes(GK.REVIEW[id].q), q.id);
  check(back, 'it is the same question');
  // answer it right: it leaves the queue
  await p.evaluate((id) => { const R = GK.REVIEW[id]; [...document.querySelectorAll('#card .answer')].find((b) => b.textContent.endsWith(R.options[R.answer])).click(); }, q.id); await wait(50);
  check(await p.evaluate((id) => !GK.S.queue.includes(id), q.id), 'answered right, it leaves the queue');
  // end screen lists misses with answer and why
  await p.evaluate(() => GK.end('quit')); await wait(100);
  const e = await cardText(p);
  check(/Worth another look/.test(e) && e.includes(q.right), 'the end screen lists the missed question with its answer and why');
  const order = await p.evaluate(async () => {
    const at = [];
    for (const id of ['1-1', '2-1', '3-1', '4-1', '5-1', '6-1']) {
      const L = GK.levelById(id); GK.newRun('practice'); GK.S.queue = [];
      GK.startLevel(id); for (const a of L.solution) GK.act(a); await GK.run(); await new Promise((r) => setTimeout(r, 30));
      document.querySelector('#card .cta').click(); await new Promise((r) => setTimeout(r, 30));
      const R = GK.REVIEW[L.review[0]]; at.push([...document.querySelectorAll('#card .answer')].findIndex((b) => b.textContent.endsWith(R.options[R.answer])));
    }
    return at;
  });
  check(new Set(order).size >= 2, `the right answer moves around: positions ${order.join(',')}`);
  check(!p.errs.length, `no page errors ${p.errs.join(' | ')}`);
  await b.close(); done();
})().catch((e) => { console.error(e); process.exit(1); });
