import L from 'leaflet';
import survey from './kpw-published-results.json';
import {lkaByOffice, lkaSource, lkaStatuses} from './lka-data.js';

const color = '#e9abfa';
const pointKey = ({office,number}) => office.id+'/'+number;

export function mountLkaMap({map, host, count, offices, coordinates, bounds, icon, onPoints, onLocate, onClose, popupPadding}) {
  const directory = offices.filter(office=>office.type==='kpw' && lkaByOffice[office.id])
    .sort((a,b)=>a.name.localeCompare(b.name,'id'));
  const officesById = new Map(directory.map(office=>[office.id,office]));
  const mapped = directory.flatMap(office=>{
    const {point} = lkaByOffice[office.id];
    return point ? [{office,number:'1',point,source:lkaSource}] : [];
  });
  const template = ['kpw,lka,latitude,longitude'];
  for (const office of directory) {
    const {status} = lkaByOffice[office.id];
    if (status==='none') continue;
    if (status==='pending') template.push(`${office.id},1,,`);
    const answers = survey[office.id]?.answers;
    if (/^2\b/.test(answers?.[17] ?? '') || /^ya\b/i.test(answers?.[20] ?? '')) template.push(`${office.id},2,,`);
    if (/^ya\b/i.test(answers?.[23] ?? '')) template.push(`${office.id},3,,`);
  }

  host.innerHTML = `<header class="lka-directory-head">
    <div class="lka-directory-icon">${icon('map-pin')}</div>
    <div><h2 id="lka-title">Lokasi Kerja Alternatif</h2><p>LKA 1 · ${lkaSource}</p></div>
    <button type="button" data-lka-close aria-label="Tutup direktori LKA">${icon('x')}</button>
  </header>
  <div class="lka-directory-body">
    <div class="lka-status-filters" role="group" aria-label="Filter status LKA">
      ${lkaStatuses.map(({id,label,count})=>`<button type="button" data-lka-status="${id}" aria-pressed="false"><strong>${count}</strong><span>${label}</span></button>`).join('')}
    </div>
    <div class="lka-map-visibility">
      <label><input type="checkbox" checked> Tampilkan titik LKA</label>
      <span><b aria-hidden="true"></b> KPw ke LKA</span>
    </div>
    <label class="lka-search">${icon('search')}<input type="search" placeholder="Cari nama KPw…" aria-label="Cari KPw di direktori LKA"></label>
    <ul class="lka-results" aria-label="Daftar LKA per KPw"></ul>
    <p class="lka-empty" hidden>Tidak ada KPw yang cocok.</p>
    <details class="lka-import">
      <summary>Impor koordinat tambahan</summary>
      <label>Koordinat tambahan (CSV)<input type="file" accept=".csv,text/csv"></label>
      <a download="template-koordinat-lka.csv">Unduh template CSV</a>
      <p role="status">Koordinat impor berlaku selama sesi ini.</p>
    </details>
  </div>`;
  host.querySelector('a').href = 'data:text/csv;charset=utf-8,'+encodeURIComponent(template.join('\r\n'));
  const toggle = host.querySelector('[type="checkbox"]');
  const input = host.querySelector('[type="file"]');
  const search = host.querySelector('[type="search"]');
  const results = host.querySelector('.lka-results');
  const status = host.querySelector('[role="status"]');
  const filters = [...host.querySelectorAll('[data-lka-status]')];
  const layer = L.layerGroup().addTo(map);
  const markers = new Map();
  let points = mapped;
  let visible = new Set();
  let filter = '';
  count.textContent = String(points.length);

  function renderDirectory() {
    const query = search.value.trim().toLocaleLowerCase('id');
    const matches = directory.filter(({name,id})=>
      (!filter || lkaByOffice[id].status===filter) && ('KPw '+name).toLocaleLowerCase('id').includes(query));
    results.replaceChildren(...matches.map(({id,name,region})=>{
      const kind = lkaByOffice[id].status;
      const item = document.createElement('li');
      item.dataset.status = kind;
      const title = document.createElement('strong');
      title.textContent = name;
      const detail = document.createElement('small');
      detail.textContent = region+' · '+lkaStatuses.find(status=>status.id===kind).label;
      const activePoints = points.filter(entry=>entry.office.id===id);
      const heading = document.createElement('div');
      heading.className = 'lka-row-copy';
      heading.append(title,detail);
      item.append(heading);
      const actions = document.createElement('div');
      actions.className = 'lka-row-actions';
      for (const entry of activePoints) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'LKA '+entry.number;
        button.setAttribute('aria-label',`Lihat LKA ${entry.number} · KPw ${name} di peta`);
        button.addEventListener('click',()=>locate(entry));
        actions.append(button);
      }
      if (activePoints.length) item.append(actions);
      return item;
    }));
    host.querySelector('.lka-empty').hidden = matches.length>0;
  }

  function setFilter(next) {
    filter = filters.some(button=>button.dataset.lkaStatus===next) ? next : '';
    for (const button of filters) button.setAttribute('aria-pressed',String(button.dataset.lkaStatus===filter));
    renderDirectory();
  }

  function draw() {
    const openKey = [...markers].find(([,marker])=>marker.isPopupOpen())?.[0];
    layer.clearLayers();
    markers.clear();
    const mappedPoints = toggle.checked ? points.filter(({office})=>visible.has(office.id)) : [];
    onPoints?.(mappedPoints.map(({point})=>point));
    for (const entry of mappedPoints) {
      const {office,number,point,source} = entry;
      const parent = coordinates(office);
      if (parent) L.polyline([parent,point],{
        pane:'officeConnections',className:'kpw-lka-link',color,weight:2,dashArray:'5 5',lineCap:'round',interactive:false,
      }).addTo(layer);
      const title = `LKA ${number} · KPw ${office.name}`;
      const label = document.createElement('strong');
      label.textContent = title;
      const detail = document.createElement('div');
      detail.className = 'lka-point-info';
      const heading = document.createElement('strong');
      heading.textContent = title;
      const coordinate = document.createElement('p');
      coordinate.textContent = point.map(value=>value.toFixed(6)).join(', ');
      const credit = document.createElement('small');
      credit.textContent = source;
      detail.append(heading,coordinate,credit);
      const compact = map.getZoom()<8;
      const marker = L.marker(point,{
        icon:L.divIcon({
          className:'lka-map-marker',
          html:`<span aria-hidden="true">${compact?'LKA':'LKA '+number}</span>`,
          iconSize:compact?[25,17]:[38,25],iconAnchor:compact?[0,23+(number==='1'?0:6)]:[19,13],
        }),
        title,alt:title,zIndexOffset:350,
      });
      marker.on('click',()=>{onClose(false);marker.getPopup().options.autoPanPaddingTopLeft=popupPadding();});
      marker.bindPopup(detail,{
        className:'lka-point-popup',offset:[0,-15],autoPanPaddingTopLeft:popupPadding(),autoPanPaddingBottomRight:[16,32],keepInView:true,
      }).bindTooltip(label,{direction:'top',offset:[0,-18]}).addTo(layer);
      markers.set(pointKey(entry),marker);
    }
    if (openKey) markers.get(openKey)?.openPopup();
  }

  function locate(entry) {
    toggle.checked = true;
    onLocate();
    map.stop().setView(entry.point,Math.max(map.getZoom(),12),{animate:false});
    draw();
    const marker = markers.get(pointKey(entry));
    marker?.openPopup();
    marker?.getPopup().getElement()?.querySelector('.leaflet-popup-close-button')?.focus({preventScroll:true});
  }

  toggle.addEventListener('change',draw);
  host.querySelector('[data-lka-close]').addEventListener('click',()=>onClose(true));
  search.addEventListener('input',renderDirectory);
  for (const button of filters) button.addEventListener('click',()=>setFilter(filter===button.dataset.lkaStatus?'':button.dataset.lkaStatus));
  let compact = map.getZoom()<8;
  map.on('zoomend',()=>{
    if (compact===(map.getZoom()<8)) return;
    compact = !compact;
    draw();
  });

  input.addEventListener('change',async()=>{
    const file = input.files[0];
    if (!file) return;
    try {
      const [header,...lines] = (await file.text()).trim().split(/\r?\n/);
      if (input.files[0]!==file) return;
      if (header.trim()!=='kpw,lka,latitude,longitude') throw Error('Gunakan format template CSV.');
      const next = [];
      const keys = new Set();
      for (const [index,line] of lines.entries()) {
        if (!line.trim()) continue;
        const parts = line.split(',').map(value=>value.trim());
        const [id,number,lat,lng] = parts;
        const office = officesById.get(id);
        const point = [Number(lat),Number(lng)];
        const entry = {office,number,point,source:'CSV impor · sesi ini'};
        if (parts.length===4 && !lat && !lng) continue;
        if (parts.length!==4 || !office || lkaByOffice[id].status==='none' || !/^[1-9]\d*$/.test(number)
          || !lat || !lng || !point.every(Number.isFinite) || !bounds.contains(point) || keys.has(pointKey(entry))) {
          throw Error(`Periksa kode KPw, status LKA, nomor LKA, atau koordinat di baris ${index+2}.`);
        }
        keys.add(pointKey(entry));
        next.push(entry);
      }
      if (!next.length) throw Error('Belum ada koordinat dalam berkas.');
      points = [...mapped.filter(entry=>!keys.has(pointKey(entry))),...next];
      count.textContent = String(points.length);
      status.textContent = `${next.length} koordinat dari CSV dimuat untuk sesi ini.`;
      toggle.checked = true;
      renderDirectory();
      draw();
    } catch (error) {
      if (input.files[0]===file) status.textContent = error.message;
    }
  });

  renderDirectory();
  return {
    update(rows) {
      visible = new Set(rows.filter(office=>office.type==='kpw').map(office=>office.id));
      draw();
    },
    setFilter,
    locateOffice(id) {
      const entry = points.find(({office,number})=>office.id===id && number==='1');
      if (entry) locate(entry);
    },
  };
}
