import {officeCode} from './landmarks.js';
import {lkaByOffice} from './lka-data.js';

const pages = [
  ['Peta Risiko Bencana','peta','Peta jaringan, layer risiko, dan wilayah koordinasi'],
  ['Lokasi Kerja Alternatif','peta/lka','Direktori LKA dan status koordinat'],
  ['Ringkasan Pantauan','ringkasan','Peringatan dan kondisi bencana'],
  ['Berita Bencana','berita','Kejadian dan berita kebencanaan'],
  ['Kesiapan Sarpras','sarpras','Peralatan dan kesiapan gedung per KPw'],
  ['Simulasi Bencana','simulasi','Pelaksanaan dan pelaporan ke DMR'],
  ['Referensi Juknis','juknis','Petunjuk teknis penanggulangan bencana'],
  ['Beranda','beranda','Tentang SEKAR BENCANA'],
];
const normalized = text => text.toLocaleLowerCase('id').normalize('NFKD')
  .replace(/\p{Diacritic}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();

export function mountSiteSearch(locations, icon, onCurrentRoute) {
  const button=document.querySelector('#site-search-trigger');
  const dialog=document.createElement('dialog');
  dialog.id='site-search-dialog';
  dialog.className='site-search-dialog';
  dialog.setAttribute('aria-labelledby','site-search-title');
  dialog.innerHTML=`<div class="site-search-card">
    <header><h2 id="site-search-title">Cari di SEKAR</h2>
      <button type="button" data-site-search-close aria-label="Tutup pencarian">${icon('x')}</button>
    </header>
    <label class="site-search-input">${icon('search')}
      <input type="search" placeholder="Cari halaman, KPw, SKMU, atau LKA…" aria-label="Cari halaman atau lokasi" autocomplete="off" autofocus>
      <kbd>Esc</kbd>
    </label>
    <div class="site-search-results"></div>
  </div>`;
  document.querySelector('#app').append(dialog);
  const input=dialog.querySelector('input');
  const results=dialog.querySelector('.site-search-results');
  const pageItems=pages.map(([title,route,description])=>({title,href:'#'+route,description,search:normalized(title+' '+description)}));
  const mapItems=locations.map(location=>{
    const title=location.type==='kpw'?'KPw '+location.name : location.type==='kas'?'SKMU '+location.name : location.name;
    const description=[location.city,location.region].filter(Boolean).join(' · ');
    return {title,href:'#peta/'+location.id,description,search:normalized([
      title, description, location.id,location.type==='kpw'?officeCode(location):location.bank,
    ].filter(Boolean).join(' '))};
  });
  const lkaItems=locations.filter(location=>lkaByOffice[location.id]?.status==='mapped').map(location=>{
    const title='LKA 1 · KPw '+location.name;
    return {title,href:'#peta/lka/'+location.id,description:location.region,
      search:normalized(title+' '+location.city+' '+officeCode(location))};
  });
  const groups=[['Halaman',pageItems],['Lokasi di peta',mapItems],['Titik LKA',lkaItems]];

  function draw() {
    const query=normalized(input.value);
    const words=query.split(' ').filter(Boolean);
    results.replaceChildren();
    const visibleGroups=!query ? groups.slice(0,1) : words.includes('lka') ? groups : groups.slice(0,2);
    for (const [label,items] of visibleGroups) {
      const hits=items.filter(item=>words.every(word=>item.search.includes(word))).slice(0,8);
      if (!hits.length) continue;
      const heading=document.createElement('h3');
      heading.textContent=label;
      const list=document.createElement('ul');
      for (const {title,href,description} of hits) {
        const item=document.createElement('li');
        const link=document.createElement('a');
        const name=document.createElement('strong');
        const detail=document.createElement('small');
        link.href=href;
        name.textContent=title;
        detail.textContent=description;
        link.append(name,detail);
        item.append(link);
        list.append(item);
      }
      results.append(heading,list);
    }
    if (!results.childElementCount) {
      const empty=document.createElement('p');
      empty.textContent='Tidak ada hasil. Coba nama kantor, kota, atau halaman lain.';
      results.append(empty);
    }
    results.scrollTop=0;
  }

  function open() {
    if(dialog.open)return;
    input.value='';
    draw();
    dialog.showModal();
  }
  button.addEventListener('click',open);
  dialog.querySelector('[data-site-search-close]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{
    const link=event.target.closest('.site-search-results a');
    if(event.target===dialog || link) dialog.close();
    // Reopen a dismissed office popup when its route is already selected.
    if(link?.hash===location.hash&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey){
      event.preventDefault();
      onCurrentRoute();
    }
  });
  input.addEventListener('input',draw);
  input.addEventListener('keydown',event=>{
    if(event.key!=='Enter') return;
    event.preventDefault();
    results.querySelector('a')?.click();
  });
  document.addEventListener('keydown',event=>{
    if(!(event.ctrlKey||event.metaKey)||event.key.toLowerCase()!=='k')return;
    if(document.querySelector('dialog[open]:not(#site-search-dialog)'))return;
    event.preventDefault();
    open();
  });
}
