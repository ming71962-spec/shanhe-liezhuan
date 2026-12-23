const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('fs'),path=require('path'),A=require('assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:path.resolve('../qa-runtime/chrome-headless-shell-linux64/chrome-headless-shell'),args:['--no-sandbox','--disable-gpu','--disable-background-networking']});
try{for(const mode of (process.argv[2]?[process.argv[2]]:['before','after'])){
 const ctx=await browser.newContext({viewport:{width:512,height:850}}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+path.resolve('building-'+mode+'.html'));await page.waitForFunction(()=>document.querySelector('#proof')?.textContent,{timeout:30000});const r=JSON.parse(await page.locator('#proof').textContent());
 if(r.ok){await page.screenshot({path:mode+'-512.png'});await page.setViewportSize({width:1100,height:850});await page.evaluate(()=>window.__showTower());await page.waitForTimeout(180);await page.screenshot({path:mode+'-1100.png'});await page.evaluate(()=>window.__showAttacker());await page.waitForTimeout(180);await page.screenshot({path:mode+'-attacker-1100.png'});await page.evaluate(()=>window.__showTower());r.negative=await page.evaluate(()=>window.__negative());}
 r.browserErrors=errors;console.log(mode,r.ok,r.error??'',errors);fs.writeFileSync(mode+'-512.json',JSON.stringify(r,null,2)+'\n');await ctx.close();
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
