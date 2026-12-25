// On-device prayer times: University of Islamic Sciences Karachi (18°/18°), Hanafi or standard Asr.
(function(g){
const R=Math.PI/180,sin=d=>Math.sin(d*R),cos=d=>Math.cos(d*R),tan=d=>Math.tan(d*R),
asin=x=>Math.asin(x)/R,acos=x=>Math.acos(x)/R,atan2=(y,x)=>Math.atan2(y,x)/R,fix=(a,m)=>((a%m)+m)%m;
function sun(jd){const D=jd-2451545,g_=fix(357.529+.98560028*D,360),q=fix(280.459+.98564736*D,360),
 L=fix(q+1.915*sin(g_)+.02*sin(2*g_),360),e=23.439-.00000036*D,ra=fix(atan2(cos(e)*sin(L),cos(L))/15,24);
 return{decl:asin(sin(e)*sin(L)),eqt:q/15-ra}}
// date: calendar day (local); returns Date objects in absolute time (Bangladesh is UTC+6)
function times(date,lat,lng,hanafi=true){
 const y=date.getFullYear(),m=date.getMonth(),d=date.getDate(),base=Date.UTC(y,m,d),jd=base/864e5+2440587.5-lng/360;
 const mid=t=>fix(12-sun(jd+t).eqt,24);
 const at=(angle,t,before)=>{const{decl}=sun(jd+t),h=acos((-sin(angle)-sin(decl)*sin(lat))/(cos(decl)*cos(lat)))/15;return mid(t)+(before?-h:h)};
 const asr=t=>{const{decl}=sun(jd+t),a=-Math.atan(1/((hanafi?2:1)+tan(Math.abs(lat-decl))))/R;return at(a,t)};
 const h={fajr:at(18,5/24,true),sunrise:at(.833,6/24,true),dhuhr:mid(.5)+1/60,asr:asr(13/24),maghrib:at(.833,18/24),isha:at(18,18/24)};
 const out={};for(const k in h)out[k]=new Date(base+(h[k]-lng/15)*36e5);return out}
function qibla(lat,lng){const kl=21.4225,kn=39.8262,dl=kn-lng;return fix(atan2(sin(dl),cos(lat)*tan(kl)-sin(lat)*cos(dl)),360)}
g.Prayer={times,qibla};if(typeof module!=='undefined')module.exports=g.Prayer;
})(typeof window!=='undefined'?window:globalThis);
