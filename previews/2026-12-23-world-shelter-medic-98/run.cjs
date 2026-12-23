const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('fs'),path=require('path'),A=require('assert/strict');
async function scroll(page,selector){return page.evaluate(sel=>{const e=document.querySelector(sel);if(!e)throw Error('missing '+sel);e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};},selector);}
async function click(page,selector){const r=await scroll(page,selector);await page.mouse.click(r.x+r.width/2,r.y+r.height/2);return r;}
(async()=>{const browser=await chromium.launch({executablePath:path.resolve('../qa-runtime/chrome-headless-shell-linux64/chrome-headless-shell'),args:['--no-sandbox','--disable-gpu','--disable-background-networking']});
try{for(const mode of (process.argv[2]?[process.argv[2]]:['before','mid','after'])){
 const ctx=await browser.newContext({viewport:{width:512,height:850}}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+path.resolve('building-'+mode+'.html'));await page.waitForFunction(()=>document.querySelector('#building-proof')?.textContent,{timeout:25000});
 const r=JSON.parse(await page.locator('#building-proof').textContent());if(mode==='after')fs.writeFileSync('natural-fixture.json',await page.evaluate(()=>window.__naturalRaw));
 if(r.ok&&mode==='after'){
   const chip='[data-unit-detail="reserved:world:test-shelter-medic"]';
   await click(page,chip);await scroll(page,'[data-care-patient]');await page.screenshot({path:'after-512.png'});
   r.patientButton=await click(page,'[data-care-patient] button');A.ok(r.patientButton.height>=44);
   r.patientJump=await page.evaluate(()=>window.__selected());A.equal(r.patientJump.selected.id,r.patientJump.patient);
   await page.evaluate(()=>window.__showTransit());await click(page,chip);await scroll(page,'[data-inspect="care-site"]');await page.screenshot({path:'after-transit-512.png'});
   r.siteButton=await click(page,'[data-inspect="care-site"]');A.ok(r.siteButton.height>=44);r.siteJump=await page.evaluate(()=>window.__selected());A.equal(r.siteJump.selected,null);
   await page.setViewportSize({width:1100,height:850});await page.evaluate(()=>window.__showCare());await click(page,chip);await scroll(page,'[data-care-patient]');await page.screenshot({path:'after-1100.png'});
   await page.locator('#inspector-close').click();await page.waitForTimeout(80);await page.screenshot({path:'after-field-1100.png'});
 }else await page.screenshot({path:mode+'-512.png'});
 r.browserErrors=errors;console.log(mode,r.ok,r.error??'',r.ui,r.patientJump,r.siteJump,errors);fs.writeFileSync(mode+'-512.json',JSON.stringify(r,null,2)+'\n');
 await ctx.close();
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
