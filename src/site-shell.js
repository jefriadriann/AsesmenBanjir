import {lkaSource,lkaStatuses} from './lka-data.js';
import {landscapeBackground,landscapeControls,landscapeCredits} from './site-landscapes.js';

export function siteMasthead(icon) {
  return `<header class="sekar-masthead">
    <div class="masthead-inner">
      <a class="sekar-signature" href="#beranda" aria-label="SEKAR BENCANA beranda">
        <img src="/brand/sekar-badge.png" alt="" width="43" height="43">
        <span>SEKAR <small>BENCANA</small></span>
      </a>
      <nav class="site-navigation" id="site-navigation" aria-label="Navigasi utama">
        <a id="home-nav" href="#beranda">Beranda</a>
        <details class="site-nav-group">
          <summary>Peta &amp; Pantauan ${icon('chevron-down')}</summary>
          <div class="site-nav-dropdown">
            <a id="map-nav" href="#peta">${icon('map')}<span>Peta Risiko Bencana</span></a>
            <a id="summary-nav" href="#ringkasan">${icon('layout-dashboard')}<span>Ringkasan Pantauan</span></a>
          </div>
        </details>
        <details class="site-nav-group">
          <summary>Kesiapsiagaan ${icon('chevron-down')}</summary>
          <div class="site-nav-dropdown">
            <a id="readiness-nav" href="#sarpras">${icon('shield-check')}<span>Kesiapan Sarpras</span></a>
            <a id="simulation-nav" href="#simulasi">${icon('siren')}<span>Simulasi Bencana</span></a>
            <a id="juknis-nav" href="#juknis">${icon('book-open')}<span>Referensi Juknis</span></a>
          </div>
        </details>
        <a id="news-nav" href="#berita">Berita Bencana</a>
      </nav>
      <div class="masthead-actions">
        <button type="button" id="site-search-trigger" aria-label="Cari di SEKAR" aria-haspopup="dialog" aria-controls="site-search-dialog" title="Cari di SEKAR (Ctrl/⌘ + K)">${icon('search')}</button>
        <button type="button" id="disaster-trigger" aria-label="Pusat pantauan bencana" aria-haspopup="dialog" aria-controls="disaster-center">
          ${icon('bell')}<span class="disaster-label">Peringatan BMKG</span><span data-count hidden></span>
        </button>
        <button type="button" id="site-menu-toggle" aria-label="Buka navigasi" aria-controls="site-navigation" aria-expanded="false">${icon('menu')}</button>
      </div>
    </div>
  </header>`;
}

export function siteLanding({icon, locations, offices, skmu}) {
  const destinations = [
    {href:'#sarpras', title:'Kesiapan Sarpras', image:'/sarpras/pump.webp', description:'Tinjau peralatan, kesiapan gedung, dan lokasi kerja alternatif per KPw.'},
    {href:'#simulasi', title:'Simulasi Bencana', image:'/sarpras/fire-training.webp', description:'Lihat pelaksanaan simulasi dan status laporan ke DMR.'},
    {href:'#juknis', title:'Referensi Juknis', image:'/sarpras/evacplan.webp', description:'Buka pedoman banjir, gempa dan tsunami, erupsi, serta kabut asap.'},
  ];
  return `<main id="beranda" class="site-landing" hidden>
    <section class="sekar-hero" aria-labelledby="landing-title">
      ${landscapeBackground()}
      <div class="sekar-hero-content">
        <p class="sekar-hero-context">Risiko dan kesiapsiagaan jaringan Bank Indonesia</p>
        <h1 id="landing-title">SEKAR BENCANA</h1>
        <p>Temukan kantor Bank Indonesia dan SKMU pada peta risiko, pantau kejadian bencana, serta lihat kesiapan peralatan dan simulasi tiap kantor.</p>
        <div class="sekar-hero-actions">
          <a class="sekar-main-link" href="#peta">Jelajahi peta ${icon('arrow-right')}</a>
          <a href="#ringkasan">Ringkasan pantauan ${icon('arrow-up-right')}</a>
        </div>
      </div>
      <div class="sekar-hero-footer">
        <dl class="sekar-network-stats">
          <div><dt>Lokasi jaringan</dt><dd>${locations}</dd></div>
          <div><dt>Kantor perwakilan</dt><dd>${offices}</dd></div>
          <div><dt>SKMU</dt><dd>${skmu}</dd></div>
        </dl>
        ${landscapeControls(icon)}
      </div>
    </section>
    <section class="sekar-about" aria-labelledby="sekar-about-title">
      <div>
        <h2 id="sekar-about-title">Tentang SEKAR</h2>
        <p>SEKAR BENCANA menyatukan peta jaringan Bank Indonesia, informasi kebencanaan, dan hasil survei kesiapsiagaan KPw. Gunakan peta untuk memahami bahaya di sekitar kantor, lalu buka rincian Sarpras dan Simulasi untuk melihat kesiapan yang dilaporkan.</p>
      </div>
      <ul aria-label="Jelajahi fitur SEKAR">
        <li><a href="#peta">${icon('map')}<span><strong>Peta jaringan dan risiko</strong><small>Lokasi kantor, SKMU, LKA, dan layer asesmen.</small></span>${icon('arrow-up-right')}</a></li>
        <li><a href="#ringkasan">${icon('layout-dashboard')}<span><strong>Pantauan bencana</strong><small>Ringkasan kondisi dan sumber peringatan.</small></span>${icon('arrow-up-right')}</a></li>
        <li><a href="#sarpras">${icon('shield-check')}<span><strong>Kesiapsiagaan kantor</strong><small>Inventaris sarpras, status simulasi, dan juknis.</small></span>${icon('arrow-up-right')}</a></li>
      </ul>
    </section>
    <section class="sekar-lka" aria-labelledby="sekar-lka-title">
      <div class="sekar-lka-description">
        ${icon('network')}
        <h2 id="sekar-lka-title">Lokasi Kerja Alternatif</h2>
        <p>Lihat sebaran LKA 1 dan hubungannya dengan kantor induk. Buka status untuk menelusuri daftar KPw di peta.</p>
        <a href="#peta/lka">Buka direktori LKA ${icon('arrow-right')}</a>
      </div>
      <div class="sekar-lka-coverage">
        <p>${offices} KPw · ${lkaSource}</p>
        <div class="sekar-lka-bar" aria-hidden="true">
          ${lkaStatuses.map(({id,count})=>`<span data-status="${id}" style="flex-grow:${count}"></span>`).join('')}
        </div>
        <ul>
          ${lkaStatuses.map(({id,label,count})=>`<li><a href="#peta/lka/${id}" data-status="${id}"><strong>${count}</strong><span>${label}</span>${icon('arrow-up-right')}</a></li>`).join('')}
        </ul>
      </div>
    </section>
    <section class="sekar-destinations" aria-labelledby="destinations-title">
      <h2 id="destinations-title">Kesiapsiagaan kantor</h2>
      <div class="sekar-destination-grid">
        ${destinations.map(({href,title,image,description})=>`<a href="${href}" class="sekar-destination">
          <img src="${image}" width="480" height="250" loading="lazy" alt="">
          <div><h3>${title} ${icon('arrow-up-right')}</h3><p>${description}</p></div>
        </a>`).join('')}
      </div>
    </section>
    ${landscapeCredits()}
  </main>`;
}

export function bindSiteNavigation() {
  const nav = document.querySelector('#site-navigation');
  const toggle = document.querySelector('#site-menu-toggle');
  const groups = [...nav.querySelectorAll('details')];

  function setMobile(open) {
    nav.classList.toggle('mobile-open',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'Tutup navigasi':'Buka navigasi');
  }

  function close() {
    groups.forEach(group=>{group.open=false;});
    setMobile(false);
  }

  toggle.addEventListener('click',()=>setMobile(toggle.getAttribute('aria-expanded')!=='true'));
  for (const group of groups) {
    group.querySelector('summary').addEventListener('click',()=>{
      for (const other of groups) if (other!==group) other.open=false;
    });
  }
  nav.addEventListener('click',event=>{if(event.target.closest('a'))close();});
  for (const link of document.querySelectorAll('.sekar-masthead a[href="#beranda"]')) {
    link.addEventListener('click',()=>{
      const home = document.querySelector('#beranda');
      if (!home.hidden) home.scrollTop=0;
    });
  }
  document.addEventListener('click',event=>{if(!event.target.closest('.sekar-masthead'))close();});
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    const focusTarget=toggle.getAttribute('aria-expanded')==='true'
      ? toggle : groups.find(group=>group.open)?.querySelector('summary');
    if(focusTarget) {close();focusTarget.focus();}
  });

  return close;
}
