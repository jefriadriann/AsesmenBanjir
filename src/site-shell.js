export function siteMasthead(icon) {
  return `<header class="sekar-masthead">
    <div class="masthead-inner">
      <a class="sekar-signature" id="home-nav" href="#beranda" aria-label="SEKAR BENCANA beranda">
        <img src="/brand/sekar-badge.png" alt="" width="43" height="43">
        <span>SEKAR <small>BENCANA</small></span>
      </a>
      <nav class="site-navigation" id="site-navigation" aria-label="Navigasi utama">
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
      <img class="sekar-hero-image" src="/brand/sekar-nusantara.webp" alt="" fetchpriority="high" width="1672" height="941">
      <div class="sekar-hero-content">
        <p class="sekar-hero-context">Pantauan jaringan Bank Indonesia</p>
        <h1 id="landing-title">Risiko bencana dan kesiapan KPw</h1>
        <p>Jelajahi peta risiko Indonesia, pantau kejadian, dan lihat kesiapan sarpras serta simulasi tiap kantor.</p>
        <div class="sekar-hero-actions">
          <a class="sekar-main-link" href="#peta">Jelajahi peta ${icon('arrow-right')}</a>
          <a href="#ringkasan">Ringkasan pantauan ${icon('arrow-up-right')}</a>
        </div>
      </div>
      <dl class="sekar-network-stats">
        <div><dt>Lokasi jaringan</dt><dd>${locations}</dd></div>
        <div><dt>Kantor perwakilan</dt><dd>${offices}</dd></div>
        <div><dt>SKMU</dt><dd>${skmu}</dd></div>
      </dl>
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
  document.addEventListener('click',event=>{if(!event.target.closest('.sekar-masthead'))close();});
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    const focusTarget=toggle.getAttribute('aria-expanded')==='true'
      ? toggle : groups.find(group=>group.open)?.querySelector('summary');
    if(focusTarget) {close();focusTarget.focus();}
  });

  return close;
}
