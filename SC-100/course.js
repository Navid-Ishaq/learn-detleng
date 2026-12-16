(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  const button = (text, handler, cls='sc-light') => {
    const node = el('button', text, cls);
    node.type = 'button';
    node.addEventListener('click', handler);
    return node;
  };
  const modules = window.SC100Modules;
  if (modules.length !== 3) {
    byId('sc-status').textContent = 'Course data could not be loaded. Keep the SC-100 folder and its data together.';
    return;
  }
  function blockText(block) {
    if (block.type === 'table') return block.rows.flat(2).map(blockText).join(' ');
    return block.runs.map(run => run.text).join('');
  }
  const pages = modules.flatMap(module => module.sections.map(section => ({
    ...section, module, search: (section.title + ' ' + section.blocks.map(blockText).join(' ')).toLowerCase()
  })));
  const storageKey = 'detleng.sc100.read.v1';
  let read = new Set();
  try { const saved = JSON.parse(localStorage.getItem(storageKey)); if (Array.isArray(saved)) read = new Set(saved); } catch {}
  let index = 0;
  let questionIndex = 0;
  const moduleSelect = byId('sc-module');
  const search = byId('sc-search');
  for (const module of modules) moduleSelect.add(new Option(module.id+'. '+module.title, module.id));

  function renderBlocks(parent, blocks) {
    for (const block of blocks) {
      if (block.type === 'table') {
        const wrapper = el('div', '', 'sc-notes-table');
        const table = el('table');
        const group = el('tbody');
        for (const cells of block.rows) {
          const tr = el('tr');
          for (const content of cells) {
            const td = el('td');
            renderBlocks(td,content);
            tr.append(td);
          }
          group.append(tr);
        }
        table.append(group);
        wrapper.append(table);
        parent.append(wrapper);
        continue;
      }
      if (block.runs.length) {
        const text = el(block.type==='heading'?'h4':'p');
        text.dir = 'auto';
        for (const run of block.runs) text.append(run.bold ? el('strong',run.text) : document.createTextNode(run.text));
        parent.append(text);
      }
      for (const src of block.images || []) {
        const figure = el('figure');
        const link = el('a');
        link.href = src;
        link.target = '_blank';
        link.rel = 'noopener';
        const img = el('img');
        img.src = src;
        img.alt = 'Original SC‑100 study exhibit';
        img.loading = 'lazy';
        link.append(img);
        figure.append(link);
        parent.append(figure);
      }
    }
  }

  function renderNav(keepActive=false) {
    const query = search.value.toLowerCase().trim();
    const matches = pages.filter(page =>
      (!moduleSelect.value || Number(moduleSelect.value) === page.module.id) &&
      (!query || page.search.includes(query)));
    const nav = byId('sc-sections');
    const active = pages[index].id;
    const items = matches.map(page => {
      const link = el('a', (read.has(page.id)?'✓ ':'')+page.title);
      link.href = '#note-'+page.id;
      if (page.id===active) link.setAttribute('aria-current','page');
      return link;
    });
    nav.replaceChildren(...(items.length?items:[el('p','No sections match.')]));
    if (keepActive) {
      const current = nav.querySelector('[aria-current=page]');
      if (current) nav.scrollTop = Math.max(0,current.offsetTop-nav.offsetTop-nav.clientHeight/3);
    }
    byId('sc-progress').textContent = matches.length+' shown · '+read.size+' of '+pages.length+' marked read';
  }
  function drawPng(map, id) {
    const canvas = el('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const c = canvas.getContext('2d');
    if (!c) return;
    c.fillStyle='#193f36';
    c.fillRect(0,0,1200,630);
    c.fillStyle='#f2d794';
    c.font='700 22px system-ui';
    c.fillText('LEARN DETLENG / SC-100',52,66);
    function wrap(text,x,y,width,step) {
      let line='';
      for(const word of text.split(/\s+/)) {
        const candidate=line?line+' '+word:word;
        if(line&&c.measureText(candidate).width>width){c.fillText(line,x,y);y+=step;line=word;}
        else line=candidate;
      }
      if(line)c.fillText(line,x,y);
    }
    c.fillStyle='#fff9e6';c.font='500 54px Georgia';
    wrap(map.title,52,155,1080,63);
    for(const [i,label] of map.nodes.entries()) {
      const x=52+i*374;
      c.fillStyle='#285648';c.fillRect(x,300,348,230);
      c.fillStyle='#f2d794';c.font='700 24px system-ui';c.fillText(String(i+1).padStart(2,'0'),x+22,350);
      c.fillStyle='#fff9e6';c.font='700 27px system-ui';wrap(label,x+22,402,304,37);
    }
    canvas.toBlob(blob => {
      if (!blob) return;
      const link=el('a');
      link.href=URL.createObjectURL(blob);
      link.download='SC-100-'+id+'-concept-map.png';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    });
  }
  const ignored=new Set(['and','the','for','with','security','azure','only','from','that','your','into','across','microsoft']);
  function matchNote(label, blocks) {
    const words=label.toLowerCase().match(/[a-z][a-z-]{2,}/g)?.filter(word=>!ignored.has(word))||[];
    let best='', high=0;
    for (const block of blocks) {
      if (block.type==='table') continue;
      const line=blockText(block).trim();
      if(line.length<28||line.length>440||/^(here are|absolutely|certainly|of course)/i.test(line))continue;
      const lower=line.toLowerCase();
      const score=words.filter(word=>lower.includes(word)).length;
      if (score>high){high=score;best=line;}
    }
    return best;
  }
  function renderMaps(page) {
    const host=byId('sc-visuals');
    host.replaceChildren();
    for(const [i,map] of page.diagrams.entries()) {
      const card=el('details','','sc-map');
      card.open=i===0;
      card.append(el('summary',i===0?'Concept map':map.title));
      if(i===0) card.append(el('h3',map.title));
      const grid=el('div','','sc-choice');
      const detail=el('output','Select a concept to see the related note.');
      const choices=map.nodes.map((label,j)=>button(label,()=>{
        choices.forEach((b,k)=>b.setAttribute('aria-pressed',String(j===k)));
        detail.textContent=map.detail?.[j]||matchNote(label,page.blocks)||'See the source notes below for this part of the topic.';
      },''));
      choices.forEach(b=>b.setAttribute('aria-pressed','false'));
      grid.append(...choices);
      const tools=el('div','','sc-tools');
      tools.append(button('Download map PNG',()=>drawPng(map,page.id+'-'+(i+1))));
      if (map.source) {
        const link=el('a','Microsoft Learn reference ↗');
        link.href=map.source;
        tools.append(link);
      }
      card.append(grid,detail,tools);
      host.append(card);
    }
  }

  function renderQuiz(page) {
    const host=byId('sc-questions');
    host.replaceChildren();
    const list=page.questions;
    if (!list?.length) return;
    const q=list[questionIndex];
    const card=el('section','','sc-quiz');
    card.append(el('h3',(q.options.length?'Practice questions':'Case-study review')+' · '+(questionIndex+1)+' of '+list.length));
    const question=el('fieldset');
    question.append(el('legend',q.prompt));
    q.options.forEach((answer,i)=>{
      const label=el('label');
      const input=el('input'); input.type='radio';input.name='sc-answer';input.value=i;
      label.append(input,' '+answer);
      question.append(label);
    });
    const output=el('output');
    output.setAttribute('aria-live','polite');
    const mark=button(q.options.length?'Check answer':'Show source answer',()=>{
      const selected=question.querySelector('input:checked');
      if(q.options.length&&!selected){output.textContent='Select an option first.';return;}
      const status=!selected?'':Number(selected.value)===q.correct?'Correct. ':'Review the source answer. ';
      output.textContent=status+q.answer+(q.explanation?'\n\n'+q.explanation:'');
    },'sc-button');
    const controls=el('div','','sc-actions');
    const prev=button('← Previous question',()=>{questionIndex--;renderQuiz(page);});
    const next=button('Next question →',()=>{questionIndex++;renderQuiz(page);});
    prev.disabled=questionIndex===0;next.disabled=questionIndex===list.length-1;
    controls.append(mark,prev,next);
    card.append(question,controls,output);
    host.append(card);
    if(typeof window.DetlengPrompt==='function'){
      const compiled=[q.prompt,...q.options.map((x,i)=>String.fromCharCode(65+i)+'. '+x),
        'Source answer: '+q.answer,q.explanation&&'Source explanation: '+q.explanation].filter(Boolean).join('\n');
      window.DetlengPrompt(card,compiled);
    }
  }

  function open(focus=false){
    const value=location.hash.match(/^#note-(\d+)$/)?.[1];
    if(focus&&!value)return;
    const pos=pages.findIndex(p=>p.id===value);
    index=Math.max(0,pos);
    questionIndex=0;
    const page=pages[index];
    if(moduleSelect.value && Number(moduleSelect.value)!==page.module.id){moduleSelect.value='';}
    const title=byId('sc-title');
    title.textContent=page.title;
    document.title=page.title+' | SC‑100 · Learn DeTLeng';
    byId('sc-path').textContent='Module '+page.module.id+' · '+page.module.title;
    renderMaps(page);
    renderQuiz(page);
    const notes=byId('sc-notes');
    notes.replaceChildren();
    renderBlocks(notes,page.blocks);
    window.DetlengReader?.show(page.title,[notes],'sc100-'+page.id);
    byId('sc-prev').disabled=index===0;
    byId('sc-next').disabled=index===pages.length-1;
    byId('sc-read').textContent=read.has(page.id)?'✓ Marked read':'Mark as read';
    renderNav(true);
    if(focus){title.focus({preventScroll:true});title.scrollIntoView();}
  }
  byId('sc-prev').onclick=()=>{if(index>0)location.hash='note-'+pages[index-1].id;};
  byId('sc-next').onclick=()=>{if(index+1<pages.length)location.hash='note-'+pages[index+1].id;};
  byId('sc-read').onclick=()=>{
    const id=pages[index].id;
    if(read.has(id))read.delete(id);else read.add(id);
    try {localStorage.setItem(storageKey,JSON.stringify([...read]));}catch{}
    byId('sc-read').textContent=read.has(id)?'✓ Marked read':'Mark as read';
    renderNav(true);
  };
  moduleSelect.addEventListener('change',()=>renderNav());
  search.addEventListener('input',()=>renderNav());
  window.addEventListener('hashchange',()=>open(true));
  open();
})();
