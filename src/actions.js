// Everything a player can do to a level's network, as actions. The game's UI and the tests use the same functions.
import { linkProblem, portProblem, linkCost, DEVICE_COST, ENDS } from './sim.js';
import { SERVICES } from './levels.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const KIND_NAME = { switch: 'Switch', router: 'Router', ap: 'Access point' };

export function makeNet(level) {
  const nodes = {};
  for (const n of level.nodes || []) nodes[n.id] = clone(n);
  return { nodes, links: clone(level.links || []), spent: 0, placed: [] };
}

export const findLink = (net, a, b) => net.links.find((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
export function linkTo(net, id, neighbor) { const l = findLink(net, id, neighbor); return l ? l.id : null; }

export function spent(net, level) { return net.spent; }
export const remaining = (net, level) => (level.budget || 0) - net.spent;

// Returns null when it worked, or a sentence saying why not.
export function apply(net, level, act) {
  const [op, ...a] = act;
  if (op === 'place') {
    const [padId, kind] = a;
    const pad = (level.pads || []).find((p) => p.id === padId);
    if (!pad) return 'there’s no pad there';
    if (net.nodes[padId]) return 'that pad already has a device';
    if (pad.kinds && !pad.kinds.includes(kind)) return `a ${KIND_NAME[kind].toLowerCase()} can’t go on that pad`;
    const cost = DEVICE_COST[kind] || 0;
    if (level.budget && cost > remaining(net, level)) return `not enough budget: a ${KIND_NAME[kind].toLowerCase()} costs ${cost}`;
    const same = Object.values(net.nodes).filter((n) => n.kind === kind).length + 1;
    const n = { id: padId, kind, name: `${KIND_NAME[kind]} ${same}`, pos: pad.pos.slice(), placed: true, cost };
    if (kind === 'switch') Object.assign(n, { vlans: {}, stp: false });
    if (kind === 'router') Object.assign(n, { ifs: {}, routes: [] });
    net.nodes[padId] = n; net.spent += cost; net.placed.push(padId);
    return null;
  }
  if (op === 'remove') {
    const [id] = a; const n = net.nodes[id];
    if (!n || !n.placed) return 'only devices you placed can be removed';
    for (const l of net.links.filter((x) => x.a === id || x.b === id)) apply(net, level, ['unlink', l.id]);
    net.spent -= n.cost || 0; delete net.nodes[id]; net.placed = net.placed.filter((x) => x !== id);
    return null;
  }
  if (op === 'link') {
    const [x, y, medium] = a;
    const A = net.nodes[x], B = net.nodes[y];
    if (!A || !B) return 'pick two devices';
    if (x === y) return 'a cable needs two different ends';
    if (!(level.tools || []).includes(medium) && !(medium === 'wifi' && (level.tools || []).includes('ap'))) return `this level has no ${medium} cable`;
    if (findLink(net, x, y)) return 'those two are already connected';
    for (const id of [x, y]) { const p = portProblem(net, id); if (p) return p; }
    if (medium === 'wifi') { const p = linkProblem(net, x, y, 'wifi'); if (p && /joins/.test(p)) return p; }
    if (medium !== 'wifi' && (A.wifiOnly || B.wifiOnly)) return `${(A.wifiOnly ? A : B).name} is a tablet or phone: it joins by Wi-Fi, not by cable`;
    if (!BRIDGE_OR_ROUTER(A) && !BRIDGE_OR_ROUTER(B) && medium !== 'wifi') return 'join buildings through a switch, router or access point, not straight to each other';
    const cost = linkCost(net, x, y, medium);
    if (level.budget && cost > remaining(net, level)) return `not enough budget: that ${medium} run costs ${cost}`;
    let id = `${x}~${y}`; while (net.links.some((l) => l.id === id)) id += "'";
    net.links.push({ id, a: x, b: y, medium, cost, placed: true });
    net.spent += cost;
    return null;
  }
  if (op === 'unlink') {
    const [id] = a; const i = net.links.findIndex((l) => l.id === id);
    if (i < 0) return 'no such cable';
    const l = net.links[i];
    if (!l.placed && !l.cut && !l.stray) return 'that cable belongs to the city: leave it';
    net.links.splice(i, 1); net.spent -= l.cost || 0;
    for (const n of Object.values(net.nodes)) { if (n.vlans) delete n.vlans[id]; if (n.ifs) delete n.ifs[id]; }
    return null;
  }
  if (op === 'set') {
    const [id, path, value] = a; const n = net.nodes[id];
    if (!n) return 'no such device';
    return setField(net, n, path, value);
  }
  return 'unknown action';
}
const BRIDGE_OR_ROUTER = (n) => ['switch', 'ap', 'router', 'cloud'].includes(n.kind);

export function setField(net, n, path, value) {
  if (path.startsWith('nic.')) { n.nic = n.nic || {}; const k = path.slice(4); n.nic[k] = k === 'prefix' ? +value : value; return null; }
  if (path.startsWith('dhcp.')) { n.dhcp = n.dhcp || {}; n.dhcp[path.slice(5)] = value; return null; }
  if (path.startsWith('dns.')) { n.dns = n.dns || {}; const name = path.slice(4); if (value === '' || value == null) delete n.dns[name]; else n.dns[name] = value; return null; }
  if (path.startsWith('vlans@')) { const lid = linkTo(net, n.id, path.slice(6)); if (!lid) return 'no cable to that device'; n.vlans = n.vlans || {}; n.vlans[lid] = +value; return null; }
  if (path.startsWith('vlans#')) { n.vlans = n.vlans || {}; if (value === 'trunk' || value === '' || value == null) delete n.vlans[path.slice(6)]; else n.vlans[path.slice(6)] = +value; return null; }
  if (path.startsWith('ifs@')) { const lid = linkTo(net, n.id, path.slice(4)); if (!lid) return 'no cable to that device'; n.ifs = n.ifs || {}; n.ifs[lid] = { ...value, prefix: +value.prefix }; return null; }
  if (path.startsWith('ifs#')) { n.ifs = n.ifs || {}; n.ifs[path.slice(4)] = { ...value, prefix: +value.prefix }; return null; }
  if (path === 'routes') { n.routes = value.map((r) => ({ ...r, prefix: +r.prefix })); return null; }
  if (path === 'services') { n.services = value.map((k) => SERVICES[k]).filter(Boolean); return null; }
  if (path === 'stp') { n.stp = !!value; return null; }
  if (path === 'syncookies') { n.syncookies = +value; return null; }
  return 'unknown setting';
}

export function serviceKeys(n) { return (n.services || []).map((s) => Object.keys(SERVICES).find((k) => SERVICES[k].proto === s.proto && SERVICES[k].port === s.port && SERVICES[k].name === s.name) || Object.keys(SERVICES).find((k) => SERVICES[k].proto === s.proto && SERVICES[k].port === s.port)); }

// ---------- the choices Apprentice mode offers ----------
// Lists always mix the right value with plausible wrong ones (other devices' values, network and broadcast addresses),
// so picking from a list still needs understanding.
export function choices(level, field) {
  const c = level.choices || {};
  if (c[field]) return c[field];
  if (field === 'vlan') return level.vlanChoices || [1, 10, 20, 30];
  if (field === 'prefix') return [8, 16, 24, 30];
  return [];
}
