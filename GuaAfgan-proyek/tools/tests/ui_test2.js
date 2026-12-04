const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ASSETS = '/home/claude/proj/app/src/main/assets';
const checks = []; const ok = (n, c, extra) => { checks.push([c?'PASS':'FAIL', n, extra===undefined?'':JSON.stringify(extra)]); };
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 390, height: 800 } })).newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.route('https://gua-afgan.invalid/**', route => {
    const u = new URL(route.request().url()); let p = u.pathname.slice(1) || 'index.html';
    if (p.startsWith('art/') || p.startsWith('media/')) return route.fulfill({status:404,body:''});
    if (!/gua-afgan/.test(route.request().url())) return route.abort();
    const f = path.join(ASSETS, p); route.fulfill({ status: 200, contentType: p.endsWith('.js') ? 'text/javascript' : 'text/html', body: fs.readFileSync(f) });
  });
  await page.route(/^https:\/\/(?!gua-afgan).*/, r => r.abort());
  await page.addInitScript(() => {
    const T = Array.from({length:50},(_,i)=>({id:100+i,title:'Lagu '+i,artist:'Artis',album:'A',dur:1,mod:1}));
    window.__c = [];
    const rec = n => (...a) => window.__c.push([n, ...a]);
    window.Android = { hasPermission:()=>true, requestPermission(){}, rescan(){}, count:()=>T.length,
      tracks:(o,l)=>JSON.stringify({total:T.length,items:T.slice(o,o+l)}), ids:()=>JSON.stringify(T.map(t=>t.id)),
      track:id=>{const t=T.find(x=>x.id==id);return t?JSON.stringify(t):''}, playing:rec('playing'), save(){},
      nplay:rec('nplay'), ntoggle:rec('ntoggle'), nnext:rec('nnext'), nprev:rec('nprev'), nseek:rec('nseek'), nmode:rec('nmode'), nspeed:rec('nspeed'),
      nstop:rec('nstop'), nsync:rec('nsync'), nsleep:rec('nsleep'), setEq:rec('setEq') };
  });
  await page.goto('https://gua-afgan.invalid/index.html');
  await page.waitForSelector('#libin .tr');
  const calls = () => page.evaluate(() => window.__c.splice(0));
  const nat = m => page.evaluate(m => window.nat(m), m);

  let c = await calls();
  ok('startup: setEq dikirim + nsync dipanggil', c.some(x=>x[0]==='setEq') && c.some(x=>x[0]==='nsync'), c.map(x=>x[0]));

  // putar -> jalur native, bukan audio web
  await page.click('#libin .tr:nth-child(3) .go');
  c = await calls();
  const np = c.find(x=>x[0]==='nplay');
  ok('klik lagu memanggil nplay', !!np);
  ok('nplay: 50 id, mulai dari 102', np && JSON.parse(np[1]).length===50 && np[2]==='102', np && [JSON.parse(np[1]).length,np[2],np[3],np[4],np[5]]);
  ok('audio web tidak dipakai', await page.evaluate(()=>A.paused && B.paused && !A.src));
  ok('legacy PlayService distop (playing(false))', c.some(x=>x[0]==='playing' && x[1]===false));
  ok('mini player tampil judul', (await page.textContent('#mt'))==='Lagu 2');

  // event native -> UI
  await nat({e:'nstate',playing:true,pw:true,st:3});
  ok('tombol putar jadi jeda', (await page.textContent('#mplay'))==='⏸');
  ok('legacy playing() tidak dipanggil saat native', !(await calls()).some(x=>x[0]==='playing'));
  await nat({e:'npos',p:30000,d:120000});
  ok('posisi & durasi', (await page.textContent('#cur'))==='0:30' && (await page.textContent('#dur'))==='2:00' && (await page.inputValue('#seek'))==='250');
  await nat({e:'tr',id:103});
  ok('transisi dari notifikasi mengubah judul', (await page.textContent('#mt'))==='Lagu 3');

  // kontrol
  await page.click('#mplay'); await page.click('#mini [data-step="1"]'); await page.click('#openp');
  await page.click('[data-step="-1"]'); await page.click('#shuf'); await page.click('#rep'); await page.click('#spd');
  await page.evaluate(()=>{const s=document.getElementById('seek');s.value=500;s.dispatchEvent(new Event('input',{bubbles:true}))});
  c = (await calls()).map(x=>x.join(':'));
  ok('toggle/next/prev ke native', ['ntoggle','nnext','nprev'].every(n=>c.some(x=>x===n)), c);
  ok('shuffle/repeat/speed/seek ke native', c.includes('nmode:true:false') && c.includes('nmode:true:true') && c.includes('nspeed:1.25') && c.includes('nseek:0.5'), c);
  await page.click('#closep');

  // equalizer
  await page.click('nav [data-tab="atur"]');
  const presets = await page.$$eval('#presets button', b=>b.map(x=>x.textContent));
  ok('preset lengkap', ['Normal','Pop','Rock','Jazz','Classical','Acoustic','Custom'].every(n=>presets.includes(n)), presets);
  await page.click('[data-preset="Rock"]');
  c = await calls(); const se = c.find(x=>x[0]==='setEq');
  ok('preset Rock dikirim ke native', se && se[1]==='[5,3,-1,3,5]', se);
  ok('Rock ditandai aktif', (await page.getAttribute('[data-preset="Rock"]','aria-pressed'))==='true' && (await page.getAttribute('[data-preset="Custom"]','aria-pressed'))==='false');
  await page.evaluate(()=>{const r=document.querySelector('#eq input');r.value=-4;r.dispatchEvent(new Event('input',{bubbles:true}))});
  ok('geser slider -> Custom aktif', (await page.getAttribute('[data-preset="Custom"]','aria-pressed'))==='true');
  await page.click('[data-preset="Normal"]'); await page.click('[data-preset="Custom"]');
  c = await calls(); const last = c.filter(x=>x[0]==='setEq').pop();
  ok('Custom memulihkan slider manual', last && last[1]==='[-4,3,-1,3,5]', last);
  ok('web AudioContext tidak dibuat untuk EQ native', await page.evaluate(()=>typeof ctx==='undefined'||!ctx));
  await page.click('[data-sleep="15"]'); c = await calls();
  ok('sleep timer native 15 menit', c.some(x=>x[0]==='nsleep'&&x[1]===15), c.map(x=>x.join(':')));

  // error + eq event
  await nat({e:'eq',ok:false}); ok('pesan EQ tidak didukung', (await page.textContent('#eqn')).includes('tidak tersedia'));
  await nat({e:'eq',ok:true}); ok('pesan EQ hilang bila didukung', (await page.textContent('#eqn'))==='');
  await page.click('nav [data-tab="koleksi"]');
  await nat({e:'nerr',msg:'Lagu tidak bisa diputar, dilewati.',final:false});
  ok('error non-final tidak membuka dialog', await page.evaluate(()=>document.getElementById('menu').hidden));
  await nat({e:'nerr',msg:'Gagal total',final:true});
  ok('error final tampil dialog', await page.evaluate(()=>!document.getElementById('menu').hidden));
  await page.click('#mclose');

  // sync setelah aplikasi dibuka kembali (halaman baru, native masih memutar)
  await page.reload(); await page.waitForSelector('#libin .tr'); await calls();
  await nat({e:'sync',ids:[100,101,102,103],id:102,playing:true,shuffle:true,repeat:false,speed:1.5});
  ok('sync memulihkan mini player', !(await page.evaluate(()=>document.getElementById('mini').hidden)) && (await page.textContent('#mt'))==='Lagu 2');
  ok('sync memulihkan tombol & kecepatan', (await page.getAttribute('#shuf','aria-pressed'))==='true' && (await page.textContent('#spd'))==='1.5×' && (await page.textContent('#mplay'))==='⏸');

  // fallback: tanpa bridge native baru, lagu lib tetap diputar lewat audio web (media/<id>)
  await page.evaluate(()=>{delete window.Android.nplay});
  await page.click('#libin .tr:nth-child(2) .go');
  ok('tanpa nplay: jatuh ke audio web', await page.evaluate(()=>A.src.includes('/media/101')));

  checks.forEach(x=>console.log(x.join(' | ')));
  console.log('page errors:', JSON.stringify(errors));
  console.log('FAILS:', checks.filter(x=>x[0]==='FAIL').length);
  await browser.close();
})();
