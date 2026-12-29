import {interfaceIcon} from './interface-assets.js';
import {lkaSource,lkaStatuses} from './lka-data.js';
import {landscapeBackground,landscapeControls,landscapeCredits} from './site-landscapes.js';

export function siteMasthead(icon) {
  return `<header class="sekar-masthead">
    <div class="masthead-inner">
      <div class="siska-brand-group">
        <div class="institution-brand bi-brand">
          <img src="/bank-logos/bank-indonesia.svg" width="37" height="37" alt="">
          <span>BANK<br>INDONESIA</span>
        </div>
      <a class="sekar-signature" href="#beranda" aria-label="DIANA, Dashboard Mitigasi Bencana, beranda">
        <img class="diana-mark" src="/brand/diana-mark.webp" alt="" width="46" height="50">
        <span class="diana-wordmark">
          <span aria-hidden="true"></span>
          <small>Dashboard Mitigasi Bencana</small>
        </span>
      </a>
        <span class="siska-bnpb" hidden><span aria-hidden="true">×</span><img src="/brand/bnpb.png" width="40" height="40" alt="BNPB"></span>
      </div>
      <nav class="site-navigation" id="site-navigation" aria-label="Navigasi utama">
        <a id="home-nav" href="#beranda">${interfaceIcon('home')}<span>Beranda</span></a>
        <details class="site-nav-group">
          <summary>${interfaceIcon('layers')}<span>Monitoring Peta</span> ${icon('chevron-down')}</summary>
          <div class="site-nav-dropdown">
            <a id="map-nav" href="#peta">${interfaceIcon('layers')}<span>Peta Risiko Bencana</span></a>
            <a id="summary-nav" href="#ringkasan">${interfaceIcon('monitoring')}<span>Ringkasan Pantauan X BNPB</span></a>
          </div>
        </details>
        <details class="site-nav-group">
          <summary>${interfaceIcon('risk')}<span>Kesiapsiagaan</span> ${icon('chevron-down')}</summary>
          <div class="site-nav-dropdown">
            <a id="readiness-nav" href="#sarpras">${interfaceIcon('risk')}<span>Sarpras &amp; Simulasi</span></a>
            <a id="juknis-nav" href="#juknis">${interfaceIcon('guides')}<span>Referensi Juknis</span></a>
          </div>
        </details>
        <a id="news-nav" href="#berita">${interfaceIcon('news')}<span>Berita Bencana</span></a>
      </nav>
      <div class="masthead-end">
      <div class="masthead-actions">
        <button type="button" id="site-search-trigger" aria-label="Cari di DIANA" aria-haspopup="dialog" aria-controls="site-search-dialog" title="Cari di DIANA (Ctrl/⌘ + K)">${interfaceIcon('search')}</button>
        <button type="button" id="disaster-trigger" aria-label="Pusat pantauan bencana" aria-haspopup="dialog" aria-controls="disaster-center">
          ${interfaceIcon('bell')}<span class="disaster-label">Peringatan BMKG</span><span data-count hidden></span>
        </button>
        <button type="button" id="site-menu-toggle" aria-label="Buka navigasi" aria-controls="site-navigation" aria-expanded="false">${icon('menu')}</button>
      </div>
        <div class="institution-brand dr-brand">
          <img src="/brand/departemen-regional.webp" width="44" height="33" alt="">
          <span>Departemen<br>Regional</span>
        </div>
      </div>
    </div>
  </header>`;
}

export function siteLanding({icon}) {
  const destinations = [
    {href:'#sarpras', title:'Sarpras &amp; Simulasi', image:'/brand/kesiapsiagaan/sarpras.webp', description:'Tinjau peralatan, kesiapan gedung, dan lokasi kerja alternatif per KPw.'},
    {href:'#juknis', title:'Referensi Juknis', image:'/brand/kesiapsiagaan/juknis-banjir.webp', description:'Buka pedoman banjir, gempa dan tsunami, erupsi, serta kabut asap.'},
  ];
  return `<main id="beranda" class="site-landing" hidden>
    <section class="sekar-hero" aria-labelledby="landing-title">
      ${landscapeBackground()}
      <div class="sekar-hero-content">
        <h1 id="landing-title">Kenali risiko.<br><em>Siapkan respons.</em></h1>
        <p>Tinjau risiko bencana di sekitar kantor Bank Indonesia, ikuti peringatan resmi, dan periksa kesiapan fasilitas serta lokasi kerja alternatif di tiap wilayah.</p>
        <div class="sekar-hero-actions">
          <a class="sekar-main-link" href="#peta">Buka peta risiko ${icon('arrow-right')}</a>
          <a href="#ringkasan">Ringkasan Pantauan X BNPB ${icon('arrow-up-right')}</a>
        </div>
      </div>
      <div class="sekar-hero-footer">
        <button type="button" class="sekar-explore">${icon('chevron-down')} Jelajahi DIANA</button>
        ${landscapeControls(icon)}
      </div>
    </section>
    <section class="siska-identity" aria-labelledby="siska-identity-title">
      <img class="diana-lockup" src="/brand/diana-lockup.webp" width="560" height="719" loading="lazy" decoding="async" alt="Logo DIANA dengan tiga lapisan berwarna biru dan hijau serta cakram tembaga">
      <div class="diana-identity-copy">
        <h2 id="siska-identity-title">Filosofi logo DIANA</h2>
        <table class="diana-philosophy" aria-labelledby="siska-identity-title">
          <thead><tr><th scope="col">Elemen</th><th scope="col">Filosofi</th></tr></thead>
          <tbody>
            <tr><th scope="row">Lengkung Hijau Kebiruan Di Luar</th><td>Lengkung terluar mewakili <strong>wilayah pemantauan</strong>. Bentuknya yang paling lebar menggambarkan cara DIANA membaca risiko di sekitar kantor dalam konteks wilayah yang lebih luas.</td></tr>
            <tr><th scope="row">Lengkung Biru Di Tengah</th><td>Lengkung biru mewakili <strong>pantauan dan peringatan resmi</strong>. Posisinya di antara wilayah dan kantor menggambarkan peran informasi dari luar dalam membantu kantor menentukan langkah persiapan.</td></tr>
            <tr><th scope="row">Bidang Hijau Muda Di Dalam</th><td>Bidang hijau muda mewakili <strong>kesiapan kantor</strong>. Bentuknya yang lebih padat menggambarkan langkah konkret, seperti menyiapkan sarana, melaksanakan simulasi, dan menetapkan lokasi kerja alternatif.</td></tr>
            <tr><th scope="row">Cakram Tembaga Dan Ruang Terbuka</th><td>Cakram tembaga menandai <strong>sinyal yang perlu diperhatikan</strong>. Celah di sekelilingnya memberi ruang agar sinyal terlihat jelas di antara lapisan informasi. Warna tembaga yang hangat mempertegas sinyal di tengah palet biru dan hijau.</td></tr>
            <tr><th scope="row">Dua Huruf A</th><td>Huruf A pertama mencerminkan cara membaca risiko yang terstruktur melalui sudut tegas dan palang datar. Huruf A terakhir mengulang aksen tembaga pada cakram melalui bentuk melengkung dan palang miring. Perbedaan ini menggambarkan peralihan dari <strong>mengenali sinyal</strong> ke <strong>menyiapkan tindakan</strong>.</td></tr>
            <tr><th scope="row">Perspektif 3D</th><td>Desain logo menampilkan bidang depan dan kedalaman antarlapisan dari sudut acuan sekitar <strong>30° dari depan dan 25° dari atas</strong>. Perspektif ini mencerminkan cara DIANA menilai satu situasi dari beberapa sisi.</td></tr>
          </tbody>
        </table>
      </div>
    </section>
    <section class="sekar-about" aria-labelledby="sekar-about-title">
      <div>
        <h2 id="sekar-about-title" tabindex="-1">Dari pantauan wilayah hingga kesiapan kantor</h2>
        <p>Gunakan DIANA untuk meninjau kantor perwakilan (KPw), Sentra Kas Mitra Utama (SKMU), dan Lokasi Kerja Alternatif (LKA). Temukan lokasi di peta, aktifkan lapisan yang sesuai, lalu buka hasil survei untuk melihat kesiapan kantor yang ditinjau.</p>
      </div>
      <ul aria-label="Jelajahi fitur DIANA">
        <li><a href="#peta">${interfaceIcon('layers')}<span><strong>Peta jaringan dan risiko</strong><small>Lokasi kantor dan SKMU, kajian InaRISK BNPB, dan lapisan pendukung.</small></span>${icon('arrow-up-right')}</a></li>
        <li><a href="#ringkasan">${interfaceIcon('monitoring')}<span><strong>Pantauan bencana</strong><small>Peringatan cuaca BMKG dan ringkasan prakiraan berbasis dampak.</small></span>${icon('arrow-up-right')}</a></li>
        <li><a href="#berita">${interfaceIcon('news')}<span><strong>Berita bencana</strong><small>Ikuti laporan kejadian dan tanggal publikasi dari sumber berita.</small></span>${icon('arrow-up-right')}</a></li>
        <li><a href="#sarpras">${interfaceIcon('risk')}<span><strong>Kesiapsiagaan kantor</strong><small>Inventaris peralatan, kesiapan fasilitas, dan dokumentasi simulasi.</small></span>${icon('arrow-up-right')}</a></li>
      </ul>
    </section>
    <section class="sekar-map-guide" aria-labelledby="sekar-map-guide-title">
      <div>
        <h2 id="sekar-map-guide-title">Cara membaca peta risiko</h2>
        <p>Pilih kantor atau wilayah, lalu aktifkan lapisan di menu Lapisan risiko. Legenda menunjukkan arti setiap warna, dan tanggal sumber menentukan periode yang sedang ditampilkan.</p>
        <a href="#peta">Buka peta risiko ${icon('arrow-right')}</a>
      </div>
      <div class="sekar-guide-topics">
        <details>
          <summary>${icon('layers')} Kajian bahaya dan risiko ${icon('chevron-down')}</summary>
          <p>Bahaya banjir menunjukkan potensi kejadian di suatu wilayah. Peta risiko juga mempertimbangkan kerentanan dan kapasitas.</p>
        </details>
        <details>
          <summary>${icon('cloud-rain')} Data cuaca dan kejadian ${icon('chevron-down')}</summary>
          <p>Lihat peringatan aktif BMKG, status gunung api dari MAGMA Indonesia, dan waktu publikasi laporan kejadian.</p>
        </details>
        <details>
          <summary>${icon('network')} Koneksi dan lokasi alternatif ${icon('chevron-down')}</summary>
          <p>Garis putus-putus hijau kebiruan menghubungkan SKMU dengan KPw. Garis ungu menghubungkan LKA dengan KPw. Pilih penanda untuk melihat alamat dan status koordinat, atau gunakan Tools → Ukur Jarak untuk menghitung jarak antartitik.</p>
        </details>
      </div>
    </section>
    <section class="sekar-skmu" aria-labelledby="sekar-skmu-title">
      <div>
        <h2 id="sekar-skmu-title">Jaringan SKMU</h2>
        <p>Sentra Kas Mitra Utama (SKMU) mendukung layanan kas Bank Indonesia melalui bank mitra. Gunakan direktori untuk menemukan titik layanan, alamat, bank pengelola, dan kantor perwakilan yang terkait.</p>
        <a href="#peta/skmu">Jelajahi jaringan SKMU ${icon('arrow-right')}</a>
      </div>
      <dl>
        <div><dt>${icon('network')} Hubungan dengan kantor induk</dt><dd>Garis putus-putus berwarna hijau kebiruan menunjukkan hubungan SKMU dengan KPw. Pilih penanda untuk membuka rincian lokasi dan kantor induknya.</dd></div>
      </dl>
    </section>
    <section class="sekar-lka" aria-labelledby="sekar-lka-title">
      <div class="sekar-lka-description">
        ${icon('network')}
        <h2 id="sekar-lka-title">Lokasi Kerja Alternatif</h2>
        <p>Lokasi Kerja Alternatif mendukung kelangsungan operasional saat kantor utama terdampak. Direktori menampilkan status LKA pertama (LKA 1) dalam rekap. Lokasi yang masih perlu konfirmasi tetap bisa ditinjau dari direktori.</p>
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
      <div class="sekar-destination-grid">
        ${destinations.map(({href,title,image,description})=>`<a href="${href}" class="sekar-destination${href==='#juknis'?' sekar-destination-guide':''}">
          ${href==='#juknis'? `<span class="sekar-guide-covers" aria-hidden="true"><img src="/brand/kesiapsiagaan/juknis-gempa.webp" alt="" loading="lazy"><img src="${image}" alt="" loading="lazy"></span>`
            : `<img src="${image}" width="1280" height="768" loading="lazy" alt="">`}
          <div><h3>${title} ${icon('arrow-up-right')}</h3><p>${description}</p></div>
        </a>`).join('')}
      </div>
    </section>
    ${landscapeCredits()}
    <p class="sekar-asset-credit"><a href="/sarpras/kredit-foto.html">Kredit foto kesiapsiagaan</a></p>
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
