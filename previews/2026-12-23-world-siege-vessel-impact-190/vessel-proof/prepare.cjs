const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,F=root.ShanheWorldConflict,K=root.ShanheKingdoms,B=root.ShanheSandbox,ck=(x,m)=>{if(!x)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=S.serialize(world),realBoat=world.boats.find(b=>b.id===5&&b.kind==='fishing');ck(realBoat&&S.isWater(world.map.tiles[realBoat.p]),'actual natural fishing boat');
 const target=realBoat.p,camp0=world.camps.find(c=>c.id===realBoat.camp);
 const dry=(map,p)=>Number.isInteger(p)&&p>=0&&p<S.WIDTH*S.HEIGHT&&S.isWalkable(map,p)&&!S.isWater(map.tiles[p])&&!map.fire[p];
 const p=Array.from(world.map.tiles).map((_,p)=>p).filter(p=>dry(world.map,p)&&S.distance(p,target)>=3&&S.distance(p,target)<=6&&F.clearWildlifeShot(world,p,target)).sort((a,b)=>S.distance(b,camp0.p)-S.distance(a,camp0.p)||S.distance(a,target)-S.distance(b,target))[0];
 ck(Number.isInteger(p),'real shore clear shot');
 const cases={};let images=[];
 function test(label,hp,lethal=false,transport=false){
   replaceWorld(S.restore(natural),0,false);const [a,b]=world.camps.filter(c=>c.formed);const boat=world.boats.find(x=>x.id===(transport?4:5));
   world.laws.armies=true;world.laws.diplomacy=true;world.laws.hunger=false;world.laws.angryVillagers=false;world.warState=null;world.fruits=[];world.raids=[];world.recruits=[];world.animals=[];world.plots={};world.relations={};
   world.boats=[boat];Object.assign(boat,{hp,p:target,previous:target,stage:'idle',path:[],target:null,passengers:[],mode:null});
   for(const c of [a,b]){c.project=null;c.store.food=500;c.army=null;c.capture=0;}
   for(const u of world.units){W.interrupt(world,u);u.p=u.previous=u.priorTile=u.camp===a.id?a.p:b.p;u.insideBuilding=null;u.trip=null;u.guard=null;u.embarked=null;u.expeditionBoat=null;u.quarrel=null;u.attackTarget=null;u.inCombat=false;u.marching=false;u.militia=false;}
   let passenger=null;
   if(transport){
     passenger=S.members(world,b).find(u=>u.id!==b.leader);ck(passenger,'actual resident passenger');
     const loading=b.buildings.find(x=>x.type==='dock'),landing=a.buildings.find(x=>x.type==='dock');ck(loading&&landing,'actual docks');
     Object.assign(boat,{stage:'sailing',mode:'army',passengers:[passenger.id],loading:{p:loading.p,sea:loading.sea},landing:{p:landing.p,sea:landing.sea},target:a.p});
     passenger.p=passenger.previous=passenger.priorTile=boat.p;passenger.embarked=boat.id;passenger.expeditionBoat=boat.id;
     b.army={soldiers:[passenger.id],captain:passenger.id,max:1,stage:'march',target:a.id,tactic:'standard',departed:S.dayOf(world)};
   }
   let card=null;for(let i=0;i<80;i++){const x=W.makeCard(world,1);if(root.ShanheCombat.combatProfile(x).weapon==='bow'){card=x;break}}
   ck(card,'actual generated bow profile');const archer=W.makeUnit(world,card,p,null,a.id);archer.militia=true;
   a.army={soldiers:[archer.id],captain:archer.id,max:1,stage:'march',target:b.id,tactic:'standard',departed:S.dayOf(world)};
   world.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:0,lastProgress:S.dayOf(world),target:b.p,tension:100};
   const traces=[];let result=null;
   for(let i=0;i<15;i++){
     const before=boat.hp;world.tick++;if(world.thrownItems)world.thrownItems=world.thrownItems.filter(e=>world.tick-e.at<S.throwLife);
     for(const u of world.units){u.previous=u.p;u.inCombat=false;u.marching=false;}window.__qaStrike=[];F.tick(world);
     const v=F.visual(world),strikes=window.__qaStrike.filter(x=>x.id===boat.id);
     traces.push({tick:world.tick,before,after:boat.hp,archer:archer.p,strikes});
     if(!strikes.length||boat.hp>=before)continue;
     const frame=strikes.find(x=>x.after<x.before);ck(frame,'actual positive damage');if(lethal)ck(boat.hp===0&&!world.boats.includes(boat),'actual sink');else ck(boat.hp>0&&world.boats.includes(boat),'actual damaged surviving boat');
     const show=(phase,now,speed=1)=>{
       closeInspector();view.resize();view.camera.scale=38;view.camera.x=S.xOf(target)+.5;view.camera.y=S.yOf(target)+.5;view.clampCamera();window.__qaDraw=[];window.__qaBoats=[];window.__qaResidents=[];window.__qaHealth=[];
       view.render({now,speed,accumulator:speed?phase*600/speed:0,hover:-1,selected:null,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
       const rect=canvas.getBoundingClientRect(),camera=view.camera,x=rect.width/2+(S.xOf(target)+.5-camera.x)*camera.scale,y=rect.height/2+(S.yOf(target)+.5-camera.y)*camera.scale;
       return {draw:window.__qaDraw,boats:window.__qaBoats.filter(b=>b.id===boat.id),hpBars:window.__qaHealth,passengerPainted:passenger?window.__qaResidents.includes(passenger.id):null,pick:view.pickBoat(x,y)?.id??null};
     };
     const phase=(frame.time-v.start)/(v.end-v.start);view.setWorld(world);
     const pre=show(Math.max(0,phase-.01),1000),first=canvas.toDataURL('image/png');
     const post=show(Math.min(1,phase+.01),1020),paused=show(1,1040,0),frozen=show(1,1600,0);
     const restart=show(1,1620,20),fast=show(1,1740,20),second=canvas.toDataURL('image/png'),later=show(1,1860,20),tail=show(1,1980,20),expired=show(1,2100,20),notReplay=show(1,2220,20);
     // Continue the same playback clock, with no added simulation ticks.
     const endSink=show(1,2400,20),afterSink=show(1,2580,20);
     images.push(first,second);
     result={tick:world.tick,before,after:boat.hp,frame:frame.time,phase,pre,post,paused,frozen,restart,fast,later,tail,expired,notReplay,endSink,afterSink,traces,lethal,passenger:passenger?{id:passenger.id,p:passenger.p,embarked:passenger.embarked,alive:passenger.alive}:null,viewEvents:v.effects.filter(e=>e.unit?.boat===boat).map(e=>({type:e.type,time:e.time,damage:e.damage??null,hpBefore:e.hpBefore??null,hpAfter:e.hpAfter??null,source:e.source?.key??null}))};break;
   }
   ck(result,'actual ranged boat hit '+label+' '+JSON.stringify(traces));
   const raw=S.serialize(world),rest=S.restore(raw);ck(finite([world.units,world.camps,world.warState,world.boats]),'finite actual '+label);ck(JSON.stringify(canon(JSON.parse(raw)))===JSON.stringify(canon(JSON.parse(S.serialize(rest)))),'v13 '+label);
   result.state=hash(raw);cases[label]=result;
 }
 test('survivor',100);test('sink',1,true);test('loadedSink',1,true,true);
 window.__flagCanvas=images[3];window.__beforeSink=images[2];
 window.__showBattle=()=>{view.resize();view.focus(target);view.camera.scale=38;view.clampCamera();};
 window.__showBattle();pre.textContent=JSON.stringify({ok:true,natural:hash(natural),target,p,cases,cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),version:13});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [["before","D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\189-真实攻城受击碎屑候选\\山河列传.html"],["after","D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\190-真实船舶命中沉没候选\\山河列传.html"]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="vessel190-'+mode+'">');
 const p='        S.damageBoat(this.world,target.boat,amount,source.person??source.card?.name);';A.equal(h.split(p).length,2);h=h.replace(p,'        const qaBefore=target.boat.hp;\n'+p);
 const e='        target.hp=target.boat.hp;';A.equal(h.split(e).length,2);h=h.replace(e,e+'\n        window.__qaStrike?.push({id:target.boat.id,time:this.elapsed,before:qaBefore,after:target.hp,source:source.key});');
 const m='      const age = effect.visualAge??(clock-time), progress = Math.max(0, Math.min(1, age / Math.max(.01, life))), fade = 1 - progress;';A.equal(h.split(m).length,2);h=h.replace(m,m+'\n      if(type==="vesselHit"||type==="vesselSink")window.__qaDraw?.push({type,age,x:effect.x,y:effect.y,damage:effect.damage??null,hpBefore:effect.hpBefore??null,hpAfter:effect.hpAfter??null});');
 const s='function paintBoatBody(ctx,px,py,boat,origin,color,now,army,returning,count,merchantMode=true){';A.equal(h.split(s).length,2);h=h.replace(s,s+'\n    window.__qaBoats?.push({id:boat.id,hp:boat.hp,stage:boat.stage,x:px,y:py});');
 const rr='      visual.sprite={unit,px:rx,py:ry,color,options:drawOptions,at:unit.p,previous:unit.previous,inside:unit.insideBuilding};';A.equal(h.split(rr).length,2);h=h.replace(rr,rr+'\n      window.__qaResidents?.push(unit.id);');
 const hh='        drawWorldHpBar(ctx,px-4,py+6,health.hp,health.maxHp);';if(h.includes(hh))h=h.replace(hh,'        {window.__qaHealth?.push({id:boat.id,hp:health.hp,maxHp:health.maxHp});drawWorldHpBar(ctx,px-4,py+6,health.hp,health.maxHp);}');
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}