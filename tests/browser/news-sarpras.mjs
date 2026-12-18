const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
import assert from 'node:assert/strict';
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox']});
const REFRESH_MS = 30 * 60 * 1000;
const base = process.env.BASE_URL || 'http://localhost:3000';
const stories = [
  ['Banjir melanda Jakarta', 'cnn', 'CNN Indonesia', 'flood'],
  ['Banjir di Aceh', 'antara', 'ANTARA News', 'flood'],
  ['Banjir pesisir Semarang', 'metro', 'Metro TV', 'flood'],
  ['Longsor di Bogor, dua warga tertimbun', 'folkative', 'Folkative', 'landslide'],
  ...Array.from({length: 38}, (_, index) => [`Longsor di lokasi ${index}`, 'ussfeed', 'USS Feed', 'landslide']),
  ['BPBD Ingatkan Ancaman Longsor di Bogor', 'antara', 'ANTARA News', 'landslide'],
  ['Earthquake hits Japan', 'reuters', 'Reuters', 'earthquake'],
  ['Climate and drought response', 'ap', 'Associated Press', 'climate'],
  ['BMKG: hujan lebat', 'bbc', 'BBC', 'weather'],
].map(([title, sourceId, source, topic], index) => ({title, sourceId, source, topics: [topic], url: `https://news.google.com/rss/articles/story${index}`, publishedAt: '2026-11-17T05:00:00Z', imageVerified:index<2, image: index<2?'https://www.antaranews.com/news-photo-'+index+'.svg':null, summary: '', via: index<2?'RSS':'Google News'}));
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({viewport: {width, height: 900}});
    let time = Date.parse('2026-11-17T05:01:00Z'), calls = 0, fail = false, newPublication = false;
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.clock.install({time: new Date(time)});
    time += 1000;
    await page.clock.pauseAt(new Date(time));
    await page.route('https://**', route => route.abort());
    await page.route('**/news-photo-0.svg',route=>route.fulfill({body:'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="320"><rect width="640" height="320" fill="#185d57"/></svg>',contentType:'image/svg+xml'}));
    await page.route('**/news-photo-1.svg',route=>route.fulfill({status:404}));
    await page.route('**/api/news*', route => {
      calls++;
      return route.fulfill({status: fail ? 502 : 200, json: fail ? {error: 'Sumber belum tersedia'} : {items: stories.map((story, index) => newPublication && index === 4 ? {
        ...story, sourceId: 'folkative', source: 'Folkative', publishedAt: new Date(time).toISOString(),
      } : story), sources: [], fetchedAt: new Date(time).toISOString(), nextRefreshAt: new Date(time + REFRESH_MS).toISOString()}});
    });
    await page.goto(base + '/#berita');
    await page.waitForSelector('.news-headline');
    assert.equal(await page.locator('.news-headline').count(), 1);
    assert.equal(await page.locator('.news-card').count(), 37);
    assert.equal(await page.locator('.news-row img').count(), 0);
    assert.equal(await page.locator('.news-headline img').count(), 1);
    assert.match(await page.locator('.news-headline').first().innerText(), /12.00 WIB/);
    assert.equal(await page.locator('.news-schedule').count(),0);
    assert.equal(await page.getByText('Banjir di Aceh',{exact:true}).count(),1);
    assert.match(await page.locator('.news-headline img').getAttribute('src'),/news-photo-0/);
    assert.equal(await page.getByText('BPBD Ingatkan Ancaman Longsor di Bogor', {exact: true}).count(), 0);
    await page.locator('#news-more').click();
    assert.equal(await page.locator('.news-card').count(), 43);
    assert.equal(await page.locator('#news-more').isVisible(), false);
    await page.locator('#news-topic').selectOption('flood');
    assert.equal(await page.locator('.news-card').count(), 3);
    await page.locator('#news-source').selectOption('cnn');
    await page.waitForFunction(()=>document.querySelectorAll('.news-card').length===1);
    await page.locator('#news-search').fill('Aceh');
    assert.equal(await page.locator('.news-card').count(), 0);
    assert.ok(await page.locator('#news-empty').isVisible());
    await page.locator('#news-reset').click();
    await page.waitForFunction(()=>document.querySelectorAll('.news-card').length===37);
    assert.equal(await page.locator('#news-source option').count(), 20);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const beforeTimer = calls;
    time += REFRESH_MS - 1000;
    await page.clock.fastForward(REFRESH_MS - 1000);
    assert.equal(calls, beforeTimer);
    time += 1000;
    newPublication = true;
    await page.clock.fastForward(1000);
    await page.waitForFunction(() => !document.querySelector('#news-refresh').disabled);
    assert.equal(calls, beforeTimer + 1);
    assert.match(await page.locator('#news-newest-article').innerText(), /12.31 WIB/);
    assert.match(await page.locator('#news-grid .news-card').first().innerText(), /12.31 WIB/);
    assert.equal(await page.locator('#news-refresh').innerText(), 'Perbarui berita');
    await page.screenshot({path: `/tmp/ruang-news-${width}.png`, fullPage: true});
    fail = true;
    await page.locator('#news-refresh').click();
    await page.waitForSelector('.news-error');
    await page.waitForFunction(()=>document.querySelectorAll('.news-card').length===37);
    assert.equal(await page.locator('#news-refresh').innerText(), 'Perbarui berita');
    await page.reload();
    await page.waitForSelector('.news-error');
    assert.equal(await page.locator('.news-card').count(), 0);
    assert.ok(await page.locator('#news-empty').isVisible());
    await page.goto(base + '/#sarpras');
    await page.locator('.survey-office-card[href="#sarpras/KPW-30"]').click();
    await page.locator('[data-survey-results] .survey-section').first().waitFor();
    const photos=page.locator('.survey-section-photo');
    assert.ok(await photos.count() > 0);
    await photos.evaluateAll(images => images.forEach(image => image.loading = 'eager'));
    await page.waitForFunction(() => [...document.querySelectorAll('.survey-section-photo')].every(image => image.complete && image.naturalWidth > 0));
    assert.ok(await page.locator('.survey-office-hero h1').evaluate(element => parseFloat(getComputedStyle(element).fontSize) >= 15));
    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS: publisher-only headline photos, source/topic/search/reset filters, 30-minute automatic refresh, manual/cold failure, sarpras regression; viewport', width);
  }
} finally { await browser.close(); }
