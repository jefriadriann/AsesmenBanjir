import {fromArrayBuffer} from 'geotiff';

const wcs='https://inarisk1.bnpb.go.id/geoserver/raster/wcs';
const layers=['BANJIR','BANJIRBANDANG','TANAHLONGSOR','GEA','KARHUTLA','KEKERINGAN','CUACAEKSTRIM'];

export function sampleBounds([lat,lon]) {
 const rad=lat*Math.PI/180,earth=6378137,eccentricity=0.08181919084262149;
 const sin=eccentricity*Math.sin(rad);
 const x=earth*lon*Math.PI/180;
 const y=earth*Math.log(Math.tan(Math.PI/4+rad/2)*((1-sin)/(1+sin))**(eccentricity/2));
 return [x-165,y-165,x+165,y+165].map(v=>v.toFixed(3)).join(',');
}

export async function rasterClass(buffer) {
 const image=await (await fromArrayBuffer(buffer)).getImage();
 if(image.getWidth()!==11||image.getHeight()!==11||image.getSamplesPerPixel()!==1) throw Error('Ukuran raster tidak sesuai');
 const pixels=(await image.readRasters({samples:[0]}))[0],nodata=image.getGDALNoData();
 let max=0;
 for(const value of pixels) if(Number.isFinite(value)&&value!==nodata&&value>max) max=value;
 if(max>1.001) throw Error('Indeks di luar skala InaRISK');
 return max>0.666?3:max>0.333?2:max>0?1:0;
}

export async function readOfficeClasses(office) {
 const point=[office.lat,office.lon],bbox=sampleBounds(point);
 const classes=await Promise.all(layers.map(async layer=>{
  const params=new URLSearchParams({service:'WCS',version:'1.0.0',request:'GetCoverage',
   coverage:'raster:INDEKS_BAHAYA_'+layer+'1',bbox,crs:'EPSG:3395',response_crs:'EPSG:3395',
   width:'11',height:'11',format:'GeoTIFF',interpolation:'nearest neighbor'});
  for(let attempt=0;attempt<2;attempt++) {
   try {
    const res=await fetch(wcs+'?'+params,{signal:AbortSignal.timeout(8500),redirect:'error'});
    if(!res.ok)continue;
    return await rasterClass(await res.arrayBuffer());
   }catch{ /* Retry transport and invalid coverage responses once. */ }
  }
  return null;
 }));
 if(classes.every(v=>v===null)) throw Error('Seluruh raster belum tersedia');
 return {id:office.id,point,classes,asOf:new Date().toISOString()};
}
