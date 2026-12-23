const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const natural=__NATURAL__;window.__naturalRaw=natural;document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
 const W=S.settlementSim,R=S.RESOURCE,O=root.ShanheObservation,after=Boolean(window.__treeDepthProof),results={};
 const w=S.restore(natural),c=w.camps.find(c=>c.formed),u=S.members(w,c).find(x=>x.id!==c.leader&&x.alive&&S.ageOf(w,x)>=18);ck(u,'real adult');
 for(const x of w.units){W.interrupt(w,x);x.guard=null;x.trip=null;x.embarked=null;x.quarrel=null;x.attackTarget=null;x.inCombat=false;x.marching=false;x.insideBuilding=null;x.militia=false;if(x!==u)x.p=x.previous=S.reportCamp(w,x.camp)?.p??x.p;}
 w.animals=[];w.boats=[];
 const base=S.serialize(w),candidates=[];
 for(let p=0;p<w.map.tiles.length;p++)if(w.map.resource[p]===R.wood&&w.map.treeStage[p]===0&&w.map.stock[p]>0&&S.distance(c.p,p)>=5&&S.distance(c.p,p)<=18&&!S.treeAltarContains(w,p))candidates.push(p);
 candidates.sort((a,b)=>S.distance(c.p,a)-S.distance(c.p,b)||a-b);ck(candidates.length>5,'actual woodland');
 function show(p,follow=false,scale=38){const wr=S.restore(base),unit=S.personAt(wr,u.id);unit.p=unit.previous=p;replaceWorld(wr,0,false);view.setWorld(world);view.resize();view.focus(p);view.camera.scale=scale;view.clampCamera();view.render({now:2200,speed:0,accumulator:0,hover:-1,selected:follow?{kind:'unit',id:u.id}:null,following:follow,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});return unit;}
 function touch(p){
  const unit=show(p),zero=view.atScreen(0,0),px=S.xOf(p)*8,py=S.yOf(p)*8,tOrder=window.__treeOrders.get(p),uOrder=window.__paintOrder.unit.get(u.id);
  if(tOrder==null||uOrder==null||tOrder===uOrder)return null;
  const winner=tOrder>uOrder?'resource':'unit';
  if(results[winner])return null;
  for(let y=0.25;y<7;y+=.5)for(let x=0.25;x<8;x+=.5){
   const sx=((px+x)/8-zero.x)*view.camera.scale,sy=((py+y)/8-zero.y)*view.camera.scale;
   const hit=view.pick(sx,sy),tree=view.pickResource(sx,sy),t=view.tileAt(sx,sy);
   if(hit?.id!==u.id||tree!==p||view.pickTree(sx,sy)||view.pickStructure(sx,sy,hit,null,null)!=null)continue;
   mapClick(t,{x:sx,y:sy});const clicked=selected?.kind,clickedId=selected?.id;
   ck(clicked===winner||!after,'actual depth click '+JSON.stringify({clicked,winner}));
   if(after)ck(clickedId===(winner==='resource'?p:u.id),'actual selected id');
   const raw=S.serialize(world);ck(eq(raw,S.serialize(S.restore(raw)))&&finite(JSON.parse(raw)),'v13 overlapping world');
   return {winner,clicked,clickedId,p,uOrder,tOrder,point:[x,y],state:hash(raw)};
  }
  return null;
 }
 for(const p of candidates.slice(0,40)){
  const v=touch(p);if(v)results[v.winner]=v;
  if(results.resource&&results.unit)break;
 }
 ck(results.resource&&results.unit,'two genuine depth directions '+JSON.stringify(results));
 if(!after)ck(results.resource.clicked==='unit'&&results.unit.clicked==='unit','old fixed unit priority');
 const resourceP=results.resource.p;show(resourceP,true);
 const zero=view.atScreen(0,0),[x,y]=results.resource.point,sx=(S.xOf(resourceP)+x/8-zero.x)*view.camera.scale,sy=(S.yOf(resourceP)+y/8-zero.y)*view.camera.scale;
 const focusTree=view.pickResource(sx,sy),focusUnit=view.pick(sx,sy);
 ck(focusUnit?.id===u.id&&focusTree!==resourceP,'actual follow hole reveals person');
 mapClick(view.tileAt(sx,sy),{x:sx,y:sy});ck(selected?.kind==='unit'&&selected.id===u.id,'follow click true visible person');
 const follow={selected:selected.kind,id:selected.id,tree:focusTree??null};
 function showHit(n){const v=results[n];show(v.p);const zero=view.atScreen(0,0),sx=(S.xOf(v.p)+v.point[0]/8-zero.x)*view.camera.scale,sy=(S.yOf(v.p)+v.point[1]/8-zero.y)*view.camera.scale;mapClick(view.tileAt(sx,sy),{x:sx,y:sy});}
 window.__showBattle=()=>showHit('resource');window.__showSail=()=>showHit('resource');window.__showFish=()=>showHit('unit');window.__showTrade=()=>show(resourceP,true);window.__showIdle=()=>showHit('unit');showHit('resource');
 ck(eq(natural,S.serialize(S.restore(natural)))&&finite(JSON.parse(natural)),'natural v13');
 pre.textContent=JSON.stringify({ok:true,after,results,follow,natural:hash(natural),cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),version:13,finite:true,roundtrip:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},250))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'140-近景实体遮挡点击候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="tree-depth-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);
 const hookText=String(hook).replace('__NATURAL__',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')));
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 const pos='    visibleTrees.length=0;visibleStructures=[];visiblePaintOrder={unit:new Map(),animal:new Map(),boat:new Map()};';A.equal(h.split(pos).length,2);
 h=h.replace(pos,pos+'window.__paintOrder=visiblePaintOrder;window.__treeOrders=new Map();window.__treeDepthProof='+h.includes('function pickFrontTree(')+';');
 const t="      if(entry.kind==='tree'){\n        const hit=tree(";A.equal(h.split(t).length,2);h=h.replace(t,"      if(entry.kind==='tree'){\n        window.__treeOrders.set(entry.p,i);const hit=tree(");
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

