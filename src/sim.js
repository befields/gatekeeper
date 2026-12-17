// The network simulator. Pure functions over a plain network object, so the game and the tests share it.
//
// A network: { nodes: { id: node }, links: [ link ] }
//   node: { id, kind, name, pos: [x, z] (metres), down?, nic?, services?, cert?, dhcp?, dns?, vlans?, stp?, ifs?, routes?, syncookies?, flood? }
//     kind: host | server | switch | ap | router | cloud
//     host/server nic: { mode: 'static' | 'dhcp', ip, prefix, gw, dns }
//     server services: [{ proto: 'tcp' | 'udp', port, name }]; dhcp: { start, end, prefix, gw, dns }; dns: { name: ip }
//     switch vlans: { linkId: vlanId } (access VLAN per port; switch-to-switch links are trunks), stp: bool
//     router ifs: { linkId: { ip, prefix } }, routes: [{ net, prefix, via }], dhcp (served on every interface's network)
//   link: { id, a, b, medium: 'copper' | 'fiber' | 'wifi', cut? }
//
// run(net, tickets) answers every ticket with ok, a trace of hops to animate, and on failure the place and the reason.

export const LIMITS = { copper: 100, fiber: 10000, wifi: 45 };
export const BRIDGES = new Set(['switch', 'ap']);
export const ENDS = new Set(['host', 'server']);

// ---------- addresses ----------
export function ipToInt(ip) {
  if (typeof ip !== 'string') return null;
  const m = ip.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  const p = m.slice(1).map(Number);
  if (p.some((x) => x > 255)) return null;
  return ((p[0] << 24) >>> 0) + (p[1] << 16) + (p[2] << 8) + p[3];
}
export const intToIp = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
export const maskOf = (prefix) => (prefix <= 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0);
export const netOf = (ip, prefix) => { const n = ipToInt(ip); return n == null ? null : (n & maskOf(prefix)) >>> 0; };
export const sameNet = (a, b, prefix) => { const x = netOf(a, prefix), y = netOf(b, prefix); return x != null && x === y; };
export const validPrefix = (p) => p !== '' && p != null && Number.isInteger(+p) && +p >= 1 && +p <= 32;
export const validRoutePrefix = (p) => p !== '' && p != null && Number.isInteger(+p) && +p >= 0 && +p <= 32;
export function cidr(ip, prefix) { const n = netOf(ip, prefix); return n == null ? '?' : `${intToIp(n)}/${prefix}`; }
// A host address must not be the network address or the broadcast address of its own subnet.
export function hostAddrProblem(ip, prefix) {
  const n = ipToInt(ip);
  if (n == null) return `${ip || 'that'} isn’t an IPv4 address (four numbers 0–255, like 192.0.2.40)`;
  if (!validPrefix(prefix)) return 'the mask must be a prefix from /1 to /32';
  if (prefix >= 31) return null;
  const net = (n & maskOf(prefix)) >>> 0, bc = (net | (~maskOf(prefix) >>> 0)) >>> 0;
  if (n === net) return `${ip} is the network address of ${cidr(ip, prefix)}, not a host address`;
  if (n === bc) return `${ip} is the broadcast address of ${cidr(ip, prefix)}, not a host address`;
  return null;
}

// ---------- geometry and links ----------
export const dist = (net, a, b) => { const p = net.nodes[a].pos, q = net.nodes[b].pos; return Math.round(Math.hypot(p[0] - q[0], p[1] - q[1])); };
export const other = (l, id) => (l.a === id ? l.b : l.a);
export const linksOf = (net, id) => net.links.filter((l) => l.a === id || l.b === id);

// Can a cable of this medium join a and b? Returns null if it can, or the reason it can't.
export function linkProblem(net, a, b, medium) {
  const A = net.nodes[a], B = net.nodes[b];
  if (!A || !B) return 'pick two devices';
  if (a === b) return 'a cable needs two different ends';
  const d = dist(net, a, b);
  if (medium === 'wifi') {
    const ap = A.kind === 'ap' ? A : B.kind === 'ap' ? B : null, end = ap === A ? B : A;
    if (!ap || !ENDS.has(end.kind)) return 'Wi-Fi joins a building to an access point';
    if (d > LIMITS.wifi) return `${end.name} is ${d} m from the access point; its radio reaches about ${LIMITS.wifi} m here`;
    return null;
  }
  if (A.kind === 'cloud' || B.kind === 'cloud') return medium === 'fiber' ? null : 'the uplink to the outside world is fiber';
  if (medium === 'copper' && d > LIMITS.copper) return `that run is ${d} m; twisted-pair copper Ethernet is specified up to ${LIMITS.copper} m, so use fiber`;
  return null;
}
// Ends with one network card (buildings) take one link.
export function portProblem(net, id, exceptLink) {
  const n = net.nodes[id];
  if (ENDS.has(n.kind) && linksOf(net, id).some((l) => l.id !== exceptLink)) return `${n.name} has one network port and it’s in use`;
  return null;
}
export const linkCost = (net, a, b, medium) => (medium === 'wifi' ? 0 : medium === 'fiber' ? 40 + Math.round(dist(net, a, b) * 0.4) : 10 + Math.round(dist(net, a, b) * 0.2));
export const DEVICE_COST = { switch: 80, router: 150, ap: 60 };

// ---------- one run ----------
// Physical layer: which links carry signal, and why the others don't.
export function linkState(net) {
  const st = {};
  for (const l of net.links) {
    const A = net.nodes[l.a], B = net.nodes[l.b];
    let why = null;
    if (!A || !B) why = 'unplugged';
    else if (l.cut) why = l.cutWhy || 'the cable is cut';
    else if (A.down || B.down) why = `${(A.down ? A : B).name} has no power`;
    else why = linkProblem(net, l.a, l.b, l.medium);
    st[l.id] = { up: !why, why };
  }
  return st;
}

// Data link layer: the broadcast domains. A key "nodeId|linkId" is one network card plugged into one link.
function segments(net, up) {
  const parent = {};
  const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  const add = (x) => { if (!(x in parent)) parent[x] = x; };
  const union = (x, y) => { add(x); add(y); parent[find(x)] = find(y); };
  const vlanAt = (bridge, l) => (net.nodes[bridge].kind === 'switch' ? +((net.nodes[bridge].vlans || {})[l.id] || 1) : 1);
  const vlanSet = new Set([1]);
  for (const n of Object.values(net.nodes)) if (n.kind === 'switch') for (const v of Object.values(n.vlans || {})) vlanSet.add(+v);
  const isBridge = (id) => BRIDGES.has(net.nodes[id].kind);
  const bridgeEdges = {}; // vlan -> [[a,b,linkId]]
  for (const l of net.links) {
    if (!up[l.id].up) continue;
    const ab = isBridge(l.a), bb = isBridge(l.b);
    const explicit = (br) => net.nodes[br].kind === 'switch' && (net.nodes[br].vlans || {})[l.id] != null;
    if (ab && bb && (explicit(l.a) || explicit(l.b))) {
      // an access port: this link carries one VLAN only
      const va = vlanAt(l.a, l), vb = vlanAt(l.b, l);
      union(`${l.a}#${va}`, `${l.b}#${vb}`); if (va === vb) (bridgeEdges[va] ||= []).push([l.a, l.b, l.id]);
    } else if (ab && bb) { for (const v of vlanSet) { union(`${l.a}#${v}`, `${l.b}#${v}`); (bridgeEdges[v] ||= []).push([l.a, l.b, l.id]); } }
    else if (ab || bb) { const br = ab ? l.a : l.b, end = ab ? l.b : l.a; union(`${end}|${l.id}`, `${br}#${vlanAt(br, l)}`); }
    else { union(`${l.a}|${l.id}`, `${l.b}|${l.id}`); }
  }
  // Bridges that are only in VLAN 1 with nothing on them still count, so a loop between them is seen.
  for (const n of Object.values(net.nodes)) if (BRIDGES.has(n.kind) && !n.down) for (const v of vlanSet) add(`${n.id}#${v}`);
  // A loop in one VLAN with spanning tree off anywhere on it: a broadcast storm takes that domain down.
  const storms = new Set();
  for (const [v, edges] of Object.entries(bridgeEdges)) {
    const comp = {};
    for (const [a, b] of edges) { const r = find(`${a}#${v}`); (comp[r] ||= { verts: new Set(), edges: 0 }); comp[r].verts.add(a); comp[r].verts.add(b); comp[r].edges++; }
    for (const [r, c] of Object.entries(comp)) {
      if (c.edges < c.verts.size) continue;
      const stpAll = [...c.verts].every((id) => net.nodes[id].stp);
      // Only a VLAN someone is in can storm (VLAN 1 always counts: it is every port's default).
      const used = +v === 1 || Object.keys(parent).some((k) => k.includes('|') && find(k) === r);
      if (!stpAll && used) storms.add(r);
    }
  }
  return { find: (k) => (k in parent ? find(k) : k), storms, vlanAt };
}

// Every network card with an address: { node, link, ip, prefix, seg }.
function addresses(net, up, seg) {
  const cards = [], leases = {}, notes = {};
  const segOf = (id, l) => seg.find(`${id}|${l.id}`);
  // static addresses first
  for (const n of Object.values(net.nodes)) {
    if (n.down) continue;
    if (ENDS.has(n.kind)) {
      const l = linksOf(net, n.id).find((x) => up[x.id].up);
      if (!l) continue;
      if (n.nic && n.nic.mode !== 'dhcp' && ipToInt(n.nic.ip) != null && validPrefix(n.nic.prefix)) cards.push({ node: n.id, link: l.id, ip: n.nic.ip.trim(), prefix: +n.nic.prefix, seg: segOf(n.id, l) });
    } else if (n.kind === 'router') {
      for (const [lid, f] of Object.entries(n.ifs || {})) {
        const l = net.links.find((x) => x.id === lid);
        if (!l || !up[l.id].up || ipToInt(f.ip) == null || !validPrefix(f.prefix)) continue;
        cards.push({ node: n.id, link: lid, ip: f.ip.trim(), prefix: +f.prefix, seg: segOf(n.id, l) });
      }
    } else if (n.kind === 'cloud') {
      const l = linksOf(net, n.id).find((x) => up[x.id].up);
      if (l && n.ip) cards.push({ node: n.id, link: l.id, ip: n.ip, prefix: n.prefix || 24, seg: segOf(n.id, l), cloud: true });
    }
  }
  // DHCP: each client asks on its own broadcast domain; a server there hands out the next address in its pool.
  const servers = [];
  for (const n of Object.values(net.nodes)) {
    if (n.down || !n.dhcp || ipToInt(n.dhcp.start) == null || ipToInt(n.dhcp.end) == null) continue;
    for (const c of cards.filter((c) => c.node === n.id)) servers.push({ node: n.id, seg: c.seg, conf: n.dhcp, next: ipToInt(n.dhcp.start), card: c });
  }
  const clients = Object.values(net.nodes).filter((n) => ENDS.has(n.kind) && !n.down && n.nic && n.nic.mode === 'dhcp').sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id.localeCompare(b.id));
  for (const n of clients) {
    const l = linksOf(net, n.id).find((x) => up[x.id].up);
    if (!l) continue;
    const s = segOf(n.id, l);
    const srv = servers.find((x) => x.seg === s && !seg.storms.has(s));
    if (!srv) { notes[n.id] = 'asked for an address (DHCP) and nobody answered on its network'; continue; }
    if (srv.next > ipToInt(srv.conf.end)) { notes[n.id] = `asked for an address, but the DHCP pool (${srv.conf.start}–${srv.conf.end}) has none left`; continue; }
    const ip = intToIp(srv.next++), prefix = +(srv.conf.prefix || srv.card.prefix);
    leases[n.id] = { ip, prefix, gw: srv.conf.gw || '', dns: srv.conf.dns || '', from: srv.node };
    cards.push({ node: n.id, link: l.id, ip, prefix, seg: s, dhcp: true });
  }
  return { cards, leases, notes };
}

// The physical path inside one broadcast domain, from one card to another, through switches and access points.
function l2path(net, up, seg, from, to) {
  if (from.link === to.link && from.node !== to.node) return [from.node, to.node];
  const start = other(net.links.find((l) => l.id === from.link), from.node);
  const goalBr = other(net.links.find((l) => l.id === to.link), to.node);
  const prev = { [start]: null }, q = [start];
  while (q.length) {
    const x = q.shift();
    if (x === goalBr) break;
    if (!BRIDGES.has(net.nodes[x].kind)) continue;
    for (const l of linksOf(net, x)) {
      const y = other(l, x);
      if (!up[l.id].up || y in prev || !BRIDGES.has(net.nodes[y].kind)) continue;
      prev[y] = x; q.push(y);
    }
  }
  const mid = []; for (let x = goalBr; x != null; x = prev[x]) mid.unshift(x);
  return [from.node, ...mid, to.node];
}

export function prepare(net) {
  const up = linkState(net);
  const seg = segments(net, up);
  const addr = addresses(net, up, seg);
  return { up, seg, ...addr, mac: {} };
}

const fail = (where, why, layer, extra = {}) => ({ ok: false, where, why, layer, ...extra });

// Send one packet from a node to an IP. Returns { ok, hops: [nodeIds], arrived: card, events } or a failure.
export function deliver(net, P, srcId, dstIp, opts = {}) {
  const hops = [srcId], events = [];
  const src = net.nodes[srcId];
  const mine = P.cards.filter((c) => c.node === srcId);
  if (!mine.length) {
    if (ENDS.has(src.kind)) {
      const l = linksOf(net, srcId)[0];
      if (!l) return fail(srcId, `${src.name} isn’t plugged into anything`, 1);
      if (!P.up[l.id].up) return fail(srcId, `${src.name}’s link light is off: ${P.up[l.id].why}`, 1, { link: l.id });
      if (P.notes[srcId]) return fail(srcId, `${src.name} has no IP address: it ${P.notes[srcId]}`, 3);
      if (src.nic && src.nic.mode !== 'dhcp') { const pr = hostAddrProblem(src.nic.ip, src.nic.prefix); return fail(srcId, `${src.name} has no usable IP address: ${pr || 'set an address and a mask'}`, 3); }
      return fail(srcId, `${src.name} has no IP address`, 3);
    }
    return fail(srcId, `${src.name} has no IP address on any port`, 3);
  }
  if (ipToInt(dstIp) == null) return fail(srcId, `${dstIp || 'that'} isn’t an IP address`, 3);
  const nicOf = (id) => ({ ...(net.nodes[id].nic || {}), ...(P.leases[id] || {}) });
  let card = mine[0], ttl = opts.ttl ?? 64, routers = 0;
  for (let guard = 0; guard < 80; guard++) {
    const node = net.nodes[card.node];
    let out, nextIp;
    if (node.kind === 'router') {
      const rc = P.cards.filter((c) => c.node === node.id);
      const cand = [];
      for (const c of rc) if (sameNet(c.ip, dstIp, c.prefix)) cand.push({ prefix: c.prefix, out: c, via: dstIp });
      for (const rt of node.routes || []) {
        if (!validRoutePrefix(rt.prefix) || ipToInt(rt.net) == null || ipToInt(rt.via) == null || !sameNet(rt.net, dstIp, +rt.prefix)) continue;
        cand.push({ prefix: +rt.prefix, out: rc.find((c) => sameNet(c.ip, rt.via, c.prefix)), via: rt.via.trim(), route: rt });
      }
      cand.sort((a, b) => b.prefix - a.prefix);
      const best = cand[0];
      if (!best) return fail(node.id, `${node.name} has no route to ${dstIp}: no connected network or static route matches it`, 3, { hops });
      if (!best.out) return fail(node.id, `${node.name}’s route to ${best.route.net}/${best.route.prefix} goes via ${best.via}, but none of its interfaces is on that next hop’s network`, 3, { hops });
      out = best.out; nextIp = best.via;
      events.push({ at: node.id, kind: 'route', ttl, net: best.route ? `${best.route.net}/${best.route.prefix}` : cidr(out.ip, out.prefix), via: nextIp });
    } else if (sameNet(card.ip, dstIp, card.prefix)) { out = card; nextIp = dstIp; }
    else {
      const gw = String(nicOf(card.node).gw || '').trim();
      if (!gw) return fail(card.node, `${node.name} wants ${dstIp}, which isn’t on its own network (${cidr(card.ip, card.prefix)}), and it has no default gateway`, 3, { hops });
      if (!sameNet(card.ip, gw, card.prefix)) return fail(card.node, `${node.name}’s gateway ${gw} isn’t on its own network (${cidr(card.ip, card.prefix)}), so it can’t reach it`, 3, { hops });
      out = card; nextIp = gw;
    }
    if (P.seg.storms.has(out.seg)) return fail(out.node, `a broadcast storm is flooding ${net.nodes[out.node].name}’s network: frames loop between switches for ever`, 2, { storm: out.seg, hops });
    const there = P.cards.filter((c) => c.seg === out.seg && c.ip === nextIp && !(c.node === out.node && c.link === out.link));
    if (!there.length) {
      const what = nextIp === dstIp ? `Nobody on ${cidr(out.ip, out.prefix)} answers for ${dstIp}` : node.kind === 'router' ? `${node.name} sent it towards ${nextIp}, but nobody there answers` : `No router answers at the gateway address ${nextIp}`;
      return fail(out.node, `${what} (ARP asked “who has ${nextIp}?” and got no reply)`, nextIp === dstIp ? 2 : 3, { hops });
    }
    const owners = [...new Set(there.map((c) => c.node))];
    if (owners.length > 1) return fail(out.node, `two devices both answer for ${nextIp}: ${owners.map((o) => net.nodes[o].name).join(' and ')}. An address must be unique on its network`, 3, { hops, dup: owners });
    const to = there[0];
    const path = l2path(net, P.up, P.seg, out, to);
    for (let i = 1; i < path.length - 1; i++) {
      const sw = path[i], t = (P.mac[sw] ||= {});
      events.push({ at: sw, kind: t[to.node] ? 'forward' : 'flood', mac: to.node, from: card.node });
      t[out.node] = path[i - 1]; t[to.node] = path[i + 1];
    }
    hops.push(...path.slice(1));
    if (to.ip === dstIp || P.cards.some((c) => c.node === to.node && c.ip === dstIp)) return { ok: true, hops, events, arrived: P.cards.find((c) => c.node === to.node && c.ip === dstIp) || to, ttl };
    if (net.nodes[to.node].kind !== 'router') return fail(to.node, `${net.nodes[to.node].name} got a packet for ${dstIp}, but it isn’t a router`, 3, { hops });
    ttl -= 1; routers++;
    if (ttl <= 0) return fail(to.node, `the packet’s TTL reached 0 at ${net.nodes[to.node].name}, so it was discarded and an ICMP “time exceeded” went back. It passed ${routers} routers: a routing loop`, 3, { hops, loop: true });
    card = to;
  }
  return fail(srcId, 'the packet went round too many times', 3, { hops, loop: true });
}

// The service a ticket wants, on the node a packet arrived at.
function serviceCheck(net, node, t) {
  if (t.proto === 'icmp') return null;
  const s = (node.services || []).find((x) => x.proto === t.proto && +x.port === +t.port);
  if (!s) return t.proto === 'tcp'
    ? `${node.name} answered with a reset: “connection refused”. Nothing is listening on TCP port ${t.port}`
    : `${node.name} sent nothing back: nothing is listening on UDP port ${t.port}`;
  if (t.proto === 'tcp' && node.synFlood && !node.syncookies) return `${node.name}’s queue of half-open connections is full: a flood of SYNs that never finish the handshake, so real customers can’t connect`;
  return null;
}

// Answer one ticket. t: { id, from, to?, ip?, name?, proto, port, tls? }
export function runTicket(net, P, t) {
  const trace = [], events = [];
  const from = net.nodes[t.from];
  if (!from) return { ok: false, fail: fail(t.from, 'no such building', 0), trace };
  let dstIp = t.ip || (t.to && net.nodes[t.to] ? nodeIp(net, P, t.to) : null);
  // Names need DNS: ask the DNS server over UDP 53 first.
  if (t.name) {
    const nic = { ...(from.nic || {}), ...(P.leases[t.from] || {}) };
    const dns = (nic.dns || '').trim();
    if (!dns) return { ok: false, trace, fail: fail(t.from, `${from.name} needs the address of ${t.name}, but it has no DNS server set`, 7) };
    const q = deliver(net, P, t.from, dns);
    if (!q.ok) return { ok: false, trace: [{ hops: q.hops || [t.from], kind: 'dns' }], fail: { ...q, why: `couldn’t reach the DNS server ${dns}: ${q.why}` } };
    trace.push({ hops: q.hops, kind: 'dns', events: q.events });
    const srv = net.nodes[q.arrived.node];
    if (!(srv.services || []).some((s) => s.proto === 'udp' && +s.port === 53)) return { ok: false, trace, fail: fail(srv.id, `${srv.name} at ${dns} isn’t a DNS server (nothing on UDP port 53)`, 7) };
    const rec = (srv.dns || {})[t.name];
    if (!rec) return { ok: false, trace, fail: fail(srv.id, `the DNS server has no record for ${t.name} (answer: NXDOMAIN, no such name)`, 7) };
    dstIp = rec;
    events.push({ at: srv.id, kind: 'dns', name: t.name, ip: rec });
  }
  if (!dstIp) return { ok: false, trace, fail: fail(t.from, `the destination has no IP address yet`, 3) };
  const go = deliver(net, P, t.from, dstIp, { ttl: t.ttl });
  if (!go.ok) return { ok: false, trace: [...trace, { hops: go.hops || [t.from], kind: 'req', events: go.events }], fail: go };
  trace.push({ hops: go.hops, kind: 'req', events: go.events });
  const node = net.nodes[go.arrived.node];
  if (t.to && node.id !== t.to && !t.name) return { ok: false, trace, fail: fail(node.id, `the packet reached ${node.name} instead of ${net.nodes[t.to].name}: ${dstIp} belongs to the wrong device`, 3) };
  const svc = serviceCheck(net, node, t);
  if (svc) return { ok: false, trace, fail: fail(node.id, svc, 4) };
  if (t.tls) {
    if (!node.cert) return { ok: false, trace, fail: fail(node.id, `${node.name} doesn’t speak TLS: no certificate, so https:// can’t start`, 7) };
    if (node.cert !== t.name) return { ok: false, trace, fail: fail(node.id, `the certificate says ${node.cert}, not ${t.name}: the browser stops with a warning. This server isn’t the real ${t.name}`, 7, { impostor: true }) };
  }
  if (t.to && t.name && node.id !== t.to) return { ok: false, trace, fail: fail(node.id, `${t.name} resolved to ${dstIp}, which is ${node.name}, not ${net.nodes[t.to].name}`, 7) };
  // The reply has to find its way back too.
  const srcIp = (P.cards.find((c) => c.node === t.from) || {}).ip;
  const back = deliver(net, P, node.id, srcIp);
  if (!back.ok) return { ok: false, trace, fail: { ...back, why: `the request reached ${node.name}, but the reply can’t get back: ${back.why}` } };
  trace.push({ hops: back.hops, kind: 'reply', events: back.events });
  return { ok: true, trace, events: [...events, ...(go.events || [])], ttl: go.ttl, hopsCount: go.hops.length - 1, arrivedAt: node.id };
}

export function nodeIp(net, P, id) { const c = P.cards.find((x) => x.node === id); return c ? c.ip : null; }

export function run(net, tickets) {
  const P = prepare(net);
  const results = tickets.map((t) => {
    const r = { id: t.id, ...runTicket(net, P, t) };
    // A ticket that must be blocked passes when the traffic can't get there, unless the sender itself is broken.
    if (t.expect === 'blocked') {
      const ownLink = !r.ok && r.fail && r.fail.where === t.from && r.fail.layer <= 1;
      return { ...r, reached: r.ok, ok: !r.ok && !ownLink, fail: r.ok ? { where: r.arrivedAt || t.to, why: `${net.nodes[t.from].name} could reach ${net.nodes[t.to] ? net.nodes[t.to].name : t.name} on ${t.proto} ${t.port || ''}, and it must not`, layer: 0, leak: true } : ownLink ? r.fail : null };
    }
    return r;
  });
  return { results, P, ok: results.every((r) => r.ok), storms: [...P.seg.storms] };
}

// ---------- the Gate: firewalld-style zone evaluation ----------
// fw: { services: [{ proto, port }], rich: [{ source: 'a.b.c.d/n', action: 'accept' | 'drop', proto?, port? }], blocked: [ip] }
// Order, as in firewalld: rich rules that drop first, then rich rules that accept, then the zone's services; anything else is rejected.
export function gateVerdict(fw, pkt) {
  const inNet = (ip, src) => { const [n, p] = String(src).split('/'); return sameNet(ip, n, +(p || 32)); };
  const match = (r) => (!r.source || inNet(pkt.src, r.source)) && (!r.proto || r.proto === pkt.proto) && (!r.port || +r.port === +pkt.port);
  if ((fw.blocked || []).includes(pkt.src)) return { pass: false, by: `blocked source ${pkt.src}` };
  for (const r of fw.rich || []) if (r.action === 'drop' && match(r)) return { pass: false, by: `rich rule: drop from ${r.source}` };
  for (const r of fw.rich || []) if (r.action === 'accept' && match(r)) return { pass: true, by: `rich rule: accept from ${r.source}${r.port ? ` to ${r.proto}/${r.port}` : ''}` };
  for (const s of fw.services || []) if (s.proto === pkt.proto && +s.port === +pkt.port) return { pass: true, by: `allowed service ${s.proto}/${s.port}` };
  return { pass: false, by: 'not allowed: the zone rejects it' };
}

// ---------- Ansible: run a playbook against an inventory ----------
// play: { hosts, module, vlans: [{ vlan_id, name }], state }. hosts: { name: { group, vlans: { id: name } } }.
export function runPlaybook(play, inv) {
  const recap = {}, errors = [];
  const targets = Object.entries(inv).filter(([, h]) => play.hosts === 'all' || h.group === play.hosts);
  if (!targets.length) return { recap, errors: [`no hosts matched “${play.hosts}”`], matched: 0 };
  if (play.module !== 'vlans') return { recap, errors: [`that module doesn’t manage VLANs on these switches`], matched: targets.length };
  for (const [name, h] of targets) {
    let changed = false;
    const want = Object.fromEntries((play.vlans || []).map((v) => [String(v.vlan_id), v.name]));
    if (play.state === 'merged' || play.state === 'replaced') for (const [id, nm] of Object.entries(want)) { if (h.vlans[id] !== nm) { h.vlans[id] = nm; changed = true; } }
    else if (play.state === 'overridden') { const before = JSON.stringify(h.vlans); const keep = { 1: h.vlans[1] || 'default' }; h.vlans = { ...keep, ...want }; changed = before !== JSON.stringify(h.vlans); }
    else if (play.state === 'deleted') for (const id of Object.keys(want)) { if (id in h.vlans) { delete h.vlans[id]; changed = true; } }
    else if (play.state === 'gathered') { /* read only */ }
    recap[name] = changed ? 'changed' : 'ok';
  }
  return { recap, errors, matched: targets.length };
}
