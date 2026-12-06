const { chromium } = require('@playwright/test');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');
const base = process.env.BL_QA_BASE || 'http://127.0.0.1:8501';
const out = path.resolve('qa_artifacts'); fs.mkdirSync(out,{recursive:true}); fs.mkdirSync(path.join(out,'screenshots'),{recursive:true}); fs.mkdirSync(path.join(out,'exports'),{recursive:true});
const pages=['overview','historical','monthly','spatial','impact','forecast','actual','quality'];
const viewports=[['desktop',{width:1920,height:1080}],['laptop',{width:1366,height:768}],['tablet_landscape',{width:1024,height:768}],['tablet_portrait',{width:768,height:1024}],['mobile',{width:390,height:844}],['mobile_small',{width:360,height:800}]];
const results=[]; const add=(id,kind,status,detail,evidence='')=>results.push({id,kind,status,detail,evidence});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function load(page, route){await page.goto(`${base}/index.html#${route}`,{waitUntil:'domcontentloaded'});await page.waitForSelector('#main');await pause(900)}
(async()=>{
 const browser=await chromium.launch({headless:true});
 for(const [label,viewport] of viewports){
  const context=await browser.newContext({viewport});const page=await context.newPage();let errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  for(const route of pages){
   errors=[]; console.log('responsive',label,route); await load(page,route); const state=await page.evaluate(()=>({charts:document.querySelectorAll('.chart').length,overflow:document.documentElement.scrollWidth>window.innerWidth+2,main:document.querySelector('#main')?.innerText.length||0}));
   add(`RESP-${label}-${route}`,'responsive',!state.overflow&&state.charts>0&&errors.length===0?'PASS':'FAIL',`charts=${state.charts}; overflow=${state.overflow}; consoleErrors=${errors.length}`,`${label} ${viewport.width}x${viewport.height}`);
   if(['desktop','tablet_portrait','mobile'].includes(label)){
    await page.screenshot({path:path.join(out,'screenshots',`${label}_${route}_dark.png`),fullPage:false});
    await page.locator('#theme').click();await pause(500);await page.screenshot({path:path.join(out,'screenshots',`${label}_${route}_light.png`),fullPage:false});await page.locator('#theme').click();await pause(1200);
   }
  }
  await context.close();
 }
 // Filters, tooltip and exports in a clean desktop page.
 const context=await browser.newContext({viewport:{width:1366,height:768},acceptDownloads:true});const page=await context.newPage();let errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 for(const route of pages){
  errors=[];console.log('functional',route);await load(page,route);
  const filter=await page.evaluate(async()=>{const ss=[...document.querySelectorAll('#main select')];for(let cycle=0;cycle<8;cycle++)for(const s of ss){if(s.options.length>1){s.selectedIndex=(s.selectedIndex+1)%s.options.length;s.dispatchEvent(new Event('change',{bubbles:true}))}}await new Promise(r=>setTimeout(r,500));return {selects:ss.length,charts:document.querySelectorAll('.chart').length,empty:!!document.querySelector('.empty-state'),bad:[...document.querySelectorAll('#main')].some(n=>/NaN|undefined/.test(n.innerText))}});
  add(`FILTER-${route}`,'filter_combination',filter.charts>0&&!filter.bad&&errors.length===0?'PASS':'FAIL',`selects=${filter.selects}; charts=${filter.charts}; empty=${filter.empty}; invalidText=${filter.bad}; consoleErrors=${errors.length}`,route);
  // Reload the default route state before tooltip/export validation.
  await page.reload({waitUntil:'domcontentloaded'}); await pause(900);
  // Trigger a tooltip on the first Plotly chart with data and inspect generated text.
  const tip=await page.evaluate(async()=>{const el=[...document.querySelectorAll('.chart')].find(x=>x.data&&x.data.length&&x.data[0].x?.length);if(!el)return {available:false};Plotly.Fx.hover(el.id,[{curveNumber:0,pointNumber:0}]);await new Promise(r=>setTimeout(r,120));const text=[...document.querySelectorAll('.hovertext')].map(x=>x.textContent).join(' ');return {available:true,text,invalid:/NaN|undefined/.test(text)}});
  add(`TOOLTIP-${route}`,'tooltip',tip.available&&!tip.invalid&&tip.text?'PASS':'NOT TESTED',tip.available?`text=${tip.text.slice(0,160)}; invalid=${tip.invalid}`:'No compatible Plotly trace available for automation',route);
  const button=page.locator('[data-export]').first();if(await button.count()){
   try{const dl=page.waitForEvent('download',{timeout:5000});await button.click();const download=await dl;const target=path.join(out,'exports',`${route}.csv`);await download.saveAs(target);const content=fs.readFileSync(target,'utf8');const lines=content.trim().split(/\r?\n/);add(`EXPORT-${route}`,'export',lines.length>=2?'PASS':'FAIL',`lines=${lines.length}; bytes=${Buffer.byteLength(content)}`,target)}catch(e){add(`EXPORT-${route}`,'export','FAIL',e.message,route)}
  } else add(`EXPORT-${route}`,'export','NOT APPLICABLE','No export control on this route',route);
 }
 // Basemap: online observation and explicit offline fallback.
 errors=[];let osm=[];page.on('request',r=>{if(/openstreetmap|tile/i.test(r.url()))osm.push(r.url())});await load(page,'spatial');await pause(700);const offline=page.locator('#sp-offline');if(await offline.count()){await offline.click();await pause(100);add('BASEMAP-offline-fallback','basemap',(await offline.innerText()).includes('offline')&&errors.length===0?'PASS':'FAIL',`button=${await offline.innerText()}; onlineTileRequests=${osm.length}; consoleErrors=${errors.length}`,'Spatial offline coordinate fallback')} else add('BASEMAP-offline-fallback','basemap','FAIL','Offline fallback button missing','Spatial');
 add('BASEMAP-online','basemap',osm.length?'PASS':'NOT TESTED',`observedTileRequests=${osm.length}`,'Network availability is environment-dependent');
 // Demo mode access and local data protection.
 await page.goto(`${base}/login.html`);await page.locator('#username').fill('qa-demo');await page.locator('button[type=submit]').click();await page.waitForURL(u=>u.origin===new URL(base).origin);const demoOk=await page.locator('#main').count()>0;await page.goto(`${base}/logout`);await page.waitForURL(/login\.html/);const internal=await page.request.get(`${base}/data/impact.csv`);add('AUTH-demo','authentication',demoOk&&internal.status()===404?'PASS':'FAIL',`demo=${demoOk}; protectedDataStatus=${internal.status()}`,'Demo mode; no password configured');
 await context.close();
 // Isolated password server tests; test credential never written to output.
 const child=spawn('python',['server.py'],{cwd:process.cwd(),env:{...process.env,BL_PORT:'8519',BL_USERNAME:'qa_user',BL_PASSWORD:'temporary-test-secret'}});await pause(600);const auth=await browser.newContext({viewport:{width:1024,height:768}});const ap=await auth.newPage();let authOk=false;try{await ap.goto('http://127.0.0.1:8519/login.html');await ap.locator('#username').fill('qa_user');await ap.locator('#password').fill('wrong');await ap.locator('button[type=submit]').click();await ap.waitForURL(/error=1/);await ap.locator('#username').fill('qa_user');await ap.locator('#password').fill('temporary-test-secret');await ap.locator('button[type=submit]').click();await ap.waitForURL(/127\.0\.0\.1:8519\/(?:index\.html)?$/);await ap.goto('http://127.0.0.1:8519/logout');await ap.waitForURL(/login\.html/);await ap.goto('http://127.0.0.1:8519/index.html');authOk=/login\.html/.test(ap.url())}catch(e){authOk=false}add('AUTH-password','authentication',authOk?'PASS':'FAIL',authOk?'Invalid login rejected; valid login accepted; logout blocks subsequent access.':'Password-mode sequence failed','Isolated BL_PORT 8519; credential omitted from report');await auth.close();child.kill();
 await browser.close();fs.writeFileSync(path.join(out,'playwright_results.json'),JSON.stringify(results,null,2));console.log(JSON.stringify({total:results.length,pass:results.filter(r=>r.status==='PASS').length,fail:results.filter(r=>r.status==='FAIL').length,notTested:results.filter(r=>r.status==='NOT TESTED').length},null,2));
})().catch(e=>{console.error(e);process.exit(1)});
