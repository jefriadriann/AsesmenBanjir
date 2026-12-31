import {mountHighlight} from './highlight.js';
import {ArrowRight, ArrowUpRight, Bell, BookOpen, ChevronDown, CloudRain, Download, Layers, LayoutDashboard, Map as MapIcon, MapPin, Menu, Network, Newspaper, Pause, Play, Search, ShieldCheck, Siren, X, createIcons} from 'lucide';
import {siteMasthead, siteLanding, bindSiteNavigation} from './site-shell.js';
import {mountLandscapeCarousel} from './site-landscapes.js';
import {loadOfficeLocations} from './office-locations.js';
import './fonts.css';
import './style.css';
import './site-shell.css';

const icons={ArrowRight,ArrowUpRight,Bell,BookOpen,ChevronDown,CloudRain,Download,Layers,LayoutDashboard,Map:MapIcon,MapPin,Menu,Network,Newspaper,Pause,Play,Search,ShieldCheck,Siren,X};
const icon=(name)=>`<i data-lucide="${name}"></i>`;
const app=document.querySelector('#app');
app.innerHTML=`${siteMasthead(icon)}<div class="app-main">${siteLanding({icon})}
  <section class="workspace-loader" hidden aria-label="Status halaman">
    <p role="status"></p><button type="button">Coba lagi</button>
  </section></div>`;
createIcons({icons});

const landing=document.querySelector('#beranda');
const loader=document.querySelector('.workspace-loader');
landing.addEventListener('scroll',()=>{
  app.classList.toggle('home-scrolled',landing.scrollTop>32);
},{passive:true});
const toolsStatus=document.createElement('p');
toolsStatus.className='site-tool-status';
toolsStatus.setAttribute('role','status');
toolsStatus.hidden=true;
document.querySelector('.masthead-actions').append(toolsStatus);
const status=loader.querySelector('p');
const retry=loader.querySelector('button');
const closeSiteNavigation=bindSiteNavigation();
mountLandscapeCarousel(landing.querySelector('.sekar-hero'));
landing.querySelector('.sekar-explore').onclick=()=>{
  const heading=landing.querySelector('#sekar-about-title');
  heading.focus({preventScroll:true});
  heading.closest('section').scrollIntoView({
    behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',
  });
};

let loadingWorkspace, workspaceRoute, loadingSearch;
const isHome=()=>['','beranda'].includes(location.hash.slice(1).split('/')[0]);
mountHighlight(isHome);

function loadWorkspace() {
  loadingWorkspace ??= Promise.all([import('./main.js'),loadOfficeLocations()])
    .then(([{mountWorkspace},data])=>{
      workspaceRoute=mountWorkspace({data,closeSiteNavigation});
      loader.hidden=true;
    })
    .catch(error=>{loadingWorkspace=null;throw error;});
  return loadingWorkspace;
}

function applyInitialRoute() {
  if (workspaceRoute) return;
  const home=isHome();
  toolsStatus.hidden=true;
  app.classList.toggle('home-view',home);
  landing.hidden=!home;
  document.querySelector('#home-nav').setAttribute('aria-current',home?'page':'false');
  loader.hidden=home;
  if (home) return;
  status.textContent='Memuat halaman…';
  retry.hidden=true;
  loadWorkspace().catch(()=>{
    if (isHome()) return;
    status.textContent='Halaman belum dapat dimuat. Periksa koneksi dan coba lagi.';
    retry.hidden=false;
  });
}

function openWhenReady(button, load) {
  if (button.getAttribute('aria-busy')==='true') return;
  button.setAttribute('aria-busy','true');
  toolsStatus.hidden=true;
  load().then(open=>open()).catch(()=>{
    toolsStatus.textContent='Fitur belum dapat dimuat. Coba buka kembali.';
    toolsStatus.hidden=false;
  }).finally(()=>button.removeAttribute('aria-busy'));
}

const search=document.querySelector('#site-search-trigger');
function openSearch() {
  openWhenReady(search,()=>{
    loadingSearch ??= Promise.all([import('./site-search.js'),loadOfficeLocations()])
      .then(([{mountSiteSearch},data])=>{
        const open=mountSiteSearch(data,icon,()=>workspaceRoute?.());
        createIcons({icons});
        return open;
      })
      .catch(error=>{loadingSearch=null;throw error;});
    return loadingSearch;
  });
}
search.addEventListener('click',openSearch);
document.addEventListener('keydown',event=>{
  if (!(event.ctrlKey||event.metaKey)||event.key.toLowerCase()!=='k'||document.querySelector('dialog[open]:not(#site-search-dialog)')) return;
  event.preventDefault();
  openSearch();
});

const alerts=document.querySelector('#disaster-trigger');
alerts.addEventListener('click',()=>{
  if (!workspaceRoute) openWhenReady(alerts,()=>loadWorkspace().then(()=>()=>alerts.onclick()));
});
retry.addEventListener('click',applyInitialRoute);
window.addEventListener('hashchange',applyInitialRoute);
applyInitialRoute();
