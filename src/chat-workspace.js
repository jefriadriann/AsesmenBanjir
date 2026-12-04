import guides from './juknis-catalog.json';
import './chat-workspace.css';

export function mountKnowledge(host) {
  const guidesPanel=document.createElement('section');
  guidesPanel.className='knowledge-workspace';
  guidesPanel.innerHTML=`<h2>Petunjuk teknis penanggulangan bencana</h2>
    <div class="guide-grid">${guides.map(guide=>`<article><p>Dokumen PDF · ${guide.pages} halaman</p>
    <h3>${guide.title}</h3><div><a href="${guide.url}" target="_blank" rel="noopener">Buka PDF ↗</a>
    <a href="${guide.url}" download>Unduh PDF</a></div></article>`).join('')}</div>`;

  const chat=document.createElement('section');
  chat.className='knowledge-workspace';
  chat.innerHTML=`<div class="chat-intro"><h2>Tanya SEKAR</h2>
    <p>Tanyakan kesiapan KPw, kelas bahaya, berita kebencanaan, atau petunjuk teknis.</p>
    <div class="chat-examples"><button type="button">Seberapa siap KPw Aceh menghadapi banjir?</button>
    <button type="button">Apa langkah evakuasi menurut juknis gempa dan tsunami?</button></div></div>
    <div class="chat-history" role="log" aria-label="Percakapan"></div>
    <form class="chat-form"><label for="sekar-question">Pertanyaan</label>
    <div><input id="sekar-question" required maxlength="600" placeholder="Contoh: Sarpras banjir apa yang belum tersedia di Aceh?">
    <button type="submit">Kirim</button></div><p class="chat-status" role="status"></p></form>`;
  host.append(chat,guidesPanel);
  const form=chat.querySelector('form'),input=form.querySelector('input'),send=form.querySelector('button');
  const history=chat.querySelector('.chat-history'),status=chat.querySelector('.chat-status');
  const priorQuestions=[];
  const message=(kind,text)=>{
    const article=document.createElement('article');
    article.className='chat-message '+kind;
    const label=document.createElement('strong');
    label.textContent=kind==='question'?'Anda':'SEKAR';
    const body=document.createElement('p');
    body.textContent=text;
    article.append(label,body);
    history.append(article);
    return article;
  };
  chat.querySelectorAll('.chat-examples button').forEach(button=>button.onclick=()=>{
    if(send.disabled)return;
    input.value=button.textContent;
    form.requestSubmit();
  });
  form.onsubmit=async event=>{
    event.preventDefault();
    const question=input.value.trim();
    if(!question||send.disabled)return;
    message('question',question);
    input.value='';
    send.disabled=true;
    status.textContent='Memeriksa data dan sumber…';
    try {
      const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({question,priorQuestions:priorQuestions.slice(-4)}),signal:AbortSignal.timeout(35000)});
      const data=await response.json();
      if(!response.ok)throw Error(data.error);
      const article=message('answer',data.answer);
      const note=document.createElement('small');
      note.textContent=data.mode==='llm'?'Jawaban LLM berbasis sumber':'Jawaban berbasis pencarian data';
      article.append(note);
      const links=document.createElement('ul');
      for(const {title,url} of new Map(data.sources.map(s=>[s.url,s])).values()){
        const destination=new URL(url,location.href);
        if(destination.protocol!=='https:'&&destination.origin!==location.origin) continue;
        const li=document.createElement('li'),a=document.createElement('a');
        a.href=destination.href;
        a.textContent=title;
        if(!url.startsWith('#')) {a.target='_blank';a.rel='noopener noreferrer';}
        li.append(a);
        links.append(li);
      }
      if(links.childElementCount)article.append(links);
      priorQuestions.push(question);
      status.textContent='';
      article.scrollIntoView({block:'nearest'});
    } catch {
      input.value=question;
      status.textContent='Jawaban belum dapat dimuat. Coba kirim lagi.';
    } finally {send.disabled=false;input.focus({preventScroll:true});}
  };
  return view=>{chat.hidden=view!=='chatbot';guidesPanel.hidden=view!=='juknis';};
}
