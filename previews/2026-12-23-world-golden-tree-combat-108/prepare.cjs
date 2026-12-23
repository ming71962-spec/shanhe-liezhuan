const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,B=root.ShanheSandbox,C=root.ShanheWorldConflict,K=root.ShanheKingdoms;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const validate=(w,m)=>{w.thrownItems=w.thrownItems.filter(item=>w.tick-item.at<S.throwLife);const raw=S.serialize(w),rest=S.serialize(S.restore(raw));ck(eq(raw,rest),'v13 '+m);ck(finite(JSON.parse(raw)),'finite '+m);return raw};
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=validate(world,'natural');window.__naturalRaw=natural;
 const [a,b]=world.camps.filter(c=>c.formed);ck(a&&b&&a.tribe!==b.tribe,'actual distinct kingdoms');
 for(let yy=35;yy<=65;yy++)for(let xx=35;xx<=65;xx++){const p=S.index(xx,yy);world.map.tiles[p]=S.T.grass;world.map.road[p]=world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.fire[p]=0;}
 world.map.revision++;world.laws.hunger=false;world.laws.armies=false;world.laws.diplomacy=true;world.warState=null;world.recruits=[];world.raids=[];world.relations={};world.plots={};world.fruits=[];
 a.p=S.index(40,40);b.p=S.index(60,60);a.buildings=[{p:a.p,type:'bonfire',tier:1,ruin:false}];b.buildings=[{p:b.p,type:'bonfire',tier:1,ruin:false}];a.project=null;b.project=null;
 const [u,civ]=S.members(world,a).filter(x=>S.ageOf(world,x)>=18),[v,extra]=S.members(world,b).filter(x=>S.ageOf(world,x)>=18);ck(u&&v&&civ&&extra,'adults');
 const p=S.index(50,50),zone=[];for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++)if(dx*dx+dy*dy<=36)zone.push(S.index(50+dx,50+dy));
 world.tree={p,zone,round:1,open:true,owner:null,since:null,nextAt:0,sides:{[a.tribe]:'t'+a.tribe,[b.tribe]:'t'+b.tribe},present:{},contribution:{}};
 for(const person of world.units){W.interrupt(world,person);person.p=person.previous=person.camp===a.id?a.p:b.p;person.guard=null;person.trip=null;person.embarked=null;person.expeditionBoat=null;person.quarrel=null;person.attackTarget=null;person.inCombat=false;person.marching=false;person.militia=false;}
 function guard(person,at){W.interrupt(world,person);person.p=person.previous=at;person.hp=person.maxHp=200;person.hungry=0;person.attrs=[10,8,10,8,8,8];person.card={...person.card,skills:[],temper:[],abilities:[]};person.legend=null;person.guard={food:30,returning:false,round:1,target:p,returnFood:5};W.order(world,person,'guard',p);}
 guard(u,S.index(49,53));guard(v,S.index(51,53));
 const ids={u:u.id,v:v.id,civ:civ.id,extra:extra.id,a:a.id,b:b.id,p},oldSide='t'+a.tribe,newSide='t'+b.tribe;
 const raw=validate(S.restore(S.serialize(world)),'fixture'),cap=typeof W.treeContestants==='function',catalogue=hash(JSON.stringify(S.cardCatalog()));
 function setup(mode){const w=S.restore(raw),u=S.personAt(w,ids.u),v=S.personAt(w,ids.v),civ=S.personAt(w,ids.civ),extra=S.personAt(w,ids.extra);
  if(mode==='one'){v.p=v.previous=S.index(60,50);}
  if(mode==='same')w.tree.sides[b.tribe]=oldSide;
  if(mode==='water'){u.p=u.previous=S.index(47,53);v.p=v.previous=S.index(49,53);for(let y=0;y<S.HEIGHT;y++)w.map.tiles[S.index(48,y)]=S.T.sea;w.map.revision++;}
  if(mode==='return')v.guard.returning=true;
  if(mode==='old-round')v.guard.round=0;
  if(mode==='civilian'){v.p=v.previous=S.index(60,50);civ.p=civ.previous=S.index(50,53);extra.p=extra.previous=S.index(51,53);}
  if(mode==='swimmer'){v.p=v.previous=S.index(48,53);w.map.tiles[v.p]=S.T.shallow;w.map.revision++;}
  if(mode==='law-off')w.laws.diplomacy=false;
  return {w,u,v,civ,extra};
 }
 function test(mode){
  const f=setup(mode),{w,u,v}=f;root.__TreeTick(w,false);const first=S.treeReport(w),hp=[u.hp,v.hp];
  let names=[],realView=null,firstHit=null;
  for(let i=0;i<12;i++){w.tick++;for(const person of w.units){person.inCombat=false;person.marching=false;}C.tick(w);if(w.laws.diplomacy)root.__TreeTick(w,false);
   const view=C.visual(w);for(const e of view?.effects??[])if(!names.includes(e.type))names.push(e.type);
   if(view?.effects.some(e=>e.type==='hit')&&!firstHit)firstHit={tick:w.tick,event:view.effects.find(e=>e.type==='hit').damage};
   if(view?.units.some(x=>x.move?.treeFight))realView=view;if(cap&&mode==='both'&&names.includes('slash')&&names.includes('hit')&&w.tree.contested&&w.tree.fighting>0)break;
  }
  const report=S.treeReport(w),out={mode,first,report,hpBefore:hp,hpAfter:[u.hp,v.hp],events:names,firstHit,actors:C.visual(w)?.units?.filter(x=>x.move?.treeFight&&x.hp).length??0,war:Object.values(w.relations).some(K.war),guard:[u.guard?.returning,v.guard?.returning]};
  validate(w,mode);return {w,out,realView};
 }
 const modes=['both','one','same','water','return','old-round','civilian','swimmer','law-off'],res=Object.fromEntries(modes.map(m=>[m,test(m)])),R=Object.fromEntries(modes.map(m=>[m,res[m].out]));
 if(cap){
  ck(R.both.events.includes('slash')&&R.both.events.includes('hit')&&R.both.hpAfter.some((hp,i)=>hp<R.both.hpBefore[i])&&!R.both.war&&R.both.report.contested&&R.both.report.fighting>0,'real local combat '+JSON.stringify(R.both));
  for(const m of ['one','same','water','return','old-round','civilian','swimmer','law-off'])ck(!R[m].events.includes('hit')&&!R[m].war,'no fake combat '+m+' '+JSON.stringify(R[m]));
  ck(R.one.report.presence.length===1&&R.one.report.traveling?.length===1&&R.one.report.occupied>0,'alone actual control and traveling');
  ck(R.civilian.report.presence.length===1&&R.civilian.report.presence[0].count===1,'civilians not occupiers');
  ck(R.return.report.presence.length===1&&R['old-round'].report.presence.length===1&&R.swimmer.report.presence.length===1,'invalid guards do not count');
 }else ck(!R.both.events.includes('hit')&&R.both.hpAfter.every((hp,i)=>hp===R.both.hpBefore[i]),'old no real battle reproduced');
 // Reproduce existing progress bug from a legal near-completion save state.
 const contested=setup('both');contested.w.tick=50*S.DAY;contested.w.tree.owner=oldSide;contested.w.tree.since=1;
 if(cap)contested.w.tree.claimTicks=50*S.DAY-1;
 root.__TreeTick(contested.w,false);const progress1=S.treeReport(contested.w);contested.w.tick++;root.__TreeTick(contested.w,false);
 const progress2=S.treeReport(contested.w),awardDuring=contested.w.fruits.length;
 if(cap){ck(awardDuring===0&&progress1.occupied===progress2.occupied&&contested.w.tree.open,'contest freezes 99+%');contested.v.guard.returning=true;contested.w.tick++;root.__TreeTick(contested.w,false);ck(contested.w.fruits.length===1&&!contested.w.tree.open,'actual sole guard completes claim');}
 else ck(awardDuring===1,'old awards while contested');
 const dispatch=setup('both');dispatch.u.guard=null;dispatch.v.guard=null;W.interrupt(dispatch.w,dispatch.u);W.interrupt(dispatch.w,dispatch.v);for(const c of dispatch.w.camps){dispatch.w.tribes[c.tribe].level=4;c.store.food=300;}root.__TreeTick(dispatch.w,true);const dispatched=dispatch.w.units.filter(u=>u.guard&&!u.guard.returning).map(u=>({guard:u.guard.target,task:u.task?.target,distance:S.distance(u.task?.target,p)}));if(cap)ck(dispatched.length>=2&&dispatched.every(u=>u.guard===p&&u.distance>=3&&u.distance<=5),'actual perimeter dispatch '+JSON.stringify(dispatched));
 let actualWound=null,staticCleared=null,actualWhole=null;
 if(cap){
  const wounded=setup('both');wounded.u.hp=112;
  for(let i=0;i<6&&!wounded.u.guard?.returning;i++){wounded.w.tick++;C.tick(wounded.w);}
  actualWound={hp:wounded.u.hp,returning:!!wounded.u.guard?.returning,task:wounded.u.task?.type};
  ck(actualWound.hp<110&&actualWound.returning&&actualWound.task==='guard','real hit crosses 55% and returns '+JSON.stringify(actualWound));
  const saved=S.restore(validate(res.both.w,'real ongoing fight'));
  for(const id of [ids.u,ids.v])S.personAt(saved,id).guard.returning=true;
  const treeActors=C.restoredActors(saved).filter(x=>x.person.id===ids.u||x.person.id===ids.v);
  staticCleared=treeActors.length===0;ck(staticCleared,'stale battle snapshot not displayed');
  const full=setup('both');S.advance(full.w,6);
  actualWhole={u:full.u.hp,v:full.v.hp,presence:S.treeReport(full.w).presence,events:C.visual(full.w)?.effects?.map(e=>e.type)??[],war:Object.values(full.w.relations).some(K.war)};
  ck((actualWhole.u<200||actualWhole.v<200)&&!actualWhole.war,'full world tick actual combat '+JSON.stringify(actualWhole));
 }
 const retreat=setup('both');retreat.u.hp=retreat.u.maxHp*.54;retreat.w.tick++;root.__TreeTick(retreat.w,true);
 const retreatStatus={returning:!!retreat.u.guard?.returning,task:retreat.u.task?.type,occupants:S.treeReport(retreat.w).presence};
 if(cap)ck(retreatStatus.returning&&retreatStatus.task==='guard','wounded guard ferry return retained');
 const show=(w,kind='tree')=>{replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(p);view.camera.scale=24;view.clampCamera();if(kind)openInspector(kind,kind==='tree'?p:ids.u);view.render({now:performance.now(),speed:0,accumulator:0,selected,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 show(res.both.w);window.__showBoth=()=>show(res.both.w);window.__showOne=()=>show(res.one.w);window.__showFightMap=()=>show(res.both.w,null);
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,catalogue,cap,results:R,progress1,progress2,awardDuring,retreatStatus,dispatched,actualWound,staticCleared,actualWhole,version:13,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'106-灵卫动效候选','山河列传.html')],['mid',path.join(base,'107-黄金树实战候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="gold-tree-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook);
 if(process.argv.includes('--replay')){const natural=fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8');const start="replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');}
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 h=h.replace('  root.Shanhe = {','  root.__TreeTick=treeTick;\n  root.Shanhe = {');
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}
