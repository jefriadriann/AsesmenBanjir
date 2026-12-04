import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {childrenOf,directoryFamilies} from '../src/directory.js';
const data=JSON.parse(readFileSync(new URL('../public/locations.json',import.meta.url)));
test('all 68 SKMU have exactly one parent KPw according to the source',()=>{const parents=data.filter(d=>d.type==='kpw');const all=parents.flatMap(p=>childrenOf(data,p.id));assert.equal(all.length,68);assert.equal(new Set(all.map(d=>d.id)).size,68);});
test('Aceh and Sumut child offices remain distinct',()=>{assert.deepEqual(childrenOf(data,'KPW-01').map(d=>d.name),['Blangpidie','Meulaboh']);assert.deepEqual(childrenOf(data,'KPW-02').map(d=>d.name),[]);});
test('child search results reveal their parent rather than flattening the tree',()=>{const rows=data.filter(d=>d.name==='Blangpidie');const families=directoryFamilies(data,rows);assert.equal(families.length,1);assert.equal(families[0].id,'KPW-01');assert.equal(directoryFamilies(data,data).length,46);});
test('SKMU without supplied coordinates are omitted from the updated directory',()=>{assert.ok(!data.some(d=>d.name==='Kabanjahe'&&d.type==='kas'));});
