import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {locationCoords} from '../src/distance.js';
const data=JSON.parse(readFileSync(new URL('../public/locations.json',import.meta.url)));const meta=JSON.parse(readFileSync(new URL('../public/coordinate-import.json',import.meta.url)));
test('import keeps 114 unique records and matching import status counts',()=>{assert.equal(data.length,114);assert.equal(new Set(data.map(d=>d.id)).size,114);assert.equal(data.filter(d=>d.type==='kpw').length,46);assert.equal(data.filter(d=>d.type==='kas').length,68);for(const [status,count]of Object.entries(meta.statusCounts))assert.equal(data.filter(d=>d.status===status).length,count);assert.equal(meta.withCoordinates,114);});
test('Sumut uses the submitted office coordinate without rounding or promotion',()=>{const d=data.find(d=>d.id==='KPW-02');assert.deepEqual(locationCoords(d),[3.590823784811896,98.67707521934317]);assert.equal(d.status,'ready_for_review');assert.equal(d.verifiedOfficeCoords,null);assert.match(d.address,/Balai Kota/);});
test('cross-checked KPw use mapped and user-confirmed office points',()=>{
 const jakarta=data.find(d=>d.id==='KPW-13');
 assert.deepEqual(locationCoords(jakarta),[-6.1806889,106.8358129]);
 assert.equal(jakarta.status,'verified');
 assert.deepEqual(meta.heldCoordinateIds,[]);
 const papua=data.find(d=>d.id==='KPW-45');
 assert.equal(papua.status,'verified');
 assert.deepEqual(locationCoords(papua),[-0.9231190827546216,134.05601221474228]);
 const sultra=data.find(d=>d.id==='KPW-39');
 assert.equal(sultra.status,'verified');
 assert.deepEqual(locationCoords(sultra),[-4.0282997069174575,122.541322210685]);
 assert.equal(data.filter(d=>d.type==='kpw'&&d.status==='needs_confirmation').length,0);
});
test('all SKMU use supplied coordinates and Tidore uses the Soa Sio point',()=>{const skmu=data.filter(d=>d.type==='kas');assert.ok(skmu.every(d=>d.status==='provided'&&locationCoords(d)?.length===2));const d=skmu.find(d=>d.id==='KT-088');assert.equal(d.bank,'BRI');assert.equal(d.kpw,'Maluku Utara');assert.deepEqual(locationCoords(d),[0.6739744983082754,127.45425117365735]);});
