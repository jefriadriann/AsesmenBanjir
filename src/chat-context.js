import locations from '../public/locations.json' with {type:'json'};
import survey from './kpw-published-results.json' with {type:'json'};
import questions from './kpw-survey.json' with {type:'json'};
import reference from './webgis-reference.json' with {type:'json'};
import documents from './juknis-index.json' with {type:'json'};

const normalize = value => String(value ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const contains = (text, phrase) => phrase && (' '+text+' ').includes(' '+phrase+' ');
const topics = [
  ['banjir', /\b(banjir|genangan|pompa|dayung|pelampung)\b/i, [89,93,97,101,102,106,110,114,117], 0],
  ['gempa', /\b(gempa|tsunami)\b/i, [31,32,118,119,121]],
  ['erupsi', /\b(erupsi|gunung api|vulkanik)\b/i, [25,124]],
  ['asap', /\b(asap|karhutla)\b/i, [25,127,130], 4],
];
const common = [4,5,9,31,32,49,55,67];
const quantities = {5:[6], 49:[50,51], 55:[56,57], 67:[68], 89:[91,92], 93:[95,96], 97:[99,100],
  102:[104,105], 106:[108,109], 110:[112,113], 114:[115,116], 121:[122,123], 124:[125,126], 127:[128,129]};
const stopWords = new Set(['seberapa','menghadapi','menurut','juknis','dalam','untuk','yang','bagaimana','seperti']);
const labels = new Map(questions.map(q=>[q.id,q.label]));
const offices = locations.filter(o=>o.type==='kpw');
const urlFor = doc => '/juknis/'+doc.id+'.pdf';


export function chatContext(question, priorQuestions=[], news=null) {
  const prompt = normalize(question);
  const conversation = [prompt,...priorQuestions.map(normalize).reverse()];
  const matches = text => offices.map(office=>({
    office, match:[office.name,office.city,office.id].map(normalize).filter(phrase=>contains(text,phrase)).sort((a,b)=>b.length-a.length)[0],
  })).filter(x=>x.match).sort((a,b)=>b.match.length-a.match.length);
  const matched = conversation.map(matches).find(rows=>rows.length) || [];
  const selected = matched.filter(({match},index)=>!matched.slice(0,index).some(item=>contains(item.match,match))).slice(0,4);
  const topic = conversation.map(text=>topics.find(([,pattern])=>pattern.test(text))).find(Boolean);
  const [key,,specific=[],hazardIndex] = topic || [];
  const words = new Set(prompt.split(' ').filter(w=>w.length>=4&&!stopWords.has(w)));
  const found = documents.filter(doc=>!key||key===doc.id).flatMap(doc=>doc.pages.slice(2).flatMap((text,index)=>{
    const chunks=text.match(/[\s\S]{1,950}(?:\s|$)/g) || [];
    return chunks.map(excerpt=>({title:doc.title,page:index+3,url:urlFor(doc)+'#page='+(index+3),excerpt,score:[...words].reduce((score,w)=>score+Math.min(3,normalize(excerpt).split(' ').filter(word=>word===w).length),0)}));
  })).filter(hit=>hit.score>0).sort((a,b)=>b.score-a.score);
  const excerpts = found.filter((hit,index)=>found.findIndex(other=>other.url===hit.url)===index).slice(0,4);
  const officeFacts = selected.map(({office})=>{
    const mapped=reference.detail.offices.find(o=>normalize(o.name)===normalize(office.name));
    const district=reference.detail.districts.find(d=>d.id===mapped?.district);
    const record=survey[office.id];
    const answer=record?.answers || {};
    const fields=ids=>ids.map(id=>({label:labels.get(id),value:answer[id]??null,
      counts:(quantities[id]||[]).filter(key=>answer[key]!=null).map(key=>({label:labels.get(key),value:answer[key]}))}));
    const area = [office.name,office.city,district?.province].map(normalize).filter(Boolean);
    return {
      name:office.name, city:office.city, id:office.id, source:record?.source,
      hazard: district && Number.isInteger(hazardIndex) ? {name:reference.detail.hazards[hazardIndex].name,
        area:district.name,class:reference.detail.classes[district.baseline[hazardIndex]],asOf:reference.asOf} : null,
      common:fields(common), specific:fields(specific), simulation:answer[81]??null,
      details:record ? Object.entries(answer).map(([id,value])=>({label:labels.get(Number(id)),value})).filter(x=>x.label) : [],
      news:news?.items?.filter(item=>area.some(term=>contains(normalize(item.title+' '+(item.summary||'')),term)))
        .slice(0,4).map(({title,url,publishedAt,stale})=>({title,url,publishedAt,stale})) || [],
    };
  });
  return {officeFacts,excerpts,newsFetchedAt:news?.fetchedAt??null,reported:Object.keys(survey).length};
}

export function groundedAnswer(context) {
  const lines=[], sources=[];
  for (const office of context.officeFacts) {
    lines.push('KPw '+office.name+' · '+office.city);
    if (office.hazard) {
      const {name,area,class:level,asOf}=office.hazard;
      lines.push(name+' · Kelas bahaya InaRISK '+level+' di '+area+' (snapshot '+String(asOf).slice(0,10)+').');
      sources.push({title:'Kelas bahaya InaRISK',url:'#ringkasan'});
    }
    if (office.source) {
      lines.push(office.source+' · Simulasi: '+(office.simulation??'belum terisi'));
      const fields=[...office.specific,...office.common];
      const unavailable = field => /^(?:tidak tersedia|belum|tersedia,? tetapi tidak berfungsi)/i.test(String(field.value));
      const format = ({label,value,counts}) => '• '+label+' — '+value+
        (counts.length?' ('+counts.map(count=>count.label+': '+count.value).join('; ')+')':'');
      const gaps=fields.filter(field=>field.value!=null&&unavailable(field));
      if(gaps.length)lines.push('Kekurangan yang tercatat:\n'+gaps.map(format).join('\n'));
      const available=fields.filter(field=>field.value!=null&&!unavailable(field));
      if(available.length)lines.push('Sarpras dan kesiapan yang dilaporkan:\n'+available.map(format).join('\n'));
      const missing=fields.filter(x=>x.value==null).map(x=>x.label);
      if (missing.length) lines.push('Belum terisi di survei: '+missing.join(', ')+'.');
      sources.push({title:'Hasil Sarpras '+office.name,url:'#sarpras/'+office.id},{title:'Simulasi '+office.name,url:'#simulasi/'+office.id});
    } else lines.push('Hasil survei KPw ini belum tersedia.');
    lines.push(office.news.length ? 'Berita yang menyebut wilayah ini:' : context.newsFetchedAt ? 'Belum ada berita wilayah ini yang cocok dalam feed.' : 'Feed berita terkini belum tersedia.');
    for (const item of office.news) {
      lines.push('• '+item.title+' · '+String(item.publishedAt).slice(0,10)+(item.stale?' (arsip feed)':''));
      sources.push({title:item.title,url:item.url});
    }
  }
  if (context.excerpts.length) {
    const hit=context.excerpts[0];
    lines.push('Cuplikan OCR · '+hit.title+' · hlm. '+hit.page,hit.excerpt.trim());
    sources.push(...context.excerpts.map(({title,url,page})=>({title:title+' · hlm. '+page,url})));
  }
  if (!lines.length) lines.push('Ada hasil survei untuk '+context.reported+' KPw. Sebutkan nama KPw atau topik juknis yang ingin dicari.');
  return {answer:lines.join('\n\n'),sources};
}
