import assert from 'node:assert/strict';
import {measurePath} from '../../src/distance.js';
import {readFileSync} from 'node:fs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
const base=new URL(process.env.BASE_URL||'http://localhost:3002');
const locations=JSON.parse(readFileSync(new URL('../../public/locations.json',import.meta.url)));
const lkaPoints=JSON.parse(readFileSync(new URL('../../src/lka-kpw.json',import.meta.url)));
const office=locations.find(({id})=>id==='KPW-30');
const skmu=locations.find(({id})=>id==='KT-017');
const expected=measurePath([office.coords,lkaPoints[office.id].point]).meters;
try {
  for (const width of [1440,390]) {
    const page=await browser.newPage({viewport:{width,height:900},ignoreHTTPSErrors:true});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const popup=page.locator('.leaflet-popup');
    const result=page.locator('#distance-result');
    const points=()=>result.getAttribute('data-point-count');

    async function start(location) {
      await page.goto(new URL('#peta/'+location.id,base).href,{waitUntil:'domcontentloaded'});
      await page.locator('.network-popup').waitFor();
      await page.locator('.console-tools > summary').click();
      await page.locator('#map-measure').click();
      await page.locator('#distance-clear').click();
      await popup.waitFor({state:'detached'});
    }

    await start(office);
    const officeMarker=page.getByRole('button',{name:'KPw '+office.name,exact:true});
    const lkaMarker=page.locator('.lka-map-marker[title="LKA 1 · KPw '+office.name+'"]');
    await officeMarker.click();
    assert.equal(await points(),'1');
    await lkaMarker.click();
    assert.equal(await points(),'2');
    assert(Math.abs(Number(await result.getAttribute('data-meters'))-expected)<.01);
    assert.equal(await popup.count(),0);
    await page.locator('#distance-undo').click();
    assert.equal(await points(),'1');
    await lkaMarker.click();
    await page.locator('#distance-finish').click();
    await officeMarker.click();
    assert.equal(await points(),'2');
    assert.equal(await popup.count(),0);

    await page.keyboard.press('Escape');
    assert(await page.locator('#distance-panel').isHidden());
    await lkaMarker.click();
    await page.locator('.lka-point-popup').waitFor();
    await start(skmu);
    const skmuMarker=page.getByRole('button',{name:skmu.name,exact:true});
    await skmuMarker.click();
    assert.equal(await points(),'1');
    assert.equal(await popup.count(),0);
    await page.locator('#distance-clear').click();
    await skmuMarker.focus();
    await page.keyboard.press('Enter');
    assert.equal(await points(),'1');
    assert.equal(await popup.count(),0);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#map-measure').getAttribute('aria-pressed'),'false');
    await skmuMarker.click();
    await page.locator('.network-popup h3').getByText('SKMU '+skmu.name).waitFor();
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('PASS: measure-only clicks and exact KPw, SKMU, LKA coordinates, viewport',width);
  }
} finally {
  await browser.close();
}
