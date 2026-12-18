import './news.css';
import {BMKG_SOURCE, NEWS_REFRESH_MS, NEWS_REFRESH_MINUTES, NEWS_SOURCES, NEWS_TOPICS, classifyIncident, comparePublicationDate, filterNews, selectHeadlines} from './news-data.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]));
const date = value => new Intl.DateTimeFormat('id-ID', {dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta'}).format(new Date(value)) + ' WIB';
const PAGE_SIZE = 36;
const photoTopics = new Set(NEWS_TOPICS.map(item => item.id));
const referencePhoto = topic => `/news/${photoTopics.has(topic) ? topic : 'flood'}.webp`;
const sourceKinds = new Map([...NEWS_SOURCES, BMKG_SOURCE].map(item => [item.id, item.kind]));
export function createNews({onUpdate = () => {}} = {}) {
  const host = document.createElement('section');
  host.id = 'news-workspace'; host.className = 'news-workspace hidden';
  host.setAttribute('aria-label', 'Berita kebencanaan');
  document.querySelector('.app-main').append(host);
  let data = null, loading = false, query = '', topic = 'all', source = 'all', timer, error = '';
  let mapActive = false, limit = PAGE_SIZE, retryAt = 0;
  const deadline = () => data ? Date.parse(data.nextRefreshAt) || Date.parse(data.fetchedAt) + NEWS_REFRESH_MS : 0;
  const nextCheck = () => retryAt || deadline();
  const visible = () => !document.hidden && (mapActive || !host.classList.contains('hidden'));

  function articleCard(article, headline = false) {
    const tags = article.topics || [];
    const tag = NEWS_TOPICS.find(value => value.id === tags[0]);
    const reference = referencePhoto(tags[0]);
    return `<article class="news-card ${headline ? 'news-headline' : 'news-row'}">
      ${headline ? `<a href="${esc(article.url)}" target="_blank" rel="noopener noreferrer" class="news-picture" tabindex="-1" aria-hidden="true">
        <img src="${esc(reference)}" data-source-image="${esc(article.image || '')}" alt="" loading="eager" referrerpolicy="no-referrer">
        <span class="news-headline-number">Foto arsip</span>
      </a>` : ''}
      <div class="news-copy"><div class="news-source">${esc(article.source)}${sourceKinds.get(article.sourceId) ? `<small>${esc(sourceKinds.get(article.sourceId))}</small>` : ''}${article.via === 'Google News' ? '<small>via Google News</small>' : ''}</div>
        <h2><a href="${esc(article.url)}" target="_blank" rel="noopener noreferrer">${esc(article.title)}</a></h2>
        ${headline && article.summary ? `<p>${esc(article.summary)}</p>` : ''}
        ${headline && tag ? `<div class="news-tags"><span>${esc(tag.label)}</span></div>` : ''}
        <footer>${article.stale ? '<span class="news-stale">Salinan terakhir</span>' : ''}<time datetime="${esc(article.publishedAt)}">${esc(date(article.publishedAt))}</time><a href="${esc(article.url)}" target="_blank" rel="noopener noreferrer" aria-label="Baca ${esc(article.title)} di ${esc(article.source)}">Baca berita ↗</a></footer>
      </div></article>`;
  }
  function cards() {
    const items = filterNews(data.items, {query, topic, source}).sort(comparePublicationDate);
    const headlines = selectHeadlines(items);
    const selected = new Set(headlines.map(article => article.url));
    const rest = items.filter(article => !selected.has(article.url));
    host.querySelector('#news-newest-article').textContent = items.length
      ? `Artikel terbaru terbit ${date(items[0].publishedAt)}` : '';
    host.querySelector('#news-result-count').textContent = `${items.length} berita sesuai filter`;
    host.querySelector('#news-headline-caption').textContent = `Dipilih berdasarkan dampak, kebaruan, dan keragaman kejadian`;
    host.querySelector('#news-headlines').innerHTML = headlines.map(article => articleCard(article, true)).join('');
    host.querySelector('#news-grid').innerHTML = rest.slice(0, limit).map(article => articleCard(article)).join('');
    const more = host.querySelector('#news-more');
    more.classList.toggle('hidden', rest.length <= limit);
    more.textContent = `Tampilkan lebih banyak (${Math.max(0, rest.length - limit)} tersisa)`;
    host.querySelector('#news-empty').classList.toggle('hidden', items.length > 0);
    host.querySelector('#news-latest-heading').classList.toggle('hidden', rest.length === 0);
    for (const image of host.querySelectorAll('img[data-source-image]')) {
      if (!image.dataset.sourceImage) continue;
      const source = new Image();
      source.referrerPolicy = 'no-referrer';
      source.src = image.dataset.sourceImage;
      source.decode().then(() => {
        if (!image.isConnected) return;
        image.src = source.src;
        image.nextElementSibling.textContent = new URL(source.src).hostname === 'data.bmkg.go.id' ? 'Peta BMKG' : 'Foto sumber';
      }).catch(() => { /* Keep the archive photo if the publisher image fails. */ });
    }
  }
  function render() {
    onUpdate({data, loading, error});
    if (host.classList.contains('hidden')) return;
    const failedSources = data?.sources?.filter(item => item.status === 'unavailable') || [];
    host.innerHTML = `<div class="news-heading"><div><span class="news-eyebrow">SEKAR BENCANA</span><h1>Berita kebencanaan</h1><p>Ikuti laporan kejadian dari media dan pembaruan resmi BMKG, dengan fokus pada bencana di Indonesia.</p></div><button id="news-refresh" ${loading ? 'disabled' : ''}>${loading ? 'Memuat…' : 'Perbarui berita'}</button></div>
      <div class="news-schedule"><span class="news-live-dot"></span><strong>Otomatis setiap ${NEWS_REFRESH_MINUTES} menit</strong><span>Tanpa email atau notifikasi.</span><small>Berita diperbarui selama halaman terbuka. Saat kembali, SEKAR memeriksa apakah data perlu diperbarui.</small></div>
      <div class="news-tools"><label class="news-search-label">Cari berita<input id="news-search" type="search" placeholder="Gempa, banjir, atau nama wilayah…" value="${esc(query)}"></label>
      <label>Topik<select id="news-topic"><option value="all">Semua bencana</option>${NEWS_TOPICS.map(item => `<option value="${item.id}" ${topic === item.id ? 'selected' : ''}>${item.label}</option>`).join('')}</select></label>
      <label>Sumber<select id="news-source"><option value="all">Semua portal</option>${[...NEWS_SOURCES, BMKG_SOURCE].map(item => `<option value="${item.id}" ${source === item.id ? 'selected' : ''}>${item.name}</option>`).join('')}</select></label>
      <button id="news-reset">Atur ulang filter</button></div>
      <div id="news-status" role="status">${error ? `<p class="news-error">${esc(error)} ${data ? 'Berita terakhir tetap ditampilkan; belum diperbarui.' : ''}</p>` : data ? `<p>${data.stale ? 'Sumber belum tersedia, menampilkan salinan terakhir. ' : ''}Pemeriksaan berikutnya ${esc(date(nextCheck()))}</p>` : '<p>Memuat berita terbaru…</p>'}
      ${failedSources.length ? `<p class="news-source-warning">Belum terhubung: ${esc(failedSources.map(item => item.name).join(', '))}. Sumber lain tetap ditampilkan.</p>` : ''}</div>
      <div class="news-section-heading"><div><span class="news-eyebrow">SOROTAN UTAMA</span><h2>Berita pilihan</h2><p id="news-headline-caption">Menunggu sumber berita</p><a class="news-photo-credits" href="/news/kredit-foto.html" target="_blank" rel="noopener noreferrer">Kredit foto arsip ↗</a></div><div class="news-freshness"><span id="news-result-count"></span><span id="news-newest-article"></span>${data ? `<span>Sumber terakhir diperiksa ${esc(date(data.fetchedAt))}</span>` : ''}</div></div>
      <div id="news-headlines" class="news-headlines"></div>
      <p id="news-empty" class="news-empty hidden">Belum ada berita yang cocok. Coba topik atau sumber lain, atur ulang filter, atau perbarui berita.</p>
      <h2 id="news-latest-heading" class="news-latest-heading hidden">Berita terbaru lainnya</h2><div id="news-grid" class="news-grid"></div><button id="news-more" class="hidden" type="button">Tampilkan lebih banyak</button>
      <p class="news-attribution">Sumber yang dicakup: ${NEWS_SOURCES.map(item => esc(item.name)).join(' · ')}. Folkative dan USS Feed mengikuti artikel situs yang terindeks. Angka interaksi unggahan tidak tersedia. Sebagian tautan dibuka melalui Google News; foto yang tidak tersedia memakai ilustrasi berlabel. Waktu dalam WIB.</p>`;
    host.querySelector('#news-more').onclick = () => {
      const firstNew = limit;
      limit += PAGE_SIZE;
      cards();
      host.querySelectorAll('#news-grid h2 a')[firstNew]?.focus();
    };
    host.querySelector('#news-refresh').onclick = () => load(true);
    host.querySelector('#news-search').oninput = event => { query = event.target.value; limit = PAGE_SIZE; if (data) cards(); };
    host.querySelector('#news-topic').onchange = event => { topic = event.target.value; limit = PAGE_SIZE; if (data) cards(); };
    host.querySelector('#news-source').onchange = event => { source = event.target.value; limit = PAGE_SIZE; if (data) cards(); };
    host.querySelector('#news-reset').onclick = () => { query = ''; topic = 'all'; source = 'all'; limit = PAGE_SIZE; render(); };
    if (data) cards(); else if (error) host.querySelector('#news-empty').classList.remove('hidden');
  }
  function schedule() {
    clearTimeout(timer);
    const wait = Math.max(1000, nextCheck() - Date.now());
    if (visible()) timer = setTimeout(() => { if (visible()) load(); }, wait);
  }
  async function load(force = false) {
    if (loading) return;
    loading = true; error = ''; render();
    let failed = false;
    try {
      const response = await fetch('/api/news' + (force ? '?refresh=1' : ''), {signal: AbortSignal.timeout(25000), cache: force ? 'no-store' : 'no-cache'});
      if (!response.ok) throw Error('Sumber berita belum dapat dihubungi.');
      const next = await response.json();
      if (!Array.isArray(next.items) || !Number.isFinite(Date.parse(next.fetchedAt))) throw Error('Format sumber belum dapat dibaca.');
      const items = next.items.flatMap(item => {
        if (!Number.isFinite(Date.parse(item.publishedAt))) return [];
        const incident = classifyIncident(item.title, item.publishedAt, item.url);
        return incident ? [{...item, ...incident, impact: item.sourceId === 'bmkg' ? item.impact : incident.impact}] : [];
      }).sort(comparePublicationDate);
      data = {...next, items}; failed = Boolean(next.stale);
    } catch (failure) { error = failure.message + ' Coba perbarui lagi.'; failed = true; }
    finally {
      retryAt = failed ? Date.now() + 5 * 60 * 1000 : 0;
      loading = false; render(); schedule();
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (!visible()) return;
    if (Date.now() >= nextCheck()) load();
    else schedule();
  });
  window.addEventListener('online', () => { if (visible() && (error || Date.now() >= deadline())) load(); });
  return {
    show() { host.classList.remove('hidden'); render(); if (Date.now() >= nextCheck()) load(); else schedule(); },
    hide() { host.classList.add('hidden'); if (!mapActive) clearTimeout(timer); },
    setMapActive(active, refresh = false) {
      mapActive = active;
      if (refresh) load(true);
      else if (!visible()) clearTimeout(timer);
      else if (Date.now() >= nextCheck()) load();
      else schedule();
    },
  };
}
