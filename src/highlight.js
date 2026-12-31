import {NEWS_REFRESH_MS} from './news-data.js';
// The news feed is already classified and sorted newest first.
export function highlights(items, now = Date.now()) {
  const topics = new Set();
  return items.filter(item => {
    const age = now - Date.parse(item.publishedAt);
    const topic = item.topics?.[0];
    if (!topic || topics.has(topic) || !(age >= 0 && age < 86400000) ||
        !/^https:\/\//i.test(item.url) || !item.title) return false;
    if (/\b(?:tanpa|nihil|tidak ada|belum ada) (?:laporan )?korban jiwa\b/i.test(item.title)) return false;
    const largeQuake = topic === 'earthquake' && /\b(?:m|magnitudo)\s*[:=]?\s*[6-9]\b/i.test(item.title);
    const widespread = /\b(?:ratusan|ribuan|\d{3,}|mengungsi|diungsikan|terisolasi|tanggap darurat|pengungsian|akses putus|jembatan putus|korban massal)\b/i.test(item.title);
    if (!(item.impact >= 2 && widespread) && !largeQuake) return false;
    topics.add(topic);
    return true;
  }).slice(0, 4);
}

export function mountHighlight(isHome) {
  const card = document.createElement('aside');
  card.className = 'home-highlight';
  card.hidden = true;
  card.setAttribute('aria-label', 'Highlight Bencana');
  card.innerHTML = `<div>Highlight Bencana<button aria-label="Tutup highlight">×</button></div>
    <strong aria-live="polite"></strong>
    <div><a target="_blank" rel="noopener noreferrer">Baca berita →</a>
    <span><button aria-label="Berita sebelumnya">‹</button><small></small><button aria-label="Berita berikutnya">›</button></span></div>`;
  document.querySelector('.sekar-hero-content').before(card);
  const [close, prev, next] = card.querySelectorAll('button');
  const link = card.querySelector('a');
  const dismissed = new Set();
  let stories = [], index = 0, expiry;
  function render() {
    clearTimeout(expiry);
    const now = Date.now();
    stories = stories.filter(s => Date.parse(s.publishedAt) + 86400000 > now);
    card.hidden = !stories.length;
    if (card.hidden) return;
    index = (index + stories.length) % stories.length;
    const current = stories[index];
    card.querySelector('strong').textContent = current.title;
    link.href = current.url;
    link.title = current.source || 'Baca berita';
    card.querySelector('span').hidden = stories.length < 2;
    card.querySelector('small').textContent = (index + 1) + ' / ' + stories.length;
    expiry = setTimeout(render, Math.min(...stories.map(s => Date.parse(s.publishedAt) + 86400000 - now)) + 1);
  }
  close.onclick = () => { stories.forEach(s => dismissed.add(s.url)); stories = []; render(); };
  prev.onclick = () => { index--; render(); };
  next.onclick = () => { index++; render(); };
  let due = 0, timer, loading = false;
  async function refresh() {
    clearTimeout(timer);
    if (loading || document.hidden || !isHome()) return;
    if (Date.now() >= due) {
      loading = true;
      try {
        const response = await fetch('/api/news', {signal: AbortSignal.timeout(25000)});
        if (!response.ok) throw Error('News unavailable');
        const data = await response.json();
        const selected = stories[index]?.url;
        stories = data.stale ? [] : highlights(data.items).filter(s => !dismissed.has(s.url));
        index = Math.max(0, stories.findIndex(s => s.url === selected));
        due = Date.now() + (data.stale ? 300000 : NEWS_REFRESH_MS);
      } catch {
        stories = [];
        due = Date.now() + 300000;
      } finally {
        loading = false;
      }
    }
    render();
    if (isHome() && !document.hidden) timer = setTimeout(refresh, Math.max(1000, due - Date.now()));
  }
  window.addEventListener('hashchange', refresh);
  document.addEventListener('visibilitychange', refresh);
  refresh();
}
