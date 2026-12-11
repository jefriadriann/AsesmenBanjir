// Papua Barat has returned to Normal Stabil. Only elevated statuses are listed here.
export const mktbiStatuses = {};

export const mktbiLevels = {
  watch: {label:'Normal Waspada', rank:1},
  alert: {label:'Normal Siaga', rank:2},
  crisis: {label:'Ditengarai Krisis', rank:3},
};

export function highestMktbiStatus(locations) {
  return locations.reduce((highest,{id}) => {
    const status = mktbiStatuses[id];
    return (mktbiLevels[status]?.rank ?? 0) > (mktbiLevels[highest]?.rank ?? 0) ? status : highest;
  }, '');
}

export const mktbiDeclarations = {
  'KPW-45': {
    effectiveAt: '2026-12-03T10:30:00+09:00',
    dateLabel: '3 Desember 2026, 10.30 WIT',
    headline: 'Gangguan akses dan layanan kas di wilayah Manokwari dan Sorong.',
    incident: 'Pada 1–2 Desember 2026, pemalangan jalan dan kerusuhan dilaporkan di Sorong dan sekitarnya. Sejak 2 Desember, gangguan juga terjadi di beberapa titik di Manokwari. Formulir menyebut dugaan kaitan dengan informasi yang beredar tentang insiden di Kendari sebagai informasi awal.',
    rationale: 'Akses pegawai dan kendaraan operasional terganggu, dan layanan SKMU di Sorong dan Sorong Selatan terhenti saat penetapan. Kantor BI di Arfai terpantau aman. Risiko gangguan susulan dan dampaknya terhadap distribusi uang menjadi alasan kesiapsiagaan.',
    source: 'Formulir Deklarasi Penetapan Status PMK Kelembagaan KPwBI Papua Barat, 3 Desember 2026',
  },
};
