'use strict';
const ui=id=>document.getElementById(id);
const loads=new Map();
window.addArchiveData=(key,data)=>loads.get(key)?.resolve(data);
function read(key){
 if(loads.has(key))return loads.get(key).promise;
 let resolve,reject;
 const promise=new Promise((yes,no)=>{resolve=yes;reject=no});
 loads.set(key,{promise,resolve,reject});
 const script=document.createElement('script');
 script.src='data/'+key+'.js';
 script.onload=()=>script.remove();
 script.onerror=()=>{loads.delete(key);reject(Error('Missing data/'+key+'.js. Keep the extracted folder together.'))};
 document.head.append(script);
 return promise;
}
let catalogue=[],course,section,index=0,token=0,listening=0,images=[],imageIndex=0,slideTimer;
const synth=window.speechSynthesis;
let history={};
try{history=JSON.parse(localStorage.getItem('az500-progress')||'{}')||{}}catch{}
function remember(key,value){history[key]=value;try{localStorage.setItem('az500-progress',JSON.stringify(history))}catch{}}
function button(text,action){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=action;return b}
function nav(){
 if(!course)return;
 const q=ui('search').value.toLowerCase().trim();
 ui('sections').replaceChildren();
 for(const [i,s] of course.sections.entries()){
  if(q&&!s.title.toLowerCase().includes(q)&&!s.text.toLowerCase().includes(q))continue;
  const b=button((history[s.id]?'✓ ':'')+s.title,()=>openSection(i,true));
  b.setAttribute('aria-current',String(i===index));ui('sections').append(b);
 }
 ui('results').textContent=ui('sections').children.length+' / '+course.sections.length;
 if(!ui('sections').children.length)ui('sections').textContent='No matching sections.';
}
function progress(){
 const host=ui('learning-progress'), total=course.sections.length;
 const done=course.sections.filter(item=>history[item.id]).length;
 const bar=document.createElement('progress');
 bar.max=total;bar.value=done;bar.setAttribute('aria-label','Sections marked as read');
 const label=document.createElement('small');label.textContent=done+' of '+total+' sections read';
 host.replaceChildren(bar,label);
}

function stop(){
 listening++;synth?.cancel();ui('listen').textContent='Listen';
 ui('text').querySelector('.spoken')?.classList.remove('spoken');
}
async function openCourse(id){
 const run=++token;
 stop();
 try{
  const c=await read('course-'+id);
  if(run!==token)return;
  course=c;document.body.style.setProperty('--course',['#147070','#7250a2','#245e9e','#99543b','#307044','#8e3761','#88600c'][id-1]);ui('courseMeta').textContent='Course '+id+' of '+catalogue.length+' · '+c.sections.length+' sections';ui('search').value='';remember('course',id);
  await openSection(Math.max(0,Math.min(c.sections.length-1,Number(history['last-'+id])||0)));
 }catch(e){ui('status').textContent=e.message}
}
async function openSection(i,focus=false){
 if(!course||!course.sections[i])return;
 const run=++token;stop();index=i;
 try{
  const s=await read(course.sections[i].id);if(run!==token)return;
  section=s;remember('last-'+course.id,i);
  ui('context').textContent=course.title+' · Section '+(i+1)+' of '+course.sections.length;
  ui('title').textContent=s.title;
  ui('text').innerHTML=s.blocks.join('');
  enhance(s);
  DetlengReader.show(s.title,[ui('text')],s.id);
  progress();
  ui('text').classList.remove('enter');requestAnimationFrame(()=>ui('text').classList.add('enter'));
  images=[...ui('text').querySelectorAll('figure img')];
  images.forEach((img,j)=>img.closest('button').onclick=()=>openGallery(j,false));
  ui('gallery').disabled=images.length===0;
  ui('prev').disabled=i===0;ui('next').disabled=ui('bottom').disabled=i===course.sections.length-1;
  ui('mark').textContent=history[s.id]?'✓ Read':'Mark as read';
  ui('status').textContent=images.length+' illustrations in this section';nav();
  if(focus){ui('title').focus();ui('title').scrollIntoView({block:'start'})}
 }catch(e){ui('status').textContent=e.message}
}

let highlights=[];
function highlightSearch(){
 for(const n of highlights){const p=n.parentNode;n.replaceWith(document.createTextNode(n.textContent));p?.normalize()}
 highlights=[];
 const q=ui('search').value.trim().toLowerCase();
 if(q.length<2)return;
 const walk=document.createTreeWalker(ui('text'),NodeFilter.SHOW_TEXT);
 const nodes=[];
 while(walk.nextNode())if(walk.currentNode.data.toLowerCase().includes(q))nodes.push(walk.currentNode);
 for(const n of nodes){
  const t=n.data, lower=t.toLowerCase(), f=document.createDocumentFragment();
  let pos=0,at=lower.indexOf(q);
  while(at>=0){
   f.append(t.slice(pos,at));
   const m=document.createElement('mark');m.textContent=t.slice(at,at+q.length);f.append(m);highlights.push(m);
   pos=at+q.length;at=lower.indexOf(q,pos);
  }
  f.append(t.slice(pos));n.replaceWith(f);
 }
}
function enhance(s){
 highlights=[];
 const root=ui('text');
 const labels=[];
 for(const n of root.querySelectorAll('.para,h3')){
  const text=n.textContent.trim();
  if(!text)continue;
  const bold=n.querySelector('strong');
  const label=bold?.textContent.trim();
  if(n.tagName==='H3'){labels.push([text,n]);continue}
  if(/^note\s*:/i.test(text))n.classList.add('note');
  if(label&&label.length>=4&&label.length<=85&&text.startsWith(label)){
   if(text===label){n.setAttribute('role','heading');n.setAttribute('aria-level','3');n.classList.add('mini-heading');labels.push([label,n])}
   else if(/:$/.test(label)||text.slice(label.length).trimStart().startsWith(':')){n.classList.add('concept');labels.push([label,n])}
  }
 }
 const panel=ui('studyPanel');panel.hidden=true;panel.replaceChildren();ui('studyTools').hidden=false;
 ui('outline').onclick=()=>{
  panel.hidden=false;panel.replaceChildren();
  const heading=document.createElement('strong');heading.textContent='In this section';panel.append(heading);
  const items=document.createElement('ul'), seen=new Set();panel.append(items);
  const candidates=labels.length?labels:[...root.querySelectorAll('.para')].filter(n=>n.textContent.trim().length>20).map(n=>[n.textContent.trim().slice(0,95),n]);
  for(const [text,n] of candidates){
   if(seen.has(text)||seen.size>=8)continue;seen.add(text);
   const item=document.createElement('li');
   item.append(button(text,()=>{
    root.querySelector('.jumped')?.classList.remove('jumped');n.classList.add('jumped');
    n.tabIndex=-1;n.focus({preventScroll:true});n.scrollIntoView({block:'center'});
   }));
   items.append(item);
  }
  if(!seen.size)panel.append(' This section contains illustrations or reference material.');
 };
 ui('practice').onclick=()=>{
  const ex=window.studyCases?.find(x=>x.id===course.id);if(!ex)return;
  panel.hidden=false;panel.replaceChildren();
  const label=document.createElement('strong');label.textContent='Course practice · fictional scenario';panel.append(label);
  const q=document.createElement('p');q.textContent=ex.scenario;panel.append(q);
  const result=document.createElement('p');result.setAttribute('role','status');
  ex.choices.forEach((v,i)=>{const b=button(v,()=>{result.textContent=(i===ex.correct?'Correct. ':'Try again. ')+ex.feedback});b.className='answer';panel.append(b)});
  panel.append(result);
 };
 const modern=ui('modern');modern.replaceChildren();
 if(/Azure (AD|Active Directory)/i.test(s.text)){
  modern.append('Terminology update. Azure Active Directory (Azure AD) is now called Microsoft Entra ID. ');
  const a=document.createElement('a');a.textContent='Microsoft Learn';a.href='https://learn.microsoft.com/en-us/entra/fundamentals/new-name';a.target='_blank';a.rel='noopener noreferrer';modern.append(a);
 }
 highlightSearch();
}

function listen(){
 if(!synth){ui('status').textContent='Browser read-aloud is unavailable.';return}
 if(ui('listen').textContent==='Stop listening'){stop();return}
 stop();const run=listening;
 const blocks=[...ui('text').querySelectorAll('.para,h3')].filter(x=>x.textContent.trim());
 ui('listen').textContent='Stop listening';
 let i=0,parts=[],node;
 function advance(){
  if(run!==listening)return;
  while(!parts.length&&i<blocks.length){
   node?.classList.remove('spoken');node=blocks[i++];
   const sentences=node.textContent.trim().match(/[^.!?]+[.!?]*|[.!?]+/g)||[];
   parts=sentences.flatMap(s=>s.match(/.{1,190}(?:\s|$)|.{1,190}/g)||[]).filter(s=>s.trim());
   node.classList.add('spoken');node.scrollIntoView({block:'nearest'});
  }
  if(!parts.length){stop();return}
  const msg=new SpeechSynthesisUtterance(parts.shift());msg.lang='en';msg.onend=advance;
  msg.onerror=()=>{if(run===listening){stop();ui('status').textContent='Read-aloud stopped. Check the browser’s available voices.'}};
  synth.speak(msg);
 }
 advance();
}
function drawImage(){
 const img=images[imageIndex];
 ui('image').src=img.src;ui('image').alt=img.alt;
 ui('imageCount').textContent=(imageIndex+1)+' / '+images.length;
}
function slideshow(on){
 clearInterval(slideTimer);slideTimer=null;
 ui('auto').textContent=on?'Pause slideshow':'Play slideshow';
 if(on)slideTimer=setInterval(()=>stepImage(1),4500);
}
function stepImage(inc){imageIndex=(imageIndex+inc+images.length)%images.length;drawImage()}
function openGallery(n,autoplay){
 if(!images.length)return;
 stop();imageIndex=n;drawImage();ui('modal').showModal();slideshow(autoplay);
}
ui('gallery').onclick=()=>openGallery(0,true);
ui('close').onclick=()=>ui('modal').close();
ui('modal').addEventListener('close',()=>slideshow(false));
ui('backImage').onclick=()=>stepImage(-1);ui('nextImage').onclick=()=>stepImage(1);
ui('auto').onclick=()=>slideshow(!slideTimer);
ui('theme').onclick=()=>document.body.classList.toggle('night');
ui('listen').onclick=listen;
ui('search').oninput=()=>{nav();highlightSearch()};ui('course').onchange=e=>openCourse(Number(e.target.value));
ui('prev').onclick=()=>openSection(index-1,true);
ui('next').onclick=ui('bottom').onclick=()=>openSection(index+1,true);
ui('mark').addEventListener('click',()=>{if(section)queueMicrotask(progress)});
ui('mark').onclick=()=>{if(section){remember(section.id,!history[section.id]);nav();ui('mark').textContent=history[section.id]?'✓ Read':'Mark as read'}};
read('catalogue').then(data=>{
 catalogue=data;for(const c of catalogue)ui('course').add(new Option(c.title,c.id));
 const id=catalogue.some(c=>c.id===history.course)?history.course:1;
 ui('course').value=id;return openCourse(id);
}).catch(e=>{ui('title').textContent='Could not open the archive';ui('status').textContent=e.message});
