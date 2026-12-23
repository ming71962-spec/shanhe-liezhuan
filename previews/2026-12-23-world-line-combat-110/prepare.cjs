const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,C=root.ShanheWorldConflict,K=root.ShanheKingdoms;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const validate=(w,m)=>{w.thrownItems=w.thrownItems.filter(item=>w.tick-item.at<S.throwLife);const raw=S.serialize(w),rest=S.serialize(S.restore(raw));ck(eq(raw,rest),'v13 '+m);ck(finite(JSON.parse(raw)),'finite '+m);return raw};
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=validate(world,'natural');window.__naturalRaw=natural;
 const [a,b]=world.camps.filter(c=>c.formed);ck(a&&b&&a.tribe!==b.tribe,'two kingdoms');
 for(let yy=30;yy<=70;yy++)for(let xx=20;xx<=80;xx++){const p=S.index(xx,yy);world.map.tiles[p]=S.T.grass;world.map.road[p]=world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.fire[p]=0;}
 world.map.revision++;world.laws.hunger=false;world.laws.armies=true;world.laws.diplomacy=true;world.laws.angryVillagers=false;world.warState=null;world.recruits=[];world.raids=[];world.relations={};world.plots={};world.fruits=[];world.zoneCamps.fill(0);
 a.p=S.index(25,50);b.p=S.index(75,50);a.buildings=[{p:a.p,type:'bonfire',tier:1,ruin:false}];b.buildings=[{p:b.p,type:'bonfire',tier:1,ruin:false}];a.project=null;b.project=null;
 for(const person of world.units){W.interrupt(world,person);person.p=person.previous=person.camp===a.id?a.p:b.p;person.guard=null;person.trip=null;person.embarked=null;person.expeditionBoat=null;person.quarrel=null;person.attackTarget=null;person.inCombat=false;person.marching=false;person.militia=false;person.insideBuilding=null;}
 const sides=[a,b].map((c,j)=>{
  const people=S.members(world,c).filter(u=>u.id!==c.leader&&S.ageOf(world,u)>=18).slice(0,4);
  ck(people.length>=3,'adult soldiers '+people.length);
  for(let i=0;i<people.length;i++){const u=people[i];u.militia=true;u.p=u.previous=S.index(j?51:49,48+2*i);if(i===3)u.p=u.previous=S.index(j?56:44,51);
   u.hp=u.maxHp=300;u.hungry=0;u.attrs=i===3?[4,5,16,14,7,3]:[12,8,10,10,5,7];u.card={...u.card,skills:[],temper:[],abilities:[]};u.legend=null;u.level=1;u.titles=[];}
  c.army={soldiers:people.map(u=>u.id),captain:people[0].id,max:people.length,stage:'march',target:j?a.id:b.id,tactic:'standard',departed:S.dayOf(world)};
  return people.map(u=>u.id);
 });
 world.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:S.dayOf(world),lastProgress:S.dayOf(world),target:b.p,tension:100};
 const raw=validate(S.restore(S.serialize(world)),'fixture'),catalogue=hash(JSON.stringify(S.cardCatalog())),cap=typeof root.__WorldBattle.prototype.lineStrike==='function';
 let metrics=null;
 const proto=root.__WorldBattle.prototype,old=proto.steer,oldInt=proto.integrate;
 proto.steer=function(u,m,l){
   const t=m.target,range=root.ShanheCombat.WEAPONS[u.weapon]?.range;
   const eligible=metrics&&u.person?.id&&sides.flat().includes(u.person.id)&&u.weapon!=='bow'&&t?.person?.id&&sides.flat().includes(t.person.id)&&!u.retreat&&!t.retreat&&!u.stun&&!u.motion&&m.gap<=range&&this.canMeleeHit(u,t);
   old.call(this,u,m,l);
   if(eligible){const drive=Math.hypot(u.driveX,u.driveY);metrics.close++;metrics.drive+=drive/60;metrics.stationary+=Number(drive<.05);metrics.brace+=Number(!!u.lineBraced);metrics.knock+=Number(Math.hypot(u.knockX,u.knockY)>.2); if(u.windupAt!=null){metrics.windup++;metrics.windupDrive+=drive/60;} }
 };
 proto.integrate=function(u){const x=u.x,y=u.y;oldInt.call(this,u);if(metrics&&u.person?.id&&sides.flat().includes(u.person.id)&&u.weapon!=='bow'){metrics.distance+=Math.hypot(x-u.x,y-u.y);}};
 function setup(mode){const w=S.restore(raw),A=S.reportCamp(w,a.id),B=S.reportCamp(w,b.id);
  if(mode==='water'){for(let y=0;y<S.HEIGHT;y++)w.map.tiles[S.index(50,y)]=S.T.sea;w.map.revision++;}
  if(mode==='peace'){w.relations={};}
  if(mode==='withdraw'){const u=S.personAt(w,sides[0][1]);u.hp=25;}
  if(mode==='pursuit'){const u=S.personAt(w,sides[1][0]);u.p=u.previous=S.index(63,48);}
  return w;
 }
 function test(mode,n=14){
  const w=setup(mode);metrics={close:0,drive:0,stationary:0,brace:0,knock:0,windup:0,windupDrive:0,distance:0};
  const ids=sides.flat(),initial=ids.map(id=>S.personAt(w,id).hp),events=new Set(),pairs=new Map();let switches=0,actors=0,show=null,contactKeys=0,pose={braced:0,bracedWalk:0,activeWalking:0,knockedOnly:0,knockedWalk:0};
  for(let i=0;i<n;i++){w.tick++;for(const u of w.units){u.inCombat=false;u.marching=false}C.tick(w);const v=C.visual(w);actors=Math.max(actors,v?.units.filter(u=>u.move?.army).length??0);
   for(const e of v?.effects??[])events.add(e.type);
   for(const u of v?.units??[]){if(!ids.includes(u.person.id))continue;const priorWalk=Math.hypot(u.vx??0,u.vy??0)>.35||Math.hypot(u.x-u.beforeX,u.y-u.beforeY)>.04;
    const actWalk=root.__qaActorWalking?root.__qaActorWalking(u):priorWalk;
    if(u.lineBraced){pose.braced++;pose.bracedWalk+=Number(actWalk);}
    if(Math.hypot(u.x-u.beforeX,u.y-u.beforeY)>.04&&Math.hypot(u.driveX,u.driveY)>.35&&!u.stun&&!u.lineBraced)pose.activeWalking+=Number(actWalk);
    if(Math.hypot(u.knockX,u.knockY)>.25&&Math.hypot(u.driveX,u.driveY)<.05&&!u.motion){pose.knockedOnly++;pose.knockedWalk+=Number(actWalk);}
    const k=u.contact?.key;if(k&&pairs.has(u.key)&&pairs.get(u.key)!==k)switches++;if(k)pairs.set(u.key,k);}
   contactKeys=Math.max(contactKeys,Object.values(w.warState?.actors??{}).filter(a=>a.lineContactKey).length);
   if(mode==='both'&&i===5)show=S.serialize(w);
  }
  const m=metrics;metrics=null;const hp=ids.map(id=>S.personAt(w,id).hp),out={...m,pose,hp,initial,events:[...events],switches,actors,contactKeys,retreat:S.personAt(w,sides[0][1]).task?.type,line:(w.warState?.actors&&Object.values(w.warState.actors).filter(a=>a.lineContactKey).length)??0};
  validate(w,mode);return{w,out,show};
 }
 const first=test('both'),water=test('water',5),peace=test('peace',3),withdraw=test('withdraw',6),pursuit=test('pursuit',8);
 ck(first.out.actors>=4&&first.out.events.includes('hit')&&first.out.hp.some((h,i)=>h<first.out.initial[i]),'real army damage '+JSON.stringify(first.out));
 ck(!water.out.events.includes('slash')&&!peace.out.events.includes('hit'),'no false melee');
 ck(withdraw.out.retreat==='withdraw','wounded still retreats '+JSON.stringify(withdraw.out));
 if(cap){ck(first.out.brace>0&&first.out.close>0&&first.out.contactKeys>0&&first.out.stationary>0,'actual line stance '+JSON.stringify(first.out));ck(first.out.drive<.1,'active chase stopped within strike range '+JSON.stringify(first.out))}
 const visualAfter=typeof root.__qaActorWalking==='function';
 if(visualAfter){ck(first.out.pose.braced>0&&first.out.pose.bracedWalk===0&&first.out.pose.activeWalking>0&&first.out.pose.knockedWalk===0,'real walking state '+JSON.stringify(first.out.pose))}
 const braced=C.visual(first.w)?.units.find(u=>u.lineBraced&&u.contact?.hp&&u.person.id&&!u.stun&&!u.motion);
 if(visualAfter)ck(braced,'actual UI braced unit');
 const show=(w,kind)=>{replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(S.index(50,51));view.camera.scale=24;view.clampCamera();if(kind)openInspector('unit',braced?.person.id??sides[0][0]);view.render({now:performance.now(),speed:0,accumulator:0,selected,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 show(first.w,false);window.__showBattle=()=>show(first.w,false);
 window.__showMoving=()=>{show(first.w,false);root.__qaSpriteRecords=[];view.render({now:performance.now(),speed:1,accumulator:0,selected,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});const out=root.__qaSpriteRecords;root.__qaSpriteRecords=null;return out;};window.__showInspector=()=>show(first.w,true);
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,catalogue,cap,visualAfter,braced:braced?.person.id??null,sides,first:first.out,water:water.out,peace:peace.out,withdraw:withdraw.out,pursuit:pursuit.out,version:13,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'108-黄金树争夺显示候选','山河列传.html')],['mid',path.join(base,'109-军阵接敌候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="line-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook);
 if(process.argv.includes('--replay')){const natural=fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8');const start="replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');}
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 h=h.replace('  root.ShanheWorldConflict = {','  root.__WorldBattle=WorldBattle;\n  root.ShanheWorldConflict = {');
 if(n==='after'){h=h.replace('  function residentPositions(units,alpha,actors,now) {','  root.__qaActorWalking=actorWalking;\n  function residentPositions(units,alpha,actors,now) {');h=h.replace('    const ground=y+7.5, mid=x+4;','    if(root.__qaSpriteRecords && weapon)root.__qaSpriteRecords.push({moving,planted,weapon,step,weaponWindup,weaponSwing});\n    const ground=y+7.5, mid=x+4;');}
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

