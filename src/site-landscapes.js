import additions from './landscape-additions.json';

const landscapes = [
  {id:'bromo', title:'Gunung Bromo', region:'Jawa Timur', position:'63%', author:'Jakub Hałun', source:'Bromo,_Semeru,_Batok_-_view_of_Tengger_caldera,_East_Java,_Indonesia,_20220820_0711_9515.jpg'},
  {id:'wayag', title:'Kepulauan Wayag', region:'Raja Ampat', position:'57%', author:'Rolandandika', source:'Wayag_Island.jpg'},
  {id:'jatiluwih', title:'Terasering Jatiluwih', region:'Bali', position:'66%', author:'Anggabuana', source:'Jatiluwih_Rice_Terrace_-_Subak_Jatiluwih_07.jpg'},
  {id:'padar', title:'Pulau Padar', region:'Nusa Tenggara Timur', position:'72%', author:'Aavisena', source:'Green_green_grass_of_Padar_Island_,_Indonesia.jpg'},
  {id:'tumpak-sewu', title:'Air Terjun Tumpak Sewu', region:'Jawa Timur', position:'54%', author:'Muhyiddin', source:'Tumpak_sewu_waterfall.jpg'},
  ...additions,
];
const interval = 3500;
const escape = value => String(value).replace(/[&<>"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[char]));
const asset = (id,width) => `/brand/landscapes/${id}-${width}.webp`;

export function landscapeBackground() {
  return `<div class="sekar-hero-landscapes" aria-hidden="true">
    ${landscapes.map(({id,position},index)=>`<img class="sekar-hero-image${index===0?' is-active':''}" style="--landscape-position:${position}"
      data-landscape="${id}" alt="" width="3840" height="2160" decoding="async" sizes="100vw" fetchpriority="${index===0?'high':'low'}">`).join('')}
  </div>`;
}

export function landscapeControls(icon) {
  const {title,region}=landscapes[0];
  return `<div class="sekar-landscape-controls" role="group" aria-label="Foto pemandangan Indonesia">
    <div class="sekar-landscape-caption">${icon('map-pin')}<div><strong data-landscape-title>${title}</strong><small data-landscape-region>${region}</small></div></div>
    <div class="sekar-landscape-buttons">
      ${landscapes.map(({title},index)=>`<button type="button" data-landscape-select="${index}" aria-pressed="${index===0}" aria-label="Tampilkan ${title}" title="${title}"><span aria-hidden="true"></span></button>`).join('')}
      <button type="button" class="sekar-landscape-playback" data-landscape-playback aria-label="Jeda pergantian foto">
        <span data-landscape-pause-icon>${icon('pause')}</span><span data-landscape-play-icon hidden>${icon('play')}</span>
      </button>
    </div>
  </div>`;
}

export function landscapeCredits() {
  return `<details class="sekar-landscape-credits">
    <summary>Kredit foto beranda</summary>
    <ul>${landscapes.map(({title,author,source,license='CC BY-SA 4.0',licenseUrl='https://creativecommons.org/licenses/by-sa/4.0/'})=>{
      const href=source.startsWith('https://')?source:'https://commons.wikimedia.org/wiki/File:'+source;
      return `<li><a href="${escape(href)}">${escape(title)}</a> · ${escape(author)} · <a href="${escape(licenseUrl)}">${escape(license)}</a></li>`;
    }).join('')}</ul>
    <p>Foto dari Wikimedia Commons dipotong ke rasio 16:9 dan disimpan sebagai WebP.</p>
  </details>`;
}

export function mountLandscapeCarousel(hero) {
  const images=[...hero.querySelectorAll('[data-landscape]')];
  const buttons=[...hero.querySelectorAll('[data-landscape-select]')];
  const title=hero.querySelector('[data-landscape-title]');
  const region=hero.querySelector('[data-landscape-region]');
  const playback=hero.querySelector('[data-landscape-playback]');
  const pauseIcon=playback.querySelector('[data-landscape-pause-icon]');
  const playIcon=playback.querySelector('[data-landscape-play-icon]');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const pending=new Map();
  const unavailable=new Set();
  let active=0;
  let requestId=0;
  let timer, changeTimer, releaseTimer;
  let visible=false;
  let playing=!motion.matches;

  function load(index) {
    if (!pending.has(index)) {
      const image=images[index];
      const {id}=landscapes[index];
      image.srcset=[960,1920,3840].map(width=>asset(id,width)+' '+width+'w').join(', ');
      image.src=asset(id,1920);
      pending.set(index,image.decode().then(()=>{
        unavailable.delete(index);
        return true;
      },()=>{
        pending.delete(index);
        unavailable.add(index);
        return false;
      }));
    }
    return pending.get(index);
  }

  function releaseUnused() {
    clearTimeout(releaseTimer);
    for (const [index] of pending) {
      if (index===active) continue;
      images[index].classList.remove('is-outgoing');
      images[index].removeAttribute('srcset');
      images[index].removeAttribute('src');
      pending.delete(index);
    }
  }

  function schedule() {
    clearTimeout(timer);
    clearTimeout(changeTimer);
    if (!playing || !visible || document.hidden) return;
    const next=buttons.map((_,offset)=>(active+offset+1)%images.length)
      .find(index=>index!==active&&!unavailable.has(index));
    if (next===undefined) return;
    timer=setTimeout(()=>{load(next);},1600);
    changeTimer=setTimeout(()=>show(next,true),interval);
  }

  async function show(index,automatic=false) {
    clearTimeout(timer);
    clearTimeout(changeTimer);
    clearTimeout(releaseTimer);
    const request=++requestId;
    const ready=await load(index);
    if(request!==requestId) return;
    if(ready && index!==active && (!automatic || (playing && visible && !document.hidden))) {
      images.forEach((image,i)=>{
        image.classList.toggle('is-outgoing',i===active);
        image.classList.toggle('is-active',i===index);
      });
      buttons[active].setAttribute('aria-pressed','false');
      buttons[index].setAttribute('aria-pressed','true');
      title.textContent=landscapes[index].title;
      region.textContent=landscapes[index].region;
      active=index;
    }
    // Keep the outgoing image only for the duration of the crossfade.
    if (motion.matches) releaseUnused();
    else releaseTimer=setTimeout(releaseUnused,1200);
    schedule();
  }

  function setPlaying(enabled) {
    playing=enabled;
    playback.setAttribute('aria-label',playing?'Jeda pergantian foto':'Putar foto otomatis');
    pauseIcon.hidden=!playing;
    playIcon.hidden=playing;
    schedule();
  }

  buttons.forEach((button,index)=>button.addEventListener('click',()=>{
    setPlaying(false);
    show(index);
  }));
  playback.addEventListener('click',()=>setPlaying(!playing));
  motion.addEventListener('change',event=>setPlaying(!event.matches));
  document.addEventListener('visibilitychange',schedule);
  new IntersectionObserver(([entry])=>{
    visible=entry.intersectionRatio>=.15;
    if(visible)load(active).then(schedule);
    else {clearTimeout(timer);clearTimeout(changeTimer);}
  },{threshold:.15}).observe(hero);
  setPlaying(playing);
}
