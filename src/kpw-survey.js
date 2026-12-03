import questions from './kpw-survey.json';
import {bankLogo} from './banks.js';
import './kpw-survey.css';

const storageKey = 'sekar.kpw-survey.2026';
const questionById = new Map(questions.map(question => [question.id, question]));
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const sections = [
  ['Informasi awal', 1, 3], ['A. Sarpras umum', 4, 26],
  ['B. Kesiapan bangunan', 27, 32], ['C. Perlengkapan penyelamatan dan sarana', 33, 80],
  ['Simulasi bencana dan pemetaan alamat pegawai', 81, 88], ['D. Sarpras banjir', 89, 117],
  ['E. Sarpras gempa bumi dan tsunami', 118, 123], ['F. Sarpras erupsi gunung api', 124, 126],
  ['G. Sarpras kabut asap akibat karhutla', 127, 130],
];
const statusLabel = answer => answer === 'Sudah' ? 'Sudah simulasi' : answer === 'Belum' ? 'Belum simulasi' : 'Belum ada data';
const quantityPairs = {54:53,57:56,58:56,61:56,66:65,92:91,96:95,100:99,105:104,109:108,113:112,116:115,123:122,126:125,129:128};

function readDrafts() {
  try { return JSON.parse(localStorage.getItem(storageKey)) || {}; }
  catch { return {}; }
}

function field(question, office, answers) {
  const {id, label, type, options, hint} = question;
  const value = answers[id] ?? '';
  const title = escape(label);
  const help = hint ? `<small>${escape(hint)}</small>` : '';
  const name = `data-survey-field="${id}"`;
  if (id === 2) return `<div class="survey-field"><strong>${title}</strong><span>${escape(office.name)}</span></div>`;
  if (type === 'multiple') {
    return `<fieldset class="survey-field survey-multiple"><legend>${title}</legend>${help}
      ${options.map(option => `<label><input type="checkbox" ${name} value="${escape(option)}" ${value.includes(option) ? 'checked' : ''}> ${escape(option)}</label>`).join('')}
      ${id === 85 ? `<label class="survey-field">Nama instansi lainnya<input data-institution value="${escape(answers.otherInstitution)}"></label>` : ''}
    </fieldset>`;
  }
  const number = [69,70,71,74,75,76,80].includes(id) ? 'any' : '1';
  const control = type === 'select'
    ? `<select ${name}><option value="">Belum diisi</option>${options.map(option => `<option ${option === value ? 'selected' : ''}>${escape(option)}</option>`).join('')}</select>`
    : type === 'number'
      ? `<input ${name} type="number" min="0" step="${number}" value="${escape(value)}">`
      : `<textarea ${name} rows="${id === 1 ? 1 : 2}">${escape(value)}</textarea>`;
  return `<label class="survey-field">${title}${help}${control}</label>`;
}

function exportSurvey(office, answers) {
  const payload = {
    tahun: 2026, kantor: office.name,
    jawaban: questions.map(({id, label}) => ({
      butir: id, pertanyaan: label,
      jawaban: id === 2 ? office.name : id >= 82 && id <= 87 && answers[81] !== 'Sudah' ? null : answers[id] ?? null,
      ...(id === 85 && answers[81] === 'Sudah' && answers[85]?.includes('Lainnya') ? {instansiLainnya: answers.otherInstitution} : {}),
    })),
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], {type:'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = `survei-sarpras-2026-${office.city.toLowerCase().replace(/\W+/g, '-')}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function mountSurveyForm(host, office, {simulationOnly = false} = {}) {
  const answers = {...readDrafts()[office.id]};
  const groups = simulationOnly ? sections.filter(([, first]) => first === 81) : sections;
  host.classList.add('survey-form');
  host.innerHTML = `
    <header><div><p class="survey-eyebrow">Survei KPwDN · Posisi akhir 2026</p>
    <h2>${simulationOnly ? 'Pelaksanaan simulasi' : 'Survei kesiapan sarpras'}</h2></div>
    <button type="button" data-survey-download>Unduh jawaban KPw</button></header>
    <p>Isian tersimpan di browser ini. Unduh jawaban untuk rekap.</p>
    <div class="survey-callout"><strong data-survey-simulation></strong><a href="#${simulationOnly ? 'sarpras' : 'simulasi'}/${office.id}">${simulationOnly ? 'Buka survei lengkap' : 'Buka menu Simulasi Bencana'} ↗</a></div>
    <p role="status" data-survey-status></p>
    ${groups.map(([label, first, last]) => `<details class="survey-section" ${simulationOnly || first === 1 || first === 81 ? 'open' : ''}>
      <summary>${label}</summary><div class="survey-fields">
      ${questions.filter(question => question.id >= first && question.id <= last).map(question => `<div data-question="${question.id}">${field(question, office, answers)}</div>`).join('')}
      </div></details>`).join('')}`;
  const message = host.querySelector('[data-survey-status]');
  function update() {
    host.querySelector('[data-survey-simulation]').textContent = statusLabel(answers[81]);
    for (let id = 82; id <= 87; id++) {
      host.querySelector(`[data-question="${id}"]`).hidden = answers[81] !== 'Sudah' || id === 87 && answers[86] === 'Sudah Semua';
    }
    for (const [id, total] of Object.entries(quantityPairs)) {
      const field = host.querySelector(`[data-survey-field="${id}"]`);
      if (field) field.max = answers[total] ?? '';
    }
  }
  update();
  host.addEventListener('change', event => {
    const control = event.target;
    if (!control.matches('[data-survey-field],[data-institution]')) return;
    if (!control.checkValidity()) {
      control.reportValidity();
      message.textContent = 'Nilai belum disimpan. Cek batas jumlah pada butir ini.';
      return;
    }
    const id = Number(control.dataset.surveyField);
    const question = questionById.get(id);
    if (!question) answers.otherInstitution = control.value.trim();
    else if (question.type === 'multiple') answers[id] = [...host.querySelectorAll(`[data-survey-field="${id}"]:checked`)].map(input => input.value);
    else answers[id] = question.type === 'number' && control.value !== '' ? control.valueAsNumber : control.value.trim();
    try {
      const drafts = readDrafts();
      drafts[office.id] = {...drafts[office.id], ...answers};
      localStorage.setItem(storageKey, JSON.stringify(drafts));
      message.textContent = 'Jawaban tersimpan di browser ini.';
    } catch {
      message.textContent = 'Penyimpanan browser tidak tersedia. Unduh jawaban sebelum pindah halaman.';
    }
    update();
  });
  host.querySelector('[data-survey-download]').onclick = () => exportSurvey(office, answers);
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
      host.innerHTML = `<a class="survey-back" href="#simulasi">← Semua KPw</a><h1>${bankLogo(office)} ${escape(office.name)}</h1><div data-simulation-form></div>`;
      mountSurveyForm(host.querySelector('[data-simulation-form]'), office, {simulationOnly:true});
    } else {
      const drafts = readDrafts();
      const value = office => drafts[office.id]?.[81] || '';
      const statuses = ['Sudah','Belum',''];
      const visible = offices.filter(office => !filter || (value(office) || 'unknown') === filter);
      host.innerHTML = `<h1>Simulasi Bencana</h1><p>Status pelaksanaan dan pelaporan ke DMR per KPw pada 2026, berdasarkan isian di browser ini.</p>
        <div class="simulation-metrics">${statuses.map(s => `<div><span>${statusLabel(s)}</span><strong>${offices.filter(o => value(o) === s).length}</strong></div>`).join('')}</div>
        <label class="survey-filter">Status simulasi <select data-sim-filter>
        ${[['','Semua KPw'],['Sudah','Sudah simulasi'],['Belum','Belum simulasi'],['unknown','Belum ada data']].map(([v,s]) => `<option value="${v}" ${v === filter ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
        <div class="simulation-list">${visible.map(o => `<a href="#simulasi/${o.id}">${bankLogo(o)}<span><strong>${escape(o.name)}</strong><small>${escape(o.city)}</small></span><b data-state="${value(o)}">${statusLabel(value(o))}${value(o) === 'Sudah' ? `<small>DMR · ${escape(drafts[o.id]?.[86] || 'Belum ada data')}</small>` : ''}</b></a>`).join('') || '<p>Tidak ada KPw dengan status ini.</p>'}</div>`;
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
