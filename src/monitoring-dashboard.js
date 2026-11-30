import L from 'leaflet';
import {filterMonitoring,mapValues,maximum} from '../lib/monitoring-filters.js';
import recordedRaster from './office-raster-reference.json';
import './monitoring-dashboard.css';

const colors=['#22c55e','#facc15','#f97316','#ef4444','#718199'];
const classColors=['#718199','#22c55e','#facc15','#ef4444'];
const triggerColors=['#435778','#38bdf8','#facc15','#f97316','#ef4444'];
const number=new Intl.NumberFormat('id-ID',{maximumFractionDigits:1});
const time=new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'medium',timeStyle:'short'});
const initial={province:'',district:'',basis:'baseline',mode:'status',hazard:'',sampling:'kab'};
const modeTitles={status:'Status peringatan dini',potensi:'Kelas potensi bahaya',pemicu:'Tingkat pemicu cuaca',off:'Lokasi kantor BI'};
const seg=(label,key,opts)=>`<div class="md-control"><span>${label}</span><div role="group" aria-label="${label}" data-group="${key}">${opts.map(([val,title])=>`<button type="button" data-value="${val}" aria-pressed="${initial[key]===val}">${title}</button>`).join('')}</div></div>`;
function el(tag,text,cls) {
 const node=document.createElement(tag);
 if(text!=null) node.textContent=text;
 if(cls) node.className=cls;
 return node;
}
function options(select,label,items) {
 const fragment=document.createDocumentFragment();
 for (const [value,name] of [['',label],...items]) fragment.append(new Option(name,value));
 select.replaceChildren(fragment);
}
function bar(counts,shades,labels) {
 const total=counts.reduce((a,b)=>a+b,0);
 const track=el('div',null,'md-bar');
 track.setAttribute('role','img');
 track.setAttribute('aria-label',labels.map((label,i)=>label+' '+counts[i]).join(', '));
 counts.forEach((n,i)=>{
  if (!n) return;
  const part=el('span',n);
  part.style.background=shades[i];part.style.flexGrow=n;part.title=labels[i]+' · '+n;
  if(n/total<.045) part.textContent='';
  track.append(part);
 });
 return track;
}
function keyItem(text,color) {
 const item=el('span',null,'md-key');
 item.style.setProperty('--key',color); item.append(text);return item;
}
function dimension(rowLabel,track,detail) {
 const row=el('div',null,'md-chart-row');
 row.append(el('span',rowLabel),track,el('small',detail));return row;
}
const normalize=s=>String(s||'').toLocaleLowerCase('id-ID').replace(/^(kabupaten|kab\.|kota)\s+/,'').trim();

export function mountMonitoringDashboard(host,{onScope,onWeather,onAlerts}) {
 host.innerHTML=`
 <section class="md-controls" aria-label="Filter ringkasan pantauan">
  <label>Provinsi<select data-select="province"><option>Seluruh Indonesia</option></select></label>
  <label>Kabupaten / kota<select data-select="district" disabled><option>Semua kabupaten/kota</option></select></label>
  ${seg('Dasar kelas bahaya','basis',[['baseline','Baseline'],['proyeksi','Proyeksi']])}
  ${seg('Tampilan peta','mode',[['status','Status'],['potensi','Potensi'],['pemicu','Pemicu cuaca'],['off','Off']])}
  <label>Jenis bahaya<select data-select="hazard"><option>Semua (status tertinggi)</option></select></label>
  <div class="md-buttons"><button type="button" data-national>↺ Nasional</button><button type="button" data-weather>↻ Perbarui cuaca</button></div>
 </section>
 <p data-loading role="status">Memuat prakiraan per kabupaten/kota dari WebGIS BI…</p>
 <section class="md-map-panel md-panel">
  <header><div><span class="bi-eyebrow">Peta peringatan dini</span><h2 data-map-title></h2></div><span data-map-total></span></header>
  <div class="md-map" aria-label="Peta interaktif wilayah dan kantor BI"></div><div class="md-legend" data-map-legend></div>
 </section>
 <section class="md-panel md-info" aria-label="Infografis kantor BI">
  <header><div><span class="bi-eyebrow">Infografis · Kantor Bank Indonesia</span><h2 data-info-title>Kantor BI dan potensi risiko</h2></div>
   ${seg('Sumber kelas kantor','sampling',[['kab','Kelas kab/kota'],['raster','Titik kantor (raster)']])}</header>
  <p data-info-sub></p><div class="md-kpis"></div>
  <div class="md-charts"><section><h3>Status peringatan dini kantor hari ini</h3><div data-status-chart></div><h3>Kantor per jenis kantor</h3><div data-type-chart></div></section>
   <section><h3>Jumlah kantor per kelas bahaya</h3><div data-haz-chart></div><div data-haz-legend class="md-legend"></div></section></div>
  <details class="md-office-detail"><summary>Matriks risiko per kantor</summary><div class="md-table-scroll"><table data-offices></table></div></details>
 </section>
 <div class="md-lower">
 <section class="md-panel md-nowcast"><span class="bi-eyebrow">BMKG · Peringatan dini cuaca (nowcast)</span><h2>Peringatan aktif</h2>
  <p data-cap-status></p><div data-cap-list></div><button type="button" data-cap-open>Pusat peringatan BMKG</button></section>
 <section class="md-panel md-impact"><span class="bi-eyebrow">Cara membaca status</span><h2>Matriks prakiraan berbasis dampak</h2>
  <div class="md-table-scroll"><table data-impact></table></div><p>Kelas bahaya kabupaten/kota InaRISK dibaca pada baris. Kolom menunjukkan tingkat pemicu cuaca tiga hari. Pertemuan keduanya menentukan status tiap jenis bahaya.</p>
  <div data-status-guide></div></section></div>`;
 const find=s=>host.querySelector(s);
 const filters={...initial};
 let detail=null, report=null, raster={rows:{}},rasterState='idle', cap=null, capFailed=false, map, districts,markers, fitted='';
 const samples={...recordedRaster}, retry=new Map();
 try {Object.assign(samples,JSON.parse(localStorage.getItem('sekar.office-wcs.v1')||'{}'));}catch{}
 let weatherBusy=false, weatherFailed=false;
 const select=k=>find('[data-select="'+k+'"]');
 const scope=()=>filters.district?detail.districts.find(d=>d.id===filters.district)?.name:filters.province||'Indonesia';
 function renderControls() {
  for (const s of host.querySelectorAll('select')) s.disabled=!detail||(s.dataset.select==='district'&&!filters.province);
  for (const b of host.querySelectorAll('[data-group] button')) {
   b.disabled=!detail;
   b.setAttribute('aria-pressed',String(filters[b.parentElement.dataset.group]===b.dataset.value));
  }
  find('[data-national]').disabled=!detail;
  const loading=find('[data-loading]');
  loading.hidden=!!detail;
  if (!detail) loading.textContent=weatherFailed?'Rincian wilayah belum tersedia. Gunakan Perbarui cuaca untuk mencoba kembali.':'Memuat prakiraan per kabupaten/kota dari WebGIS BI…';
  for(const block of host.querySelectorAll('.md-map-panel,.md-info,.md-impact')) block.hidden=!detail;
 }
 function setDistrictOptions() {
  const items=detail.districts.filter(d=>d.province===filters.province)
   .sort((a,b)=>a.name.localeCompare(b.name,'id')).map(d=>[d.id,d.name]);
  options(select('district'),'Semua kabupaten/kota',items);
  select('district').value=filters.district;
 }
 function drawMap() {
  if (!detail||!map||!report) return;
  districts.clearLayers();markers.clearLayers();
  const {mode,basis,hazard}=filters;
  const labels=mode==='status'?detail.statuses.map(s=>s.name):mode==='potensi'?detail.classes:detail.triggers;
  const shades=mode==='status'?colors:mode==='potensi'?classColors:triggerColors;
  const bounds=L.latLngBounds([]);
  for(const d of report.areas) {
   if (!d.point) continue;
   bounds.extend(d.point);
   if(mode==='off') continue;
   const vs=mapValues(d,basis,mode,detail.matrix);
   const value=hazard===''?maximum(vs):vs[hazard];
   const label=labels[value]||'Belum ada data';
   const circle=L.circleMarker(d.point,{radius:filters.district?11:filters.province?7:4.5,color:'#102035',weight:1,fillColor:shades[value]||'#718199',fillOpacity:.9}).addTo(districts);
   circle.bindTooltip(el('span',d.name+' · '+label));
   circle.on('click',()=>{filters.province=d.province;filters.district=d.id;select('province').value=d.province;setDistrictOptions();render();loadRaster();});
  }
  for(const r of report.rows) {
   bounds.extend(r.point);
   const marker=L.marker(r.point,{title:r.name,icon:L.divIcon({className:'md-office-pin',html:'<b>BI</b>',iconSize:[21,21],iconAnchor:[10,10]})}).addTo(markers);
   marker.bindPopup(el('strong',r.name+' · '+(detail.statuses[r.level]?.name||'Status belum tersedia')));
  }
  const locationKey=filters.province+'|'+filters.district;
  if(locationKey!==fitted&&bounds.isValid()){
   fitted=locationKey;map.fitBounds(bounds,{padding:[20,18],maxZoom:filters.district?10:7,animate:false});
  }
  find('[data-map-title]').textContent=modeTitles[mode]+' · '+scope();
  find('[data-map-total]').textContent=report.areas.length+' kab/kota · '+report.rows.length+' kantor';
  const legend=find('[data-map-legend]');
  legend.replaceChildren();
  if(mode!=='off') labels.forEach((v,i)=>legend.append(keyItem(v,shades[i])));
  legend.append(keyItem('Kantor BI','#4184c3'));
 }
 function ensureMap() {
  if(!detail||host.offsetWidth===0||find('.md-map').offsetHeight===0) return;
  if(!map) {
   map=L.map(find('.md-map'),{preferCanvas:true,scrollWheelZoom:false,minZoom:3,maxZoom:16}).setView([-2.5,118],4);
   L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{attribution:'Imagery © Esri, Maxar, Earthstar Geographics',maxZoom:17}).addTo(map);
   districts=L.layerGroup().addTo(map);markers=L.layerGroup().addTo(map);
   map.invalidateSize();drawMap();
  } else map.invalidateSize({pan:false});
 }
 new ResizeObserver(ensureMap).observe(find('.md-map'));
 function drawMatrix() {
  const table=find('[data-impact]'),head=table.createTHead(),row=head.insertRow();
  for(const name of ['Bahaya / pemicu',...detail.triggers]) row.append(el('th',name));
  const body=table.createTBody();
  for(let i=detail.classes.length-1;i>=0;i--) {
   const tr=body.insertRow();tr.append(el('th',detail.classes[i]));
   for(const s of detail.matrix[i]) {const cell=tr.insertCell();cell.textContent=detail.statuses[s].name;cell.style.background=colors[s];}
  }
  const guide=find('[data-status-guide]');guide.replaceChildren();
  for(const [i,s] of [...detail.statuses.entries()].reverse()) {
   const box=el('div');box.style.setProperty('--level',colors[i]);box.append(el('b',s.name),el('span',s.description));guide.append(box);
  }
 }
 function drawInfo() {
  const {rows,statusCounts:counts,hazards,high,attention}=report;
  find('[data-info-title]').textContent='Kantor BI dan potensi risiko · '+scope();
  const isRaster=filters.sampling==='raster';
  const sub=isRaster?'Indeks raster di titik kantor dan sekitarnya (±150 m).':'Kelas bahaya InaRISK di kabupaten/kota tempat kantor berada.';
  const freshness=isRaster?(rasterState==='loading'?' Memuat raster…':rasterState==='error'?' Pembaruan raster belum tersedia.':''):'';
  const stamps=rows.filter(r=>raster.rows[r.id]).map(r=>Date.parse(samples[r.id].asOf)).filter(Number.isFinite);
  const coverage=isRaster?' '+report.complete+'/'+rows.length+' kantor memiliki seluruh kelas yang dipilih.'+
   (stamps.length?' Sampel InaRISK WCS sejak '+time.format(new Date(Math.min(...stamps)))+' WIB.':''):'';
  find('[data-info-sub]').textContent=rows.length+' kantor · '+sub+' Status memakai prakiraan wilayah tiga hari.'+freshness+coverage;
  const dominant=hazards.reduce((best,h)=>!best||h.counts[0]>best.counts[0]?h:best,null);
  const complete=report.complete===rows.length;
  const totalHigh=rows.reduce((n,r)=>n+r.high,0);
  const metrics=[
   ['Kantor BI',rows.length,'di '+scope(),'#3b82c4'],
   ['Kantor ≥ Waspada hari ini',rows.length&&!rows.some(r=>r.level!==null)?'—':attention.length,(counts[2]+counts[3])+' Siaga–Awas','#ef4444'],
   ['Kantor dengan bahaya tinggi',report.measured?high:'—',complete?'kelas tinggi pada bahaya terpilih':'hasil kelas yang sudah terbaca','#ff6656'],
   ['Rata-rata bahaya tinggi',rows.length&&complete?number.format(totalHigh/rows.length):'—','jenis bahaya per kantor','#facc15'],
   ['Bahaya dominan',dominant?.counts[0]?dominant.icon+' '+dominant.name:'—',dominant?.counts[0]?dominant.counts[0]+' kantor kelas tinggi':'belum ada kelas tinggi terukur','#818cf8']
  ];
  const kpis=find('.md-kpis');kpis.replaceChildren();
  for(const [label,value,desc,color] of metrics){const card=el('div');card.style.setProperty('--level',color);card.append(el('small',label),el('strong',value),el('span',desc));kpis.append(card);}
  const status=find('[data-status-chart]');status.replaceChildren();
  const order=[3,2,1,0,4], names=order.map(i=>detail.statuses[i]?.name||'Belum ada data');
  status.append(bar(order.map(i=>counts[i]),order.map(i=>colors[i]),names));
  const legend=el('div',null,'md-legend');order.forEach((i,j)=>legend.append(keyItem(names[j]+' '+counts[i],colors[i])));status.append(legend);
  const types=find('[data-type-chart]');types.replaceChildren();
  const officeTypes=[...new Set(detail.offices.map(o=>o.type))].sort((a,b)=>b.localeCompare(a,'id'));
  for(const type of officeTypes) {
   const group=rows.filter(r=>r.type===type);if(!group.length) continue;
   const n=group.filter(r=>r.level>=1).length;
   types.append(dimension(type.replace('Kantor Perwakilan','KPw'),bar([n,group.length-n],['#facc15','#536982'],['≥ Waspada','Kantor lainnya']),group.length+' kantor · '+(report.measured?group.filter(r=>r.hasHigh).length:'—')+' tinggi'));
  }
  const target=find('[data-haz-chart]');target.replaceChildren();
  const classNames=['Tinggi','Sedang','Rendah','Tidak terpetakan','Belum ada data'], shades=['#ef4444','#facc15','#22c55e','#34465b','#758399'];
  for(const h of hazards) target.append(dimension(h.icon+' '+h.name,bar(h.counts,shades,classNames),h.alerts+' ≥W'));
  find('[data-haz-legend]').replaceChildren(...classNames.map((label,i)=>keyItem(label,shades[i])),el('small','≥W = kantor berstatus Waspada, Siaga, atau Awas untuk bahaya tersebut.'));
  const table=find('[data-offices]');table.replaceChildren();
  const head=table.createTHead().insertRow();
  for(const label of ['Kantor BI','Kabupaten/kota','Status',...hazards.map(h=>h.short)]) head.append(el('th',label));
  const body=table.createTBody();
  for(const r of rows){const tr=body.insertRow();tr.append(el('th',r.name),el('td',r.area?.name||'—'),el('td',detail.statuses[r.level]?.name||'—'));for(const h of hazards){const v=r.classes[h.index],td=el('td',detail.classes[v]||'—');td.style.color=classColors[v]||'#9aaabd';tr.append(td);}}
  if(!rows.length)types.append(el('p','Tidak ada kantor BI di wilayah terpilih.'));
 }
 function drawCap() {
  const list=find('[data-cap-list]');list.replaceChildren();
  // CAP is a weather bulletin. Rank bulletins mentioning the selected area first, as WebGIS does.
  const words=[filters.district&&scope(),filters.province].filter(Boolean).map(normalize);
  const match=item=>words.reduce((s,w,i)=>s+(normalize([item.title,item.region,item.description].join(' ')).includes(w)?words.length-i:0),0);
  const items=(cap||[]).filter(a=>a.start<=Date.now()&&Date.now()<a.end).sort((a,b)=>match(b)-match(a)||b.start-a.start);
  find('[data-cap-status]').textContent=cap===null?(capFailed?'Sumber BMKG belum tersedia.':'Memuat dokumen BMKG…'):
   items.length+' peringatan nasional'+(words.length?' · wilayah terpilih didahulukan':'')+(capFailed?' · pembaruan belum lengkap':'');
  for (const a of items) {
   const card=el('article');const until=time.format(new Date(a.end));
   card.append(el('h3',a.title),el('p',a.description||a.region),el('small','Berlaku sampai '+until+' WIB · '));
   const link=el('a','Dokumen CAP ↗');link.href=a.link;link.target='_blank';link.rel='noopener noreferrer';card.append(link);
   list.append(card);
  }
  if(cap!==null&&!items.length) list.append(el('p','Belum ada peringatan aktif dalam dokumen yang termuat.'));
 }
 function render() {
  renderControls();drawCap();if(!detail)return;
  raster.rows={};
  if(filters.sampling==='raster') for(const o of detail.offices) {
   const sample=samples[o.id];
   if(sample?.point?.[0]===o.point[0] && sample.point[1]===o.point[1] && sample.classes?.length===detail.hazards.length)
    raster.rows[o.id]=sample.classes;
  }
  report=filterMonitoring(detail,filters,raster);onScope(report,filters,scope());drawInfo();
  if(map)drawMap();else ensureMap();
 }
 async function loadRaster() {
  if(rasterState==='loading'||filters.sampling!=='raster'||!report) return;
  const due=report.rows.filter(o=>{
   if((retry.get(o.id)||0)>Date.now()) return false;
   const complete=raster.rows[o.id]?.every(Number.isInteger);
   return !raster.rows[o.id]||Date.now()-Date.parse(samples[o.id].asOf)>(complete?86400_000:300_000);
  });
  if(!due.length)return;
  rasterState='loading';render();
  let index=0,failed=false;
  async function worker(){
   while(index<due.length && filters.sampling==='raster') {
    const o=due[index++];
    try {
     const res=await fetch('/api/office-raster?id='+encodeURIComponent(o.id),{signal:AbortSignal.timeout(30_000)});
     if(!res.ok)throw Error();
     const record=await res.json();
     if(record.id!==o.id||record.point[0]!==o.point[0]||record.point[1]!==o.point[1]||record.classes.length!==detail.hazards.length)throw Error();
     if(record.classes.includes(null)&&samples[o.id]?.classes.every(Number.isInteger))throw Error();
     samples[o.id]=record;
    } catch {failed=true;retry.set(o.id,Date.now()+300_000);}
   }
  }
  await Promise.all([worker(),worker(),worker()]);
  try {localStorage.setItem('sekar.office-wcs.v1',JSON.stringify(samples));}catch{}
  rasterState=failed?'error':'ready';render();loadRaster();
 }
 for(const s of host.querySelectorAll('select'))s.onchange=()=>{
  filters[s.dataset.select]=s.value;
  if(s.dataset.select==='province'){filters.district='';setDistrictOptions();}
  render();loadRaster();
 };
 for (const group of host.querySelectorAll('[data-group]')) group.onclick=e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  filters[group.dataset.group]=b.dataset.value;
  render();if(group.dataset.group==='sampling'&&filters.sampling==='raster')loadRaster();
 };
 find('[data-national]').onclick=()=>{Object.assign(filters,initial);fitted='';select('province').value='';select('hazard').value='';setDistrictOptions();render();};
 find('[data-weather]').onclick=async()=>{
  if(weatherBusy)return;weatherBusy=true;const b=find('[data-weather]');b.disabled=true;b.textContent='Memperbarui…';
  try{await onWeather();}finally{b.disabled=false;b.textContent='↻ Perbarui cuaca';weatherBusy=false;}
 };
 find('[data-cap-open]').onclick=onAlerts;
 renderControls();drawCap();
 return {
  setData(data,failed=false){
   weatherFailed=failed;
   if(data && data!==detail){
    detail=data;
    if(!data.districts.some(d=>d.province===filters.province)){filters.province='';filters.district='';}
    if(!data.districts.some(d=>d.id===filters.district&&d.province===filters.province)) filters.district='';
    options(select('province'),'Seluruh Indonesia',[...new Set(data.districts.map(d=>d.province))].sort((a,b)=>a.localeCompare(b,'id')).map(v=>[v,v]));
    select('province').value=filters.province;setDistrictOptions();
    options(select('hazard'),'Semua (status tertinggi)',data.hazards.map((h,i)=>[String(i),h.name]));select('hazard').value=filters.hazard;
    find('[data-impact]').replaceChildren();drawMatrix();
   }
   render();loadRaster();
  },
  setAlerts(active,failed){cap=active;capFailed=failed;drawCap();}
 };
}
