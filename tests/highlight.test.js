import test from 'node:test';
import assert from 'node:assert/strict';
import {highlights} from '../src/highlight.js';
const now = Date.now();
const quake = {topics:['earthquake'],title:'Gempa M 6,4 di Jawa',publishedAt:new Date(now).toISOString(),url:'https://example.org/q',impact:1};
test('highlight shows recent major events once per topic',()=>{
  const flood = {...quake,topics:['flood'],title:'Banjir, ribuan warga mengungsi',impact:2};
  assert.deepEqual(highlights([quake,{...quake,url:'https://example.org/other'},flood],now),[quake,flood]);
});
test('hide old, unsafe and minor stories',()=>{
  for(const change of [{publishedAt:new Date(now-86400000).toISOString()},{url:'javascript:void(0)'},{title:'Gempa M 4,5'}])
    assert.deepEqual(highlights([{...quake,...change}],now),[]);
});
