import './map-brief.css';

const monitoredLayers = [
  ['inarisk-toggle','Banjir · InaRISK','risk'],
  ['jrc-flood-toggle','Banjir sungai · Copernicus','risk'],
  ['slope-toggle','Kemiringan lahan','risk'],
  ['rainfall-toggle','Prakiraan hujan','risk'],
  ['news-map-toggle','Berita bencana','incident'],
  ['volcano-map-toggle','Gunung api · MAGMA','incident'],
];
const number = new Intl.NumberFormat('id-ID',{maximumFractionDigits:1});
const distanceLabel = meters => meters < 1000 ? number.format(meters)+' m' : number.format(meters/1000)+' km';
const coordinateNumber = new Intl.NumberFormat('id-ID',{maximumFractionDigits:3});
const coordinate = (value, positive, negative) => coordinateNumber.format(Math.abs(value))+'° '+(value<0?negative:positive);

export function mountMapBrief({map, icon, temporaryOffices, onOffice, onOpen}) {
  const panel = document.querySelector('#map-brief');
  const trigger = document.querySelector('#map-brief-trigger');
  const explorer = panel.closest('.explorer');
  panel.innerHTML = `
    <header class="brief-head">
      <div class="brief-head-icon">${icon('compass')}</div>
      <div><h2 id="map-brief-title">Analisis area</h2><span data-brief-position></span></div>
      <button type="button" data-brief-close aria-label="Tutup analisis area">${icon('x')}</button>
    </header>
    <div class="brief-switch" role="group" aria-label="Isi analisis area">
      <button type="button" aria-pressed="true" data-brief-section="network">${icon('network')}Jaringan</button>
      <button type="button" aria-pressed="false" data-brief-section="layers">${icon('layers')}Lapisan &amp; legenda</button>
    </div>
    <div class="brief-body">
      <section data-brief-panel="network">
        <p class="brief-scope" data-brief-scope></p>
        <div class="brief-nearby">
          <h3>KPw terdekat</h3><p>Jarak lurus dari tengah peta</p>
          <ul data-brief-nearby></ul>
          <p data-brief-empty hidden>Belum ada KPw berkoordinat kantor dalam cakupan ini.</p>
        </div>
        <details class="brief-gks"><summary>${icon('landmark')} Kantor sementara ${icon('chevron-down')}</summary>
          <p>${temporaryOffices.join(', ')}</p>
        </details>
      </section>
      <section data-brief-panel="layers" hidden>
        <div class="brief-basemap">${icon('map')}<div><small>Peta dasar</small><strong data-brief-basemap></strong></div></div>
        <h3>Lapisan aktif</h3>
        <ul class="brief-layers" data-brief-layers></ul>
        <p data-brief-no-layers hidden>Aktifkan lapisan melalui menu Lapisan risiko atau Kejadian bencana.</p>
        <h3>Garis jaringan</h3>
        <ul class="brief-line-legend">
          <li><span class="brief-line skmu"></span>KPw ke SKMU</li>
          <li><span class="brief-line estimate"></span>Jalur SKMU dengan titik perkiraan</li>
          <li><span class="brief-line lka"></span>KPw ke LKA</li>
        </ul>
        <p>Legenda tiap lapisan tersedia di panel pengaturannya.</p>
      </section>
    </div>`;

  const position = panel.querySelector('[data-brief-position]');
  const list = panel.querySelector('[data-brief-nearby]');
  const empty = panel.querySelector('[data-brief-empty]');
  const layers = panel.querySelector('[data-brief-layers]');
  const tabs = [...panel.querySelectorAll('[data-brief-section]')];
  const views = [...panel.querySelectorAll('[data-brief-panel]')];
  const layerStates = [
    ...monitoredLayers.map(([id,label,kind])=>({id,label,kind})),
    {id:'monev-count',label:'Lapisan Monev InaRISK',kind:'risk'},
  ];
  let rows = [];
  let scope = 'Seluruh Indonesia';
  let base = 'Peta satelit';
  let frame = 0;
  let nearbyKey = '';

  function updateLayers() {
    const active = layerStates.filter(({id})=>{
      const control=document.getElementById(id);
      return id==='monev-count' ? Boolean(control?.textContent.trim()) : control?.getAttribute('aria-pressed')==='true';
    });
    layers.replaceChildren(...active.map(({label,id,kind})=>{
      const item=document.createElement('li');
      item.dataset.kind=kind;
      const text=id==='monev-count'?document.getElementById(id).textContent.trim():'';
      item.textContent=text ? `${label} · ${text}` : label;
      return item;
    }));
    panel.querySelector('[data-brief-no-layers]').hidden=active.length>0;
    panel.querySelector('[data-brief-basemap]').textContent=base;
  }

  function updateNetwork() {
    const center=map.getCenter();
    const extent=map.getBounds();
    position.textContent=`${coordinate(center.lat,'LU','LS')} · ${coordinate(center.lng,'BT','BB')}`;
    const nearest=[];
    for (const {office, point, approximate} of rows) {
      if (!extent.contains(point)) continue;
      if (office.type==='kpw' && !approximate) nearest.push({office,meters:map.distance(center,point)});
    }
    panel.querySelector('[data-brief-scope]').textContent=scope;
    const closest=nearest.sort((a,b)=>a.meters-b.meters).slice(0,3);
    const key=closest.map(({office,meters})=>`${office.id}/${distanceLabel(meters)}`).join('|');
    if (key!==nearbyKey) {
      nearbyKey=key;
      const focused=list.contains(document.activeElement)?document.activeElement.dataset.briefOffice:null;
      list.replaceChildren(...closest.map(({office,meters})=>{
        const item=document.createElement('li');
        const button=document.createElement('button');
        button.type='button';
        button.dataset.briefOffice=office.id;
        const name=document.createElement('span');
        name.textContent=office.name;
        const distance=document.createElement('small');
        distance.textContent=distanceLabel(meters);
        button.append(name,distance);
        item.append(button);
        return item;
      }));
      if(focused) list.querySelector(`[data-brief-office="${CSS.escape(focused)}"]`)?.focus({preventScroll:true});
    }
    empty.hidden=closest.length>0;
  }

  function schedule() {
    if (frame || panel.hidden || !map.getContainer().offsetWidth) return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      if (panel.hidden || !map.getContainer().offsetWidth) return;
      updateNetwork();
      updateLayers();
    });
  }

  function setOpen(open) {
    panel.hidden=!open;
    explorer.classList.toggle('brief-open',open);
    trigger.setAttribute('aria-expanded',String(open));
    if (open) schedule();
  }

  trigger.addEventListener('click',()=>{
    if (panel.hidden) {
      onOpen();
      setOpen(true);
    } else setOpen(false);
  });
  panel.querySelector('[data-brief-close]').addEventListener('click',()=>{
    setOpen(false);
    trigger.focus({preventScroll:true});
  });
  panel.addEventListener('keydown',event=>{
    if (event.key==='Escape') {
      setOpen(false);
      trigger.focus({preventScroll:true});
      event.stopPropagation();
    }
  });
  list.addEventListener('click',event=>{
    const button=event.target.closest('[data-brief-office]');
    if (button) onOffice(button.dataset.briefOffice);
  });
  for (const tab of tabs) tab.addEventListener('click',()=>{
    tabs.forEach(item=>item.setAttribute('aria-pressed',String(item===tab)));
    views.forEach(view=>{view.hidden=view.dataset.briefPanel!==tab.dataset.briefSection;});
  });
  map.on('moveend resize',schedule);
  const layerObserver=new MutationObserver(schedule);
  layerObserver.observe(document.querySelector('.map-console'),{subtree:true,childList:true,attributes:true,attributeFilter:['aria-pressed']});
  const monev=document.querySelector('.map-frame');
  const overlayObserver=new MutationObserver(records=>{
    if (records.some(record=>record.target.id==='monev-count')) schedule();
  });
  overlayObserver.observe(monev,{subtree:true,childList:true});
  setOpen(matchMedia('(min-width: 1280px) and (min-height: 660px)').matches);

  return {
    close:()=>setOpen(false),
    setRows(next,nextScope) { rows=next;scope=nextScope;schedule(); },
    setBase(next) { base=next;schedule(); },
  };
}
