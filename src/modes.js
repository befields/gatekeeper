// The three special level kinds: an Ansible playbook (7-2), an OpenShift app (7-3) and the Gate (8-1 to 8-3).
import { runPlaybook, gateVerdict } from './sim.js';
import { SERVICES } from './levels.js';

// ---------- 7-2: the playbook ----------
export const VLAN_NAMES = ['floor', 'cameras', 'camera', 'management', 'default'];
export function checkPlaybook(level, play, opts = {}) {
  const inv = level.inventory();
  const first = runPlaybook(play, inv);
  const count = (r) => Object.values(r.recap).filter((x) => x === 'changed').length;
  const res = { first: { ...first, changed: count(first) } };
  if (first.errors.length) return { ...res, ok: false, why: first.errors[0] };
  const sw = Object.entries(inv).filter(([, h]) => h.group === 'factory_switches');
  if (play.hosts !== 'factory_switches') return { ...res, ok: false, why: play.hosts === 'all' ? 'the play also ran against the routers, which have no VLANs to set; target the factory switches only' : `“${play.hosts}” isn’t the factory switches: the play ran against the wrong devices` };
  if (play.state === 'gathered') return { ...res, ok: false, why: 'state: gathered only reads the current configuration; nothing was changed' };
  if (play.state === 'deleted') return { ...res, ok: false, why: 'state: deleted removes the VLANs you listed; the switches now have neither VLAN' };
  const lost99 = sw.filter(([, h]) => h.vlans[99] !== 'management');
  if (lost99.length) return { ...res, ok: false, why: `state: ${play.state} made each switch match the play exactly, and VLAN 99 (management) was removed from ${lost99.length} switches. merged adds and updates without removing anything` };
  const missing = sw.filter(([, h]) => h.vlans[20] !== 'floor' || h.vlans[30] !== 'cameras');
  if (missing.length) return { ...res, ok: false, why: `the switches need VLAN 20 named floor and VLAN 30 named cameras; ${missing[0][0]} has ${Object.entries(missing[0][1].vlans).map(([k, v]) => `${k} ${v}`).join(', ')}` };
  const second = runPlaybook(play, inv);
  res.second = { ...second, changed: count(second) };
  if (opts.drift) inv[opts.drift].vlans[30] = 'cams';
  const third = runPlaybook(play, inv);
  res.third = { ...third, changed: count(third) };
  return { ...res, ok: true };
}

// ---------- 7-3: OpenShift ----------
// cfg: { route: 'web' | 'db' | undefined, policy: { select, from, port } | undefined }
export function openshiftRun(cfg) {
  const p = cfg.policy;
  const selects = (pod) => p && (p.select === pod || p.select === 'all');
  const allows = (pod, fromPod, port) => !selects(pod) || ((p.from === fromPod || p.from === 'any') && +p.port === port);
  const results = [];
  const t = (id, text, ok, why, expect = 'pass') => results.push({ id, text, ok: expect === 'pass' ? ok : !ok, reached: ok, why, expect });
  // Visitor -> Route -> Service web -> web pod (the router pods count as "outside the project")
  const routeOk = cfg.route === 'web';
  const webIn = allows('web', 'router', 8080);
  t('o1', 'A visitor opens https://city.lumenbay.example', routeOk && webIn, !cfg.route ? 'no Route exposes the web Service, so nothing outside the cluster can reach it' : cfg.route !== 'web' ? 'the Route points at the database Service, not the web Service' : 'the NetworkPolicy selects the web pods and doesn’t allow traffic from the Route, so it’s refused');
  t('o2', 'The web pods read from the database (TCP 5432)', allows('db', 'web', 5432), `the NetworkPolicy selects the database pods but doesn’t allow web pods on 5432`);
  t('o3', 'The printer pod must NOT reach the database', allows('db', 'printer', 5432), 'no NetworkPolicy selects the database pods, so every pod can reach them: by default all pods accept all traffic', 'blocked');
  t('o4', 'The internet must NOT reach the database', cfg.route === 'db', 'a Route exposes the database to the outside world', 'blocked');
  return { ok: results.every((r) => r.ok), results };
}

// ---------- 8: the Gate ----------
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const KINDS = {
  https: (r) => ({ proto: 'tcp', port: 443, src: customer(r), legit: true, label: 'a customer opening the city website' }),
  http: (r) => ({ proto: 'tcp', port: 80, src: customer(r), legit: true, label: 'a customer typing http:// (sent on to https)' }),
  dns: (r) => ({ proto: 'udp', port: 53, src: customer(r), legit: true, label: 'someone looking up a lumenbay.example name' }),
  rtp: (r) => ({ proto: 'udp', port: 5004, src: customer(r), legit: true, label: 'a fan watching the stadium stream' }),
  opsSsh: () => ({ proto: 'tcp', port: 22, src: '198.51.100.7', legit: true, label: 'the night crew logging in from the ops office' }),
  ssh: (r) => ({ proto: 'tcp', port: 22, src: `203.0.113.${20 + Math.floor(r() * 40)}`, legit: false, label: 'a password-guessing bot on ssh' }),
  telnet: (r) => ({ proto: 'tcp', port: 23, src: `203.0.113.${20 + Math.floor(r() * 40)}`, legit: false, label: 'a bot trying telnet' }),
  mysql: (r) => ({ proto: 'tcp', port: 3306, src: `203.0.113.${20 + Math.floor(r() * 40)}`, legit: false, label: 'a bot looking for an open database' }),
  smtp: (r) => ({ proto: 'tcp', port: 25, src: `203.0.113.${20 + Math.floor(r() * 40)}`, legit: false, label: 'a spammer looking for a mail relay' }),
  abuser: () => ({ proto: 'tcp', port: 443, src: '203.0.113.66', legit: false, label: 'the same address hammering the website' }),
};
function customer(r) { return r() < 0.5 ? `198.51.100.${20 + Math.floor(r() * 200)}` : `203.0.113.${100 + Math.floor(r() * 150)}`; }

export function firewallFrom(cfg) {
  const svc = (k) => { const s = SERVICES[k]; return s ? { proto: s.proto, port: s.port } : null; };
  return {
    services: (cfg.services || []).map(svc).filter(Boolean),
    rich: (cfg.rich || []).map((r) => { const s = r.service && r.service !== 'any' ? svc(r.service) : null; return { source: r.source === '0.0.0.0/0' ? null : r.source, action: r.action, proto: s ? s.proto : undefined, port: s ? s.port : undefined }; }),
    blocked: cfg.blocked || [],
  };
}
export function wavePackets(level, wi = 0, seed = 7) {
  const w = level.waves[wi], r = rng(seed + wi * 101), out = [];
  const legit = w.mix.legit, hostile = w.mix.hostile;
  for (let i = 0; i < w.n; i++) {
    const pool = hostile.length && (i % 3 === 2) ? hostile : legit;
    const k = pool[Math.floor(r() * pool.length)];
    out.push({ ...KINDS[k](r), kind: k, t: (i / w.n) * (w.secs || 16) });
  }
  // every kind in the mix appears at least once
  for (const k of [...legit, ...hostile]) if (!out.some((p) => p.kind === k)) out.push({ ...KINDS[k](r), kind: k, t: (w.secs || 16) * r() });
  return out.sort((a, b) => a.t - b.t);
}
export function gateEvaluate(level, cfg) {
  const fw = firewallFrom(cfg), bad = [], all = [];
  for (let wi = 0; wi < level.waves.length; wi++) for (const p of wavePackets(level, wi)) {
    const v = gateVerdict(fw, p); all.push({ ...p, v });
    if (v.pass !== p.legit) bad.push({ ...p, v });
  }
  return { ok: !bad.length, bad, all };
}

// The live finale: scanners probe closed ports, then attack through https from the same address.
// eda: { condition, action } or null. manual(t, events) may return addresses to block by hand.
export function liveTimeline(level, wi, seed = 11) {
  const w = level.waves[wi], r = rng(seed + wi * 977), ev = wavePackets(level, wi, seed).map((p) => ({ ...p }));
  const secs = w.secs || 30;
  for (let s = 0; s < w.scanners; s++) {
    const src = `203.0.113.${2 + ((s * 37 + wi * 11) % 90)}`, t0 = 2 + (s / Math.max(1, w.scanners)) * (secs - 8) + r() * 1.5;
    [3389, 445, 23, 3306].forEach((port, i) => ev.push({ proto: 'tcp', port, src, legit: false, scan: true, t: t0 + i * 0.25, kind: 'scan', label: 'a scanner trying closed ports' }));
    for (let i = 0; i < 3; i++) ev.push({ proto: 'tcp', port: 443, src, legit: false, attack: true, t: t0 + 2.2 + i * 0.6, kind: 'attack', label: 'an attack on the website from an address that just scanned' });
  }
  return ev.sort((a, b) => a.t - b.t);
}
export const HIT = { attack: 6, hostile: 4, legitBlocked: 4 };
export function simulateLive(level, cfg, eda, manualEvery = null) {
  let health = 100; const log = [];
  const fw = firewallFrom(cfg);
  for (let wi = 0; wi < level.waves.length; wi++) {
    fw.blocked = [];
    const scans = {}; let lastManual = -9;
    const pending = [];
    for (const p of liveTimeline(level, wi)) {
      while (pending.length && pending[0].at <= p.t) fw.blocked.push(pending.shift().src);
      const v = gateVerdict(fw, p);
      if (p.scan && !v.pass) { scans[p.src] = (scans[p.src] || 0) + 1; if (scans[p.src] === 3) { const e = { type: 'port_scan', src: p.src, t: p.t }; log.push(e);
        if (eda && eda.condition === 'scan' && eda.action === 'block') pending.push({ at: p.t + 0.5, src: p.src });
        if (manualEvery != null && p.t - lastManual >= manualEvery) { lastManual = p.t; pending.push({ at: p.t + manualEvery, src: p.src }); } } }
      if (eda && eda.condition === 'https' && eda.action === 'block' && p.port === 443 && v.pass) pending.push({ at: p.t + 0.5, src: p.src });
      if (eda && eda.condition === 'one' && eda.action === 'block' && p.src === '203.0.113.9') pending.push({ at: p.t + 0.5, src: p.src });
      pending.sort((a, b) => a.at - b.at);
      if (v.pass && !p.legit) health -= p.attack ? HIT.attack : HIT.hostile;
      if (!v.pass && p.legit) health -= HIT.legitBlocked;
    }
  }
  return { health, won: health > 0, log };
}
