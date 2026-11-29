(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const themeButton=$('reading-theme');
  let dark=false;
  try {dark=localStorage.getItem('publicnotes-reading-theme')==='dark';}catch{}
  function applyTheme(){document.documentElement.classList.toggle('reading-dark',dark);if(themeButton){themeButton.setAttribute('aria-pressed',String(dark));themeButton.textContent=dark?'Light mode':'Dark mode';}}
  applyTheme();themeButton?.addEventListener('click',()=>{dark=!dark;applyTheme();try{localStorage.setItem('publicnotes-reading-theme',dark?'dark':'light');}catch{}});
  let largeText=false;try{largeText=localStorage.getItem('publicnotes-reading-size')==='large';}catch{}
  const sizeButton=$('reading-size');const applySize=()=>{document.documentElement.classList.toggle('reading-large',largeText);if(sizeButton){sizeButton.textContent=largeText?'A−':'A+';sizeButton.setAttribute('aria-pressed',String(largeText));sizeButton.setAttribute('aria-label',largeText?'Use standard text':'Use larger text');}};applySize();sizeButton?.addEventListener('click',()=>{largeText=!largeText;applySize();try{localStorage.setItem('publicnotes-reading-size',largeText?'large':'standard');}catch{}});
  if($('paper-search')){
    const apply=()=>{
      const terms=$('paper-search').value.toLowerCase().trim().split(/\s+/).filter(Boolean),year=$('paper-year').value,stage=$('paper-stage').value;
      let count=0;
      document.querySelectorAll('.paper-entry').forEach(card=>{const visible=(!year||card.dataset.year===year)&&(!stage||card.dataset.stage===stage)&&terms.every(t=>card.dataset.paperQuery.includes(t));card.hidden=!visible;if(visible)count++;});
      document.querySelectorAll('.paper-year-group').forEach(group=>{group.hidden=![...group.querySelectorAll('.paper-entry')].some(card=>!card.hidden);});
      $('paper-result-count').textContent=`${count} ${count===1?'paper':'papers'} · official links + personal writing workspaces`;$('paper-no-results').hidden=count!==0;
      const p=new URLSearchParams();if(year)p.set('year',year);if(stage)p.set('stage',stage);if(terms.length)p.set('q',$('paper-search').value);history.replaceState(null,'',location.pathname+(p.size?'?'+p:'')+location.hash);
    };
    const p=new URLSearchParams(location.search);$('paper-search').value=p.get('q')||'';
    for(const [id,key] of [['paper-year','year'],['paper-stage','stage']])if([...$(id).options].some(o=>o.value===p.get(key)))$(id).value=p.get(key);
    $('paper-search').addEventListener('input',apply);$('paper-year').addEventListener('change',apply);$('paper-stage').addEventListener('change',apply);
    $('paper-clear').addEventListener('click',()=>{$('paper-search').value='';$('paper-year').value='';$('paper-stage').value='';apply();});apply();
  }
  const workspace=document.querySelector('[data-workspace]');
  if(workspace){
    const key='publicnotes-draft-v1:'+workspace.dataset.workspace;
    let draft={question:'',answer:'',target:150,duration:8,remaining:480,deadline:null};
    try{const raw=JSON.parse(localStorage.getItem(key)||'null');if(raw&&typeof raw.question==='string'&&typeof raw.answer==='string'){draft.question=raw.question.slice(0,30000);draft.answer=raw.answer.slice(0,100000);if([150,250,500].includes(raw.target))draft.target=raw.target;if([8,10,15,30].includes(raw.duration))draft.duration=raw.duration;draft.remaining=Number.isFinite(raw.remaining)?Math.max(0,Math.min(1800,raw.remaining)):draft.duration*60;draft.deadline=Number.isFinite(raw.deadline)?raw.deadline:null;}}catch{}
    $('workspace-question').value=draft.question;$('workspace-answer').value=draft.answer;$('workspace-target').value=String(draft.target);$('workspace-duration').value=String(draft.duration);
    const save=()=>{try{localStorage.setItem(key,JSON.stringify(draft));$('workspace-status').textContent='Draft saved on this browser';}catch{$('workspace-status').textContent='Storage unavailable — download your draft before leaving';}};
    const count=()=>{const words=draft.answer.trim()?draft.answer.trim().split(/\s+/).length:0;$('workspace-word-count').textContent=`${words} / ${draft.target} words${words>draft.target?' · above your target':''}`;};
    const clock=()=>{if(draft.deadline){draft.remaining=Math.max(0,Math.ceil((draft.deadline-Date.now())/1000));if(!draft.remaining){draft.deadline=null;save();$('workspace-status').textContent='Writing time finished. Your draft remains editable.';}}$('workspace-clock').textContent=`${String(Math.floor(draft.remaining/60)).padStart(2,'0')}:${String(draft.remaining%60).padStart(2,'0')}`;$('workspace-timer').textContent=draft.deadline?'Pause timer':draft.remaining===0?'Restart timer':'Start timer';};
    $('workspace-question').addEventListener('input',()=>{draft.question=$('workspace-question').value;save();});
    $('workspace-answer').addEventListener('input',()=>{draft.answer=$('workspace-answer').value;count();save();});
    $('workspace-target').addEventListener('change',()=>{draft.target=Number($('workspace-target').value);count();save();});
    $('workspace-duration').addEventListener('change',()=>{draft.duration=Number($('workspace-duration').value);draft.remaining=draft.duration*60;draft.deadline=null;clock();save();});
    $('workspace-timer').addEventListener('click',()=>{if(draft.deadline){draft.remaining=Math.max(0,Math.ceil((draft.deadline-Date.now())/1000));draft.deadline=null;}else{if(!draft.remaining)draft.remaining=draft.duration*60;draft.deadline=Date.now()+draft.remaining*1000;}clock();save();});
    $('workspace-export').addEventListener('click',()=>{const text=document.querySelector('h1').textContent+'\n\nQUESTION / PROMPT\n'+draft.question+'\n\nYOUR ANSWER\n'+draft.answer+'\n\nPersonal draft — not an official model answer.\n';const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='public-notes-'+workspace.dataset.workspace.split('/').pop().replace('.html','')+'-draft.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
    $('workspace-print').addEventListener('click',()=>window.print());
    document.addEventListener('visibilitychange',clock);count();clock();setInterval(clock,1000);
  }
  document.querySelector('[data-open-paper]')?.addEventListener('click',()=>{
    $('paper-open-status').textContent='PDF requested in a separate tab. If it stays blank, return here and copy its address below. Public Notes has not checked whether UPSC finished loading it.';
  });
  $('copy-paper-address')?.addEventListener('click',async()=>{
    const input=$('paper-address'),status=$('paper-copy-status');
    try {await navigator.clipboard.writeText(input.value);status.textContent='PDF address copied. Paste it into Safari or Chrome’s address bar.';}
    catch {input.focus();input.select();input.setSelectionRange(0,input.value.length);status.textContent='The address is selected. Press and hold it, then choose Copy.';}
  });
  const esc = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const KEY = 'publicnotes-study-v1';
  const emptyState = () => ({version:1, saved:[], read:[], mistakes:[], attempts:0, correct:0});
  const validId = id => typeof id === 'string' && /^PN-(U|CA|D|S)\d{4}$/.test(id);
  function validate(value) {
    if (!value || value.version !== 1) throw Error('Unsupported progress file.');
    const state = emptyState();
    for (const k of ['saved','read','mistakes']) {
      if (!Array.isArray(value[k]) || value[k].length > 2000 || !value[k].every(validId)) throw Error('Invalid progress list.');
      state[k] = [...new Set(value[k])];
    }
    for (const k of ['attempts','correct']) {
      if (!Number.isSafeInteger(value[k]) || value[k] < 0) throw Error('Invalid attempt totals.');
      state[k] = value[k];
    }
    if (state.correct > state.attempts) throw Error('Invalid score totals.');
    return state;
  }
  let state = emptyState();
  let storageAvailable = true;
  try { const raw=localStorage.getItem(KEY); if(raw) state=validate(JSON.parse(raw)); }
  catch { storageAvailable=false; }
  function persist() {
    try { localStorage.setItem(KEY,JSON.stringify(state)); storageAvailable=true; }
    catch { storageAvailable=false; }
    paintButtons(); paintDesk(); paintTrails();
    const status = document.querySelector('.connected-tools .tool-status') || $('progress-status');
    if (!storageAvailable && status) status.textContent='Browser storage is unavailable. Export progress before leaving to keep this session.';
  }
  function toggle(list,id) {
    if (!validId(id)) return;
    state[list] = state[list].includes(id) ? state[list].filter(x=>x!==id) : [...state[list],id];
    persist(); if($('atlas-library')) renderLibrary();
  }
  function paintButtons() {
    document.dispatchEvent(new Event('publicnotes:notes-rendered'));
    document.querySelectorAll('[data-save]').forEach(b=>{
      const active=state.saved.includes(b.dataset.save);b.setAttribute('aria-pressed',String(active));b.textContent=active?'Saved ✓':'Save note';
    });
    document.querySelectorAll('[data-read]').forEach(b=>{
      const active=state.read.includes(b.dataset.read);b.setAttribute('aria-pressed',String(active));b.textContent=active?'Read ✓':'Mark as read';
    });
  }
  function paintTrails(){document.querySelectorAll('[data-trail-ids]').forEach(trail=>{const ids=trail.dataset.trailIds.split(','),read=ids.filter(id=>state.read.includes(id)).length;trail.querySelector('.trail-status').textContent=`${read} of ${ids.length} read`;trail.querySelector('progress').value=read;const next=ids.find(id=>!state.read.includes(id)),button=trail.querySelector('.trail-next');if(next){button.href=trail.querySelector('[data-read="'+next+'"]').closest('li').querySelector('a').getAttribute('href');button.textContent=read?'Continue this path →':'Start this path →';}else{button.href=trail.querySelector('.atlas-actions a:last-child').getAttribute('href');button.textContent='Path complete · practise now →';}});}
  document.addEventListener('click', async event=>{
    const save=event.target.closest('[data-save]');if(save){toggle('saved',save.dataset.save);return;}
    const read=event.target.closest('[data-read]');if(read){toggle('read',read.dataset.read);return;}
    const copy=event.target.closest('[data-reference]');if(copy){
      const id=copy.dataset.reference;
      const text=`Public Notes, ${document.querySelector('h1')?.textContent.trim() || id}. Article ${id}. https://publicnotes.org/articles/${id}.html`;
      const output=document.querySelector('.connected-tools .tool-status');
      try {await navigator.clipboard.writeText(text);output.textContent='Citation copied.';}
      catch {output.textContent='Copy this citation: '+text;}
    }
  });
  let notes=[];
  const needsIndex = $('atlas-library') || $('desk-read') || $('practice-results');
  const indexReady = needsIndex ? fetch('/assets/study-index.json?v=20261104').then(r=>{if(!r.ok)throw Error('The note index could not load.');return r.json();}).then(data=>{notes=data;paintDesk();if($('atlas-library'))initialiseLibrary();return data;}).catch(()=>{
    if($('atlas-count'))$('atlas-count').textContent='The full index could not load. The notes below remain available; reload to retry.';
    return [];
  }) : Promise.resolve([]);
  function paintDesk(){
    if(!$('desk-read'))return;
    const read=notes.length?state.read.filter(id=>notes.some(n=>n.id===id)).length:state.read.length;
    $('desk-read').textContent=`${read} / 1,028`;$('desk-meter').max=1028;$('desk-meter').value=read;
    $('desk-summary').textContent=state.attempts?`${state.saved.length} saved · ${state.correct}/${state.attempts} practice answers correct`:'Mark notes as read to build your study record.';
    const saved=state.saved.slice(-3).reverse().map(id=>notes.find(n=>n.id===id)).filter(Boolean);
    if(saved.length)$('desk-saved').innerHTML='<ul>'+saved.map(n=>`<li><a href="${esc(n.path)}">${esc(n.title)}</a></li>`).join('')+'</ul>';
    else $('desk-saved').innerHTML='<p>Save a note with its Save button and return to it here.</p>';
  }
  $('export-progress')?.addEventListener('click',()=>{
    const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download='public-notes-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    $('progress-status').textContent='Progress backup downloaded.';
  });
  $('import-progress')?.addEventListener('change',async event=>{
    const file=event.target.files?.[0];if(!file)return;
    try {
      if(file.size>200000)throw Error('This file is too large for a progress backup.');
      const imported=validate(JSON.parse(await file.text()));
      for(const k of ['saved','read','mistakes'])state[k]=[...new Set([...state[k],...imported[k]])];
      // Keep the larger lifetime counters so repeated imports never multiply scores.
      if(imported.attempts>state.attempts){state.attempts=imported.attempts;state.correct=imported.correct;}
      persist();$('progress-status').textContent=storageAvailable?'Progress merged with this browser.':'Progress imported for this session; browser storage is unavailable. Export a backup before leaving.';
    } catch(error){$('progress-status').textContent='Could not import: '+error.message;}
    event.target.value='';
  });
  let limit=24, view='all', area='';
  const areas={
    '1': /history|ancient|medieval|colonial|national movement|art and architecture|religious|world history|social institutions|population|post-independence/i,
    '2': /constitution|rights|parliament|federal|governance|international relations|democracy|polity|judiciary|administration|foreign/i,
    '3': /econom|income|bank|inflation|finance|development|agriculture|industry|livelihood|food/i,
    '4': /geography|earth|atmosphere|climate|ocean|water|ecology|biodiversity|pollution|disaster|environment/i,
    '5': /physics|electricity|chemistry|biology|biotech|space|digital|artificial intelligence|cyber|science|technology/i,
    '6': /ethic|public service values|psychology|CSAT|data interpretation|reasoning|numeracy/i
  };
  function initialiseLibrary(){
    const params=new URLSearchParams(location.search);$('atlas-search').value=params.get('q')||'';
    for(const [id,key] of [['atlas-theme','theme'],['atlas-kind','kind']]){
      const value=params.get(key)|| (key==='kind'&&params.get('series')==='current-affairs'?'Explainer':'');
      if([...$(id).options].some(o=>o.value===value))$(id).value=value;
    }
    view=['saved','read','unread'].includes(params.get('view'))?params.get('view'):'all';
    area=areas[params.get('area')]?params.get('area'):'';
    if(params.get('series')==='upsc')area='upsc';
    for(const id of ['atlas-search','atlas-theme','atlas-kind','atlas-sort'])$(id).addEventListener(id==='atlas-search'?'input':'change',()=>{limit=24;renderLibrary();});
    document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{view=b.dataset.view;limit=24;renderLibrary();}));
    $('atlas-clear').addEventListener('click',()=>{$('atlas-search').value='';$('atlas-theme').value='';$('atlas-kind').value='';$('atlas-sort').value='reference';view='all';area='';limit=24;renderLibrary();});
    $('atlas-more').addEventListener('click',()=>{const old=limit;limit+=24;renderLibrary();$('atlas-results').children[old]?.querySelector('a')?.focus();});
    renderLibrary();
  }
  function renderLibrary(){
    if(!$('atlas-library') || !notes.length)return;
    const terms=$('atlas-search').value.toLowerCase().trim().split(/\s+/).filter(Boolean), theme=$('atlas-theme').value,kind=$('atlas-kind').value;
    let matches=notes.filter(n=>(!theme||n.theme===theme)&&(!kind||n.kind===kind)&&(!area||(area==='upsc'?n.series==='upsc':areas[area].test(n.theme+' '+n.paper)))&&terms.every(t=>(n.title+' '+n.theme+' '+n.summary+' '+n.id+' '+n.paper).toLowerCase().includes(t))&&(view==='all'||(view==='saved'?state.saved.includes(n.id):view==='read'?state.read.includes(n.id):!state.read.includes(n.id))));
    const sort=$('atlas-sort').value;
    if(sort==='title')matches.sort((a,b)=>a.title.localeCompare(b.title));
    else if(sort==='new')matches.sort((a,b)=>(b.kind==='Revision')-(a.kind==='Revision')||a.id.localeCompare(b.id));
    else matches.sort((a,b)=>a.id.localeCompare(b.id));
    $('atlas-results').innerHTML=matches.slice(0,limit).map(n=>`<article class="atlas-card"><div class="card-top"><span class="ref">${esc(n.id)}</span><span class="type-pill">${esc(n.kind)}</span></div><h3><a href="${esc(n.path)}">${esc(n.title)}</a></h3><p>${esc(n.summary.length>210?n.summary.slice(0,210)+'…':n.summary)}</p><div class="card-bottom"><span>${esc(n.theme)}</span><button class="save-note" data-save="${esc(n.id)}" aria-pressed="false" aria-label="Save ${esc(n.title)}">Save note</button><button class="quiet-button" data-notebook-add="${esc(n.id)}" aria-pressed="false" aria-label="Add ${esc(n.title)} to notebook">+ Notebook</button></div></article>`).join('');
    $('atlas-count').textContent=`${matches.length.toLocaleString()} ${matches.length===1?'note':'notes'} · ${Math.min(limit,matches.length)} shown${area?' · subject area selected':''}`;
    $('atlas-empty').hidden=matches.length!==0;$('atlas-more').hidden=matches.length<=limit;
    document.querySelectorAll('[data-view]').forEach(b=>{const active=b.dataset.view===view;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
    const p=new URLSearchParams();if(terms.length)p.set('q',$('atlas-search').value);if(theme)p.set('theme',theme);if(kind)p.set('kind',kind);if(view!=='all')p.set('view',view);if(area)p.set(area==='upsc'?'series':'area',area);
    history.replaceState(null,'',location.pathname+(p.size?'?'+p.toString():''));paintButtons();
  }

  // Practice is entirely browser-side. Each question has one verified answer key.
  let bank=[], session=null, interval=null;
  const shuffle = values => {const out=[...values];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;};
  if($('guest-questions')){
    const sampler=JSON.parse($('guest-questions').textContent).map(q=>({...q,options:shuffle(q.options)}));
    let position=0,score=0,checked=false;
    const draw=()=>{
      const q=sampler[position];checked=false;$('guest-position').textContent=`${position+1} of ${sampler.length}`;
      $('guest-prompt').textContent=q.prompt;
      $('guest-options').innerHTML=q.options.map((o,i)=>`<label><input type="radio" name="guest-answer" value="${i}"><span>${esc(o.text)}</span></label>`).join('');
      $('guest-feedback').hidden=true;$('guest-feedback').className='answer-feedback';$('guest-check').hidden=false;$('guest-next').hidden=true;
    };
    $('guest-check').addEventListener('click',()=>{
      if(checked)return;
      const input=document.querySelector('input[name="guest-answer"]:checked'),q=sampler[position];
      if(!input){$('guest-feedback').hidden=false;$('guest-feedback').textContent='Choose one answer to get your explanation.';return;}
      checked=true;const answer=Number(input.value),right=q.options[answer].correct;
      if(right){score++;state.correct++;state.mistakes=state.mistakes.filter(id=>id!==q.note);}else if(!state.mistakes.includes(q.note))state.mistakes.push(q.note);
      state.attempts++;persist();
      document.querySelectorAll('#guest-options input').forEach((radio,i)=>{radio.disabled=true;radio.parentElement.classList.toggle('correct-option',q.options[i].correct);radio.parentElement.classList.toggle('wrong-option',i===answer&&!right);});
      $('guest-feedback').innerHTML=`<strong>${right?'Correct.':'Here is the connection.'}</strong><p>${esc(q.explanation)}</p>${right?'':`<p>Your choice describes ${esc(q.options[answer].concept)}.</p>`}<a href="${esc(q.path)}">Read ${esc(q.note)} →</a>`;
      $('guest-feedback').classList.toggle('incorrect',!right);$('guest-feedback').hidden=false;$('guest-check').hidden=true;$('guest-next').hidden=false;
      $('guest-next').textContent=position===sampler.length-1?'See your result →':'Next question →';$('guest-next').focus();
    });
    $('guest-next').addEventListener('click',()=>{
      if(!checked)return;position++;
      if(position<sampler.length){draw();$('guest-prompt').setAttribute('tabindex','-1');$('guest-prompt').focus();}
      else{$('guest-question-area').hidden=true;$('guest-summary').hidden=false;$('guest-position').textContent='Complete';$('guest-summary').innerHTML=`<h3>${score} / ${sampler.length} correct</h3><p>You are already studying as a guest. Continue with topics, flashcards or timed practice—no sign-in required.</p><div class="atlas-actions"><a class="atlas-button" href="/practice.html">Keep practising →</a><a class="atlas-button secondary" href="/study-paths.html">Choose a study path</a></div>`;}
    });draw();
  }
  if($('practice-start')){
    $('practice-start').disabled=true;
    fetch('/assets/practice-bank.json?v=20261104').then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{
      bank=data;$('practice-start').disabled=false;$('practice-message').textContent='Ready. Choose your subject and session.';
      const target=new URLSearchParams(location.search).get('note');
      const requestedTheme=new URLSearchParams(location.search).get('theme');
      if([...$('practice-theme').options].some(o=>o.value===requestedTheme))$('practice-theme').value=requestedTheme;
      const q=bank.find(q=>q.note===target);
      if(q){$('practice-theme').value=q.theme;$('practice-message').textContent='This session starts with your selected concept, followed by related subject practice.';}
    }).catch(()=>{$('practice-message').textContent='The question bank could not load. Reload this page to retry.';});
    $('practice-start').addEventListener('click',startSession);
    $('check-answer').addEventListener('click',checkAnswer);
    $('next-question').addEventListener('click',()=>{if(!session||session.finished)return;session.position++;showQuestion();});
    $('skip-question').addEventListener('click',()=>{if(!session||session.finished)return;session.answers[session.position]=null;session.position++;showQuestion();});
    $('session-end').addEventListener('click',finishSession);
  }
  function startSession(){
    const mode=$('practice-mode').value,theme=$('practice-theme').value,count=Number($('practice-count').value);
    let pool=bank.filter(q=>(!theme||q.theme===theme)&&(mode!=='mistakes'||state.mistakes.includes(q.note)));
    if(!pool.length){$('practice-message').textContent=mode==='mistakes'?'No recorded mistakes for this selection. Try mixed subjects or a new learning session.':'No questions in this selection.';return;}
    pool=shuffle(pool);
    const target=new URLSearchParams(location.search).get('note'),at=pool.findIndex(q=>q.note===target);
    if(at>0)pool.unshift(...pool.splice(at,1));
    session={mode,questions:pool.slice(0,count).map(q=>({...q,options:shuffle(q.options)})),answers:[],position:0,finished:false,checked:false,started:Date.now(),recorded:new Set()};
    session.deadline=Date.now()+session.questions.length*60000;
    $('practice-setup').hidden=true;$('practice-results').hidden=true;$('practice-session').hidden=false;
    clearInterval(interval);if(mode==='exam'){interval=setInterval(updateClock,1000);updateClock();}else $('session-clock').textContent=mode==='cards'?'Flashcard recall':'Learning session';
    showQuestion();
  }
  function updateClock(){
    if(!session||session.finished)return;
    const seconds=Math.max(0,Math.ceil((session.deadline-Date.now())/1000));$('session-clock').textContent=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')} remaining`;
    if(seconds===0)finishSession();
  }
  document.addEventListener('visibilitychange',()=>{if(session?.mode==='exam'&&!session.finished)updateClock();});
  function showQuestion(){
    if(session.position>=session.questions.length){finishSession();return;}
    const q=session.questions[session.position];session.checked=false;
    $('question-position').textContent=`${session.position+1} / ${session.questions.length}`;
    $('question-progress').max=session.questions.length;$('question-progress').value=session.position;
    $('question-subject').textContent=q.paper+' / '+q.theme;
    $('question-prompt').textContent=session.mode==='cards'?'Explain '+q.options.find(o=>o.correct).concept+' without looking.':q.prompt;
    $('question-options').innerHTML=session.mode==='cards'?'':q.options.map((o,i)=>`<label><input type="radio" name="practice-answer" value="${i}"><span>${esc(o.text)}</span></label>`).join('');
    $('question-feedback').hidden=true;$('question-feedback').className='answer-feedback';
    $('next-question').hidden=true;$('check-answer').hidden=false;$('check-answer').disabled=false;$('check-answer').textContent=session.mode==='cards'?'Reveal explanation':session.mode==='exam'?'Save answer & next':'Check answer';
    $('skip-question').hidden=false;$('question-prompt').focus();
  }
  function recordAnswer(index){
    if(session.recorded.has(index))return;session.recorded.add(index);
    const q=session.questions[index],answer=session.answers[index];
    if(answer===null||answer===undefined)return;
    const right=q.options[answer].correct;state.attempts++;if(right){state.correct++;state.mistakes=state.mistakes.filter(id=>id!==q.note);}else if(!state.mistakes.includes(q.note))state.mistakes.push(q.note);
  }
  function checkAnswer(){
    if(!session||session.finished||session.checked)return;
    if(session.mode==='exam'&&Date.now()>=session.deadline){finishSession();return;}
    const q=session.questions[session.position];
    if(session.mode==='cards'){
      session.checked=true;$('question-feedback').innerHTML=`<strong>${esc(q.options.find(o=>o.correct).concept)}</strong><p>${esc(q.explanation)}</p><p>${esc(q.lens)}</p><a href="${esc(q.path)}">Read ${esc(q.note)} →</a>`;
    }else{
      const radio=document.querySelector('input[name="practice-answer"]:checked');
      if(!radio){$('question-feedback').hidden=false;$('question-feedback').textContent='Choose an answer or skip this question.';return;}
      const answer=Number(radio.value);session.answers[session.position]=answer;
      if(session.mode==='exam'){session.position++;showQuestion();return;}
      session.checked=true;recordAnswer(session.position);persist();
      const right=q.options[answer].correct;
      document.querySelectorAll('#question-options input').forEach((input,i)=>{input.disabled=true;input.parentElement.classList.toggle('correct-option',q.options[i].correct);input.parentElement.classList.toggle('wrong-option',i===answer&&!right);});
      $('question-feedback').classList.toggle('incorrect',!right);
      $('question-feedback').innerHTML=`<strong>${right?'Correct.':'Let’s reconnect the idea.'}</strong><p>${esc(q.explanation)}</p>${right?'':`<p>Your choice describes <strong>${esc(q.options[answer].concept)}</strong>, a different concept.</p>`}<p>${esc(q.lens)}</p><a href="${esc(q.path)}">Read ${esc(q.note)} →</a>`;
    }
    $('question-feedback').hidden=false;$('check-answer').hidden=true;$('skip-question').hidden=true;$('next-question').hidden=false;$('next-question').focus();
  }
  function finishSession(){
    if(!session||session.finished)return;session.finished=true;clearInterval(interval);
    const total=session.questions.length;
    let correct=0,wrong=0;
    if(session.mode!=='cards')session.questions.forEach((q,i)=>{const a=session.answers[i];if(a===undefined||a===null)return;if(q.options[a].correct)correct++;else wrong++;recordAnswer(i);});
    persist();$('practice-session').hidden=true;$('practice-results').hidden=false;
    const unanswered=total-correct-wrong, score=(2*correct-2*wrong/3).toFixed(2);
    let body=session.mode==='cards'?`<p class="eyebrow">RECALL SESSION</p><h2>Keep the connection going.</h2><p>You reached ${Math.min(session.position,total)} of ${total} cards. Flashcards are self-study and do not change your quiz score.</p>`:`<p class="eyebrow">SESSION COMPLETE</p><h2>${correct===total?'A clear connection.':'Now you know what to revisit.'}</h2><div class="result-metrics"><div><strong>${correct} / ${total}</strong><span>correct answers</span></div><div><strong>${correct+wrong?Math.round(100*correct/(correct+wrong)):0}%</strong><span>accuracy of attempted</span></div><div><strong>${session.mode==='exam'?score:unanswered}</strong><span>${session.mode==='exam'?'practice score / '+total*2:'unanswered'}</span></div></div><p>${wrong} incorrect · ${unanswered} unanswered. Incorrect concepts are saved for mistake review.</p>`;
    body+='<div class="session-actions"><button class="atlas-button" id="practice-again">Choose another session</button><a class="atlas-button secondary" href="/study-library.html">Explore the notes</a></div><h3>Explanations & reading links</h3>';
    body+=session.questions.map((q,i)=>{
      const a=session.answers[i],label=session.mode==='cards'?'Recall':a===undefined||a===null?'Unanswered':q.options[a].correct?'Correct':'Revisit';
      return `<details class="review-item"><summary>${i+1}. ${esc(q.options.find(o=>o.correct).concept)} · ${label}</summary>${a===undefined||a===null?'':`<p>Your answer: ${esc(q.options[a].text)}</p>`}<p><strong>Core explanation:</strong> ${esc(q.explanation)}</p><p>${esc(q.lens)}</p><a href="${esc(q.path)}">Read ${esc(q.note)} →</a></details>`;
    }).join('');
    $('practice-results').innerHTML=body;
    $('practice-again').addEventListener('click',()=>{$('practice-results').hidden=true;$('practice-setup').hidden=false;$('practice-start').focus();});
    $('practice-results').scrollIntoView({block:'start'});
  }
  paintButtons();paintDesk();paintTrails();
})();
