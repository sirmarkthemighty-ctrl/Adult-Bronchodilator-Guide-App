const { useState, useEffect, useMemo, useRef, useCallback } = React;

/* ---------- Icons ---------- */
const Icon = ({ d, className = 'w-4 h-4' }) => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">{d.split('|').map((p, i) => <path key={i} d={p} />)}</svg>);
const I = {
  undo: 'M3 7v6h6|M3 13a9 9 0 1 0 3-7.7L3 8', redo: 'M21 7v6h-6|M21 13a9 9 0 1 1-3-7.7L21 8',
  plus: 'M12 5v14|M5 12h14', minus: 'M5 12h14', fit: 'M8 3H5a2 2 0 0 0-2 2v3|M21 8V5a2 2 0 0 0-2-2h-3|M3 16v3a2 2 0 0 0 2 2h3|M16 21h3a2 2 0 0 0 2-2v-3',
  x: 'M18 6 6 18|M6 6l12 12', open: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  save: 'M12 3v12|M7 10l5 5 5-5|M5 21h14', image: 'M3 5h18v14H3z|M3 16l5-5 4 4 3-3 6 6', print: 'M6 9V3h12v6|M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2|M6 14h12v7H6z',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20|M12 16v-4|M12 8h.01', edit: 'M12 20h9|M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z', file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z|M14 2v6h6',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8|M12 2v2|M12 20v2|M4.9 4.9l1.4 1.4|M17.7 17.7l1.4 1.4|M2 12h2|M20 12h2|M6.3 17.7l-1.4 1.4|M19.1 4.9l-1.4 1.4', moon: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z',
  home: 'M3 11l9-8 9 8|M5 9.5V21h14V9.5|M10 21v-6h4v6',
  left: 'M15 18l-6-6 6-6', right: 'M9 18l6-6-6-6', trash: 'M3 6h18|M8 6V4h8v2|M19 6l-1 14H6L5 6', link: 'M9 12h6|M8 7H7a5 5 0 0 0 0 10h1|M16 7h1a5 5 0 0 1 0 10h-1',
};

/* ---------- Dark theme layer (Bedside UI: remaps the light classes when <html> is .dark) ---------- */
(() => {
  const tints = { indigo: ['165,180,252', '129,140,248', '99,102,241'], rose: ['253,164,175', '251,113,133', '244,63,94'], amber: ['252,211,77', '251,191,36', '245,158,11'] };
  const rules = [];
  const add = (cls, decl, hover) => rules.push(`html.dark .${cls.replace(/[:/]/g, (m) => '\\' + m)}${hover ? ':hover' : ''}{${decl}}`);
  Object.entries({
    'bg-white': 'background-color:#151f32', 'bg-slate-50': 'background-color:#101a2b', 'bg-slate-100': 'background-color:#0b1220',
    'text-slate-900': 'color:#f1f5f9', 'text-slate-800': 'color:#e2e8f0', 'text-slate-700': 'color:#cbd5e1', 'text-slate-600': 'color:#a8b4c6', 'text-slate-500': 'color:#94a3b8',
    'border-slate-100': 'border-color:#1d2940', 'border-slate-200': 'border-color:#263449', 'border-slate-300': 'border-color:#33435c',
  }).forEach(([c, v]) => add(c, v));
  add('hover:bg-slate-50', 'background-color:#1b2740', true);
  add('hover:bg-slate-100', 'background-color:#1f2c45', true);
  Object.entries(tints).forEach(([f, [c300, c400, c500]]) => {
    add(`bg-${f}-50`, `background-color:rgba(${c500},.12)`);
    add(`hover:bg-${f}-100`, `background-color:rgba(${c500},.26)`, true);
    add(`border-${f}-200`, `border-color:rgba(${c500},.35)`);
    add(`text-${f}-600`, `color:rgb(${c400})`);
    ['700', '800'].forEach((s) => add(`text-${f}-${s}`, `color:rgb(${c300})`));
  });
  const el = document.createElement('style');
  el.id = 'dark-theme-layer';
  el.textContent = rules.join('\n');
  document.head.appendChild(el);
})();

/* ---------- Text ---------- */
const TEXT = {
  en: {
    title: 'Pedigree', newF: 'New', open: 'Open', save: 'Save', image: 'Image', print: 'Print', details: 'Details', key: 'Key', undo: 'Undo', redo: 'Redo',
    toLight: 'Light mode', toDark: 'Dark mode', zoomIn: 'Zoom in', zoomOut: 'Zoom out', fit: 'Fit to screen', close: 'Close', canvas: 'Pedigree drawing',
    hint: 'Tap a person to add relatives or details', linkHint: 'Tap the partner of', cancel: 'Cancel',
    addRel: 'Add relative', parents: 'Parents', partner: 'Partner', brother: 'Brother', sister: 'Sister', son: 'Son', daughter: 'Daughter', twin: 'Twin', pregnancy: 'Pregnancy',
    childWith: 'Child with', sex: 'Sex', M: 'Male', F: 'Female', U: 'Unknown', status: 'Status',
    alive: 'Living', dead: 'Deceased', preg: 'Pregnancy', sb: 'Stillbirth', sab: 'Miscarriage', top: 'Termination', ect: 'Ectopic',
    age: 'Age', ageDead: 'Age at death', ageGest: 'Gestation', agePh: '45 or 3 mo', gestPh: '12 wk', name: 'Initials or first name', eth: 'Ethnicity', place: 'Residence', study: 'Study participant', studyK: '* = willing to join the study', degree: 'Relationship', degreePh: 'e.g. 2nd cousins', childK: 'No children: c = by choice, i = infertility',
    conditions: 'Affected by', addCond: 'Add condition', addCondPh: 'e.g. breast cancer', onset: 'Age at diagnosis', add: 'Add', maxCond: 'Up to 4 conditions per pedigree', removeCond: 'Remove condition from the pedigree',
    gene: 'Gene status', none: 'None', carrier: 'Carrier', presym: 'Presymptomatic', notes: 'Notes', notesPh: 'Cause of death, test result',
    more: 'More', role: 'Role', proband: 'Proband', makeProband: 'Set as proband', consultand: 'Consultand', adopted: 'Adoption', in: 'Adopted in', out: 'Adopted out', count: 'Number of people in this symbol',
    order: 'Birth order', earlier: 'Move left', later: 'Move right', zyg: 'Twin type', mz: 'Identical', dz: 'Fraternal',
    withP: 'Partner', pStatus: 'Partner status', together: 'Married', cohab: 'Living together', sep: 'Separated', div: 'Divorced', ties: 'Relationship with another person', tieHint: { any: 'Tap the person they have this relationship with:', abuse: 'Tap the person who is harmed by' }, close: 'Close', fused: 'Very close', distant: 'Distant', conflict: 'Conflict', closeConflict: 'Close but in conflict', cutoff: 'Cut off', abuse: 'Abuse', abuseBy: 'Abuse by this person', by: 'by', tieDel: 'Remove relationship', household: 'Household', homes: 'Lives in', newHome: 'New household', homeHint: 'Circle the people in this home, or tap each one', homeName: 'Household name', homeN: (n) => `Home ${n}`, chosen: (n) => `${n} selected`, homeK: 'People living in the same home', consang: 'Consanguineous', childless: 'No children', choice: 'By choice', infertile: 'Infertile', linkP: 'Link to a person already drawn',
    clear: 'Clear details', del: 'Delete', delMore: (n) => `Delete (${n} people)`, removed: (n) => (n === 1 ? 'Deleted 1 person' : `Deleted ${n} people`), linkBad: 'These two cannot be linked as partners',
    quick: 'New pedigree', quickSub: 'Enter the family size. You can change everything later.', patient: 'Patient (proband)', brothers: 'Brothers', sisters: 'Sisters', sons: 'Sons', daughters: 'Daughters',
    gp: 'Include grandparents', pUncles: "Father's brothers", pAunts: "Father's sisters", mUncles: "Mother's brothers", mAunts: "Mother's sisters", create: 'Draw pedigree', replace: 'This replaces the current drawing. You can undo it.',
    dTitle: 'Family or reference', dInf: 'Informant', dRec: 'Recorded by', dDate: 'Date', dHint: 'Printed on the sheet and the image.', showNames: 'Show names', showRel: 'Show relationship to the proband', moreRel: 'More relatives', side0: "Father's side", side1: "Mother's side", gparents: 'Grandparents', uncle: 'Uncle', aunt: 'Aunt', halfB: 'Half-brother', halfS: 'Half-sister', done: 'Done',
    bad: 'This file is not a pedigree saved from this tool', opened: 'Pedigree opened', saved: 'File saved', imgFail: 'The image could not be made. Use Print instead.', png: 'PNG image', svg: 'SVG (editable)',
    privacy: 'Nothing is uploaded. The drawing stays in this browser tab until you close it, so save a file to keep it.',
    disc: 'Drawing aid for healthcare professionals. Check the pedigree against the history before using it.',
    keySource: 'Symbols follow common pedigree conventions. Reference:', couple: 'Married or partners', consL: 'Consanguineous', twinsMz: 'Identical twins', twinsDz: 'Fraternal twins', unkTwin: 'Twins, type unknown', affected: 'Affected', several: 'Several people', probandK: 'Proband (P): first affected person to seek care', consK: 'Consultand: person asking for advice', adoptK: 'Adopted (dashed line = adopted in)', numK: 'Roman numeral = generation, number = person',
    kin: { '1,1': 'siblings', '1,2': 'uncle/aunt and niece/nephew', '2,2': '1st cousins', '2,3': '1st cousins once removed', '3,3': '2nd cousins', '3,4': '2nd cousins once removed', '4,4': '3rd cousins' }, related: 'related',
    dxAt: 'dx', yr: 'y', dAt: 'd.',
  },
  th: {
    title: 'พงศาวลี', newF: 'สร้างใหม่', open: 'เปิด', save: 'บันทึก', image: 'รูปภาพ', print: 'พิมพ์', details: 'รายละเอียด', key: 'สัญลักษณ์', undo: 'เลิกทำ', redo: 'ทำซ้ำ',
    toLight: 'โหมดสว่าง', toDark: 'โหมดมืด', zoomIn: 'ขยาย', zoomOut: 'ย่อ', fit: 'พอดีหน้าจอ', close: 'ปิด', canvas: 'แผนผังพงศาวลี',
    hint: 'แตะที่บุคคลเพื่อเพิ่มญาติหรือข้อมูล', linkHint: 'แตะคู่ของ', cancel: 'ยกเลิก',
    addRel: 'เพิ่มญาติ', parents: 'พ่อแม่', partner: 'คู่', brother: 'พี่/น้องชาย', sister: 'พี่/น้องสาว', son: 'ลูกชาย', daughter: 'ลูกสาว', twin: 'แฝด', pregnancy: 'ตั้งครรภ์',
    childWith: 'ลูกกับ', sex: 'เพศ', M: 'ชาย', F: 'หญิง', U: 'ไม่ทราบ', status: 'สถานะ',
    alive: 'มีชีวิต', dead: 'เสียชีวิต', preg: 'ตั้งครรภ์', sb: 'ตายคลอด', sab: 'แท้งเอง', top: 'ยุติการตั้งครรภ์', ect: 'ท้องนอกมดลูก',
    age: 'อายุ', ageDead: 'อายุที่เสียชีวิต', ageGest: 'อายุครรภ์', agePh: '45, 3 เดือน', gestPh: '12 สัปดาห์', name: 'อักษรย่อหรือชื่อต้น', eth: 'เชื้อชาติ', place: 'ที่อยู่ (จังหวัด)', study: 'ร่วมงานวิจัย', studyK: '* = ยินดีร่วมงานวิจัย', degree: 'ความเกี่ยวข้อง', degreePh: 'เช่น 2nd cousins', childK: 'ไม่มีบุตร: c = โดยตั้งใจ, i = มีบุตรยาก',
    conditions: 'เป็นโรค', addCond: 'เพิ่มโรค', addCondPh: 'เช่น มะเร็งเต้านม', onset: 'อายุที่วินิจฉัย', add: 'เพิ่ม', maxCond: 'ไม่เกิน 4 โรคต่อหนึ่งแผนผัง', removeCond: 'ลบโรคนี้ออกจากแผนผัง',
    gene: 'สถานะยีน', none: 'ไม่มี', carrier: 'พาหะ', presym: 'มียีน ยังไม่มีอาการ', notes: 'หมายเหตุ', notesPh: 'สาเหตุการเสียชีวิต ผลตรวจ',
    more: 'เพิ่มเติม', role: 'บทบาท', proband: 'Proband', makeProband: 'ตั้งเป็น proband', consultand: 'ผู้ขอคำปรึกษา', adopted: 'บุตรบุญธรรม', in: 'รับเข้ามา', out: 'ยกให้ผู้อื่น', count: 'จำนวนคนในสัญลักษณ์นี้',
    order: 'ลำดับการเกิด', earlier: 'เลื่อนซ้าย', later: 'เลื่อนขวา', zyg: 'ชนิดแฝด', mz: 'แฝดเหมือน', dz: 'แฝดต่างไข่',
    withP: 'คู่', pStatus: 'สถานะคู่', together: 'แต่งงาน', cohab: 'อยู่กินด้วยกัน', sep: 'แยกกันอยู่', div: 'หย่า', ties: 'ความสัมพันธ์กับบุคคลอื่น', tieHint: { any: 'แตะคนที่มีความสัมพันธ์นี้กับ', abuse: 'แตะผู้ที่ถูกกระทำโดย' }, close: 'ใกล้ชิด', fused: 'ใกล้ชิดมาก', distant: 'ห่างเหิน', conflict: 'ขัดแย้ง', closeConflict: 'ใกล้ชิดแต่ขัดแย้ง', cutoff: 'ตัดขาด', abuse: 'ทำร้าย', abuseBy: 'คนนี้เป็นผู้ทำร้าย', by: 'โดย', tieDel: 'ลบความสัมพันธ์', household: 'ครัวเรือน', homes: 'อาศัยอยู่ใน', newHome: 'เพิ่มครัวเรือน', homeHint: 'วาดวงรอบคนที่อยู่บ้านเดียวกัน หรือแตะทีละคน', homeName: 'ชื่อครัวเรือน', homeN: (n) => `บ้าน ${n}`, chosen: (n) => `เลือก ${n} คน`, homeK: 'คนที่อยู่บ้านเดียวกัน', consang: 'แต่งงานในเครือญาติ', childless: 'ไม่มีบุตร', choice: 'โดยตั้งใจ', infertile: 'มีบุตรยาก', linkP: 'เชื่อมกับคนที่อยู่ในแผนผังแล้ว',
    clear: 'ล้างข้อมูล', del: 'ลบ', delMore: (n) => `ลบ (${n} คน)`, removed: (n) => `ลบแล้ว ${n} คน`, linkBad: 'เชื่อมสองคนนี้เป็นคู่กันไม่ได้',
    quick: 'สร้างพงศาวลีใหม่', quickSub: 'ใส่จำนวนคนในครอบครัว แก้ไขภายหลังได้ทั้งหมด', patient: 'ผู้ป่วย (proband)', brothers: 'พี่/น้องชาย', sisters: 'พี่/น้องสาว', sons: 'ลูกชาย', daughters: 'ลูกสาว',
    gp: 'รวมปู่ย่าตายาย', pUncles: 'พี่/น้องชายของพ่อ', pAunts: 'พี่/น้องสาวของพ่อ', mUncles: 'พี่/น้องชายของแม่', mAunts: 'พี่/น้องสาวของแม่', create: 'วาดพงศาวลี', replace: 'แผนผังปัจจุบันจะถูกแทนที่ กดเลิกทำได้',
    dTitle: 'ครอบครัวหรือเลขอ้างอิง', dInf: 'ผู้ให้ประวัติ', dRec: 'ผู้บันทึก', dDate: 'วันที่', dHint: 'แสดงในเอกสารที่พิมพ์และรูปภาพ', showNames: 'แสดงชื่อ', showRel: 'แสดงความสัมพันธ์กับ proband', moreRel: 'ญาติอื่น', side0: 'ฝ่ายพ่อ', side1: 'ฝ่ายแม่', gparents: 'ปู่ย่า/ตายาย', uncle: 'ลุง/อา/น้าชาย', aunt: 'ป้า/อา/น้าหญิง', halfB: 'พี่/น้องชายต่างพ่อแม่', halfS: 'พี่/น้องสาวต่างพ่อแม่', done: 'เสร็จ',
    bad: 'ไฟล์นี้ไม่ใช่พงศาวลีที่บันทึกจากเครื่องมือนี้', opened: 'เปิดพงศาวลีแล้ว', saved: 'บันทึกไฟล์แล้ว', imgFail: 'สร้างรูปภาพไม่สำเร็จ ให้ใช้การพิมพ์แทน', png: 'รูปภาพ PNG', svg: 'SVG (แก้ไขได้)',
    privacy: 'ไม่มีการส่งข้อมูลออก แผนผังอยู่ในแท็บนี้จนกว่าจะปิด ให้บันทึกไฟล์หากต้องการเก็บไว้',
    disc: 'เครื่องมือช่วยวาดสำหรับบุคลากรทางการแพทย์ ตรวจสอบกับประวัติก่อนนำไปใช้',
    keySource: 'สัญลักษณ์ตามหลักการเขียนพงศาวลีทั่วไป อ้างอิง:', couple: 'คู่', consL: 'แต่งงานในเครือญาติ', twinsMz: 'แฝดเหมือน', twinsDz: 'แฝดต่างไข่', unkTwin: 'แฝด ไม่ทราบชนิด', affected: 'เป็นโรค', several: 'หลายคน', probandK: 'Proband (P): ผู้ป่วยคนแรกที่มารับการรักษา', consK: 'ผู้ขอคำปรึกษา (consultand)', adoptK: 'บุตรบุญธรรม (เส้นประ = รับเข้ามา)', numK: 'เลขโรมัน = รุ่น, ตัวเลข = บุคคล',
    kin: { '1,1': 'พี่น้อง', '1,2': 'ลุงป้าน้าอากับหลาน', '2,2': 'ลูกพี่ลูกน้อง (1st cousins)', '2,3': '1st cousins once removed', '3,3': '2nd cousins', '3,4': '2nd cousins once removed', '4,4': '3rd cousins' }, related: 'เป็นญาติกัน',
    dxAt: 'วินิจฉัย', yr: 'ปี', dAt: 'เสียชีวิต',
  },
};
const REF_URL = 'https://humangenetics.medicine.uiowa.edu/resources/how-draw-pedigree';
const FONT = "'IBM Plex Sans','IBM Plex Sans Thai',-apple-system,'Segoe UI',sans-serif";

const isLoss = (s) => s === 'sb' || s === 'sab' || s === 'top' || s === 'ect';
const withUnit = (v, t) => (/^\d+$/.test(v.trim()) ? `${v.trim()} ${t.yr}` : v.trim());
function labelLines(doc, p, t, showNames, relLang) {
  const out = [];
  const add = (s) => { if (s) out.push(...wrapText(s)); };
  if (relLang) add(relationTo(doc, p.id, relLang));
  if (showNames) add(p.name);
  if (p.status === 'dead') add(`${t.dAt} ${p.age ? withUnit(p.age, t) : ''}`.trim());
  else if (isLoss(p.status)) add(`${{ sb: 'SB', sab: 'SAB', top: 'TOP', ect: 'ECT' }[p.status]} ${p.age}`.trim());
  else if (p.status === 'preg') add(p.age);
  else if (p.age) add(withUnit(p.age, t));
  doc.conditions.forEach((c) => { if (c.id in p.aff) add(`${t.dxAt} ${c.name} ${withUnit(p.aff[c.id], t)}`.trim()); });
  add(p.notes);
  add(p.place);
  return out;
}

/* ---------- Drawing ---------- */
// The part of a symbol that condition i of n fills: all, a half, or a quarter
const sector = (i, n, r) => {
  if (n <= 1) return [-r, -r, 2 * r, 2 * r];
  if (n === 2) return [i ? 0 : -r, -r, r, 2 * r];
  return [[-r, -r], [0, -r], [0, 0], [-r, 0]][i].concat([r, r]);
};
const shapeOf = (p) => {
  const r = SYM / 2;
  if (TRIANGLE[p.status]) return <path d={`M0 ${-r * 0.7}L${r * 0.8} ${r * 0.6}H${-r * 0.8}Z`} />;
  if (p.sex === 'M') return <rect x={-r + 1.5} y={-r + 1.5} width={SYM - 3} height={SYM - 3} />;
  if (p.sex === 'F') return <circle r={r - 1} />;
  return <path d={`M0 ${-r}L${r} 0L0 ${r}L${-r} 0Z`} />;
};
const PersonSymbol = React.memo(function PersonSymbol({ p, conds, uid, ink, paper, proband }) {
  const r = SYM / 2, on = conds.map((c, i) => (c.id in p.aff ? i : -1)).filter((i) => i >= 0);
  const clip = `${uid}-clip`;
  const inner = p.count > 1 ? String(p.count) : p.status === 'preg' ? 'P' : '';
  const covered = on.length && (conds.length === 1 || on.length === conds.length && conds.length !== 3);
  const small = !!TRIANGLE[p.status];
  return (
    <g stroke={ink} strokeWidth="1.8" fill="none" strokeLinejoin="round" strokeLinecap="round">
      <clipPath id={clip}>{shapeOf(p)}</clipPath>
      <g fill={paper} stroke="none">{shapeOf(p)}</g>
      <g clipPath={`url(#${clip})`} stroke="none" fill={ink}>{on.map((i) => { const [x, y, w, h] = sector(i, conds.length, r); return <rect key={i} className="mark" x={x} y={y} width={w} height={h} />; })}</g>
      {conds.length > 1 && on.length > 0 && !small && <g clipPath={`url(#${clip})`} strokeWidth="1"><path d={`M0 ${-r}V${r}${conds.length > 2 ? `M${-r} 0H${r}` : ''}`} /></g>}
      {shapeOf(p)}
      {p.gene === 'carrier' && <circle className="mark" r="4.5" fill={covered ? paper : ink} stroke={paper} strokeWidth={covered ? 0 : 1} />}
      {p.gene === 'presym' && <path className="mark" d={`M0 ${-r + 1}V${r - 1}`} stroke={covered ? paper : ink} strokeWidth="2.4" />}
      {inner && <text textAnchor="middle" y="5.5" fontSize="15" fontWeight="700" fill={covered ? paper : ink} stroke={covered ? 'none' : paper} strokeWidth="3" paintOrder="stroke">{inner}</text>}
      {(p.status === 'dead' || p.status === 'sb' || p.status === 'top') && <path className="mark" d={small ? 'M-19 17L19 -19' : `M${-r - 6} ${r + 6}L${r + 6} ${-r - 6}`} />}
      {p.adopted && <path className="mark" d={`M${-r - 1} ${-r - 5}H${-r - 7}V${r + 5}H${-r - 1}M${r + 1} ${-r - 5}H${r + 7}V${r + 5}H${r + 1}`} />}
      {(proband || p.consultand) && (
        // the arrow comes from the lower left; it sits lower when a death line already ends there
        <g transform={p.status === 'dead' || p.status === 'sb' || p.adopted ? `translate(${-r - (p.adopted ? 9 : 1)},${r - 14})` : `translate(${-r + (p.sex === 'M' || small ? 0 : 4)},${r - (p.sex === 'M' ? 2 : 5)})`}>
          <path d="M-17 11L-3 2" /><path d="M-3 2L-11 2.6L-7.2 8.6Z" fill={ink} strokeWidth="1" />
          {proband && <text x="-26" y="20" fontSize="13" fontWeight="700" fill={ink} stroke="none" textAnchor="middle">P</text>}
        </g>
      )}
    </g>
  );
});

const TIE_COLOR = (type, dark) => (type === 'close' || type === 'fused' ? (dark ? '#34d399' : '#047857') : type === 'distant' || type === 'cutoff' ? (dark ? '#fbbf24' : '#b45309') : dark ? '#fb7185' : '#be123c');
// Each relationship has its own pattern as well as a colour, so it still reads on a black-and-white print
function TieLine({ type, pts, dark }) {
  if (pts.length < 3) return null;
  const n = pts.length, nor = (i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const off = (i, o) => { const [x, y] = nor(i); return `${(pts[i][0] + x * o).toFixed(1)} ${(pts[i][1] + y * o).toFixed(1)}`; };
  const line = (o, i0 = 0, i1 = n) => { let d = ''; for (let i = i0; i < i1; i++) d += (i === i0 ? 'M' : 'L') + off(i, o); return d; };
  const zig = (amp, end = n) => { let d = 'M' + off(0, 0), s = 1; for (let i = 2; i < end - 2; i += 3) { d += 'L' + off(i, amp * s); s = -s; } return d + 'L' + off(end - 1, 0); };
  const c = TIE_COLOR(type, dark), h = n >> 1;
  const d = {
    close: () => line(-2.2) + line(2.2), fused: () => line(-4) + line(0) + line(4), distant: () => line(0), conflict: () => zig(4.5), closeConflict: () => line(-6) + line(6) + zig(4),
    cutoff: () => `${line(0, 0, h - 2)}${line(0, h + 3)}M${off(h - 3, -7)}L${off(h - 3, 7)}M${off(h + 3, -7)}L${off(h + 3, 7)}`, abuse: () => zig(4.5, Math.max(6, n - 4)),
  }[type]();
  return (
    <g fill="none" stroke={c} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" data-tie={type}>
      <path d={d} strokeDasharray={type === 'distant' ? '1 6' : undefined} strokeWidth={type === 'distant' ? 2.6 : 1.8} />
      {type === 'abuse' && <path d={`M${off(n - 1, 0)}L${off(Math.max(0, n - 6), 6)}L${off(Math.max(0, n - 6), -6)}Z`} fill={c} />}
    </g>
  );
}
const TIE_SAMPLE = Array.from({ length: 24 }, (_, i) => [i * 2 - 23, 0]);
const TieIcon = ({ type, dark }) => <svg viewBox="-26 -9 52 18" className="w-11 h-4 shrink-0" aria-hidden="true"><TieLine type={type} pts={TIE_SAMPLE} dark={dark} /></svg>;
const HOME_LINE = (dark) => (dark ? '#94a3b8' : '#475569');

function Home({ m, t, dark, paper, name }) {
  const d = m.loops.map((l) => { const mid = l.map((p, k) => { const q = l[(k + 1) % l.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }); return `M${mid[l.length - 1].map((v) => v.toFixed(1)).join(' ')}` + l.map((p, k) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid[k][0].toFixed(1)} ${mid[k][1].toFixed(1)}`).join('') + 'Z'; }).join('');
  return (
    <g data-home={m.id}>
      {!name && <path d={d} fill={HOME_LINE(dark)} fillOpacity=".08" fillRule="evenodd" stroke={HOME_LINE(dark)} strokeWidth="1.8" strokeDasharray="7 5" />}
      {name && <text x={m.at[0]} y={m.at[1]} opacity={m.o} fontSize="11" fontWeight="700" fill={HOME_LINE(dark)} stroke={paper} strokeWidth="3" paintOrder="stroke">{m.name || t.homeN(m.n + 1)}</text>}
    </g>
  );
}

function Couple({ c, doc, lay, ink, t }) {
  const r = SYM / 2, out = [];
  const dash = c.u.status === 'cohab' ? '6 5' : undefined;
  const lines = (d, dashed) => out.push(<path key={'l' + out.length} d={d} strokeDasharray={dashed ? dash : undefined} />);
  const { l, r: rt } = c;
  if (c.liftY != null) {
    const go = (o) => lines(`M${l.x + 7} ${l.y - r + 2}V${c.liftY + o}H${rt.x - 7}V${rt.y - r + 2}`, true);
    go(0); if (c.consang) out.push(<path key="c2" d={`M${l.x + 7} ${c.liftY - 4}H${rt.x - 7}`} />);
  } else if (l.y === rt.y) {
    (c.consang ? [-2.5, 2.5] : [0]).forEach((o) => lines(`M${l.x + r - 1} ${l.y + o}H${rt.x - r + 1}`, true));
  } else {
    // partners from different generations
    const len = Math.hypot(rt.x - l.x, rt.y - l.y) || 1, ux = (rt.x - l.x) / len, uy = (rt.y - l.y) / len;
    (c.consang ? [-2.5, 2.5] : [0]).forEach((o) => lines(`M${l.x + ux * r - uy * o} ${l.y + uy * r + ux * o}L${rt.x - ux * r - uy * o} ${rt.y - uy * r + ux * o}`, true));
  }
  const my = c.from, k = c.kids;
  // genogram marks: one stroke = separated, two = divorced
  if (c.u.status === 'sep' || c.u.status === 'div') { const sx = (c.dx + rt.x - (c.liftY != null ? 7 : r)) / 2; lines(c.u.status === 'sep' ? `M${sx - 3} ${my + 8}L${sx + 3} ${my - 8}` : `M${sx - 6} ${my + 8}L${sx} ${my - 8}M${sx} ${my + 8}L${sx + 6} ${my - 8}`); }
  if (c.u.childless && !k) {
    const e = my + 34;
    lines(`M${c.dx} ${my}V${e}M${c.dx - 7} ${e + 4}L${c.dx + 5} ${e - 6}M${c.dx - 5} ${e + 8}L${c.dx + 7} ${e - 2}`);
    out.push(<text key="cl" x={c.dx + 11} y={e + 10} fontSize="12" fill={ink} stroke="none">{c.u.childless === 'choice' ? 'c' : 'i'}</text>);
  }
  if (k) {
    lines(`M${c.dx} ${my + (c.consang && c.liftY == null ? 2.5 : 0)}V${k.barY}`);
    if (k.hi > k.lo) lines(`M${k.lo} ${k.barY}H${k.hi}`);
    k.groups.forEach((g) => {
      const pts = g.ids.map((id) => ({ id, ...lay.pos[id] }));
      pts.forEach((q) => {
        const s = doc.people[q.id], top = q.y - (TRIANGLE[s.status] ? r * 0.7 : r) + 1;
        out.push(<path key={'k' + q.id} d={`M${g.x} ${k.barY}L${q.x} ${top}`} strokeDasharray={s.adopted === 'in' ? '5 5' : undefined} />);
      });
      if (g.ids.length > 1 && g.zyg === 'mz') {
        const a = pts.reduce((m, q) => (q.x < m.x ? q : m)), b = pts.reduce((m, q) => (q.x > m.x ? q : m)), f = 0.55;
        lines(`M${g.x + (a.x - g.x) * f} ${k.barY + (a.y - r - k.barY) * f}H${g.x + (b.x - g.x) * f}`);
      }
      if (g.ids.length > 1 && !g.zyg) out.push(<text key={'z' + g.twin} x={g.x} y={k.barY + 21} textAnchor="middle" fontSize="13" fontWeight="700" fill={ink} stroke="none">?</text>);
    });
  }
  // the relationship is written above the line
  const kinText = c.consang && (c.u.degree || (c.kin && (t.kin[c.kin.join(',')] || t.related)));
  const kinLines = kinText ? wrapText(kinText, 11) : [];
  return (
    <g stroke={ink} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={c.o < 1 ? c.o : undefined}>
      {out}
      {kinLines.map((s, i) => <text key={'r' + i} x={c.dx} y={my - 7 - (kinLines.length - 1 - i) * 11} textAnchor="middle" fontSize="10" fill={ink} stroke="none">{s}</text>)}
    </g>
  );
}

function Drawing({ doc, lay, labels, t, ink, paper, uid, sel, onPick, dark }) {
  const conds = doc.conditions;
  const picked = (id) => (sel instanceof Set ? sel.has(id) : sel === id);
  return (
    <g fontFamily={FONT}>
      {lay.homes.map((m) => <Home key={m.id} m={m} t={t} dark={dark} paper={paper} />)}
      {lay.y.map((y, g) => <text key={g} x={lay.box.x + 8} y={y + 5} fontSize="14" fontWeight="600" fill={ink}>{ROMAN[g] || g + 1}</text>)}
      {lay.couples.map((c) => <Couple key={c.id} c={c} doc={doc} lay={lay} ink={ink} t={t} />)}
      {lay.ties.map((m) => <TieLine key={m.id} type={m.type} pts={m.pts} dark={dark} />)}
      {lay.rows.flat().map((id) => {
        const p = doc.people[id], q = lay.pos[id];
        const act = onPick ? {
          role: 'button', tabIndex: 0, 'aria-pressed': picked(id), 'data-person': id,
          'aria-label': [placeName(lay, id), t[p.sex], id === doc.proband ? t.proband : '', t[p.status], p.name, p.age, ...conds.filter((c) => c.id in p.aff).map((c) => c.name)].filter(Boolean).join(', '),
          onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(id); } },
        } : {};
        return (
          <g key={id} transform={`translate(${q.x},${q.y})`} opacity={q.o < 1 ? q.o : undefined} className={onPick ? `person${picked(id) ? ' sel' : ''}` : undefined} {...act}>
            {onPick && <rect x="-32" y="-30" width="64" height="74" fill="transparent" />}
            {onPick && <rect className="halo" x="-30" y="-30" width="60" height="60" rx="14" fill="none" stroke="#6366f1" strokeWidth="2.5" />}
            <PersonSymbol p={p} conds={conds} uid={`${uid}-${id}`} ink={ink} paper={paper} proband={id === doc.proband} />
            {p.study && <text x="24" y="-14" fontSize="18" fontWeight="700" fill={ink} textAnchor="middle" transform={p.status === 'dead' || p.adopted ? 'translate(9,6)' : undefined}>*</text>}
            {p.eth && !parentsOf(doc, id) && <text textAnchor="middle" y={-SYM / 2 - 10} fontSize="11" fill={ink}>{p.eth}</text>}
            <text textAnchor="middle" fill={ink} fontSize="11">
              <tspan x="0" y={SYM / 2 + 18} fontSize="10" fontWeight="700">{placeName(lay, id)}</tspan>
              {labels[id].map((s, i) => <tspan key={i} x="0" y={SYM / 2 + 31 + i * LINE_H}>{s}</tspan>)}
            </text>
          </g>
        );
      })}
      {lay.homes.map((m) => <Home key={m.id} name m={m} t={t} dark={dark} paper={paper} />)}
    </g>
  );
}

const Swatch = ({ i, n, size = 16, ink = 'currentColor' }) => {
  const [x, y, w, h] = sector(i, n, 10);
  return <svg viewBox="-11 -11 22 22" width={size} height={size} className="shrink-0" aria-hidden="true"><rect x={x} y={y} width={w} height={h} fill={ink} /><rect x="-10" y="-10" width="20" height="20" fill="none" stroke={ink} strokeWidth="1.6" /></svg>;
};

// The whole sheet (heading, drawing, legend) in black on white, for print and image export
function Sheet({ doc, lay, labels, t }) {
  const m = doc.meta, W = Math.max(lay.box.w + 40, 640), H0 = 30;
  const head = [[t.dInf, m.informant], [t.dRec, m.recorder], [t.dDate, m.date]].filter((x) => x[1]).map(([a, b]) => `${a}: ${b}`);
  const headLines = wrapText(head.join('   '), Math.floor(W / 6.4));
  const titleLines = m.title ? wrapText(m.title, Math.floor(W / 11)) : [];
  const top = H0 + titleLines.length * 22 + headLines.length * 15;
  let ly = top + lay.box.h + 24;
  const legend = [];
  doc.conditions.forEach((c, i) => { const lines = wrapText(c.name, Math.floor(W / 6.8)); legend.push({ i, lines, y: ly }); ly += lines.length * 15 + 6; });
  const kinds = TIES.filter((k) => doc.ties.some((x) => x.type === k)), tieAt = ly;
  ly += kinds.length * 20 + (doc.homes.length ? 20 : 0);
  const H = ly + 10;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H} fontFamily={FONT}>
      <rect width={W} height={H} fill="#ffffff" />
      {titleLines.map((s, i) => <text key={i} x="20" y={H0 + i * 22} fontSize="17" fontWeight="700" fill="#0f172a">{s}</text>)}
      {headLines.map((s, i) => <text key={i} x="20" y={H0 + titleLines.length * 22 + i * 15 - 4} fontSize="11" fill="#334155">{s}</text>)}
      <g transform={`translate(${(W - lay.box.w) / 2 - lay.box.x},${top - lay.box.y})`}><Drawing doc={doc} lay={lay} labels={labels} t={t} ink="#0f172a" paper="#ffffff" uid="s" /></g>
      {legend.map(({ i, lines, y }) => {
        const [x, yy, w, h] = sector(i, doc.conditions.length, 7);
        return <g key={i} transform={`translate(28,${y - 4})`}><rect x={x} y={yy} width={w} height={h} fill="#0f172a" /><rect x="-7" y="-7" width="14" height="14" fill="none" stroke="#0f172a" strokeWidth="1.4" />{lines.map((s, k) => <text key={k} x="16" y={4 + k * 15} fontSize="12" fill="#0f172a">{s}</text>)}</g>;
      })}
      {kinds.map((k, i) => <g key={k} transform={`translate(44,${tieAt + i * 20 - 4})`}><TieLine type={k} pts={TIE_SAMPLE} /><text x="32" y="4" fontSize="12" fill="#0f172a">{t[k]}</text></g>)}
      {doc.homes.length > 0 && <g transform={`translate(44,${tieAt + kinds.length * 20 - 4})`}><rect x="-22" y="-7" width="44" height="14" rx="5" fill="none" stroke={HOME_LINE()} strokeWidth="1.6" strokeDasharray="6 4" /><text x="32" y="4" fontSize="12" fill="#0f172a">{t.homeK}</text></g>}
    </svg>
  );
}

/* ---------- Small controls ---------- */
const BTN = 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-sm font-bold text-xs';
const PRIMARY = 'inline-flex items-center justify-center rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm font-bold text-sm px-4 h-10';
const FIELD = 'w-full h-9 rounded-lg border border-slate-300 bg-white text-slate-800 px-2.5 text-base sm:text-sm';
const Label = ({ children }) => <div className="text-[11px] font-bold text-slate-500 mb-1">{children}</div>;
const Seg = ({ label, value, options, onChange }) => (
  <div role="group" aria-label={label}>
    <Label>{label}</Label>
    <div className="flex flex-wrap gap-1.5">
      {options.map(([v, text]) => <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-semibold ${value === v ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>{text}</button>)}
    </div>
  </div>
);
const Input = ({ label, value, onChange, ...rest }) => <label className="block min-w-0"><Label>{label}</Label><input className={FIELD} value={value} onChange={(e) => onChange(e.target.value)} {...rest} /></label>;
const Stepper = ({ label, value, onChange, min = 0, max = 15 }) => (
  <div className="flex items-center justify-between gap-2" role="group" aria-label={label}>
    <span className="text-xs text-slate-700">{label}</span>
    <span className="flex items-center gap-1 shrink-0">
      <button type="button" aria-label={`${label} −`} disabled={value <= min} onClick={() => onChange(value - 1)} className={`${BTN} w-9 h-9`}><Icon d={I.minus} className="w-3.5 h-3.5" /></button>
      <span className="w-6 text-center text-sm font-bold text-slate-800" aria-live="polite">{value}</span>
      <button type="button" aria-label={`${label} +`} disabled={value >= max} onClick={() => onChange(value + 1)} className={`${BTN} w-9 h-9`}><Icon d={I.plus} className="w-3.5 h-3.5" /></button>
    </span>
  </div>
);

function Modal({ title, onClose, t, children, footer }) {
  const box = useRef(null);
  useEffect(() => {
    const back = document.activeElement;
    box.current.focus();
    return () => { const a = document.activeElement; if ((!a || a === document.body) && back && back.isConnected && back.focus) back.focus(); };
  }, []);
  const trap = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
    if (e.key !== 'Tab') return;
    const f = [...box.current.querySelectorAll('button:not(:disabled), input, a[href]')];
    const a = document.activeElement;
    if (e.shiftKey && (a === f[0] || a === box.current)) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  };
  return (
    <div role="dialog" aria-modal="true" aria-label={title} onKeyDown={trap} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }} className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3">
      <div ref={box} tabIndex={-1} style={{ outline: 'none' }} className="bg-white rounded-2xl w-full max-w-md max-h-full flex flex-col">
        <div className="flex items-center justify-between pl-4 pr-2 py-2 border-b border-slate-200">
          <h2 className="text-base font-extrabold text-slate-800">{title}</h2>
          <button onClick={onClose} aria-label={t.close} title={t.close} className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"><Icon d={I.x} /></button>
        </div>
        <div className="overflow-y-auto p-4 space-y-4">{children}</div>
        {footer && <div className="px-4 py-3 border-t border-slate-200 flex justify-end">{footer}</div>}
      </div>
    </div>
  );
}

// Keeps something on screen while it moves away after it has been closed
function Leaving({ children }) {
  const last = useRef(null), [, tick] = useState(0);
  if (children) last.current = children;
  const going = !children && last.current;
  useEffect(() => {
    if (!going) return undefined;
    const id = setTimeout(() => { last.current = null; tick((n) => n + 1); }, calm() ? 0 : 220);
    return () => clearTimeout(id);
  }, [going]);
  return <div className="contents" data-leaving={going ? '' : undefined} aria-hidden={going ? true : undefined}>{children || last.current}</div>;
}

/* ---------- Dialogs ---------- */
function QuickStart({ t, hasWork, onCreate, onClose }) {
  const [q, setQ] = useState({ sex: 'F', brothers: 0, sisters: 0, sons: 0, daughters: 0, grandparents: true, pUncles: 0, pAunts: 0, mUncles: 0, mAunts: 0 });
  const step = (k) => <Stepper key={k} label={t[k]} value={q[k]} onChange={(v) => setQ({ ...q, [k]: v })} />;
  return (
    <Modal title={t.quick} t={t} onClose={onClose} footer={<button className={PRIMARY} data-create onClick={() => onCreate(q)}>{t.create}</button>}>
      <p className="text-xs text-slate-600">{t.quickSub}{hasWork ? ' ' + t.replace : ''}</p>
      <Seg label={t.patient} value={q.sex} options={['F', 'M', 'U'].map((s) => [s, t[s]])} onChange={(sex) => setQ({ ...q, sex })} />
      <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5">{['brothers', 'sisters', 'sons', 'daughters'].map(step)}</div>
      <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 border-t border-slate-200 pt-3">{['pUncles', 'mUncles', 'pAunts', 'mAunts'].map(step)}</div>
      <label className="flex items-center gap-2 text-xs text-slate-700 min-h-[34px]"><input type="checkbox" className="w-4 h-4 accent-indigo-600" checked={q.grandparents} onChange={(e) => setQ({ ...q, grandparents: e.target.checked })} />{t.gp}</label>
      <p className="text-[11px] text-slate-500">{t.privacy}</p>
    </Modal>
  );
}

function KeyModal({ t, dark, onClose }) {
  const P = (o) => ({ ...blankPerson('k', 'M'), ...o });
  const one = [{ id: 'c1' }], ink = 'currentColor', paper = 'transparent';
  const items = [
    [P({}), t.M], [P({ sex: 'F' }), t.F], [P({ sex: 'U' }), t.U], [P({ aff: { c1: '' } }), t.affected, one],
    [P({ sex: 'F', gene: 'carrier' }), t.carrier], [P({ sex: 'F', gene: 'presym' }), t.presym], [P({ status: 'dead' }), t.dead], [P({ sex: 'U', count: 3 }), t.several],
    [P({ sex: 'U', status: 'preg' }), t.preg], [P({ sex: 'U', status: 'sb' }), t.sb + ' (SB)'], [P({ status: 'sab' }), t.sab + ' (SAB)'], [P({ status: 'top' }), t.top + ' (TOP)'],
    [P({ status: 'ect' }), t.ect + ' (ECT)'], [P({ adopted: 'in' }), t.adoptK], [P({ sex: 'F', aff: { c1: '' } }), t.probandK, one, true], [P({ sex: 'F', consultand: true }), t.consK],
  ];
  const line = (d, label) => [<svg viewBox="-40 -26 80 52" className="w-16 h-11 shrink-0" stroke="currentColor" strokeWidth="1.8" fill="none" aria-hidden="true">{d}</svg>, label];
  const pair = <><rect x="-38" y="-9" width="18" height="18" /><circle cx="29" r="9" /></>;
  const tw = <><rect x="-27" y="6" width="16" height="16" /><rect x="11" y="6" width="16" height="16" /><path d="M0 -24V-16L-19 6M0 -16L19 6" /></>;
  const lines = [
    line(<>{pair}<path d="M-20 0H20" /></>, t.couple), line(<>{pair}<path d="M-20 0H20" strokeDasharray="5 4" /></>, t.cohab), line(<>{pair}<path d="M-20 0H20M-3 7L3 -7" /></>, t.sep), line(<>{pair}<path d="M-20 0H20M-5 7L1 -7M1 7L7 -7" /></>, t.div),
    line(<>{pair}<path d="M-20 -2.5H20M-20 2.5H20" /></>, t.consL), line(<><rect x="-38" y="-20" width="16" height="16" /><circle cx="30" cy="-12" r="8" /><path d="M-22 -12H22M0 -12V14M-7 18L5 8M-5 22L7 12" /><text x="11" y="23" fontSize="12" fill="currentColor" stroke="none">c</text></>, t.childK), line(<>{tw}<path d="M-10 -5H10" /></>, t.twinsMz), line(tw, t.twinsDz), line(<>{tw}<text y="2" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor" stroke="none">?</text></>, t.unkTwin),
  ];
  return (
    <Modal title={t.key} t={t} onClose={onClose}>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-slate-800">
        {items.map(([p, label, conds, prob], i) => <div key={i} className="flex items-center gap-2 text-[11px] leading-tight min-w-0"><svg viewBox="-50 -30 80 66" className="w-14 h-12 shrink-0" fontFamily={FONT} aria-hidden="true"><PersonSymbol p={p} conds={conds || []} uid={'key' + i} ink={ink} paper={paper} proband={prob} /></svg><span className="min-w-0">{label}</span></div>)}
        {lines.map(([svg, label], i) => <div key={'l' + i} className="flex items-center gap-1 text-[11px] leading-tight min-w-0">{svg}<span className="min-w-0">{label}</span></div>)}
        {TIES.map((k) => <div key={k} className="flex items-center gap-2 min-h-[28px] text-[11px] leading-tight min-w-0"><TieIcon type={k} dark={dark} /><span className="min-w-0">{t[k]}</span></div>)}
        <div className="flex items-center gap-2 min-h-[28px] text-[11px] leading-tight min-w-0"><svg viewBox="-26 -9 52 18" className="w-11 h-4 shrink-0" aria-hidden="true"><rect x="-24" y="-7" width="48" height="14" rx="5" fill="none" stroke={HOME_LINE(dark)} strokeWidth="1.8" strokeDasharray="6 4" /></svg><span className="min-w-0">{t.homeK}</span></div>
      </div>
      <p className="text-[11px] text-slate-600">{t.numK}. {t.studyK}</p>
      <p className="text-[11px] text-slate-600">{t.keySource} <a className="text-indigo-600 underline" href={REF_URL} target="_blank" rel="noopener noreferrer">University of Iowa, How to Draw a Pedigree</a></p>
      <p className="text-[11px] text-slate-600">{t.disc}</p>
      <p className="text-[11px] text-slate-600">{t.privacy}</p>
      <p className="text-[11px] font-semibold text-slate-600">Made by Warodom Phaenthong, M.D.</p>
    </Modal>
  );
}

function DetailsModal({ t, doc, setMeta, showNames, setShowNames, showRel, setShowRel, onClose }) {
  const f = (k, label, type) => <Input label={label} type={type || 'text'} value={doc.meta[k]} onChange={(v) => setMeta(k, v)} />;
  return (
    <Modal title={t.details} t={t} onClose={onClose} footer={<button className={PRIMARY} onClick={onClose}>{t.done}</button>}>
      <p className="text-xs text-slate-600">{t.dHint}</p>
      {f('title', t.dTitle)}{f('informant', t.dInf)}{f('recorder', t.dRec)}{f('date', t.dDate, 'date')}
      <label className="flex items-center gap-2 text-xs text-slate-700 min-h-[34px]"><input type="checkbox" className="w-4 h-4 accent-indigo-600" checked={showNames} onChange={(e) => setShowNames(e.target.checked)} />{t.showNames}</label>
      <label className="flex items-center gap-2 text-xs text-slate-700 min-h-[34px]"><input type="checkbox" data-show-rel className="w-4 h-4 accent-indigo-600" checked={showRel} onChange={(e) => setShowRel(e.target.checked)} />{t.showRel}</label>
    </Modal>
  );
}

/* ---------- Person panel ---------- */
function Panel({ t, lang, doc, lay, id, act, setField, setUnion, startLink, startTie, editHome, dark, onClose }) {
  const p = doc.people[id], pu = parentsOf(doc, id), us = unionsOf(doc, id);
  const [uid, setUid] = useState('');
  const [cond, setCond] = useState('');
  const body = useRef(null);
  useEffect(() => { setUid(''); setCond(''); if (body.current) body.current.scrollTop = 0; }, [id]);
  const pickU = us.some((u) => u.id === uid) ? uid : us.length ? us[us.length - 1].id : '';
  const mini = (sex, tri) => <svg viewBox="-23 -23 46 46" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="4" aria-hidden="true">{shapeOf({ sex, status: tri || 'alive' })}</svg>;
  const born = p.status === 'alive' || p.status === 'dead';
  const rel = [
    ['parents', <Icon d="M5 12V6h5v6z|M17 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6|M10 9h4|M12 9v9" />, () => act((d) => { addParents(d, id); }), !!pu],
    ['partner', mini(opposite(p.sex)), () => act((d) => { addPartner(d, id); }), !born],
    ['brother', mini('M'), () => act((d) => { addSibling(d, id, 'M'); })],
    ['sister', mini('F'), () => act((d) => { addSibling(d, id, 'F'); })],
    ['son', mini('M'), () => act((d) => { addChild(d, id, 'M', pickU); }), !born],
    ['daughter', mini('F'), () => act((d) => { addChild(d, id, 'F', pickU); }), !born],
    ['twin', <Icon d="M12 4L6 15|M12 4l6 11|M4 15h4v4H4z|M16 15h4v4h-4z" />, () => act((d) => { addTwin(d, id); })],
    ['pregnancy', mini('U'), () => act((d) => { const c = addChild(d, id, 'U', pickU); d.people[c].status = 'preg'; }), !born],
  ];
  const addCond = (e) => {
    e.preventDefault();
    const name = cond.trim();
    if (!name) return;
    act((d) => {
      let c = d.conditions.find((x) => x.name.toLowerCase() === name.toLowerCase());
      if (!c) { c = { id: 'c' + d.next++, name }; d.conditions.push(c); }
      if (!(c.id in d.people[id].aff)) d.people[id].aff[c.id] = '';
    });
    setCond('');
  };
  const gone = id === doc.proband ? 0 : removalSet(doc, id).length;
  return (
    <section aria-label={placeName(lay, id)} data-panel className="side bg-white border-t lg:border-t-0 lg:border-l border-slate-200 shrink-0 h-[46%] lg:h-auto lg:w-80 flex flex-col min-h-0">
      <div className="flex items-center justify-between pl-4 pr-2 py-1.5 border-b border-slate-200 shrink-0">
        <h2 className="text-lg font-extrabold text-slate-800 leading-tight min-w-0">{placeName(lay, id)}<span data-relation className="text-xs font-semibold text-slate-500 ml-2">{id === doc.proband ? t.proband : relationTo(doc, id, lang)}</span></h2>
        <button onClick={onClose} aria-label={t.close} title={t.close} className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"><Icon d={I.x} /></button>
      </div>
      <div ref={body} className="overflow-y-auto p-4 space-y-4 flex-1 min-h-0">
        <div role="group" aria-label={t.addRel}>
          <Label>{t.addRel}</Label>
          <div className="grid grid-cols-4 gap-1.5">
            {rel.map(([k, icon, go, off]) => <button key={k} data-add={k} disabled={off} onClick={go} className="flex flex-col items-center justify-center gap-1 min-h-[52px] rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-bold leading-tight px-0.5 min-w-0">{icon}<span>{t[k]}</span></button>)}
          </div>
          {us.length > 1 && <div className="mt-3"><Seg label={t.childWith} value={pickU} options={us.map((u) => [u.id, placeName(lay, partnerIn(u, id))])} onChange={setUid} /></div>}
          <details className="mt-3" data-more-relatives>
            <summary className="text-xs font-bold text-slate-700 cursor-pointer">{t.moreRel}</summary>
            {[0, 1].map((side) => {
              const par = pu && fatherMother(doc, pu)[side];
              return (
                <div key={side} role="group" aria-label={t['side' + side]} className="pt-2">
                  <Label>{t['side' + side]}</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {[['gparents', (d) => { addGrandparents(d, id, side); }, par && parentsOf(doc, par)], ['uncle', (d) => { addUncleAunt(d, id, side, 'M'); }], ['aunt', (d) => { addUncleAunt(d, id, side, 'F'); }], ['halfB', (d) => { addHalfSibling(d, id, side, 'M'); }], ['halfS', (d) => { addHalfSibling(d, id, side, 'F'); }]].map(([k, go, off]) => <button key={k} data-add={k + side} disabled={!!off} onClick={() => act(go)} className="min-h-[34px] px-2.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold">{t[k]}</button>)}
                  </div>
                </div>
              );
            })}
          </details>
        </div>

        <Seg label={t.sex} value={p.sex} options={['M', 'F', 'U'].map((s) => [s, t[s]])} onChange={(v) => setField(id, 'sex', v)} />
        <Seg label={t.status} value={p.status} options={(us.length ? ['alive', 'dead'] : STATUSES).map((s) => [s, t[s]])} onChange={(v) => setField(id, 'status', v)} />
        <div className="grid grid-cols-2 gap-2">
          <Input label={p.status === 'dead' ? t.ageDead : born ? t.age : t.ageGest} placeholder={born ? t.agePh : t.gestPh} value={p.age} onChange={(v) => setField(id, 'age', v)} maxLength={40} />
          <Input label={t.name} value={p.name} onChange={(v) => setField(id, 'name', v)} maxLength={80} autoComplete="off" />
        </div>

        <div role="group" aria-label={t.conditions}>
          <Label>{t.conditions}</Label>
          <div className="space-y-1.5">
            {doc.conditions.map((c, i) => {
              const on = c.id in p.aff;
              return (
                <div key={c.id} className="flex items-center gap-1.5">
                  <button aria-pressed={on} onClick={() => act((d) => { const a = d.people[id].aff; if (on) delete a[c.id]; else a[c.id] = ''; })} className={`flex-1 min-w-0 flex items-center gap-2 min-h-[36px] px-2.5 py-1 rounded-lg border text-xs font-semibold text-left ${on ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}><Swatch i={i} n={doc.conditions.length} /><span className="min-w-0 break-words">{c.name}</span></button>
                  {on && <input aria-label={`${t.onset}: ${c.name}`} title={t.onset} placeholder={t.age} className={`${FIELD} !w-[4.5rem] shrink-0`} maxLength={20} value={p.aff[c.id]} onChange={(e) => { const v = e.target.value; act((d) => { d.people[id].aff[c.id] = v; }, `${id}.${c.id}`); }} />}
                  <button aria-label={`${t.removeCond}: ${c.name}`} title={t.removeCond} onClick={() => act((d) => { d.conditions = d.conditions.filter((x) => x.id !== c.id); Object.values(d.people).forEach((x) => delete x.aff[c.id]); })} className="w-8 h-9 shrink-0 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"><Icon d={I.x} className="w-3.5 h-3.5" /></button>
                </div>
              );
            })}
            {doc.conditions.length < MAX_CONDITIONS
              ? <form onSubmit={addCond} className="flex gap-1.5"><input data-cond aria-label={t.addCond} placeholder={t.addCondPh} className={FIELD} maxLength={80} value={cond} onChange={(e) => setCond(e.target.value)} /><button className={`${BTN} px-3 shrink-0`}>{t.add}</button></form>
              : <p className="text-[11px] text-slate-500">{t.maxCond}</p>}
          </div>
        </div>

        <Seg label={t.gene} value={p.gene} options={[['', t.none], ['carrier', t.carrier], ['presym', t.presym]]} onChange={(v) => setField(id, 'gene', v)} />
        <Input label={t.notes} placeholder={t.notesPh} value={p.notes} onChange={(v) => setField(id, 'notes', v)} maxLength={200} />
        {!pu && <Input label={t.eth} value={p.eth} onChange={(v) => setField(id, 'eth', v)} maxLength={16} />}

        {us.map((u) => (
          <div key={u.id} className="border-t border-slate-200 pt-3 space-y-3">
            <div>
              <Label>{t.withP} {placeName(lay, partnerIn(u, id))}{kinship(doc, u.a, u.b) ? ` · ${t.kin[kinship(doc, u.a, u.b).join(',')] || t.related}` : ''}</Label>
              <div className="flex flex-wrap gap-1.5">
                {[['consang', isConsang(doc, u), () => setUnion(u.id, 'consang', isConsang(doc, u) ? 'no' : 'yes')]].map(([k, on, go]) => <button key={k} aria-pressed={on} onClick={go} className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-semibold ${on ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>{t[k]}</button>)}
              </div>
            </div>
            <Seg label={t.pStatus} value={u.status} options={UNION_STATUS.map((s) => [s, t[s || 'together']])} onChange={(v) => setUnion(u.id, 'status', v)} />
            {isConsang(doc, u) && !kinship(doc, u.a, u.b) && <Input label={t.degree} placeholder={t.degreePh} value={u.degree} onChange={(v) => act((d) => { d.unions[u.id].degree = v; }, u.id + '.degree')} maxLength={40} />}
            {!u.children.length && <Seg label={t.childless} value={u.childless} options={[['', t.none], ['choice', t.choice], ['infertile', t.infertile]]} onChange={(v) => setUnion(u.id, 'childless', v)} />}
          </div>
        ))}

        <div role="group" aria-label={t.ties} className="border-t border-slate-200 pt-3">
          <Label>{t.ties}</Label>
          {doc.ties.filter((x) => x.a === id || x.b === id).map((x) => { const o = x.a === id ? x.b : x.a, r = relationTo(doc, o, lang); return (
            <div key={x.id} data-tie-row className="flex items-center gap-2 text-xs text-slate-700 min-h-[36px]"><TieIcon type={x.type} dark={dark} /><span className="flex-1 min-w-0"><b>{placeName(lay, o)}</b>{r && ` ${r}`} · {t[x.type]}{x.type === 'abuse' ? ` ${t.by} ${placeName(lay, x.a)}` : ''}</span>
              <button aria-label={`${t.tieDel}: ${placeName(lay, o)}`} title={t.tieDel} onClick={() => act((d) => { setTie(d, x.a, x.b, ''); })} className="w-8 h-9 shrink-0 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"><Icon d={I.x} className="w-3.5 h-3.5" /></button></div>
          ); })}
          <div className="grid grid-cols-2 gap-1.5">{TIES.map((k) => <button key={k} data-tie-type={k} onClick={() => startTie(k)} className="flex items-center gap-1.5 min-h-[38px] px-2 rounded-lg border text-left text-[11px] font-semibold leading-tight bg-white border-slate-200 text-slate-700 hover:bg-slate-50"><TieIcon type={k} dark={dark} /><span className="min-w-0">{k === 'abuse' ? t.abuseBy : t[k]}</span></button>)}</div>
        </div>
        <div role="group" aria-label={t.homes} className="border-t border-slate-200 pt-3">
          <Label>{t.homes}</Label>
          <div className="flex flex-wrap gap-1.5">
            {doc.homes.map((m, i) => { const inn = m.members.includes(id), nm = m.name || t.homeN(i + 1); return (
              <span key={m.id} className="inline-flex max-w-full"><button aria-pressed={inn} onClick={() => act((d) => { saveHome(d, m.id, m.name, inn ? m.members.filter((x) => x !== id) : [...m.members, id]); })} className={`min-h-[34px] px-2.5 rounded-l-lg border text-xs font-semibold break-words min-w-0 ${inn ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>{nm}</button><button onClick={() => editHome(m.id)} aria-label={`${t.homeName}: ${nm}`} title={t.homeName} className="w-9 rounded-r-lg border border-l-0 flex items-center justify-center shrink-0 bg-white border-slate-200 text-slate-700 hover:bg-slate-50"><Icon d={I.edit} className="w-3.5 h-3.5" /></button></span>
            ); })}
            <button data-new-home onClick={() => editHome(null)} className={`${BTN} min-h-[34px] px-2.5`}><Icon d={I.home} className="w-3.5 h-3.5" />{t.newHome}</button>
          </div>
        </div>

        <details className="border-t border-slate-200 pt-3">
          <summary className="text-xs font-bold text-slate-700 cursor-pointer">{t.more}</summary>
          <div className="space-y-4 pt-3">
            {pu && pu.children.length > 1 && <div role="group" aria-label={t.order}><Label>{t.order}</Label><div className="flex gap-1.5">{[[-1, I.left, t.earlier], [1, I.right, t.later]].map(([n, ic, l]) => <button key={n} onClick={() => act((d) => moveSibling(d, id, n))} className={`${BTN} h-9 px-3`}><Icon d={ic} className="w-3.5 h-3.5" />{l}</button>)}</div></div>}
            {p.twin && <Seg label={t.zyg} value={p.zyg} options={[['mz', t.mz], ['dz', t.dz], ['', t.U]]} onChange={(v) => act((d) => Object.values(d.people).forEach((x) => { if (x.twin === p.twin) x.zyg = v; }))} />}
            <div role="group" aria-label={t.role}><Label>{t.role}</Label><div className="flex flex-wrap gap-1.5">
              <button disabled={id === doc.proband} onClick={() => act((d) => { d.proband = id; })} className={`${BTN} h-9 px-3`}>{t.makeProband}</button>
              <button aria-pressed={p.study} onClick={() => setField(id, 'study', !p.study)} className={`h-9 px-3 rounded-lg border text-xs font-bold ${p.study ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>{t.study}</button>
              <button aria-pressed={p.consultand} onClick={() => setField(id, 'consultand', !p.consultand)} className={`h-9 px-3 rounded-lg border text-xs font-bold ${p.consultand ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>{t.consultand}</button>
            </div></div>
            <Input label={t.place} value={p.place} onChange={(v) => setField(id, 'place', v)} maxLength={60} />
            <Seg label={t.adopted} value={p.adopted} options={[['', t.none], ['in', t.in], ['out', t.out]]} onChange={(v) => setField(id, 'adopted', v)} />
            {id !== doc.proband && !us.length && <Stepper label={t.count} value={p.count} min={1} max={99} onChange={(v) => setField(id, 'count', v)} />}
            {born && <button onClick={startLink} className={`${BTN} min-h-[36px] px-3`}><Icon d={I.link} className="w-3.5 h-3.5" />{t.linkP}</button>}
          </div>
        </details>

        <div className="border-t border-slate-200 pt-3 flex flex-wrap gap-1.5">
          <button onClick={() => act((d) => { d.people[id] = { ...blankPerson(id, p.sex), twin: p.twin, zyg: p.zyg }; })} className={`${BTN} h-9 px-3`}>{t.clear}</button>
          {gone > 0 && <button data-delete onClick={() => act((d) => { removePerson(d, id); return null; }, null, t.removed(gone))} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"><Icon d={I.trash} className="w-3.5 h-3.5" />{gone > 1 ? t.delMore(gone) : t.del}</button>}
        </div>
      </div>
    </section>
  );
}

/* ---------- Canvas with pan and zoom ---------- */
const calm = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
// Moves from what is on screen now to the target. A new target takes over mid-way without a jump.
function useGlide(target, sig, ms, mix, instant) {
  const s = useRef(null), [, tick] = useState(0), now = performance.now();
  if (!s.current) s.current = { sig, from: null, t0: 0, shown: target };
  const m = s.current;
  if (m.sig !== sig) { m.sig = sig; m.from = instant || calm() ? null : m.shown; m.t0 = now; }
  const p = m.from ? Math.min(1, (now - m.t0) / ms) : 1;
  if (p >= 1) m.from = null;
  m.shown = p >= 1 ? target : mix(m.from, target, p);
  useEffect(() => { if (!s.current.from) return undefined; const id = requestAnimationFrame(() => tick((n) => n + 1)); return () => cancelAnimationFrame(id); });
  return m.shown;
}
const mixView = (a, b, p) => { const q = easeInOut(p); return { k: lerp(a.k, b.k, q), x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q) }; };

function Canvas({ doc, lay, labels, t, dark, sel, onPick, onClear, linking, onLasso, onHousehold }) {
  const wrap = useRef(null), ptr = useRef(new Map()), drag = useRef(null);
  const [size, setSize] = useState([0, 0]);
  const [view, setView] = useState(null); // null = fitted; otherwise {k, x, y} set by the user
  const [loop, setLoop] = useState(null);
  const { box } = lay;
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize([e.contentRect.width, e.contentRect.height]));
    ro.observe(wrap.current);
    return () => ro.disconnect();
  }, []);
  const [W, H] = size;
  const fitted = useMemo(() => {
    // on a wide screen the drawing starts to the right of the relationship legend
    const side = W > 800 && doc.ties.length ? 176 : 0, WW = W - side;
    const pad = 12, k0 = Math.min((WW - pad * 2) / box.w, (H - pad * 2) / box.h, 1.4);
    // big families stay readable: stop shrinking and keep the selected person (or the proband) in view
    const k = Math.max(k0, 0.55), c = lay.pos[sel] || lay.pos[doc.proband];
    const axis = (len, b0, bl, at) => (bl * k <= len ? (len - bl * k) / 2 - b0 * k : Math.min(pad - b0 * k, Math.max(len - pad - (b0 + bl) * k, len / 2 - at * k)));
    return { k, x: side + axis(WW, box.x, box.w, c.x), y: axis(H, box.y, box.h, c.y) };
  }, [W, H, box.x, box.y, box.w, box.h, sel, lay, doc]);
  // buttons and fitting glide; fingers, mouse and wheel stay directly under the hand
  const goal = view || fitted, hand = useRef(false), seen = useRef(false);
  const v = useGlide(goal, `${goal.k},${goal.x},${goal.y}`, 420, mixView, hand.current || !seen.current);
  hand.current = false;
  seen.current = W > 0;
  const cur = useRef(v), aim = useRef(goal);
  cur.current = v; aim.current = goal;
  const move1 = useGlide(lay, lay.sig, 900, (a, b, p) => mixLayout(doc, a, b, p));
  const byHand = (c) => { hand.current = true; setView(c); };
  const zoomAt = useCallback((f, px, py, glide) => { const c = glide ? aim.current : cur.current, k = Math.min(4, Math.max(0.1, c.k * f)), r = k / c.k; hand.current = !glide; setView({ k, x: px - (px - c.x) * r, y: py - (py - c.y) * r }); }, []);
  // keep a newly selected person on screen after the user has moved the view
  useEffect(() => {
    const p = lay.pos[sel];
    if (!p || !W) return;
    setView((c) => {
      if (!c) return c;
      const sx = p.x * c.k + c.x, sy = p.y * c.k + c.y, m = 40;
      if (sx > m && sx < W - m && sy > m && sy < H - m) return c;
      return { ...c, x: W / 2 - p.x * c.k, y: H / 2 - p.y * c.k };
    });
  }, [sel, lay, W, H]);
  useEffect(() => { setView(null); }, [doc.fitKey]);
  useEffect(() => {
    const el = wrap.current;
    const wheel = (e) => {
      e.preventDefault();
      const b = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) >= 50) zoomAt(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.004), e.clientX - b.left, e.clientY - b.top);
      else { const c = cur.current; byHand({ ...c, x: c.x - e.deltaX, y: c.y - e.deltaY }); }
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [zoomAt]);
  const down = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    ptr.current.set(e.pointerId, [e.clientX, e.clientY]);
    const g = e.target.closest('[data-person]');
    if (ptr.current.size === 1) drag.current = { x: e.clientX, y: e.clientY, moved: false, hit: g && g.getAttribute('data-person') };
    else if (drag.current) { drag.current.moved = true; drag.current.loop = null; setLoop(null); }
    wrap.current.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    const old = ptr.current.get(e.pointerId), dr = drag.current;
    if (!old || !dr) return;
    const now = [e.clientX, e.clientY];
    if (onLasso && ptr.current.size === 1 && (dr.loop || !dr.moved)) {
      // household mode: one finger draws a circle, two fingers still zoom
      if (!dr.loop && Math.hypot(now[0] - dr.x, now[1] - dr.y) <= 6) return;
      const b = wrap.current.getBoundingClientRect();
      dr.loop = [...(dr.loop || [[dr.x - b.left, dr.y - b.top]]), [now[0] - b.left, now[1] - b.top]];
      dr.moved = true;
      setLoop(dr.loop);
      ptr.current.set(e.pointerId, now);
      return;
    }
    if (ptr.current.size === 2) {
      const other = [...ptr.current.entries()].find(([i]) => i !== e.pointerId)[1], b = wrap.current.getBoundingClientRect();
      const dist = (a) => Math.hypot(a[0] - other[0], a[1] - other[1]) || 1;
      zoomAt(dist(now) / dist(old), (now[0] + other[0]) / 2 - b.left, (now[1] + other[1]) / 2 - b.top);
    } else if (dr.moved || Math.hypot(now[0] - dr.x, now[1] - dr.y) > 6) {
      dr.moved = true;
      const c = cur.current;
      byHand({ ...c, x: c.x + now[0] - old[0], y: c.y + now[1] - old[1] });
    }
    ptr.current.set(e.pointerId, now);
  };
  const up = (e) => {
    if (!ptr.current.delete(e.pointerId) || ptr.current.size) return;
    const dr = drag.current;
    drag.current = null;
    setLoop(null);
    if (e.type === 'pointerup' && dr && dr.loop && onLasso) { const c = cur.current; onLasso(Object.keys(lay.pos).filter((p) => inLoops([dr.loop], lay.pos[p].x * c.k + c.x, lay.pos[p].y * c.k + c.y))); return; }
    if (e.type === 'pointerup' && dr && !dr.moved) { if (dr.hit) onPick(dr.hit); else onClear(); }
  };
  const ctl = (ic, label, go) => <button onClick={go} aria-label={label} title={label} className={`${BTN} w-9 h-9`}><Icon d={ic} /></button>;
  return (
    <div className="relative flex-1 min-h-0 min-w-0">
      <div ref={wrap} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className={`canvas absolute inset-0 overflow-hidden bg-white ${linking ? 'linking' : ''}`}>
        {W > 0 && <svg width={W} height={H} aria-label={t.canvas} role="group" className="block"><g transform={`translate(${v.x},${v.y}) scale(${v.k})`}><Drawing doc={doc} lay={move1} labels={labels} t={t} ink={dark ? '#e2e8f0' : '#0f172a'} paper={dark ? '#151f32' : '#ffffff'} uid="m" sel={sel} onPick={onPick} dark={dark} /></g>{loop && <path d={`M${loop.map((p) => p.join(' ')).join('L')}Z`} fill="#6366f1" fillOpacity=".1" stroke="#6366f1" strokeWidth="2" />}</svg>}
      </div>
      <div className="absolute right-3 bottom-3 flex flex-col gap-1.5">{!onLasso && <div className="md:hidden">{ctl(I.home, t.household, onHousehold)}</div>}<div className={`${sel ? 'hidden lg:flex' : 'flex'} flex-col gap-1.5`}>{ctl(I.plus, t.zoomIn, () => zoomAt(1.25, W / 2, H / 2, true))}{ctl(I.minus, t.zoomOut, () => zoomAt(0.8, W / 2, H / 2, true))}</div>{ctl(I.fit, t.fit, () => setView(null))}</div>
      {(doc.conditions.length > 0 || doc.ties.length > 0) && !onLasso && <ul className={`${sel || !doc.conditions.length ? 'hidden lg:block' : ''} absolute left-3 bottom-3 max-w-[60%] space-y-1 bg-white rounded-lg border border-slate-200 px-2.5 py-2 pointer-events-none text-slate-800`}>{doc.conditions.map((c, i) => <li key={c.id} className="flex items-center gap-2 text-[11px]"><Swatch i={i} n={doc.conditions.length} size={14} /><span className="min-w-0 break-words">{c.name}</span></li>)}{TIES.filter((k) => doc.ties.some((x) => x.type === k)).map((k) => <li key={k} className="hidden lg:flex items-center gap-2 text-[11px]"><TieIcon type={k} dark={dark} /><span className="min-w-0 break-words">{t[k]}</span></li>)}</ul>}
    </div>
  );
}

/* ---------- App ---------- */
const store = (area, k, v) => { try { if (v === undefined) return window[area].getItem(k); window[area].setItem(k, v); } catch (e) {} return null; };
const today = () => { const n = new Date(); return new Date(n - n.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const download = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
let fitSeq = 0;
const refit = (d) => { d.fitKey = ++fitSeq; return d; };

function App() {
  const [lang, setLang] = useState(() => (store('localStorage', 'ped-lang') === 'th' ? 'th' : 'en'));
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const [showNames, setShowNames] = useState(true);
  const [showRel, setShowRel] = useState(() => store('localStorage', 'ped-show-rel') === '1');
  const t = TEXT[lang];
  const saved = useMemo(() => { try { return parseDoc(store('sessionStorage', 'ped-doc')); } catch (e) { return null; } }, []);
  const [h, setH] = useState(() => { const d = saved || newDoc(); if (!saved) d.meta.date = today(); return { past: [], doc: refit(d), next: [], tag: null }; });
  const [sel, setSel] = useState(null);
  const [dlg, setDlg] = useState(saved ? null : 'new');
  const [link, setLink] = useState(null);
  const [home, setHome] = useState(null); // household being drawn: {id, name, members}
  const [toast, setToast] = useState(null);
  const [menu, setMenu] = useState(false);
  const file = useRef(null), dirty = useRef(false), live = useRef(h);
  live.current = h;
  const doc = h.doc;
  const picked = doc.people[sel] ? sel : null;

  const say = (text) => setToast({ text, k: Date.now() });
  useEffect(() => { if (!toast) return undefined; const id = setTimeout(() => setToast(null), 5000); return () => clearTimeout(id); }, [toast]);
  // One change = one undo step; typing in the same box (same tag) counts as one change
  const act = (fn, tag, msg) => {
    const cur = live.current, d = cloneDoc(cur.doc), r = fn(d);
    if (r === false) return false;
    const join = tag && cur.tag === tag;
    live.current = { past: join ? cur.past : [...cur.past.slice(-99), cur.doc], doc: d, next: [], tag: tag || null };
    setH(live.current);
    dirty.current = true;
    if (typeof r === 'string') setSel(r); else if (r === null) setSel(null);
    if (msg) say(msg);
    return true;
  };
  const load = (d) => { act(() => {}); live.current = { ...live.current, doc: refit(d) }; setH(live.current); setLink(null); setHome(null); };
  const undo = () => { const c = live.current; if (c.past.length) { dirty.current = true; setToast(null); setLink(null); setHome(null); setH({ past: c.past.slice(0, -1), doc: c.past[c.past.length - 1], next: [c.doc, ...c.next], tag: null }); } };
  const redo = () => { const c = live.current; if (c.next.length) { dirty.current = true; setLink(null); setHome(null); setH({ past: [...c.past, c.doc], doc: c.next[0], next: c.next.slice(1), tag: null }); } };
  const setField = (id, k, v) => act((d) => { d.people[id][k] = v; if (k === 'status' && TRIANGLE[v]) d.people[id].count = 1; }, ['age', 'name', 'notes', 'eth', 'place'].includes(k) ? `${id}.${k}` : null);
  const setUnion = (id, k, v) => act((d) => { d.unions[id][k] = v; });

  useEffect(() => { store('sessionStorage', 'ped-doc', JSON.stringify(doc)); }, [doc]);
  useEffect(() => { document.documentElement.lang = lang; store('localStorage', 'ped-lang', lang); }, [lang]);
  useEffect(() => { const f = (e) => { if (dirty.current) { e.preventDefault(); e.returnValue = ''; } }; window.addEventListener('beforeunload', f); return () => window.removeEventListener('beforeunload', f); }, []);
  useEffect(() => {
    const key = (e) => {
      if (dlg) return;
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if (e.key === 'Escape') { if (menu) setMenu(false); else if (home) setHome(null); else if (link) setLink(null); else setSel(null); return; }
      if (typing || !(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      if (k === 'y') { e.preventDefault(); redo(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const labels = useMemo(() => Object.fromEntries(Object.values(doc.people).map((p) => [p.id, labelLines(doc, p, t, showNames, showRel && lang)])), [doc, t, showNames, showRel, lang]);
  // Typing changes labels, not positions, but line counts move the rows
  const shown = useMemo(() => { if (!home) return doc; const d = { ...doc, homes: doc.homes.map((m) => ({ ...m })) }; saveHome(d, home.id, home.name, [...home.members]); return d; }, [doc, home]);
  const lay = useMemo(() => layout(shown, labels), [shown, labels]);
  const editHome = (id) => { const m = doc.homes.find((x) => x.id === id); setLink(null); setHome({ id, name: m ? m.name : '', members: new Set(m ? m.members : []) }); };
  const endHome = (members) => { act((d) => { saveHome(d, home.id, home.name.trim(), members); }); setHome(null); };

  const pick = (id) => {
    if (home) { const m = new Set(home.members); if (!m.delete(id)) m.add(id); setHome({ ...home, members: m }); return; }
    if (!link) { setSel(id); return; }
    if (id === link.from) return;
    if (!act((d) => (link.type ? setTie(d, link.from, id, link.type) : linkPartners(d, link.from, id)) && link.from)) say(t.linkBad);
    setLink(null);
  };
  const toggleTheme = () => { const n = !dark, el = document.documentElement; el.classList.add('theme-fade'); setTimeout(() => el.classList.remove('theme-fade'), 400); setDark(n); document.documentElement.classList.toggle('dark', n); store('localStorage', 'bdg-theme', n ? 'dark' : 'light'); };
  const saveFile = () => { const { fitKey, ...d } = doc; download(new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' }), `pedigree-${today()}.json`); dirty.current = false; say(t.saved); };
  const openFile = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try { const d = parseDoc(await f.text()); load(d); setSel(null); dirty.current = false; say(t.opened); } catch (err) { say(t.bad); }
  };
  const exportImage = async (kind) => {
    setMenu(false);
    const svg = document.querySelector('#sheet svg');
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml;charset=utf-8' });
    if (kind === 'svg') { download(blob, `pedigree-${today()}.svg`); return; }
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
      const w = +svg.getAttribute('width'), hh = +svg.getAttribute('height'), k = Math.min(3, 8000 / Math.max(w, hh));
      const c = document.createElement('canvas');
      c.width = Math.round(w * k); c.height = Math.round(hh * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const png = await new Promise((ok) => c.toBlob(ok, 'image/png'));
      if (!png) throw new Error('no image');
      download(png, `pedigree-${today()}.png`);
    } catch (err) { say(t.imgFail); } finally { URL.revokeObjectURL(url); }
  };

  const tool = (k, ic, go, extra = {}) => <button key={k} data-tool={k} onClick={go} aria-label={t[k]} title={t[k]} className={`${BTN} h-9 min-w-[36px] px-2 md:px-3`} {...extra}><Icon d={ic} /><span className="hidden md:inline">{t[k]}</span></button>;
  return (
    <>
      <div className="app flex flex-col bg-slate-100">
        <header className="flex items-center justify-between gap-2 px-3 pt-2">
          <h1 className="text-lg md:text-xl font-extrabold text-slate-800 leading-tight">{t.title}</h1>
          <div className="flex items-center gap-1.5">
            <button onClick={() => setDlg('key')} data-tool="key" className={`${BTN} h-8 px-2.5`}><Icon d={I.info} className="w-3.5 h-3.5" />{t.key}</button>
            <button onClick={() => setLang(lang === 'en' ? 'th' : 'en')} aria-label={lang === 'en' ? 'ภาษาไทย' : 'English'} className={`${BTN} h-8 px-2.5`}>{lang === 'en' ? 'TH' : 'EN'}</button>
            <button onClick={toggleTheme} aria-label={dark ? t.toLight : t.toDark} title={dark ? t.toLight : t.toDark} className={`${BTN} h-8 w-8 !rounded-full`}><Icon d={dark ? I.sun : I.moon} className="w-3.5 h-3.5" /></button>
          </div>
        </header>
        <div className="flex items-center gap-1 md:gap-1.5 px-3 py-2" role="toolbar" aria-label={t.title}>
          {tool('newF', I.file, () => setDlg('new'))}
          {tool('open', I.open, () => file.current.click())}
          {tool('save', I.save, saveFile)}
          <div className="relative">
            {tool('image', I.image, () => setMenu(!menu), { 'aria-expanded': menu })}
            {menu && <><div className="fixed inset-0 z-30" onClick={() => setMenu(false)} /><div className="menu absolute z-40 left-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-sm p-1 w-36">{['png', 'svg'].map((k) => <button key={k} data-export={k} onClick={() => exportImage(k)} className="block w-full text-left text-xs font-semibold text-slate-700 px-2.5 h-9 rounded hover:bg-slate-100">{t[k]}</button>)}</div></>}
          </div>
          {tool('print', I.print, () => window.print())}
          {tool('details', I.edit, () => setDlg('details'))}
          <span className="hidden md:block">{tool('household', I.home, () => editHome(null))}</span>
          <span className="flex-1" />
          <button onClick={undo} disabled={!h.past.length} aria-label={t.undo} title={`${t.undo} (Ctrl+Z)`} data-tool="undo" className={`${BTN} h-9 w-9`}><Icon d={I.undo} /></button>
          <button onClick={redo} disabled={!h.next.length} aria-label={t.redo} title={`${t.redo} (Ctrl+Y)`} data-tool="redo" className={`${BTN} h-9 w-9`}><Icon d={I.redo} /></button>
          <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={openFile} aria-hidden="true" tabIndex={-1} />
        </div>
        <main className="flex-1 min-h-0 overflow-hidden bg-white flex flex-col lg:flex-row border-t border-slate-200 relative">
          <Canvas doc={doc} lay={lay} labels={labels} t={t} dark={dark} sel={home ? home.members : picked} onPick={pick} onClear={() => { if (!link && !home) setSel(null); }} linking={!!link || !!home} onHousehold={() => editHome(null)} onLasso={home ? (ids) => setHome({ ...home, members: new Set([...home.members, ...ids]) }) : null} />
          {(link || home || !picked) && !toast && <div className="absolute top-3 left-0 right-0 flex justify-center pointer-events-none px-3"><p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-full px-3 py-1.5 flex items-center gap-2" role="status">{home ? t.homeHint : link ? <>{link.type ? t.tieHint[link.type] || `${t[link.type]}: ${t.tieHint.any}` : t.linkHint} {placeName(lay, link.from)}<button className="pointer-events-auto font-bold text-indigo-600 underline" onClick={() => setLink(null)}>{t.cancel}</button></> : t.hint}</p></div>}
          <Leaving>{toast && <div className="toast absolute top-3 left-0 right-0 flex justify-center pointer-events-none px-3 z-20"><p role="status" className="text-xs font-semibold text-slate-800 bg-white border border-slate-300 shadow-sm rounded-full px-4 py-2">{toast.text}</p></div>}</Leaving>
          <Leaving>{home && (
            <form data-home-bar onSubmit={(e) => { e.preventDefault(); endHome([...home.members]); }} className="side shrink-0 lg:w-80 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 p-4 space-y-3">
              <div className="flex items-baseline justify-between"><h2 className="text-lg font-extrabold text-slate-800">{t.household}</h2><span className="text-xs text-slate-600" aria-live="polite">{t.chosen(home.members.size)}</span></div>
              <Input label={t.homeName} placeholder={t.homeN(home.id ? doc.homes.findIndex((m) => m.id === home.id) + 1 : doc.homes.length + 1)} value={home.name} maxLength={40} onChange={(v) => setHome({ ...home, name: v })} />
              <div className="flex flex-wrap gap-1.5"><button data-home-done disabled={!home.members.size} className={PRIMARY}>{t.done}</button><button type="button" onClick={() => setHome(null)} className={`${BTN} h-10 px-3`}>{t.cancel}</button>{home.id && <button type="button" onClick={() => endHome([])} className="inline-flex items-center gap-1.5 h-10 px-3 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"><Icon d={I.trash} className="w-3.5 h-3.5" />{t.del}</button>}</div>
            </form>
          )}</Leaving>
          <Leaving>{picked && !link && !home && <Panel t={t} lang={lang} doc={doc} lay={lay} id={picked} act={act} setField={setField} setUnion={setUnion} startLink={() => setLink({ from: picked })} startTie={(type) => setLink({ from: picked, type })} editHome={editHome} dark={dark} onClose={() => setSel(null)} />}</Leaving>
        </main>
      </div>
      <div id="sheet" aria-hidden="true"><Sheet doc={doc} lay={lay} labels={labels} t={t} /></div>
      <Leaving>{dlg === 'new' ? <QuickStart t={t} hasWork={Object.keys(doc.people).length > 1} onClose={() => setDlg(null)} onCreate={(q) => { const d = buildFamily(q); d.meta.date = today(); load(d); setSel(d.proband); setDlg(null); }} />
        : dlg === 'key' ? <KeyModal t={t} dark={dark} onClose={() => setDlg(null)} />
        : dlg === 'details' ? <DetailsModal t={t} doc={doc} setMeta={(k, v) => act((d) => { d.meta[k] = v; }, 'meta.' + k)} showNames={showNames} setShowNames={setShowNames} showRel={showRel} setShowRel={(v) => { setShowRel(v); store('localStorage', 'ped-show-rel', v ? '1' : '0'); }} onClose={() => setDlg(null)} /> : null}</Leaving>
    </>
  );
}
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
