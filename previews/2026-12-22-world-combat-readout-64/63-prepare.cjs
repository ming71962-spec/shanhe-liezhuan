const fs=require('fs'),vm=require('vm'),path=require('path'),A=require('assert/strict');
const hook=function(){
 addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='combat-proof';pre.hidden=true;document.body.append(pre);
 try{
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const W=S.settlementSim, C=window.ShanheWorldConflict, AA=window.ShanheAbilities, catalog=S.cardCatalog();
 const hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const canonical=o=>Array.isArray(o)?o.map(canonical):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canonical(o[k])])):o;
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world),nr=S.serialize(S.restore(natural));check(finite(JSON.parse(natural))&&JSON.stringify(canonical(JSON.parse(natural)))===JSON.stringify(canonical(JSON.parse(nr))),'natural restore');
 const camp=world.camps.find(c=>c.formed),other=world.camps.find(c=>c.formed&&c!==camp);
 const a=camp.p,b=W.neighbors(a).find(p=>p>=0&&W.safeWalk(world.map,p)&&!S.isWater(world.map.tiles[p]));
 check(b!=null,'no neighbor');
 const spawn=(card,p,city)=>{const id=world.nextCard++;world.cards.push({...card,id});const u=S.deploy(world,id,p);check(u&&u.legend,'deploy failed');W.moveMember(world,u,city.id);return u};
 const hero=spawn(catalog.find(c=>c.tier>=3&&AA.arenaCard(c).abilities.includes('sweep')),a,camp);
 const target=spawn(catalog.find(c=>c.tier===4&&AA.arenaCard(c).abilities.includes('brace')===false),b,other);
 const engineer=spawn(catalog.find(c=>c.tier>=3&&AA.arenaCard(c).abilities.includes('frost')),a,camp);
 const readout=Boolean(C.combatReadout);
 const panel=$('inspector'),body=$('inspector-content'),nav=$('unit-inspector-nav');
 const jump=()=>nav.querySelector('[data-unit-section="battle"]').click();
 const chip=(key)=>body.querySelector('[data-unit-detail="'+key+'"]');
 const status=()=>body.querySelector('.insight-combat-status');
 const checkUI=(v,msg)=>{if(readout)check(v,msg)};
 const result={hero:hero.card.name,target:target.card.name,engineer:engineer.card.name,readout};
 openInspector('unit',hero.id);jump();result.peace=chip('ability:0').innerText;checkUI(result.peace.includes('未入战')&&status().innerText.includes('未记录实时战斗体力'),'peace state');
 openInspector('unit',engineer.id);jump();result.blueprint=chip('ability:0').innerText;checkUI(result.blueprint.includes('需3级势力'),'blueprint gated');
 const before=S.serialize(world);chip('ability:0').click();const opened=body.querySelector('.insight-detail:not([hidden])');checkUI(opened.innerText.includes('不是即时战斗动作'),'blueprint text');check(S.serialize(world)===before,'UI mutated world');
 check(S.commandAttack(world,hero.id,target.id)===null,'command failed');
 S.advance(world,1);
 openInspector('unit',hero.id);jump();
 const model=world.warState?.actors?.['p:'+hero.id];check(model,'no actual actor');
 result.actor={stamina:model.stamina,stun:model.stun,motion:model.motion,actionCooldown:model.actionCooldown,ready:model.abilityReady,warClock:world.warClock,hp:hero.hp,targetHp:target.hp};
 result.combat=chip('ability:0').innerText;
 checkUI(status()?.querySelector('progress')?.value===model.stamina,'real stamina mismatch');
 checkUI(result.combat.includes('冷却'),'actual sweep cooldown not shown');
 const snap=S.serialize(world);chip('ability:0').click();check(S.serialize(world)===snap,'combat UI mutated world');
 const restored=S.restore(snap),restoredHero=S.personAt(restored,hero.id),norm=S.serialize(restored);
 check(finite(JSON.parse(snap))&&finite(JSON.parse(norm)),'nonfinite');
 if(readout){
  const r=C.combatReadout(world,hero),rr=C.combatReadout(restored,restoredHero);
  check(r.stamina===rr.stamina&&r.weapon===rr.weapon&&r.abilities.sweep===rr.abilities.sweep,'restored snapshot mismatch');
  result.readoutFields={weapon:r.weapon,stamina:r.stamina,maxStamina:r.maxStamina,cooldown:r.abilities.sweep,restored:rr.active};
  // Controlled snapshot-only defense constraints, not a claimed natural combat result.
  const old={stamina:model.stamina,stun:model.stun,motion:model.motion,actionCooldown:model.actionCooldown};
  Object.assign(model,{stamina:0,stun:0,motion:0,actionCooldown:0});renderInspector();check(chip('defense:dodge').innerText.includes('体力不足'),'low stamina not gated');
  model.stun=.5;renderInspector();check(chip('defense:dodge').innerText.includes('眩晕'),'stun not gated');
  model.stun=0;model.actionCooldown=.4;renderInspector();check(chip('defense:dodge').innerText.includes('动作冷却'),'cooldown not gated');
  Object.assign(model,old);renderInspector();result.controlledGates=true;
  check(S.serialize(world)===snap,'controlled state not restored');
 }
 S.advance(world,2);renderInspector();
 result.cooldownLater=chip('ability:0').innerText;if(readout)result.finalStamina=status().querySelector('progress')?.value;checkUI(result.cooldownLater.includes('冷却'),'live refresh missed');
 result.visible=body.querySelector('.insight-detail:not([hidden])')!=null;
 result.overflow=panel.scrollWidth>panel.clientWidth+1;check(!result.overflow,'horizontal overflow');
 const final=S.serialize(world),finalNorm=S.serialize(S.restore(final));check(finite(JSON.parse(final))&&finite(JSON.parse(finalNorm)),'final finite');
 const same=JSON.stringify(canonical(JSON.parse(final)))===JSON.stringify(canonical(JSON.parse(finalNorm)));
 view.resize();view.focus(hero.p);view.camera.scale=12;view.clampCamera();$('toast').hidden=true;
 view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let nonblack=0;for(let i=0;i<data.length;i+=400)if(data[i]+data[i+1]+data[i+2]>10)nonblack++;
 check(nonblack>100,'map blank'); result.mapPixels=nonblack; if(innerWidth<700&&readout){body.querySelector('.insight-detail-close')?.click();jump();}
 pre.textContent=JSON.stringify({ok:true,result,natural:hash(natural),raw:hash(final),normalized:hash(finalNorm),same,cards:catalog.length,tick:world.tick,version:JSON.parse(final).version});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
 },80))
};
for(const [name,file] of [['before',path.join(process.env.SHANHE_BASE,'山河列传.html')],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="combat-proof-'+name+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync(path.join('验收',name+'.html'),h);
}
