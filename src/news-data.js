export const NEWS_REFRESH_MINUTES = 30;
export const NEWS_REFRESH_MS = NEWS_REFRESH_MINUTES * 60 * 1000;
export const NEWS_SOURCES = [
  {id: 'antara', name: 'ANTARA News', domain: 'antaranews.com'},
  {id: 'cnn', name: 'CNN Indonesia', domain: 'cnnindonesia.com'},
  {id: 'metro', name: 'Metro TV', domain: 'metrotvnews.com'},
  {id: 'reuters', name: 'Reuters', domain: 'reuters.com'},
  {id: 'ap', name: 'Associated Press', domain: 'apnews.com'},
  {id: 'kompas', name: 'Kompas', domain: 'kompas.com'},
  {id: 'detik', name: 'detik', domain: 'detik.com'},
  {id: 'bbc', name: 'BBC', domain: 'bbc.com'},
  {id: 'bnpb', name: 'BNPB', domain: 'bnpb.go.id', kind: 'Sumber resmi'},
  {id: 'tempo', name: 'Tempo', domain: 'tempo.co'},
  {id: 'tribun', name: 'Tribun Network', domain: 'tribunnews.com'},
  {id: 'serambi', name: 'Serambi Indonesia', domain: 'aceh.tribunnews.com', publisherGroup: 'tribun'},
  {id: 'ajnn', name: 'Aceh Journal National Network', domain: 'ajnn.net'},
  {id: 'jawapos', name: 'Jawa Pos', domain: 'jawapos.com'},
  {id: 'rri', name: 'RRI', domain: 'rri.co.id'},
  {id: 'kumparan', name: 'kumparan', domain: 'kumparan.com'},
  {id: 'folkative', name: 'Folkative', domain: 'folkative.com', kind: 'Media sosial · situs editorial'},
  {id: 'ussfeed', name: 'USS Feed', domain: 'ussfeed.com', kind: 'Media sosial · situs editorial'},
];
export const BMKG_SOURCE = {id: 'bmkg', name: 'BMKG', domain: 'bmkg.go.id', kind: 'Sumber resmi'};
export const NEWS_TOPICS = [
  {id: 'flood', label: 'Banjir', pattern: /\b(?:banjir|pascabanjir|kebanjiran|rob|flood(?:s|ed|ing)?)\b/i},
  {id: 'landslide', label: 'Tanah longsor', pattern: /\b(?:longsor|pascalongsor|kelongsoran|landslides?|mudslides?)\b/i},
  {id: 'earthquake', label: 'Gempa bumi', pattern: /\b(?:gempa(?:\s+bumi)?|earthquakes?)\b/i},
  {id: 'volcano', label: 'Erupsi gunung api', pattern: /\b(?:erupsi|awan panas guguran|gunung\s+\w+\s+meletus|volcanic eruption)\b/i},
  {id: 'tsunami', label: 'Tsunami', pattern: /\btsunami\b/i},
  {id: 'storm', label: 'Badai dan angin ekstrem', pattern: /\b(?:puting beliung|angin kencang|siklon tropis|badai tropis)\b/i},
  {id: 'wildfire', label: 'Kebakaran hutan dan lahan', pattern: /\b(?:karhutla|kebakaran (?:hutan|lahan|gambut)|wildfires?)\b/i},
  {id: 'drought', label: 'Kekeringan', pattern: /\b(?:kekeringan|krisis air bersih|drought)\b/i},
  {id: 'coastal', label: 'Gelombang ekstrem dan abrasi', pattern: /\b(?:gelombang (?:tinggi|ekstrem)|ombak besar|abrasi)\b/i},
];
export function classifyNews(value) {
  const headline = value.replace(/\bbanjir\s+(?:promo|diskon|hadiah|pujian|kritik|komentar|dukungan|orderan|pesanan|cuan|bonus|ucapan|gol|investasi|job|cetak)\b/gi, '');
  return NEWS_TOPICS.filter(topic => topic.pattern.test(headline)).map(topic => topic.id);
}
// Keep the scope decision in one place for both RSS and cached UI snapshots.
const prevention = /\b(?:antisipasi|mengantisipasi|siapkan|menyiapkan|persiapan|kesiapsiagaan|siaga|waspada|mewaspadai|imbauan|himbauan|peringatan|ingatkan|mengingatkan|potensi|berpotensi|ancaman|rawan|risiko|mitigasi|pencegahan|cegah|mencegah|simulasi|prediksi|prakiraan|kesiapan|latihan|edukasi|pencegah|siagakan|siapsiaga|siap siaga|terancam)\b/i;
const hypothetical = /\b(?:jika|apabila|andai|kemungkinan|diperkirakan|diprediksi|diprakirakan|berpotensi|bisa|dapat|akan|bakal)\s+(?:[\p{L}\d.,]+\s+){0,4}(?:terendam|terdampak|terisolasi|mengungsi|menewaskan|melanda|diterjang|tertimbun|putus|terjadi|longsor)\b/iu;
const retrospective = /\b(?:kilas balik|napak tilas|setahun silam|setahun lalu|tahun silam|video lama|rekaman lama|arsip|simulasi|latihan evakuasi)\b/i;
const impact = /\b(?:terendam|kebanjiran|terdampak|tertimbun|terisolasi|mengungsi|diungsikan|dievakuasi|meninggal|tewas|menewaskan|korban jiwa|displaced|displaces|evacuated|killed|flooded|inundated|(?:akses|jalan|jembatan)\s+(?:\w+\s+){0,2}(?:putus|tertutup|ambles|ambruk)|(?:rumah|bangunan)\s+(?:\w+\s+){0,2}(?:rusak|roboh|hanyut)|surut|pascabanjir|pascalongsor|tanggap darurat)\b/i;
const occurrence = /\b(?:melanda|dilanda|menerjang|diterjang|menggenangi|rendam|merendam|(?:titik|lokasi) (?:banjir|longsor)|menghantam|meluap|ambruk|menimbun|menutup akses|terjadi|strikes|hits|sweeps)\b/i;
const eventHeadline = /^(?:update\s*[:–-]?\s*|berita\s+terkini\s*[:–-]?\s*)?(?:banjir|(?:tanah\s+)?longsor|floods?|landslides?)\s+\p{L}/iu;
const largeImpact = /\b(?:tewas|meninggal|menewaskan|korban jiwa|tertimbun|terisolasi|mengungsi|diungsikan|pengungsian|displaces|displaced|killed|(?:akses|jalan|jembatan)\s+(?:\w+\s+){0,2}(?:putus|ambruk)|tanggap darurat|(?:ratusan|ribuan|\d{3,}(?:[.,]\d{3})*)\s+(?:rumah|warga|jiwa|keluarga|kk))\b/i;

const factCheck = /\b(?:cek fakta|fact[- ]?check|klarifikasi|hoaks|hoax|disinformasi|klaim palsu|video palsu|misleading)\b/i;

function namesOldEvent(title, publishedAt) {
  const published = new Date(publishedAt);
  if (!Number.isFinite(published.getTime())) return false;
  const eventText = title.split(/\b(?:sejak|dibanding(?:kan)?|seperti pada|pada periode yang sama)\b/i)[0];
  for (const match of eventText.matchAll(/\b(?:pada(?:\s+tahun)?\s+|tahun\s+|(?:jan(?:uari)?|feb(?:ruari)?|mar(?:et)?|apr(?:il)?|mei|jun(?:i)?|jul(?:i)?|agu(?:stus)?|sep(?:tember)?|okt(?:ober)?|nov(?:ember)?|des(?:ember)?)\s+)(20\d{2})\b/gi)) {
    // Leave room for reports published in January about late December.
    const latestPossibleDate = Date.UTC(Number(match[1]) + 1, 0, 1);
    if (published.getTime() - latestPossibleDate >= 14 * 86400000) return true;
  }
  const trailingYear = eventHeadline.test(eventText)
    && eventText.match(/\b(20\d{2})\s*(?=[,;:–—]|$)/);
  return Boolean(trailingYear && published.getTime() - Date.UTC(Number(trailingYear[1]) + 1, 0, 1) >= 14 * 86400000);
}

const infrastructure = /\b(?:jembatan|jalan|tanggul)\b.{0,55}\b(?:putus|ambruk|ambles|roboh|jebol)\b/i;
const communityImpact = /\b(?:(?:rusak(?:kan)?|hancurkan|terjang|timbun)\s+(?:\d+\s+)?(?:rumah|permukiman|desa)|tewas|meninggal|hilang|tertimbun|terisolasi|mengungsi|diungsikan|dievakuasi|korban jiwa|(?:rumah|permukiman|desa|warga|keluarga)\b.{0,30}\b(?:rusak|roboh|hanyut|terendam|terdampak))\b/i;
const magnitude = title => Number(title.match(/\b(?:magnitudo|mag(?:nitudo)?\.?|M)\s*([3-9](?:[.,]\d+)?)\b/i)?.[1].replace(',', '.'));
const hazardAction = /\b(?:guncang|mengguncang|diguncang|dirasakan|meletus|semburkan|memuntahkan|membakar|hangus|merusak|porak-poranda|tertutup abu vulkanik|(?:gunung\s+\w+\s+)?kembali erupsi|ditetapkan tanggap darurat|kekeringan meluas|sumur mengering)\b/i;

export function classifyIncident(title = '', publishedAt, url = '') {
  title = title.replace(/\b(?:tidak|tak|tanpa)\s+(?:berpotensi\s+)?tsunami\b/gi, '');
  const topics = classifyNews(title);
  if (!topics.length || factCheck.test(title) || /\/(?:cek-fakta|fact-check|factcheck|hoaks)(?:[/?#-]|$)/i.test(url) || namesOldEvent(title, publishedAt)
    || retrospective.test(title) || hypothetical.test(title)) return null;

  // A headline about preparations can still describe an actual impact, e.g.
  // “Siapkan bantuan untuk 300 warga terdampak banjir”.
  if (infrastructure.test(title) && !communityImpact.test(title)
    && !/\bbanjir bandang\b/i.test(title)) return null;
  const hasImpact = impact.test(title) || communityImpact.test(title);
  const quakeMagnitude = topics.includes('earthquake') ? magnitude(title) : NaN;
  const significantQuake = quakeMagnitude >= 5;
  if (prevention.test(title) && !hasImpact && !significantQuake) return null;
  if (!hasImpact && !significantQuake && !hazardAction.test(title)
    && !occurrence.test(title) && !eventHeadline.test(title)) return null;
  return {topics, impact: largeImpact.test(title) ? 2 : hasImpact || significantQuake ? 1 : 0};
}

export function comparePublicationDate(a, b) {
  return Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
}

export function compareNewsArticles(a, b) {
  return Number(Boolean(a.stale)) - Number(Boolean(b.stale))
    || (b.impact ?? 0) - (a.impact ?? 0)
    || comparePublicationDate(a, b);
}

export function filterNews(items, {query = '', topic = 'all', source = 'all'} = {}) {
  const search = query.trim().toLowerCase();
  return items.filter(article =>
    (article.topics || classifyNews(article.title)).some(tag => NEWS_TOPICS.some(item => item.id === tag)) &&
    (source === 'all' || article.sourceId === source) &&
    (topic === 'all' || (article.topics || classifyNews(article.title + ' ' + article.summary)).includes(topic)) &&
    (!search || `${article.title} ${article.summary} ${article.source}`.toLowerCase().includes(search)));
}
export function selectHeadlines(items, count = 3) {
  const latest = Math.max(...items.filter(item => !item.stale).map(item => Date.parse(item.publishedAt)).filter(Number.isFinite));
  const score = item => {
    const fresh = latest - Date.parse(item.publishedAt) <= 24 * 3600000;
    const significantBulletin = item.sourceId === 'bmkg' && (magnitude(item.title) >= 5.5 || item.impact === 2);
    return (item.impact ?? 0) * 2 + (fresh ? 2 : 0) + (fresh && significantBulletin ? 3 : 0);
  };
  const ranked = [...items].sort((a, b) => Number(Boolean(a.stale)) - Number(Boolean(b.stale))
    || score(b) - score(a) || comparePublicationDate(a, b));
  const selected = [], topics = new Set(), titles = new Set();
  for (const item of ranked.filter(item => !item.stale)) {
    if (selected.length >= count) break;
    const title = item.title.toLocaleLowerCase('id').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    if (titles.has(title) || selected.includes(item)) continue;
    if (item.topics?.every(topic => topics.has(topic))) continue;
    selected.push(item);
    titles.add(title);
    item.topics?.forEach(topic => topics.add(topic));
  }
  for (const item of ranked) {
    if (selected.length >= count) break;
    const title = item.title.toLocaleLowerCase('id').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    if (titles.has(title)) continue;
    selected.push(item);
    titles.add(title);
  }
  return selected;
}
