const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,F=root.ShanheWorldConflict,K=root.ShanheKingdoms,C=root.ShanheCombat,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 const validate=(w,label)=>{const raw=S.serialize(w);ck(finite([w.units,w.camps,w.recruits,w.warState]),'finite '+label);ck(JSON.stringify(canon(JSON.parse(raw)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(raw))))),'v13 '+label);return raw;};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=S.serialize(world),catalogue=hash(JSON.stringify(S.cardCatalog())),dry=p=>W.safeWalk(world.map,p)&&!S.isWater(world.map.tiles[p]);
 const p=Array.from(world.map.tiles).findIndex((t,p)=>S.xOf(p)>14&&S.xOf(p)<S.WIDTH-15&&S.yOf(p)>10&&S.yOf(p)<S.HEIGHT-10&&Array.from({length:11},(_,i)=>p+i-5).every(q=>dry(q)&&dry(q+S.WIDTH)&&dry(q-S.WIDTH)));
 ck(p>=0,'natural open land');const cases={},shots=[],newer=true,fixed=Boolean(window.__qaRetained);
 function test(label){
   replaceWorld(S.restore(natural),0,false);const [ca,cb]=world.camps.filter(c=>c.formed);
   world.warState=null;world.recruits=[];world.raids=[];world.boats=[];world.relations={};
   const want=label==='hit'?'sword':'bow';
   let src=S.members(world,ca).find(u=>S.ageOf(world,u)>=18&&F.weaponFor(u)===want);
   if(!src){let card;for(let i=0;i<80;i++){const c=W.makeCard(world,1);if(C.combatProfile(c).weapon===want){card=c;break}}ck(card,'actual generated weapon');src=W.makeUnit(world,card,p-4,null,ca.id);}
   let dst;
   if(label==='parry'){
     const template=S.cardCatalog().find(c=>c.tier>=2&&c.base[0]>=12&&c.base[2]>=12&&['sword','spear'].includes(C.combatProfile(root.ShanheAbilities.arenaCard(c)).weapon));
     ck(template,'actual public weapon master');
     const card={...structuredClone(template),id:world.nextCard++};world.cards.push(card);dst=S.deploy(world,card.id,p);W.moveMember(world,dst,cb.id);
   }else{
     dst=S.members(world,cb).find(u=>S.ageOf(world,u)>=18&&!u.legend&&F.weaponFor(u)!=='bow'&&u.attrs[0]<12&&u.attrs[2]<12);ck(dst,'actual resident defender');
     if(label==='block'){dst.militia=true;dst.titles=[...new Set([...(dst.titles??[]),'veteran'])];}
   }
   const sourceP=label==='hit'?p-1:p-3;
   for(const [u,at] of [[src,sourceP],[dst,p]]){W.interrupt(world,u);u.p=u.previous=u.priorTile=at;u.insideBuilding=null;u.trip=null;u.embarked=null;u.guard=null;u.quarrel=null;u.attackTarget=null;u.inCombat=false;u.marching=false;u.hp=u.maxHp;}
   const f=ca.tribe,e=cb.tribe,orders={enemies:new Map([[f,new Set([e])],[e,new Set([f])]]),manuals:new Map(),treeContacts:new Map(),missions:new Map(),camps:new Map([[ca.id,ca],[cb.id,cb]]),raids:new Map(),warTribes:new Set([f,e])};
   const battle=new window.__qaBattle(world,orders);
   const a=battle.actor('p:'+src.id,src,f,{goal:p,camp:ca,assault:true},src.legend?'core':'resident');
   const b=battle.actor('p:'+dst.id,dst,e,{goal:sourceP,camp:cb},dst.legend?'core':'resident');
   a.attackCooldown=b.attackCooldown=20;a.abilities=[];b.abilities=[];
   ck(battle.landBetween(a,b)&&battle.hostile(a,b),'actual legal target');
   if(label==='block')ck(b.defenseSkill.block>0&&!b.defenseSkill.parry,'real trained block');
   if(label==='parry')ck(b.defenseSkill.parry>0,'real master parry');
   const start=battle.elapsed,hp=b.hp,stamina=b.stamina;
   const events=[];
   if(label==='hit'){b.stun=1;battle.random=()=>.5;ck(battle.strike(a,b,1,0,null)==='hit','actual melee hit');}
   else{battle.random=()=>.5;battle.launch(a,b);battle.random=()=>0;}
   events.push(...battle.events);
   let flightPulses=0;if(label!=="hit"){for(;flightPulses<12;){flightPulses++;battle.elapsed+=C.STEP;battle.events=[];battle.advanceArrows([a,b]);events.push(...battle.events);if(events.some(e=>e.type===label&&e.unit===b))break;}} const advance=(count=12)=>{
     for(let i=0;i<count;i++)events.push(...battle.step());
     world.warClock=battle.elapsed;window.__qaSave(battle);
   };
   advance(12-flightPulses);
   const ev=events.find(e=>e.type===label&&e.unit===b);ck(ev,'actual '+label+' '+events.map(e=>e.type));
   ck(label==='hit'?b.hp<hp:b.hp===hp,'actual HP result '+label);
   const firstRaw=validate(world,label+' first');
   const snapshot=(start,end)=>window.__qaVisual.set(world,{units:battle.units,structures:[],arrows:battle.projectiles,arrowFrames:[],bannerFrames:null,shells:[],effects:events,start,end});
   snapshot(start,battle.elapsed);
   function scene(){view.setWorld(world);view.resize();view.focus(p-2);view.camera.scale=38;view.clampCamera();closeInspector();}
   function draw(now,speed,alpha=1){
     view.render({now,speed,accumulator:speed?alpha*600/speed:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
     const records=(window.__qaContacts??[]).filter(x=>x.key===b.key&&x.type===label&&Math.abs(x.time-ev.time)<1e-8);
     const pose=window.__qaActorContacts?.get(b.key)?.[label];
     return {records,bodyPose:!!pose&&Math.abs(pose.time-ev.time)<1e-8,actor:{x:b.x,y:b.y,hp:b.hp}};
   }
   scene();const eventAlpha=Math.min(1,Math.max(0,(ev.time-start)/.2+.01)),normal=draw(1000,1,eventAlpha);
   ck(normal.records.length===1&&normal.bodyPose,'normal original feedback '+label);
   scene();const fastFirst=draw(2000,20,1);ck(fastFirst.records.length===1,'actual fast first');
   const switchLate=draw(2400,1,1),switchAgain=draw(2420,1,1);ck(!switchLate.records.length,'envelope ends on speed change');if(fixed)ck(!switchAgain.records.length,'no old sim particle replay');else ck(switchAgain.records.length===1,'legacy speed-change replay reproduced');scene();draw(2000,20,1);let next;
   const advanceInterval=()=>{const st=battle.elapsed;for(const u of battle.units){u.beforeX=u.x;u.beforeY=u.y;u.beforeStride=u.stride;delete u.approachStop;}advance();snapshot(st,battle.elapsed);};
   advanceInterval();next=draw(2016,20,1);
   if(battle.elapsed-ev.time<.33){advanceInterval();next=draw(2032,20,1);}
   ck(battle.elapsed-ev.time>=.33,'past ordinary simulation event life');
   const snapshotShot=canvas.toDataURL('image/png');shots.push(snapshotShot);
   const paused=draw(2048,0,1),paused2=draw(2448,0,1),resume=draw(2464,20,1),expired=draw(2864,20,1),afterExpired=draw(2890,20,1);
   ck(JSON.stringify(paused)===JSON.stringify(paused2),'pause freezes '+label);
   if(newer){
     ck(next.records.length===1&&next.records[0].residue&&!next.bodyPose,'real residue only, no replayed body pose');
     ck(next.records[0].x===ev.x&&next.records[0].y===ev.y,'fixed actual impact location');
     ck(paused.records.length===1&&!expired.records.length&&!afterExpired.records.length,'expires/no replay');
   }else ck(!next.records.length&&!next.bodyPose,'baseline loses actual impact');
   const finalRaw=validate(world,label+' last');ck(!finalRaw.includes('contactImpactFx'),'transient not saved');
   replaceWorld(S.restore(finalRaw),0,false);scene();const restored=draw(3000,0,1);ck(!restored.records.length,'restore no replay');
   cases[label]={event:{x:ev.x,y:ev.y,time:ev.time,type:ev.type,damage:ev.damage??0,key:b.key},hpBefore:hp,hpAfter:b.hp,staminaBefore:stamina,defense:b.defenseSkill,firstState:hash(firstRaw),state:hash(finalRaw),normal,fastFirst,switchLate,switchAgain,next,paused,paused2,resume,expired,afterExpired,restored};
 }
 test('hit');test('block');test('parry');
 ck(hash(JSON.stringify(S.cardCatalog()))===catalogue,'catalogue unchanged');
 const montage=document.createElement('canvas');montage.width=canvas.width;montage.height=canvas.height*shots.length;const mc=montage.getContext('2d');
 Promise.all(shots.map(data=>new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(img);img.src=data}))).then(images=>{
   images.forEach((img,i)=>mc.drawImage(img,0,i*canvas.height));window.__flagCanvas=montage.toDataURL('image/png');
   window.__showBattle=()=>{};
   pre.textContent=JSON.stringify({ok:true,natural:hash(natural),p,newer,cases,version:13,cards:S.cardCatalog().length,catalogue});
 });
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [['before',process.argv[2]],['after',process.argv[3]]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="contact208-switch-'+mode+'">');
 const mark='  root.ShanheWorldConflict = {';A.equal(h.split(mark).length,2);h=h.replace(mark,'  window.__qaBattle=WorldBattle;window.__qaSave=saveCombat;window.__qaVisual=viewByWorld;window.__qaRetained='+JSON.stringify(mode==='after')+';\n'+mark);
 const d='    const {poses,indoors}=residentPositions';A.equal(h.split(d).length,2);h=h.replace(d,'    window.__qaContacts=effects.filter(e=>["hit","block","parry"].includes(e.type)).map(e=>({key:e.unit?.key,time:e.time,type:e.type,x:e.x,y:e.y,age:e.visualAge??battleTime-e.time,residue:!!e.contactResidue}));window.__qaActorContacts=actorFx;\n'+d);
 h=h.replace('  function flashNews(){',()=> '('+hook.toString().replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}