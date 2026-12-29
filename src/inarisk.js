import L from 'leaflet';
import './inarisk.css';
import {addBmkgWeather,bmkgSeverity} from './bmkg-weather.js';
import monevSnapshots from './monev-snapshots.json';
import {volcanoLevels} from './magma-volcano-map.js';
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CACHE_KEY='ruang-inarisk-last-good-v2',CACHE_AGE=24*60*60*1000;
const defaultFlood='inarisk/layer_bahaya_banjir/ImageServer';
const copernicus={
 service:'copernicus-rp50',
 kind:'Banjir sungai · Copernicus (50 tahun)',
 bounds:[[-11.703647824326,94.394970055279],[6.311337308301,141.502623554507]],
 attribution:'© European Union, Copernicus EMS / JRC · CC BY 4.0',
};
const floodClasses=[['#6ce5f7','Kurang dari 1 m'],['#1d9efa','1 hingga kurang dari 3 m'],['#3a64fa','3 hingga kurang dari 10 m'],['#8448f0','10 m atau lebih']];
export function tileBbox({x,y,z}){const world=40075016.68557849,span=world/2**z;return [x*span-world/2,world/2-(y+1)*span,(x+1)*span-world/2,world/2-y*span].join(',');}
export function mountInarisk({map,bounds,refreshIcons,onOpen,hideVolcano}){
 const frame=document.querySelector('.map-frame');let overlay=null,activeService=null,services=[],requestId=0,pending=null,controller=null,busy=false,cache={services:[],metadata:{}};
 try{const stored=JSON.parse(localStorage.getItem(CACHE_KEY)||'null');if(stored&&Date.now()-stored.savedAt<CACHE_AGE&&Array.isArray(stored.services)&&stored.metadata&&typeof stored.metadata==='object')cache=stored;}catch{}
 const remember=()=>{try{localStorage.setItem(CACHE_KEY,JSON.stringify({...cache,savedAt:Date.now()}));}catch{}};
 // Keep the flood classes visible above rain and slope, below office lines and markers.
 const floodPane=map.createPane('floodOverlay');
 floodPane.style.zIndex='490';
 floodPane.style.pointerEvents='none';
 const weatherPane=map.createPane('monevWeather');
 weatherPane.style.zIndex='507';
 weatherPane.style.pointerEvents='none';
 const button=document.createElement('button');button.id='inarisk-toggle';button.setAttribute('aria-label','Kajian banjir InaRISK');button.innerHTML='<img class="monev-preview" src="/monev-previews/inarisk-banjir.webp" width="40" height="34" alt=""><span>Kajian banjir InaRISK</span>';button.setAttribute('aria-expanded','false');button.setAttribute('aria-pressed','false');document.querySelector('#risk-layer-buttons').append(button);
 const copernicusButton=document.createElement('button');
 copernicusButton.id='jrc-flood-toggle';
 copernicusButton.type='button';
 copernicusButton.setAttribute('aria-pressed','false');
 copernicusButton.innerHTML='<img class="monev-preview" src="/monev-previews/copernicus.webp" width="40" height="34" alt=""><span>Banjir sungai · Copernicus</span>';
 document.querySelector('#risk-layer-buttons').append(copernicusButton);
 const riskButtons=document.querySelector('#risk-layer-buttons');
 const volcanoButton=riskButtons.querySelector('#volcano-map-toggle');
 function legendKeys(entries) {
  return '<div class="inarisk-legend-layer">'+entries.map(([color,label])=>
   `<span><i style="background:${color}" aria-hidden="true"></i>${escape(label)}</span>`).join('')+'</div>';
 }
 function addMenuLegend(control,loadLegend) {
  const row=document.createElement('div');
  row.className='monev-option risk-primary-row';
  control.before(row);
  const details=document.createElement('details');
  details.innerHTML='<summary>Legenda</summary><div class="risk-legend-content"></div>';
  row.append(control,details);
  const content=details.lastElementChild;
  details.ontoggle=async()=>{
   if(!details.open||content.dataset.loaded||content.getAttribute('aria-busy')==='true')return;
   content.setAttribute('aria-busy','true');
   content.textContent='Memuat legenda…';
   try {
    content.innerHTML=await loadLegend();
    content.dataset.loaded='true';
   }catch{
    content.textContent='Legenda belum tersedia. Tutup lalu buka kembali untuk mencoba lagi.';
   }finally{
    content.removeAttribute('aria-busy');
   }
  };
 }
 addMenuLegend(volcanoButton,()=>legendKeys(volcanoLevels.map(({color,label,roman})=>[color,label+' · Level '+roman]))+
  '<a href="https://magma.esdm.go.id/" target="_blank" rel="noopener noreferrer">MAGMA Indonesia ↗</a>');
 addMenuLegend(button,()=>floodHazardLegend()+
  '<p>Indeks bahaya banjir InaRISK BNPB, pada skala 0–1.</p>');
 addMenuLegend(copernicusButton,()=>legendKeys(floodClasses)+'<p>Model kedalaman genangan · periode ulang 50 tahun.</p>');
 const monevLayers = new Map();
 const panel=document.createElement('section');panel.className='inarisk-panel hidden';panel.setAttribute('aria-label','Kajian banjir');panel.innerHTML=`<div class="inarisk-head"><h2 id="inarisk-title">Kajian banjir</h2><button id="inarisk-close" aria-label="Tutup pengaturan banjir"><i data-lucide="x"></i></button></div><div data-inarisk-flood><label class="inarisk-check"><input type="checkbox" id="inarisk-visible">Tampilkan kajian banjir</label><div id="inarisk-status" role="status">Aktifkan kajian banjir untuk melihatnya di peta.</div><details id="inarisk-connection" class="hidden"><summary>Detail koneksi</summary><p id="inarisk-connection-error"></p><a href="/api/inarisk?mode=catalog" target="_blank" rel="noopener noreferrer">Periksa respons katalog ↗</a></details><div id="inarisk-controls"><label class="inarisk-service-label">Sumber dan jenis kajian<select id="inarisk-service"><option value="${defaultFlood}">Bahaya banjir · BNPB InaRISK</option><option value="${copernicus.service}">${copernicus.kind}</option></select></label><label class="inarisk-opacity-label">Opasitas warna<span id="inarisk-opacity-value">100%</span><input type="range" id="inarisk-opacity" min="0" max="100" value="100" aria-label="Opasitas lapisan banjir"></label><div id="inarisk-legend"></div><div id="inarisk-summary"></div><div id="inarisk-metadata"></div></div><button id="inarisk-retry">Perbarui lapisan</button><a href="https://inarisk.bnpb.go.id/" target="_blank" rel="noopener noreferrer" class="inarisk-source-link">Buka InaRISK BNPB <i data-lucide="arrow-up-right"></i></a><details id="inarisk-discharge"><summary>Prakiraan debit sungai · GloFAS</summary><p>Data model dalam m³/detik. Geser peta ke sungai yang ingin dicek, lalu baca nilai sel model terdekat.</p><button id="inarisk-discharge-read" type="button">Baca debit di tengah peta</button><div id="inarisk-discharge-result" role="status"></div></details><p><a href="https://inarisk.bnpb.go.id/dashboard-monev-bencana/" target="_blank" rel="noopener noreferrer">Dashboard dan simulasi resmi BNPB ↗</a></p></div>`;frame.append(panel);
 const status=panel.querySelector('#inarisk-status'),retry=panel.querySelector('#inarisk-retry'),select=panel.querySelector('#inarisk-service'),visible=panel.querySelector('#inarisk-visible'),opacity=panel.querySelector('#inarisk-opacity'),controls=panel.querySelector('#inarisk-controls');
 const connection=panel.querySelector('#inarisk-connection'),connectionError=panel.querySelector('#inarisk-connection-error');
 const setStatus=(text,error=false)=>{if(!error)connection.classList.add('hidden');status.textContent=text;status.classList.toggle('error',error);button.classList.toggle('source-error',error);};
 const setBusy=value=>{busy=value;retry.disabled=value;retry.textContent=value?'Memperbarui…':'Perbarui lapisan';panel.setAttribute('aria-busy',String(value));if(!services.length)renderMonev();};
 const validService=s=>s&&typeof s.name==='string'&&typeof s.service==='string'&&/^[\w /-]+\/(MapServer|ImageServer)$/.test(s.service)&&(/banjir|flood|layer_peta_kapasitas/i.test(s.service)||s.service.startsWith('monev/'))&&!s.service.includes('..');
 function cancelPending(){if(pending){clearTimeout(pending.timer);pending.layer.remove();pending.layer.off();pending=null;}}
 function begin(){requestId++;controller?.abort();controller=new AbortController();cancelPending();setBusy(true);return requestId;}
 function finish(token){if(token===requestId)setBusy(false);}
 function failure(token,message,error){
  if(token!==requestId)return;
  cancelPending();
  if(visible.checked&&!overlay&&select.value===defaultFlood){
   stageCopernicus(token,'Kajian BNPB belum dapat dimuat. Peta menampilkan model banjir sungai Copernicus.');
   return;
  }
  if(activeService)select.value=activeService.service;setStatus(overlay?'Pembaruan gagal. Lapisan sebelumnya tetap tersedia.':message,true);connection.classList.remove('hidden');connectionError.textContent=error?.message||message;finish(token);}
 const setActive=value=>{
  const isCopernicus=activeService===copernicus;
  for(const [control,selected] of [[button,!isCopernicus],[copernicusButton,isCopernicus]]){
   control.classList.toggle('active',value&&selected);
   control.setAttribute('aria-pressed',String(value&&selected));
  }
 };
 function toggleFlood(useCopernicus){
  const currentIsCopernicus=select.value===copernicus.service;
  const show=!(visible.checked&&currentIsCopernicus===useCopernicus);
  if(show){
   if(useCopernicus)select.value=copernicus.service;
   else if(currentIsCopernicus)select.value=defaultFlood;
   onOpen?.('inarisk');
  }
  visible.checked=show;
  visible.onchange({target:visible});
 }
 button.onclick=()=>toggleFlood(false);
 copernicusButton.onclick=()=>toggleFlood(true);
 function closeFloodPanel(){
  panel.classList.add('hidden');
  button.setAttribute('aria-expanded','false');
 }
 panel.querySelector('#inarisk-close').onclick=closeFloodPanel;
 async function api(mode,service,refresh=false){
  const query=new URLSearchParams({mode,...(service?{service}:{}),...(refresh?{refresh:'1'}:{})});
  const step=mode==='catalog'?'Katalog layanan InaRISK':'Metadata dan legenda InaRISK';
  let response;try{response=await fetch('/api/inarisk?'+query,{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(25000)]),cache:refresh?'no-store':'default'});}catch(error){throw Error(step+': '+(error.name==='TimeoutError'?'waktu tunggu habis.':error.name==='AbortError'?'permintaan dibatalkan.':'API website tidak dapat dijangkau.'));}
  let body;try{body=await response.json();}catch{throw Error(step+' (HTTP '+response.status+'): API website tidak mengembalikan JSON. Periksa deployment fungsi /api/inarisk.');}
  if(!response.ok||body.error)throw Error(step+' (HTTP '+response.status+'): '+(body.error||'Sumber belum tersedia.'));
  return body;
 }
 const number = new Intl.NumberFormat('id-ID', {maximumFractionDigits:1});
 const readDischarge = panel.querySelector('#inarisk-discharge-read');
 const dischargeResult = panel.querySelector('#inarisk-discharge-result');
 readDischarge.onclick = async () => {
  const {lat,lng} = map.getCenter();
  readDischarge.disabled = true;
  dischargeResult.textContent = 'Memuat prakiraan debit…';
  try {
   const query = new URLSearchParams({mode:'discharge',lat:lat.toFixed(3),lng:lng.toFixed(3)});
   const response = await fetch('/api/inarisk?'+query,{signal:AbortSignal.timeout(15000)});
   const result = await response.json();
   if (!response.ok) throw Error(result.error || 'Sumber debit belum tersedia.');
   if (!result.days.length) {
    dischargeResult.textContent = 'Model tidak mengembalikan nilai debit di sekitar titik ini.';
    return;
   }
   dischargeResult.innerHTML = `<p>Sel model ${escape(result.latitude)}, ${escape(result.longitude)} · waktu UTC</p><ul>`+
    result.days.map(day => `<li>${escape(day.date)} · ${number.format(day.value)} m³/detik${day.max === null ? '' : ` · maks. model ${number.format(day.max)}`}</li>`).join('')+
    '</ul><p>Sumber GloFAS melalui Open-Meteo</p>';
  } catch (error) {
   dischargeResult.textContent = error.message || 'Prakiraan debit gagal dimuat.';
  } finally { readDischarge.disabled = false; }
 };
 const currency = new Intl.NumberFormat('id-ID', {style:'currency',currency:'IDR',maximumFractionDigits:0});
 const classLabels = {tinggi:'Tinggi',sedang:'Sedang',rendah:'Rendah'};
 const classColors = {tinggi:'#d7191c',sedang:'#ffff00',rendah:'#1a9641'};
 const studyNotes = {
  bahaya:'Indeks bahaya banjir dari kajian BNPB. Warna menunjukkan kelas bahaya dalam kajian BNPB.',
  risiko:'Kelas risiko menggambarkan potensi dampak banjir berdasarkan kajian BNPB.',
  kerentanan:'Kelas kerentanan menggambarkan seberapa rentan wilayah terhadap dampak banjir.',
  kapasitas:'Kelas kapasitas menggambarkan kemampuan daerah menghadapi bencana. Hijau menunjukkan kapasitas tinggi.'
 };
 function drawSummary(result) {
  const {study,summary} = result;
  const target = panel.querySelector('#inarisk-summary');
  if (!studyNotes[study]) {target.innerHTML = '';return;}
  if (!summary) {target.innerHTML = '<p>Ringkasan nasional InaRISK belum tersedia.</p>';return;}
  const capacity = study === 'kapasitas';
  const total = summary.classes.reduce((sum,row)=>sum+row.value,0);
  const hasLoss = summary.classes.every(row=>Number.isFinite(row.loss));
  const loss = summary.classes.reduce((sum,row)=>sum+(row.loss ?? 0),0);
  target.innerHTML = `<h3>Ringkasan nasional</h3>
   <p><strong>${number.format(summary.count)}</strong> ${capacity?'kabupaten/kota':'kecamatan terpapar'}</p>
   <table aria-label="Distribusi kelas nasional"><tbody>${summary.classes.map(row=>`<tr>
    <th scope="row">${classLabels[row.key]}</th>
    <td>${number.format(row.value)}${capacity?'':' ha'}</td>
    <td>${total?number.format(100*row.value/total)+'%':'–'}</td>
   </tr>`).join('')}</tbody></table>
   ${hasLoss?`<p>Estimasi kerugian fisik dan ekonomi <strong>${currency.format(loss)}</strong></p>`:''}
   <p>Cakupan Indonesia · <a href="${escape(summary.sourceUrl)}" target="_blank" rel="noopener noreferrer">Data ringkasan BNPB ↗</a></p>`;
 }
 function floodHazardLegend() {
  return '<img class="inarisk-source-legend flood-hazard-legend" src="/monev-data/bahaya_banjir-legend.png" alt="Indeks bahaya banjir dari 0 (hijau) hingga 1 (merah)">';
 }
 function sourceLegend(service,result){
  if (/^https:\/\/inarisk1\.bnpb\.go\.id\/geoserver\/(?:raster|basemap)\/wms\?/.test(result.legendUrl||'')) {
   return `<img class="inarisk-source-legend" src="${escape(result.legendUrl)}" alt="Legenda ${escape(service.kind)}">`;
  }
  const legend=(result.legend?.layers||[]).filter(layer=>layer.legend?.length);
  if(!legend.length&&service.service===defaultFlood)return floodHazardLegend();
  return legend.length?legend.map(layer=>`<div class="inarisk-legend-layer">${legend.length>1&&layer.layerName?`<strong>${escape(layer.layerName)}</strong>`:''}${(layer.legend||[]).map(item=>`<span>${item.imageData&&/^image\/(png|jpeg|gif)$/.test(item.contentType||'image/png')?`<img alt="" src="data:${item.contentType||'image/png'};base64,${escape(item.imageData)}">`:''}${escape(item.label||'Tanpa label')}</span>`).join('')}</div>`).join(''):'<p class="legend-missing">Legenda sumber belum tersedia.</p>';
 }
 function drawMetadata(service,result){
  panel.querySelector('#inarisk-legend').innerHTML=sourceLegend(service,result);
  if (studyNotes[result.study]) {
   const keys = Object.keys(classLabels);
   const colors = result.study === 'kapasitas' ? Object.values(classColors).reverse() : Object.values(classColors);
   panel.querySelector('#inarisk-legend').innerHTML = `<h3>Kelas ${escape(result.study)}</h3><div class="inarisk-legend-layer">${keys.map((key,index)=>`<span><i style="background:${colors[index]}" aria-hidden="true"></i>${classLabels[key]}</span>`).join('')}</div><p>${escape(studyNotes[result.study])}</p>`;
  }
  drawSummary(result);
  const m=result.metadata;panel.querySelector('#inarisk-metadata').innerHTML=`<strong>${escape(service.kind)}</strong><p>${escape(m.name)}</p>${m.copyrightText?`<p>${escape(m.copyrightText)}</p>`:''}<p>Tahun/periode: ${m.timeInfo?.timeExtent?escape(m.timeInfo.timeExtent.map(t=>new Date(t).getUTCFullYear()).join('–')):'belum tercantum'}</p><a href="${escape(m.sourceUrl||service.sourceUrl)}" target="_blank" rel="noopener noreferrer">Metadata layanan ↗</a>`;refreshIcons();}
 function createRaster(service,{opacity,zIndex=1,refresh=false}) {
  const revision=refresh?String(Date.now()):null;
  const Raster=L.TileLayer.extend({getTileUrl(coords){return '/api/inarisk?'+new URLSearchParams({mode:'image',service:service.service,bbox:tileBbox(coords),...(revision?{refresh:revision}:{})});}});
  return new Raster('',{pane:'floodOverlay',opacity,zIndex,bounds,noWrap:true,keepBuffer:2,
   updateWhenIdle:true,updateWhenZooming:false,maxZoom:19,attribution:escape(service.credit||'BNPB InaRISK')});
 }

 const catalog=document.createElement('div');
 catalog.className='risk-catalog';
 catalog.innerHTML='<div id="monev-options"></div><button type="button" id="monev-retry" class="hidden">Muat ulang lapisan</button>';
 const riskMenu=document.querySelector('.risk-sheet');
 riskMenu.append(catalog);
 riskMenu.insertAdjacentHTML('afterbegin','<div class="risk-sheet-head"><button type="button" id="risk-clear">Matikan semua lapisan</button><span class="risk-clear-status" role="status"></span></div>');
 const clearButton=riskMenu.querySelector('#risk-clear');
 clearButton.onclick=()=>{
  hideVolcano();
  if(visible.checked){
   visible.checked=false;
   visible.dispatchEvent(new Event('change'));
  }
  const activeLayers=[...monevLayers.values()];
  monevLayers.clear();
  for(const state of activeLayers){
   state.dispose?.();
   state.update();
  }
  closeFloodPanel();
  riskMenu.querySelector('.risk-clear-status').textContent='Semua lapisan risiko dinonaktifkan.';
 };
 const monevOptions=catalog.querySelector('#monev-options');
 const archiveDate=new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
  .format(new Date(monevSnapshots.retrievedOn+'T00:00:00Z'));
 const monevRetry = catalog.querySelector('#monev-retry');
 monevRetry.onclick=()=>load(true,true);
 function activateMonev(service,entry) {
  const previous=monevLayers.get(service.service);
  previous?.dispose?.();
  const state={update:entry,hasImage:false,failed:false,message:'Memuat lapisan…'};
  monevLayers.set(service.service,state);
  const update=change=>{
   if(monevLayers.get(service.service)!==state)return;
   Object.assign(state,change);
   if(state.failed)state.dispose?.();
   state.update();
  };
  if(service.name==='nowcasting'){
   state.dispose=addBmkgWeather({map,update});
  }else if(Object.hasOwn(monevSnapshots.layers,service.name)){
   const archive=monevSnapshots.layers[service.name];
   const lines=['das','administrasi','sesar'].includes(service.name);
   const image=L.imageOverlay('/monev-data/'+service.name+'.webp',monevSnapshots.bounds,{
    pane:'floodOverlay',className:'monev-archive',opacity:lines ? .82 : .56,zIndex:lines?20:10,
    attribution:escape(archive.credit),alt:service.kind,
   });
   state.dispose=()=>{image.off();image.remove();};
   image.once('load',()=>update({hasImage:true,message:''}));
   image.once('error',()=>update({failed:true,message:'Arsip peta belum dapat dimuat.'}));
   image.addTo(map);
  }else{
   const layer=createRaster(service,{opacity:.65,zIndex:10});
   state.dispose=()=>{layer.off();layer.remove();};
   let images=0,errors=0;
   layer.on('loading',()=>{images=0;errors=0;update({message:'Memuat lapisan…'});});
   layer.on('tileload',()=>images++);
   layer.on('tileerror',()=>errors++);
   layer.on('load',()=>update({hasImage:images>0,failed:!images&&errors>0,
    message:images?(errors?'Sebagian cakupan tersedia.':''):'Gambar sumber belum tersedia.'}));
   layer.addTo(map);
  }
  state.update();
 }

 function renderMonev() {
  const primary=['nowcasting','das'];
  const rank=service=>primary.includes(service.name)?primary.indexOf(service.name):primary.length;
  const list=services.filter(service=>service.group).sort((a,b)=>rank(a)-rank(b));
  monevOptions.replaceChildren();
  monevRetry.classList.toggle('hidden',busy||list.length>0);
  if (!list.length) {
   monevOptions.textContent = busy?'Memuat daftar lapisan…':'Daftar lapisan belum dapat dimuat.';
   return;
  }
  for (const service of list) {
   const row = document.createElement('div');
   row.className = 'monev-option';
   const label = document.createElement('label');
   const checkbox = document.createElement('input');
   checkbox.type = 'checkbox';
   const feedback = document.createElement('small');
   feedback.setAttribute('role','status');
   const preview = document.createElement('img');
   preview.className = 'monev-preview';
   preview.alt = '';
   preview.width = 54;
   preview.height = 54;
   preview.loading = 'lazy';
   preview.decoding = 'async';
   const hasPreview=service.name==='nowcasting'||Object.hasOwn(monevSnapshots.layers,service.name);
   preview.addEventListener('error',()=>{preview.src='/monev-previews/peta.svg';},{once:true});
   preview.src=hasPreview?'/monev-previews/'+service.name+'.webp?v=2':'/monev-previews/peta.svg';
   const name = document.createElement('span');
   name.className = 'monev-name';
   name.textContent = service.kind;
   label.append(preview,name,checkbox);
   const details = document.createElement('details');
   const summary = document.createElement('summary');
   summary.textContent = 'Legenda';
   const content = document.createElement('div');
   details.append(summary,content);
   details.ontoggle = async () => {
    if (!details.open || content.dataset.loaded || content.getAttribute('aria-busy')==='true') return;
    content.setAttribute('aria-busy','true');
    content.textContent = 'Memuat legenda…';
    try {
     const archive=Object.hasOwn(monevSnapshots.layers,service.name)?monevSnapshots.layers[service.name]:null;
     if(service.name==='nowcasting'){
      content.innerHTML=`<div class="inarisk-legend-layer">${Object.values(bmkgSeverity).map(({color,label})=>
       `<span><i style="background:${color}" aria-hidden="true"></i>${label}</span>`).join('')}</div>
       <p><a href="https://www.bmkg.go.id/alerts/nowcast/id" target="_blank" rel="noopener">Umpan peringatan resmi BMKG</a></p>`;
     }else if(archive?.legend==='png'){
      content.innerHTML=`<img class="inarisk-source-legend" src="/monev-data/${service.name}-legend.png" alt="Legenda ${escape(service.kind)}">`;
     }else{
      const path=archive?.legend==='json'?'/monev-data/'+service.name+'-legend.json'
       :'/api/inarisk?'+new URLSearchParams({mode:'metadata',service:service.service});
      const response=await fetch(path,{signal:AbortSignal.timeout(12000)});
      if(!response.ok)throw Error();
      const result=await response.json();
      content.innerHTML=sourceLegend(service,archive?.legend==='json'?{legend:result}:result);
     }
     if(archive){
      const note=document.createElement('p');
      note.textContent=archive.credit+' · Arsip '+archiveDate+(archive.landClipped?' · Cakupan daratan Indonesia':'');
      content.append(note);
     }
     content.dataset.loaded='true';
    } catch { content.textContent = 'Legenda sumber belum tersedia.'; }
    finally { content.removeAttribute('aria-busy'); }
   };
   const retry=document.createElement('button');
   retry.type='button';
   retry.className='monev-layer-retry';
   retry.textContent='Muat ulang';
   retry.setAttribute('aria-label','Muat ulang '+service.kind);
   retry.onclick=()=>activateMonev(service,update);
   row.append(label,feedback,retry,details);
   monevOptions.append(row);
   const update=()=>{
    const state=monevLayers.get(service.service);
    const message=state?.message||'';
    if(feedback.textContent!==message)feedback.textContent=message;
    checkbox.checked=Boolean(state&&!state.failed);
    retry.hidden=!state?.failed;
   };
   const current=monevLayers.get(service.service);
   if(current)current.update=update;
   update();
   checkbox.onchange=()=>{
    if(checkbox.checked){
     activateMonev(service,update);
    }else{
     const state=monevLayers.get(service.service);
     monevLayers.delete(service.service);
     state?.dispose?.();
     update();
    }
   };
  }
 }
 riskMenu.addEventListener('click',event=>{
  if(event.target.closest('#risk-layer-buttons button, .risk-catalog input, .risk-catalog button'))
   riskMenu.querySelector('.risk-clear-status').textContent='';
 });
 riskMenu.parentElement.addEventListener('toggle',()=>{
  if(riskMenu.parentElement.open&&!services.length&&!busy)load(false,true);
 });

 function stageCopernicus(token,notice=''){
  if(token!==requestId)return;
  select.value=copernicus.service;
  setStatus('Memuat model banjir sungai Copernicus…');
  const candidate=L.imageOverlay('/risk/jrc-flood-rp50.png',copernicus.bounds,{
   pane:'floodOverlay',opacity:0,interactive:false,attribution:copernicus.attribution,
   className:'copernicus-flood-raster',alt:'Model kedalaman genangan banjir sungai periode ulang 50 tahun',
  });
  const fail=()=>failure(token,'Peta banjir sungai Copernicus belum dapat dimuat.');
  candidate.once('error',fail);
  candidate.once('load',()=>{
   if(token!==requestId)return;
   clearTimeout(pending?.timer);pending=null;
   overlay?.remove();overlay?.off();overlay=candidate;activeService=copernicus;
   candidate.setOpacity(Number(opacity.value)/100);
   setActive(visible.checked);
   panel.querySelector('#inarisk-legend').innerHTML=`<h3>Kedalaman genangan model</h3><div class="inarisk-legend-layer">${floodClasses.map(([color,label])=>`<span><i style="background:${color}" aria-hidden="true"></i>${label}</span>`).join('')}</div>
    <p>Periode ulang 50 tahun setara dengan peluang tahunan sekitar 2% dalam model. Peta ini menggambarkan skenario banjir sungai.</p>`;
   panel.querySelector('#inarisk-summary').replaceChildren();
   panel.querySelector('#inarisk-metadata').innerHTML=`<strong>Copernicus EMS / JRC · Global river flood hazard maps v2.1.2</strong>
    <p>Kelas kedalaman maksimum dalam setiap sel tampilan 1 km, diolah dari data sumber sekitar 90 m untuk Indonesia dan sekitarnya.</p>
    <p><a href="https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/CEMS-GLOFAS/flood_hazard/" target="_blank" rel="noopener noreferrer">Data sumber</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></p>`;
   setStatus(notice||copernicus.kind);
   finish(token);
  });
  pending={layer:candidate,timer:setTimeout(fail,12000)};
  candidate.addTo(map);
 }
 function stage(service,result,token,stale,refresh){if(token!==requestId)return;
  // Request the candidate at zero opacity; keep the current raster until its replacement succeeds.
  const candidate=createRaster(service,{opacity:0,refresh});let errors=0,images=0,committed=false;
  const commit=()=>{if(token!==requestId)return;clearTimeout(pending?.timer);pending=null;const previous=overlay;overlay=candidate;activeService=service;committed=true;candidate.setOpacity(Number(opacity.value)/100);if(!visible.checked)candidate.remove();setActive(visible.checked&&images>0);previous?.remove();previous?.off();select.value=service.service;drawMetadata(service,result);cache.services=services;cache.metadata[service.service]={...result,cachedAt:Date.now()};remember();setStatus(!visible.checked?'Layer disembunyikan.':stale?'Layer tampil menggunakan sumber tersimpan; pembaruan sumber belum berhasil.':service.kind+' · '+(service.credit||'BNPB InaRISK'),stale);finish(token);};
  candidate.on('loading',()=>{errors=0;images=0;});candidate.on('tileload',()=>{images++;if(committed&&overlay===candidate&&visible.checked)setActive(true);});candidate.on('tileerror',()=>{errors++;});candidate.on('load',()=>{if(committed){if(overlay===candidate&&!busy&&errors)setStatus('Sebagian gambar sumber belum termuat. Layer yang tersedia tetap ditampilkan.',true);return;}queueMicrotask(()=>{if(token!==requestId)return;if(!images||(errors&&activeService?.service===service.service))failure(token,'Gambar InaRISK belum dapat dimuat. Coba lagi.');else{commit();if(errors)setStatus(service.kind+' · Sebagian gambar sumber belum termuat.',true);}});});
  pending={layer:candidate,timer:setTimeout(()=>failure(token,'Sumber belum merespons. Coba lagi.'),22000)};
  if(visible.checked){candidate.addTo(map);setStatus(overlay?'Memperbarui layer… tampilan sebelumnya tetap tersedia.':'Memuat gambar banjir dari sumber…');}else{commit();}
 }
 async function choose(service,token,refresh=false,stale=false){if(service===copernicus){stageCopernicus(token);return;}if(!service){failure(token,'Kajian banjir belum tersedia.');return;}setStatus(overlay?'Memperbarui sumber… lapisan sebelumnya tetap tersedia.':'Membaca sumber dan legenda…');try{let result;try{result=await api('metadata',service.service,refresh);stale=stale||!!result.stale;}catch(error){if(token!==requestId)return;const stored=cache.metadata[service.service];if(!overlay&&stored&&Date.now()-stored.cachedAt<CACHE_AGE){result=stored;stale=true;}else throw error;}if(token!==requestId)return;if(!result.metadata)throw Error('Metadata belum tersedia.');stage(service,result,token,stale,refresh);}catch(error){failure(token,'InaRISK belum terhubung. Buka detail koneksi untuk melihat penyebabnya.',error);}}
 async function load(refresh=false,catalogOnly=false){const token=begin(),previous=select.value||activeService?.service;setStatus(overlay?'Memperbarui sumber… lapisan sebelumnya tetap tersedia.':'Menghubungkan layanan InaRISK…');try{let result,stale=false;try{result=await api('catalog',null,refresh);}catch(error){if(token!==requestId)return;if(overlay)throw error;if(cache.services?.some(validService)){result={services:cache.services};stale=true;}else throw error;}if(token!==requestId)return;
   const available=(result.services||[]).filter(validService);if(!available.length)throw Error('Katalog belum memuat layanan banjir.');stale=stale||!!result.stale;available.sort((a,b)=>{const rank=s=>s.kind==='Bahaya banjir'?0:s.kind==='Risiko banjir'?1:2;return rank(a)-rank(b);});if(activeService&&activeService!==copernicus&&!available.some(s=>s.service===activeService.service))available.push(activeService);services=[...available,copernicus];
   renderMonev();
   select.innerHTML=services.filter(s=>!s.group).map(s=>`<option value="${escape(s.service)}">${escape(s.kind)}</option>`).join('');
   const selected=services.find(s=>!s.group&&s.service===previous)||services.find(s=>!s.group);
   if(selected){select.value=selected.service;controls.classList.remove('hidden');}
   if(catalogOnly){
    if(!overlay)setStatus('Aktifkan kajian banjir untuk melihatnya di peta.');
    finish(token);renderMonev();return;
   }
   await choose(selected,token,refresh,stale);
  }catch(error){failure(token,'InaRISK belum terhubung. Buka detail koneksi untuk melihat penyebabnya.',error);}}
 select.onchange=()=>{
  if(!visible.checked)return;
  if(select.value===copernicus.service)stageCopernicus(begin());
  else if(!services.length)load();
  else choose(services.find(s=>s.service===select.value),begin());
 };
 retry.onclick=()=>{if(select.value===copernicus.service){visible.checked=true;stageCopernicus(begin());}
  else load(true);};
 visible.onchange=e=>{
  if(!e.target.checked){
   requestId++;controller?.abort();cancelPending();setBusy(false);overlay?.remove();setActive(false);setStatus('Lapisan banjir dinonaktifkan.');
  }else if(overlay&&activeService?.service===select.value){
   overlay.addTo(map);setActive(true);setStatus(activeService.kind);
  }else if(select.value===copernicus.service)stageCopernicus(begin());
  else if(!services.length)load();
  else choose(services.find(s=>s.service===select.value),begin());
 };
 opacity.oninput=e=>{panel.querySelector('#inarisk-opacity-value').textContent=e.target.value+'%';overlay?.setOpacity(Number(e.target.value)/100);};refreshIcons();

}
