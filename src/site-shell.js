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

export function siteLanding({icon}) {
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
        <p>Portal pemantauan bencana dan kesiapsiagaan untuk jaringan Bank Indonesia. Tinjau kondisi di sekitar kantor, ikuti peringatan resmi, dan telusuri kesiapan operasional setiap kantor perwakilan.</p>
        <div class="sekar-hero-actions">
          <a class="sekar-main-link" href="#peta">Jelajahi peta ${icon('arrow-right')}</a>
          <a href="#ringkasan">Ringkasan pantauan ${icon('arrow-up-right')}</a>
        </div>
      </div>
      <div class="sekar-hero-footer">
        ${landscapeControls(icon)}
      </div>
    </section>
    <section class="sekar-about" aria-labelledby="sekar-about-title">
      <div>
        <h2 id="sekar-about-title">Peta, pantauan, dan kesiapsiagaan</h2>
        <p>SEKAR BENCANA menyatukan informasi yang diperlukan untuk meninjau kesiapan jaringan Bank Indonesia. Peta menunjukkan kantor perwakilan (KPw), titik layanan SKMU, dan lokasi kerja alternatif (LKA). Gunakan direktori untuk menemukan lokasi, lalu aktifkan lapisan kajian dan data pendukung yang sesuai dengan wilayah yang ditinjau.</p>
      </div>
      <ul aria-label="Jelajahi fitur SEKAR">
        <li><a href="#peta">${icon('map')}<span><strong>Peta jaringan dan risiko</strong><small>Koordinat jaringan, kajian InaRISK, kemiringan lahan, dan curah hujan.</small></span>${icon('arrow-up-right')}</a></li>
        <li><a href="#ringkasan">${icon('layout-dashboard')}<span><strong>Pantauan bencana</strong><small>Peringatan BMKG, aktivitas gunung api, dan laporan kejadian.</small></span>${icon('arrow-up-right')}</a></li>
        <li><a href="#sarpras">${icon('shield-check')}<span><strong>Kesiapsiagaan kantor</strong><small>Inventaris peralatan, kesiapan fasilitas, dan dokumentasi latihan.</small></span>${icon('arrow-up-right')}</a></li>
      </ul>
    </section>
    <section class="sekar-map-guide" aria-labelledby="sekar-map-guide-title">
      <div>
        <h2 id="sekar-map-guide-title">Cara membaca peta risiko</h2>
        <p>Mulai dari kantor atau wilayah yang ingin ditinjau. Periksa legenda, periode, serta ketelitian koordinat sebelum menggunakan informasi peta untuk menyiapkan langkah operasional.</p>
        <a href="#peta">Buka peta risiko ${icon('arrow-right')}</a>
      </div>
      <div class="sekar-guide-topics">
        <details>
          <summary>${icon('layers')} Kajian bahaya dan risiko ${icon('chevron-down')}</summary>
          <p>InaRISK BNPB menyediakan kajian seperti bahaya, kerentanan, dan risiko banjir. Setiap kajian memiliki legenda tersendiri. Kemiringan lahan membantu membaca kondisi medan dan jaringan aliran air.</p>
        </details>
        <details>
          <summary>${icon('cloud-rain')} Data cuaca dan kejadian ${icon('chevron-down')}</summary>
          <p>Periksa tanggal pada lapisan curah hujan. Periode yang telah berakhir ditampilkan sebagai arsip. Untuk kondisi terkini, lihat peringatan BMKG, status gunung api dari MAGMA Indonesia, dan waktu publikasi berita.</p>
        </details>
        <details>
          <summary>${icon('network')} Koneksi dan lokasi alternatif ${icon('chevron-down')}</summary>
          <p>Garis putus-putus menghubungkan kantor induk dengan SKMU dan LKA. Pilih penanda untuk membaca rincian atau gunakan penggaris untuk mengukur jarak antartitik. Tanda ≈ menandai koordinat perkiraan wilayah.</p>
        </details>
      </div>
    </section>
    <section class="sekar-skmu" aria-labelledby="sekar-skmu-title">
      <div>
        <h2 id="sekar-skmu-title">Jaringan SKMU</h2>
        <p>Peta mengaitkan setiap SKMU dengan kantor perwakilan Bank Indonesia yang membawahinya. Buka direktori SKMU untuk menelusuri titik layanan, bank pengelola, dan alamat yang tercantum dalam data.</p>
        <a href="#peta/skmu">Jelajahi jaringan SKMU ${icon('arrow-right')}</a>
      </div>
      <dl>
        <div><dt>${icon('network')} Hubungan dengan kantor induk</dt><dd>Garis putus-putus berwarna hijau kebiruan menunjukkan hubungan SKMU dengan KPw. Pilih penanda untuk membuka rincian lokasi dan kantor induknya.</dd></div>
        <div><dt>${icon('download')} Daftar koordinat</dt><dd>Gunakan daftar koordinat untuk meninjau lokasi di luar peta. <a href="/Database-Koordinat-SKMU.xlsx" download>Unduh koordinat SKMU</a></dd></div>
      </dl>
    </section>
    <section class="sekar-lka" aria-labelledby="sekar-lka-title">
      <div class="sekar-lka-description">
        ${icon('network')}
        <h2 id="sekar-lka-title">Lokasi Kerja Alternatif</h2>
        <p>LKA mendukung keberlanjutan operasional ketika kantor utama terdampak. Direktori menampilkan status LKA pertama yang tercantum dalam rekap. Titik dengan koordinat tersedia dapat dibuka langsung di peta.</p>
        <a href="#peta/lka">Buka direktori LKA ${icon('arrow-right')}</a>
      </div>
      <div class="sekar-lka-coverage">
        <p>Sumber data · ${lkaSource}</p>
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
      <p class="sekar-destinations-intro">Tinjau kesiapan fasilitas berdasarkan survei, pelaksanaan simulasi dan pelaporannya kepada DMR, serta petunjuk teknis untuk tiap jenis bencana.</p>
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
