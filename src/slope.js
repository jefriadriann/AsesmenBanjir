import L from 'leaflet';
import './slope.css';
import {createTerrainSlope} from './slope-terrain.js';
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function mountSlope({map,bounds,refreshIcons,onOpen}){
 const button=document.createElement('button');button.id='slope-toggle';button.setAttribute('aria-label','Kemiringan lahan');button.title='Kemiringan lahan';button.setAttribute('aria-pressed','false');button.innerHTML='<i data-lucide="mountain"></i><span>Kemiringan lahan</span>';document.querySelector('#assessment-layer-buttons').insertBefore(button, document.querySelector('#rainfall-toggle'));
 const panel=document.createElement('section');panel.className='slope-panel hidden';panel.setAttribute('aria-label','Legenda kemiringan lahan');panel.innerHTML='<div class="slope-head"><h2>Kemiringan lahan</h2><button id="slope-close" aria-label="Tutup legenda kemiringan"><i data-lucide="x"></i></button></div><label class="risk-layer-check"><input type="checkbox" id="slope-visible">Tampilkan kemiringan lahan</label><div id="slope-status" role="status">Aktifkan lapisan untuk menampilkan kemiringan lahan.</div><div id="slope-legend"></div><label class="slope-opacity">Opasitas<span id="slope-opacity-value">100%</span><input id="slope-opacity" aria-label="Opasitas kemiringan lahan" type="range" min="0" max="100" value="100"></label><div id="slope-source"></div><button id="slope-retry" class="slope-retry hidden">Coba hubungkan lagi</button>';document.querySelector('.map-frame').append(panel);
 map.createPane('slopeOverlay');map.getPane('slopeOverlay').style.zIndex=480;map.getPane('slopeOverlay').style.pointerEvents='none';let layer=null,desired=false,generation=0,source=null;
 const visible=panel.querySelector('#slope-visible');
 const status=panel.querySelector('#slope-status');const write=(message,error=false)=>{status.textContent=message;status.classList.toggle('error',error);panel.querySelector('#slope-retry').classList.toggle('hidden',!error);};
 const legend=panel.querySelector('#slope-legend');
 const sourcePanel=panel.querySelector('#slope-source');
 const opacity=()=>Number(panel.querySelector('#slope-opacity').value)/100;
 const active=value=>{
  button.classList.toggle('active',value);
  button.setAttribute('aria-pressed',String(value));
 };
 let sourceRequest;
 function loadSource(){
  sourceRequest ??= fetch('/slope-source.json',{signal:AbortSignal.timeout(12000)})
   .then(response=>{if(!response.ok)throw Error();return response.json();})
   .then(metadata=>{
    source=metadata;
    legend.innerHTML=source.legend.map(item=>`<div><b style="background:${escape(item.color)}"></b><span>${escape(item.label)}</span></div>`).join('');
   })
   .catch(error=>{sourceRequest=null;throw error;});
  return sourceRequest;
 }

 function showSource(fallback){
  sourcePanel.innerHTML=fallback
   ? '<span>Elevasi Mapzen / AWS Terrain Tiles</span><p>Perkiraan lereng dari tile elevasi publik. Ketelitian bergantung pada tingkat zoom dan sumber elevasi.</p><a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener noreferrer">Sumber Terrain Tiles ↗</a>'
   : `<span>${escape(source.sourceName)} · ${escape(source.resolution)}</span><p>${escape(source.sensor)}</p><div><a href="${escape(source.catalogUrl)}" target="_blank" rel="noopener noreferrer">Sumber NASADEM ↗</a><a href="${escape(source.scriptUrl)}" target="_blank" rel="noopener noreferrer">Script Earth Engine ↗</a></div><details><summary>Metode</summary><p>${escape(source.method)}</p></details>`;
 }
 function disable(closePanel=true){desired=false;visible.checked=false;generation++;layer?.remove();layer=null;active(false);write('Lapisan kemiringan dinonaktifkan.');if(closePanel)panel.classList.add('hidden');}

 function attach(candidate, token, fallback) {
  if (token!==generation) return;
  layer?.remove(); layer=candidate;
  let failed=false,hasImage=false;
  showSource(fallback);
  active(false);
  write(fallback?'Memuat elevasi cadangan…':'Memuat warna kemiringan…');
  candidate.on('loading',()=>{failed=false;hasImage=false;});
  candidate.on('tileerror',()=>{failed=true;});
  candidate.on('tileload',({tile})=>{
   if(token!==generation||layer!==candidate) return;
   if(fallback ? tile.dataset.terrain!=='drawn' : tile.src.startsWith('data:')) return;
   hasImage=true; active(true);
  });
  candidate.on('load',()=>{
   if(token!==generation||layer!==candidate) return;
   if(failed&&!hasImage&&!fallback){
    queueMicrotask(()=>{if(token===generation&&layer===candidate) startFallback(token);});
   }else if(failed){
    active(hasImage);
    write(hasImage?'Sebagian tile kemiringan gagal dimuat.':'Sumber elevasi cadangan gagal dimuat.',true);
   }else{
    write(fallback?'Lapisan aktif · perkiraan dari elevasi cadangan':'Lapisan aktif · kemiringan dalam persen');
   }
  });
  candidate.addTo(map);
 }

 async function startFallback(token){
  if(token!==generation) return;
  layer?.remove(); layer=null; active(false); showSource(true); write('Menghubungkan sumber elevasi cadangan…');
  try{
   const response=await fetch('/rainfall/boundary.geojson',{signal:AbortSignal.timeout(12000)});
   if(!response.ok)throw Error();
   const boundary=await response.json();
   if(token!==generation)return;
   attach(createTerrainSlope({boundary,legend:source.legend,bounds,opacity:opacity()}),token,true);
  }catch{
   if(token===generation)write('Sumber elevasi cadangan belum dapat dimuat.',true);
  }
 }

 async function enable(openPanel=true){
  const token=++generation;desired=true;visible.checked=true;
  if(openPanel){panel.classList.remove('hidden');onOpen?.();}
  write('Menghubungkan lapisan…');
  try {await loadSource();}
  catch {if(token===generation)write('Keterangan sumber belum dapat dimuat.',true);return;}
  if(token!==generation)return;
  try{
   const response=await fetch('/api/slope?mode=config',{signal:AbortSignal.timeout(12000)});
   if(!response.ok)throw Error();
   const config=await response.json();
   if(token!==generation)return;
   if(!config.available){await startFallback(token);return;}
   const probe=await fetch('/api/slope?mode=tile&z=5&x=25&y=16',{signal:AbortSignal.timeout(4500)});
   if(token!==generation)return;
   if(!probe.ok||!probe.headers.get('content-type')?.startsWith('image/')){
    await startFallback(token);return;
   }
   const candidate=L.tileLayer('/api/slope?mode=tile&z={z}&x={x}&y={y}',{pane:'slopeOverlay',bounds,noWrap:true,maxZoom:19,keepBuffer:2,updateWhenIdle:true,updateWhenZooming:false,opacity:opacity(),attribution:'NASADEM NASA/USGS · Google Earth Engine'});
   attach(candidate,token,false);
  }catch{await startFallback(token);}
 }

 button.onclick=()=>{if(desired)disable();else enable();};visible.onchange=()=>{if(visible.checked)enable(false);else disable(false);};panel.querySelector('#slope-close').onclick=()=>panel.classList.add('hidden');panel.querySelector('#slope-retry').onclick=()=>enable();panel.querySelector('#slope-opacity').oninput=e=>{panel.querySelector('#slope-opacity-value').textContent=e.target.value+'%';layer?.setOpacity(Number(e.target.value)/100);};
 refreshIcons();return {disable,closePanel(){panel.classList.add('hidden');}};
}
