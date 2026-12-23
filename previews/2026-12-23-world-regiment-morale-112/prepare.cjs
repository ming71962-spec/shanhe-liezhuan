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
 const raw=validate(S.restore(S.serialize(world)),'fixture'),catalogue=hash(JSON.stringify(S.cardCatalog())),cap=typeof root.__WorldBattle.prototype.regimentWill==='function';

 const loyal=sides[0][1],ordinary=sides[0][2],leader=sides[0][0],foe=sides[1][0];
 const proto=root.__WorldBattle.prototype,old=proto.steer;
 let traces=null;
 proto.steer=function(u,m,l){
   if(traces&&[loyal,ordinary,leader].includes(u.person?.id)){
    const t=traces[u.person.id]??={samples:[],retreat:0,will:0,stand:0,commands:[]};
    if(u.retreat)t.retreat++;if(u.battleWill)t.will++;if(u.battleWill?.lastStand)t.stand++;
    if(u.move?.battleCommand&&!t.commands.includes(u.move.battleCommand))t.commands.push(u.move.battleCommand);
    if(t.samples.length<3)t.samples.push({hp:u.hp,command:u.move?.battleCommand,threshold:u.battleWill?.threshold,retreat:u.retreat,stand:u.battleWill?.lastStand});
   }
   old.call(this,u,m,l);
 };
 function setup(mode){
   const w=S.restore(raw),A=S.reportCamp(w,a.id),B=S.reportCamp(w,b.id);
   w.tribes[A.tribe].seat=A.id;
   const soldier=S.personAt(w,loyal),plain=S.personAt(w,ordinary),captain=S.personAt(w,leader);
   captain.card={...captain.card,temper:['忠诚','勇敢']};captain.attrs=[12,8,10,10,5,10];captain.mood=20;
   soldier.card={...soldier.card,temper:['忠诚','坚忍']};soldier.mood=5;plain.card={...plain.card,temper:[]};plain.mood=5;
   if(mode==='field'||mode==='fieldordinary'){
     soldier.hp=90;plain.hp=90;if(mode==='fieldordinary')soldier.card.temper=[];
   }else{
     for(let i=0;i<sides[0].length;i++){const u=S.personAt(w,sides[0][i]);u.p=u.previous=S.index(25,48+2*i);}
     for(let i=0;i<sides[1].length;i++){const u=S.personAt(w,sides[1][i]);u.p=u.previous=S.index(27,48+2*i);}
     soldier.hp=20;plain.hp=20;A.capture=mode==='no-order'?0:12;A.captureBy=B.tribe; A.army.stage='defend';
   }
   if(mode==='no-leader'){captain.card.temper=[];captain.attrs[5]=4;}
   if(mode==='deserted'){captain.p=captain.previous=S.index(40,50);}
   if(mode==='old-withdraw'){W.orderRetreat(w,soldier,A);}
   if(mode==='peace'){w.relations={};}
   if(mode==='loyal1'||mode==='loyalFatal'){
     soldier.hp=1;soldier.p=soldier.previous=S.index(27,50);
     captain.p=captain.previous=S.index(25,49);
     plain.p=plain.previous=S.index(23,48);
     const killer=S.personAt(w,foe);killer.p=killer.previous=S.index(28,50);killer.attrs=[24,8,10,10,5,7];
     for(const id of sides[1].slice(1)){const x=S.personAt(w,id);x.p=x.previous=S.index(36,55+(id%4));}
     if(mode==='loyalFatal'){
       soldier.p=soldier.previous=S.index(26,50);killer.p=killer.previous=S.index(27,50);captain.p=captain.previous=S.index(23,49);
       w.warState={actors:{['p:'+loyal]:{x:26.5,y:50.5,stamina:0,actionCooldown:2}},arrows:[],shells:[]};
     }
   }
   return w;
 }
 function test(mode,n=3){
   const w=setup(mode);traces={};const A=S.reportCamp(w,a.id),soldier=S.personAt(w,loyal),plain=S.personAt(w,ordinary);
   const events=new Set();let firstCommand=null,loyalSlash=0,hitLoyal=0,first=null;
   for(let i=0;i<n;i++){
    w.tick++;for(const u of w.units){u.inCombat=false;u.marching=false}C.tick(w);const v=C.visual(w);
    if(i===0){firstCommand=A.army?.battleCommand??null;first={hp:soldier.hp,alive:soldier.alive,task:soldier.task?.type,readout:C.combatReadout(w,soldier),plainTask:plain.task?.type};}
    for(const e of v?.effects??[]){events.add(e.type);if(e.type==='slash'&&e.unit?.person?.id===loyal)loyalSlash++;if(e.type==='hit'&&e.unit?.person?.id===loyal)hitLoyal++;}
    if(!soldier.alive)break;
   }
   const tr=traces;traces=null;
   const out={firstCommand,first,trace:tr,loyal:{hp:soldier.hp,alive:soldier.alive,task:soldier.task?.type},plain:{hp:plain.hp,alive:plain.alive,task:plain.task?.type},events:[...events],loyalSlash,hitLoyal};
   validate(w,mode);return{w,out};
 }
 const modes=['capital','loyal1','loyalFatal','no-order','no-leader','deserted','field','fieldordinary','old-withdraw','peace'];
 const all=Object.fromEntries(modes.map(m=>[m,test(m,m==='capital'?2:['loyal1','loyalFatal'].includes(m)?10:2)])),R=Object.fromEntries(modes.map(m=>[m,all[m].out]));
 if(cap){
   ck(R.capital.firstCommand==='lastStand','actual last stand order '+JSON.stringify(R.capital));
   ck(R.capital.trace[loyal]?.stand>0&&R.capital.trace[loyal]?.retreat===0&&R.capital.trace[ordinary]?.retreat>0,'true loyal low HP stands vs ordinary retreat '+JSON.stringify(R.capital));
   ck(R.loyal1.trace[loyal]?.stand>0&&R.loyal1.trace[loyal]?.retreat===0,'1HP still fights '+JSON.stringify(R.loyal1));
   ck(R.loyalFatal.trace[loyal]?.stand>0&&R.loyalFatal.trace[loyal]?.retreat===0&&!R.loyalFatal.loyal.alive&&R.loyalFatal.events.includes('death'),'1HP no invulnerability '+JSON.stringify(R.loyalFatal));
   for(const m of ['no-order','no-leader','deserted'])ck(R[m].firstCommand!=='lastStand'&&R[m].trace[loyal]?.stand!==true&&R[m].trace[loyal]?.retreat>0,'no false last stand '+m+' '+JSON.stringify(R[m]));
   ck(R.field.trace[loyal]?.will>0&&R.field.trace[loyal]?.retreat===0&&R.field.trace[ordinary]?.retreat>0,'different personal will in field '+JSON.stringify(R.field));
   ck(R.fieldordinary.trace[loyal]?.retreat>0,'ordinary 30 percent retreats');
   ck(!(R['old-withdraw'].trace[loyal]?.stand>0),'no re-enlist actual withdrawing soldier');
   ck(R.peace.firstCommand===null&&!R.peace.events.includes('hit'),'peace no order or combat');
 }else ck(R.field.loyal.task==='withdraw','old fixed withdrawal reproduced');
 const panicCap=typeof proto.tryRegimentPanic==='function';
 const reports=[];let currentMode=null;
 if(panicCap){
  const original=proto.tryRegimentPanic;
  proto.tryRegimentPanic=function(u){
   const st=u.moraleShock;const before=st&&!st.tested&&u.battleWill&&!u.retreat;
   const result=original.call(this,u);
   if(before)reports.push({mode:currentMode,id:u.person.id,hp:u.hp,cause:st.cause,captain:st.captain,pressure:st.pressure,tested:st.tested,outcome:!!result});
   return result;
  };
 }
 function panicTest(mode){
  currentMode=mode;
  const w=setup('loyalFatal'),A=S.reportCamp(w,a.id),victim=S.personAt(w,loyal),wids=sides[0].slice(2),before=wids.map(id=>S.personAt(w,id).p);
  for(let i=0;i<wids.length;i++){
   const u=S.personAt(w,wids[i]);u.hp=u.maxHp=300;u.mood=mode==='calm'?5:-95;
   u.card={...u.card,temper:mode==='loyalWitness'?['忠诚','勇敢']:['谨慎']};
   u.p=u.previous=S.index(23,49+i*2);
  }
  if(mode==='noDeath'){victim.hp=300;}
  if(mode==='water'){for(let y=0;y<S.HEIGHT;y++)w.map.tiles[S.index(24,y)]=S.T.sea;w.map.revision++;}
  const events=new Set();let ended=null;
  for(let i=0;i<12;i++){
   w.tick++;for(const u of w.units){u.inCombat=false;u.marching=false}C.tick(w);
   for(const e of C.visual(w)?.effects??[])events.add(e.type);
   const escape=wids.find(id=>S.personAt(w,id).task?.reason==='regimentPanic');
   if(escape){ended=escape;break;}
   if(!victim.alive&&i>=6)break;
  }
  const unit=ended&&S.personAt(w,ended),moves=unit?{p:unit.p,target:unit.task.target,cursor:unit.task.cursor,len:unit.task.path.length,hp:unit.hp,reason:unit.task.reason,readout:C.combatReadout(w,unit)}:null;
  const log=w.history.filter(e=>e.type==='临阵脱逃'&&wids.includes(e.unit));
  let persisted=null;
  if(unit){
   const saved=validate(w,'panic in progress'),rw=S.restore(saved),ru=S.personAt(rw,unit.id);
   ck(root.ShanheObservation.personChronicle(rw,ru).some(e=>e.type==='临阵脱逃'),'actual biography history');
   const beforeP=ru.p,beforeCursor=ru.task.cursor;
   persisted={flag:K.militaryPanic(rw,ru),contest:root.__canContestCity(rw,ru),savedActor:!!rw.warState?.actors?.['p:'+ru.id],beforeP};
   S.advance(rw,3);Object.assign(persisted,{p:ru.p,cursor:ru.task?.cursor,stillPanic:K.militaryPanic(rw,ru),contestAfter:root.__canContestCity(rw,ru),actorAfter:!!rw.warState?.actors?.['p:'+ru.id],logs:rw.history.filter(e=>e.type==='临阵脱逃'&&e.unit===ru.id).length});
   ck(persisted.flag&&!persisted.contest&&!persisted.savedActor&&persisted.stillPanic&&!persisted.contestAfter&&!persisted.actorAfter&&persisted.logs===1&&
     (ru.p!==beforeP||ru.task?.cursor>beforeCursor),'actual fleeing movement/readback '+JSON.stringify(persisted));
   validate(rw,'panic continued');
  }
  validate(w,mode);
  return{w,result:{mode,victimDead:!victim.alive,ended,moves,logs:log.map(e=>({unit:e.unit,type:e.type,war:e.warRecordId,message:e.message})),persisted,events:[...events],before}};
 }
 const PAN=Object.fromEntries(['witness','loyalWitness','calm','noDeath','water'].map(m=>[m,panicTest(m)])),P=Object.fromEntries(Object.entries(PAN).map(([k,v])=>[k,v.result]));
 if(panicCap){
  ck(P.witness.victimDead&&P.witness.ended&&P.witness.moves.hp>150&&P.witness.logs.length>=1&&P.witness.logs.length<=2&&new Set(P.witness.logs.map(e=>e.unit)).size===P.witness.logs.length,'actual witnessed death causes healthy desertion '+JSON.stringify({P:P.witness,reports}));
  for(const k of ['loyalWitness','calm','noDeath','water'])ck(!P[k].ended&&!P[k].logs.length,'no false panic '+k+' '+JSON.stringify(P[k]));
 }else ck(!P.witness.ended,'old no actual panic');
 const showPanic=()=>{const result=PAN.witness;replaceWorld(result.w,0,false);view.setWorld(world);view.resize();const u=S.personAt(world,result.result.ended??ordinary);view.focus(u.p);view.camera.scale=24;view.clampCamera();openInspector('unit',u.id);view.render({now:performance.now(),speed:0,accumulator:0,selected,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 const show=()=>{replaceWorld(all.capital.w,0,false);view.setWorld(world);view.resize();view.focus(S.index(26,50));view.camera.scale=24;view.clampCamera();openInspector('unit',loyal);view.render({now:performance.now(),speed:0,accumulator:0,selected,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 show();window.__showBattle=show;window.__showPanic=showPanic;
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,catalogue,cap,sides,loyal,ordinary,leader,foe,results:R,panicCap,panic:P,reports,version:13,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['mid',path.join(base,'111-军令死战候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="command-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook);
 if(process.argv.includes('--replay')){const natural=fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8');const start="replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');}
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 h=h.replace('  root.ShanheKingdoms = {','  root.__canContestCity=canContestCity;\n  root.ShanheKingdoms = {');
 h=h.replace('  root.ShanheWorldConflict = {','  root.__WorldBattle=WorldBattle;\n  root.ShanheWorldConflict = {');
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

