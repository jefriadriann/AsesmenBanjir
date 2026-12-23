import sibolgaExport from './qgis-exports/sibolga.webp?url';
import sibolgaPng from './qgis-exports/sibolga.png?url';
import './qgis-preview.css';

export const hasSibolgaExport = Boolean(sibolgaExport);

function openSibolgaReport(trigger) {
  const dialog=document.createElement('dialog');
  dialog.className='qgis-report';
  dialog.setAttribute('aria-labelledby','qgis-report-title');
  dialog.innerHTML=`
    <header class="qgis-report-head">
      <div><p>KPw Bank Indonesia · Sumatera Utara</p><h2 id="qgis-report-title">Kajian medan dan banjir Sibolga</h2></div>
      <form method="dialog"><button aria-label="Tutup kajian Sibolga">Tutup <span aria-hidden="true">×</span></button></form>
    </header>
    <div class="qgis-report-body">
      <figure class="qgis-report-figure">
        <div class="qgis-map-visual">
          <img src="${sibolgaExport}" alt="Peta QGIS Sibolga. Titik KPw berada di sisi barat. Area kajian banjir terlihat di bagian tenggara peta.">
          <span class="qgis-callout qgis-callout-office" aria-hidden="true">KPw Sibolga</span>
          <span class="qgis-callout qgis-callout-flood" aria-hidden="true">Area risiko banjir</span>
        </div>
        <figcaption>Ekspor QGIS · Kota Sibolga <span class="qgis-report-links"><a href="${sibolgaPng}" target="_blank" rel="noopener">Buka ukuran penuh ↗</a><a href="${sibolgaPng}" download="Peta-QGIS-Sibolga.png">Unduh PNG</a></span></figcaption>
      </figure>
      <section class="qgis-report-analysis" aria-labelledby="qgis-readout">
        <h3 id="qgis-readout">Risiko banjir terkonsentrasi di sebagian wilayah</h3>
        <p>Area yang ditandai pada lapisan risiko banjir terlihat di bagian kanan bawah peta, di sisi tenggara. Cakupannya kecil dalam bingkai ini, sehingga prioritas peninjauan dapat difokuskan pada kantong tersebut dan akses yang bersinggungan dengannya.</p>
        <div class="qgis-report-facts">
          <section><span class="qgis-key relief"></span><h4>Dataran rendah</h4><p>Warna merah menunjukkan medan yang lebih rendah. Periksa jalur aliran dan kondisi drainase sebelum menyimpulkan potensi genangan di lokasi tertentu.</p></section>
          <section><span class="qgis-key terrain"></span><h4>Dataran tinggi</h4><p>Warna hijau hingga biru menunjukkan elevasi yang lebih tinggi. Perbedaan elevasi membantu membaca peralihan antara pesisir dan lereng.</p></section>
          <section><span class="qgis-key office"></span><h4>Titik KPw Sibolga</h4><p>Penanda menunjukkan lokasi kantor. Tinjau posisi kantor dan rute aksesnya terhadap area risiko yang terlihat di tenggara.</p></section>
        </div>
        <aside><strong>Untuk tindak lanjut</strong><p>Cocokkan area yang ditandai dengan legenda dan data InaRISK serta catatan genangan setempat. Ekspor ini belum memuat skala kelas atau tanggal kajian, sehingga tingkat risiko di titik kantor perlu dikonfirmasi dengan data sumber.</p>
        <a href="https://inarisk.bnpb.go.id/" target="_blank" rel="noopener noreferrer">Rujukan InaRISK BNPB ↗</a></aside>
      </section>
    </div>`;
  dialog.addEventListener('close',()=>{
    dialog.remove();
    if(trigger.isConnected)trigger.focus({preventScroll:true});
  });
  document.querySelector('#app').append(dialog);
  dialog.showModal();
}

export function mountSibolgaPreview(content) {
  const trigger=document.createElement('button');
  trigger.type='button';
  trigger.className='qgis-report-trigger';
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.innerHTML='<span>Kajian QGIS Sibolga</span><span aria-hidden="true">↗</span>';
  trigger.addEventListener('click',()=>openSibolgaReport(trigger));
  const target=content.querySelector('.popup-meta,.detail-hero');
  target.after(trigger);
}
