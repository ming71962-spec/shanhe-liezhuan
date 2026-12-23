const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('fs'),path=require('path'),A=require('assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:path.resolve('../qa-runtime/chrome-headless-shell-linux64/chrome-headless-shell'),args:['--no-sandbox','--disable-gpu','--disable-background-networking']});
try{for(const mode of (process.argv[2]?[process.argv[2]]:['before','mid','after'])){
 const ctx=await browser.newContext({viewport:{width:512,height:850}}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+path.resolve('building-'+mode+'.html'));await page.waitForFunction(()=>document.querySelector('#proof')?.textContent,{timeout:30000});
 const r=JSON.parse(await page.locator('#proof').textContent());
 if(r.ok){
  await page.screenshot({path:mode+'-512.png'});
  if(mode!=='before'){const c=await page.evaluate(()=>window.__capture());const pt=r.working.body;await page.mouse.click(c.x+pt.x,c.y+pt.y);r.clicked=await page.evaluate(()=>window.__selected());A.equal(r.clicked.id,r.unit);A.equal(r.clicked.kind,'unit');}
  await page.setViewportSize({width:1100,height:850});await page.waitForTimeout(100);await page.evaluate(()=>window.__show());await page.screenshot({path:mode+'-1100.png'});
  const work=await page.evaluate(()=>window.__workCanvas());fs.writeFileSync(mode+'-work-canvas.png',Buffer.from(work.split(',')[1],'base64'));r.finished=await page.evaluate(()=>window.__finish());
 }
 r.browserErrors=errors;console.log(mode,r.ok,r.error??'',errors);fs.writeFileSync(mode+'-512.json',JSON.stringify(r,null,2)+'\n');await ctx.close();
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
