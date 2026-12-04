import guides from './juknis-catalog.json';
import './juknis-workspace.css';

export function mountJuknis(host) {
  const guidesPanel=document.createElement('section');
  guidesPanel.className='juknis-workspace';
  guidesPanel.innerHTML=`<h2>Petunjuk teknis penanggulangan bencana</h2>
    <div class="guide-grid">${guides.map(guide=>`<article class="guide-book" data-cover="${guide.cover}">
      <a class="guide-cover" href="${guide.url}" target="_blank" rel="noopener" aria-label="Buka petunjuk teknis ${guide.title}">
        <img src="/bank-logos/bank-indonesia.svg" alt="" width="46" height="46">
        <div class="guide-cover-title">
          <span>Petunjuk Teknis</span>
          <h3>${guide.title}</h3>
        </div>
      </a>
      <div class="guide-book-meta">
        <p>PDF · ${guide.pages} halaman</p>
        <div class="guide-actions">
          <a href="${guide.url}" target="_blank" rel="noopener" aria-label="Buka PDF ${guide.title}">Buka PDF ↗</a>
          <a href="${guide.url}" download aria-label="Unduh PDF ${guide.title}">Unduh PDF</a>
        </div>
      </div>
    </article>`).join('')}</div>`;

  host.append(guidesPanel);
  return visible=>{guidesPanel.hidden=!visible;};
}
