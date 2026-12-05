"use strict";
/* ===== Pulau dinamis, gaya lirik, Mashup ===== */
const playingNow=()=>(NP||SPM)?npl:!B.paused;
/* ---------- gaya lirik ---------- */
const LST=[["classic","Klasik"],["center","Tengah"],["poster","Poster"],["neon","Neon"]];let lst=load("lst","classic");
function lyStyle(next){if(next){const i=LST.findIndex(x=>x[0]===lst);lst=LST[(i+1)%LST.length][0];save("lst",lst);snack("Gaya lirik: "+LST.find(x=>x[0]===lst)[1])}
if(!LST.some(x=>x[0]===lst))lst="classic";$("lyrs").dataset.st=lst;$("lst").textContent=LST.find(x=>x[0]===lst)[1];
if(next){lastLine=-2;lyricTick(vEst());const L=$("lyrs"),ps=L.children;if(lastLine>=0&&ps[lastLine]&&lst!=="poster")L.scrollTop=ps[lastLine].offsetTop-L.clientHeight*.32}}
lyStyle(false);
/* lirik biasa: jam halus (bukan menunggu laporan posisi) */
setInterval(()=>{if($("player").classList.contains("on")&&$("player").dataset.v==="lyrics"&&lrc.length)lyricTick(vEst()+.1)},110);
vWm();
/* ---------- pulau dinamis ---------- */
const DI=$("di");let diT=0,diOn=load("dion",true),diBig=false,diLast="";
function diSet(s){DI.dataset.s=s;diBig=s==="big"}
function diCover(t){const u=big(t),s=thumb(t);$("dimg").src=s;$("dimg2").src=u}
function diFill(){const t=queue[at];if(!t)return;$("dit").textContent=t.title;$("dia").textContent=t.artist;$("din").textContent=t.title+" · "+mainArtist(t.artist);diCover(t)}
function diBigFor(ms){if(!diOn||!queue[at])return;diFill();diSet("big");clearTimeout(diT);diT=setTimeout(()=>diSet(queue[at]?"min":"off"),ms)}
function diRefresh(){if(!diOn||!queue[at]){diSet("off");return}DI.classList.toggle("pl",playingNow());if(playerOpen()&&DI.dataset.s==="min")diSet("off");else if(DI.dataset.s==="off"&&!playerOpen()){diFill();diSet("min")}
if(diBig){const l=$("lyl").textContent;$("dil").textContent=l||"";$("dprog").style.width=($("mprog").firstChild.style.width||"0%")}
$("dplay").innerHTML=ic(playingNow()?"pause":"play");}
$("dprev").innerHTML=ic("prev");$("dnext").innerHTML=ic("next");
DI.addEventListener("click",e=>{if(e.target.closest("button")){const b=e.target.closest("button").id;if(b==="dprev")step(-1);else if(b==="dnext")step(1);else toggle();diBigFor(5000);return}
if(diBig){clearTimeout(diT);diSet("min")}else diBigFor(6000)});
new MutationObserver(()=>{const id=queue[at]&&queue[at].id;if(id&&id!==diLast){diLast=id;diFill();if(diOn&&!document.body.classList.contains("mxon"))diBigFor(3800)}}).observe($("pt"),{childList:true,characterData:true,subtree:true});
setInterval(diRefresh,400);
function diUi(){const b=$("diset");b.setAttribute("aria-pressed",diOn);b.textContent=diOn?"Pulau dinamis aktif":"Pulau dinamis mati"}
$("diset").addEventListener("click",()=>{diOn=!diOn;save("dion",diOn);diUi();if(!diOn)diSet("off");else diRefresh()});diUi();
/* ---------- mashup ---------- */
const MA=new Audio(),MB=new Audio();MA.preload=MB.preload="auto";
const MX={a:null,b:null,la:[],lb:[],mode:"layer",bal:.5,off:0,on:false,play:false,tm:0,res:[],slot:"a",st:load("mxst","snow"),ka:-9,kb:-9,tk:0,raf:0,fl:[]};
const MXS=[["snow","Salju"],["neon","Neon"],["dusk","Senja"]];
const eqp=x=>[Math.cos(x*Math.PI/2),Math.sin(x*Math.PI/2)];
function mxApplySt(){if(!MXS.some(x=>x[0]===MX.st))MX.st="snow";$("mx").dataset.s=MX.st;$("mxst").textContent=MXS.find(x=>x[0]===MX.st)[1]}
function mxUi(){$("mxplay").innerHTML=ic(MX.play?"pause":"play");document.querySelectorAll("[data-mxm]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.mxm===MX.mode));$("mxrb").style.display=MX.mode==="layer"?"flex":"none";$("mxro").style.display=MX.mode==="layer"?"flex":"none";$("mxbo").textContent=(MX.off>0?"+":"")+MX.off+" dtk"}
function mxSlotUi(s){const t=MX[s];$("mxt"+s).textContent=t?t.title:"Pilih lagu";$("mxa"+s).textContent=t?t.artist:"";if(t)$("mxi"+s).src=thumb(t);else $("mxi"+s).removeAttribute("src");
$(s==="a"?"mxa":"mxb").style.setProperty("--c",t?`url("${big(t).replace(/"/g,"%22")}")`:"none")}
async function mxSet(s,t){try{t=await fullOf(t)}catch(e){}const u=streamUrl(t);if(!u)return snack("Lagu ini tidak punya audio yang bisa digabung");
MX[s]=t;(s==="a"?MA:MB).src=u;mxSlotUi(s);MX["l"+s]=[];MX["k"+s]=-9;
fetchLrc(t).then(r=>{if(MX[s]!==t)return;MX["l"+s]=r?.syncedLyrics?parseLrc(r.syncedLyrics):[]}).catch(()=>{});
if(MX.a&&MX.b&&!MX.play)mxStart()}
function mxOff(t){return(load("lyoff",{})[t.id]||0)}
function mxStart(){if(!MX.a||!MX.b)return snack("Pilih dua lagu dulu");
if(playingNow())toggle();
MA.currentTime=0;MB.currentTime=0;MX.play=true;MA.play().catch(()=>snack("Audio tidak bisa diputar"));if(MX.mode==="layer")MB.play().catch(()=>{});else MB.pause();mxUi()}
function mxPause(){MX.play=false;MA.pause();MB.pause();mxUi()}
function mxTick(){if(!MX.on)return;const ad=MA.duration||30,bd=MB.duration||30;let vA=1,vB=0,prog=0;
if(MX.play){
 if(MX.mode==="layer"){[vA,vB]=eqp(MX.bal);const want=MA.currentTime+MX.off;
  if(want<0||want>bd-.15){if(!MB.paused)MB.pause()}else{if(MB.paused&&!MA.paused)MB.play().catch(()=>{});if(Math.abs(MB.currentTime-want)>.45)MB.currentTime=want}
  if(MA.ended||MA.currentTime>=ad-.12){MA.currentTime=0;MB.currentTime=Math.max(0,MX.off);MA.play().catch(()=>{});MB.play().catch(()=>{})}
  prog=MA.currentTime/ad}
 else{const S=Math.max(6,ad*.5),F=3,t0=S-F/2;const tm=MA.currentTime;
  const x=Math.min(1,Math.max(0,(tm-t0)/F));[vA,vB]=eqp(x);
  if(x>0&&MB.paused&&!MB.ended)MB.play().catch(()=>{});
  if(x>=1&&!MA.paused){MA.pause();MX.tm=t0+F}
  if(x<=0&&!MB.paused){MB.pause();MB.currentTime=0}
  const tot=t0+F+bd;prog=(x>=1?t0+F+MB.currentTime:tm)/tot;
  if(MB.ended||(x>=1&&MB.currentTime>=bd-.12)){MB.pause();MB.currentTime=0;MA.currentTime=0;MA.play().catch(()=>{})}}
}
MA.volume=Math.max(0,Math.min(1,vA));MB.volume=Math.max(0,Math.min(1,vB));
$("mxa").style.opacity=(vA/(vA+vB+1e-6)).toFixed(3);$("mxprog").style.width=(prog*100).toFixed(2)+"%";
const upd=(s,el,aud,v)=>{const L=MX["l"+s],t=MX[s];if(!L.length||!t){el.textContent="";el.style.opacity=0;return}
 const p=aud.currentTime+mxOff(t)+.12;let k=-1;while(k+1<L.length&&L[k+1][0]<=p)k++;
 if(k!==MX["k"+s]){MX["k"+s]=k;el.textContent=k>=0?L[k][1]:"";el.classList.remove("pop");void el.offsetWidth;el.classList.add("pop")}
 el.style.opacity=MX.mode==="layer"?(v>.05?.35+.65*Math.min(1,v/.7):0):(v>.15?1:0)};
upd("a",$("mxla"),MA,vA);upd("b",$("mxlb"),MB,vB)}
function mxShift(s){const L=MX["l"+s],t=MX[s],a=s==="a"?MA:MB;if(!L.length||!t)return;const k=Math.min(L.length-1,Math.max(0,MX["k"+s])+1);
const o=load("lyoff",{});o[t.id]=Math.round((L[k][0]-a.currentTime-.12)*10)/10;save("lyoff",o);MX["k"+s]=-9;snack("Lirik digeser satu baris")}
/* salju */
function mxFlakes(){const cv=$("mxcv");cv.width=cv.clientWidth;cv.height=cv.clientHeight;MX.fl=Array.from({length:MX.st==="snow"?60:14},()=>({x:Math.random()*cv.width,y:Math.random()*cv.height,r:1+Math.random()*(MX.st==="snow"?2.6:16),v:20+Math.random()*50,ph:Math.random()*6.28,a:.3+Math.random()*.5}))}
function mxDraw(ts){MX.raf=requestAnimationFrame(mxDraw);if(ts-MX.tk<33)return;const dt=Math.min(.06,(ts-MX.tk)/1e3);MX.tk=ts;const cv=$("mxcv"),c=cv.getContext("2d");c.clearRect(0,0,cv.width,cv.height);
const sn=MX.st==="snow";for(const f of MX.fl){f.ph+=dt;f.y+=(sn?f.v:-f.v*.4)*dt;f.x+=Math.sin(f.ph)*12*dt;if(sn&&f.y>cv.height+6){f.y=-6;f.x=Math.random()*cv.width}if(!sn&&f.y<-30){f.y=cv.height+30;f.x=Math.random()*cv.width}
 c.fillStyle=sn?`rgba(255,255,255,${f.a})`:`rgba(255,${MX.st==="neon"?120:190},${MX.st==="neon"?220:140},${f.a*.22})`;c.beginPath();c.arc(f.x,f.y,f.r,0,6.283);c.fill()}}
function mxOpen(){$("mx").hidden=false;document.body.classList.add("mxon");MX.on=true;mxApplySt();mxUi();mxSlotUi("a");mxSlotUi("b");vWm();requestAnimationFrame(()=>{mxFlakes();cancelAnimationFrame(MX.raf);MX.raf=requestAnimationFrame(mxDraw)});clearInterval(MX.iv);MX.iv=setInterval(mxTick,90)}
function mxClose(){mxPause();MX.on=false;$("mx").hidden=true;document.body.classList.remove("mxon");cancelAnimationFrame(MX.raf);clearInterval(MX.iv)}
$("mxopen").addEventListener("click",mxOpen);$("mxback").addEventListener("click",mxClose);
$("mxplay").addEventListener("click",()=>{if(MX.play)mxPause();else if(MA.currentTime>0&&MX.a&&MX.b){if(playingNow())toggle();MX.play=true;MA.play().catch(()=>{});if(MX.mode==="layer")MB.play().catch(()=>{});mxUi()}else mxStart()});
$("mxst").addEventListener("click",()=>{const i=MXS.findIndex(x=>x[0]===MX.st);MX.st=MXS[(i+1)%MXS.length][0];save("mxst",MX.st);mxApplySt();mxFlakes()});
$("mx").addEventListener("click",e=>{const m=e.target.closest("[data-mxm]");if(m){MX.mode=m.dataset.mxm;MA.currentTime=0;MB.currentTime=0;MB.pause();if(MX.play){MA.play().catch(()=>{});if(MX.mode==="layer")MB.play().catch(()=>{})}mxUi();return}
const s=e.target.closest("[data-mxs]");if(s){MX.slot=s.dataset.mxs;mxPicker();return}
if(e.target.id==="mxla")mxShift("a");if(e.target.id==="mxlb")mxShift("b")});
$("mxbal").addEventListener("input",e=>{MX.bal=e.target.value/100});
$("mxbm").addEventListener("click",()=>{MX.off=Math.max(-12,MX.off-1);mxUi()});$("mxbp").addEventListener("click",()=>{MX.off=Math.min(12,MX.off+1);mxUi()});
$("mxpre").addEventListener("click",async()=>{snack("Mencari lagu...");try{const [x,y]=await Promise.all([iSearchC("Merry Christmas Ed Sheeran Elton John",6),iSearchC("About You The 1975",6)]);
 const a=x.find(t=>/merry christmas/i.test(t.title))||x[0],b=y.find(t=>/about you/i.test(t.title))||y[0];if(!a||!b)return snack("Lagu tidak ditemukan");MX.mode="layer";MX.bal=.5;$("mxbal").value=50;await mxSet("a",a);await mxSet("b",b);mxUi()}catch(e){snack("Gagal mencari lagu")}});
function mxPicker(){openSheet(`<div class="sh"><h2>Pilih lagu ${MX.slot.toUpperCase()}</h2></div><input class="fld" id="mxq" type="search" placeholder="Cari lagu atau artis" aria-label="Cari lagu" autocomplete="off"><div id="mxres" style="margin-top:8px;max-height:52vh;overflow-y:auto"></div>`);setTimeout(()=>{const q=$("mxq");if(q)q.focus()},350)}
let mxQt;document.addEventListener("input",e=>{if(e.target.id!=="mxq")return;clearTimeout(mxQt);const v=e.target.value.trim();if(v.length<2)return;mxQt=setTimeout(async()=>{let l=[];try{l=await iSearchC(v,12)}catch(x){}MX.res=l;const r=$("mxres");if(!r)return;r.innerHTML=l.length?l.map((t,i)=>`<button class="mxr" data-mxp="${i}"><img src="${esc(thumb(t))}" alt=""><span><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span></button>`).join(""):'<p class="m">Tidak ada hasil.</p>'},350)});
document.addEventListener("click",e=>{const b=e.target.closest("[data-mxp]");if(!b)return;const t=MX.res[+b.dataset.mxp];closeSheet();if(t)mxSet(MX.slot,t)});
window.addEventListener("resize",()=>{if(MX.on)mxFlakes()});
