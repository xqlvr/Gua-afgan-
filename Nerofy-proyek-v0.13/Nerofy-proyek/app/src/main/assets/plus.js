"use strict";
/* ===== Nerofy v0.13: tema kaca blur, antrean yang bisa diubah, efek suara, spektrum, dan fitur katalog baru ===== */

/* ---------- tema: Gelap / Terang / Otomatis (Otomatis mengikuti mode gelap HP) ---------- */
const THEMES=[["dark","Gelap"],["light","Terang"],["auto","Otomatis"]];
let themeMode=load("theme","dark");if(!THEMES.some(t=>t[0]===themeMode))themeMode="dark"; // bawaan gelap seperti versi sebelumnya
const mqLight=matchMedia("(prefers-color-scheme: light)");
const isLight=()=>themeMode==="light"||(themeMode==="auto"&&mqLight.matches);
function applyTheme(){const light=isLight();document.documentElement.dataset.theme=light?"light":"dark";
$("thmcolor").setAttribute("content",light?"#f3f2f8":"#09090f");
if(window.Android&&Android.uiTheme)try{Android.uiTheme(light)}catch(e){}
document.querySelectorAll("[data-thm]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.thm===themeMode));
if(typeof marquee==="function")requestAnimationFrame(marquee)}
function setTheme(m){if(!THEMES.some(t=>t[0]===m))return;themeMode=m;save("theme",m);applyTheme();haptic(1);snack("Tampilan: "+THEMES.find(t=>t[0]===m)[1])}
if(mqLight.addEventListener)mqLight.addEventListener("change",()=>{if(themeMode==="auto")applyTheme()});
addEventListener("resize",()=>{if(typeof marquee==="function")marquee()});
$("thm").innerHTML=THEMES.map(([k,n])=>`<button data-thm="${k}" aria-pressed="false">${n}</button>`).join("");applyTheme();

/* ---------- antrean: cermin dari antrean di Android ---------- */
/* Urutan "berikutnya": saat acak pakai urutan dari native (kejadian "nq"), selain itu urutan biasa setelah lagu sekarang. */
function upcoming(){if(at<0)return[];const all=queue.map((_,i)=>i);
if(shuffle)return qOrder?qOrder.filter(i=>i!==at&&i<queue.length):all.filter(i=>i!==at);
return all.filter(i=>i>at)}
function queueJump(k){const t=queue[k];if(!t||SPM)return;if(NP&&hasNative())Android.njump(k);else if(t.local)playLocal(t.id);else play(queue,k,ctxLabel)}
function queueAdd(t,where){if(!t||t.ghost)return;if(SPM)return snack("Antrean aplikasi tidak tersedia saat memutar lewat Spotify");
const next=where==="next";if(!queue.length||at<0)return play([t],0,"");
const k0=queue.findIndex(x=>x.id===t.id);
if(k0===at)return snack("Lagu ini sedang diputar");
/* Lagu sudah ada di antrean (misalnya sedang memutar Tangga Lagu): dipindahkan, tidak didobel */
if(k0>=0){queueMove(k0,next?1:-1);return snack(next?"Dipindah agar diputar berikutnya":"Dipindah ke akhir antrean")}
const k=next?at+1:queue.length;queue.splice(k,0,t); // pesan tempatnya lebih dulu supaya tidak dobel kalau diketuk dua kali
fullOf(t).then(u=>{queue[k]=u;saveQ();nextLabel();if(hasNative())Android.nadd(JSON.stringify([pack(u)]),where);if(playerOpen()&&$("player").dataset.v==="queue")renderQueue()})
.catch(()=>{queue.splice(k,1);snack("Lagu ini tidak bisa ditambahkan")});
haptic(1);snack(next?"Akan diputar berikutnya":"Ditambahkan ke antrean")}
function queueRemove(k){if(SPM||k<0||k>=queue.length)return;if(k===at)return snack("Lagu yang sedang diputar tidak bisa dikeluarkan");
queue.splice(k,1);if(k<at)at--;if(hasNative())Android.nremove(k);saveQ();haptic(1);nextLabel();
if(playerOpen()&&$("player").dataset.v==="queue")renderQueue()}
/* Pindahkan lagu ke posisi target di daftar "berikutnya" (1 = paling atas, -1 = paling bawah). Aturan sama dengan NativePlayer.move. */
function queueMove(k,target){if(SPM||k===at||k<0||k>=queue.length||target===0)return;
const cur=queue[at],it=queue.splice(k,1)[0],ca=k<at?at-1:at,rem=queue.length;
const ins=shuffle?Math.min(rem,ca+1):target<0?rem:Math.min(rem,ca+Math.max(1,target));
queue.splice(ins,0,it);at=queue.indexOf(cur);if(hasNative())Android.nmove(k,target);saveQ();haptic(1);nextLabel();
if(playerOpen()&&$("player").dataset.v==="queue")renderQueue()}
function queueShift(k,d){if(SPM||k===at)return;const up=upcoming(),p=up.indexOf(k);if(p<0||up[p+d]===undefined)return;queueMove(k,d<0?p:p+2)}
function queueClear(){if(SPM||queue.length<2)return;const cur=queue[at];
if(hasNative())for(let i=queue.length-1;i>=0;i--)if(i!==at)Android.nremove(i);
queue=[cur];at=0;qOrder=null;saveQ();haptic(1);nextLabel();if(playerOpen()&&$("player").dataset.v==="queue")renderQueue();snack("Antrean dikosongkan")}
$("svbars").innerHTML="<i></i>".repeat(24);

/* ---------- efek suara: Bass Boost dan Suara luas 3D (AudioEffect Android) ---------- */
let fx=load("fx",[0,0]);if(!Array.isArray(fx)||fx.length!==2)fx=[0,0];let fxT=0;
const fill=el=>el.style.setProperty("--p",((el.value-el.min)/(el.max-el.min)*100)+"%");
function fxPaint(){$("fxb").value=fx[0];$("fxs").value=fx[1];$("fxbo").textContent=fx[0];$("fxso").textContent=fx[1];fill($("fxb"));fill($("fxs"))}
function setFx(b,s){fx=[Math.max(0,Math.min(100,Math.round(b||0))),Math.max(0,Math.min(100,Math.round(s||0)))];save("fx",fx);fxPaint();
if(window.Android&&Android.setFx)Android.setFx(fx[0]*10,fx[1]*10)}
/* Nilai dari Android (0..1000) dipakai saat aplikasi dibuka kembali. */
function fxAdopt(b,s){if(!Number.isFinite(b)||!Number.isFinite(s))return;const nb=Math.round(b/10),ns=Math.round(s/10);if(nb===fx[0]&&ns===fx[1])return;fx=[nb,ns];save("fx",fx);fxPaint()}
for(const id of["fxb","fxs"])$(id).addEventListener("input",e=>{fill(e.target);const b=+$("fxb").value,s=+$("fxs").value;$("fxbo").textContent=b;$("fxso").textContent=s;clearTimeout(fxT);fxT=setTimeout(()=>setFx(b,s),120)});
fxPaint();

/* ---------- Untuk Kamu: campuran dari artis yang paling sering didengar ---------- */
let fyBusy=false;
async function buildForYou(){const all=Object.values(load("plays",{})).filter(x=>x&&x.t&&okT(x.t));if(all.length<3)return null;
const ar={};for(const x of all){const a=mainArtist(x.t.artist);if(a)ar[a]=(ar[a]||0)+x.n}
const top=Object.entries(ar).sort((a,b)=>b[1]-a[1]).slice(0,6);if(!top.length)return null;
const seen=new Set(all.map(x=>x.t.id)),rs=await pool(top.map(([a])=>()=>iSearchC(a,8,24*H)),3),out=[];
for(let r=0;r<8;r++)for(const l of rs){const x=l&&l[r];if(x&&!seen.has(x.id)){seen.add(x.id);out.push(x)}}
return out.length>=6?out.slice(0,30):null}
function drawForYou(l){const el=$("s-foryou");if(!el)return;if(!l||!l.length){el.innerHTML="";return}
store.set("foryou",l);const names=[...new Set(l.map(t=>mainArtist(t.artist)))].slice(0,3).join(", "),art=thumb(l[0]).replace(/"/g,"%22");
el.innerHTML=`<div class="foryou" style="--fy:url('${art}')"><i>Campuran pribadi</i><b>Untuk Kamu</b><small>Lagu lain dari ${esc(names)}, dipilih dari riwayat dengar di perangkat ini.</small><div class="acts"><button class="btn g" data-pall="foryou">${ic("play")}Putar</button><button class="btn" data-pall="foryou" data-shuf="1">${ic("shuffle")}Acak</button></div><img class="fyart" src="${esc(art)}" alt="" loading="lazy"></div>`}
async function refreshForYou(){if(fyBusy)return;fyBusy=true;try{drawForYou(cache.get("foryou",12*H)||(await buildForYou()))}catch(e){}fyBusy=false}
{const base=tab;tab=function(k){base(k);if(k==="home")refreshForYou()}} // daftar diperbarui setiap kali kembali ke Beranda
refreshForYou();

/* ---------- pencarian terakhir ---------- */
const SUGG=["Bernadya","Tulus","Hindia","Mahalini","Juicy Luicy","Tiara Andini","Fourtwnty","Nadin Amizah"];
function renderRecent(){const r=load("rq",[]);$("sugs").innerHTML=r.length?`<button class="chip x" data-rqclear="1" aria-label="Hapus riwayat pencarian">${ic("close")}Hapus</button>`+r.map(q=>`<button class="chip" data-sug="${esc(q)}">${esc(q)}</button>`).join(""):SUGG.map(n=>`<button class="chip" data-sug="${n}">${n}</button>`).join("")}
function noteSearch(q){const r=load("rq",[]).filter(x=>x!==q);r.unshift(q);save("rq",r.slice(0,8));renderRecent()}
function clearRecent(){save("rq",[]);renderRecent();snack("Riwayat pencarian dihapus")}
renderRecent();

/* ---------- impor playlist dari berkas (M3U, CSV ekspor Nerofy, atau teks "Artis - Judul") ---------- */
const splitAT=s=>{const m=String(s||"").match(/^(.+?)\s+-\s+(.+)$/);return m?[m[1].trim(),m[2].trim()]:null};
function parsePl(text){const out=[];let ext=null;
for(let line of String(text||"").split(/\r?\n/)){line=line.trim();if(!line)continue;
if(/^#EXTINF:/i.test(line)){ext=line.replace(/^#EXTINF:[^,]*,/i,"").trim();continue}
if(/^#/.test(line)){ext=null;continue} // baris #EXTM3U dan sejenisnya
if(/^Judul,/.test(line))continue // kepala CSV hasil ekspor Nerofy
if(/^"/.test(line)){const c=line.slice(1,-1).split('","');if(/^(judul|title|track( name)?)$/i.test(c[0]))continue;if(c.length>=2)out.push([c[1],c[0]]);continue}
if(/^https?:\/\//i.test(line)){if(ext){out.push(splitAT(ext)||[ext,""]);ext=null}continue}
out.push(splitAT(line)||[line,""])}
return out.filter(a=>a[0]).slice(0,60)}
async function matchOne(a){const [artist,title]=a;let l=[];try{l=await iSearchC(artist+" "+title,5,24*H)}catch(e){return null}
const nt=norm(title),ka=norm(artist).split(" ")[0];
return l.find(x=>ka&&norm(x.artist).includes(ka)&&(norm(x.title)===nt||norm(x.title).includes(nt)||nt.includes(norm(x.title))))||l.find(x=>{const k=norm(x.title);return k===nt||k.includes(nt)||nt.includes(k)})||null}
async function importText(name,text){const items=parsePl(text);if(!items.length)return snack("Tidak ada lagu yang dikenali. Pakai M3U, CSV hasil ekspor Nerofy, atau teks \"Artis - Judul\" tiap baris.");
snack("Mencari "+items.length+" lagu di katalog...");const found=await pool(items.map(a=>()=>matchOne(a)),4),seen=new Set(),out=[];
for(const t of found)if(t&&!seen.has(t.id)){seen.add(t.id);out.push(t)}
askName("Simpan playlist hasil impor",name.slice(0,40),n=>{n=n.trim();if(!n||n==="__fav"||n==="Disukai")return snack("Nama tidak valid");
let k=n,i=2;while(Object.hasOwn(lists,k))k=n+" ("+i+++")";lists[k]=out.map(slim);persist();closeSheet();if(curTab==="library")renderLibrary();
snack(out.length+" dari "+items.length+" lagu ditemukan, disimpan di \""+k+"\"")})}
function importPick(){$("plfile").value="";$("plfile").click()}
$("plfile").addEventListener("change",async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;let text="";
try{text=await f.text()}catch(x){return snack("Berkas tidak bisa dibaca")}importText(f.name.replace(/\.[^.]+$/,""),text)});

/* ---------- halaman album ---------- */
async function albumId(t){if(t.cid)return t.cid;const k="alb:"+t.id,c=cache.get(k,30*24*H);if(c)return c;
const j=await jget(`${IT}/lookup?id=${t.id.slice(2)}&country=id`),cid=((j.results||[]).find(r=>r.wrapperType==="track")||{}).collectionId||0;
if(cid)cache.set(k,cid);return cid}
function openAlbum(t){const o={title:t.album||"Album",sub:"Album",name:"",list:(async()=>{const cid=await albumId(t);if(!cid){o.failed=true;throw Error("album tidak ditemukan")} // openPage menunggu janji, bukan fungsi
const j=await jget(`${IT}/lookup?id=${cid}&entity=song&country=id&limit=200`),rs=j.results||[],l=rs.map(mapI).filter(Boolean),c=rs.find(r=>r.wrapperType==="collection")||{};
o.name="alb:"+cid;o.title=c.collectionName||o.title;const y=String(c.releaseDate||"").slice(0,4);o.sub=(c.collectionType||"Album")+(y?" · "+y:"");
if(!l.length){o.failed=true;throw Error("kosong")}return l})()};
openPage(o).then(()=>{if(o.failed){closePage();snack("Album lagu ini belum tersedia di katalog")}})}
