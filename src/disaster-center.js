import L from 'leaflet';
import '@fontsource-variable/plus-jakarta-sans/wght.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import './disaster-center.css';
import {loadBmkgAlerts} from './bmkg-weather.js';

const bnpb = 'https://inarisk.bnpb.go.id/webgis-bi/';
const labels = {Extreme:'Ekstrem',Severe:'Berat',Moderate:'Sedang',Minor:'Ringan'};
const colors = {Extreme:'#ef4444',Severe:'#f97316',Moderate:'#facc15',Minor:'#22c55e'};
const time = new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'medium',timeStyle:'short'});
const wib = value => time.format(value)+' WIB';

function inPolygon([lat,lng], polygon) {
 let inside = false;
 for (let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
  const [y,x]=polygon[i], [py,px]=polygon[j];
  if ((y>lat)!==(py>lat) && lng<(px-x)*(lat-y)/(py-y)+x) inside=!inside;
 }
 return inside;
}
function node(tag,text) {
 const result=document.createElement(tag);
 result.textContent=text;
 return result;
}

export function mountDisasterCenter({map,offices,trigger}) {
 const dialog=document.createElement('dialog');
 dialog.className='disaster-center';
 dialog.id='disaster-center';
 dialog.setAttribute('aria-labelledby','disaster-title');
 dialog.innerHTML=`
  <header><h2 id="disaster-title">Pusat Pantauan Bencana</h2><button type="button" data-close aria-label="Tutup pusat pantauan">×</button></header>
  <nav aria-label="Modul pantauan">
    <button type="button" data-tab="alerts" aria-pressed="true">Peringatan BMKG</button>
    <button type="button" data-tab="simulation" aria-pressed="false">Simulasi Banjir</button>
    <button type="button" data-tab="activity" aria-pressed="false">Kegiatan PRB</button>
  </nav>
  <section data-view="alerts">
    <a href="#ringkasan" data-summary-link>Lihat ringkasan pantauan</a>
    <p data-status role="status">Memuat peringatan resmi BMKG…</p>
    <div class="disaster-actions">
      <label><input type="checkbox" data-active> Hanya aktif</label>
      <label><input type="checkbox" data-offices> Hanya wilayah yang mencakup titik kantor</label>
      <label>Tingkat <select data-severity><option value="">Semua tingkat</option><option value="Extreme">Ekstrem</option><option value="Severe">Berat</option><option value="Moderate">Sedang</option><option value="Minor">Ringan</option></select></label>
      <button type="button" data-refresh>Perbarui</button>
      <button type="button" data-clear>Tutup overlay BMKG</button>
    </div>
    <div data-results></div>
  </section>
  <section data-view="simulation" hidden>
    <h3>Simulasi banjir per DAS</h3>
    <p>Modul BNPB menyediakan skenario debit, tinggi muka air, hasil HEC-RAS 2D, dan potensi genangan dari hujan Himawari. Hasil mengikuti parameter dan cakupan model yang dipilih.</p>
    <a href="${bnpb}simulasi/index.html#banjir" target="_blank" rel="noopener noreferrer">Buka simulasi BNPB ↗</a>
  </section>
  <section data-view="activity" hidden>
    <h3>Pemantauan kegiatan pengurangan risiko bencana</h3>
    <p>Telusuri kegiatan, survei kesiapsiagaan dan kerentanan, serta laporan kerusakan menurut wilayah di modul BNPB.</p>
    <a href="${bnpb}simulasi/index.html#kegiatan" target="_blank" rel="noopener noreferrer">Buka kegiatan PRB BNPB ↗</a>
  </section>
  <footer><a href="${bnpb}" target="_blank" rel="noopener noreferrer">WebGIS BI BNPB ↗</a></footer>`;
 document.querySelector('#app').append(dialog);
 const summary=document.createElement('main');
 summary.id='monitoring-summary';
 summary.hidden=true;
 document.querySelector('.app-main').append(summary);
 const summaryStatus=node('p','Memuat ringkasan pantauan…');
 summaryStatus.setAttribute('role','status');
 summaryStatus.className='summary-load-status';
 const summaryRetry=node('button','Coba lagi');
 summaryRetry.type='button';
 summaryRetry.hidden=true;
 summaryStatus.append(summaryRetry);
 summary.append(summaryStatus);
 let dashboard, loadingSummary;

 function setSummaryVisible(visible) {
  summary.hidden=!visible;
  if (!visible||loadingSummary) return;
  summaryStatus.firstChild.textContent='Memuat ringkasan pantauan…';
  summaryRetry.hidden=true;
  loadingSummary=import('./webgis-summary.js').then(({mountWebgisSummary})=>{
   dashboard=mountWebgisSummary(summary,offices,refresh);
   summary.querySelector('[data-view-alerts]').onclick=()=>{
    severityFilter.value='';
    activeFilter.checked=false;
    officeFilter.checked=false;
    dialog.querySelector('[data-tab=alerts]').click();
    open();
   };
   updateStatus();
  }).catch(()=>{
   loadingSummary=null;
   summary.replaceChildren(summaryStatus);
   summaryStatus.firstChild.textContent='Ringkasan belum dapat dimuat. ';
   summaryRetry.hidden=false;
  });
 }
 summaryRetry.onclick=()=>setSummaryVisible(true);
 const notice=document.createElement('aside');
 notice.className='disaster-notice';
 notice.hidden=true;
 notice.innerHTML='<div class="disaster-notice-heading"><strong data-notice-level></strong><button type="button" data-dismiss aria-label="Tutup notifikasi">×</button></div><p role="status"></p><button type="button" data-open>Lihat peringatan</button>';
 document.querySelector('#app').append(notice);
 const status=dialog.querySelector('[data-status]');
 const results=dialog.querySelector('[data-results]');
 const officeFilter=dialog.querySelector('[data-offices]');
 const activeFilter=dialog.querySelector('[data-active]');
 const severityFilter=dialog.querySelector('[data-severity]');
 const count=trigger.querySelector('[data-count]');
 const layer=L.layerGroup().addTo(map);
 const pane=map.createPane('bmkgAlerts');
 pane.style.zIndex='505';
 pane.style.pointerEvents='none';
 let snapshot, selected, busy=false, failed=false, monitoring=false, lastAttempt=0;
 const seen=new Set();

 function open() {
  notice.hidden=true;
  if (dialog.open) return;
  dialog.showModal();
  renderResults();
  if (!snapshot||Date.now()-lastAttempt>=interval)refresh();
 }
 function updateStatus() {
  const now=Date.now();
  const active=(snapshot?.items||[]).filter(item=>item.start<=now&&now<item.end);
  dashboard?.setAlerts(snapshot?active:null,failed||snapshot?.incomplete);
  count.textContent=active.length||'';
  count.hidden=!active.length;
  trigger.setAttribute('aria-label',active.length?`Pusat pantauan, ${active.length} peringatan BMKG aktif`:'Pusat pantauan bencana');
  if (selected && !active.some(item=>item.id===selected)) {selected=null;layer.clearLayers();}
  if (snapshot) {
   status.textContent=`${active.length} aktif · ${snapshot.items.filter(item=>item.start>now).length} akan berlaku · diperiksa ${wib(new Date(snapshot.checkedAt))}`
    +(snapshot.incomplete?' · Sebagian dokumen belum termuat.':'')
    +(failed?' · Pembaruan gagal, menampilkan hasil pemeriksaan terakhir.':'');
  } else status.textContent=failed?'Sumber BMKG belum dapat dihubungi.':'Memuat peringatan resmi BMKG…';
  const fresh=active.filter(item=>item.rank>=3&&!seen.has(item.id));
  for (const item of fresh) seen.add(item.id);
  if (!dialog.open && fresh.length) {
   const highest=fresh.some(item=>item.level==='Extreme')?'Extreme':'Severe';
   notice.style.setProperty('--notice-accent',colors[highest]);
   notice.querySelector('[data-notice-level]').textContent='Peringatan aktif · '+labels[highest];
   notice.querySelector('p').textContent=`${fresh.length} peringatan BMKG sedang berlaku`;
   notice.hidden=false;
  }
  if (!active.some(item=>item.rank>=3)) notice.hidden=true;
 }
 function renderResults() {
  const now=Date.now();
  const current=(snapshot?.items||[]).filter(item=>now<item.end);
  const officeMatches=new Map(current.map(item=>[item.id,offices.filter(office=>Array.isArray(office.coords)&&item.polygons.some(polygon=>inPolygon(office.coords,polygon)))]));
  results.replaceChildren();
  for (const item of current) {
   const matches=officeMatches.get(item.id);
   if ((activeFilter.checked && item.start>now)||(officeFilter.checked && !matches.length)||(severityFilter.value&&item.level!==severityFilter.value)) continue;
   const card=node('article','');
   card.style.setProperty('--alert-color',colors[item.level]||'#a9bdcd');
   card.append(node('strong',(labels[item.level]||'Tingkat belum tersedia')+' · '+(item.start<=now?'Aktif':'Akan berlaku')),
    node('h3',item.title),node('p',[item.region,wib(item.start)+' – '+wib(item.end)].filter(Boolean).join(' · ')));
   if (matches.length) card.append(node('p','Titik kantor dalam area CAP · '+matches.map(office=>office.name).join(', ')));
   const details=node('details','');
   details.append(node('summary','Rincian BMKG'),node('p',item.description));
   if(item.instruction)details.append(node('p',item.instruction));
   const source=node('a','Dokumen resmi BMKG ↗');
   source.href=item.link;source.target='_blank';source.rel='noopener noreferrer';
   details.append(source);card.append(details);
   if(item.polygons.length && item.start<=now){
    const show=node('button','Tampilkan wilayah di peta');
    show.onclick=()=>{
     selected=item.id;
     layer.clearLayers();
     const shape=L.polygon(item.polygons.map(ring=>[ring]),{pane:'bmkgAlerts',color:colors[item.level]||'#e9eef2',fillOpacity:.20,weight:2,interactive:false}).addTo(layer);
     dialog.close();
     if(document.querySelector('#peta').classList.contains('hidden'))location.hash='peta';
     // Apply the bounds after any workspace switch has reset the map.
     requestAnimationFrame(()=>requestAnimationFrame(()=>map.fitBounds(shape.getBounds(),{padding:[45,45],maxZoom:11,animate:false})));
    };
    card.append(show);
   }
   results.append(card);
  }
  if(snapshot&&!results.childElementCount) results.append(node('p','Belum ada peringatan sesuai filter.'));
 }

 async function refresh() {
  if(busy)return;
  lastAttempt=Date.now();
  busy=true;
  const button=dialog.querySelector('[data-refresh]');
  button.disabled=true;
  try {
   snapshot=await loadBmkgAlerts();
   failed=false;
  } catch {failed=true;}
  finally {busy=false;button.disabled=false;updateStatus();if(dialog.open)renderResults();}
 }

 trigger.onclick=open;
 dialog.querySelector('[data-close]').onclick=()=>dialog.close();
 dialog.querySelector('[data-refresh]').onclick=refresh;
 dialog.querySelector('[data-clear]').onclick=()=>{selected=null;layer.clearLayers();};
 notice.querySelector('[data-open]').onclick=open;
 notice.querySelector('[data-dismiss]').onclick=()=>{notice.hidden=true;};
 officeFilter.onchange=renderResults;
 severityFilter.onchange=renderResults;
 activeFilter.onchange=renderResults;
 dialog.querySelector('[data-summary-link]').onclick=()=>dialog.close();
 for (const tab of dialog.querySelectorAll('[data-tab]')) tab.onclick=()=>{
  for (const button of dialog.querySelectorAll('[data-tab]')) button.setAttribute('aria-pressed',String(button===tab));
  for (const section of dialog.querySelectorAll('[data-view]')) section.hidden=section.dataset.view!==tab.dataset.tab;
 };
 const interval=120000;
 updateStatus();
 setInterval(()=>{
  if (!document.hidden&&(monitoring||dialog.open)) refresh();
 },interval);
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)return;
  updateStatus();
  if ((monitoring||dialog.open)&&Date.now()-lastAttempt>=interval)refresh();
 });
 return {
  setSummaryVisible,
  setMonitoring(active) {
   monitoring=active;
   if (active&&Date.now()-lastAttempt>=interval)refresh();
  },
 };
}
