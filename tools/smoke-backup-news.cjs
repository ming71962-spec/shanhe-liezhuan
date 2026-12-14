
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'山河列传.html'),'utf8');
const scripts=[...html.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map((m,i)=>new vm.Script(m[1],{filename:'bundle-'+i+'.js'}));
assert.ok(scripts.length>=18);
for(const name of ['historical-cards.js','arena-abilities.js','world.js','history-book-data.js','card-provider.js','world-observation.js'])require(path.join(root,name));
const S=globalThis.Shanhe,L=globalThis.ShanheLiving,O=globalThis.ShanheObservation;
const Backup=require('../world-backup.js');
const kv=new Map(),key='smoke-world';let deny=false;
const storage={
  getItem:k=>kv.get(k)??null,
  setItem(k,v){if(deny)throw Error('simulated storage write failure');kv.set(k,v);}
};
const P=Backup.create(S,storage,key), world=S.create(S.DEFAULT_SEED);
const towns=L.quickStart(world);assert.equal(towns.length,2);
S.syncAchievements(world);
const legacy=S.serialize(world),before=JSON.parse(P.exportFull(world));
assert.equal(before.version,13);assert.equal(P.decode(legacy).complete,false);
const ach=S.getAchievements().items.find(a=>a.claimable);assert(ach);
const firstJade=S.ensureEconomy(world).jade;
deny=true;
assert.throws(()=>P.claim(world,()=>S.claimAchievement(world,ach.id)),/simulated storage/);
assert.equal(S.ensureEconomy(world).jade,firstJade);
assert.equal(S.getAchievements().items.find(a=>a.id===ach.id).claimed,false);
assert.equal(world.eventSequence,before.state.eventSequence);
deny=false;
assert.equal(P.claim(world,()=>S.claimAchievement(world,ach.id)).ok,true);
assert.equal(S.ensureEconomy(world).jade,firstJade+ach.reward);
const persisted=kv.get(key);
const restored=P.load(persisted);
assert.equal(S.ensureEconomy(restored).jade,firstJade+ach.reward);
assert.equal(S.getAchievements().items.find(a=>a.id===ach.id).claimed,true);
assert.equal(P.claim(restored,()=>S.claimAchievement(restored,ach.id)).ok,false);
assert.throws(()=>P.decode(JSON.stringify({...JSON.parse(persisted),achievements:{version:2}})),/不兼容/);
deny=true; assert.throws(()=>P.install(P.decode(P.exportFull(restored))),/simulated/); deny=false;
assert.equal(kv.get(key),persisted);
P.install(P.decode(JSON.stringify(before)));
assert.equal(S.getAchievements().items.find(a=>a.id===ach.id).claimed,false);
assert.equal(S.ensureEconomy(P.load(kv.get(key))).jade,firstJade);
const person=world.units[0], site=towns[1].p;
assert.notEqual(person.p,site);
assert.deepEqual(O.newsDestinations(world,{at:site,unit:person.id}),{site,person:{id:person.id,p:person.p,alive:true}});
assert.deepEqual(O.newsDestinations(world,{at:-1,unit:null}),{site:null,person:null});
person.alive=false;
assert.equal(O.newsDestinations(world,{at:site,unit:person.id}).person.alive,false);
console.log('Node: '+scripts.length+' scripts parsed; v13 round-trip; claim failure rollback, no double claim; site vs person are distinct.');

if(process.argv.includes('--browser')){
  const candidates=[
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ];
  const chrome=candidates.find(fs.existsSync);assert(chrome,'No Chrome/Edge executable');
  const tmp=fs.mkdtempSync(path.join(root,'.smoke-'));
  assert.equal(path.dirname(path.resolve(tmp)),path.resolve(root));
  const marker="  const recoveredReveal=historyBook?.recover();";
  const inject=`
  try {
    const pair=L.quickStart(world);
    if(pair?.length!==2)throw Error('No towns');
    S.syncAchievements(world);
    const hero=world.units[0], where=pair[1].p;
    if(hero.p===where)throw Error('Fixture locations equal');
    S.setFavorite?.(world,hero,true);
    world.history.unshift({sequence:++world.eventSequence,type:'开战',message:'烟测快报',at:where,unit:hero.id,kingdom:true});
    seen=0;flashNews();
    const site=$('ticker-site'), who=$('ticker-person');
    if(site.hidden||who.hidden||getComputedStyle(site).pointerEvents==='none')throw Error('Inactive buttons');
    site.click();
    if(Math.floor(view.camera.x)!==S.xOf(where)||Math.floor(view.camera.y)!==S.yOf(where)||following)throw Error('Site click went elsewhere');
    who.click();
    if(!following||selected?.id!==hero.id||Math.floor(view.camera.x)!==S.xOf(hero.p))throw Error('Follow did not choose hero');
    showSettings();
    if(!$('dialog-body').querySelector('[data-settings=export-full]'))throw Error('Missing complete export UI');
    const parsed=progress.decode(progress.exportFull(world));
    if(!parsed.complete||parsed.world.units.length!==world.units.length)throw Error('Complete file did not round-trip');
    document.body.setAttribute('data-preview-smoke','PASS');
    requestAnimationFrame(frame);
    return;
  } catch(err) {
    document.body.setAttribute('data-preview-smoke','FAIL: '+err.message);
    return;
  }
`;
  assert(html.includes(marker));
  const testfile=path.join(tmp,'check.html');
  fs.writeFileSync(testfile,html.replace(marker,()=>inject));
  try{
    const env={...process.env,TMP:tmp,TEMP:tmp};
    const {pathToFileURL}=require('node:url');
    const check=spawnSync(chrome,['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking',
      '--disable-crash-reporter','--no-default-browser-check','--disable-breakpad','--virtual-time-budget=1000','--dump-dom',
      '--user-data-dir='+path.join(tmp,'profile'),pathToFileURL(testfile).href],
      {env,encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:12*1024*1024});
    const result=check.stdout?.match(/data-preview-smoke="([^"]+)"/)?.[1];
    assert.equal(result,'PASS',JSON.stringify({result,status:check.status,error:check.error?.message,stderr:check.stderr?.slice(0,950)}));
    console.log('Browser: actual site button and follow button navigate independently; complete export UI and round-trip verified in isolated profile.');
  } finally {
    try{fs.rmSync(tmp,{recursive:true,force:true,maxRetries:3,retryDelay:200});}catch{console.warn('Smoke profile cleanup pending: '+tmp);}
  }
}
