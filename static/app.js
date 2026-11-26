const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
if(get('theme')==='dark')document.body.classList.add('dark');
$('#themeBtn').onclick=()=>{document.body.classList.toggle('dark');set('theme',document.body.classList.contains('dark')?'dark':'light')};
$('#menuBtn').onclick=()=>$('#sidebar').classList.toggle('open');
$$('.unit-toggle').forEach(b=>b.onclick=()=>b.parentElement.classList.toggle('closed'));
const act=$('.topic-link.active');if(act)$$('.nav-unit').forEach(u=>{if(!u.contains(act))u.classList.add('closed')});
$('#search').oninput=e=>{const q=e.target.value.toLowerCase();$$('.topic-link').forEach(a=>a.style.display=a.textContent.toLowerCase().includes(q)?'':'none');if(q)$$('.nav-unit').forEach(u=>u.classList.remove('closed'))};
function progress(){const done=get('done',[]),links=$$('.topic-link');
 links.forEach(a=>a.classList.toggle('done',done.includes(a.dataset.slug)));
 const p=Math.round(100*links.filter(a=>done.includes(a.dataset.slug)).length/links.length);
 $('#progressText').textContent=p+'%';$('#progressBar').style.width=p+'%';
 $$('.modpct').forEach(m=>{const l=links.filter(a=>a.dataset.mod===m.dataset.mod);m.textContent=Math.round(100*l.filter(a=>done.includes(a.dataset.slug)).length/l.length)+'%'})}
progress();
const title=s=>($(`.topic-link[data-slug="${s}"]`)||{}).textContent?.replace('✓','')||s;
if(typeof TOPIC==='undefined'){
 const box=$('#recent'),items=[...get('bm',[]),...get('recent',[])].filter((v,i,a)=>a.indexOf(v)===i).slice(0,6);
 box.innerHTML=items.length?items.map(s=>`<a class="module-card" style="text-decoration:none;color:inherit" href="/topic/${s}"><div class="module-num">${get('bm',[]).includes(s)?'★ BOOKMARK':'RECENT'}</div><h3>${title(s)}</h3></a>`).join(''):'<p class="muted">Topics you visit will appear here.</p>';
}else{
 set('recent',[TOPIC.slug,...get('recent',[]).filter(s=>s!==TOPIC.slug)].slice(0,8));
 const bm=$('#bmBtn'),rb=()=>bm.textContent=get('bm',[]).includes(TOPIC.slug)?'★':'☆';rb();
 bm.onclick=()=>{let b=get('bm',[]);b=b.includes(TOPIC.slug)?b.filter(s=>s!==TOPIC.slug):[...b,TOPIC.slug];set('bm',b);rb()};
 $('#doneBtn').onclick=()=>{const d=get('done',[]);if(!d.includes(TOPIC.slug))set('done',[...d,TOPIC.slug]);progress();$('#doneBtn').textContent='✓ Completed'};
 $('#animBtn').onclick=async()=>{for(const n of $$('#flow .visual-node')){n.classList.add('on');await new Promise(r=>setTimeout(r,700));n.classList.remove('on')}};
 const ed=CodeMirror.fromTextArea($('#code'),{mode:'text/x-java',lineNumbers:true,theme:'material-darker',indentUnit:2});ed.setValue(C.example.code);
 $('#resetBtn').onclick=()=>ed.setValue(C.example.code);
 $('#copyBtn').onclick=()=>navigator.clipboard.writeText(ed.getValue());
 $('#runBtn').onclick=async()=>{const o=$('#console'),b=$('#runBtn');o.textContent='Compiling & running…';b.disabled=true;
  try{const r=await fetch('/api/run-java',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:ed.getValue(),stdin:$('#stdin').value})});
   const j=await r.json();
   if(j.error)o.textContent=j.error;
   else o.textContent=[j.compile_output&&'⛔ Compilation error:\n'+j.compile_output,j.stderr&&'⚠ Runtime error:\n'+j.stderr,j.stdout,j.message,`[${j.status||''} ${j.time||''}s]`].filter(Boolean).join('\n')}
  catch{o.textContent='Network error.'}b.disabled=false};
 const Q=C.quiz,qz=$('#quiz');let h='';
 const card=b=>`<div class="q">${b}</div>`;
 (Q.mcq||[]).forEach((q,i)=>h+=card(`<b>MCQ ${i+1}.</b> ${q.q}${q.options.map((o,j)=>`<button class="opt" data-q="${i}" data-j="${j}">${o}</button>`).join('')}<div class="ans">${q.why}</div>`));
 (Q.concept||[]).forEach((q,i)=>h+=card(`<b>Concept ${i+1}.</b> ${q.q}<br><button class="reset-btn rv">Show answer</button><div class="ans">${q.a}</div>`));
 (Q.output||[]).forEach((q,i)=>h+=card(`<b>Predict output ${i+1}.</b><pre>${q.code.replace(/</g,'&lt;')}</pre><button class="reset-btn rv">Show answer</button><div class="ans">${q.a}</div>`));
 if(Q.challenge)h+=card(`<b>Challenge.</b> ${Q.challenge.q}<br><button class="reset-btn rv">Show hint</button><div class="ans">${Q.challenge.a}</div>`);
 qz.innerHTML=h||'<p class="muted">Question bank for this topic is not authored yet.</p>';
 let score=0;$$('.opt').forEach(b=>b.onclick=()=>{const q=Q.mcq[b.dataset.q],ok=+b.dataset.j===q.answer;
  $$(`.opt[data-q="${b.dataset.q}"]`).forEach((x,j)=>{x.disabled=true;if(j===q.answer)x.classList.add('good')});if(!ok)b.classList.add('bad');
  b.parentElement.querySelector('.ans').style.display='block';if(ok)score++;
  const s=get('scores',{});s[TOPIC.slug]=score;set('scores',s)});
 $$('.rv').forEach(b=>b.onclick=()=>b.nextElementSibling.style.display='block');
}

/* ---- Tutor chatbot ---- */
(()=>{const fab=$('#chatFab'),panel=$('#chatPanel'),log=$('#chatLog'),inp=$('#chatInput');let hist=[],busy=false;
 const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 const inl=s=>esc(s).replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>');
 const md=t=>t.split('```').map((p,i)=>i%2?'<pre><code>'+esc(p.replace(/^\w*\n/,'')).trim()+'</code></pre>':inl(p)).join('');
 const add=(cls,html)=>{const d=document.createElement('div');d.className='msg '+cls;d.innerHTML=html;log.appendChild(d);log.scrollTop=log.scrollHeight;return d};
 const toggle=()=>{panel.hidden=!panel.hidden;if(!panel.hidden){inp.focus();if(!log.children.length)add('bot','Hi! I\'m your Java tutor. Ask me anything about '+(typeof TOPIC!=='undefined'?'<b>'+esc(TOPIC.title)+'</b> or':'')+' your OOPs syllabus.')}};
 fab.onclick=toggle;$('#chatClose').onclick=toggle;
 async function send(text){text=(text||inp.value).trim();if(!text||busy)return;inp.value='';busy=true;
  add('me',esc(text));hist.push({role:'user',content:text});const w=add('bot','Thinking…');
  try{const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:hist,topic:typeof TOPIC!=='undefined'?TOPIC.title:''})});
   const j=await r.json();if(j.error){w.textContent=j.error;hist.pop()}else{w.innerHTML=md(j.reply);hist.push({role:'assistant',content:j.reply})}}
  catch{w.textContent='Network error.';hist.pop()}
  busy=false;log.scrollTop=log.scrollHeight}
 $('#chatSend').onclick=()=>send();inp.onkeydown=e=>{if(e.key==='Enter')send()};
 $$('.chip').forEach(c=>c.onclick=()=>send(c.textContent));
})();
