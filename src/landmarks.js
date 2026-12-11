import photos from './landmark-photos.json' with {type:'json'};

const escape = value => String(value).replace(/[&<>"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[char]));
const landmarks = {
  'Banda Aceh': 'BNA',
  Medan: 'MDN',
  Pematangsiantar: 'PMS',
  Sibolga: 'SBG',
  Padang: 'PDG',
  Pekanbaru: 'PBR',
  Batam: 'BTM',
  Jambi: 'JB',
  Palembang: 'PG',
  Bengkulu: 'BN',
  'Bandar Lampung': 'BDL',
  Pangkalpinang: 'PKP',
  Jakarta: 'DKI',
  Serang: 'SR',
  Bandung: 'BD',
  Cirebon: 'CN',
  Tasikmalaya: 'TSM',
  Tegal: 'TGL',
  Purwokerto: 'PWT',
  Semarang: 'SM',
  Surakarta: 'SLO',
  Yogyakarta: 'YK',
  Surabaya: 'SB',
  Malang: 'ML',
  Kediri: 'KD',
  Jember: 'JR',
  Denpasar: 'DPR',
  Mataram: 'MTR',
  Kupang: 'KPA',
  Pontianak: 'PTK',
  Banjarmasin: 'BJM',
  Palangkaraya: 'PLK',
  Samarinda: 'SMR',
  Balikpapan: 'BPP',
  Tarakan: 'TRK',
  Makassar: 'MKS',
  Manado: 'MO',
  Palu: 'PAL',
  Kendari: 'KDI',
  Gorontalo: 'GTO',
  Mamuju: 'MJU',
  Ambon: 'AB',
  Ternate: 'TT',
  Jayapura: 'JAP',
  Manokwari: 'MW',
  Lhokseumawe: 'LSM',
};


export function officeCode(location) {
  return location.type === 'kpw' ? landmarks[location.city] : undefined;
}

export function landmarkLogo(location) {
  const code=officeCode(location);
  if (!code) return '';
  const photo=photos[code];
  if (!photo) return `<span class="landmark-logo" aria-hidden="true"><small>${code}</small></span>`;
  return `<span class="landmark-logo landmark-photo" title="${escape(photo.title)}"><img src="/brand/landmarks/${code.toLowerCase()}.webp" alt="${escape(photo.title)}" width="176" height="176" loading="lazy" decoding="async"></span>`;
}

export function landmarkCredits() {
  const items=Object.values(photos).sort((a,b)=>a.title.localeCompare(b.title,'id'));
  return `<details class="sekar-landscape-credits survey-landmark-credits"><summary>Kredit foto landmark</summary>
    <p>Foto dari Wikimedia Commons dipotong menjadi persegi dan disimpan sebagai WebP.</p>
    <ul>${items.map(({title,source,author,license,licenseUrl})=>`<li><a href="${escape(source)}">${escape(title)}</a> · ${escape(author)} · ${licenseUrl?`<a href="${escape(licenseUrl)}">${escape(license)}</a>`:escape(license)}</li>`).join('')}</ul></details>`;
}
