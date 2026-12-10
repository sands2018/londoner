import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist=process.env.LOADING_TEST_DIST??fileURLToPath(new URL('../dist/',import.meta.url));
const browserCache=fileURLToPath(new URL('../.playwright-browsers',import.meta.url));
if(existsSync(browserCache))process.env.PLAYWRIGHT_BROWSERS_PATH=browserCache;
const {chromium,expect}=await import('@playwright/test');
const legacyWorker=`self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request).then(c=>c||fetch(e.request))));`;
let worker='retired', blocked='', failure='';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.webmanifest':'application/manifest+json'};
const chineseFont=/\/noto-(?:sans|serif)-sc-chinese-simplified-\d+-normal-[\w-]+\.woff2?$/;
const fontCache='londoner-chinese-fonts-v1';
let requests, fontsUnavailable=false;
const nextFontName='noto-serif-sc-chinese-simplified-700-normal-testNextHash.woff2';
const serifFontName=readdirSync(resolve(dist,'assets')).find(name=>/^noto-serif-sc-chinese-simplified-700-normal-[\w-]+\.woff2$/.test(name));
assert.ok(serifFontName);
const server=createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(requests)requests.push(pathname);
 if(blocked&&pathname.includes(blocked))return; // Intentionally leave this request pending.
 if(failure&&pathname.includes(failure)&&(failure!=='BaccaratGame-'||pathname.endsWith('.css'))){res.writeHead(404);res.end('Missing previous deployment asset');return;}
 res.setHeader('Cache-Control','no-cache');
 if(chineseFont.test(pathname)){
  if(fontsUnavailable){res.writeHead(503);res.end();return;}
  // These HTTP responses are already older than the Pages freshness limit.
  res.setHeader('Cache-Control','max-age=600');
  res.setHeader('Age','601');
 }
 if(pathname==='/londoner/sw.js'&&worker==='legacy'){res.setHeader('Content-Type','text/javascript');res.end(legacyWorker);return;}
 if(pathname==='/londoner/seed.html'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Isolated cache fixture</title>');return;}
 // Serve the same bytes under a new hashed URL to simulate a font update.
 const assetPath=pathname.endsWith('/'+nextFontName)
  ? pathname.replace(nextFontName,serifFontName) : pathname;
 const file=resolve(dist,'.'+assetPath.replace(/^\/londoner(?=\/)/,'').replace(/\/$/,'/index.html'));
 if(!file.startsWith(resolve(dist)+sep)||!existsSync(file)){res.writeHead(404);res.end();return;}
 res.setHeader('Content-Type',types[extname(file)]??'application/octet-stream');res.end(readFileSync(file));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base=`http://127.0.0.1:${server.address().port}/londoner/`;
const browser=await chromium.launch();
const errors=[];
async function createPage(mobile=true) {
 const context=await browser.newContext({viewport:mobile?{width:412,height:915}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile});
 await context.addInitScript(()=>{
  if(!localStorage.getItem('loading-test')){
   localStorage.setItem('loading-test','saved data');
   localStorage.setItem('londoner.currentNumbers','[1,2,3]');
  }
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 return{page,context};
}
async function frame(page){return(await page.waitForSelector('#londoner-viewport')).contentFrame();}
async function saved(page){assert.equal(await page.evaluate(()=>localStorage.getItem('londoner.currentNumbers')),'[1,2,3]');}
async function seedWorker(page){
 worker='legacy';await page.goto(base+'seed.html');
 await page.evaluate(async()=>{
  await navigator.serviceWorker.register('sw.js',{scope:'./',updateViaCache:'none'});
  await navigator.serviceWorker.ready;
 });
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await page.evaluate(async()=>{
  const cache=await caches.open('londoner-shell-v5');
  await cache.put(new URL('./',location.href),new Response('<h1>STALE HTML</h1><script src="assets/deleted-old-entry.js"></script>',{headers:{'Content-Type':'text/html'}}));
  await caches.open('another-project-cache');
 });
}
try{
 // A request that never settles must offer recovery, matching the reported
 // title-only loading screen, rather than waiting forever without an action.
 const stalled=await createPage();await stalled.page.goto(base+'#lobby');let f=await frame(stalled.page);
 await f.getByRole('button',{name:'骰宝',exact:true}).waitFor();
 await stalled.page.clock.install();blocked='SicBoGame-';
 await f.getByRole('button',{name:'骰宝',exact:true}).click();
 await expect(f.locator('.sands-load-status h1')).toHaveText('骰宝');
 await stalled.page.clock.runFor(12500);
 await expect(f.getByRole('button',{name:'重新加载',exact:true})).toBeVisible();
 await stalled.page.screenshot({path:'test-results/sands/loading-stalled-android.png'});
 blocked='';await f.getByRole('button',{name:'重新加载',exact:true}).click();
 await stalled.page.waitForURL(/_reload=.*#sicbo$/);f=await frame(stalled.page);
 await f.locator('.sic-game').waitFor();await saved(stalled.page);await stalled.context.close();
 console.log('Pending game script: timeout recovery, fresh document and saved data passed');

 // A missing CSS or JS chunk must be caught without crashing the whole app.
 for(const [asset,hash,selector,title] of [
  ['BaccaratGame-','baccarat','.bac-game','百家乐'],
  ['SicBoGame-','sicbo','.sic-game','骰宝'],
 ]){
  const broken=await createPage(false);failure=asset;await broken.page.goto(base+'#'+hash);f=await frame(broken.page);
  await expect(f.locator('.sands-load-status.is-failed')).toBeVisible();
  await expect(f.locator('.sands-load-status h1')).toHaveText(title);
  await f.getByText('错误详情',{exact:true}).click();assert.ok((await f.locator('.sands-load-status pre').innerText()).length>10);
  failure='';await f.getByRole('button',{name:'重新加载',exact:true}).click();
  await broken.page.waitForURL(new RegExp('_reload=.*#'+hash+'$'));f=await frame(broken.page);await f.locator(selector).waitFor();
  await saved(broken.page);await broken.context.close();
 }
 console.log('Missing deployed JS/CSS: error boundary and reload recovery passed');

 for(const mobile of [true,false]){
  const roulette=await createPage(mobile);
  const loginRequests=[];
  await roulette.context.route('https://**/rest/v1/rpc/**',route=>{loginRequests.push(route.request().url());return route.abort();});
  await roulette.page.goto(base+'#lobby');f=await frame(roulette.page);
  await f.getByRole('button',{name:'二十一点',exact:true}).click();
  await expect(f.locator('.sands-blackjack-host')).toBeVisible();
  await f.getByRole('button',{name:'返回大厅',exact:true}).click();
  // Emulate losing the network, or a new release replacing old assets, after
  // the lobby has loaded. Opening roulette must not fetch another JS/CSS file.
  const scripts=[];
  await roulette.context.route('**/assets/**',route=>{
   if(!/\.(js|css)$/.test(new URL(route.request().url()).pathname))return route.continue();
   scripts.push(route.request().url());
   return route.abort();
  });
  await f.getByRole('button',{name:'轮盘',exact:true}).click();
  await expect(f.locator('.app-shell')).toBeVisible();
  await expect(f.getByRole('button',{name:'登录',exact:true})).toBeVisible();
  assert.deepEqual(scripts,[]);
  assert.deepEqual(loginRequests,[]);
  await saved(roulette.page);await roulette.context.close();
 }
 console.log('Roulette opens from the loaded lobby on desktop and mobile without more scripts, styles or login requests');

 const savedLogin=await createPage();
 await savedLogin.context.addInitScript(()=>{
  localStorage.setItem('londoner.sharedLogin',JSON.stringify({u:'test-fixture',p:'test-fixture'}));
 });
 let loginStarted=false;
 await savedLogin.context.route('https://**/rest/v1/rpc/**',()=>{loginStarted=true;});
 await savedLogin.page.goto(base+'#roulette',{waitUntil:'domcontentloaded'});f=await frame(savedLogin.page);
 await expect.poll(()=>loginStarted).toBe(true);
 await expect(f.locator('.app-shell')).toBeVisible();
 await expect(f.getByRole('button',{name:'登录',exact:true})).toBeVisible();
 await saved(savedLogin.page);await savedLogin.context.close();
 console.log('Direct roulette link opens while the saved-login request is still pending');

 const controlled=await createPage();await seedWorker(controlled.page);
 // The versioned link reaches new HTML while the old worker still controls it.
 await controlled.page.goto(base+'?new_build=1#sicbo');
 await controlled.page.waitForURL(/_reload=.*#sicbo$/);f=await frame(controlled.page);await f.locator('.sic-game').waitFor();
 await expect.poll(()=>controlled.page.evaluate(()=>navigator.serviceWorker.controller?.scriptURL)).toBe(base+'font-cache-sw.js');
 const recoveredCaches=await controlled.page.evaluate(()=>caches.keys());
 assert.ok(recoveredCaches.includes('another-project-cache'));
 assert.ok(recoveredCaches.every(key=>key==='another-project-cache'||key===fontCache));
 await saved(controlled.page);await controlled.context.close();
 console.log('Existing SW controller: cache retirement, fresh document and unrelated cache preservation passed');

 const retired=await createPage();await seedWorker(retired.page);
 worker='retired';await retired.page.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();await reg.update();});
 await expect.poll(()=>retired.page.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
 assert.deepEqual(await retired.page.evaluate(()=>caches.keys()),['another-project-cache']);
 await retired.page.goto(base+'#baccarat');f=await frame(retired.page);await f.locator('.bac-game').waitFor();
 await saved(retired.page);await retired.context.close();
 console.log('Old-worker update: stale cached HTML retired without deleting saved data passed');

 const cachedFonts=await createPage();
 requests=[];
 await cachedFonts.page.goto(base+'#lobby');
 f=await frame(cachedFonts.page);
 await f.getByRole('button',{name:'轮盘',exact:true}).waitFor();
 await expect.poll(()=>cachedFonts.page.evaluate(()=>navigator.serviceWorker.controller?.scriptURL)).toBe(base+'font-cache-sw.js');
 const loadChineseFonts=()=>f.evaluate(async()=>{
  const fonts=await Promise.all([
   document.fonts.load('400 16px "Noto Sans SC"','私人牌桌'),
   document.fonts.load('500 16px "Noto Sans SC"','轮盘'),
   document.fonts.load('700 26px "Noto Serif SC"','轮盘'),
  ]);
  return fonts.every(matches=>matches.some(face=>face.status==='loaded'));
 });
 assert.ok(await loadChineseFonts());
 const getCachedFonts=()=>cachedFonts.page.evaluate(async name=>{
  if(!await caches.has(name))return [];
  return (await (await caches.open(name)).keys()).map(request=>new URL(request.url).pathname);
 },fontCache);
 // Loading may beat service-worker activation on a fresh install. The next visit
 // is controlled, and any fonts it needs can be cached without delaying startup.
 if((await getCachedFonts()).length<3){
  await cachedFonts.page.goto(base+'?warm=1#lobby');f=await frame(cachedFonts.page);
  await f.getByRole('button',{name:'轮盘',exact:true}).waitFor();
  assert.ok(await loadChineseFonts());
 }
 await expect.poll(async()=>(await getCachedFonts()).length).toBe(3);
 const initialFonts=await getCachedFonts();
 assert.ok(initialFonts.every(name=>chineseFont.test(name)));
 assert.ok(initialFonts.every(name=>requests.includes(name)));
 assert.deepEqual(await cachedFonts.page.evaluate(()=>caches.keys()),[fontCache]);

 fontsUnavailable=true;
 requests=[];
 await cachedFonts.page.goto(base+'?warm=2#lobby');f=await frame(cachedFonts.page);
 await f.getByRole('button',{name:'轮盘',exact:true}).waitFor();
 assert.ok(await loadChineseFonts());
 assert.deepEqual(requests.filter(name=>chineseFont.test(name)),[]);
 assert.ok(requests.includes('/londoner/'));
 assert.ok(requests.some(name=>name.endsWith('.js')&&!name.endsWith('/font-cache-sw.js')));
 assert.ok(requests.some(name=>name.endsWith('.css')));
 assert.deepEqual(await getCachedFonts(),initialFonts);
 const loadUpdatedFont=()=>f.evaluate(async name=>{
  try{
   await new FontFace('UpdatedFontFixture',`url(assets/${name})`).load();
   return true;
  }catch{return false;}
 },nextFontName);
 assert.equal(await loadUpdatedFont(),false);
 assert.deepEqual(await getCachedFonts(),initialFonts);
 fontsUnavailable=false;
 // Use another controlled document to reset the browser's failed-font resource cache.
 await cachedFonts.page.goto(base+'?warm=3#lobby');f=await frame(cachedFonts.page);
 await f.getByRole('button',{name:'轮盘',exact:true}).waitFor();
 assert.equal(await loadUpdatedFont(),true);
 const updatedPath='/londoner/assets/'+nextFontName;
 assert.equal(requests.filter(name=>name===updatedPath).length,2);
 await expect.poll(getCachedFonts).toContain(updatedPath);
 await saved(cachedFonts.page);await cachedFonts.context.close();
 fontsUnavailable=false;requests=undefined;
 console.log('Chinese fonts reuse expired HTTP responses without network; new font URLs retry after errors and HTML, JS and CSS still reach the server');
 assert.deepEqual(errors,[]);
}finally{
 await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
}
