const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,K=root.ShanheKingdoms,C=root.ShanheCombat,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=S.serialize(world), dry=p=>W.safeWalk(world.map,p)&&!S.isWater(world.map.tiles[p]);
 const p=Array.from(world.map.tiles).findIndex((t,p)=>S.xOf(p)>14&&S.xOf(p)<S.WIDTH-15&&S.yOf(p)>10&&S.yOf(p)<S.HEIGHT-10&&Array.from({length:11},(_,i)=>p+i-5).every(q=>dry(q)&&dry(q+S.WIDTH)&&dry(q-S.WIDTH)));
 ck(p>=0,'actual open land');const cases={},frames=[];
 function test(label,weapon){
  replaceWorld(S.restore(natural),0,false);world.warState=null;world.recruits=[];world.raids=[];world.boats=[];world.relations={};
  const [ca,cb]=world.camps.filter(c=>c.formed);
  let src=S.members(world,ca).find(u=>S.ageOf(world,u)>=18&&root.ShanheWorldConflict.weaponFor(u)===weapon);
  if(!src){let card;for(let i=0;i<80;i++){const x=W.makeCard(world,1);if(C.combatProfile(x).weapon===weapon){card=x;break}}ck(card,'real generated '+weapon);src=W.makeUnit(world,card,p-4,null,ca.id);}
  const dst=S.members(world,cb).find(u=>S.ageOf(world,u)>=18&&!u.legend);
  let ford=null;for(let i=2*S.WIDTH;i<world.map.tiles.length-2*S.WIDTH;i++){if(world.map.tiles[i]!==S.T.ford||S.xOf(i)<2||S.xOf(i)>S.WIDTH-3)continue;for(const [step,dX,dY,side] of [[1,1,0,S.WIDTH],[-1,-1,0,-S.WIDTH],[S.WIDTH,0,1,-1],[-S.WIDTH,0,-1,1]]){if(W.safeWalk(world.map,i+step)&&(W.safeWalk(world.map,i+side)||W.safeWalk(world.map,i-side))){ford={p:i,q:i+step,dx:-dX,dy:-dY};break}}if(ford)break;}ck(ford,"actual natural ford crossing");for(const [u,pos] of [[src,ford.p],[dst,ford.q]]){
   W.interrupt(world,u);u.p=u.previous=u.priorTile=pos;u.insideBuilding=null;u.trip=null;u.embarked=null;u.guard=null;u.quarrel=null;u.attackTarget=null;u.inCombat=false;u.marching=false;u.hp=u.maxHp;u.militia=true;
  }
  ca.army={soldiers:[src.id],captain:src.id,max:1,stage:'march',target:cb.id,tactic:'standard',departed:S.dayOf(world)};
  cb.army={soldiers:[dst.id],captain:dst.id,max:1,stage:'defend',target:ca.id,tactic:'standard',departed:S.dayOf(world)};
  world.relations[K.keyFor(ca.tribe,cb.tribe)]={tribes:[ca.tribe,cb.tribe],warSince:0,lastProgress:S.dayOf(world),target:cb.p,tension:100};
  const orders={enemies:new Map([[ca.tribe,new Set([cb.tribe])],[cb.tribe,new Set([ca.tribe])]]),manuals:new Map(),missions:new Map(),treeContacts:new Map(),camps:new Map([[ca.id,ca],[cb.id,cb]]),raids:new Map(),warTribes:new Set([ca.tribe,cb.tribe])};
  const fight=new window.__qaWorldBattle(world,orders);
  const a=fight.actor('p:'+src.id,src,ca.tribe,{camp:ca,goal:p,army:true,assault:true,captain:true},'resident');
  const b=fight.actor('p:'+dst.id,dst,cb.tribe,{camp:cb,goal:p,army:true,intercept:true,hold:true},'resident');
  ck(a.weapon===weapon&&a.actionChance>0&&a.stamina>=19&&fight.canMeleeHit(a,b),'actual valid actors');
  a.x=a.beforeX=a.x;a.beforeStride=a.stride;b.beforeStride=b.stride;const start=fight.elapsed;
  fight.random=()=>0;b.stun=1.5;b.attackCooldown=2;if(label==='backstep')a.attackCooldown=1;
  const allEffects=[];
  if(label==='dodge'){ck(fight.residentStrike(b,a,ford.dx,ford.dy)==='dodge','actual dodge');allEffects.push(...fight.events)}
  for(let i=0;i<12;i++)allEffects.push(...fight.step());
  ck(allEffects.some(e=>e.unit===a&&e.type===label),'actual event '+label+' '+allEffects.map(e=>e.type));
  const ev=allEffects.find(e=>e.unit===a&&e.type===label);
  world.warClock=fight.elapsed;window.__qaSaveCombat(fight);
  const raw=S.serialize(world);ck(finite([world.units,world.camps,world.warState,world.boats]),'finite core');ck(JSON.stringify(canon(JSON.parse(raw)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(raw))))),'v13 '+label);
  const snapshot=(from,to)=>window.__qaViewByWorld.set(world,{units:fight.units,structures:[],arrows:[],arrowFrames:[[],[]],bannerFrames:null,shells:[],effects:allEffects,start:from,end:to});
  snapshot(start,fight.elapsed);view.setWorld(world);view.resize();view.focus(ford.p);view.camera.scale=38;view.clampCamera();
  const draw=(now,speed,alpha)=>{
    window.__qaFootwork=[];
    view.render({now,speed,accumulator:speed?alpha*600/speed:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
    return window.__qaFootwork.filter(x=>x.key===a.key&&x.type===label);
  };
  const normal=draw(1000,1,.25);ck(normal.length,'normal actual event '+label);
  frames.push(canvas.toDataURL('image/png'));const normalLate=draw(1150,1,.5);
  const firstState=hash(S.serialize(world));ck(firstState===hash(raw),'render no mutation');
  // Replay the same actual first frame in a fresh renderer (not a new
  // simulation) and then advance one real 12-pulse combat interval.
  view.setWorld(world);view.resize();view.focus(ford.p);view.camera.scale=38;view.clampCamera();
  const fast=draw(2000,20,1);ck(fast.length,'20x first active event '+label);
  const nextStart=fight.elapsed;
  for(const u of fight.units){u.beforeX=u.x;u.beforeY=u.y;u.beforeStride=u.stride;delete u.approachStop;}
  for(let i=0;i<12;i++)allEffects.push(...fight.step());
  world.warClock=fight.elapsed;window.__qaSaveCombat(fight);snapshot(nextStart,fight.elapsed);
  const fastNext=draw(2016,20,1), paused=draw(2032,0,1),pausedAgain=draw(2432,0,1);
  ck(JSON.stringify(paused)===JSON.stringify(pausedAgain),'pause stable '+label);
  const resume=draw(2448,20,1),expired=draw(2810,20,1),noReplay=draw(2830,20,1);
  const raw2=S.serialize(world);ck(finite([world.units,world.camps,world.warState,world.boats]),'finite second interval');ck(JSON.stringify(canon(JSON.parse(raw2)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(raw2))))),'v13 second interval');
  ck(!raw2.includes('footworkFx')&&!raw2.includes('approachStop'),'transient visuals not saved');
  cases[label]={event:{time:ev.time,x:ev.x,y:ev.y,key:ev.unit.key,terrain:world.map.tiles[S.index(Math.floor(ev.x),Math.floor(ev.y))]},normal,normalLate,fast,fastNext,paused,pausedAgain,resume,expired,noReplay,firstState,state:hash(raw2)};
 }
 test('dodge','spear');
 const montage=document.createElement("canvas");montage.width=canvas.width;montage.height=canvas.height*frames.length;const mc=montage.getContext("2d");
 // Canvas snapshots come from the real rendered game, not illustrations.
 Promise.all(frames.map(data=>new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(img);img.src=data}))).then(images=>{
   images.forEach((img,i)=>mc.drawImage(img,0,i*canvas.height));window.__flagCanvas=montage.toDataURL('image/png');window.__showBattle=()=>{};
   pre.textContent=JSON.stringify({ok:true,natural:hash(natural),p,cases,version:13,cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog()))});
 });
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [['before',process.argv[2]],['after',process.argv[3]]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="ford202-'+mode+'">');
 const marker='  root.ShanheWorldConflict = {';A.equal(h.split(marker).length,2);h=h.replace(marker,'  window.__qaWorldBattle=WorldBattle; window.__qaSaveCombat=saveCombat; window.__qaViewByWorld=viewByWorld;\n'+marker);
 const from=h.indexOf('  function drawBattle'+(mode==='before'?'Afterimages':'Footwork')+'('),to=h.indexOf('  function drawSlashCrescent(',from);
 A.ok(from>0&&to>from);let fx=h.slice(from,to);
 fx=fx.replace('      const {unit,x,y}=event;','      const {unit,x,y}=event;const qa={key:unit.key,type:event.type,x,y,time:event.time,age:event.visualAge??time-event.time,pixels:0,ghosts:0};window.__qaFootwork?.push(qa);');
 fx=fx.replace('const wet=tile===T.ford,','qa.wet=tile===T.ford;const wet=tile===T.ford,'); fx=fx.replaceAll('pixel(ctx,','(qa.pixels++,pixel)(ctx,').replaceAll('drawResident(ctx,','(qa.ghosts++,drawResident)(ctx,');
 h=h.slice(0,from)+fx+h.slice(to);
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'ford-'+mode+'.html'),h);
}