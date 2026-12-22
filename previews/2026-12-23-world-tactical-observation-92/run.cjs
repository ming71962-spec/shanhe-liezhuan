const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('fs'),path=require('path'),A=require('assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:path.resolve('../qa-runtime/chrome-headless-shell-linux64/chrome-headless-shell'),args:['--no-sandbox','--disable-gpu','--disable-background-networking']});
async function scroll(page,selector){return page.evaluate(sel=>{const e=document.querySelector(sel);if(!e)throw Error('missing '+sel);e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};},selector);}
async function click(page,selector){const r=await scroll(page,selector);await page.mouse.click(r.x+r.width/2,r.y+r.height/2);return r;}
try{for(const mode of (process.argv[2]?[process.argv[2]]:['before','mid','after'])){
 const ctx=await browser.newContext({viewport:{width:512,height:850}}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+path.resolve('building-'+mode+'.html'));await page.waitForFunction(()=>document.querySelector('#building-proof')?.textContent,{timeout:25000});
 const r=JSON.parse(await page.locator('#building-proof').textContent());
 if(r.ok){
  await scroll(page,'[data-combat-contact]');await page.waitForTimeout(120);await page.screenshot({path:mode+'-512.png'});
  if(r.hasFeature){
   r.allyButton=await click(page,'[data-escort-person]');A.ok(r.allyButton.height>=44);r.selectedAlly=await page.evaluate(()=>window.__selected());A.equal(r.selectedAlly.selected.id,r.selectedAlly.ally);
   await page.evaluate(()=>window.__showBrave());
  }
  r.contactButton=await click(page,'[data-inspect="combat-contact"]');if(r.hasFeature)A.ok(r.contactButton.height>=44,JSON.stringify(r.contactButton));
  r.pins=await page.evaluate(()=>window.__pins());A.equal(r.pins.length,mode==='after'?3:2);
  r.camera=await page.evaluate(()=>window.__selected());await page.waitForTimeout(80);await page.screenshot({path:mode+'-map-512.png'});
  if(mode==='after'){
   await page.setViewportSize({width:1100,height:850});await page.evaluate(()=>window.__showBrave());await scroll(page,'[data-combat-contact]');await page.screenshot({path:'after-1100.png'});
   r.contactButton=await click(page,'[data-inspect="combat-contact"]');if(r.hasFeature)A.ok(r.contactButton.height>=44,JSON.stringify(r.contactButton));await page.waitForTimeout(100);await page.screenshot({path:'after-map-1100.png'});
   await page.evaluate(()=>window.__retarget());r.pinsAfterRetarget=await page.evaluate(()=>window.__pins());A.equal(r.pinsAfterRetarget?.length,2);
   r.retreatText=await page.evaluate(()=>window.__retreatEnemy());A.ok(r.retreatText?.includes('对方撤退中'),r.retreatText);
  }
 }
 r.browserErrors=errors;fs.writeFileSync(mode+'-512.json',JSON.stringify(r,null,2)+'\n');console.log(mode,r.ok,r.error??'',r.ui,r.pins,errors);
 await ctx.close();
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
