import L from 'leaflet';
import survey from './kpw-published-results.json';

const color = '#e9abfa';
// Public building POI confirmed against the facility name and street in the survey.
const publicPoints = [
  {id:'KPW-30',number:'1',point:[-0.02169,109.33786],source:'Esri · Bank Indonesia Lama, Jl. Rahadi Usman 1'},
];

export function mountLkaMap({map, host, count, offices, coordinates, bounds, onPoints}) {
  const officesById = new Map(offices.filter(office => office.type === 'kpw').map(office => [office.id, office]));
  const template = ['kpw,lka,latitude,longitude'];
  for (const [id, office] of officesById) {
    const answers = survey[id]?.answers;
    if (!/^\d/.test(answers?.[17] ?? '')) continue;
    template.push(`${office.id},1,,`);
    if (/^2\b/.test(answers[17]) || /^ya\b/i.test(answers[20])) template.push(`${office.id},2,,`);
    if (/^ya\b/i.test(answers[23])) template.push(`${office.id},3,,`);
  }

  const link = document.createElement('a');
  link.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(template.join('\r\n'));
  link.download = 'template-koordinat-lka.csv';
  link.textContent = 'Unduh template CSV';
  const panel = document.createElement('section');
  panel.className = 'lka-layer-settings';
  panel.innerHTML = `<label><input type="checkbox" checked> Tampilkan LKA <span aria-hidden="true"></span></label>
    <label>Impor koordinat LKA (CSV)<input type="file" accept=".csv,text/csv"></label>
    <p role="status">Belum ada koordinat LKA. Impor CSV untuk menampilkan titik pada sesi ini.</p>`;
  panel.append(link);
  host.append(panel);
  const toggle = panel.querySelector('[type="checkbox"]');
  const input = panel.querySelector('[type="file"]');
  const status = panel.querySelector('[role="status"]');
  const layer = L.layerGroup().addTo(map);
  const mapped = publicPoints.map(({id,...entry}) => ({...entry,office:officesById.get(id)})).filter(entry => entry.office);
  let points = mapped;
  count.textContent = String(points.length);
  status.textContent = `${points.length} titik dari peta publik. Impor CSV untuk menambah koordinat pada sesi ini.`;
  let visible = new Set();

  function draw() {
    layer.clearLayers();
    const mappedPoints = toggle.checked ? points.filter(({office})=>visible.has(office.id)) : [];
    onPoints?.(mappedPoints.map(({point})=>point));
    for (const {office, number, point, source} of mappedPoints) {
      const parent = coordinates(office);
      if (parent) L.polyline([parent, point], {
        pane: 'officeConnections', color, weight: 1.7, dashArray: '5 5', interactive: false,
      }).addTo(layer);
      const label = document.createElement('strong');
      label.textContent = `LKA ${number} · KPw ${office.name}`;
      const icon = L.divIcon({
        className:'lka-map-marker',
        html:'<span aria-hidden="true">LKA</span>',
        iconSize:[28,23],iconAnchor:[14,11],
      });
      const marker = L.marker(point, {icon,title:label.textContent,alt:label.textContent});
      if (source) {
        const detail = document.createElement('p');
        detail.textContent = `${label.textContent} · ${source}`;
        marker.bindPopup(detail);
      }
      marker.bindTooltip(label,{direction:'top',offset:[0,-12]}).addTo(layer);
    }
  }
  toggle.onchange = draw;

  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      const [header, ...lines] = (await file.text()).trim().split(/\r?\n/);
      if (input.files[0] !== file) return;
      if (header.trim() !== 'kpw,lka,latitude,longitude') throw Error('Gunakan format template CSV.');
      const next = [];
      const keys = new Set();
      for (const [index, line] of lines.entries()) {
        if (!line.trim()) continue;
        const parts = line.split(',').map(value => value.trim());
        const [id, number, lat, lng] = parts;
        const office = officesById.get(id);
        const point = [Number(lat), Number(lng)];
        const key = `${id}/${number}`;
        if (parts.length === 4 && !lat && !lng) continue;
        if (parts.length !== 4 || !office || !/^[1-9]\d*$/.test(number) || !lat || !lng
          || !point.every(Number.isFinite) || !bounds.contains(point) || keys.has(key)) {
          throw Error(`Periksa kode KPw, nomor LKA, atau koordinat di baris ${index + 2}.`);
        }
        keys.add(key);
        next.push({office,number,point});
      }
      if (!next.length) throw Error('Belum ada koordinat dalam berkas.');
      points = [...mapped.filter(({office,number})=>!keys.has(`${office.id}/${number}`)),...next];
      count.textContent = String(points.length);
      status.textContent = `${points.length} titik LKA tampil. Koordinat tambahan berlaku untuk sesi ini.`;
      toggle.checked = true;
      draw();
    } catch (error) {
      if (input.files[0] === file) status.textContent = error.message;
    }
  };

  return rows => {
    visible = new Set(rows.filter(office => office.type === 'kpw').map(office => office.id));
    draw();
  };
}
