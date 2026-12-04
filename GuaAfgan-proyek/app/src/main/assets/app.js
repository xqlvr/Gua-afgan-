const $=i=>document.getElementById(i);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const BLANK="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#3a1c22"/><circle cx="50" cy="50" r="27" fill="#ff7a59"/><circle cx="50" cy="50" r="8" fill="#3a1c22"/></svg>');
/* sampul bawaan: gambar buatan sendiri, warna dan bentuk mengikuti judul */
function cover(key){let h=2166136261;for(const c of key)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
h^=h>>>16;h=Math.imul(h,0x85ebca6b)>>>0;h^=h>>>13;h=Math.imul(h,0xc2b2ae35)>>>0;h=(h^h>>>16)>>>0;
const P=[["#16323f","#ff7a59","#f4c98b"],["#2c1830","#e8557a","#ffb4a2"],["#10352c","#5fd3a6","#e9f2b8"],["#1c2447","#6fa8ff","#cfe0ff"],["#3a2312","#f2a93b","#ffe3ae"],["#2b2b31","#d9d4c7","#ff7a59"]][h%6],n=(h>>>8)%3,x=30+(h>>>12)%40;
const shape=n===0?`<circle cx="${x}" cy="44" r="27" fill="${P[1]}"/><path d="M0 66Q30 52 55 68T100 62V100H0Z" fill="${P[2]}" opacity=".85"/>`:n===1?[38,29,20,11].map((r,i)=>`<circle cx="50" cy="50" r="${r}" fill="${i%2?P[0]:P[1]}"/>`).join("")+`<circle cx="50" cy="50" r="4" fill="${P[2]}"/>`:[0,1,2,3,4,5,6].map(i=>{const v=18+((h>>>(i*3))%48);return`<rect x="${14+i*11}" y="${50-v/2}" width="7" height="${v}" rx="3.5" fill="${i%2?P[2]:P[1]}"/>`}).join("");
return"data:image/svg+xml,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="500" height="500"><rect width="100" height="100" fill="${P[0]}"/>${shape}</svg>`)}
/* Pencarian cover otomatis lagu lokal melalui MusicBrainz + Cover Art Archive.
   Antrian menjaga batas MusicBrainz: maksimal satu permintaan pencarian per detik. */
let rT,sT;const later=()=>{clearTimeout(rT);rT=setTimeout(()=>{renderLocal();renderLists()},250)};
let autoArtCache=load("autoArtCache",{});function saveArt(){clearTimeout(sT);sT=setTimeout(()=>save("autoArtCache",autoArtCache),1500)}const artPending=new Set(),artQueue=[];let artWorker=false,lastMbCall=0;
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
function tokenScore(a,b){const x=norm(a).split(" ").filter(Boolean),y=new Set(norm(b).split(" ").filter(Boolean));if(!x.length||!y.size)return 0;return x.filter(v=>y.has(v)).length/Math.max(x.length,y.size)}
function findOnlineCover(t){if(!t||t.hasArt||autoArtCache[t.id]!==undefined||artPending.has(t.id)||artQueue.length>150)return;artPending.add(t.id);artQueue.push(t);runArtQueue()}
async function runArtQueue(){if(artWorker)return;artWorker=true;while(artQueue.length){const t=artQueue.shift();try{
 if(!navigator.onLine)throw 0;
 const wait=Math.max(0,1100-(Date.now()-lastMbCall));if(wait)await new Promise(r=>setTimeout(r,wait));lastMbCall=Date.now();
 const cleanTitle=String(t.title).replace(/["\\]/g," "),cleanArtist=String(t.artist).replace(/["\\]/g," ");const query=norm(t.artist)==="artis tidak diketahui"?`recording:"${cleanTitle}"`:`recording:"${cleanTitle}" AND artist:"${cleanArtist}"`;
 const params=new URLSearchParams({query,fmt:"json",limit:"8"});
 const mb=await(await fetch("https://musicbrainz.org/ws/2/recording/?"+params,{headers:{Accept:"application/json"}})).json();
 let bestRelease=null,bestScore=0;
 for(const r of mb.recordings||[]){const artist=(r["artist-credit"]||[]).map(x=>x.name||x.artist?.name||"").join(" ");const ts=tokenScore(t.title,r.title),as=norm(t.artist)==="artis tidak diketahui"?0.5:tokenScore(t.artist,artist);const score=ts*.78+as*.22;if(ts>=0.6&&as>=0.25&&score>bestScore&&(r.releases||[]).length){bestScore=score;bestRelease=r.releases[0].id}}
 let artwork=null;if(bestRelease){const ca=await fetch("https://coverartarchive.org/release/"+bestRelease,{headers:{Accept:"application/json"}});if(ca.ok){const data=await ca.json();const front=(data.images||[]).find(x=>x.front)|| (data.images||[]).find(x=>(x.types||[]).includes("Front"));artwork=front?.thumbnails?.["500"]||front?.image||null}}
 autoArtCache[t.id]=artwork;saveArt();
 if(artwork){const current=local.find(x=>x.id===t.id);if(current){current.img=artwork;later();if(queue[at]?.id===t.id){$("mart").src=$("cover").src=artwork}}}
 }catch(e){/* Jika jaringan/API gagal, sampul abstrak tetap digunakan. */}finally{artPending.delete(t.id)}}artWorker=false}

let favs=load("favs",[]),lists=load("lists",{}),online=[],local=[],queue=[],at=-1,lrc=[],shuffle=false,repeat=false,sleepT;
const A=new Audio(),B=new Audio();A.preload=B.preload="auto";let P=B; // A: file lokal (bisa equalizer), B: online

/* penyimpanan lagu lokal */
let db;const open=()=>new Promise((ok,no)=>{const r=indexedDB.open("afgan",2);r.onupgradeneeded=()=>{const d=r.result,st=d.objectStoreNames.contains("songs")?r.transaction.objectStore("songs"):d.createObjectStore("songs",{keyPath:"id"});if(!st.indexNames.contains("key"))st.createIndex("key","key")};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=(mode,fn)=>new Promise((ok,no)=>{const t=db.transaction("songs",mode),r=fn(t.objectStore("songs"));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)});
const base=n=>n.replace(/\.[^.]+$/,"").toLowerCase();
async function id3Art(f){try{const h=new Uint8Array(await f.slice(0,10).arrayBuffer());if(String.fromCharCode(h[0],h[1],h[2])!=="ID3"||h[3]<3)return null;
const syn=(b,i)=>b[i]<<21|b[i+1]<<14|b[i+2]<<7|b[i+3];const b=new Uint8Array(await f.slice(10,10+syn(h,6)).arrayBuffer());
for(let i=0;i+10<b.length;){const id=String.fromCharCode(...b.slice(i,i+4)),n=h[3]===4?syn(b,i+4):(b[i+4]<<24|b[i+5]<<16|b[i+6]<<8|b[i+7])>>>0;if(!n)break;
if(id==="APIC"){const d=b.slice(i+10,i+10+n),enc=d[0];let j=1;while(j<d.length&&d[j])j++;const mime=String.fromCharCode(...d.slice(1,j));j+=2;
if(enc===1||enc===2){while(j+1<d.length&&(d[j]||d[j+1]))j+=2;j+=2}else{while(j<d.length&&d[j])j++;j++}return new Blob([d.slice(j)],{type:mime||"image/jpeg"})}i+=10+n}}catch(e){}return null}
async function refresh(){const all=await tx("readonly",s=>s.getAll());local.forEach(t=>{URL.revokeObjectURL(t.url);if(t.img.startsWith("blob:"))URL.revokeObjectURL(t.img)});
local=all.map(s=>({id:s.id,title:s.title,artist:s.artist,url:URL.createObjectURL(s.file),img:s.art?URL.createObjectURL(s.art):(autoArtCache[s.id]||cover(s.id)),hasArt:!!s.art,lyrics:s.lyrics||"",local:true}));renderLocal();renderLists();local.filter(t=>!t.hasArt&&autoArtCache[t.id]===undefined).forEach(t=>findOnlineCover(t))}
async function addSongs(files){for(const f of files){const n=f.name.replace(/\.[^.]+$/,""),p=n.split(" - ");
await tx("readwrite",s=>s.put({id:"L:"+f.name,key:base(f.name),title:p.length>1?p.slice(1).join(" - "):n,artist:p.length>1?p[0]:"Artis tidak diketahui",file:f,art:null}));
const art=await id3Art(f);if(art)await patch(base(f.name),{art})}await refresh()}
async function patch(key,data){const hits=await tx("readonly",s=>s.index("key").getAll(key));let n=0;for(const s of hits||[]){await tx("readwrite",o=>o.put({...s,...data}));n++}return n}
async function attach(files,field){let n=0;for(const f of files)n+=await patch(base(f.name),{[field]:field==="lyrics"?await f.text():f});await refresh();toast("Terpasang di "+n+" lagu"+(n?"":". Samakan nama filenya."))}

/* tampilan daftar */
const store=new Map();
function rows(list,name){if(!list.length)return"";store.set(name,list);return list.map((t,i)=>`<div class="tr"><button class="go" data-play="${esc(name)}" data-i="${i}"><img class="art" alt="" loading="lazy" decoding="async" src="${esc(t.th||t.img||cover(t.id))}"><span><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span></button><button class="more" data-more="${esc(name)}" data-i="${i}" aria-label="Opsi lagu">•••</button></div>`).join("")}
function renderLocal(){const q=$("fq").value.toLowerCase();$("local").innerHTML=rows(local.filter(t=>(t.title+t.artist).toLowerCase().includes(q)),"local")||`<div class="card">Belum ada lagu. Tekan <b>Tambah lagu</b> untuk memasukkan MP3, FLAC, atau WAV.</div>`}
const resolve=t=>t.lib?libTrack(t.mid):t.local?local.find(x=>x.id===t.id):t;
const slim=t=>t.lib?{id:t.id,lib:true,mid:t.mid,title:t.title,artist:t.artist}:t.local?{id:t.id,local:true,title:t.title,artist:t.artist}:t;
function renderLists(){const all={"Favorit":favs,...lists};$("lists").innerHTML=Object.entries(all).map(([n,l])=>{const items=l.map(resolve).filter(Boolean);return`<h2>${esc(n)}</h2>${rows(items,"pl:"+n)||'<p class="m">Masih kosong. Tambahkan lewat tombol ••• di lagu.</p>'}<div class="chips"><button data-exp="m3u" data-n="${esc(n)}">Ekspor M3U</button><button data-exp="csv" data-n="${esc(n)}">Ekspor CSV</button>${n!=="Favorit"?`<button data-del="${esc(n)}">Hapus playlist</button>`:""}</div>`}).join("")}

/* Jamendo */
async function search(extra){const id=$("cid").value.trim();if(!id){$("st").textContent="Isi Client ID Jamendo di tab Atur untuk memutar musik online.";return}
$("st").textContent="Mencari...";const p=new URLSearchParams({client_id:id,format:"json",limit:"40",include:"lyrics",audioformat:$("fmt").value,imagesize:"500",...extra});
try{const j=await(await fetch("https://api.jamendo.com/v3.0/tracks/?"+p)).json();if(j.headers.status!=="success")throw Error(j.headers.error_message);
online=j.results.map(r=>({id:"J:"+r.id,title:r.name,artist:r.artist_name,url:r.audio,img:r.image||cover("J:"+r.id),lyrics:r.lyrics||"",link:r.shareurl}));$("st").textContent=online.length?"":"Tidak ada hasil.";$("online").innerHTML=rows(online,"online")}
catch(e){$("st").textContent="Gagal mengambil lagu. Cek internet dan Client ID. "+(e.message||"")}}

/* pemutar */
function parseLrc(s){const out=[];for(const line of s.split(/\r?\n/)){const m=[...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];if(!m.length)continue;const text=line.replace(/\[[^\]]*\]/g,"").trim();for(const x of m)out.push([+x[1]*60+ +x[2],text||"♪"])}return out.sort((a,b)=>a[0]-b[0])}
let NP=false,npl=false;const nat2=()=>!!(window.Android&&Android.nplay);
let skipN=0;
function play(list,i){queue=list;at=i;let t=queue[i];if(t&&t.lib&&!t.title)t=queue[i]=libTrack(t.mid);
if(!t){if(list.length&&++skipN<list.length)return play(list,(i+1)%list.length);skipN=0;return}skipN=0;P.pause();
if(t.lib&&nat2()){const ids=list.filter(x=>x.lib).map(x=>x.mid);NP=true;if(window.Android.playing)Android.playing(false,"");Android.nplay(JSON.stringify(ids),String(t.mid),shuffle,repeat,+($("spd").textContent.replace("×","")));show(t);return}
if(NP){NP=false;if(nat2())Android.nstop()}
const web=t.local||t.lib;P=web?A:B;if(web){if(ctx)ctx.resume();else if(gains.some(g=>g))webEq()}P.src=t.url;P.playbackRate=+($("spd").textContent.replace("×",""));P.play().catch(()=>toast("Lagu ini tidak bisa diputar."));show(t)}
function show(t){lastLine=-1;for(const[i2,v]of[["mt",t.title],["pt",t.title],["ma",t.artist],["pa",t.artist]])$(i2).textContent=v;$("mart").src=$("cover").src=t.img||cover(t.id);
$("plink").hidden=!t.link;if(t.link&&/^https:/.test(t.link))$("plink").href=t.link;$("mini").hidden=false;
lrc=parseLrc(t.lyrics||"");$("lyr").className=lrc.length?"":"plain";$("lyr").innerHTML=lrc.length?lrc.map(l=>`<p>${esc(l[1])}</p>`).join(""):`<p>${esc(t.lyrics||"Lirik belum tersedia.")}</p>`;heart();
if("mediaSession"in navigator)navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:t.artist})}
function step(d,auto){if(!queue.length)return;if(NP){d>0?Android.nnext():Android.nprev();return}if(auto&&repeat){P.currentTime=0;P.play();return}let n=shuffle&&queue.length>1?(at+1+Math.floor(Math.random()*(queue.length-1)))%queue.length:(at+d+queue.length)%queue.length;play(queue,n)}
const toggle=()=>{if(NP){Android.ntoggle();return}if(!P.src)return;if(P.paused){if(P===A&&ctx)ctx.resume();P.play()}else P.pause()};
const fmt=s=>isFinite(s)?Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0"):"0:00";
function state(){const on=NP?npl:!P.paused;$("mplay").textContent=$("pplay").textContent=on?"⏸":"▶";$("player").classList.toggle("paused",!on);if(!NP&&window.Android)Android.playing(on,$("mt").textContent)}
let lastLine=-1;
for(const a of[A,B]){a.onplay=a.onpause=()=>{if(a===P)state()};a.onended=()=>{if(a===P)step(1,true)};
a.ontimeupdate=()=>{if(a!==P)return;$("cur").textContent=fmt(a.currentTime);$("dur").textContent=fmt(a.duration);if(a.duration)$("seek").value=a.currentTime/a.duration*1000;
let k=-1;while(k+1<lrc.length&&lrc[k+1][0]<=a.currentTime)k++;if(lrc.length&&k!==lastLine){const ps=$("lyr").children;[...ps].forEach((p,i)=>p.classList.toggle("on",i===k));if(k!==lastLine&&k>=0&&!$("player").hidden){const r=ps[k].getBoundingClientRect();if(r.top<innerHeight&&r.top>innerHeight*.6)$("player").scrollBy({top:r.height+14,behavior:"smooth"})}lastLine=k}}}
function heart(){const t=queue[at];$("fav").textContent=t&&favs.some(f=>f.id===t.id)?"♥ Favorit":"♡ Favorit"}

/* equalizer hanya untuk file lokal */
const HZ=[60,230,910,3600,14000];let ctx,bands=[],gains=load("eq",[0,0,0,0,0]);
function initEq(){if(ctx)return;ctx=new AudioContext({latencyHint:"playback"});let n=ctx.createMediaElementSource(A);bands=HZ.map((f,i)=>{const b=ctx.createBiquadFilter();b.type=i===0?"lowshelf":i===4?"highshelf":"peaking";b.frequency.value=f;n.connect(b);n=b;return b});pre=ctx.createGain();n.connect(pre);pre.connect(ctx.destination)}
let pre;
function webEq(){if(gains.some(g=>g)||ctx){initEq();ctx.resume();bands.forEach((b,i)=>b.gain.value=gains[i]);pre.gain.value=Math.pow(10,-Math.max(0,...gains)/20)}}
function applyEq(){if(!nat2()||A.getAttribute("src"))webEq();save("eq",gains);if(window.Android&&Android.setEq)Android.setEq(JSON.stringify(gains));eqMark()}
function renderEq(){$("eq").innerHTML=HZ.map((f,i)=>`<label><input type="range" min="-10" max="10" step="1" value="${gains[i]}" data-band="${i}" aria-label="${f} Hz">${f>999?f/1000+"k":f}</label>`).join("")}
const PRE={"Normal":[0,0,0,0,0],"Pop":[-1,2,4,2,-1],"Rock":[5,3,-1,3,5],"Jazz":[3,2,-2,2,4],"Classical":[4,2,-1,3,4],"Acoustic":[3,2,1,2,3],"Asli":[0,0,0,0,0],"Bass":[7,4,0,0,1],"Vokal":[-2,0,3,4,1],"Jernih":[0,-1,0,3,5]};
function eqMark(){const cur=JSON.stringify(gains),any=Object.keys(PRE).some(n=>JSON.stringify(PRE[n])===cur);document.querySelectorAll("#presets button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.preset==="Custom"?!any:JSON.stringify(PRE[b.dataset.preset])===cur))}

/* perpustakaan musik native (MediaStore): daftar virtual, hanya ±30 baris di DOM */
const ROW=68;const L={n:0,q:"",first:-1,last:-1,rows:[],ver:null};let lt;
const nativeLib=()=>!!(window.Android&&Android.tracks);
function libTrack(id){if(!nativeLib())return null;let j;try{j=Android.track(String(id))}catch(e){return null}if(!j)return null;const m=JSON.parse(j);
return{id:"M:"+m.id,lib:true,mid:m.id,title:m.title,artist:m.artist,album:m.album,url:"media/"+m.id,th:"art/"+m.id+"?s=256&m="+m.mod,img:"art/"+m.id+"?s=800&m="+m.mod,lyrics:""}}
function libLayout(){if(!nativeLib())return;L.n=+Android.count(L.q);$("lcount").textContent=L.n?L.n.toLocaleString("id-ID")+" lagu":"";$("lib").style.height=L.n*ROW+"px";L.first=-1;libPaint()}
function libPaint(){const el=$("libin");if(!nativeLib()||$("t-koleksi").hidden||!L.n){el.innerHTML="";L.first=-1;return}
const m=$("main"),top=m.scrollTop-$("lib").offsetTop,first=Math.max(0,Math.floor(top/ROW)-6),cnt=Math.ceil(m.clientHeight/ROW)+12;if(first===L.first&&L.last-first===cnt)return;
L.first=first;L.last=first+cnt;const page=JSON.parse(Android.tracks(first,cnt,L.q));L.rows=page.items;
el.style.transform="translateY("+first*ROW+"px)";
el.innerHTML=page.items.map((t,i)=>{const n=first+i;return`<div class="tr"><button class="go" data-lplay="${n}"><img class="art" alt="" loading="lazy" decoding="async" data-fb="${t.id}" src="art/${t.id}?s=256&amp;m=${t.mod}"><span><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span></button><button class="more" data-lmore="${n}" aria-label="Opsi lagu">•••</button></div>`}).join("")}
function playLib(n){const r=L.rows[n-L.first];if(!r)return;const ids=JSON.parse(Android.ids(L.q));play(ids.map(i=>({id:"M:"+i,lib:true,mid:i})),Math.max(0,ids.indexOf(r.id)))}
function initLib(){if(!nativeLib()){$("lq").hidden=true;return}
let raf=0;$("main").addEventListener("scroll",()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;libPaint()})},{passive:true});addEventListener("resize",libLayout);
$("lq").oninput=e=>{clearTimeout(lt);lt=setTimeout(()=>{L.q=e.target.value;libLayout()},120)};
document.addEventListener("error",e=>{const i=e.target;if(i.tagName==="IMG"&&i.dataset.fb){i.src=cover("M:"+i.dataset.fb);delete i.dataset.fb}},true);
$("perm").hidden=Android.hasPermission();if(!Android.hasPermission())Android.requestPermission();else libLayout();if(Android.nsync)Android.nsync()}
window.nat=m=>{if(m.e==="tr"){if(!NP)return;const i=queue.findIndex(x=>x.mid===m.id);if(i>=0){at=i;let t=queue[i];if(!t.title)t=queue[i]=libTrack(t.mid);if(t)show(t)}}
else if(m.e==="nstate"){npl=m.playing;if(NP)state()}
else if(m.e==="npos"){if(!NP)return;$("cur").textContent=fmt(m.p/1000);$("dur").textContent=fmt(m.d/1000);if(m.d>0)$("seek").value=m.p/m.d*1000}
else if(m.e==="nerr"){if(m.final)toast(m.msg);else $("lcount").textContent=m.msg}
else if(m.e==="eq"){$("eqn").textContent=m.ok?"":"Equalizer perangkat tidak tersedia untuk lagu perangkat."}
else if(m.e==="sync"){if(NP||!m.ids.length)return;P.pause();NP=true;npl=m.playing;queue=m.ids.map(i=>({id:"M:"+i,lib:true,mid:i}));at=Math.max(0,queue.findIndex(x=>x.mid===m.id));const t=queue[at]=libTrack(m.id);
 shuffle=m.shuffle;repeat=m.repeat;$("shuf").setAttribute("aria-pressed",shuffle);$("rep").setAttribute("aria-pressed",repeat);$("spd").textContent=m.speed+"×";if(t)show(t);state()}
else if(m.e==="perm"){$("perm").hidden=m.ok;if(m.ok)libLayout()}
else if(m.e==="lib"){if(L.ver!==m.ver){L.ver=m.ver;$("perm").hidden=true;libLayout()}}
else if(m.e==="libErr"){$("lcount").textContent="Gagal memindai musik."}};

/* menu, ekspor, pesan */
function toast(m){$("mh").textContent="Info";$("mbody").innerHTML=`<p>${esc(m)}</p>`;$("menu").hidden=false}
let target;
function more(t,name){target=t;$("mh").textContent=t.title;$("mbody").innerHTML=`<p class="m">Tambahkan ke</p><div class="chips"><button data-to="">Favorit</button>${Object.keys(lists).map(n=>`<button data-to="${esc(n)}">${esc(n)}</button>`).join("")}</div>${name.startsWith("pl:")?`<button data-rm="${esc(name.slice(3))}">Keluarkan dari playlist ini</button>`:""}${t.local?'<button data-drop="1">Hapus dari koleksi</button>':""}`;$("menu").hidden=false}
function exportList(n,type){const l=(n==="Favorit"?favs:lists[n])||[];if(!l.length)return toast("Playlist masih kosong.");
const line=t=>t.link||(t.lib?t.artist+" - "+t.title:t.local?t.id.slice(2):t.url);const q=v=>'"'+String(v).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"';
const text=type==="m3u"?"#EXTM3U\n"+l.map(t=>`#EXTINF:-1,${t.artist} - ${t.title}\n${line(t)}`).join("\n"):"Judul,Artis,Sumber\n"+l.map(t=>[t.title,t.artist,line(t)].map(q).join(",")).join("\n");
const file=n.replace(/[^\w ]+/g,"")+"."+type;if(window.Android)Android.save(file,text);else{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text]));a.download=file;a.click()}}

/* navigasi */
const TABS=[["online","Online","M12 3a9 9 0 100 18 9 9 0 000-18zm-2 13V8l6 4z"],["koleksi","Koleksi","M9 4v11.3A3.5 3.5 0 1011 18V8h8V4z"],["playlist","Playlist","M3 6h13v2H3zm0 5h13v2H3zm0 5h9v2H3zm15-2l4 3-4 3z"],["atur","Atur","M4 7h9v2H4zm12-2h2v6h-2zm3 2h1v2h-1zM4 15h3v2H4zm5-2h2v6H9zm3 2h8v2h-8z"]];
function tab(k){$("nav").innerHTML=TABS.map(([i,n,d])=>`<button data-tab="${i}" aria-current="${i===k}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg>${n}</button>`).join("");for(const[i]of TABS)$("t-"+i).hidden=i!==k;$("main").scrollTop=0;if(k==="playlist")renderLists();if(k==="koleksi")libLayout();if(k==="online"&&!tab.o){tab.o=1;search({order:"popularity_week"})}}
document.addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
if(d.tab)tab(d.tab);else if(d.pick)$(d.pick).click();else if(d.play)play(store.get(d.play).slice(),+d.i);else if(d.more)more(store.get(d.more)[+d.i],d.more);
else if(d.lplay!==undefined)playLib(+d.lplay);else if(d.lmore!==undefined){const r=L.rows[+d.lmore-L.first],t=r&&libTrack(r.id);if(t)more(t,"lib")}else if(b.id==="grant"){window.Android&&Android.requestPermission()}
else if(d.step)step(+d.step);else if(d.genre){$("q").value="";search({tags:d.genre,order:"popularity_total"})}
else if(d.to!==undefined){const l=d.to?lists[d.to]:favs;if(!l.some(x=>x.id===target.id))l.push(slim(target));save("favs",favs);save("lists",lists);$("menu").hidden=true;renderLists();heart()}
else if(d.rm){if(d.rm==="Favorit")favs=favs.filter(x=>x.id!==target.id);else lists[d.rm]=lists[d.rm].filter(x=>x.id!==target.id);save("favs",favs);save("lists",lists);$("menu").hidden=true;renderLists()}
else if(d.drop){await tx("readwrite",s=>s.delete(target.id));$("menu").hidden=true;await refresh()}
else if(d.exp)exportList(d.n,d.exp);else if(d.del){delete lists[d.del];save("lists",lists);renderLists()}
else if(d.preset){gains=[...(d.preset==="Custom"?load("eqc",[0,0,0,0,0]):PRE[d.preset])];renderEq();applyEq()}
else if(d.sleep){clearTimeout(sleepT);[...$("sleep").children].forEach(x=>x.setAttribute("aria-pressed",x===b&&d.sleep!=="0"));if(+d.sleep)sleepT=setTimeout(()=>P.pause(),d.sleep*60000);if(nat2())Android.nsleep(+d.sleep)}
else if(b.id==="mplay"||b.id==="pplay")toggle();else if(b.id==="openp"){$("player").hidden=false}else if(b.id==="closep")$("player").hidden=true;else if(b.id==="mclose")$("menu").hidden=true;
else if(b.id==="shuf"){shuffle=!shuffle;b.setAttribute("aria-pressed",shuffle);if(NP)Android.nmode(shuffle,repeat)}else if(b.id==="rep"){repeat=!repeat;b.setAttribute("aria-pressed",repeat);if(NP)Android.nmode(shuffle,repeat)}
else if(b.id==="spd"){const s=[1,1.25,1.5,.75],v=s[(s.indexOf(+b.textContent.replace("×",""))+1)%4];P.playbackRate=v;if(NP)Android.nspeed(v);b.textContent=v+"×"}
else if(b.id==="fav"){const t=queue[at];if(!t)return;favs=favs.some(f=>f.id===t.id)?favs.filter(f=>f.id!==t.id):[...favs,slim(t)];save("favs",favs);heart();renderLists()}
else if(b.id==="padd"){const n=$("pn").value.trim();if(n&&n!=="Favorit"&&!Object.hasOwn(lists,n)){lists[n]=[];save("lists",lists);$("pn").value="";renderLists()}}});
$("seek").oninput=e=>{if(NP){Android.nseek(e.target.value/1000);return}if(P.duration)P.currentTime=e.target.value/1000*P.duration};
$("eq").oninput=e=>{gains[+e.target.dataset.band]=+e.target.value;save("eqc",gains);applyEq()};
$("q").onkeydown=e=>{if(e.key==="Enter"){search({search:$("q").value});e.target.blur()}};
$("fq").oninput=renderLocal;
for(const[id,fn]of[["fa",addSongs],["fl",f=>attach(f,"lyrics")],["fc",f=>attach(f,"art")]])$(id).onchange=async e=>{try{await fn([...e.target.files])}catch(x){toast("Gagal menyimpan. Mungkin memori HP penuh.")}e.target.value=""};
$("fv").onchange=e=>{const f=e.target.files[0];if(!f)return;P.pause();const v=$("vid");URL.revokeObjectURL(v.src);v.src=URL.createObjectURL(f);v.hidden=false;v.play().catch(()=>{})};
$("vid").onplay=()=>P.pause();
$("cid").value=load("cid","");$("fmt").value=load("fmt","mp32");
$("cid").onchange=()=>{save("cid",$("cid").value.trim());search({order:"popularity_week"})};$("fmt").onchange=()=>save("fmt",$("fmt").value);
$("genres").innerHTML=["pop","rock","hiphop","jazz","lofi","acoustic","electronic"].map(g=>`<button data-genre="${g}">${g}</button>`).join("");
$("presets").innerHTML=[...Object.keys(PRE),"Custom"].map(n=>`<button data-preset="${n}" aria-pressed="false">${n}</button>`).join("");
$("sleep").innerHTML=[["0","Mati"],["15","15 menit"],["30","30 menit"],["60","1 jam"]].map(([v,n])=>`<button data-sleep="${v}">${n}</button>`).join("");
$("cover").src=BLANK;renderEq();initLib();tab("koleksi");
if(window.Android&&Android.setEq)Android.setEq(JSON.stringify(gains));eqMark();
open().then(async d=>{db=d;await refresh();if(gains.some(g=>g))applyEq()}).catch(()=>$("local").textContent="Penyimpanan tidak tersedia.");
