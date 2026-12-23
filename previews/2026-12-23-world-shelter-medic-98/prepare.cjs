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
 const [doctor,patient,backup]=S.members(world,a).filter(u=>S.ageOf(world,u)>=18&&u.id!==a.leader);
 ck(doctor&&patient&&backup,'real non-ruler fixture persons');
 const api=root.ShanheWorldAbilities,capability=typeof W.shelterCareStatus==='function',key='fixture:shelter-medic',abilityId='world:test-shelter-medic',catalogue=hash(JSON.stringify(S.cardCatalog()));
 const meta={id:abilityId,kind:'single',name:'战后救护（原型）',description:'实际步行至伤兵庇护所门前，以真实口粮提供有限额外恢复。',icon:'shelter-medic',trigger:'shelter-care',target:'allies',clock:'world-ticks',cooldown:24,radius:8};
 if(capability)api.register({...meta,implementation:'shelter-medic'},[key]);else api.register(meta,[key]);
 ck(catalogue===hash(JSON.stringify(S.cardCatalog()))&&api.resolve({key}).length===1,'read only catalogue');
 let invalidRejected=false;try{api.register({...meta,id:'world:test-invalid-medic',radius:9,implementation:'shelter-medic'},['fixture:invalid']);}catch(e){invalidRejected=true;}ck(invalidRejected,'strict whitelist');
 world.map.revision++;world.laws.hunger=true;world.laws.armies=false;
 function person(u,p){W.interrupt(world,u);u.p=u.previous=p;u.hp=u.maxHp;u.hungry=0;u.cargo=0;u.guard=null;u.trip=null;u.embarked=null;u.expeditionBoat=null;u.inCombat=false;u.marching=false;u.attackTarget=null;u.quarrel=null;u.brainCooldowns={};u.militia=false;u.attrs=[5,5,6,8,5,5];}
 person(doctor,S.index(48,50));person(patient,S.index(54,50));person(backup,S.index(48,51));
 doctor.card={...doctor.card,key,name:'救护测试医师',tier:3,skills:[],temper:[],abilities:[]};doctor.legend='测试名将';
 backup.card={...backup.card,key,name:'第二测试医师',tier:3,skills:[],temper:[],abilities:[]};backup.legend='测试名将';
 patient.militia=true;patient.hp=patient.maxHp*.25;patient.home=S.index(53,50);
 a.p=S.index(50,50);a.storeAt=a.p;a.low=false;a.store.food=100;a.store.wood=40;a.project=null;a.buildings=[
  {p:a.p,type:'bonfire',tier:1,ruin:false},{p:S.index(53,50),type:'house',tier:1,ruin:false},{p:S.index(50,53),type:'house',tier:1,ruin:false}];
 a.army={soldiers:[patient.id],captain:patient.id,max:1,stage:'patrol',target:null,tactic:'standard'};
 ck(W.orderRetreat(world,patient,a,patient.home),'actual withdrawal order');
 for(let i=0;i<4&&!W.shelteringFromBattle(world,patient,a);i++){world.tick++;W.taskTick(world,patient);}
 ck(W.shelteringFromBattle(world,patient,a)&&patient.task.type==='withdraw','actually entered shelter');
 const raw=S.serialize(S.restore(S.serialize(world)));ck(eq(raw,S.serialize(S.restore(raw))),'normalized actual fixture v13');
 let ticks=0;
 function setup(mode){
  const w=S.restore(raw),d=S.personAt(w,doctor.id),p=S.personAt(w,patient.id),other=S.personAt(w,backup.id),camp=S.reportCamp(w,a.id);
  ck(W.shelteringFromBattle(w,p,camp),'real patient shelter');
  if(mode==='unbound')d.card={...d.card,key:'fixture:ordinary'};
  if(mode==='shortage')camp.store.food=0;
  if(mode==='hungry')d.hungry=1;
  if(mode==='hurt')d.hp=d.maxHp*.5;
  if(mode==='crisis')camp.capture=5;
  if(mode==='otherCamp'){W.interrupt(w,p);W.moveMember(w,p,b.id);}
  if(mode==='blocked'){for(let y=0;y<S.HEIGHT;y++){w.map.tiles[S.index(50,y)]=S.T.sea;w.map.road[S.index(50,y)]=0;}w.map.revision++;}
  if(mode==='ownGuard')d.guard={target:d.p,food:5};
  if(mode==='manual')d.attackTarget=other.id;
  if(mode==='combat')d.inCombat=true;
  if(mode==='cap'){d.p=d.previous=S.index(52,50);p.hp=p.maxHp*.65-3;}
  return {w,d,p,other,camp};
 }
 const validate=(w,name)=>{const saved=S.serialize(w);ck(eq(saved,S.serialize(S.restore(saved))),'v13 '+name);ck(finite(JSON.parse(saved)),'finite '+name);return saved;};
 function probe(mode){
  const x=setup(mode),{w,d,p,other,camp}=x,trace=[];const startHp=p.hp,startFood=camp.store.food;let transit=null,completed=null,effect=null;
  for(let i=0;i<10;i++){
   w.tick++;
   // Patient's real natural recovery and medic's autonomous decision. Only
   // advance the doctor's real care job; unrelated work isn't part of proof.
   if(mode!=='cap'&&mode!=='otherCamp'&&mode!=='dead'&&mode!=='leave')W.taskTick(w,p);
   const hp=p.hp,food=camp.store.food;
   if(i===0||d.task?.type==='aidWounded'){
      if(mode==='manual'||mode==='combat'){if(i!==0)continue;} // direct task fixture still must reject
      W.taskTick(w,d);ticks++;
   }
   const status=W.shelterCareStatus?.(w,d);
   const row={i,tick:w.tick,at:d.p,task:d.task?.type??null,target:d.task?.target??null,phase:status?.stage??null,progress:d.task?.progress??null,hp:p.hp,food:camp.store.food,extra:p.hp-hp,cost:food-camp.store.food};
   trace.push(row);
   if(!transit&&status?.stage==='在途')transit=validate(w,'en route');
   if(status?.event&&!effect){effect={...status.event,actualHp:row.extra,actualFood:row.cost,doctorAt:d.p,patientAt:p.p,patientType:p.task?.type,inside:p.insideBuilding};completed=w;}
   if(i===0&&d.task?.type==='aidWounded'){
     if(mode==='fire')w.map.fire[p.p]=1;
     if(mode==='doorFire')w.map.fire[d.task.target]=1;
     if(mode==='leave'){W.interrupt(w,p);}
     if(mode==='dead'){W.interrupt(w,p);p.alive=false;p.hp=0;}
     if(mode==='midShortage')camp.store.food=0;
     if(mode==='midCombat')d.inCombat=true;
   }
   if(effect&&mode==='cap')break;
  }
  const rawAfter=validate(w,mode),cooldown=d.brainCooldowns?.[abilityId]??0,received=p.brainCooldowns?.shelterCareReceived??0;
  let cooldownReject=null,patientReject=null;
  if(effect){
    const restored=S.restore(rawAfter),rd=S.personAt(restored,d.id);ck(!W.shelterCareStatus(restored,rd).event,'no fake restored heal');
    W.interrupt(w,d);W.taskTick(w,d);cooldownReject=d.task?.type!=='aidWounded';
    W.interrupt(w,other);W.taskTick(w,other);patientReject=other.task?.type!=='aidWounded';
    ck(cooldownReject&&patientReject,'dual cooldown '+JSON.stringify({cooldownReject,patientReject}));
  }
  return {w,transit,effect,out:{mode,startHp,startFood,endHp:p.hp,endFood:camp.store.food,trace,effect,cooldown,received,cooldownReject,patientReject}};
 }
 const modes=['normal','unbound','shortage','hungry','hurt','crisis','otherCamp','blocked','ownGuard','manual','combat','fire','leave','dead','midShortage','midCombat','cap','doorFire'];
 const results=Object.fromEntries(modes.map(m=>[m,probe(m)])),R=Object.fromEntries(modes.map(m=>[m,results[m].out]));
 if(capability){
   ck(R.normal.effect&&R.normal.effect.actualHp>4.79&&Math.abs(R.normal.effect.actualFood-.6)<1e-8,'actual rescue '+JSON.stringify(R.normal));
   ck(R.normal.effect.patientType==='withdraw'&&R.normal.effect.inside===R.normal.effect.patientAt,'patient stays sheltered');
   ck(R.normal.trace.some(t=>t.phase==='在途')&&R.normal.trace.some(t=>t.phase==='到场照护中'),'real trip and time');
   for(const m of modes.filter(m=>!['normal','cap','doorFire'].includes(m)))ck(!R[m].effect&&!R[m].cooldown,'false treatment '+m+' '+JSON.stringify(R[m]));
   ck(R.doorFire.effect&&R.doorFire.trace[0].target!==R.doorFire.effect.p,'actual safe alternate door');
   ck(R.cap.effect&&Math.abs(R.cap.effect.actualHp-3)<1e-8&&Math.abs(R.cap.effect.actualFood-.375)<1e-8,'capped actual cost '+JSON.stringify(R.cap));
   const transit=S.restore(results.normal.transit),td=S.personAt(transit,doctor.id),tp=S.personAt(transit,patient.id);
   ck(W.shelterCareStatus(transit,td).stage==='在途','restore real underway');
   let resumed=null;for(let i=0;i<8&&!resumed;i++){transit.tick++;W.taskTick(transit,tp);W.taskTick(transit,td);resumed=W.shelterCareStatus(transit,td).event;}
   ck(resumed,'restored real trip completes');validate(transit,'resumed');
 }
 // Fresh controlled render: keep ability execution event alive, then show
 // a separate actual underway save to inspect the real task.
 const show=(w)=>{replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(S.index(52,50));view.camera.scale=16;view.clampCamera();openInspector('unit',doctor.id);view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 const render=setup('normal');let event=null,transit=null;
 for(let i=0;i<10&&!event;i++){render.w.tick++;W.taskTick(render.w,render.p);if(i===0||render.d.task?.type==='aidWounded')W.taskTick(render.w,render.d);const state=W.shelterCareStatus?.(render.w,render.d);event=state?.event;if(!transit&&state?.stage==='在途')transit=S.serialize(render.w);}
 show(render.w);window.__showCare=()=>show(render.w);window.__showTransit=()=>show(S.restore(transit));window.__selected=()=>({selected,camera:{x:view.camera.x,y:view.camera.y,scale:view.camera.scale},patient:patient.id});
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,catalogue,version:JSON.parse(raw).version,capability,ticks,results:R,roundtrip:true,finite:true,ui:document.querySelector('[data-unit-detail="reserved:'+abilityId+'"]')?.textContent??null});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [n,file] of [['before','../96-post-inspector/山河列传.html'],['mid','../97-shelter-medic/山河列传.html'],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="frontline-proof-'+n+'">');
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
