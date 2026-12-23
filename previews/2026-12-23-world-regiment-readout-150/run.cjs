const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('fs'),path=require('path'),A=require('assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:path.resolve('../qa-runtime/chrome-headless-shell-linux64/chrome-headless-shell'),args:['--no-sandbox','--disable-gpu','--disable-background-networking']});
try{for(const mode of (process.argv[2]?[process.argv[2]]:['before','mid','after'])){
 const ctx=await browser.newContext({viewport:{width:512,height:850}}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+path.resolve('building-'+mode+'.html'));await page.waitForFunction(()=>document.querySelector('#proof')?.textContent,{timeout:30000});
 const r=JSON.parse(await page.locator('#proof').textContent());
 if(r.ok){
  r.map=await page.evaluate(()=>window.__showMap());if(mode==='after'){A.equal(r.map.length,2,'both actual army flags must remain visible');A.ok(r.map.some(b=>/^战\d+$/.test(b.text)),'real local count');}await page.screenshot({path:mode+'-map-512.png'});
  await page.evaluate(()=>window.__showPanel());
  r.panelRebuilds=await page.evaluate(()=>new Promise(resolve=>{let count=0;const el=document.querySelector('#inspector-content');const o=new MutationObserver(records=>{count+=records.filter(r=>r.type==='childList'&&r.target===el).length;});o.observe(el,{childList:true});setTimeout(()=>{o.disconnect();resolve(count);},1100);}));
  if(r.has){A.equal(r.panelRebuilds,0,'paused unchanged panel must retain DOM');
   const box=page.locator('[data-army-field]');await box.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));r.panel=await box.textContent();
   A.ok(r.panel.includes('军团实际战况')&&r.panel.includes('实际接敌')&&r.panel.includes('当前军令'));
   await page.screenshot({path:mode+'-panel-512.png'});
   const button=box.locator('button[data-person]').first();const id=Number(await button.getAttribute('data-person'));const bounds=await button.boundingBox();r.buttonSize=bounds;A.ok(bounds.height>=44,'touch target');
   await button.click();r.jumped=await page.evaluate(()=>window.__selected());A.equal(r.jumped.id,id);
  }else{await page.screenshot({path:mode+'-panel-512.png'});}
  await page.setViewportSize({width:1100,height:850});await page.waitForTimeout(100);r.wideMap=await page.evaluate(()=>window.__showMap());await page.screenshot({path:mode+'-map-1100.png'});
  if(r.has){await page.evaluate(()=>window.__showPanel());await page.locator('[data-army-field]').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await page.screenshot({path:mode+'-panel-1100.png'});}
  r.negative=await page.evaluate(()=>window.__negative());
 }
 r.browserErrors=errors;console.log(mode,r.ok,r.error??'',errors);fs.writeFileSync(mode+'-512.json',JSON.stringify(r,null,2)+'\n');await ctx.close();
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
