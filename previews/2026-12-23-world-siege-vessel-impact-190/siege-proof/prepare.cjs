const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,F=root.ShanheWorldConflict,K=root.ShanheKingdoms,B=root.ShanheSandbox,ck=(x,m)=>{if(!x)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=S.serialize(world);
 const dry=(map,p)=>Number.isInteger(p)&&p>=0&&p<S.WIDTH*S.HEIGHT&&S.isWalkable(map,p)&&!S.isWater(map.tiles[p])&&!map.fire[p];
 const p=Array.from(world.map.tiles).findIndex((t,p)=>S.xOf(p)>13&&S.xOf(p)<S.WIDTH-14&&S.yOf(p)>10&&S.yOf(p)<S.HEIGHT-10&&Array.from({length:15},(_,i)=>p+i-7).every(q=>dry(world.map,q))&&[p-2-S.WIDTH,p-2+S.WIDTH,p-3-S.WIDTH,p-3+S.WIDTH].every(q=>dry(world.map,q)));
 ck(p>=0,'actual natural open land for siege');
 const cases={};let images=[];
 function test(label,hp,tier,lethal=false){
   replaceWorld(S.restore(natural),0,false);const [a,b]=world.camps.filter(c=>c.formed);ck(a&&b,'actual two camps');
   world.laws.armies=true;world.laws.diplomacy=true;world.laws.hunger=false;world.laws.angryVillagers=false;world.warState=null;world.fruits=[];world.raids=[];world.recruits=[];world.boats=[];world.animals=[];world.plots={};world.relations={};
   a.p=p-7;b.p=p+7;for(const c of [a,b]){c.storeAt=c.p;c.buildings=[{p:c.p,type:'bonfire',tier:1,ruin:false}];c.project=null;c.store.food=500;c.army=null;c.capture=0;}
   for(const u of world.units){W.interrupt(world,u);u.p=u.previous=u.priorTile=u.camp===a.id?a.p:b.p;u.insideBuilding=null;u.trip=null;u.guard=null;u.embarked=null;u.expeditionBoat=null;u.quarrel=null;u.attackTarget=null;u.inCombat=false;u.marching=false;u.militia=false;}
   const soldiers=S.members(world,a).filter(u=>u.id!==a.leader&&S.ageOf(world,u)>=18).slice(0,3);
   ck(soldiers.length===3,'actual adults');soldiers.forEach((u,i)=>{u.militia=true;u.p=u.previous=u.priorTile=p-2+(i-1)*S.WIDTH;});
   a.army={soldiers:soldiers.map(u=>u.id),captain:soldiers[1].id,max:3,stage:'march',target:b.id,tactic:'standard',departed:S.dayOf(world)};
   const tower={type:'watchtower',p,tier,hp,ruin:false};b.buildings.push(tower);
   world.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:0,lastProgress:S.dayOf(world),target:b.p,tension:100};B.updateZones(world);
   const traces=[];let result=null;
   for(let i=0;i<12;i++){
     const before=tower.hp;world.tick++;if(world.thrownItems)world.thrownItems=world.thrownItems.filter(e=>world.tick-e.at<S.throwLife);
     for(const u of world.units){u.previous=u.p;u.inCombat=false;u.marching=false;}F.tick(world);
     const v=F.visual(world);const actor=v.structures?.find(x=>x.building===tower);const frame=actor?.healthFrames?.find(f=>Number.isFinite(f.time)&&f.hp<before);
     traces.push({tick:world.tick,before,after:tower.hp,active:!!actor,events:v.effects.filter(e=>e.unit?.building===tower&&e.time>=v.start&&e.time<=v.end).map(e=>({type:e.type,time:e.time,damage:e.damage??null,hpBefore:e.hpBefore??null,hpAfter:e.hpAfter??null,source:e.source?.key??null}))});
     if(!frame)continue;
     if(lethal)ck(tower.hp===0,'lethal actual damage');
     else ck(tower.hp>0,'nonlethal actual damage');
     const show=(phase,now,speed=1)=>{
       closeInspector();view.resize();view.camera.scale=38;view.camera.x=S.xOf(p)+.5;view.camera.y=S.yOf(p)+.5;view.clampCamera();window.__qaDraw=[];window.__qaTower=[];
       view.render({now,speed,accumulator:speed?phase*600/speed:0,hover:-1,selected:null,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
       return {draw:window.__qaDraw,tower:window.__qaTower.filter(b=>b.p===p)};
     };
     const phase=(frame.time-v.start)/(v.end-v.start);
     view.setWorld(world);const pre=show(Math.max(0,phase-.01),1000),post=show(Math.min(1,phase+.01),1020);
     images.push(canvas.toDataURL('image/png'));const paused=show(1,1040,0);
     const frozen=show(1,1600,0); const restart=show(1,1620,20),fast=show(1,1740,20); if(!lethal)images[images.length-1]=canvas.toDataURL("image/png"); const later=show(1,1860,20),tail=show(1,1980,20),expired=show(1,2100,20),notReplay=show(1,2200,20);
     result={tick:world.tick,towerBefore:before,towerAfter:tower.hp,frame:frame.time,phase,pre,post,paused,frozen,restart,fast,later,tail,expired,notReplay,traces,lethal,viewEffects:v.effects.filter(e=>e.unit?.building===tower).map(e=>({type:e.type,time:e.time,damage:e.damage??null,hpBefore:e.hpBefore??null,hpAfter:e.hpAfter??null,source:e.source?.key??null}))};
     break;
   }
   ck(result,'actual tower damaged '+label+' '+JSON.stringify(traces));
   const raw=S.serialize(world),rest=S.restore(raw);ck(finite([world.units,world.camps,world.warState,world.boats]),'finite actual '+label);ck(JSON.stringify(canon(JSON.parse(raw)))===JSON.stringify(canon(JSON.parse(S.serialize(rest)))),'v13 '+label);
   result.state=hash(raw);cases[label]=result;return result;
 }
 test('timber',290,1);test('stone',120,2);test('collapse',1,1,true);
 window.__flagCanvas=images[0];
 window.__showBattle=()=>{view.resize();view.focus(p);view.camera.scale=38;view.clampCamera();view.render({now:1700,speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 window.__showBattle();pre.textContent=JSON.stringify({ok:true,natural:hash(natural),p,cases,cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),version:13});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [["before","D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\188-野外弓手实际走位射点候选\\山河列传.html"],["after","D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\189-真实攻城受击碎屑候选\\山河列传.html"]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="siege189-'+mode+'">');
 const m='      const age = effect.visualAge??(clock-time), progress = Math.max(0, Math.min(1, age / Math.max(.01, life))), fade = 1 - progress;';A.equal(h.split(m).length,2);h=h.replace(m,m+'\n      if(type==="structureHit"||type==="demolish")window.__qaDraw?.push({type,age,x:effect.x,y:effect.y,damage:effect.damage??null,hpBefore:effect.hpBefore??null,hpAfter:effect.hpAfter??null});');
 const s='function shapeBuilding(ctx,building,color,now=0,fieldTiles=null,occupied=false,operation=null,mark=null,pickMask=false) {';A.equal(h.split(s).length,2);h=h.replace(s,s+'\n    if(building.type==="watchtower")window.__qaTower?.push({p:building.p,hp:building.hp,ruin:building.ruin});');
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}