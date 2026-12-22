// Pedigree data model and automatic layout. No DOM and no React here: tests call these functions directly.
//
// doc = { v, proband, next, people: {id: person}, unions: {id: union}, conditions: [{id, name}], meta,
//         ties: [{id, a, b, type}], homes: [{id, name, members: [ids]}],
//         arts: [{id, kind: 'egg'|'sperm'|'gest', person, child}] }   (egg or sperm donor, gestational carrier)
// condition = { id, name, code } where code names a common condition from DX_CODES ('' = typed in)
// person.aff = {condition: age at diagnosis}, person.car = {condition: 1} for carriers, person.nudge = px moved by hand
// union = { id, a, b, children: [ids in birth order], status: ''|'cohab'|'sep'|'div', consang: 'auto'|'yes'|'no', childless: ''|'choice'|'infertile',
//   degree: relationship text when the common ancestor is not drawn }

const STATUSES = ['alive', 'dead', 'preg', 'sb', 'sab', 'top', 'ect'];
const TRIANGLE = { sab: 1, top: 1, ect: 1 };
const MAX_CONDITIONS = 8;
const DX_CODES = ['dm', 'htn', 'chd', 'stroke', 'lipid', 'thal', 'asthma', 'breast', 'ovary', 'bowel', 'endo', 'lynchx'];
const ART = ['egg', 'sperm', 'gest'];

const blankPerson = (id, sex) => ({
  id, sex, name: '', age: '', status: 'alive', aff: {}, gene: '', adopted: '', consultand: false,
  count: 1, twin: '', zyg: '', notes: '', eth: '', place: '', reviewed: false, // * in the 2022 standard: documented evaluation, records reviewed
  car: {}, birth: '', childless: '', reason: '', smoke: '', drink: '', job: '', carer: false, nudge: 0,
});
const cloneDoc = (d) => JSON.parse(JSON.stringify(d));
const newDoc = (sex = 'F') => ({
  v: 1, proband: 'p1', next: 2, people: { p1: blankPerson('p1', sex) }, unions: {}, conditions: [], ties: [], homes: [], arts: [],
  meta: { title: '', why: '', informant: '', recorder: '', date: '' },
});

// The add functions change the doc they are given; callers pass a clone.
const mkPerson = (d, sex) => { const id = 'p' + d.next++; d.people[id] = blankPerson(id, sex); return id; };
const mkUnion = (d, a, b, children = []) => {
  const id = 'u' + d.next++;
  d.unions[id] = { id, a, b, children, status: '', consang: 'auto', degree: '', childless: '', reason: '', year: '', endYear: '' };
  return d.unions[id];
};
const parentsOf = (d, id) => Object.values(d.unions).find((u) => u.children.includes(id)) || null;
const unionsOf = (d, id) => Object.values(d.unions).filter((u) => u.a === id || u.b === id);
const partnerIn = (u, id) => (u.a === id ? u.b : u.a);
const opposite = (sex) => (sex === 'M' ? 'F' : sex === 'F' ? 'M' : 'U');

function addParents(d, id) {
  const have = parentsOf(d, id);
  if (have) return have;
  const f = mkPerson(d, 'M'), m = mkPerson(d, 'F');
  return mkUnion(d, f, m, [id]);
}
function addPartner(d, id) {
  const q = mkPerson(d, opposite(d.people[id].sex));
  mkUnion(d, id, q);
  return q;
}
function addChild(d, id, sex, unionId) {
  let u = unionId && d.unions[unionId];
  if (!u) u = unionsOf(d, id).slice(-1)[0];
  if (!u) { addPartner(d, id); u = unionsOf(d, id)[0]; }
  const c = mkPerson(d, sex);
  u.children.push(c);
  u.childless = '';
  return c;
}
function addSibling(d, id, sex) {
  const u = addParents(d, id);
  const s = mkPerson(d, sex);
  // never between two twins
  let at = u.children.indexOf(id);
  const tw = d.people[id].twin;
  while (tw && u.children[at + 1] && d.people[u.children[at + 1]].twin === tw) at++;
  u.children.splice(at + 1, 0, s);
  return s;
}
function addTwin(d, id) {
  const p = d.people[id];
  if (!p.twin) p.twin = 't' + d.next++;
  const s = addSibling(d, id, p.sex);
  d.people[s].twin = p.twin;
  d.people[s].zyg = p.zyg;
  return s;
}
function linkPartners(d, a, b) {
  if (a === b || unionsOf(d, a).some((u) => partnerIn(u, a) === b)) return false;
  // a person cannot partner with their own ancestor or descendant here: the drawing has no place for it
  if (ancestors(d, a).has(b) || ancestors(d, b).has(a)) return false;
  mkUnion(d, a, b);
  return true;
}
/* Assisted reproduction */
const artOf = (d, child, kind) => { const x = d.arts.find((y) => y.child === child && y.kind === kind); return x ? x.person : null; };
const artLetter = (d, id) => { const k = d.arts.filter((x) => x.person === id).map((x) => x.kind); return k.some((x) => x !== 'gest') ? 'D' : k.length ? 'G' : ''; };
// With donor sperm the line of descent comes from the mother alone (NSGC 2022, figure 5)
const viaMother = (d, c) => !!artOf(d, c, 'sperm') && !(artOf(d, c, 'egg') && artOf(d, c, 'gest')) && !d.people[c].twin;
const barKids = (d, u) => u.children.filter((c) => !viaMother(d, c));
// Everyone above a person, by parents or by donation
function above(d, id) {
  const out = new Set(), todo = [id];
  while (todo.length) {
    const x = todo.pop(), u = parentsOf(d, x);
    [...(u ? [u.a, u.b] : []), ...d.arts.filter((y) => y.child === x).map((y) => y.person)].forEach((q) => { if (!out.has(q)) { out.add(q); todo.push(q); } });
  }
  return out;
}
// person: someone already drawn, or null for a new person. Twins share the donor. Returns the donor's id, or false.
function setArt(d, child, kind, person) {
  const kids = d.people[child].twin ? Object.keys(d.people).filter((x) => d.people[x].twin === d.people[child].twin) : [child];
  const u = addParents(d, child);
  if (person) {
    const sex = sexOf(d.people[person]);
    if (kids.includes(person) || u.a === person || u.b === person || sex === (kind === 'sperm' ? 'F' : 'M') || above(d, person).has(child)) return false;
  }
  const q = person || mkPerson(d, kind === 'sperm' ? 'M' : 'F');
  kids.forEach((c) => { d.arts = d.arts.filter((x) => !(x.child === c && x.kind === kind)); d.arts.push({ id: 'a' + d.next++, kind, person: q, child: c }); });
  sweepLost(d);
  return q;
}
function dropArt(d, child, kind) {
  const q = artOf(d, child, kind), t = d.people[child].twin;
  d.arts = d.arts.filter((x) => !(x.kind === kind && x.person === q && (x.child === child || (t && d.people[x.child].twin === t))));
  sweepLost(d);
}
// removes people who no longer have any link to the proband
function sweepLost(d) { const lost = removalSet(d, null); if (lost.length) removePerson(d, lost[0]); }
const sexOf = (p) => ({ AMAB: 'M', AFAB: 'F', UAAB: 'U' }[p.birth] || p.sex);

function moveSibling(d, id, dir) {
  const u = parentsOf(d, id);
  if (!u) return;
  const blocks = [];
  u.children.forEach((c) => {
    const t = d.people[c].twin, last = blocks[blocks.length - 1];
    if (t && last && d.people[last[0]].twin === t) last.push(c); else blocks.push([c]);
  });
  const swap = (arr, i, j) => { if (j >= 0 && j < arr.length) [arr[i], arr[j]] = [arr[j], arr[i]]; };
  const bi = blocks.findIndex((b) => b.includes(id)), b = blocks[bi], i = b.indexOf(id);
  if (b[i + dir]) swap(b, i, i + dir); else swap(blocks, bi, bi + dir);
  u.children = blocks.flat();
}

// Everyone who would go if this person were deleted: the person, plus those left with no link to the proband.
function removalSet(d, id) {
  if (id === d.proband) return [];
  const us = Object.values(d.unions).filter((u) => u.a !== id && u.b !== id);
  const seen = new Set([d.proband]), todo = [d.proband];
  while (todo.length) {
    const x = todo.pop();
    us.forEach((u) => {
      const all = [u.a, u.b, ...u.children].filter((y) => y !== id);
      if (all.includes(x)) all.forEach((y) => { if (!seen.has(y)) { seen.add(y); todo.push(y); } });
    });
    d.arts.forEach((m) => { const y = m.person === x ? m.child : m.child === x ? m.person : null; if (y && y !== id && !seen.has(y)) { seen.add(y); todo.push(y); } });
  }
  return Object.keys(d.people).filter((x) => !seen.has(x));
}
function removePerson(d, id) {
  const gone = new Set(removalSet(d, id));
  gone.forEach((x) => delete d.people[x]);
  Object.values(d.unions).forEach((u) => {
    if (gone.has(u.a) || gone.has(u.b)) delete d.unions[u.id];
    else u.children = u.children.filter((c) => !gone.has(c));
  });
  d.ties = d.ties.filter((x) => !gone.has(x.a) && !gone.has(x.b));
  d.arts = d.arts.filter((x) => !gone.has(x.person) && !gone.has(x.child));
  d.homes.forEach((x) => { x.members = x.members.filter((m) => !gone.has(m)); });
  d.homes = d.homes.filter((x) => x.members.length);
  const twins = {};
  Object.values(d.people).forEach((p) => { if (p.twin) twins[p.twin] = (twins[p.twin] || 0) + 1; });
  Object.values(d.people).forEach((p) => { if (p.twin && twins[p.twin] < 2) { p.twin = ''; p.zyg = ''; } });
  return gone.size;
}

// Genetic parents: none known when adopted in; a donor takes the place of the parent they donated for
function bioParents(d, id) {
  const u = parentsOf(d, id);
  if (d.people[id].adopted === 'in') return [];
  const [f, m] = u ? fatherMother(d, u) : [null, null];
  return [artOf(d, id, 'sperm') || f, artOf(d, id, 'egg') || m].filter(Boolean);
}
// Biological ancestors with the number of steps up (the person is 0). Adopted-in children have no known ones.
function ancestors(d, id) {
  const out = new Map([[id, 0]]), todo = [id];
  while (todo.length) {
    const x = todo.shift();
    bioParents(d, x).forEach((q) => { if (!out.has(q)) { out.set(q, out.get(x) + 1); todo.push(q); } });
  }
  return out;
}
// Closest blood relationship of a couple as [steps, steps], smaller first; null when none is drawn
function kinship(d, a, b) {
  const A = ancestors(d, a), B = ancestors(d, b);
  let best = null;
  A.forEach((n, x) => { if (B.has(x)) { const m = B.get(x); if (!best || n + m < best[0] + best[1]) best = [Math.min(n, m), Math.max(n, m)]; } });
  return best;
}
// Genetic closeness: 0 = not related as drawn, 1 = first degree, 2 = any other blood relative
function bloodDegree(d, a, b) {
  const A = ancestors(d, a), B = ancestors(d, b);
  let best = Infinity, shared = 0, up = 0;
  A.forEach((n, x) => { if (!B.has(x)) return; const s = n + B.get(x); if (s < best) { best = s; shared = 1; up = n; } else if (s === best) shared++; });
  if (best === Infinity) return 0;
  return best === 1 || (best === 2 && up === 1 && shared === 2) ? 1 : 2;
}
const isConsang = (d, u) => u.consang === 'yes' || (u.consang !== 'no' && !!kinship(d, u.a, u.b));

// A family built from head counts (the quick-start form)
function buildFamily(q) {
  const d = newDoc(q.sex);
  const me = d.proband;
  const many = (n, f) => { for (let i = 0; i < n; i++) f(); };
  const u = addParents(d, me);
  if (q.grandparents || q.pUncles || q.pAunts) addParents(d, u.a);
  if (q.grandparents || q.mUncles || q.mAunts) addParents(d, u.b);
  const kids = (un, m, f) => { many(m, () => un.children.push(mkPerson(d, 'M'))); many(f, () => un.children.push(mkPerson(d, 'F'))); };
  kids(u, q.brothers, q.sisters);
  if (parentsOf(d, u.a)) kids(parentsOf(d, u.a), q.pUncles, q.pAunts);
  if (parentsOf(d, u.b)) kids(parentsOf(d, u.b), q.mUncles, q.mAunts);
  many(q.sons, () => addChild(d, me, 'M'));
  many(q.daughters, () => addChild(d, me, 'F'));
  return d;
}

// Read a saved file. Unknown fields are dropped and broken links refused, so a damaged file cannot break the drawing.
function parseDoc(text) {
  const r = JSON.parse(text);
  if (!r || typeof r !== 'object' || !r.people || !r.unions || !Object.prototype.hasOwnProperty.call(r.people, r.proband)) throw new Error('not a pedigree');
  const str = (x) => (x == null ? '' : String(x)).slice(0, 500);
  const pick = (x, list, def) => (list.includes(x) ? x : def);
  const okId = (x) => typeof x === 'string' && /^[put]\d+$/.test(x);
  const d = newDoc();
  d.people = {}; d.proband = r.proband;
  let max = 1;
  const note = (id) => { if (!okId(id)) throw new Error('bad id'); max = Math.max(max, +id.slice(1)); return id; };
  d.conditions = (Array.isArray(r.conditions) ? r.conditions : []).slice(0, MAX_CONDITIONS).map((c) => { const id = str(c.id); const m = /^c(\d+)$/.exec(id); if (!m) throw new Error('bad id'); max = Math.max(max, +m[1]); return { id, name: str(c.name), code: pick(c.code, DX_CODES, '') }; });
  Object.keys(r.people).forEach((id) => {
    note(id);
    const s = r.people[id] || {}, p = blankPerson(id, pick(s.sex, ['M', 'F', 'U'], 'U'));
    ['name', 'age', 'notes', 'eth', 'place', 'reason', 'job'].forEach((k) => { p[k] = str(s[k]); });
    p.status = pick(s.status, STATUSES, 'alive');
    p.gene = pick(s.gene, ['carrier', 'presym'], '');
    p.adopted = pick(s.adopted, ['in', 'out'], '');
    p.zyg = pick(s.zyg, ['mz', 'dz'], '');
    p.birth = pick(s.birth, ['AMAB', 'AFAB', 'UAAB'], '');
    p.childless = pick(s.childless, ['choice', 'infertile'], '');
    p.smoke = pick(s.smoke, ['never', 'ex', 'now'], '');
    p.drink = pick(s.drink, ['no', 'yes', 'harm'], '');
    p.carer = !!s.carer;
    p.nudge = Number.isFinite(s.nudge) ? Math.max(-20000, Math.min(20000, Math.round(s.nudge))) : 0;
    p.consultand = !!s.consultand;
    p.reviewed = !!s.reviewed;
    // older files used * for a study participant: keep that in words, never as reviewed records
    if (s.study) p.notes = [p.notes, 'Study participant'].filter(Boolean).join('; ');
    p.count = Math.min(99, Math.max(1, parseInt(s.count, 10) || 1));
    if (s.twin) p.twin = note(s.twin);
    d.conditions.forEach((c) => { if (s.aff && s.aff[c.id] != null) p.aff[c.id] = str(s.aff[c.id]); else if (s.car && s.car[c.id]) p.car[c.id] = 1; });
    // files from before carriers were recorded per condition
    if (p.gene === 'carrier' && d.conditions.length === 1 && !(d.conditions[0].id in p.aff)) { p.car[d.conditions[0].id] = 1; p.gene = ''; }
    d.people[id] = p;
  });
  const childSeen = new Set();
  Object.keys(r.unions).forEach((id) => {
    note(id);
    const s = r.unions[id], has = (x) => Object.prototype.hasOwnProperty.call(d.people, x);
    if (!has(s.a) || !has(s.b) || s.a === s.b || !Array.isArray(s.children) || !s.children.every(has)) throw new Error('broken link');
    s.children.forEach((c) => { if (childSeen.has(c)) throw new Error('two sets of parents'); childSeen.add(c); });
    d.unions[id] = { id, a: s.a, b: s.b, children: s.children.slice(), status: pick(s.status, UNION_STATUS, s.sep ? 'sep' : ''), consang: pick(s.consang, ['auto', 'yes', 'no'], 'auto'), degree: str(s.degree), childless: pick(s.childless, ['choice', 'infertile'], ''), reason: str(s.reason), year: str(s.year), endYear: str(s.endYear) };
  });
  const known = (x) => Object.prototype.hasOwnProperty.call(d.people, x);
  const extraId = (x, k) => { const m = new RegExp(`^${k}(\\d+)$`).exec(str(x)); if (!m) throw new Error('bad id'); max = Math.max(max, +m[1]); return x; };
  (Array.isArray(r.ties) ? r.ties : []).forEach((s) => {
    if (!s || !known(s.a) || !known(s.b) || s.a === s.b || !TIES.includes(s.type)) throw new Error('broken link');
    d.ties.push({ id: extraId(s.id, 'r'), a: s.a, b: s.b, type: s.type });
  });
  (Array.isArray(r.arts) ? r.arts : []).forEach((s) => {
    if (!s || !known(s.person) || !known(s.child) || s.person === s.child || !ART.includes(s.kind) || artOf(d, s.child, s.kind) || !parentsOf(d, s.child)) throw new Error('broken link');
    d.arts.push({ id: extraId(s.id, 'a'), kind: s.kind, person: s.person, child: s.child });
  });
  (Array.isArray(r.homes) ? r.homes : []).forEach((s) => {
    if (!s || !Array.isArray(s.members) || !s.members.length || !s.members.every(known)) throw new Error('broken link');
    d.homes.push({ id: extraId(s.id, 'h'), name: str(s.name), members: [...new Set(s.members)] });
  });
  // nobody may be their own ancestor
  const state = {};
  const walk = (x) => {
    if (state[x] === 1) throw new Error('loop');
    if (state[x]) return;
    state[x] = 1;
    const u = parentsOf(d, x);
    if (u) { walk(u.a); walk(u.b); }
    d.arts.forEach((y) => { if (y.child === x) walk(y.person); });
    state[x] = 2;
  };
  Object.keys(d.people).forEach(walk);
  Object.keys(d.meta).forEach((k) => { d.meta[k] = str(r.meta && r.meta[k]); });
  d.next = max + 1;
  // people with no link to the proband cannot be drawn
  const lost = removalSet(d, null);
  if (lost.length) throw new Error('unlinked people');
  return d;
}

/* ---------- Relationships ---------- */
const fatherMother = (d, u) => (d.people[u.a].sex === 'F' || d.people[u.b].sex === 'M' ? [u.b, u.a] : [u.a, u.b]);

// Relatives on one parent's side (0 = father's, 1 = mother's); missing parents are drawn first
function addGrandparents(d, id, side) { return addParents(d, fatherMother(d, addParents(d, id))[side]); }
function addUncleAunt(d, id, side, sex) { return addSibling(d, fatherMother(d, addParents(d, id))[side], sex); }
function addHalfSibling(d, id, side, sex) {
  const u = addParents(d, id), par = fatherMother(d, u)[side];
  let other = unionsOf(d, par).filter((x) => x.id !== u.id).slice(-1)[0];
  if (!other) { addPartner(d, par); other = unionsOf(d, par).slice(-1)[0]; }
  return addChild(d, par, sex, other.id);
}

// Family steps from one person to another: up to the nearest shared ancestor, then down. Counts adoptive parents too.
function bloodPath(d, from, to) {
  const up = (id) => {
    const m = new Map([[id, 0]]), todo = [id];
    while (todo.length) { const x = todo.shift(), u = parentsOf(d, x); if (u) [u.a, u.b].forEach((q) => { if (!m.has(q)) { m.set(q, m.get(x) + 1); todo.push(q); } }); }
    return m;
  };
  const A = up(from), B = up(to);
  let best = null, shared = [];
  A.forEach((n, x) => {
    if (!B.has(x)) return;
    const m = B.get(x), s = n + m;
    if (!best || s < best.n + best.m) { best = { n, m }; shared = [x]; } else if (s === best.n + best.m && n === best.n) shared.push(x);
  });
  if (!best) return null;
  const pu = parentsOf(d, from), sides = [];
  if (best.n && pu) fatherMother(d, pu).forEach((p, i) => { const P = up(p); if (shared.some((x) => P.has(x) && P.get(x) === best.n - 1)) sides.push(i); });
  return { ...best, side: sides.length === 1 ? sides[0] : -1, half: best.n > 0 && best.m > 0 && shared.length === 1 };
}

const REL = {
  en: (b, sex, twin) => {
    const s = (m, f, u) => (sex === 'M' ? m : sex === 'F' ? f : u), { n, m } = b;
    const side = b.side < 0 ? '' : ['paternal ', 'maternal '][b.side], half = b.half ? 'half-' : '', great = (k) => 'great-'.repeat(Math.max(0, k));
    if (!n) return m === 1 ? s('son', 'daughter', 'child') : great(m - 2) + s('grandson', 'granddaughter', 'grandchild');
    if (!m) return n === 1 ? s('father', 'mother', 'parent') : side + great(n - 2) + s('grandfather', 'grandmother', 'grandparent');
    if (n === 1 && m === 1) return twin ? s('twin brother', 'twin sister', 'twin') : (b.half ? side : '') + half + s('brother', 'sister', 'sibling');
    if (n === 1) return half + great(m - 2) + s('nephew', 'niece', 'niece/nephew');
    if (m === 1) return side + half + great(n - 2) + s('uncle', 'aunt', 'aunt/uncle');
    const k = Math.min(n, m) - 1, r = Math.abs(n - m);
    return `${side}${half}${['', '1st', '2nd', '3rd'][k] || k + 'th'} cousin${r ? ` ${['', 'once', 'twice'][r] || r + ' times'} removed` : ''}`;
  },
  th: (b, sex, twin) => {
    const s = (m, f, u) => (sex === 'M' ? m : sex === 'F' ? f : u), { n, m } = b;
    const side = b.side < 0 ? '' : ['ฝ่ายพ่อ', 'ฝ่ายแม่'][b.side], half = b.half ? (n === 1 && m === 1 ? ['ต่างแม่', 'ต่างพ่อ'][b.side] || '' : ' (ร่วมบรรพบุรุษคนเดียว)') : '';
    if (!n) return m === 1 ? s('ลูกชาย', 'ลูกสาว', 'ลูก') : m === 2 ? s('หลานชาย', 'หลานสาว', 'หลาน') + ' (ลูกของลูก)' : 'เหลน/ผู้สืบสายรุ่นที่ ' + m;
    if (!m) return n === 1 ? s('พ่อ', 'แม่', 'พ่อ/แม่') : n === 2 && b.side >= 0 ? s(['ปู่', 'ตา'][b.side], ['ย่า', 'ยาย'][b.side], ['ปู่/ย่า', 'ตา/ยาย'][b.side]) : n === 3 ? `ทวด${s('ชาย', 'หญิง', '')}${side}` : `บรรพบุรุษรุ่นที่ ${n} ${side}`.trim();
    if (n === 1 && m === 1) return (twin ? s('แฝดชาย', 'แฝดหญิง', 'แฝด') : s('พี่/น้องชาย', 'พี่/น้องสาว', 'พี่/น้อง')) + half;
    if (n === 1) return (m === 2 ? s('หลานชาย', 'หลานสาว', 'หลาน') + ' (ลูกของพี่น้อง)' : 'ลูกหลานของพี่น้อง') + half;
    if (m === 1) return s('พี่/น้องชาย', 'พี่/น้องสาว', 'พี่/น้อง') + (n === 2 ? ['ของพ่อ', 'ของแม่'][b.side] || 'ของพ่อแม่' : n === 3 ? ['ของปู่/ย่า', 'ของตา/ยาย'][b.side] || 'ของปู่ย่าตายาย' : 'ของบรรพบุรุษ') + half;
    return (n === 2 && m === 2 ? 'ลูกพี่ลูกน้อง' : `ญาติ (${REL.en({ ...b, side: -1, half: false }, sex)}) `) + side + half;
  },
};

const REL_ART = { en: { egg: 'egg donor', sperm: 'sperm donor', gest: 'gestational carrier' }, th: { egg: 'ผู้บริจาคไข่', sperm: 'ผู้บริจาคอสุจิ', gest: 'ผู้ตั้งครรภ์แทน' } };

// How a person is related to the proband, in words; '' for the proband or when no short name fits
function relationTo(d, id, lang) {
  const me = d.proband, p = d.people[id], th = lang === 'th';
  if (id === me) return '';
  const name = (from, to) => { const b = bloodPath(d, from, to); return b && REL[lang](b, d.people[to].sex, d.people[to].twin && d.people[to].twin === d.people[from].twin); };
  const mates = (x) => unionsOf(d, x).map((u) => partnerIn(u, x));
  if (mates(me).includes(id)) { const b = name(me, id); return (th ? 'คู่' : 'partner') + (b ? `, ${b}` : ''); }
  const blood = name(me, id);
  if (blood) return blood;
  const s = (m, f, u) => (p.sex === 'M' ? m : p.sex === 'F' ? f : u);
  // married into the family: name the closest blood relative among the partners
  const via = mates(id).map((q) => [q, bloodPath(d, me, q)]).filter((x) => x[1]).sort((x, y) => x[1].n + x[1].m - y[1].n - y[1].m)[0];
  if (via) {
    const { n, m } = via[1];
    if (n === 1 && m === 0) return th ? s('พ่อเลี้ยง', 'แม่เลี้ยง', 'คู่ของพ่อ/แม่') : s('stepfather', 'stepmother', 'step-parent');
    if (n === 0 && m === 1) return th ? s('ลูกเขย', 'ลูกสะใภ้', 'คู่ของลูก') : s('son-in-law', 'daughter-in-law', "child's partner");
    return th ? `คู่ของ${name(me, via[0])}` : `partner of ${name(me, via[0])}`;
  }
  // donors and gestational carriers, then their own relatives
  for (const x of d.arts) if (x.person === id) { const c = x.child === me ? '' : name(me, x.child) || ''; const w = REL_ART[lang][x.kind]; return th ? w + (c && `ของ${c}`) : w + (c && ` of ${c}`); }
  // the partner's own family
  for (const q of mates(me)) { const r = name(q, id); if (r) return th ? `${r}ของคู่` : `partner's ${r}`; }
  for (const x of d.arts) { const w = name(x.person, id); if (w) return th ? `${w}ของ${REL_ART.th[x.kind]}` : `${REL_ART.en[x.kind]}'s ${w}`; }
  return th ? 'เกี่ยวข้องโดยการสมรส' : 'related by marriage';
}

/* ---------- Layout ---------- */
const SYM = 40, GX = 100, LINE_H = 13;
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];

function generations(d) {
  const gen = { [d.proband]: 0 }, todo = [d.proband], us = Object.values(d.unions);
  while (todo.length) {
    const x = todo.shift();
    const put = (y, g) => { if (gen[y] === undefined) { gen[y] = g; todo.push(y); } };
    us.forEach((u) => {
      if (u.a === x || u.b === x) { put(partnerIn(u, x), gen[x]); u.children.forEach((c) => put(c, gen[x] + 1)); }
      if (u.children.includes(x)) { put(u.a, gen[x] - 1); put(u.b, gen[x] - 1); u.children.forEach((c) => put(c, gen[x])); }
    });
    d.arts.forEach((m) => { if (m.child === x) put(m.person, gen[x] - 1); if (m.person === x) put(m.child, gen[x] + 1); });
  }
  // Partners from different generations: children go below the later one, and partners without drawn parents follow
  for (let i = 0, moved = true; moved && i < 200; i++) {
    moved = false;
    us.forEach((u) => {
      const g = Math.max(gen[u.a], gen[u.b]);
      [u.a, u.b].forEach((p) => { if (gen[p] < g && !parentsOf(d, p) && unionsOf(d, p).length === 1 && !d.arts.some((m) => m.person === p)) { gen[p] = g; moved = true; } });
      u.children.forEach((c) => { if (gen[c] < g + 1) { gen[c] = g + 1; moved = true; } });
    });
    d.arts.forEach((m) => {
      if (gen[m.child] < gen[m.person] + 1) { gen[m.child] = gen[m.person] + 1; moved = true; }
      if (gen[m.person] < gen[m.child] - 1 && !parentsOf(d, m.person) && !unionsOf(d, m.person).length && d.arts.every((n) => n.person !== m.person || gen[n.child] >= gen[m.child])) { gen[m.person] = gen[m.child] - 1; moved = true; }
    });
  }
  // number from the top, without empty generations (a donor can leave a gap)
  const used = [...new Set(Object.values(gen))].sort((a, b) => a - b);
  Object.keys(gen).forEach((k) => { gen[k] = used.indexOf(gen[k]); });
  return gen;
}

// Left-to-right order in each generation: walk down from the oldest couple, keep couples together,
// put a sibling whose partner has a drawn family at that end, then draw the partner's family beside it.
function ordering(d, gen) {
  const rows = [], placed = new Set(), done = new Set(), queue = [];
  const push = (id) => { (rows[gen[id]] = rows[gen[id]] || []).push(id); };
  const climb = (u) => {
    for (;;) {
      const first = d.people[u.a].sex === 'F' && d.people[u.b].sex !== 'F' ? [u.b, u.a] : [u.a, u.b];
      const up = first.map((x) => parentsOf(d, x)).find((x) => x && !done.has(x.id));
      if (!up) return u;
      u = up;
    }
  };
  const cluster = (p) => {
    const row = [p], used = [];
    placed.add(p);
    const grow = (x, side) => {
      const us = unionsOf(d, x).filter((u) => !placed.has(partnerIn(u, x)));
      // partners with their own drawn parents go last, on the right
      us.sort((m, n) => !!parentsOf(d, partnerIn(m, x)) - !!parentsOf(d, partnerIn(n, x)));
      us.forEach((u, i) => {
        const q = partnerIn(u, x);
        if (placed.has(q)) return;
        placed.add(q);
        let left = side < 0;
        if (side === 0) left = us.length > 1 ? i === 0 : !parentsOf(d, q) && d.people[q].sex === 'M' && d.people[x].sex !== 'M';
        if (gen[q] !== gen[x]) { push(q); return; }
        if (left) row.unshift(q); else row.push(q);
        grow(q, left ? -1 : 1);
      });
    };
    grow(p, 0);
    row.forEach((x) => { unionsOf(d, x).forEach((u) => { if (!used.includes(u)) used.push(u); }); });
    row.forEach((x) => { push(x); const pu = parentsOf(d, x); if (pu && !done.has(pu.id)) queue.push(pu); });
    used.sort((m, n) => (row.indexOf(m.a) + row.indexOf(m.b)) - (row.indexOf(n.a) + row.indexOf(n.b)));
    // donors stand beside the couple
    used.forEach((u) => u.children.forEach((c) => d.arts.forEach((m) => { if (m.child === c && !placed.has(m.person)) cluster(m.person); })));
    used.forEach(kids);
  };
  const kids = (u) => {
    if (done.has(u.id)) return;
    done.add(u.id);
    const anchor = (c) => unionsOf(d, c).some((x) => parentsOf(d, partnerIn(x, c)));
    const list = u.children.slice();
    const plain = list.filter((c) => !anchor(c)), anch = list.filter(anchor);
    // a twin moves together with an anchored co-twin
    const tw = new Set(anch.map((c) => d.people[c].twin).filter(Boolean));
    const stay = plain.filter((c) => !tw.has(d.people[c].twin)), go = [];
    anch.forEach((c) => {
      const t = d.people[c].twin;
      if (t) plain.filter((x) => d.people[x].twin === t && !go.includes(x)).forEach((x) => go.push(x));
      go.push(c);
    });
    [...stay, ...go].forEach((c) => { if (!placed.has(c)) cluster(c); });
  };
  const start = (u) => { const t = climb(u); [t.a, t.b].forEach((x) => { if (!placed.has(x)) cluster(x); }); kids(t); };
  const first = parentsOf(d, d.proband) || unionsOf(d, d.proband)[0];
  if (first) start(first); else cluster(d.proband);
  while (queue.length) {
    queue.sort((m, n) => gen[m.a] - gen[n.a]);
    const u = queue.shift();
    if (!done.has(u.id)) { start(u); if (!done.has(u.id)) queue.push(u); }
  }
  Object.keys(d.people).forEach((p) => { if (!placed.has(p)) cluster(p); });
  return rows;
}

// Horizontal positions: families pull towards being centred; order and minimum spacing are never broken.
function positions(d, rows) {
  const x = {}, us = Object.values(d.unions);
  const par = {}; us.forEach((u) => u.children.forEach((c) => { par[c] = u; }));
  const mates = {}; us.forEach((u) => { (mates[u.a] = mates[u.a] || []).push(u); (mates[u.b] = mates[u.b] || []).push(u); });
  const near = (p, q) => (par[p] && par[p] === par[q]) || (mates[p] || []).some((u) => partnerIn(u, p) === q);
  const offs = rows.map((r) => { let o = 0; return r.map((p, i) => { if (i) o += near(r[i - 1], p) ? GX : GX * 1.35; return o; }); });
  rows.forEach((r, g) => r.forEach((p, i) => { x[p] = offs[g][i]; }));
  const mid = (u) => (x[u.a] + x[u.b]) / 2;
  const centre = (u) => { const v = u.children.map((c) => x[c]); return (Math.min(...v) + Math.max(...v)) / 2; };
  const sweep = (g, wUp, wDown) => {
    const r = rows[g];
    const t = r.map((p) => {
      let s = 0, w = 0;
      const pull = (dx, k) => { s += dx * k; w += k; };
      if (par[p]) pull(mid(par[p]) - centre(par[p]), wUp);
      (mates[p] || []).forEach((u) => {
        const q = partnerIn(u, p), gap = x[q] - x[p];
        if (u.children.length) pull(centre(u) - mid(u), wDown);
        pull((gap - Math.sign(gap || 1) * GX) / 2, 2);
      });
      return x[p] + (w ? s / w : 0);
    });
    // pool-adjacent-violators: the closest positions that keep the order and the spacing
    const bl = [];
    t.forEach((v, i) => {
      bl.push({ s: v - offs[g][i], n: 1 });
      while (bl.length > 1 && bl[bl.length - 2].s / bl[bl.length - 2].n > bl[bl.length - 1].s / bl[bl.length - 1].n) { const b = bl.pop(); bl[bl.length - 1].s += b.s; bl[bl.length - 1].n += b.n; }
    });
    let i = 0;
    bl.forEach((b) => { for (let k = 0; k < b.n; k++, i++) x[r[i]] = b.s / b.n + offs[g][i]; });
  };
  const rounds = Object.keys(d.people).length > 150 ? 150 : 400;
  for (let k = 0; k < rounds; k++) {
    for (let g = 0; g < rows.length; g++) sweep(g, 1, 1);
    for (let g = rows.length - 1; g >= 0; g--) sweep(g, 1, 1);
  }
  const min = Math.min(...Object.values(x));
  Object.keys(x).forEach((p) => { x[p] = Math.round(x[p] - min); });
  return x;
}

// The automatic positions only depend on who is related to whom, so they are kept while details are edited
let kept = { key: '' };
function autoPlaces(d) {
  const key = JSON.stringify([d.proband, Object.values(d.people).map((p) => [p.id, p.sex, p.twin]), Object.values(d.unions).map((u) => [u.id, u.a, u.b, u.children]), d.arts]);
  if (kept.key !== key) { const gen = generations(d), rows = ordering(d, gen).map((r) => r || []); kept = { key, gen, rows, x: positions(d, rows) }; }
  return kept;
}
// Someone moved by hand stays where they were put; the others in the row make room
function withNudges(d, rows, x) {
  if (!Object.values(d.people).some((p) => p.nudge)) return { rows, x: { ...x } };
  const out = {};
  const moved = rows.map((r) => {
    if (!r.some((p) => d.people[p].nudge)) { r.forEach((p) => { out[p] = x[p]; }); return r; }
    const want = (p) => x[p] + (d.people[p].nudge || 0), row = r.slice().sort((a, b) => want(a) - want(b) || r.indexOf(a) - r.indexOf(b)), bl = [];
    row.forEach((p, i) => {
      const w = d.people[p].nudge ? 1000 : 1;
      bl.push({ s: (want(p) - i * GX) * w, w, n: 1 });
      while (bl.length > 1 && bl[bl.length - 2].s / bl[bl.length - 2].w > bl[bl.length - 1].s / bl[bl.length - 1].w) { const b = bl.pop(), a = bl[bl.length - 1]; a.s += b.s; a.w += b.w; a.n += b.n; }
    });
    let i = 0;
    bl.forEach((b) => { const at = Math.round(b.s / b.w); for (let k = 0; k < b.n; k++, i++) out[row[i]] = at + i * GX; });
    return row;
  });
  return { rows: moved, x: out };
}

// Partner and sibling lines for a set of positions (also used for every frame of a movement)
function buildCouples(d, pos, geo) {
  return Object.values(d.unions).map((u) => {
    const [l, r] = pos[u.a].x <= pos[u.b].x ? [pos[u.a], pos[u.b]] : [pos[u.b], pos[u.a]], g = geo[u.id];
    const liftY = g.lift == null ? null : l.y - g.lift, dx = (l.x + r.x) / 2 + g.dx;
    const c = { id: u.id, u, l, r, liftY, dx, from: liftY != null ? liftY : (l.y + r.y) / 2, consang: isConsang(d, u), kin: kinship(d, u.a, u.b), kids: null, o: Math.min(...[l, r].map((q) => (q.o === undefined ? 1 : q.o))) };
    const kids = barKids(d, u);
    if (kids.length) {
      const groups = [];
      kids.forEach((k) => {
        const t = d.people[k].twin, z = t && groups.find((q) => q.twin === t);
        if (z) z.ids.push(k); else groups.push({ twin: t, ids: [k], zyg: d.people[k].zyg });
      });
      groups.forEach((q) => { q.x = q.ids.reduce((s, k) => s + pos[k].x, 0) / q.ids.length; });
      const ends = [dx, ...groups.map((q) => q.x)];
      c.kids = { barY: pos[kids[0]].y + g.bar, groups, lo: Math.min(...ends), hi: Math.max(...ends) };
    }
    return c;
  });
}

// Lines from donors and gestational carriers (and from the mother when donor sperm was used) to the child:
// down beside the person, along above the children, then to the child
const artList = (d) => d.arts.flatMap((m) => [m, ...(m.kind === 'sperm' && viaMother(d, m.child) ? [{ id: 'm' + m.child, kind: 'mother', person: fatherMother(d, parentsOf(d, m.child))[1], child: m.child }] : [])]);
function buildArts(d, pos, geo) {
  return artList(d).map((m) => {
    const a = pos[m.person], c = pos[m.child], r = SYM / 2;
    const taken = (s) => unionsOf(d, m.person).some((u) => { const q = pos[partnerIn(u, m.person)]; return Math.abs(q.y - a.y) < 1 && (q.x - a.x) * s > 0 && Math.abs(q.x - a.x) < GX * 1.5; });
    let s = c.x >= a.x ? 1 : -1;
    if (taken(s) && !taken(-s)) s = -s;
    const x = a.x + s * 44, y = c.y + geo[m.id].run, e = x > c.x + 1 ? 13 : x < c.x - 1 ? -13 : 0;
    return { ...m, pts: [[a.x + s * (r - 1), a.y], [x, a.y], [x, y], [c.x + e, y], [c.x, c.y - (TRIANGLE[d.people[m.child].status] ? r * 0.7 : r) + 1]], o: Math.min(a.o === undefined ? 1 : a.o, c.o === undefined ? 1 : c.o) };
  });
}

// grab = {id, dx} while someone is being dragged: only they move, the others make room when they are let go.
// labels: {id: [lines]}; returns positions, numbers and line routes ready to draw
function layout(d, labels, grab) {
  const auto = autoPlaces(d), gen = auto.gen, { rows, x } = withNudges(d, auto.rows, auto.x);
  if (grab) x[grab.id] += grab.dx;
  const us = Object.values(d.unions);
  const col = {}; rows.forEach((r) => r.forEach((p, i) => { col[p] = i; }));

  // a partner line that would run through other people is lifted above them
  const lifted = {}, liftLane = {}, bars = {};
  const laneFor = (list, lo, hi) => { let n = 0; while (list.some((b) => b.n === n && b.lo < hi + 6 && lo < b.hi + 6)) n++; list.push({ n, lo, hi }); return n; };
  const liftRows = {};
  us.forEach((u) => {
    const same = gen[u.a] === gen[u.b];
    if (same && Math.abs(col[u.a] - col[u.b]) > 1) {
      lifted[u.id] = true;
      const g = gen[u.a];
      liftLane[u.id] = laneFor(liftRows[g] = liftRows[g] || [], Math.min(x[u.a], x[u.b]), Math.max(x[u.a], x[u.b]));
    }
  });
  const dropX = (u) => {
    const l = x[u.a] < x[u.b] ? u.a : u.b;
    return Math.round(lifted[u.id] ? x[l] + GX / 2 : (x[u.a] + x[u.b]) / 2);
  };
  // each sibship bar in a row gets its own height when it would touch another one
  const barRows = {};
  us.filter((u) => barKids(d, u).length).forEach((u) => {
    const byGen = {}, list = barKids(d, u);
    list.forEach((c) => { (byGen[gen[c]] = byGen[gen[c]] || []).push(c); });
    const g = Math.min(...Object.keys(byGen).map(Number));
    const v = [...list.map((c) => x[c]), dropX(u)];
    bars[u.id] = { g, lo: Math.min(...v), hi: Math.max(...v) };
    bars[u.id].lane = laneFor(barRows[g] = barRows[g] || [], bars[u.id].lo, bars[u.id].hi);
  });
  const lanes = (m, g) => Math.max(0, ...(m[g] || []).map((b) => b.n + 1));

  const arts = artList(d), artRows = {}, artLane = {};
  arts.forEach((m) => { const g = gen[m.child]; artLane[m.id] = (artRows[g] = (artRows[g] || 0) + 1) - 1; });
  const artRoom = (g) => (artRows[g] ? 8 + artRows[g] * 8 : 0);

  const y = [];
  rows.forEach((r, g) => {
    if (!g) { y[0] = lanes(liftRows, 0) * 10; return; }
    const text = Math.max(0, ...rows[g - 1].map((p) => (labels[p] || []).length));
    y[g] = y[g - 1] + SYM + 24 + text * LINE_H + 40 + Math.max(0, lanes(barRows, g) - 1) * 10 + lanes(liftRows, g) * 10 + artRoom(g);
  });
  const topOf = (g) => y[g] - SYM / 2 - 28 - lanes(liftRows, g) * 10;

  const pos = {};
  rows.forEach((r, g) => {
    let n = 1;
    r.forEach((p) => { const c = d.people[p].count; pos[p] = { x: x[p], y: y[g], gen: g, num: c > 1 ? `${n}-${n + c - 1}` : String(n) }; n += c; });
  });

  // what each couple's lines need beyond the positions of the people
  const geo = {};
  us.forEach((u) => {
    const [l, r] = x[u.a] <= x[u.b] ? [pos[u.a], pos[u.b]] : [pos[u.b], pos[u.a]];
    geo[u.id] = {
      dx: dropX(u) - (l.x + r.x) / 2,
      lift: lifted[u.id] ? SYM / 2 + 12 + liftLane[u.id] * 10 : null,
      bar: bars[u.id] ? topOf(bars[u.id].g) - bars[u.id].lane * 10 - pos[barKids(d, u)[0]].y : null,
    };
  });
  arts.forEach((m) => { const g = gen[m.child]; geo[m.id] = { run: topOf(g) - Math.max(0, lanes(barRows, g) - 1) * 10 - 8 - artLane[m.id] * 8 - pos[m.child].y }; });
  const couples = buildCouples(d, pos, geo);
  const maxX = Math.max(...Object.values(x)), minX = Math.min(...Object.values(x));
  const lastText = Math.max(0, ...rows[rows.length - 1].map((p) => (labels[p] || []).length));
  const homes = d.homes.map((m, i) => ({ ...m, n: i, ...homeOutline(pos, labels, m.members, i) }));
  const ties = tieRoutes(d, pos, labels);
  const box = { x: minX - GX / 2 - 34, y: y[0] - SYM / 2 - 34 - lanes(liftRows, 0) * 10, w: maxX - minX + GX + 40, h: y[y.length - 1] - y[0] + SYM + 52 + 14 + lastText * LINE_H + lanes(liftRows, 0) * 10 };
  // make room for outlines and curves that reach past the symbols
  const far = [...homes.flatMap((m) => m.loops.flat().map(([a, b]) => [a, b - 14])), ...ties.flatMap((m) => m.pts)];
  far.forEach(([a, b]) => {
    const l = a - 8, t = b - 8;
    if (l < box.x + 34) { box.w += box.x + 34 - l; box.x = l - 34; } // keeps the generation numbers clear
    if (t < box.y) { box.h += box.y - t; box.y = t; }
    box.w = Math.max(box.w, a + 8 - box.x); box.h = Math.max(box.h, b + 28 - box.y);
  });
  const sig = JSON.stringify([pos, geo, d.ties, d.homes.map((m) => [m.id, m.members, m.name])]);
  return { pos, rows, y, geo, couples, arts: buildArts(d, pos, geo), homes, ties, box, sig, auto: auto.x };
}
/* ---------- Genogram: relationship lines and households ---------- */
const CELL = 8; // grid size of the household outlines
const TIES = ['close', 'fused', 'distant', 'conflict', 'closeConflict', 'cutoff', 'abuse'];
const UNION_STATUS = ['', 'cohab', 'sep', 'div'];

// One relationship line per pair: setting another type replaces it. Direction (a to b) only matters for abuse.
function setTie(d, a, b, type) {
  if (a === b || !d.people[a] || !d.people[b]) return false;
  d.ties = d.ties.filter((x) => !(x.a === a && x.b === b) && !(x.a === b && x.b === a));
  if (type) d.ties.push({ id: 'r' + d.next++, a, b, type });
  return true;
}
function saveHome(d, id, name, members) {
  const list = members.filter((m) => d.people[m]), at = d.homes.findIndex((x) => x.id === id);
  if (!list.length) { if (at >= 0) d.homes.splice(at, 1); return; }
  const v = { id: at >= 0 ? id : 'h' + d.next++, name, members: list };
  if (at >= 0) d.homes[at] = v; else d.homes.push(v);
}

// The space a person takes up: symbol plus the text under it
const personBox = (q, lines, w) => ({ x0: q.x - w, x1: q.x + w, y0: q.y - 29, y1: q.y + SYM / 2 + 21 + lines * LINE_H });
const boxDist = (b, x, y) => {
  const dx = Math.max(b.x0 - x, x - b.x1), dy = Math.max(b.y0 - y, y - b.y1);
  return dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy);
};
const boxesMeet = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

// Closed lines where a grid of signed distances crosses zero
function traceField({ f, nx, ny, X0, Y0 }) {
  const at = (c) => [X0 + (c % nx) * CELL, Y0 + Math.floor(c / nx) * CELL];
  const next = new Map(), pt = new Map();
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = [j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i], s = c.map((k) => f[k] < 0);
    if (s[0] === s[1] && s[1] === s[2] && s[2] === s[3]) continue;
    // edges are named by their upper-left grid point: even = horizontal, odd = vertical
    const edge = [c[0] * 2, c[1] * 2 + 1, c[3] * 2, c[0] * 2 + 1];
    for (let k = 0; k < 4; k++) {
      if (!s[k] || s[(k + 1) % 4]) continue; // leaves the inside here
      let e = (k + 3) % 4;
      while (s[e]) e = (e + 3) % 4;          // where this inside run began
      next.set(edge[k], edge[e]);
      const a = c[k], b = c[(k + 1) % 4], t = f[a] / (f[a] - f[b]), A = at(a), B = at(b);
      pt.set(edge[k], [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]);
    }
  }
  const loops = [], seen = new Set();
  next.forEach((_, start) => {
    if (seen.has(start)) return;
    const loop = [];
    for (let e = start; e !== undefined && !seen.has(e); e = next.get(e)) { seen.add(e); loop.push(pt.get(e)); }
    if (loop.length > 3) loops.push(loop);
  });
  return loops;
}

// Outline around the members of one household. People who live elsewhere always stay outside it:
// members far apart are joined by a corridor that goes around them. Returns the distance grid and its outline.
function homeOutline(pos, labels, members, nth = 0) {
  const G = CELL, R = 5 + (nth % 3) * 4, TUBE = 8, OUT = 4;
  const len = (p) => (labels[p] || []).length, ids = Object.keys(pos), inside = new Set(members);
  const mem = members.map((p) => personBox(pos[p], len(p), 42));
  const non = ids.filter((p) => !inside.has(p)).map((p) => personBox(pos[p], len(p), 30));
  const xs = ids.map((p) => pos[p].x), ys = ids.map((p) => pos[p].y);
  const X0 = Math.min(...xs) - 88, Y0 = Math.min(...ys) - 80, X1 = Math.max(...xs) + 88, Y1 = Math.max(...ids.map((p) => personBox(pos[p], len(p), 0).y1)) + 48;
  const nx = Math.ceil((X1 - X0) / G) + 1, ny = Math.ceil((Y1 - Y0) / G) + 1;
  // members with nobody else between them share one plain box
  const parts = mem.slice(), group = mem.map((_, i) => i);
  const find = (i) => { while (group[i] !== i) i = group[i]; return i; };
  for (let i = 0; i < mem.length; i++) for (let j = 0; j < i; j++) {
    const a = mem[i], b = mem[j], u = { x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1) };
    if (!non.some((n) => boxesMeet(n, u))) { parts.push(u); group[find(i)] = find(j); }
  }
  // corridors between the groups that are left
  const cell = (x, y) => Math.round((y - Y0) / G) * nx + Math.round((x - X0) / G);
  const at = (c) => [X0 + (c % nx) * G, Y0 + Math.floor(c / nx) * G];
  const tube = [];
  const groups = [...new Set(mem.map((_, i) => find(i)))];
  if (groups.length > 1) {
    const free = new Uint8Array(nx * ny);
    for (let c = 0; c < nx * ny; c++) { const [x, y] = at(c); free[c] = non.every((n) => boxDist(n, x, y) >= OUT + TUBE) ? 1 : 0; }
    const cells = (g) => mem.map((b, i) => (find(i) === g ? cell((b.x0 + b.x1) / 2, b.y0 + 29) : -1)).filter((c) => c >= 0);
    let joined = cells(groups[0]);
    const todo = new Set(groups.slice(1)), goal = new Map();
    todo.forEach((g) => cells(g).forEach((c) => goal.set(c, g)));
    while (todo.size) {
      const prev = new Int32Array(nx * ny).fill(-2), q = joined.slice();
      q.forEach((c) => { prev[c] = -1; });
      let hit = -1;
      for (let h = 0; h < q.length && hit < 0; h++) {
        const c = q[h], cx = c % nx, cy = Math.floor(c / nx);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const ex = cx + dx, ey = cy + dy, e = ey * nx + ex;
          if (ex < 1 || ey < 1 || ex >= nx - 1 || ey >= ny - 1 || prev[e] !== -2 || !free[e]) continue;
          prev[e] = c; q.push(e);
          if (goal.has(e) && todo.has(goal.get(e))) { hit = e; break; }
        }
      }
      if (hit < 0) break;
      for (let c = hit; c >= 0; c = prev[c]) { tube.push([...at(c), ...at(prev[c] >= 0 ? prev[c] : c)]); joined.push(c); }
      joined = joined.concat(cells(goal.get(hit)));
      todo.delete(goal.get(hit));
    }
  }
  // signed distance to the outline on the grid
  const f = new Float64Array(nx * ny);
  for (let c = 0; c < nx * ny; c++) {
    const [x, y] = at(c);
    let v = Infinity;
    for (const b of parts) v = Math.min(v, boxDist(b, x, y) - R);
    for (const [ax, ay, bx, by] of tube) {
      if (Math.abs(ax - x) > 40 || Math.abs(ay - y) > 40) continue;
      const ux = bx - ax, uy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1)));
      v = Math.min(v, Math.hypot(ax + ux * t - x, ay + uy * t - y) - TUBE);
    }
    for (const b of non) v = Math.max(v, OUT - boxDist(b, x, y));
    f[c] = v || 1e-9;
  }
  const h = { f, nx, ny, X0, Y0 };
  h.loops = traceField(h);
  const all = h.loops.flat(), top = Math.min(...all.map((p) => p[1]));
  return { ...h, o: 1, at: all.length ? [Math.min(...all.filter((p) => p[1] < top + 2).map((p) => p[0])) + 2, top - 5] : [0, 0] };
}
const inLoops = (loops, x, y) => {
  let odd = false;
  loops.forEach((l) => l.forEach(([ax, ay], i) => { const [bx, by] = l[(i + 1) % l.length]; if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd; }));
  return odd;
};

// Relationship lines: a gentle curve from person to person, bent as needed to miss everyone else.
// Returns points 2 px apart, from the edge of one symbol to the edge of the other.
function tieRoutes(d, pos, labels) {
  const mids = [];
  return d.ties.map((tie) => {
    const a = pos[tie.a], b = pos[tie.b], L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    let nx = (b.y - a.y) / L, ny = -(b.x - a.x) / L;
    if (ny > 0) { nx = -nx; ny = -ny; } // positive bend = upwards
    const partners = unionsOf(d, tie.a).some((u) => partnerIn(u, tie.a) === tie.b);
    const others = Object.keys(pos).filter((p) => p !== tie.a && p !== tie.b);
    let best = null;
    // stop before the text under a symbol, so that an arrowhead is never hidden by it; if there is no room, ignore the text
    const under = [tie.a, tie.b].map((p) => { const k = (labels[p] || []).length; return { x: pos[p].x, w: k ? 42 : 18, y: pos[p].y + SYM / 2 + 24 + k * LINE_H }; });
    const reach = (clear) => [0, 18, -18, 34, -34, 55, -55, 80, -80, 115, -115, 160, -160].forEach((bow) => {
      const cx = (a.x + b.x) / 2 + nx * bow * 2, cy = (a.y + b.y) / 2 + ny * bow * 2;
      const pts = [];
      for (let i = 0; i <= 60; i++) {
        const t = i / 60, u = 1 - t, x = u * u * a.x + 2 * u * t * cx + t * t * b.x, y = u * u * a.y + 2 * u * t * cy + t * t * b.y;
        if ([a, b].some((q) => Math.abs(x - q.x) < 24 && Math.abs(y - q.y) < 24)) continue;
        if (clear && under.some((q, i) => Math.abs(x - q.x) < q.w && y > [a, b][i].y && y < q.y)) continue;
        pts.push([x, y]);
      }
      if (pts.length < 4 || (clear && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 30)) return;
      let cost = Math.abs(bow) * 0.2 + (bow < 0 ? 3 : 0);
      if (partners && a.y === b.y && Math.abs(bow) < 30) cost += 1000; // the partner line is already there
      others.forEach((p) => { const q = pos[p], bx = personBox(q, (labels[p] || []).length, 40); pts.forEach(([x, y]) => { if (Math.abs(x - q.x) < 27 && Math.abs(y - q.y) < 27) cost += 40; else if (boxDist(bx, x, y) < 0) cost += 2; }); });
      const m = pts[pts.length >> 1];
      mids.forEach((o) => { if (Math.hypot(o[0] - m[0], o[1] - m[1]) < 14) cost += 60; });
      if (!best || cost < best.cost) best = { cost, pts, m };
    });
    reach(true);
    if (!best) reach(false);
    if (!best) return { ...tie, pts: [] };
    mids.push(best.m);
    const out = [best.pts[0]];
    let left = 2;
    for (let i = 1; i < best.pts.length; i++) {
      let [px, py] = best.pts[i - 1];
      const [qx, qy] = best.pts[i];
      let s = Math.hypot(qx - px, qy - py);
      while (s >= left) { px += ((qx - px) * left) / s; py += ((qy - py) * left) / s; s -= left; out.push([px, py]); left = 2; }
      left -= s;
    }
    return { ...tie, pts: out };
  });
}

/* ---------- Motion: in-between drawings ---------- */
const lerp = (a, b, p) => a + (b - a) * p;
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

// Read an outline field on another grid (the grid moves when the family grows)
const regrid = (h, g) => {
  if (h.nx === g.nx && h.ny === g.ny && h.X0 === g.X0 && h.Y0 === g.Y0) return h.f;
  const out = new Float64Array(g.nx * g.ny);
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
    const x = (g.X0 + i * CELL - h.X0) / CELL, y = (g.Y0 + j * CELL - h.Y0) / CELL;
    const cx = Math.max(0, Math.min(h.nx - 1.001, x)), cy = Math.max(0, Math.min(h.ny - 1.001, y)), a = Math.floor(cx), b = Math.floor(cy), u = cx - a, v = cy - b, k = b * h.nx + a;
    out[j * g.nx + i] = lerp(lerp(h.f[k], h.f[k + 1], u), lerp(h.f[k + h.nx], h.f[k + h.nx + 1], u), v) + Math.hypot(x - cx, y - cy) * CELL;
  }
  return out;
};
const pointField = (g, q) => { const f = new Float64Array(g.nx * g.ny); for (let c = 0; c < f.length; c++) f[c] = Math.hypot(g.X0 + (c % g.nx) * CELL - q.x, g.Y0 + Math.floor(c / g.nx) * CELL - q.y); return f; };

// A household outline on its way from one shape to another. It spreads from the old shape into the new
// one at an even pace, and draws back from the parts that are no longer in it.
function mixHome(a, b, p, pos) {
  if (p >= 1) return b;
  const g = b || a, seed = pos[g.members[0]] || { x: g.X0 + (g.nx * CELL) / 2, y: g.Y0 + (g.ny * CELL) / 2 };
  const f0 = a ? regrid(a, g) : pointField(g, seed), f1 = b ? b.f : pointField(g, seed), n = f0.length;
  let grow = 0, shrink = 0;
  for (let c = 0; c < n; c++) { if (b && f1[c] < 0 && f0[c] > grow) grow = f0[c]; if (a && f0[c] < 0 && f1[c] > shrink) shrink = f1[c]; }
  const f = new Float64Array(n), out = grow * p, back = shrink * (1 - p);
  for (let c = 0; c < n; c++) f[c] = Math.min(b ? Math.max(f1[c], f0[c] - out) : 1e3, a ? Math.max(f0[c], f1[c] - back) : 1e3) || 1e-9;
  const at = a && b ? [lerp(a.at[0], b.at[0], p), lerp(a.at[1], b.at[1], p)] : g.at;
  return { ...g, f, at, o: a && b ? lerp(a.o, b.o, p) : b ? p : a.o * (1 - p), gone: !b, loops: traceField({ ...g, f }) };
}

// The drawing p (0 to 1) of the way from one layout to the next. d is the new pedigree.
function mixLayout(d, a, b, p) {
  if (p >= 1) return b;
  const q = easeInOut(Math.min(1, p * 2)), pos = {};
  const mean = (ids) => { const v = ids.map((x) => a.pos[x]).filter(Boolean); return v.length ? { x: v.reduce((s, z) => s + z.x, 0) / v.length, y: v.reduce((s, z) => s + z.y, 0) / v.length } : null; };
  // someone new comes out of the relatives they were added to
  const origin = (id) => { const u = parentsOf(d, id); return (u && (mean([u.a, u.b]) || mean(u.children))) || unionsOf(d, id).map((x) => mean([partnerIn(x, id)]) || mean(x.children)).find(Boolean) || mean(d.arts.filter((m) => m.person === id).map((m) => m.child)) || b.pos[id]; };
  Object.keys(b.pos).forEach((id) => {
    const t = b.pos[id], s = a.pos[id] || { ...origin(id), o: 0 }, o = s.o === undefined ? 1 : s.o;
    pos[id] = { ...t, x: lerp(s.x, t.x, q), y: lerp(s.y, t.y, q), o: lerp(o, 1, q) };
  });
  const geo = {};
  Object.keys(b.geo).forEach((id) => {
    const t = b.geo[id], s = a.geo[id] || t;
    geo[id] = {}; ['dx', 'lift', 'bar', 'run'].forEach((k) => { geo[id][k] = t[k] == null || s[k] == null ? t[k] : lerp(s[k], t[k], q); });
  });
  const ties = b.ties.map((t) => {
    const s = a.ties.find((x) => x.id === t.id || (x.a === t.a && x.b === t.b) || (x.a === t.b && x.b === t.a)), n = t.pts.length;
    if (!s || !s.pts.length || n < 3) return { ...t, pts: t.pts.slice(0, Math.max(3, Math.ceil(n * q))) }; // a new line draws itself
    const from = s.a === t.a ? s.pts : s.pts.slice().reverse();
    return { ...t, pts: t.pts.map(([x, y], i) => { const k = (i * (from.length - 1)) / (n - 1), h = Math.min(from.length - 2, Math.floor(k)), z = from[h] || from[0], w = from[h + 1] || z; return [lerp(lerp(z[0], w[0], k - h), x, q), lerp(lerp(z[1], w[1], k - h), y, q)]; }) };
  });
  const e = (1 - Math.cos(Math.PI * p)) / 2, homes = b.homes.map((h) => mixHome(a.homes.find((x) => x.id === h.id), h, e, b.pos));
  a.homes.forEach((h) => { if (!b.homes.some((x) => x.id === h.id)) homes.push(mixHome(h, null, e, b.pos)); });
  return { ...b, pos, geo, ties, homes, y: b.rows.map((r) => pos[r[0]].y), couples: buildCouples(d, pos, geo), arts: buildArts(d, pos, geo) };
}

/* ---------- A version to share ---------- */
const range = (text) => {
  const s = String(text || '').trim().toLowerCase(), num = /^([<>])?\s*(\d{1,3}(?:\.\d+)?)\s*(s|y|yr|yrs|year|years|yo|ปี|m|mo|mos|month|months|เดือน|w|wk|wks|week|weeks|สัปดาห์|d|day|days|วัน)?$/.exec(s);
  if (!num) return null;
  const v = +num[2] / (/^(m|เ)/.test(num[3] || '') ? 12 : /^(w|ส)/.test(num[3] || '') ? 52 : /^(d|ว)/.test(num[3] || '') ? 365 : 1);
  return num[1] === '<' ? [0, v - 0.01] : num[1] === '>' ? [v, 200] : num[3] === 's' ? [v, v + 9.99] : [v, v];
};
// Leaves out what could identify or harm someone. Not full anonymisation: the family itself can still be recognised.
function shareDoc(d) {
  const s = cloneDoc(d), cap = (a) => { const n = range(a); return n && n[1] >= 90 ? '90+' : a; };
  Object.values(s.people).forEach((p) => {
    Object.assign(p, { name: '', notes: '', eth: '', place: '', job: '', reason: '', birth: '', smoke: '', drink: '', carer: false, age: p.status === 'alive' || p.status === 'dead' ? cap(p.age) : p.age });
    Object.keys(p.aff).forEach((c) => { p.aff[c] = cap(p.aff[c]); });
  });
  Object.values(s.unions).forEach((u) => { u.reason = ''; u.year = ''; u.endYear = ''; });
  s.ties = []; s.homes = [];
  Object.keys(s.meta).forEach((k) => { s.meta[k] = ''; });
  return s;
}

/* ---------- Family-history criteria ----------
   fhs    FHS-7, Ashton-Prolla 2009, doi 10.1186/1471-2407-9-283: one positive answer is enough. Question 2 (cancer in both breasts) is not recorded here.
   lynch  Amsterdam II, Vasen 1999, doi 10.1016/s0016-5085(99)70510-x
   heart  premature cardiovascular disease in a first-degree relative, AHA/ACC 2018, doi 10.1161/CIR.0000000000000625 */
function familyCriteria(d) {
  const me = d.proband, all = Object.keys(d.people), P = d.people;
  const ids = (codes) => d.conditions.filter((c) => codes.includes(c.code)).map((c) => c.id);
  const has = (x, ...codes) => ids(codes).some((c) => c in P[x].aff);
  // diagnosed before an age: true, false, or null when the record does not say
  const before = (x, lim, ...codes) => {
    const v = ids(codes).filter((c) => c in P[x].aff).map((c) => {
      const a = range(P[x].aff[c]), now = P[x].status === 'alive' || P[x].status === 'dead' ? range(P[x].age) : null;
      return a && a[1] < lim ? true : a && a[0] >= lim ? false : !a && now && now[1] < lim ? true : null;
    });
    return v.includes(true) ? true : v.includes(null) ? null : false;
  };
  const deg = {}; all.forEach((x) => { deg[x] = x === me ? 0 : bloodDegree(d, me, x); });
  const kin = all.filter((x) => deg[x]), sum = (l) => l.reduce((n, x) => n + P[x].count, 0);
  const hits = [], ask = new Set(), hit = (rule, q, who) => { if (who.length) hits.push({ rule, q, who }); };

  hit('fhs', 1, kin.filter((x) => deg[x] === 1 && has(x, 'breast', 'ovary')));
  hit('fhs', 3, kin.filter((x) => sexOf(P[x]) === 'M' && has(x, 'breast')));
  hit('fhs', 4, kin.filter((x) => sexOf(P[x]) === 'F' && has(x, 'breast') && has(x, 'ovary')));
  const young = kin.filter((x) => sexOf(P[x]) === 'F' && has(x, 'breast'));
  hit('fhs', 5, young.filter((x) => before(x, 50, 'breast')));
  if (!young.some((x) => before(x, 50, 'breast'))) young.forEach((x) => { if (before(x, 50, 'breast') === null) ask.add(x); });
  const bo = kin.filter((x) => has(x, 'breast', 'ovary')), bb = kin.filter((x) => has(x, 'breast', 'bowel'));
  hit('fhs', 6, sum(bo) > 1 ? bo : []);
  hit('fhs', 7, sum(bb) > 1 ? bb : []);

  const L = ['bowel', 'endo', 'lynchx'], sick = all.filter((x) => (x === me || deg[x]) && has(x, ...L));
  let best = null;
  sick.forEach((x) => {
    const near = sick.filter((y) => y !== x && bloodDegree(d, x, y) === 1), set = [x, ...near];
    if (near.length < 2 || !near.some((y) => bioParents(d, x).includes(y) || bioParents(d, y).includes(x))) return;
    const ages = set.map((y) => before(y, 50, ...L));
    if (ages.includes(true)) { if (!best || set.length > best.length) best = set; } else set.forEach((y, i) => { if (ages[i] === null) ask.add(y); });
  });
  if (best) hit('lynch', 0, best);

  const hearts = kin.filter((x) => deg[x] === 1 && has(x, 'chd')), lim = { M: 55, F: 65 };
  hit('heart', 0, hearts.filter((x) => (sexOf(P[x]) === 'U' ? before(x, 55, 'chd') : before(x, lim[sexOf(P[x])], 'chd'))));
  hearts.forEach((x) => { if (before(x, lim[sexOf(P[x])] || 65, 'chd') === null) ask.add(x); });
  return { hits, ask: [...ask] };
}

// A made-up family that shows most of what the tool can draw
function buildExample() {
  const d = buildFamily({ sex: 'F', brothers: 1, sisters: 1, sons: 1, daughters: 1, grandparents: true, pUncles: 1, pAunts: 0, mUncles: 0, mAunts: 1 }), P = d.people;
  const dx = (code) => { const c = { id: 'c' + d.next++, name: '', code }; d.conditions.push(c); return c.id; };
  const breast = dx('breast'), ovary = dx('ovary'), dm = dx('dm');
  const u = parentsOf(d, 'p1'), [f, m] = fatherMother(d, u), [mf, mm] = fatherMother(d, parentsOf(d, m)), [ff, fm] = fatherMother(d, parentsOf(d, f)), aunt = parentsOf(d, m).children.find((x) => x !== m), un = unionsOf(d, 'p1')[0], h = partnerIn(un, 'p1');
  Object.assign(P.p1, { age: '38', aff: { [breast]: '36' } });
  Object.assign(P[m], { age: '61', status: 'dead', aff: { [breast]: '48' } });
  Object.assign(P[aunt], { age: '58', aff: { [ovary]: '55' } });
  Object.assign(P[mm], { age: '66', status: 'dead', aff: { [ovary]: '64' } });
  Object.assign(P[mf], { age: '80', status: 'dead' });
  Object.assign(P[f], { age: '65', aff: { [dm]: '50' }, smoke: 'ex' });
  Object.assign(P[ff], { age: '72', status: 'dead', aff: { [dm]: '55' } });
  P[fm].age = '88'; P[h].age = '40'; P[h].carer = true;
  u.children.filter((x) => x !== 'p1').forEach((x, i) => { P[x].age = ['41', '34'][i]; });
  un.children.forEach((x, i) => { P[x].age = ['10', '7'][i]; });
  un.year = '2014';
  setTie(d, 'p1', u.children[2], 'close'); setTie(d, f, m, 'conflict');
  saveHome(d, null, '', ['p1', h, ...un.children]);
  return d;
}

const placeName = (lay, id) => (lay.pos[id] ? `${ROMAN[lay.pos[id].gen] || lay.pos[id].gen + 1}-${lay.pos[id].num}` : '');

// Wrap label text to the space under a symbol. Thai has no spaces, so break at word boundaries from the browser.
function wrapText(text, width = 15) {
  const size = (s) => s.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\u0300-\u036f]/g, '').length;
  let words;
  try { words = [...new Intl.Segmenter('th', { granularity: 'word' }).segment(text)].map((s) => s.segment); } catch (e) { words = text.split(/(\s+)/); }
  // a no-break space keeps a number and its unit together
  words = words.reduce((l, w) => { if (l.length && (w === '\u00A0' || w === ',' || l[l.length - 1].endsWith('\u00A0'))) l[l.length - 1] += w; else l.push(w); return l; }, []);
  const lines = [];
  let cur = '';
  words.forEach((w) => {
    if (size(cur) + size(w.trimEnd()) > width && cur.trim()) { lines.push(cur.trim()); cur = ''; }
    while (size(w) > width) { lines.push(w.slice(0, width)); w = w.slice(width); }
    cur += w;
  });
  if (cur.trim()) lines.push(cur.trim());
  return lines.map((l) => l.replace(/\u00A0/g, ' '));
}
