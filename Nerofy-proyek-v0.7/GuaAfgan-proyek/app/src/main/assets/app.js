"use strict";
/* ===================== dasar ===================== */
const $=id=>document.getElementById(id),Q=(s,r=document)=>r.querySelector(s),QA=(s,r=document)=>[...r.querySelectorAll(s)];
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const noop=()=>{};
const hasNative=()=>!!(window.Android&&Android.nplayUrls);
const fetchT=(u,ms=9000)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);return fetch(u,{signal:c.signal}).finally(()=>clearTimeout(t))};
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h};
const fmt=s=>isFinite(s)&&s>0?Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0"):"0:00";
const plural=(n,w)=>n.toLocaleString("id-ID")+" "+w;

/* ikon (path Material, 24x24) */
const P={play:"M8 5v14l11-7z",pause:"M6 5h4v14H6zm8 0h4v14h-4z",next:"M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z",prev:"M6 6h2v12H6zm3.5 6l8.5 6V6l-8.5 6z",
shuffle:"M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z",
repeat:"M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z",
heart:"M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z",
heartf:"M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z",
down:"M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z",back:"M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z",
more:"M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z",
search:"M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z",
home:"M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z",lib:"M4 6h2v12H4zm4 0h2v12H8zm4.5.2l7.1 1.9-3.1 11.6-7.1-1.9z",
set:"M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z",
queue:"M3 13h12v-2H3v2zm0-6v2h12V7H3zm0 10h8v-2H3v2zm13-4v6l5-3-5-3z",
timer:"M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61l1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42A8.962 8.962 0 0012 4c-4.97 0-9 4.03-9 9s4.02 9 9 9a8.994 8.994 0 007.03-14.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z",
eq:"M10 20h4V4h-4v16zm-6 0h4v-8H4v8zM16 9v11h4V9h-4z",
lyr:"M4 5h16v2H4zm0 4h10v2H4zm0 4h16v2H4zm0 4h10v2H4z",plus:"M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z",
close:"M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z",
check:"M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z",
user:"M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z",
ext:"M19 19H5V5h7V3H5a2 2 0 00-2 2v14a2 2 0 002 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z",
trash:"M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z",
edit:"M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z",
phone:"M17 1.01L7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14z",
full:"M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z",
spin:"M12 4a8 8 0 108 8h-2.5A5.5 5.5 0 1112 6.5z",save:"M17 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V7l-4-4zm-5 16a3 3 0 110-6 3 3 0 010 6zm3-10H5V5h10v4z",
fire:"M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67z"};
const ic=(n,c="")=>`<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

/* sampul cadangan (SVG) bila gambar online tidak ada */
function cover(key){let h=hash(key);h=(h^h>>>16)>>>0;h=Math.imul(h,0x85ebca6b)>>>0;h=(h^h>>>13)>>>0;const Pl=[["#16323f","#ff7a59","#f4c98b"],["#2c1830","#e8557a","#ffb4a2"],["#10352c","#5fd3a6","#e9f2b8"],["#1c2447","#6fa8ff","#cfe0ff"],["#3a2312","#f2a93b","#ffe3ae"],["#2b2b31","#d9d4c7","#ff7a59"]][h%6],n=(h>>>8)%3,x=30+(h>>>12)%40;
const sh=n===0?`<circle cx="${x}" cy="44" r="27" fill="${Pl[1]}"/><path d="M0 66Q30 52 55 68T100 62V100H0Z" fill="${Pl[2]}" opacity=".85"/>`:n===1?[38,29,20,11].map((r,i)=>`<circle cx="50" cy="50" r="${r}" fill="${i%2?Pl[0]:Pl[1]}"/>`).join("")+`<circle cx="50" cy="50" r="4" fill="${Pl[2]}"/>`:[0,1,2,3,4,5,6].map(i=>{const v=18+((h>>>(i*3))%48);return`<rect x="${14+i*11}" y="${50-v/2}" width="7" height="${v}" rx="3.5" fill="${i%2?Pl[2]:Pl[1]}"/>`}).join("");
return"data:image/svg+xml,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="400" height="400"><rect width="100" height="100" fill="${Pl[0]}"/>${sh}</svg>`)}
document.addEventListener("error",e=>{const i=e.target;if(i&&i.tagName==="IMG"&&i.dataset.fb){i.src=cover(i.dataset.fb);delete i.dataset.fb}},true);

/* ukuran sampul: tiap sumber punya cara sendiri */
function A(t,px){if(!t)return"";if(t.lib)return px>300?t.img:t.th;
if(t.a)return t.a.replace(/\/\d+x\d+bb/,`/${px}x${px}bb`);
if(t.aa)return(px<=200?t.aa[0]:px<=500?t.aa[1]:t.aa[2])||t.aa[1]||t.aa[0]||cover(t.id);
return t.img||t.th||cover(t.id)}
const pic=(u,px)=>u?String(u).replace(/\/\d+x\d+-/,`/${px}x${px}-`):"";
const im=(src,fb,cls="")=>`<img${cls?` class="${cls}"`:""} alt="" loading="lazy" decoding="async" data-fb="${esc(fb)}" src="${esc(src)}">`;
const tim=(t,px,cls="")=>im(A(t,px),t.id,cls);

/* ===================== warna adaptif dari sampul ===================== */
function rgb2hsl(r,g,b){r/=255;g/=255;b/=255;const M=Math.max(r,g,b),m=Math.min(r,g,b),l=(M+m)/2;let h=0,s=0;if(M!==m){const d=M-m;s=l>.5?d/(2-M-m):d/(M+m);h=M===r?(g-b)/d+(g<b?6:0):M===g?(b-r)/d+2:(r-g)/d+4;h*=60}return[h,s,l]}
const hsl=(h,s,l)=>`hsl(${Math.round(h)} ${Math.round(s*100)}% ${Math.round(l*100)}%)`;
const tintCache=new Map();
function tintFrom(url){return new Promise(res=>{if(!url||url.startsWith("data:"))return res(null);if(tintCache.has(url))return res(tintCache.get(url));
const i=new Image();i.crossOrigin="anonymous";i.onload=()=>{try{const c=document.createElement("canvas");c.width=c.height=16;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(i,0,0,16,16);const d=x.getImageData(0,0,16,16).data;
let R=0,G=0,B=0,W=0,r2=0,g2=0,b2=0;for(let k=0;k<d.length;k+=4){const[h,s,l]=rgb2hsl(d[k],d[k+1],d[k+2]),w=.05+s*(1-Math.abs(2*l-1))**1.4;R+=d[k]*w;G+=d[k+1]*w;B+=d[k+2]*w;W+=w;r2+=d[k];g2+=d[k+1];b2+=d[k+2]}
const o=[R/W,G/W,B/W];tintCache.set(url,o);res(o)}catch(e){tintCache.set(url,null);res(null)}};i.onerror=()=>res(null);i.src=url});}
function tintCss(rgb,seed){let h,s;if(rgb){const t=rgb2hsl(...rgb);h=t[0];s=Math.min(.75,Math.max(.28,t[1]))}else{h=hash(seed)%360;s=.4}
return{c1:hsl(h,s,.27),c2:hsl(h,Math.min(.5,s*.7),.11),hl:hsl(h,Math.max(.7,Math.min(1,s+.25)),.64)}}
let tintTok=0;
async function applyTint(t){const my=++tintTok;let rgb=null;try{rgb=await tintFrom(A(t,200))}catch(e){}if(my!==tintTok)return;const c=tintCss(rgb,t.id),s=document.documentElement.style;s.setProperty("--c1",c.c1);s.setProperty("--c2",c.c2);s.setProperty("--hl",c.hl)}

/* ===================== penyimpanan data ===================== */
const CACHE=load("cache",{}),TTL={chart:6*36e5,tt:4*864e5,art:4*864e5,pic:30*864e5,free:12*36e5};
const cget=(k,ttl)=>{const c=CACHE[k];return c&&Date.now()-c.t<ttl?c.v:null},cold=k=>CACHE[k]?.v;
let cT;const cset=(k,v)=>{CACHE[k]={t:Date.now(),v};clearTimeout(cT);cT=setTimeout(()=>{try{localStorage.setItem("cache",JSON.stringify(CACHE))}catch(e){for(const k of Object.keys(CACHE).filter(x=>x[0]==="a").slice(0,10))delete CACHE[k]}},700)};

/* model lagu yang disimpan ringkas */
const slim=t=>({id:t.id,src:t.src,aid:t.aid,title:t.title,artist:t.artist,album:t.album,a:t.a,aa:t.aa,url:t.src==="audius"||t.lib?undefined:t.url,link:t.link,lib:t.lib,mid:t.mid,th:t.lib?t.th:undefined,img:t.lib?t.img:undefined,dur:t.dur});

/* ===================== sumber: Apple (iTunes) ===================== */
function jsonp(u){return new Promise((ok,no)=>{const cb="cb"+Math.random().toString(36).slice(2),sc=document.createElement("script");let to;const done=()=>{clearTimeout(to);delete window[cb];sc.remove()};
to=setTimeout(()=>{done();no(Error("waktu habis"))},9000);window[cb]=d=>{done();ok(d)};sc.onerror=()=>{done();no(Error("gagal memuat"))};sc.src=u+"&callback="+cb;document.head.appendChild(sc)})}
async function itj(u){let r;try{r=await fetchT(u)}catch(e){return jsonp(u)}if(!r.ok)throw Error("HTTP "+r.status);return r.json()}
/* Apple membatasi sekitar 20 permintaan per menit: semua permintaan antre dengan jeda */
const GAP=window.__GAP??850;let itq=[],itBusy=false,itLast=0;
function itGet(url,prio){return new Promise((ok,no)=>{const j={url,ok,no};prio?itq.unshift(j):itq.push(j);itPump()})}
async function itPump(){if(itBusy)return;itBusy=true;while(itq.length){const j=itq.shift(),g=itLast+GAP-Date.now();if(g>0)await wait(g);itLast=Date.now();
try{j.ok(await itj(j.url))}catch(e){if(!j.r){j.r=1;await wait(4000);itq.unshift(j)}else j.no(e)}}itBusy=false}
const mapI=r=>{if(!r||!r.previewUrl||!r.trackId||r.kind&&r.kind!=="song")return null;
return{id:"I:"+r.trackId,src:"itunes",title:r.trackName,artist:r.artistName,album:r.collectionName||"",a:String(r.artworkUrl100||""),url:String(r.previewUrl).replace(/^http:/,"https:"),link:/^https:/.test(r.trackViewUrl||"")?r.trackViewUrl:"",dur:r.trackTimeMillis||0}};
const itSearch=async(term,limit,prio)=>((await itGet("https://itunes.apple.com/search?"+new URLSearchParams({term,country:"ID",media:"music",entity:"song",limit}),prio)).results||[]).map(mapI).filter(Boolean);
async function chartIds(){let ids=[];
try{const j=await(await fetchT("https://rss.applemarketingtools.com/api/v2/id/music/most-played/50/songs.json")).json();ids=(j.feed.results||[]).map(r=>String(r.id))}catch(e){}
if(!ids.length)try{const j=await(await fetchT("https://itunes.apple.com/id/rss/topsongs/limit=50/json")).json();ids=(j.feed.entry||[]).map(e=>e.id.attributes["im:id"])}catch(e){}
return ids}
async function loadChart(){if(cget("chart",TTL.chart))return;const ids=await chartIds();if(!ids.length)throw Error("tangga lagu Indonesia tidak tersedia");
const rs=(await itGet("https://itunes.apple.com/lookup?"+new URLSearchParams({id:ids.join(","),country:"ID"}),true)).results||[];
const by=new Map(rs.map(mapI).filter(Boolean).map(t=>[t.id.slice(2),t]));const list=ids.map(i=>by.get(i)).filter(Boolean);if(list.length){cset("chart",list);rebuildSoon()}}
const sameArtist=(got,want)=>{const g=" "+norm(got)+" ",w=norm(want);return g.includes(" "+w+" ")||g.includes(" "+w.split(" ")[0]+" ")&&w.split(" ")[0].length>3};
async function loadArtist(name){if(cget("a:"+name,TTL.art))return;const seen=new Set(),l=[];
for(const t of await itSearch(name,30)){if(!sameArtist(t.artist,name))continue;const k=norm(t.title);if(seen.has(k))continue;seen.add(k);l.push(t);if(l.length>=8)break}
if(l.length){cset("a:"+name,l);rebuildSoon()}}
/* lagu yang lagi viral di TikTok (daftar kurasi, dicari satu per satu di Apple) */
const TIKTOK=[["Tak Ingin Usai","Keisya Levronka"],["Sial","Mahalini"],["Satu Bulan","Bernadya"],["Hati-Hati di Jalan","Tulus"],["Nina","Feast"],["Rungkad","Happy Asmara"],["Komang","Raim Laode"],["Garam dan Madu","Tenxi"],["Tanpa Batas Waktu","Ade Govinda"],["Ojo Dibandingke","Farel Prayoga"],["Mangu","Fourtwnty"],["Bertaut","Nadin Amizah"],["Cincin","Hindia"],["Lathi","Weird Genius"],["Sampai Jadi Debu","Banda Neira"],["Rehat","Kunto Aji"],["Akad","Payung Teduh"],["Dia","Anji"],["Lagi Syantik","Siti Badriah"],["Pamer Bojo","Didi Kempot"]];
let TT=cold("tt")||[];const ttDone=new Set(cold("ttq")||[]);
async function loadTT([title,artist]){const k=title+"|"+artist;if(ttDone.has(k))return;const rs=await itSearch(title+" "+artist,8);ttDone.add(k);
const nt=norm(title),hit=rs.find(t=>sameArtist(t.artist,artist)&&(norm(t.title).includes(nt)||nt.includes(norm(t.title))));
if(hit&&!TT.some(x=>x.id===hit.id))TT.push(hit);cset("tt",TT);cset("ttq",[...ttDone]);rebuildSoon()}
/* foto artis HD dari Deezer (JSONP, tidak perlu akun) */
async function loadPhoto(name){if(CACHE["p:"+name]&&Date.now()-CACHE["p:"+name].t<TTL.pic)return;let u="";
try{const j=await jsonp("https://api.deezer.com/search/artist?"+new URLSearchParams({q:name,limit:1,output:"jsonp"}));const a=(j.data||[])[0];if(a&&sameArtist(a.name,name))u=a.picture_xl||a.picture_big||""}catch(e){return}
cset("p:"+name,u);rebuildSoon()}
const photo=n=>cold("p:"+n)||"";

/* ===================== sumber: Audius (lagu penuh, gratis) ===================== */
const APP="Nerofy",HOSTS=["https://api.audius.co","https://discoveryprovider.audius.co","https://discoveryprovider2.audius.co","https://discoveryprovider3.audius.co"];
let AH=load("ah","");
async function moreHosts(){try{const j=await(await fetchT("https://api.audius.co",6000)).json();return(j.data||[]).filter(h=>/^https:\/\//.test(h))}catch(e){return[]}}
async function aud(path,params){const qs=new URLSearchParams({...params,app_name:APP});let err;
const attempt=async hs=>{for(const h of hs){try{const r=await fetchT(h+path+"?"+qs,8000);if(!r.ok)throw Error("HTTP "+r.status);const j=await r.json();if(!Array.isArray(j.data))throw Error("respons tidak dikenal");if(h!==AH){AH=h;save("ah",h)}return j.data}catch(e){err=e}}return null};
let d=await attempt([...new Set([AH,...HOSTS].filter(Boolean))]);if(d)return d;d=await attempt((await moreHosts()).slice(0,4));if(d)return d;throw err||Error("tidak bisa terhubung ke Audius")}
const mapA=r=>{if(!r||r.is_streamable===false||r.is_delete||!r.id)return null;const a=r.artwork||{};
return{id:"A:"+r.id,src:"audius",aid:r.id,title:r.title||"Tanpa judul",artist:r.user?.name||"Artis",aa:[a["150x150"]||"",a["480x480"]||"",a["1000x1000"]||""],link:r.permalink?"https://audius.co"+r.permalink:"",dur:(r.duration||0)*1000}};
const streamUrl=t=>t.src==="audius"?`${AH||HOSTS[0]}/v1/tracks/${t.aid}/stream?app_name=${APP}`:t.url;
const FREE=[["au:trend","Trending di Audius",{}],["au:lofi","Lo-Fi untuk santai",{genre:"Lo-Fi"}],["au:id","Musisi Indonesia",{q:"indonesia"}]];
async function loadFree([k,,p]){if(cget(k,TTL.free))return;const d=p.q?await aud("/v1/tracks/search",{query:p.q,limit:20}):await aud("/v1/tracks/trending",{time:"week",limit:20,...p});const l=d.map(mapA).filter(Boolean).map(slim);if(l.length){cset(k,l);rebuildSoon()}}
/* sumber tambahan: Jamendo (opsional, perlu Client ID) */
async function jam(extra){const id=(load("cid","")||"").trim();if(!id)return[];
const p=new URLSearchParams({client_id:id,format:"json",limit:"30",include:"lyrics",audioformat:load("fmt","mp32"),imagesize:"500",...extra});
const j=await(await fetchT("https://api.jamendo.com/v3.0/tracks/?"+p)).json();if(j.headers.status!=="success")throw Error(j.headers.error_message);
return j.results.filter(r=>r.audio).map(r=>({id:"J:"+r.id,src:"jamendo",title:r.name,artist:r.artist_name,album:r.album_name||"",aa:[r.image||"",r.image||"",r.image||""],url:String(r.audio).replace(/^http:/,"https:"),lyrics:r.lyrics||"",link:/^https:/.test(r.shareurl||"")?r.shareurl:"",dur:(r.duration||0)*1000}))}

/* ===================== lirik (LRCLIB) ===================== */
const LYC=load("lyc",{});
const cleanTitle=s=>String(s).replace(/\s*[\(\[][^\)\]]*[\)\]]/g,"").replace(/\s+-\s+(from|remix|live|remaster|single|version).*$/i,"").trim();
async function getLy(t){if(LYC[t.id])return LYC[t.id];
const q=async p=>{const r=await fetchT("https://lrclib.net/api/search?"+new URLSearchParams(p),8000);if(!r.ok)throw Error("HTTP "+r.status);return r.json()};
let rs=[];try{rs=await q({track_name:cleanTitle(t.title),artist_name:t.artist.split(/,| feat| ft\.| & /i)[0]})}catch(e){return null}
if(!rs.length)try{rs=await q({q:cleanTitle(t.title)+" "+t.artist.split(/,| feat| & /i)[0]})}catch(e){return null}
const r=rs.find(x=>x.syncedLyrics)||rs.find(x=>x.plainLyrics);const out=r?{s:r.syncedLyrics||"",p:r.plainLyrics||""}:{s:"",p:""};
LYC[t.id]=out;const ks=Object.keys(LYC);if(ks.length>60)delete LYC[ks[0]];save("lyc",LYC);return out}
function parseLrc(s){const out=[];for(const line of String(s||"").split(/\r?\n/)){const m=[...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];if(!m.length)continue;const text=line.replace(/\[[^\]]*\]/g,"").trim();for(const x of m)out.push([+x[1]*60+ +x[2],text||"♪"])}return out.sort((a,b)=>a[0]-b[0])}
/* ===================== status pengguna ===================== */
const okT=t=>t&&(t.src||t.url||t.lib);
let favs=load("favs",[]).filter(okT),lists=load("lists",{}),saved=load("saved",[]),follow=load("follow",[]),recent=load("recent",[]);
for(const k of Object.keys(lists))lists[k]=lists[k].filter(okT);
const store=new Map();let pgN=0;
const isFav=t=>t&&favs.some(f=>f.id===t.id);
function toggleFav(t){favs=isFav(t)?favs.filter(f=>f.id!==t.id):[slim(t),...favs];save("favs",favs);syncHearts();if(cur==="lib")renderLib()}

/* ===================== kurasi: artis, playlist, suasana ===================== */
const G={pop:["Tulus","Raisa","Afgan","Mahalini","Lyodra","Isyana Sarasvati","Tiara Andini","Rizky Febian","Yura Yunita"],
band:["Dewa 19","Sheila On 7","Slank","Padi","Peterpan","Ungu","NOAH","Nidji","Letto"],
indie:["Hindia","Fourtwnty","Pamungkas","Fiersa Besari","Nadin Amizah","Juicy Luicy","Feast","Kunto Aji","Bernadya","Payung Teduh"],
dang:["Denny Caknan","Happy Asmara","NDX AKA","Guyon Waton","Via Vallen","Nella Kharisma","Lesti","Rhoma Irama"],
santai:["Maliq & D'Essentials","Glenn Fredly","Kahitna","Hanin Dhiya","Banda Neira"]};
const ARTIST_ORDER=(()=>{const ks=Object.keys(G),o=[];for(let i=0;i<10;i++)for(const k of ks)if(G[k][i]&&!o.includes(G[k][i]))o.push(G[k][i]);return o})();
const DBart=n=>cold("a:"+n)||[];
const mix=(names,per=4)=>{const L=names.map(DBart),out=[],seen=new Set();for(let k=0;k<per;k++)for(const l of L)if(l[k]&&!seen.has(l[k].id)){seen.add(l[k].id);out.push(l[k])}return out};
const PLS=[
{id:"top",name:"Top 50 Indonesia",desc:"Tangga lagu terpopuler di Indonesia minggu ini",get:()=>cold("chart")||[],rank:true},
{id:"tt",name:"Viral TikTok Indonesia",desc:"Lagu-lagu yang lagi ramai di TikTok",get:()=>TT},
{id:"pop",name:"Pop Indonesia",desc:"Tulus, Raisa, Afgan, Mahalini, dan lainnya",get:()=>mix(G.pop)},
{id:"band",name:"Era Band Indonesia",desc:"Dewa 19, Sheila On 7, Slank, Padi, dan band legendaris",get:()=>mix(G.band)},
{id:"indie",name:"Indie dan Galau",desc:"Hindia, Fourtwnty, Nadin Amizah, dan teman-teman galau",get:()=>mix(G.indie)},
{id:"dang",name:"Dangdut dan Koplo",desc:"Denny Caknan, Happy Asmara, NDX AKA, dan koplo terbaru",get:()=>mix(G.dang)},
{id:"santai",name:"Santai Sore",desc:"Musik pelan untuk menemani sore dan kopi",get:()=>mix(G.santai)}];
const plById=id=>PLS.find(p=>p.id===id);
const MOODS=[["Galau","indie","#5b6cff"],["Santai","santai","#16a37f"],["Semangat","band","#f2a93b"],["Pesta","dang","#e8557a"],["Romantis","pop","#d94b3d"],["Viral","tt","#2aa5b8"]];

/* ===================== lapisan (halaman, pemutar, menu) + tombol kembali ===================== */
const STACK=[];let AFTER=null;
function pushL(el,persist){STACK.push({el,persist});history.pushState({n:STACK.length},"")}
function layer(html,cls){const el=document.createElement("div");el.className="ov "+cls;el.innerHTML=html;document.body.appendChild(el);void el.offsetWidth;el.classList.add("on");pushL(el);return el}
function sheet(html){const el=document.createElement("div");el.className="bd";el.innerHTML=`<div class="sb">${html}</div>`;document.body.appendChild(el);void el.offsetWidth;el.classList.add("on");pushL(el);return el}
function goBack(fn){if(fn)AFTER=fn;if(STACK.length)history.back();else if(fn){AFTER=null;fn()}}
function popTo(depth){while(STACK.length>depth){const l=STACK.pop();l.el.classList.remove("on");if(l.el.onclose)l.el.onclose();if(l.persist)setTimeout(()=>{if(!STACK.some(x=>x.el===l.el))l.el.hidden=true},230);else setTimeout(()=>l.el.remove(),240)}}
addEventListener("popstate",()=>{popTo((history.state&&history.state.n)||0);if(AFTER){const f=AFTER;AFTER=null;setTimeout(f,10)}});
function goBackAll(fn){if(!STACK.length){fn();return}AFTER=fn;history.go(-STACK.length)}
let snT;function snack(m){const s=$("snack");s.textContent=m;s.hidden=false;clearTimeout(snT);snT=setTimeout(()=>s.hidden=true,2800)}

/* ===================== komponen ===================== */
const eqbars='<span class="eqb"><i></i><i></i><i></i></span>';
function row(t,i,key,o={}){return`<div class="tr${o.rank?" rk":""}${t.id===nowId?" now":""}">${o.rank?`<span class="n${i<3?" top":""}">${i+1}</span>`:""}<button class="go" data-play="${key}" data-i="${i}" data-id="${esc(t.id)}">${tim(t,200)}<span class="tx"><b class="t1">${esc(t.title)}</b><small class="t1">${esc(t.artist)}</small></span>${eqbars}</button><button class="mb" data-more="${key}" data-i="${i}" aria-label="Opsi lagu">${ic("more")}</button></div>`}
const rows=(list,key,o)=>{store.set(key,list);return list.map((t,i)=>row(t,i,key,o)).join("")};
const quick=(t,i,key)=>`<div class="qr"><button class="go" data-play="${key}" data-i="${i}" data-id="${esc(t.id)}">${tim(t,200)}<span class="tx"><b class="t1">${esc(t.title)}</b><small class="t1">${esc(t.artist)}</small></span>${eqbars}</button><button class="mb" data-more="${key}" data-i="${i}" aria-label="Opsi lagu">${ic("more")}</button></div>`;
const cards=(list,key)=>{store.set(key,list);return list.map((t,i)=>`<button class="cd" data-play="${key}" data-i="${i}" data-id="${esc(t.id)}">${tim(t,400)}<div class="tx"><b class="t1">${esc(t.title)}</b><small class="t1">${esc(t.artist)}</small></div></button>`).join("")};
function mosaic(tracks,cls=""){const u=[],seen=new Set();for(const t of tracks){const a=A(t,200);if(!seen.has(a)){seen.add(a);u.push(t)}if(u.length===4)break}
if(u.length<4)return`<div class="mos one ${cls}">${u[0]?tim(u[0],400):""}</div>`;return`<div class="mos ${cls}">${u.map(t=>tim(t,200)).join("")}</div>`}
const plCard=p=>`<button class="cd" data-pl="${p.id}">${mosaic(p.get())}<div class="tx"><b class="t1">${esc(p.name)}</b><small class="t2">${esc(p.desc)}</small></div></button>`;
const artCard=n=>{const u=photo(n),t=DBart(n)[0];return`<button class="ar" data-artist="${esc(n)}">${u?im(pic(u,250),n):t?tim(t,400):im(cover(n),n)}<b class="t1">${esc(n)}</b></button>`};
const heroH=(t,i)=>`<button class="hc" data-play="hero" data-i="${i}" data-id="${esc(t.id)}">${tim(t,800)}<span class="hn">${String(i+1).padStart(2,"0")}</span><div class="hi"><div class="eb">Top hits Indonesia</div><b class="t2">${esc(t.title)}</b><span class="t1">${esc(t.artist)}</span></div><span class="hp">${ic("play")}</span></button>`;
const secHead=(eb,title,all)=>`<div class="sh"><div><div class="eb">${esc(eb)}</div><h2>${esc(title)}</h2></div>${all?`<button class="lk" ${all}>Semua</button>`:""}</div>`;

/* ===================== beranda ===================== */
const HOME=["s-hero","s-recent","s-tt","s-pl","s-top","s-art","s-mood","s-free"];
const SIG={};const sg=l=>l.map(t=>t.id).join(",");
function setSec(id,html,sig){const el=$(id);if(!el||SIG[id]===sig)return;SIG[id]=sig;el.innerHTML=html}
const HC=[["all","Semua"],["tt","Viral"],["top","Top hits"],["pl","Playlist"],["art","Artis"],["mood","Suasana"],["free","Gratis"]];
const HCS={tt:["s-tt"],top:["s-hero","s-top"],pl:["s-pl"],art:["s-art"],mood:["s-mood"],free:["s-free"]};let hc="all";
function applyChip(){$("hchips").innerHTML=HC.map(([k,n])=>`<button class="chip${k===hc?" on":""}" data-chip="${k}">${n}</button>`).join("");for(const id of HOME)$(id).hidden=hc!=="all"&&!(HCS[hc]||[]).includes(id)}
const greet=()=>{const h=new Date().getHours();return h<11?"Selamat pagi":h<15?"Selamat siang":h<18?"Selamat sore":"Selamat malam"};
let rbT,bootFail="";
function rebuildSoon(){clearTimeout(rbT);rbT=setTimeout(renderHome,250)}
function initHome(){$("hello").innerHTML=`<span>${greet()}</span>Lagi ramai di Indonesia`;
$("home").innerHTML=HOME.map(id=>`<div id="${id}" class="sec"></div>`).join("");
$("s-hero").innerHTML=`<div class="hero"><div class="sk h"></div><div class="sk h"></div></div>`;
$("s-pl").innerHTML=secHead("Pilihan Nerofy","Playlist populer di Indonesia")+`<div class="row-s"><div class="sk c"></div><div class="sk c"></div><div class="sk c"></div></div>`;
setSec("s-mood",secHead("Cari yang pas","Suasana")+`<div class="md">${MOODS.map(([n,id,c])=>`<button class="mdb" style="--k:${c}" data-pl="${id}">${n}</button>`).join("")}</div>`,"mood");
applyChip();renderHome()}
function renderHome(){const chart=cold("chart")||[];
if(chart.length){const hs=chart.slice(0,6);store.set("hero",hs);setSec("s-hero",`<div class="hero">${hs.map(heroH).join("")}</div>`,sg(hs))}
else if(bootFail&&!TT.length)setSec("s-hero",`<p class="note">${esc(bootFail)}<button data-retry>Coba lagi</button></p>`,"fail"+bootFail);
const rec=load("hist",[]).filter(okT).slice(0,12);setSec("s-recent",rec.length?secHead("Lanjutkan","Terakhir diputar")+`<div class="row-s">${cards(rec,"recent")}</div>`:"",sg(rec));
if(TT.length>=4){const q=TT.slice(0,24);store.set("tt",q);setSec("s-tt",secHead("Lagi ramai","Viral di TikTok",'data-pl="tt"')+`<div class="qp">${q.map((t,i)=>quick(t,i,"tt")).join("")}</div>`,sg(q))}
const pls=PLS.filter(p=>p.get().length>=4);if(pls.length)setSec("s-pl",secHead("Pilihan Nerofy","Playlist populer di Indonesia")+`<div class="row-s">${pls.map(plCard).join("")}</div>`,pls.map(p=>p.id+p.get().length).join());
if(chart.length){const t10=chart.slice(0,10);setSec("s-top",secHead("Minggu ini","Tangga lagu Indonesia",'data-pl="top"')+rows(t10,"top10",{rank:1})+`<div style="padding:12px 16px"><button class="pb o" data-pl="top">Lihat semua ${chart.length} lagu</button></div>`,sg(t10))}
const ars=ARTIST_ORDER.filter(n=>DBart(n).length).slice(0,16);if(ars.length>=4)setSec("s-art",secHead("Kenali lebih dekat","Artis populer")+`<div class="row-s">${ars.map(artCard).join("")}</div>`,ars.map(n=>n+(photo(n)?1:0)).join());
const fr=FREE.map(([k,t])=>[t,cold(k)||[],k]).filter(x=>x[1].length);if(fr.length)setSec("s-free",secHead("Audius","Gratis, diputar penuh")+fr.map(([t,l,k])=>`<p style="padding:6px 16px 10px;font-weight:600">${esc(t)}</p><div class="row-s" style="margin-bottom:12px">${cards(l,k)}</div>`).join(""),fr.map(x=>x[2]+x[1].length).join());
markNow()}

/* ===================== halaman daftar lagu (playlist, artis, disukai) ===================== */
function openList(sp){const key="pg"+(++pgN);const el=layer("","pg");el.__sp=sp;el.__key=key;
const iso=sp.kind==="artist";
el.innerHTML=`<button class="bk" data-back aria-label="Kembali">${ic("back")}</button><div class="pgh"><div class="pcover"></div><h1>${esc(sp.title)}</h1><p class="meta mut"></p></div><div class="acts"></div><div class="plist"></div><div style="height:170px"></div>`;
el.fill=tracks=>{sp.tracks=tracks;store.set(key,tracks);Q(".pcover",el).outerHTML=(sp.cover?sp.cover(tracks):mosaic(tracks,"cv pcover"));
Q(".meta",el).textContent=(sp.sub?sp.sub(tracks):"")||plural(tracks.length,"lagu");
const own=sp.kind==="user",fvd=sp.kind==="artist"?follow.includes(sp.id):sp.kind==="pl"?saved.includes(sp.id):false;
Q(".acts",el).innerHTML=`<button class="pbig" data-pplay aria-label="Putar">${ic("play")}</button><button class="pb o" data-pshuf>${ic("shuffle","sm")}Acak</button><span class="grow" style="flex:1"></span>${sp.kind==="artist"||sp.kind==="pl"?`<button class="circ${fvd?" on":""}" data-psave aria-label="${sp.kind==="artist"?"Ikuti":"Simpan"}">${ic(fvd?"heartf":"heart")}</button>`:""}${own||sp.kind==="pl"||sp.kind==="liked"?`<button class="circ" data-pmore aria-label="Opsi">${ic("more")}</button>`:""}`;
Q(".plist",el).innerHTML=tracks.length?rows(tracks,key,{rank:sp.rank}):`<p class="empty"><b>${sp.empty||"Belum ada lagu"}</b>${sp.emptyHint||""}</p>`;
if(tracks[0])tintFrom(A(tracks[0],200)).then(rgb=>{const c=tintCss(rgb,sp.title);el.style.setProperty("--c1",c.c1)});markNow()};
if(sp.tracks)el.fill(sp.tracks);else{el.fill([]);Q(".plist",el).innerHTML=Array(7).fill('<div class="tr"><div class="sk" style="width:48px;height:48px"></div><div class="sk" style="flex:1;height:34px"></div></div>').join("");
(sp.load?sp.load():Promise.resolve([])).then(l=>{if(el.isConnected)el.fill(l)}).catch(()=>{if(el.isConnected){el.fill([]);Q(".plist",el).innerHTML=`<p class="empty"><b>Tidak bisa memuat</b>Cek koneksi internet lalu coba lagi.</p>`}})}
return el}
function openPl(id){const p=plById(id);if(p){const tr=p.get();if(tr.length||true)openList({kind:"pl",id,title:p.name,rank:p.rank,tracks:tr,sub:t=>plural(t.length,"lagu")+" · "+p.desc})}}
function openArtist(name){const have=DBart(name);const ph=photo(name);
openList({kind:"artist",id:name,title:name,tracks:have.length?have:null,cover:tr=>{const u=ph?pic(ph,500):tr[0]?A(tr[0],800):cover(name);return`<img class="cv round pcover" alt="" src="${esc(u)}" data-fb="${esc(name)}">`},sub:tr=>"Artis · "+plural(tr.length,"lagu"),
load:async()=>{const l=await itSearch(name,30,true);const seen=new Set(),o=[];for(const t of l){if(!sameArtist(t.artist,name))continue;const k=norm(t.title);if(seen.has(k))continue;seen.add(k);o.push(t)}if(o.length)cset("a:"+name,o.slice(0,8));return o.slice(0,20)}});if(!ph)loadPhoto(name)}
function openLiked(){openList({kind:"liked",id:"liked",title:"Lagu disukai",tracks:favs,cover:()=>`<div class="likedc cv pcover" style="width:min(62vw,250px);margin:0 auto;border-radius:8px">${ic("heartf")}</div>`,sub:t=>plural(t.length,"lagu"),empty:"Belum ada lagu disukai",emptyHint:"Ketuk ikon hati di pemutar untuk menyimpan lagu favoritmu di sini."})}
function openUser(name){openList({kind:"user",id:name,title:name,tracks:lists[name]||[],sub:t=>"Playlist · "+plural(t.length,"lagu"),empty:"Playlist masih kosong",emptyHint:"Tambahkan lagu lewat tombol ••• di lagu mana pun."})}
function openFree(title,genre){openList({kind:"gen",id:title,title,load:async()=>(await aud("/v1/tracks/trending",{time:"week",limit:40,genre})).map(mapA).filter(Boolean),sub:t=>"Lagu penuh gratis · "+plural(t.length,"lagu")})}

/* ===================== menu lagu ===================== */
const act=(a,icn,label,cls="")=>`<button class="ac ${cls}" data-act="${a}">${ic(icn)}<span>${esc(label)}</span></button>`;
function trackMenu(t,key,idx,ctx){const own=ctx&&ctx.kind==="user"?ctx.id:null;
const el=sheet(`<div class="sbh">${tim(t,200)}<div class="tx"><b class="t1">${esc(t.title)}</b><small class="t1">${esc(t.artist)}</small></div></div>
${act("next","queue","Putar berikutnya")}${act("queue","plus","Tambahkan ke antrean")}${act("addpl","plus","Tambahkan ke playlist")}${act(isFav(t)?"unlike":"like",isFav(t)?"heartf":"heart",isFav(t)?"Hapus dari disukai":"Sukai")}${t.lib?"":act("artist","user","Lihat artis")}${t.link?act("link","ext","Buka di sumber"):""}${own?act("rm","trash","Keluarkan dari playlist ini","dg"):""}`);
el.__t=t;el.__own=own;el.__key=key;el.__i=idx}
function addToPlaylistSheet(t){const names=Object.keys(lists);
const el=sheet(`<div class="sbt">Tambahkan ke playlist</div>${names.map(n=>`<button class="ac" data-addto="${esc(n)}">${ic("lib")}<span class="t1">${esc(n)}</span></button>`).join("")}${act("newpl","plus","Playlist baru")}`);el.__t=t}
function newPlaylistSheet(t){const el=sheet(`<div class="sbt">Playlist baru</div><label class="inp"><input id="npn" placeholder="Nama playlist" maxlength="40" autocomplete="off"></label><button class="sbtn" data-create>Buat</button>`);el.__t=t;setTimeout(()=>Q("#npn")?.focus(),260)}
function createPl(name,t){name=name.trim();if(!name)return;if(Object.hasOwn(lists,name)){snack("Nama playlist sudah ada");return}lists[name]=t?[slim(t)]:[];save("lists",lists);snack(t?"Ditambahkan ke "+name:"Playlist dibuat");if(cur==="lib")renderLib()}
function addTo(name,t){const l=lists[name]=lists[name]||[];if(l.some(x=>x.id===t.id)){snack("Sudah ada di "+name);return}l.push(slim(t));save("lists",lists);snack("Ditambahkan ke "+name);if(cur==="lib")renderLib()}
function exportList(n,type){const l=(n==="Lagu disukai"?favs:lists[n]||[]).filter(okT);if(!l.length){snack("Playlist masih kosong");return}
const line=t=>t.link||(t.lib?t.artist+" - "+t.title:t.url)||t.artist+" - "+t.title;const q=v=>'"'+String(v).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"';
const text=type==="m3u"?"#EXTM3U\n"+l.map(t=>`#EXTINF:-1,${t.artist} - ${t.title}\n${line(t)}`).join("\n"):"Judul,Artis,Tautan\n"+l.map(t=>[t.title,t.artist,line(t)].map(q).join(",")).join("\n");
const file=n.replace(/[^\w ]+/g,"")+"."+type;if(window.Android&&Android.save)Android.save(file,text);else{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text]));a.download=file;a.click()}}
/* ===================== navigasi tab ===================== */
let cur="home";
const TABS=[["home","Beranda","home"],["search","Cari","search"],["lib","Pustaka","lib"],["set","Atur","set"]];
function tab(k){if(STACK.length){goBackAll(()=>tab(k));return}if(k===cur&&!$("v-"+k).hidden){$("main").scrollTo({top:0,behavior:"smooth"});return}
cur=k;$("nav").innerHTML=TABS.map(([i,n,c])=>`<button class="nv${i===k?" on":""}" data-tab="${i}" aria-current="${i===k}">${ic(c)}${n}</button>`).join("");
for(const[i]of TABS)$("v-"+i).hidden=i!==k;$("main").scrollTop=0;if(k==="lib")renderLib();if(k==="set")renderSet();if(k==="search"&&!$("q").value)renderSearchHome()}

/* ===================== cari ===================== */
const TILES=[["Top 50 Indonesia","pl:top","#d6336c"],["Viral TikTok","pl:tt","#1c9eb0"],["Pop Indonesia","pl:pop","#c2410c"],["Era Band","pl:band","#b7791f"],["Indie dan Galau","pl:indie","#4c5bd4"],["Dangdut dan Koplo","pl:dang","#0f8a6a"],["Santai Sore","pl:santai","#7c3fc4"],["Lo-Fi","au:Lo-Fi","#2c6e8f"],["Elektronik","au:Electronic","#6d28d9"],["Hip-hop","au:Hip-Hop/Rap","#9a5b13"],["Rock","au:Rock","#9f1d1d"],["Jazz","au:Jazz","#15705d"]];
const HOT=["tiktok viral","galau","dangdut koplo","tulus","hindia","sheila on 7","denny caknan","lo-fi"];
let SQ="",sTok=0,SR=null,sflt="all";
function renderSearchHome(){const rc=recent.slice(0,8);
$("sres").innerHTML=(rc.length?`<div class="sh" style="padding-bottom:8px"><div><div class="eb">Riwayat</div><h2>Pencarian terakhir</h2></div><button class="lk" data-rclear>Hapus</button></div><div class="chips">${rc.map(r=>`<button class="chip" data-sq="${esc(r)}">${esc(r)}</button>`).join("")}</div>`:"")+
`<div class="sh" style="padding-bottom:8px"><div><div class="eb">Lagi dicari</div><h2>Coba ini</h2></div></div><div class="chips">${HOT.map(r=>`<button class="chip" data-sq="${esc(r)}">${esc(r)}</button>`).join("")}</div>
<div class="sh" style="padding-bottom:12px"><div><div class="eb">Jelajahi</div><h2>Semua kategori</h2></div></div><div class="tiles">${TILES.map(([n,k,c])=>{const p=k.startsWith("pl:")?plById(k.slice(3)):null,t=p&&p.get()[0];return`<button class="tile" style="--k:${c}" data-tile="${esc(k)}" data-tn="${esc(n)}">${esc(n)}${t?tim(t,200):""}</button>`}).join("")}</div>`}
function resultsRender(){if(!SR)return;const{q,songs,free,bad}=SR;
if(bad){$("sres").innerHTML=`<p class="empty"><b>Tidak bisa mencari</b>Cek koneksi internet lalu coba lagi.<br><br><button class="pb" data-sq="${esc(q)}">Coba lagi</button></p>`;return}
if(!songs.length&&!free.length){$("sres").innerHTML=`<p class="empty"><b>Tidak ada hasil untuk “${esc(q)}”</b>Periksa ejaan atau coba kata kunci lain.</p>`;return}
const seen=new Set(),arts=[];for(const t of songs){const k=norm(t.artist);if(!seen.has(k)){seen.add(k);arts.push(t)}if(arts.length>=10)break}
let h=`<div class="chips">${[["all","Semua"],["songs","Lagu"],["artists","Artis"]].map(([k,n])=>`<button class="chip${sflt===k?" on":""}" data-sflt="${k}">${n}</button>`).join("")}</div>`;
const top=songs[0]||free[0];
if(sflt==="all"&&top){store.set("sr1",[top]);h+=`<button class="top1" data-play="sr1" data-i="0" style="text-align:left;width:calc(100% - 32px)">${tim(top,400)}<div style="min-width:0"><div class="eb">Hasil teratas</div><b class="t2">${esc(top.title)}</b><span class="mut t1" style="display:block;margin-top:2px">${esc(top.artist)}</span><span class="pb">${ic("play","sm")}Putar</span></div></button>`}
if(sflt!=="artists"&&songs.length)h+=`<div class="sh" style="padding-top:18px"><div><h2>Lagu</h2></div></div>`+rows(songs.slice(0,sflt==="songs"?40:8),"sr");
if(sflt!=="songs"&&arts.length)h+=`<div class="sh" style="padding-top:18px"><div><h2>Artis</h2></div></div><div class="row-s">${arts.map(t=>`<button class="ar" data-artist="${esc(t.artist)}">${photo(t.artist)?im(pic(photo(t.artist),250),t.artist):tim(t,400)}<b class="t1">${esc(t.artist)}</b></button>`).join("")}</div>`;
if(sflt!=="artists"&&free.length)h+=`<div class="sh" style="padding-top:22px"><div><div class="eb">Audius dan Jamendo</div><h2>Gratis, diputar penuh</h2></div></div>`+rows(free.slice(0,sflt==="songs"?20:6),"sf");
$("sres").innerHTML=h;markNow()}
async function doSearch(q){q=q.trim();SQ=q;$("qx").hidden=!q;if(q.length<2){sTok++;if(!q)renderSearchHome();return}
const my=++sTok;$("sres").innerHTML=Array(7).fill('<div class="tr"><div class="sk" style="width:48px;height:48px"></div><div class="sk" style="flex:1;height:34px"></div></div>').join("");
const jobs=[itSearch(q,40,true).catch(()=>null),aud("/v1/tracks/search",{query:q,limit:20}).then(d=>d.map(mapA).filter(Boolean)).catch(()=>null)];if(load("cid",""))jobs.push(jam({search:q}).catch(()=>null));
const[songs,au,ja]=await Promise.all(jobs);if(my!==sTok)return;
SR={q,songs:songs||[],free:[...(au||[]),...(ja||[])],bad:songs===null&&au===null};resultsRender()}
function remember(q){q=q.trim();if(q.length<2)return;recent=[q,...recent.filter(x=>x!==q)].slice(0,10);save("recent",recent)}

/* ===================== pustaka ===================== */
let lseg=load("lseg","pl");
const LSEG=[["pl","Playlist"],["liked","Disukai"],["art","Artis"],["dev","Perangkat"]];
function renderLib(){$("lseg").innerHTML=LSEG.map(([k,n])=>`<button class="${k===lseg?"on":""}" data-lseg="${k}">${n}</button>`).join("");const b=$("lbody");
if(lseg==="pl"){const sv=saved.map(plById).filter(Boolean),us=Object.keys(lists);
b.innerHTML=`<div class="grid2"><button class="cd" data-open="liked"><div class="likedc">${ic("heartf")}</div><div class="tx"><b class="t1">Lagu disukai</b><small>${plural(favs.length,"lagu")}</small></div></button>${sv.map(p=>`<button class="cd" data-pl="${p.id}">${mosaic(p.get())}<div class="tx"><b class="t1">${esc(p.name)}</b><small>Playlist · Nerofy</small></div></button>`).join("")}${us.map(n=>`<button class="cd" data-user="${esc(n)}">${mosaic(lists[n].filter(okT).map(x=>x))}<div class="tx"><b class="t1">${esc(n)}</b><small>${plural(lists[n].length,"lagu")}</small></div></button>`).join("")}<button class="cd" data-newpl><div class="newp">${ic("plus")}</div><div class="tx"><b class="t1">Playlist baru</b><small>Buat koleksimu</small></div></button></div>`}
else if(lseg==="liked"){b.innerHTML=favs.length?`<div class="acts"><button class="pbig" data-lplay aria-label="Putar">${ic("play")}</button><button class="pb o" data-lshuf>${ic("shuffle","sm")}Acak</button><span style="flex:1"></span><span class="mut">${plural(favs.length,"lagu")}</span></div>${rows(favs,"liked")}`:`<p class="empty"><b>Belum ada lagu disukai</b>Ketuk ikon hati di pemutar untuk menyimpannya di sini.</p>`}
else if(lseg==="art"){b.innerHTML=follow.length?`<div class="grid3">${follow.map(artCard).join("")}</div>`:`<p class="empty"><b>Belum mengikuti artis</b>Buka halaman artis lalu ketuk ikon hati untuk mengikuti.</p>`}
else renderDevice()}

/* ===================== pengaturan ===================== */
const HZ=[60,230,910,3600,14000];let gains=load("eq",[0,0,0,0,0]);
const PRE={"Normal":[0,0,0,0,0],"Pop":[-1,2,4,2,-1],"Rock":[5,3,-1,3,5],"Jazz":[3,2,-2,2,4],"Classical":[4,2,-1,3,4],"Acoustic":[3,2,1,2,3],"Asli":[0,0,0,0,0],"Bass":[7,4,0,0,1],"Vokal":[-2,0,3,4,1],"Jernih":[0,-1,0,3,5]};
const EQ_TOP=24,EQ_H=140;
function applyEq(){save("eq",gains);if(window.Android&&Android.setEq)Android.setEq(JSON.stringify(gains));eqPaint()}
function eqPaint(){const ss=QA(".eqs");if(!ss.length)return;const ys=gains.map(g=>EQ_TOP+(10-g)/20*EQ_H),y0=EQ_TOP+EQ_H/2;
ss.forEach((s,i)=>{Q(".k",s).style.top=ys[i]+"px";const f=Q(".f",s);f.style.top=Math.min(ys[i],y0)+"px";f.style.height=Math.abs(ys[i]-y0)+"px";Q("u",s).textContent=(gains[i]>0?"+":"")+gains[i]});
const xs=gains.map((_,i)=>300*(i*2+1)/10),p=xs.map((x,i)=>[x,ys[i]]);let d=`M0 ${p[0][1]} L${p[0][0]} ${p[0][1]}`;
for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],e=p[i+2]||c;d+=` C${b[0]+(c[0]-a[0])/6} ${b[1]+(c[1]-a[1])/6} ${c[0]-(e[0]-b[0])/6} ${c[1]-(e[1]-b[1])/6} ${c[0]} ${c[1]}`}
d+=` L300 ${p[4][1]}`;const z=$("eqz");if(z)z.setAttribute("d",d);
const cur=JSON.stringify(gains);QA("#presets .chip").forEach(b=>b.classList.toggle("on",b.dataset.preset==="Custom"?!Object.values(PRE).some(v=>JSON.stringify(v)===cur):JSON.stringify(PRE[b.dataset.preset])===cur))}
function renderSet(){const sl=load("sleep","0");
$("sbody").innerHTML=`<div class="grp"><h3>Equalizer</h3><p class="mut" style="margin-bottom:6px">Berlaku untuk semua lagu, termasuk yang diputar dari internet. Geser untuk mengatur.</p>
<div class="eqw"><svg class="cur" viewBox="0 0 300 196" preserveAspectRatio="none"><line x1="0" x2="300" y1="${EQ_TOP+EQ_H/2}" y2="${EQ_TOP+EQ_H/2}" stroke="rgba(255,255,255,.12)" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/><path id="eqz" d="" fill="none" stroke="var(--hl)" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg><div class="eqc">${HZ.map((f,i)=>`<div class="eqs" data-b="${i}"><u></u><span class="f"></span><span class="k"></span><em>${f>999?f/1000+"k":f}</em></div>`).join("")}</div></div>
<div class="chips" id="presets" style="padding:14px 0 0">${[...Object.keys(PRE),"Custom"].map(n=>`<button class="chip" data-preset="${n}">${n}</button>`).join("")}</div></div>
<div class="grp"><h3>Pemutaran</h3><div class="lst"><div class="li"><div>Timer tidur<small>Musik berhenti otomatis</small></div></div><div class="chips" style="padding:12px 0 0" id="sleep">${[["0","Mati"],["15","15 menit"],["30","30 menit"],["60","1 jam"]].map(([v,n])=>`<button class="chip${sl===v?" on":""}" data-sleep="${v}">${n}</button>`).join("")}</div></div></div>
<div class="grp"><h3>Sumber musik</h3><div class="lst"><div class="li"><div>Audius<small id="tres">Lagu penuh gratis, MP3 320 kbps</small></div><button class="chip" id="tconn">Tes koneksi</button></div>
<div class="li"><div>Client ID Jamendo<small>Opsional, dari developer.jamendo.com</small></div><input class="t" id="cid" placeholder="tempel di sini" value="${esc(load("cid",""))}" aria-label="Client ID Jamendo"></div>
<div class="li"><div>Kualitas Jamendo</div><select id="fmt" aria-label="Kualitas Jamendo"><option value="mp32">HD (MP3 VBR)</option><option value="flac">Lossless (FLAC)</option><option value="mp31">Hemat (96 kbps)</option></select></div></div></div>
<div class="grp"><h3>Data</h3><div class="lst"><div class="li"><div>Segarkan daftar populer<small>Muat ulang tangga lagu dan playlist</small></div><button class="chip" id="rfr">Segarkan</button></div><div class="li"><div>Hapus data tersimpan<small>Cache, lirik, dan riwayat. Playlist tetap aman</small></div><button class="chip" id="clr">Hapus</button></div></div></div>
<div class="grp"><h3>Tentang</h3><div class="lst"><div class="li"><div>Nerofy<small>Versi 0.7</small></div></div></div></div><div style="height:30px"></div>`;
$("fmt").value=load("fmt","mp32");eqPaint()}
/* ===================== lagu di perangkat (MediaStore) ===================== */
const LIB={q:"",items:[],total:0,loading:false,io:null};let LOC=null,LOCT=null;
const hasLib=()=>!!(window.Android&&Android.hasPermission);
const libTrack=id=>{let j;try{j=Android.track(String(id))}catch(e){return null}if(!j)return null;const m=JSON.parse(j);return{id:"M:"+m.id,lib:true,mid:m.id,title:m.title,artist:m.artist,album:m.album,dur:m.dur,th:"art/"+m.id+"?s=256&m="+m.mod,img:"art/"+m.id+"?s=900&m="+m.mod}};
const ensureMeta=t=>{if(t&&t.lib&&!t.title){const m=libTrack(t.mid);if(m)Object.assign(t,m)}return t};
const keyOf=t=>norm(cleanTitle(t.title));
function buildLocalIndex(){if(!hasLib()||!Android.hasPermission())return;const m=new Map(),m2=new Map();let off=0,total=1;
try{while(off<total){const j=JSON.parse(Android.tracks(off,200,""));total=j.total;if(!j.items.length)break;for(const x of j.items){const k=keyOf(x);m.set(k+"|"+norm(x.artist).split(" ")[0],x);if(/tidak diketahui|unknown/i.test(x.artist))m2.set(k,x)}off+=200}}catch(e){}
LOC=m;LOCT=m2}
const localOf=t=>{if(!LOC||!t||t.lib)return null;const k=keyOf(t);return LOC.get(k+"|"+norm(t.artist).split(" ")[0])||LOCT.get(k)||null};
function renderDevice(){const b=$("lbody");
if(!hasLib()){b.innerHTML=`<p class="empty"><b>Khusus aplikasi Android</b>Lagu di perangkat tersedia saat memakai APK Nerofy.</p>`;return}
if(!Android.hasPermission()){b.innerHTML=`<div class="perm"><b>Putar lagu di HP-mu</b><p class="mut" style="margin-top:6px">Izinkan Nerofy membaca file musik agar lagu di perangkat diputar penuh, lengkap dengan equalizer. Lagu populer yang filenya ada di HP-mu otomatis diputar versi lengkapnya.</p><button class="pb" data-grant>Izinkan akses musik</button></div>`;return}
b.innerHTML=`<label class="sf"><span>${ic("search")}</span><input id="lq" placeholder="Cari judul, artis, atau album" autocomplete="off" aria-label="Cari di perangkat"></label><p class="note" id="lcount">Memindai musik...</p><div id="llist"></div><div id="lmore" style="height:2px"></div>`;
LIB.q="";loadDevice(true);if(LIB.io)LIB.io.disconnect();LIB.io=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting))loadDevice(false)},{root:$("main"),rootMargin:"600px"});LIB.io.observe($("lmore"))}
function loadDevice(reset){if(!$("llist")||LIB.loading)return;if(reset){LIB.items=[];LIB.total=0;$("llist").innerHTML=""}else if(LIB.total&&LIB.items.length>=LIB.total)return;
LIB.loading=true;let j;try{j=JSON.parse(Android.tracks(LIB.items.length,60,LIB.q))}catch(e){LIB.loading=false;return}
LIB.total=j.total;const base=LIB.items.length;LIB.items.push(...j.items);
$("llist").insertAdjacentHTML("beforeend",j.items.map((x,i)=>`<div class="tr"><button class="go" data-lplay="${base+i}" data-id="M:${x.id}"><img loading="lazy" decoding="async" alt="" data-fb="M:${x.id}" src="art/${x.id}?s=256&m=${x.mod}"><span class="tx"><b class="t1">${esc(x.title)}</b><small class="t1">${esc(x.artist)}${x.album?" · "+esc(x.album):""}</small></span>${eqbars}</button></div>`).join(""));
$("lcount").textContent=j.total?plural(j.total,"lagu"):"Belum ada lagu ditemukan";LIB.loading=false;markNow()}
function playDevice(i){const x=LIB.items[i];if(!x)return;let ids=[];try{ids=JSON.parse(Android.ids(LIB.q))}catch(e){return}
play(ids.map(m=>({id:"M:"+m,lib:true,mid:m})),Math.max(0,ids.indexOf(x.id)),"Perangkat")}

/* ===================== mesin pemutar ===================== */
let queue=[],at=-1,NP=false,npl=false,buf=false,shuffle=false,repeat=false,nowId="",srcName="",speedV=1,seeking=false,lyTok=0,lrc=[],lastLine=-1,lyfEl=null;
const B=new Audio();B.preload="auto";let AU=B;
const nidOf=t=>t.lib?String(t.mid):localOf(t)?String(localOf(t).mid):t.id;
const pack=t=>{if(t.lib)return{mid:t.mid,id:String(t.mid)};const m=localOf(t);if(m)return{mid:m.id,id:String(m.id)};const u=A(t,600);return{id:t.id,url:streamUrl(t),title:t.title,artist:t.artist,img:/^https:/.test(u)?u:""}};
function saveQ(){save("queue",queue.slice(0,150).map(x=>({...slim(x),n:x._n})))}
function play(list,i,name){const t=list[i];if(!t)return;queue=list.slice();at=i;if(name)srcName=name;queue.forEach(x=>{x._n=nidOf(x)});buf=true;ensureMeta(t);
if(hasNative()){NP=true;AU.pause();Android.nplayUrls(JSON.stringify(queue.map(pack)),t._n,shuffle,repeat,speedV);saveQ();show(t);state();return}
NP=false;AU=B;AU.src=streamUrl(t);AU.playbackRate=speedV;AU.play().catch(()=>snack("Lagu ini tidak bisa diputar"));show(t);state()}
function show(t){ensureMeta(t);nowId=t.id;lastLine=-1;
$("mt").textContent=$("pt").textContent=t.title||"";$("ma").textContent=$("pa").textContent=t.artist||"";
for(const[e,px]of[[$("mart"),200],[$("pcv"),1000]]){e.dataset.fb=t.id;e.src=A(t,px)}
$("mini").hidden=false;$("psrc").textContent=(srcName||"Nerofy")+(localOf(t)&&!t.lib?" · Versi lengkap dari perangkat":"");
setPos(0,0);syncHearts();markNow();applyTint(t);loadLyrics(t);nextUp();
let h=load("hist",[]).filter(x=>x.id!==t.id);h.unshift(slim(t));save("hist",h.slice(0,24));rebuildSoon();
if("mediaSession"in navigator)try{navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:t.artist,artwork:[{src:A(t,600),sizes:"600x600"}]})}catch(e){}}
function step(d,auto){if(!queue.length)return;if(NP){d>0?Android.nnext():Android.nprev();return}if(auto&&repeat){AU.currentTime=0;AU.play();return}
const n=shuffle&&queue.length>1?(at+1+Math.floor(Math.random()*(queue.length-1)))%queue.length:(at+d+queue.length)%queue.length;play(queue,n)}
const toggle=()=>{if(NP){Android.ntoggle();return}if(!AU.src)return;AU.paused?AU.play():AU.pause()};
function state(){const on=NP?npl:!AU.paused,icn=buf&&!on?ic("spin","spin"):ic(on?"pause":"play");$("mplay").innerHTML=icn;$("pplay").innerHTML=icn;
$("player").classList.toggle("paused",!on);document.body.classList.toggle("paused-all",!on);if(!NP&&window.Android&&Android.playing)Android.playing(on,$("mt").textContent)}
function setPos(p,d){$("cur").textContent=fmt(p);$("dur").textContent=d>0?fmt(d):"0:00";const f=d>0?Math.min(1,p/d):0;
if(!seeking){const s=$("seek");s.value=f*1000;s.style.setProperty("--p",f*100+"%")}$("mprog").firstChild.style.transform=`scaleX(${f})`;lyricTick(p)}
function syncHearts(){const t=queue[at],on=isFav(t);for(const id of["pfav","mfav"]){const e=$(id);e.innerHTML=ic(on?"heartf":"heart");e.classList.toggle("on",!!on)}}
function markNow(){QA("[data-id]").forEach(e=>{const r=e.closest(".tr,.qr");if(r)r.classList.toggle("now",e.dataset.id===nowId)})}
B.onplay=B.onpause=()=>{buf=false;state()};B.onwaiting=()=>{buf=true;state()};B.onended=()=>step(1,true);B.onerror=()=>{buf=false;state();snack("Lagu ini tidak bisa diputar")};B.ontimeupdate=()=>setPos(B.currentTime,B.duration);
function enqueue(t,next){if(!queue.length){play([t],0,"Antrean");return}const x={...t};x._n=nidOf(x);queue.splice(next?at+1:queue.length,0,x);
if(NP)Android.nenqueue(JSON.stringify([pack(x)]),next);snack(next?"Diputar berikutnya":"Ditambahkan ke antrean");nextUp()}
function nextUp(){const n=[];for(let k=1;k<=3&&k<queue.length;k++)n.push((at+k)%queue.length);
$("nextup").innerHTML=n.length?`<div class="sh" style="padding:26px 22px 6px"><div><div class="eb" style="color:rgba(255,255,255,.6)">Berikutnya</div></div><button class="lk" data-uq>Antrean</button></div>`+n.map(i=>{const t=ensureMeta(queue[i]);return`<div class="tr"><button class="go" data-qplay="${i}">${tim(t,200)}<span class="tx"><b class="t1">${esc(t.title)}</b><small class="t1">${esc(t.artist)}</small></span></button></div>`}).join(""):""}
function queueSheet(){const el=sheet(`<div class="sbt">Antrean</div><p class="mut" style="padding:0 20px 8px">${plural(queue.length,"lagu")}${srcName?" · "+esc(srcName):""}</p>`+queue.map((x,i)=>{const t=ensureMeta(x);return`<div class="tr${i===at?" now":""}"><button class="go" data-qplay="${i}" data-id="${esc(t.id)}">${tim(t,200)}<span class="tx"><b class="t1">${esc(t.title)}</b><small class="t1">${esc(t.artist)}</small></span>${eqbars}</button></div>`}).join(""));setTimeout(()=>Q(".now",el)?.scrollIntoView({block:"center"}),280)}

/* ===================== lirik ===================== */
async function loadLyrics(t){const my=++lyTok,b=$("lyb");lrc=[];b.className="plain";b.innerHTML='<p style="color:rgba(255,255,255,.6)">Mencari lirik...</p>';
let ly=t.lyrics?{s:"",p:t.lyrics}:null;if(!ly){try{ly=await getLy(t)}catch(e){ly=null}}if(my!==lyTok)return;setLyrics(ly)}
function setLyrics(ly){const b=$("lyb");lrc=parseLrc(ly&&(ly.s||(/\[\d+:\d+/.test(ly.p||"")?ly.p:"")));lastLine=-1;
if(lrc.length){b.className="";b.innerHTML=lrc.map(x=>`<p>${esc(x[1])}</p>`).join("")}
else{const txt=(ly&&ly.p)||"";b.className="plain";b.innerHTML=`<p>${txt?esc(txt):"Lirik belum tersedia untuk lagu ini."}</p>`}
if(lyfEl)fillLyf()}
function lyricTick(s){if(!lrc.length)return;let k=-1;while(k+1<lrc.length&&lrc[k+1][0]<=s+.2)k++;if(k===lastLine)return;lastLine=k;
for(const box of[$("lyb"),lyfEl&&Q("#lyfb",lyfEl)]){if(!box)continue;const ps=box.children;if(box._o!=null&&ps[box._o])ps[box._o].classList.remove("on");box._o=k;if(k>=0&&ps[k]){ps[k].classList.add("on");const sc=box.id==="lyfb"?lyfEl:box,off=box.id==="lyfb"?box.offsetTop:0;sc.scrollTo({top:Math.max(0,off+ps[k].offsetTop-sc.clientHeight/2+ps[k].clientHeight/2),behavior:"smooth"})}}}
function fillLyf(){const src=$("lyb"),b=Q("#lyfb",lyfEl);b.className=src.className;b.innerHTML=src.innerHTML;b._o=null;lastLine=-1}
function openLyf(){if(lyfEl)return;lyfEl=layer(`<button class="bk" data-back aria-label="Tutup">${ic("down")}</button><div id="lyfb"></div>`,"lyf");lyfEl.onclose=()=>{lyfEl=null};fillLyf()}
function openPlayer(){const el=$("player");if(STACK.length&&STACK[STACK.length-1].el===el)return;el.hidden=false;void el.offsetWidth;el.classList.add("on");pushL(el,true)}

/* ===================== menu halaman ===================== */
function pageMenu(sp){const n=sp.kind==="liked"?"Lagu disukai":sp.title;
const el=sheet(`<div class="sbt">${esc(sp.title)}</div>${act("m3u","save","Ekspor sebagai M3U")}${act("csv","save","Ekspor sebagai CSV")}${sp.kind==="user"?act("delpl","trash","Hapus playlist","dg"):""}`);el.__sp=sp;el.__n=n}
const srcOf=(key,L)=>L&&L.__sp?L.__sp.title:({hero:"Top 50 Indonesia",top10:"Top 50 Indonesia",tt:"Viral TikTok Indonesia",recent:"Terakhir diputar",sr:"Hasil pencarian",sr1:"Hasil pencarian",sf:"Hasil pencarian",liked:"Lagu disukai"}[key]||(FREE.find(f=>f[0]===key)||[])[1]||"Nerofy");
const SPEEDS=[1,1.25,1.5,.75];
function setSleep(v){save("sleep",v);clearTimeout(setSleep.t);if(window.Android&&Android.nsleep)Android.nsleep(+v);else if(+v&&!NP)setSleep.t=setTimeout(()=>AU.pause(),v*60000);QA("#sleep .chip").forEach(b=>b.classList.toggle("on",b.dataset.sleep===String(v)));snack(+v?"Timer tidur "+v+" menit":"Timer tidur dimatikan")}

/* ===================== klik ===================== */
document.addEventListener("click",e=>{const b=e.target.closest("button");
if(!b){if(e.target.classList&&e.target.classList.contains("bd"))goBack();return}
const d=b.dataset,L=b.closest(".ov.pg"),sh=b.closest(".bd"),id=b.id;
if(d.tab)tab(d.tab);else if(d.go)tab(d.go);
else if(d.chip){hc=d.chip;applyChip();$("main").scrollTo({top:0})}
else if(d.play){if(/^s[rf]1?$/.test(d.play))remember(SQ);play(store.get(d.play),+d.i,srcOf(d.play,L))}
else if(d.more)trackMenu(store.get(d.more)[+d.i],d.more,+d.i,L&&L.__sp);
else if(d.pl)openPl(d.pl);else if(d.artist)openArtist(d.artist);else if(d.user)openUser(d.user);else if(d.open==="liked")openLiked();
else if(d.newpl!==undefined||id==="newpl")newPlaylistSheet();
else if(d.back!==undefined)goBack();
else if(d.pplay!==undefined&&L){const l=store.get(L.__key)||[];if(l.length)play(l,0,L.__sp.title)}
else if(d.pshuf!==undefined&&L){const l=store.get(L.__key)||[];if(l.length){shuffle=true;$("shuf").classList.add("on");play(l,Math.floor(Math.random()*l.length),L.__sp.title)}}
else if(d.psave!==undefined&&L){const sp=L.__sp;if(sp.kind==="artist"){follow=follow.includes(sp.id)?follow.filter(x=>x!==sp.id):[...follow,sp.id];save("follow",follow);snack(follow.includes(sp.id)?"Mengikuti "+sp.id:"Berhenti mengikuti")}else{saved=saved.includes(sp.id)?saved.filter(x=>x!==sp.id):[...saved,sp.id];save("saved",saved);snack(saved.includes(sp.id)?"Disimpan ke Pustaka":"Dihapus dari Pustaka")}L.fill(store.get(L.__key)||[])}
else if(d.pmore!==undefined&&L)pageMenu(L.__sp);
else if(d.act&&sh){const t=sh.__t,k=d.act;
if(k==="next"||k==="queue"){goBack(()=>enqueue(t,k==="next"))}
else if(k==="addpl")goBack(()=>addToPlaylistSheet(t));
else if(k==="like"||k==="unlike"){toggleFav(t);goBack()}
else if(k==="artist")goBack(()=>openArtist(t.artist.split(/,| feat| ft\.| & /i)[0].trim()));
else if(k==="link"){goBack(()=>{const a=document.createElement("a");a.href=t.link;a.target="_blank";a.rel="noopener";document.body.appendChild(a);a.click();a.remove()})}
else if(k==="rm"){const n=sh.__own;lists[n]=(lists[n]||[]).filter(x=>x.id!==t.id);save("lists",lists);goBack(()=>{const pg=QA(".ov.pg").pop();if(pg&&pg.__sp&&pg.__sp.id===n)pg.fill(lists[n]);if(cur==="lib")renderLib()})}
else if(k==="newpl")goBack(()=>newPlaylistSheet(t));
else if(k==="m3u"||k==="csv"){exportList(sh.__n,k);goBack()}
else if(k==="delpl"){const n=sh.__sp.id;delete lists[n];save("lists",lists);goBack(()=>{goBack();if(cur==="lib")renderLib()})}}
else if(d.addto&&sh){const t=sh.__t,n=d.addto;goBack(()=>addTo(n,t))}
else if(d.create!==undefined&&sh){const n=Q("#npn",sh).value,t=sh.__t;goBack(()=>createPl(n,t))}
else if(d.sq){$("q").value=d.sq;doSearch(d.sq)}
else if(d.sflt){sflt=d.sflt;resultsRender()}
else if(d.rclear!==undefined){recent=[];save("recent",recent);renderSearchHome()}
else if(d.tile){const[kind,v]=[d.tile.slice(0,2),d.tile.slice(3)];if(kind==="pl")openPl(v);else openFree(d.tn,v)}
else if(d.lseg){lseg=d.lseg;save("lseg",lseg);renderLib()}
else if(d.lplay!==undefined&&d.lplay===""){if(favs.length)play(favs,0,"Lagu disukai")}
else if(d.lplay!==undefined)playDevice(+d.lplay);
else if(d.lshuf!==undefined){if(favs.length){shuffle=true;$("shuf").classList.add("on");play(favs,Math.floor(Math.random()*favs.length),"Lagu disukai")}}
else if(d.grant!==undefined){if(window.Android&&Android.requestPermission)Android.requestPermission()}
else if(d.qplay!==undefined){const i=+d.qplay;if(sh)goBack(()=>play(queue,i));else play(queue,i)}
else if(d.uq!==undefined||id==="uq")queueSheet();
else if(d.preset){gains=[...(d.preset==="Custom"?load("eqc",[0,0,0,0,0]):PRE[d.preset])];applyEq()}
else if(d.sleep!==undefined){setSleep(d.sleep);if(sh)goBack()}
else if(id==="mplay"||id==="pplay")toggle();
else if(id==="openp")openPlayer();else if(id==="pclose")goBack();
else if(id==="next")step(1);else if(id==="prev")step(-1);
else if(id==="shuf"){shuffle=!shuffle;b.classList.toggle("on",shuffle);if(NP)Android.nmode(shuffle,repeat)}
else if(id==="rep"){repeat=!repeat;b.classList.toggle("on",repeat);if(NP)Android.nmode(shuffle,repeat)}
else if(id==="uspd"){speedV=SPEEDS[(SPEEDS.indexOf(speedV)+1)%SPEEDS.length];Q("b",b).textContent=speedV+"×";if(NP)Android.nspeed(speedV);else AU.playbackRate=speedV}
else if(id==="uslp"){const v=load("sleep","0");sheet(`<div class="sbt">Timer tidur</div>${[["0","Mati"],["15","15 menit"],["30","30 menit"],["60","1 jam"]].map(([k,n])=>`<button class="ac" data-sleep="${k}">${ic(v===k?"check":"timer")}<span>${n}</span></button>`).join("")}`)}
else if(id==="ueq")goBack(()=>tab("set"));
else if(id==="pfav"||id==="mfav"){const t=queue[at];if(t)toggleFav(t)}
else if(id==="pmore"){const t=queue[at];if(t)trackMenu(t,"",0,null)}
else if(id==="lyx")openLyf();
else if(id==="qx"){$("q").value="";doSearch("");$("q").focus()}
else if(id==="tconn"){const o=$("tres");o.textContent="Menguji...";const t0=Date.now();aud("/v1/tracks/trending",{limit:3}).then(x=>o.textContent="Terhubung ke "+AH.replace("https://","")+", "+(Date.now()-t0)+" ms").catch(er=>o.textContent="Gagal: "+(er.message||er))}
else if(id==="rfr"){for(const k of Object.keys(CACHE))if(k==="chart"||k==="tt"||k==="ttq"||k[0]==="a"||k[0]==="p"||k.startsWith("au:"))delete CACHE[k];TT=[];ttDone.clear();try{localStorage.setItem("cache",JSON.stringify(CACHE))}catch(x){}Object.keys(SIG).forEach(k=>delete SIG[k]);initHome();bootData();snack("Memuat ulang daftar populer...")}
else if(id==="clr"){for(const k of Object.keys(CACHE))delete CACHE[k];for(const k of Object.keys(LYC))delete LYC[k];TT=[];ttDone.clear();["cache","lyc","hist","recent","queue"].forEach(k=>localStorage.removeItem(k));recent=[];Object.keys(SIG).forEach(k=>delete SIG[k]);initHome();snack("Data tersimpan dihapus")}
else if(d.retry!==undefined){bootFail="";SIG["s-hero"]="";initHome();bootData()}});
/* geser equalizer */
let eqDrag=null;
function eqSet(ev){const s=eqDrag;if(!s)return;const r=s.getBoundingClientRect(),g=Math.max(-10,Math.min(10,Math.round(10-(ev.clientY-r.top-EQ_TOP)/EQ_H*20)));const i=+s.dataset.b;if(gains[i]!==g){gains[i]=g;save("eqc",gains);applyEq()}}
document.addEventListener("pointerdown",e=>{const s=e.target.closest&&e.target.closest(".eqs");if(s){eqDrag=s;s.setPointerCapture(e.pointerId);eqSet(e)}});
document.addEventListener("pointermove",e=>{if(eqDrag)eqSet(e)});
document.addEventListener("pointerup",()=>{eqDrag=null});document.addEventListener("pointercancel",()=>{eqDrag=null});
$("seek").addEventListener("input",e=>{seeking=true;const f=e.target.value/1000;e.target.style.setProperty("--p",f*100+"%")});
$("seek").addEventListener("change",e=>{const f=e.target.value/1000;seeking=false;if(NP)Android.nseek(f);else if(AU.duration)AU.currentTime=f*AU.duration});
let sTm;$("q").addEventListener("input",e=>{clearTimeout(sTm);$("qx").hidden=!e.target.value;sTm=setTimeout(()=>doSearch(e.target.value),420)});
$("q").addEventListener("keydown",e=>{if(e.key==="Enter"){doSearch($("q").value);remember($("q").value);e.target.blur()}});
document.addEventListener("input",e=>{const t=e.target;if(t.id==="lq"){clearTimeout(t._t);t._t=setTimeout(()=>{LIB.q=t.value;loadDevice(true)},180)}else if(t.id==="cid")save("cid",t.value.trim());});
document.addEventListener("change",e=>{if(e.target.id==="fmt")save("fmt",e.target.value)});

/* ===================== kejadian dari Android ===================== */
window.nat=m=>{
if(m.e==="tr"){if(!NP)return;const i=queue.findIndex(x=>x._n===m.sid);if(i>=0&&!(i===at&&queue[i].id===nowId)){at=i;show(queue[i])}}
else if(m.e==="nstate"){npl=m.playing;buf=!!m.pw&&!m.playing&&m.st===2;if(NP)state()}
else if(m.e==="npos"){if(NP)setPos(m.p/1000,m.d/1000)}
else if(m.e==="nerr"){buf=false;state();snack(m.msg)}
else if(m.e==="sync"){if(NP||!m.sids||!m.sids.length)return;const mp=new Map(load("queue",[]).map(x=>[x.n||x.id,x]));const list=m.sids.map(s=>{const x=mp.get(s);if(x)x._n=s;return x}).filter(Boolean);if(!list.length)return;
NP=true;npl=m.playing;queue=list;at=Math.max(0,list.findIndex(x=>x._n===m.sid));shuffle=!!m.shuffle;repeat=!!m.repeat;$("shuf").classList.toggle("on",shuffle);$("rep").classList.toggle("on",repeat);speedV=m.speed||1;Q("b",$("uspd")).textContent=speedV+"×";show(queue[at]);state()}
else if(m.e==="perm"){if(m.ok)setTimeout(buildLocalIndex,800);if(cur==="lib"&&lseg==="dev")renderDevice()}
else if(m.e==="lib"){buildLocalIndex();if(cur==="lib"&&lseg==="dev"&&$("llist")&&m.changed)loadDevice(true);else if(cur==="lib"&&lseg==="dev"&&!$("llist"))renderDevice()}
else if(m.e==="libErr")snack("Gagal memindai musik")};

/* ===================== data awal ===================== */
async function photosLane(){for(const n of ARTIST_ORDER.slice(0,18)){await loadPhoto(n).catch(noop);await wait(250)}}
function bootData(){bootFail="";
loadChart().catch(e=>{bootFail="Daftar populer belum bisa dimuat ("+(e.message||e)+"). ";renderHome()});
TIKTOK.forEach(q=>loadTT(q).catch(noop));ARTIST_ORDER.forEach(n=>loadArtist(n).catch(noop));FREE.forEach(f=>loadFree(f).catch(noop));photosLane();
setTimeout(()=>{if(!(cold("chart")||[]).length&&!TT.length&&!bootFail){bootFail="Belum ada data, cek koneksi internet. ";renderHome()}},25000)}

/* ===================== mulai ===================== */
function init(){
Q('[data-go=search]').innerHTML=ic("search");Q('[data-go=set]').innerHTML=ic("set");$("newpl").innerHTML=ic("plus");$("sico").innerHTML=ic("search");$("qx").innerHTML=ic("close","sm");
$("pclose").innerHTML=ic("down");$("pmore").innerHTML=ic("more");$("shuf").innerHTML=ic("shuffle");$("prev").innerHTML=ic("prev");$("next").innerHTML=ic("next");$("rep").innerHTML=ic("repeat");$("lyx").innerHTML=ic("full","sm");
QA(".util .ico").forEach((e,i)=>e.innerHTML=ic(["timer","eq","queue"][i]));$("mfav").innerHTML=ic("heart");$("pfav").innerHTML=ic("heart");state();
$("pcv").src=cover("nerofy");initHome();cur="";tab("home");
if(window.Android&&Android.setEq)Android.setEq(JSON.stringify(gains));
if(hasNative()&&Android.nsync)Android.nsync();
if(hasLib()&&Android.hasPermission()){if(Android.rescan)Android.rescan();setTimeout(buildLocalIndex,600)}
bootData()}
init();
