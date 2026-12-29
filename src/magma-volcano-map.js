import L from 'leaflet';
import './magma-volcano-map.css';

export const volcanoLevels = [
  {id:4,label:'Awas',roman:'IV',color:'#ff6969'},
  {id:3,label:'Siaga',roman:'III',color:'#ff9b52'},
  {id:2,label:'Waspada',roman:'II',color:'#ffda55'},
  {id:1,label:'Normal',roman:'I',color:'#8bda84'},
];
const interval = 5 * 60_000;
const dateTime = new Intl.DateTimeFormat('id-ID',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Jakarta'});

export function mountMagmaVolcanoMap({map,button,settings}) {
  const panel = document.createElement('section');
  panel.className = 'magma-settings';
  panel.innerHTML = `<strong>Gunung api · MAGMA Indonesia</strong>
    ${volcanoLevels.map(({id,label,roman,color}) => `<label style="--volcano-color:${color}">
      <input type="checkbox" value="${id}" ${id>1?'checked':''}>
      <span class="magma-cone" aria-hidden="true"></span> ${label} (Level ${roman}) <span data-magma-count="${id}"></span>
    </label>`).join('')}
    <p role="status">Aktifkan layer Gunung Api untuk memuat data.</p>
    <a href="https://magma.esdm.go.id/" target="_blank" rel="noopener noreferrer">Sumber MAGMA · PVMBG ↗</a>`;
  settings.append(panel);

  const status = panel.querySelector('[role=status]');
  const levelInputs = [...panel.querySelectorAll('input')];
  const layer = L.layerGroup().addTo(map);
  let snapshot = null;
  let active = false;
  let pending = false;
  let timer;

  function draw() {
    layer.clearLayers();
    if (!active || !snapshot) return;
    const enabled = new Set(levelInputs.filter(input => input.checked).map(input => Number(input.value)));
    for (const volcano of snapshot.volcanoes) {
      if (!enabled.has(volcano.status)) continue;
      const level = volcanoLevels.find(item => item.id === volcano.status);
      const icon = L.divIcon({
        className:'magma-marker',
        html:`<span class="magma-cone" style="--volcano-color:${level.color}" aria-hidden="true"></span>`,
        iconSize:[22,20],iconAnchor:[11,16],
      });
      const title = `G. ${volcano.name} · Level ${level.roman} (${level.label})`;
      const tooltip = document.createElement('span');
      tooltip.textContent = title;
      const popup = document.createElement('div');
      const heading = document.createElement('strong');
      heading.textContent = title;
      const detail = document.createElement('p');
      detail.textContent = [volcano.province,`${volcano.latitude}, ${volcano.longitude}`].filter(Boolean).join(' · ');
      const time = document.createElement('small');
      time.textContent = 'MAGMA · Dicek '+dateTime.format(new Date(snapshot.checkedAt))+' WIB';
      popup.append(heading,detail,time);
      L.marker([volcano.latitude,volcano.longitude],{icon,title,alt:title})
        .bindTooltip(tooltip,{direction:'top',offset:[0,-13]})
        .bindPopup(popup).addTo(layer);
    }
  }

  async function refresh() {
    if (!active || pending || document.hidden) return;
    pending = true;
    if (!snapshot) status.textContent = 'Memuat status MAGMA…';
    try {
      const response = await fetch('/api/magma-volcanoes',{signal:AbortSignal.timeout(12000)});
      if (!response.ok) throw Error();
      snapshot = await response.json();
      for (const level of volcanoLevels) {
        const count = snapshot.volcanoes.filter(volcano=>volcano.status===level.id).length;
        panel.querySelector(`[data-magma-count="${level.id}"]`).textContent = `(${count})`;
      }
      status.textContent = 'Dicek '+dateTime.format(new Date(snapshot.checkedAt))+' WIB · tiap 5 menit';
      draw();
    } catch {
      status.textContent = snapshot
        ? 'Pembaruan gagal · data cek terakhir '+dateTime.format(new Date(snapshot.checkedAt))+' WIB'
        : 'MAGMA belum dapat dihubungi. Akan dicoba ulang.';
    } finally {pending = false;}
  }
  function setActive(value) {
    if (active === value) return;
    active = value;
    button.setAttribute('aria-pressed',String(active));
    clearInterval(timer);
    draw();
    if (active) {
      void refresh();
      timer = setInterval(refresh,interval);
    }
  }
  button.addEventListener('click',()=>setActive(!active));
  levelInputs.forEach(input=>input.addEventListener('change',draw));
  document.addEventListener('visibilitychange',()=>{
    if (!document.hidden && (!snapshot || Date.now()-Date.parse(snapshot.checkedAt)>=interval)) void refresh();
  });
  return {hide:()=>setActive(false)};
}
