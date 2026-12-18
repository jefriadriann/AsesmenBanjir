import offices from './lka-kpw.json';

export const lkaByOffice = offices;
export const lkaSource = 'Rekap LKA KPw';
export const lkaStatuses = [
  {id:'mapped',label:'Terpetakan'},
  {id:'pending',label:'Perlu konfirmasi'},
  {id:'none',label:'Tidak memiliki LKA'},
].map(status=>({
  ...status,
  count:Object.values(offices).filter(office=>office.status===status.id).length,
}));
