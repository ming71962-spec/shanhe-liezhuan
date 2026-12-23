const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,B=root.ShanheSandbox;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const validate=(w,m)=>{w.thrownItems=w.thrownItems.filter(item=>w.tick-item.at<S.throwLife);const raw=S.serialize(w),rest=S.serialize(S.restore(raw));ck(eq(raw,rest),'v13 '+m);ck(finite(JSON.parse(raw)),'finite '+m);return raw};
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=validate(world,'natural');window.__naturalRaw=natural;
 const [a,b]=world.camps.filter(c=>c.formed);ck(a&&b,'two cities');
 for(let yy=32;yy<=68;yy++)for(let xx=24;xx<=75;xx++){const p=S.index(xx,yy);world.map.tiles[p]=S.T.grass;world.map.road[p]=world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.fire[p]=0;}
 world.map.revision++;world.laws.hunger=true;world.laws.armies=false;world.laws.diplomacy=false;world.warState=null;world.recruits=[];world.raids=[];world.relations={};world.plots={};world.fruits=[];world.expeditions=[];world.ruins=[];
 a.p=S.index(40,50);b.p=S.index(67,60);a.storeAt=S.index(42,50);a.formed=true;a.low=false;a.capture=0;a.stableDays=5;world.tribes[a.tribe].level=2;
 const site=S.index(47,50),field=S.index(44,50),mill=S.index(41,46);
 const plan=[['bonfire',40,50,1],['hall',40,43,2],['windmill',41,46,2],['granary',42,50,1],['house',35,50,3],['house',35,55,3],['house',40,56,3],['well',41,55,1],['granary',47,50,1,'relief-granary'],['field',44,50,1],['field',44,51,1]];
 a.buildings=plan.map(([type,x,y,tier,design])=>({type,p:S.index(x,y),tier,ruin:false,...(S.structures[type].hp?{hp:S.structures[type].hp}:{}),...(design?{design,designPatron:a.leader,reliefWheat:0}:{}),...(type==='field'?{crop:16,mill}:{} )}));
 a.project=null;a.store.food=120;a.store.wood=60;a.store.stone=20;a.store.iron=10;
 const adult=S.members(world,a).filter(u=>u.id!==a.leader&&S.ageOf(world,u)>=18),worker=adult[0];ck(worker,'actual adult farmer');
 for(const u of S.members(world,a)){W.interrupt(world,u);u.p=u.previous=a.p;u.hp=u.maxHp;u.hungry=0;u.cargo=0;u.guard=null;u.trip=null;u.embarked=null;u.expeditionBoat=null;u.quarrel=null;u.attackTarget=null;u.inCombat=false;u.marching=false;u.militia=false;u.spouse=null;u.carryMaterials=null;u.insideBuilding=null;u.brainCooldowns={};u.outsideTicks=0;}
 const raw=validate(S.restore(S.serialize(world)),'fixture'),catalogue=hash(JSON.stringify(S.cardCatalog())),cap=typeof W.granaryFlows==='function',aid=a.id,fid=worker.id;
 const events=w=>cap?W.granaryFlows(w).map(({building,...e})=>e):[];
 function harvest(save,options={}){
   const x=S.restore(save),c=S.reportCamp(x,aid),r=S.personAt(x,fid),b=c.buildings.find(z=>z.p===field),gr0=W.reliefGranary(x,c)?.reserve??0;
   if(options.fire)x.map.fire[site]=1;
   if(options.low){c.low=true;c.store.food=1;}
   if(options.broken)B.removeBuilding(x,c,c.buildings.find(z=>z.p===site));
   if(options.full)W.reliefGranary(x,c).building.reliefWheat=32;
   if(options.barrier){for(let yy=0;yy<S.HEIGHT;yy++)x.map.tiles[S.index(46,yy)]=S.T.sea;x.map.revision++;}
   W.interrupt(x,r);r.p=r.previous=field;r.cargo=0;r.cargoKind=0;r.foodKind=null;r.hp=r.maxHp;r.hungry=0;r.militia=false;r.job='farmer';b.crop=16;
   ck(W.order(x,r,'gather',field,{kind:S.RESOURCE.food,field:true}),'actual harvest order');let steps=0;
   while(r.task?.type==='gather'&&steps++<20){x.tick++;W.taskTick(x,r);}
   ck(r.task?.type==='haul'&&r.cargo>0,'real harvested '+JSON.stringify(r.task));
   const amount=r.cargo,target=r.task.target,pre=c.store.food,storedBefore=W.reliefGranary(x,c)?.reserve??0;
   ck(events(x).length===0,'no event while cargo in transit');
   const travelling=validate(x,'in transit'),y=S.restore(travelling),cc=S.reportCamp(y,aid),rr=S.personAt(y,fid);let walk=0;
   while(rr.cargo>0&&walk++<48){y.tick++;W.taskTick(y,rr);}
   ck(rr.cargo===0,'actual delivery '+JSON.stringify(rr.task));
   const stored=W.reliefGranary(y,cc)?.reserve??0,publicGain=cc.store.food-pre;
   ck(Math.abs(publicGain+stored-storedBefore-amount)<1e-7,'conservation '+JSON.stringify({publicGain,stored,storedBefore,amount}));
   const ev=events(y),serial=validate(y,'after delivery');
   if(cap){ck(events(S.restore(serial)).length===0,'no replay on restore');ck(eq(serial,S.serialize(y)),'reading flow no mutate save');}
   return {w:y,save:serial,amount,target,publicGain,stored,storedBefore,steps,walk,events:ev};
 }
 function feed(save,mode='normal'){
   const x=S.restore(save),c=S.reportCamp(x,aid);if(mode!=='abundant')c.store.food=0;
   if(mode==='fire')x.map.fire[site]=1;
   if(mode==='destroyed')B.removeBuilding(x,c,c.buildings.find(z=>z.p===site));
   if(mode==='lawoff')x.laws.hunger=false;
   const pre=W.reliefGranary(x,c)?.reserve??0,people=S.members(x,c);
   W.feedCamp(x,c,people);
   const post=W.reliefGranary(x,c)?.reserve??0,ev=events(x),used=c.last.usual+c.last.extra;
   return {w:x,pre,post,events:ev,food:c.store.food,used,save:validate(x,'feed '+mode)};
 }
 const deposit=harvest(raw),checks={};
 for(const m of ['fire','low','broken','full','barrier'])checks[m]=harvest(raw,{[m]:true});
 const release=feed(deposit.save),others={};
 for(const m of ['abundant','fire','destroyed','lawoff'])others[m]=feed(deposit.save,m);
 ck(deposit.target===site&&deposit.stored>0&&release.pre>release.post,'actual reserve path');
 if(cap){
   ck(deposit.events.length===1&&deposit.events[0].kind==='deposit'&&deposit.events[0].p===site&&Math.abs(deposit.events[0].amount-deposit.stored)<1e-8,'one genuine deposit '+JSON.stringify(deposit.events));
   ck(release.events.length===1&&release.events[0].kind==='release'&&Math.abs(release.events[0].amount-(release.pre-release.post))<1e-8,'one genuine release '+JSON.stringify(release.events));
   for(const m of Object.keys(checks))ck(checks[m].events.length===0,'no fake deposit '+m);
   for(const m of Object.keys(others))ck(others[m].events.length===0,'no fake release '+m);
 }
 let visual=null;
 function renderFrame(now,speed=0){
   view.render({now,speed,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 }
 function show(x,now=2000,kind=null){
   replaceWorld(x,0,false);view.setWorld(world);view.resize();view.focus(site);view.camera.scale=30;view.clampCamera();if(kind)openInspector(kind,site);renderFrame(now,0);
 }
 if(cap){
   const texts=[],old=CanvasRenderingContext2D.prototype.fillText;
   CanvasRenderingContext2D.prototype.fillText=function(t,...args){if(String(t).includes('义仓入储')||String(t).includes('义仓开仓'))texts.push(t);return old.call(this,t,...args)};
   try{
     show(deposit.w,2000);const initial=window.__flowPaint?.at(-1);ck(initial?.p===site&&initial.kind==='deposit'&&texts.some(t=>String(t).includes('义仓入储 +')),'real door and plus label '+JSON.stringify({initial,texts}));
     texts.length=0;renderFrame(2500,0);const paused=window.__flowPaint?.at(-1);ck(paused?.phase===initial.phase&&texts.length>0,'pause freezes the actual phase');
     for(let i=1;i<=6;i++)renderFrame(2500+i*100,20);
     const fast=window.__flowPaint?.at(-1);ck(fast?.phase>paused.phase&&fast.phase<1,'20x real elapsed phase');
     for(let i=7;i<=16;i++)renderFrame(2500+i*100,20);
     const count=window.__flowPaint.length;texts.length=0;renderFrame(4250,0);ck(window.__flowPaint.length===count&&!texts.length,'effect expires without replay');
     show(release.w,5000);ck(window.__flowPaint.at(-1)?.kind==='release'&&texts.some(t=>String(t).includes('义仓开仓 −')),'real release label');
     const same=release.w,c=S.reportCamp(same,aid),building=W.reliefGranary(same,c).building;
     same.map.fire[site]=1;texts.length=0;const beforeFire=window.__flowPaint.length;renderFrame(5100,0);
     ck(window.__flowPaint.length===beforeFire&&!texts.length,'burning warehouse suppresses stale effect');
     same.map.fire[site]=0;const restored=S.restore(release.save);show(restored,6000);
     ck(!events(restored).length,'restore contains no transient event');
     visual={initial,paused,fast,expired:true,fireSuppressed:true,releaseLabel:true};
   }finally{CanvasRenderingContext2D.prototype.fillText=old}
 }
 const uiCap=Array.isArray(O.structureDetails(deposit.w,O.structureAt(deposit.w,site)).reliefFlows);let ui=null;
 if(uiCap){
   const details=x=>O.structureDetails(x,O.structureAt(x,site));
   const dep=details(deposit.w),rel=details(release.w),idle=details(S.restore(deposit.save));
   ck(dep.relief.reserve===deposit.stored&&dep.reliefFlows.length===1&&dep.reliefFlows[0].kind==='deposit'&&dep.reliefFlows[0].actor?.id===fid,'real deposit readout');
   ck(rel.relief.reserve===release.post&&rel.reliefFlows.length===1&&rel.reliefFlows[0].kind==='release'&&rel.reliefFlows[0].actor===null,'real release no fake actor');
   ck(idle.relief.reserve===deposit.stored&&idle.reliefFlows.length===0,'restore retains stock not historical presentation');
   const combined=harvest(raw),cw=combined.w,cc=S.reportCamp(cw,aid);cc.store.food=0;W.feedCamp(cw,cc,S.members(cw,cc));
   const cf=details(cw).reliefFlows;ck(cf.map(x=>x.kind).join(',')==='release,deposit'&&cf[0].before===cf[1].after&&cf[0].after===0,'actual chronological two transfers '+JSON.stringify(cf.map(x=>[x.kind,x.before,x.after])));
   const stripFlow=d=>({stock:d.relief.reserve,flows:d.reliefFlows.map(x=>({kind:x.kind,amount:x.amount,before:x.before,after:x.after,actor:x.actor?.id??null}))});
   ui={deposit:stripFlow(dep),release:stripFlow(rel),idle:stripFlow(idle),combined:stripFlow(details(cw))};
   validate(cw,'combined real flows');
 }
 show(deposit.w,7000);
 window.__showBattle=()=>show(deposit.w,7000);window.__showInspector=()=>show(release.w,7000);window.__showRelease=()=>show(release.w,7000);
 window.__showIdle=()=>show(S.restore(deposit.save),7000);
 window.__selected=()=>selected;
 window.__grainClick=(ordinary=false)=>{
   const p=ordinary?S.index(42,50):site,rect=canvas.getBoundingClientRect(),cam=view.camera;
   for(const dy of [-.65,-.35,0,.3,.5])for(const dx of [0,-.25,.25]){
      const x=rect.width/2+(S.xOf(p)+.5+dx-cam.x)*cam.scale,y=rect.height/2+(S.yOf(p)+.5+dy-cam.y)*cam.scale;
      if(!view.pick(x,y)&&view.pickStructure(x,y,null,null,null)===p)return {x:x+rect.left,y:y+rect.top,p};
   }
   return null;
 };
 const strip=o=>Object.fromEntries(Object.entries(o).filter(([k])=>!['w','save'].includes(k)));
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,catalogue,cap,deposit:strip(deposit),release:strip(release),checks:Object.fromEntries(Object.entries(checks).map(([k,v])=>[k,strip(v)])),others:Object.fromEntries(Object.entries(others).map(([k,v])=>[k,strip(v)])),visual,uiCap,ui,version:13,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'125-义仓真实流转动效候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="granary-flow-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook);
 if(process.argv.includes('--replay')){const natural=fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8');const start="replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');}
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 if(h.includes("const flow=operation?.type==='granary-flow'?operation:null;"))h=h.replace("const flow=operation?.type==='granary-flow'?operation:null;","const flow=operation?.type==='granary-flow'?operation:null;if(flow){(window.__flowPaint??=[]).push({p,kind:flow.kind,phase:flow.phase,amount:flow.amount});}");
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

