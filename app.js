const S=window.Sched,K='alzate-cfg',DEF={start:'08:00',interval:54,duration:20,ovr:{}};
let cfg=Object.assign({},DEF,JSON.parse(localStorage.getItem(K)||'{}'));let list,ctx,lastKey=null,wake=null;
const q=new URLSearchParams(location.search),$=id=>document.getElementById(id);
function nowSec(){if(q.get('t')){const[h,m]=q.get('t').split(':').map(Number);return h*3600+m*60}const d=new Date();return d.getHours()*3600+d.getMinutes()*60+d.getSeconds()}
function save(){localStorage.setItem(K,JSON.stringify(cfg));rebuild()}
function rebuild(){list=S.build(cfg.start,+cfg.interval,+cfg.duration,cfg.ovr);renderList();renderSettings()}
function renderList(){$('list').innerHTML=list.map(s=>'<li id="r'+s.i+'" class="'+s.type[0]+'"><b>'+s.name+'</b><span class="t">'+S.fmt(s.start)+' – '+S.fmt(s.end)+'</span></li>').join('')}
function renderSettings(){$('sStart').value=cfg.start;$('sInt').value=cfg.interval;$('sDur').value=cfg.duration;
 $('ovr').innerHTML=list.map(s=>'<label>'+s.name+' <input type="time" data-i="'+s.i+'" value="'+S.fmt(s.start)+'"></label>').join('')}
function beep(n,f){if(!ctx)return;let t=ctx.currentTime;for(let k=0;k<n;k++){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;o.type='square';
 g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.6,t+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t+0.35);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+0.4);t+=0.5}}
function banner(title,sub,color){$('bTitle').textContent=title;$('bSub').textContent=sub;$('banner').style.background=color;$('banner').hidden=false;$('banner').style.animation='none';void $('banner').offsetWidth;$('banner').style.animation=''}
function alertEv(kind,s){const isA=s.type==='Alzata';
 if(kind==='start'){banner(s.type.toUpperCase(),s.name+' – 20 minuti, inizia ora!'.replace('20',cfg.duration),isA?'#1e8e4a':'#1f5fae');beep(3,isA?880:660)}
 else{banner('FINE',s.name+' – '+cfg.duration+' minuti scaduti','#c62828');beep(5,440)}
 if(navigator.vibrate)navigator.vibrate([400,200,400,200,400]);
 try{if(window.Notification&&Notification.permission==='granted')new Notification(kind==='start'?'Inizia '+s.name:'Fine '+s.name)}catch(e){}}
const pad=n=>String(n).padStart(2,'0');
function tick(){const ns=nowSec(),nm=Math.floor(ns/60),st=S.status(list,nm);
 list.forEach(s=>{const r=$('r'+s.i);r.className=s.type[0]+(s.end<=nm?' past':'')+(st.current===s?' cur':'')+(!st.current&&st.next&&st.next.s===s?' next':'')});
 if(st.next){const rem=Math.max(0,st.next.at*60-ns),h=Math.floor(rem/3600);$('count').textContent=(h?h+':':'')+pad(Math.floor(rem/60)%60)+':'+pad(rem%60);
  $('heroName').textContent=st.next.s.name;$('heroLabel').textContent=st.current?'In corso – termina tra':'Prossimo inizio tra';
  $('heroSub').textContent=st.current?'Fine alle '+S.fmt(st.current.end):'Alle '+S.fmt(st.next.at);
  $('prog').style.width=st.current?(100*(ns-st.current.start*60)/((st.current.end-st.current.start)*60))+'%':'0';
  $('prog').style.background=st.current&&st.current.type==='Seduta'?'var(--sed)':'var(--alz)'}
 else{$('count').textContent='--:--';$('heroName').textContent='Programma concluso';$('heroLabel').textContent='A domani';$('heroSub').textContent='';$('prog').style.width='0'}
 for(const s of list){for(const [k,m] of [['start',s.start],['end',s.end]]){if(m*60===ns||(m*60<ns&&ns-m*60<2)){const key=k+s.i+'@'+m;if(key!==lastKey){lastKey=key;alertEv(k,s)}}}}}
async function keepAwake(){try{if('wakeLock' in navigator)wake=await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ctx)keepAwake()});
$('go').onclick=async()=>{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();await ctx.resume();beep(1,880);keepAwake();
 try{if(window.Notification&&Notification.permission==='default')Notification.requestPermission()}catch(e){}
 $('startCard').innerHTML='<p class="muted small">Avvisi attivi. Tieni l\'app aperta e lo schermo acceso per sentire i suoni.</p>'};
$('bOk').onclick=()=>$('banner').hidden=true;$('setBtn').onclick=()=>{$('settings').hidden=!$('settings').hidden;if(!$('settings').hidden)$('settings').scrollIntoView()};
$('sStart').onchange=e=>{cfg.start=e.target.value;cfg.ovr={};save()};$('sInt').onchange=e=>{cfg.interval=+e.target.value||54;cfg.ovr={};save()};$('sDur').onchange=e=>{cfg.duration=+e.target.value||20;save()};
$('ovr').onchange=e=>{const i=e.target.dataset.i;if(i!=null){cfg.ovr[i]=e.target.value;save()}};
$('reset').onclick=()=>{cfg=structuredClone(DEF);save()};
$('icsBtn').onclick=()=>{const d=new Date(),ds=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
 const b=new Blob([S.ics(list,ds)],{type:'text/calendar'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='alzate-sedute.ics';a.click()};
rebuild();tick();setInterval(tick,1000);
if(q.get('demo')==='banner'){const s=list[2];banner(s.type.toUpperCase(),s.name+' – 20 minuti, inizia ora!','#1e8e4a')}
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js');