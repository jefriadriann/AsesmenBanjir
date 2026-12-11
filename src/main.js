import {mountSiteSearch} from './site-search.js';
import {mountMapBrief} from './map-brief.js';
import {siteMasthead,siteLanding,bindSiteNavigation} from './site-shell.js';
import {mountLandscapeCarousel} from './site-landscapes.js';
import {mountMagmaVolcanoMap} from './magma-volcano-map.js';
import {mountLkaMap} from './lka-map.js';
import {lkaByOffice, lkaStatuses} from './lka-data.js';
import {mountJuknis} from './juknis-workspace.js';
import {mktbiStatuses,mktbiLevels,highestMktbiStatus,mktbiDeclarations} from './mktbi-status.js';
import {mountRainfall} from './rainfall.js';
import {createMapMeasure} from './map-measure.js';
import {createNews} from './news.js';
import {mountNewsWatch} from './news-watch.js';
import {mountSlope} from './slope.js';
import {centralOffice,jakartaOfficeReferences} from './central-office.js';
import {createDirectory,childrenOf} from './directory.js';
import {mountInarisk} from './inarisk.js';
import {hasSibolgaExport,mountSibolgaPreview} from './qgis-preview.js';
import {createSimulationWorkspace,surveyOfficeSummary} from './kpw-survey.js';
import {createReadiness} from './readiness-source.js';
import {locationCoords,isVerified} from './distance.js';
import {bankLogo,bankBrand} from './banks.js';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './fonts.css';
import {createIcons,CloudRain,Map as MapIcon,ShieldCheck,ChevronRight,Download,Mountain,Ruler,Route,MoveRight,Sparkles,ZoomIn,Network,Landmark,Vault,Globe,Plus,Minus,Maximize,Layers,Info,Search,ChevronDown,FileSpreadsheet,SearchX,X,MapPin,ArrowUpRight,ArrowLeft,ArrowRight,Pause,Play,PanelRightClose,PanelRightOpen,Check,SlidersHorizontal,LocateFixed,Menu,Compass,ExternalLink,Database,TriangleAlert,Keyboard,Bell,BookOpen,LayoutDashboard,Newspaper,Siren} from 'lucide';
import './style.css';
import './studio.css';
import './aurora.css';
import './clean.css';
import './accessibility.css';
import './modern.css';
import './map-workspace.css';
import './map-console.css';
import './site-shell.css';
import './lka-map.css';
import {mountDisasterCenter} from './disaster-center.js';
import {mountInteractionEffects} from './interaction-effects.js';
const icons={CloudRain,Map:MapIcon,ShieldCheck,ChevronRight,Download,Mountain,Ruler,Route,MoveRight,Sparkles,ZoomIn,Network,Landmark,Vault,Globe,Plus,Minus,Maximize,Layers,Info,Search,ChevronDown,FileSpreadsheet,SearchX,X,MapPin,ArrowUpRight,ArrowLeft,ArrowRight,Pause,Play,PanelRightClose,PanelRightOpen,Check,SlidersHorizontal,LocateFixed,Menu,Compass,ExternalLink,Database,TriangleAlert,Keyboard,Bell,BookOpen,LayoutDashboard,Newspaper,Siren};
const i=(name,cls='')=>`<i data-lucide="${name}" class="${cls}"></i>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mktbiSummary(id) {
 const record=mktbiDeclarations[id];
 if(!record||!mktbiStatuses[id])return '';
 return `<section class="mktbi-declaration"><h4>MKTBI · ${mktbiLevels[mktbiStatuses[id]].label}</h4>
  <time datetime="${record.effectiveAt}">Ditetapkan ${record.dateLabel}</time>
  <dl><div><dt>Kejadian</dt><dd>${esc(record.incident)}</dd></div>
      <div><dt>Alasan penetapan</dt><dd>${esc(record.rationale)}</dd></div></dl>
  <small>${esc(record.source)}</small></section>`;
}
const money=n=>n==null?'Belum tersedia':new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n);
const bounds=L.latLngBounds([[-11.7,94.4],[6.3,141.5]]);
const panBounds=L.latLngBounds([[-28,74],[26,163]]);
const validPoint=coords=>Array.isArray(coords)&&coords.length===2&&coords.every(Number.isFinite)&&bounds.contains(coords);
const hasOfficeCoords=d=>validPoint(locationCoords(d));
const areaCoords=d=>jakartaOfficeReferences[d.id]?.coords??d.legacyCityCoords;
const isApproximate=d=>!hasOfficeCoords(d)&&validPoint(areaCoords(d));
const mapCoords=d=>hasOfficeCoords(d)?locationCoords(d):isApproximate(d)?areaCoords(d):null;
const hasCoords=d=>Boolean(mapCoords(d));
const coordinateLabel=d=>d.type==='kas'?'':isApproximate(d)?`Perkiraan ${jakartaOfficeReferences[d.id]?.name??'wilayah'} · titik gedung belum tersedia`:({ready_for_review:'Siap ditinjau',needs_confirmation:'Perlu konfirmasi',not_found:'Koordinat belum ditemukan',verified:'Terverifikasi'})[d.status]||'Belum diverifikasi';
const refreshIcons=()=>createIcons({icons});
async function init(){
const [data,geo]=await Promise.all([fetch('/locations.json').then(r=>{if(!r.ok)throw Error('Data lokasi tidak tersedia');return r.json();}),fetch('/basemap.geojson').then(r=>{if(!r.ok)throw Error('Peta tidak tersedia');return r.json();})]);
data.push(centralOffice);
const sumatera=['Aceh','Sumatera Utara','Pematangsiantar','Sibolga','Sumatera Barat','Riau','Kepulauan Riau','Jambi','Sumatera Selatan','Bengkulu','Lampung','Kepulauan Bangka Belitung','Lhokseumawe'];
const jawa=['DKI Jakarta','Banten','Jawa Barat','Cirebon','Tasikmalaya','Tegal','Purwokerto','Jawa Tengah','Solo','DI Yogyakarta','Jawa Timur','Malang','Kediri','Jember'];
data.forEach(d=>{if(d.type==='kpw')d.region=sumatera.includes(d.name)?'Sumatera':jawa.includes(d.name)?'Jawa':['Bali','Nusa Tenggara Barat','Nusa Tenggara Timur'].includes(d.name)?'Balinusra':['Kalimantan Barat','Kalimantan Selatan','Kalimantan Tengah','Kalimantan Timur','Balikpapan','Kalimantan Utara'].includes(d.name)?'Kalimantan':'Sulampua';});
let coordinateFilter='all',directoryParentId=null;
let type='all',region='all',query='',selected=null,panelOpen=false,mapStyle='satellite';
let lastFocus=null,toastTimer,resizeTimer,distanceOpen=false;
const network=data.filter(d=>d.type!=='pusat');
const skmuCount=network.filter(d=>d.type==='kas').length;
const locatedCount=network.filter(hasOfficeCoords).length;const confirmationCount=network.filter(d=>d.status==='needs_confirmation').length;const reviewCount=network.filter(d=>d.status==='ready_for_review').length;const missingCount=network.length-locatedCount;
const counts={kpw:data.filter(d=>d.type==='kpw').length,kas:data.filter(d=>d.type==='kas').length};
const regions=['Sumatera','Jawa','Kalimantan','Balinusra','Sulampua'];
const temporaryOffices=['Bali','Purwokerto','Tegal','Jambi','Maluku'];
document.documentElement.dataset.theme='dark';
document.querySelector('#app').innerHTML=`
${siteMasthead(i)}
<div class="app-main">
<header class="topbar workspace-heading"><div class="map-title"><h1>Peta Risiko Bencana</h1><span class="title-tag">${i('globe')} Indonesia</span></div><div class="topbar-actions"><a class="export-button" id="export" href="/Database-Koordinat-SKMU.xlsx" download title="Unduh Database Koordinat (Excel)" aria-label="Unduh Database Koordinat (Excel)">${i('download')}<span>Database Koordinat</span></a><button id="help" class="header-icon" aria-label="Tentang data">${i('info')}</button></div></header>
${siteLanding({icon:i,locations:network.length,offices:counts.kpw,skmu:skmuCount})}
<main id="peta">
<div class="overview"><div class="overview-title">${i('globe')}<span>Jaringan nasional</span><small>5 wilayah</small></div><button class="metric" data-metric="all"><span class="metric-symbol total">${i('network')}</span><span class="metric-number">${network.length}</span><span class="metric-name">Total lokasi</span></button><button class="metric" data-metric="kpw"><span class="metric-symbol cyan">${i('landmark')}</span><span class="metric-number">46</span><span class="metric-name">KPw Bank Indonesia</span></button><button class="metric" data-metric="kas"><span class="metric-symbol amber">${i('vault')}</span><span class="metric-number">${skmuCount}</span><span class="metric-name">SKMU</span></button><button id="validation" class="validation-chip"><span></span>Lokasi belum diverifikasi ${i('arrow-up-right')}</button></div>
<section class="explorer panel-hidden" aria-label="Peta dan direktori jaringan">
<div class="explorer-top map-console">
 <div class="console-menus">
  <details class="console-menu"><summary>${i('layers')}<span>Layer risiko</span>${i('chevron-down')}</summary>
   <div class="console-sheet"><div class="map-layer-buttons" id="risk-layer-buttons"></div>
   <div class="map-layer-buttons" id="assessment-layer-buttons"></div></div>
  </details>
  <details class="console-menu"><summary>${i('triangle-alert')}<span>Kejadian bencana</span>${i('chevron-down')}</summary>
   <div class="console-sheet">
    <button id="news-map-toggle" type="button" aria-pressed="false">${i('newspaper')}<span>Penanda berita</span></button>
    <button id="volcano-map-toggle" type="button" aria-pressed="false">${i('mountain')}<span>Gunung api · MAGMA</span></button>
    <button id="watch-priority" type="button" aria-haspopup="dialog" aria-controls="watch-dialog">${i('bell')}<span>Prioritas pantauan</span></button>
   </div>
  </details>
  <details class="console-menu"><summary>${i('network')}<span>Lokasi &amp; wilayah</span>${i('chevron-down')}</summary>
   <div class="console-sheet">
    <button data-type="all" class="active" aria-pressed="true">${i('globe')}<span>Semua lokasi</span><small>${network.length}</small></button>
    <button data-type="kpw" aria-pressed="false">${i('landmark')}<span>KPw BI</span><small>46</small></button>
    <button data-type="kas" aria-pressed="false">${i('vault')}<span>SKMU</span><small>${skmuCount}</small></button>
    <button id="lka-map-trigger" type="button" aria-controls="lka-map-panel" aria-expanded="false">${i('map-pin')}<span>Lokasi kerja alternatif</span><small data-lka-count>0</small></button>
    <details class="network-region-options"><summary>Wilayah koordinasi ${i('chevron-down')}</summary>
      <div id="map-region-options" role="group" aria-label="Wilayah koordinasi">
        ${['all',...regions].map(area=>`<button type="button" data-map-region="${area}" aria-pressed="${area==='all'}">${area==='all'?'Seluruh Indonesia':area}</button>`).join('')}
      </div>
    </details>
   </div>
  </details>
  <details class="console-menu console-tools"><summary>${i('sliders-horizontal')}<span>Alat peta</span>${i('chevron-down')}</summary>
   <div class="console-sheet">
    <button id="layers" type="button" aria-controls="layer-menu" aria-expanded="false">${i('layers')}<span>Pilih peta dasar</span></button>
    <button id="map-measure" type="button" aria-pressed="false">${i('ruler')}<span>Ukur jarak</span></button>
    <a href="/Database-Koordinat-SKMU.xlsx" download>${i('download')}<span>Unduh koordinat SKMU</span></a>
    <button id="map-data-info" type="button">${i('info')}<span>Tentang data peta</span></button>
   </div>
  </details>
 </div>
 <div class="console-view">
  <span id="map-region-label">Seluruh Indonesia</span>
  <button id="reset" type="button" title="Kembali ke seluruh Indonesia" aria-label="Tampilkan Indonesia">${i('maximize')}</button>
  <button id="map-brief-trigger" type="button" aria-controls="map-brief" aria-expanded="false" aria-label="Analisis area" title="Analisis area">${i('layout-dashboard')}<span>Analisis area</span></button>
  <button id="panel-toggle" type="button" aria-label="Tampilkan daftar lokasi" aria-expanded="false">${i('search')}<span>Cari lokasi</span></button>
 </div>
 <dialog id="watch-dialog" aria-labelledby="watch-heading">
<div class="watch-heading"><h2 id="watch-heading">Prioritas Pantauan</h2><button id="watch-close" type="button" aria-label="Tutup Prioritas Pantauan">Tutup</button></div>
<p>Hingga 20 lokasi bencana dalam 72 jam terakhir. Penanda dipilih dari laporan berdampak, liputan beberapa penerbit, atau gempa signifikan dari BMKG.</p>
<button id="watch-refresh" type="button">Perbarui berita</button><p id="watch-status" role="status"></p><div id="watch-results"></div>
</dialog>
</div>
<div class="explorer-body"><div class="map-column"><div class="map-frame"><div id="map" aria-label="Peta Indonesia interaktif"></div><div class="map-vignette"></div><div id="family-map-context" class="family-map-context hidden"></div><div class="map-office-notices"><aside id="mktbi-highlight" class="mktbi-highlight" aria-label="Status MKTBI">
 ${data.filter(d=>mktbiStatuses[d.id]).map(d=>`<button type="button" class="mktbi-${mktbiStatuses[d.id]}" data-office-id="${d.id}"><span>KPw ${esc(d.name)}</span><strong>${mktbiLevels[mktbiStatuses[d.id]].label}</strong>${mktbiDeclarations[d.id]?`<time datetime="${mktbiDeclarations[d.id].effectiveAt}">${mktbiDeclarations[d.id].dateLabel}</time><small>${esc(mktbiDeclarations[d.id].headline)}</small>`: ''}</button>`).join('')}
</aside><aside class="gks-notice" aria-labelledby="gks-notice-title">
 <div class="gks-notice-heading">${i('landmark')}<strong id="gks-notice-title">Gedung Kantor Sementara (GKS)</strong></div>
 <p>${temporaryOffices.join(', ')}</p>
</aside></div><div class="map-watermark">SEKAR BENCANA<span>INDONESIA NETWORK EXPLORER</span></div>
<aside id="map-brief" class="map-brief" aria-labelledby="map-brief-title" hidden></aside>
<div class="map-stamp"><span class="stamp-rule"></span><span>KEPULAUAN INDONESIA<small>05° N — 11° S &nbsp; / &nbsp; 95° E — 141° E</small></span></div><div class="compass" title="Utara"><span>N</span>${i('compass')}</div><div class="zoom-controls"><button id="zoom-in" aria-label="Perbesar">${i('plus')}</button><button id="zoom-out" aria-label="Perkecil">${i('minus')}</button></div>
<div id="layer-menu" class="layer-menu hidden"><span class="menu-caption">PETA DASAR</span><button data-basemap="satellite" class="active"><span class="basemap-swatch satellite"></span><span>Peta satelit<small>Esri · citra, relief, dan label tempat</small></span>${i('check')}</button><button data-basemap="terrain"><span class="basemap-swatch terrain"></span><span>Topografi<small>Esri · relief, jalan, dan nama tempat</small></span>${i('check')}</button><button data-basemap="light"><span class="basemap-swatch light"></span><span>Atlas terang<small>Esri · peta referensi</small></span>${i('check')}</button><button data-basemap="atlas"><span class="basemap-swatch atlas"></span><span>Peta sederhana<small>Gambaran wilayah · tersedia tanpa internet</small></span>${i('check')}</button><button data-basemap="street"><span class="basemap-swatch street"></span><span>Peta jalan<small>OpenStreetMap · jalan dan nama tempat</small></span>${i('check')}</button><div id="tile-status" role="status"></div></div><div id="lka-map-panel" class="layer-menu hidden" aria-labelledby="lka-title" role="region"></div>
<div class="map-service-note hidden" id="map-service-note" role="status"><span id="map-service-text"></span><button id="retry-map">Coba peta jalan</button></div><div class="map-zoom-hint" id="map-zoom-hint">Perbesar untuk melihat jalan dan nama tempat</div><div id="map-context" class="map-context hidden"></div><section id="distance-panel" class="distance-panel hidden" aria-label="Gambar garis untuk mengukur jarak"></section>
</div><div class="map-status"><span><b class="dot cyan"></b><strong id="visible-count">${network.length}</strong> lokasi ditampilkan<span class="status-divider">/</span><span id="scope-label">Cakupan nasional</span><span id="headquarters-count"></span><span id="approximate-count"></span></span><button id="data-note">${i('info')}Status koordinat kantor ${i('arrow-up-right')}</button></div></div>
<aside class="directory" id="directory" aria-label="Daftar lokasi"><div class="directory-shell-nav"><button id="directory-back">${i('arrow-left')}Kembali ke peta</button><button id="directory-close" aria-label="Tutup daftar lokasi">${i('x')}</button></div><div id="directory-list"><div class="directory-heading"><div><h2><span id="directory-title">Kantor perwakilan</span><span id="directory-total">46</span></h2></div><button class="directory-filter-toggle" id="directory-filter-toggle" aria-label="Buka filter" aria-expanded="false">${i('sliders-horizontal')}</button></div><label class="search-box">${i('search')}<input type="search" id="search" placeholder="Cari kota, KPw, atau bank…" autocomplete="off" aria-label="Cari lokasi"><kbd>/</kbd></label><div id="directory-advanced" class="directory-advanced hidden"><div class="directory-filter"><label for="region">Wilayah</label><div>${i('globe')}<select id="region"><option value="all">Seluruh Indonesia</option>${regions.map(r=>`<option value="${r}">${r==='Balinusra'?'Bali & Nusa Tenggara':r==='Sulampua'?'Sulawesi, Maluku & Papua':r}</option>`).join('')}</select>${i('chevron-down')}</div></div><label class="coordinate-filter-label">Status koordinat<select id="coordinate-filter" aria-label="Filter status koordinat"><option value="all">Semua status koordinat</option><option value="ready_for_review">Siap ditinjau · 44</option><option value="needs_confirmation">Perlu konfirmasi · 8</option><option value="not_found">Perkiraan / belum ditemukan</option></select></label></div><div class="results-heading"><span id="result-count">${network.length} lokasi</span><button id="clear-filters" class="hidden">Hapus filter ${i('x')}</button><span id="list-order">A—Z</span></div><div id="list" aria-live="polite"></div></div><div id="location-detail" class="hidden"></div></aside></div></section>
<div class="page-foot"><span>${i('shield-check')}Perbesar peta untuk melihat jalan dan nama tempat.</span><button id="missing-data">Sumber lokasi SKMU ${i('arrow-up-right')}</button></div></main></div>
<div class="modal-backdrop hidden" id="audit-modal"><section class="audit-dialog" role="dialog" aria-modal="true" aria-labelledby="audit-title" tabindex="-1"><div class="dialog-head"><span class="dialog-icon">${i('database')}</span><button id="audit-close" aria-label="Tutup informasi data">${i('x')}</button></div><div class="overline">TENTANG DATA</div><h2 id="audit-title">Sumber dan kelengkapan data</h2><p>Koordinat dan keterangan berasal dari Excel pengguna dan penelusuran direktori kantor. Status Siap ditinjau menandai kandidat yang masih perlu ditinjau.</p><div class="audit-metrics"><div><strong>46</strong><span>Kantor perwakilan</span></div><div><strong>${skmuCount}</strong><span>SKMU dalam peta</span></div><div><strong>${network.filter(isVerified).length}</strong><span>Koordinat terverifikasi</span></div></div><div class="audit-items"><div>${i('layers')}<span><strong>Layer BNPB InaRISK</strong>Legenda dan periode mengikuti layanan sumber. Layer kajian bukan laporan banjir yang sedang terjadi. Aplikasi belum memberikan kelas risiko otomatis ke koordinat kantor.</span></div><div>${i('shield-check')}<span><strong>Kesiapan Sarpras</strong>Hasil per KPw bersumber dari survei akhir 2026. Butir tanpa jawaban ditampilkan dengan tanda pisah.</span></div><div>${i('map-pin')}<span><strong>${locatedCount-skmuCount} KPw memiliki koordinat kandidat</strong>${reviewCount} siap ditinjau dan ${confirmationCount} perlu konfirmasi. Sebanyak ${missingCount} lokasi memakai titik acuan wilayah bertanda ≈ selama koordinat gedung belum tersedia. Garis jaringan biru memakai perkiraan wilayah. Garis hijau kebiruan memakai titik dari data di kedua ujung.</span></div><div>${i('file-spreadsheet')}<span><strong>Sumber jaringan SKMU</strong>68 titik SKMU mengacu pada rekap koordinat terbaru dari pengguna.</span></div><div>${i('layers')}<span><strong>Peta jalan dari OpenStreetMap</strong>Anda dapat memperbesar peta untuk melihat jalan, bangunan, dan nama tempat yang tercatat di OpenStreetMap. Peta sederhana tersedia jika koneksi peta jalan terputus. Logo institusi ditampilkan untuk membantu mengenali lokasi, bukan sebagai tanda afiliasi.</span></div></div><p class="logo-credit">Logo: <a href="https://github.com/hafidznoor/idn-finlogos" target="_blank" rel="noopener">idn-finlogos 2.5.0</a> · <a href="https://creativecommons.org/licenses/by-nc/4.0/" target="_blank" rel="noopener">CC BY-NC 4.0</a>. Merek milik masing-masing institusi.</p><button id="audit-done" class="primary-button">Kembali ke peta ${i('arrow-right')}</button></section></div><div id="toast" role="status" class="toast hidden"></div>`;
const map=L.map('map',{zoomControl:false,attributionControl:true,minZoom:3,maxZoom:19,maxBounds:panBounds,maxBoundsViscosity:.6,worldCopyJump:false,zoomSnap:.25,zoomDelta:.75,preferCanvas:false}).setView([-2.5,118],5);
const mapBrief=mountMapBrief({
 map,icon:i,temporaryOffices,onOffice:openLocation,
 onOpen:()=>{
  if(panelOpen)setPanel(false);
  toggleDistance(false);
  closeLkaPanel();
  document.querySelector('#layer-menu').classList.add('hidden');
  document.querySelectorAll('.inarisk-panel,.slope-panel,.rainfall-panel').forEach(panel=>panel.classList.add('hidden'));
  document.querySelector('#inarisk-toggle')?.setAttribute('aria-expanded','false');
 },
});
mountMagmaVolcanoMap({
  map, button:document.querySelector('#volcano-map-toggle'), settings:document.querySelector('#layer-menu'),
});
map.attributionControl.setPrefix(false);
map.attributionControl.addAttribution('Natural Earth');
const land=L.geoJSON(geo,{style:landStyle,interactive:false}).addTo(map);
function landStyle(feature){
 const indonesia=feature.properties.name==='Indonesia';
 const light=['terrain','light','atlas'].includes(mapStyle);
 return {color:light?'#aebfae':'#335568',weight:indonesia?1.15:.65,
  fillColor:light?(indonesia?'#d4ddd0':'#e0e5d9'):(indonesia?'#153b4b':'#102a39'),fillOpacity:1};
}
const grids=L.layerGroup().addTo(map);
for(let lat=-15;lat<=10;lat+=5)L.polyline([[lat,88],[lat,150]],{color:'#426376',weight:.5,opacity:.15,interactive:false}).addTo(grids);
for(let lng=90;lng<=145;lng+=5)L.polyline([[-20,lng],[15,lng]],{color:'#426376',weight:.5,opacity:.15,interactive:false}).addTo(grids);
const labels=L.layerGroup().addTo(map);
[['SUMATERA',-1,100],['JAWA',-8.9,109.5],['KALIMANTAN',2.4,113.5],['SULAWESI',-4.5,122],['PAPUA',-5.2,137],['MALUKU',-4.4,129],['NUSA TENGGARA',-11.5,120.5]].forEach(([name,lat,lng])=>L.marker([lat,lng],{interactive:false,icon:L.divIcon({className:'island-label',html:name,iconSize:[150,16],iconAnchor:[75,8]})}).addTo(labels));
[['SAMUDRA HINDIA',-9.5,99],['LAUT JAWA',-4.7,110],['LAUT BANDA',-7.2,129],['SAMUDRA PASIFIK',5,135]].forEach(([name,lat,lng])=>L.marker([lat,lng],{interactive:false,icon:L.divIcon({className:'ocean-label',html:name,iconSize:[180,16],iconAnchor:[90,8]})}).addTo(labels));
const networkPane = map.createPane('officeConnections');
networkPane.style.zIndex = '510';
networkPane.style.pointerEvents = 'none';
const connections = L.layerGroup().addTo(map);
const lka = mountLkaMap({
  map, host:document.querySelector('#lka-map-panel'), count:document.querySelector('[data-lka-count]'), offices:data, bounds,
  coordinates:office=>hasOfficeCoords(office)?mapCoords(office):null,
  icon:i,onPoints:mapBrief.setLka,popupPadding:mapPopupPadding,
  onClose:closeLkaPanel,onLocate:()=>{
   if(panelOpen)setPanel(false);
   mapBrief.close();
   toggleDistance(false);
   if(type!=='all'||region!=='all'||directoryParentId||query||coordinateFilter!=='all')clearFilters('all',false);
   else closeDetail();
   closeLkaPanel();
  },
});
const markers=L.layerGroup().addTo(map);
map.createPane('streetMap');map.getPane('streetMap').style.zIndex=450;
const basemapOptions={pane:'streetMap',maxZoom:19,bounds:panBounds,noWrap:true,keepBuffer:2,updateWhenIdle:true,updateWhenZooming:false,errorTileUrl:'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'};
const esri = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
const onlineBasemaps = {
 terrain: L.tileLayer(esri+'World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {...basemapOptions,maxNativeZoom:19,
  attribution:'Topografi &copy; Esri, HERE, Garmin, USGS, Intermap, INCREMENT P, NRCan, Esri Japan, METI, Esri China (Hong Kong), Esri Korea, Esri (Thailand), NGCC, OpenStreetMap contributors, and the GIS User Community'}),
 light: L.tileLayer(esri+'Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {...basemapOptions,maxNativeZoom:16,className:'light-atlas-tiles',
  attribution:'Atlas terang &copy; Esri, HERE, Garmin, OpenStreetMap contributors'}),
 satellite: L.tileLayer(esri+'World_Imagery/MapServer/tile/{z}/{y}/{x}', {...basemapOptions,bounds:undefined,className:'satellite-imagery-tiles',
  attribution:'Imagery &copy; <a href="https://www.esri.com/en-us/arcgis/products/arcgis-living-atlas/overview" target="_blank" rel="noopener">Esri</a>, Maxar, Earthstar Geographics, and GIS User Community'}),
 street: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {...basemapOptions,
  attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>'}),
};
const satelliteLabels=L.tileLayer(esri+'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
 {...basemapOptions,bounds:undefined,maxNativeZoom:16,zIndex:2,attribution:'Label &copy; Esri'});

const lightLabels=L.tileLayer(esri+'Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
 {...basemapOptions,maxNativeZoom:16,zIndex:2,attribution:'Label &copy; Esri'});

L.control.scale({position:'bottomleft',imperial:false,maxWidth:90}).addTo(map);
document.querySelectorAll('[data-map-region]').forEach(button=>{
 button.onclick=()=>{
  clearFilters(button.dataset.mapRegion,false);
  document.querySelector('.network-region-options').open=false;
 };
});
let tileTimer, failedBasemap='satellite';
function mapNotice(message){
 document.querySelector('#tile-status').textContent=message;
 document.querySelector('#map-service-text').textContent=message;
 document.querySelector('#map-service-note').classList.toggle('hidden',!message);
}
for(const [style, tiles] of Object.entries(onlineBasemaps)){
 tiles.on('loading',()=>{
  clearTimeout(tileTimer);
  tileTimer=setTimeout(()=>{if(mapStyle===style)fallbackMap(style);},12000);
 });
 tiles.on('load',()=>{
  if(mapStyle!==style)return;
  clearTimeout(tileTimer);
  const images=tiles.getContainer().querySelectorAll('img');
  const failed=[...images].filter(image=>image.src.startsWith('data:'));
  if(images.length&&failed.length===images.length){
   queueMicrotask(()=>{if(mapStyle===style)fallbackMap(style);});
  }else mapNotice(failed.length?'Sebagian peta dasar belum termuat.':'');
 });
}
function setMapStyle(next,notify=false){
 clearTimeout(tileTimer);
 mapNotice('');
 for(const tiles of Object.values(onlineBasemaps))map.removeLayer(tiles);
 map.removeLayer(satelliteLabels);
 map.removeLayer(lightLabels);
 mapStyle=next;
 land.setStyle(landStyle);
 const online=onlineBasemaps[next];
 const frame=document.querySelector('.map-frame');
 const baseLabel=document.querySelector(`[data-basemap="${next}"] > span:nth-child(2)`)?.firstChild?.textContent.trim();
 mapBrief.setBase(baseLabel||next);
 frame.classList.toggle('is-street',next==='street');
 frame.classList.toggle('is-satellite',next==='satellite');
 frame.classList.toggle('is-light-atlas',next==='light'||next==='atlas');
 frame.classList.toggle('is-terrain',next==='terrain');
 if(online){
  map.removeLayer(labels);
  map.removeLayer(grids);
  online.addTo(map);
  if(next==='satellite')satelliteLabels.addTo(map);
  if(next==='light')lightLabels.addTo(map);
 }else{
  labels.addTo(map);
  grids.addTo(map);
 }
 document.querySelectorAll('[data-basemap]').forEach(el=>{
  el.classList.toggle('active',el.dataset.basemap===next);
  el.setAttribute('aria-pressed',String(el.dataset.basemap===next));
 });
 document.querySelector('#map-zoom-hint').classList.toggle('hidden',next!=='street'||map.getZoom()>=13);
 if(notify){
  document.querySelector('#layer-menu').classList.add('hidden');
  document.querySelector('#layers').setAttribute('aria-expanded','false');
  showToast({terrain:'Peta topografi ditampilkan.',light:'Atlas terang ditampilkan.',satellite:'Peta satelit ditampilkan.',street:'Peta jalan OpenStreetMap ditampilkan.',atlas:'Peta sederhana ditampilkan.'}[next]);
 }
}
function fallbackMap(style){
 failedBasemap=style;
 setMapStyle('atlas');
 document.querySelector('#retry-map').textContent=({terrain:'Coba peta topografi',light:'Coba atlas terang',satellite:'Coba peta satelit',street:'Coba peta jalan'})[style];
 mapNotice('Peta sederhana aktif.');
}
document.querySelector('#retry-map').onclick=()=>setMapStyle(failedBasemap);

function mapHasSize(){
 const frame=document.querySelector('.map-frame');
 return frame.clientWidth>=80&&frame.clientHeight>=80&&!document.querySelector('#peta').classList.contains('hidden');
}
function nationalZoom(){
 map.setMinZoom(3);
 return Math.max(3,Math.min(7,map.getBoundsZoom(bounds,false,L.point(32,32))));
}
function nationalView(animate=false){
 if(!mapHasSize())return;
 map.invalidateSize({animate:false});
 const zoom=nationalZoom();
 map.setView(bounds.getCenter(),zoom,{animate,reset:!animate});
 map.setMinZoom(zoom);
}
function currentRows(){return data.filter(d=>(!directoryParentId||d.id===directoryParentId||d.kpw===data.find(p=>p.id===directoryParentId)?.name)&&(coordinateFilter==='all'||d.status===coordinateFilter)&&(type==='all'||d.type===type)&&(region==='all'||d.region===region)&&`${d.name} ${d.bank} ${d.kpw} ${d.city||''}`.toLocaleLowerCase('id').includes(query.toLocaleLowerCase('id')));}
function updateViewForRows(animate=true){const rows=currentRows().filter(hasCoords);if(region==='all'&&!query&&!directoryParentId){nationalView(animate);}else if(rows.length){map.stop();map.fitBounds(L.latLngBounds(rows.map(d=>mapCoords(d))),{padding:[60,80],maxZoom:8,animate});}}
let lastMarkerView;
function renderMarkers(){
 const rows=currentRows().filter(hasCoords), z=map.getZoom();
 const key=JSON.stringify([z,selected,rows.map(row=>row.id)]);
 if(key===lastMarkerView)return;
 lastMarkerView=key;
 markers.clearLayers();const groups=[];const biSize=z<6?27:z<9?34:42,bankSize=z<6?19:z<9?25:30,clusterSize=z<6?32:z<9?40:46;document.querySelector('#map').style.setProperty('--bi-marker',biSize+'px');document.querySelector('#map').style.setProperty('--bank-marker',bankSize+'px');document.querySelector('#map').style.setProperty('--cluster-marker',clusterSize+'px');const cellSize=z<6?38:z<8?39:34;
 for(const d of rows){const point=map.project(mapCoords(d),z);let group=groups.find(g=>Math.hypot(g.point.x-point.x,g.point.y-point.y)<cellSize);if(d.id===selected)group=null;if(group&&!group.items.some(x=>x.id===selected)){group.items.push(d);const n=group.items.length;group.point=L.point((group.point.x*(n-1)+point.x)/n,(group.point.y*(n-1)+point.y)/n);}else groups.push({point,items:[d]});}
 for(const group of groups){const many=group.items.length>1;const d=group.items[0];const latLng=many?map.unproject(group.point,z):mapCoords(d);const kpw=group.items.filter(x=>x.type==='kpw').length;const pusat=group.items.some(x=>x.type==='pusat');const status=highestMktbiStatus(group.items);const ring=status?' mktbi-'+status:'';
  const extraSize=(mktbiLevels[status]?.rank??0)*6;
  const size=(many?clusterSize:d.type==='kas'?bankSize:biSize)+extraSize;
  const markerSize=extraSize?` style="--mktbi-marker-size:${size}px"`:'';
  let html;
  if(many){const lead=group.items.find(x=>x.type==='kpw'||x.type==='pusat')||d;const other=group.items.find(x=>x.type==='kas');html=`<button class="logo-cluster ${kpw||pusat?'has-bi':'banks-only'}${ring}"${markerSize} aria-label="Perbesar kelompok ${group.items.length} lokasi"><span class="cluster-brand${ring}">${bankLogo(lead)}</span>${(kpw||pusat)&&other?`<span class="cluster-secondary">${bankLogo(other)}</span>`:''}<span class="cluster-count">${group.items.length}</span></button>`;}
  else{html=`<button class="map-pin logo-pin ${d.type}${d.type==='pusat'?' kpw':''}${ring} ${selected===d.id?'selected':''}"${markerSize} aria-label="${esc(d.type==='kpw'?'KPw '+d.name:d.name)}">${bankLogo(d)}${d.type==='kas'?'':isApproximate(d)?'<span class="unverified-marker-badge approximate-marker-badge">≈</span>':d.status==='needs_confirmation'?'<span class="unverified-marker-badge">!</span>':d.status==='ready_for_review'?'<span class="submitted-marker-badge"></span>':isVerified(d)?'':'<span class="unverified-marker-badge">?</span>'}</button>`;}
  const marker=L.marker(latLng,{keyboard:false,zIndexOffset:selected===d.id?1000:extraSize?250+extraSize:many?100:0,icon:L.divIcon({className:'marker-container',html,iconSize:[size,size],iconAnchor:[size/2,size/2]})});
  marker.on('click',()=>{if(many){map.fitBounds(L.latLngBounds(group.items.map(d=>mapCoords(d))),{padding:[85,85],maxZoom:Math.max(8,map.getZoom()+1.5),animate:true});}else openLocation(d.id);});
  marker.bindTooltip(many?`${group.items.length} lokasi · ${[kpw&&kpw+' KPw',pusat&&'BI Pusat',group.items.some(x=>x.type==='kas')&&(group.items.length-kpw-Number(pusat))+' SKMU'].filter(Boolean).join(', ')}`:`${d.type==='kpw'?'KPw ':''}${esc(d.name)}${status?' · MKTBI '+mktbiLevels[status].label:coordinateLabel(d)?' · '+coordinateLabel(d):''}`,{direction:'top',offset:[0,-12-extraSize/2],className:'location-tooltip'});markers.addLayer(marker);
 }
}
function render(){
 const rows=currentRows();
 const scoped=rows.flatMap(office=>{
  const point=mapCoords(office);
  return point?[{office,point,approximate:isApproximate(office)}]:[];
 });
 const scope=[region==='all'?'Seluruh Indonesia':region,type==='kpw'?'KPw BI':type==='kas'?'SKMU':''].filter(Boolean).join(' · ');
 mapBrief.setRows(scoped,scope);
 const mappedNetwork = rows.filter(d => d.type !== 'pusat' && hasCoords(d));
 const headquartersVisible = rows.some(d => d.type === 'pusat' && hasCoords(d));
 const approximateCount = mappedNetwork.filter(isApproximate).length;
 document.querySelector('#approximate-count').textContent = approximateCount ? ` · ${approximateCount} perkiraan wilayah (≈)` : '';
 document.querySelector('#headquarters-count').textContent = headquartersVisible ? ' · +1 Kantor Pusat' : '';
 document.querySelector('#visible-count').textContent=mappedNetwork.length;document.querySelector('#directory-total').textContent=rows.length;document.querySelector('#result-count').textContent=`${rows.length} lokasi ditemukan`;
 document.querySelector('#clear-filters').classList.toggle('hidden',type==='all'&&region==='all'&&!query&&coordinateFilter==='all');document.querySelector('#list-order').classList.toggle('hidden',type!=='all'||region!=='all'||!!query||coordinateFilter!=='all');
 watch.setRegion(region);
 document.querySelectorAll('[data-map-region]').forEach(button=>{
   button.setAttribute('aria-pressed', String(button.dataset.mapRegion===region));
 });
 document.querySelector('#map-region-label').textContent=region==='all'?'Seluruh Indonesia':region;document.querySelector('#scope-label').textContent=region==='all'?'Cakupan nasional':region;
 document.querySelectorAll('[data-type]').forEach(b=>{b.classList.toggle('active',b.dataset.type===type);b.setAttribute('aria-pressed',String(b.dataset.type===type));});document.querySelectorAll('[data-metric]').forEach(b=>b.classList.toggle('selected',b.dataset.metric===type&&type!=='all'));
 const family=data.find(d=>d.id===directoryParentId);const familyChip=document.querySelector('#family-map-context');familyChip.classList.toggle('hidden',!family);familyChip.innerHTML=family?`<span>KPw ${esc(family.name)}<small>${childrenOf(data,family.id).length} SKMU</small></span><button id="clear-family" aria-label="Kembali ke seluruh KPw">${i('x')}</button>`:'';document.querySelector('#clear-family')?.addEventListener('click',()=>showFamily(null));
 connections.clearLayers();
 const parents = new Map(rows.filter(d => d.type === 'kpw' && hasCoords(d)).map(d => [d.name, d]));
 for (const child of rows.filter(d => d.type === 'kas' && hasCoords(d))) {
   const parent = parents.get(child.kpw);
   if (!parent) continue;
   const approximate = isApproximate(parent) || isApproximate(child);
   L.polyline([mapCoords(parent), mapCoords(child)], {
     pane: 'officeConnections', className: 'kpw-kas-link', color: approximate ? '#468fb9' : '#2bb6ad',
     weight: approximate ? 1 : 1.2, opacity: approximate ? .65 : .85,
     lineCap: 'round', dashArray: '4 4', interactive: false,
   }).addTo(connections);
 }
 lka.update(rows);directory.render(rows);renderMarkers();refreshIcons();
}

function setType(next){type=next;closeDetail();render();updateViewForRows();}
function clearFilters(nextRegion='all',animate=true){directoryParentId=null;directory.setParent(null);coordinateFilter='all';document.querySelector('#coordinate-filter').value='all';type='all';region=nextRegion;query='';document.querySelector('#search').value='';document.querySelector('#region').value=region;closeDetail();render();updateViewForRows(animate);}
function setPanel(open){const changed=panelOpen!==open;if(open){mapBrief.close();document.querySelector('.rainfall-panel')?.classList.add('hidden');document.querySelector('.slope-panel')?.classList.add('hidden');document.querySelector('.inarisk-panel')?.classList.add('hidden');document.querySelector('#inarisk-toggle')?.setAttribute('aria-expanded','false');document.querySelector('#layer-menu').classList.add('hidden');}panelOpen=open;document.querySelector('.explorer').classList.toggle('panel-hidden',!open);const button=document.querySelector('#panel-toggle');button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',open?'Sembunyikan daftar lokasi':'Tampilkan daftar lokasi');button.innerHTML=i(open?'panel-right-close':'search')+'<span>Cari lokasi</span>';refreshIcons();if(changed)requestAnimationFrame(()=>{const target=open?document.querySelector(document.querySelector('.explorer').classList.contains('detail-open')?'#detail-back':'#directory-back'):document.querySelector('#panel-toggle');target?.focus({preventScroll:true});});}
function closeDetail(){selected=null;map.closePopup();document.querySelector('.explorer').classList.remove('detail-open');document.querySelector('#directory-list').classList.remove('hidden');document.querySelector('#location-detail').classList.add('hidden');document.querySelector('#map-context').classList.add('hidden');renderMarkers();}
function mapPopupPadding(){
 return [16,Math.max(16,document.querySelector('.map-console').getBoundingClientRect().bottom-map.getContainer().getBoundingClientRect().top+16)];
}
function openLocation(id){
 closeLkaPanel();
 if(distanceOpen){const d=data.find(d=>d.id===id);if(d&&hasOfficeCoords(d))measure.add(locationCoords(d));else if(d&&isApproximate(d))showToast('Titik perkiraan wilayah tidak dipakai sebagai koordinat kantor untuk pengukuran.');return;}
 if(document.querySelector('#rainfall-toggle')?.getAttribute('aria-pressed')==='true'&&!document.querySelector('.rainfall-panel')?.classList.contains('hidden')){const d=data.find(d=>d.id===id);if(d&&hasCoords(d)){const [lat,lng]=mapCoords(d);rainfall.sample({lat,lng});}return;}
 const d=data.find(x=>x.id===id);if(!d)return;if(!hasCoords(d)){openDetail(id);return;}
 selected=null;map.closePopup();document.querySelector('.explorer').classList.remove('detail-open');document.querySelector('#directory-list').classList.remove('hidden');document.querySelector('#location-detail').classList.add('hidden');document.querySelector('#map-context').classList.add('hidden');
 mapBrief.close();
 selected=id;if(panelOpen)setPanel(false);map.setView(mapCoords(d),Math.max(map.getZoom(),jakartaOfficeReferences[d.id]?14:10),{animate:false});
 const content=document.createElement('div');content.className=`network-popup-card ${d.type}`;
 const lkaStatus=lkaStatuses.find(status=>status.id===lkaByOffice[id]?.status);
 const lkaRow=lkaStatus?`<div class="popup-lka-summary" data-status="${lkaStatus.id}">
  ${i('map-pin')}<span>LKA 1 · ${lkaStatus.label}</span>${lkaStatus.id==='mapped'?`<a href="#peta/lka/${id}" aria-label="Lihat LKA 1 di peta">${i('arrow-up-right')}</a>`:''}
 </div>`:'';
 const name=d.type==='kpw'?`KPw ${d.name}`:d.type==='kas'?`SKMU ${d.name}`:d.name;
 content.innerHTML=`<div class="office-pop-header"><div class="popup-eyebrow"><span class="popup-type-symbol bank-brand-symbol">${bankLogo(d)}</span><span>${d.type==='kpw'?'KANTOR PERWAKILAN BI':d.type==='pusat'?'KANTOR PUSAT BI':'SKMU'}</span></div><h3>${esc(name)}</h3>${mktbiStatuses[d.id]?`<p class="mktbi-popup mktbi-${mktbiStatuses[d.id]}">MKTBI · ${mktbiLevels[mktbiStatuses[d.id]].label}${mktbiDeclarations[d.id]?` · ${mktbiDeclarations[d.id].dateLabel}`: ''}</p>`: ''}<p class="popup-bank">${esc(d.type==='kpw'?d.city:d.type==='pusat'?d.address:d.bank||'Bank pengelola belum tersedia')}${d.bankAttribution ? `<small class="bank-attribution">${esc(d.bankAttribution)}</small>` : ''}</p><div class="popup-meta"><span>${i('map-pin')}${esc(d.region)}</span></div></div>${d.type==='kas'?`<div class="popup-parent"><span>KPw induk</span><button class="popup-parent-network">${esc(d.kpw)} ${i('chevron-right')}</button></div>`:d.type==='kpw'?`<button class="popup-network-button">${i('network')}${childrenOf(data,d.id).length} SKMU${i('chevron-right')}</button>`:''}${lkaRow}${d.type==='kpw'?readiness.popupHtml(d.id):''}${coordinateLabel(d)?`<div class="popup-accuracy coordinate-state ${d.status}"><b></b>${coordinateLabel(d)}</div>`:''}<div class="popup-actions"><button class="popup-detail-button">Lihat detail ${i('arrow-right')}</button><button class="popup-area-button" aria-label="Perbesar titik pada peta">${i('zoom-in')}</button></div>`;
 const hasQgisPreview = d.id === 'KPW-04' && hasSibolgaExport;
 const popupWidth = hasQgisPreview ? Math.min(580,map.getSize().x-36) : 310;
 const popup=L.popup({className:hasQgisPreview?'network-popup qgis-popup':'network-popup',maxHeight:Math.max(100,map.getSize().y-mapPopupPadding()[1]-58),maxWidth:popupWidth,minWidth:hasQgisPreview?popupWidth:250,offset:[0,-12],autoPanPaddingTopLeft:mapPopupPadding(),autoPanPaddingBottomRight:[16,32],keepInView:true,closeButton:true,autoClose:true,closeOnClick:true}).setLatLng(mapCoords(d)).setContent(content);
 popup.on('remove',()=>{if(selected===id&&!document.querySelector('.explorer').classList.contains('detail-open')){selected=null;renderMarkers();}});
 content.querySelector('.popup-network-button')?.addEventListener('click',()=>showFamily(id));content.querySelector('.popup-parent-network')?.addEventListener('click',()=>{const parent=data.find(p=>p.type==='kpw'&&p.name===d.kpw);if(parent)showFamily(parent.id);});
 content.querySelector('.popup-readiness-button')?.addEventListener('click',()=>{location.hash='sarpras/'+id;});
 content.querySelector('.popup-detail-button').onclick=()=>openDetail(id);
 content.querySelector('.popup-area-button').setAttribute('aria-label','Perbesar titik pada peta');
 content.querySelector('.popup-area-button').onclick=()=>{setMapStyle('street');map.flyTo(mapCoords(d),12,{duration:.8});};
 if(hasQgisPreview){
  popup.on('add',()=>{
   popup.getElement().style.setProperty('--qgis-popup-width',popupWidth+'px');
   popup.update();
  });
  mountSibolgaPreview(content,popup);
 }
 popup.openOn(map);document.querySelector('#map-zoom-hint').classList.add('hidden');renderMarkers();refreshIcons();
}
function openDetail(id){const d=data.find(x=>x.id===id);if(!d)return;selected=id;document.querySelector('.explorer').classList.add('detail-open');map.closePopup();if(!panelOpen)setPanel(true);document.querySelector('#directory-list').classList.add('hidden');const detail=document.querySelector('#location-detail');detail.classList.remove('hidden');
 const mapsQuery=d.address?`${d.bank||d.name}, ${d.address}`:`${d.type==='kpw'?'Bank Indonesia '+d.name:(d.bank||'Bank')+' '+d.name} Indonesia`;
 detail.innerHTML=`<div class="detail-nav"><button id="detail-back">${i('arrow-left')}Daftar lokasi</button><button id="detail-close" aria-label="Tutup detail">${i('x')}</button></div><div class="detail-hero"><span class="detail-type-icon bank-brand-symbol ${d.type}">${bankLogo(d)}</span><span class="detail-type ${d.type}">${d.type==='kpw'?'KANTOR PERWAKILAN BI':d.type==='pusat'?'KANTOR PUSAT BI':'SKMU'}</span><h2>${esc(d.name)}</h2><p>${esc(d.type==='kpw'?d.city:d.type==='pusat'?d.address:d.bank||'Bank pengelola belum tersedia')}${d.bankAttribution ? `<small class="bank-attribution">${esc(d.bankAttribution)}</small>` : ''}</p><span class="detail-id">${esc(d.region)}</span></div><div class="detail-content">${mktbiSummary(d.id)}${d.type==='kpw'?readiness.popupHtml(d.id):''}${d.type==='kas'?`<div class="detail-section-title">INFORMASI JARINGAN</div><dl>
 <div><dt>KPw induk</dt><dd>${esc(d.kpw)}</dd></div>
 <div><dt>Bank pengelola</dt><dd>${esc(d.bank||'Belum tersedia')}</dd></div>
 <div class="plafond"><dt>Plafon dalam file sumber</dt><dd>${money(d.plafond)}</dd></div></dl>`:''}<div class="location-certainty coordinate-state ${d.status}">${i('locate-fixed')}<div><strong>${coordinateLabel(d)||'Alamat dan sumber'}</strong><p>${esc(d.address||'Alamat belum tersedia')}</p><details class="location-source-more"><summary>Catatan sumber</summary><p>${esc(d.submissionNotes||'Belum ada catatan tambahan.')}</p></details>${/^https?:\/\//.test(d.sourceUrl)?`<a target="_blank" rel="noopener noreferrer" href="${esc(d.sourceUrl)}">Lihat sumber lokasi ${i('arrow-up-right')}</a>`:''}</div></div><button id="view-area" class="area-button" ${hasCoords(d)?'':'disabled'}>${i('zoom-in')}${hasCoords(d)?'Perbesar lokasi':'Koordinat belum tersedia'}</button><a class="primary-button maps-link" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}">Cari kantor di Google Maps ${i('arrow-up-right')}</a><div class="detail-source">${i('file-spreadsheet')}<div><span>SUMBER DATA</span><p>${esc(d.source)}</p></div></div></div>`;
 detail.querySelector('.popup-readiness-button')?.addEventListener('click',()=>{location.hash='sarpras/'+id;});
 document.querySelector('#view-area').onclick=()=>{if(!hasCoords(d))return;setMapStyle('street');map.flyTo(mapCoords(d),12,{duration:.8});if(matchMedia('(max-width:640px)').matches){document.querySelector('.explorer').classList.remove('detail-open');setPanel(false);document.querySelector('.map-frame').scrollIntoView({behavior:'smooth',block:'center'});}};
 document.querySelector('#detail-back').innerHTML=i('arrow-left')+(directoryParentId?'Kembali ke KPw':'Daftar KPw');document.querySelector('#detail-back').onclick=()=>{closeDetail();render();};document.querySelector('#detail-close').onclick=()=>{closeDetail();render();setPanel(false);};
 const context=document.querySelector('#map-context');context.innerHTML=`<b class="dot ${d.type==='kpw'?'cyan':'amber'}"></b><span>${esc(d.type==='kpw'?'KPw '+d.name:d.name)}<small>${coordinateLabel(d)}</small></span><button id="context-close" aria-label="Hapus pilihan">${i('x')}</button>`;context.classList.remove('hidden');document.querySelector('#context-close').onclick=()=>{closeDetail();render();nationalView(true);};
 if(hasCoords(d))map.flyTo(mapCoords(d),12,{duration:.8});renderMarkers();refreshIcons();
}
function showToast(message){clearTimeout(toastTimer);const toast=document.querySelector('#toast');toast.innerHTML=`${i('check')}<span>${esc(message)}</span>`;toast.classList.remove('hidden');refreshIcons();toastTimer=setTimeout(()=>toast.classList.add('hidden'),4500);}
function openAudit(){lastFocus=document.activeElement;document.querySelector('#audit-modal').classList.remove('hidden');document.querySelector('#audit-close').focus();}
function closeAudit(){document.querySelector('#audit-modal').classList.add('hidden');lastFocus?.focus();}
document.querySelectorAll('[data-type]').forEach(b=>b.onclick=()=>setType(b.dataset.type));document.querySelectorAll('[data-metric]').forEach(b=>b.onclick=()=>setType(b.dataset.metric));
document.querySelector('#search').oninput=e=>{query=e.target.value;render();};document.querySelector('#region').onchange=e=>{region=e.target.value;closeDetail();render();updateViewForRows();};document.querySelector('#clear-filters').onclick=()=>clearFilters();document.querySelector('#coordinate-filter').onchange=e=>{coordinateFilter=e.target.value;closeDetail();render();updateViewForRows();};
document.querySelector('#zoom-in').onclick=()=>map.zoomIn();document.querySelector('#zoom-out').onclick=()=>map.zoomOut();document.querySelector('#reset').onclick=()=>{closeDetail();render();nationalView(true);};document.querySelector('#panel-toggle').onclick=()=>setPanel(!panelOpen);
const layersButton=document.querySelector('#layers');
const lkaButton=document.querySelector('#lka-map-trigger');
const lkaPanel=document.querySelector('#lka-map-panel');
function closeLkaPanel(restoreFocus=false){
 lkaPanel.classList.add('hidden');
 lkaButton.setAttribute('aria-expanded','false');
 if(restoreFocus)lkaButton.closest('details').querySelector('summary').focus({preventScroll:true});
}
function openLkaPanel(){
 mapBrief.close();
 if(panelOpen)setPanel(false);
 toggleDistance(false);
 closeDetail();
 for(const name of ['rainfall','slope','inarisk'])document.querySelector('.'+name+'-panel')?.classList.add('hidden');
 document.querySelector('#inarisk-toggle').setAttribute('aria-expanded','false');
 document.querySelector('#layer-menu').classList.add('hidden');
 layersButton.setAttribute('aria-expanded','false');
 lkaPanel.classList.remove('hidden');
 lkaButton.setAttribute('aria-expanded','true');
 lkaPanel.querySelector('[data-lka-close]').focus({preventScroll:true});
}
layersButton.onclick=()=>{
 closeLkaPanel();
 const open=!document.querySelector('#layer-menu').classList.toggle('hidden');
 layersButton.setAttribute('aria-expanded',String(open));
};
lkaButton.onclick=()=>{
 if(lkaPanel.classList.contains('hidden'))openLkaPanel();
 else closeLkaPanel(true);
};
document.addEventListener('click',e=>{
 if(!e.target.closest('#lka-map-panel, #lka-map-trigger')) closeLkaPanel();
 if(!e.target.closest('#layer-menu, #layers')){
  document.querySelector('#layer-menu').classList.add('hidden');
  layersButton.setAttribute('aria-expanded','false');
 }
});
document.querySelectorAll('[data-basemap]').forEach(b=>b.onclick=()=>setMapStyle(b.dataset.basemap,true));
['help','map-data-info','validation','data-note','missing-data'].forEach(id=>document.getElementById(id).onclick=openAudit);document.querySelector('#audit-close').onclick=closeAudit;document.querySelector('#audit-done').onclick=closeAudit;document.querySelector('#audit-modal').onclick=e=>{if(e.target.id==='audit-modal')closeAudit();};
document.addEventListener('keydown',e=>{const modalOpen=!document.querySelector('#audit-modal').classList.contains('hidden');if(modalOpen&&e.key==='Tab'){const elements=[...document.querySelectorAll('#audit-modal button')];if(e.shiftKey&&document.activeElement===elements[0]){e.preventDefault();elements.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===elements.at(-1)){e.preventDefault();elements[0].focus();}}if(e.key==='Escape'){if(modalOpen)closeAudit();else if(distanceOpen)toggleDistance(false);else if(selected){closeDetail();render();}else if(panelOpen){if(directoryParentId)showFamily(null);else setPanel(false);}document.querySelector('#layer-menu').classList.add('hidden');layersButton.setAttribute('aria-expanded','false');closeLkaPanel();}if(e.key==='/'&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)&&!modalOpen){e.preventDefault();if(selected)closeDetail();if(!panelOpen)setPanel(true);document.querySelector('#search').focus();}});
const measure=createMapMeasure({map,icon:i,refreshIcons,onToggle:open=>{distanceOpen=open;if(open){mapBrief.close();document.querySelector('.rainfall-panel')?.classList.add('hidden');document.querySelector('.slope-panel')?.classList.add('hidden');document.querySelector('.inarisk-panel')?.classList.add('hidden');document.querySelector('#inarisk-toggle')?.setAttribute('aria-expanded','false');document.querySelector('#layer-menu').classList.add('hidden');if(panelOpen)setPanel(false);}}});
function toggleDistance(open){measure.setOpen(open);}
function showFamily(id){directoryParentId=id;directory.setParent(id);query='';document.querySelector('#search').value='';closeDetail();setPanel(true);render();document.querySelector('#directory-back').focus({preventScroll:true});updateViewForRows();}
const directory=createDirectory({data,icon:i,escape:esc,coordinateLabel,onFamily:showFamily,onLocation:openDetail,onMap:()=>{setPanel(false);updateViewForRows();},onReadiness:id=>{location.hash='sarpras/'+id;},onClose:()=>setPanel(false)});
document.querySelector('#directory-filter-toggle').onclick=()=>{const hidden=document.querySelector('#directory-advanced').classList.toggle('hidden');document.querySelector('#directory-filter-toggle').setAttribute('aria-expanded',String(!hidden));};
const readiness=createReadiness({data,refreshIcons,onMap:id=>{location.hash=id?'peta/'+id:'peta';}});
const simulation=createSimulationWorkspace(data);
const news = createNews({onUpdate: snapshot => watch.update(snapshot)});
const watch = mountNewsWatch({
  map, locations: data, readiness: surveyOfficeSummary,
  onActive: (active, refresh) => news.setMapActive(active, refresh),
});
const showJuknis=mountJuknis(document.querySelector('.app-main'));
mountSiteSearch(data,i,applyWorkspace);
const closeSiteNavigation=bindSiteNavigation();
mountLandscapeCarousel(document.querySelector('.sekar-hero'));
function applyWorkspace(){
 closeLkaPanel();
 closeSiteNavigation();
 const [view,id,subsection]=location.hash.slice(1).split('/');
 const isReadiness=view==='sarpras', isNews=view==='berita', isSummary=view==='ringkasan', isSimulation=view==='simulasi';
 const isJuknis=view==='juknis', isHome=!view||view==='beranda';
 const isMap=!(isReadiness||isNews||isSummary||isSimulation||isJuknis||isHome);
 document.querySelector('#app').classList.toggle('home-view',isHome);
 const home=document.querySelector('#beranda');
 home.hidden=!isHome;
 if(isHome)home.scrollTop=0;
 document.querySelector('.workspace-heading').hidden=isHome||isMap;
 showJuknis(isJuknis);
 for(const [nav,active] of [['home',isHome],['map',isMap],['news',isNews],['readiness',isReadiness],['summary',isSummary],['simulation',isSimulation],['juknis',isJuknis]]){
  const link=document.querySelector('#'+nav+'-nav');
  link.classList.toggle('active',active);
  link.setAttribute('aria-current',active?'page':'false');
 }
 if(isSimulation)simulation.show(id);else simulation.hide();
 watch.setVisible(isMap);
 if(isNews)news.show();else news.hide();
 document.querySelector('#peta').classList.toggle('hidden',!isMap);
 document.querySelector('#monitoring-summary').hidden=!isSummary;
 document.querySelector('.app-main').classList.toggle('readiness-active',isReadiness);
 document.querySelector('.app-main').classList.toggle('map-active',isMap);
 document.querySelector('.map-title h1').textContent=isJuknis?'Referensi Juknis':isSummary?'Ringkasan Pantauan':isNews?'Berita kebencanaan':isReadiness?'Kesiapan Sarpras':isSimulation?'Simulasi Bencana':'Peta Risiko Bencana';
 document.querySelector('.title-tag').innerHTML=i('globe')+(isReadiness?'46 KPw':'Indonesia');
 if(!isMap){
  toggleDistance(false);map.closePopup();
  if(isReadiness)readiness.show(id);else readiness.hide();
 }else{
  readiness.hide();setPanel(false);
  const route=location.hash;
  requestAnimationFrame(()=>{
   if(location.hash!==route)return;
   clearFilters('all',false);
   if(id==='lka'){
    if(lkaByOffice[subsection]?.status==='mapped')lka.locateOffice(subsection);
    else {lka.setFilter(subsection);openLkaPanel();}
   }else if(id&&data.some(d=>d.id===id))openLocation(id);
  });
 }
 refreshIcons();
}
window.addEventListener('hashchange',applyWorkspace);
// A restrained pointer glow on application chrome; map controls keep normal interactions.
if(matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)').matches){let frame;document.addEventListener('pointermove',e=>{if(e.target.closest('.map-frame'))return;cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{document.documentElement.style.setProperty('--pointer-x',e.clientX+'px');document.documentElement.style.setProperty('--pointer-y',e.clientY+'px');});},{passive:true});}
map.on('moveend',()=>{const node=document.querySelector('#map');node.dataset.viewZoom=String(map.getZoom());node.dataset.viewCenter=map.getCenter().lat.toFixed(6)+','+map.getCenter().lng.toFixed(6);renderMarkers();document.querySelector('#map-zoom-hint').classList.toggle('hidden',mapStyle!=='street'||map.getZoom()>=13||!!selected);});
new ResizeObserver(()=>{
 clearTimeout(resizeTimer);
 resizeTimer=setTimeout(()=>{
  if(!mapHasSize())return;
  map.invalidateSize({animate:false});
  // Preserve the geographic center when the map viewport changes size.
  const zoom=map.getZoom();
  map.setMinZoom(Math.min(zoom,nationalZoom()));
  renderMarkers();
 },120);
}).observe(document.querySelector('#map'));
setMapStyle('satellite');render();
function openLayerSettings(target){
 mapBrief.close();
 setPanel(false);
 toggleDistance(false);
 map.closePopup();
 closeLkaPanel();
 document.querySelector('#layer-menu').classList.add('hidden');
 showLayerPanel(target);
}
mountInarisk({map,bounds,refreshIcons,onAbout:openAudit,onOpen:()=>openLayerSettings('inarisk')});
const rainfall=mountRainfall({map,bounds,refreshIcons,onOpen:()=>openLayerSettings('rainfall')});
mountSlope({map,bounds,refreshIcons,onOpen:()=>openLayerSettings('slope')});
const layerPanels=[['rainfall','Hujan'],['slope','Lereng'],['inarisk','Banjir']];
for(const [id] of layerPanels){const panel=document.querySelector('.'+id+'-panel');const tabs=document.createElement('nav');tabs.className='layer-panel-tabs';tabs.setAttribute('aria-label','Pengaturan layer');tabs.innerHTML=layerPanels.map(([target,label])=>`<button data-layer-panel="${target}" aria-current="${target===id}">${label}</button>`).join('');panel.prepend(tabs);}
function showLayerPanel(target){
 document.querySelector('.'+target+'-panel').scrollTop=0;
 for(const [id] of layerPanels)document.querySelector('.'+id+'-panel').classList.toggle('hidden',id!==target);
 document.querySelector('#inarisk-toggle').setAttribute('aria-expanded',String(target==='inarisk'));
}
document.addEventListener('click',event=>{const tab=event.target.closest('[data-layer-panel]');if(tab)showLayerPanel(tab.dataset.layerPanel);});
const consoleMenus=[...document.querySelectorAll('.console-menu')];
for(const menu of consoleMenus) menu.querySelector('summary').addEventListener('click',()=>{
 for(const other of consoleMenus) if(other!==menu) other.open=false;
});
document.addEventListener('click',event=>{
 if(!event.target.closest('.console-menu') || event.target.closest('.console-sheet button')){
  for(const menu of consoleMenus) menu.open=false;
 }
});
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape')return;
 const open=consoleMenus.find(menu=>menu.open);
 if(open){open.open=false;open.querySelector('summary').focus();}
});
mountDisasterCenter({map,trigger:document.querySelector('#disaster-trigger'),
 offices:data.filter(office=>office.type!=='kas').map(office=>({
  id:office.id,name:office.type==='kpw'?'KPw '+office.name:office.name,coords:locationCoords(office),
 })),
});
document.querySelectorAll('#mktbi-highlight button').forEach(button=>{
 button.addEventListener('click',()=>{
  clearFilters('all',false);
  openLocation(button.dataset.officeId);
 });
});
// Older MKTBI cards left their focused office in the URL.
const [initialView,initialOffice]=location.hash.slice(1).split('/');
if(initialView==='peta'&&Object.hasOwn(mktbiStatuses,initialOffice)){
 history.replaceState(history.state,'','#peta');
}
applyWorkspace();
mountInteractionEffects(document.querySelector("#app"));

}
init().catch(error=>{console.error(error);document.querySelector('#app').innerHTML='<div class="load-error"><h1>Peta belum dapat dimuat.</h1><p>Periksa koneksi dan muat ulang halaman.</p><button onclick="location.reload()">Coba lagi</button></div>';});
