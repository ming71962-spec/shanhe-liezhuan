const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('fs'),path=require('path'),A=require('assert/strict');
async function scroll(page,selector){return page.evaluate(sel=>{const e=document.querySelector(sel);if(!e)throw Error('missing '+sel);e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};},selector);}
(async()=>{const browser=await chromium.launch({executablePath:path.resolve('../qa-runtime/chrome-headless-shell-linux64/chrome-headless-shell'),args:['--no-sandbox','--disable-gpu','--disable-background-networking']});
try{for(const mode of (process.argv[2]?[process.argv[2]]:['before','mid','after'])){
 const ctx=await browser.newContext({viewport:{width:512,height:850}}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+path.resolve('building-'+mode+'.html'));await page.waitForFunction(()=>document.querySelector('#building-proof')?.textContent,{timeout:25000});
 const r=JSON.parse(await page.locator('#building-proof').textContent());
 if(r.ok&&r.hasPost){
   const b=await scroll(page,'[data-inspect="army-post"]');r.button=b;A.ok(b.height>=44);
   await page.screenshot({path:mode+'-512.png'});await page.mouse.click(b.x+b.width/2,b.y+b.height/2);
   r.jump=await page.evaluate(()=>window.__selected());A.equal(r.jump.selected,null);A.ok(Math.abs(r.jump.camera.x-55.5)<.01&&Math.abs(r.jump.camera.y-50.5)<.01,JSON.stringify(r.jump));
   await page.waitForTimeout(80);await page.screenshot({path:'after-map-512.png'});
   await page.setViewportSize({width:1100,height:850});await page.evaluate(()=>window.__buildingField());await scroll(page,'[data-army-post]');await page.screenshot({path:'after-1100.png'});
   const c=await scroll(page,'[data-inspect="army-post"]');await page.mouse.click(c.x+c.width/2,c.y+c.height/2);await page.waitForTimeout(100);await page.screenshot({path:'after-map-1100.png'});
 }else await page.screenshot({path:mode+'-512.png'});
 r.browserErrors=errors;console.log(mode,JSON.stringify(r));fs.writeFileSync(mode+'-512.json',JSON.stringify(r,null,2)+'\n');
 await ctx.close();
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
