import sibolgaExport from './qgis-exports/sibolga.webp?url';
import './qgis-preview.css';

const sibolgaPng = "/qgis/Peta-QGIS-Sibolga.png";
export const hasSibolgaExport = Boolean(sibolgaExport);

function mapPreview(full = false) {
  return `<span class="qgis-map" aria-hidden="true">
    <span class="qgis-frame">
      <img src="${sibolgaExport}" alt="">
      <span class="qgis-office">KPw Sibolga</span>
      <span class="qgis-flood">Area risiko banjir</span>
    </span>
    ${full ? '<span class="qgis-scale">Elevasi medan<span></span>Rendah <b>Tinggi</b></span>' : ''}
  </span>`;
}

function openSibolgaReport(trigger) {
  const dialog=document.createElement('dialog');
  dialog.className='qgis-report';
  dialog.setAttribute('aria-labelledby','qgis-report-title');
  dialog.innerHTML=`
    <header class="qgis-report-head">
      <div><small>KPw Sibolga · Sumatera Utara</small><h2 id="qgis-report-title">Medan dan risiko banjir di Sibolga</h2></div>
      <form method="dialog"><button aria-label="Tutup kajian Sibolga">×</button></form>
    </header>
    <div class="qgis-scroll">
      <div class="qgis-body">
        ${mapPreview(true)}
        <section>
          <small>Temuan utama</small>
          <h3>Area risiko banjir tampak di tenggara Sibolga</h3>
          <p>Area berwarna kuning berada di tenggara kota. Titik KPw Sibolga berada di sisi barat peta.</p>
          <h4>Periksa akses ke kantor</h4>
          <p>Cocokkan rute menuju KPw dengan area kuning dan catatan genangan setempat. Jika rute melintasinya, tinjau jalur alternatif.</p>
          <div class="qgis-note"><strong>Cara membaca peta</strong><br>Merah menunjukkan dataran rendah. Tingkat risiko banjir di kantor masih perlu dikonfirmasi melalui <a href="https://inarisk.bnpb.go.id/" target="_blank" rel="noopener noreferrer">InaRISK BNPB</a>.</div>
        </section>
      </div>
      <div class="qgis-links"><span>Sumber peta · Ekspor QGIS Kota Sibolga</span>
        <a href="${sibolgaPng}" target="_blank" rel="noopener">Perbesar peta</a>
        <a href="${sibolgaPng}" download="Peta-QGIS-Sibolga.png">↓　Unduh PNG</a>
      </div>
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
  trigger.innerHTML=`${mapPreview()}
    <span class="qgis-copy"><strong>Medan dan risiko banjir</strong>
      Peta menandai area risiko banjir di tenggara Sibolga. Apakah akses ke kantor melewati area tersebut?
      <span>Buka kajian Sibolga <b aria-hidden="true">→</b></span>
    </span>`;
  trigger.addEventListener('click',()=>openSibolgaReport(trigger));
  const target=content.querySelector('.office-pop-header,.detail-hero');
  target.after(trigger);
}
