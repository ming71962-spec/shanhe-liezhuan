const fs=require('fs'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='building-proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,B=root.ShanheSandbox,C=root.ShanheWorldConflict,Combat=root.ShanheCombat;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world);ck(eq(natural,S.serialize(S.restore(natural))),'natural restore');
 const [a,b]=world.camps.filter(c=>c.formed);ck(a&&b&&a.tribe!==b.tribe,'two cities');
 for(let yy=35;yy<=65;yy++)for(let xx=35;xx<=80;xx++){const p=S.index(xx,yy);world.map.tiles[p]=S.T.grass;world.map.road[p]=world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.fire[p]=0;}
 for(let yy=0;yy<S.HEIGHT;yy++)for(let xx=56;xx<=64;xx++)world.map.tiles[S.index(xx,yy)]=S.T.sea;
 world.map.revision++;world.laws.hunger=false;world.laws.armies=false;
 const [fighter,follower]=S.members(world,a).filter(u=>S.ageOf(world,u)>=18&&u.id!==a.leader);
 const [enemy]=S.members(world,b).filter(u=>S.ageOf(world,u)>=18&&u.id!==b.leader);
 ck(fighter&&follower&&enemy,'real non-ruler fixture persons');
 const K=root.ShanheKingdoms;
 function setPerson(u,p,bow=false){W.interrupt(world,u);u.p=u.previous=p;u.hp=u.maxHp;u.hungry=0;u.guard=null;u.trip=null;u.embarked=null;u.expeditionBoat=null;u.attrs=bow?[3,5,18,18,10,3]:[12,6,6,5,3,5];u.card={...u.card,skills:bow?['识果']:[],temper:[],abilities:[]};u.militia=true;}
 for(const u of world.units)u.militia=false;
 setPerson(fighter,S.index(54,50));setPerson(follower,S.index(50,50));setPerson(enemy,S.index(54,49));
 a.p=S.index(45,50);b.p=S.index(72,50);
 a.buildings=[{p:S.index(55,50),sea:S.index(56,50),type:'dock',tier:1}];b.buildings=[{p:S.index(65,50),sea:S.index(64,50),type:'dock',tier:1}];a.project=null;b.project=null;
 a.army={soldiers:[fighter.id,follower.id],captain:fighter.id,max:2,stage:'march',target:b.id,tactic:'standard',departed:S.dayOf(world)};
 b.army=null;world.boats=[K.normalizeBoat({id:world.nextBoat++,camp:a.id,dock:a.buildings[0].p,p:S.index(56,52),previous:S.index(56,52),kind:'transport',passengers:[],stage:'idle',path:[],mode:null},a)];
 world.laws.armies=true;world.warState=null;const raw=S.serialize(S.restore(S.serialize(world)));ck(eq(raw,S.serialize(S.restore(raw))),'fixture restore');
 let pulses=0,boatTicks=0;
 function setup(mode){
  const w=S.restore(raw),u=S.personAt(w,fighter.id),v=S.personAt(w,follower.id),p=S.personAt(w,enemy.id),city=S.reportCamp(w,a.id),enemyCamp=S.reportCamp(w,b.id),boat=w.boats[0];
  const own=city.tribe,foe=enemyCamp.tribe;
  K.startWar(w,own,foe,enemyCamp.p,true);
  if(mode==='bow'||mode==='backstep'||mode==='backstepSafe'){setPerson(u,S.index(54,50),true);p.p=p.previous=S.index(55,50);}
  if(mode==='backstep'){u.p=u.previous=S.index(53,50);p.p=p.previous=S.index(54,50);}
  if(mode==='backstepSafe'){u.p=u.previous=S.index(54,50);p.p=p.previous=S.index(53,50);}
  if(mode==='outside')p.p=p.previous=S.index(51,50);
  if(mode==='immediate'||mode==='strike'){u.p=u.previous=S.index(53,50);p.p=p.previous=S.index(52,50);}
  if(mode==='ownWithdraw')u.hp=u.maxHp*.25;
  if(mode==='inner')p.p=p.previous=S.index(51,50);
  const rivals=new Map([[own,new Set([foe])],[foe,new Set([own])]]);
  ck(!B.landConnected(w,city.p,enemyCamp.p),'real island separation');
  return {w,u,v,p,city,enemyCamp,boat,own,foe,rivals};
 }
 function armyOrder(x){
   const {w,city,boat,rivals,u}=x,missions=new Map();
   K.armyOrders(w,missions,S.membersByCamp(w),rivals);
   const move=missions.get(u.id);
   ck(move&&boat.mode==='army'&&['approaching','boarding'].includes(boat.stage),'actual boat order '+JSON.stringify({stage:boat.stage,army:city.army.stage,move:move?.goal}));
   ck(move.boarding&&move.goal===boat.loading.p&&boat.people.includes(u.id),'real manifest');
   return {move,missions};
 }
 function validate(w,name){
   const saved=S.serialize(w);ck(eq(saved,S.serialize(S.restore(saved))),'v13 '+name);ck(finite(JSON.parse(saved)),'finite '+name);return saved;
 }
 function probe(mode){
  const x=setup(mode),{w,u,p,city,enemyCamp,boat,own,foe,rivals}=x;
  const {move,missions}=armyOrder(x);
  ck(boat.stage==='approaching'&&boat.path.length>0&&move.leash===2&&!move.hold,'actual approach');
  if(mode==='boarding'){for(let i=0;i<2;i++){K.boatsTick(w);boatTicks++;}ck(boat.stage==='boarding','actual waiting');Object.assign(move,armyOrder(x).move);ck(move.leash===0&&move.hold,'actual hold0');}
  const orders={warTribes:new Set([own,foe]),enemies:rivals,manuals:new Map(),missions,camps:new Map([[city.id,city],[enemyCamp.id,enemyCamp]])};
  if(mode==='manual')orders.manuals.set('p:'+u.id,new Set(['p:'+p.id]));
  const battle=new root.__BattleProbe(w,orders);
  const actor=battle.actor('p:'+u.id,u,own,move,'resident');
  const target=battle.actor('p:'+p.id,p,foe,{goal:u.p,camp:enemyCamp,assault:true},'resident');
  actor.attackCooldown=1;actor.actionCooldown=(mode.startsWith('backstep')?0:1);target.attackCooldown=1;target.actionCooldown=1;
  if(mode.startsWith('backstep')){
    let c=w.randomCounter;while(S.hash(w.seed+Math.imul(c+1,15485863))>=actor.actionChance)c++;w.randomCounter=c;
  }
  const counter=w.randomCounter,pos={x:actor.x,y:actor.y},stamina=actor.stamina;
  const ev=[];if(mode==='strike')actor.attackCooldown=0;for(let i=0;i<(mode==='strike'?16:1);i++){ev.push(...battle.step());pulses++;}
  let crossed=null;
  if(['cross','manual','bow'].includes(mode)){target.x=51.5;target.y=50.5;const m=battle.movement(actor);crossed={chase:m.target===target,goal:m.goal?{x:m.goal.x,y:m.goal.y}:null};}
  const moved={x:actor.x,y:actor.y};const end={x:pos.x+actor.moveX*.21,y:pos.y+actor.moveY*.21};
  const out={mode,stage:boat.stage,weapon:actor.weapon,order:{goal:move.goal,hold:move.hold,leash:move.leash,boarding:move.boarding},contact:actor.contact?.person?.id??null,target:p.id,ownRetreat:actor.retreat,dx:moved.x-pos.x,dy:moved.y-pos.y,crossed,backstep:ev.some(e=>e.type==='backstep'&&e.unit===actor),cost:stamina-actor.stamina,randomDelta:w.randomCounter-counter,end,postDistance:Math.hypot(end.x-55.5,end.y-50.5),events:ev.filter(e=>e.unit===actor||e.source===actor).map(e=>e.type),targetHp:target.hp};
  w.warClock=battle.elapsed;root.__SaveProbe(battle);validate(w,mode);return {w,out};
 }
 const modes=['cross','outside','immediate','manual','bow','backstep','backstepSafe','boarding','ownWithdraw','strike'];
 const results=Object.fromEntries(modes.map(m=>[m,probe(m)]));const R=Object.fromEntries(modes.map(m=>[m,results[m].out]));
 ck(R.cross.contact===R.cross.target&&R.manual.crossed.chase,'actual contact and manual pursuit');ck(R.outside.contact===null,'out of range initial');ck(R.boarding.contact===null&&R.boarding.order.leash===0,'actual boarding hold');ck(R.ownWithdraw.ownRetreat,'wounded state');
 const fixed=!R.cross.crossed.chase;
 if(fixed){ck(R.immediate.contact===R.immediate.target,'actual in-range self defence');ck(R.strike.events.includes('windup')&&R.strike.events.includes('hit')&&R.strike.targetHp<98,'actual shoreline hit '+JSON.stringify(R.strike));ck(!R.backstep.backstep&&R.backstep.cost<1&&R.backstep.randomDelta===0,'no invalid harbor backstep '+JSON.stringify(R.backstep));}
 ck(R.backstepSafe.backstep&&R.backstepSafe.cost>15&&R.backstepSafe.postDistance<=2.1,'safe inwards backstep '+JSON.stringify(R.backstepSafe));
 // Launch through the actual fleet and test loading/landing or disconnected shore.
 function voyage(mode){
  const x=setup('voyage'),{w,u,v,city,boat}=x;armyOrder(x);
  for(let i=0;i<2;i++){K.boatsTick(w);boatTicks++;}
  ck(boat.stage==='boarding','ship waits at berth');
  v.p=v.previous=S.index(53,50);
  if(mode==='channel'||mode==='detour'){for(let y=0;y<S.HEIGHT;y++)w.map.tiles[S.index(54,y)]=S.T.sea;
    if(mode==='detour')w.map.tiles[S.index(54,45)]=S.T.grass;
    u.p=u.previous=S.index(55,50);w.map.revision++;ck(B.landConnected(w,v.p,boat.loading.p)===(mode==='detour'),'real shore connectivity');}
  if(mode==='transferred')W.moveMember(w,v,x.enemyCamp.id);
  if(mode==='formerSoldier')city.army.soldiers=city.army.soldiers.filter(id=>id!==v.id);
  if(mode==='manualCrew')v.attackTarget=x.p.id;
  K.boatsTick(w);boatTicks++;
  const initial={stage:boat.stage,captain:u.embarked??null,follower:v.embarked??null,manifest:[...boat.people]};
  if(['channel','detour','manualCrew'].includes(mode)&&boat.stage==='boarding'){v.attackTarget=null;v.p=v.previous=S.index(55,51);K.boatsTick(w);boatTicks++;}
  const loaded={stage:boat.stage,captain:u.embarked??null,follower:v.embarked??null,manifest:[...boat.people]};
  if(mode==='normal')ck(loaded.stage==='sailing'&&loaded.captain===boat.id&&loaded.follower===boat.id,'actual full loading');
  if(mode==='normal'){
    for(let i=0;i<20&&boat.stage==='sailing';i++){K.boatsTick(w);boatTicks++;}
    ck(!u.embarked&&!v.embarked&&B.landConnected(w,u.p,x.enemyCamp.p),'actual landing');
  }
  if(mode==='peace'&&boat.stage==='sailing'){
    const pair=Object.values(w.relations).find(r=>r.tribes.includes(x.own)&&r.tribes.includes(x.foe));K.peace(w,pair,true);K.boatsTick(w);boatTicks++;
    ck(boat.armyReturning||boat.stage==='idle','actual ceasefire return');
  }
  validate(w,mode);return {mode,initial,loaded,final:boat.stage,landed:u.p};
 }
 const voyages=Object.fromEntries(['normal','channel','detour','transferred','formerSoldier','manualCrew','peace'].map(m=>[m,voyage(m)]));
 const connected=voyages.channel.initial.stage==='boarding';
 if(connected)ck(voyages.channel.initial.follower===null&&voyages.channel.loaded.stage==='sailing'&&voyages.detour.initial.stage==='boarding'&&voyages.detour.loaded.stage==='sailing'&&voyages.transferred.loaded.follower===null&&voyages.formerSoldier.loaded.follower===null&&voyages.manualCrew.initial.stage==='boarding'&&voyages.manualCrew.loaded.stage==='sailing','actual no disconnected, distant detour, departed, former or manually occupied loading');
 function integrated(mode){
   const x=setup(mode),{w,u,p,boat}=x;C.tick(w);
   const actor=C.visual(w)?.units.find(z=>z.person===u),foeActor=C.visual(w)?.units.find(z=>z.person===p);
   validate(w,mode);
   const out={mode,stage:boat.stage,order:actor?.move?{goal:actor.move.goal,boarding:!!actor.move.boarding,leash:actor.move.leash,intercept:!!actor.move.intercept}:null,foeActor:!!foeActor,contact:actor?.contact?.person?.id??null,post:C.combatReadout(w,u).post??null};
   return {w,actor,out,x};
 }
 const broad=integrated('broad'),inner=integrated('inner');
 ck(broad.out.stage==='approaching'&&broad.out.order,'real integrated approach');
 if(fixed)ck(broad.out.order.boarding&&broad.out.order.leash===2&&broad.out.foeActor,'broad preserves actual berth and enemy exposure '+JSON.stringify(broad.out));
 const hasPost=Boolean(broad.out.post);
 const negatives={};
 if(hasPost){
   ck(broad.out.post.label==='候船集结'&&broad.out.post.p===broad.x.boat.loading.p,'real post');
   const {w,x,actor}=broad;
   const visible=()=>Boolean(C.combatReadout(w,x.u).post);
   function mutate(name,obj,key,value){const old=obj[key];obj[key]=value;negatives[name]=visible();obj[key]=old;}
   mutate('embarked',x.u,'embarked',x.boat.id);mutate('withdraw',actor,'retreat',true);mutate('manual',x.u,'attackTarget',x.p.id);
   mutate('boat-gone',x.boat,'mode',null);mutate('boat-destroyed',x.boat,'hp',0);const docks=x.city.buildings;mutate('dock-gone',x.city,'buildings',[]);mutate('water-lost',w.map.tiles,x.boat.loading.sea,S.T.grass);mutate('boat-stage',x.boat,'stage','sailing');mutate('changed-goal',actor.move,'goal',S.index(50,50));
   const pair=Object.values(w.relations).find(r=>r.tribes.includes(x.own)&&r.tribes.includes(x.foe));mutate('peace',pair,'warSince',null);
   const restored=S.restore(S.serialize(w));negatives.restore=Boolean(C.combatReadout(restored,S.personAt(restored,x.u.id)).post);
   ck(Object.values(negatives).every(z=>!z)&&visible(),'stale post '+JSON.stringify(negatives));
 }
 const otherPosts={};
 if(hasPost){
   // Actual naval waiting: boat moves to the loading shore, without enough
   // ready passengers to sail. Then actual combat publishes hold0.
   const waiting=setup('waiting');armyOrder(waiting);
   for(let i=0;i<2;i++){K.boatsTick(waiting.w);boatTicks++;}
   ck(waiting.boat.stage==='boarding','true waiting');C.tick(waiting.w);
   otherPosts.boarding=C.combatReadout(waiting.w,waiting.u).post;validate(waiting.w,'boarding post');
   ck(otherPosts.boarding?.label==='登船等候'&&otherPosts.boarding.leash===0,'true hold0 post '+JSON.stringify(otherPosts));
   function landOrder(stage){
     const x=setup('land'),{w,u,v,p,city}=x;
     for(let xx=56;xx<=64;xx++)w.map.tiles[S.index(xx,50)]=S.T.grass;
     w.map.revision++;w.boats=[];city.buildings=[];x.enemyCamp.buildings=[];
     ck(B.landConnected(w,city.p,x.enemyCamp.p),'land connection');
     if(stage==='escort'){
       city.army.tactic='fortify';v.card={...v.card,abilities:['cannon']};city.project={p:S.index(53,50),type:'cannon',tier:1,progress:0,materials:false,worker:v.id,architect:v.id};
     }else{
       city.army.stage='muster';city.army.max=20;city.army.musterSince=S.dayOf(w);p.p=p.previous=S.index(72,50);
     }
     const normalized=S.restore(S.serialize(w)),nu=S.personAt(normalized,u.id),nc=S.reportCamp(normalized,city.id);
     C.tick(normalized);validate(normalized,stage+' post');return {post:C.combatReadout(normalized,nu).post,stage:nc.army.stage};
   }
   const engineering=landOrder('escort'),muster=landOrder('muster');otherPosts.engineering=engineering;otherPosts.muster=muster;
   ck(engineering.post?.label==='工程护卫'&&engineering.stage==='escort','actual engineering post '+JSON.stringify(engineering));
   ck(muster.post?.label==='军团集结'&&muster.stage==='muster','actual muster post '+JSON.stringify(muster));
 }
 const show=r=>{replaceWorld(r.w,0,false);view.setWorld(world);view.resize();view.focus(S.index(54,50));view.camera.scale=17;view.clampCamera();openInspector('unit',fighter.id);view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 show(broad);window.__buildingField=()=>show(broad);window.__selected=()=>({camera:{x:view.camera.x,y:view.camera.y,scale:view.camera.scale},selected,post:broad.out.post});
 const ui=document.querySelector('[data-army-post]')?.textContent??null;if(hasPost)ck(ui?.includes('候船集结'),'actual UI');
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,version:JSON.parse(raw).version,fixed,connected,hasPost,pulses,boatTicks,results:R,voyages,broad:broad.out,inner:inner.out,negatives,otherPosts,ui,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [n,file] of [['before','../94-calm-escort/山河列传.html'],['mid','../95-harbor-order/山河列传.html'],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="frontline-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);
 const testExpose='  root.ShanheWorldConflict = {';A.equal(h.split(testExpose).length,2);h=h.replace(testExpose,'  root.__BattleProbe=WorldBattle;root.__SaveProbe=saveCombat;\n'+testExpose);
 fs.writeFileSync('building-'+n+'.html',h);
}
