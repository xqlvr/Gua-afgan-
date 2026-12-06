// Uji fitur Nerofy v0.13 di Chromium dengan bridge Android dan jaringan tiruan:
// antrean (tambah, susun, hapus, kosongkan, lompat), mode ulangi, kecepatan dan nada, efek suara, spektrum,
// tema Gelap/Terang/Otomatis dengan kaca blur, getaran halus, timer akhir lagu, pencarian terakhir,
// halaman album, impor playlist, Untuk Kamu, dan audit tata letak. Pakai: node ui_test_v13.js  (SHOTS=<folder> untuk tangkapan layar)
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const ASSETS=path.join(__dirname,'../../app/src/main/assets');
const shots=process.env.SHOTS||'';if(shots)fs.mkdirSync(shots,{recursive:true});
const MIME={'.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.ttf':'font/ttf','.jpg':'image/jpeg','.png':'image/png','.html':'text/html'};
const srv=http.createServer((q,r)=>{let p=q.url.split('?')[0];if(p==='/'||p==='/index.html')p='/index.html';const f=path.join(ASSETS,p);
 if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(p)]||'text/html'});r.end(fs.readFileSync(f))});
const NAMES=['Sial','Komang','Tak Ingin Usai','Hati-Hati di Jalan','Satu Bulan','Terlintas','Lathi','Mangu','Evakuasi','Bertaut','Nina','Cincin','Rungkad','Sadis'];
const ART=['Mahalini','Raim Laode','Keisya Levronka','Tulus','Bernadya','Bernadya','Weird Genius','Fourtwnty','Hindia','Nadin Amizah','Feast','Hindia','Happy Asmara','Afgan'];
const item=(i,n,a)=>({wrapperType:'track',trackId:1000+i,trackName:n,artistName:a,collectionName:'Album Uji',collectionId:9001,artworkUrl100:`https://is1-ssl.mzstatic.com/image/thumb/x${i}/100x100bb.jpg`,previewUrl:`https://audio-ssl.itunes.apple.com/p${i}.m4a`,trackViewUrl:`https://music.apple.com/id/song/${i}`});
const ALBUM={wrapperType:'collection',collectionId:9001,collectionName:'Album Uji',collectionType:'Album',releaseDate:'2023-05-01'};
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port;
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});const pg=await ctx.newPage();
const errs=[];globalThis.__errs=errs;pg.on('pageerror',e=>errs.push('pageerror '+e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR/.test(m.text()))errs.push('console '+m.text())});
const ok=(c,m)=>{if(!c)errs.push('GAGAL: '+m)};
const colors=['#7b4dff','#e0587d','#2aa5b8','#f4c35a','#5fd3a6','#ff8f6b'];
await pg.route('**/*mzstatic.com/**',r=>{const n=+(r.request().url().match(/x(\d+)/)||[0,0])[1];r.fulfill({contentType:'image/svg+xml',body:`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="${colors[n%6]}"/><circle cx="300" cy="300" r="${80+n*6%120}" fill="#fff3"/></svg>`})});
const api=async(url)=>{url=decodeURIComponent(url);
 if(url.includes('rss.applemarketingtools'))return{feed:{results:Array.from({length:50},(_,i)=>({id:String(1000+i%14+(i>=14?100+i:0)),name:'x'}))}};
 if(url.includes('/lookup')){
  if(/entity=song/.test(url)&&!url.includes(','))return{results:[ALBUM].concat(Array.from({length:5},(_,i)=>item(50+i,'Lagu Album '+(i+1),'Penyanyi Album')))}; // satu id = isi album, banyak id = tangga lagu
  return{results:Array.from({length:14},(_,i)=>item(i,NAMES[i],ART[i])).concat(Array.from({length:36},(_,i)=>item(114+i,'Lagu '+(i+15),'Artis '+i)).map(x=>({...x,trackId:1114+((x.trackId-1114))})))}}
 if(url.includes('/search')){const t=new URL(url).searchParams.get('term')||'';const hit=NAMES.findIndex(n=>t.toLowerCase().includes(n.toLowerCase()));
  if(hit>=0)return{results:[item(hit,NAMES[hit],ART[hit])]};return{results:Array.from({length:8},(_,i)=>item(200+i+t.length*10,t.split(' ')[0]+' lagu '+(i+1),t.split(' ').slice(0,2).join(' ')))}}
 if(url.includes('lrclib.net/api/get'))return{syncedLyrics:'[00:01.00] Baris pertama\n[00:05.00] Baris kedua\n[00:09.00] Baris ketiga\n[00:13.00] Baris keempat',plainLyrics:'x'};
 if(url.includes('lrclib'))return[];
 return null};
await pg.route('**/x?u=*',async r=>{const u=new URL(r.request().url()).searchParams.get('u');r.fulfill({contentType:'application/json',body:JSON.stringify(await api(u))})});
await pg.route(/^https:\/\/(itunes\.apple\.com|rss\.applemarketingtools\.com|lrclib\.net)/,async r=>{r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(await api(r.request().url()))})});
await pg.route(/audius\.co/,r=>r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({data:[]})}));
// bridge Android tiruan: semua panggilan direkam di window.__na, permintaan tema di window.__thm
await pg.addInitScript(()=>{window.__na=[];window.__thm=[];const rec=k=>(...a)=>{window.__na.push([k,...a])};window.Android={nplayUrls:(j,s,sh,rp,sp,pi)=>{window.__na.push(['nplayUrls',JSON.parse(j).length,s,sh,rp,sp,pi])},ntoggle:rec('toggle'),nnext:rec('next'),nprev:rec('prev'),nseek:rec('seek'),nmode:rec('nmode'),nparams:rec('nparams'),nadd:(j,w)=>{window.__na.push(['nadd',JSON.parse(j).length,w])},nremove:rec('nremove'),nmove:rec('nmove'),norder:rec('norder'),njump:rec('njump'),nstop:rec('stop'),nsync:rec('nsync'),nsleep:rec('nsleep'),setEq:rec('setEq'),setFx:rec('setFx'),haptic:rec('haptic'),uiTheme:l=>{window.__thm.push(l)},save(){},copy(){},share(){},hasPermission:()=>false,requestPermission(){}}});
const na=async()=>pg.evaluate(()=>window.__na);
const last=async k=>pg.evaluate(k=>{const a=window.__na.filter(x=>x[0]===k);return a.length?a[a.length-1]:null},k);
const count=async k=>pg.evaluate(k=>window.__na.filter(x=>x[0]===k).length,k);
const ev=(f,a)=>pg.evaluate(f,a);
/* klik yang tidak menemukan tombol dicatat sebagai kegagalan, uji tetap lanjut ke bagian berikutnya */
const clk=async(sel,opt)=>{try{await pg.click(sel,{timeout:5000,...opt})}catch(e){errs.push('KLIK GAGAL '+sel+': '+String(e.message).split('\n').slice(0,2).join(' '))}};
process.on('unhandledRejection',e=>{console.log([...errs,'KECELAKAAN: '+String(e&&e.message||e).split('\n').slice(0,3).join(' | ')].join('\n'));process.exit(2)});
const snap=async n=>{if(shots)await pg.screenshot({path:shots+'/'+n+'.png'})};
/* kotak judul kartu "Tangga lagu hari ini" disimpan supaya warna pikselnya bisa diukur (hero_measure.py) */
const heroBox=async n=>{if(!shots)return;const r=await ev(()=>{const b=document.querySelector('.hero h2').getBoundingClientRect();return{x:b.x,y:b.y,w:b.width,h:b.height,theme:document.documentElement.dataset.theme,color:getComputedStyle(document.querySelector('.hero h2')).color}});fs.writeFileSync(shots+'/'+n+'.json',JSON.stringify(r))};

/* ---------- audit tata letak dan keterbacaan ---------- */
const auditBase=async label=>{const r=await ev(()=>{const W=innerWidth,bad=[];
 for(const el of document.querySelectorAll('body *')){const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden'||!el.offsetWidth)continue;
  if(el.closest('.shelf,.pages,.chips,#chips,#tiles,.cw,.pills,.quick,#presets,#sleep,.mos,.stack,.moods,#mx,#rec,#page,#player,#sheet,#veil,#vl'))continue;
  const b=el.getBoundingClientRect();if(b.right>W+1||b.left<-1)bad.push((el.id?'#'+el.id:typeof el.className==='string'&&el.className?'.'+el.className.split(' ')[0]:el.tagName)+'('+Math.round(b.left)+'..'+Math.round(b.right)+')')}
 return{sw:document.documentElement.scrollWidth,W,bad:bad.slice(0,6)}});
 ok(r.sw<=r.W&&r.bad.length===0,'tata letak '+label+': dokumen '+r.sw+' px dari '+r.W+' px '+JSON.stringify(r.bad))};
const auditIn=async(sel,label)=>{const r=await ev(sel=>{const W=innerWidth,bad=[];
 for(const el of document.querySelectorAll(sel+' *')){const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden'||!el.offsetWidth)continue;if(el.closest('.shelf,.pages,.pills,.cw,#presets,#sleep,#vl,#lbg'))continue; // #vl dan #lbg berisi latar dekoratif yang sengaja melebar
  const b=el.getBoundingClientRect();if(b.right>W+1||b.left<-1)bad.push((el.id?'#'+el.id:typeof el.className==='string'&&el.className?'.'+el.className.split(' ')[0]:el.tagName)+'('+Math.round(b.left)+'..'+Math.round(b.right)+')')}
 return{bad:bad.slice(0,6)}},sel);ok(r.bad.length===0,'tata letak '+label+': '+JSON.stringify(r.bad))};
const clip=async(sel,label)=>{const r=await ev(sel=>[...document.querySelectorAll(sel)].filter(e=>e.offsetWidth&&getComputedStyle(e).visibility!=='hidden'&&e.scrollWidth>e.clientWidth+2).map(e=>(e.id?'#'+e.id:e.className)+' "'+e.textContent.trim().slice(0,30)+'" '+e.scrollWidth+'>'+e.clientWidth),sel);
 ok(r.length===0,'teks terpotong '+label+': '+JSON.stringify(r))};
// rasio kontras WCAG warna teks utama terhadap latar kartu, di tema yang sedang aktif
const contrast=async()=>ev(()=>{const cs=e=>getComputedStyle(e).color;const probe=c=>{const s=document.createElement('span');s.style.color=c;document.body.appendChild(s);const v=getComputedStyle(s).color;s.remove();return v.match(/[\d.]+/g).slice(0,3).map(Number)};
 const lum=c=>{const k=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*k[0]+.7152*k[1]+.0722*k[2]};const ratio=(a,b)=>{const x=lum(a),y=lum(b);return +(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
 const card=document.querySelector('.card');return{fg:ratio(probe('var(--fg)'),probe('var(--s1)')),mut:ratio(probe('var(--mut)'),probe('var(--s1)')),fg2:ratio(probe('var(--fg2)'),probe('var(--s2)')),acc:ratio(probe('var(--acc)'),probe('var(--bg)')),cardBg:getComputedStyle(card).backgroundColor,mutReal:cs(document.querySelector('.card .m')),chip:cs(document.querySelector('#sugs .chip')),fg2v:probe('var(--fg2)')}});

await pg.goto(`http://localhost:${port}/index.html`);
await pg.waitForSelector('#s-chart .tr',{timeout:8000});await pg.waitForTimeout(1200);

/* ---------- tema bawaan, font, kaca blur ---------- */
ok(await ev(()=>document.documentElement.dataset.theme)==='dark','tema bawaan gelap');
ok(await ev(()=>getComputedStyle(document.body).backgroundColor)==='rgb(9, 9, 15)','latar gelap: '+await ev(()=>getComputedStyle(document.body).backgroundColor));
ok(await ev(()=>document.getElementById('thmcolor').content)==='#09090f','theme-color gelap');
ok((await ev(()=>window.__thm.slice(-1)[0]))===false,'uiTheme dipanggil dengan tema gelap');
ok(await ev(()=>document.fonts.check('600 16px Inter')),'font Inter terpasang');
ok(await ev(async()=>{await document.fonts.ready;return[...document.fonts].filter(f=>f.family.replace(/"/g,'')==='Inter'&&f.status==='loaded').length})>=1,'berkas font Inter dimuat');
const blur=await ev(()=>[getComputedStyle(document.getElementById('nav')).backdropFilter,getComputedStyle(document.getElementById('mini')).backdropFilter,getComputedStyle(document.querySelector('.btn')).transitionProperty]);
ok(/blur\(/.test(blur[0])&&/blur\(/.test(blur[1]),'navigasi dan mini player memakai blur: '+JSON.stringify(blur));
ok(/transform/.test(blur[2]),'animasi tekan tombol (transisi transform): '+blur[2]);
const c0=await contrast();ok(c0.fg>=4.5&&c0.mut>=4.5&&c0.fg2>=4.5&&c0.acc>=3,'kontras tema gelap: '+JSON.stringify(c0));
await snap('v13-home-dark');await heroBox('v13-home-dark');await auditBase('beranda gelap 390');

/* ---------- putar dan antrean ---------- */
await pg.locator('#s-chart .tr .go').first().click();await pg.waitForTimeout(900);
ok(await pg.locator('#mini').isVisible(),'mini player');
let p=await last('nplayUrls');ok(p&&p[1]>=12&&p[3]===false&&p[4]===2&&p[5]===1&&p[6]===1,'nplayUrls membawa mode dan kecepatan: '+JSON.stringify(p));
const q0=await ev(()=>queue.length);
const k3=await ev(i=>queue.findIndex(x=>x.id===CH[i].id),3);
// lagu yang sudah ada di daftar yang sedang diputar (Tangga Lagu) dipindahkan, bukan didobel
await pg.locator('#s-chart .tr .more').nth(3).click();await clk('[data-qnext]');await pg.waitForTimeout(300);
ok(await ev(()=>queue.length)===q0&&await ev(i=>queue[1].id===CH[i].id,3),'lagu dari daftar yang sama dipindah ke posisi berikutnya');
ok(JSON.stringify(await last('nmove'))===JSON.stringify(['nmove',k3,1]),'nmove pindah ke berikutnya: '+JSON.stringify(await last('nmove')));
// lagu baru lewat hasil pencarian
await ev(()=>doSearch('zzz q'));await pg.waitForSelector('#res .tr',{state:'attached',timeout:8000});
const nid=await pg.getAttribute('#res .tr >> nth=0','data-rid'),nid2=await pg.getAttribute('#res .tr >> nth=1','data-rid');
await ev(()=>more(store.get('res')[0],'res'));await clk('[data-qnext]');await pg.waitForTimeout(400);
ok(await ev(()=>queue.length)===q0+1&&await ev(id=>queue[1].id===id,nid),'putar berikutnya menempatkan lagu baru di posisi 1');
ok(JSON.stringify(await last('nadd'))===JSON.stringify(['nadd',1,'next']),'nadd next: '+JSON.stringify(await last('nadd')));
await ev(()=>more(store.get('res')[1],'res'));await clk('[data-qend]');await pg.waitForTimeout(400);
ok(await ev(()=>queue.length)===q0+2&&await ev(id=>queue[queue.length-1].id===id,nid2),'tambah ke antrean menaruh lagu di akhir');
ok(JSON.stringify(await last('nadd'))===JSON.stringify(['nadd',1,'end']),'nadd end: '+JSON.stringify(await last('nadd')));
await ev(()=>more(store.get('res')[1],'res'));await clk('[data-qnext]');await pg.waitForTimeout(300);
ok(await ev(()=>queue.length)===q0+2&&await ev(id=>queue[1].id===id,nid2)&&await count('nadd')===2,'lagu yang sudah di antrean dipindah, tidak didobel');
await ev(()=>queueAdd(queue[at],'next'));await pg.waitForTimeout(200);
ok(await ev(()=>queue.length)===q0+2&&/sedang diputar/.test(await pg.textContent('#snack')),'lagu yang sedang diputar tidak ditambahkan lagi: '+await pg.textContent('#snack'));
ok(/Berikutnya:/.test(await pg.textContent('#svn')),'label lagu berikutnya: '+await pg.textContent('#svn'));
ok(await count('haptic')>=1,'getaran halus tercatat');
await clk('#openp');await pg.waitForTimeout(600);
ok((await pg.textContent('#pctx')).length>0,'konteks pemutar');
await clk('#bq');await pg.waitForTimeout(400);
ok(await pg.locator('#qv .tr').count()===q0+2&&await pg.locator('#qv .tr.cur').count()===1,'tampilan antrean: '+await pg.locator('#qv .tr').count()+' baris');
ok(await pg.locator('[data-qup="1"]').first().isDisabled(),'tombol naik paling atas nonaktif');
const id1=await ev(()=>queue[1].id),id2=await ev(()=>queue[2].id);
await clk('[data-qdown="1"]');await pg.waitForTimeout(200);
ok(await ev(()=>queue[1].id)===id2&&await ev(()=>queue[2].id)===id1,'turunkan menukar urutan');
ok(JSON.stringify(await last('nmove'))===JSON.stringify(['nmove',1,2]),'nmove: '+JSON.stringify(await last('nmove')));
await clk('[data-qup="2"]');await pg.waitForTimeout(200);
ok(await ev(()=>queue[1].id)===id1&&await ev(()=>queue[2].id)===id2,'naikkan mengembalikan urutan');
await snap('v13-queue-dark');
await clk('[data-qdel="2"]');await pg.waitForTimeout(200);
ok(await ev(()=>queue.length)===q0+1&&await ev(()=>queue[1].id)===id1,'keluarkan dari antrean');
ok(JSON.stringify(await last('nremove'))===JSON.stringify(['nremove',2]),'nremove: '+JSON.stringify(await last('nremove')));
await clk('[data-qplay="4"]');await pg.waitForTimeout(200);
ok(JSON.stringify(await last('njump'))===JSON.stringify(['njump',4]),'njump: '+JSON.stringify(await last('njump')));
await ev(()=>nat({e:'nq',n:queue.length,cur:0,o:[0,4,2,1]}));await pg.waitForTimeout(200);
ok(await ev(()=>qOrder.join())==='0,4,2,1','urutan acak dari native disimpan');
await ev(()=>nat({e:'nq',n:99,cur:0,o:[]}));await pg.waitForTimeout(200);
ok(await count('nsync')>=1,'jumlah antrean berbeda: minta sinkronisasi ulang');
const nBefore=await ev(()=>queue.length);
await clk('[data-qclear]');await pg.waitForTimeout(300);
ok(await ev(()=>queue.length)===1,'antrean dikosongkan: '+await ev(()=>queue.length));
ok(await count('nremove')===nBefore,'nremove untuk semua lagu kecuali yang sedang diputar: '+await count('nremove')+' dari '+nBefore);
await clk('#bq');

/* ---------- mode ulangi dan acak ---------- */
ok(await pg.getAttribute('#rep','data-m')==='2','ulangi semua (bawaan)');
await clk('#rep');await pg.waitForTimeout(100);
ok(await pg.getAttribute('#rep','data-m')==='1'&&await pg.getAttribute('#rep','aria-label')==='Ulangi satu lagu','ulangi satu lagu');
ok(await ev(()=>getComputedStyle(document.getElementById('rep'),'::after').content)==='"1"','lencana 1 pada tombol ulangi');
ok(JSON.stringify(await last('nmode'))===JSON.stringify(['nmode',false,1]),'nmode satu lagu');
await clk('#rep');await pg.waitForTimeout(100);
ok(await pg.getAttribute('#rep','data-m')==='0'&&await pg.getAttribute('#rep','aria-pressed')==='false','jangan ulangi');
ok(JSON.stringify(await last('nmode'))===JSON.stringify(['nmode',false,0]),'nmode mati');
await clk('#rep');await clk('#shuf');await pg.waitForTimeout(100);
ok(JSON.stringify(await last('nmode'))===JSON.stringify(['nmode',true,2]),'acak + ulangi semua');
await clk('#shuf');

/* ---------- kecepatan dan nada ---------- */
await clk('#spd');await pg.waitForTimeout(300);await snap('v13-speed-sheet');
await clk('[data-speed="1.5"]');await pg.waitForTimeout(150);
ok(JSON.stringify(await last('nparams'))===JSON.stringify(['nparams',1.5,1]),'nparams kecepatan 1.5');
await clk('[data-pitch^="1.12"]');await pg.waitForTimeout(150);
ok(JSON.stringify(await last('nparams'))===JSON.stringify(['nparams',1.5,2**(2/12)]),'nparams nada +2');
ok(/\+2/.test(await pg.textContent('#spd')),'tombol kecepatan menunjukkan +2: '+(await pg.textContent('#spd')).trim());
await clk('[data-spreset]');await pg.waitForTimeout(300);
ok(JSON.stringify(await last('nparams'))===JSON.stringify(['nparams',1,1])&&/1×/.test(await pg.textContent('#spd')),'kembalikan normal');
await ev(()=>closeSheet());

/* ---------- timer tidur: akhir lagu ---------- */
await clk('#bs');await pg.waitForTimeout(300);
ok(await pg.locator('#sheet [data-sleep]').count()===7,'lembar timer menawarkan 7 pilihan termasuk Akhir lagu');
await clk('#sheet [data-sleep="-1"]');await pg.waitForTimeout(300);
ok(JSON.stringify(await last('nsleep'))===JSON.stringify(['nsleep',-1]),'nsleep akhir lagu');
ok(/Akhir lagu/.test(await pg.textContent('#bs')),'tombol timer berubah menjadi Akhir lagu');
ok(await pg.getAttribute('#bs','aria-pressed')==='true','tombol timer ditandai aktif');
await clk('#bs');await pg.waitForTimeout(300);await clk('#sheet [data-sleep="0"]');await pg.waitForTimeout(200);
ok(JSON.stringify(await last('nsleep'))===JSON.stringify(['nsleep',0])&&/Timer/.test(await pg.textContent('#bs')),'timer dimatikan kembali');

/* ---------- spektrum dan judul berjalan ---------- */
await clk('#bsp');await pg.waitForTimeout(400);
ok(await ev(()=>document.getElementById('player').dataset.v)==='spec'&&await pg.locator('#sv').isVisible(),'tampilan spektrum');
ok(await pg.locator('#svbars i').count()===24,'24 pita spektrum');
await ev(()=>nat({e:'vu',b:Array.from({length:24},(_,i)=>i*4).join(','),l:50}));await pg.waitForTimeout(150);
const bars=await ev(()=>[...document.querySelectorAll('#svbars i')].map(e=>parseFloat((e.style.height.match(/([\d.]+)%/)||[0,0])[1])));
ok(bars.length===24&&bars[0]===0&&bars[23]>60&&bars[12]>bars[4],'tinggi pita mengikuti data audio: '+bars.filter((_,i)=>i%6===0).join(','));
const mini=await ev(()=>[...document.querySelectorAll('#mini .eqb i')].map(e=>parseFloat(e.style.height)));
ok(mini.length===5&&mini.every(h=>h>=3)&&mini[4]>mini[0],'bar mini player bergerak: '+mini.join(','));
await snap('v13-spectrum-dark');
await ev(()=>nat({e:'nstate',playing:false,pw:false,st:4}));await pg.waitForTimeout(150);
ok(await ev(()=>[...document.querySelectorAll('#svbars i')].every(e=>!e.style.height)),'bar kembali diam saat jeda');
await ev(()=>nat({e:'nstate',playing:true,pw:false,st:3}));await pg.waitForTimeout(100);
await ev(()=>show({...queue[0],title:'Judul yang sangat panjang sekali untuk mencoba judul berjalan '.repeat(4)}));await pg.waitForTimeout(300);
ok(await ev(()=>document.getElementById('pt').classList.contains('mq')&&getComputedStyle(document.getElementById('pt')).animationName)==='mq','judul panjang berjalan');
await ev(()=>show({...queue[0],title:'Judul pendek'}));await pg.waitForTimeout(300);
ok(!(await ev(()=>document.getElementById('pt').classList.contains('mq'))),'judul pendek tidak berjalan');
await clk('#bsp');await snap('v13-player-dark');await auditIn('#player','pemutar gelap 390');
await clip('.pb button','tombol pemutar 390');
/* panel kaca di pemutar: buram, tembus pandang, memuat judul + penggeser + kontrol, dan tidak menutup sampul */
const glassPanel=async label=>{const g=await ev(()=>{const g=document.getElementById('pglass'),s=getComputedStyle(g),r=g.getBoundingClientRect(),m=/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(s.backgroundColor),c=document.getElementById('cover').getBoundingClientRect(),pb=document.querySelector('.pb').getBoundingClientRect(),cv=document.getElementById('cvwrap').getBoundingClientRect();
return{bf:s.backdropFilter||'',a:m?+(m[4]===undefined?1:m[4]):-1,rad:parseFloat(s.borderTopLeftRadius),l:r.left,r:r.right,t:r.top,b:r.bottom,cover:c.width,coverBottom:c.bottom,pbTop:pb.top,cvW:cv.width,W:innerWidth,H:innerHeight,inside:['#pinfo','#sk','.ctl','#pplay','#seek','#pt','#fav'].every(q=>g.contains(document.querySelector(q))),bw:s.borderWidth}});
ok(g.inside,label+': panel memuat judul, penggeser, dan kontrol');ok(/blur\(30px\)/.test(g.bf),label+': panel diburamkan ('+g.bf+')');ok(g.a>0&&g.a<1,label+': panel tembus pandang (alfa '+g.a+')');
ok(g.rad>=24&&g.bw!=='0px',label+': sudut membulat dan garis tepi');ok(g.l>=0&&g.r<=g.W&&g.b<=g.H,label+': panel di dalam layar '+JSON.stringify([g.l,g.r,g.t,g.b,g.W,g.H]));
ok(g.coverBottom<=g.t+1,label+': sampul tidak tertutup panel ('+g.coverBottom+' <= '+g.t+')');ok(g.pbTop>=g.b-1,label+': baris fitur di bawah panel ('+g.pbTop+' >= '+g.b+')');ok(g.cover>=200,label+': sampul masih besar ('+g.cover+' px)');
ok(await ev(()=>getComputedStyle(document.getElementById('pbg'),'::after').opacity)==='0.6','latar pemutar: buraman sampul 60%');
return g};
const gd=await glassPanel('gelap 390');ok(gd.a<0.2,'gelap: panel tipih (alfa '+gd.a+')');
ok(await ev(()=>getComputedStyle(document.getElementById('amb')).backgroundImage.split('radial-gradient').length-1)===3,'cahaya warna lagu di atas bilah bawah');
/* sampul uji berwarna untuk memeriksa buraman latar secara visual (bukan pemeriksaan otomatis) */
const ARTB64=fs.readFileSync(path.join(__dirname,'fixtures/cover.jpg')).toString('base64');
const useArt=async tint=>ev(async([b64,t])=>{const u='data:image/jpeg;base64,'+b64;await new Promise(r=>{const i=new Image();i.onload=r;i.src=u});document.getElementById('cover').src=u;
document.getElementById('pbg').style.setProperty('--cv',`url("${u}")`);document.documentElement.style.setProperty('--tint',t);},[ARTB64,tint]);
await useArt('#b85a6c');await pg.waitForTimeout(400);await snap('v13-player-art-dark');

/* ---------- sinkronisasi state dari Android ---------- */
await ev(()=>show(queue[0]));
await ev(()=>nat({e:'sync',sids:[CH[0].id,"I:1","I:2"],sid:CH[0].id,playing:true,shuffle:false,repeat:1,speed:1.25,pitch:1,bass:250,space:0}));
await pg.waitForTimeout(300);
const syn=await ev(()=>({n:queue.length,at:at,title:document.getElementById('mt').textContent,want:CH[0].title}));
ok(syn.n===3&&syn.at===0&&syn.title===syn.want,'antrean diambil dari sync: '+JSON.stringify(syn));
ok(/1\.25×/.test(await pg.textContent('#spd')),'kecepatan dari sync');
ok(await pg.getAttribute('#rep','data-m')==='1','mode ulangi dari sync');
ok(await ev(()=>+document.getElementById('fxb').value===25&&JSON.parse(localStorage.getItem('fx')).join()==='25,0'),'efek suara dari sync (bass 250 -> 25): '+await ev(()=>document.getElementById('fxb').value+' '+localStorage.getItem('fx')));
await clk('#closep');await pg.waitForTimeout(500);

/* ---------- tema terang dan otomatis ---------- */
await clk('nav [data-tab=atur]');await pg.waitForTimeout(400);
ok(await pg.locator('#thm [data-thm]').count()===3,'tiga pilihan tema');
ok(await pg.getAttribute('#thm [data-thm=dark]','aria-pressed')==='true','pilihan tema aktif ditandai');
await snap('v13-settings-dark');
await clk('[data-thm=light]');await pg.waitForTimeout(400);
ok(await ev(()=>document.documentElement.dataset.theme)==='light'&&await ev(()=>getComputedStyle(document.body).backgroundColor)==='rgb(243, 242, 248)','tema terang: latar '+await ev(()=>getComputedStyle(document.body).backgroundColor));
ok(await ev(()=>document.getElementById('thmcolor').content)==='#f3f2f8'&&(await ev(()=>window.__thm.slice(-1)[0]))===true,'tema terang sampai ke bilah sistem');
const c1=await contrast();ok(c1.fg>=4.5&&c1.mut>=4.5&&c1.fg2>=4.5&&c1.acc>=3,'kontras tema terang: '+JSON.stringify(c1));
/* kartu gelap di tema terang: judul dan tombol sekundernya harus tetap terang (bukan warna teks tema yang gelap) */
const lum=c=>{const m=/rgba?\((\d+), (\d+), (\d+)/.exec(c);return m?(0.2126*+m[1]+0.7152*+m[2]+0.0722*+m[3])/255:-1};
const hc=await ev(()=>{const g=s=>{const e=document.querySelector(s);return e?getComputedStyle(e).color:'rgb(0, 0, 0)'};return{h2:g('.hero h2'),p:g('.hero p'),btn:g('.hero .btn:not(.g)'),btnbg:getComputedStyle(document.querySelector('.hero .btn:not(.g)')).backgroundColor,theme:document.documentElement.dataset.theme}});
ok(hc.theme==='light'&&lum(hc.h2)>=0.9&&lum(hc.btn)>=0.9&&lum(hc.p)>=0.6,'kartu Tangga lagu di tema terang tetap terang: '+JSON.stringify(hc));
ok(/rgba\(255, 255, 255, 0\.1\d\)|rgba\(255, 255, 255, 0\.2\d\)/.test(hc.btnbg),'tombol sekunder di kartu gelap: latar putih tembus pandang ('+hc.btnbg+')');
ok(c1.chip==='rgb('+c1.fg2v.join(', ')+')','chip memakai warna teks tema (stylesheet tema menang atas gaya dasar): '+c1.chip+' / '+c1.fg2v);
await snap('v13-settings-light');await auditBase('setelan terang 390');
await clk('nav [data-tab=home]');await pg.waitForTimeout(400);await snap('v13-home-light');await heroBox('v13-home-light');await auditBase('beranda terang 390');
await clk('#openp');await pg.waitForTimeout(600);await snap('v13-player-light');await auditIn('#player','pemutar terang 390');
const gl1=await glassPanel('terang 390');ok(gl1.a>=0.5,'terang: panel kaca putih (alfa '+gl1.a+')');
await useArt('#b85a6c');await pg.waitForTimeout(400);await snap('v13-player-art-light');
await clk('#bq');await pg.waitForTimeout(300);await snap('v13-queue-light');await clk('#closep');await pg.waitForTimeout(400);
await clk('nav [data-tab=atur]');await pg.waitForTimeout(300);
await clk('[data-thm=auto]');await pg.emulateMedia({colorScheme:'light'});await pg.waitForTimeout(300);
ok(await ev(()=>document.documentElement.dataset.theme)==='light','otomatis mengikuti sistem terang');
await pg.emulateMedia({colorScheme:'dark'});await pg.waitForTimeout(300);
ok(await ev(()=>document.documentElement.dataset.theme)==='dark','otomatis mengikuti sistem gelap');
await clk('[data-thm=dark]');

/* ---------- efek suara ---------- */
await ev(()=>{const b=document.getElementById('fxb');b.value=60;b.dispatchEvent(new Event('input'))});await pg.waitForTimeout(350);
ok(await pg.textContent('#fxbo')==='60'&&JSON.stringify(await last('setFx'))===JSON.stringify(['setFx',600,0]),'Bass Boost: '+JSON.stringify(await last('setFx')));
await ev(()=>{const s=document.getElementById('fxs');s.value=30;s.dispatchEvent(new Event('input'))});await pg.waitForTimeout(350);
ok(JSON.stringify(await last('setFx'))===JSON.stringify(['setFx',600,300])&&await ev(()=>JSON.stringify(JSON.parse(localStorage.getItem('fx'))))==='[60,30]','Suara luas 3D');
await clk('[data-fxp]');await pg.waitForTimeout(200);
ok(JSON.stringify(await last('setFx'))===JSON.stringify(['setFx',0,0])&&await pg.textContent('#fxso')==='0','reset efek suara');
await clip('.thm button','tombol tema 390');

/* ---------- pencarian terakhir ---------- */
await clk('nav [data-tab=search]');await pg.waitForTimeout(300);
ok(await pg.locator('#sugs [data-sug="zzz q"]').count()===1,'pencarian sebelumnya muncul sebagai saran');
await pg.fill('#q','tulus');await pg.waitForTimeout(1300);
ok(await pg.locator('#res .tr').count()>=1,'hasil cari');
ok(await pg.locator('#sugs [data-sug=tulus]').count()===1&&await ev(()=>JSON.parse(localStorage.getItem('rq'))[0])==='tulus','pencarian terakhir disimpan');
await snap('v13-search');
await clk('#sugs [data-rqclear]');await pg.waitForTimeout(200);
ok(await pg.locator('#sugs [data-rqclear]').count()===0&&await pg.locator('#sugs .chip').count()===8,'riwayat pencarian dihapus');
await auditBase('pencarian 390');

/* ---------- halaman album ---------- */
await clk('nav [data-tab=home]');await pg.waitForTimeout(300);
await pg.locator('#s-chart .tr .more').first().click();await pg.waitForTimeout(300);
ok(await pg.locator('[data-salb]').count()===1,'menu Lihat album');
await clk('[data-salb]');await pg.waitForTimeout(900);
ok(await pg.locator('#page.on #pbody .tr').count()===5,'halaman album berisi 5 lagu: '+await pg.locator('#page.on #pbody .tr').count());
ok((await pg.textContent('#phero h1'))==='Album Uji'&&/Album · 2023/.test(await pg.textContent('#phero p')),'judul dan tahun album: '+await pg.textContent('#phero p'));
await snap('v13-album');
await clk('#page.on [data-pall] >> nth=0');await pg.waitForTimeout(700);
ok((await last('nplayUrls'))[1]===5&&await pg.textContent('#pctx')==='Album','putar album');
await clk('#pgback');await pg.waitForTimeout(300);

/* ---------- impor playlist ---------- */
await clk('nav [data-tab=library]');await pg.waitForTimeout(300);await snap('v13-library');await auditBase('pustaka 390');
const M3U='#EXTM3U\n#EXTINF:-1,Mahalini - Sial\nhttps://example.com/a\n#EXTINF:-1,Raim Laode - Komang\nhttps://example.com/b\nTulus - Hati-Hati di Jalan\nLagu Yang Tidak Ada - Siapa Pun\n';
await pg.setInputFiles('#plfile',{name:'daftar.m3u',mimeType:'text/plain',buffer:Buffer.from(M3U)});await pg.waitForSelector('#sname',{timeout:8000});
await pg.fill('#sname','Impor Uji');await clk('[data-sok]');await pg.waitForTimeout(300);
ok(await ev(()=>(lists['Impor Uji']||[]).length)===3,'impor M3U: 3 dari 4 lagu cocok, tersimpan '+await ev(()=>JSON.stringify(Object.keys(lists)))+' -> '+await ev(()=>(lists['Impor Uji']||[]).map(t=>t.title).join(' | ')));
ok(await ev(()=>parsePl('"Judul","Artis","Sumber"\n"Lagu X","Tulus","https://a"\nBernadya - Satu Bulan').length)===2,'pembaca CSV dan teks biasa');
ok(await ev(()=>parsePl('#EXTM3U\n#EXTINF:-1,A - B\nhttps://x').length)===1,'pembaca EXTINF');

/* ---------- layar sempit ---------- */
for(const w of[360,430]){await pg.setViewportSize({width:w,height:800});await pg.waitForTimeout(250);await auditBase('pustaka '+w);
 await clk('nav [data-tab=home]');await pg.waitForTimeout(300);await auditBase('beranda '+w);await clip('.hero .btn','tombol hero '+w)}
await pg.setViewportSize({width:360,height:800});
await clk('#openp');await pg.waitForTimeout(500);await clk('#bq');await pg.waitForTimeout(300);await auditIn('#player','antrean 360');await clip('.pb button','tombol pemutar 360');await clip('#qv .tr .tt','baris antrean 360');
await clk('#bq');await pg.waitForTimeout(300); // kembali ke tampilan sampul
await pg.setViewportSize({width:360,height:640});await pg.waitForTimeout(300);await glassPanel('layar pendek 360x640');await snap('v13-player-short');
await pg.setViewportSize({width:360,height:800});await pg.waitForTimeout(200);
await clk('#closep');

/* ---------- Untuk Kamu dari riwayat dengar ---------- */
const ctx2=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});const p2=await ctx2.newPage();
const errs2=[];p2.on('pageerror',e=>errs2.push('pageerror '+e.message));
await p2.route('**/*mzstatic.com/**',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="#5b3a9e"/></svg>'}));
await p2.route('**/x?u=*',async r=>{r.fulfill({contentType:'application/json',body:JSON.stringify(await api(new URL(r.request().url()).searchParams.get('u')))})});
await p2.route(/^https:\/\/(itunes\.apple\.com|rss\.applemarketingtools\.com|lrclib\.net)/,async r=>{r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(await api(r.request().url()))})});
await p2.route(/audius\.co/,r=>r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"data":[]}'}));
await p2.addInitScript(()=>{window.__na=[];window.Android={nplayUrls:(j)=>{window.__na.push(['nplayUrls',JSON.parse(j).length])},ntoggle(){},nnext(){},nprev(){},nseek(){},nmode(){},nparams(){},nadd(){},nremove(){},nmove(){},njump(){},nsync(){},nsleep(){},setEq(){},setFx(){},haptic(){},uiTheme(){},save(){},hasPermission:()=>false};
 if(!localStorage.getItem('__seed2')){localStorage.setItem('__seed2','1');const t=(i,n,a)=>({id:"I:"+(1000+i),src:"itunes",title:n,artist:a,url:"https://a/p.m4a"});
 localStorage.setItem("plays",JSON.stringify({"I:1000":{n:5,t:t(0,"Sial","Mahalini")},"I:1003":{n:3,t:t(3,"Hati-Hati di Jalan","Tulus")},"I:1005":{n:2,t:t(5,"Terlintas","Bernadya")},"I:1001":{n:4,t:t(1,"Komang","Mahalini")}}))}});
await p2.goto(`http://localhost:${port}/index.html`);await p2.waitForSelector('#s-chart .tr',{timeout:8000});
await p2.waitForSelector('#s-foryou .foryou',{timeout:10000}).catch(()=>{});
ok(await p2.locator('#s-foryou .foryou').count()===1,'kartu Untuk Kamu muncul dari riwayat dengar');
if(await p2.locator('#s-foryou .foryou').count()){ok(/Mahalini/.test(await p2.textContent('#s-foryou .foryou small')),'kartu menyebut artis yang sering didengar: '+await p2.textContent('#s-foryou .foryou small'));
 await p2.click('#s-foryou [data-pall=foryou] >> nth=0');await p2.waitForTimeout(600);ok(await p2.evaluate(()=>window.__na.some(x=>x[0]==='nplayUrls'&&x[1]>=6)),'putar Untuk Kamu: '+JSON.stringify(await p2.evaluate(()=>window.__na)))}
if(shots)await p2.screenshot({path:shots+'/v13-foryou.png'});
errs.push(...errs2);

/* ---------- tanpa bridge Android (browser biasa) ---------- */
const p3=await ctx.newPage();const errs3=[];p3.on('pageerror',e=>errs3.push('pageerror '+e.message));
await p3.route('**/*mzstatic.com/**',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="#668"/></svg>'}));
await p3.goto(`http://localhost:${port}/index.html`);await p3.waitForSelector('#s-chart .tr',{timeout:8000}).catch(()=>{});
ok(errs3.length===0,'mode browser tanpa Android tanpa kesalahan: '+errs3.join('; '));
errs.push(...errs3);

await b.close();srv.close();
console.log(errs.length?errs.join('\n'):'SEMUA LULUS (v0.13)');process.exit(errs.length?1:0)})();
