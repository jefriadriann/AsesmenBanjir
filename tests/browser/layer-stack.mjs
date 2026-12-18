import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
const base=new URL(process.env.BASE_URL||'http://localhost:3002');
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jE1sAAAAASUVORK5CYII=','base64');
const flood={name:'layer_bahaya_banjir',service:'inarisk/layer_bahaya_banjir/ImageServer',kind:'Bahaya banjir',sourceUrl:'https://inarisk.bnpb.go.id/'};
const monev=[
 {name:'das',service:'monev/das/MapServer',kind:'Batas DAS'},
 {name:'bahaya_longsor',service:'monev/bahaya_longsor/ImageServer',kind:'Bahaya tanah longsor'},
 {name:'risiko_longsor',service:'monev/risiko_longsor/ImageServer',kind:'Risiko tanah longsor'},
 {name:'nowcasting',service:'monev/nowcasting/MapServer',kind:'Nowcasting aktif BMKG'},
].map(layer=>({...layer,group:'Dashboard Monev',sourceUrl:'https://inarisk.bnpb.go.id/'}));

try {
  for (const width of [1440,390]) {
    const page=await browser.newPage({viewport:{width,height:900},ignoreHTTPSErrors:true});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    let bnpbAvailable=false;
    let bmkgAvailable=false;
    const now=Date.now();
    const polygon=[[-6,106],[-6,107],[-7,107],[-6,106]];
    await page.route('**/api/bmkg-alerts',route=>bmkgAvailable?route.fulfill({json:{
     checkedAt:new Date(now).toISOString(),items:[
      {id:'valid',title:'Peringatan aktif',rank:2,level:'Moderate',start:now-10000,end:now+60000,polygons:[polygon]},
      {id:'expired',title:'Peringatan berakhir',rank:2,level:'Moderate',start:now-60000,end:now-1000,polygons:[polygon]},
      {id:'future',title:'Peringatan mendatang',rank:2,level:'Moderate',start:now+60000,end:now+120000,polygons:[polygon]},
     ],
    }}):route.fulfill({status:502,json:{error:'Feed tidak tersedia'}}));
    await page.route('**/api/inarisk?*',route=>{
      const {searchParams}=new URL(route.request().url());
      switch(searchParams.get('mode')){
        case 'catalog':return route.fulfill({json:{services:[flood,...monev]}});
        case 'metadata':return route.fulfill({json:{metadata:{name:'Controlled risk layer'},legend:{layers:[]}}});
        case 'image':
          if(searchParams.get('service').startsWith('monev/')||!bnpbAvailable)return route.fulfill({status:502,json:{error:'BNPB unavailable'}});
          return route.fulfill({contentType:'image/png',body:png});
        default:return route.fulfill({json:{}});
      }
    });
    await page.goto(new URL('#peta',base).href,{waitUntil:'domcontentloaded'});
    const risk=page.getByText('Lapisan risiko',{exact:true});
    const pressed=id=>page.waitForFunction(value=>document.getElementById(value)?.getAttribute('aria-pressed')==='true',id);
    const imageCount=name=>page.locator('.leaflet-'+name+'-pane > :is(.leaflet-layer,img)').count();

    await risk.click();
    await page.locator('#inarisk-toggle').click();
    await pressed('jrc-flood-toggle');
    assert.equal(await page.locator('.copernicus-flood-raster').evaluate(img=>img.naturalWidth),5244);
    assert.match(await page.locator('#inarisk-status').textContent(),/BNPB belum dapat dimuat/);

    await page.locator('#inarisk-close').click();
    await risk.click();
    assert(await page.locator('#volcano-map-toggle').isVisible());
    const das=page.getByRole('checkbox',{name:'Batas DAS',exact:true});
    await das.check();
    await page.locator('img.monev-archive').first().waitFor();
    assert.equal(await imageCount('floodOverlay'),2);
    await page.getByRole('checkbox',{name:'Bahaya tanah longsor',exact:true}).check();
    await page.getByRole('checkbox',{name:'Risiko tanah longsor',exact:true}).check();
    assert.equal(await page.locator('img.monev-archive').count(),3);

    const weather=page.getByRole('checkbox',{name:'Nowcasting aktif BMKG',exact:true});
    await weather.click();
    const retry=page.getByRole('button',{name:'Muat ulang Nowcasting aktif BMKG'});
    await retry.waitFor();
    assert.equal(await weather.isChecked(),false);
    bmkgAvailable=true;
    await retry.click();
    await page.getByText(/1 area peringatan aktif/).waitFor();
    await page.locator('.leaflet-monevWeather-pane canvas').waitFor();
    await weather.uncheck();
    await page.getByRole('checkbox',{name:'Bahaya tanah longsor',exact:true}).uncheck();
    await page.getByRole('checkbox',{name:'Risiko tanah longsor',exact:true}).uncheck();

    assert.equal(await page.locator('#slope-toggle,#rainfall-toggle').count(),0);
    await page.locator('#inarisk-toggle').click();
    await page.locator('#inarisk-visible').uncheck();
    assert.equal(await page.locator('.copernicus-flood-raster').count(),0);
    assert.equal(await imageCount('floodOverlay'),1);

    bnpbAvailable=true;
    await page.locator('#inarisk-service').selectOption(flood.service);
    await page.locator('#inarisk-visible').check();
    await pressed('inarisk-toggle');
    await page.locator('#inarisk-opacity').fill('55');
    assert.equal(await page.locator('.leaflet-floodOverlay-pane > .leaflet-layer').filter({has:page.locator('img[src*="layer_bahaya_banjir"]')}).evaluate(layer=>layer.style.opacity),'0.55');
    const paneOrder=await page.evaluate(() => ['floodOverlay','officeConnections','marker']
      .map(name=>Number(getComputedStyle(document.querySelector('.leaflet-'+name+'-pane')).zIndex)));
    assert(paneOrder.every((level,index)=>index===0||level>paneOrder[index-1]),paneOrder.join(' < '));
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('PASS: risk controls, Copernicus fallback, direct archive and BMKG layers, viewport',width);
  }
} finally {
  await browser.close();
}
