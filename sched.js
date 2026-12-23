(function(g){
function hm(s){const[a,b]=s.split(':').map(Number);return a*60+b}
function fmt(m){m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
function build(start,interval,duration,overrides){const out=[];const st=hm(start);
 for(let i=0;i<16;i++){const type=i%2===0?'Alzata':'Seduta';const n=Math.floor(i/2)+1;
  let s=overrides&&overrides[i]?hm(overrides[i]):st+i*interval;out.push({i,type,n,name:type+' '+n,start:s,end:s+duration});}
 return out}
function status(list,nowMin){
 for(const s of list){if(nowMin>=s.start&&nowMin<s.end)return{current:s,next:{kind:'end',at:s.end,s}}}
 const up=list.filter(s=>s.start>nowMin).sort((a,b)=>a.start-b.start)[0];
 return{current:null,next:up?{kind:'start',at:up.start,s:up}:null}}
function ics(list,date){const d=date.replace(/-/g,'');const p=m=>fmt(m).replace(':','')+'00';
 const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Ingegneria e Geologia//Alzate Sedute//IT','CALSCALE:GREGORIAN','X-WR-CALNAME:Alzate e sedute',
 'BEGIN:VTIMEZONE','TZID:Europe/Rome','BEGIN:DAYLIGHT','TZOFFSETFROM:+0100','TZOFFSETTO:+0200','TZNAME:CEST','DTSTART:19700329T020000','RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU','END:DAYLIGHT',
 'BEGIN:STANDARD','TZOFFSETFROM:+0200','TZOFFSETTO:+0100','TZNAME:CET','DTSTART:19701025T030000','RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU','END:STANDARD','END:VTIMEZONE'];
 const ev=(uid,sum,s,e,msg)=>L.push('BEGIN:VEVENT','UID:'+uid+'@alzate-sedute','DTSTAMP:'+d+'T000000Z','SUMMARY:'+sum,'DTSTART;TZID=Europe/Rome:'+d+'T'+p(s),'DTEND;TZID=Europe/Rome:'+d+'T'+p(e),'RRULE:FREQ=DAILY','TRANSP:TRANSPARENT',
  'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+msg,'TRIGGER:PT0M','END:VALARM','END:VEVENT');
 for(const s of list){const t=s.type.toLowerCase();ev(t+'-'+s.n,s.name,s.start,s.end,'Inizia '+t+' '+s.n);
  ev('fine-'+t+'-'+s.n,'Fine '+s.name,s.end,s.end+1,'Fine '+t+' '+s.n+' – 20 minuti scaduti');}
 L.push('END:VCALENDAR');return L.join('\r\n')+'\r\n'}
g.Sched={hm,fmt,build,status,ics};if(typeof module!=='undefined')module.exports=g.Sched})(typeof window!=='undefined'?window:globalThis);