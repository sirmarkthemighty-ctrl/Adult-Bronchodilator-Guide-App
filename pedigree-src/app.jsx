const { useState, useEffect, useMemo, useRef, useCallback } = React;

/* ---------- Icons ---------- */
const Icon = ({ d, className = 'w-4 h-4' }) => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">{d.split('|').map((p, i) => <path key={i} d={p} />)}</svg>);
const I = {
  menu: 'M4 6h16|M4 12h16|M4 18h16', undo: 'M3 7v6h6|M3 13a9 9 0 1 0 3-7.7L3 8', redo: 'M21 7v6h-6|M21 13a9 9 0 1 1-3-7.7L21 8',
  plus: 'M12 5v14|M5 12h14', minus: 'M5 12h14', fit: 'M8 3H5a2 2 0 0 0-2 2v3|M21 8V5a2 2 0 0 0-2-2h-3|M3 16v3a2 2 0 0 0 2 2h3|M16 21h3a2 2 0 0 0 2-2v-3',
  x: 'M18 6 6 18|M6 6l12 12', open: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  save: 'M12 3v12|M7 10l5 5 5-5|M5 21h14', image: 'M3 5h18v14H3z|M3 16l5-5 4 4 3-3 6 6', print: 'M6 9V3h12v6|M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2|M6 14h12v7H6z',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20|M12 16v-4|M12 8h.01', edit: 'M12 20h9|M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z', file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z|M14 2v6h6',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8|M12 2v2|M12 20v2|M4.9 4.9l1.4 1.4|M17.7 17.7l1.4 1.4|M2 12h2|M20 12h2|M6.3 17.7l-1.4 1.4|M19.1 4.9l-1.4 1.4', moon: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z',
  flag: 'M5 21V4|M5 4h13l-3 4.5L18 13H5', tidy: 'M4 5h16|M4 19h16|M8 9v6|M12 9v6|M16 9v6', swap: 'M7 4L3 8l4 4|M3 8h14|M17 12l4 4-4 4|M21 16H7',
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
    toLight: 'Light mode', toDark: 'Dark mode', zoomIn: 'Zoom in', zoomOut: 'Zoom out', fit: 'Fit to screen', shut: 'Close', canvas: 'Pedigree drawing',
    hint: 'Tap a person to add relatives or details', linkHint: 'Tap the partner of', cancel: 'Cancel',
    addRel: 'Add relative', parents: 'Parents', partner: 'Partner', brother: 'Brother', sister: 'Sister', son: 'Son', daughter: 'Daughter', twin: 'Twin', pregnancy: 'Pregnancy',
    childWith: 'Child with', sex: 'Sex', M: 'Male', F: 'Female', U: 'Unknown', status: 'Status',
    alive: 'Living', dead: 'Deceased', preg: 'Pregnancy', sb: 'Stillbirth', sab: 'Miscarriage', top: 'Termination', ect: 'Ectopic',
    age: 'Age', ageDead: 'Age at death', ageGest: 'Gestation', agePh: '45 or 3 mo', gestPh: '12 wk', name: 'Initials or first name', eth: 'Ethnicity', place: 'Residence', reviewed: 'Records reviewed', reviewedK: 'Documented evaluation, records reviewed', degree: 'Relationship', degreePh: 'e.g. 2nd cousins',
    conditions: 'Affected by', addCond: 'Add condition', addCondPh: 'e.g. breast cancer', onset: 'Age at diagnosis', add: 'Add', maxCond: 'Up to 8 conditions per pedigree', removeCond: 'Remove condition from the pedigree',
    gene: 'Gene status', none: 'None', carrier: 'Carrier', presym: 'Presymptomatic', notes: 'Notes', notesPh: 'Cause of death, test result',
    more: 'More', role: 'Role', proband: 'Proband', makeProband: 'Set as proband', consultand: 'Consultand', adopted: 'Adoption', in: 'Adopted in', out: 'Adopted out', count: 'Number of people in this symbol',
    order: 'Birth order', earlier: 'Born earlier', later: 'Born later', zyg: 'Twin type', mz: 'Identical', dz: 'Fraternal',
    withP: 'Partner', pStatus: 'Partner status', together: 'Married', cohab: 'Living together', sep: 'Separated', div: 'Divorced', ties: 'Relationship with another person', tieHint: { any: 'Tap the person they have this relationship with:', abuse: 'Tap the person who is harmed by' }, close: 'Close', fused: 'Very close', distant: 'Distant', conflict: 'Conflict', closeConflict: 'Close but in conflict', cutoff: 'Cut off', abuse: 'Abuse', abuseBy: 'Abuse by this person', by: 'by', tieDel: 'Remove relationship', household: 'Household', homes: 'Lives in', newHome: 'New household', homeHint: 'Circle the people in this home, or tap each one', homeName: 'Household name', homeN: (n) => `Home ${n}`, chosen: (n) => `${n} selected`, homeK: 'People living in the same home', consang: 'Consanguineous', childless: 'No children', choice: 'By choice', infertile: 'Infertile', linkP: 'Link to a person already drawn',
    clear: 'Clear details', del: 'Delete', delMore: (n) => `Delete (${n} people)`, removed: (n) => (n === 1 ? 'Deleted 1 person' : `Deleted ${n} people`), linkBad: 'These two cannot be linked as partners',
    quick: 'New pedigree', quickSub: 'Enter the family size. You can change everything later.', patient: 'Patient (proband)', brothers: 'Brothers', sisters: 'Sisters', sons: 'Sons', daughters: 'Daughters',
    gp: 'Include grandparents', pUncles: "Father's brothers", pAunts: "Father's sisters", mUncles: "Mother's brothers", mAunts: "Mother's sisters", create: 'Draw pedigree', replace: 'This replaces the current drawing. You can undo it.',
    dTitle: 'Family or reference', dInf: 'Informant', dRec: 'Recorded by', dDate: 'Date', dHint: 'Printed on the sheet and the image.', showNames: 'Show names', showRel: 'Show relationship to the proband', moreRel: 'More relatives', side0: "Father's side", side1: "Mother's side", gparents: 'Grandparents', uncle: 'Uncle', aunt: 'Aunt', halfB: 'Half-brother', halfS: 'Half-sister', done: 'Done',
    bad: 'This file is not a pedigree saved from this tool', opened: 'Pedigree opened', saved: 'File saved', imgFail: 'The image could not be made. Use Print instead.', png: 'PNG image', svg: 'SVG (editable)',
    privacy: 'Nothing is uploaded. The drawing stays in this browser tab until you close it, so save a file to keep it.',
    disc: 'Drawing aid for healthcare professionals. Check the pedigree against the history before using it.',
    keySource: 'Symbols follow the NSGC pedigree standard (2022, corrected 2025). Relationship lines and households are genogram marks. References:', couple: 'Married or partners', consL: 'Consanguineous', twinsMz: 'Identical twins', twinsDz: 'Fraternal twins', unkTwin: 'Twins, type unknown', affected: 'Affected', several: 'Several people', probandK: 'Proband (P): first affected person to seek care', consK: 'Consultand: person asking for advice', adoptK: 'Adopted (dashed line = adopted in)', numK: 'Roman numeral = generation, number = person',
    kin: { '1,1': 'siblings', '1,2': 'uncle/aunt and niece/nephew', '2,2': '1st cousins', '2,3': '1st cousins once removed', '3,3': '2nd cousins', '3,4': '2nd cousins once removed', '4,4': '3rd cousins' }, related: 'related',
    dxAt: 'dx', yr: 'y', dAt: 'd.',
    tabs: { fam: 'Family', health: 'Health', more: 'More' }, menu: 'Menu', next: 'Next', nextP: 'Next person', prevP: 'Previous person', added: 'Added', plus: { parents: 'Add parents', partner: 'Add partner', sib: 'Add brother or sister', child: 'Add child' }, shortDx: 'Short disease names on the drawing (e.g. DM 50)', dxK: 'Diagnosed (number = age at diagnosis)',
    crash: 'Something went wrong', crashDo: 'Your drawing is kept in this tab. Reload to continue; the last change may be missing.', reload: 'Reload', legend: 'Legend', export: 'Print / image', review: 'Criteria', guide: 'Short guide', example: 'See an example', exampleT: 'Made-up family', version: 'Version', full: 'Full record', shareable: 'Shareable',
    shareHides: 'Leaves out names, notes, residence, ethnicity, sex at birth, occupation, smoking, alcohol, caregiver, reasons and years, relationship lines, households and the sheet heading. Ages from 90 are shown as 90+.', shareWarn: 'This is not full anonymisation: a family can still be recognised from its shape, ages or a rare disease. Check the preview first.', fullWarn: 'Includes everything entered, such as names, abuse and conflict.', paper: 'Paper', onePage: 'One page', manyPages: (n) => `${n} pages, larger`, pageOf: (a, b, r, c) => `Page ${a} of ${b} (row ${r}, column ${c})`, preview: 'Preview',
    carrierOf: 'carrier:', carrierK: 'Lines = carrier', affectedK: 'Solid = affected', presymK: 'Upright line = gene found, no symptoms yet', common: 'Common conditions', birthSex: 'Sex assigned at birth, if different', AMAB: 'Male (AMAB)', AFAB: 'Female (AFAB)', UAAB: 'Unassigned (UAAB)', noKids: 'No children', reason: 'Reason', reasonPh: 'e.g. vasectomy',
    social: 'Social history', smoke: 'Smoking', drink: 'Alcohol', never: 'Never', ex: 'Ex-smoker', now: 'Smoker', no: 'None', yes: 'Drinks', harm: 'Harmful use', notRec: 'Not recorded', job: 'Occupation', carer: 'Main caregiver', year: 'Year married or together', endYear: 'Year separated or divorced', m_: 'm.', sep_: 'sep.', div_: 'div.',
    art: 'Assisted conception', egg: 'Egg donor', sperm: 'Sperm donor', gest: 'Gestational carrier', artHint: { egg: 'Tap the egg donor, if already drawn', sperm: 'Tap the sperm donor, if already drawn', gest: 'Tap the gestational carrier, if already drawn' }, newPerson: 'Add a new person', artBad: 'This person cannot have that role for this child', donorK: 'Egg or sperm donor', gestK: 'Gestational carrier', childK1: 'No children (by choice or not known)', childK2: 'Infertility',
    position: 'Position', posHint: 'Drag the selected person sideways, or use the buttons.', nudgeL: 'Move left', nudgeR: 'Move right', tidy: 'Automatic layout', harmer: 'Swap direction', between: 'Relationship', partners: 'Partners', why: 'Reason for this pedigree',
    dx: { dm: 'Diabetes', htn: 'Hypertension', chd: 'Coronary heart disease', stroke: 'Stroke', lipid: 'High cholesterol', thal: 'Thalassaemia', asthma: 'Asthma', breast: 'Breast cancer', ovary: 'Ovarian cancer', bowel: 'Colorectal cancer', endo: 'Endometrial cancer', lynchx: 'Small bowel, ureter or renal pelvis cancer' },
    rTitle: 'Family history criteria', rIntro: 'Published criteria that this family history meets. A prompt to review the history, not a diagnosis.', rNone: 'None of the criteria below are met by what has been recorded. This does not mean the risk is low.', rAsk: 'Add the age at diagnosis to check fully:', rChecked: 'What is checked', rLimits: 'Only conditions chosen from the common list are checked, for blood relatives of the proband. Not checked: cancer in both breasts (FHS-7 question 2), ancestry, gene results.',
    rule: { fhs: 'Hereditary breast cancer (FHS-7)', lynch: 'Lynch syndrome (Amsterdam II)', heart: 'Early heart disease in the family' },
    ruleDo: { fhs: 'One positive answer is enough to consider referral for genetic risk assessment. Tested in women in primary care in Brazil.', lynch: 'Three or more relatives with a Lynch-related cancer, one a first-degree relative of the other two, over two generations, one diagnosed before 50. Exclude familial adenomatous polyposis and confirm by pathology. Consider genetics referral.', heart: 'First-degree relative affected before 55 (male) or 65 (female). A risk-enhancing factor when estimating cardiovascular risk. Only coronary heart disease is checked.' },
    fhsQ: { 1: 'First-degree relative with breast or ovarian cancer', 3: 'Man with breast cancer', 4: 'Woman with both breast and ovarian cancer', 5: 'Woman with breast cancer before 50', 6: 'Two or more relatives with breast or ovarian cancer', 7: 'Two or more relatives with breast or colorectal cancer' },
    steps: [['Start', 'Enter the family size in New. Parents and grandparents are drawn for you.'], ['Add people', 'Tap a person, then a + beside them, or choose a relative under Family. Type the age straight away.'], ['Record illness', 'Open Health, choose a condition and type the age at diagnosis. Next person moves on.'], ['Edit a line', 'Tap a partner line, a relationship line or the edge of a household.'], ['Move someone', 'Tap a person, then drag them sideways. Use two fingers to zoom.'], ['Keep it', 'Press Save to keep a file. Use Print / image to share, and choose Shareable to hide private details.']],
  },
  th: {
    title: 'พงศาวลี', newF: 'สร้างใหม่', open: 'เปิด', save: 'บันทึก', image: 'รูปภาพ', print: 'พิมพ์', details: 'รายละเอียด', key: 'สัญลักษณ์', undo: 'เลิกทำ', redo: 'ทำซ้ำ',
    toLight: 'โหมดสว่าง', toDark: 'โหมดมืด', zoomIn: 'ขยาย', zoomOut: 'ย่อ', fit: 'พอดีหน้าจอ', shut: 'ปิด', canvas: 'แผนผังพงศาวลี',
    hint: 'แตะที่บุคคลเพื่อเพิ่มญาติหรือข้อมูล', linkHint: 'แตะคู่ของ', cancel: 'ยกเลิก',
    addRel: 'เพิ่มญาติ', parents: 'พ่อแม่', partner: 'คู่', brother: 'พี่/น้องชาย', sister: 'พี่/น้องสาว', son: 'ลูกชาย', daughter: 'ลูกสาว', twin: 'แฝด', pregnancy: 'ตั้งครรภ์',
    childWith: 'ลูกกับ', sex: 'เพศ', M: 'ชาย', F: 'หญิง', U: 'ไม่ทราบ', status: 'สถานะ',
    alive: 'มีชีวิต', dead: 'เสียชีวิต', preg: 'ตั้งครรภ์', sb: 'ตายคลอด', sab: 'แท้งเอง', top: 'ยุติการตั้งครรภ์', ect: 'ท้องนอกมดลูก',
    age: 'อายุ', ageDead: 'อายุที่เสียชีวิต', ageGest: 'อายุครรภ์', agePh: '45, 3 เดือน', gestPh: '12 สัปดาห์', name: 'อักษรย่อหรือชื่อต้น', eth: 'เชื้อชาติ', place: 'ที่อยู่ (จังหวัด)', reviewed: 'ตรวจสอบเวชระเบียนแล้ว', reviewedK: 'มีบันทึกการประเมิน ตรวจสอบเวชระเบียนแล้ว', degree: 'ความเกี่ยวข้อง', degreePh: 'เช่น 2nd cousins',
    conditions: 'เป็นโรค', addCond: 'เพิ่มโรค', addCondPh: 'เช่น มะเร็งเต้านม', onset: 'อายุที่วินิจฉัย', add: 'เพิ่ม', maxCond: 'ไม่เกิน 8 โรคต่อหนึ่งแผนผัง', removeCond: 'ลบโรคนี้ออกจากแผนผัง',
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
    keySource: 'สัญลักษณ์ตามมาตรฐาน NSGC (2022 แก้ไข 2025) เส้นความสัมพันธ์และครัวเรือนเป็นสัญลักษณ์ genogram อ้างอิง:', couple: 'คู่', consL: 'แต่งงานในเครือญาติ', twinsMz: 'แฝดเหมือน', twinsDz: 'แฝดต่างไข่', unkTwin: 'แฝด ไม่ทราบชนิด', affected: 'เป็นโรค', several: 'หลายคน', probandK: 'Proband (P): ผู้ป่วยคนแรกที่มารับการรักษา', consK: 'ผู้ขอคำปรึกษา (consultand)', adoptK: 'บุตรบุญธรรม (เส้นประ = รับเข้ามา)', numK: 'เลขโรมัน = รุ่น, ตัวเลข = บุคคล',
    kin: { '1,1': 'พี่น้อง', '1,2': 'ลุงป้าน้าอากับหลาน', '2,2': 'ลูกพี่ลูกน้อง (1st cousins)', '2,3': '1st cousins once removed', '3,3': '2nd cousins', '3,4': '2nd cousins once removed', '4,4': '3rd cousins' }, related: 'เป็นญาติกัน',
    dxAt: 'วินิจฉัย', yr: 'ปี', dAt: 'เสียชีวิต',
    tabs: { fam: 'ครอบครัว', health: 'สุขภาพ', more: 'อื่น ๆ' }, menu: 'เมนู', next: 'ถัดไป', nextP: 'คนถัดไป', prevP: 'คนก่อนหน้า', added: 'เพิ่มแล้ว', plus: { parents: 'เพิ่มพ่อแม่', partner: 'เพิ่มคู่', sib: 'เพิ่มพี่น้อง', child: 'เพิ่มลูก' }, shortDx: 'ใช้ชื่อโรคแบบย่อในแผนผัง (เช่น DM 50)', dxK: 'ได้รับการวินิจฉัย (ตัวเลข = อายุที่วินิจฉัย)',
    crash: 'เกิดข้อผิดพลาด', crashDo: 'แผนผังยังอยู่ในแท็บนี้ โหลดใหม่เพื่อทำต่อ การแก้ไขล่าสุดอาจหายไป', reload: 'โหลดใหม่', legend: 'คำอธิบาย', export: 'พิมพ์/รูปภาพ', review: 'เกณฑ์', guide: 'วิธีใช้ย่อ', example: 'ดูตัวอย่าง', exampleT: 'ครอบครัวสมมติ', version: 'รูปแบบ', full: 'ข้อมูลครบ', shareable: 'สำหรับเผยแพร่',
    shareHides: 'ตัดชื่อ หมายเหตุ ที่อยู่ เชื้อชาติ เพศกำเนิด อาชีพ บุหรี่ แอลกอฮอล์ ผู้ดูแล เหตุผลและปี เส้นความสัมพันธ์ ครัวเรือน และหัวกระดาษออก อายุตั้งแต่ 90 ปีแสดงเป็น 90+', shareWarn: 'ไม่ใช่การทำให้ระบุตัวตนไม่ได้โดยสมบูรณ์ ครอบครัวอาจยังถูกจำได้จากโครงสร้าง อายุ หรือโรคหายาก ตรวจตัวอย่างก่อนทุกครั้ง', fullWarn: 'มีข้อมูลทั้งหมดที่กรอก เช่น ชื่อ การทำร้าย และความขัดแย้ง', paper: 'กระดาษ', onePage: 'หน้าเดียว', manyPages: (n) => `${n} หน้า ขนาดใหญ่ขึ้น`, pageOf: (a, b, r, c) => `หน้า ${a} จาก ${b} (แถว ${r} คอลัมน์ ${c})`, preview: 'ตัวอย่าง',
    carrierOf: 'พาหะ', carrierK: 'ลายเส้น = พาหะ', affectedK: 'ทึบ = เป็นโรค', presymK: 'เส้นตั้ง = พบยีน ยังไม่มีอาการ', common: 'โรคที่พบบ่อย', birthSex: 'เพศกำเนิด หากต่างจากปัจจุบัน', AMAB: 'ชาย (AMAB)', AFAB: 'หญิง (AFAB)', UAAB: 'ไม่ได้ระบุ (UAAB)', noKids: 'ไม่มีบุตร', reason: 'เหตุผล', reasonPh: 'เช่น ทำหมันชาย',
    social: 'ประวัติทางสังคม', smoke: 'บุหรี่', drink: 'แอลกอฮอล์', never: 'ไม่เคยสูบ', ex: 'เคยสูบ เลิกแล้ว', now: 'สูบบุหรี่', no: 'ไม่ดื่ม', yes: 'ดื่ม', harm: 'ดื่มแบบอันตราย', notRec: 'ไม่ได้บันทึก', job: 'อาชีพ', carer: 'ผู้ดูแลหลัก', year: 'ปีที่แต่งงานหรืออยู่ด้วยกัน', endYear: 'ปีที่แยกหรือหย่า', m_: 'แต่ง', sep_: 'แยก', div_: 'หย่า',
    art: 'เทคโนโลยีช่วยการเจริญพันธุ์', egg: 'ผู้บริจาคไข่', sperm: 'ผู้บริจาคอสุจิ', gest: 'ผู้ตั้งครรภ์แทน', artHint: { egg: 'แตะผู้บริจาคไข่ หากมีในแผนผังแล้ว', sperm: 'แตะผู้บริจาคอสุจิ หากมีในแผนผังแล้ว', gest: 'แตะผู้ตั้งครรภ์แทน หากมีในแผนผังแล้ว' }, newPerson: 'เพิ่มคนใหม่', artBad: 'คนนี้มีบทบาทนั้นกับเด็กคนนี้ไม่ได้', donorK: 'ผู้บริจาคไข่หรืออสุจิ', gestK: 'ผู้ตั้งครรภ์แทน', childK1: 'ไม่มีบุตร (โดยตั้งใจหรือไม่ทราบเหตุผล)', childK2: 'มีบุตรยาก',
    position: 'ตำแหน่ง', posHint: 'ลากคนที่เลือกไปด้านข้าง หรือใช้ปุ่ม', nudgeL: 'ไปทางซ้าย', nudgeR: 'ไปทางขวา', tidy: 'จัดวางอัตโนมัติ', harmer: 'สลับทิศทาง', between: 'ความสัมพันธ์', partners: 'คู่', why: 'เหตุผลที่ทำพงศาวลี',
    dx: { dm: 'เบาหวาน', htn: 'ความดันโลหิตสูง', chd: 'โรคหลอดเลือดหัวใจ', stroke: 'โรคหลอดเลือดสมอง', lipid: 'ไขมันในเลือดสูง', thal: 'ธาลัสซีเมีย', asthma: 'หอบหืด', breast: 'มะเร็งเต้านม', ovary: 'มะเร็งรังไข่', bowel: 'มะเร็งลำไส้ใหญ่และไส้ตรง', endo: 'มะเร็งเยื่อบุโพรงมดลูก', lynchx: 'มะเร็งลำไส้เล็ก ท่อไต หรือกรวยไต' },
    rTitle: 'เกณฑ์จากประวัติครอบครัว', rIntro: 'เกณฑ์ที่ตีพิมพ์แล้วซึ่งประวัติครอบครัวนี้เข้าได้ ใช้เตือนให้ทบทวนประวัติ ไม่ใช่การวินิจฉัย', rNone: 'ข้อมูลที่บันทึกไว้ไม่เข้าเกณฑ์ด้านล่าง ไม่ได้แปลว่าความเสี่ยงต่ำ', rAsk: 'เพิ่มอายุที่วินิจฉัยเพื่อตรวจให้ครบ:', rChecked: 'สิ่งที่ตรวจ', rLimits: 'ตรวจเฉพาะโรคที่เลือกจากรายการโรคที่พบบ่อย ในญาติสายเลือดของ proband ไม่ได้ตรวจ: มะเร็งเต้านมสองข้าง (FHS-7 ข้อ 2) เชื้อสาย และผลตรวจยีน',
    rule: { fhs: 'มะเร็งเต้านมทางพันธุกรรม (FHS-7)', lynch: 'กลุ่มอาการลินช์ (Amsterdam II)', heart: 'โรคหัวใจก่อนวัยในครอบครัว' },
    ruleDo: { fhs: 'เข้าเกณฑ์เพียงข้อเดียวก็ควรพิจารณาส่งประเมินความเสี่ยงทางพันธุกรรม ศึกษาในผู้หญิงในหน่วยปฐมภูมิ ประเทศบราซิล', lynch: 'ญาติอย่างน้อย 3 คนเป็นมะเร็งที่เกี่ยวกับลินช์ โดยคนหนึ่งเป็นญาติสายตรงลำดับแรกของอีกสองคน อย่างน้อย 2 รุ่น และมีผู้ได้รับการวินิจฉัยก่อนอายุ 50 ปี ต้องแยก familial adenomatous polyposis และยืนยันด้วยผลพยาธิวิทยา พิจารณาส่งปรึกษาพันธุศาสตร์', heart: 'ญาติสายตรงลำดับแรกเป็นโรคก่อนอายุ 55 ปี (ชาย) หรือ 65 ปี (หญิง) เป็นปัจจัยเพิ่มความเสี่ยงเมื่อประเมินความเสี่ยงโรคหัวใจและหลอดเลือด ตรวจเฉพาะโรคหลอดเลือดหัวใจ' },
    fhsQ: { 1: 'ญาติสายตรงลำดับแรกเป็นมะเร็งเต้านมหรือรังไข่', 3: 'ผู้ชายเป็นมะเร็งเต้านม', 4: 'ผู้หญิงเป็นทั้งมะเร็งเต้านมและรังไข่', 5: 'ผู้หญิงเป็นมะเร็งเต้านมก่อนอายุ 50 ปี', 6: 'ญาติ 2 คนขึ้นไปเป็นมะเร็งเต้านมหรือรังไข่', 7: 'ญาติ 2 คนขึ้นไปเป็นมะเร็งเต้านมหรือลำไส้ใหญ่' },
    steps: [['เริ่มต้น', 'กด สร้างใหม่ แล้วใส่จำนวนคนในครอบครัว ระบบวาดพ่อแม่และปู่ย่าตายายให้'], ['เพิ่มคน', 'แตะที่บุคคล แล้วแตะ + ข้างตัว หรือเลือกญาติในแท็บ ครอบครัว จากนั้นพิมพ์อายุได้ทันที'], ['บันทึกโรค', 'เปิดแท็บ สุขภาพ เลือกโรค แล้วพิมพ์อายุที่วินิจฉัย แตะ คนถัดไป เพื่อทำต่อ'], ['แก้ไขเส้น', 'แตะเส้นคู่ เส้นความสัมพันธ์ หรือขอบของครัวเรือน'], ['ย้ายตำแหน่ง', 'แตะที่บุคคล แล้วลากไปด้านข้าง ใช้สองนิ้วเพื่อซูม'], ['เก็บงาน', 'กด บันทึก เพื่อเก็บไฟล์ ใช้ พิมพ์/รูปภาพ เพื่อส่งต่อ และเลือก สำหรับเผยแพร่ เพื่อซ่อนข้อมูลส่วนตัว']],
  },
};
// A typed name that means one of the common conditions gets its code, so the criteria can use it
const DX_ALIAS = { dm: ['diabetes', 'dm', 't2dm', 'type 2 diabetes', 'diabetes mellitus'], htn: ['ht', 'htn', 'high blood pressure', 'ความดัน'], chd: ['chd', 'cad', 'ihd', 'mi', 'heart attack', 'myocardial infarction', 'coronary artery disease', 'ischemic heart disease', 'ischaemic heart disease'], stroke: ['cva'], lipid: ['dyslipidemia', 'dyslipidaemia', 'dlp'], thal: ['thalassemia', 'thal'], breast: ['ca breast', 'breast ca'], ovary: ['ca ovary', 'ovary cancer', 'ovarian ca'], bowel: ['colon cancer', 'bowel cancer', 'rectal cancer', 'ca colon', 'ca rectum', 'crc', 'colorectal ca', 'มะเร็งลำไส้', 'มะเร็งลำไส้ใหญ่'], endo: ['ca endometrium', 'uterine cancer', 'womb cancer', 'มะเร็งมดลูก'] };
const codeFor = (name) => { const n = name.trim().toLowerCase(); return DX_CODES.find((c) => [TEXT.en.dx[c].toLowerCase(), TEXT.th.dx[c], ...(DX_ALIAS[c] || [])].includes(n)) || ''; };
// Usual clinical short forms, each written out in the legend. A condition typed by hand is never shortened.
const DX_SHORT = { dm: 'DM', htn: 'HT', chd: 'CHD', stroke: 'Stroke', lipid: 'DLP', thal: 'Thal', asthma: 'Asthma', breast: 'Breast CA', ovary: 'Ovarian CA', bowel: 'CRC', endo: 'Endometrial CA', lynchx: 'Bowel/ureter CA' };
const named = (doc, t, short) => ({ ...doc, conditions: doc.conditions.map((c) => ({ ...c, ...(c.code ? { name: t.dx[c.code] } : {}), ...(short ? { abbr: DX_SHORT[c.code] || c.name } : {}) })) });
const legendName = (c) => (c.abbr && c.abbr !== c.name ? `${c.abbr} = ${c.name}` : c.name);
const REFS = [['Bennett 2022', 'https://doi.org/10.1002/jgc4.1621'], ['Correction 2025', 'https://doi.org/10.1002/jgc4.2020']];
const RULE_REF = { fhs: ['Ashton-Prolla 2009', 'https://doi.org/10.1186/1471-2407-9-283'], lynch: ['Vasen 1999', 'https://doi.org/10.1016/s0016-5085(99)70510-x'], heart: ['AHA/ACC 2018', 'https://doi.org/10.1161/CIR.0000000000000625'] };
const REF_URL = 'https://humangenetics.medicine.uiowa.edu/resources/how-draw-pedigree';
const FONT = "'IBM Plex Sans','IBM Plex Sans Thai',-apple-system,'Segoe UI',sans-serif";

const isLoss = (s) => s === 'sb' || s === 'sab' || s === 'top' || s === 'ect';
const withUnit = (v, t) => (/^\d+\+?$/.test(v.trim()) ? `${v.trim()}\u00A0${t.yr}` : v.trim());
const withAge = (c, p) => [c.abbr || c.name, p.aff[c.id].trim().replace(/\s+/g, '\u00A0')].filter(Boolean).join('\u00A0');
function labelLines(doc, p, t, showNames, relLang) {
  const out = [];
  const add = (s) => { if (s) out.push(...wrapText(s)); };
  if (relLang) add(relationTo(doc, p.id, relLang));
  if (showNames) add(p.name);
  if (p.birth) add(p.birth);
  if (p.status === 'dead') add(`${t.dAt} ${p.age ? withUnit(p.age, t) : ''}`.trim());
  else if (isLoss(p.status)) add(`${{ sb: 'SB', sab: 'SAB', top: 'TOP', ect: 'ECT' }[p.status]} ${p.age}`.trim());
  else if (p.status === 'preg') add(p.age);
  else if (p.age) add(withUnit(p.age, t));
  if (doc.conditions.some((c) => c.abbr)) {
    const has = doc.conditions.filter((c) => c.id in p.aff), car = doc.conditions.filter((c) => c.id in p.car);
    if (has.length) add(`dx ${has.map((c) => withAge(c, p)).join(', ')}`);
    if (car.length) add(`${t.carrierOf} ${car.map((c) => c.abbr).join(', ')}`);
  } else {
    doc.conditions.forEach((c) => { if (c.id in p.aff) add(`${t.dxAt} ${c.name} ${withUnit(p.aff[c.id], t)}`.trim()); });
    doc.conditions.forEach((c) => { if (c.id in p.car) add(`${t.carrierOf} ${c.name}`); });
  }
  add(p.notes);
  if (p.childless && !unionsOf(doc, p.id).length) add(p.reason);
  add(p.job);
  if (p.smoke === 'ex' || p.smoke === 'now') add(t[p.smoke]);
  if (p.drink === 'yes' || p.drink === 'harm') add(p.drink === 'yes' ? t.yes : `${t.drink}: ${t.harm}`);
  if (p.carer) add(t.carer);
  add(p.place);
  if (p.childless && !unionsOf(doc, p.id).length) out.push(''); // room for the mark under the symbol
  return out;
}

// Zoomed out on a phone: only the age and the conditions, in larger letters
const BIG = 20, BIG_H = 23;
function briefLines(doc, p, t) {
  const out = [], add = (x) => { if (x) out.push(...wrapText(x, 9)); };
  if (p.status === 'dead') add(`${t.dAt === 'd.' ? 'd.' : '†'}\u00A0${p.age}`.trim());
  else if (isLoss(p.status)) add({ sb: 'SB', sab: 'SAB', top: 'TOP', ect: 'ECT' }[p.status]);
  else add(p.age.trim());
  doc.conditions.forEach((c) => { if (c.id in p.aff) add(withAge(c, p)); });
  if (p.childless && !unionsOf(doc, p.id).length) out.push('');
  return out;
}
// the layout counts in ordinary lines, so taller letters ask for more of them
const briefRoom = (lines) => Array(Math.ceil((lines.length * BIG_H + 8) / LINE_H)).fill('');

/* ---------- Drawing ---------- */
// The part of a symbol that condition i of n fills: all, a half, a quarter, or a wedge
const sector = (i, n, r) => {
  const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;
  if (n <= 1) return box(-r, -r, 2 * r, 2 * r);
  if (n === 2) return box(i ? 0 : -r, -r, r, 2 * r);
  if (n <= 4) return box([-r, 0, 0, -r][i], [-r, -r, 0, 0][i], r, r);
  const k = n <= 6 ? 6 : 8, at = (j) => `${(Math.sin((j * 2 * Math.PI) / k) * r * 1.6).toFixed(2)} ${(-Math.cos((j * 2 * Math.PI) / k) * r * 1.6).toFixed(2)}`;
  return `M0 0L${at(i)}L${at(i + 1)}Z`;
};
const spokes = (n, r) => { if (n < 2) return ''; if (n === 2) return `M0 ${-r}V${r}`; if (n <= 4) return `M0 ${-r}V${r}M${-r} 0H${r}`; const k = n <= 6 ? 6 : 8; return Array.from({ length: k }, (_, j) => `M0 0L${(Math.sin((j * 2 * Math.PI) / k) * r * 1.6).toFixed(2)} ${(-Math.cos((j * 2 * Math.PI) / k) * r * 1.6).toFixed(2)}`).join(''); };
const hatch = (r, step = 5) => { let d = ''; for (let y = -r + step / 2; y < r; y += step) d += `M${-r} ${y}H${r}`; return d; };
const shapeOf = (p) => {
  const r = SYM / 2;
  if (TRIANGLE[p.status]) return <path d={`M0 ${-r * 0.7}L${r * 0.8} ${r * 0.6}H${-r * 0.8}Z`} />;
  if (p.sex === 'M') return <rect x={-r + 1.5} y={-r + 1.5} width={SYM - 3} height={SYM - 3} />;
  if (p.sex === 'F') return <circle r={r - 1} />;
  return <path d={`M0 ${-r}L${r} 0L0 ${r}L${-r} 0Z`} />;
};
const PersonSymbol = React.memo(function PersonSymbol({ p, conds, uid, ink, paper, proband, letter }) {
  const r = SYM / 2, on = conds.map((c, i) => (c.id in p.aff ? i : -1)).filter((i) => i >= 0), n = conds.length;
  const car = p.gene === 'carrier' ? [-1] : conds.map((c, i) => (c.id in p.car && !(c.id in p.aff) ? i : -1)).filter((i) => i >= 0);
  const clip = `${uid}-clip`;
  const inner = p.count > 1 ? String(p.count) : p.status === 'preg' ? 'P' : letter || '';
  const covered = on.length > 0 && on.length === n && [1, 2, 4, 6, 8].includes(n);
  const small = !!TRIANGLE[p.status];
  return (
    <g stroke={ink} strokeWidth="1.8" fill="none" strokeLinejoin="round" strokeLinecap="round">
      <clipPath id={clip}>{shapeOf(p)}</clipPath>
      <g fill={paper} stroke="none">{shapeOf(p)}</g>
      {car.map((i) => <g key={'c' + i + n} className="mark" clipPath={`url(#${clip})`}><clipPath id={`${clip}${i}`}><path d={sector(Math.max(0, i), i < 0 ? 1 : n, r)} /></clipPath><path clipPath={`url(#${clip}${i})`} d={hatch(r)} strokeWidth="1.7" /></g>)}
      {n > 1 && on.length + car.length > 0 && !small && <g clipPath={`url(#${clip})`} strokeWidth="1"><path d={spokes(n, r)} /></g>}
      <g clipPath={`url(#${clip})`} fill={ink}>{on.map((i) => <path key={i + '/' + n} className="mark" d={sector(i, n, r)} stroke={n > 1 ? paper : 'none'} strokeWidth="1.4" />)}</g>
      {shapeOf(p)}
      {p.gene === 'presym' && <path className="mark" d={`M0 ${-r + 1}V${r - 1}`} stroke={covered ? paper : ink} strokeWidth="2.4" />}
      {inner && <text textAnchor="middle" y="5.5" fontSize="15" fontWeight="700" fill={covered ? paper : ink} stroke={covered ? 'none' : paper} strokeWidth="3" paintOrder="stroke">{inner}</text>}
      {(p.status === 'dead' || p.status === 'sb' || p.status === 'top' || p.status === 'ect') && <path className="mark" d={small ? 'M-19 17L19 -19' : `M${-r - 6} ${r + 6}L${r + 6} ${-r - 6}`} />}
      {p.adopted && <path className="mark" d={`M${-r - 1} ${-r - 5}H${-r - 7}V${r + 5}H${-r - 1}M${r + 1} ${-r - 5}H${r + 7}V${r + 5}H${r + 1}`} />}
      {p.reviewed && <text className="mark" data-star x={r + (p.adopted ? 13 : 7)} y={r + 9} fontSize="19" fontWeight="700" fill={ink} stroke={paper} strokeWidth="3" paintOrder="stroke" textAnchor="middle">*</text>}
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
// Where a line can be tapped, and the glow while it is selected
const Hit = ({ id, d, label, on, onPick }) => (
  <g role="button" tabIndex={0} aria-label={label} aria-pressed={on} data-line={id} className={`line${on ? ' sel' : ''}`} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(id); } }}>
    <path d={d} fill="none" stroke="#6366f1" strokeWidth="10" strokeLinecap="round" className="glow" /><path d={d} fill="none" stroke="#000" strokeOpacity="0" strokeWidth="20" pointerEvents="stroke" />
  </g>
);
function TieLine({ type, pts, dark }) {
  if (pts.length < 3) return null;
  const n = pts.length, nor = (i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  // a line that is still drawing itself has only a few points: stay inside it
  const off = (at, o) => { const i = Math.max(0, Math.min(n - 1, at)), [x, y] = nor(i); return `${(pts[i][0] + x * o).toFixed(1)} ${(pts[i][1] + y * o).toFixed(1)}`; };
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

const homePath = (m) => m.loops.map((l) => { const mid = l.map((p, k) => { const q = l[(k + 1) % l.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }); return `M${mid[l.length - 1].map((v) => v.toFixed(1)).join(' ')}` + l.map((p, k) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid[k][0].toFixed(1)} ${mid[k][1].toFixed(1)}`).join('') + 'Z'; }).join('');
function Home({ m, t, dark, paper, name, brief }) {
  const d = homePath(m);
  return (
    <g data-home={m.id}>
      {!name && <path d={d} fill={HOME_LINE(dark)} fillOpacity=".08" fillRule="evenodd" stroke={HOME_LINE(dark)} strokeWidth="1.8" strokeDasharray="7 5" />}
      {name && <text x={m.at[0]} y={m.at[1]} opacity={m.o} fontSize={brief ? 17 : 11} fontWeight="700" fill={HOME_LINE(dark)} stroke={paper} strokeWidth="3" paintOrder="stroke">{m.name || t.homeN(m.n + 1)}</text>}
    </g>
  );
}

const couplePath = (c) => { const r = SYM / 2; return c.liftY != null ? `M${c.l.x + 7} ${c.liftY}H${c.r.x - 7}` : `M${c.l.x + (c.l.y === c.r.y ? r + 6 : 0)} ${c.l.y}L${c.r.x - (c.l.y === c.r.y ? r + 6 : 0)} ${c.r.y}`; };
function Couple({ c, doc, lay, ink, t, brief }) {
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
  if (c.u.childless && !c.u.children.length) {
    const e = my + 32;
    lines(`M${c.dx} ${my}V${e}M${c.dx - 9} ${e}H${c.dx + 9}${c.u.childless === 'infertile' ? `M${c.dx - 9} ${e + 5}H${c.dx + 9}` : ''}`);
    if (!brief) wrapText(c.u.reason || '', 13).forEach((x, i) => out.push(<text key={'cl' + i} x={c.dx} y={e + 18 + i * 11} fontSize="10" textAnchor="middle" fill={ink} stroke="none">{x}</text>));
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
  const years = [c.u.year && `${t.m_} ${c.u.year}`, c.u.endYear && (c.u.status === 'sep' || c.u.status === 'div') && `${t[c.u.status + '_']} ${c.u.endYear}`].filter(Boolean);
  const kinLines = [...(kinText ? wrapText(kinText, 11) : []), ...years], up = c.u.status === 'sep' || c.u.status === 'div' ? 12 : 7;
  return (
    <g stroke={ink} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={c.o < 1 ? c.o : undefined}>
      {out}
      {!brief && kinLines.map((s, i) => <text key={'r' + i} x={c.dx} y={my - up - (kinLines.length - 1 - i) * 11} textAnchor="middle" fontSize="10" fill={ink} stroke="none">{s}</text>)}
    </g>
  );
}

function Drawing({ doc, lay, labels, t, ink, paper, uid, sel, fresh, onPick, onLine, dark, brief }) {
  const conds = doc.conditions;
  const picked = (id) => (sel instanceof Set ? sel.has(id) : sel === id);
  return (
    <g fontFamily={FONT}>
      {lay.homes.map((m) => <Home key={m.id} m={m} t={t} dark={dark} paper={paper} />)}
      {lay.y.map((y, g) => <text key={g} x={lay.box.x + 8} y={y + 5} fontSize={brief ? 20 : 14} fontWeight="600" fill={ink}>{ROMAN[g] || g + 1}</text>)}
      {lay.couples.map((c) => <Couple key={c.id} c={c} doc={doc} lay={lay} ink={ink} t={t} brief={brief} />)}
      {lay.arts.map((m) => <path key={m.id} d={`M${m.pts.map((q) => q.join(' ')).join('L')}`} stroke={ink} strokeWidth="1.8" fill="none" strokeLinejoin="round" strokeLinecap="round" opacity={m.o < 1 ? m.o : undefined} />)}
      {onLine && lay.homes.filter((m) => !m.gone).map((m) => <Hit key={m.id} id={m.id} d={homePath(m)} label={`${t.household}: ${m.name || t.homeN(m.n + 1)}`} onPick={onLine} />)}
      {onLine && lay.couples.map((c) => <Hit key={c.id} id={c.id} d={couplePath(c)} on={sel === c.id} label={`${t.partners}: ${placeName(lay, c.u.a)}, ${placeName(lay, c.u.b)}`} onPick={onLine} />)}
      {onLine && lay.ties.filter((m) => m.pts.length > 2).map((m) => <Hit key={m.id} id={m.id} d={`M${m.pts.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}`} on={sel === m.id} label={`${t[m.type]}: ${placeName(lay, m.a)}, ${placeName(lay, m.b)}`} onPick={onLine} />)}
      {lay.ties.map((m) => <TieLine key={m.id} type={m.type} pts={m.pts} dark={dark} />)}
      {lay.rows.flat().map((id) => {
        const p = doc.people[id], q = lay.pos[id];
        const act = onPick ? {
          role: 'button', tabIndex: 0, 'aria-pressed': picked(id), 'data-person': id,
          'aria-label': [placeName(lay, id), t[p.sex], id === doc.proband ? t.proband : '', t[p.status], p.name, p.age, p.reviewed ? t.reviewed : '', ...conds.filter((c) => c.id in p.aff).map((c) => c.name), ...conds.filter((c) => c.id in p.car).map((c) => `${t.carrierOf} ${c.name}`)].filter(Boolean).join(', '),
          onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(id); } },
        } : {};
        return (
          <g key={id} transform={`translate(${q.x},${q.y})`} opacity={q.o < 1 ? q.o : undefined} className={onPick ? `person${picked(id) ? ' sel' : ''}${fresh && fresh[0] === id ? ' fresh' : ''}` : undefined} {...act}>
            {onPick && <rect x="-32" y="-30" width="64" height="74" fill="transparent" />}
            {onPick && <rect className="halo" x="-30" y="-30" width="60" height="60" rx="14" fill="none" stroke="#6366f1" strokeWidth="2.5" />}
            <PersonSymbol p={p} conds={conds} uid={`${uid}-${id}`} ink={ink} paper={paper} proband={id === doc.proband} letter={artLetter(doc, id)} />
            {p.childless && !unionsOf(doc, id).length && <path d={`M0 ${SYM / 2}V${SYM / 2 + 10}M-9 ${SYM / 2 + 10}H9${p.childless === 'infertile' ? `M-9 ${SYM / 2 + 14}H9` : ''}`} stroke={ink} strokeWidth="1.8" fill="none" />}
            {p.eth && !brief && !parentsOf(doc, id) && <text textAnchor="middle" y={-SYM / 2 - 10} fontSize="11" fill={ink}>{p.eth}</text>}
            <text textAnchor="middle" fill={ink} fontSize="11" stroke={paper} strokeWidth="3" strokeLinejoin="round" paintOrder="stroke" transform={p.childless && !unionsOf(doc, id).length ? `translate(0,${LINE_H})` : undefined}>
              <tspan x="0" y={SYM / 2 + (brief ? 20 : 18)} fontSize={brief ? 16 : 10} fontWeight="700">{placeName(lay, id)}</tspan>
              {labels[id].map((s, i) => <tspan key={i} x="0" y={SYM / 2 + (brief ? 40 + i * BIG_H : 31 + i * LINE_H)} fontSize={brief ? BIG : undefined}>{s}</tspan>)}
            </text>
          </g>
        );
      })}
      {lay.homes.map((m) => <Home key={m.id} name m={m} t={t} dark={dark} paper={paper} brief={brief} />)}
    </g>
  );
}

const Swatch = ({ i, n, size = 16, ink = 'currentColor' }) => (
  <svg viewBox="-11 -11 22 22" width={size} height={size} className="shrink-0" aria-hidden="true"><svg x="-10" y="-10" width="20" height="20" viewBox="-10 -10 20 20"><path d={sector(i, n, 10)} fill={ink} />{n > 4 && <path d={spokes(n, 10)} stroke={ink} strokeWidth=".8" />}</svg><rect x="-10" y="-10" width="20" height="20" fill="none" stroke={ink} strokeWidth="1.6" /></svg>
);
// Extra legend lines, only for marks that are in the drawing: [picture inside a 20 px box, text]
const marks = (doc, t) => {
  const P = Object.values(doc.people), has = (l) => P.some((p) => artLetter(doc, p.id) === l), letter = (l) => <text y="4.5" fontSize="12" fontWeight="700" textAnchor="middle" fill="currentColor" stroke="none">{l}</text>;
  return [
    P.some((p) => p.gene === 'carrier' || Object.keys(p.car).length) && [<path d={hatch(9, 4.5)} />, t.carrierK],
    P.some((p) => p.gene === 'presym') && [<path d="M0 -9V9" strokeWidth="2.2" />, t.presymK],
    doc.conditions.some((c) => c.abbr && P.some((p) => p.aff[c.id])) && [<text y="4.5" fontSize="13" fontWeight="700" textAnchor="middle" fill="currentColor" stroke="none">dx</text>, t.dxK, true],
    has('D') && [letter('D'), t.donorK], has('G') && [letter('G'), t.gestK],
    P.some((p) => p.reviewed) && [<text y="10" fontSize="20" fontWeight="700" textAnchor="middle" fill="currentColor" stroke="none">*</text>, t.reviewedK, true],
  ].filter(Boolean);
};

// The whole sheet (heading, drawing, legend) in black on white, for print and image export
// view = [x, y, w, h] shows one part of it, for printing over several pages
const PAGE = [1240, 800], LAP = 90;
function sheetPlan(doc, lay, t) {
  const m = doc.meta, W = Math.max(lay.box.w + 40, 640), H0 = 30;
  const head = [[t.why, m.why], [t.dInf, m.informant], [t.dRec, m.recorder], [t.dDate, m.date]].filter((x) => x[1]).map(([a, b]) => `${a}: ${b}`);
  const headLines = wrapText(head.join('   '), Math.floor(W / 6.4));
  const titleLines = m.title ? wrapText(m.title, Math.floor(W / 11)) : [];
  const top = H0 + titleLines.length * 22 + headLines.length * 15;
  let ly = top + lay.box.h + 24;
  const legend = [];
  doc.conditions.forEach((c, i) => { const lines = wrapText(legendName(c), Math.floor(W / 6.8)); legend.push({ i, lines, y: ly }); ly += lines.length * 15 + 6; });
  const kinds = TIES.filter((k) => doc.ties.some((x) => x.type === k)), tieAt = ly;
  const more = marks(doc, t);
  ly += (kinds.length + more.length) * 20 + (doc.homes.length ? 20 : 0);
  const H = ly + 10, cut = (len, page) => { const n = len <= page ? 1 : Math.ceil((len - LAP) / (page - LAP)); return Array.from({ length: n }, (_, i) => i * (page - LAP)); };
  const ys = cut(H, PAGE[1]), xs = cut(W, PAGE[0]);
  return { W, H, H0, titleLines, headLines, top, legend, kinds, more, tieAt, pages: ys.flatMap((y, r) => xs.map((x, c) => ({ r: r + 1, c: c + 1, view: [x, y, ...PAGE] }))) };
}
function Sheet({ doc, lay, labels, t, view }) {
  const { W, H, H0, titleLines, headLines, top, legend, kinds, more, tieAt } = sheetPlan(doc, lay, t);
  return (
    <svg color="#0f172a" xmlns="http://www.w3.org/2000/svg" viewBox={view ? view.join(' ') : `0 0 ${W} ${H}`} width={view ? view[2] : W} height={view ? view[3] : H} fontFamily={FONT}>
      <rect width={W} height={H} fill="#ffffff" />
      {titleLines.map((s, i) => <text key={i} x="20" y={H0 + i * 22} fontSize="17" fontWeight="700" fill="#0f172a">{s}</text>)}
      {headLines.map((s, i) => <text key={i} x="20" y={H0 + titleLines.length * 22 + i * 15 - 4} fontSize="11" fill="#334155">{s}</text>)}
      <g transform={`translate(${(W - lay.box.w) / 2 - lay.box.x},${top - lay.box.y})`}><Drawing doc={doc} lay={lay} labels={labels} t={t} ink="#0f172a" paper="#ffffff" uid="s" /></g>
      {legend.map(({ i, lines, y }) => <g key={i}><svg x="21" y={y - 11} width="14" height="14" viewBox="-7 -7 14 14"><path d={sector(i, doc.conditions.length, 7)} fill="#0f172a" />{doc.conditions.length > 4 && <path d={spokes(doc.conditions.length, 7)} stroke="#0f172a" strokeWidth=".6" />}</svg><rect x="21" y={y - 11} width="14" height="14" fill="none" stroke="#0f172a" strokeWidth="1.4" />{lines.map((x, k) => <text key={k} x="44" y={y + k * 15} fontSize="12" fill="#0f172a">{x}</text>)}</g>)}
      {more.map(([pic, label, bare], i) => { const y = tieAt + (kinds.length + (doc.homes.length ? 1 : 0) + i) * 20 - 4; return <g key={'m' + i} transform={`translate(28,${y})`}><g transform="scale(.75)" stroke="#0f172a" strokeWidth="1.6" fill="none">{pic}{!bare && <rect x="-9" y="-9" width="18" height="18" />}</g><text x="16" y="4" fontSize="12" fill="#0f172a">{label}</text></g>; })}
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
          <button onClick={onClose} aria-label={t.shut} title={t.shut} className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"><Icon d={I.x} /></button>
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
function QuickStart({ t, hasWork, onCreate, onClose, onExample, onGuide }) {
  const [q, setQ] = useState({ sex: 'F', brothers: 0, sisters: 0, sons: 0, daughters: 0, grandparents: true, pUncles: 0, pAunts: 0, mUncles: 0, mAunts: 0 });
  const step = (k) => <Stepper key={k} label={t[k]} value={q[k]} onChange={(v) => setQ({ ...q, [k]: v })} />;
  return (
    <Modal title={t.quick} t={t} onClose={onClose} footer={<><button type="button" data-example className={`${BTN} h-10 px-3`} onClick={onExample}>{t.example}</button><button type="button" data-guide className={`${BTN} h-10 px-3 ml-1.5 mr-auto`} onClick={onGuide}>{t.guide}</button><button className={PRIMARY} data-create onClick={() => onCreate(q)}>{t.create}</button></>}>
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
    [P({ sex: 'F', car: { c1: 1 } }), t.carrier, [{ id: 'c1' }, { id: 'c2' }]], [P({ sex: 'F', gene: 'presym' }), t.presym], [P({ status: 'dead' }), t.dead], [P({ sex: 'U', count: 3 }), t.several],
    [P({ sex: 'U', status: 'preg' }), t.preg], [P({ sex: 'U', status: 'sb' }), t.sb + ' (SB)'], [P({ status: 'sab' }), t.sab + ' (SAB)'], [P({ status: 'top' }), t.top + ' (TOP)'],
    [P({ status: 'ect' }), t.ect + ' (ECT)'], [P({ adopted: 'in' }), t.adoptK], [P({ sex: 'F', aff: { c1: '' } }), t.probandK, one, true], [P({ sex: 'F', consultand: true }), t.consK],
    [P({}), t.donorK, null, false, 'D'], [P({ sex: 'F' }), t.gestK, null, false, 'G'], [P({ reviewed: true }), t.reviewedK],
  ];
  const line = (d, label) => [<svg viewBox="-40 -26 80 52" className="w-16 h-11 shrink-0" stroke="currentColor" strokeWidth="1.8" fill="none" aria-hidden="true">{d}</svg>, label];
  const pair = <><rect x="-38" y="-9" width="18" height="18" /><circle cx="29" r="9" /></>;
  const tw = <><rect x="-27" y="6" width="16" height="16" /><rect x="11" y="6" width="16" height="16" /><path d="M0 -24V-16L-19 6M0 -16L19 6" /></>;
  const lines = [
    line(<>{pair}<path d="M-20 0H20" /></>, t.couple), line(<>{pair}<path d="M-20 0H20" strokeDasharray="5 4" /></>, t.cohab), line(<>{pair}<path d="M-20 0H20M-3 7L3 -7" /></>, t.sep), line(<>{pair}<path d="M-20 0H20M-5 7L1 -7M1 7L7 -7" /></>, t.div),
    line(<>{pair}<path d="M-20 -2.5H20M-20 2.5H20" /></>, t.consL), line(<><rect x="-38" y="-20" width="16" height="16" /><circle cx="30" cy="-12" r="8" /><path d="M-22 -12H22M0 -12V12M-8 12H8" /></>, t.childK1), line(<><rect x="-38" y="-20" width="16" height="16" /><circle cx="30" cy="-12" r="8" /><path d="M-22 -12H22M0 -12V12M-8 12H8M-8 17H8" /></>, t.childK2), line(<>{tw}<path d="M-10 -5H10" /></>, t.twinsMz), line(tw, t.twinsDz), line(<>{tw}<text y="2" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor" stroke="none">?</text></>, t.unkTwin),
  ];
  return (
    <Modal title={t.key} t={t} onClose={onClose}>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-slate-800">
        {items.map(([p, label, conds, prob, letter], i) => <div key={i} className="flex items-center gap-2 text-[11px] leading-tight min-w-0"><svg viewBox="-50 -30 86 66" className="w-14 h-12 shrink-0" fontFamily={FONT} aria-hidden="true"><PersonSymbol p={p} conds={conds || []} uid={'key' + i} ink={ink} paper={paper} proband={prob} letter={letter} /></svg><span className="min-w-0">{label}</span></div>)}
        {lines.map(([svg, label], i) => <div key={'l' + i} className="flex items-center gap-1 text-[11px] leading-tight min-w-0">{svg}<span className="min-w-0">{label}</span></div>)}
        {TIES.map((k) => <div key={k} className="flex items-center gap-2 min-h-[28px] text-[11px] leading-tight min-w-0"><TieIcon type={k} dark={dark} /><span className="min-w-0">{t[k]}</span></div>)}
        <div className="flex items-center gap-2 min-h-[28px] text-[11px] leading-tight min-w-0"><svg viewBox="-26 -9 52 18" className="w-11 h-4 shrink-0" aria-hidden="true"><rect x="-24" y="-7" width="48" height="14" rx="5" fill="none" stroke={HOME_LINE(dark)} strokeWidth="1.8" strokeDasharray="6 4" /></svg><span className="min-w-0">{t.homeK}</span></div>
      </div>
      <p className="text-[11px] text-slate-600">{t.numK}</p>
      <p className="text-[11px] text-slate-600">{t.keySource} {REFS.map(([n, u]) => <React.Fragment key={u}><a className="text-indigo-600 underline" href={u} target="_blank" rel="noopener noreferrer">{n}</a>, </React.Fragment>)}<a className="text-indigo-600 underline" href={REF_URL} target="_blank" rel="noopener noreferrer">University of Iowa, How to Draw a Pedigree</a></p>
      <p className="text-[11px] text-slate-600">{t.disc}</p>
      <p className="text-[11px] text-slate-600">{t.privacy}</p>
      <p className="text-[11px] font-semibold text-slate-600">Made by Warodom Phaenthong, M.D.</p>
    </Modal>
  );
}

function GuideModal({ t, onClose, onExample }) {
  return (
    <Modal title={t.guide} t={t} onClose={onClose} footer={<><button data-example className={`${BTN} h-10 px-3 mr-auto`} onClick={onExample}>{t.example}</button><button className={PRIMARY} onClick={onClose}>{t.done}</button></>}>
      <ol className="space-y-3">{t.steps.map(([a, b], i) => <li key={i} className="flex gap-3"><span className="w-6 h-6 shrink-0 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold flex items-center justify-center">{i + 1}</span><p className="text-sm text-slate-700 min-w-0"><b className="block text-slate-800">{a}</b>{b}</p></li>)}</ol>
    </Modal>
  );
}

function ExportModal({ t, doc, lay, labels, share, setShare, many, setMany, onImage, onPrint, onClose }) {
  const n = sheetPlan(doc, lay, t).pages.length;
  return (
    <Modal title={t.export} t={t} onClose={onClose} footer={<div className="flex flex-wrap gap-1.5 justify-end">{['png', 'svg'].map((k) => <button key={k} data-export={k} onClick={() => onImage(k)} className={`${BTN} h-10 px-3`}>{t[k]}</button>)}<button data-print className={PRIMARY} onClick={onPrint}>{t.print}</button></div>}>
      <Seg label={t.version} value={share} options={[[false, t.full], [true, t.shareable]]} onChange={setShare} />
      {share ? <div className="space-y-1.5"><p className="text-xs text-slate-600">{t.shareHides}</p><p className="text-xs font-semibold text-slate-700">{t.shareWarn}</p></div> : <p className="text-xs text-slate-600">{t.fullWarn}</p>}
      {n > 1 && <Seg label={t.paper} value={many} options={[[false, t.onePage], [true, t.manyPages(n)]]} onChange={setMany} />}
      <div><Label>{t.preview}</Label><div data-preview className="preview rounded-lg border border-slate-200 overflow-hidden bg-white"><Sheet doc={doc} lay={lay} labels={labels} t={t} /></div></div>
    </Modal>
  );
}

function ReviewModal({ t, lay, found, onPerson, onClose }) {
  const who = (list) => list.map((x) => <button key={x} onClick={() => onPerson(x)} className="min-h-[30px] px-2 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold">{placeName(lay, x)}</button>);
  const rules = ['fhs', 'lynch', 'heart'], met = rules.filter((k) => found.hits.some((h) => h.rule === k));
  const about = (k) => <p className="text-xs text-slate-600">{t.ruleDo[k]} <a className="text-indigo-600 underline" href={RULE_REF[k][1]} target="_blank" rel="noopener noreferrer">{RULE_REF[k][0]}</a></p>;
  return (
    <Modal title={t.rTitle} t={t} onClose={onClose}>
      <p className="text-xs text-slate-600">{met.length ? t.rIntro : t.rNone}</p>
      {met.map((k) => <section key={k} data-rule={k} className="rounded-lg border border-slate-200 p-3 space-y-2"><h3 className="text-sm font-extrabold text-slate-800">{t.rule[k]}</h3>
        {found.hits.filter((h) => h.rule === k).map((h) => <div key={h.q} className="space-y-1">{h.q > 0 && <p className="text-xs font-semibold text-slate-700">{t.fhsQ[h.q]}</p>}<div className="flex flex-wrap gap-1">{who(h.who)}</div></div>)}
        {about(k)}</section>)}
      {found.ask.length > 0 && <div data-ask className="space-y-1"><p className="text-xs font-semibold text-slate-700">{t.rAsk}</p><div className="flex flex-wrap gap-1">{who(found.ask)}</div></div>}
      {met.length < rules.length && <div className="space-y-2 border-t border-slate-200 pt-3"><Label>{t.rChecked}</Label>{rules.filter((k) => !met.includes(k)).map((k) => <div key={k}><p className="text-xs font-semibold text-slate-700">{t.rule[k]}</p>{about(k)}</div>)}</div>}
      <p className="text-[11px] text-slate-600">{t.rLimits}</p>
    </Modal>
  );
}

function DetailsModal({ t, doc, setMeta, showNames, setShowNames, showRel, setShowRel, short, setShort, onClose }) {
  const f = (k, label, type) => <Input label={label} type={type || 'text'} value={doc.meta[k]} onChange={(v) => setMeta(k, v)} />;
  return (
    <Modal title={t.details} t={t} onClose={onClose} footer={<button className={PRIMARY} onClick={onClose}>{t.done}</button>}>
      <p className="text-xs text-slate-600">{t.dHint}</p>
      {f('title', t.dTitle)}{f('why', t.why)}{f('informant', t.dInf)}{f('recorder', t.dRec)}{f('date', t.dDate, 'date')}
      <label className="flex items-center gap-2 text-xs text-slate-700 min-h-[34px]"><input type="checkbox" className="w-4 h-4 accent-indigo-600" checked={showNames} onChange={(e) => setShowNames(e.target.checked)} />{t.showNames}</label>
      <label className="flex items-center gap-2 text-xs text-slate-700 min-h-[34px]"><input type="checkbox" data-short className="w-4 h-4 accent-indigo-600" checked={short} onChange={(e) => setShort(e.target.checked)} />{t.shortDx}</label>
      <label className="flex items-center gap-2 text-xs text-slate-700 min-h-[34px]"><input type="checkbox" data-show-rel className="w-4 h-4 accent-indigo-600" checked={showRel} onChange={(e) => setShowRel(e.target.checked)} />{t.showRel}</label>
    </Modal>
  );
}

/* ---------- Person panel ---------- */
const Toggle = ({ on, onClick, children, ...rest }) => <button type="button" aria-pressed={on} onClick={onClick} className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-semibold ${on ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`} {...rest}>{children}</button>;
function UnionFields({ t, doc, u, act, setUnion }) {
  const kin = kinship(doc, u.a, u.b), over = u.status === 'sep' || u.status === 'div', text = (k) => (v) => act((d) => { d.unions[u.id][k] = v; }, `${u.id}.${k}`);
  return (
    <>
      <Seg label={t.pStatus} value={u.status} options={UNION_STATUS.map((x) => [x, t[x || 'together']])} onChange={(v) => setUnion(u.id, 'status', v)} />
      <div className="grid grid-cols-2 gap-2 items-end"><Input label={t.year} value={u.year} onChange={text('year')} maxLength={8} />{over && <Input label={t.endYear} value={u.endYear} onChange={text('endYear')} maxLength={8} />}</div>
      <Toggle on={isConsang(doc, u)} onClick={() => setUnion(u.id, 'consang', isConsang(doc, u) ? 'no' : 'yes')}>{t.consang}</Toggle>
      {isConsang(doc, u) && !kin && <Input label={t.degree} placeholder={t.degreePh} value={u.degree} onChange={text('degree')} maxLength={40} />}
      {!u.children.length && <Seg label={t.childless} value={u.childless} options={[['', t.notRec], ['choice', t.choice], ['infertile', t.infertile]]} onChange={(v) => setUnion(u.id, 'childless', v)} />}
      {!u.children.length && u.childless && <Input label={t.reason} placeholder={t.reasonPh} value={u.reason} onChange={text('reason')} maxLength={26} />}
    </>
  );
}
const ROUND = 'w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100';
const SIDE = 'side bg-white border-t lg:border-t-0 lg:border-l border-slate-200 shrink-0 h-[44%] lg:h-auto lg:w-80 flex flex-col min-h-0';
const SideHead = ({ t, title, sub, onClose, children }) => (
  <div className="flex items-center justify-between pl-4 pr-2 py-1.5 border-b border-slate-200 shrink-0">
    <h2 className="text-lg font-extrabold text-slate-800 leading-tight min-w-0">{title}<span data-relation className="text-xs font-semibold text-slate-500 ml-2">{sub}</span></h2>
    <span className="flex shrink-0">{children}<button onClick={onClose} aria-label={t.shut} title={t.shut} className={ROUND}><Icon d={I.x} /></button></span>
  </div>
);
const TABS = ['fam', 'health', 'more'];
// Someone just added: type the age at once, without leaving the person being asked about
function QuickAge({ t, lang, doc, lay, fresh, act, onNext, onHealth }) {
  const id = fresh[0], p = doc.people[id], box = useRef(null), born = p.status === 'alive' || p.status === 'dead';
  useEffect(() => { if (box.current) box.current.focus({ preventScroll: true }); }, [id]);
  return (
    <form data-quick onSubmit={(e) => { e.preventDefault(); if (fresh.length < 2 && box.current) box.current.blur(); onNext(); }} className="shrink-0 px-4 py-2 border-b border-slate-200 bg-slate-50 space-y-1.5">
      <p className="text-xs text-slate-700" aria-live="polite">{t.added}: <b>{placeName(lay, id)}</b> {relationTo(doc, id, lang)}</p>
      <div className="flex items-center gap-1.5">
        <input ref={box} data-quick-age aria-label={`${born ? t.age : t.ageGest}: ${placeName(lay, id)}`} placeholder={born ? t.age : t.ageGest} enterKeyHint={fresh.length > 1 ? 'next' : 'done'} className={`${FIELD} flex-1 min-w-0`} maxLength={40} autoComplete="off" value={p.age} onChange={(e) => { const v = e.target.value; act((d) => { d.people[id].age = v; }, `${id}.age`); }} />
        {born && <Toggle on={p.status === 'dead'} onClick={() => act((d) => { d.people[id].status = p.status === 'dead' ? 'alive' : 'dead'; })}>{t.dead}</Toggle>}
        <Toggle data-quick-health onClick={() => onHealth(id)}>{t.tabs.health}</Toggle>
        <button data-quick-next className={`${PRIMARY} !h-9 !px-3 !text-xs`}>{fresh.length > 1 ? t.next : t.done}</button>
      </div>
    </form>
  );
}
// Opened by tapping a partner line or a relationship line
function LinePanel({ t, doc, lay, id, act, setUnion, dark, onClose }) {
  const u = doc.unions[id], m = doc.ties.find((x) => x.id === id), [a, b] = u ? [u.a, u.b] : [m.a, m.b];
  return (
    <section data-line-panel aria-label={u ? t.partners : t.between} className={SIDE}>
      <SideHead t={t} title={`${placeName(lay, a)} ${!u && m.type === 'abuse' ? '→' : '–'} ${placeName(lay, b)}`} sub={u ? t.partners : t.between} onClose={onClose} />
      <div className="overflow-y-auto p-4 space-y-4 flex-1 min-h-0">
        {u ? <UnionFields t={t} doc={doc} u={u} act={act} setUnion={setUnion} /> : <>
          <div className="grid grid-cols-2 gap-1.5">{TIES.map((k) => <button key={k} data-set-tie={k} aria-pressed={m.type === k} onClick={() => act((d) => { d.ties.find((x) => x.id === id).type = k; })} className={`flex items-center gap-1.5 min-h-[38px] px-2 rounded-lg border text-left text-[11px] font-semibold leading-tight text-slate-700 ${m.type === k ? 'bg-indigo-50 border-indigo-600' : 'bg-white border-slate-200 hover:bg-slate-50'}`}><TieIcon type={k} dark={dark} /><span className="min-w-0">{t[k]}</span></button>)}</div>
          <div className="flex flex-wrap gap-1.5">
            {m.type === 'abuse' && <button onClick={() => act((d) => { const x = d.ties.find((y) => y.id === id); [x.a, x.b] = [x.b, x.a]; })} className={`${BTN} min-h-[36px] px-3`}><Icon d={I.swap} className="w-3.5 h-3.5" />{t.harmer}</button>}
            <button data-delete-tie onClick={() => act((d) => { setTie(d, m.a, m.b, ''); return null; })} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"><Icon d={I.trash} className="w-3.5 h-3.5" />{t.tieDel}</button>
          </div></>}
      </div>
    </section>
  );
}
const mini = (sex) => <svg viewBox="-23 -23 46 46" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="4" aria-hidden="true">{shapeOf({ sex, status: 'alive' })}</svg>;
function Panel({ t, lang, doc, lay, id, act, grow, fresh, setFresh, tab, setTab, step, ageAt, onHealth, setField, setUnion, startLink, startTie, startArt, editHome, dark, onClose }) {
  const p = doc.people[id], pu = parentsOf(doc, id), us = unionsOf(doc, id);
  const [uid, setUid] = useState('');
  const [cond, setCond] = useState('');
  const [common, setCommon] = useState(!doc.conditions.length);
  const body = useRef(null);
  useEffect(() => { setUid(''); setCond(''); }, [id]);
  useEffect(() => { if (body.current) body.current.scrollTop = 0; }, [id, tab]);
  useEffect(() => { const e = ageAt && body.current && body.current.querySelector('[data-age]'); if (e) { e.focus(); e.select(); } }, [ageAt]);
  const pickU = us.some((u) => u.id === uid) ? uid : us.length ? us[us.length - 1].id : '';
  const born = p.status === 'alive' || p.status === 'dead';
  const rel = [
    ['parents', <Icon d="M5 12V6h5v6z|M17 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6|M10 9h4|M12 9v9" />, () => grow('parents', id), !!pu],
    ['partner', mini(opposite(p.sex)), () => grow('partner', id), !born],
    ['brother', mini('M'), () => grow('brother', id)],
    ['sister', mini('F'), () => grow('sister', id)],
    ['son', mini('M'), () => grow('son', id, pickU), !born],
    ['daughter', mini('F'), () => grow('daughter', id, pickU), !born],
    ['twin', <Icon d="M12 4L6 15|M12 4l6 11|M4 15h4v4H4z|M16 15h4v4h-4z" />, () => grow('twin', id)],
    ['pregnancy', mini('U'), () => grow('pregnancy', id, pickU), !born],
  ];
  const addDx = (name, code) => act((d) => {
      let c = d.conditions.find((x) => (code ? x.code === code : x.name.toLowerCase() === name.toLowerCase()));
      if (!c) { c = { id: 'c' + d.next++, name, code }; d.conditions.push(c); }
      delete d.people[id].car[c.id];
      if (!(c.id in d.people[id].aff)) d.people[id].aff[c.id] = '';
  });
  const addCond = (e) => { e.preventDefault(); const name = cond.trim(); if (name) { addDx(name, codeFor(name)); setCond(''); } };
  const mark = (c, kind) => act((d) => { const q = d.people[id], on = c in q[kind]; delete q.aff[c]; delete q.car[c]; if (!on) q[kind][c] = kind === 'aff' ? '' : 1; });
  const nudge = (n) => act((d) => { d.people[id].nudge = Math.round(lay.pos[id].x - lay.auto[id] + n); });
  const solo = born && !us.length;
  const gone = id === doc.proband ? 0 : removalSet(doc, id).length;
  return (
    <section aria-label={placeName(lay, id)} data-panel className={SIDE}>
      <SideHead t={t} title={placeName(lay, id)} sub={id === doc.proband ? t.proband : relationTo(doc, id, lang)} onClose={onClose}>{Object.keys(doc.people).length > 1 && [[-1, I.left, t.prevP], [1, I.right, t.nextP]].map(([n, ic, l]) => <button key={n} data-step={n} onClick={() => step(n)} aria-label={l} title={l} className={ROUND}><Icon d={ic} /></button>)}</SideHead>
      <div role="tablist" aria-label={placeName(lay, id)} className="flex shrink-0 border-b border-slate-200 px-2">{TABS.map((k, i) => <button key={k} role="tab" data-tab={k} id={'tab-' + k} aria-controls="panel-body" aria-selected={tab === k} tabIndex={tab === k ? 0 : -1} onClick={() => setTab(k)} onKeyDown={(e) => { const n = { ArrowLeft: 2, ArrowRight: 1 }[e.key]; if (n) { const to = TABS[(i + n) % 3]; setTab(to); e.currentTarget.parentNode.querySelector(`[data-tab=${to}]`).focus(); } }} className={`flex-1 h-10 text-xs font-bold border-b-2 ${tab === k ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-600'}`}>{t.tabs[k]}</button>)}</div>
      {fresh.length > 0 && <QuickAge t={t} lang={lang} doc={doc} lay={lay} fresh={fresh} act={act} onNext={() => setFresh(fresh.slice(1))} onHealth={onHealth} />}
      <div ref={body} role="tabpanel" id="panel-body" aria-labelledby={'tab-' + tab} className="overflow-y-auto p-4 space-y-4 flex-1 min-h-0">
        {tab === 'fam' && <>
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
                    {[['gparents', (d) => { addGrandparents(d, id, side); }, par && parentsOf(doc, par)], ['uncle', (d) => { addUncleAunt(d, id, side, 'M'); }], ['aunt', (d) => { addUncleAunt(d, id, side, 'F'); }], ['halfB', (d) => { addHalfSibling(d, id, side, 'M'); }], ['halfS', (d) => { addHalfSibling(d, id, side, 'F'); }]].map(([k, go, off]) => <button key={k} data-add={k + side} disabled={!!off} onClick={() => grow(go, id, k === 'gparents')} className="min-h-[34px] px-2.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold">{t[k]}</button>)}
                  </div>
                </div>
              );
            })}
          </details>
        </div>

        {us.map((u) => (
          <div key={u.id} className="border-t border-slate-200 pt-3 space-y-3">
            <Label>{t.withP} {placeName(lay, partnerIn(u, id))}{kinship(doc, u.a, u.b) ? ` · ${t.kin[kinship(doc, u.a, u.b).join(',')] || t.related}` : ''}</Label>
            <UnionFields t={t} doc={doc} u={u} act={act} setUnion={setUnion} />
          </div>
        ))}
        {solo && <div className="border-t border-slate-200 pt-3 space-y-3"><Seg label={t.childless} value={p.childless} options={[['', t.notRec], ['choice', t.choice], ['infertile', t.infertile]]} onChange={(v) => setField(id, 'childless', v)} />{p.childless && <Input label={t.reason} placeholder={t.reasonPh} value={p.reason} onChange={(v) => setField(id, 'reason', v)} maxLength={40} />}</div>}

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

        </>}
        {tab === 'health' && <>
        <div className="grid grid-cols-2 gap-2">
          <Input label={p.status === 'dead' ? t.ageDead : born ? t.age : t.ageGest} placeholder={born ? t.agePh : t.gestPh} value={p.age} onChange={(v) => setField(id, 'age', v)} maxLength={40} data-age enterKeyHint="next" onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); step(1, true); } }} />
          <Input label={t.name} value={p.name} onChange={(v) => setField(id, 'name', v)} maxLength={80} autoComplete="off" />
        </div>
        <Seg label={t.status} value={p.status} options={(us.length ? ['alive', 'dead'] : STATUSES).map((s) => [s, t[s]])} onChange={(v) => setField(id, 'status', v)} />
        <Seg label={t.sex} value={p.sex} options={['M', 'F', 'U'].map((s) => [s, t[s]])} onChange={(v) => setField(id, 'sex', v)} />

        <div role="group" aria-label={t.conditions}>
          <Label>{t.conditions}</Label>
          <div className="space-y-1.5">
            {doc.conditions.map((c, i) => {
              const on = c.id in p.aff, car = c.id in p.car;
              return (
                <div key={c.id} data-dx={c.code || c.id} className="flex flex-wrap items-center gap-1.5">
                  <button aria-pressed={on} onClick={() => mark(c.id, 'aff')} className={`flex-1 min-w-[9rem] flex items-center gap-2 min-h-[36px] px-2.5 py-1 rounded-lg border text-xs font-semibold text-left ${on ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}><Swatch i={i} n={doc.conditions.length} /><span className="min-w-0 break-words">{c.name}</span></button>
                  {on ? <input aria-label={`${t.onset}: ${c.name}`} title={t.onset} placeholder={t.age} className={`${FIELD} !w-[4.5rem] shrink-0`} maxLength={20} value={p.aff[c.id]} onChange={(e) => { const v = e.target.value; act((d) => { d.people[id].aff[c.id] = v; }, `${id}.${c.id}`); }} />
                    : <Toggle data-carrier on={car} aria-label={`${t.carrier}: ${c.name}`} onClick={() => mark(c.id, 'car')}>{t.carrier}</Toggle>}
                  <button aria-label={`${t.removeCond}: ${c.name}`} title={t.removeCond} onClick={() => act((d) => { d.conditions = d.conditions.filter((x) => x.id !== c.id); Object.values(d.people).forEach((x) => { delete x.aff[c.id]; delete x.car[c.id]; }); })} className="w-8 h-9 shrink-0 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"><Icon d={I.x} className="w-3.5 h-3.5" /></button>
                </div>
              );
            })}
            {doc.conditions.length < MAX_CONDITIONS
              ? <form onSubmit={addCond} className="flex gap-1.5"><input data-cond aria-label={t.addCond} placeholder={t.addCondPh} className={FIELD} maxLength={80} value={cond} onChange={(e) => setCond(e.target.value)} /><button className={`${BTN} px-3 shrink-0`}>{t.add}</button></form>
              : <p className="text-[11px] text-slate-500">{t.maxCond}</p>}
            {doc.conditions.length < MAX_CONDITIONS && <details open={common} onToggle={(e) => setCommon(e.currentTarget.open)}><summary className="text-xs font-bold text-slate-700 cursor-pointer py-1">{t.common}</summary><div className="flex flex-wrap gap-1.5 pt-1">{DX_CODES.filter((k) => !doc.conditions.some((c) => c.code === k)).map((k) => <button key={k} data-common={k} onClick={() => addDx('', k)} className="min-h-[34px] px-2.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold text-left">{t.dx[k]}</button>)}</div></details>}
          </div>
        </div>

        <Seg label={t.gene} value={p.gene} options={[['', t.none], ...(p.gene === 'carrier' ? [['carrier', t.carrier]] : []), ['presym', t.presym]]} onChange={(v) => setField(id, 'gene', v)} />
        <Input label={t.notes} placeholder={t.notesPh} value={p.notes} onChange={(v) => setField(id, 'notes', v)} maxLength={200} />
        {!pu && <Input label={t.eth} value={p.eth} onChange={(v) => setField(id, 'eth', v)} maxLength={16} />}
        <Toggle data-reviewed on={p.reviewed} onClick={() => setField(id, 'reviewed', !p.reviewed)}>{t.reviewed}</Toggle>
        <button data-next-person onClick={() => step(1, true)} className={`${BTN} w-full h-10`}>{t.nextP}<Icon d={I.right} className="w-3.5 h-3.5" /></button>
        </>}
        {tab === 'more' && <>
        {born && <div data-social className="space-y-4">
            <Seg label={t.smoke} value={p.smoke} options={[['', t.notRec], ['never', t.never], ['ex', t.ex], ['now', t.now]]} onChange={(v) => setField(id, 'smoke', v)} />
            <Seg label={t.drink} value={p.drink} options={[['', t.notRec], ['no', t.no], ['yes', t.yes], ['harm', t.harm]]} onChange={(v) => setField(id, 'drink', v)} />
            <Input label={t.job} value={p.job} onChange={(v) => setField(id, 'job', v)} maxLength={40} />
            <Toggle on={p.carer} onClick={() => setField(id, 'carer', !p.carer)}>{t.carer}</Toggle>
          </div>}

        <div className="space-y-4" data-more>
            {pu && pu.children.length > 1 && <div role="group" aria-label={t.order}><Label>{t.order}</Label><div className="flex gap-1.5">{[[-1, I.left, t.earlier], [1, I.right, t.later]].map(([n, ic, l]) => <button key={n} onClick={() => act((d) => moveSibling(d, id, n))} className={`${BTN} h-9 px-3`}><Icon d={ic} className="w-3.5 h-3.5" />{l}</button>)}</div></div>}
            {p.twin && <Seg label={t.zyg} value={p.zyg} options={[['mz', t.mz], ['dz', t.dz], ['', t.U]]} onChange={(v) => act((d) => Object.values(d.people).forEach((x) => { if (x.twin === p.twin) x.zyg = v; }))} />}
            <div role="group" aria-label={t.role}><Label>{t.role}</Label><div className="flex flex-wrap gap-1.5">
              <button disabled={id === doc.proband} onClick={() => act((d) => { d.proband = id; })} className={`${BTN} h-9 px-3`}>{t.makeProband}</button>
              <button aria-pressed={p.consultand} onClick={() => setField(id, 'consultand', !p.consultand)} className={`h-9 px-3 rounded-lg border text-xs font-bold ${p.consultand ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>{t.consultand}</button>
            </div></div>
            <div role="group" aria-label={t.position}><Label>{t.position}</Label><p className="text-[11px] text-slate-600 mb-1.5">{t.posHint}</p><div className="flex gap-1.5">{[[-60, I.left, t.nudgeL], [60, I.right, t.nudgeR]].map(([n, ic, l]) => <button key={n} data-nudge={n} onClick={() => nudge(n)} className={`${BTN} h-9 px-3`}><Icon d={ic} className="w-3.5 h-3.5" />{l}</button>)}</div></div>
            <div role="group" aria-label={t.art}><Label>{t.art}</Label><div className="flex flex-wrap gap-1.5">{ART.map((k) => { const q = artOf(doc, id, k); return <Toggle key={k} data-art={k} on={!!q} onClick={() => (q ? act((d) => { dropArt(d, id, k); }) : startArt(k))}>{t[k]}{q ? ` ${placeName(lay, q)}` : ''}</Toggle>; })}</div></div>
            {born && <Seg label={t.birthSex} value={p.birth} options={[['', t.none], ...['AMAB', 'AFAB', 'UAAB'].map((k) => [k, t[k]])]} onChange={(v) => setField(id, 'birth', v)} />}
            <Input label={t.place} value={p.place} onChange={(v) => setField(id, 'place', v)} maxLength={60} />
            <Seg label={t.adopted} value={p.adopted} options={[['', t.none], ['in', t.in], ['out', t.out]]} onChange={(v) => setField(id, 'adopted', v)} />
            {id !== doc.proband && !us.length && <Stepper label={t.count} value={p.count} min={1} max={99} onChange={(v) => setField(id, 'count', v)} />}
            {born && <button onClick={startLink} className={`${BTN} min-h-[36px] px-3`}><Icon d={I.link} className="w-3.5 h-3.5" />{t.linkP}</button>}
          </div>

        <div className="border-t border-slate-200 pt-3 flex flex-wrap gap-1.5">
          <button onClick={() => act((d) => { d.people[id] = { ...blankPerson(id, p.sex), twin: p.twin, zyg: p.zyg, nudge: p.nudge }; })} className={`${BTN} h-9 px-3`}>{t.clear}</button>
          {gone > 0 && <button data-delete onClick={() => act((d) => { removePerson(d, id); return null; }, null, t.removed(gone))} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"><Icon d={I.trash} className="w-3.5 h-3.5" />{gone > 1 ? t.delMore(gone) : t.del}</button>}
        </div>
        </>}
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

// The + buttons around the selected person
function Plus({ t, doc, id, x, y, k, low, W, onAdd }) {
  const [ask, setAsk] = useState(''), p = doc.people[id], us = unionsOf(doc, id), born = p.status === 'alive' || p.status === 'dead', r = SYM / 2, s = p.sex === 'F' ? -1 : 1;
  useEffect(() => { setAsk(''); }, [id]);
  const at = { parents: !parentsOf(doc, id) && [0, -(r * k + 24)], partner: born && !us.length && [s * (r * k + 25), 0], sib: [-s * (r * k + 25), 0], child: born && [0, low * k + 17] };
  const pickOne = { sib: [['brother', 'M'], ['sister', 'F']], child: [['son', 'M'], ['daughter', 'F'], ['pregnancy', 'U']] };
  const w = ask === 'child' ? 262 : 184;
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {Object.keys(at).filter((q) => at[q] && q !== ask).map((q) => <button key={q} data-plus={q} aria-label={t.plus[q]} title={t.plus[q]} onClick={() => (pickOne[q] ? setAsk(q) : onAdd(q))} style={{ left: x + at[q][0] - 18, top: y + at[q][1] - 18 }} className="plus absolute w-9 h-9 flex items-center justify-center pointer-events-auto"><span className="w-6 h-6 rounded-full bg-indigo-600 text-white shadow-sm flex items-center justify-center"><Icon d={I.plus} className="w-3.5 h-3.5" /></span></button>)}
      {ask && at[ask] && <div data-ask-sex role="group" aria-label={t.plus[ask]} style={{ left: Math.max(6, Math.min(W - w - 6, x + at[ask][0] - w / 2)), top: ask === 'sib' ? y - r * k - 56 : y + at[ask][1] - 21, width: w }} className="menu absolute flex gap-1 p-1 rounded-lg border border-slate-300 bg-white shadow-sm pointer-events-auto">{pickOne[ask].map(([q, sex]) => <button key={q} data-plus-add={q} onClick={() => { setAsk(''); onAdd(q); }} className="flex-1 min-w-0 h-9 px-1 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold inline-flex items-center justify-center gap-1">{mini(sex)}{t[q]}</button>)}</div>}
    </div>
  );
}

function Canvas({ doc, lay: fullLay, labels: fullLabels, briefLay, briefLabels, t, dark, sel, fresh, onAdd, onPick, onClear, linking, onLasso, grab, onGrab, onDrop, onTidy }) {
  const wrap = useRef(null), ptr = useRef(new Map()), drag = useRef(null);
  const [size, setSize] = useState([0, 0]);
  const [view, setView] = useState(null); // null = fitted; otherwise {k, x, y, brief} set by the user
  const [whole, setWhole] = useState(false); // the Fit button shows everyone, however small
  const [loop, setLoop] = useState(null);
  const legend = useRef(null), [leg, setLeg] = useState([0, 0]), [legOpen, setLegOpen] = useState(false);
  const rows = doc.conditions.length + marks(doc, t).length + TIES.filter((k) => doc.ties.some((x) => x.type === k)).length + (doc.homes.length ? 1 : 0);
  useEffect(() => { const e = legend.current, n = e ? [e.offsetWidth, e.offsetHeight] : [0, 0]; if (n[0] !== leg[0] || n[1] !== leg[1]) setLeg(n); });
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize([e.contentRect.width, e.contentRect.height]));
    ro.observe(wrap.current);
    return () => ro.disconnect();
  }, []);
  const [W, H] = size, pad = 12;
  // On a phone the selected person is brought close; the whole family is drawn with short, larger text
  const narrow = !!briefLay, near = narrow && !whole && fullLay.pos[sel] ? [sel, ...fresh].map((x) => fullLay.pos[x]).filter(Boolean) : null;
  const brief = narrow && (view ? !!view.brief : !near && W > 0 && Math.min((W - pad * 2) / fullLay.box.w, (H - pad * 2) / fullLay.box.h) < 0.8);
  const lay = brief ? briefLay : fullLay, labels = brief ? briefLabels : fullLabels, { box } = lay;
  const nearKey = near && near.map((q) => `${q.x},${q.y}`).join();
  const fitted = useMemo(() => {
    if (near) {
      const span = (a) => [Math.min(...near.map((q) => q[a])), Math.max(...near.map((q) => q[a]))], [x0, x1] = span('x'), [y0, y1] = span('y');
      const k = Math.max(0.6, Math.min(0.95, (W - 90) / (x1 - x0 || 1), (H - 130) / (y1 - y0 || 1)));
      return { k, x: W / 2 - ((x0 + x1) / 2) * k, y: H / 2 - ((y0 + y1) / 2) * k - 8 };
    }
    // on a wide screen the drawing makes room for the legend when they would meet
    const full = Math.min((W - pad * 2) / box.w, (H - pad * 2) / box.h, 1.4);
    const meets = (W - box.w * full) / 2 < leg[0] + 20 && (H + box.h * full) / 2 > H - leg[1] - 20;
    const side = W > 800 && leg[0] && meets ? leg[0] + 20 : 0, WW = W - side, k0 = Math.min((WW - pad * 2) / box.w, (H - pad * 2) / box.h, 1.4);
    // big families stay readable: stop shrinking and keep the selected person (or the proband) in view
    const k = Math.max(k0, whole ? 0.1 : brief ? 0.5 : 0.55), c = lay.pos[sel] || lay.pos[doc.proband];
    const axis = (len, b0, bl, at) => (bl * k <= len ? (len - bl * k) / 2 - b0 * k : Math.min(pad - b0 * k, Math.max(len - pad - (b0 + bl) * k, len / 2 - at * k)));
    return { k, x: side + axis(WW, box.x, box.w, c.x), y: axis(H, box.y, box.h, c.y) };
  }, [W, H, box.x, box.y, box.w, box.h, sel, lay, doc, leg, nearKey, whole, brief]);
  // buttons and fitting glide; fingers, mouse and wheel stay directly under the hand
  const goal = view || fitted, hand = useRef(false), seen = useRef(false);
  // when the short text gives way to the full text the rows move together with the view
  const swap = useRef({ sig: lay.sig, brief, ms: 900, now: false });
  if (swap.current.sig !== lay.sig) { const b = swap.current.brief !== brief; swap.current = { sig: lay.sig, brief, ms: b ? 840 : 900, now: b && (hand.current || !seen.current) }; }
  const v = useGlide(goal, `${goal.k},${goal.x},${goal.y}`, 420, mixView, hand.current || !seen.current);
  hand.current = false;
  seen.current = W > 0;
  const cur = useRef(v), aim = useRef(goal), now = useRef(null);
  cur.current = v; aim.current = goal; now.current = { brief, fullLay, briefLay, sel, W, H };
  const move1 = useGlide(lay, lay.sig, swap.current.ms, (a, b, p) => mixLayout(doc, a, b, p), !!grab || swap.current.now);
  // Zooming with the fingers changes between short and full text around whoever is nearest to them
  const settle = (c, px = now.current.W / 2, py = now.current.H / 2) => {
    const s = now.current, b = !!s.briefLay && (s.brief ? c.k < 0.95 : c.k < 0.7);
    if (b === s.brief) return { ...c, brief: b };
    const from = (s.brief ? s.briefLay : s.fullLay).pos, to = (b ? s.briefLay : s.fullLay).pos, far = (x) => Math.hypot(from[x].x * c.k + c.x - px, from[x].y * c.k + c.y - py);
    const x = Object.keys(from).reduce((m, q) => (far(q) < far(m) ? q : m));
    return { k: c.k, x: c.x + (from[x].x - to[x].x) * c.k, y: c.y + (from[x].y - to[x].y) * c.k, brief: b };
  };
  const byHand = (c) => { hand.current = true; setView(settle(c)); };
  const zoomAt = useCallback((f, px, py, glide) => { const c = glide ? aim.current : cur.current, k = Math.min(4, Math.max(0.1, c.k * f)), r = k / c.k; hand.current = !glide; setView(settle({ k, x: px - (px - c.x) * r, y: py - (py - c.y) * r }, px, py)); }, []);
  // keep a newly selected person on screen after the user has moved the view
  useEffect(() => {
    const p = lay.pos[sel];
    if (!p || !W || grab || narrow) return;
    setView((c) => {
      if (!c) return c;
      const sx = p.x * c.k + c.x, sy = p.y * c.k + c.y, m = 40;
      if (sx > m && sx < W - m && sy > m && sy < H - m) return c;
      return { ...c, x: W / 2 - p.x * c.k, y: H / 2 - p.y * c.k };
    });
  }, [sel, lay, W, H]);
  useEffect(() => { if (narrow && fullLay.pos[sel]) { setWhole(false); setView(null); } }, [sel, fresh[0]]);
  useEffect(() => { setView(null); setWhole(false); }, [doc.fitKey]);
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
    const g = e.target.closest('[data-person],[data-line]');
    if (ptr.current.size === 1) drag.current = { x: e.clientX, y: e.clientY, moved: false, hit: g && (g.getAttribute('data-person') || g.getAttribute('data-line')) };
    else if (drag.current) { if (drag.current.grab) onDrop(null); drag.current.grab = false; drag.current.moved = true; drag.current.loop = null; setLoop(null); }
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
    if (ptr.current.size === 1 && onGrab && dr.hit && dr.hit === sel && doc.people[sel] && (dr.grab || !dr.moved)) {
      // the selected person follows the hand; the view holds still
      if (!dr.grab && Math.hypot(now[0] - dr.x, now[1] - dr.y) <= 6) return;
      if (!dr.grab) { dr.grab = true; dr.moved = true; byHand({ ...cur.current }); }
      onGrab({ id: sel, dx: (now[0] - dr.x) / cur.current.k });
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
    if (dr && dr.grab) { onDrop(e.type === 'pointerup' ? (e.clientX - dr.x) / cur.current.k : null); return; }
    setLoop(null);
    if (e.type === 'pointerup' && dr && dr.loop && onLasso) { const c = cur.current; onLasso(Object.keys(lay.pos).filter((p) => inLoops([dr.loop], lay.pos[p].x * c.k + c.x, lay.pos[p].y * c.k + c.y))); return; }
    if (e.type === 'pointerup' && dr && !dr.moved) { if (dr.hit) onPick(dr.hit); else onClear(); }
  };
  const ctl = (ic, label, go) => <button onClick={go} aria-label={label} title={label} className={`${BTN} w-9 h-9`}><Icon d={ic} /></button>;
  return (
    <div className="relative flex-1 min-h-0 min-w-0">
      <div ref={wrap} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className={`canvas absolute inset-0 overflow-hidden bg-white ${linking ? 'linking' : ''}`}>
        {W > 0 && <svg width={W} height={H} aria-label={t.canvas} role="group" className="block"><g transform={`translate(${v.x},${v.y}) scale(${v.k})`}><Drawing doc={doc} lay={move1} labels={labels} t={t} ink={dark ? '#e2e8f0' : '#0f172a'} paper={dark ? '#151f32' : '#ffffff'} uid="m" sel={sel} fresh={fresh} onPick={onPick} onLine={linking ? null : onPick} dark={dark} brief={brief} /></g>{loop && <path d={`M${loop.map((p) => p.join(' ')).join('L')}Z`} fill="#6366f1" fillOpacity=".1" stroke="#6366f1" strokeWidth="2" />}</svg>}
      </div>
      {doc.people[sel] && move1.pos[sel] && !linking && !grab && !brief && v.k >= 0.6 && <Plus t={t} doc={doc} id={sel} x={move1.pos[sel].x * v.k + v.x} y={move1.pos[sel].y * v.k + v.y} k={v.k} low={SYM / 2 + 20 + labels[sel].length * LINE_H} W={W} onAdd={(q) => onAdd(q, sel)} />}
      <div className="absolute right-3 bottom-3 flex flex-col gap-1.5"><div className={`${sel ? 'hidden lg:flex' : 'flex'} flex-col gap-1.5`}>{ctl(I.plus, t.zoomIn, () => zoomAt(1.25, W / 2, H / 2, true))}{ctl(I.minus, t.zoomOut, () => zoomAt(0.8, W / 2, H / 2, true))}</div>{Object.values(doc.people).some((p) => p.nudge) && <div data-tidy>{ctl(I.tidy, t.tidy, onTidy)}</div>}{ctl(I.fit, t.fit, () => { setWhole(true); setView(null); })}</div>
      {(doc.conditions.length > 0 || doc.ties.length > 0 || marks(doc, t).length > 0) && !onLasso && !(sel && window.innerWidth < 1024) && (W < 800 && rows > 4 && !legOpen ? <button data-legend onClick={() => setLegOpen(true)} className={`${BTN} absolute left-3 bottom-3 h-9 px-3`}>{t.legend}</button> : <ul ref={legend} onClick={() => setLegOpen(false)} className={`${W < 800 && rows > 4 ? 'cursor-pointer' : 'pointer-events-none'} absolute left-3 bottom-3 max-w-[60%] space-y-1 bg-white rounded-lg border border-slate-200 px-2.5 py-2 text-slate-800`}>{doc.conditions.map((c, i) => <li key={c.id} className="flex items-center gap-2 text-[11px]"><Swatch i={i} n={doc.conditions.length} size={14} /><span className="min-w-0 break-words">{legendName(c)}</span></li>)}{marks(doc, t).map(([pic, label, bare], i) => <li key={'m' + i} className="flex items-center gap-2 text-[11px]"><svg viewBox="-10 -10 20 20" className="w-3.5 h-3.5 shrink-0" stroke="currentColor" strokeWidth="1.6" fill="none" aria-hidden="true">{pic}{!bare && <rect x="-9" y="-9" width="18" height="18" />}</svg><span className="min-w-0 break-words">{label}</span></li>)}{TIES.filter((k) => doc.ties.some((x) => x.type === k)).map((k) => <li key={k} className="hidden lg:flex items-center gap-2 text-[11px]"><TieIcon type={k} dark={dark} /><span className="min-w-0 break-words">{t[k]}</span></li>)}</ul>)}
    </div>
  );
}

/* ---------- App ---------- */
const store = (area, k, v) => { try { if (v === undefined) return window[area].getItem(k); window[area].setItem(k, v); } catch (e) {} return null; };
const NONE = [];
const today = () => { const n = new Date(); return new Date(n - n.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const download = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
let fitSeq = 0;
const refit = (d) => { d.fitKey = ++fitSeq; return d; };

function App() {
  const [lang, setLang] = useState(() => (store('localStorage', 'ped-lang') === 'th' ? 'th' : 'en'));
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const [showNames, setShowNames] = useState(true);
  const [showRel, setShowRel] = useState(() => store('localStorage', 'ped-show-rel') === '1');
  const [short, setShort] = useState(() => store('localStorage', 'ped-short') !== '0');
  const [tab, setTab] = useState('fam');
  const [added, setFresh] = useState([]); // people just added, waiting for an age
  const [ageAt, setAgeAt] = useState(0); // changes when the cursor should go to Age
  const [menu, setMenu] = useState(false);
  const [narrow, setNarrow] = useState(() => window.innerWidth < 800);
  const t = TEXT[lang];
  const saved = useMemo(() => { try { return parseDoc(store('sessionStorage', 'ped-doc')); } catch (e) { return null; } }, []);
  const [h, setH] = useState(() => { const d = saved || newDoc(); if (!saved) d.meta.date = today(); return { past: [], doc: refit(d), next: [], tag: null }; });
  const [sel, setSel] = useState(null);
  const [dlg, setDlg] = useState(saved ? null : 'new');
  const [link, setLink] = useState(null);
  const [home, setHome] = useState(null); // household being drawn: {id, name, members}
  const [toast, setToast] = useState(null);
  const [grab, setGrab] = useState(null); // {id, dx} while someone is dragged
  const [share, setShare] = useState(false);
  const [many, setMany] = useState(false);
  const file = useRef(null), dirty = useRef(false), live = useRef(h);
  live.current = h;
  const doc = useMemo(() => named(h.doc, t, short), [h.doc, t, short]);
  const picked = doc.people[sel] ? sel : null, line = doc.unions[sel] || doc.ties.some((x) => x.id === sel) ? sel : null;

  const fresh = useMemo(() => added.filter((x) => doc.people[x]), [added, doc]);
  useEffect(() => { setFresh([]); }, [sel]);
  useEffect(() => { const f = () => setNarrow(window.innerWidth < 800); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  useEffect(() => { if (!menu) return undefined; const f = (e) => { if (!e.target.closest || !e.target.closest('[data-menu-box]')) setMenu(false); }; document.addEventListener('pointerdown', f); return () => document.removeEventListener('pointerdown', f); }, [menu]);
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
  // Adds a relative (by name, or by a function of the document) and asks for the age. Only the person meant is asked about, not relatives drawn along with them.
  const grow = (how, id, more) => {
    const kids = { son: 'M', daughter: 'F', pregnancy: 'U' }, sibs = { brother: 'M', sister: 'F' }, was = live.current.doc.people;
    const done = act((d) => {
      if (typeof how === 'function') how(d);
      else if (how === 'parents') addParents(d, id);
      else if (how === 'partner') addPartner(d, id);
      else if (how === 'twin') addTwin(d, id);
      else if (sibs[how]) addSibling(d, id, sibs[how]);
      else { const us = unionsOf(d, id), c = addChild(d, id, kids[how], more || (us.length ? us[us.length - 1].id : '')); if (how === 'pregnancy') d.people[c].status = 'preg'; }
    });
    if (!done) return;
    const neu = Object.keys(live.current.doc.people).filter((x) => !was[x]);
    setFresh(how === 'parents' || more === true ? neu : neu.slice(-1));
  };
  const load = (d) => { act(() => {}); live.current = { ...live.current, doc: refit(d) }; setH(live.current); setLink(null); setHome(null); };
  const undo = () => { const c = live.current; if (c.past.length) { dirty.current = true; setToast(null); setLink(null); setHome(null); setH({ past: c.past.slice(0, -1), doc: c.past[c.past.length - 1], next: [c.doc, ...c.next], tag: null }); } };
  const redo = () => { const c = live.current; if (c.next.length) { dirty.current = true; setLink(null); setHome(null); setH({ past: [...c.past, c.doc], doc: c.next[0], next: c.next.slice(1), tag: null }); } };
  const setField = (id, k, v) => act((d) => { d.people[id][k] = v; if (k === 'status' && TRIANGLE[v]) d.people[id].count = 1; }, ['age', 'name', 'notes', 'eth', 'place', 'reason', 'job'].includes(k) ? `${id}.${k}` : null);
  const setUnion = (id, k, v) => act((d) => { d.unions[id][k] = v; });

  useEffect(() => { store('sessionStorage', 'ped-doc', JSON.stringify(h.doc)); }, [h.doc]);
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
  const lay = useMemo(() => layout(shown, labels, grab && shown.people[grab.id] ? grab : null), [shown, labels, grab]);
  // what is printed or saved as an image: the drawing itself, or a copy without private details
  const paper = useMemo(() => { if (!share) return { doc, labels, lay: home || grab ? layout(doc, labels) : lay }; const d = shareDoc(doc), l = Object.fromEntries(Object.values(d.people).map((p) => [p.id, labelLines(d, p, t, false, showRel && lang)])); return { doc: d, labels: l, lay: layout(d, l) }; }, [share, doc, labels, lay, home, grab, t, showRel, lang]);
  const small = useMemo(() => { if (!narrow) return null; const l = Object.fromEntries(Object.values(doc.people).map((p) => [p.id, briefLines(doc, p, t)])); return { briefLabels: l, briefLay: layout(shown, Object.fromEntries(Object.keys(l).map((x) => [x, briefRoom(l[x])])), grab && shown.people[grab.id] ? grab : null) }; }, [narrow, doc, shown, t, grab]);
  // through the family in reading order: generation by generation, left to right
  const step = (n, age) => { const o = lay.rows.flat(), i = o.indexOf(sel); setSel(o[(i + n + o.length) % o.length]); if (age) { setTab('health'); setAgeAt((x) => x + 1); } };
  const pages = useMemo(() => sheetPlan(paper.doc, paper.lay, t).pages, [paper, t]);
  const found = useMemo(() => familyCriteria(doc), [doc]), met = new Set(found.hits.map((x) => x.rule)).size;
  const drop = (dx) => { const g = grab; setGrab(null); if (g && dx != null) { const n = Math.round(lay.pos[g.id].x - lay.auto[g.id]); act((d) => { d.people[g.id].nudge = Math.abs(n) < 10 ? 0 : n; }); } };
  const editHome = (id) => { const m = doc.homes.find((x) => x.id === id); setLink(null); setHome({ id, name: m ? m.name : '', members: new Set(m ? m.members : []) }); };
  const endHome = (members) => { act((d) => { saveHome(d, home.id, home.name.trim(), members); }); setHome(null); };

  const pick = (id) => {
    if (home) { const m = new Set(home.members); if (!m.delete(id)) m.add(id); setHome({ ...home, members: m }); return; }
    if (!link) { if (/^h/.test(id)) editHome(id); else setSel(id); return; }
    if (id === link.from) return;
    if (link.art) { if (!act((d) => (setArt(d, link.from, link.art, id) ? link.from : false))) say(t.artBad); setLink(null); return; }
    if (!act((d) => (link.type ? setTie(d, link.from, id, link.type) : linkPartners(d, link.from, id)) && link.from)) say(t.linkBad);
    setLink(null);
  };
  const example = () => { const d = buildExample(); d.meta.title = t.exampleT; d.meta.date = today(); load(d); setSel(null); setDlg(null); };
  const toggleTheme = () => { const n = !dark, el = document.documentElement; el.classList.add('theme-fade'); setTimeout(() => el.classList.remove('theme-fade'), 400); setDark(n); document.documentElement.classList.toggle('dark', n); store('localStorage', 'bdg-theme', n ? 'dark' : 'light'); };
  const saveFile = () => { const { fitKey, ...d } = h.doc; download(new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' }), `pedigree-${today()}.json`); dirty.current = false; say(t.saved); };
  const openFile = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try { const d = parseDoc(await f.text()); load(d); setSel(null); dirty.current = false; say(t.opened); } catch (err) { say(t.bad); }
  };
  const exportImage = async (kind) => {
    const svg = document.querySelector('#sheet svg');
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml;charset=utf-8' });
    if (kind === 'svg') { download(blob, `pedigree-${share ? 'shareable-' : ''}${today()}.svg`); return; }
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
      download(png, `pedigree-${share ? 'shareable-' : ''}${today()}.png`);
    } catch (err) { say(t.imgFail); } finally { URL.revokeObjectURL(url); }
  };

  // Phone: the four most used buttons with a word under each, the rest in the menu. Wider screens show them all.
  const tool = (k, ic, go, { phone, wide, ...extra } = {}) => <button key={k} data-tool={k} onClick={go} aria-label={t[k]} title={t[k]} className={`${BTN} ${wide ? 'hidden md:inline-flex' : 'w-full md:w-auto'} h-11 md:h-9 min-w-0 flex-col md:flex-row !gap-0.5 md:!gap-1.5 px-0.5 md:px-2.5 lg:px-3`} {...extra}><Icon d={ic} /><span className="md:hidden text-[10px] leading-tight max-w-full truncate">{phone || t[k]}</span><span className="hidden md:inline">{t[k]}</span></button>;
  const files = [['newF', I.file, () => setDlg('new')], ['open', I.open, () => file.current.click()], ['save', I.save, saveFile], ['details', I.edit, () => setDlg('details')]];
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
          <span data-menu-box className="relative flex-1 min-w-0 md:hidden">
            {tool('menu', I.menu, () => setMenu(!menu), { 'aria-expanded': menu, 'aria-haspopup': 'true' })}
            {menu && <div data-menu className="menu absolute left-0 top-full mt-1.5 z-30 w-52 p-1.5 rounded-xl border border-slate-200 bg-white shadow-sm">{files.map(([k, ic, go]) => <button key={k} data-menu-item={k} onClick={() => { setMenu(false); go(); }} className="w-full h-11 px-3 rounded-lg flex items-center gap-3 text-sm font-semibold text-slate-700 hover:bg-slate-100"><Icon d={ic} />{t[k]}</button>)}</div>}
          </span>
          {files.slice(0, 3).map(([k, ic, go]) => tool(k, ic, go, { wide: true }))}
          <span className="flex-1 md:flex-none min-w-0">{tool('household', I.home, () => editHome(null))}</span>
          <span className="relative flex-1 md:flex-none min-w-0">{tool('review', I.flag, () => setDlg('review'), { 'aria-label': `${t.rTitle}: ${met}` })}{met > 0 && <span data-met className="absolute -top-1.5 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center pointer-events-none">{met}</span>}</span>
          {tool('details', I.edit, files[3][2], { wide: true })}
          <span className="flex-1 md:flex-none min-w-0">{tool('export', I.print, () => setDlg('export'), { phone: t.print })}</span>
          <span className="hidden md:block flex-1" />
          <button onClick={undo} disabled={!h.past.length} aria-label={t.undo} title={`${t.undo} (Ctrl+Z)`} data-tool="undo" className={`${BTN} h-11 md:h-9 w-9 shrink-0`}><Icon d={I.undo} /></button>
          <button onClick={redo} disabled={!h.next.length} aria-label={t.redo} title={`${t.redo} (Ctrl+Y)`} data-tool="redo" className={`${BTN} h-11 md:h-9 w-9 shrink-0`}><Icon d={I.redo} /></button>
          <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={openFile} aria-hidden="true" tabIndex={-1} />
        </div>
        <main className="flex-1 min-h-0 overflow-hidden bg-white flex flex-col lg:flex-row border-t border-slate-200 relative">
          <Canvas doc={doc} lay={lay} labels={labels} t={t} dark={dark} grab={grab} onGrab={link || home ? null : setGrab} onDrop={drop} onTidy={() => act((d) => { Object.values(d.people).forEach((p) => { p.nudge = 0; }); })} sel={home ? home.members : picked || line} onPick={pick} onClear={() => { if (!link && !home) setSel(null); }} linking={!!link || !!home} {...small} fresh={picked && !link && !home ? fresh : NONE} onAdd={grow} onLasso={home ? (ids) => setHome({ ...home, members: new Set([...home.members, ...ids]) }) : null} />
          {(link || home || !(picked || line)) && !toast && <div className="absolute top-3 left-0 right-0 flex justify-center pointer-events-none px-3"><p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-full px-3 py-1.5 flex items-center gap-2" role="status">{home ? t.homeHint : link ? <>{link.art ? t.artHint[link.art] : link.type ? t.tieHint[link.type] || `${t[link.type]}: ${t.tieHint.any}` : t.linkHint} {!link.art && placeName(lay, link.from)}{link.art && <button data-new-donor className="pointer-events-auto font-bold text-indigo-600 underline" onClick={() => { act((d) => { setArt(d, link.from, link.art, null); return link.from; }); setLink(null); }}>{t.newPerson}</button>}<button className="pointer-events-auto font-bold text-indigo-600 underline" onClick={() => setLink(null)}>{t.cancel}</button></> : t.hint}</p></div>}
          <Leaving>{toast && <div className="toast absolute top-3 left-0 right-0 flex justify-center pointer-events-none px-3 z-20"><p role="status" className="text-xs font-semibold text-slate-800 bg-white border border-slate-300 shadow-sm rounded-full px-4 py-2">{toast.text}</p></div>}</Leaving>
          <Leaving>{home && (
            <form data-home-bar onSubmit={(e) => { e.preventDefault(); endHome([...home.members]); }} className="side shrink-0 lg:w-80 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 p-4 space-y-3">
              <div className="flex items-baseline justify-between"><h2 className="text-lg font-extrabold text-slate-800">{t.household}</h2><span className="text-xs text-slate-600" aria-live="polite">{t.chosen(home.members.size)}</span></div>
              <Input label={t.homeName} placeholder={t.homeN(home.id ? doc.homes.findIndex((m) => m.id === home.id) + 1 : doc.homes.length + 1)} value={home.name} maxLength={40} onChange={(v) => setHome({ ...home, name: v })} />
              <div className="flex flex-wrap gap-1.5"><button data-home-done disabled={!home.members.size} className={PRIMARY}>{t.done}</button><button type="button" onClick={() => setHome(null)} className={`${BTN} h-10 px-3`}>{t.cancel}</button>{home.id && <button type="button" onClick={() => endHome([])} className="inline-flex items-center gap-1.5 h-10 px-3 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"><Icon d={I.trash} className="w-3.5 h-3.5" />{t.del}</button>}</div>
            </form>
          )}</Leaving>
          <Leaving>{picked && !link && !home && <Panel t={t} lang={lang} doc={doc} lay={lay} id={picked} act={act} grow={grow} fresh={fresh} setFresh={setFresh} tab={tab} setTab={setTab} step={step} ageAt={ageAt} onHealth={(x) => { setSel(x); setTab('health'); }} setField={setField} setUnion={setUnion} startLink={() => setLink({ from: picked })} startTie={(type) => setLink({ from: picked, type })} startArt={(art) => setLink({ from: picked, art })} editHome={editHome} dark={dark} onClose={() => setSel(null)} />}</Leaving>
          <Leaving>{line && !link && !home && <LinePanel key={line} t={t} doc={doc} lay={lay} id={line} act={act} setUnion={setUnion} dark={dark} onClose={() => setSel(null)} />}</Leaving>
        </main>
      </div>
      <div id="sheet" aria-hidden="true" className={many && pages.length > 1 ? 'many' : ''}>
        <div className="whole"><Sheet {...paper} t={t} /></div>
        {many && pages.length > 1 && pages.map((g, i) => <div key={i} className="tile"><p>{t.pageOf(i + 1, pages.length, g.r, g.c)}</p><Sheet {...paper} t={t} view={g.view} /></div>)}
      </div>
      <Leaving>{dlg === 'new' ? <QuickStart t={t} hasWork={Object.keys(doc.people).length > 1} onClose={() => setDlg(null)} onCreate={(q) => { const d = buildFamily(q); d.meta.date = today(); load(d); setSel(d.proband); setDlg(null); }} onGuide={() => setDlg('guide')} onExample={example} />
        : dlg === 'guide' ? <GuideModal t={t} onClose={() => setDlg(null)} onExample={example} />
        : dlg === 'export' ? <ExportModal t={t} {...paper} share={share} setShare={setShare} many={many} setMany={setMany} onImage={exportImage} onPrint={() => window.print()} onClose={() => setDlg(null)} />
        : dlg === 'review' ? <ReviewModal t={t} lay={lay} found={found} onPerson={(x) => { setSel(x); setTab('health'); setDlg(null); }} onClose={() => setDlg(null)} />
        : dlg === 'key' ? <KeyModal t={t} dark={dark} onClose={() => setDlg(null)} />
        : dlg === 'details' ? <DetailsModal t={t} doc={doc} setMeta={(k, v) => act((d) => { d.meta[k] = v; }, 'meta.' + k)} showNames={showNames} setShowNames={setShowNames} showRel={showRel} setShowRel={(v) => { setShowRel(v); store('localStorage', 'ped-show-rel', v ? '1' : '0'); }} short={short} setShort={(v) => { setShort(v); store('localStorage', 'ped-short', v ? '1' : '0'); }} onClose={() => setDlg(null)} /> : null}</Leaving>
    </>
  );
}
// If something goes wrong, say so instead of leaving a blank page. The drawing is kept in this tab.
class Guard extends React.Component {
  constructor(props) { super(props); this.state = { bad: false }; }
  static getDerivedStateFromError() { return { bad: true }; }
  render() {
    if (!this.state.bad) return this.props.children;
    const t = TEXT[store('localStorage', 'ped-lang') === 'th' ? 'th' : 'en'];
    return <div role="alert" className="app flex flex-col items-center justify-center gap-3 p-6 bg-slate-100 text-center"><p className="text-base font-bold text-slate-800">{t.crash}</p><p className="text-sm text-slate-600">{t.crashDo}</p><button className={PRIMARY} onClick={() => window.location.reload()}>{t.reload}</button></div>;
  }
}
ReactDOM.createRoot(document.getElementById('root')).render(<Guard><App /></Guard>);
