import simulationRecap from './kpw-simulation-recap.json';
import published from './kpw-published-results.json';
import questions from './kpw-survey.json';
import {simulationStatus} from './kpw-results-import.js';
import './kpw-survey.css';

const storageKey = 'sekar.kpw-results.2026.eligible-rows';
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const sections = [
  ['Informasi responden', 1, 3], ['Logistik & lokasi cadangan', 4, 26, 'vehicles'],
  ['Proteksi gedung & jalur keluar', 27, 32, 'evacplan'], ['Peralatan, komunikasi & daya', 33, 80, 'generator'],
  ['Simulasi & kesiapan pegawai', 81, 88], ['Perlengkapan respons banjir', 89, 117, 'sandbags'],
  ['Gempa & tsunami', 118, 123, 'evacplan'], ['Erupsi gunung api', 124, 126, 'lights'],
  ['Kabut asap & karhutla', 127, 130, 'ppe'],
];
const inventoryRows = [
  [1,3,'Administrasi KPw'], [4,4,'Sistem paging','paging'], [5,6,'Kendaraan evakuasi','vehicles'], [7,8,'Ambulans','ambulance'],
  [9,9,'Perlengkapan P3K','medical'], [10,11,'Kacamata pelindung','goggles'], [12,13,'Oksigen portabel','oxygen'],
  [14,16,'Shelter','shelter'], [17,24,'Kesiapan LKA','lka'], [25,26,'Masker','mask'], [27,27,'Alarm kebakaran','fire-alarm'], [28,28,'Sistem pemadam','sprinkler'], [29,29,'Hidran','hydrant'], [30,30,'Building Automation System (BAS)','automation'],
  [31,32,'Jalur keluar & titik kumpul','evacplan'], [33,34,'SCBA','scba'],
  [35,36,'Baju tahan panas','fire-suit'], [37,38,'Helm keselamatan','helmet'], [39,40,'Body harness','harness'],
  [41,42,'Sepatu keselamatan','safety-shoes'], [43,44,'Lampu darurat','lights'], [45,46,'Kursi roda','wheelchair'],
  [47,48,'Tandu','stretcher'], [49,51,'Radio HT','radio'], [52,54,'Repeater','repeater'],
  [55,62,'Telepon satelit','satphone'], [63,66,'Starlink','starlink'], [67,80,'Genset & BBM','generator',131,132],
  [81,84,'Pelaksanaan simulasi'], [85,85,'Mitra pelaksanaan'],
  [86,87,'Pelaporan ke DMR'], [88,88,'Kesiapan pegawai'],
  [89,92,'Karung pasir','sandbags'], [93,96,'Pompa portabel','pump'], [97,100,'Pompa sump pit','sump'],
  [101,101,'Saluran drainase','assets'], [102,105,'Perahu karet','boat'],
  [106,109,'Motor tempel','outboard'], [110,113,'Dayung','paddles'],
  [114,116,'Rompi pelampung','lifejackets'], [117,117,'Pelindung peralatan listrik','tarpaulin'],
  [118,118,'Pintu akses darurat','door'], [119,120,'Tangga darurat','stairs'], [121,123,'APAR','apar'], [124,126,'Senter','lights'],
  [127,129,'Penjernih udara','air-purifier'], [130,130,'Foglamp atau rotator','rotator'],
];
const availableRowPhotos = new Set(["air-purifier", "ambulance", "apar", "assets", "barrier", "bedding", "boat", "door", "drainage", "evac-firstaid", "evacplan", "fire-alarm", "fire-suit", "fire-training", "food", "generator", "goggles", "harness", "helmet", "hydrant", "lifejackets", "lights", "lka", "mask", "medical", "monitoring", "outboard", "oxygen", "paddles", "paging", "personnel", "ppe", "pump", "radio", "repeater", "rope", "rotator", "safety-shoes", "sandbags", "sanitation", "satphone", "scba", "shelter", "sprinkler", "stairs", "starlink", "stretcher", "sump", "tarpaulin", "ups", "vehicles", "wheelchair"]);
const rowByField = new Map(inventoryRows.flatMap(row => {
  const [first,last,,, ...extra] = row;
  return questions.filter(({id}) => (id >= first && id <= last) || extra.includes(id)).map(({id}) => [id,row]);
}));
const equipment = [
  ['sandbags','Karung pasir',89,92,91], ['pump','Pompa portabel',93,96,95],
  ['boat','Perahu karet',102,105,104], ['lifejackets','Rompi pelampung',114,116,115],
  ['generator','Genset',67,null,68], ['radio','Radio HT',49,50],
];
const photo = (key, cls = '') => `<img class="${cls}" src="/sarpras/${key}.webp" alt="" loading="lazy" width="240" height="144">`;
const inventoryLabel = label => label
  .replace(/^(?:Kesiapan|Ketersediaan)\s+/i, '')
  .replace(/^Apa alasan (.+?) tidak tersedia.*$/i, 'Alasan ketiadaan · $1')
  .replace(/^Berapa jumlah (.+?)\??$/i, 'Jumlah $1');
const isUnavailable = value => /^tidak tersedia\b/i.test(String(value ?? '').trim());
const isNo = value => /^tidak[.!]?$/i.test(String(value ?? '').trim());

function appliesToSurveyAnswer(id, answers) {
  if (id === 16) return !/^belum ditetapkan\b/i.test(answers[14]);
  if (id >= 18 && id <= 24) {
    if (/^tidak memiliki LKA\b/i.test(answers[17])) return false;
    if (id >= 21 && (/^1 LKA\b/i.test(answers[17]) || isNo(answers[20]))) return false;
    if (id === 24 && isNo(answers[23])) return false;
  }
  if (id === 61 || id === 62) return !isNo(answers[60]);
  if (id >= 73 && id <= 79) {
    const units = Number(answers[68]);
    if (units === 1) return false;
    if (id >= 74 && isNo(answers[73])) return false;
    if (id >= 78 && units === 2) return false;
    if (id === 79 && isNo(answers[78])) return false;
  }
  if (id === 132 && isNo(answers[131])) return false;
  if (id === 32 && /^ketiganya tersedia\b/i.test(answers[31])) return false;
  if (id >= 82 && id <= 87 && simulationStatus(answers) === 'Belum') return false;
  if (id === 87) return !/^sudah semua\b/i.test(answers[86]);
  return true;
}

function equipmentGallery(answers) {
  return `<section class="equipment-gallery"><header><div><h3>Peralatan utama</h3><p>Jumlah siap pakai mengikuti hasil survei.</p></div>
    <a href="/sarpras/kredit-foto.html" target="_blank" rel="noopener noreferrer">Foto referensi ↗</a></header>
    <div class="equipment-grid">${equipment.map(([key,fallbackLabel,status,ready,total]) => {
      const label = inventoryLabel(questions.find(question => question.id === status)?.label || fallbackLabel);
      const quantity = (ready && answers[ready] != null)
        ? `${escape(answers[ready])}${total && answers[total] != null ? ` / ${escape(answers[total])}` : ''} siap`
        : total && answers[total] != null ? `${escape(answers[total])} tercatat` : 'Jumlah —';
      return `<article class="equipment-card">${photo(key)}<div><h4>${escape(label)}</h4>${isUnavailable(answers[status]) ? '' : `<strong>${quantity}</strong>`}
        <span>${escape(answers[status] ?? 'Belum ada data')}</span></div></article>`;
    }).join('')}</div></section>`;
}
const statusLabel = status => status === 'Sudah' ? 'Sudah simulasi' : status === 'Belum' ? 'Belum simulasi' : 'Belum ada data';
const shortLabels = {1:'Nama responden', 2:'KPwDN', 3:'Peran responden', 20:'LKA kedua', 23:'Lebih dari dua LKA',
  60:'Telepon satelit rusak', 64:'Uji coba penggunaan Starlink', 73:'Genset kedua', 78:'Genset ketiga atau lebih',
  81:'Status simulasi 2026', 86:'Status pelaporan ke DMR', 87:'Simulasi yang belum dilaporkan ke DMR', 88:'Pemetaan alamat pegawai'};

function readImportedResults() {
  try { return JSON.parse(localStorage.getItem(storageKey)) || {}; }
  catch { return {}; }
}

function readResults() {
  return {...readImportedResults(), ...published};
}

function simulationAnswers(id, surveyAnswers = {}) {
  const recap = simulationRecap[id];
  if (!recap) return surveyAnswers;
  return {...surveyAnswers, 81:recap.simulasi, 82:recap.jenis, 83:null, 84:null, 85:null, 86:recap.dmr, 87:null};
}

export function surveyOfficeSummary(id) {
  const record = readResults()[id];
  const entries = Object.entries(record?.answers || {}).filter(([key]) => Number(key) >= 4);
  const evidence = entries.length;
  const gaps = entries.filter(([, value]) => /^(?:tidak tersedia|tersedia[,.]? tetapi tidak berfungsi|belum siap digunakan)\b/i.test(String(value))).length;
  return {evidence,gaps,caption:statusLabel(simulationStatus(simulationAnswers(id,record?.answers)))};
}

function reportedFuel(value) {
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : null;
  const text = String(value ?? '').trim().replace(/\s*(?:liter|l)$/i, '').trim();
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(text)) return Number(text.replaceAll('.', '').replace(',', '.'));
  return /^\d+(?:[.,]\d+)?$/.test(text) ? Number(text.replace(',', '.')) : null;
}

function lkaCategory(answers) {
  const count = String(answers[17] ?? '').trim();
  const yes = value => /^ya\b/i.test(String(value ?? '').trim());
  if (/^tidak memiliki LKA\b/i.test(count) && !yes(answers[20]) && !yes(answers[23])) return 'Belum memiliki LKA';
  if (/^1 LKA\b/i.test(count) && !yes(answers[20]) && !yes(answers[23])) return '1 LKA';
  if (/^2 LKA\b/i.test(count) && !isNo(answers[20])) {
    if (yes(answers[23])) return '3 LKA atau lebih';
    if (isNo(answers[23])) return '2 LKA';
    return '2 LKA atau lebih';
  }
  return count ? 'Perlu konfirmasi' : 'Belum mengisi';
}

function networkEquipment(records) {
  const format = new Intl.NumberFormat('id-ID', {maximumFractionDigits:1});
  const answers = records.map(record => record.answers);
  const lkaCounts = new Map(['Belum memiliki LKA','1 LKA','2 LKA','3 LKA atau lebih','2 LKA atau lebih','Perlu konfirmasi','Belum mengisi'].map(label => [label, 0]));
  for (const entry of answers) {
    const label = lkaCategory(entry);
    lkaCounts.set(label, lkaCounts.get(label) + 1);
  }
  const lka = [...lkaCounts].filter(([,count], index) => index < 4 || count > 0)
    .map(([label,count]) => `<span>${label}</span><b>${count}</b>`).join('');
  const equipment = [
    ['radio','HT',50,'unit berfungsi'],
    ['starlink','Starlink',66,'unit berfungsi'],
    ['satphone','Telepon Satelit',57,'unit berfungsi dengan layanan aktif'],
  ].map(([image,label,field,unit]) => {
    const values = answers.map(entry => entry[field]).filter(value => /^\d+$/.test(String(value ?? '').trim())).map(Number);
    return `<article class="equipment-card">${photo(image)}<div><h4>${label}</h4>
      <strong>${values.length ? format.format(values.reduce((a,b)=>a+b,0)) : '—'}</strong><span>${unit} · ${values.length} KPw melapor</span></div></article>`;
  }).join('');
  const fuel = answers.map(entry => reportedFuel(entry[80])).filter(value => value !== null && Number.isFinite(value));
  const average = fuel.length ? format.format(fuel.reduce((a,b)=>a+b,0) / fuel.length) : '—';
  return `<section class="equipment-gallery"><header><div><h3>Inventaris utama</h3>
    <p>Ringkasan dari respons KPw yang mengisi tiap butir.</p></div>
    <a href="/sarpras/kredit-foto.html" target="_blank" rel="noopener noreferrer">Foto referensi ↗</a></header>
    <div class="equipment-grid">
      <article class="equipment-card">${photo('lka')}<div><h4>Kesiapan LKA</h4><div class="lka-overview">${lka}</div></div></article>
      ${equipment}
      <article class="equipment-card">${photo('generator')}<div><h4>Rata-rata Stok BBM KPw</h4>
        <strong>${average} L</strong><span>per KPw · ${fuel.length} KPw melapor</span></div></article>
    </div></section>`;
}

export function surveyOverview() {
  const records = Object.values(readResults());
  const recap = Object.values(simulationRecap);
  const simulated = recap.filter(record => record.simulasi === 'Ya');
  const reported = simulated.filter(record => record.dmr === 'Ada').length;
  return `<div class="survey-kpi-grid"><div><span>Survei yang diterima</span><strong>${records.length}</strong></div>
    <div><span>Sudah simulasi</span><strong>${simulated.length} dari ${recap.length}</strong><small>${reported} KPw sudah melapor ke DMR · ${recap.length-simulated.length} KPw belum ada data simulasi</small></div>
    <div><span>Belum ada hasil</span><strong>${46-records.length}</strong></div></div>
    ${networkEquipment(records)}`;
}

function renderInventoryAnswer(id, value) {
  if (![82,83,84,85,87].includes(id)) return escape(value).replace(/ \| |;\s*/g, '<br>');
  const items = (Array.isArray(value) ? value : String(value).split(/[;|\r\n]+|(?<=\b\d{4})\s+dan\s+(?=simulasi\b)/i))
    .map(item => String(item).trim().replace(/^\d+[.)]\s*/, '')).filter(Boolean);
  return items.length > 1
    ? `<ul>${items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>`
    : escape(items[0] ?? value);
}

function renderInventoryRows(fields, answers, record, office) {
  const rows = new Map();
  for (const field of fields) {
    const row = rowByField.get(field.id) || field;
    if (!rows.has(row)) rows.set(row, []);
    rows.get(row).push(field);
  }
  return Array.from(rows, ([row, group]) => {
    const [,, fallbackTitle, image] = Array.isArray(row) ? row : [null,null,inventoryLabel(row.label)];
    const status = group[0];
    const title = /^(?:Kesiapan|Ketersediaan)\s/i.test(status.label) ? inventoryLabel(status.label) : fallbackTitle;
    const statusValue = String(answers[status.id] ?? '').trim();
    const ready = group.find(({label}) => /^jumlah .+ yang (?:berfungsi dengan baik|siap digunakan)(?: \([^)]+\))?$/i.test(label));
    const total = ready && group.find(({id,label}) => id !== ready.id && /^jumlah /i.test(label) && !/\byang\b/i.test(label));
    const availability = /^(?:tidak )?tersedia\b/i.test(statusValue);
    const allReady = total && !/\btidak (?:tersedia|berfungsi)\b/i.test(statusValue)
      && Number(answers[total.id]) > 0 && Number(answers[ready.id]) === Number(answers[total.id]);
    const missingEquipment = isUnavailable(statusValue);
    const allSatelliteActive = status.id === 55 && /^tersedia\b/i.test(statusValue)
      && Number(answers[56]) > 0 && Number(answers[57]) === Number(answers[56])
      && (answers[58] == null || Number(answers[58]) === 0)
      && isNo(answers[60]) && (answers[61] == null || Number(answers[61]) === 0);
    const fieldsToShow = group.filter(({id,label}) => {
      if (/^apa alasan /i.test(label)) return missingEquipment && String(answers[id] ?? '').trim();
      if (!appliesToSurveyAnswer(id, answers)) return false;
      if (id !== status.id && missingEquipment) return false;
      if (id !== status.id && ![16,18,21,24,59].includes(id) && !String(answers[id] ?? '').trim()) return false;
      if (allSatelliteActive && [55,57,58,60].includes(id)) return false;
      if (!allReady) return true;
      return id !== ready.id && !(id === status.id && /^tersedia(?: dan berfungsi dengan baik)?\.?$/i.test(statusValue));
    });
    if (!fieldsToShow.length) return '';
    return `<article class="inventory-row" data-inventory-row>
      <header>${image && availableRowPhotos.has(image) ? photo(image,'inventory-photo') : ''}<h4>${escape(title)}</h4></header>
      <dl>${fieldsToShow.map(({id,label}) => {
        const value = id === 2 ? office.name : answers[id];
        const privateField = [1,16,18,21,24,59].includes(id) && published[office.id] === record;
        const displayed = value == null ? (privateField ? 'Lihat rekap internal' : '—')
          : renderInventoryAnswer(id, value);
        const fieldLabel = id === total?.id || id === 56 || id === 68 ? 'Jumlah' : id === ready?.id ? (/siap digunakan/i.test(label) ? 'Siap digunakan' : 'Berfungsi dengan baik')
          : /^apa alasan /i.test(label) ? 'Alasan ketidakadaan' : id === status.id && availability ? 'Status' : shortLabels[id] || inventoryLabel(label);
        const note = allSatelliteActive && id === 56 ? 'Semuanya Berfungsi dengan Baik dan dengan Layanan Aktif'
          : allReady && id === total.id ? (/siap digunakan/i.test(ready.label) ? 'Semuanya siap digunakan' : 'Semuanya berfungsi dengan baik') : '';
        const readyNote = note ? `<small>${note}</small>` : '';
        return `<div class="inventory-value" data-result="${id}"><dt>${escape(fieldLabel)}</dt>
          <dd class="${value == null ? 'survey-no-result' : ''}">${displayed}${readyNote}</dd></div>`;
      }).join('')}</dl></article>`;
  }).join('');
}

function bindInventorySearch(host) {
  const input = host.querySelector('[data-inventory-search]');
  if (!input) return;
  const sections = [...host.querySelectorAll('.survey-section:has(.inventory-rows)')];
  const initial = sections.map(section => section.open);
  const message = host.querySelector('[data-inventory-message]');
  input.addEventListener('input', () => {
    const terms = input.value.toLocaleLowerCase('id').trim().split(/\s+/).filter(Boolean);
    let count = 0;
    for (const [index, section] of sections.entries()) {
      let matches = 0;
      for (const row of section.querySelectorAll('[data-inventory-row]')) {
        const text = row.textContent.toLocaleLowerCase('id');
        row.hidden = !terms.every(term => text.includes(term));
        if (!row.hidden) matches++;
      }
      section.hidden = matches === 0;
      section.open = terms.length ? matches > 0 : initial[index];
      count += matches;
    }
    message.hidden = !terms.length;
    message.textContent = count ? `${count} baris cocok` : 'Tidak ada hasil. Coba nama peralatan atau istilah lain.';
  });
}

function drillGallery(answers) {
  if (simulationStatus(answers) !== 'Sudah') return '';
  const activityPhotos = [
    [/kebakaran/i,'fire-training','apar'], [/gempa|tsunami/i,'earthquake-drill','evacplan'],
    [/titik kumpul|evakuasi/i,'evacplan','evacplan'], [/lka|split operation/i,'lka','lka'],
    [/banjir/i,'sandbags','sandbags'], [/unjuk rasa/i,'protest',null],
    [/kabut asap/i,'mask','ppe'],
  ];
  const raw = answers[82];
  const activities = (Array.isArray(raw) ? raw : String(raw || '').split(/[;|\n]+/)).filter(item => item.trim());
  if (!activities.length) return '';
  const cards = [...new Set(activities.map(item => item.trim()))].map(activity => {
    const [,image,fallback] = activityPhotos.find(([pattern]) => pattern.test(activity)) || [];
    const archive = /erupsi/i.test(activity) ? 'volcano' : /gempa|tsunami/i.test(activity) && !availableRowPhotos.has(image) ? 'earthquake' : '';
    const picture = archive
      ? `<img src="/news/${archive}.webp" alt="" loading="lazy" width="240" height="144">`
      : availableRowPhotos.has(image) ? photo(image) : fallback ? photo(fallback) : '';
    return `<article class="drill-card ${picture?'':'drill-card-text'}">${picture}<h4>${escape(activity)}</h4></article>`;
  });
  return `<section class="drill-gallery"><header><h3>Jenis simulasi yang tercatat</h3><a href="/sarpras/kredit-foto.html" target="_blank" rel="noopener noreferrer">Kredit foto sarpras ↗</a><a href="/news/kredit-foto.html" target="_blank" rel="noopener noreferrer">Kredit foto bencana ↗</a></header>
    <div class="drill-grid">${cards.join('')}</div></section>`;
}

export function mountSurveyResults(host, office) {
  const record = readResults()[office.id];
  const recap = simulationRecap[office.id];
  const answers = simulationAnswers(office.id,record?.answers);
  host.classList.add('survey-form');
  host.innerHTML = `<header><div><p class="survey-eyebrow">KPwDN · Posisi akhir 2026</p>
    <h2>Hasil survei sarpras dan simulasi</h2></div></header>
    ${recap ? `<section class="survey-simulation" aria-label="Simulasi bencana">
      <h3>Simulasi bencana</h3>
      <dl>
        <div><dt>PKT</dt><dd>${escape(recap.pkt || 'Belum ada data')}</dd></div>
        <div><dt>Pelaksanaan</dt><dd>${statusLabel(simulationStatus(answers))}</dd></div>
        <div><dt>Jenis simulasi</dt><dd>${escape(recap.jenis || 'Belum ada data')}</dd></div>
        <div><dt>Laporan ke DMR</dt><dd>${escape(recap.dmr || 'Belum ada data')}</dd></div>
      </dl>
      ${drillGallery(answers)}
    </section>` : ''}
    ${record ? `<p>Sumber sarpras · ${escape(record.source)}</p>` : '<p>Hasil survei sarpras belum tersedia untuk KPw ini.</p>'}
    ${record ? equipmentGallery(answers) : ''}
    ${record ? `<div class="inventory-toolbar"><div><h3 class="survey-inventory-title">Rincian sarpras</h3></div>
      <label>Cari sarpras<input type="search" data-inventory-search placeholder="Dayung, genset, LKA, APAR…"></label>
      <p data-inventory-message role="status" hidden></p></div>
    ${sections.map(([label, first, last, image]) => {
      if (first === 81 && answers[88] == null) return '';
      const fields = questions.filter(question => first === 81 ? question.id === 88 : (question.id >= first && question.id <= last) || (first === 33 && [131,132].includes(question.id)));
      const filled = fields.filter(({id}) => id === 2 || answers[id] != null).length;
      return `<details class="survey-section"><summary>${image ? photo(image, 'survey-section-photo') : ''}<span>${first === 81 ? 'Kesiapan pegawai' : label}<small>${filled}/${fields.length} butir terisi</small></span></summary>
        <div class="inventory-rows">${renderInventoryRows(fields, answers, record, office)}</div></details>`;
    }).join('')}` : ''}`;
  bindInventorySearch(host);
}
