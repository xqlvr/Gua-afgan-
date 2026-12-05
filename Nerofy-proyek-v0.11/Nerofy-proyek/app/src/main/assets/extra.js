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
/* ---------- pulau dinamis (native, di luar aplikasi) ---------- */
const diNative=()=>!!(window.Android&&Android.islandOk);
function diUi(){const st=$("dist"),pm=$("diperm"),b=$("diset");
if(!diNative()){st.textContent="Pulau dinamis hanya tersedia di aplikasi Android Nerofy.";pm.hidden=true;b.hidden=true;return}
const ok=Android.islandOk(),on=Android.islandOn();pm.hidden=ok;b.hidden=!ok;b.setAttribute("aria-pressed",on);b.textContent=on?"Pulau dinamis aktif":"Pulau dinamis mati";
st.textContent=ok?"Muncul di atas layar saat aplikasi ditutup: mengembang saat lagu berganti, ada tombol kontrol dan lirik.":"Perlu izin 'Tampil di atas aplikasi lain'. Ketuk tombol di bawah, lalu aktifkan Nerofy."}
$("diperm").addEventListener("click",()=>{if(diNative())Android.islandAsk()});
$("diset").addEventListener("click",()=>{if(!diNative())return;Android.islandSet(!Android.islandOn());diUi()});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)diUi()});diUi();
/* kirim lirik ke pulau (waktu sudah dikurangi offset) */
let diKey="";setInterval(()=>{if(!diNative()||!Android.islandLyrics)return;const k=nowId+"|"+lrc.length+"|"+lyOff();if(k===diKey)return;diKey=k;const o=lyOff();try{Android.islandLyrics(JSON.stringify(lrc.map(x=>[+(x[0]-o).toFixed(2),x[1]])))}catch(e){}},1000);
/* panel pengaturan */
$("lytb").addEventListener("click",()=>$("player").classList.toggle("lto"));
$("vmenu").addEventListener("click",e=>{e.stopPropagation();const p=$("vpanel");p.hidden=!p.hidden;vShowUi()});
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
if(MX.a&&MX.b){if(MX.play){MA.currentTime=0;MB.currentTime=0;MA.play().catch(()=>{});if(MX.mode==="layer")MB.play().catch(()=>{})}else mxStart()}}
function mxOff(t,L,a){const v=load("lyoff",{})[t.id];if(v!==undefined)return v;return lyDef(L,a.duration)}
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
 const p=aud.currentTime+mxOff(t,L,aud)+.12;let k=-1;while(k+1<L.length&&L[k+1][0]<=p)k++;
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
function mxPicker(){openSheet(`<div class="sh"><h2>Pilih lagu ${MX.slot.toUpperCase()}</h2></div><input class="fld" id="mxq" type="search" placeholder="Cari lagu atau artis" aria-label="Cari lagu" autocomplete="off"><div id="mxres" style="margin-top:8px;max-height:52vh;overflow-y:auto"></div>`);setTimeout(()=>{const q=$("mxq");if(q)q.focus()},350)}
let mxQt;document.addEventListener("input",e=>{if(e.target.id!=="mxq")return;clearTimeout(mxQt);const v=e.target.value.trim();if(v.length<2)return;mxQt=setTimeout(async()=>{let l=[];try{l=await iSearchC(v,12)}catch(x){}MX.res=l;const r=$("mxres");if(!r)return;r.innerHTML=l.length?l.map((t,i)=>`<button class="mxr" data-mxp="${i}"><img src="${esc(thumb(t))}" alt=""><span><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span></button>`).join(""):'<p class="m">Tidak ada hasil.</p>'},350)});
document.addEventListener("click",e=>{const b=e.target.closest("[data-mxp]");if(!b)return;const t=MX.res[+b.dataset.mxp];closeSheet();if(t)mxSet(MX.slot,t)});
window.addEventListener("resize",()=>{if(MX.on)mxFlakes()});
