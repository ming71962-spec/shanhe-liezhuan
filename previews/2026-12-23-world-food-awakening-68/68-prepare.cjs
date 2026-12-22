const fs=require('fs'),vm=require('vm'),path=require('path'),A=require('assert/strict');
const hook=function(){
 addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='awaken-proof';pre.hidden=true;document.body.append(pre);
 try{
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());const W=S.settlementSim,C=window.ShanheWorldConflict,Combat=window.ShanheCombat,B=window.__WorldBattleProof,P=window.__worldProof;
 const hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const canonical=o=>Array.isArray(o)?o.map(canonical):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canonical(o[k])])):o;
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world),nr=S.serialize(S.restore(natural));check(finite(JSON.parse(natural))&&JSON.stringify(canonical(JSON.parse(natural)))===JSON.stringify(canonical(JSON.parse(nr))),'natural restore');
 const newImpl=Boolean(W.meleeDamageFactor);const results={};
 // The birth-card generator is the real production path and the seed/id
 // is chosen to hit the existing rare-awakening probability.
 const legacyWorld=S.restore(natural);legacyWorld.nextCard=238;
 const awakened=W.makeCard(legacyWorld,1,{parentTierSum:8,hasLineage:true});check(awakened.rareAwakened&&awakened.skills.includes('霸王之勇'),'real awakened card');
 const awakeProof={id:awakened.id,tier:awakened.tier,skills:awakened.skills,rareAwakened:awakened.rareAwakened};
 let archerId,enemyId,attackerId;
 const oldActor=B.prototype.actor,oldStrike=B.prototype.residentStrike;
 B.prototype.actor=function(key,person,...rest){
   const unit=oldActor.call(this,key,person,...rest);
   if(!this.world.warState?.actors?.[key]&&person.id===enemyId){unit.stun=2;unit.attackCooldown=2}
   return unit;
 };
 B.prototype.residentStrike=function(source,target,dx,dy,arrow){
   // Fix the hit roll only for the explicit controlled attacker; the actual
   // combat code still resolves the hit/armor/weapon damage and decrements HP.
   if(source.person?.id!==attackerId)return oldStrike.call(this,source,target,dx,dy,arrow);
   const random=this.random;this.random=()=>.99;
   try{return oldStrike.call(this,source,target,dx,dy,arrow)}finally{this.random=random}
 };
 const px=52,py=39,at=S.index(px,py);
 let last=null;
 function setup(kind,hasTalent){
   const w=S.restore(natural);w.nextCard=239;
   for(let y=py-4;y<=py+4;y++)for(let x=px-4;x<=px+4;x++){const p=S.index(x,y);w.map.tiles[p]=S.T.grass;w.map.road[p]=0;w.map.fire[p]=0;}
   replaceWorld(w,0,false);
   const camp=world.camps.find(c=>c.formed),other=world.camps.find(c=>c.formed&&c!==camp);
   const base=kind==='bow'?[3,4,12,14,9,3]:[12,5,10,6,4,6];
   const card={...awakened,base,caps:base.map(x=>Math.min(20,x+4)),skills:awakened.skills.filter(x=>hasTalent||x!=='霸王之勇'),temper:[]};
   // Controlled growth profile; same real generated awakening, same weapon
   // and attribute vector between the talent and no-talent actor.
   world.cards.push(card);const source=S.deploy(world,card.id,at);check(source,'deploy source');W.moveMember(world,source,camp.id);
   const targetCard=W.makeCard(world,1),target=W.makeUnit(world,targetCard,S.index(px+(kind==='bow'?2:1),py),null,other.id);
   target.card={...target.card,skills:[],temper:[]};target.hp=target.maxHp=160;
   source.job=null;target.job=null;
   attackerId=source.id;enemyId=target.id;last={source,target};
   return last;
 }
 for(const kind of ['melee','bow'])for(const hasTalent of [false,true]){
  const {source,target}=setup(kind,hasTalent);const initial=target.hp,profile=Combat.combatProfile({...source.card,base:source.attrs});
  check(profile.weapon===(kind==='bow'?'bow':'sword'),'controlled profile unexpected '+profile.weapon);
  check(S.commandAttack(world,source.id,target.id)===null,'attack order');
  S.advance(world,1);
  const view=C.visual(world),actor=view.units.find(a=>a.person===source);check(actor,'actor');
  const result={weapon:actor.weapon,maxDamage:actor.maxDamage,arenaProfile:profile.maxDamage,initialHp:initial,armor:view.units.find(a=>a.person===target)?.armor};
  S.advance(world,2);
  const v=C.visual(world);result.hpLoss=initial-target.hp;result.hp=target.hp;
  check(result.hpLoss>0,'no actual hit '+kind);
  const snap=S.serialize(world),restore=S.serialize(S.restore(snap));check(finite(JSON.parse(snap))&&finite(JSON.parse(restore)),'nonfinite');
  result.raw=hash(snap);result.restored=hash(restore);result.same=JSON.stringify(canonical(JSON.parse(snap)))===JSON.stringify(canonical(JSON.parse(restore)));
  results[kind+(hasTalent?'Yes':'No')]=result;
 }
 for(const hasTalent of [false,true]){
  const {source,target}=setup('melee',hasTalent);
  const initial=target.hp,tick=world.tick;
  const fight={actions:{[source.id]:{strikeAt:tick,defendAt:tick+1,readyAt:tick,aim:target.p},[target.id]:{strikeAt:tick+1,defendAt:tick+1,readyAt:tick+1,aim:source.p}},exchanges:0};
  P.fightExchange(world,fight,source,target);
  results[hasTalent?'legacyYes':'legacyNo']={hpLoss:initial-target.hp,hit:fight.last?.kind,hp:target.hp};check(fight.last?.kind==='hit','legacy no hit');
 }
 const ratio=(x,y)=>x/y;
 for(const [kind,expected] of [['melee',newImpl?1.2:1],['bow',1]]){
  const a=results[kind+'No'],b=results[kind+'Yes'];
  check(a.arenaProfile===b.arenaProfile,'shared arena profile changed');
  check(Math.abs(ratio(b.maxDamage,a.maxDamage)-expected)<1e-8,'wrong profile factor '+kind);
  if(kind==='bow'||!newImpl)check(a.hpLoss===b.hpLoss,'non-melee actual damage changed');
  else check(b.hpLoss>a.hpLoss&&Math.abs(b.hpLoss-a.hpLoss*1.2)<2,'actual hit scaling');
  check(a.same&&b.same,'v13 mismatch');
 }
 check(Math.abs(ratio(results.legacyYes.hpLoss,results.legacyNo.hpLoss)-(newImpl?1.2:1))<1e-8,'legacy factor mismatch');
 // Live view of the genuine post-fight melee-talent scenario, plus UI.
 const {source,target}=setup('melee',true);check(S.commandAttack(world,source.id,target.id)===null,'final attack');S.advance(world,2);
 B.prototype.actor=oldActor;B.prototype.residentStrike=oldStrike;
 const snap=S.serialize(world),rw=S.restore(snap),hero=S.personAt(rw,source.id);
 if(newImpl)check(W.meleeDamageFactor(hero,'sword')===1.2&&W.meleeDamageFactor(hero,'bow')===1,'restore factor');
 openInspector('unit',source.id);$('unit-inspector-nav').querySelector('[data-unit-section="talent"]').click();
 const chip=[...$('inspector-content').querySelectorAll('.insight-talent .insight-chip')].find(b=>b.innerText.includes('霸王之勇'));check(chip,'talent not shown');chip.click();
 if(newImpl)check($('inspector-content').querySelector('.insight-detail:not([hidden])').innerText.includes('×1.20'),'talent explanation');
 view.resize();view.focus(at);view.camera.scale=18;view.clampCamera();$('toast').hidden=true;
 view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let nonblack=0;for(let i=0;i<data.length;i+=400)if(data[i]+data[i+1]+data[i+2]>10)nonblack++;
 check(nonblack>100,'map blank');pre.textContent=JSON.stringify({ok:true,newImpl,natural:hash(natural),awakeProof,results,mapPixels:nonblack,cards:S.cardCatalog().length,tick:world.tick,version:JSON.parse(snap).version});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
 },80))
};
for(const [name,file] of [['before',path.join(process.env.SHANHE_BASE,'山河列传.html')],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="awaken-proof-'+name+'">');
 const exportLine='  root.ShanheWorldConflict = {';A.equal(h.split(exportLine).length,2);h=h.replace(exportLine,'  root.__WorldBattleProof=WorldBattle;\n'+exportLine);
 const sExport='  root.Shanhe = {';A.equal(h.split(sExport).length,2);h=h.replace(sExport,'  root.__worldProof={fightExchange};\n'+sExport);
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync(path.join('验收',name+'.html'),h);
}
