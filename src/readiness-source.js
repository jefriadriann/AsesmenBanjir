import {mountSurveyResults, mountResultsImport, surveyOverview, surveyOfficeSummary} from './kpw-survey.js';
import {landmarkLogo,landmarkCredits} from './landmarks.js';
import './readiness.css';
import './readiness-source.css';

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));

export function createReadiness({data, refreshIcons, onMap}) {
  const offices = data.filter(office => office.type === 'kpw').sort((a,b) => a.name.localeCompare(b.name,'id'));
  const host = document.createElement('section');
  host.id = 'readiness-workspace';
  host.className = 'readiness-workspace hidden';
  host.setAttribute('aria-label','Kesiapan Sarpras KPw');
  document.querySelector('.app-main').append(host);
  let query = '', filter = 'all';
  const icon = name => `<i data-lucide="${name}"></i>`;

  function cards() {
    const rows = offices.map(office => ({office, result:surveyOfficeSummary(office.id)})).filter(({office,result}) =>
      `${office.name} ${office.city}`.toLowerCase().includes(query.trim().toLowerCase()) &&
      (filter === 'all' || (filter === 'reported' ? result.evidence > 0 : !result.evidence)));
    return rows.map(({office,result}) => `<a class="survey-office-card" href="#sarpras/${office.id}">
      <div class="survey-office-card-top">${landmarkLogo(office)}<span>${result.evidence ? 'Hasil tersedia' : 'Belum ada data'}</span></div>
      <h3>${esc(office.name)}</h3><p>${esc(office.city)} · ${esc(office.region)}</p>
      <div class="survey-office-card-meta"><span>${result.evidence ? esc(result.caption) : 'Menunggu respons'}</span><span aria-hidden="true">↗</span></div></a>`).join('')
      || '<p>Tidak ada KPw yang cocok.</p>';
  }

  function show(id) {
    host.classList.remove('hidden');
    const office = offices.find(item => item.id === id);
    if (office) {
      host.innerHTML = `<div class="survey-nav"><a href="#sarpras">← Semua KPw</a>
        <button type="button" data-office-map>${icon('map-pin')}Lihat di peta</button></div>
        <header class="survey-office-hero">${landmarkLogo(office)}<div><p>Kesiapan Sarpras</p>
        <h1>KPw ${esc(office.name)}</h1><span>${esc(office.city)} · ${esc(office.region)}</span></div></header>
        <div data-survey-results></div>`;
      mountSurveyResults(host.querySelector('[data-survey-results]'),office);
      host.querySelector('[data-office-map]').onclick = () => onMap(office.id);
    } else {
      host.innerHTML = `<header class="survey-landing-hero"><div><p>Survei KPwDN · Akhir 2026</p>
        <h1>Kesiapan Sarpras</h1><span>Pantau peralatan, proteksi gedung, dan kesiapan penanganan bencana per kantor.</span>
        <a href="#simulasi">Pantau Simulasi Bencana ↗</a></div><img src="/sarpras/pump.webp" alt="Pompa air portabel" width="360" height="240"></header>
        ${surveyOverview()}<div data-survey-import></div>
        <div class="survey-directory-toolbar"><h2>Direktori KPw</h2><div>
        <label>Cari kantor<input type="search" data-office-query placeholder="Nama KPw atau kota" value="${esc(query)}"></label>
        <label>Ketersediaan hasil<select data-office-filter>
        ${[['all','Semua KPw'],['reported','Hasil tersedia'],['missing','Belum ada data']].map(([key,label])=>`<option value="${key}" ${key===filter?'selected':''}>${label}</option>`).join('')}
        </select></label></div></div>
        <div class="survey-office-grid">${cards()}</div>
        ${landmarkCredits()}`;
      const updateCards=() => {host.querySelector('.survey-office-grid').innerHTML=cards();};
      host.querySelector('[data-office-query]').oninput = event => {query=event.target.value;updateCards();};
      host.querySelector('[data-office-filter]').onchange = event => {filter=event.target.value;updateCards();};
      mountResultsImport(host.querySelector('[data-survey-import]'),offices,()=>show());
    }
    host.scrollTop=0;
    refreshIcons();
  }

  function popupHtml(id) {
    const result=surveyOfficeSummary(id);
    return `<div class="popup-readiness source-popup"><div><span>SARPRAS · SURVEI 2026</span><strong>${result.evidence?'Hasil tersedia':'Belum ada data'}</strong></div>
      ${result.evidence?`<p>${esc(result.caption)}</p>`:''}
      <button class="popup-readiness-button" data-readiness-id="${id}">Lihat kesiapan sarpras ${icon('arrow-right')}</button></div>`;
  }
  return {show,hide(){host.classList.add('hidden');},popupHtml};
}
