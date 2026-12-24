// Logica pura (macchina a stati) di "Alzate e sedute". Nessun calendario/ics.
(function(g){
const DEF={sessionMin:20,restMin:20,cycles:8,reminder:true};
const MIN=60000;
function sessions(cycles){const out=[];for(let i=0;i<cycles*2;i++){const type=i%2===0?'Alzata':'Seduta';const n=Math.floor(i/2)+1;out.push({i,type,n,name:type+' '+n})}return out}
function fresh(cfg){cfg=Object.assign({},DEF,cfg||{});return{phase:'waiting',index:0,startedAt:null,endsAt:null,paused:false,remaining:0,
 records:sessions(cfg.cycles).map(()=>({start:null,end:null,skipped:false})),waitSince:null,lastReminder:null}}
function clone(s){return JSON.parse(JSON.stringify(s))}
// Riallinea i record se cambia il numero di cicli
function resize(st,cfg){st=clone(st);const n=cfg.cycles*2;while(st.records.length<n)st.records.push({start:null,end:null,skipped:false});
 if(st.records.length>n)st.records.length=n;return st}
function total(cfg){return cfg.cycles*2}
function startRest(st,cfg,at){st.phase='rest';st.startedAt=at;st.endsAt=at+cfg.restMin*MIN;st.paused=false;st.remaining=0}
// Porta avanti lo stato fino all'istante "now" usando i timestamp salvati. Restituisce gli eventi avvenuti.
function advance(st,now,cfg){st=clone(st);const ev=[];let guard=0;
 while(guard++<200){
  if(st.paused)break;
  if(st.phase==='active'&&now>=st.endsAt){const t=st.endsAt;const r=st.records[st.index];if(r)r.end=t;
   ev.push({kind:'sessionEnd',index:st.index,at:t});
   if(st.index>=total(cfg)-1){st.phase='done';st.startedAt=null;st.endsAt=null;break}
   startRest(st,cfg,t);continue}
  if(st.phase==='rest'&&now>=st.endsAt){const t=st.endsAt;st.index+=1;
   if(st.index>=total(cfg)){st.phase='done';st.startedAt=null;st.endsAt=null;break}
   ev.push({kind:'restEnd',index:st.index,at:t});
   st.phase='waiting';st.waitSince=t;st.lastReminder=t;st.startedAt=null;st.endsAt=null;break}
  break}
 return{state:st,events:ev}}
function start(st,now,cfg){st=clone(st);if(st.phase!=='waiting')return{state:st,events:[]};
 st.phase='active';st.startedAt=now;st.endsAt=now+cfg.sessionMin*MIN;st.paused=false;st.remaining=0;
 st.records[st.index]={start:now,end:null,skipped:false};
 return{state:st,events:[{kind:'sessionStart',index:st.index,at:now}]}}
function pause(st,now){st=clone(st);if(st.paused||(st.phase!=='active'&&st.phase!=='rest'))return st;
 st.remaining=Math.max(0,st.endsAt-now);st.paused=true;st.endsAt=null;return st}
function resume(st,now){st=clone(st);if(!st.paused)return st;st.endsAt=now+st.remaining;st.paused=false;st.remaining=0;return st}
function skip(st,now,cfg){st=clone(st);const ev=[];
 if(st.phase==='waiting'){st.records[st.index]={start:null,end:now,skipped:true};st.index+=1;
  if(st.index>=total(cfg)){st.phase='done'}else{st.waitSince=now;st.lastReminder=now}
  ev.push({kind:'skip',at:now})}
 else if(st.phase==='active'){const r=st.records[st.index]||{};r.end=now;r.skipped=true;st.records[st.index]=r;st.paused=false;
  if(st.index>=total(cfg)-1){st.phase='done';st.startedAt=null;st.endsAt=null}
  else startRest(st,cfg,now);
  ev.push({kind:'skip',at:now})}
 else if(st.phase==='rest'){st.paused=false;st.index+=1;st.startedAt=null;st.endsAt=null;
  if(st.index>=total(cfg))st.phase='done';else{st.phase='waiting';st.waitSince=now;st.lastReminder=now}
  ev.push({kind:'skip',at:now})}
 return{state:st,events:ev}}
function remaining(st,now){if(st.paused)return st.remaining;if(st.endsAt==null)return null;return Math.max(0,st.endsAt-now)}
function durationMs(st,cfg){return(st.phase==='rest'?cfg.restMin:cfg.sessionMin)*MIN}
// Promemoria gentile ogni minuto mentre si attende l'Avvio
function reminderDue(st,now,cfg){if(!cfg.reminder||st.phase!=='waiting'||st.waitSince==null)return false;
 return now-(st.lastReminder==null?st.waitSince:st.lastReminder)>=MIN}
function statuses(st,cfg){return sessions(cfg.cycles).map(s=>{const r=st.records[s.i]||{};let stt='da fare';
 if(st.phase==='done'||s.i<st.index)stt=r.skipped?'saltata':(r.end!=null?'completata':'saltata');
 else if(s.i===st.index&&st.phase==='rest')stt=r.skipped?'saltata':'completata';
 else if(s.i===st.index){if(st.phase==='active')stt='in corso';else if(st.phase==='waiting')stt='prossima'}
 else if(st.phase==='rest'&&s.i===st.index+1)stt='prossima';
 if(st.phase==='done'&&r.end==null&&!r.skipped)stt='da fare';
 return Object.assign({},s,{status:stt,start:r.start||null,end:r.end||null,skipped:!!r.skipped})})}
function fmtMs(ms){const s=Math.ceil(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function fmtClock(ts){if(!ts)return'';const d=new Date(ts);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
g.Sched={DEF,sessions,fresh,resize,advance,start,pause,resume,skip,remaining,durationMs,reminderDue,statuses,fmtMs,fmtClock};
if(typeof module!=='undefined')module.exports=g.Sched})(typeof window!=='undefined'?window:globalThis);
