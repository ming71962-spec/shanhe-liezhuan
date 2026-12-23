const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const natural=__NATURAL__,boats=__BOATS__;window.__naturalRaw=natural;document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
 const W=S.settlementSim,after=Boolean(window.__frontProof),results={};
 const valid=(w,m)=>{const raw=S.serialize(w);ck(eq(raw,S.serialize(S.restore(raw)))&&finite(JSON.parse(raw)),'v13 '+m);return raw};
 function adult(w){const c=w.camps.find(c=>c.formed),u=S.members(w,c).find(x=>x.id!==c.leader&&x.alive&&S.ageOf(w,x)>=18);ck(u,'real adult');
  for(const x of w.units){W.interrupt(w,x);x.guard=null;x.trip=null;x.embarked=null;x.quarrel=null;x.attackTarget=null;x.inCombat=false;x.marching=false;x.insideBuilding=null;x.militia=false;if(x!==u)x.p=x.previous=S.reportCamp(w,x.camp)?.p??x.p;}
  u.hungry=0;u.hp=u.maxHp;return {c,u};
 }
 const w=S.restore(natural),{c,u}=adult(w),a=w.animals.find(x=>x.hp>0&&x.kind==='sheep');
 const at=W.ringSlot(w,c.p,0,8,5,8,{unit:u,filter:p=>S.isWalkable(w.map,p)&&!S.isWater(w.map.tiles[p])&&p>=160&&S.isWalkable(w.map,p-160)&&!S.isWater(w.map.tiles[p-160])});
 ck(a&&at>=0,'actual sheep and suitable cells');u.p=u.previous=at;a.p=at;a.previous=at-160;a.state='roam';w.animals=[a];w.boats=[];
 const landRaw=valid(w,'resident sheep overlap');
 const bf=boats.fish,ww=S.restore(bf.save),{u:swimmer}=adult(ww),boat=ww.boats.find(x=>x.id===bf.id);ck(boat&&S.isWater(ww.map.tiles[boat.p]),'actual boat');
 swimmer.p=swimmer.previous=boat.p;ww.boats=[boat];ww.animals=[];
 const waterRaw=valid(ww,'resident actual boat overlap');
 function show(raw,id,acc=600,scale=38){const wr=S.restore(raw);const unit=S.personAt(wr,id);replaceWorld(wr,0,false);view.setWorld(world);view.resize();view.focus(unit.p);view.camera.scale=scale;view.clampCamera();view.render({now:2200,speed:1,accumulator:acc,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});return unit;}
 function overlap(raw,unitId,otherId,kind,acc){
  const unit=show(raw,unitId,acc),zero=view.atScreen(0,0),px=S.xOf(unit.p)*8,py=S.yOf(unit.p)*8,order=window.__paintOrder;
  for(let y=-4.75;y<10;y+=.5)for(let x=-4.75;x<12;x+=.5){
   const sx=((px+x)/8-zero.x)*view.camera.scale,sy=((py+y)/8-zero.y)*view.camera.scale;
   const p=view.tileAt(sx,sy);if(p<0)continue;
   const uHit=view.pick(sx,sy),aHit=kind==='animal'?view.pickAnimal(sx,sy):null,bHit=kind==='boat'?view.pickBoat(sx,sy):null,other=aHit??bHit;
   if(uHit?.id!==unitId||other?.id!==otherId||view.pickTree(sx,sy)||view.pickStructure(sx,sy,uHit,aHit,bHit)!=null)continue;
   const uOrder=order.unit.get(unitId),oOrder=order[kind].get(otherId);ck(uOrder!=null&&oOrder!=null&&uOrder!==oOrder,'actual paint order');
   const winner=uOrder>oOrder?'unit':kind;
   mapClick(p,{x:sx,y:sy});const clicked=selected?.kind,clickedId=selected?.id;
   ck(clicked===winner||!after,'actual top click '+JSON.stringify({clicked,winner}));
   if(after)ck(clickedId===(winner==='unit'?unitId:otherId),'actual top id');
   return {winner,clicked,clickedId,uOrder,oOrder,unitId,otherId,point:[x,y],acc};
  }
  return null;
 }
 for(const acc of [600,450,300,225,150,375]){
  const o=overlap(landRaw,u.id,a.id,'animal',acc);if(o&&!results[o.winner])results[o.winner]=o;
  if(results.unit&&results.animal)break;
 }
 ck(results.unit&&results.animal,'two actual overlap directions '+JSON.stringify(results));
 if(!after)ck(results.unit.clicked==='animal'&&results.animal.clicked==='animal','baseline fixed animal precedence');
 const over=overlap(waterRaw,swimmer.id,boat.id,'boat',600);ck(over,'actual overlapping swimmer boat');results.water=over;
 if(!after&&over.winner==='unit')ck(over.clicked==='boat','baseline fixed boat precedence');
 const far=show(landRaw,u.id,600,6),zero=view.atScreen(0,0),sx=(S.xOf(far.p)+.5-zero.x)*view.camera.scale,sy=(S.yOf(far.p)+.5-zero.y)*view.camera.scale;
 const farLive=view.pick(sx,sy)?.id;ck(farLive===far.id,'far pick live');far.alive=false;
 const farDead=view.pick(sx,sy)?.id??null;if(after)ck(farDead===null,'far dead rejected');
 ck(eq(natural,S.serialize(S.restore(natural)))&&finite(JSON.parse(natural)),'natural v13');
 window.__showBattle=()=>overlap(landRaw,u.id,a.id,'animal',results.unit.acc);window.__showSail=()=>overlap(landRaw,u.id,a.id,'animal',results.animal.acc);window.__showFish=()=>overlap(waterRaw,swimmer.id,boat.id,'boat',600);window.__showTrade=window.__showBattle;window.__showIdle=window.__showSail;window.__showBattle();
 pre.textContent=JSON.stringify({ok:true,after,results,land:hash(landRaw),water:hash(waterRaw),farDead,natural:hash(natural),cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),version:13,finite:true,roundtrip:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},250))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'139-居民真实像素拾取候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="front-pick-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);
 const hookText=String(hook).replace('__NATURAL__',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8'))).replace('__BOATS__',()=>fs.readFileSync(path.join(__dirname,'boat-fixtures.json'),'utf8'));
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 const pos='    visibleTrees.length=0;visibleStructures=[];visiblePaintOrder={unit:new Map(),animal:new Map(),boat:new Map()};';A.equal(h.split(pos).length,2);
 h=h.replace(pos,pos+'window.__paintOrder=visiblePaintOrder;window.__frontProof='+h.includes('function pickFrontEntity(')+';');
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

