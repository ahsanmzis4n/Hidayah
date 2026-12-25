'use strict';
const PATH={home:'M3 11l9-8 9 8M5 10v10h14V10',quran:'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1v14',stories:'M6 3h12v18l-6-4-6 4z',mosques:'M5 21v-8c0-4 7-5 7-10 0 5 7 6 7 10v8zM10 21v-4h4v4',names:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',qibla:'M12 3a9 9 0 100 18 9 9 0 000-18zM16 8l-2 6-6 2 2-6z',sleep:'M20 14A8 8 0 0110 4a8 8 0 1010 10z',food:'M3 11h18a9 9 0 01-18 0zM9 7V3M14 7V4',more:'M4 6h16M4 12h16M4 18h16',tasbih:'M12 3v4M12 9a6 6 0 100 12 6 6 0 000-12z',profile:'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c1-8 15-8 16 0',settings:'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',prayer:'M6 16V10a6 6 0 0112 0v6l2 2H4zM10 21h4',duas:'M8 21V9l3-6v12M16 21V9l-3-6v12',zakat:'M12 3a9 9 0 100 18 9 9 0 000-18zM9 9h6M9 14h6',fasting:'M4 12l5 5L20 6',essentials:'M4 6h16M4 12h10M4 18h13',salah:'M12 3a2 2 0 100 4 2 2 0 000-4zM6 20h12l-6-10z',sun:'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2'};
const ic=k=>`<svg class="ic" viewBox="0 0 24 24"><path d="${PATH[k]||PATH.names}"/></svg>`;
const lk=(to,en,bn)=>link(to,ic(to),L(en,bn),'');
const page=(title,sub,body)=>head(title,sub)+`<div class="wrap">${body}</div>`;

views.home=()=>{
  const t=times(today()),n=nextPrayer(),maghrib=+t.maghrib>Date.now()?t.maghrib:times(today(1)).maghrib,dua=content?.duas?.[0];
  const d=Math.floor(+today()/864e5),[s,a]=AYAHS[d%AYAHS.length],ay=quran?.[s-1]?.ayahs[a-1];
  const tiles=[['quran','Quran','কুরআন'],['names','99 names of Allah','আল্লাহর ৯৯ নাম'],['tasbih','Tasbih counter','তাসবিহ'],['stories','Islamic stories','ইসলামি গল্প'],['qibla','Qibla','কিবলা'],['mosques','Mosques','মসজিদ'],['food','Food guide','খাবার'],['sleep','Sleep and Fajr','ঘুম ও ফজর']];
  return `<header class="hero"><p>${L('Assalamu Alaikum','আসসালামু আলাইকুম')}, ${esc(userName())}</p><p>${esc(placeName())}, ${hijriText()}</p><p>${L('Next Salah','পরবর্তী নামাজ')}: ${L(...NAMES[n.k])}</p><div class="count" data-count="${+n.at}">${left(n.at)}</div><p>${fmt(n.at)}</p></header><div class="wrap">
  ${T(content?.announcement)?card('',esc(T(content.announcement)),'cream'):''}
  <div class="strip">${PR.map(k=>`<span class="${k===n.k?'on':''}">${L(...NAMES[k])}<b>${fmt(t[k]).replace(/\s?[AP]M/,'')}</b></span>`).join('')}</div>
  ${card(L('Iftar','ইফতার'),`<div class="two"><div><small>${fmt(maghrib)}</small><div class="big" data-count="${+maghrib}">${left(maghrib)}</div></div><div><small>${L(...NAMES.sehri)}</small><div class="big">${fmt(t.sehri)}</div></div></div>${dua?`<div class="ar" style="font-size:19px;text-align:center">${esc(dua.ar)}</div><small>${esc(T(dua.meaning))}</small>`:''}`)}
  <div class="grid">${tiles.map(([to,e,b])=>`<button data-go="${to}"><i>${ic(to)}</i>${L(e,b)}</button>`).join('')}</div>
  ${ay?card(L("Today's Ayah",'আজকের আয়াত'),`<div class="ar">${esc(ay[0])}</div><p>${esc(ay[lang==='bn'?2:1])}</p><small>${num(s+':'+a)}</small>`,'cream'):''}</div>`;
};

const oldMore=views.more;
views.more=()=>oldMore().replace('<div class="wrap">',()=>`<div class="wrap">${card(L('Language and look','ভাষা ও চেহারা'),`<button class="btn wide" data-act="lang">${L('বাংলা','English')}</button><button class="btn ghost wide" data-act="dark">${S.dark?L('Light mode','লাইট মোড'):L('Dark mode','ডার্ক মোড')}</button><div class="chips">${[['','Madinah'],['laylah','Laylatul Qadr'],['kiswah','Kiswah'],['fajr','Fajr sky']].map(([k,l])=>`<button class="${(S.theme||'')===k?'on':''}" data-act="theme" data-v="${k}">${l}</button>`).join('')}</div>`)}${lk('salah','Salah guide','নামাজ শিক্ষা')}${lk('sun','Sun','সূর্য')}${lk('qibla','Qibla','কিবলা')}${lk('names','99 names of Allah','আল্লাহর ৯৯ নাম')}${lk('sleep','Sleep and Fajr','ঘুম ও ফজর')}`).replace('Tanzil text','<a href="https://tanzil.net">Tanzil.net</a> text');

const DHIKR=[['سُبْحَانَ اللَّهِ','SubhanAllah','Glory be to Allah'],['الْحَمْدُ لِلَّهِ','Alhamdulillah','All praise is for Allah'],['اللَّهُ أَكْبَرُ','Allahu Akbar','Allah is the Greatest']];
views.tasbih=()=>{const d=DHIKR[S.dhikr||0],c=S.tasbih%33;return page(L('Tasbih','তাসবিহ'),L('Tap to count','গুনতে চাপুন'),`<div class="chips">${DHIKR.map((x,i)=>`<button class="${i===(S.dhikr||0)?'on':''}" data-act="dhikr" data-v="${i}">${x[1]}</button>`).join('')}</div>${card('',`<div class="ar" style="text-align:center">${d[0]}</div><small style="text-align:center">${d[2]}</small>`)}<button class="beads" data-act="tap">${num(c)}/${num(33)}<span>${'<u></u>'.repeat(7)}</span></button><p style="text-align:center">${L('Lap','চক্র')} ${num(Math.floor(S.tasbih/33)+1)}</p><button class="btn ghost wide" data-act="reset">${L('Reset','রিসেট')}</button>`)};

let names=null;
views.names=()=>{if(!names)json('data/names.json').then(n=>{names=n;render(true)}).catch(()=>toast('99 names file is missing from this build'));
  return page(L('99 names of Allah','আল্লাহর ৯৯ নাম'),names?num(names.length):'',`<input id="find" placeholder="${L('Search','খুঁজুন')}"><div class="names">${(names||[]).map(([ar,tr,en])=>card('',`<div class="ar">${esc(ar)}</div><b>${esc(tr)}</b><small>${esc(en)}</small>`)).join('')}</div>`)};

const STORIES=[['nuh','Nuh and the Ark',11,25,49,'Nuh (peace be upon him) called his people to worship Allah alone. Most of them mocked him. Allah told him to build the Ark, and the flood came. Those who believed were saved.'],
['cave','The People of the Cave',18,9,26,'Young believers left a people who worshipped others besides Allah. They took shelter in a cave and asked for mercy. Allah caused them to sleep for many years, then woke them.'],
['yusuf','The dream of Yusuf',12,4,6,'Yusuf (peace be upon him) told his father that he saw eleven stars, the sun and the moon bowing to him. His father advised him not to tell his brothers.'],
['musa','Musa and the sea',26,52,68,'Pharaoh chased Musa (peace be upon him) and his people to the sea. Musa trusted his Lord. Allah told him to strike the sea with his staff, and it parted.']];
const pic=id=>`<div class="art4"><img src="img/stories/${id}.jpg" alt="" onerror="this.remove()"></div>`;
views.stories=id=>{const s=STORIES.find(x=>x[0]===id);
  if(!s)return page(L('Islamic stories','ইসলামি গল্প'),'From the Quran',STORIES.map(([i,t,n,f,e])=>`<button class="card" data-go="stories/${i}">${pic(i)}<b>${t}</b><small>Quran ${n}:${f}–${e}</small></button>`).join(''));
  const[i,t,n,f,e,text]=s;return page(t,`Quran ${n}:${f}–${e}`,pic(i)+card('',text)+`<a class="card" href="https://quran.com/${n}/${f}" target="_blank">Read with tafsir on Quran.com</a>`+(quran?quran[n-1].ayahs.slice(f-1,e).map((a,k)=>card('',`<div class="ar">${esc(a[0])}</div><p>${esc(a[lang==='bn'?2:1])}</p><small>${n}:${f+k}</small>`)).join(''):''))};

views.mosques=()=>page(L('Nearby mosques','কাছের মসজিদ'),'Map data © OpenStreetMap, OpenFreeMap','<div id="map"></div><div id="mlist">Searching…</div>');
const asset=(tag,o)=>new Promise((ok,no)=>{const e=Object.assign(document.createElement(tag),o,{onload:ok,onerror:no});document.head.append(e)});
async function mosques(){
  let p=place();
  try{const G=P().Geolocation;let c;if(native()&&G){await G.requestPermissions();c=(await G.getCurrentPosition({enableHighAccuracy:true,timeout:15000})).coords}else c=(await new Promise((a,b)=>navigator.geolocation.getCurrentPosition(a,b,{timeout:15000}))).coords;p={lat:c.latitude,lng:c.longitude}}catch{toast('GPS is off: showing your selected district')}
  try{const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:`[out:json][timeout:20];nwr(around:2000,${p.lat},${p.lng})[amenity=place_of_worship][religion=muslim];out center 60;`})});
    const list=(await r.json()).elements.map(e=>{const lat=e.lat??e.center.lat,lng=e.lon??e.center.lon;return{lat,lng,name:e.tags?.name||'Mosque',m:Math.round(Math.hypot(lat-p.lat,(lng-p.lng)*Math.cos(p.lat*Math.PI/180))*111320)}}).sort((a,b)=>a.m-b.m).slice(0,25);
    const box=$('#mlist');if(!box)return;box.innerHTML=list.map(x=>`<a class="card row" target="_blank" href="https://www.google.com/maps/dir/?api=1&destination=${x.lat},${x.lng}"><span>${ic('mosques')}</span><span class="grow"><b>${esc(x.name)}</b><small>${x.m} m, tap for directions</small></span></a>`).join('')||card('','No mosques found within 2 km in OpenStreetMap.');
    const lib='https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl';
    if(!window.maplibregl){await asset('link',{rel:'stylesheet',href:lib+'.css'});await asset('script',{src:lib+'.js'})}
    if(!$('#map'))return;const map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/liberty',center:[p.lng,p.lat],zoom:14.5});
    new maplibregl.Marker({color:'#2b7fff'}).setLngLat([p.lng,p.lat]).addTo(map);list.forEach(x=>new maplibregl.Marker({color:'#0f5c4d'}).setLngLat([x.lng,x.lat]).addTo(map));
  }catch{const box=$('#mlist');if(box&&!box.querySelector('a'))box.innerHTML=card('','Could not load mosques. Check your internet and try again.')}
}

views.sleep=()=>page(L('Sleep and Fajr','ঘুম ও ফজর'),L('Reminders','রিমাইন্ডার'),card('',`<label>Bedtime<input type="time" data-x="bed" value="${S.bed||'22:30'}"></label><label class="row"><span class="grow">Sleep reminder, 30 minutes before</span><input type="checkbox" data-act="tog" data-v="sleepOn" ${S.sleepOn?'checked':''}></label><label class="row"><span class="grow">Fajr reminder, 15 minutes after Fajr begins</span><input type="checkbox" data-act="tog" data-v="fajrOn" ${S.fajrOn?'checked':''}></label>`));
const baseSchedule=schedule;
schedule=async ask=>{await baseSchedule(ask);const N=P().LocalNotifications;if(!native()||!N||!user)return;
  try{const list=[];for(let i=0;i<14;i++){const d=today(i),[h,m]=(S.bed||'22:30').split(':').map(Number);
    const add=(id,at,title)=>{if(at>Date.now())list.push({id,title,body:title,channelId:'prayer',schedule:{at:new Date(at),allowWhileIdle:true}})};
    if(S.sleepOn)add(1000+i,Date.UTC(d.getFullYear(),d.getMonth(),d.getDate(),h-6,m-30),'Time to get ready for sleep');
    if(S.fajrOn)add(1100+i,+times(d).fajr+15*6e4,'Wake up for Fajr')}
    if(list.length)await N.schedule({notifications:list})}catch(e){console.warn(e)}};

let player=null;
function play(g,btn){player?.pause();player=new Audio(`https://cdn.islamic.network/quran/audio/128/ar.alafasy/${g}.mp3`);player.onended=()=>{const b=[...document.querySelectorAll('[data-act=play]')],x=b[b.indexOf(btn)+1];if(x?.isConnected){x.scrollIntoView({block:'center',behavior:'smooth'});play(+x.dataset.v,x)}};player.play().catch(()=>toast('Audio needs internet'))}
Object.assign(actions,{play:(v,b)=>play(+v,b),stopAudio:()=>player?.pause(),
  theme(v){S.theme=v;save();render(true)},dhikr(v){S.dhikr=+v;S.tasbih=0;save();render(true)},
  tap(){S.tasbih++;save();navigator.vibrate?.(S.tasbih%33?25:200);render(true)},
  tog(v,el){S[v]=el.checked;save();schedule(true)}});
document.addEventListener('change',e=>{if(e.target.dataset.x==='bed'){S.bed=e.target.value||'22:30';save();schedule()}});
document.addEventListener('input',e=>{if(e.target.id==='find'){const q=e.target.value.toLowerCase();document.querySelectorAll('.names .card').forEach(c=>c.hidden=!c.textContent.toLowerCase().includes(q))}});

NAV.splice(0,NAV.length,['home','','Home','হোম'],['quran','','Quran','কুরআন'],['stories','','Stories','গল্প'],['mosques','','Mosques','মসজিদ'],['more','','More','আরও']);
const baseRender=render;let last='';
render=keep=>{
  document.body.dataset.th=S.theme||'';baseRender(keep);if(!user)return;
  document.querySelectorAll('#nav [data-go],#app .row[data-go]').forEach(b=>{const s=b.querySelector('i,span');if(s&&PATH[b.dataset.go])s.innerHTML=ic(b.dataset.go)});
  const[v,a]=route();
  if(location.hash!==last){last=location.hash;player?.pause();app.classList.remove('in');void app.offsetWidth;app.classList.add('in')}
  if(v==='mosques')mosques();
  if(v==='read'&&quran){const items=a[0]==='j'?juzList()[a[1]-1]:quran[a[1]-1].ayahs.map((x,i)=>({s:quran[a[1]-1],i}));
    document.querySelectorAll('#app .wrap>.card').forEach((c,k)=>{const x=items[k];if(!x)return;const g=quran.slice(0,x.s.n-1).reduce((t,s)=>t+s.ayahs.length,0)+x.i+1;c.insertAdjacentHTML('beforeend',`<button class="btn ghost" data-act="play" data-v="${g}">▶</button> <button class="btn ghost" data-act="stopAudio">❚❚</button>`)})}
};
