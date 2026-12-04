const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ASSETS = '/home/claude/proj/app/src/main/assets';
const N = +process.argv[2] || 5000;

function wav(sec){const sr=8000,n=sr*sec,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);return b}

(async () => {
  const browser = await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type()==='error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  const reqs = {media:0, art:0};
  const W = wav(30);
  await page.route('https://gua-afgan.invalid/**', route => {
    const u = new URL(route.request().url()); let p = u.pathname.slice(1) || 'index.html';
    if (p.startsWith('media/')) { reqs.media++; const h=route.request().headers().range; 
      if (h){const m=/bytes=(\d+)-(\d*)/.exec(h);const s=+m[1],e=m[2]?+m[2]:W.length-1;return route.fulfill({status:206,headers:{'Content-Type':'audio/wav','Accept-Ranges':'bytes','Content-Range':`bytes ${s}-${e}/${W.length}`},body:W.subarray(s,e+1)})}
      return route.fulfill({status:200,contentType:'audio/wav',headers:{'Accept-Ranges':'bytes'},body:W}); }
    if (p.startsWith('art/')) { reqs.art++; return route.fulfill({status:404,body:''}); }
    if (/^(https?:)?\/\/(api\.jamendo|musicbrainz|coverartarchive)/.test(route.request().url())) return route.abort();
    const f = path.join(ASSETS, p);
    if (!fs.existsSync(f)) return route.fulfill({status:404,body:''});
    route.fulfill({ status: 200, contentType: p.endsWith('.js') ? 'text/javascript' : 'text/html', body: fs.readFileSync(f) });
  });
  await page.addInitScript(n => {
    const T = Array.from({length:n},(_,i)=>({id:1000+i,title:(i%7===0?'Afgan ':'Lagu ')+String(i).padStart(5,'0'),artist:i%5===0?'Afgan':'Artis '+(i%40),album:'Album '+(i%90),dur:200000,mod:1700000000+i}));
    const f=q=>{q=(q||'').trim().toLowerCase();if(!q)return T;const w=q.split(/\s+/);return T.filter(t=>{const h=(t.title+' '+t.artist+' '+t.album).toLowerCase();return w.every(x=>h.includes(x))})};
    window.__calls=[]; window.__played=[];
    window.Android={hasPermission:()=>true,requestPermission(){},rescan(){},count:q=>f(q).length,
      tracks:(o,l,q)=>{const r=f(q);return JSON.stringify({total:r.length,items:r.slice(o,o+l)})},
      ids:q=>JSON.stringify(f(q).map(t=>t.id)),track:id=>{const t=T.find(x=>x.id==id);return t?JSON.stringify(t):''},
      playing(on,t){window.__played.push([on,t])},save(){}};
  }, N);
  const t0 = Date.now();
  await page.goto('https://gua-afgan.invalid/index.html');
  await page.waitForSelector('#libin .tr');
  const tFirst = Date.now() - t0;
  const out = {};
  out.firstRowsMs = tFirst;
  out.count = await page.textContent('#lcount');
  out.domRows = await page.locator('#libin .tr').count();
  out.activeTab = await page.evaluate(()=>[...document.querySelectorAll('nav button')].find(b=>b.getAttribute('aria-current')==='true').textContent.trim());
  out.jamendoSearchOnStart = await page.evaluate(()=>document.getElementById('st').textContent);

  // scroll ke tengah & akhir
  const sc = async y => { const t=Date.now(); await page.evaluate(y=>{document.getElementById('main').scrollTop=y},y); await page.waitForFunction(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
    return {ms:Date.now()-t, first: await page.evaluate(()=>document.querySelector('#libin .tr b').textContent), rows: await page.locator('#libin .tr').count()} };
  out.scrollMiddle = await sc(68*Math.floor(N/2));
  out.scrollEnd = await sc(68*N);
  out.lastTitle = await page.evaluate(()=>[...document.querySelectorAll('#libin .tr b')].pop().textContent);
  await sc(0);

  // pencarian
  let t=Date.now(); await page.fill('#lq','afgan 0007'); await page.waitForFunction(()=>document.getElementById('lcount').textContent.startsWith('4 '),null,{timeout:3000}).catch(()=>{});
  out.searchMs = Date.now()-t; out.searchCount = await page.textContent('#lcount'); out.searchRow = await page.textContent('#libin .tr b');
  await page.fill('#lq',''); await page.waitForFunction(n=>document.getElementById('lcount').textContent.replace(/\D/g,'')==String(n),N);

  // fallback placeholder untuk cover yang 404
  await page.waitForTimeout(400);
  out.fallbackImgs = await page.evaluate(()=>[...document.querySelectorAll('#libin img')].filter(i=>i.src.startsWith('data:image/svg')).length);

  // putar lagu: klik baris ke-3
  await page.click('#libin .tr:nth-child(3) .go');
  await page.waitForFunction(()=>!document.getElementById('mini').hidden);
  out.miniTitle = await page.textContent('#mt');
  await page.waitForTimeout(1500);
  out.audioState = await page.evaluate(()=>({paused:A.paused,t:A.currentTime,src:A.src.replace(location.origin,''),err:A.error&&A.error.code}));
  out.mediaRequests = reqs.media;
  // berikutnya
  await page.click('#mini [data-step="1"]'); await page.waitForTimeout(300);
  out.afterNext = await page.textContent('#mt');
  // favorit lalu playlist menampilkan lagu lib
  await page.click('#openp'); await page.click('#fav'); await page.click('#closep');
  await page.click('nav [data-tab="playlist"]');
  out.favRows = await page.locator('#lists .tr').count();
  out.favTitle = await page.evaluate(()=>(document.querySelector('#lists .tr b')||{}).textContent);
  // buka tab online: Jamendo malas
  await page.click('nav [data-tab="online"]'); await page.waitForTimeout(200);
  out.jamendoAfterOpen = await page.textContent('#st');
  out.errors = errors;
  console.log(JSON.stringify(out,null,1));
  await browser.close();
})();
