import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
const base=new URL(process.env.BASE_URL||'http://localhost:3002');
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jE1sAAAAASUVORK5CYII=','base64');
const flood={name:'layer_bahaya_banjir',service:'inarisk/layer_bahaya_banjir/ImageServer',kind:'Bahaya banjir',sourceUrl:'https://inarisk.bnpb.go.id/'};
const monev={name:'das',service:'monev/das/MapServer',kind:'Batas DAS',group:'Dashboard Monev',sourceUrl:'https://inarisk.bnpb.go.id/'};

try {
  for (const width of [1440,390]) {
    const page=await browser.newPage({viewport:{width,height:900},ignoreHTTPSErrors:true});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    let bnpbAvailable=false;
    let earthEngineAvailable=true;
    const dem=await page.evaluate(()=>{
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=256;
      const context=canvas.getContext('2d');
      const data=context.createImageData(256,256);
      for(let offset=0;offset<data.data.length;offset+=4){
        data.data.set([128,Math.floor(offset/1024)%256,0,255],offset);
      }
      context.putImageData(data,0,0);
      return canvas.toDataURL().split(',')[1];
    });
    await page.route('**/api/slope?*',route=>{
      const mode=new URL(route.request().url()).searchParams.get('mode');
      if(mode==='config')return route.fulfill({json:{available:true,state:'configured'}});
      if(mode==='tile'&&!earthEngineAvailable)return route.fulfill({status:502,json:{error:'Earth Engine unavailable'}});
      return route.fulfill({contentType:'image/png',body:mode==='dem'?Buffer.from(dem,'base64'):png});
    });
    await page.route('**/api/inarisk?*',route=>{
      const {searchParams}=new URL(route.request().url());
      switch(searchParams.get('mode')){
        case 'catalog':return route.fulfill({json:{services:[flood,monev]}});
        case 'metadata':return route.fulfill({json:{metadata:{name:'Controlled risk layer'},legend:{layers:[]}}});
        case 'image':
          if(searchParams.get('service')===flood.service&&!bnpbAvailable)return route.fulfill({status:502,json:{error:'BNPB unavailable'}});
          return route.fulfill({contentType:'image/png',body:png});
        default:return route.fulfill({json:{}});
      }
    });
    await page.goto(new URL('#peta',base).href,{waitUntil:'domcontentloaded'});
    const risk=page.getByText('Lapisan risiko',{exact:true});
    const setting=(panel,tab)=>page.locator('.'+panel+'-panel [data-layer-panel='+tab+']');
    const pressed=id=>page.waitForFunction(value=>document.getElementById(value)?.getAttribute('aria-pressed')==='true',id);
    const imageCount=name=>page.locator('.leaflet-'+name+'-pane > :is(.leaflet-layer,img)').count();

    await risk.click();
    await page.locator('#inarisk-toggle').click();
    await pressed('jrc-flood-toggle');
    assert.equal(await page.locator('.copernicus-flood-raster').evaluate(img=>img.naturalWidth),5244);
    assert.match(await page.locator('#inarisk-status').textContent(),/BNPB belum dapat dimuat/);

    await setting('inarisk','monev').click();
    const das=page.getByRole('checkbox',{name:'Batas DAS',exact:true});
    await das.check();
    await page.waitForFunction(()=>document.querySelector('#monev-count')?.textContent==='1 aktif');
    assert.equal(await imageCount('floodOverlay'),2);

    await setting('inarisk','slope').click();
    await page.locator('#slope-visible').check();
    await pressed('slope-toggle');
    await setting('slope','rainfall').click();
    await page.locator('#rainfall-visible').check();
    await pressed('rainfall-toggle');
    for(const pane of ['slopeOverlay','rainfallOverlay'])assert.equal(await imageCount(pane),1);

    await setting('rainfall','inarisk').click();
    await page.locator('#inarisk-visible').uncheck();
    assert.equal(await page.locator('.copernicus-flood-raster').count(),0);
    assert.equal(await imageCount('floodOverlay'),1);
    assert.equal(await imageCount('slopeOverlay'),1);
    assert.equal(await imageCount('rainfallOverlay'),1);

    bnpbAvailable=true;
    await page.locator('#inarisk-service').selectOption(flood.service);
    await page.locator('#inarisk-visible').check();
    await pressed('inarisk-toggle');
    await page.locator('#inarisk-opacity').fill('55');
    assert.equal(await page.locator('.leaflet-floodOverlay-pane > .leaflet-layer').filter({has:page.locator('img[src*="layer_bahaya_banjir"]')}).evaluate(layer=>layer.style.opacity),'0.55');
    await setting('inarisk','slope').click();
    await page.locator('#slope-visible').uncheck();
    earthEngineAvailable=false;
    await page.locator('#slope-visible').check();
    await page.locator('.leaflet-slopeOverlay-pane canvas[data-terrain=drawn]').first().waitFor();
    assert.match(await page.locator('#slope-source').textContent(),/Mapzen/);
    await pressed('slope-toggle');

    const paneOrder=await page.evaluate(() => ['slopeOverlay','rainfallOverlay','floodOverlay','officeConnections','marker']
      .map(name=>Number(getComputedStyle(document.querySelector('.leaflet-'+name+'-pane')).zIndex)));
    assert(paneOrder.every((level,index)=>index===0||level>paneOrder[index-1]),paneOrder.join(' < '));
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('PASS: risk controls, Copernicus fallback, Monev, independent layers, and slope fallback, viewport',width);
  }
} finally {
  await browser.close();
}
