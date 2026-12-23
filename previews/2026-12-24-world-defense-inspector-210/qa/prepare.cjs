const fs=require('fs'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
try{
const W=S.settlementSim,C=root.ShanheWorldConflict,K=root.ShanheKingdoms,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
const check=w=>{w.thrownItems=w.thrownItems.filter(i=>w.tick-i.at<S.throwLife);const raw=S.serialize(w),obj=JSON.parse(raw);const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);ck(finite(obj),'finite');ck(JSON.stringify(canon(obj))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(raw))))),'v13');return raw;};
document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
const natural=S.serialize(world),catalogue=hash(JSON.stringify(S.cardCatalog())),enabled=typeof O.defenseContact==='function';
const [a,b]=world.camps.filter(c=>c.formed);ck(a&&b&&a.tribe!==b.tribe,'two camps');
const dry=q=>W.safeWalk(world.map,q)&&!S.isWater(world.map.tiles[q]);
const p=Array.from(world.map.tiles).findIndex((t,p)=>S.xOf(p)>14&&S.xOf(p)<S.WIDTH-35&&S.yOf(p)>10&&S.yOf(p)<S.HEIGHT-10&&Array.from({length:7},(_,i)=>p+i-3).every(q=>[-2,-1,0,1,2].every(j=>dry(q+j*S.WIDTH)&&!world.map.resource[q+j*S.WIDTH]&&world.map.tiles[q+j*S.WIDTH]!==S.T.forest))&&dry(p+10)&&dry(p-10)&&root.ShanheSandbox.landConnected(world,p,p+10)&&root.ShanheSandbox.landConnected(world,p,p-10));
ck(p>=0,'natural open site');
world.laws.hunger=false;world.laws.armies=true;world.laws.diplomacy=true;world.laws.angryVillagers=false;world.warState=null;world.recruits=[];world.raids=[];world.boats=[];world.relations={};world.zoneCamps.fill(0);
a.p=p-10;b.p=p+10;a.buildings=[{p:a.p,type:'bonfire',tier:1,ruin:false}];b.buildings=[{p:b.p,type:'bonfire',tier:1,ruin:false},{p,type:'watchtower',tier:1,hp:290,ruin:false},{p:p+2*S.WIDTH,type:'palisade',tier:1,hp:120,ruin:false}];a.project=null;b.project=null;
for(const u of world.units){W.interrupt(world,u);u.p=u.previous=u.priorTile=u.camp===a.id?a.p:b.p;u.guard=null;u.trip=null;u.embarked=null;u.expeditionBoat=null;u.quarrel=null;u.attackTarget=null;u.inCombat=false;u.marching=false;u.militia=false;u.insideBuilding=null;}
const soldiers=S.members(world,a).filter(u=>u.id!==a.leader&&S.ageOf(world,u)>=18).slice(0,3);
while(soldiers.length<3){const c=W.makeCard(world,1);soldiers.push(W.makeUnit(world,c,a.p,null,a.id));}
for(let i=0;i<soldiers.length;i++){const u=soldiers[i];u.militia=true;u.p=u.previous=u.priorTile=p-2+i*S.WIDTH;u.hp=u.maxHp=300;u.hungry=0;u.attrs=i===2?[4,5,18,18,7,3]:i===1?[9,9,7,8,5,22]:[12,8,10,10,5,7];u.card={...u.card,skills:[],temper:[],abilities:[]};u.legend=null;u.level=1;u.titles=[];}
a.army={soldiers:soldiers.map(u=>u.id),captain:soldiers[0].id,max:soldiers.length,stage:'march',target:b.id,tactic:'standard',departed:S.dayOf(world)};b.army=null;
world.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:S.dayOf(world),lastProgress:S.dayOf(world),target:b.p,tension:100};
const tower=b.buildings[1],wall=b.buildings[2];const initial=check(world);let ticks=0,hitCount=0,attackers=[];
for(;ticks<20;ticks++){world.tick++;for(const u of world.units){u.inCombat=false;u.marching=false;}C.tick(world);
 const v=C.visual(world);hitCount+=v.effects.filter(e=>e.type==='structureHit'&&e.unit.building===tower).length;
 attackers=soldiers.filter(u=>O.battleContact(world,u)?.p===p);
 if(tower.hp<290&&attackers.length&&hitCount)break;}
ck(tower.hp<290&&hitCount&&attackers.length,'actual tower combat '+tower.hp+' hits '+hitCount+' targets '+soldiers.map(u=>JSON.stringify(O.battleContact(world,u))));
const raw=check(world),expected=attackers.map(u=>'p:'+u.id),info=enabled?O.defenseContact(world,O.structureAt(world,p)):null,contact=O.battleContact(world,attackers[0]);
const checks={};
if(enabled){
 ck(info.hp===tower.hp&&info.maxHp===290,'real durability');
 ck(info.attackers.length===expected.length&&info.attackers.every(x=>expected.includes(x.key)),'same actual contact roster '+JSON.stringify(info.attackers));
 ck(O.defenseContact(world,O.structureAt(world,wall.p)).attackers.every(x=>!expected.includes(x.key)),'separate adjacent defense');
 ck(contact.kind==='building'&&contact.inspectId===p,'actual target type');
 ck(O.defenseContact(S.restore(raw),O.structureAt(S.restore(raw),p))===null,'no invented restored attackers');
}
ck(hash(check(world))===hash(raw),'readout no mutation');view.setWorld(world);view.resize();view.focus(p);view.camera.scale=22;view.clampCamera();
const draw=()=>view.render({now:performance.now(),speed:0,accumulator:0,selected,following,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
window.__showTower=()=>{openInspector('building',p);view.focus(p);view.camera.scale=22;view.clampCamera();draw();};
window.__showAttacker=()=>{openInspector('unit',attackers[0].id);view.focus(p);view.camera.scale=22;view.clampCamera();jumpUnitSection('battle');draw();};
window.__selected=()=>selected;
window.__buttons=()=>{window.__showTower();const panel=$('inspector-content');const t=panel.innerText;if(enabled){const button=panel.querySelector('[data-defense-actor]');ck(button,'true roster button');const key=button.dataset.defenseActor;button.click();ck(selected?.kind==='unit'&&'p:'+selected.id===key,'building -> attacker');const target=panel.querySelector('[data-inspect=contact-target]');ck(target&&target.textContent.includes('城防'),'attacker target button');target.click();ck(selected?.kind==='building'&&selected.id===p,'attacker -> building');checks.links=true;}
else ck(!panel.querySelector('[data-defense-contact]'),'baseline gap');return t;};
window.__negative=()=>{if(!enabled)return null;window.__showTower();const button=$('inspector-content').querySelector('[data-defense-actor]');const pair=world.relations[K.keyFor(a.tribe,b.tribe)];K.peace(world,pair,true);
 const peaceful=O.defenseContact(world,O.structureAt(world,p));ck(peaceful==null||peaceful.attackers.length===0,'peace rejects stale contact');
 button.click();ck(selected?.kind==='building','stale link rejected');
 const restored=S.restore(raw);ck(O.defenseContact(restored,O.structureAt(restored,p))===null,'restoration no live contact');
 return {peaceful,staleRejected:true,restored:true};};
checks.panel=window.__buttons();window.__showTower();
ck(hash(JSON.stringify(S.cardCatalog()))===catalogue,'card catalogue');
pre.textContent=JSON.stringify({ok:true,enabled,natural:hash(natural),p,initial:hash(initial),final:hash(raw),ticks:ticks+1,towerHp:tower.hp,hitCount,expected,info,contact,checks,cards:S.cardCatalog().length,catalogue});
}catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [['before','../recovery209-exact/209/山河列传.html'],['after','../210-defense-inspector/山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="defense210-'+mode+'">');
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync('natural-fixture.json','utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync('building-'+mode+'.html',h);
}
