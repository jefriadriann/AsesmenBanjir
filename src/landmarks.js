// Regional symbols for the 46 KPw in the location directory.
const landmarks = {
  'Banda Aceh': ['Masjid Raya Baiturrahman', '🕌', 'BNA'],
  Medan: ['Istana Maimun', '🏰', 'MDN'],
  Pematangsiantar: ['Patung Dewi Kwan Im', '🏯', 'PMS'],
  Sibolga: ['Pulau Poncan', '🏝️', 'SBG'],
  Padang: ['Jembatan Siti Nurbaya', '🌉', 'PDG'],
  Pekanbaru: ['Balai Adat Melayu Riau', '🏛️', 'PBR'],
  Batam: ['Jembatan Barelang', '🌉', 'BTM'],
  Jambi: ['Candi Muaro Jambi', '🛕', 'JB'],
  Palembang: ['Jembatan Ampera', '🌉', 'PG'],
  Bengkulu: ['Benteng Marlborough', '🏰', 'BN'],
  'Bandar Lampung': ['Menara Siger', '🏛️', 'BDL'],
  Pangkalpinang: ['Museum Timah Indonesia', '🏛️', 'PKP'],
  Jakarta: ['Monumen Nasional', '🗼', 'DKI'],
  Serang: ['Masjid Agung Banten', '🕌', 'SR'],
  Bandung: ['Gedung Sate', '🏛️', 'BD'],
  Cirebon: ['Keraton Kasepuhan', '🏯', 'CN'],
  Tasikmalaya: ['Gunung Galunggung', '🌋', 'TSM'],
  Tegal: ['Menara Air Tegal', '🗼', 'TGL'],
  Purwokerto: ['Gunung Slamet', '🌋', 'PWT'],
  Semarang: ['Lawang Sewu', '🏛️', 'SM'],
  Surakarta: ['Keraton Surakarta', '🏯', 'SLO'],
  Yogyakarta: ['Tugu Yogyakarta', '🗼', 'YK'],
  Surabaya: ['Monumen Suro dan Boyo', '🦈', 'SB'],
  Malang: ['Alun-Alun Tugu Malang', '⛲', 'ML'],
  Kediri: ['Monumen Simpang Lima Gumul', '🏛️', 'KD'],
  Jember: ['Tanjung Papuma', '🏖️', 'JR'],
  Denpasar: ['Monumen Bajra Sandhi', '🛕', 'DPR'],
  Mataram: ['Taman Mayura', '🛕', 'MTR'],
  Kupang: ['Pantai Lasiana', '🏖️', 'KPA'],
  Pontianak: ['Tugu Khatulistiwa', '🌐', 'PTK'],
  Banjarmasin: ['Pasar Terapung Lok Baintan', '🛶', 'BJM'],
  Palangkaraya: ['Jembatan Kahayan', '🌉', 'PLK'],
  Samarinda: ['Islamic Center Samarinda', '🕌', 'SMR'],
  Balikpapan: ['Pantai Kemala', '🏖️', 'BPP'],
  Tarakan: ['Kawasan Konservasi Mangrove dan Bekantan', '🐒', 'TRK'],
  Makassar: ['Benteng Rotterdam', '🏰', 'MKS'],
  Manado: ['Bunaken', '🐠', 'MO'],
  Palu: ['Teluk Palu', '🌊', 'PAL'],
  Kendari: ['Jembatan Teluk Kendari', '🌉', 'KDI'],
  Gorontalo: ['Benteng Otanaha', '🏰', 'GTO'],
  Mamuju: ['Pulau Karampuang', '🏝️', 'MJU'],
  Ambon: ['Gong Perdamaian Dunia', '🔔', 'AB'],
  Ternate: ['Gunung Gamalama', '🌋', 'TT'],
  Jayapura: ['Jembatan Youtefa', '🌉', 'JAP'],
  Manokwari: ['Pulau Mansinam', '🏝️', 'MW'],
  Lhokseumawe: ['Waduk Pusong', '🌊', 'LSM'],
};

export function officeCode(location) {
  return location.type === 'kpw' ? landmarks[location.city]?.[2] : undefined;
}

export function landmarkLogo(location) {
  const landmark = location.type === 'kpw' ? landmarks[location.city] : null;
  if (!landmark) return '';
  const [name, symbol, city] = landmark;
  return `<span class="landmark-logo" role="img" aria-label="${name}" title="${name}"><span aria-hidden="true">${symbol}</span><small aria-hidden="true">${city}</small></span>`;
}
