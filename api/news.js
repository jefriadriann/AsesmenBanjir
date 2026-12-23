import {publisherPoint} from '../src/news-location.js';
import {XMLParser, XMLValidator} from 'fast-xml-parser';
import {BMKG_SOURCE, NEWS_SOURCES, NEWS_REFRESH_MS, NEWS_REFRESH_MINUTES, classifyIncident, classifyNews, comparePublicationDate} from '../src/news-data.js';

const DIRECT_FEEDS = {
  antara: 'https://www.antaranews.com/rss/terkini.xml',
  cnn: 'https://www.cnnindonesia.com/nasional/rss',
  detik: 'https://news.detik.com/berita/rss',
};
const IMAGE_HOSTS = ['antaranews.com', 'cnnindonesia.com', 'detik.com', 'detik.net.id', 'metrotvnews.com', 'reuters.com', 'reutersmedia.net', 'apnews.com', 'ap.org', 'kompas.com', 'kompas.id', 'kompas.tv', 'kompascloud.net', 'kompas.cloud', 'bbci.co.uk', 'bbc.com', 'bbc.co.uk', ...NEWS_SOURCES.map(source => source.domain)];
const parser = new XMLParser({ignoreAttributes: false, processEntities: false});
const text = value => typeof value === 'string' ? value : typeof value === 'number' ? String(value) : value?.['#text'] || '';
const clean = value => text(value).replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
export function safeUrl(value, hosts) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && (!url.port || url.port === '443') && hosts.some(host => url.hostname === host || url.hostname.endsWith('.' + host)) ? url.href : null;
  } catch { return null; }
}
export function indexedFeed(source, group = 'hydro') {
  const terms = group === 'geo'
    ? '(gempa OR erupsi OR tsunami OR "awan panas guguran")'
    : group === 'extreme'
      ? '(karhutla OR "kebakaran hutan" OR kekeringan OR "puting beliung" OR abrasi OR "gelombang ekstrem" OR "angin kencang")'
      : '(banjir OR "banjir rob" OR "tanah longsor" OR longsor)';
  return 'https://news.google.com/rss/search?' + new URLSearchParams({q: `${terms} site:${source.domain} when:14d`, hl: 'id', gl: 'ID', ceid: 'ID:id'});
}
export function parseNews(xml, source = NEWS_SOURCES[0], indexed = false) {
  if (xml.length > 2_000_000 || /<!DOCTYPE|<!ENTITY/i.test(xml) || XMLValidator.validate(xml) !== true) throw Error('Feed tidak valid');
  const feed = parser.parse(xml);
  if (!feed?.rss?.channel) throw Error('Format RSS tidak tersedia');
  const raw = feed.rss.channel.item || [];
  return (Array.isArray(raw) ? raw : [raw]).flatMap(item => {
    let title = clean(item.title);
    // Indexed feeds must identify the requested publisher, not merely mention it.
    if (indexed) {
      const publisher = text(item.source?.['@_url']).replace(/^http:/, 'https:');
      if (!safeUrl(publisher, [source.domain])) return [];
      const suffix = ' - ' + clean(item.source);
      if (title.endsWith(suffix)) title = title.slice(0, -suffix.length);
    }
    const url = safeUrl(text(item.link), indexed ? ['news.google.com', source.domain] : [source.domain]);
    const description = text(item.description);
    const published = Date.parse(text(item.pubDate));
    const incident = classifyIncident(title, published, url);
    if (!url || !incident || !Number.isFinite(published)) return [];
    const media = item['media:group'] || item;
    const image = item.enclosure?.['@_url'] || media['media:content']?.['@_url'] || media['media:thumbnail']?.['@_url'] || description.match(/<img[^>]+src=["']([^"']+)/i)?.[1];
    // Only the publisher's item-level GeoRSS point can place an article.
    const coords = indexed ? null : publisherPoint(text(item['georss:point']));
    return [{title, url, ...(coords && {coords}), source: source.name, sourceId: source.id, publishedAt: new Date(published).toISOString(), image: safeUrl(typeof image === 'string' ? image.replace(/&amp;/g, '&') : image, IMAGE_HOSTS), summary: indexed ? '' : clean(description).slice(0, 240), ...incident, via: indexed ? 'Google News' : 'RSS'}];
  });
}
async function readFeed(fetcher, url, source, indexed) {
  const response = await fetcher(url, {signal: AbortSignal.timeout(8000), redirect: 'error', headers: {Accept: 'application/rss+xml, application/xml, text/xml', 'User-Agent': 'RuangRisiko/1.0'}});
  if (!response.ok) throw Error('Feed unavailable');
  return parseNews(await response.text(), source, indexed);
}
const antara=NEWS_SOURCES.find(source=>source.id==='antara');
const antaraOrigin='https://www.antaranews.com';
const otherCoverage=/\b(?:penghargaan|apresiasi|simulasi|latihan|kilas balik|prakiraan|antisipasi|pencegahan)\b/i;
const substitutePhoto=/\b(?:ilustrasi|arsip|dokumentasi lama|foto lama|simulasi|tangkapan layar|screenshot|stock photo|file photo)\b/i;

function articleMeta(html) {
  const fields=new Map();
  for (const [tag] of html.matchAll(/<meta\s+[^>]+>/gi)) {
    const attrs=Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map(([,name,value])=>[name.toLowerCase(),value]));
    if (attrs.property&&attrs.content) fields.set(attrs.property,clean(attrs.content));
  }
  return fields;
}

async function readPublisherIncidents(fetcher) {
  const signal=AbortSignal.timeout(11000);
  const read=async url=>{
    const response=await fetcher(url,{signal,redirect:'error',headers:{Accept:'text/html'}});
    if (!response.ok) throw Error('Halaman penerbit belum tersedia.');
    return response.text();
  };
  const pages=await Promise.allSettled(['banjir','longsor','gempa'].map(async topic=>{
    const html=await read(antaraOrigin+'/tag/'+topic);
    const urls=[...new Set([...html.matchAll(/href="(https:\/\/www\.antaranews\.com\/berita\/\d+\/[a-z0-9-]+)"/gi)].map(match=>match[1]))];
    return urls.filter(url=>{
      const slug=url.split('/').at(-1).replaceAll('-',' ');
      return !otherCoverage.test(slug)&&classifyIncident(slug);
    }).slice(0,7);
  }));
  const urls=[...new Set(pages.flatMap(page=>page.status==='fulfilled'?page.value:[]))].slice(0,12);
  const results=await Promise.allSettled(urls.map(async url=>{
    const html=await read(url);
    const meta=articleMeta(html);
    const title=meta.get('og:title')||'';
    const published=Date.parse(meta.get('article:published_time'));
    const incident=classifyIncident(title,published,url);
    const photoCaption=clean(html.match(/<figcaption\b[^>]*class="[^"]*\bfig-caption\b[^"]*"[^>]*>([\s\S]*?)<\/figcaption>/i)?.[1]);
    const image=safeUrl(meta.get('og:image'),[antara.domain]);
    const international=/\b(?:dunia|internasional)\b/i.test(meta.get('article:section')||'');
    if (international||!incident||!Number.isFinite(published)||otherCoverage.test(title)||!image
      || !photoCaption||substitutePhoto.test(photoCaption)||!classifyNews(photoCaption).length) return null;
    return {title,url,source:antara.name,sourceId:antara.id,publishedAt:new Date(published).toISOString(),
      image,imageVerified:true,summary:'',...incident,via:'Situs penerbit'};
  }));
  return results.flatMap(result=>result.status==='fulfilled'&&result.value?[result.value]:[]);
}

const earthquakeBase = 'https://data.bmkg.go.id/DataMKG/TEWS/';
async function readEarthquakes(fetcher) {
  const read = async file => {
    const response = await fetcher(earthquakeBase + file, {signal: AbortSignal.timeout(5500), redirect: 'error'});
    if (!response.ok) throw Error('BMKG belum tersedia');
    return (await response.json()).Infogempa?.gempa;
  };
  const [felt, latest] = await Promise.allSettled([read('gempadirasakan.json'), read('autogempa.json')]);
  const events = Array.isArray(felt.value) ? felt.value : [];
  const newest = latest.value;
  if (newest && !events.some(event => event.DateTime === newest.DateTime)) events.unshift(newest);
  return events.flatMap(event => {
    const published = Date.parse(event.DateTime);
    const magnitude = Number(event.Magnitude);
    const feltStrongly = /\b(?:IV|V|VI|VII|VIII|IX|X)\b/.test(event.Dirasakan || '');
    const coords = publisherPoint(String(event.Coordinates || '').replace(',', ' '));
    if (!Number.isFinite(published) || !Number.isFinite(magnitude) || !coords || !event.Wilayah
      || (magnitude < 5 && !feltStrongly)) return [];
    const map = event.DateTime === newest?.DateTime ? newest.Shakemap : '';
    const image = /^\d{14}\.mmi\.jpg$/.test(map) ? earthquakeBase + map : null;
    return [{title: `Gempa M${magnitude} · ${event.Wilayah}`, source: BMKG_SOURCE.name, sourceId: BMKG_SOURCE.id,
      url: `https://www.bmkg.go.id/gempabumi/gempabumi-dirasakan?kejadian=${encodeURIComponent(event.DateTime)}`,
      coords, image, publishedAt: new Date(published).toISOString(), topics: ['earthquake'],
      impact: magnitude >= 6 || feltStrongly ? 2 : 1,
      summary: [event.Kedalaman && 'Kedalaman ' + event.Kedalaman, event.Dirasakan && 'Dirasakan ' + event.Dirasakan].filter(Boolean).join(' · ')}];
  });
}
export function createNewsLoader({fetcher = fetch, now = Date.now} = {}) {
  let cached = null, pending = null;
  return async function load({force = false} = {}) {
    if (!force && cached && now() < Date.parse(cached.nextRefreshAt)) return cached;
    if (pending) return pending;
    pending = (async () => {
      const publisherPhotos=readPublisherIncidents(fetcher);
      const earthquakes = readEarthquakes(fetcher).catch(() => []);
      const results = await Promise.allSettled(NEWS_SOURCES.map(async source => {
        const indexed = ['hydro', 'geo', 'extreme'].map(group => readFeed(fetcher, indexedFeed(source, group), source, true));
        const direct = DIRECT_FEEDS[source.id];
        const feeds = await Promise.allSettled(direct ? [readFeed(fetcher, direct, source, false), ...indexed] : indexed);
        if (feeds.every(feed => feed.status === 'rejected')) throw Error('Feed unavailable');
        const items = feeds.flatMap(feed => feed.status === 'fulfilled' ? feed.value : []);
        return {source, items: [...new Map(items.map(item => [item.url, item])).values()]};
      }));
      const [official, verified]=await Promise.all([earthquakes,publisherPhotos]);
      const successful = results.filter(result => result.status === 'fulfilled');
      if (!successful.length && !official.length && !verified.length) {
        if (cached) return {...cached, stale: true, partial: true, sources: cached.sources.map(source => ({...source, status: 'unavailable'}))};
        throw Error('Sumber berita belum dapat dihubungi. Silakan coba lagi.');
      }
      const verifiedSourceIds=new Set(verified.map(article=>article.sourceId));
      const sources = NEWS_SOURCES.map((source, index) => {
        const result = results[index];
        return {...source, status: result.status === 'fulfilled' || verifiedSourceIds.has(source.id) ? 'available' : 'unavailable', count: result.status === 'fulfilled' ? result.value.items.length : 0};
      });
      const retained = (cached?.items || []).filter(item => sources.some(source => source.id === item.sourceId && source.status === 'unavailable')).map(item => ({...item, stale: true}));
      const feedItems=successful.flatMap(result=>result.value.items);
      const feedByUrl=new Map(feedItems.map(article=>[article.url,article]));
      const fresh=[...verified.map(article=>{
        const feedArticle=feedByUrl.get(article.url);
        return feedArticle?{...feedArticle,...article,summary:feedArticle.summary}:article;
      }),...official,...feedItems];
      const time = now();
      const urls = new Set(), headlines = new Set(), items = [];
      for (const item of [...fresh, ...retained]) {
        const title = item.title.normalize('NFC').toLocaleLowerCase('id').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
        const key = `${item.sourceId}:${title}`;
        const age = time - Date.parse(item.publishedAt);
        if (age > 14 * 86400000 || age < -3600000 || urls.has(item.url) || headlines.has(key)) continue;
        urls.add(item.url);
        headlines.add(key);
        items.push(item);
      }
      items.sort(comparePublicationDate);
      const featured=items.filter(article=>article.imageVerified);
      const others=items.filter(article=>!article.imageVerified).slice(0,300-featured.length);
      cached = {items: [...featured,...others].sort(comparePublicationDate), sources, fetchedAt: new Date(time).toISOString(),
        nextRefreshAt: new Date(time + NEWS_REFRESH_MS).toISOString(), refreshIntervalMinutes: NEWS_REFRESH_MINUTES,
        partial: successful.length < NEWS_SOURCES.length, stale: false};
      return cached;
    })();
    try { return await pending; } finally { pending = null; }
  };
}
export const loadNews = createNewsLoader();
export default async function news(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') { res.statusCode = 405; res.setHeader('Allow', 'GET'); return res.end(JSON.stringify({error: 'Metode tidak didukung'})); }
  const force = new URL(req.url, 'http://localhost').searchParams.get('refresh') === '1';
  try {
    const data = await loadNews({force});
    // Revalidate from the origin when the snapshot expires, even after a late CDN cache fill.
    const ttl = Math.max(0, Math.floor((Date.parse(data.nextRefreshAt) - Date.now()) / 1000));
    res.setHeader('Cache-Control', data.stale || force || ttl === 0 ? 'no-store' : `public, max-age=0, s-maxage=${ttl}, must-revalidate`);
    res.end(JSON.stringify(data));
  } catch {
    res.statusCode = 502; res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({error: 'Sumber berita belum dapat dihubungi. Silakan coba lagi.'}));
  }
}
