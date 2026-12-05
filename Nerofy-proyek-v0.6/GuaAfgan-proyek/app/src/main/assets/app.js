const $=i=>document.getElementById(i);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const APP="Nerofy";
const hasNative=()=>!!(window.Android&&Android.nplayUrls);
const speed=()=>+$("spd").textContent.replace("×","");
const fetchT=(u,ms=8000)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);return fetch(u,{signal:c.signal}).finally(()=>clearTimeout(t))};

/* sampul bawaan (dipakai kalau gambar online tidak ada): warna dan bentuk mengikuti id lagu */
function cover(key){let h=2166136261;for(const c of String(key))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
h^=h>>>16;h=Math.imul(h,0x85ebca6b)>>>0;h^=h>>>13;h=Math.imul(h,0xc2b2ae35)>>>0;h=(h^h>>>16)>>>0;
const P=[["#16323f","#ff7a59","#f4c98b"],["#2c1830","#e8557a","#ffb4a2"],["#10352c","#5fd3a6","#e9f2b8"],["#1c2447","#6fa8ff","#cfe0ff"],["#3a2312","#f2a93b","#ffe3ae"],["#2b2b31","#d9d4c7","#ff7a59"]][h%6],n=(h>>>8)%3,x=30+(h>>>12)%40;
const shape=n===0?`<circle cx="${x}" cy="44" r="27" fill="${P[1]}"/><path d="M0 66Q30 52 55 68T100 62V100H0Z" fill="${P[2]}" opacity=".85"/>`:n===1?[38,29,20,11].map((r,i)=>`<circle cx="50" cy="50" r="${r}" fill="${i%2?P[0]:P[1]}"/>`).join("")+`<circle cx="50" cy="50" r="4" fill="${P[2]}"/>`:[0,1,2,3,4,5,6].map(i=>{const v=18+((h>>>(i*3))%48);return`<rect x="${14+i*11}" y="${50-v/2}" width="7" height="${v}" rx="3.5" fill="${i%2?P[2]:P[1]}"/>`}).join("");
return"data:image/svg+xml,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="500" height="500"><rect width="100" height="100" fill="${P[0]}"/>${shape}</svg>`)}

const IC={play:'<svg class="i" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',pause:'<svg class="i" viewBox="0 0 24 24"><path d="M7 5h4v14H7zm6 0h4v14h-4z"/></svg>',load:'<svg class="i spin" viewBox="0 0 24 24"><path d="M12 4a8 8 0 108 8h-2.5A5.5 5.5 0 1112 6.5z"/></svg>'};

/* ===== sumber musik: Audius (bawaan, tanpa kunci) ===== */
const HOSTS=["https://api.audius.co","https://discoveryprovider.audius.co","https://discoveryprovider2.audius.co","https://discoveryprovider3.audius.co"];
let AH=load("ah","");
async function moreHosts(){try{const j=await(await fetchT("https://api.audius.co",6000)).json();return(j.data||[]).filter(h=>/^https:\/\//.test(h))}catch(e){return[]}}
async function aud(path,params){const qs=new URLSearchParams({...params,app_name:APP});let err;
const attempt=async hs=>{for(const h of hs){try{const r=await fetchT(h+path+"?"+qs);if(!r.ok)throw Error("HTTP "+r.status);const j=await r.json();if(!Array.isArray(j.data))throw Error("Respons tidak dikenal");if(h!==AH){AH=h;save("ah",h)}return j.data}catch(e){err=e}}return null};
let d=await attempt([...new Set([AH,...HOSTS].filter(Boolean))]);if(d)return d;
d=await attempt((await moreHosts()).slice(0,4));if(d)return d;
throw err||Error("Tidak bisa terhubung ke Audius")}
const mapA=r=>{if(!r||r.is_streamable===false||r.is_delete||!r.id)return null;const a=r.artwork||{},id="A:"+r.id;
return{id,src:"audius",aid:r.id,title:r.title||"Tanpa judul",artist:r.user?.name||"Artis",img:a["480x480"]||a["1000x1000"]||a["150x150"]||"",th:a["150x150"]||a["480x480"]||"",link:r.permalink?"https://audius.co"+r.permalink:"",lyrics:"",online:true}};
const streamUrl=t=>t.src==="audius"?`${AH||HOSTS[0]}/v1/tracks/${t.aid}/stream?app_name=${APP}`:t.url;

/* ===== Apple (iTunes): tangga lagu populer Indonesia + pratinjau 30 detik ===== */
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function jsonp(u){return new Promise((ok,no)=>{const cb="cb"+Math.random().toString(36).slice(2),sc=document.createElement("script");let to;const done=()=>{clearTimeout(to);delete window[cb];sc.remove()};
to=setTimeout(()=>{done();no(Error("waktu habis"))},8000);window[cb]=d=>{done();ok(d)};sc.onerror=()=>{done();no(Error("gagal memuat"))};sc.src=u+"&callback="+cb;document.head.appendChild(sc)})}
async function itj(u){try{const r=await fetchT(u);if(!r.ok)throw Error("HTTP "+r.status);return await r.json()}catch(e){return await jsonp(u)}}
const mapI=r=>{if(!r||!r.previewUrl||!r.trackId)return null;const a=String(r.artworkUrl100||"");
return{id:"I:"+r.trackId,src:"itunes",title:r.trackName,artist:r.artistName,img:a.replace(/\/\d+x\d+bb/,"/600x600bb"),th:a.replace(/\/\d+x\d+bb/,"/200x200bb"),url:String(r.previewUrl).replace(/^http:/,"https:"),link:/^https:/.test(r.trackViewUrl||"")?r.trackViewUrl:"",lyrics:"",online:true,preview:true}};
const itSearch=async(term,limit)=>((await itj("https://itunes.apple.com/search?"+new URLSearchParams({term,country:"ID",media:"music",entity:"song",limit}))).results||[]).filter(r=>r.kind==="song");
const itLookup=async ids=>(await itj("https://itunes.apple.com/lookup?"+new URLSearchParams({id:ids.join(","),country:"ID"}))).results||[];
async function topIndo(){let ids=[];
try{const j=await(await fetchT("https://rss.applemarketingtools.com/api/v2/id/music/most-played/50/songs.json")).json();ids=(j.feed.results||[]).map(r=>String(r.id))}catch(e){}
if(!ids.length)try{const j=await(await fetchT("https://itunes.apple.com/id/rss/topsongs/limit=50/json")).json();ids=(j.feed.entry||[]).map(e=>e.id.attributes["im:id"])}catch(e){}
if(!ids.length)throw Error("tangga lagu Indonesia tidak tersedia");
const by=new Map((await itLookup(ids)).map(mapI).filter(Boolean).map(t=>[t.id.slice(2),t]));return ids.map(i=>by.get(i)).filter(Boolean)}
/* Daftar artis populer Indonesia per rak. Silakan ubah sesuka hati. */
const ARTISTS=[["Pop Indonesia",["Tulus","Raisa","Afgan","Mahalini","Lyodra","Isyana Sarasvati"]],["Band Legendaris",["Dewa 19","Sheila On 7","Slank","Padi","Peterpan","Ungu"]],["Indie dan Galau",["Hindia","Fourtwnty","Pamungkas","Fiersa Besari","Nadin Amizah","Juicy Luicy"]],["Dangdut dan Koplo",["Denny Caknan","Happy Asmara","NDX AKA","Guyon Waton","Via Vallen","Nella Kharisma"]]];
let itc=load("itc",{});const fresh=a=>itc[a]&&itc[a].l.length&&Date.now()-itc[a].t<3*864e5;
async function artistTracks(a){if(fresh(a))return itc[a].l;const l=(await itSearch(a,25)).filter(r=>(" "+norm(r.artistName)+" ").includes(" "+norm(a)+" ")).map(mapI).filter(Boolean).slice(0,5);itc[a]={t:Date.now(),l};save("itc",itc);return l}
async function loadApple(setShelf){let calls=0,fails=0,err;
try{const l=await topIndo();setShelf("Top Hits Indonesia",l)}catch(e){err=e;fails++}
for(const[name,artists]of ARTISTS){const rs=[];
for(const a of artists){try{if(!fresh(a)&&calls++)await wait(1100);rs.push(await artistTracks(a));fails=0}catch(e){err=e;fails++;rs.push([]);if(fails>=3)return err}}
const out=[],seen=new Set();for(let k=0;k<5;k++)for(const l of rs)if(l[k]&&!seen.has(l[k].id)){seen.add(l[k].id);out.push(l[k])}
setShelf(name,out)}
return err}

/* ===== sumber tambahan: Jamendo (opsional, perlu Client ID) ===== */
async function jam(extra){const id=$("cid").value.trim();if(!id)return[];
const p=new URLSearchParams({client_id:id,format:"json",limit:"30",include:"lyrics",audioformat:$("fmt").value,imagesize:"500",...extra});
const j=await(await fetchT("https://api.jamendo.com/v3.0/tracks/?"+p)).json();if(j.headers.status!=="success")throw Error(j.headers.error_message);
return j.results.filter(r=>r.audio).map(r=>({id:"J:"+r.id,src:"jamendo",title:r.name,artist:r.artist_name,img:r.image||"",th:r.image||"",url:String(r.audio).replace(/^http:/,"https:"),lyrics:r.lyrics||"",link:/^https:/.test(r.shareurl||"")?r.shareurl:"",online:true}))}

/* ===== data pengguna ===== */
let favs=load("favs",[]),lists=load("lists",{}),queue=[],at=-1,lrc=[],shuffle=false,repeat=false,sleepT,NP=false,npl=false,buf=false,nowId="";
const okT=t=>t&&!t.lib&&!t.local&&(t.src||t.url);
favs=favs.filter(okT);for(const k of Object.keys(lists))lists[k]=lists[k].filter(okT);
const slim=t=>({id:t.id,src:t.src,aid:t.aid,title:t.title,artist:t.artist,img:t.img&&!t.img.startsWith("data:")?t.img:"",th:t.th&&!t.th.startsWith("data:")?t.th:"",url:t.src==="audius"?undefined:t.url,link:t.link,preview:t.preview,online:true});
const store=new Map();
const thumb=t=>t.th||t.img||cover(t.id),big=t=>t.img||cover(t.id),sub=t=>t.artist+(t.preview?" · Pratinjau 30 dtk":"");

/* ===== daftar ===== */
function rows(list,name){if(!list.length)return"";store.set(name,list);return list.map((t,i)=>`<div class="tr${t.id===nowId?" now":""}"><button class="go" data-id="${esc(t.id)}" data-play="${esc(name)}" data-i="${i}"><img class="art" alt="" loading="lazy" decoding="async" data-fb="${esc(t.id)}" src="${esc(thumb(t))}"><span><b>${esc(t.title)}</b><small>${esc(sub(t))}</small></span></button><button class="more" data-more="${esc(name)}" data-i="${i}" aria-label="Opsi lagu">•••</button></div>`).join("")}
function renderLists(){const all={"Favorit":favs,...lists};$("lists").innerHTML=Object.entries(all).map(([n,l])=>{const items=l.filter(okT);return`<h2>${esc(n)}</h2>${rows(items,"pl:"+n)||'<p class="m">Masih kosong. Tambahkan lewat tombol ••• di lagu.</p>'}<div class="chips">${items.length?`<button class="pri" data-pall="pl:${esc(n)}">Putar</button>`:""}<button data-exp="m3u" data-n="${esc(n)}">Ekspor M3U</button><button data-exp="csv" data-n="${esc(n)}">Ekspor CSV</button>${n!=="Favorit"?`<button data-del="${esc(n)}">Hapus playlist</button>`:""}</div>`}).join("")}
function markNow(){document.querySelectorAll("[data-id]").forEach(e=>(e.closest(".tr")||e).classList.toggle("now",e.dataset.id===nowId))}
document.addEventListener("error",e=>{const i=e.target;if(i.tagName==="IMG"&&i.dataset.fb){i.src=cover(i.dataset.fb);delete i.dataset.fb}},true);

/* ===== beranda ===== */
const APPLE="Pratinjau 30 detik dari Apple Music",FULL="Lagu penuh, gratis, via Audius";
const SHELVES=[{n:"Top Hits Indonesia",note:"Tangga lagu Apple Music Indonesia · pratinjau 30 detik"},{n:"Pop Indonesia",note:APPLE},{n:"Band Legendaris",note:APPLE},{n:"Indie dan Galau",note:APPLE},{n:"Dangdut dan Koplo",note:APPLE},
{n:"Musisi Indonesia di Audius",note:FULL,aud:{q:"indonesia"}},{n:"Trending di Audius",note:FULL,aud:{}},{n:"Lo-Fi untuk santai",note:FULL,aud:{genre:"Lo-Fi"}},{n:"Elektronik",note:FULL,aud:{genre:"Electronic"}}];
let shelfData=load("home",{}),homeLoaded=false;
const greeting=()=>{const h=new Date().getHours();return h<11?"Selamat pagi":h<15?"Selamat siang":h<18?"Selamat sore":"Selamat malam"};
function cards(name,list){store.set(name,list);return list.map((t,i)=>`<button class="cd${t.id===nowId?" now":""}" data-id="${esc(t.id)}" data-play="${esc(name)}" data-i="${i}"><img alt="" loading="lazy" decoding="async" data-fb="${esc(t.id)}" src="${esc(big(t))}"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></button>`).join("")}
function initHome(){$("greet").textContent=greeting();
$("shelves").innerHTML=`<section id="shs-h" hidden><h2>Terakhir diputar</h2><div class="shelf" id="sh-h"></div></section>`+SHELVES.map((s,i)=>`<section id="shs-${i}"><h2>${esc(s.n)}</h2><p class="m" style="margin:-4px 0 8px">${esc(s.note)}</p><div class="shelf" id="sh-${i}">${shelfData[s.n]?.length?"":'<div class="sk"></div>'.repeat(4)}</div></section>`).join("");
renderHist();SHELVES.forEach((s,i)=>{if(shelfData[s.n]?.length)$("sh-"+i).innerHTML=cards("sh:"+i,shelfData[s.n])})}
function renderHist(){const h=load("hist",[]).filter(okT);$("shs-h").hidden=!h.length;if(h.length)$("sh-h").innerHTML=cards("sh:h",h)}
async function loadHome(){homeLoaded=true;$("hst").textContent="";let ok=0,apOk=0,err;
const setShelf=(n,l)=>{const i=SHELVES.findIndex(s=>s.n===n);if(i<0||!l||!l.length)return;shelfData[n]=l;ok++;if(!SHELVES[i].aud)apOk++;$("sh-"+i).innerHTML=cards("sh:"+i,l);$("shs-"+i).hidden=false;save("home",shelfData)};
const jobs=SHELVES.map(async s=>{if(!s.aud)return;try{const l=(s.aud.q?await aud("/v1/tracks/search",{query:s.aud.q,limit:20}):await aud("/v1/tracks/trending",{time:"week",limit:20,...s.aud})).map(mapA).filter(Boolean);setShelf(s.n,l)}catch(e){err=e}});
jobs.push(loadApple(setShelf).then(e=>{if(e&&!apOk)err=err||e}).catch(e=>{err=e}));
await Promise.all(jobs);
SHELVES.forEach((s,i)=>{if(!shelfData[s.n]?.length)$("shs-"+i).hidden=true});
if(!ok||!apOk){homeLoaded=!ok?false:true;const have=Object.values(shelfData).some(l=>l?.length);$("hst").innerHTML=(!ok?(have?"Sedang offline, menampilkan data terakhir.":"Gagal memuat musik."):"Daftar populer Indonesia belum bisa dimuat.")+" "+esc(err?.message||"")+' <button data-retry="1">Coba lagi</button>'}}

/* ===== cari ===== */
const GENRES=[["Pop","Pop"],["Hip-hop dan Rap","Hip-Hop/Rap"],["Elektronik","Electronic"],["Lo-Fi","Lo-Fi"],["Rock","Rock"],["Jazz","Jazz"],["Akustik","Acoustic"],["R&B dan Soul","R&B/Soul"],["Metal","Metal"],["Folk","Folk"],["Reggae","Reggae"],["Klasik","Classical"],["Ambient","Ambient"],["Country","Country"],["Latin","Latin"],["Funk","Funk"]];
const TILEC=[["#e8557a","#7a2a45"],["#5b6cff","#25306b"],["#16a37f","#0b4a3b"],["#f2a93b","#7a4a0c"],["#d94b3d","#5e1a14"],["#6fa8ff","#1c3f7a"],["#8e5bd6","#3d1f6b"],["#2aa5b8","#124a55"]];
const IDN=["Top Hits Indonesia","Pop Indonesia","Band Legendaris","Indie dan Galau","Dangdut dan Koplo"];
$("tiles").innerHTML=IDN.map((n,i)=>{const c=TILEC[i%TILEC.length];return`<button class="tile" data-shelf="${esc(n)}" style="background:linear-gradient(135deg,${c[0]},${c[1]})">${esc(n)}</button>`}).join("")+GENRES.slice(0,15).map(([n,g],i)=>{const c=TILEC[(i+5)%TILEC.length];return`<button class="tile" data-genre="${esc(g)}" data-gn="${esc(n)}" style="background:linear-gradient(135deg,${c[0]},${c[1]})">${esc(n)}</button>`}).join("");
let sid=0,qt;
function showRes(title,list){$("res").hidden=false;$("tiles").hidden=true;$("res").innerHTML=`<div class="row"><h2>${esc(title)}</h2><button data-back="1">Genre</button></div>`+rows(list,"res")}
function backToTiles(){sid++;$("res").hidden=true;$("tiles").hidden=false;$("st").textContent="";$("q").value=""}
async function doSearch(q){q=q.trim();if(q.length<2){if(!q)backToTiles();return}
const my=++sid;$("st").textContent="Mencari...";const jobs=[itSearch(q,30).then(d=>d.map(mapI).filter(Boolean)),aud("/v1/tracks/search",{query:q,limit:40}).then(d=>d.map(mapA).filter(Boolean))];if($("cid").value.trim())jobs.push(jam({search:q}));
const rs=await Promise.allSettled(jobs);if(my!==sid)return;
const list=rs.filter(r=>r.status==="fulfilled").flatMap(r=>r.value),bad=rs.find(r=>r.status==="rejected");
if(!list.length){$("res").hidden=true;$("tiles").hidden=false;$("st").innerHTML=bad?`Gagal mencari: ${esc(bad.reason?.message||"cek internet")}. <button data-retry="s">Coba lagi</button>`:"Tidak ada hasil untuk “"+esc(q)+"”.";return}
$("st").textContent="";showRes("Hasil untuk “"+q+"”",list)}
async function doGenre(g,n){const my=++sid;$("st").textContent="Memuat "+n+"...";$("q").value="";
try{const l=(await aud("/v1/tracks/trending",{time:"week",limit:40,genre:g})).map(mapA).filter(Boolean);if(my!==sid)return;$("st").textContent="";l.length?showRes(n,l):$("st").textContent="Belum ada lagu."}
catch(e){if(my===sid)$("st").innerHTML=`Gagal memuat: ${esc(e.message||"cek internet")}. <button data-retry="g" data-g="${esc(g)}" data-gn="${esc(n)}">Coba lagi</button>`}}

/* ===== pemutar ===== */
function parseLrc(s){const out=[];for(const line of String(s||"").split(/\r?\n/)){const m=[...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];if(!m.length)continue;const text=line.replace(/\[[^\]]*\]/g,"").trim();for(const x of m)out.push([+x[1]*60+ +x[2],text||"♪"])}return out.sort((a,b)=>a[0]-b[0])}
const B=new Audio();B.preload="auto";let P=B; // cadangan untuk browser biasa; di aplikasi, semua lewat ExoPlayer native
const pack=t=>({id:t.id,url:streamUrl(t),title:t.title,artist:t.artist,img:t.img&&!t.img.startsWith("data:")?t.img:""});
function saveQ(){save("queue",queue.map(slim))}
function addHist(t){let h=load("hist",[]).filter(x=>x.id!==t.id);h.unshift(slim(t));save("hist",h.slice(0,20));renderHist()}
function play(list,i){queue=list.slice();at=i;const t=queue[i];if(!t)return;buf=true;
if(hasNative()){NP=true;P.pause();Android.nplayUrls(JSON.stringify(queue.map(pack)),t.id,shuffle,repeat,speed());saveQ();show(t);state();return}
NP=false;P=B;P.src=streamUrl(t);P.playbackRate=speed();P.play().catch(()=>snack("Lagu ini tidak bisa diputar."));show(t);state()}
function show(t){lastLine=-1;nowId=t.id;for(const[k,v]of[["mt",t.title],["pt",t.title],["ma",t.artist],["pa",t.artist]])$(k).textContent=v;
$("mart").src=$("cover").src=big(t);$("pbg").style.backgroundImage=`url("${big(t).replace(/"/g,"%22")}")`;
const l=$("plink");l.hidden=!t.link;if(t.link&&/^https:/.test(t.link)){l.href=t.link;l.textContent=t.src==="audius"?"Lihat di Audius":t.src==="itunes"?"Buka di Apple Music":"Lihat di Jamendo"}
$("mini").hidden=false;lrc=parseLrc(t.lyrics);$("lyr").className=lrc.length?"":"plain";$("lyr").innerHTML=lrc.length?lrc.map(x=>`<p>${esc(x[1])}</p>`).join(""):`<p>${esc(t.lyrics||"Lirik belum tersedia.")}</p>`;
setPos(0,0);heart();markNow();addHist(t);
if("mediaSession"in navigator)try{navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:t.artist,artwork:t.img?[{src:t.img,sizes:"480x480"}]:[]})}catch(e){}}
function step(d,auto){if(!queue.length)return;if(NP){d>0?Android.nnext():Android.nprev();return}if(auto&&repeat){P.currentTime=0;P.play();return}
const n=shuffle&&queue.length>1?(at+1+Math.floor(Math.random()*(queue.length-1)))%queue.length:(at+d+queue.length)%queue.length;play(queue,n)}
const toggle=()=>{if(NP){Android.ntoggle();return}if(!P.src)return;P.paused?P.play():P.pause()};
const fmt=s=>isFinite(s)&&s>0?Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0"):"0:00";
function state(){const on=NP?npl:!P.paused;$("mplay").innerHTML=$("pplay").innerHTML=buf&&!on?IC.load:on?IC.pause:IC.play;$("player").classList.toggle("paused",!on);if(!NP&&window.Android&&Android.playing)Android.playing(on,$("mt").textContent)}
let lastLine=-1;
function lyricTick(s){if(!lrc.length)return;let k=-1;while(k+1<lrc.length&&lrc[k+1][0]<=s)k++;if(k===lastLine)return;lastLine=k;const ps=$("lyr").children;[...ps].forEach((p,i)=>p.classList.toggle("on",i===k));if(k>=0&&!$("player").hidden){const r=ps[k].getBoundingClientRect();if(r.top<innerHeight&&r.top>innerHeight*.6)$("player").scrollBy({top:r.height+14,behavior:"smooth"})}}
function setPos(p,d){$("cur").textContent=fmt(p);$("dur").textContent=fmt(d);const f=d>0?Math.min(1,p/d):0;$("seek").value=f*1000;$("mprog").firstChild.style.width=f*100+"%";lyricTick(p)}
B.onplay=B.onpause=()=>{buf=false;state()};B.onwaiting=()=>{buf=true;state()};B.onended=()=>step(1,true);B.onerror=()=>{buf=false;state();snack("Lagu ini tidak bisa diputar.")};
B.ontimeupdate=()=>setPos(B.currentTime,B.duration);
function heart(){const t=queue[at];$("fav").textContent=t&&favs.some(f=>f.id===t.id)?"♥ Favorit":"♡ Favorit"}

/* ===== equalizer: bekerja di ExoPlayer native, jadi berlaku juga untuk lagu online ===== */
const HZ=[60,230,910,3600,14000];let gains=load("eq",[0,0,0,0,0]);
function applyEq(){save("eq",gains);if(window.Android&&Android.setEq)Android.setEq(JSON.stringify(gains));eqMark()}
function renderEq(){$("eq").innerHTML=HZ.map((f,i)=>`<label><input type="range" min="-10" max="10" step="1" value="${gains[i]}" data-band="${i}" aria-label="${f} Hz">${f>999?f/1000+"k":f}</label>`).join("")}
const PRE={"Normal":[0,0,0,0,0],"Pop":[-1,2,4,2,-1],"Rock":[5,3,-1,3,5],"Jazz":[3,2,-2,2,4],"Classical":[4,2,-1,3,4],"Acoustic":[3,2,1,2,3],"Asli":[0,0,0,0,0],"Bass":[7,4,0,0,1],"Vokal":[-2,0,3,4,1],"Jernih":[0,-1,0,3,5]};
function eqMark(){const cur=JSON.stringify(gains),any=Object.keys(PRE).some(n=>JSON.stringify(PRE[n])===cur);document.querySelectorAll("#presets button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.preset==="Custom"?!any:JSON.stringify(PRE[b.dataset.preset])===cur))}

/* ===== kejadian dari Android ===== */
window.nat=m=>{if(m.e==="tr"){if(!NP)return;const i=queue.findIndex(x=>x.id===m.sid);if(i>=0){at=i;show(queue[i])}}
else if(m.e==="nstate"){npl=m.playing;buf=!!m.pw&&!m.playing&&m.st===2;if(NP)state()}
else if(m.e==="npos"){if(NP)setPos(m.p/1000,m.d/1000)}
else if(m.e==="nerr"){buf=false;state();snack(m.msg)}
else if(m.e==="eq"){$("eqn").textContent=m.ok?"Berlaku untuk lagu online.":"Equalizer tidak didukung perangkat ini."}
else if(m.e==="sync"){if(NP||!m.sids||!m.sids.length)return;const mp=new Map(load("queue",[]).map(x=>[x.id,x]));const list=m.sids.map(s=>mp.get(s)).filter(Boolean);if(!list.length)return;
NP=true;npl=m.playing;queue=list;at=Math.max(0,list.findIndex(x=>x.id===m.sid));shuffle=!!m.shuffle;repeat=!!m.repeat;$("shuf").setAttribute("aria-pressed",shuffle);$("rep").setAttribute("aria-pressed",repeat);$("spd").textContent=m.speed+"×";show(queue[at]);state()}};

/* ===== menu, ekspor, pesan ===== */
let snT;function snack(m){const s=$("snack");s.textContent=m;s.hidden=false;clearTimeout(snT);snT=setTimeout(()=>s.hidden=true,3500)}
function toast(m){$("mh").textContent="Info";$("mbody").innerHTML=`<p>${esc(m)}</p>`;$("menu").hidden=false}
let target;
function more(t,name){target=t;$("mh").textContent=t.title;$("mbody").innerHTML=`<p class="m">Tambahkan ke</p><div class="chips"><button data-to="">Favorit</button>${Object.keys(lists).map(n=>`<button data-to="${esc(n)}">${esc(n)}</button>`).join("")}</div>${name.startsWith("pl:")?`<button data-rm="${esc(name.slice(3))}">Keluarkan dari playlist ini</button>`:""}`;$("menu").hidden=false}
function exportList(n,type){const l=((n==="Favorit"?favs:lists[n])||[]).filter(okT);if(!l.length)return toast("Playlist masih kosong.");
const line=t=>t.link||t.url||t.artist+" - "+t.title;const q=v=>'"'+String(v).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"';
const text=type==="m3u"?"#EXTM3U\n"+l.map(t=>`#EXTINF:-1,${t.artist} - ${t.title}\n${line(t)}`).join("\n"):"Judul,Artis,Sumber\n"+l.map(t=>[t.title,t.artist,line(t)].map(q).join(",")).join("\n");
const file=n.replace(/[^\w ]+/g,"")+"."+type;if(window.Android&&Android.save)Android.save(file,text);else{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text]));a.download=file;a.click()}}

/* ===== navigasi ===== */
const TABS=[["home","Beranda","M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z"],["search","Cari","M15.5 14h-.8l-.3-.3A6.5 6.5 0 109.5 16a6.5 6.5 0 004.2-1.6l.3.3v.8l5 5 1.5-1.5zm-6 0a4.5 4.5 0 110-9 4.5 4.5 0 010 9z"],["library","Pustaka","M4 4h2v16H4zm4 0h2v16H8zm4.5.5l7.3 1.9-4 14.8-7.3-1.9z"],["atur","Atur","M4 7h9v2H4zm12-2h2v6h-2zm3 2h1v2h-1zM4 15h3v2H4zm5-2h2v6H9zm3 2h8v2h-8z"]];
function tab(k){$("nav").innerHTML=TABS.map(([i,n,d])=>`<button data-tab="${i}" aria-current="${i===k}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg>${n}</button>`).join("");for(const[i]of TABS)$("t-"+i).hidden=i!==k;$("main").scrollTop=0;
if(k==="library")renderLists();if(k==="home"&&!homeLoaded){$("greet").textContent=greeting();loadHome()}}
document.addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
if(d.tab)tab(d.tab);else if(d.play)play(store.get(d.play).slice(),+d.i);else if(d.pall){const l=store.get(d.pall);if(l&&l.length)play(l.slice(),0)}
else if(d.more)more(store.get(d.more)[+d.i],d.more);
else if(d.retry){d.retry==="s"?doSearch($("q").value):d.retry==="g"?doGenre(d.g,d.gn):loadHome()}
else if(d.shelf){const l=shelfData[d.shelf];if(l&&l.length)showRes(d.shelf,l);else $("st").textContent="Daftar ini belum dimuat. Buka Beranda sebentar lalu coba lagi."}
else if(d.genre)doGenre(d.genre,d.gn);else if(d.back)backToTiles();
else if(d.step)step(+d.step);
else if(d.to!==undefined){const l=d.to?lists[d.to]:favs;if(!l.some(x=>x.id===target.id))l.push(slim(target));save("favs",favs);save("lists",lists);$("menu").hidden=true;renderLists();heart()}
else if(d.rm){if(d.rm==="Favorit")favs=favs.filter(x=>x.id!==target.id);else lists[d.rm]=lists[d.rm].filter(x=>x.id!==target.id);save("favs",favs);save("lists",lists);$("menu").hidden=true;renderLists()}
else if(d.exp)exportList(d.n,d.exp);else if(d.del){delete lists[d.del];save("lists",lists);renderLists()}
else if(d.preset){gains=[...(d.preset==="Custom"?load("eqc",[0,0,0,0,0]):PRE[d.preset])];renderEq();applyEq()}
else if(d.sleep){clearTimeout(sleepT);[...$("sleep").children].forEach(x=>x.setAttribute("aria-pressed",x===b&&d.sleep!=="0"));if(+d.sleep&&!NP)sleepT=setTimeout(()=>P.pause(),d.sleep*60000);if(window.Android&&Android.nsleep)Android.nsleep(+d.sleep)}
else if(b.id==="mplay"||b.id==="pplay")toggle();else if(b.id==="openp"){$("player").hidden=false}else if(b.id==="closep")$("player").hidden=true;else if(b.id==="mclose")$("menu").hidden=true;
else if(b.id==="shuf"){shuffle=!shuffle;b.setAttribute("aria-pressed",shuffle);if(NP)Android.nmode(shuffle,repeat)}else if(b.id==="rep"){repeat=!repeat;b.setAttribute("aria-pressed",repeat);if(NP)Android.nmode(shuffle,repeat)}
else if(b.id==="spd"){const s=[1,1.25,1.5,.75],v=s[(s.indexOf(speed())+1)%4];if(NP)Android.nspeed(v);else P.playbackRate=v;b.textContent=v+"×"}
else if(b.id==="fav"){const t=queue[at];if(!t)return;favs=favs.some(f=>f.id===t.id)?favs.filter(f=>f.id!==t.id):[...favs,slim(t)];save("favs",favs);heart();renderLists()}
else if(b.id==="padd"){const n=$("pn").value.trim();if(n&&n!=="Favorit"&&!Object.hasOwn(lists,n)){lists[n]=[];save("lists",lists);$("pn").value="";renderLists()}}});
$("seek").oninput=e=>{if(NP){Android.nseek(e.target.value/1000);return}if(P.duration)P.currentTime=e.target.value/1000*P.duration};
$("eq").oninput=e=>{gains[+e.target.dataset.band]=+e.target.value;save("eqc",gains);applyEq()};
$("q").oninput=e=>{clearTimeout(qt);qt=setTimeout(()=>doSearch(e.target.value),450)};
$("q").onkeydown=e=>{if(e.key==="Enter"){clearTimeout(qt);doSearch($("q").value);e.target.blur()}};
$("cid").value=load("cid","");$("fmt").value=load("fmt","mp32");
$("cid").onchange=()=>save("cid",$("cid").value.trim());$("fmt").onchange=()=>save("fmt",$("fmt").value);
$("tconn").onclick=async()=>{const o=$("tres");o.textContent="Menguji...";const t0=Date.now();try{const d=await aud("/v1/tracks/trending",{limit:3});o.textContent="Terhubung ke "+AH+", "+d.length+" lagu, "+(Date.now()-t0)+" ms."}catch(e){o.textContent="Gagal: "+(e.message||e)}};
$("presets").innerHTML=[...Object.keys(PRE),"Custom"].map(n=>`<button data-preset="${n}" aria-pressed="false">${n}</button>`).join("");
$("sleep").innerHTML=[["0","Mati"],["15","15 menit"],["30","30 menit"],["60","1 jam"]].map(([v,n])=>`<button data-sleep="${v}">${n}</button>`).join("");
$("cover").src=cover("gua");state();renderEq();initHome();tab("home");
if(window.Android&&Android.setEq)Android.setEq(JSON.stringify(gains));eqMark();if(window.Android&&Android.nsync)Android.nsync();
