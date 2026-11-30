import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {writeArrayBuffer} from 'geotiff';
import {rasterClass} from '../lib/office-raster.js';
import {validSummary} from '../lib/webgis-summary.js';
const recorded = JSON.parse(readFileSync(new URL('../src/webgis-reference.json',import.meta.url)));
test('national WebGIS snapshot counts each alert office once and potential independently',()=>{
 assert.equal(validSummary(recorded),true);
 const incomplete=structuredClone(recorded);
 incomplete.offices.pop();
 assert.equal(validSummary(incomplete),false);
 const duplicate=structuredClone(recorded);
 duplicate.offices[0].name=duplicate.offices[1].name;
 assert.equal(validSummary(duplicate),false);
 const loading=structuredClone(recorded);
 loading.counts.Normal=null;
 assert.equal(validSummary(loading),false);
});

import {filterMonitoring,mapValues} from '../lib/monitoring-filters.js';
const detail=recorded.detail;
const filters={province:'',district:'',basis:'baseline',hazard:'',sampling:'kab'};
test('national infographic reconciles to the published matrix in the same snapshot',()=>{
 const report=filterMonitoring(detail,filters);
 assert.deepEqual(report.statusCounts.slice(0,4),['Normal','Waspada','Siaga','Awas'].map(s=>recorded.counts[s]));
 assert.equal(report.high,recorded.counts['Potensi Tinggi']);
 assert.equal(report.areas.length,new Set(report.areas.map(d=>d.id)).size);
});
test('district, hazard and projection select the correct cells without reclassifying office status from raster',()=>{
 const area=detail.districts.find(d=>d.baseline.some((c,i)=>c!==d.proyeksi[i])&&detail.offices.some(o=>o.district===d.id));
 const hazard=String(area.baseline.findIndex((c,i)=>c!==area.proyeksi[i]));
 const scope={...filters,province:area.province,district:area.id,basis:'proyeksi',hazard};
 const region=filterMonitoring(detail,scope);
 assert.equal(region.areas.length,1);assert.ok(region.rows.length);
 assert.equal(region.hazards.length,1);assert.equal(region.rows[0].potential,area.proyeksi[hazard]);
 assert.equal(region.rows[0].level,mapValues(area,'proyeksi','status',detail.matrix)[hazard]);
 const raster=filterMonitoring(detail,{...scope,sampling:'raster'},{rows:{}});
 assert.deepEqual(raster.statusCounts,region.statusCounts);assert.equal(raster.measured,false);
 assert.equal(raster.hazards[0].counts[4],region.rows.length);
});

test('office raster uses the highest valid index in the 150 m neighbourhood and ignores NoData',async()=>{
 const pixels=new Float32Array(121).fill(255);
 const result=()=>rasterClass(writeArrayBuffer(pixels,{width:11,height:11,BitsPerSample:[32],SampleFormat:[3],GDAL_NODATA:'255'}));
 assert.equal(await result(),0);
 pixels[60]=0.2;
 assert.equal(await result(),1);
 pixels[0]=0.5;
 assert.equal(await result(),2);
 pixels[120]=0.8;
 assert.equal(await result(),3);
 pixels[1]=5;
 await assert.rejects(result(),/skala InaRISK/);
});
