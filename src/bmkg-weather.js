import L from 'leaflet';

export const bmkgSeverity = {
 Extreme:{label:'Ekstrem',color:'#ef4444'},
 Severe:{label:'Berat',color:'#f97316'},
 Moderate:{label:'Sedang',color:'#facc15'},
 Minor:{label:'Ringan',color:'#22c55e'},
};
const unspecified={label:'Tingkat belum tersedia',color:'#a9bdcd'};
const refreshInterval=120000;
let latest, receivedAt=0, pending;

export function loadBmkgAlerts() {
 if(latest&&Date.now()-receivedAt<45000)return Promise.resolve(latest);
 pending??=fetch('/api/bmkg-alerts',{signal:AbortSignal.timeout(27000)})
  .then(async response=>{
   if(!response.ok)throw Error('Sumber BMKG belum dapat dihubungi.');
   const snapshot=await response.json();
   if(!Array.isArray(snapshot.items)||!Number.isFinite(Date.parse(snapshot.checkedAt)))throw Error('Data BMKG tidak lengkap.');
   latest=snapshot;
   receivedAt=Date.now();
   return latest;
  }).finally(()=>{pending=null;});
 return pending;
}

export function addBmkgWeather({map,update}) {
 const renderer=L.canvas({pane:'monevWeather'});
 const layer=L.layerGroup([],{attribution:'Peringatan dini BMKG (CAP)'}).addTo(map);
 let snapshot, key, disposed=false, failed=false;
 let lastRequest=0, loading=false;
 const clock=new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit'});

 function draw() {
  const now=Date.now();
  const areas=(snapshot?.items||[]).filter(item=>item.start<=now&&now<item.end&&item.polygons?.length);
  const next=JSON.stringify(areas.map(item=>[item.id,item.level,item.end]));
  if(next!==key){
   key=next;
   layer.clearLayers();
   for(const item of areas){
    const {color}=bmkgSeverity[item.level]||unspecified;
    L.polygon(item.polygons.map(ring=>[ring]),{renderer,pane:'monevWeather',interactive:false,color,weight:1.6,fillOpacity:.22}).addTo(layer);
   }
  }
  let message='Memuat peringatan BMKG…';
  if(snapshot){
   message=areas.length?`${areas.length} area peringatan aktif · diperiksa ${clock.format(new Date(snapshot.checkedAt))} WIB`:'Tidak ada area peringatan aktif pada pemeriksaan terakhir.';
   if(failed)message+=' Pembaruan terakhir gagal.';
   else if(snapshot.incomplete)message+=' Sebagian dokumen belum dimuat.';
  }
  if(failed&&!snapshot)message='Sumber BMKG belum dapat dihubungi.';
  update({hasImage:areas.length>0,failed:failed&&!snapshot,message});
 }

 async function refresh() {
  if(disposed||loading)return;
  loading=true;
  lastRequest=Date.now();
  try {
   snapshot=await loadBmkgAlerts();
   failed=false;
  } catch {failed=true;}
  finally {
   loading=false;
   if(!disposed)draw();
  }
 }

 function tick() {
  if(disposed)return;
  draw();
  if(!document.hidden&&map.getContainer().offsetWidth&&Date.now()-lastRequest>=refreshInterval)void refresh();
 }

 const timer=setInterval(tick,15000);
 document.addEventListener('visibilitychange',tick);
 void refresh();
 return ()=>{
  disposed=true;
  clearInterval(timer);
  document.removeEventListener('visibilitychange',tick);
  layer.clearLayers();
  layer.remove();
  renderer.remove();
 };
}
