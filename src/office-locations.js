import {centralOffice} from './central-office.js';

const regions = {
  Sumatera: ['Aceh','Sumatera Utara','Pematangsiantar','Sibolga','Sumatera Barat','Riau','Kepulauan Riau','Jambi','Sumatera Selatan','Bengkulu','Lampung','Kepulauan Bangka Belitung','Lhokseumawe'],
  Jawa: ['DKI Jakarta','Banten','Jawa Barat','Cirebon','Tasikmalaya','Tegal','Purwokerto','Jawa Tengah','Solo','DI Yogyakarta','Jawa Timur','Malang','Kediri','Jember'],
  Balinusra: ['Bali','Nusa Tenggara Barat','Nusa Tenggara Timur'],
  Kalimantan: ['Kalimantan Barat','Kalimantan Selatan','Kalimantan Tengah','Kalimantan Timur','Balikpapan','Kalimantan Utara'],
};

let pending;

export function loadOfficeLocations() {
  pending ??= fetch('/locations.json',{signal:AbortSignal.timeout(15000)})
    .then(response=>{
      if (!response.ok) throw Error('Data lokasi belum dapat dimuat.');
      return response.json();
    })
    .then(rows=>[...rows.map(office=>{
      if (office.type!=='kpw') return office;
      const region=Object.keys(regions).find(key=>regions[key].includes(office.name)) || 'Sulampua';
      return {...office,region};
    }),centralOffice])
    .catch(error=>{pending=null;throw error;});
  return pending;
}
