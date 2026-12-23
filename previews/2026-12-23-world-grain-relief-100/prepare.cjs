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
 const natural=S.serialize(world);window.__naturalRaw=natural;ck(eq(natural,S.serialize(S.restore(natural))),'natural restore');
 const [a,b]=world.camps.filter(c=>c.formed);ck(a&&b&&a.tribe!==b.tribe,'two cities');
 for(let yy=35;yy<=65;yy++)for(let xx=35;xx<=80;xx++){const p=S.index(xx,yy);world.map.tiles[p]=S.T.grass;world.map.road[p]=world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.fire[p]=0;}
 world.map.revision++;world.laws.hunger=false;world.laws.armies=false;
 const K=root.ShanheKingdoms,api=root.ShanheWorldAbilities,O=root.ShanheObservation;
 const capability=typeof W.grainReliefStatus==='function',key='fixture:grain-relief',abilityId='world:test-grain-relief',catalogue=hash(JSON.stringify(S.cardCatalog()));
 const meta={id:abilityId,kind:'single',name:'粮道统筹（原型）',description:'在合法救荒候选中，城主优先安排真正缺粮的友好城镇。',icon:'grain-relief',target:'camp',clock:'world-ticks',cooldown:80};
 if(capability)api.register({...meta,implementation:'grain-relief'},[key]);else api.register(meta,[key]);
 ck(catalogue===hash(JSON.stringify(S.cardCatalog())),'unchanged cards');
 const city=a,near=b,leader=S.personAt(world,city.leader);
 const candidates=S.members(world,city).filter(u=>u.id!==leader.id&&S.ageOf(world,u)>=18);
 ck(candidates.length>=3,'actual residents');
 const [unsafe,safe,third]=candidates;
 function resetPerson(u,p){W.interrupt(world,u);u.p=u.previous=p;u.hp=u.maxHp;u.hungry=0;u.cargo=0;u.guard=null;u.trip=null;u.embarked=null;u.expeditionBoat=null;u.quarrel=null;u.attackTarget=null;u.inCombat=false;u.marching=false;u.militia=false;u.spouse=null;u.brainCooldowns={};u.carryMaterials=null;}
 city.p=S.index(40,50);city.storeAt=city.p;near.p=S.index(44,50);near.storeAt=near.p;
 near.tribe=city.tribe;world.tribes[city.tribe].level=2;
 city.buildings=[{p:city.p,type:'bonfire',tier:1,ruin:false}];near.buildings=[{p:near.p,type:'bonfire',tier:1,ruin:false}];
 city.project=null;near.project=null;city.low=false;near.low=false;city.store.food=120;city.store.wood=30;city.store.iron=10;near.store.food=100;near.store.wood=0;near.store.iron=10;
 city.nextRouteDay=0;near.nextRouteDay=S.dayOf(world)+60;city.army=null;near.army=null;world.expeditions=[];
 for(const u of S.members(world,city))resetPerson(u,city.p);
 for(const u of S.members(world,near))resetPerson(u,near.p);
 leader.card={...leader.card,key,name:'统筹测试城主',tier:3,skills:[],temper:[],abilities:[]};leader.legend='测试名将';
 const far=W.makeCamp(world,S.index(72,50),city.tribe);far.formed=true;far.store.food=1;far.store.wood=30;far.store.iron=10;far.low=true;far.nextRouteDay=S.dayOf(world)+60;
 for(let i=0;i<4;i++){const u=W.makeUnit(world,{...safe.card,key:'fixture:town-resident-'+i,name:'远城居民'+(i+1),tier:1,skills:[],temper:[],abilities:[]},far.p,null,far.id);if(i===0)far.leader=u.id;}
 world.laws.hunger=true;world.laws.armies=false;world.warState=null;
 const raw=S.serialize(S.restore(S.serialize(world)));ck(eq(raw,S.serialize(S.restore(raw))),'normalized actual fixture');
 let calls=0;
 const validate=(w,m)=>{const saved=S.serialize(w);ck(eq(saved,S.serialize(S.restore(saved))),'v13 '+m);ck(finite(JSON.parse(saved)),'finite '+m);return saved;};
 function setup(mode){
  const w=S.restore(raw),a=S.reportCamp(w,city.id),b=S.reportCamp(w,near.id),c=S.reportCamp(w,far.id),l=S.personAt(w,leader.id),u=S.personAt(w,unsafe.id),v=S.personAt(w,safe.id);
  if(mode==='ordinary')l.card={...l.card,key:'fixture:ordinary'};
  if(mode==='militia'){u.militia=true;a.army={soldiers:[u.id],captain:u.id,max:1,stage:'patrol',target:null,tactic:'standard'};}
  if(mode==='injury')u.hp=u.maxHp*.3;
  if(mode==='manual')u.attackTarget=v.id;
  if(mode==='fire')W.setTask(w,u,{type:'extinguish',target:u.p,path:[],cursor:0,progress:0,fire:S.index(41,50)});
  if(mode==='care')W.setTask(w,u,{type:'aidWounded',target:u.p,path:[],cursor:0,progress:0,patient:v.id});
  if(mode==='allInvalid')for(const x of S.members(w,a))if(x.id!==l.id)x.militia=true;
  if(mode==='sourceLow')a.low=true;
  if(mode==='notLow')c.low=false;
  if(mode==='noRoute'){for(let y=0;y<S.HEIGHT;y++){w.map.tiles[S.index(60,y)]=S.T.sea;w.map.road[S.index(60,y)]=0;}w.map.revision++;}
  if(mode==='war'){c.tribe=near.tribe===city.tribe?b.id:b.tribe; if(!w.tribes[c.tribe])w.tribes[c.tribe]={level:2,seat:c.id,name:'敌国',maxCities:1,colorIndex:1};else w.tribes[c.tribe].seat=c.id;K.startWar(w,a.tribe,c.tribe,c.p,true);}
  return {w,a,b,c,l,u,v};
 }
 function probe(mode,full=false){
  const x=setup(mode),{w,a,b,c,l,u,v}=x;
  const initial={sourceFood:a.store.food,sourceWood:a.store.wood,nearWood:b.store.wood,farFood:c.store.food};
  root.__SupplyProbe(w);calls++;
  const trip=w.expeditions.find(t=>t.source===a.id);
  const out={mode,initial,planned:trip?{id:trip.id,dest:trip.dest,cargo:{...trip.cargo},unitIds:[...trip.unitIds],phase:trip.phase,relief:trip.reliefSpec??null,steps:trip.steps}:null,unsafe:u.id,safe:v.id,afterPlan:{sourceFood:a.store.food,sourceWood:a.store.wood,nearWood:b.store.wood,farFood:c.store.food},cooldown:l.brainCooldowns?.[abilityId]??0};
  ck(JSON.stringify(initial)===JSON.stringify(out.afterPlan),'no cargo at planning');
  if(!trip){validate(w,mode);return {w,out};}
  const courier=S.personAt(w,trip.unitIds[0]);
  out.loadBefore=O.residentLoad(w,courier,a);
  if(mode==='loadInjury')courier.hp=courier.maxHp*.35;
  if(mode==='stockDrop')a.store.food=0;
  if(mode==='fireRoute'){for(let y=0;y<S.HEIGHT;y++){w.map.fire[S.index(60,y)]=1;}w.map.fireRevision=(w.map.fireRevision??0)+1;}
  if(mode==='loadingTransfer')W.moveMember(w,courier,b.id);
  const plannedSave=validate(w,mode+' planning');
  if(full||['loadInjury','stockDrop','loadingTransfer','cancelAfterLoad','fireRoute','waterAfterLoad'].includes(mode)){
   root.__TripsProbe(w);calls++;
   out.loaded=w.expeditions.includes(trip)?{phase:trip.phase,loaded:!!trip.loaded,returning:!!trip.returning,food:trip.food,cargo:{...trip.cargo}}:null;
   out.afterLoad={sourceFood:a.store.food,sourceWood:a.store.wood,nearWood:b.store.wood,farFood:c.store.food,cooldown:l.brainCooldowns?.[abilityId]??0};
   out.loadAfter=O.residentLoad(w,courier,a);out.routeSafe=courier.task?.reliefRoute===true&&courier.task.path.every(p=>S.isWalkable(w.map,p)&&!w.map.fire[p]);
   const loadedSave=validate(w,mode+' after load');
   if(['cancelAfterLoad','waterAfterLoad'].includes(mode)&&trip.loaded&&capability){
     for(let i=0;i<5;i++){w.tick++;W.taskTick(w,courier);root.__TripsProbe(w);calls++;}
     out.cancelAt=courier.p;ck(out.cancelAt!==a.p,'actual departed before interruption');
   }
   if(mode==='waterAfterLoad'&&trip.loaded){for(let y=0;y<S.HEIGHT;y++){w.map.tiles[S.index(60,y)]=S.T.sea;w.map.road[S.index(60,y)]=0;}w.map.revision++;}
   if(mode==='cancelAfterLoad'&&trip.loaded){c.tribe=b.id; if(!w.tribes[c.tribe])w.tribes[c.tribe]={level:2,seat:c.id,name:'敌国',maxCities:1,colorIndex:1};else w.tribes[c.tribe].seat=c.id;K.startWar(w,a.tribe,c.tribe,c.p,true);}
   if(full||mode==='cancelAfterLoad'||mode==='waterAfterLoad'){
     const positions=[];let delivered=null;let loaded=trip.loaded;
     for(let t=0;t<90&&w.expeditions.includes(trip);t++){
       w.tick++;
       for(const id of trip.unitIds){const member=S.personAt(w,id);if(member?.alive&&member.trip===trip.id)W.taskTick(w,member);}
       root.__TripsProbe(w);calls++;
       if(t%4===0)positions.push([t,courier.p,trip.returning,trip.loaded]);
       if(loaded&&!trip.loaded&&trip.returning&&!delivered)delivered={at:courier.p,farFood:c.store.food,nearWood:b.store.wood,reliefDelivered:trip.reliefDelivered??false,load:O.residentLoad(w,courier,a)};
     }
     out.positions=positions;out.delivered=delivered;out.returned=!w.expeditions.includes(trip);out.final={sourceFood:a.store.food,sourceWood:a.store.wood,nearWood:b.store.wood,farFood:c.store.food,at:courier.p};validate(w,mode+' return');
   }
   return {w,out,plannedSave,loadedSave};
  }
  return {w,out,plannedSave};
 }
 const modes=['ordinary','bound','militia','injury','manual','fire','care','allInvalid','sourceLow','notLow','noRoute','war','loadInjury','stockDrop','loadingTransfer','cancelAfterLoad','fireRoute','waterAfterLoad'];
 const fixed=typeof root.__CourierProbe==='function'?root.__CourierProbe(setup('militia').w,setup('militia').u,setup('militia').a)===false:false;
 const results=Object.fromEntries(modes.map(m=>[m,probe(m,m==='ordinary'||m==='bound')]));const R=Object.fromEntries(modes.map(m=>[m,results[m].out]));
 const courierFixed=!R.militia.planned?.unitIds.includes(R.militia.unsafe);
 if(courierFixed){
  for(const m of ['militia','injury','manual','fire','care'])ck(R[m].planned?.unitIds[0]===R[m].safe,'actual healthy selection '+m+' '+JSON.stringify(R[m]));
  ck(!R.allInvalid.planned,'no unsafe freight');ck(!R.loadInjury.loaded&&!R.loadingTransfer.loaded,'invalid reservation cancelled');ck(R.loadInjury.afterLoad.sourceFood===120&&R.loadingTransfer.afterLoad.sourceFood===120,'no loading loss');
 }
 ck(R.ordinary.planned.dest===near.id,'ordinary near wood '+JSON.stringify(R.ordinary));
 ck(R.ordinary.delivered?.nearWood===5&&R.ordinary.returned,'actual ordinary delivery '+JSON.stringify(R.ordinary));
 if(capability){
  ck(R.bound.planned.dest===far.id&&R.bound.planned.relief===abilityId,'actual urgent reroute '+JSON.stringify(R.bound));
  ck(R.bound.cooldown===0&&R.bound.afterLoad.cooldown>0&&R.bound.afterLoad.farFood===1&&R.bound.loadBefore===null&&R.bound.loadAfter?.text.includes('货队实装')&&R.bound.routeSafe,'true load phase');
  ck(R.bound.delivered?.farFood===1+R.bound.planned.cargo.amount&&R.bound.delivered.reliefDelivered&&R.bound.delivered.load===null&&R.bound.returned,'actual relief delivery');
  for(const m of ['sourceLow','notLow','noRoute','war'])ck(!R[m].planned?.relief,'no fake priority '+m);
  ck(R.stockDrop.afterLoad.cooldown===0&&!R.stockDrop.loaded?.loaded,'failed loading no cooldown');
  ck(R.fireRoute.afterLoad.cooldown===0&&!R.fireRoute.loaded?.loaded&&R.fireRoute.afterLoad.sourceFood===120,'unsafe route no charge');
  ck(R.waterAfterLoad.returned&&R.waterAfterLoad.final.farFood===1&&R.waterAfterLoad.final.sourceFood===120,'broken route actual refund');
  ck(R.cancelAfterLoad.returned&&R.cancelAfterLoad.final.farFood===1&&R.cancelAfterLoad.final.sourceFood===120,'actual cargo return '+JSON.stringify(R.cancelAfterLoad));
 }
 const show=w=>{replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(S.index(40,50));view.camera.scale=16;view.clampCamera();openInspector('unit',leader.id);view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 const plan=results.bound.plannedSave,loaded=results.bound.loadedSave;
 show(S.restore(plan));window.__showPlan=()=>show(S.restore(plan));window.__showLoaded=()=>show(S.restore(loaded));window.__selected=()=>({selected,camera:{x:view.camera.x,y:view.camera.y,scale:view.camera.scale},courier:R.bound.planned.unitIds[0],dest:R.bound.planned.dest});
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,catalogue,version:JSON.parse(raw).version,courierFixed,capability,calls,results:R,roundtrip:true,finite:true,ui:document.querySelector('[data-unit-detail="reserved:'+abilityId+'"]')?.textContent??null});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [n,file] of [['before','../98-medic-insight/山河列传.html'],['mid','../99-courier-eligibility/山河列传.html'],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="frontline-proof-'+n+'">');
 const worldExpose='  root.Shanhe = {';A.equal(h.split(worldExpose).length,2);h=h.replace(worldExpose,'  root.__SupplyProbe=supplyDay;root.__TripsProbe=updateTrips;\n'+worldExpose);
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook);
 if(process.argv.includes('--replay')){
   const natural=fs.readFileSync('natural-fixture.json','utf8');
   const start="replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";
   A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');
 }
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 const testExpose='  root.ShanheWorldConflict = {';A.equal(h.split(testExpose).length,2);h=h.replace(testExpose,'  root.__BattleProbe=WorldBattle;root.__SaveProbe=saveCombat;\n'+testExpose);
 fs.writeFileSync('building-'+n+'.html',h);
}
