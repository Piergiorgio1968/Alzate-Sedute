const S=window.Sched,KC='alzate-cfg-v3',KS='alzate-state-v3',DEF=S.DEF;
const $=id=>document.getElementById(id),q=new URLSearchParams(location.search);
function load(k,d){try{return Object.assign({},d,JSON.parse(localStorage.getItem(k)||'{}'))}catch(e){return Object.assign({},d)}}
let cfg=load(KC,DEF);cfg.sessionMin=+cfg.sessionMin||20;cfg.restMin=+cfg.restMin||20;cfg.cycles=Math.min(12,Math.max(1,+cfg.cycles||8));
let st;try{st=JSON.parse(localStorage.getItem(KS)||'null')}catch(e){st=null}
if(!st||!Array.isArray(st.records))st=S.fresh(cfg);else st=S.resize(st,cfg);
let ctx=null,wake=null,bannerTimer=null;
const now=()=>Date.now();
let demo=false;
function save(){if(demo)return;localStorage.setItem(KC,JSON.stringify(cfg));localStorage.setItem(KS,JSON.stringify(st))}
const L=()=>S.sessions(cfg.cycles);
// ---- audio ----
function unlock(){try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();if(ctx.state!=='running')ctx.resume();
 const o=ctx.createOscillator(),g=ctx.createGain();g.gain.value=0;o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+0.01)}catch(e){}
 keepAwake()}
async function keepAwake(){try{if('wakeLock' in navigator)wake=await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(ctx)keepAwake();tick()}});
function tone(t,dur,f,vol,type){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;o.type=type||'square';
 g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+dur+0.05)}
function beep(n,f){if(!ctx)return;let t=ctx.currentTime+0.02;for(let k=0;k<n;k++){tone(t,0.35,f,0.6);t+=0.5}}
function gentle(){if(!ctx)return;const t=ctx.currentTime+0.02;tone(t,0.5,660,0.18,'sine');tone(t+0.6,0.5,660,0.18,'sine')}
function banner(title,sub,color,autohide){$('bTitle').textContent=title;$('bSub').textContent=sub;$('banner').style.background=color;$('banner').hidden=false;
 $('banner').style.animation='none';void $('banner').offsetWidth;$('banner').style.animation='';clearTimeout(bannerTimer);if(autohide)bannerTimer=setTimeout(()=>$('banner').hidden=true,autohide)}
function vib(p){try{if(navigator.vibrate)navigator.vibrate(p)}catch(e){}}
const up=s=>s.toUpperCase();
function handle(ev,silent){for(const e of ev){const s=L()[e.index];
 if(e.kind==='sessionEnd'){const last=e.index>=L().length-1;
  banner('FINE',L()[e.index].name+' terminata'+(last?'':' – inizia il riposo di '+cfg.restMin+' minuti'),'#c62828');beep(5,440);vib([400,200,400,200,400]);
  if(last)setTimeout(()=>{banner('GIORNATA COMPLETATA','Tutte le alzate e le sedute sono state fatte. Bravo!','#1e8e4a')},2500)}
 else if(e.kind==='restEnd'&&s){banner('È ORA: '+up(s.name),'Premi “Avvia '+s.type.toLowerCase()+'”',s.type==='Alzata'?'#1e8e4a':'#1f5fae');beep(3,s.type==='Alzata'?880:660);vib([300,150,300])}
 else if(e.kind==='sessionStart'&&s&&!silent){banner(up(s.type),s.name+' – '+cfg.sessionMin+' minuti',s.type==='Alzata'?'#1e8e4a':'#1f5fae',2500);beep(2,s.type==='Alzata'?880:660);vib([200])}
}}
// ---- rendering ----
function renderList(){const ss=S.statuses(st,cfg);$('list').innerHTML=ss.map(s=>{const cls=s.type[0]+(s.status==='completata'||s.status==='saltata'?' past':'')+(s.status==='in corso'?' cur':'')+(s.status==='prossima'?' next':'');
 const t=(s.start?'inizio '+S.fmtClock(s.start)+(s.end?' · fine '+S.fmtClock(s.end):''):'');
 return '<li class="'+cls+'"><b>'+s.name+'</b><span class="t">'+s.status+(t?'<br>'+t:'')+'</span></li>'}).join('');
 const done=ss.filter(s=>s.status==='completata').length;$('doneCount').textContent='('+done+'/'+ss.length+' completate)'}
function renderHero(){const t=now(),list=L(),s=list[st.index],h=$('hero'),rem=S.remaining(st,t);
 h.className='card hero'+(st.phase==='rest'?' rest':'')+(st.paused?' paused':'');
 $('startBtn').hidden=st.phase!=='waiting';$('pauseBtn').hidden=!(st.phase==='active'||st.phase==='rest');$('skipBtn').hidden=st.phase==='done';
 $('pauseBtn').textContent=st.paused?'Riprendi':'Pausa';
 if(st.phase==='waiting'&&s){$('heroLabel').textContent=st.index===0?'Pronto per iniziare':'In attesa del tuo Avvio';$('heroName').textContent=s.name;$('count').textContent=S.fmtMs(cfg.sessionMin*60000);
  $('heroSub').textContent='Premi “Avvia '+s.type.toLowerCase()+'” per far partire i '+cfg.sessionMin+' minuti';$('prog').style.width='0';
  $('startBtn').textContent='Avvia '+s.type.toLowerCase();$('startBtn').className='big'+(s.type==='Seduta'?' sed':'')}
 else if((st.phase==='active'||st.phase==='rest')&&s){const isR=st.phase==='rest',nx=list[st.index+1];
  $('heroLabel').textContent=(st.paused?'IN PAUSA – ':'')+(isR?'Riposo dopo '+s.name:'In corso');$('heroName').textContent=isR?'Riposo':s.name;
  $('count').textContent=S.fmtMs(rem);$('heroSub').textContent=st.paused?'Tocca “Riprendi” per continuare':(isR?(nx?'Poi: '+nx.name+' (parte con Avvia)':''):'Iniziata alle '+S.fmtClock(st.startedAt)+(st.paused?'':' · fine alle '+S.fmtClock(st.endsAt)));
  const d=S.durationMs(st,cfg);$('prog').style.width=(100*(1-rem/d))+'%';$('prog').style.background=isR?'var(--rest)':(s.type==='Seduta'?'var(--sed)':'var(--alz)')}
 else{$('heroLabel').textContent='Giornata';$('heroName').textContent='Programma completato';$('count').textContent='✓';$('heroSub').textContent='Premi “Ricomincia giornata” per un nuovo giorno';$('prog').style.width='0'}
}
function renderSettings(){$('sDur').value=cfg.sessionMin;$('sRest').value=cfg.restMin;$('sCyc').value=cfg.cycles;$('sRem').checked=!!cfg.reminder}
function render(){renderHero();renderList()}
function tick(){const t=now();const r=S.advance(st,t,cfg);
 if(r.events.length){st=r.state;const evs=r.events,last=evs[evs.length-1];
  // se più fasi sono scadute mentre l'app era sospesa, segnala solo l'ultima
  handle(t-last.at<10*60000?evs.slice(-1):[]);}
 else st=r.state;
 if(S.reminderDue(st,t,cfg)){st.lastReminder=t;gentle()}
 save();render()}
// ---- comandi ----
$('startBtn').onclick=()=>{unlock();const r=S.start(st,now(),cfg);st=r.state;handle(r.events);save();render()};
$('pauseBtn').onclick=()=>{unlock();st=st.paused?S.resume(st,now()):S.pause(st,now());save();render()};
$('skipBtn').onclick=()=>{unlock();const r=S.skip(st,now(),cfg);st=r.state;save();render()};
$('resetDay').onclick=()=>{if(confirm('Ricominciare la giornata da capo? I progressi di oggi verranno azzerati.')){st=S.fresh(cfg);$('banner').hidden=true;save();render()}};
$('bOk').onclick=()=>$('banner').hidden=true;
$('setBtn').onclick=()=>{$('settings').hidden=!$('settings').hidden;if(!$('settings').hidden)$('settings').scrollIntoView()};
function num(v,d,max){v=Math.round(+v);return v>=1&&v<=max?v:d}
$('sDur').onchange=e=>{cfg.sessionMin=num(e.target.value,20,120);save();renderSettings();render()};
$('sRest').onchange=e=>{cfg.restMin=num(e.target.value,20,120);save();renderSettings();render()};
$('sCyc').onchange=e=>{const c=num(e.target.value,8,12);
 if(st.phase==='waiting'&&st.index===0&&!st.records.some(r=>r.end)){cfg.cycles=c;st=S.fresh(cfg)}
 else if(st.phase==='done'){cfg.cycles=c}
 else alert('Il numero di cicli si può cambiare solo prima di iniziare la giornata o dopo "Ricomincia giornata".');
 save();renderSettings();render()};
$('sRem').onchange=e=>{cfg.reminder=e.target.checked;save()};
$('reset').onclick=()=>{cfg=Object.assign({},DEF);if(st.phase==='waiting'&&st.index===0)st=S.fresh(cfg);save();renderSettings();render()};
renderSettings();
// demo per screenshot: ?demo=rest | waiting | active
if(q.get('demo')){demo=true;const t=now(),m=60000,d=q.get('demo');st=S.fresh(cfg);
 const run=(i0,k)=>{for(let i=0;i<k;i++){st=S.start(st,i0,cfg).state;i0+=20*m;st=S.advance(st,i0,cfg).state;if(st.phase==='rest'){i0+=20*m;st=S.advance(st,i0,cfg).state}}return i0};
 if(d==='rest'){let x=run(t-90*m,2);st=S.start(st,x,cfg).state;st=S.advance(st,x+20*m,cfg).state;const shift=(t-7*m)-st.startedAt;st.startedAt+=shift;st.endsAt+=shift;st.records.forEach(r=>{if(r.start)r.start+=shift;if(r.end)r.end+=shift})}
 if(d==='active'){let x=run(t-45*m,1);st=S.advance(st,x,cfg).state;st=S.start(st,t-6*m,cfg).state}
 if(d==='wait'){run(t-40*m,1)}}
tick();setInterval(tick,500);
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js');
