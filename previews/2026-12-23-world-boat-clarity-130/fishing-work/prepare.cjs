const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const K=root.ShanheKingdoms,W=S.settlementSim;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const validate=(w,m)=>{w.thrownItems=w.thrownItems.filter(item=>w.tick-item.at<S.throwLife);const raw=S.serialize(w),rest=S.serialize(S.restore(raw));ck(eq(raw,rest),'v13 '+m);ck(finite(JSON.parse(raw)),'finite '+m);return raw};
 replaceWorld(S.create(7281,'islands'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=validate(world,'natural islands');window.__naturalRaw=natural;
 const [a,b]=world.camps.filter(c=>c.formed);ck(a&&b,'two towns');
 const water=(m,p)=>[S.T.sea,S.T.shallow].includes(m.tiles[p]),dry=(m,p)=>S.isWalkable(m,p)&&!S.isWater(m.tiles[p]);
 const coasts=[];for(let p=0;p<world.map.tiles.length;p++)if(dry(world.map,p)){
   const sea=W.neighbors(p).find(t=>t>=0&&water(world.map,t));if(sea!=null)coasts.push({p,sea});
 }
 coasts.sort((x,y)=>S.distance(x.p,S.index(60,40))-S.distance(y.p,S.index(60,40)));
 let docks=null;
 for(const d of coasts.slice(0,80)){
   const steps=W.routes(world.map,d.sea,12,null,water).steps;
   const other=coasts.filter(e=>e.p!==d.p&&steps[e.sea]>=7&&steps[e.sea]<=10).sort((x,y)=>steps[x.sea]-steps[y.sea])[0];
   if(other){docks=[d,other];break;}
 }
 ck(docks,'actual connected coastal berth pair');
 world.laws.expansion=false;world.laws.hunger=false;world.laws.armies=false;world.laws.diplomacy=true;world.warState=null;world.recruits=[];world.raids=[];world.relations={};world.plots={};world.fruits=[];world.expeditions=[];world.boats=[];if(world.tree)world.tree.open=false;
 for(let i=0;i<2;i++){
   const c=[a,b][i],dock=docks[i];c.p=dock.p;c.buildings=[{...dock,type:'dock',tier:1,ruin:false}];c.project=null;c.army=null;
   c.store.wood=90;c.store.food=i?5:180;c.store.stone=i?20:10;c.store.iron=i?12:2;c.low=Boolean(i);world.tribes[c.tribe].alliance=7;
   for(const x of S.members(world,c)){W.interrupt(world,x);x.p=x.previous=c.p;x.guard=null;x.trip=null;x.embarked=null;x.expeditionBoat=null;x.quarrel=null;x.attackTarget=null;x.inCombat=false;x.marching=false;x.militia=false;x.insideBuilding=null;}
   K.maritimeDay(world,c);
 }
 ck(world.boats.length===6,'actual fleet built '+JSON.stringify(world.boats));
 const fleet=world.boats.map(x=>({id:x.id,kind:x.kind,dock:x.dock,stage:x.stage,p:x.p})),raw=validate(S.restore(S.serialize(world)),'actual fleet'),catalogue=hash(JSON.stringify(S.cardCatalog()));
 const work=S.restore(raw),initialFish=work.milestones.fishLandings??0,initialTrades=work.milestones.seaTrades??0;
 const snapshots={idle:{save:raw,id:work.boats.find(x=>x.kind==='fishing').id}},stats=[];
 const cap=typeof window.__boatArtProof!=='undefined';let sailed=null,caught=null,merchant=null;
 for(let i=1;i<=36;i++){
   work.tick++;K.boatsTick(work);
   const fish=work.boats.find(x=>x.kind==='fishing'&&x.stage==='sailing'&&x.previous!==x.p&&S.yOf(x.previous)===S.yOf(x.p));
   const fishing=work.boats.find(x=>x.kind==='fishing'&&x.stage==='fishing'&&x.catch>0);
   const trade=work.boats.find(x=>x.kind==='trade'&&x.stage==='sailing'&&x.cargo?.amount>0&&x.p!==x.previous);
   if(!sailed&&fish){sailed={id:fish.id,from:fish.previous,p:fish.p,stage:fish.stage,catch:fish.catch??0};snapshots.sail={save:validate(work,'actual sailing'),id:fish.id};}
   if(!caught&&fishing){caught={id:fishing.id,p:fishing.p,catch:fishing.catch,stage:fishing.stage};snapshots.fish={save:validate(work,'actual fishing'),id:fishing.id};}
   if(!merchant&&trade){merchant={id:trade.id,from:trade.previous,p:trade.p,cargo:{...trade.cargo},stage:trade.stage};snapshots.trade={save:validate(work,'actual trade'),id:trade.id};}
   stats.push({i,landings:(work.milestones.fishLandings??0)-initialFish,trades:(work.milestones.seaTrades??0)-initialTrades});
   if(sailed&&caught&&merchant&&stats.at(-1).landings>0&&stats.at(-1).trades>0)break;
 }
 ck(sailed&&caught&&merchant,'actual voyages '+JSON.stringify({sailed,caught,merchant,stats}));
 ck(stats.at(-1).landings>0&&stats.at(-1).trades>0,'actual fish landing and trade '+JSON.stringify(stats.at(-1)));
 const final=validate(work,'actual boat simulation');window.__boatFixtures=JSON.stringify(snapshots);
 function show(name,now=2000,speed=0){
   const f=snapshots[name],w=S.restore(f.save),boat=w.boats.find(x=>x.id===f.id);replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(boat.p);view.camera.scale=38;view.clampCamera();
   view.render({now,speed,accumulator:3000,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
   return boat.id;
 }
 let visual=null;
 if(cap){
   window.__boatTrace=[];const sid=show('sail',2150,1),sail=window.__boatTrace.filter(x=>x.id===sid).at(-1);
   window.__boatTrace=[];show('sail',2170,0);const pauseA=window.__boatTrace.filter(x=>x.id===sid).at(-1);
   window.__boatTrace=[];show('sail',2990,0);const pauseB=window.__boatTrace.filter(x=>x.id===sid).at(-1);
   ck(sail?.rowing===true&&sail.stage==='sailing'&&pauseA?.rowing===false&&pauseA.bob===pauseB.bob,'actual small boat rowing and frozen pause '+JSON.stringify({sail,pauseA,pauseB}));
   window.__boatTrace=[];const fid=show('fish',2300,0),fA=window.__boatTrace.filter(x=>x.id===fid).at(-1);
   window.__boatTrace=[];show('fish',2900,0);const fB=window.__boatTrace.filter(x=>x.id===fid).at(-1);
   ck(fA?.stage==='fishing'&&fA.rod===true&&fA.age===fB.age&&fA.catch>0,'actual fishing rod and freeze');
   visual={sail,pauseA,pauseB,fA,fB};
 }
 show('sail',2200,0);
 window.__showBattle=()=>show('sail',2200,0);
 window.__showSail=()=>show('sail',2200,1);window.__showFish=()=>show('fish',2200,0);window.__showTrade=()=>show('trade',2200,0);window.__showIdle=()=>show('idle',2200,0);
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,catalogue,docks,fleet,sailed,caught,merchant,stats,final:hash(final),visual,cap,version:13,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'128-羊兔像素辨识候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="boat-art-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook);
 if(process.argv.includes('--replay')){const natural=fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8');const start="replaceWorld(S.create(7281,'islands'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');}
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 if(h.includes("const rowing=animate&&boat.previous!==boat.p;")){
   h=h.replace("const rowing=animate&&boat.previous!==boat.p;","const rowing=animate&&boat.previous!==boat.p;if(window.__boatTrace)window.__boatTrace.push({id:boat.id,stage:boat.stage,rowing,bob,catch:boat.catch??0});");
   h=h.replace("const age=animate?((now+boat.id*137)%1080)/1080:.35;","const age=animate?((now+boat.id*137)%1080)/1080:.35;if(window.__boatTrace)window.__boatTrace.push({id:boat.id,stage:boat.stage,rod:true,age,catch:boat.catch??0});");
   h=h.replace('  function flashNews(){','  window.__boatArtProof=true;\n  function flashNews(){');
 }
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

