import test from 'node:test';
import assert from 'node:assert/strict';
import {chatContext, groundedAnswer} from '../src/chat-context.js';

test('grounds a flood question in the office survey and district hazard',()=>{
  const result=chatContext('Seberapa siap KPw Aceh menghadapi banjir?');
  assert.equal(result.officeFacts[0].hazard.class,'Tinggi');
  assert.match(groundedAnswer(result).answer,/Kekurangan yang tercatat:[\s\S]*Motor Tempel/);
  assert.equal(chatContext('Bagaimana dengan beritanya?', ['KPw Aceh menghadapi banjir']).officeFacts[0].id,'KPW-01');
});

test('retrieves OCR passages with direct page references',()=>{
  const context=chatContext('Apa langkah evakuasi menurut juknis gempa dan tsunami?');
  assert(context.excerpts.length>0);
  for(const hit of context.excerpts) assert.match(hit.url,/^\/juknis\/gempa\.pdf#page=\d+$/);
  assert.match(groundedAnswer(context).answer,/Cuplikan OCR/);
});
