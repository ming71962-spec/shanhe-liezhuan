const fs=require('fs'),vm=require('vm'),path=require('path'),A=require('assert/strict');
const hook=function(){
 addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='backstep-proof';pre.hidden=true;document.body.append(pre);
 try{
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());const W=S.settlementSim,C=window.ShanheWorldConflict,AA=window.ShanheAbilities,B=window.__WorldBattleProof,Combat=window.ShanheCombat;
 const hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const canonical=o=>Array.isArray(o)?o.map(canonical):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canonical(o[k])])):o;
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world),nr=S.serialize(S.restore(natural));check(finite(JSON.parse(natural))&&JSON.stringify(canonical(JSON.parse(natural)))===JSON.stringify(canonical(JSON.parse(nr))),'natural restore');
 const cat=S.cardCatalog(),bowCard=cat.find(c=>c.tier>=3&&Combat.combatProfile(AA.arenaCard(c)).weapon==='bow'),foeCard=cat.find(c=>c.tier>=3&&Combat.combatProfile(AA.arenaCard(c)).weapon==='sword');
 const newImpl=typeof B.prototype.backstepLane==='function',results={};
 let archerId,enemyId;
 const oldActor=B.prototype.actor,oldAct=B.prototype.act;
 B.prototype.actor=function(key,person,...rest){
   const unit=oldActor.call(this,key,person,...rest);
   if(!this.world.warState?.actors?.[key]){
     if(person.id===archerId){unit.attackCooldown=.8;unit.actionCooldown=0;unit.stamina=unit.maxStamina}
     if(person.id===enemyId)unit.stun=2;
   }
   return unit;
 };
 B.prototype.act=function(unit,cost){
   // Controlled first roll: guarantee the same eligible defensive maneuver
   // in both versions, to observe terrain behavior rather than RNG.
   if(unit.person?.id===archerId&&cost===16){
     const random=this.random;this.random=()=>0;
     try{return oldAct.call(this,unit,cost)}finally{this.random=random}
   }
   return oldAct.call(this,unit,cost);
 };
 const px=52,py=39,at=S.index(px,py),foeAt=S.index(px+2,py);
 const setup=kind=>{
   const w=S.restore(natural);
   for(let y=py-4;y<=py+4;y++)for(let x=px-4;x<=px+4;x++){
     const p=S.index(x,y);w.map.tiles[p]=S.T.grass;w.map.road[p]=0;w.map.fire[p]=0;
     if(w.map.treeStage)w.map.treeStage[p]=0;if(w.map.resources)w.map.resources[p]=0;
   }
   if(kind==='shore')w.map.tiles[S.index(px-1,py)]=S.T.shallow;
   if(kind==='pocket')for(let y=py-3;y<=py+3;y++)for(let x=px-3;x<=px;x++)if(x!==px||y!==py)w.map.tiles[S.index(x,y)]=S.T.rock;
   // natural world plus explicitly controlled local terrain.
   replaceWorld(w,0,false);
   const camp=world.camps.find(c=>c.formed),other=world.camps.find(c=>c.formed&&c!==camp);
   const spawn=(card,p,city)=>{const id=world.nextCard++;world.cards.push({...card,id});const u=S.deploy(world,id,p);check(u&&u.legend,'deploy failed');W.moveMember(world,u,city.id);return u};
   const archer=spawn(bowCard,at,camp),enemy=spawn(foeCard,foeAt,other);
   archerId=archer.id;enemyId=enemy.id;
   check(S.commandAttack(world,archer.id,enemy.id)===null,'command');
   return {archer,enemy};
 };
 let finalArcher;
 for(const kind of ['open','pocket','shore']){
   const {archer,enemy}=setup(kind);finalArcher=archer;
   const before={x:px+.5,y:py+.5};S.advance(world,1);
   const v=C.visual(world),actor=v.units.find(a=>a.person===archer);
   check(actor&&actor.weapon==='bow','archer not actor');
   const e=v.effects.find(e=>e.type==='backstep'&&e.unit.person===archer);
   const first={displayName:archer.card.name,x:actor.x,y:actor.y,stamina:actor.stamina,max:actor.maxStamina,actionCooldown:actor.actionCooldown,motion:actor.motion,event:!!e,dx:actor.x-before.x,dy:actor.y-before.y};
   S.advance(world,1);
   const model=world.warState?.actors?.['p:'+archer.id];
   check(model,'actor lost');
   const s=S.serialize(world),restored=S.serialize(S.restore(s));
   check(finite(JSON.parse(s))&&finite(JSON.parse(restored)),'nonfinite');
   const normalized=JSON.stringify(canonical(JSON.parse(s)))===JSON.stringify(canonical(JSON.parse(restored)));
   const safe=W.safeWalk(world.map,archer.p);
   results[kind]={first,final:{x:model.x,y:model.y,stamina:model.stamina,actionCooldown:model.actionCooldown},safe,raw:hash(s),normalized:hash(restored),same:normalized};
   if(newImpl){
     check(safe,'unsafe position');
     if(kind==='open')check(first.event&&first.dx< -1&&Math.abs(first.dy)<.4,'open step changed');
     if(kind==='pocket')check(!first.event&&first.stamina>=first.max-.01&&Math.abs(first.dx)<.25&&Math.abs(first.dy)<.25,'no lane should not spend');
     if(kind==='shore')check(first.event&&Math.abs(first.dy)>.65&&first.dx<-.35,'side retreat not visible');
   }
 }
 B.prototype.actor=oldActor;B.prototype.act=oldAct;
 const archer=finalArcher;
 openInspector('unit',archer.id);$('unit-inspector-nav').querySelector('[data-unit-section="battle"]').click();
 if(newImpl)check($('inspector-content').innerText.includes('无通路时不空耗体力'),'description missing');
 view.resize();view.focus(at);view.camera.scale=18;view.clampCamera();$('toast').hidden=true;
 view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let nonblack=0;for(let i=0;i<data.length;i+=400)if(data[i]+data[i+1]+data[i+2]>10)nonblack++;
 check(nonblack>100,'map blank');pre.textContent=JSON.stringify({ok:true,newImpl,card:bowCard.name,natural:hash(natural),results,mapPixels:nonblack,cards:cat.length,tick:world.tick,version:JSON.parse(S.serialize(world)).version});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
 },80))
};
for(const [name,file] of [['before',path.join(process.env.SHANHE_BASE,'山河列传.html')],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="backstep-proof-'+name+'">');
 const exportLine='  root.ShanheWorldConflict = {';A.equal(h.split(exportLine).length,2);h=h.replace(exportLine,'  root.__WorldBattleProof=WorldBattle;\n'+exportLine);
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync(path.join('验收',name+'.html'),h);
}
