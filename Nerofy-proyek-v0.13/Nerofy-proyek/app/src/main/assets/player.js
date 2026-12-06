"use strict";
/* ===== pemutar ===== */
const B=new Audio();B.preload="auto";   // cadangan untuk browser biasa; di aplikasi semua lewat ExoPlayer native
let posAt=0,shuffle=false,repeat=2,curDur=0,ctxLabel="",lrc=[],lastLine=-1,lyrFor="",playSeq=0,seeking=false,sleepT,sleepMin=0,pitch=1,qOrder=null,lastSync=0;
/* repeat: 0 mati, 1 satu lagu, 2 semua (sama dengan nilai Player.REPEAT_MODE_* di Android). pitch: 1 = normal, 2^(n/12) = naik n semitone.
   qOrder: urutan "lagu berikutnya" dari native (indeks antrean) saat mode acak. */
const speedV=()=>+$("spd").dataset.spd||1; // bukan data-v: atribut itu dipakai tombol pindah tampilan
const playerOpen=()=>$("player").classList.contains("on");
const pitchSemi=()=>Math.round(12*Math.log(pitch)/Math.log(2));
const pack=t=>{const o={id:t.id,url:streamUrl(t),title:t.title,artist:t.artist,img:t.local||!t.img||t.img.startsWith("data:")?"":t.img};if(t.local)o.local=true;return o};
const saveQ=()=>save("queue",queue.filter(okT).slice(0,500).map(slim));
function addHist(t){if(t.local)return;const h=load("hist",[]).filter(x=>x.id!==t.id);h.unshift(slim(t));save("hist",h.slice(0,30));
const pc=load("plays",{}),e=pc[t.id]||{n:0};e.t=slim(t);e.n++;pc[t.id]=e;const ks=Object.keys(pc);if(ks.length>150)for(const k of ks.sort((a,b)=>pc[a].n-pc[b].n).slice(0,40))delete pc[k];save("plays",pc);if(typeof fillQuick==="function"&&$("s-quick"))fillQuick()}
function markNow(){document.querySelectorAll("[data-rid]").forEach(e=>e.classList.toggle("now",e.dataset.rid===nowId))}
const fillLazy=t=>{if(t&&t.lazy){try{Object.assign(t,mapL(JSON.parse(Android.track(t.id))),{lazy:false})}catch(e){}}return t};
const setTint=c=>document.documentElement.style.setProperty("--tint",c);
function setModes(){$("shuf").setAttribute("aria-pressed",shuffle);const r=$("rep");r.setAttribute("aria-pressed",repeat!==0);r.dataset.m=repeat;r.setAttribute("aria-label",["Jangan ulangi","Ulangi satu lagu","Ulangi semua"][repeat]||"Ulangi")}

async function play(list,i,label){const t0=list[i];if(!t0)return;const q=list.slice();queue=q;at=i;ctxLabel=label||"";buf=true;qOrder=null;
show(t0);state();const my=++playSeq;
if(spOn()){const r=await spPlayList(q,i,my);if(r!==false)return}
spLeave();
if(hasNative()){let sent=false;
 await Promise.race([Promise.all(q.slice(i,i+10).map(async(t,k)=>{const u=await fullOf(t);if(!sent)q[i+k]=u})),sleep(3200)]);sent=true;
 if(my!==playSeq)return;NP=true;B.pause();
 Android.nplayUrls(JSON.stringify(q.map(pack)),q[i].id,shuffle,repeat,speedV(),pitch);saveQ();state();markNow();return}
NP=false;B.src=streamUrl(t0);B.playbackRate=speedV();B.play().catch(()=>snack("Lagu ini tidak bisa diputar."))}
function playLocal(startId,shuf){if(!hasLocal())return;spLeave();let ids;try{ids=JSON.parse(Android.ids(LOC.q))}catch(e){return}if(!ids.length)return;
if(shuf!==undefined){shuffle=!!shuf;setModes()}
const by=new Map(LOC.items.map(x=>[x.id,x]));queue=ids.map(id=>by.get(String(id))||{id:String(id),local:true,lazy:true,title:"",artist:""});
const sid=startId||String(ids[shuffle?Math.random()*ids.length|0:0]);at=Math.max(0,queue.findIndex(x=>x.id===sid));ctxLabel="Di perangkat";buf=true;NP=true;qOrder=null;++playSeq;
Android.nplay(JSON.stringify(ids),sid,shuffle,repeat,speedV(),pitch);show(queue[at]);state()}
function playList(name,i,shuf){const l=store.get(name);if(!l||!l.length)return;
if(shuf!==undefined){shuffle=!!shuf;setModes()}
const label=name.startsWith("pl:")?plTitle(name.slice(3)):name==="chart"||name==="mood:top"?"Top 50 Indonesia":name==="viral"||name==="mood:viral"?"Viral di TikTok":name==="foryou"?"Untuk Kamu":name.startsWith("alb:")?"Album":name==="hist"?"Riwayat":name==="top"?"Teratas":name==="res"?"Hasil pencarian":name.startsWith("mood:")?(PLS.find(d=>d.id===name.slice(5))||{}).name:name.startsWith("pd:")?(PLS.find(d=>d.id===name.slice(3))||{}).name:name.startsWith("art:")?name.slice(4):"";
play(l,shuf&&i===0?Math.floor(Math.random()*l.length):i,label)}

function show(t){fillLazy(t);nowId=t.id;lastLine=-1;
$("mt").textContent=$("pt").textContent=t.title;$("ma").textContent=$("pa").textContent=t.artist;
$("cover").dataset.fb=t.id;$("cover").src=huge(t);$("pbg").style.setProperty("--cv",`url("${thumb(t).replace(/"/g,"%22")}")`);$("mart").dataset.fb=t.id;$("mart").src=thumb(t);
$("pctx").textContent=ctxLabel||(t.local?"Di perangkat":"Nerofy");$("mini").hidden=false;
heart();markNow();addHist(t);setPos(0,0);loadLyrics(t);nextLabel();requestAnimationFrame(marquee);
if(playerOpen()&&$("player").dataset.v==="queue")renderQueue();
if(vOn())vRenderNow();tintOf(t).then(c=>{if(nowId===t.id)setTint(c)});
if("mediaSession"in navigator)try{navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:t.artist,artwork:t.img?[{src:t.img,sizes:"600x600"}]:[]})}catch(e){}}
/* judul panjang di pemutar penuh berjalan pelan ke kiri lalu kembali */
function marquee(){const h=$("pt");if(!h)return;h.classList.remove("mq");const over=h.scrollWidth-h.clientWidth;
if(over>8){h.style.setProperty("--mdi",-(over+14)+"px");h.style.setProperty("--md",(over/26+7).toFixed(1)+"s");void h.offsetWidth;h.classList.add("mq")}}
function nextLabel(){const u=upcoming(),n=u.length?queue[u[0]]:null;$("svn").innerHTML=n?`Berikutnya: <b>${esc(n.title||"Tanpa judul")}</b> · ${esc(n.artist||"")}`:""}
function step(d,auto){if(!queue.length)return;if(SPM){d>0?spNext():spPrev();return}if(NP){d>0?Android.nnext():Android.nprev();return}
if(auto&&repeat===1){B.currentTime=0;B.play();return}
const edge=d>0?at+d>=queue.length:at+d<0;if(auto&&repeat===0&&edge)return; // antrean habis dan "ulangi" mati: berhenti
const n=shuffle&&queue.length>1?(at+1+Math.floor(Math.random()*(queue.length-1)))%queue.length:(at+d+queue.length)%queue.length;play(queue,n,ctxLabel)}
const toggle=()=>{if(SPM){spToggle();return}if(NP){Android.ntoggle();return}if(!B.src)return;B.paused?B.play():B.pause()};
function state(){const on=(NP||SPM)?npl:!B.paused;const ico=buf&&!on?SPIN:on?ic("pause"):ic("play");
$("mplay").innerHTML=ico;$("pplay").innerHTML=ico;$("vplay").innerHTML=ico;$("mini").classList.toggle("playing",on);$("player").classList.toggle("paused",!on);
if(!on)vuRest();
if(!NP&&!SPM&&window.Android&&Android.playing)Android.playing(on,$("mt").textContent)}
function setPos(p,d){curPos=p;posAt=performance.now();curDur=d||0;$("cur").textContent=fmt(p);$("dur").textContent=fmt(d);const f=d>0?Math.min(1,p/d):0;
if(!seeking){$("seek").value=f*1000;$("seek").style.setProperty("--p",f*100+"%")}$("mprog").firstChild.style.width=f*100+"%";vProg(f);lyricTick(p)}
function seekTo(sec){if(curDur<=0)return;if(SPM)spSeek(sec*1000);else if(NP)Android.nseek(sec/curDur);else if(B.duration)B.currentTime=sec}
function heart(){const t=queue[at];const on=isFav(t);$("fav").innerHTML=ic(on?"heart":"heart0");$("fav").classList.toggle("on",on)}
B.onplay=B.onpause=()=>{buf=false;state()};B.onwaiting=()=>{buf=true;state()};
B.onended=()=>{if(sleepMin===-1){setSleep(0);return}step(1,true)};
B.onerror=()=>{buf=false;state();snack("Lagu ini tidak bisa diputar.")};B.ontimeupdate=()=>{if(!NP)setPos(B.currentTime,B.duration)};

/* ===== kecepatan dan nada ===== */
function speedUi(v,p){if(v!==undefined)$("spd").dataset.spd=v;if(p!==undefined)pitch=p;const n=pitchSemi();
$("spd").innerHTML=`<b style="font-size:16px;line-height:22px">${speedV()}×${n?" "+(n>0?"+":"")+n:""}</b>Kecepatan`}
function setSpeed(v){if(![0.5,0.75,1,1.25,1.5,2].includes(v))v=1;save("speed",v);speedUi(v);sendParams()}
function setPitch(p){pitch=Math.max(.5,Math.min(2,+p||1));save("pitch",pitch);speedUi(undefined);sendParams()}
function sendParams(){if(SPM)return;if(NP){if(hasNative())Android.nparams(speedV(),pitch)}else B.playbackRate=speedV()}
function speedSheet(){const sc=[0.5,0.75,1,1.25,1.5,2],pc=[-4,-2,0,2,4],n=pitchSemi();
openSheet(`<h3>Kecepatan dan nada</h3><div class="sheetgrp"><b>Kecepatan</b><div class="pills">${sc.map(v=>`<button data-speed="${v}" aria-pressed="${speedV()===v}">${v}×</button>`).join("")}</div></div>
<div class="sheetgrp"><b>Nada (semitone)</b><div class="pills">${pc.map(s=>`<button data-pitch="${2**(s/12)}" aria-pressed="${n===s}">${s>0?"+":""}${s}</button>`).join("")}</div></div>
<div class="sheetgrp"><p class="m">Nada menggeser tinggi suara tanpa mengubah tempo, misalnya untuk menyesuaikan kunci saat bermain musik. Lagu resolusi tinggi (24/32-bit) mungkin tetap berbunyi normal.</p><button class="btn g" data-spreset="1" style="margin-top:10px">${ic("repeat")}Kembalikan normal</button></div>`)}

/* ===== spektrum: data sungguhan dari audio (kejadian "vu" dari Android) ===== */
const VUG=[[0,1,2,3],[4,5,6],[7,8,9],[10,11,12,13,14],[15,16,17,18,19,20,21,22,23]]; // 24 pita frekuensi jadi 5 bar mini player
let vuMini=[],vuSpec=[],vuOn=false;
const vc=(x,e)=>Math.pow(Math.max(0,Math.min(1,x/100)),e);
function vuRest(){for(const set of[vuMini,vuSpec])for(const el of set)el.style.height="";vuOn=false;
if($("player")&&$("player").dataset.v==="queue")document.querySelectorAll(".qnow i").forEach(el=>el.style.height="")}
function vuDraw(m){const v=String(m.b||"").split(",").map(Number);if(v.length!==24)return;
if(!vuMini.length){vuMini=[...document.querySelectorAll("#mini .eqb i")];vuSpec=[...document.querySelectorAll("#svbars i")]}if(!vuMini.length)return;
vuMini.forEach((el,i)=>{const g=VUG[i];let s=0;for(const k of g)s+=v[k]||0;el.style.height=(3+15*vc(s/g.length,1.5)).toFixed(1)+"px"});
for(let i=0;i<24&&i<vuSpec.length;i++)vuSpec[i].style.height=`calc(3px + ${(100*vc(v[i],1.3)).toFixed(1)}%)`;
if(!vuOn){vuOn=true;markNow()}
if($("player").dataset.v==="queue")document.querySelectorAll(".qnow i").forEach((el,i)=>{el.style.height=(4+8*vc(v[[2,12,18][i]]||0,1.3)).toFixed(1)+"px"})}

/* ===== lirik ===== */
async function loadLyrics(t){if(lyrFor===t.id)return;lyrFor=t.id;lrc=[];lastLine=-1;$("lyl").textContent=$("svl").textContent="";
const L=$("lyrs");L.className="";L.innerHTML='<p class="none">Memuat lirik...</p>';
let r=null;try{r=await fetchLrc(t)}catch(e){}
if(lyrFor!==t.id)return;
const syn=r?.syncedLyrics?parseLrc(r.syncedLyrics):[];
lyText=r?.plainLyrics||(syn.length?syn.map(x=>x[1]).join("\n"):"");
if(syn.length){lrc=syn;L.innerHTML=syn.map((x,i)=>`<p data-ly="${i}">${esc(x[1])}</p>`).join("")}
else if(r?.plainLyrics){L.className="plain";L.innerHTML=r.plainLyrics.split(/\n{2,}/).map(b=>`<p>${esc(b).replace(/\n/g,"<br>")}</p>`).join("")}
else L.innerHTML='<p class="none">Lirik belum tersedia untuk lagu ini.</p>';vOnLyrics();setTimeout(lyNext,1500)}
const lyDef=(L,d)=>(L&&L.length>2&&d>0&&d<=45)?L[Math.floor(L.length*.4)][0]:0;
const lyOff=()=>{const v=load("lyoff",{})[nowId];return v!==undefined?v:lyDef(lrc,curDur)};let lySize=load("lysz",1),lyText="";
function lyricTick(s){s+=lyOff();if(!lrc.length)return;let k=-1;while(k+1<lrc.length&&lrc[k+1][0]<=s)k++;if(k===lastLine)return;lastLine=k;
const ps=$("lyrs").children;if(ps.length!==lrc.length)return;[...ps].forEach((p,i)=>{p.classList.toggle("on",i===k);if(i!==k)p.style.animation=""});
if(k>=0){const t0=lrc[k][0],t1=lrc[k+1]?lrc[k+1][0]:t0+4,d=Math.min(9,Math.max(1,t1-t0));ps[k].style.animation=`fillk ${d}s linear ${-Math.max(0,s-t0)}s forwards`}
const line=k>=0?lrc[k][1]:"";$("lyl").textContent=line;$("svl").textContent=line;
if(k>=0&&playerOpen()&&$("player").dataset.v==="lyrics"){const L=$("lyrs");L.scrollTo({top:ps[k].offsetTop-L.clientHeight*.32,behavior:"smooth"})}}

/* ===== tampilan pemutar: sampul, lirik, spektrum, antrean ===== */
function setView(v){const p=$("player");if(p.dataset.v===v)v="cover";p.dataset.v=v;
$("bl").setAttribute("aria-pressed",v==="lyrics");$("bsp").setAttribute("aria-pressed",v==="spec");$("bv").setAttribute("aria-pressed",v==="video");if(v==="video")requestAnimationFrame(vStart);else vStop();$("bq").setAttribute("aria-pressed",v==="queue");
if(v==="queue")renderQueue();if(v==="lyrics"){lastLine=-2;lyricTick(curPos);const L=$("lyrs");if(lastLine>=0&&L.children[lastLine])L.scrollTop=L.children[lastLine].offsetTop-L.clientHeight*.32}}
function renderQueue(){const v=$("qv");
if(SPM){const from=Math.max(0,at-3),win=queue.slice(from,from+80).map(fillLazy);store.set("queue",win);
v.innerHTML=`<div class="sh" style="margin-top:6px"><h2>Antrean</h2><small>${queue.length} lagu</small></div>`+win.map((t,i)=>row(t,"queue",i)).join("");return}
const up=upcoming(),prev=shuffle?[]:queue.map((_,i)=>i).filter(i=>i<at).reverse(),cur=queue[at];
let html=`<div class="qhead"><h2>Antrean</h2><small>${queue.length} lagu</small></div>`;
if(cur){const t=fillLazy(cur);html+=`<div class="tr cur" data-rid="${esc(t.id)}"><span class="qnow" aria-hidden="true"><i></i><i></i><i></i></span><button class="go" data-qplay="${at}">${img(t,"art")}<span class="tt"><b>${esc(t.title||"Tanpa judul")}</b><small>Sedang diputar · ${esc(t.artist||"")}</small></span></button></div>`}
html+=`<div class="qsec">Berikutnya · ${up.length}</div>`+(up.length?up.map((k,i)=>{const t=fillLazy(queue[k]);
return`<div class="tr" data-rid="${esc(t.id)}"><button class="go" data-qplay="${k}">${img(t,"art")}<span class="tt"><b>${esc(t.title||"Tanpa judul")}</b><small>${esc(t.artist||"")}</small></span></button><span class="qed"><button data-qup="${k}" aria-label="Naikkan ${esc(t.title||"")}"${i===0?" disabled":""}>${ic("up")}</button><button data-qdown="${k}" aria-label="Turunkan ${esc(t.title||"")}"${i===up.length-1?" disabled":""}>${ic("down")}</button><button class="del" data-qdel="${k}" aria-label="Keluarkan ${esc(t.title||"")} dari antrean">${ic("close")}</button></span></div>`}).join(""):`<p class="m" style="margin:10px 6px 0">Antrean masih kosong. Ketuk titik tiga pada lagu mana pun, lalu pilih "Putar berikutnya" atau "Tambah ke antrean".</p>`);
if(prev.length)html+=`<div class="qsec">Sebelumnya · ${prev.length}</div>`+prev.map(k=>{const t=fillLazy(queue[k]);return`<div class="tr" data-rid="${esc(t.id)}"><button class="go" data-qplay="${k}">${img(t,"art")}<span class="tt"><b>${esc(t.title||"Tanpa judul")}</b><small>${esc(t.artist||"")}</small></span></button></div>`}).join("");
if(up.length)html+=`<button class="btn" data-qclear="1" style="display:flex;margin:14px auto 0">${ic("close")}Kosongkan antrean</button>`;
v.innerHTML=html}
function openPlayer(){$("player").classList.add("on");if($("player").dataset.v==="lyrics")setView("lyrics")}
function closePlayer(){vStop();$("player").classList.remove("on");$("player").style.transform=""}

/* ===== timer tidur ===== */
/* min > 0: berhenti setelah sekian menit; -1: berhenti setelah lagu yang sedang diputar selesai; 0: mati */
function setSleep(min){clearTimeout(sleepT);sleepMin=min;if(min>0&&(!NP||SPM))sleepT=setTimeout(()=>{SPM?spPause():B.pause();setSleep(0)},min*60000);
if(window.Android&&Android.nsleep)Android.nsleep(min);
document.querySelectorAll("#sleep button").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.sleep===min&&min!==0));
$("bs").setAttribute("aria-pressed",min!==0);$("bs").lastChild.textContent=min===-1?"Akhir lagu":min>0?min+" mnt":"Timer";
if(min)snack(min===-1?"Musik berhenti setelah lagu ini selesai":"Musik berhenti dalam "+min+" menit")}

/* ===== kejadian dari Android ===== */
/* Antrean di JS salinan dari antrean native. Bila jumlahnya berbeda (mis. lagu lokal dihapus dari penyimpanan), minta ulang isi antrean. */
function resync(){if(!hasNative()||!Android.nsync)return;const t=Date.now();if(t-lastSync<2500)return;lastSync=t;Android.nsync()}
function adoptNative(m){if(!m||!m.sids||!m.sids.length)return;
const mp=new Map(load("queue",[]).map(x=>[x.id,x])),old=new Map(queue.map(x=>[x.id,x]));
queue=m.sids.map(s=>old.get(s)||mp.get(s)||(/^\d+$/.test(s)?{id:s,local:true,lazy:true,title:"",artist:""}:{id:s,title:"Tanpa judul",artist:"Nerofy"}));
NP=true;npl=m.playing;at=Math.max(0,queue.findIndex(x=>x.id===m.sid));shuffle=!!m.shuffle;repeat=[0,1,2].includes(m.repeat)?m.repeat:0;
setModes();speedUi(m.speed||1,m.pitch||1);if(typeof fxAdopt==="function")fxAdopt(m.bass,m.space);
if(!(queue[at]&&queue[at].id===nowId))show(queue[at]);else nextLabel();state()}
window.nat=m=>{if(m.e==="tr"){if(!NP)return;const i=queue.findIndex(x=>x.id===m.sid);if(i>=0){at=i;if(m.sid!==nowId)show(queue[i]);else nextLabel()}else resync()}
else if(m.e==="nstate"){npl=m.playing;buf=!!m.pw&&!m.playing&&m.st===2;if(NP)state()}
else if(m.e==="npos"){if(NP)setPos(m.p/1000,m.d/1000)}
else if(m.e==="nerr"){buf=false;state();snack(m.msg)}
else if(m.e==="vu"){if(NP)vuDraw(m)}
else if(m.e==="nq"){qOrder=Array.isArray(m.o)?m.o:null;if(NP){if(m.n!==queue.length)resync();else{if(m.cur!==at&&queue[m.cur]&&queue[m.cur].id===nowId)at=m.cur;if(playerOpen()&&$("player").dataset.v==="queue")renderQueue()}}}
else if(m.e==="eq"){$("eqn").textContent=m.ok?"Berlaku untuk semua lagu, online maupun di perangkat.":"Equalizer tidak didukung perangkat ini."}
else if(m.e==="sp"){spAuthDone(m)}
else if(m.e==="perm"){if(libTab==="loc")renderLibrary()}
else if(m.e==="lib"){if(libTab==="loc"&&!$("t-library").hidden&&$("lrows"))loadLocal(true)}
else if(m.e==="sync"){adoptNative(m)}};

function lyTool(a){const L=$("lyrs");if(a==="st"){lyStyle(true);return}
if(a==="sz-"||a==="sz+"){lySize=Math.min(1.6,Math.max(.75,lySize+(a==="sz+"?.1:-.1)));save("lysz",lySize);L.style.setProperty("--ls",lySize);return}
if(a==="off-"||a==="off+"){const o=load("lyoff",{});o[nowId]=Math.round(((o[nowId]||0)+(a==="off+"?.5:-.5))*10)/10;const ks=Object.keys(o);if(ks.length>200)delete o[ks[0]];save("lyoff",o);snack("Lirik "+(o[nowId]>=0?"+":"")+o[nowId].toFixed(1)+" detik");lastLine=-2;lyricTick(curPos-lyOff()+lyOff());return}
if(a==="copy"){if(!lyText)return snack("Belum ada lirik untuk disalin");if(window.Android&&Android.copy)Android.copy(lyText);else navigator.clipboard&&navigator.clipboard.writeText(lyText).catch(()=>{});snack("Lirik disalin")}}

const lyNext=()=>{const u=upcoming(),n=u.length?queue[u[0]]:null;if(n&&n.id!==nowId&&!n.local)fetchLrc(n).catch(()=>{})};
function lySync(i){const o=load("lyoff",{});o[nowId]=Math.round((lrc[i][0]-(typeof vEst==="function"?vEst():curPos)-.12)*10)/10;const ks=Object.keys(o);if(ks.length>200)delete o[ks[0]];save("lyoff",o);lastLine=-2;lyricTick(curPos);snack("Lirik disinkronkan ke baris ini")}
