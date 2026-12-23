const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,C=root.ShanheWorldConflict;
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
 world.map.revision++;world.laws.hunger=false;world.laws.armies=false;world.laws.diplomacy=true;world.laws.angryVillagers=false;world.warState=null;world.recruits=[];world.raids=[];world.relations={};world.plots={};world.fruits=[];world.zoneCamps.fill(0);world.tree={p:S.index(70,50),zone:[S.index(70,50)],round:1,open:false,owner:null,since:null,nextAt:world.tick+S.DAY*20,sides:{},present:{},contribution:{}};
 a.p=S.index(35,50);b.p=S.index(50,50);a.buildings=[{p:a.p,type:'bonfire',tier:1,ruin:false}];b.buildings=[{p:b.p,type:'bonfire',tier:1,ruin:false}];a.project=null;b.project=null;a.army=null;b.army=null;
 for(const person of world.units){W.interrupt(world,person);person.p=person.previous=person.camp===a.id?a.p:b.p;person.guard=null;person.trip=null;person.embarked=null;person.expeditionBoat=null;person.quarrel=null;person.attackTarget=null;person.inCombat=false;person.marching=false;person.militia=false;person.insideBuilding=null;}
 const [u,v]=[a,b].map(c=>S.members(world,c).find(x=>x.id!==c.leader&&S.ageOf(world,x)>=18));ck(u&&v,'actual guards');
 for(const c of [a,b]){c.store.food=300;world.tribes[c.tribe].level=5;world.tribes[c.tribe].alliance=9;}
 for(const x of [u,v]){x.hp=x.maxHp=300;x.hungry=0;x.attrs=[14,10,11,10,5,8];x.card={...x.card,skills:[],temper:[],abilities:[]};x.legend=null;x.level=1;x.titles=[];}
 const p=b.p,day=S.dayOf(world);
 world.fruits=[{round:92,winner:'a9',members:[a.tribe,b.tribe],keeper:b.tribe,recipient:null,p,carrier:null,warehouse:b.id,contribution:{},voteDay:day+5,used:null,disputed:true,disputeSince:day-13,raid:{claimant:a.tribe,starts:day,ends:day+12},raidAttempted:true}];
 const raw=validate(S.restore(S.serialize(world)),'fixture'),catalogue=hash(JSON.stringify(S.cardCatalog())),cap=typeof W.fruitRaidGuards==='function',ids=[u.id,v.id];
 function setup(mode){
   const w=S.restore(raw),f=w.fruits[0],A=S.reportCamp(w,a.id),B=S.reportCamp(w,b.id),U=S.personAt(w,ids[0]),V=S.personAt(w,ids[1]);
   const pos=(x,xx,yy)=>{x.p=x.previous=S.index(xx,yy);ck(W.order(w,x,'guard',x.p),'real guard route');x.guard={conflict:'fruit:92',target:p,food:40,returnFood:1,returning:false};};
   pos(U,49,50);pos(V,51,50);
   if(mode==='far')pos(U,43,50);
   if(mode==='water'){pos(U,48,50);for(let y=0;y<S.HEIGHT;y++)w.map.tiles[S.index(49,y)]=S.T.sea;w.map.revision++;}
   if(mode==='detour'){pos(U,48,50);for(let y=43;y<=57;y++)w.map.tiles[S.index(49,y)]=S.T.sea;w.map.revision++;V.guard=null;W.interrupt(w,V);ck(root.ShanheSandbox.landConnected(w,U.p,p),'same land component around distant shore');}
   if(mode==='returning'){V.guard.returning=true;W.order(w,V,'guard',B.p);}
   if(mode==='low'){V.hp=120;}
   if(mode==='unrelated'){V.guard.conflict='fruit:93';}
   if(mode==='peace'){w.laws.diplomacy=false;}
   if(mode==='expired'){f.raid.ends=S.dayOf(w);}
   if(mode==='awarded'){f.recipient=b.tribe;}
   if(mode==='prestart'){f.raid.starts=S.dayOf(w)+2;}
   if(mode==='noGuard'){V.guard=null;W.interrupt(w,V);}
   return {w,f,U,V,A,B};
 }
 function run(mode,n=8){
   const {w,f,U,V,A,B}=setup(mode);
   const before=[U.hp,V.hp],sites=cap?W.fruitRaidGuards(w,f).map(x=>[x.unit.id,x.atSite]):[];
   if(mode!=='peace'&&mode!=='awarded'&&mode!=='prestart')root.__fruitDispute(w,f,false);
   const afterDecision=[U.hp,V.hp],initial=f.recipient;
   let actors=[],events=new Set(),hits=[],maxActor=0;const outsider=S.personAt(w,A.leader),outsiderHP=outsider.hp;
   for(let i=0;i<n;i++){
     w.tick++;for(const x of w.units){x.inCombat=false;x.marching=false;}C.tick(w);
     const vis=C.visual(w);actors=vis?.units?.filter(x=>x.hp>0).map(x=>x.person.id)??[];maxActor=Math.max(maxActor,actors.length);
     for(const e of vis?.effects??[]){events.add(e.type);if(e.type==='hit')hits.push(e.type);}
   }
   const oldRecipient=f.recipient,restored=S.restore(validate(w,mode));
   const restoredActors=C.restoredActors(restored).map(x=>x.person.id);
   const out={before,afterDecision,initial,after:[U.hp,V.hp],recipient:f.recipient,keeper:f.keeper,warehouse:f.warehouse,raid:!!f.raid,guards:[U.guard?.returning,V.guard?.returning],sites,actors,maxActor,events:[...events],hits:hits.length,outsiderHP:[outsiderHP,outsider.hp],restoredActors,relations:Object.keys(w.relations),p:f.p};
   return {w,out};
 }
 const modes=['fight','far','water','detour','returning','low','unrelated','peace','expired','awarded','prestart','noGuard'];
 const runs=Object.fromEntries(modes.map(m=>[m,run(m,m==='fight'?10:2)])),R=Object.fromEntries(modes.map(m=>[m,runs[m].out]));
 if(cap){
   ck(R.fight.afterDecision.every((x,i)=>x===R.fight.before[i]),'no hidden damage '+JSON.stringify(R.fight));
   ck(R.fight.hits>0&&R.fight.after.some(x=>x<300)&&R.fight.maxActor===2&&R.fight.recipient===null,'actual fight '+JSON.stringify(R.fight));
   ck(R.fight.outsiderHP[0]===R.fight.outsiderHP[1]&&R.fight.relations.length===0,'local only');
   for(const m of ['far','water','returning','low','unrelated','peace','expired','awarded','prestart','noGuard'])ck(R[m].maxActor===0&&R[m].hits===0,'no phantom battle '+m+' '+JSON.stringify(R[m]));
   ck(R.far.recipient===null&&R.water.recipient===null&&R.expired.recipient===null&&R.prestart.recipient===null,'no phantom captures');
   for(const m of ['returning','low','unrelated','noGuard'])ck(R[m].recipient===a.tribe&&R[m].keeper===a.tribe&&R[m].warehouse===null,'real sole presence capture '+m+' '+JSON.stringify(R[m]));
   ck(R.fight.restoredActors.length===2,'paused restore actual actors '+JSON.stringify(R.fight.restoredActors));
 }else ck(R.fight.afterDecision.some(x=>x<300)&&R.fight.maxActor===0&&R.fight.hits===0,'old invisible skirmish '+JSON.stringify(R.fight));
 let follow=null;
 if(cap){
   const {w,f,U,V}=setup('fight');V.hp=170;
   root.__fruitDispute(w,f,false);
   const history=[];let retreated=false;
   for(let i=1;i<=18;i++){
     w.tick++;for(const x of w.units){x.inCombat=false;x.marching=false;}C.tick(w);root.__fruitsTick(w,false);
     history.push({i,hp:[U.hp,V.hp],p:[U.p,V.p],returning:!!V.guard?.returning,recipient:f.recipient,warehouse:f.warehouse});
     if(V.guard?.returning)retreated=true;
     if(f.recipient!=null)break;
   }
   ck(retreated&&V.hp<165&&f.recipient===a.tribe&&f.keeper===a.tribe,'actual hit retreat then stored fruit claim '+JSON.stringify(history));
   ck(w.events.filter(e=>e.type==='撤退'&&e.unit===V.id&&e.message?.includes('黄金果争夺')).length===1,'one actual retreat history');
   ck(!f.carrier&&f.warehouse===null&&f.p===p,'actual fruit remains at store pending pickup');
   const recovered=S.restore(validate(w,'actual retreat and claim'));root.__fruitsTick(recovered,true);
   const F=recovered.fruits[0],courier=S.personAt(recovered,F.carrier);
   ck(courier?.alive&&courier.camp===a.id&&courier.task?.target===p&&!F.loaded,'real courier dispatched to pickup '+JSON.stringify({F,task:courier?.task}));
   const first=courier.p;
   S.advance(recovered,3);
   const moving=S.personAt(recovered,courier.id);
   ck(moving.p!==first&&F.warehouse===null&&F.p===p,'real courier traveling not teleport '+JSON.stringify({first,now:moving.p,F}));
   validate(recovered,'fruit courier save');
   follow={history,courier:{id:courier.id,first,after:moving.p,target:moving.task?.target,warehouse:F.warehouse,loaded:F.loaded}};
 }
 const display=runs.fight.w,uiCap=typeof S.fruitRaidReadout==='function';
 let ui=null;
 if(uiCap){
   const data=Object.fromEntries(modes.map(m=>[m,S.fruitRaidReadout(runs[m].w,runs[m].w.fruits[0])]));
   ck(data.fight?.phase==='fighting'&&data.fight.fighting===2&&data.fight.people.length===2,'actual fruit report '+JSON.stringify(data.fight));
   ck(R.detour.recipient===null&&R.detour.hits===0&&data.detour?.phase!=='sole','distant land connection cannot claim through river');
   ck(data.far?.phase!=='fighting'&&data.water?.phase!=='fighting'&&data.peace?.phase==='paused'&&data.prestart?.phase==='preparing','no fake opposing report');
   for(const m of ['returning','low','unrelated','noGuard','expired','awarded'])ck(data[m]===null,'resolved fruit not falsely fighting '+m);
   const standoff=setup('fight'),r=S.fruitRaidReadout(standoff.w,standoff.f);ck(r.phase==='standoff'&&r.fighting===0,'pre-contact standoff actual');
   standoff.V.guard.returning=true;const now=S.fruitRaidReadout(standoff.w,standoff.f);ck(now.phase!=='standoff'&&now.fighting===0,'same-tick guard leaves actual UI');
   ck(S.treeReport(display,0).fruits.length===0,'no history scan for map tree badge');
   const tr=S.treeReport(display,Infinity);ck(tr.fruits[0].raid?.fighting===2&&tr.fruits[0].p===p,'tree panel stored fruit anchored at store');
   ui={data,standoff:r,report:tr.fruits[0]};
 }

 function show(w,id=null){
   replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(id==='tree'?world.tree.p:p);view.camera.scale=26;view.clampCamera();
   if(id==='tree')openInspector('tree',world.tree.p);else if(id!=null)openInspector('unit',id);
   view.render({now:performance.now(),speed:0,accumulator:0,selected,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 }
 show(display);window.__showBattle=()=>show(display);window.__showInspector=()=>show(display,'tree');
 window.__fruitCamera=()=>({x:view.camera.x,y:view.camera.y,fruit:p});
 if(uiCap){
   const texts=[],old=CanvasRenderingContext2D.prototype.fillText;
   CanvasRenderingContext2D.prototype.fillText=function(t,...args){if(String(t).startsWith('金果 · '))texts.push(t);return old.call(this,t,...args)};
   try{show(display)}finally{CanvasRenderingContext2D.prototype.fillText=old;}
   ck(texts.some(t=>t==='金果 · 交战 2人'),'actual rendered map badge '+JSON.stringify(texts));
   ui.mapTexts=texts;
 }
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,catalogue,cap,ids,results:R,follow,ui,uiCap,version:13,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'119-黄金果争夺候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="fruit-raid-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook);
 if(process.argv.includes('--replay')){const natural=fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8');const start="replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');}
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 h=h.replace('  root.Shanhe = {','  root.__fruitDispute=(w,f,newDay)=>fruitDispute(w,f,activeSeats(w),newDay);\n  root.__fruitsTick=fruitsTick;\n  root.Shanhe = {');
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}


