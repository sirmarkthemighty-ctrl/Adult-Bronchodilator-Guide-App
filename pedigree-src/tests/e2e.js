// Runs inside pedigree.html (see .claude/test-pedigree.js). Returns a list of [name, passed, detail].
window.__pedigreeTests = async () => {
  const out = [];
  const ok = (name, cond, detail) => out.push([name, !!cond, cond ? '' : String(detail === undefined ? '' : detail)]);
  const throws = (f) => { try { f(); return false; } catch (e) { return true; } };
  const lay = (d) => layout(d, {});
  // Rules every drawing must keep
  const check = (d) => {
    const l = lay(d), ids = Object.keys(d.people);
    if (ids.some((p) => !l.pos[p] || !isFinite(l.pos[p].x) || !isFinite(l.pos[p].y))) return 'someone is not placed';
    if (l.rows.flat().length !== ids.length) return 'someone is drawn twice';
    for (const r of l.rows) for (let i = 1; i < r.length; i++) if (l.pos[r[i]].x - l.pos[r[i - 1]].x < GX - 2) return 'symbols too close';
    for (const u of Object.values(d.unions)) for (const c of u.children) if (l.pos[c].y <= Math.max(l.pos[u.a].y, l.pos[u.b].y)) return 'child not below parents';
    const bars = l.couples.filter((c) => c.kids).map((c) => c.kids);
    for (let i = 0; i < bars.length; i++) for (let j = 0; j < i; j++) if (bars[i].barY === bars[j].barY && bars[i].lo <= bars[j].hi && bars[j].lo <= bars[i].hi) return 'sibling lines of two families touch';
    return '';
  };
  const none = { sex: 'F', brothers: 0, sisters: 0, sons: 0, daughters: 0, grandparents: true, pUncles: 0, pAunts: 0, mUncles: 0, mAunts: 0 };

  let d = buildFamily({ ...none, brothers: 1, sisters: 1, sons: 1, daughters: 1, pUncles: 1, mAunts: 2 });
  ok('quick start: head count', Object.keys(d.people).length === 1 + 2 + 4 + 2 + 3 + 3, Object.keys(d.people).length);
  ok('quick start: layout rules', !check(d), check(d));
  let l = lay(d);
  const pu = parentsOf(d, d.proband);
  ok('father left of mother', l.pos[pu.a].x < l.pos[pu.b].x);
  ok('proband is in generation III', placeName(l, d.proband).startsWith('III-'), placeName(l, d.proband));
  ok('three-generation rows, oldest first', l.rows.length === 4 && l.rows[0].length === 4);

  // first cousins who marry
  d = newDoc('F');
  addParents(d, 'p1');
  const aunt = addSibling(d, parentsOf(d, 'p1').b, 'M'), cousin = addChild(d, aunt, 'M');
  ok('link cousins', linkPartners(d, 'p1', cousin));
  const cu = unionsOf(d, 'p1')[0];
  ok('cousins found as consanguineous', isConsang(d, cu) && kinship(d, 'p1', cousin).join() === '2,2', kinship(d, 'p1', cousin));
  addChild(d, 'p1', 'F', cu.id);
  ok('cousin marriage: layout rules', !check(d), check(d));
  l = lay(d);
  ok('cousin partners stand together', l.couples.find((c) => c.id === cu.id).liftY === null);
  ok('cannot link twice, or to a parent', !linkPartners(d, 'p1', cousin) && !linkPartners(d, 'p1', parentsOf(d, 'p1').a));
  d.people.p1.adopted = 'in';
  ok('adopted-in child is not a blood relative', !isConsang(d, cu));

  // twins
  d = newDoc('M');
  const tw = addTwin(d, 'p1'), sib = addSibling(d, 'p1', 'F');
  let ch = parentsOf(d, 'p1').children;
  ok('sibling is never put between twins', Math.abs(ch.indexOf('p1') - ch.indexOf(tw)) === 1);
  moveSibling(d, sib, -1);
  ch = parentsOf(d, 'p1').children;
  ok('moving a sibling keeps twins together', ch[0] === sib && Math.abs(ch.indexOf('p1') - ch.indexOf(tw)) === 1, ch);
  removePerson(d, tw);
  ok('last twin is no longer a twin', d.people.p1.twin === '');

  // relationship names
  d = newDoc('F');
  const rel = (id, l = 'en') => relationTo(d, id, l), eq = (name, got, want) => ok('relationship: ' + name, got === want, got);
  addGrandparents(d, 'p1', 0); addGrandparents(d, 'p1', 1);
  const [pa, ma] = fatherMother(d, parentsOf(d, 'p1')), [mgf, mgm] = fatherMother(d, parentsOf(d, ma));
  eq('father', rel(pa), 'father'); eq('mother', rel(ma), 'mother');
  eq('maternal grandmother', rel(mgm), 'maternal grandmother'); eq('Thai grandparents', [fatherMother(d, parentsOf(d, pa))[0], fatherMother(d, parentsOf(d, pa))[1], mgf, mgm].map((x) => rel(x, 'th')).join(' '), 'ปู่ ย่า ตา ยาย');
  const mAunt = addUncleAunt(d, 'p1', 1, 'F'), pUncle = addUncleAunt(d, 'p1', 0, 'M'), hb = addHalfSibling(d, 'p1', 0, 'M'), hs = addHalfSibling(d, 'p1', 0, 'F');
  eq('maternal aunt', rel(mAunt), 'maternal aunt'); eq('paternal uncle', rel(pUncle), 'paternal uncle');
  eq('half-brother by father', rel(hb), 'paternal half-brother'); eq('Thai half-brother by father', rel(hb, 'th'), 'พี่/น้องชายต่างแม่');
  ok('half-siblings share the same other parent', parentsOf(d, hb) === parentsOf(d, hs));
  eq('step-parent', rel(partnerIn(parentsOf(d, hb), pa)), 'stepmother');
  const cz = addChild(d, mAunt, 'F'), cz1 = addChild(d, cz, 'M');
  eq('first cousin', rel(cz), 'maternal 1st cousin'); eq('cousin once removed', rel(cz1), 'maternal 1st cousin once removed');
  eq("aunt's partner", rel(partnerIn(parentsOf(d, cz), mAunt)), 'partner of maternal aunt');
  const bro = addSibling(d, 'p1', 'M'), nie = addChild(d, bro, 'F'), son = addChild(d, 'p1', 'M'), gd = addChild(d, son, 'F');
  eq('brother', rel(bro), 'brother'); eq('niece', rel(nie), 'niece'); eq('son', rel(son), 'son'); eq('granddaughter', rel(gd), 'granddaughter');
  eq('daughter-in-law', rel(partnerIn(parentsOf(d, gd), son)), 'daughter-in-law');
  const hub = partnerIn(unionsOf(d, 'p1')[0], 'p1');
  addParents(d, hub);
  eq('partner', rel(hub), 'partner'); eq("partner's father", rel(fatherMother(d, parentsOf(d, hub))[0]), "partner's father");
  ok('relatives by side: layout rules', !check(d), check(d));
  ok('everyone has a relationship in both languages', Object.keys(d.people).every((x) => x === 'p1' || (rel(x) && rel(x, 'th') && !/undefined|null/.test(rel(x) + rel(x, 'th')))));

  // genogram: relationship lines and households
  d = buildFamily({ ...none, brothers: 2, pUncles: 1, mAunts: 1 });
  {
    const [f, m] = fatherMother(d, parentsOf(d, 'p1')), bro1 = parentsOf(d, 'p1').children[1], gm = fatherMother(d, parentsOf(d, m))[1];
    setTie(d, 'p1', m, 'conflict'); setTie(d, m, 'p1', 'close'); setTie(d, f, m, 'conflict'); setTie(d, gm, 'p1', 'cutoff');
    ok('one relationship line per pair', d.ties.length === 3 && d.ties.some((x) => x.type === 'close'));
    ok('no relationship with oneself', !setTie(d, f, f, 'close'));
    l = lay(d);
    ok('relationship lines are drawn', l.ties.every((x) => x.pts.length > 10 && x.pts.flat().every(isFinite)));
    const pq = l.ties.find((x) => x.type === 'conflict'), mid = pq.pts[pq.pts.length >> 1];
    ok('line between partners is clear of the partner line', Math.abs(mid[1] - l.pos[f].y) > 20, mid);
    saveHome(d, null, '', ['p1', m, gm]); saveHome(d, null, 'B', [f]);
    ok('two households', d.homes.length === 2);
    ok('households: files', JSON.stringify(parseDoc(JSON.stringify(d)).homes) === JSON.stringify(d.homes) && parseDoc(JSON.stringify(d)).ties.length === 3);
    ok('refuses unknown household members', throws(() => { const b = cloneDoc(d); b.homes[0].members.push('p999'); parseDoc(JSON.stringify(b)); }));
    const old = cloneDoc(d); delete old.ties; delete old.homes; delete parentsOf(old, 'p1').status; parentsOf(old, 'p1').sep = true;
    const now = parseDoc(JSON.stringify(old));
    ok('older saved files still open', parentsOf(now, 'p1').status === 'sep' && now.homes.length === 0);
    removePerson(d, bro1);
    saveHome(d, d.homes[1].id, 'B', []);
    ok('empty household is removed', d.homes.length === 1);
  }
  // movement: every frame between two drawings is valid, starts at the old one and ends at the new one
  {
    const area = (h) => h.f.reduce((n, v) => n + (v < 0), 0);
    const g0 = buildFamily({ ...none, brothers: 1, sisters: 1, pUncles: 1 }), ids = Object.keys(g0.people), u0 = parentsOf(g0, 'p1');
    saveHome(g0, 'x', '', ['p1']);
    const g1 = cloneDoc(g0); saveHome(g1, g1.homes[0].id, '', ['p1', u0.a, u0.b]);
    const A = lay(g0), B = lay(g1), frames = [0, 0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 1].map((p) => area(mixLayout(g1, A, B, p).homes[0]));
    ok('household outline starts from the old shape', Math.abs(frames[0] - area(A.homes[0])) <= 2, frames);
    ok('household outline only grows while people are added', frames.every((n, i) => !i || n >= frames[i - 1]) && frames[8] === area(B.homes[0]), frames);
    const step = Math.max(...Array.from({ length: 42 }, (_, i) => area(mixLayout(g1, A, B, (i + 1) / 42).homes[0]) - area(mixLayout(g1, A, B, i / 42).homes[0])));
    ok('household outline never jumps', step < (frames[8] - frames[0]) * 0.2, `${step} of ${frames[8] - frames[0]}`);
    const back = [0, 0.3, 0.6, 1].map((p) => area(mixLayout(g0, B, A, p).homes[0]));
    ok('household outline draws back when people are removed', back.every((n, i) => !i || n <= back[i - 1]) && back[3] === area(A.homes[0]), back);
    const g2 = cloneDoc(g1); g2.homes = []; addGrandparents(g2, u0.a, 0); addTwin(g2, 'p1'); setTie(g2, 'p1', u0.a, 'conflict'); removePerson(g2, ids.find((x) => u0.children.includes(x) && x !== 'p1'));
    const C = lay(g2), half = mixLayout(g2, B, C, 0.4), again = mixLayout(g2, half, C, 0.4);
    ok('people, lines and outlines move together, also when interrupted', [half, again].every((m) => Object.keys(g2.people).every((x) => isFinite(m.pos[x].x + m.pos[x].y)) && m.couples.length === Object.keys(g2.unions).length && !/NaN|undefined/.test(JSON.stringify([m.couples, m.ties, m.y, m.homes.map((h) => h.loops)]))));
    ok('a closed household shrinks away', half.homes.length === 1 && half.homes[0].gone && area(half.homes[0]) < area(B.homes[0]) && mixLayout(g2, B, C, 1).homes.length === 0);
  }
  const homeCheck = (g) => { const v = lay(g); return v.homes.every((q) => Object.keys(v.pos).every((p) => inLoops(q.loops, v.pos[p].x, v.pos[p].y) === q.members.includes(p))); };

  // short disease names
  {
    const g = newDoc('F'); g.conditions.push({ id: 'c8', name: '', code: 'dm' }, { id: 'c9', name: 'Rare thing', code: '' }, { id: 'c10', name: '', code: 'thal' }); g.next = 11;
    Object.assign(g.people.p1, { age: '60', aff: { c8: '50', c9: '45' }, car: { c10: 1 } });
    const n = named(g, TEXT.en, true), l = labelLines(n, n.people.p1, TEXT.en, true).join(' ');
    ok('short names on the drawing, full names in the legend', l === '60 y dx DM 50, Rare thing 45 carrier: Thal' && legendName(n.conditions[0]) === 'DM = Diabetes' && legendName(n.conditions[1]) === 'Rare thing', l);
    ok('full names when short names are off', labelLines(named(g, TEXT.en), g.people.p1, TEXT.en, true).join(' ').includes('dx Diabetes 50 y'));
    ok('every common condition has a short name', DX_CODES.every((k) => DX_SHORT[k]) && new Set(Object.values(DX_SHORT)).size === DX_CODES.length);
    ok('zoomed out: age and conditions only', briefLines(n, n.people.p1, TEXT.en).join('|').startsWith('60|DM 50|'), briefLines(n, n.people.p1, TEXT.en).join('|'));
  }

  // symbols: conditions, carriers, older files
  {
    const g = newDoc('F'), old = JSON.parse(JSON.stringify(g));
    old.people.p1.study = true; old.people.p1.notes = 'BRCA1';
    const o = parseDoc(JSON.stringify(old)).people.p1;
    ok('an older study participant is never shown as records reviewed', !o.reviewed && !('study' in o) && o.notes === 'BRCA1; Study participant', o);
    g.people.p1.reviewed = true;
    ok('records reviewed is saved, shared and explained in the legend', parseDoc(JSON.stringify(g)).people.p1.reviewed && shareDoc(g).people.p1.reviewed && marks(g, TEXT.en).some((m) => m[1] === TEXT.en.reviewedK));
  }
  {
    const g = newDoc('F'), id = 'c' + g.next++;
    g.conditions.push({ id, name: 'Thal', code: '' }); g.people.p1.gene = 'carrier';
    const o = parseDoc(JSON.stringify(g));
    ok('older carrier record becomes a carrier of the only condition', o.people.p1.car[id] === 1 && o.people.p1.gene === '');
    ok('carrier is written under the symbol', labelLines(o, o.people.p1, TEXT.en, true).join() === 'carrier: Thal');
    ok('up to 8 conditions have their own part', [1, 2, 3, 4, 5, 6, 7, 8].every((n) => new Set(Array.from({ length: n }, (_, i) => sector(i, n, 20))).size === n));
    ok('typed names are recognised in both languages', codeFor('CA breast') === 'breast' && codeFor('มะเร็งรังไข่') === 'ovary' && codeFor('gout') === '');
  }

  // every relationship line can be drawn at every length, as it is while it draws itself
  {
    const bad = [];
    TIES.forEach((type) => { for (let n = 0; n <= 40; n++) { try { const el = TieLine({ type, pts: Array.from({ length: n }, (_, i) => [i * 2, i]) }); if (n > 2 && /NaN|undefined/.test(JSON.stringify(el.props.children))) bad.push(type + n); } catch (e) { bad.push(`${type}${n}!`); } } });
    ok('every relationship line draws at every length', !bad.length, bad.join());
  }

  {
    const g = buildFamily(none), [f] = fatherMother(g, parentsOf(g, 'p1')), gf = fatherMother(g, parentsOf(g, f))[0], L = Object.fromEntries(Object.keys(g.people).map((x) => [x, ['60 y', 'dx Diabetes']]));
    setTie(g, 'p1', gf, 'abuse');
    const v = layout(g, L), [x, y] = v.ties[0].pts.slice(-1)[0], q = v.pos[gf];
    ok('an arrowhead stays clear of the text under a symbol', !(Math.abs(x - q.x) < 40 && y > q.y && y < q.y + 20 + 18 + 2 * LINE_H), [x - q.x, y - q.y]);
  }

  // donors and gestational carriers
  {
    const g = newDoc('F'), u = addParents(g, 'p1'), [fa, mo] = fatherMother(g, u), sis = (addParents(g, mo), addSibling(g, mo, 'F'));
    const sp = setArt(g, 'p1', 'sperm', null); let v = lay(g);
    ok('sperm donor: line from the donor and the mother, none from the couple', v.arts.length === 2 && v.arts.some((x) => x.kind === 'mother' && x.person === mo) && !v.couples.find((x) => x.id === u.id).kids);
    ok('donor is the genetic parent', ancestors(g, 'p1').has(sp) && !ancestors(g, 'p1').has(fa) && relationTo(g, sp, 'en') === 'sperm donor' && v.pos[sp].y === v.pos[mo].y);
    dropArt(g, 'p1', 'sperm');
    ok('removing a donor removes the unlinked person', !g.people[sp] && !g.arts.length);
    ok('an aunt can be the egg donor', setArt(g, 'p1', 'egg', sis) === sis && ancestors(g, 'p1').has(sis) && !ancestors(g, 'p1').has(mo) && artLetter(g, sis) === 'D');
    const gc = setArt(g, 'p1', 'gest', null);
    ok('a gestational carrier is not a genetic parent', artLetter(g, gc) === 'G' && !ancestors(g, 'p1').has(gc) && bloodDegree(g, 'p1', gc) === 0);
    ok('refuses impossible donors', !setArt(g, 'p1', 'egg', 'p1') && !setArt(g, 'p1', 'egg', mo) && !setArt(g, 'p1', 'sperm', sis) && !setArt(g, mo, 'egg', 'p1'));
    ok('donors: files and layout', !check(g) && JSON.stringify(parseDoc(JSON.stringify(g)).arts) === JSON.stringify(g.arts));
    ok('refuses broken donor links', throws(() => { const b = cloneDoc(g); b.arts[0].person = 'p999'; parseDoc(JSON.stringify(b)); }));
  }

  // moving by hand
  {
    const g = buildFamily({ ...none, brothers: 2, sisters: 1 }), a = lay(g), row = a.rows[a.pos.p1.gen], far = row[row.length - 1], n = a.pos[far].x - a.pos.p1.x + 60;
    g.people.p1.nudge = n; const b = lay(g);
    ok('a moved person stays where they were put', Math.abs(b.pos.p1.x - a.pos.p1.x - n) <= 1, b.pos.p1.x - a.pos.p1.x);
    ok('the others make room', !check(g), check(g));
    const c = layout(g, {}, { id: 'p1', dx: 37 });
    ok('while dragging only that person moves', Object.keys(c.pos).every((x) => c.pos[x].x === b.pos[x].x + (x === 'p1' ? 37 : 0)));
  }

  // shareable copy
  {
    const g = buildExample(), P = g.people, W = 'SECRETWORD';
    Object.values(P).forEach((p) => Object.assign(p, { name: W, notes: W, eth: W, place: W, job: W, childless: 'choice', reason: W, birth: 'AMAB', smoke: 'now', drink: 'harm', carer: true }));
    Object.values(g.unions).forEach((x) => Object.assign(x, { reason: W, year: W, endYear: W })); g.homes[0].name = W; Object.keys(g.meta).forEach((k) => { g.meta[k] = W; });
    const kid = Object.keys(P)[1]; P[kid].age = '94'; P[kid].aff[g.conditions[0].id] = '92';
    const before = JSON.stringify(g), z = shareDoc(g), text = JSON.stringify(z);
    ok('shareable copy has no private text', !text.includes(W) && !z.ties.length && !z.homes.length && !/AMAB|"now"|"harm"|"carer":true/.test(text));
    ok('shareable copy caps ages at 90+', z.people[kid].age === '90+' && z.people[kid].aff[g.conditions[0].id] === '90+' && z.people.p1.age === '38');
    ok('the record itself is not changed', JSON.stringify(g) === before);
  }

  // published family-history criteria
  {
    const mk = (codes) => { const g = buildFamily({ ...none, brothers: 1, sisters: 1, pUncles: 1, mAunts: 1 }), c = {}; codes.forEach((k) => { const id = 'c' + g.next++; g.conditions.push({ id, name: '', code: k }); c[k] = id; }); const [fa, mo] = fatherMother(g, parentsOf(g, 'p1')), [gf, gm] = fatherMother(g, parentsOf(g, mo)), un = parentsOf(g, fa).children.find((x) => x !== fa), au = parentsOf(g, mo).children.find((x) => x !== mo); return { g, c, P: g.people, fa, mo, gf, gm, un, au }; };
    const q = (g) => familyCriteria(g).hits.map((x) => x.rule + x.q).join();
    let k = mk(['breast', 'ovary', 'bowel']);
    ok('criteria: nothing recorded, nothing met', q(k.g) === '');
    k.P.p1.aff[k.c.breast] = '30'; ok('criteria: the proband alone does not count for FHS-7', q(k.g) === '', q(k.g));
    k.P[k.au].aff[k.c.breast] = '49'; ok('criteria: aunt with breast cancer at 49', q(k.g) === 'fhs5', q(k.g));
    k.P[k.au].aff[k.c.breast] = '50'; ok('criteria: at 50 the age question is not met', q(k.g) === '', q(k.g));
    k.P[k.au].aff[k.c.breast] = ''; ok('criteria: asks for a missing age', familyCriteria(k.g).ask.join() === k.au);
    k.P[k.au].age = '45'; ok('criteria: age now under 50 is enough', q(k.g) === 'fhs5');
    k.P[k.un].aff[k.c.breast] = '70'; ok('criteria: man with breast cancer, and two relatives', q(k.g) === 'fhs3,fhs5,fhs6,fhs7', q(k.g));
    k = mk(['breast', 'ovary']); k.P[k.mo].aff[k.c.breast] = '70'; k.P[k.mo].aff[k.c.ovary] = '72'; ok('criteria: mother with both cancers', q(k.g) === 'fhs1,fhs4', q(k.g));
    k = mk(['breast']); const hub = addPartner(k.g, 'p1'), hm = addParents(k.g, hub); k.P[hm.b].aff[k.c.breast] = '40'; ok("criteria: the partner's family does not count", q(k.g) === '');
    k = mk(['bowel', 'endo']); k.P[k.gf].aff[k.c.bowel] = '60'; k.P[k.mo].aff[k.c.endo] = '48'; ok('criteria: two relatives are not Amsterdam II', !q(k.g).includes('lynch'));
    k.P[k.au].aff[k.c.bowel] = '55'; ok('criteria: Amsterdam II', q(k.g).includes('lynch0'), q(k.g));
    k.P[k.mo].aff[k.c.endo] = '52'; ok('criteria: Amsterdam II needs one before 50', !q(k.g).includes('lynch'));
    k = mk(['bowel']); const kids = parentsOf(k.g, 'p1').children; kids.forEach((x) => { k.P[x].aff[k.c.bowel] = '40'; }); ok('criteria: Amsterdam II needs two generations', !q(k.g).includes('lynch'));
    k = mk(['chd']); k.P[k.fa].aff[k.c.chd] = '55'; k.P[k.mo].aff[k.c.chd] = '65'; k.P[k.un].aff[k.c.chd] = '40'; ok('criteria: heart disease at 55 (male) or 65 (female) is not early', q(k.g) === '', q(k.g));
    k.P[k.fa].aff[k.c.chd] = '54'; k.P[k.mo].aff[k.c.chd] = '64'; ok('criteria: early heart disease', familyCriteria(k.g).hits[0].who.length === 2);
    ok('ages are read carefully', range('40s')[1] < 50 && range('6 mo')[1] === 0.5 && range('about 50') === null && range('<50')[1] < 50);
    ok('example family opens and is valid', !throws(() => parseDoc(JSON.stringify(buildExample()))) && !check(buildExample()));
  }

  // deletion
  d = buildFamily({ ...none, mAunts: 1 });
  const mum = parentsOf(d, d.proband).b, a = parentsOf(d, mum).children.find((c) => c !== mum);
  addChild(d, a, 'M');
  ok('deleting an aunt takes her partner and child', removalSet(d, a).length === 3, removalSet(d, a).length);
  ok('the proband cannot be deleted', removalSet(d, d.proband).length === 0);
  removePerson(d, a);
  ok('no broken links after deletion', !throws(() => parseDoc(JSON.stringify(d))));

  // saved files
  d.conditions.push({ id: 'c' + d.next++, name: 'Test', code: '' });
  d.people.p1.aff[d.conditions[0].id] = '45';
  ok('diagnosis label', labelLines(d, d.people.p1, TEXT.en, true).join() === 'dx Test 45 y', labelLines(d, d.people.p1, TEXT.en, true));
  Object.assign(d.people.p1, { eth: 'Thai', place: 'Bangkok', reviewed: true });
  const { next, ...x } = d, { next: n2, ...y } = parseDoc(JSON.stringify(d));
  ok('save and open gives the same pedigree', JSON.stringify(x) === JSON.stringify(y));
  const breaks = (f) => { const b = cloneDoc(d); f(b); return throws(() => parseDoc(JSON.stringify(b))); };
  ok('refuses files that are not pedigrees', throws(() => parseDoc('{}')) && throws(() => parseDoc('null')) && throws(() => parseDoc('x')));
  ok('refuses broken links', breaks((b) => { Object.values(b.unions)[0].children.push('p999'); }));
  ok('refuses a person who is their own ancestor', breaks((b) => { b.unions.u900 = { a: 'p1', b: mum, children: [parentsOf(b, 'p1').a] }; }));
  ok('refuses unlinked people', breaks((b) => { b.people.p900 = blankPerson('p900', 'M'); }));

  // random families: every kind of edit, layout rules checked each time
  let seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
  const bad = {}; let slow = 0;
  for (let k = 0; k < 120; k++) {
    const f = newDoc(rnd(2) ? 'M' : 'F');
    for (let i = 0; i < 6 + rnd(22); i++) {
      const ids = Object.keys(f.people), p = ids[rnd(ids.length)], s = rnd(2) ? 'M' : 'F';
      [() => addParents(f, p), () => addSibling(f, p, s), () => addSibling(f, p, s), () => addChild(f, p, s), () => addChild(f, p, s), () => addPartner(f, p), () => addTwin(f, p), () => linkPartners(f, p, ids[rnd(ids.length)]), () => moveSibling(f, p, 1), () => setArt(f, p, ART[rnd(3)], rnd(2) ? null : ids[rnd(ids.length)]), () => { f.people[p].nudge = rnd(400) - 200; }, () => { if (rnd(3) === 0) removePerson(f, p); }][rnd(10)]();
    }
    const t0 = performance.now(), r = check(f);
    slow = Math.max(slow, performance.now() - t0);
    if (r) bad[r] = (bad[r] || 0) + 1;
    // households picked at random: members inside, everyone else outside
    const all0 = Object.keys(f.people);
    if (k % 3 === 0) {
      saveHome(f, null, '', all0.filter(() => rnd(3) === 0).concat(f.proband).filter((x, i, a) => a.indexOf(x) === i));
      if (all0.length > 1) setTie(f, all0[0], all0[rnd(all0.length - 1) + 1], TIES[rnd(TIES.length)]);
      if (!homeCheck(f)) bad.household = (bad.household || 0) + 1;
      if (lay(f).ties.some((x) => x.pts.length < 5)) bad.tie = (bad.tie || 0) + 1;
    }
    if (Object.keys(f.people).some((x) => x !== f.proband && ['en', 'th'].some((l) => { const w = relationTo(f, x, l); return !w || /undefined|null|NaN/.test(w); }))) bad.relationship = (bad.relationship || 0) + 1;
    if (throws(() => parseDoc(JSON.stringify(f)))) bad.reopen = (bad.reopen || 0) + 1;
  }
  ok('120 random families keep every layout rule', !Object.keys(bad).length, JSON.stringify(bad));
  ok('layout is quick', slow < 400, slow);

  const keys = (o) => (o && typeof o === 'object' ? Object.keys(o).map((k) => k + ':' + keys(o[k])).join() : typeof o);
  ok('EN and TH have the same strings', keys(TEXT.en) === keys(TEXT.th));
  ok('Thai text wraps', wrapText('มะเร็งเต้านมและมะเร็งรังไข่ในครอบครัว').length > 1);

  // the screen
  const tick = () => new Promise((r) => setTimeout(r, 60));
  const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)];
  const type = (el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
  await tick();
  ok('first visit opens the quick start', $('[role=dialog]'));
  $('[data-create]').click(); await tick();
  ok('draws proband, parents, grandparents', all('[data-person]').length === 7, all('[data-person]').length);
  ok('proband selected', $('[data-panel]'));
  ok('parents button off when parents exist', $('[data-add=parents]').disabled);
  $('[data-add=brother]').click(); await tick();
  $('[data-add=sister]').click(); await tick();
  ok('siblings added one after another', all('[data-person]').length === 9);
  ok('the cursor waits for the age of the person just added', document.activeElement === $('[data-quick-age]') && $('.person.fresh'));
  type($('[data-quick-age]'), '41'); await tick();
  ok('the age goes to the new person, not the selected one', $('.person.fresh').getAttribute('aria-label').includes('41') && !$('.person.sel').getAttribute('aria-label').includes('41'));
  $('[data-quick-next]').click(); await tick();
  ok('done closes the quick age box', !$('[data-quick]') && $('.person.sel'));
  $('[data-tool=undo]').click(); await tick();
  $('[data-add=daughter]').click(); await tick();
  ok('adding a child adds a partner', all('[data-person]').length === 11);
  $('[data-tab=health]').click(); await tick();
  type($('[data-cond]'), '<b>CA</b>'); await tick();
  $('[data-cond]').form.requestSubmit(); await tick();
  ok('condition is plain text on the sheet', $('#sheet').textContent.includes('<b>CA</b>'));
  ok('selected person is marked affected', $('.person.sel').getAttribute('aria-label').includes('CA'));
  const back = all('[data-tool=undo]')[0];
  back.click(); await tick(); back.click(); await tick();
  ok('undo', all('[data-person]').length === 9);
  $('[data-tool=redo]').click(); await tick();
  ok('redo', all('[data-person]').length === 11);
  {
    const at = () => all('.canvas [data-person]').findIndex((x) => x.classList.contains('sel')), from = $('.person.sel').getAttribute('data-person'), seen = new Set();
    for (let i = 0; i < 11; i++) { seen.add($('.person.sel').getAttribute('data-person')); $('[data-age]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await tick(); }
    ok('Enter in Age goes round the whole family, cursor in Age', seen.size === 11 && $('.person.sel').getAttribute('data-person') === from && document.activeElement === $('[data-age]'), [seen.size, at()]);
  }
  ok('+ buttons only where a relative can be added', $('[data-plus=sib]') && $('[data-plus=child]') && !$('[data-plus=parents]') && !$('[data-plus=partner]'));
  $('[data-plus=child]').click(); await tick();
  $('[data-plus-add=son]').click(); await tick();
  ok('+ on the drawing adds a child to the same couple', all('.canvas [data-person]').length === 12 && $('[data-quick-age]'));
  $('[data-tool=undo]').click(); await tick();
  $('[data-tab=fam]').click(); await tick();
  $('[data-tie-type=conflict]').click(); await tick();
  const other = all('[data-person]').find((x) => !x.classList.contains('sel'));
  other.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await tick();
  ok('relationship added from the panel', $('[data-tie-row]') && $('.canvas [data-tie=conflict]') && $('#sheet').textContent.includes('Conflict'));
  for (const k of TIES) {
    all('[data-person]').find((x) => x.classList.contains('sel')) || all('[data-person]')[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await tick();
    const who = all('[data-person]').filter((x) => !x.classList.contains('sel'))[TIES.indexOf(k) + 1];
    $(`[data-tie-type=${k}]`).click(); await tick();
    who.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await tick(); await tick();
    ok(`adding "${k}" on screen`, $(`.canvas [data-tie=${k}]`));
    if (!$('.canvas')) return out;
  }
  $('[data-new-home]').click(); await tick();
  all('[data-person]').slice(0, 2).forEach((x) => x.setAttribute('data-t', '1'));
  for (const x of all('[data-t]')) { x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await tick(); }
  $('[data-home-done]').click(); await tick();
  ok('household added by tapping', $('.canvas [data-home]') && $('#sheet').textContent.includes('Home 1'));
  $('.canvas .line').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await tick();
  ok('tapping a household edge opens it', $('[data-home-bar]'));
  [...$('[data-home-bar]').querySelectorAll('button')].find((x) => x.textContent === 'Cancel').click(); await tick();
  all('.canvas .line').find((x) => x.getAttribute('data-line')[0] === 'r' && x.getAttribute('aria-label').startsWith('Conflict')).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await tick();
  $('[data-set-tie=close]').click(); await tick();
  ok('relationship changed by tapping its line', $('[data-line-panel]') && $('[data-set-tie=close]').getAttribute('aria-pressed') === 'true');
  all('.canvas .line').find((x) => x.getAttribute('data-line')[0] === 'u').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await tick();
  ok('partner line opens the partner details', $('[data-line-panel]').textContent.includes('Divorced'));
  $('[data-tool=export]').click(); await tick();
  ok('print preview shows the full record first', $('[data-preview]').textContent.includes('Home 1') && $('#sheet').textContent.includes('Home 1'));
  [...$('[role=dialog]').querySelectorAll('button')].find((x) => x.textContent === 'Shareable').click(); await tick();
  ok('shareable version is what gets printed', !$('[data-preview]').textContent.includes('Home 1') && !$('#sheet').textContent.includes('Home 1') && !$('#sheet [data-tie]'));
  return out;
};
