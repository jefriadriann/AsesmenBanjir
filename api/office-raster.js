import {getCache} from '@vercel/functions';
import {readOfficeClasses} from '../lib/office-raster.js';
import {webgisUrl} from '../lib/webgis-summary.js';

let directory, directoryUntil=0;
const pending=new Map();
async function getOffices() {
 if(!directory||Date.now()>directoryUntil) {
  directoryUntil=Date.now()+3600_000;
  directory=fetch(webgisUrl+'data/kantor_bi.json',{signal:AbortSignal.timeout(6000)})
   .then(async res=>{if(!res.ok)throw Error();return (await res.json()).kantor;})
   .catch(error=>{directory=null;throw error;});
 }
 return directory;
}

export default async function handler(req,res) {
 if(req.method!=='GET') return res.status(405).end();
 const id=new URL(req.url,'https://localhost').searchParams.get('id');
 if(!/^[a-z0-9_-]{1,48}$/i.test(id||'')) return res.status(400).json({error:'Pilih kantor BI.'});
 try{
  const office=(await getOffices()).find(o=>o.id===id);
  if(!office)return res.status(404).json({error:'Kantor tidak terdaftar di WebGIS BI.'});
  const cache=getCache({namespace:'office-wcs-v1'});
  const key=[id,office.lat,office.lon].join(',');
  let data=await cache.get(key).catch(()=>null);
  if(!data) {
   if(!pending.has(key)) pending.set(key,readOfficeClasses(office).then(async value=>{
    await cache.set(key,value,{ttl:value.classes.every(Number.isInteger)?86400:300}).catch(()=>{});
    return value;
   }).finally(()=>pending.delete(key)));
   data=await pending.get(key);
  }
  res.setHeader('Cache-Control','public, max-age=0, s-maxage='+(data.classes.every(Number.isInteger)?86400:300));
  return res.status(200).json(data);
 }catch{res.setHeader('Cache-Control','no-store');return res.status(503).json({error:'Raster InaRISK untuk kantor ini belum tersedia.'});}
}
