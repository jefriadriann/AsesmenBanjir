import L from 'leaflet';
import './road-analysis.css';

const endpoint = import.meta.env.VITE_OSRM_CAR_URL || 'https://routing.openstreetmap.de/routed-car/route/v1/driving';
const number = new Intl.NumberFormat('id-ID', {maximumFractionDigits: 1});
const distance = meters => meters < 1000 ? `${number.format(Math.round(meters))} m` : `${number.format(meters / 1000)} km`;
function travelTime(seconds) {
  const minutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours} jam ${minutes % 60} menit` : `${minutes} menit`;
}

function pathOf(geometry) {
  return (geometry?.coordinates ?? []).map(([lng, lat]) => [lat, lng]);
}

function roadSections(steps) {
  const sections = [];
  for (const step of steps) {
    const path = pathOf(step.geometry);
    if (step.distance <= 0 || path.length < 2) continue;
    const label = step.name?.trim() || step.ref?.trim() || 'Ruas tanpa nama di OpenStreetMap';
    const previous = sections.at(-1);
    if (previous?.label === label) {
      previous.paths.push(path);
      previous.distance += step.distance;
    } else {
      sections.push({label, paths:[path], distance:step.distance});
    }
  }
  return sections;
}

export function mountRoadAnalysis({map, data, hasOfficeCoords, locationCoords, trigger, onOpen}) {
  const branches = new Map();
  for (const office of data) {
    if (office.type !== 'kas' || !hasOfficeCoords(office)) continue;
    if (!branches.has(office.kpw)) branches.set(office.kpw, []);
    branches.get(office.kpw).push(office);
  }
  const offices = data.filter(office => office.type === 'kpw' && hasOfficeCoords(office) && branches.has(office.name))
    .sort((a, b) => a.name.localeCompare(b.name, 'id'));

  const panel = document.createElement('section');
  panel.id = 'road-analysis';
  panel.hidden = true;
  panel.setAttribute('aria-labelledby', 'road-analysis-title');
  panel.innerHTML = `<header><h2 id="road-analysis-title">Analisis Jalan</h2><button type="button" data-road-close aria-label="Sembunyikan Analisis Jalan">×</button></header>
    <form>
      <label>Cari KPw atau kota<input id="road-origin-search" type="search" placeholder="Contoh: Aceh atau Banda Aceh" autocomplete="off" aria-controls="road-origin"></label>
      <label>Dari KPw<select id="road-origin" required></select></label>
      <label>Ke SKMU<select id="road-destination" required></select></label>
      <button class="road-submit" type="submit">Cari rute berkendara</button>
    </form>
    <p class="road-status" role="status"></p>
    <div class="road-result" hidden>
      <div class="road-metrics"><strong></strong><span></span></div>
      <details class="road-sections"><summary>Ruas yang dilalui</summary><ol></ol></details>
      <div class="road-actions"><button type="button" data-road-fit>Lihat seluruh rute</button><button type="button" data-road-clear>Hapus rute</button></div>
      <p class="road-note">Pakai Lapisan risiko untuk tinjau ruas yang dilalui. Estimasi rute belum memperhitungkan lalu lintas, penutupan jalan, atau dampak bencana.</p>
      <p class="road-note">Rute <a href="https://routing.openstreetmap.de/" target="_blank" rel="noopener noreferrer">OSRM / OpenStreetMap</a></p>
    </div>`;
  map.getContainer().parentElement.append(panel);
  const originSearch = panel.querySelector('#road-origin-search');
  const origin = panel.querySelector('#road-origin');
  const destination = panel.querySelector('#road-destination');
  const form = panel.querySelector('form');
  const submit = form.querySelector('button');
  const result = panel.querySelector('.road-result');
  const status = panel.querySelector('.road-status');
  const list = result.querySelector('ol');

  map.createPane('roadAnalysis').style.zIndex = '535';
  const drawing = L.layerGroup().addTo(map);
  const lineOptions = {pane:'roadAnalysis', interactive:false};
  let controller, routeLine, sectionLine;
  function filterOrigins() {
    const previous=origin.value;
    const terms=originSearch.value.toLocaleLowerCase('id').trim().split(/\s+/);
    const matches=offices.filter(office=>{
      const name=`KPw ${office.name} ${office.city ?? ''}`.toLocaleLowerCase('id');
      return terms.every(term=>name.includes(term));
    });
    origin.replaceChildren(
      new Option(matches.length ? 'Pilih KPw' : 'KPw tidak ditemukan', ''),
      ...matches.map(office=>new Option(`KPw ${office.name}`,office.id)),
    );
    if(matches.some(office=>office.id===previous)) origin.value=previous;
    origin.disabled=!matches.length;
    if(origin.value!==previous){clear();fillDestinations();}
  }

  function fillDestinations() {
    const office = offices.find(entry => entry.id === origin.value);
    const options = [...(branches.get(office?.name) ?? [])].sort((a, b) => a.name.localeCompare(b.name, 'id'));
    destination.replaceChildren(...options.map(entry => new Option(entry.name, entry.id)));
    destination.disabled=!options.length;
    submit.disabled = !options.length;
  }

  function clear() {
    controller?.abort();
    controller = null;
    drawing.clearLayers();
    routeLine = sectionLine = null;
    result.hidden = true;
    list.replaceChildren();
    status.textContent = '';
    submit.disabled = !destination.value;
  }

  function fit(bounds, maxZoom = 15) {
    const compact = map.getSize().x <= 700;
    const panelSpace = panel.hidden ? 0 : (compact ? panel.offsetHeight : panel.offsetWidth) + 24;
    map.fitBounds(bounds, {
      paddingTopLeft:[24, compact ? 165 : 145],
      paddingBottomRight:compact ? [24, Math.min(panelSpace + 32, map.getSize().y * .44)] : [panelSpace + 32, 45],
      maxZoom,
      animate:false,
    });
  }

  function display(route, from, to) {
    const path = pathOf(route.geometry);
    if (path.length < 2 || !Number.isFinite(route.distance) || !Number.isFinite(route.duration)) throw Error('Rute jalan belum tersedia untuk pasangan lokasi ini.');
    L.polyline(path,{...lineOptions,color:'#12254b',weight:9,opacity:.93}).addTo(drawing);
    routeLine = L.polyline(path,{...lineOptions,color:'#42d1ff',weight:5,opacity:.98}).addTo(drawing);
    for (const [point, label, color] of [[from,'A','#14658a'],[to,'B','#a63a36']]) {
      L.marker(point,{pane:'roadAnalysis',interactive:false,keyboard:false,icon:L.divIcon({
        className:'road-endpoint',html:`<span style="--road-point:${color}">${label}</span>`,iconSize:[23,23],iconAnchor:[11,11],
      })}).addTo(drawing);
    }
    result.querySelector('strong').textContent=distance(route.distance);
    result.querySelector('.road-metrics span').textContent=travelTime(route.duration);
    const sections=roadSections(route.legs.flatMap(leg => leg.steps));
    const details=result.querySelector('details');
    details.hidden=!sections.length;
    details.open=false;
    for (const section of sections) {
      const item=document.createElement('li');
      const button=document.createElement('button');
      button.type='button';
      button.textContent=`${section.label} · ${distance(section.distance)}`;
      button.onclick=()=>{
        sectionLine?.remove();
        sectionLine=L.polyline(section.paths,{...lineOptions,color:'#ffe18a',weight:7}).addTo(drawing);
        fit(sectionLine.getBounds(),17);
      };
      item.append(button);
      list.append(item);
    }
    result.hidden=false;
    fit(routeLine.getBounds().extend(from).extend(to));
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const office=offices.find(entry => entry.id===origin.value);
    const branch=branches.get(office?.name)?.find(entry => entry.id===destination.value);
    if (!office || !branch) return;
    clear();
    const active=new AbortController();
    controller=active;
    submit.disabled=true;
    status.textContent='Mencari rute jalan…';
    const from=locationCoords(office);
    const to=locationCoords(branch);
    const coordinates=[from,to].map(([lat,lng])=>`${lng},${lat}`).join(';');
    try {
      const response=await fetch(`${endpoint}/${coordinates}?steps=true&geometries=geojson&overview=full`,{
        signal:AbortSignal.any([active.signal,AbortSignal.timeout(15000)]),
      });
      const payload=await response.json().catch(()=>null);
      if (active.signal.aborted) return;
      if (['NoRoute','NoSegment'].includes(payload?.code)) {
        throw Error('Rute jalan belum tersedia untuk pasangan lokasi ini.');
      }
      if (!response.ok || !payload?.routes?.length) throw Error('Layanan rute belum dapat dihubungi. Coba lagi.');
      display(payload.routes[0],from,to);
      status.textContent='';
      panel.scrollTop=result.offsetTop-12;
    } catch (error) {
      if (active.signal.aborted) return;
      status.textContent=error.name==='TimeoutError' || error instanceof TypeError
        ? 'Layanan rute belum dapat dihubungi. Coba lagi.'
        : error.message;
    } finally {
      if (controller===active) {
        controller=null;
        submit.disabled=false;
      }
    }
  });

  filterOrigins();
  fillDestinations();
  originSearch.addEventListener('input',filterOrigins);
  originSearch.addEventListener('keydown',event=>{
    if(event.key!=='Enter')return;
    event.preventDefault();
    if(origin.options.length!==2) return;
    origin.selectedIndex=1;
    origin.dispatchEvent(new Event('change'));
    destination.focus();
  });
  origin.addEventListener('change',()=>{clear();fillDestinations();});
  destination.addEventListener('change',clear);
  panel.querySelector('[data-road-clear]').onclick=()=>{clear();submit.focus();};
  panel.querySelector('[data-road-fit]').onclick=()=>{
    sectionLine?.remove();
    sectionLine=null;
    if(routeLine)fit(routeLine.getBounds());
  };
  function setOpen(open) {
    panel.hidden=!open;
    trigger.setAttribute('aria-expanded',String(open));
  }
  function close() {
    setOpen(false);
    trigger.closest('details')?.querySelector('summary').focus({preventScroll:true});
  }
  panel.querySelector('[data-road-close]').onclick=close;
  panel.addEventListener('keydown',event=>{
    if(event.key==='Escape'){
      event.stopPropagation();
      close();
    }
  });
  trigger.onclick=()=>{
    onOpen();
    setOpen(true);
    originSearch.focus({preventScroll:true});
  };
  return {hide:()=>setOpen(false)};
}
