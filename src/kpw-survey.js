import demo from './kpw-demo-results.json';
import published from './kpw-published-results.json';
import questions from './kpw-survey.json';
import {bankLogo} from './banks.js';
import {readSurveyRows, simulationStatus} from './kpw-results-import.js';
import './kpw-survey.css';

const storageKey = 'sekar.kpw-results.2026';
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const sections = [
  ['Informasi responden', 1, 3], ['Logistik & lokasi cadangan', 4, 26, 'vehicles'],
  ['Proteksi gedung & jalur keluar', 27, 32, 'evacplan'], ['Peralatan, komunikasi & daya', 33, 80, 'generator'],
  ['Simulasi & kesiapan pegawai', 81, 88, 'personnel'], ['Perlengkapan respons banjir', 89, 117, 'sandbags'],
  ['Gempa & tsunami', 118, 123, 'evacplan'], ['Erupsi gunung api', 124, 126, 'lights'],
  ['Kabut asap & karhutla', 127, 130, 'ppe'],
];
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
function equipmentGallery(answers) {
  return `<section class="equipment-gallery"><header><div><h3>Peralatan utama</h3><p>Jumlah siap pakai mengikuti hasil survei.</p></div>
    <a href="/sarpras/kredit-foto.html" target="_blank" rel="noopener noreferrer">Foto referensi ↗</a></header>
    <div class="equipment-grid">${equipment.map(([key,label,status,ready,total]) => {
      const quantity = (ready && answers[ready] != null)
        ? `${escape(answers[ready])}${total && answers[total] != null ? ` / ${escape(answers[total])}` : ''} siap`
        : total && answers[total] != null ? `${escape(answers[total])} tercatat` : 'Jumlah —';
      return `<article class="equipment-card">${photo(key)}<div><h4>${label}</h4><strong>${quantity}</strong>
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

const percentage = new Intl.NumberFormat('id-ID', {style:'percent', maximumFractionDigits:1});
const percent = value => percentage.format(value);
const demoNotice = '<p class="survey-sample">Data simulasi · Jawaban fiktif dan nilai contoh dari workbook skoring.</p>';

export function surveyOfficeCaption(id) {
  const record = readResults()[id];
  if (record?.sample) return `Simulasi skoring · ICK ${record.ick} · ${percent(record.score)}`;
  return record ? statusLabel(simulationStatus(record.answers)) : 'Hasil survei belum tersedia';
}

function networkEquipment(records) {
  return `<section class="equipment-gallery"><header><div><h3>Inventaris utama</h3><p>Jumlah unit siap pakai yang tercatat dari respons KPw.</p></div>
    <a href="/sarpras/kredit-foto.html" target="_blank" rel="noopener noreferrer">Foto referensi ↗</a></header>
    <div class="equipment-grid">${equipment.filter(([, , , ready]) => ready != null).map(([key,label,,ready]) => {
      const values = records.map(record => record.answers[ready]).filter(value => value != null && /^\d+(?:[.,]\d+)?$/.test(String(value).trim()));
      const total = values.reduce((sum, value) => sum + Number(String(value).replace(',', '.')), 0);
      return `<article class="equipment-card">${photo(key)}<div><h4>${label}</h4>
        <strong>${values.length ? total.toLocaleString('id-ID') + ' siap' : '—'}</strong><span>${values.length} KPw mencatat jumlah siap</span></div></article>`;
    }).join('')}</div></section>`;
}

export function surveyOverview() {
  const results = readResults();
  const records = Object.values(results);
  if (!records.length || !records.every(record => record.sample)) {
    return `<p class="survey-sample">Hasil survei aktual · ${records.length}/46 KPw memiliki respons.</p>${networkEquipment(records)}`;
  }
  const average = records.reduce((sum, record) => sum + record.score, 0) / records.length;
  return `${demoNotice}<div class="simulation-metrics">
    <div><span>KPw dinilai</span><strong>${records.length}</strong></div>
    <div><span>Rata-rata skor akhir</span><strong>${percent(average)}</strong></div>
    ${[6,5,4].map(ick => `<div><span>ICK ${ick}</span><strong>${records.filter(record => record.ick === ick).length}</strong></div>`).join('')}
    </div>${networkEquipment(records)}<details class="survey-import"><summary>Rubrik skoring simulasi</summary>
    <p>Kesiapan sarpras ${percent(demo.weights[0])} + pelaksanaan simulasi ${percent(demo.weights[1])}. Jawaban “Sudah” memberi 50 poin persentase pada skor akhir. Jenis, tanggal, mitra, dan pelaporan DMR tetap ditampilkan sebagai informasi.</p>
    <p>ICK 6 di atas ${percent(demo.thresholds[0])}. ICK 5 mulai ${percent(demo.thresholds[1])} sampai ${percent(demo.thresholds[0])}. ICK 4 di bawah ${percent(demo.thresholds[1])}.</p>
    <ul>${demo.areas.map(area => `<li>${escape(area.name)} · ${percent(area.weight)}</li>`).join('')}</ul></details>`;
}

function scoreSummary(record) {
  if (!record?.sample) return '';
  return `<div class="simulation-metrics">
    <div><span>Skor akhir</span><strong>${percent(record.score)}</strong></div>
    <div><span>Nilai ICK</span><strong>${record.ick}</strong></div>
    <div><span>Kontribusi sarpras</span><strong>${percent(record.equipmentContribution)}</strong></div>
    <div><span>Kontribusi simulasi</span><strong>${percent(record.drillContribution)}</strong></div>
    </div><details class="survey-section"><summary>Skor dan bobot per area</summary>
    <dl class="survey-fields">${demo.areas.map((area, i) => `<div class="survey-field"><dt>${escape(area.name)} · bobot ${percent(area.weight)}</dt><dd>${percent(record.areas[i])}</dd></div>`).join('')}</dl></details>`;
}

export function mountResultsImport(host, offices, onApplied) {
  host.innerHTML = `<details class="survey-import"><summary>Impor hasil survei Excel</summary>
    <p>Pilih ekspor Excel dari Microsoft Forms dengan prioritas respons Kepala Unit MI per KPw. Hasil yang sudah diterbitkan berlaku untuk semua pengguna. Impor di browser dapat menambahkan KPw di luar rekap terbit.</p>
    <label>Berkas .xlsx <input type="file" accept=".xlsx"></label>
    <div data-import-review role="status"></div>
    <button type="button" data-apply disabled>Terapkan hasil</button></details>`;
  const input = host.querySelector('input');
  const review = host.querySelector('[data-import-review]');
  const apply = host.querySelector('[data-apply]');
  let pending;
  input.onchange = async () => {
    apply.disabled = true;
    pending = null;
    const file = input.files[0];
    if (!file) { review.textContent = ''; return; }
    if (file.size > 10 * 1024 * 1024) {
      review.textContent = 'Ukuran berkas melebihi 10 MB.';
      return;
    }
    review.textContent = 'Memeriksa kolom dan kantor…';
    try {
      const {default: readWorkbook} = await import('read-excel-file/browser');
      const sheets = await readWorkbook(file);
      if (input.files[0] !== file) return;
      let parsed, lastError;
      for (const sheet of sheets) {
        try { parsed = readSurveyRows(sheet.data, questions, offices); break; }
        catch (error) { lastError = error; }
      }
      if (!parsed) throw lastError || Error('Lembar respons tidak ditemukan.');
      const replacements = Object.keys(parsed.data).filter(id => readImportedResults()[id]).length;
      review.textContent = `${Object.keys(parsed.data).length} KPw · ${parsed.columns}/${questions.length} kolom dikenali`
        + (parsed.ignored ? ` · ${parsed.ignored} respons tidak dipakai setelah seleksi` : '')
        + (replacements ? ` · ${replacements} hasil KPw akan diganti` : '')
        + (parsed.unmatched.length ? ` · Kolom belum cocok: ${parsed.unmatched.join(', ')}. Samakan judulnya dengan butir PDF lalu unggah ulang untuk menangkap kolom tersebut.` : '');
      pending = {data: parsed.data, source: file.name};
      apply.disabled = false;
    } catch (error) {
      if (input.files[0] === file) review.textContent = error.message || 'Berkas Excel belum dapat dibaca.';
    }
  };
  apply.onclick = () => {
    if (!pending) return;
    try {
      const results = readImportedResults();
      const importedAt = new Date().toISOString();
      for (const [id, answers] of Object.entries(pending.data)) results[id] = {answers, importedAt, source: pending.source};
      localStorage.setItem(storageKey, JSON.stringify(results));
      onApplied();
    } catch {
      review.textContent = 'Hasil belum tersimpan. Penyimpanan browser tidak tersedia atau penuh.';
    }
  };
}

export function mountSurveyResults(host, office, {simulationOnly = false} = {}) {
  const record = readResults()[office.id];
  const answers = record?.answers || {};
  const state = simulationStatus(answers);
  const groups = simulationOnly ? sections.filter(([, first]) => first === 81) : sections;
  host.classList.add('survey-form');
  host.innerHTML = `<header><div><p class="survey-eyebrow">KPwDN · Posisi akhir 2026</p>
    <h2>${simulationOnly ? 'Pelaksanaan simulasi' : 'Hasil survei kesiapan sarpras'}</h2></div></header>
    <div class="survey-callout"><strong>${statusLabel(state)}</strong><a href="#${simulationOnly ? 'sarpras' : 'simulasi'}/${office.id}">
      ${simulationOnly ? 'Buka hasil sarpras' : 'Buka status simulasi'} ↗</a></div>
    ${record?.sample ? demoNotice + scoreSummary(record) : ''}
    ${record ? `<p>Sumber · ${escape(record.source)}</p>` : '<p>Hasil survei 2026 belum tersedia untuk KPw ini.</p>'}
    ${record && !simulationOnly ? equipmentGallery(answers) : ''}
    ${record && simulationOnly ? `<div class="survey-drill-banner">${photo('personnel')}<div><span>Pelaporan ke DMR</span><strong>${escape(answers[86] || 'Belum ada data')}</strong></div></div>` : ''}
    ${record ? '<h3 class="survey-inventory-title">Rincian per kelompok</h3>' : ''}
    ${record ? groups.map(([label, first, last, image]) => {
      const fields = questions.filter(question => question.id >= first && question.id <= last || first === 33 && [131,132].includes(question.id));
      const filled = fields.filter(({id}) => id === 2 || answers[id] != null).length;
      return `<details class="survey-section" ${first === 81 ? 'open' : ''}><summary>${image ? photo(image, 'survey-section-photo') : ''}<span>${label}<small>${filled}/${fields.length} butir terisi</small></span></summary>
        <dl class="survey-fields">${fields.map(({id, label}) => {
          const value = id === 2 ? office.name : answers[id];
          const score = id === 81 ? record.drillContribution : record.scores?.[id];
          const rubric = record.sample && demo.rubric[id];
          const details = rubric && (score != null || rubric.options.length)
            ? `<details><summary>Rubrik butir</summary><p>${escape(rubric.note)}</p>
               ${rubric.options.length ? `<ul>${rubric.options.map(([answer, points]) => `<li>${escape(answer)} · ${typeof points === 'number' ? percent(points) : escape(points)}</li>`).join('')}</ul>` : ''}</details>`
            : '';
          return `<div class="survey-field" data-result="${id}"><dt>${escape(shortLabels[id] || inventoryLabel(label))}</dt>
            <dd class="${value == null ? 'survey-no-result' : ''}">${value == null ? ([1,16,18,21,24,59].includes(id) && published[office.id] === record ? 'Lihat rekap internal' : '—') : escape(value).replace(/ \| /g, '<br>')}</dd>
            ${score == null ? '' : `<small>${id === 81 ? 'Kontribusi simulasi' : 'Nilai butir'} · ${percent(score)}</small>`}${details}</div>`;
        }).join('')}</dl></details>`;
    }).join('') : ''}`;
}

export function createSimulationWorkspace(data) {
  const offices = data.filter(office => office.type === 'kpw').sort((a, b) => a.name.localeCompare(b.name, 'id'));
  const host = document.createElement('section');
  host.id = 'simulation-workspace';
  host.className = 'readiness-workspace simulation-workspace hidden';
  document.querySelector('.app-main').append(host);
  let filter = '';
  function show(id) {
    host.classList.remove('hidden');
    const office = offices.find(item => item.id === id);
    if (office) {
      host.innerHTML = `<a class="survey-back" href="#simulasi">← Semua KPw</a><h1>${bankLogo(office)} ${escape(office.name)}</h1><div data-simulation-results></div>`;
      mountSurveyResults(host.querySelector('[data-simulation-results]'), office, {simulationOnly:true});
    } else {
      const results = readResults();
      const status = office => simulationStatus(results[office.id]?.answers);
      const statuses = ['Sudah','Belum',''];
      const visible = offices.filter(office => !filter || (status(office) || 'unknown') === filter);
      host.innerHTML = `<h1>Simulasi Bencana</h1><p>Status pelaksanaan dan pelaporan ke DMR dari hasil survei KPwDN 2026.</p>
        ${Object.values(results).some(record => record.sample) ? demoNotice : ''}
        <div class="simulation-metrics">${statuses.map(s => `<div><span>${statusLabel(s)}</span><strong>${offices.filter(o => status(o) === s).length}</strong></div>`).join('')}</div>
        <div data-import></div>
        <label class="survey-filter">Status simulasi <select data-sim-filter>
        ${[['','Semua KPw'],['Sudah','Sudah simulasi'],['Belum','Belum simulasi'],['unknown','Belum ada data']].map(([v,s]) => `<option value="${v}" ${v === filter ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
        <div class="simulation-list">${visible.map(o => `<a href="#simulasi/${o.id}">${bankLogo(o)}<span><strong>${escape(o.name)}</strong><small>${escape(o.city)}</small></span><b data-state="${status(o)}">${statusLabel(status(o))}${status(o) === 'Sudah' ? `<small>DMR · ${escape(results[o.id]?.answers[86] || 'Belum ada data')}</small>` : ''}</b></a>`).join('') || '<p>Tidak ada KPw dengan status ini.</p>'}</div>`;
      mountResultsImport(host.querySelector('[data-import]'), offices, () => show());
      host.querySelector('[data-sim-filter]').onchange = event => {
        filter = event.target.value;
        show();
        host.querySelector('[data-sim-filter]').focus();
      };
    }
    host.scrollTop = 0;
  }
  return {show, hide() { host.classList.add('hidden'); }};
}
