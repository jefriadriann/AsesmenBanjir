import guides from './juknis-catalog.json';
import './juknis-workspace.css';

export function mountJuknis(host) {
  const guidesPanel=document.createElement('section');
  guidesPanel.className='juknis-workspace';
  guidesPanel.innerHTML=`<h2>Petunjuk teknis penanggulangan bencana</h2>
    <div class="guide-grid">${guides.map(guide=>`<article><p>Dokumen PDF · ${guide.pages} halaman</p>
    <h3>${guide.title}</h3><div><a href="${guide.url}" target="_blank" rel="noopener">Buka PDF ↗</a>
    <a href="${guide.url}" download>Unduh PDF</a></div></article>`).join('')}</div>`;

  host.append(guidesPanel);
  return visible=>{guidesPanel.hidden=!visible;};
}
