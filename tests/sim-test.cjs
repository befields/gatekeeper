// Every network level is solvable, and fails before it's solved: plays each level's worked solution
// (and its twist and fix) through the same simulator and actions the game uses. Runs in Node, no browser.
const path = require('path');
const fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
(async () => {
  const src = (f) => import('file://' + path.join(__dirname, '..', 'src', f));
  const { LEVELS, REVIEW, HOURS } = await src('levels.js');
  const { makeNet, apply } = await src('actions.js');
  const sim = await src('sim.js');
  const { checkPlaybook, openshiftRun, gateEvaluate } = await src('modes.js');
  const why = (r) => r.results.filter((x) => !x.ok).map((x) => `${x.id}: ${x.fail && x.fail.why}`).join(' | ');
  for (const L of LEVELS) {
    if (L.kind) continue;
    const net = makeNet(L);
    const before = sim.run(net, L.tickets);
    check(!before.ok, `${L.id} ${L.name}: fails before it’s solved (${before.results.filter((x) => x.ok).length}/${L.tickets.length} pass)`);
    const errs = L.solution.map((a) => apply(net, L, a)).filter(Boolean);
    check(!errs.length, `${L.id}: the solution’s actions are all allowed ${errs.join('; ')}`);
    const after = sim.run(net, L.tickets);
    check(after.ok, `${L.id}: the solution delivers every ticket ${why(after)}`);
    check(!L.budget || net.spent <= L.budget, `${L.id}: the solution fits the budget (${net.spent}/${L.budget}, par ${L.par})`);
    if (L.twist) {
      const tw = JSON.parse(JSON.stringify(net));
      L.twist.apply(net);
      const broken = sim.run(net, L.tickets);
      check(!broken.ok, `${L.id}: the twist breaks something (${why(broken).slice(0, 160)})`);
      const e2 = L.fix.map((a) => apply(net, L, a)).filter(Boolean);
      const fixed = sim.run(net, L.tickets);
      check(!e2.length && fixed.ok, `${L.id}: the fix works ${e2.join('; ')} ${why(fixed)}`);
      if (L.fixAlt) { L.twist.apply(tw); const e3 = L.fixAlt.map((a) => apply(tw, L, a)).filter(Boolean); const alt = sim.run(tw, L.tickets); check(!e3.length && alt.ok, `${L.id}: the other fix works too ${why(alt)}`); }
    }
    for (const r of L.review || []) check(!!REVIEW[r], `${L.id}: review question ${r} exists`);
  }
  // A few teaching details the levels rely on.
  { const L = LEVELS.find((l) => l.id === '1-2'); const net = makeNet(L); apply(net, L, ['link', 'crane', 'SW', 'copper']); apply(net, L, ['link', 'ware', 'SW', 'copper']); const r = sim.run(net, L.tickets);
    check(!r.results[0].ok && /100 m/.test(r.results[0].fail.why), `1-2: copper to the crane room fails because of the 100 m limit (${r.results[0].fail && r.results[0].fail.why})`); }
  { const L = LEVELS.find((l) => l.id === '2-1'); const net = makeNet(L); L.solution.forEach((a) => apply(net, L, a)); const r = sim.run(net, L.tickets);
    const ev = r.results.flatMap((x) => x.trace.flatMap((t) => t.events || [])); check(ev.some((e) => e.kind === 'flood') && ev.some((e) => e.kind === 'forward'), '2-1: the switch floods first, then forwards once it has learned'); }
  { const L = LEVELS.find((l) => l.id === '2-3'); const net = makeNet(L); L.solution.forEach((a) => apply(net, L, a)); L.twist.apply(net); const r = sim.run(net, L.tickets); check(r.storms.length > 0 && /storm/.test(r.results[0].fail.why), '2-3: the stray cable causes a broadcast storm'); }
  { const L = LEVELS.find((l) => l.id === '3-3'); const net = makeNet(L); L.solution.forEach((a) => apply(net, L, a)); L.twist.apply(net); const r = sim.run(net, L.tickets); check(/two devices/.test(why(r)), '3-3: the hand-set printer address clashes with a DHCP lease'); }
  { const L = LEVELS.find((l) => l.id === '4-3'); const net = makeNet(L); L.solution.forEach((a) => apply(net, L, a)); L.twist.apply(net); const r = sim.run(net, L.tickets); check(/TTL/.test(why(r)), '4-3: the bad route ends in a TTL failure'); }
  { const L = LEVELS.find((l) => l.id === '6-3'); const net = makeNet(L); L.solution.forEach((a) => apply(net, L, a)); L.twist.apply(net); const r = sim.run(net, L.tickets); check(/certificate/.test(why(r)), '6-3: the hijacked record shows up as a certificate mismatch'); }
  // Address helpers
  check(sim.hostAddrProblem('10.3.0.0', 24) && sim.hostAddrProblem('10.3.0.255', 24) && !sim.hostAddrProblem('10.3.0.20', 24), 'network and broadcast addresses are refused as host addresses');
  // The other modes
  const pb = LEVELS.find((l) => l.id === '7-2');
  { const res = checkPlaybook(pb, pb.solution); check(res.ok && res.first.changed === 40 && res.second.changed === 0, `7-2: the solution changes 40 switches, then nothing on the second run (${JSON.stringify({ c1: res.first.changed, c2: res.second.changed })})`);
    const bad = checkPlaybook(pb, { ...pb.solution, state: 'overridden' }); check(!bad.ok && /99/.test(bad.why), `7-2: overridden loses VLAN 99 (${bad.why})`);
    const wrongHosts = checkPlaybook(pb, { ...pb.solution, hosts: 'routers' }); check(!wrongHosts.ok, '7-2: the wrong host group fails'); }
  const os = LEVELS.find((l) => l.id === '7-3');
  { const r0 = openshiftRun({}); check(!r0.ok, '7-3: with no Route and no policy it fails'); const r1 = openshiftRun(os.solution); check(r1.ok, `7-3: the solution passes ${r1.results.filter((x) => !x.ok).map((x) => x.why).join(' | ')}`);
    const r2 = openshiftRun({ route: 'db', policy: os.solution.policy }); check(!r2.ok, '7-3: a Route to the database fails'); }
  for (const id of ['8-1', '8-2']) { const g = LEVELS.find((l) => l.id === id); const r = gateEvaluate(g, g.solution); check(r.ok, `${id}: the solution passes every packet it should and blocks the rest (${r.bad.slice(0, 3).map((b) => b.label).join(', ')})`);
    const open = gateEvaluate(g, { services: g.serviceChoices, rich: [] }); check(!open.ok, `${id}: allowing everything fails`); }
  { const g = LEVELS.find((l) => l.id === '8-3'); const { simulateLive } = await src('modes.js');
    check(simulateLive(g, g.preset, g.solution.eda).won, '8-3: the Event-Driven Ansible rule holds the Gate until sunrise');
    check(!simulateLive(g, g.preset, null).won, '8-3: doing nothing loses');
    check(!simulateLive(g, g.preset, null, 2).won, '8-3: blocking by hand (one every 2 seconds) can’t keep up with wave 3');
    check(!simulateLive(g, g.preset, { condition: 'https', action: 'block' }).won, '8-3: a rule that blocks every https sender shuts out real customers and loses'); }
  check(HOURS.every((h) => h.learn.length >= 2 && h.learn.length <= 3), 'every hour has 2–3 learning objectives');
  console.log(fails.length ? `\n${fails.length} failed` : '\nall passed');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
