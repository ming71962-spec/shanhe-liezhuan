const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('fs'),path=require('path');
(async()=>{const browser=await chromium.launch({executablePath:path.resolve('../qa-runtime/chrome-headless-shell-linux64/chrome-headless-shell'),args:['--no-sandbox','--disable-gpu','--disable-background-networking']});
try{for(const mode of (process.argv[2]?[process.argv[2]]:['before','shade','after'])){
 const ctx=await browser.newContext({viewport:{width:512,height:850}}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+path.resolve('building-'+mode+'.html'));await page.waitForFunction(()=>document.querySelector('#building-proof')?.textContent,{timeout:25000});
 const r=JSON.parse(await page.locator('#building-proof').textContent());r.browserErrors=errors;console.log(mode,JSON.stringify(r));fs.writeFileSync(mode+'-512.json',JSON.stringify(r,null,2)+'\n');await page.screenshot({path:mode+'-512.png'});
 if(mode==='after'&&r.ok){await page.setViewportSize({width:1100,height:850});await page.waitForTimeout(150);await page.screenshot({path:'after-1100.png'});await page.evaluate(()=>window.__buildingField());await page.waitForTimeout(120);await page.screenshot({path:'after-field-1100.png'});}
 await ctx.close();
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
