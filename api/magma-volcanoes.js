const source = 'https://magma.esdm.go.id/_api/home/maps';

export function readMagmaVolcanoes(payload) {
  const rows = payload?.data?.volcanoes;
  if (payload?.success !== true || !Array.isArray(rows) || !rows.length) {
    throw Error('Data gunung api MAGMA tidak tersedia.');
  }
  const ids = new Set();
  return rows.map(({id, name, latitude, longitude, status, province}) => {
    if (typeof id !== 'string' || !id || ids.has(id) || typeof name !== 'string' || !name.trim()
      || !Number.isFinite(latitude) || latitude < -90 || latitude > 90
      || !Number.isFinite(longitude) || longitude < -180 || longitude > 180
      || ![1,2,3,4].includes(status)) throw Error('Format data gunung api MAGMA berubah.');
    ids.add(id);
    return {id,name,latitude,longitude,status,province:typeof province === 'string' ? province : ''};
  });
}

export default async function handler(req,res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow','GET');
    return res.status(405).json({error:'Gunakan GET.'});
  }

  try {
    const response = await fetch(source,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(8000)});
    if (!response.ok) throw Error('MAGMA belum dapat dihubungi.');
    const volcanoes = readMagmaVolcanoes(await response.json());
    res.setHeader('Cache-Control','public, max-age=0, s-maxage=60');
    return res.json({volcanoes,checkedAt:new Date().toISOString()});
  } catch {
    res.setHeader('Cache-Control','no-store');
    return res.status(502).json({error:'Status gunung api MAGMA belum dapat diperbarui.'});
  }
}
