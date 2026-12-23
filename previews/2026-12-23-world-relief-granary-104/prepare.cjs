const fs=require('fs'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='building-proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,B=root.ShanheSandbox,api=root.ShanheWorldAbilities;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const validate=(w,m)=>{w.thrownItems=w.thrownItems.filter(item=>w.tick-item.at<S.throwLife);const raw=S.serialize(w),rest=S.serialize(S.restore(raw));if(!eq(raw,rest)){const dif=[];function walk(a,b,p){if(dif.length>=10)return;if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)]))walk(a[k],b[k],p+'.'+k);}else if(a!==b)dif.push([p,a,b]);}walk(JSON.parse(raw),JSON.parse(rest),'');throw Error('v13 '+m+' '+JSON.stringify(dif));}ck(finite(JSON.parse(raw)),'finite '+m);return raw;};
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=validate(world,'natural');window.__naturalRaw=natural;
 const [a,b]=world.camps.filter(c=>c.formed);ck(a&&b,'two cities');
 for(let yy=32;yy<=68;yy++)for(let xx=24;xx<=75;xx++){const p=S.index(xx,yy);world.map.tiles[p]=S.T.grass;world.map.road[p]=world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.fire[p]=0;}
 world.map.revision++;world.laws.hunger=true;world.laws.armies=false;world.warState=null;
 a.p=S.index(40,50);b.p=S.index(67,60);a.storeAt=S.index(47,50);a.formed=true;a.low=false;a.capture=0;a.stableDays=5;world.tribes[a.tribe].level=2;world.expeditions=[];world.ruins=[];
 const leader=S.personAt(world,a.leader),key='fixture:relief-granary',id='world:test-granary',catalogue=hash(JSON.stringify(S.cardCatalog()));
 const cap=typeof W.reliefGranary==='function';const meta={id,kind:'building',name:'义仓营造（原型）',description:'合法营造并运行独立储粮义仓。',icon:'relief-granary',target:'structure',blueprint:'granary'};
 ck(api.list().length===0,'default registry empty');
 if(cap){let rejected=false;try{api.register({...meta,id:'world:test-invalid-granary',implementation:'relief-granary',blueprint:'house'},[key]);}catch(e){rejected=true;}ck(rejected,'wrong blueprint rejected');}
 api.register({...meta,...(cap?{implementation:'relief-granary'}:{})},[key]);
 leader.card={...leader.card,key,name:'义仓设计者',tier:3,skills:[],temper:[],abilities:[]};leader.legend='名将';
 const locals=S.members(world,a);
 for(let i=locals.length;i<9;i++)W.makeUnit(world,{...leader.card,key:'fixture:resident-'+i,tier:1,name:'乡民'+i},a.p,null,a.id);
 function reset(u){W.interrupt(world,u);u.p=u.previous=a.p;u.hp=u.maxHp;u.hungry=0;u.cargo=0;u.guard=null;u.trip=null;u.embarked=null;u.expeditionBoat=null;u.quarrel=null;u.attackTarget=null;u.inCombat=false;u.marching=false;u.militia=false;u.spouse=null;u.carryMaterials=null;u.insideBuilding=null;u.brainCooldowns={};u.outsideTicks=0;}
 for(const u of S.members(world,a))reset(u);
 const actual=S.members(world,a).filter(u=>u.id!==leader.id&&S.ageOf(world,u)>=18);ck(actual.length>=2,'adult workers');const builder=actual[0],farmer=actual[1];
 const buildings=[['bonfire',40,50,1],['hall',40,43,2],['windmill',31,45,2],['granary',47,50,1],
 ['house',35,50,3],['house',35,55,3],['house',40,56,3],['house',47,56,3],['well',41,46,1],
 ['watchtower',50,44,2],['barracks',53,50,1],['palisade',53,55,1],['mine',43,60,1],['workshop',48,60,1]];
 a.buildings=buildings.map(([type,x,y,tier])=>({type,p:S.index(x,y),tier,ruin:false,...(S.structures[type].hp?{hp:S.structures[type].hp}:{})}));
 for(let i=0;i<16;i++)a.buildings.push({type:'field',p:S.index(27+i%4,48+Math.floor(i/4)),tier:1,crop:16,mill:S.index(31,45),ruin:false});
 a.project=null;a.store.food=120;a.store.wood=60;a.store.stone=20;a.store.iron=10;a.storeAt=S.index(47,50);
 const raw=validate(S.restore(S.serialize(world)),'fixture');
 const site=S.index(47,50),field=S.index(30,48),mill=S.index(31,45),aid=a.id,bid=b.id,lid=leader.id,uid=builder.id,fid=farmer.id;
 function setup(mode='bound'){
  const w=S.restore(raw),camp=S.reportCamp(w,aid),l=S.personAt(w,lid),u=S.personAt(w,uid),f=S.personAt(w,fid),people=S.members(w,camp),need=root.__Need(w,people);
  if(mode==='unbound')l.card={...l.card,key:'fixture:ordinary'};
  if(mode==='low'){camp.low=true;camp.store.food=1;}
  if(mode==='noWood')camp.store.wood=11;
  if(mode==='noStone')camp.store.stone=3;
  if(mode==='crisis')camp.capture=12;
  if(mode==='noHousing')camp.buildings=camp.buildings.filter(b=>b.type!=='house');
  if(mode==='wounded')l.hp=l.maxHp*.2;
  if(mode==='isolated'){for(let y=0;y<S.HEIGHT;y++)w.map.tiles[S.index(44,y)]=S.T.sea;w.map.revision++;}
  return {w,camp,l,u,f,people,need};
 }
 const checks={};
 for(const mode of ['unbound','low','noWood','noStone','crisis','noHousing','wounded','isolated']){
   const {w,camp,people,need}=setup(mode);W.updateProject(w,camp,people,need);
   checks[mode]={type:camp.project?.type??null,design:camp.project?.design??null};
   ck(!checks[mode].design,'bad special plan '+mode);
 }
 let {w,camp,l,u,f,people,need}=setup();
 W.updateProject(w,camp,people,need);
 const plan=camp.project;let build=null,planned=null,inTransit=null,finished=null,cancelBuild=null;
 const old={wood:camp.store.wood,stone:camp.store.stone,food:camp.store.food};
 if(cap){
   ck(plan?.design==='relief-granary'&&plan.p===site&&plan.designPatron===l.id,'actual eligible plan '+JSON.stringify({plan,need,n:people.length,bed:S.beds(w,camp),patron:W.reliefGranaryPatron(w,camp)?.id,checks}));
   ck(W.recipe(plan).cost===12&&W.recipe(plan).stone===4&&W.recipe(plan).work===26&&!W.reliefGranary(w,camp),'real recipe, no reserve before building');
   planned=validate(w,'planned');
   ck(W.order(w,u,'pickup',camp.p),'pickup order');plan.worker=u.id;
   W.taskTick(w,u);
   ck(plan.materials&&u.task?.type==='build'&&u.task.carryMaterials&&camp.store.wood===old.wood-12&&camp.store.stone===old.stone-4&&!W.projectMaterialsOnSite(w,camp),'real pickup material transport '+JSON.stringify({plan,task:u.task,store:camp.store}));
   inTransit=validate(w,'construction in transit');
   const cancelled=S.restore(inTransit),cancelCamp=S.reportCamp(cancelled,aid);
   B.removeBuilding(cancelled,cancelCamp,cancelCamp.buildings.find(b=>b.p===site));
   cancelBuild={wood:cancelCamp.store.wood,stone:cancelCamp.store.stone,project:cancelCamp.project,reserve:W.reliefGranary(cancelled,cancelCamp)};
   ck(cancelBuild.wood===old.wood&&cancelBuild.stone===old.stone&&!cancelBuild.project&&!cancelBuild.reserve,'actual failed upgrade releases undelivered materials');
   validate(cancelled,'cancelled in-transit upgrade');
   w=S.restore(inTransit);camp=S.reportCamp(w,aid);l=S.personAt(w,lid);u=S.personAt(w,uid);f=S.personAt(w,fid);
   let ct=0;
   while(camp.project&&ct++<85){w.tick++;W.taskTick(w,u);}
   const granary=W.reliefGranary(w,camp);
   ck(granary&&granary.reserve===0&&granary.capacity===32&&granary.building.p===site&&granary.patron.id===lid&&!camp.project,'actual completed '+JSON.stringify({ct,project:camp.project,granary,task:u.task}));
   build={ct,wood:camp.store.wood,stone:camp.store.stone,site,patron:granary.patron.id};
   finished=validate(w,'constructed');
 }else{
   ck(!plan?.design,'old baseline has no special');
   finished=validate(w,'ordinary');
 }
 function harvest(save,options={}){
   const x=S.restore(save),c=S.reportCamp(x,aid),r=S.personAt(x,fid),b=c.buildings.find(z=>z.p===field),initial=c.store.food,gr0=cap?W.reliefGranary(x,c)?.reserve??0:0;
   if(options.fire)x.map.fire[site]=1;
   if(options.barrier){for(let yy=0;yy<S.HEIGHT;yy++)for(let xx=39;xx<=44;xx++)x.map.fire[S.index(xx,yy)]=1;x.map.fireRevision=(x.map.fireRevision??0)+1;}
   if(options.low){c.low=true;c.store.food=1;}
   if(options.broken)B.removeBuilding(x,c,c.buildings.find(z=>z.p===site));
   W.interrupt(x,r);r.p=r.previous=field;r.cargo=0;r.cargoKind=0;r.foodKind=null;r.hp=r.maxHp;r.hungry=0;r.militia=false;r.job='farmer';b.crop=16;
   ck(W.order(x,r,'gather',field,{kind:S.RESOURCE.food,field:true}),'actual harvest order');let steps=0;
   while(r.task?.type==='gather'&&steps++<20){x.tick++;W.taskTick(x,r);}
   ck(r.task?.type==='haul'&&r.cargo>0,'actual harvested '+JSON.stringify(r.task));
   const amount=r.cargo,target=r.task.target,beforeDeposit=c.store.food,storedBefore=cap?W.reliefGranary(x,c)?.reserve??0:0;
   ck(storedBefore===(options.broken?0:gr0),'no reserve until actual deposit');
   const travelling=validate(x,'harvest in transit');
   const y=S.restore(travelling),cc=S.reportCamp(y,aid),rr=S.personAt(y,fid);let walk=0;
   while(rr.cargo>0&&walk++<80){y.tick++;W.taskTick(y,rr);}
   ck(rr.cargo===0,'actual delivery '+JSON.stringify(rr.task));
   const stored=cap?W.reliefGranary(y,cc)?.reserve??0:0,publicGain=cc.store.food-beforeDeposit;
   ck(Math.abs(publicGain+stored-storedBefore-amount)<1e-7,'conservation '+JSON.stringify({publicGain,stored,storedBefore,amount}));
   return {save:validate(y,'actual deposit'),amount,target,publicGain,stored,storedBefore,walk,at:rr.p,initial};
 }
 const first=harvest(finished),later=harvest(first.save),third=harvest(later.save);
 if(cap){
   ck(first.target===site&&first.stored>0&&first.publicGain<first.amount,'actually routed wheat to reserve');
   ck(later.stored>first.stored&&third.stored>later.stored,'actual incremental deposits');
   const low=harvest(first.save,{low:true}),fire=harvest(first.save,{fire:true}),broken=harvest(first.save,{broken:true});
   ck(low.target===mill&&low.stored===first.stored&&Math.abs(low.publicGain-low.amount)<1e-7,'low food bypass reserve');
   ck(fire.target===mill&&fire.stored===first.stored&&Math.abs(fire.publicGain-fire.amount)<1e-7,'fire bypass');
   ck(broken.stored===0&&broken.target===mill&&Math.abs(broken.publicGain-broken.amount)<1e-7,'destroyed no reserve effect');
 }else ck(first.target===mill&&first.stored===0&&Math.abs(first.amount-first.publicGain)<1e-7,'ordinary real harvest');
 let fed=null, blocked=null, lost=null, barrier=null, full=null, fullNext=null, normalFeed=null, patronGone=null;
 function famine(save,kind){
  const x=S.restore(save),c=S.reportCamp(x,aid);c.store.food=0;const residents=S.members(x,c);
  if(kind==='fire')x.map.fire[site]=1;
  if(kind==='destroy')B.removeBuilding(x,c,c.buildings.find(z=>z.p===site));
  const pre=cap?W.reliefGranary(x,c)?.reserve??0:0;
  W.feedCamp(x,c,residents);
  const post=cap?W.reliefGranary(x,c)?.reserve??0:0,used=c.last.usual+c.last.extra;
  ck(Math.abs(pre-post-c.store.food-used)<1e-7,'real consumption '+JSON.stringify({pre,post,food:c.store.food,used}));
  return {pre,post,food:c.store.food,used,hungry:residents.filter(u=>u.hungry>0).length,save:validate(x,'famine '+kind)};
 }
 if(cap){
   barrier=harvest(first.save,{barrier:true});ck(barrier.target===mill&&barrier.stored===first.stored,'unreachable special warehouse falls back to actual mill');
   const close=S.restore(first.save),closeCamp=S.reportCamp(close,aid);W.reliefGranary(close,closeCamp).building.reliefWheat=31.5;
   full=harvest(S.serialize(close));fullNext=harvest(full.save);
   ck(full.stored===32&&Math.abs(full.publicGain-(full.amount-.5))<1e-7&&fullNext.stored===32&&fullNext.target===mill,'bounded true reserve and full bypass');
   const abundant=S.restore(third.save),ac=S.reportCamp(abundant,aid);W.feedCamp(abundant,ac,S.members(abundant,ac));normalFeed=W.reliefGranary(abundant,ac).reserve;
   ck(normalFeed===third.stored,'no release while public sufficient');
   const afterPatron=S.restore(third.save),pc=S.reportCamp(afterPatron,aid);W.moveMember(afterPatron,S.personAt(afterPatron,lid),bid);
   patronGone=W.reliefGranary(afterPatron,pc).reserve;ck(patronGone===third.stored,'physical design persists after patron moves');
   fed=famine(third.save,'normal');blocked=famine(third.save,'fire');lost=famine(third.save,'destroy');
   ck(fed.used>0&&fed.post<fed.pre&&blocked.used===0&&blocked.pre===blocked.post&&lost.used===0&&lost.pre===0,'real release and counterplay');
 }
 const show=(save,kind,p)=>{replaceWorld(S.restore(save),0,false);view.setWorld(world);view.resize();view.focus(site);view.camera.scale=16;view.clampCamera();if(kind)openInspector(kind,p);view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 show(third.save,'building',site);window.__showPlan=()=>show(planned??finished,'building',site);window.__showSite=()=>show(third.save,'building',site);window.__showPatron=()=>show(third.save,'unit',lid);window.__showMap=()=>show(third.save,null);
 window.__selection=()=>({selected,camera:{x:view.camera.x,y:view.camera.y,scale:view.camera.scale},site,patron:lid});
 const strip=o=>o?{...o,save:undefined}:null;
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,catalogue,version:JSON.parse(raw).version,cap,checks,build,cancelBuild,first:strip(first),later:strip(later),third:strip(third),fed:strip(fed),blocked:strip(blocked),lost:strip(lost),barrier:strip(barrier),full:strip(full),fullNext:strip(fullNext),normalFeed,patronGone,roundtrip:true,finite:true,ui:document.querySelector('#inspector-content')?.textContent??null});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [n,file] of [['before','../102-freight-inspector/山河列传.html'],['mid','../103-relief-granary/山河列传.html'],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="granary-proof-'+n+'">');
 const worldExpose='  root.Shanhe = {';A.equal(h.split(worldExpose).length,2);h=h.replace(worldExpose,'  root.__Need=rationNeed;\n'+worldExpose);
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook);
 if(process.argv.includes('--replay')){
   const natural=fs.readFileSync('natural-fixture.json','utf8');
   const start="replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";
   A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');
 }
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 fs.writeFileSync('building-'+n+'.html',h);
}
