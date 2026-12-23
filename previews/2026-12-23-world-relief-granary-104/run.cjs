const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('fs'),path=require('path'),A=require('assert/strict');
async function scroll(page,s){return page.evaluate(sel=>{const e=document.querySelector(sel);if(!e)throw Error('missing '+sel);e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};},s)}
async function click(page,s){const r=await scroll(page,s);await page.mouse.click(r.x+r.width/2,r.y+r.height/2);return r}
(async()=>{const browser=await chromium.launch({executablePath:path.resolve('../qa-runtime/chrome-headless-shell-linux64/chrome-headless-shell'),args:['--no-sandbox','--disable-gpu','--disable-background-networking']});
try{for(const mode of (process.argv[2]?[process.argv[2]]:['before','mid','after'])){
 const ctx=await browser.newContext({viewport:{width:512,height:850}}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+path.resolve('building-'+mode+'.html'));await page.waitForFunction(()=>document.querySelector('#building-proof')?.textContent,{timeout:30000});const r=JSON.parse(await page.locator('#building-proof').textContent());
 await page.waitForTimeout(300);
 if(r.ok&&mode==='after'){
  await scroll(page,'.relief-granary-info');r.siteText=await page.locator('.relief-granary-info').first().textContent();A.ok(r.siteText.includes('义仓独立储粮'));await page.screenshot({path:'after-512.png'});
  r.patronButton=await click(page,'.relief-granary-info [data-person]');r.patronJump=await page.evaluate(()=>window.__selection());A.equal(r.patronJump.selected.id,r.patronJump.patron);A.ok(r.patronButton.height>=44);
  await page.waitForTimeout(300);await click(page,'[data-unit-detail="reserved:world:test-granary"]');await scroll(page,'.relief-granary-info');await page.screenshot({path:'after-patron-512.png'});
  r.siteButton=await click(page,'.relief-granary-info [data-building]');r.siteJump=await page.evaluate(()=>window.__selection());A.equal(r.siteJump.selected.id,r.siteJump.site);A.ok(r.siteButton.height>=44);
  await page.evaluate(()=>window.__showPlan());await page.waitForTimeout(300);await scroll(page,'.relief-granary-info');r.planText=await page.locator('.relief-granary-info').first().textContent();A.ok(r.planText.includes('木材 12')&&r.planText.includes('未完工不储粮'));await page.screenshot({path:'after-plan-512.png'});
  await page.setViewportSize({width:1100,height:850});await page.evaluate(()=>window.__showSite());await page.waitForTimeout(300);await scroll(page,'.relief-granary-info');await page.screenshot({path:'after-1100.png'});
  await page.locator('#inspector-close').click();await page.waitForTimeout(300);await page.screenshot({path:'after-world-1100.png'});
 }else if(r.ok){await page.screenshot({path:mode+'-512.png'});await page.setViewportSize({width:1100,height:850});await page.evaluate(()=>window.__showSite());await page.waitForTimeout(300);await page.locator('#inspector-close').click();await page.waitForTimeout(300);await page.screenshot({path:mode+'-world-1100.png'});}
 r.browserErrors=errors;console.log(mode,r.ok,r.error??'',r.siteText??'',errors);fs.writeFileSync(mode+'-512.json',JSON.stringify(r,null,2)+'\n');
 await ctx.close();
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
