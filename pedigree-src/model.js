// Pedigree data model and automatic layout. No DOM and no React here: tests call these functions directly.
//
// doc = { v, proband, next, people: {id: person}, unions: {id: union}, conditions: [{id, name}], meta,
//         ties: [{id, a, b, type}], homes: [{id, name, members: [ids]}] }
// union = { id, a, b, children: [ids in birth order], status: ''|'cohab'|'sep'|'div', consang: 'auto'|'yes'|'no', childless: ''|'choice'|'infertile',
//   degree: relationship text when the common ancestor is not drawn }

const STATUSES = ['alive', 'dead', 'preg', 'sb', 'sab', 'top', 'ect'];
const TRIANGLE = { sab: 1, top: 1, ect: 1 };
const MAX_CONDITIONS = 4;

const blankPerson = (id, sex) => ({
  id, sex, name: '', age: '', status: 'alive', aff: {}, gene: '', adopted: '', consultand: false,
  count: 1, twin: '', zyg: '', notes: '', eth: '', place: '', study: false,
});
const cloneDoc = (d) => JSON.parse(JSON.stringify(d));
const newDoc = (sex = 'F') => ({
  v: 1, proband: 'p1', next: 2, people: { p1: blankPerson('p1', sex) }, unions: {}, conditions: [], ties: [], homes: [],
  meta: { title: '', informant: '', recorder: '', date: '' },
});

// The add functions change the doc they are given; callers pass a clone.
const mkPerson = (d, sex) => { const id = 'p' + d.next++; d.people[id] = blankPerson(id, sex); return id; };
const mkUnion = (d, a, b, children = []) => {
  const id = 'u' + d.next++;
  d.unions[id] = { id, a, b, children, status: '', consang: 'auto', degree: '', childless: '' };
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
  d.homes.forEach((x) => { x.members = x.members.filter((m) => !gone.has(m)); });
  d.homes = d.homes.filter((x) => x.members.length);
  const twins = {};
  Object.values(d.people).forEach((p) => { if (p.twin) twins[p.twin] = (twins[p.twin] || 0) + 1; });
  Object.values(d.people).forEach((p) => { if (p.twin && twins[p.twin] < 2) { p.twin = ''; p.zyg = ''; } });
  return gone.size;
}

// Biological ancestors with the number of steps up (the person is 0). Adopted-in children have no known ones.
function ancestors(d, id) {
  const out = new Map([[id, 0]]), todo = [id];
  while (todo.length) {
    const x = todo.shift(), u = parentsOf(d, x);
    if (!u || d.people[x].adopted === 'in') continue;
    [u.a, u.b].forEach((q) => { if (!out.has(q)) { out.set(q, out.get(x) + 1); todo.push(q); } });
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
  d.conditions = (Array.isArray(r.conditions) ? r.conditions : []).slice(0, MAX_CONDITIONS).map((c) => { const id = str(c.id); const m = /^c(\d+)$/.exec(id); if (!m) throw new Error('bad id'); max = Math.max(max, +m[1]); return { id, name: str(c.name) }; });
  Object.keys(r.people).forEach((id) => {
    note(id);
    const s = r.people[id] || {}, p = blankPerson(id, pick(s.sex, ['M', 'F', 'U'], 'U'));
    ['name', 'age', 'notes', 'eth', 'place'].forEach((k) => { p[k] = str(s[k]); });
    p.status = pick(s.status, STATUSES, 'alive');
    p.gene = pick(s.gene, ['carrier', 'presym'], '');
    p.adopted = pick(s.adopted, ['in', 'out'], '');
    p.zyg = pick(s.zyg, ['mz', 'dz'], '');
    p.consultand = !!s.consultand;
    p.study = !!s.study;
    p.count = Math.min(99, Math.max(1, parseInt(s.count, 10) || 1));
    if (s.twin) p.twin = note(s.twin);
    d.conditions.forEach((c) => { if (s.aff && s.aff[c.id] != null) p.aff[c.id] = str(s.aff[c.id]); });
    d.people[id] = p;
  });
  const childSeen = new Set();
  Object.keys(r.unions).forEach((id) => {
    note(id);
    const s = r.unions[id], has = (x) => Object.prototype.hasOwnProperty.call(d.people, x);
    if (!has(s.a) || !has(s.b) || s.a === s.b || !Array.isArray(s.children) || !s.children.every(has)) throw new Error('broken link');
    s.children.forEach((c) => { if (childSeen.has(c)) throw new Error('two sets of parents'); childSeen.add(c); });
    d.unions[id] = { id, a: s.a, b: s.b, children: s.children.slice(), status: pick(s.status, UNION_STATUS, s.sep ? 'sep' : ''), consang: pick(s.consang, ['auto', 'yes', 'no'], 'auto'), degree: str(s.degree), childless: pick(s.childless, ['choice', 'infertile'], '') };
  });
  const known = (x) => Object.prototype.hasOwnProperty.call(d.people, x);
  const extraId = (x, k) => { const m = new RegExp(`^${k}(\\d+)$`).exec(str(x)); if (!m) throw new Error('bad id'); max = Math.max(max, +m[1]); return x; };
  (Array.isArray(r.ties) ? r.ties : []).forEach((s) => {
    if (!s || !known(s.a) || !known(s.b) || s.a === s.b || !TIES.includes(s.type)) throw new Error('broken link');
    d.ties.push({ id: extraId(s.id, 'r'), a: s.a, b: s.b, type: s.type });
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
  // the partner's own family
  for (const q of mates(me)) { const r = name(q, id); if (r) return th ? `${r}ของคู่` : `partner's ${r}`; }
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
  }
  // Partners from different generations: children go below the later one, and partners without drawn parents follow
  for (let i = 0, moved = true; moved && i < 200; i++) {
    moved = false;
    us.forEach((u) => {
      const g = Math.max(gen[u.a], gen[u.b]);
      [u.a, u.b].forEach((p) => { if (gen[p] < g && !parentsOf(d, p) && unionsOf(d, p).length === 1) { gen[p] = g; moved = true; } });
      u.children.forEach((c) => { if (gen[c] < g + 1) { gen[c] = g + 1; moved = true; } });
    });
  }
  const min = Math.min(...Object.values(gen));
  Object.keys(gen).forEach((k) => { gen[k] -= min; });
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

// labels: {id: [lines]}; returns positions, numbers and line routes ready to draw
function layout(d, labels) {
  const gen = generations(d), rows = ordering(d, gen).map((r) => r || []), x = positions(d, rows);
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
  us.filter((u) => u.children.length).forEach((u) => {
    const byGen = {};
    u.children.forEach((c) => { (byGen[gen[c]] = byGen[gen[c]] || []).push(c); });
    const g = Math.min(...Object.keys(byGen).map(Number));
    const v = [...u.children.map((c) => x[c]), dropX(u)];
    bars[u.id] = { g, lo: Math.min(...v), hi: Math.max(...v) };
    bars[u.id].lane = laneFor(barRows[g] = barRows[g] || [], bars[u.id].lo, bars[u.id].hi);
  });
  const lanes = (m, g) => Math.max(0, ...(m[g] || []).map((b) => b.n + 1));

  const y = [];
  rows.forEach((r, g) => {
    if (!g) { y[0] = lanes(liftRows, 0) * 10; return; }
    const text = Math.max(0, ...rows[g - 1].map((p) => (labels[p] || []).length));
    y[g] = y[g - 1] + SYM + 24 + text * LINE_H + 40 + Math.max(0, lanes(barRows, g) - 1) * 10 + lanes(liftRows, g) * 10;
  });
  const topOf = (g) => y[g] - SYM / 2 - 28 - lanes(liftRows, g) * 10;

  const pos = {};
  rows.forEach((r, g) => {
    let n = 1;
    r.forEach((p) => { const c = d.people[p].count; pos[p] = { x: x[p], y: y[g], gen: g, num: c > 1 ? `${n}-${n + c - 1}` : String(n) }; n += c; });
  });

  const couples = us.map((u) => {
    const [l, r] = x[u.a] <= x[u.b] ? [pos[u.a], pos[u.b]] : [pos[u.b], pos[u.a]];
    const liftY = lifted[u.id] ? l.y - SYM / 2 - 12 - liftLane[u.id] * 10 : null;
    const dx = dropX(u);
    let from = liftY != null ? liftY : (l.y + r.y) / 2;
    const c = { id: u.id, u, l, r, liftY, dx, from, consang: isConsang(d, u), kin: kinship(d, u.a, u.b), kids: null };
    if (u.children.length) {
      const barY = topOf(bars[u.id].g) - bars[u.id].lane * 10;
      const groups = [];
      u.children.forEach((k) => {
        const t = d.people[k].twin, g = t && groups.find((z) => z.twin === t);
        if (g) g.ids.push(k); else groups.push({ twin: t, ids: [k] });
      });
      const ends = groups.map((g) => (g.ids.length > 1 ? g.ids.reduce((s, k) => s + x[k], 0) / g.ids.length : x[g.ids[0]]));
      c.kids = { barY, groups: groups.map((g, i) => ({ ...g, x: ends[i], zyg: d.people[g.ids[0]].zyg })), lo: Math.min(dx, ...ends), hi: Math.max(dx, ...ends) };
    }
    return c;
  });
  const maxX = Math.max(...Object.values(x));
  const lastText = Math.max(0, ...rows[rows.length - 1].map((p) => (labels[p] || []).length));
  const homes = d.homes.map((m, i) => ({ ...m, loops: homeOutline(pos, labels, m.members, i) }));
  const ties = tieRoutes(d, pos, labels);
  const box = { x: -GX / 2 - 34, y: y[0] - SYM / 2 - 34 - lanes(liftRows, 0) * 10, w: maxX + GX + 40, h: y[y.length - 1] - y[0] + SYM + 52 + 14 + lastText * LINE_H + lanes(liftRows, 0) * 10 };
  // make room for outlines and curves that reach past the symbols
  const far = [...homes.flatMap((m) => m.loops.flat().map(([a, b]) => [a, b - 14])), ...ties.flatMap((m) => m.pts)];
  far.forEach(([a, b]) => {
    const l = a - 8, t = b - 8;
    if (l < box.x + 34) { box.w += box.x + 34 - l; box.x = l - 34; } // keeps the generation numbers clear
    if (t < box.y) { box.h += box.y - t; box.y = t; }
    box.w = Math.max(box.w, a + 8 - box.x); box.h = Math.max(box.h, b + 28 - box.y);
  });
  return { pos, rows, y, couples, homes, ties, box };
}
/* ---------- Genogram: relationship lines and households ---------- */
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

// Outline around the members of one household. People who live elsewhere always stay outside it:
// members far apart are joined by a corridor that goes around them. Returns closed loops of points.
function homeOutline(pos, labels, members, nth = 0) {
  const G = 8, R = 5 + (nth % 3) * 4, TUBE = 8, OUT = 4;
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
  // signed distance to the outline on the grid, then trace where it crosses zero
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
    [0, 18, -18, 34, -34, 55, -55, 80, -80, 115, -115, 160, -160].forEach((bow) => {
      const cx = (a.x + b.x) / 2 + nx * bow * 2, cy = (a.y + b.y) / 2 + ny * bow * 2;
      const pts = [];
      for (let i = 0; i <= 60; i++) {
        const t = i / 60, u = 1 - t, x = u * u * a.x + 2 * u * t * cx + t * t * b.x, y = u * u * a.y + 2 * u * t * cy + t * t * b.y;
        if ([a, b].some((q) => Math.abs(x - q.x) < 24 && Math.abs(y - q.y) < 24)) continue;
        pts.push([x, y]);
      }
      if (pts.length < 4) return;
      let cost = Math.abs(bow) * 0.2 + (bow < 0 ? 3 : 0);
      if (partners && a.y === b.y && Math.abs(bow) < 30) cost += 1000; // the partner line is already there
      others.forEach((p) => { const q = pos[p], bx = personBox(q, (labels[p] || []).length, 40); pts.forEach(([x, y]) => { if (Math.abs(x - q.x) < 27 && Math.abs(y - q.y) < 27) cost += 40; else if (boxDist(bx, x, y) < 0) cost += 2; }); });
      const m = pts[pts.length >> 1];
      mids.forEach((o) => { if (Math.hypot(o[0] - m[0], o[1] - m[1]) < 14) cost += 60; });
      if (!best || cost < best.cost) best = { cost, pts, m };
    });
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

const placeName = (lay, id) => (lay.pos[id] ? `${ROMAN[lay.pos[id].gen] || lay.pos[id].gen + 1}-${lay.pos[id].num}` : '');

// Wrap label text to the space under a symbol. Thai has no spaces, so break at word boundaries from the browser.
function wrapText(text, width = 15) {
  const size = (s) => s.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\u0300-\u036f]/g, '').length;
  let words;
  try { words = [...new Intl.Segmenter('th', { granularity: 'word' }).segment(text)].map((s) => s.segment); } catch (e) { words = text.split(/(\s+)/); }
  const lines = [];
  let cur = '';
  words.forEach((w) => {
    if (size(cur) + size(w.trimEnd()) > width && cur.trim()) { lines.push(cur.trim()); cur = ''; }
    while (size(w) > width) { lines.push(w.slice(0, width)); w = w.slice(width); }
    cur += w;
  });
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}
