(() => {
  'use strict';
  const $=id=>document.getElementById(id),KEY='publicnotes-notebook-v1';
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const today=new Date(),localDate=`${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
  let book={version:1,name:'',date:localDate,title:'My UPSC Study Notebook',ids:[],prompts:true,lines:false,pagebreak:false};
  const valid=id=>typeof id==='string'&&/^PN-(?:U|CA|D|S)\d{4}$/.test(id);
  try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved&&saved.version===1){for(const k of ['name','date','title'])if(typeof saved[k]==='string')book[k]=saved[k].slice(0,k==='title'?160:100);if(!/^\d{4}-\d{2}-\d{2}$/.test(book.date))book.date=localDate;if(Array.isArray(saved.ids))book.ids=[...new Set(saved.ids.filter(valid))].slice(0,1020);for(const k of ['prompts','lines','pagebreak'])if(typeof saved[k]==='boolean')book[k]=saved[k];}}catch{}
  let collection=[],content=new Map(),pickerLimit=12,ready=false,storageOK=true;
  const message=text=>{if($('notebook-status'))$('notebook-status').textContent=text;};
  function save(){try{localStorage.setItem(KEY,JSON.stringify(book));storageOK=true;}catch{storageOK=false;}paintButtons();}
  function paintButtons(){document.querySelectorAll('[data-notebook-add]').forEach(button=>{const active=book.ids.includes(button.dataset.notebookAdd);button.setAttribute('aria-pressed',String(active));button.textContent=active?'In notebook ✓':'+ Notebook';});document.querySelectorAll('[data-notebook-count]').forEach(node=>{node.textContent=String(book.ids.length);});}
  function toggle(id){if(!valid(id))return;book.ids=book.ids.includes(id)?book.ids.filter(x=>x!==id):[...book.ids,id];save();if($('notebook-preview'))render();}
  document.addEventListener('publicnotes:notes-rendered',paintButtons);
  document.addEventListener('click',event=>{const button=event.target.closest('[data-notebook-add]');if(button)toggle(button.dataset.notebookAdd);});
  window.addEventListener('storage',event=>{if(event.key===KEY){try{const saved=JSON.parse(event.newValue);if(saved&&Array.isArray(saved.ids)){book.ids=[...new Set(saved.ids.filter(valid))];paintButtons();if(ready)render();}}catch{}}});
  paintButtons();
  if(!$('notebook-preview'))return;
  for(const k of ['name','date','title'])$('notebook-'+k).value=book[k];
  for(const k of ['prompts','lines','pagebreak'])$('notebook-'+k).checked=book[k];
  function download(filename,text,type){const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  const printCSS=`@page{size:auto;margin:17mm}*{box-sizing:border-box}body{margin:0;color:#172d29;background:white;font:10.5pt/1.45 Georgia,serif}h1,h2,h3{line-height:1.25}a{color:inherit}.notebook-cover{border-bottom:2px solid #294936;padding-bottom:16px;margin-bottom:24px}.notebook-cover h2{font-size:20pt;margin:0 0 12px}.notebook-cover p{margin:4px 0}.notebook-toc{padding:0 0 20px;border-bottom:1px solid #ccd4c7;margin-bottom:24px}.notebook-chapter{padding-bottom:24px}.notebook-chapter h3{font-size:14pt;break-after:avoid}.notebook-chapter p,.notebook-chapter li{orphans:3;widows:3}.notebook-note-ref,.notebook-source{font:9pt/1.6 system-ui;overflow-wrap:anywhere}.notebook-source{color:#52665b}.notebook-new-page{break-before:page}.notebook-writing-space div{height:27px;border-bottom:1px solid #ccd4c7}.notebook-writing-space{break-inside:avoid;margin:18px 0}.notebook-chapter h4{font-size:11pt;margin-bottom:8px}.notebook-chapter ul{padding-left:20px}`;
  function previewHTML(){
    const selected=book.ids.map(id=>content.get(id)).filter(Boolean);
    if(!selected.length)return '<p class="notebook-empty">Your notebook is empty. Use “+ Notebook” beside a note or select notes above.</p>';
    const date=book.date?new Date(book.date+'T12:00:00').toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'}):'';
    let html=`<header class="notebook-cover"><p class="eyebrow">PERSONAL STUDY NOTEBOOK / PUBLIC NOTES</p><h2>${esc(book.title||'My Study Notebook')}</h2>${book.name?`<p><strong>Prepared for:</strong> ${esc(book.name)}</p>`:''}${date?`<p><strong>Date:</strong> ${esc(date)}</p>`:''}<p>${selected.length} selected ${selected.length===1?'note':'notes'}</p></header><nav class="notebook-toc" aria-label="Notebook contents"><h3>Contents</h3><ol>${selected.map((n,i)=>`<li><a href="#notebook-note-${esc(n.id)}">${esc(n.title)}</a> <span class="ref">${esc(n.id)}</span></li>`).join('')}</ol></nav>`;
    html+=selected.map((n,i)=>{
      const paragraphs=Array.isArray(n.paragraphs)?n.paragraphs.filter(p=>typeof p==='string'):[];
      const takeaways=Array.isArray(n.takeaways)?n.takeaways.filter(p=>typeof p==='string'&&!paragraphs.includes(p)):[];
      return `<article class="notebook-chapter${book.pagebreak&&i>0?' notebook-new-page':''}" id="notebook-note-${esc(n.id)}"><p class="notebook-note-ref">${esc(n.id)} · ${esc(n.kind)}</p><h3>${i+1}. ${esc(n.title)}</h3>${paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}${takeaways.length?`<h4>Key takeaways</h4><ul>${takeaways.map(p=>`<li>${esc(p)}</li>`).join('')}</ul>`:''}${book.prompts&&typeof n.question==='string'&&n.question?`<h4>Think it through</h4><p>${esc(n.question)}</p>`:''}<p class="notebook-source">Source: Public Notes · https://publicnotes.org/articles/${esc(n.id)}.html</p>${book.lines?'<div class="notebook-writing-space" aria-label="Writing space">'+Array.from({length:5},()=>'<div></div>').join('')+'</div>':''}</article>`;
    }).join('');return html;
  }
  function preview(){if(!ready)return;$('notebook-preview').innerHTML=previewHTML();const enabled=book.ids.some(id=>content.has(id));$('notebook-print').disabled=!enabled;$('notebook-html').disabled=!enabled;}
  function picker(){
    const terms=$('notebook-search').value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const matches=collection.filter(n=>terms.every(t=>(n.title+' '+n.id+' '+n.theme).toLowerCase().includes(t)));
    $('notebook-search-count').textContent=`${matches.length} matches · showing ${Math.min(pickerLimit,matches.length)}`;
    $('notebook-picker').innerHTML=matches.slice(0,pickerLimit).map(n=>`<div class="notebook-choice"><div><a href="${esc(n.path)}">${esc(n.title)}</a><span class="ref">${esc(n.id)} · ${esc(n.kind)}</span></div><button class="quiet-button" data-notebook-add="${esc(n.id)}" aria-pressed="false" aria-label="Add ${esc(n.title)} to notebook">+ Notebook</button></div>`).join('');
    $('notebook-more').hidden=matches.length<=pickerLimit;paintButtons();
  }
  function render(){
    if(!ready)return;
    const chosen=book.ids.map(id=>content.get(id)).filter(Boolean);$('notebook-selection-count').textContent=`${chosen.length} ${chosen.length===1?'note':'notes'} selected`;
    $('notebook-selection').innerHTML=chosen.map((n,i)=>`<li><div><strong>${esc(n.title)}</strong><span class="ref">${esc(n.id)}</span></div><div class="notebook-order"><button class="quiet-button" data-move="${esc(n.id)}" data-direction="up" aria-label="Move ${esc(n.title)} up" ${i===0?'disabled':''}>↑</button><button class="quiet-button" data-move="${esc(n.id)}" data-direction="down" aria-label="Move ${esc(n.title)} down" ${i===chosen.length-1?'disabled':''}>↓</button><button class="quiet-button" data-remove-note="${esc(n.id)}" aria-label="Remove ${esc(n.title)} from notebook">Remove</button></div></li>`).join('');
    if(!chosen.length)$('notebook-selection').innerHTML='<li>Add notes from the selection list, library or any article.</li>';
    picker();preview();message(storageOK?'Notebook saved on this browser. Print or download a copy to keep it.':'Browser storage is unavailable. Your notebook works for this session; download a copy before leaving.');
  }
  document.addEventListener('click',event=>{
    const remove=event.target.closest('[data-remove-note]');if(remove){toggle(remove.dataset.removeNote);return;}
    const move=event.target.closest('[data-move]');if(move){const at=book.ids.indexOf(move.dataset.move),next=at+(move.dataset.direction==='up'?-1:1);if(at>=0&&next>=0&&next<book.ids.length){[book.ids[at],book.ids[next]]=[book.ids[next],book.ids[at]];save();render();document.querySelector(`[data-move="${move.dataset.move}"][data-direction="${move.dataset.direction}"]`)?.focus();}}
  });
  for(const k of ['name','date','title'])$('notebook-'+k).addEventListener('input',()=>{book[k]=$('notebook-'+k).value;save();preview();});
  for(const k of ['prompts','lines','pagebreak'])$('notebook-'+k).addEventListener('change',()=>{book[k]=$('notebook-'+k).checked;save();preview();});
  $('notebook-search').addEventListener('input',()=>{pickerLimit=12;picker();});$('notebook-more').addEventListener('click',()=>{pickerLimit+=12;picker();});
  $('notebook-saved').addEventListener('click',()=>{try{const progress=JSON.parse(localStorage.getItem('publicnotes-study-v1')||'{}');const ids=Array.isArray(progress.saved)?progress.saved.filter(id=>content.has(id)):[];book.ids=[...new Set([...book.ids,...ids])];save();render();if(!ids.length)message('No saved notes yet. Select notes below or save some in the library.');}catch{message('Saved notes could not be loaded. Select notes below.');}});
  $('notebook-print').addEventListener('click',()=>{
    if(!ready||!book.ids.length)return;
    document.body.classList.add('print-notebook','notebook-print-view');
    let toolbar=$('notebook-print-toolbar');
    if(!toolbar){toolbar=document.createElement('section');toolbar.id='notebook-print-toolbar';toolbar.innerHTML='<h1>Your notebook is ready to print</h1><p>On iPhone or iPad: open your browser’s Share menu, then choose Print. To save a PDF, expand the print preview and use Share → Save to Files. If this page is inside another app, open it in Safari first.</p><button class="atlas-button" id="notebook-system-print">Open print dialog</button> <button class="quiet-button" id="notebook-back-edit">Back to editing</button><p id="notebook-print-help" role="status">If no dialog appears, use the browser menu → Print. Your printable notes are below.</p>';
    $('notebook-preview').before(toolbar);
    $('notebook-system-print').addEventListener('click',()=>{try{window.print();}catch{$('notebook-print-help').textContent='This browser does not provide a print dialog. Open this page in Safari or Chrome and use its Share or browser menu → Print.';}});
    $('notebook-back-edit').addEventListener('click',()=>{document.body.classList.remove('print-notebook','notebook-print-view');toolbar.hidden=true;$('notebook-print').focus();});}
    toolbar.hidden=false;toolbar.scrollIntoView({block:'start'});
    try{window.print();}catch{}
  });
  $('notebook-html').addEventListener('click',()=>{if(!ready||!book.ids.length)return;download('my-public-notes-notebook.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(book.title||'My Study Notebook')}</title><style>${printCSS}body{max-width:850px;margin:30px auto;padding:0 20px}@media print{body{margin:0;padding:0}}</style></head><body>${previewHTML()}</body></html>`,'text/html;charset=utf-8');});
  Promise.all([fetch('/assets/study-index.json?v=notebook1'),fetch('/assets/notebook-content.json?v=notebook1')]).then(async responses=>{if(responses.some(r=>!r.ok))throw Error();return Promise.all(responses.map(r=>r.json()));}).then(([index,full])=>{collection=index;content=new Map(full.map(n=>[n.id,n]));book.ids=book.ids.filter(id=>content.has(id));ready=true;save();render();}).catch(()=>{message('The note collection could not load. Your saved selection is unchanged. Reload this page to retry.');});
})();
