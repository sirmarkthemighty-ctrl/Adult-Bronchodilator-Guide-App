// The whole site map: menu, home page and app addresses all come from this file.
// Each group: [slug, icon, name, [apps]]. Each app: [slug, icon, name, address, options].
//   address: "/Repo_Name/file.html" for an app in its own repository, "apps/file.html" for one kept in this folder.
//   options: beta: shows (BETA) on the home page; home: a different name on the home page;
//            also: further files to save for offline use.
// Page addresses are the same as on the Google Site: #/cardio/warfarin, #/chest/bronchodilator, ...
window.MED = {
  top: [
    ['genogram-maker', '🧬', 'Genogram Maker', '/pedigree-drawing-tool/']
  ],
  groups: [
    ['cardio', '💚', 'CARDIO', [
      ['cvs-exam', '❤️', 'CVS Exam', '/CVS_Exam_Guide/cvs-exam-guide.html'],
      ['ekg-simulator', '❤️', 'EKG Simulator', '/EKG_SIMULATOR/ekg-simulator.html', { beta: true }],
      ['cardio-helper', '❤️', 'CARDIO HELPER', '/CARDIO-SUITE/af-care-suite.html#warf'],
      ['warfarin', '💊', 'Warfarin', '/Warfarin_Guide/warfarin-planner.html'],
      ['diuretics', '💊', 'Diuretics', '/Diuretics_Guide/diuretic-guide.html'],
      ['anti-arrhythmics', '💊', 'Anti-Arrhythmics', '/Antiarrhythmic_Guide/antiarrhythmic-guide.html']
    ]],
    ['chest', '🫁', 'CHEST', [
      ['bronchodilator', '🫁', 'Bronchodilator', '/Adult-Bronchodilator-Guide-App/bronchodilator-guide.html'],
      ['rr-counter', '🫁', 'RR Counter', '/RR_Counter/respiratory-rate-counter.html'],
      ['o2-venturi-magic-box', '🫁', 'O2 Venturi Magic Box', 'apps/venturi-magic-box.html'],
      ['icd-simulator', '🫁', 'ICD Simulator', '/ICD_Simulator/']
    ]],
    ['ncd', '🩵', 'NCD', [
      ['adult-dz-screening', '👨‍🦳', 'Adult Dz Screening', '/Adult_Screening_Guide/adult-screening.html'],
      ['osa-guide', '💤', 'OSA Guide', '/OSA_Guide/osa-guide.html'],
      ['ht-guide', '💚', 'HT Guide', '/HT_Guide/ht-guide.html'],
      ['dm-guide', '🟡', 'DM Guide', '/DM_Guide/dm-guide.html'],
      ['dld-guide', '🟡', 'DLD Guide', '/DLD_Guide/dld-guide.html'],
      ['thyroid-guide', '🟡', 'Thyroid Guide', '/Thyroid_Guide/thyroid-guide.html']
    ]],
    ['gi', '🍺', 'GI', [
      ['dili-timeline', '💊', 'DILI Timeline', '/DILI_Timeline/dili-timeline.html'],
      ['bac-calculator', '🍺', 'BAC Calculator', 'apps/bac-calculator.html']
    ]],
    ['icu', '📈', 'ICU', [
      ['iv-fluids', '💧', 'IV Fluids', '/Adult-IV-Guide-App/iv-fluid-guide.html'],
      ['procedures', '💉', 'Procedures', 'apps/bedside-consent-advisor.html', { home: 'Procedures Advise' }]
    ]],
    ['neuro', '🧠', 'NEURO', [
      ['gait-simulator', '🧠', 'GAIT Simulator', 'apps/gait-simulator.html']
    ]],
    ['id', '🦠', 'ID', [
      ['adult-vaccine', '💉', 'Adult Vaccine', '/Adult_Vaccine_Guide/vaccine-guide.html'],
      ['pathogen-map', '🦠', 'Pathogen Map', '/Pathogen_Map/pathogen-map.html'],
      ['tb-guide', '🦠', 'TB Guide', '/TB_Regimen_Guide/tb-regimen-guide.html'],
      ['hiv-guide', '🦠', 'HIV GUIDE', '/HIV_Guide/hiv-guide.html', { also: [
        'https://unpkg.com/react@18.3.1/umd/react.production.min.js',
        'https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js',
        'https://unpkg.com/@babel/standalone@7.26.4/babel.min.js',
        'https://cdn.tailwindcss.com/3.4.16'
      ] }],
      ['travel-med-guide', '✈️', 'Travel Med Guide', '/Travel_Med_Guide/travel-medicine.html']
    ]],
    ['nutrition', '🍎', 'NUTRITION', [
      ['ons-guide', '🥛', 'ONS Guide', '/ONS_Guide/enteral-formula-guide.html']
    ]],
    ['hemato', '🩸', 'HEMATO', [
      ['blood-products', '🩸', 'Blood Products', '/Blood_Product_Guide/blood-products-guide.html']
    ]],
    ['air', '🦴', 'AIR', [
      ['rheuma-guide', '🦴', 'RHEUMA Guide', '/Rheum_Care_Planner/rheum-care-planner.html#sle', { also: ['/Rheum_Care_Planner/steroid-guide.html'] }]
    ]],
    ['nephro', '💧', 'NEPHRO', []],
    ['palliative', '🩶', 'PALLIATIVE', [
      ['opiod-dose', '💊', 'Opioid Dose', '/Palliative_Care_Guide/opioid-calculator.html']
    ]],
    ['forensics', '💀', 'FORENSICS', [
      ['time-of-death', '💀', 'Time of Death', '/Time_of_Death_Guide/time-of-death-guide.html', { beta: true }]
    ]]
  ],
  // Order of the group cards on the home page (groups left out here appear only in the menu)
  homeOrder: ['cardio', 'ncd', 'id', 'chest', 'gi', 'air', 'icu', 'hemato', 'nutrition', 'neuro', 'palliative', 'forensics'],
  inProgress: ['Ventilator Simulator', 'HAD Drugs', 'GERIATRICS GUIDE', 'ARDS GUIDE', 'PALLIATIVE GUIDE', 'ANEMIA GUIDE', 'PARASITES GUIDE']
};
