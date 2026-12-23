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
 const modes=['ordinary','bound','loadInjury','loadingTransfer','cancelAfterLoad','waterAfterLoad'];
 const R=Object.fromEntries(modes.map(m=>[m,probe(m,m==='ordinary'||m==='bound').out]));
 ck(R.ordinary.delivered?.nearWood===5&&R.ordinary.returned,'ordinary delivery preserved');
 ck(R.bound.delivered?.farFood===12&&R.bound.returned,'relief delivery preserved');
 ck(!R.loadInjury.loaded&&!R.loadingTransfer.loaded,'reservation cancelled');
 ck(R.cancelAfterLoad.final.sourceFood===120&&R.waterAfterLoad.final.sourceFood===120,'return unchanged');
 function convoy(mode){
   let {w,a,b,c,u,v}=setup('ordinary');let t;
   const group=mode==='transferAll'||mode==='exitAll'||mode==='unloaded'||mode==='legacy'? [u]:[u,v];
   const kind=mode==='exchange'?'exchange':'supply';
   root.__StartProbe(w,a,c,group,{kind,cargo:{key:'food',amount:30},...(kind==='exchange'?{payment:{key:'wood',amount:5}}:{})},32);
   t=w.expeditions.find(t=>t.source===a.id);ck(t,'real appointment');
   const planned=validate(w,mode+' planned');const old=a.store.food;
   root.__TripsProbe(w);ck(t.loaded,'real loaded '+mode);
   const initial={id:t.id,food:a.store.food,cargo:30,provisions:t.food,dest:c.store.food,expected:old-30-t.food};
   ck(initial.food===initial.expected,'actual debit');
   for(let i=0;i<5;i++){w.tick++;for(const m of group)W.taskTick(w,m);root.__TripsProbe(w)}
   ck(u.p!==a.p,'actual movement');
   const away=u.p;
   let token=null,sourceAfterCancel=null;
   if(mode==='transferAll'||mode==='transferOne'){
      W.moveMember(w,u,b.id);W.setTask(w,u,{type:'rest',target:u.p,path:[],cursor:0,progress:0});
      if(mode==='transferAll'){u.p=u.previous=c.p;u.task.target=c.p;}
   }else if(mode==='exitAll'){
     // Explicitly leave the old trip, then accept a real new trip.
     u.trip=null;W.moveMember(w,u,b.id);W.setTask(w,u,{type:'rest',target:u.p,path:[],cursor:0,progress:0});
     root.__StartProbe(w,b,c,[u],{kind:'supply',cargo:{key:'food',amount:5}},28);
     token=u.trip;u.p=u.previous=c.p;W.order(w,u,'travel',b.p,{mission:'supply',returning:false});
   }else if(mode==='deathOne'){W.killUnit(w,u,'逝世','合成验收');}
   else if(mode==='unloaded'){t.loaded=false;t.provisioned=false;t.food=0;}
   else if(mode==='legacy'){delete u.task.mission;}
   root.__TripsProbe(w);
   const post={exists:w.expeditions.includes(t),ids:[...t.unitIds],task:u.task?.type??null,memberTrip:u.trip,token,source:a.store.food,dest:c.store.food,returning:t.returning,
      loadU:O.residentLoad(w,u,S.reportCamp(w,u.camp)),loadV:O.residentLoad(w,v,a)};
   const transit=validate(w,mode+' mid-transit');
   if(mode==='transferOne'||mode==='deathOne'||mode==='legacy'||mode==='exchange'||mode==='unloaded'){
      // Execute from a real serialized mid-route world, including remaining crew.
      const id=t.id,aid=a.id,bid=b.id,cid=c.id,uid=u.id,vid=v.id;
      w=S.restore(transit);a=S.reportCamp(w,aid);b=S.reportCamp(w,bid);c=S.reportCamp(w,cid);u=S.personAt(w,uid);v=S.personAt(w,vid);t=w.expeditions.find(x=>x.id===id);
      ck(t,'restored actual trip');
      for(let i=0;i<110&&w.expeditions.includes(t);i++){
        w.tick++;for(const id of t.unitIds){const m=S.personAt(w,id);if(m?.alive&&m.trip===t.id)W.taskTick(w,m);}
        root.__TripsProbe(w);
      }
   }
   const final={exists:w.expeditions.includes(t),source:a.store.food,dest:c.store.food,wood:a.store.wood,otherWood:c.store.wood,
     uTask:u.task?.type??null,uTrip:u.trip,vTrip:v.trip,at:v.p,uAt:u.p};
   validate(w,mode+' final');
   return {initial,away,post,final,planned,transit,ids:{source:a.id,dest:c.id,u:u.id,v:v.id}};
 }
 const orphan=setup('ordinary');root.__StartProbe(orphan.w,orphan.a,orphan.c,[orphan.u],{kind:'supply',cargo:{key:'food',amount:5}},32);orphan.w.expeditions=[];W.taskTick(orphan.w,orphan.u);const orphanClear=orphan.u.trip==null;validate(orphan.w,'orphan');
 const modes2=['transferAll','transferOne','exitAll','deathOne','unloaded','legacy','exchange'];
 const out=Object.fromEntries(modes2.map(m=>[m,convoy(m)]));
 const fixed=modeMarker!=='before';
 const x=out;
 if(fixed){
   ck(orphanClear,'orphan travel reference released');
   ck(!x.transferAll.post.exists&&x.transferAll.post.dest===1&&x.transferAll.post.source===x.transferAll.initial.food&&x.transferAll.post.task==='rest'&&x.transferAll.post.memberTrip===null,'all lost no credit or task override');
   ck(x.transferOne.post.ids.length===1&&x.transferOne.post.ids[0]===x.transferOne.ids.v&&x.transferOne.post.loadV?.text.includes('30'),'surviving carrier');
   for(const m of ['transferOne','deathOne','legacy','exchange'])ck(!x[m].final.exists&&x[m].final.dest===31&&x[m].final.source===90,'actual resumed delivery and physical return '+m+' '+JSON.stringify(x[m].final));
   ck(x.exitAll.post.memberTrip===x.exitAll.post.token&&x.exitAll.post.task==='travel'&&x.exitAll.post.dest===1,'new trip untouched '+JSON.stringify(x.exitAll.post));
   ck(x.unloaded.final.dest===1&&!x.unloaded.final.exists,'no unladen phantom delivery');
   ck(x.exchange.final.wood===35&&x.exchange.final.otherWood===25,'actual return exchange payment');
 }else{
   ck(!orphanClear,'baseline orphan travel reference retained');
   ck(x.transferAll.post.dest===31&&x.transferAll.post.returning,'baseline ghost deposit reproduced');
   ck(x.transferOne.post.ids.length===2,'baseline retains transferred member '+JSON.stringify(x.transferOne.post));
 }
 const show=(save,id,kind='camp')=>{replaceWorld(S.restore(save),0,false);view.setWorld(world);view.resize();view.focus(S.index(40,50));view.camera.scale=16;view.clampCamera();openInspector(kind,id);view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]})};
 const fixture=x.transferOne;
 show(fixture.planned,fixture.ids.source);
 window.__showPlan=()=>show(fixture.planned,fixture.ids.source);
 window.__showLoaded=()=>show(fixture.transit,fixture.ids.source);
 window.__selected=()=>({selected,camera:{x:view.camera.x,y:view.camera.y,scale:view.camera.scale},courier:fixture.ids.v,dest:fixture.ids.dest});
 const strip=Object.fromEntries(Object.entries(x).map(([k,v])=>[k,{...v,planned:undefined,transit:undefined}]));
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,catalogue,version:JSON.parse(raw).version,results:R,convoys:strip,orphanClear,roundtrip:true,finite:true,ui:document.querySelector('[data-freight-panel]')?.textContent??null});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [n,file] of [['before','../100-grain-relief/山河列传.html'],['mid','../101-freight-custody/山河列传.html'],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="frontline-proof-'+n+'">');
 const worldExpose='  root.Shanhe = {';A.equal(h.split(worldExpose).length,2);h=h.replace(worldExpose,'  root.__SupplyProbe=supplyDay;root.__TripsProbe=updateTrips;root.__StartProbe=startRouteTrip;\n'+worldExpose);
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook).replace('modeMarker',JSON.stringify(n));
 if(process.argv.includes('--replay')){
   const natural=fs.readFileSync('natural-fixture.json','utf8');
   const start="replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";
   A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');
 }
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 const testExpose='  root.ShanheWorldConflict = {';A.equal(h.split(testExpose).length,2);h=h.replace(testExpose,'  root.__BattleProbe=WorldBattle;root.__SaveProbe=saveCombat;\n'+testExpose);
 fs.writeFileSync('building-'+n+'.html',h);
}
