/* DeTLeng playback wake lock v1. One coordinator per document. */
(()=>{'use strict';if(window.HPPlaybackWake)return;
const sessions=new Set(),media=new Set();let lock=null,pending=false,releasing=false,epoch=0,suspended=false;
const visible=()=>!suspended&&document.visibilityState==='visible';
const wanted=()=>visible()&&(sessions.size>0||media.size>0);
async function release(s){try{await s.release()}catch{}}
function reconcile(){
 if(!wanted()){if(lock&&!releasing){const s=lock;lock=null;releasing=true;release(s).finally(()=>{releasing=false;if(wanted())reconcile()})}return;}
 if(lock?.released)lock=null;
 if(lock||pending||releasing||!navigator.wakeLock?.request)return;
 pending=true;const generation=epoch;
 (async()=>{let s;try{s=await navigator.wakeLock.request('screen');if(!wanted()||generation!==epoch){await release(s);return;}lock=s;s.addEventListener('release',()=>{if(lock===s)lock=null;},{once:true});if(s.released&&lock===s)lock=null;}catch{}finally{pending=false;if(generation!==epoch&&wanted())reconcile();}})();
}
function change(before){if(before&&!wanted())epoch++;reconcile()}
function set(id,active){const before=wanted();active?sessions.add(id):sessions.delete(id);change(before)}
function isMedia(e){return typeof HTMLMediaElement!=='undefined'&&e instanceof HTMLMediaElement}
function mediaEvent(event){const e=event.target;if(!isMedia(e))return;const before=wanted();if(['playing','play'].includes(event.type)&&!e.paused&&!e.ended)media.add(e);else if(['pause','ended','error','emptied','abort'].includes(event.type))media.delete(e);change(before)}
for(const type of ['play','playing','pause','ended','error','emptied','abort'])document.addEventListener(type,mediaEvent,true);
function sweep(){const before=wanted();for(const e of media)if(!e.isConnected||e.paused||e.ended)media.delete(e);change(before)}
if(window.MutationObserver)new MutationObserver(()=>{if(media.size)sweep()}).observe(document.documentElement,{childList:true,subtree:true});
function scan(){const before=wanted();for(const e of document.querySelectorAll('audio,video'))if(!e.paused&&!e.ended)media.add(e);change(before)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',scan,{once:true});else scan();
document.addEventListener('visibilitychange',()=>{if(!visible())epoch++;reconcile()});
window.addEventListener('pagehide',()=>{suspended=true;epoch++;reconcile()});window.addEventListener('pageshow',()=>{suspended=false;sweep();scan();reconcile()});
window.HPPlaybackWake=Object.freeze({set,status:()=>({supported:!!navigator.wakeLock?.request,active:sessions.size+media.size,held:!!lock&&!lock.released,pending,releasing,visible:visible()})});
})();
