const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('fs'),path=require('path'),A=require('assert/strict');
async function scroll(page,selector){return page.evaluate(sel=>{const e=document.querySelector(sel);if(!e)throw Error('missing '+sel);e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};},selector);}
async function click(page,selector){const r=await scroll(page,selector);await page.mouse.click(r.x+r.width/2,r.y+r.height/2);return r;}
(async()=>{const browser=await chromium.launch({executablePath:path.resolve('../qa-runtime/chrome-headless-shell-linux64/chrome-headless-shell'),args:['--no-sandbox','--disable-gpu','--disable-background-networking']});
try{for(const mode of (process.argv[2]?[process.argv[2]]:['before','mid','after'])){
 const ctx=await browser.newContext({viewport:{width:512,height:850}}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+path.resolve('building-'+mode+'.html'));await page.waitForFunction(()=>document.querySelector('#building-proof')?.textContent,{timeout:25000});const r=JSON.parse(await page.locator('#building-proof').textContent());
 if(r.ok&&mode==='after'){
  const chip='[data-unit-detail="reserved:world:test-grain-relief"]';await click(page,chip);await scroll(page,'[data-relief-trip]');r.planText=await page.locator('[data-relief-trip]').textContent();A.ok(r.planText.includes('待装粮'));await page.screenshot({path:'after-512.png'});
  r.destButton=await click(page,'[data-relief-trip] [data-camp]');A.ok(r.destButton.height>=44);r.destJump=await page.evaluate(()=>window.__selected());A.equal(r.destJump.selected.id,r.destJump.dest);
  await page.evaluate(()=>window.__showLoaded());await click(page,chip);await scroll(page,'[data-relief-trip]');r.loadText=await page.locator('[data-relief-trip]').textContent();A.ok(r.loadText.includes('已装粮'));
  r.courierButton=await click(page,'[data-relief-trip] [data-person]');A.ok(r.courierButton.height>=44);r.courierJump=await page.evaluate(()=>window.__selected());A.equal(r.courierJump.selected.id,r.courierJump.courier);await page.screenshot({path:'after-courier-512.png'});
  await page.setViewportSize({width:1100,height:850});await page.evaluate(()=>window.__showLoaded());await click(page,chip);await scroll(page,'[data-relief-trip]');await page.screenshot({path:'after-1100.png'});await click(page,'[data-relief-trip] [data-person]');await page.locator('#inspector-close').click();await page.waitForTimeout(100);await page.screenshot({path:'after-field-1100.png'});
 }else await page.screenshot({path:mode+'-512.png'});
 r.browserErrors=errors;console.log(mode,r.ok,r.error??'',r.ui,r.planText,r.loadText,errors);fs.writeFileSync(mode+'-512.json',JSON.stringify(r,null,2)+'\n');
 await ctx.close();
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
