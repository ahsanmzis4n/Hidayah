'use strict';
const $=s=>document.querySelector(s), app=$('#app');
const P=()=>(window.Capacitor&&window.Capacitor.Plugins)||{};
const native=()=>!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{toast(L('Could not save','সংরক্ষণ করা যায়নি'))}};

/* ---------- state ---------- */
const defaults=()=>({lang:'en',dark:false,district:'Dhaka',gps:null,hanafi:true,hijriOffset:-1,sehriMargin:3,sehriBefore:45,iftarBefore:10,quranTime:'14:00',
  adjust:{fajr:0,dhuhr:0,asr:0,maghrib:0,isha:0},alerts:{sehri:true,fajr:true,dhuhr:true,asr:true,maghrib:true,isha:true,iftar:true,quran:true},
  juz:{},fasts:{},prayed:{},tasbih:0});
let accounts=load('accounts',{}), user=load('session',null), S=defaults(), content=null, quran=null;
let lang=load('lang','en');
const L=(en,bn)=>lang==='bn'?bn:en, T=o=>o?(o[lang]||o.en):'';
const num=s=>lang==='bn'?String(s).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]):String(s);
const key=()=>'data:'+(user||'');
function loadUser(){const d=defaults(),s=load(key(),{});S={...d,...s,adjust:{...d.adjust,...s.adjust},alerts:{...d.alerts,...s.alerts}};lang=S.lang=s.lang||lang;document.body.classList.toggle('dark',S.dark)}
const save=()=>{store(key(),S);store('lang',S.lang)};
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('show'),2600)}

/* ---------- time ---------- */
const TZ='Asia/Dhaka';
// calendar day in Bangladesh, whatever timezone the phone is set to
function today(off=0){const[y,m,d]=new Intl.DateTimeFormat('en-CA',{timeZone:TZ}).format(new Date()).split('-').map(Number);return new Date(y,m-1,d+off)}
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const fmt=d=>d.toLocaleTimeString(lang==='bn'?'bn-BD':'en-US',{timeZone:TZ,hour:'numeric',minute:'2-digit'});
const place=()=>S.gps||DISTRICTS.find(d=>d.en===S.district)||DISTRICTS.find(d=>d.en==='Dhaka');
const placeName=()=>{const p=place();return (S.gps?L('Near ','কাছে '):'')+(lang==='bn'?p.bn:p.en)};
function times(day){const p=place(),t=Prayer.times(day,p.lat,p.lng,S.hanafi);for(const k in S.adjust)t[k]=new Date(+t[k]+S.adjust[k]*6e4);t.sehri=new Date(+t.fajr-S.sehriMargin*6e4);return t}
function hijri(day){try{const d=new Date(+day+S.hijriOffset*864e5);const p=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'numeric',year:'numeric'}).formatToParts(d);const g=t=>parseInt(p.find(x=>x.type===t).value,10);return{d:g('day'),m:g('month'),y:g('year')}}catch{return null}}
const MONTHS=[['Muharram','মুহাররম'],['Safar','সফর'],['Rabi al-Awwal','রবিউল আউয়াল'],['Rabi al-Thani','রবিউস সানি'],['Jumada al-Awwal','জমাদিউল আউয়াল'],['Jumada al-Thani','জমাদিউস সানি'],['Rajab','রজব'],["Sha'ban",'শাবান'],['Ramadan','রমজান'],['Shawwal','শাওয়াল'],['Dhu al-Qadah','জিলকদ'],['Dhu al-Hijjah','জিলহজ']];
const hijriText=()=>{const h=hijri(today());return h?`${num(h.d)} ${L(...MONTHS[h.m-1])} ${num(h.y)}`:''};
const NAMES={sehri:['Sehri ends','সেহরি শেষ'],fajr:['Fajr','ফজর'],sunrise:['Sunrise','সূর্যোদয়'],dhuhr:['Dhuhr','যোহর'],asr:['Asr','আসর'],maghrib:['Maghrib','মাগরিব'],isha:['Isha','ইশা'],iftar:['Iftar','ইফতার'],quran:['Quran reading','কুরআন পাঠ']};
const PR=['fajr','dhuhr','asr','maghrib','isha'];
function nextPrayer(){const now=Date.now();for(const off of[0,1]){const t=times(today(off));for(const k of PR)if(+t[k]>now)return{k,at:t[k]}}}
const left=at=>{const s=Math.max(0,Math.floor((at-Date.now())/1000));return num([s/3600,s/60%60,s%60].map(v=>String(Math.floor(v)).padStart(2,'0')).join(':'))};

/* ---------- notifications ---------- */
async function schedule(ask){
  const N=P().LocalNotifications;if(!native()||!N||!user)return;
  try{
    let p=await N.checkPermissions();if(p.display!=='granted'&&ask)p=await N.requestPermissions();if(p.display!=='granted')return;
    await N.createChannel({id:'prayer',name:'Prayer and Ramadan alerts',importance:5,vibration:true});
    const old=await N.getPending();if(old.notifications.length)await N.cancel({notifications:old.notifications.map(n=>({id:n.id}))});
    const list=[],now=Date.now();
    for(let i=0;i<30;i++){
      const day=today(i),t=times(day),h=hijri(day),ramadan=h&&h.m===9;
      const add=(n,at,title,body)=>{if(at>now)list.push({id:i*10+n,title,body,channelId:'prayer',schedule:{at:new Date(at),allowWhileIdle:true}})};
      PR.forEach((k,n)=>{if(S.alerts[k])add(n,+t[k],L(...NAMES[k]),L(`It is time for ${NAMES[k][0]} (${fmt(t[k])}).`,`${NAMES[k][1]}ের সময় হয়েছে (${fmt(t[k])})।`))});
      if(ramadan&&S.alerts.sehri)add(5,+t.sehri-S.sehriBefore*6e4,L('Sehri time','সেহরির সময়'),L(`Sehri ends at ${fmt(t.sehri)}.`,`সেহরি শেষ ${fmt(t.sehri)}।`));
      if(ramadan&&S.alerts.iftar)add(6,+t.maghrib-S.iftarBefore*6e4,L('Iftar soon','ইফতার আসন্ন'),L(`Iftar is at ${fmt(t.maghrib)}.`,`ইফতার ${fmt(t.maghrib)}।`));
      if(ramadan&&S.alerts.quran){const[hh,mm]=S.quranTime.split(':').map(Number);add(7,Date.UTC(day.getFullYear(),day.getMonth(),day.getDate(),hh-6,mm),L('Quran plan','কুরআন পরিকল্পনা'),L(`Day ${h.d}: read Juz ${h.d} today.`,`আজ পড়ুন: পারা ${num(h.d)}।`))}
    }
    if(list.length)await N.schedule({notifications:list});
  }catch(e){console.warn(e);toast(L('Could not set alerts','অ্যালার্ট সেট করা যায়নি'))}
}
async function allowExact(){const N=P().LocalNotifications;await schedule(true);try{const r=await N.checkExactNotificationSetting();if(r.exact_alarm!=='granted')await N.changeExactNotificationSetting();else toast(L('Alerts are allowed','অ্যালার্ট চালু আছে'))}catch{toast(L('Available in the installed Android app','অ্যান্ড্রয়েড অ্যাপে কাজ করবে'))}}

/* ---------- accounts (stored on this phone only) ---------- */
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function hash(pw,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:120000},k,256))}
function signIn(name){user=name;store('session',name);loadUser();save();location.hash='#home';render();schedule(true)}
async function auth(mode){
  const name=$('#name').value.trim(),pw=$('#pw').value;
  if(!name||name.toLowerCase()==='guest')return toast(L('Enter your name','আপনার নাম লিখুন'));
  if(pw.length<4)return toast(L('Password: at least 4 characters','পাসওয়ার্ড কমপক্ষে ৪ অক্ষর'));
  const id=name.toLowerCase(),a=accounts[id];
  if(mode==='register'){
    if(a)return toast(L('This name exists. Please log in.','এই নাম আছে। লগ ইন করুন।'));
    if(pw!==$('#pw2').value)return toast(L('Passwords do not match','পাসওয়ার্ড মেলেনি'));
    const salt=hex(crypto.getRandomValues(new Uint8Array(16)));accounts[id]={name,salt,hash:await hash(pw,salt)};store('accounts',accounts);
  }else if(!a||a.hash!==await hash(pw,a.salt))return toast(L('Wrong name or password','নাম বা পাসওয়ার্ড ভুল'));
  signIn(id);
}
const userName=()=>accounts[user]?.name||L('Guest','অতিথি');
let authMode=Object.keys(accounts).length?'login':'register';
function authView(){
  const reg=authMode==='register';
  return `<div class="auth"><img src="img/mosque.png" alt=""><h1>Hidayah</h1><h2>হিদায়াহ</h2><form class="card" id="authForm">
  <h3>${reg?L('Create your profile','প্রোফাইল তৈরি করুন'):L('Log in','লগ ইন')}</h3>
  <label>${L('Name','নাম')}<input id="name" autocomplete="username"></label>
  <label>${L('Password','পাসওয়ার্ড')}<input id="pw" type="password"></label>
  ${reg?`<label>${L('Confirm password','পাসওয়ার্ড আবার লিখুন')}<input id="pw2" type="password"></label>`:''}
  <button class="btn wide">${reg?L('Get started','শুরু করুন'):L('Log in','লগ ইন')}</button>
  <button type="button" class="link" data-act="swap">${reg?L('Already registered? Log in','অ্যাকাউন্ট আছে? লগ ইন'):L('New here? Create profile','নতুন? প্রোফাইল তৈরি করুন')}</button>
  <button type="button" class="link" data-act="guest">${L('Continue as guest','অতিথি হিসেবে চালিয়ে যান')}</button>
  <button type="button" class="link" data-act="lang">${L('বাংলা','English')}</button>
  <small>${L('Saved only on this phone. A forgotten password cannot be recovered.','শুধু এই ফোনে সংরক্ষিত। ভুলে যাওয়া পাসওয়ার্ড উদ্ধার করা যাবে না।')}</small></form></div>`;
}

/* ---------- shared UI ---------- */
const head=(title,sub,cls='')=>`<header class="${cls}"><h1>${title}</h1><p>${sub||''}</p><img class="art" src="img/mosque.png" alt=""></header>`;
const card=(h,body,cls='')=>`<div class="card ${cls}">${h?`<h3>${h}</h3>`:''}${body}</div>`;
const link=(to,icon,title,sub)=>`<button class="card row" data-go="${to}"><span style="font-size:24px">${icon}</span><span class="grow"><b>${title}</b><small>${sub}</small></span>›</button>`;

/* ---------- screens ---------- */
const views={};
const AYAHS=[[2,185],[2,183],[2,186],[97,1],[2,153],[94,5],[39,53]];
views.home=()=>{
  const t=times(today()),n=nextPrayer(),d=Math.floor(+today()/864e5),[s,a]=AYAHS[d%AYAHS.length],ay=quran?.[s-1]?.ayahs[a-1];
  const tiles=[['quran','📖','Quran','কুরআন'],['salah','🕌','Salah','নামাজ'],['qibla','🧭','Qibla','কিবলা'],['duas','🤲','Duas','দোয়া'],['tasbih','📿','Tasbih','তাসবিহ'],['zakat','💰','Zakat','যাকাত'],['food','🥗','Food','খাবার'],['fasting','✅','Fasting','রোজা'],['sun','🌅','Sun','সূর্য'],['essentials','🌙','Essentials','জরুরি'],['prayer','⏰','Alarms','অ্যালার্ম'],['profile','👤','Profile','প্রোফাইল']];
  return `<header class="hero"><button class="lang" data-act="lang">${L('বাংলা','EN')}</button><p>${L('Assalamu Alaikum','আসসালামু আলাইকুম')}</p><h1>${esc(userName())}</h1><p>${esc(placeName())} • ${hijriText()}</p>
  <div class="lbl">${L('NEXT: ','পরবর্তী: ')}${L(...NAMES[n.k])} • ${fmt(n.at)}</div><div class="count" data-count="${+n.at}">${left(n.at)}</div><img class="art" src="img/mosque.png" alt=""></header><div class="wrap">
  ${T(content?.announcement)?card('📢',esc(T(content.announcement)),'cream'):''}
  <div class="two">${card('',`<small>${L(...NAMES.sehri)}</small><div class="big">${fmt(t.sehri)}</div>`)}${card('',`<small>${L(...NAMES.iftar)}</small><div class="big">${fmt(t.maghrib)}</div>`)}</div>
  <div class="grid">${tiles.map(([to,i,e,b])=>`<button data-go="${to}"><i>${i}</i>${L(e,b)}</button>`).join('')}</div>
  ${ay?card(L("Today's Ayah",'আজকের আয়াত'),`<div class="ar">${esc(ay[0])}</div><p>${esc(ay[lang==='bn'?2:1])}</p><small>${L(quran[s-1].name,SURAH_BN[s-1])} ${num(s+':'+a)}</small>`,'cream'):''}</div>`;
};
let qtab='plan';
const juzList=()=>{const j=Array.from({length:30},()=>[]);quran.forEach(s=>s.ayahs.forEach((a,i)=>j[a[3]-1].push({s,i,a})));return j};
views.quran=()=>{
  const top=head(L('Holy Quran','পবিত্র কুরআন'),L('30-day Ramadan reading plan','৩০ দিনের রমজান পাঠ পরিকল্পনা'));
  if(!quran)return top+`<div class="wrap">${card('',L('Quran data is missing from this build.','এই বিল্ডে কুরআনের ডেটা নেই।'))}</div>`;
  const done=Object.values(S.juz).filter(Boolean).length,last=load(key()+':last',null);
  const chips=`<div class="chips">${[['plan','My plan','পরিকল্পনা'],['surah','Surahs','সূরা']].map(([k,e,b])=>`<button class="${qtab===k?'on':''}" data-act="qtab" data-v="${k}">${L(e,b)}</button>`).join('')}</div>`;
  let body;
  if(qtab==='plan')body=card('',`<b>${num(done)}/${num(30)} ${L('Juz done','পারা সম্পন্ন')}</b><div class="bar"><b style="width:${done/.3}%"></b></div><small>${L('One Juz a day finishes the Quran in Ramadan.','প্রতিদিন এক পারা পড়লে রমজানে খতম হবে।')}</small>`)+
    Array.from({length:30},(_,i)=>i+1).map(j=>`<div class="card row"><input type="checkbox" data-act="juz" data-v="${j}" ${S.juz[j]?'checked':''} aria-label="done"><span class="grow"><b>${L('Day','দিন')} ${num(j)}</b><small>${L('Juz','পারা')} ${num(j)}</small></span><button class="btn" data-go="read/j/${j}">${L('Read','পড়ুন')}</button></div>`).join('');
  else body=quran.map(s=>`<button class="card row" data-go="read/s/${s.n}"><b>${num(s.n)}</b><span class="grow">${esc(L(s.name,SURAH_BN[s.n-1]))}<small>${num(s.ayahs.length)} ${L('ayahs','আয়াত')}</small></span><span class="ar" style="font-size:19px">${esc(s.arName)}</span></button>`).join('');
  return top+`<div class="wrap">${last?`<button class="btn wide" data-go="${esc(last)}">${L('Continue reading','পড়া চালিয়ে যান')}</button>`:''}${chips}${body}</div>`;
};
views.read=(type,n)=>{
  if(!quran)return views.quran();n=Number(n);const max=type==='j'?30:114;
  const items=type==='j'?juzList()[n-1]:quran[n-1].ayahs.map((a,i)=>({s:quran[n-1],i,a}));
  store(key()+':last',`read/${type}/${n}`);
  return head(type==='j'?`${L('Juz','পারা')} ${num(n)}`:esc(L(quran[n-1].name,SURAH_BN[n-1])),L('Translation: Pickthall','অনুবাদ: মুহিউদ্দীন খান'))+
  `<div class="wrap">${items.map(({s,i,a})=>card('',`${type==='j'&&i===0?`<h3>${esc(L(s.name,SURAH_BN[s.n-1]))}</h3>`:''}<div class="ar">${esc(a[0])}</div><p>${esc(a[lang==='bn'?2:1])}</p><small>${num(s.n+':'+(i+1))}</small>`)).join('')}
  ${type==='j'&&!S.juz[n]?`<button class="btn gold wide" data-act="juzdone" data-v="${n}">${L('Mark Juz as read','পারা পড়া শেষ')}</button>`:''}
  <div class="two">${n>1?`<button class="btn ghost" data-go="read/${type}/${n-1}">‹ ${L('Previous','আগের')}</button>`:'<span></span>'}${n<max?`<button class="btn ghost" data-go="read/${type}/${n+1}">${L('Next','পরের')} ›</button>`:''}</div></div>`;
};
views.prayer=()=>{
  const t=times(today()),n=nextPrayer();
  return head(L('Prayer Times','নামাজের সময়'),esc(placeName()))+`<div class="wrap">
  ${['sehri','fajr','sunrise','dhuhr','asr','maghrib','isha'].map(k=>`<div class="card row ${k===n.k?'on':''}"><span class="grow"><b>${L(...NAMES[k])}</b></span><b>${fmt(t[k])}</b>${k in S.alerts?`<input type="checkbox" data-act="alert" data-v="${k}" ${S.alerts[k]?'checked':''} aria-label="alert">`:'<span style="width:22px"></span>'}</div>`).join('')}
  ${card(L('Reminders (Ramadan)','রিমাইন্ডার (রমজান)'),`<label class="row"><span class="grow">${L('Iftar reminder','ইফতার রিমাইন্ডার')}</span><input type="checkbox" data-act="alert" data-v="iftar" ${S.alerts.iftar?'checked':''}></label>
   <label class="row"><span class="grow">${L('Daily Quran reminder','দৈনিক কুরআন রিমাইন্ডার')}</span><input type="checkbox" data-act="alert" data-v="quran" ${S.alerts.quran?'checked':''}></label>
   <label>${L('Sehri alert: minutes before end','সেহরি শেষের কত মিনিট আগে')}<input type="number" min="0" max="120" data-set="sehriBefore" value="${S.sehriBefore}"></label>
   <label>${L('Iftar alert: minutes before','ইফতারের কত মিনিট আগে')}<input type="number" min="0" max="60" data-set="iftarBefore" value="${S.iftarBefore}"></label>
   <label>${L('Quran reminder time','কুরআন রিমাইন্ডারের সময়')}<input type="time" data-set="quranTime" value="${S.quranTime}"></label>
   <button class="btn wide" data-act="allow">${L('Allow notifications and exact alarms','নোটিফিকেশন ও অ্যালার্ম অনুমতি দিন')}</button>`,'cream')}
  <small>${L('Calculated times (Karachi method). Please compare with your local mosque or the Islamic Foundation and adjust in Settings.','হিসাবকৃত সময় (করাচি পদ্ধতি)। স্থানীয় মসজিদ বা ইসলামিক ফাউন্ডেশনের সাথে মিলিয়ে সেটিংসে সমন্বয় করুন।')}</small></div>`;
};
function skySvg(){
  const t=times(today()),now=Date.now(),day=now>t.sunrise&&now<t.maghrib,f=Math.min(1,Math.max(0,(now-t.sunrise)/(t.maghrib-t.sunrise)));
  const x=180-145*Math.cos(Math.PI*f),y=250-185*Math.sin(Math.PI*f),dusk=day&&(f<.12||f>.82);
  const c=!day?['#071427','#1b3a5c']:dusk?['#2c3f78','#f4a672']:['#3f8fd0','#cdeaf8'];
  const stars=day?'':Array.from({length:40},(_,i)=>`<circle class="tw" style="animation-delay:${i%7*.3}s" cx="${(i*83)%352+4}" cy="${(i*47)%180+8}" r="1.3" fill="#fff"/>`).join('');
  return `<svg viewBox="0 0 360 300"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><rect width="360" height="300" fill="url(#s)"/>${stars}
  <path d="M35 250A145 185 0 0 1 325 250" fill="none" stroke="#fff" stroke-dasharray="5 6" opacity=".6"/>
  ${day?`<circle cx="${x}" cy="${y}" r="28" fill="#ffe9a8" opacity=".4" class="tw"/><circle cx="${x}" cy="${y}" r="17" fill="#ffd45c"/>`:'<path d="M285 45a26 26 0 1 0 24 36a21 21 0 0 1-24-36z" fill="#f7e3a1"/>'}
  <g class="cloud" fill="#fff" opacity="${day?.85:.18}"><ellipse cx="80" cy="85" rx="32" ry="12"/><circle cx="76" cy="77" r="14"/><ellipse cx="235" cy="125" rx="27" ry="10"/></g>
  <image href="img/mosque.png" x="100" y="135" width="160" height="120"/><rect y="250" width="360" height="50" fill="#16363f"/>
  <path d="M40 270h60l-14 11H56zM68 270V245l18 22z" fill="#0b2320"/><path d="M150 263h60M162 274h38M172 285h20" stroke="#ffcb7a" stroke-width="2" opacity=".7"/></svg>`;
}
views.sun=()=>{const t=times(today()),now=Date.now(),up=now<t.sunrise,target=up?t.sunrise:now<t.maghrib?t.maghrib:times(today(1)).sunrise,mins=Math.round((t.maghrib-t.sunrise)/6e4);
  return head(L('Sunrise & Sunset','সূর্যোদয় ও সূর্যাস্ত'),esc(placeName()))+`<div class="wrap"><div class="sky">${skySvg()}</div>
  ${card('',`<small>${target===t.maghrib?L('Sunset in','সূর্যাস্ত বাকি'):L('Sunrise in','সূর্যোদয় বাকি')}</small><div class="big count" data-count="${+target}">${left(target)}</div>`)}
  <div class="two">${card('',`<small>${L(...NAMES.sunrise)}</small><div class="big">${fmt(t.sunrise)}</div>`)}${card('',`<small>${L('Sunset','সূর্যাস্ত')}</small><div class="big">${fmt(t.maghrib)}</div>`)}</div>
  ${card('',L(`Daylight: ${Math.floor(mins/60)}h ${mins%60}m`,`দিনের দৈর্ঘ্য: ${num(Math.floor(mins/60))} ঘণ্টা ${num(mins%60)} মিনিট`))}</div>`};
views.qibla=()=>{const p=place(),q=Prayer.qibla(p.lat,p.lng);
  const ticks=Array.from({length:60},(_,i)=>`<line x1="0" y1="-128" x2="0" y2="${i%5?-122:-115}" stroke="#0b4d3b" stroke-width="1.5" transform="rotate(${i*6})"/>`).join('');
  return head(L('Qibla Direction','কিবলার দিক'),`${esc(placeName())} → ${L('Makkah','মক্কা')}`)+`<div class="wrap"><svg class="compass" viewBox="-180 -180 360 360">
  <circle r="150" fill="#d9a441"/><circle r="142" fill="#062b21"/><circle r="132" fill="#fbf8ef"/><path d="M0-172L-9-154H9Z" fill="#e8734a"/>
  <g id="dial">${ticks}${[['N',0],['E',90],['S',180],['W',270]].map(([n,a])=>`<text transform="rotate(${a}) translate(0,-92)" text-anchor="middle" font-size="19" font-weight="700" fill="${a?'#062b21':'#e8734a'}">${n}</text>`).join('')}
  <g transform="rotate(${q})"><path d="M0-100L12 0H-12Z" fill="#d9a441"/><path d="M0 70L12 0H-12Z" fill="#9fb3aa"/><g transform="translate(0,-142)"><circle r="21" fill="#fff" stroke="#d9a441" stroke-width="3"/><rect x="-11" y="-11" width="22" height="22" fill="#111"/><rect x="-11" y="-6" width="22" height="4" fill="#d9a441"/></g></g></g><circle r="9" fill="#062b21"/></svg>
  <div style="text-align:center"><div class="big">${num(Math.round(q))}°</div><small id="hint">${L('Waiting for the compass…','কম্পাসের অপেক্ষা…')}</small></div>
  ${card('',L('Hold the phone flat, away from metal. Turn until the Kaaba reaches the orange mark. Move the phone in a figure 8 if it seems wrong.','ফোন সমতলে ধরুন, ধাতু থেকে দূরে রাখুন। কাবা চিহ্ন কমলা দাগে না আসা পর্যন্ত ঘুরুন। ভুল মনে হলে ফোনটি ৪ (8) আকারে নাড়ান।'),'cream')}</div>`};
function onOrient(e){
  if(e.alpha==null||(!e.absolute&&e.type!=='deviceorientationabsolute'))return;
  const dial=$('#dial');if(!dial)return;const head_=(360-e.alpha)%360,p=place(),q=Prayer.qibla(p.lat,p.lng),diff=((q-head_+540)%360)-180;
  dial.setAttribute('transform',`rotate(${-head_})`);
  $('#hint').textContent=Math.abs(diff)<4?L('You are facing the Qibla ✓','আপনি কিবলামুখী ✓'):diff>0?L('Turn right','ডানে ঘুরুন'):L('Turn left','বামে ঘুরুন');
}
addEventListener('deviceorientationabsolute',onOrient);

/* Salah guide (Hanafi) */
const RAKATS={fajr:['2 Sunnah + 2 Fard','২ সুন্নত + ২ ফরজ',2],dhuhr:['4 Sunnah + 4 Fard + 2 Sunnah','৪ সুন্নত + ৪ ফরজ + ২ সুন্নত',4],asr:['4 Fard (4 Sunnah optional before)','৪ ফরজ (আগে ৪ সুন্নত ঐচ্ছিক)',4],maghrib:['3 Fard + 2 Sunnah','৩ ফরজ + ২ সুন্নত',3],isha:['4 Fard + 2 Sunnah + 3 Witr','৪ ফরজ + ২ সুন্নত + ৩ বিতর',4],taraweeh:['20 rakats, in pairs, after Isha Fard and Sunnah','২০ রাকাত, দুই রাকাত করে, ইশার ফরজ ও সুন্নতের পর',2]};
const STEPS=[['qiyam','Qiyam: intention, Takbir, recite Al-Fatiha and a surah','কিয়াম: নিয়ত, তাকবির, সূরা ফাতিহা ও একটি সূরা'],['ruku','Ruku: Subhana Rabbiyal Azim (3 times)','রুকু: সুবহানা রাব্বিয়াল আযীম (৩ বার)'],['sujud','Two Sujud: Subhana Rabbiyal A\'la (3 times each)','দুই সিজদা: সুবহানা রাব্বিয়াল আ\'লা (৩ বার করে)'],['jalsa','Sit: Tashahhud; in the last sitting add Durud and Dua, then Salam','বৈঠক: তাশাহহুদ; শেষ বৈঠকে দরূদ ও দোয়া, তারপর সালাম']];
let sel='fajr',practice=null;
const step=([img,e,b])=>`<div class="card row"><img class="pose" src="img/${img}.png" alt=""><span class="grow">${L(e,b)}</span></div>`;
views.salah=()=>{
  const r=RAKATS[sel];let body;
  if(practice){const{rakat,i}=practice;body=card('',`<h3>${L('Rakat','রাকাত')} ${num(rakat)} / ${num(r[2])}</h3><img class="plate" src="img/${STEPS[i][0]}.png" alt=""><p style="text-align:center">${L(STEPS[i][1],STEPS[i][2])}</p>`)+`<button class="btn wide" data-act="next">${L('Next','পরবর্তী')}</button><button class="btn ghost wide" data-act="stop">${L('Stop','বন্ধ করুন')}</button>`}
  else body=card(L(r[0],r[1]),`<small>${L('Make wudu, face the Qibla and cover properly first.','আগে ওযু করুন, কিবলামুখী হন ও সতর ঢাকুন।')}</small>`,'cream')+STEPS.map(step).join('')+`<button class="btn gold wide" data-act="practice">${L('Start practice (one set of Fard)','অনুশীলন শুরু (ফরজ)')}</button>`+
    card(L('Wudu','ওযু'),`<ul>${[['Intention and Bismillah','নিয়ত ও বিসমিল্লাহ'],['Wash hands to the wrists','কব্জি পর্যন্ত হাত ধোয়া'],['Rinse mouth and nose','কুলি ও নাকে পানি'],['Wash face','মুখমণ্ডল ধোয়া'],['Wash arms to the elbows','কনুইসহ হাত ধোয়া'],['Wipe the head (Masah)','মাথা মাসেহ'],['Wash feet to the ankles','টাখনুসহ পা ধোয়া']].map(x=>`<li>${L(...x)}</li>`).join('')}</ul>`)+
    `<small>${L('Hanafi guide, simplified. Learn details from a qualified imam.','সংক্ষিপ্ত হানাফি নির্দেশিকা। বিস্তারিত একজন যোগ্য ইমামের কাছে শিখুন।')}</small>`;
  return head(L('Salah Guide','নামাজ শিক্ষা'),L('Daily prayers and Taraweeh','দৈনিক নামাজ ও তারাবিহ'))+`<div class="wrap"><div class="chips">${Object.keys(RAKATS).map(k=>`<button class="${sel===k?'on':''}" data-act="sel" data-v="${k}">${k==='taraweeh'?L('Taraweeh','তারাবিহ'):L(...NAMES[k])}</button>`).join('')}</div>${body}</div>`;
};
views.duas=()=>head(L('Duas','দোয়া'),L('Daily and Ramadan','দৈনিক ও রমজান'))+`<div class="wrap">${(content?.duas||[]).map(d=>card(esc(T(d.title)),`<div class="ar">${esc(d.ar)}</div><p>${esc(T(d.meaning))}</p>`)).join('')}</div>`;
views.essentials=()=>head(L('Ramadan Essentials','রমজানের জরুরি বিষয়'),hijriText())+`<div class="wrap">${card('',`<ul>${(content?.essentials||[]).map(e=>`<li>${esc(T(e))}</li>`).join('')}</ul>`)}</div>`;
views.food=()=>head(L('Healthy Ramadan','সুস্থ রমজান'),L('Bangladeshi food guide','বাংলাদেশি খাবার নির্দেশিকা'))+`<div class="wrap">${(content?.food||[]).map(f=>card(esc(T(f.title)),`${['iftar','sehri'].includes(f.img)?`<img class="plate" src="img/${f.img}.png" alt="">`:''}<ul>${f.items.map(i=>`<li>${esc(T(i))}</li>`).join('')}</ul>`)).join('')}</div>`;
views.tasbih=()=>head(L('Tasbih','তাসবিহ'),L('Tap to count','গণনা করতে চাপুন'))+`<div class="wrap"><div class="ar" style="text-align:center">سُبْحَانَ اللَّهِ • الْحَمْدُ لِلَّهِ • اللَّهُ أَكْبَرُ</div><button class="tasbih" data-act="count">${num(S.tasbih)}</button><button class="btn ghost wide" data-act="reset">${L('Reset','রিসেট')}</button></div>`;
const zk=load('zakatForm',{});
views.zakat=()=>head(L('Zakat Calculator','যাকাত ক্যালকুলেটর'),L('In taka','টাকায়'))+`<div class="wrap">${card('',[['cash','Cash and bank savings','নগদ ও ব্যাংক সঞ্চয়'],['metal','Value of gold and silver','স্বর্ণ ও রুপার মূল্য'],['trade','Business goods and investments','ব্যবসার পণ্য ও বিনিয়োগ'],['owed','Money others owe you','পাওনা টাকা'],['debt','Debts due now','বর্তমানে পরিশোধযোগ্য ঋণ'],['silver','Silver price per gram today','আজ প্রতি গ্রাম রুপার দাম']].map(([k,e,b])=>`<label>${L(e,b)}<input type="number" inputmode="decimal" min="0" data-z="${k}" value="${zk[k]??''}"></label>`).join(''))}
  <div class="card cream" id="zres">${zakatResult()}</div><small>${L('Nisab here uses 612.36 g of silver. Zakat is due after one lunar year above nisab. Ask a scholar about your case.','নিসাব ধরা হয়েছে ৬১২.৩৬ গ্রাম রুপা। নিসাবের উপর এক চান্দ্র বছর পূর্ণ হলে যাকাত ফরজ। আপনার ক্ষেত্রে আলেমের পরামর্শ নিন।')}</small></div>`;
function zakatResult(){const v=k=>Number(zk[k])||0,net=v('cash')+v('metal')+v('trade')+v('owed')-v('debt'),nisab=612.36*v('silver');
  if(!nisab)return L('Enter the silver price to check nisab.','নিসাব যাচাই করতে রুপার দাম দিন।');
  return net>=nisab?`<h3>${L('Zakat due','প্রদেয় যাকাত')}</h3><div class="big">৳ ${num(Math.round(net*.025).toLocaleString('en-IN'))}</div>`:L('Below nisab: no Zakat due.','নিসাবের কম: যাকাত ফরজ নয়।')}
views.fasting=()=>{const h=hijri(today()),ram=h&&h.m===9,year=h?(h.m<=9?h.y:h.y+1):0,kept=Object.keys(S.fasts).filter(k=>k.startsWith(year+'-')&&S.fasts[k]).length;
  return head(L('Fasting Tracker','রোজা ট্র্যাকার'),`${L('Ramadan','রমজান')} ${num(year)}`)+`<div class="wrap">${card('',`<div class="big">${num(kept)} / ${num(30)}</div><div class="bar"><b style="width:${kept/.3}%"></b></div><small>${ram?L('Tap a day you fasted.','যেদিন রোজা রেখেছেন চাপুন।'):L('Tracking opens when Ramadan begins.','রমজান শুরু হলে চালু হবে।')}</small>`)}
  <div class="grid" style="grid-template-columns:repeat(5,1fr)">${Array.from({length:30},(_,i)=>i+1).map(d=>`<button class="btn ${S.fasts[year+'-'+d]?'':'ghost'}" style="padding:10px 0;font-size:14px" data-act="fast" data-v="${year+'-'+d}" ${ram&&d<=h.d?'':'disabled'}>${num(d)}</button>`).join('')}</div></div>`};
views.more=()=>head(L('More','আরও'),'Hidayah • হিদায়াহ')+`<div class="wrap">${link('profile','👤',esc(userName()),L('View profile','প্রোফাইল দেখুন'))}${link('settings','⚙️',L('Settings','সেটিংস'),L('Language, location, times','ভাষা, অবস্থান, সময়'))}${link('prayer','🔔',L('Notifications','নোটিফিকেশন'),L('Prayer, Sehri, Iftar','নামাজ, সেহরি, ইফতার'))}${link('essentials','🌙',L('Ramadan essentials','রমজানের জরুরি বিষয়'),L('Daily checklist','দৈনিক করণীয়'))}${link('duas','🤲',L('Duas','দোয়া'),L('With meaning','অর্থসহ'))}${link('tasbih','📿',L('Tasbih','তাসবিহ'),L('Counter','গণনা'))}${link('zakat','💰',L('Zakat','যাকাত'),L('Calculator','ক্যালকুলেটর'))}${link('fasting','✅',L('Fasting tracker','রোজা ট্র্যাকার'),L('Your record','আপনার হিসাব'))}${link('food','🥗',L('Food guide','খাবার নির্দেশিকা'),L('Healthy Ramadan','সুস্থ রমজান'))}
  ${card(L('About','অ্যাপ সম্পর্কে'),`<small>${L('Version','সংস্করণ')} 1.0 • ${L('Content','কনটেন্ট')} v${Number(content?.version)||1}<br>Quran: Tanzil text via alquran.cloud. English: M. Pickthall. Bangla: Muhiuddin Khan.</small>`)}</div>`;
views.profile=()=>{const kept=Object.values(S.fasts).filter(Boolean).length,juz=Object.values(S.juz).filter(Boolean).length,pr=S.prayed[iso(today())]||{};
  return head(L('My Profile','আমার প্রোফাইল'),L('Saved on this phone','এই ফোনে সংরক্ষিত'))+`<div class="wrap">${card('',`<div class="big" style="text-align:center">${esc(userName())}<small>${esc(placeName())}</small></div>`)}
  <div class="two">${card('',`<div class="big">${num(kept)}</div><small>${L('Fasts kept','রোজা')}</small>`)}${card('',`<div class="big">${num(juz)}</div><small>${L('Juz read','পারা')}</small>`)}</div>
  ${card(L("Today's prayers",'আজকের নামাজ'),PR.map(k=>`<label class="row"><span class="grow">${L(...NAMES[k])}</span><input type="checkbox" data-act="prayed" data-v="${k}" ${pr[k]?'checked':''}></label>`).join(''))}
  <button class="btn gold wide" data-act="backup">${L('Back up my data','ডেটা ব্যাকআপ')}</button><label class="btn ghost wide" style="display:block;text-align:center">${L('Restore from backup','ব্যাকআপ থেকে ফিরিয়ে আনুন')}<input type="file" id="restore" accept=".json,application/json" hidden></label>
  <button class="btn ghost wide" data-act="logout">${user==='guest'?L('Create a profile / log in','প্রোফাইল তৈরি / লগ ইন'):L('Log out','লগ আউট')}</button></div>`};
views.settings=()=>head(L('Settings','সেটিংস'),esc(placeName()))+`<div class="wrap">
  ${card(L('Location (all Bangladesh)','অবস্থান (সারা বাংলাদেশ)'),`<button class="btn wide" data-act="gps">${L('Use my GPS location','আমার জিপিএস অবস্থান ব্যবহার করুন')}</button><label>${L('Or choose a district','অথবা জেলা বাছাই করুন')}<select data-set="district">${DISTRICTS.map(d=>`<option value="${esc(d.en)}" ${!S.gps&&d.en===S.district?'selected':''}>${L(d.en,d.bn)}</option>`).join('')}${S.gps?'<option selected value="">GPS</option>':''}</select></label>`)}
  ${card(L('Language and look','ভাষা ও চেহারা'),`<button class="btn wide" data-act="lang">${L('বাংলা ভাষা','English')}</button><button class="btn ghost wide" data-act="dark">${S.dark?L('Light mode','লাইট মোড'):L('Dark mode','ডার্ক মোড')}</button>`)}
  ${card(L('Time adjustments (minutes)','সময় সমন্বয় (মিনিট)'),PR.map(k=>`<label>${L(...NAMES[k])}<input type="number" min="-30" max="30" data-adj="${k}" value="${S.adjust[k]}"></label>`).join('')+
   `<label>${L('Sehri safety margin before Fajr','ফজরের আগে সেহরির সতর্কতা সময়')}<input type="number" min="0" max="15" data-set="sehriMargin" value="${S.sehriMargin}"></label>
   <label>${L('Asr method','আসরের পদ্ধতি')}<select data-set="hanafi"><option value="1" ${S.hanafi?'selected':''}>${L('Hanafi','হানাফি')}</option><option value="" ${S.hanafi?'':'selected'}>${L('Shafi, Maliki, Hanbali','শাফেয়ী, মালেকী, হাম্বলী')}</option></select></label>
   <label>${L('Hijri date correction (moon sighting)','হিজরি তারিখ সংশোধন (চাঁদ দেখা)')}<select data-set="hijriOffset">${[-2,-1,0,1].map(v=>`<option ${v===S.hijriOffset?'selected':''}>${v}</option>`).join('')}</select></label>`)}</div>`;

/* ---------- router ---------- */
const NAV=[['home','🏠','Home','হোম'],['quran','📖','Quran','কুরআন'],['prayer','🕌','Prayer','নামাজ'],['qibla','🧭','Qibla','কিবলা'],['more','☰','More','আরও']];
function route(){const[v,...a]=location.hash.slice(1).split('/');return[views[v]?v:'home',a]}
function render(keep){
  const y=scrollY;document.documentElement.lang=lang;document.body.classList.toggle('noauth',!user);
  if(!user){app.innerHTML=authView();$('#nav').innerHTML='';return}
  const[v,a]=route();app.innerHTML=views[v](...a);
  $('#nav').innerHTML=NAV.map(([k,i,e,b])=>`<button class="${k===v||(k==='quran'&&v==='read')?'on':''}" data-go="${k}"><i>${i}</i>${L(e,b)}</button>`).join('');
  scrollTo(0,keep===true?y:0);
}
addEventListener('hashchange',()=>{practice=null;render()});

/* ---------- actions ---------- */
async function gps(){
  try{let c;const G=P().Geolocation;
    if(native()&&G){await G.requestPermissions();c=(await G.getCurrentPosition({enableHighAccuracy:false,timeout:15000})).coords}
    else c=(await new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(ok,no,{timeout:15000}))).coords;
    const{latitude:lat,longitude:lng}=c;
    if(lat<20.3||lat>26.8||lng<87.9||lng>92.8)return toast(L('You seem to be outside Bangladesh. Choose a district.','আপনি বাংলাদেশের বাইরে। জেলা বাছাই করুন।'));
    const near=DISTRICTS.reduce((a,b)=>Math.hypot(b.lat-lat,b.lng-lng)<Math.hypot(a.lat-lat,a.lng-lng)?b:a);
    S.gps={lat,lng,en:near.en,bn:near.bn};save();render(true);schedule();toast(L('Location updated','অবস্থান হালনাগাদ হয়েছে'));
  }catch{toast(L('Location unavailable. Turn on GPS or choose a district.','অবস্থান পাওয়া যায়নি। জিপিএস চালু করুন বা জেলা বাছুন।'))}
}
async function backup(){
  const data=JSON.stringify({app:'hidayah',version:1,data:S}),name='hidayah-backup.json';
  try{const{Filesystem,Share}=P();
    if(native()){const r=await Filesystem.writeFile({path:name,data,directory:'CACHE',encoding:'utf8'});await Share.share({title:name,files:[r.uri]})}
    else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=name;a.click()}
  }catch{toast(L('Backup was not saved','ব্যাকআপ সংরক্ষিত হয়নি'))}
}
const actions={
  lang(){lang=lang==='en'?'bn':'en';if(user){S.lang=lang;save();schedule()}else store('lang',lang);render(true)},
  swap(){authMode=authMode==='login'?'register':'login';render()},
  guest(){signIn('guest')},
  logout(){user=null;authMode=Object.keys(accounts).length?'login':'register';store('session',null);const N=P().LocalNotifications;if(native()&&N)N.getPending().then(p=>p.notifications.length&&N.cancel({notifications:p.notifications.map(n=>({id:n.id}))}));location.hash='';render()},
  qtab(v){qtab=v;render(true)},
  juz(v,el){S.juz[v]=el.checked;save();render(true)},
  juzdone(v){S.juz[v]=true;save();render(true);toast(L('Marked as read','সম্পন্ন হয়েছে'))},
  alert(v,el){S.alerts[v]=el.checked;save();schedule(true)},
  allow:allowExact, gps, backup,
  sel(v){sel=v;practice=null;render(true)},
  practice(){practice={rakat:1,i:0};render()},
  stop(){practice=null;render()},
  next(){const p=practice,n=RAKATS[sel][2];
    // sitting happens only after the 2nd and the final rakat
    p.i++;if(p.i===3&&!(p.rakat===2||p.rakat===n))p.i++;
    if(p.i>3){p.i=0;p.rakat++}
    if(p.rakat>n){practice=null;toast(L('Practice complete','অনুশীলন সম্পন্ন'))}
    navigator.vibrate?.(40);render()},
  count(){S.tasbih++;save();navigator.vibrate?.(S.tasbih%33?25:200);$('.tasbih').textContent=num(S.tasbih)},
  reset(){S.tasbih=0;save();render(true)},
  fast(v){S.fasts[v]=!S.fasts[v];save();render(true)},
  prayed(v,el){const d=iso(today());(S.prayed[d]||={})[v]=el.checked;save()},
  dark(){S.dark=!S.dark;save();document.body.classList.toggle('dark',S.dark);render(true)}
};
document.addEventListener('click',e=>{
  const go=e.target.closest('[data-go]');if(go){location.hash=go.dataset.go;return}
  const a=e.target.closest('[data-act]');if(a)actions[a.dataset.act](a.dataset.v,a);
});
document.addEventListener('submit',e=>{e.preventDefault();auth(authMode).catch(()=>toast(L('Could not sign in','সাইন ইন করা যায়নি')))});
document.addEventListener('input',e=>{const k=e.target.dataset.z;if(k){zk[k]=e.target.value;store('zakatForm',zk);$('#zres').innerHTML=zakatResult()}});
document.addEventListener('change',e=>{
  const el=e.target,{set,adj}=el.dataset;
  if(el.id==='restore'){el.files[0]?.text().then(t=>{const b=JSON.parse(t);if(b.app!=='hidayah'||typeof b.data!=='object')throw 0;const d=defaults(),clean={};for(const k in d){const v=b.data[k];if(v===undefined)continue;
      if(k==='gps'){if(v&&Number.isFinite(v.lat)&&Number.isFinite(v.lng))clean.gps={lat:v.lat,lng:v.lng,en:String(v.en),bn:String(v.bn)}}
      else if(k==='quranTime'){if(/^\d\d:\d\d$/.test(v))clean[k]=v}
      else if(typeof d[k]==='object'){clean[k]={};for(const j in v){if(['number','boolean'].includes(typeof v[j]))clean[k][j]=v[j]}}
      else if(typeof v===typeof d[k])clean[k]=v}
    store(key(),clean);loadUser();render();schedule();toast(L('Restored','ফিরিয়ে আনা হয়েছে'))}).catch(()=>toast(L('Not a Hidayah backup file','এটি হিদায়াহ ব্যাকআপ ফাইল নয়')));return}
  if(adj)S.adjust[adj]=Math.max(-30,Math.min(30,Number(el.value)||0));
  else if(set==='district'){if(!el.value)return;S.district=el.value;S.gps=null}
  else if(set==='hanafi')S.hanafi=!!el.value;
  else if(set==='quranTime')S.quranTime=el.value||'14:00';
  else if(set)S[set]=Math.max(set==='hijriOffset'?-2:0,Math.min(120,Number(el.value)||0));
  else return;
  save();schedule();if(set==='district')render(true);
});
setInterval(()=>{let done=false;document.querySelectorAll('[data-count]').forEach(el=>{el.textContent=left(+el.dataset.count);if(+el.dataset.count<=Date.now())done=true});if(done)render(true)},1000);
setInterval(()=>{const s=$('.sky');if(s)s.innerHTML=skySvg()},60000);

/* ---------- start ---------- */
async function json(url){const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw new Error(r.status);return r.json()}
const valid=c=>c&&c.duas&&c.food&&c.essentials;
(async()=>{
  if(user&&user!=='guest'&&!accounts[user])user=null;
  if(user)loadUser();
  content=load('content',null);
  try{const c=await json('content.json');if(!valid(content)||c.version>=content.version)content=c}catch{}
  render();
  try{quran=await json('data/quran.json');render(true)}catch{}
  schedule(true);
  if(!CONTENT_URL.includes('__REPO__'))json(CONTENT_URL).then(c=>{if(valid(c)&&c.version>(content?.version||0)){content=c;store('content',c);render(true)}}).catch(()=>{});
  P().App?.addListener('backButton',({canGoBack})=>canGoBack?history.back():P().App.exitApp());
  P().App?.addListener('resume',()=>{render(true);schedule()});
})();
