const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const validate=(w,m)=>{w.thrownItems=w.thrownItems.filter(item=>w.tick-item.at<S.throwLife);const raw=S.serialize(w),rest=S.serialize(S.restore(raw));ck(eq(raw,rest),'v13 '+m);ck(finite(JSON.parse(raw)),'finite '+m);return raw};
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=validate(world,'natural'),catalogue=hash(JSON.stringify(S.cardCatalog()));window.__naturalRaw=natural;
 const [a,b]=world.camps.filter(c=>c.formed);ck(a&&b,'two towns');
 for(let yy=32;yy<=65;yy++)for(let xx=30;xx<=75;xx++){const p=S.index(xx,yy);world.map.tiles[p]=S.T.grass;world.map.road[p]=world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.fire[p]=0;}
 world.map.revision++;world.laws.hunger=false;world.laws.armies=false;world.laws.diplomacy=false;world.warState=null;world.recruits=[];world.raids=[];world.relations={};world.plots={};world.fruits=[];world.zoneCamps.fill(0);if(world.tree)world.tree.open=false;
 a.p=S.index(50,47);b.p=S.index(74,64);a.project=b.project=null;
 const plan=[['house',42,43,2],['workshop',48,43,1],['forge',54,43,1],['granary',60,43,1],['well',42,52,1],['mine',48,52,1],['quarry',54,52,1],['granary',60,52,1,'relief-granary']];
 a.buildings=plan.map(([type,x,y,tier,design])=>({p:S.index(x,y),type,tier,ruin:false,...(design?{design,reliefWheat:16,reliefDesigner:a.leader}:{})}));
 b.buildings=[{p:b.p,type:'bonfire',tier:1,ruin:false}];
 for(const person of world.units){W.interrupt(world,person);person.p=person.previous=person.camp===a.id?S.index(38,60):b.p;person.guard=null;person.trip=null;person.embarked=null;person.expeditionBoat=null;person.quarrel=null;person.attackTarget=null;person.inCombat=false;person.marching=false;person.militia=false;person.insideBuilding=null;}
 const saved=validate(S.restore(S.serialize(world)),'facility fixture');const fixture=S.restore(saved);
 const types=fixture.camps.find(c=>c.id===a.id).buildings.map(b=>({type:b.type,p:b.p,tier:b.tier,design:b.design??null}));
 const active=S.restore(saved),home=S.reportCamp(active,a.id);home.store.wood=30;home.store.stone=30;home.store.iron=10;
 const crafters=S.members(active,home).filter(u=>u.id!==home.leader&&S.ageOf(active,u)>=18).slice(0,2);ck(crafters.length===2,'actual adult workers');
 const work=[];
 for(let i=0;i<2;i++){
   const u=crafters[i],type=i?'forge':'craft',building=home.buildings.find(b=>b.type===(i?'forge':'workshop'));
   u.p=u.previous=building.p;ck(W.order(active,u,type,building.p),'real production assignment '+type);W.taskTick(active,u);
   ck(u.task?.type===type&&u.task.progress>0&&u.task.target===u.p,'real production in progress '+JSON.stringify(u.task));
   if(!i)ck(u.insideBuilding===building.p,'actual craft indoors');
   work.push({type,p:u.p,id:u.id,progress:u.task.progress,inside:u.insideBuilding??null});
 }
 validate(active,'actual work tasks');
 function show(w,close=false){
   replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(S.index(close?51:51,close?43:47));view.camera.scale=close?37:22;view.clampCamera();
   view.render({now:1050,speed:0,accumulator:0,selected,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 }
 show(fixture);window.__showBattle=()=>show(fixture);window.__showInspector=()=>show(fixture,true);
 window.__showClose=()=>show(fixture,true);window.__showActive=()=>show(active,true);
 const clipped=S.restore(saved),oreP=S.index(48,51);
 clipped.map.resource[oreP]=S.RESOURCE.stone;clipped.map.stock[oreP]=32;clipped.map.capacity[oreP]=50;if(!clipped.map.deposits.includes(oreP))clipped.map.deposits.push(oreP);clipped.map.revision++;
 validate(clipped,'real nearby deposit');
 function showMine(w){replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(S.index(51,51));view.camera.scale=37;view.clampCamera();view.render({now:1050,speed:0,accumulator:0,selected,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});}
 window.__showMine=()=>showMine(fixture);window.__showClip=()=>showMine(clipped);
 showMine(clipped);
 const hit=[];const rect=canvas.getBoundingClientRect(),cam=view.camera;
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
   const sx=rect.width/2+(S.xOf(oreP)+.5+i/10-cam.x)*cam.scale,sy=rect.height/2+(S.yOf(oreP)+.5+j/10-cam.y)*cam.scale;
   if(view.pickResource(sx,sy)===oreP)hit.push({structure:view.pickStructure(sx,sy,null,null,null),sx,sy});
 }
 ck(hit.length>0&&hit.some(x=>x.structure==null),'actual ore adjacent to mining portal remains selectable '+JSON.stringify(hit));
 const ore={p:oreP,stock:clipped.map.stock[oreP],hits:hit.length,visibleFree:hit.filter(x=>x.structure==null).length};
 show(fixture);
 const data=[];
 for(const building of types){
   const p=building.p,x=S.xOf(p)+.5,y=S.yOf(p)+.5,rect=canvas.getBoundingClientRect(),cam=view.camera;
   const sx=rect.width/2+(x-cam.x)*cam.scale,sy=rect.height/2+(y-cam.y)*cam.scale;
   const picked=view.pickStructure(sx,sy,null,null,null);
   data.push({p,type:building.type,picked});
 }
 ck(data.every(x=>x.picked===x.p),'actual building base picks '+JSON.stringify(data));
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(saved),cards:S.cardCatalog().length,catalogue,types,data,work,ore,version:13,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'123-生产建筑轮廓候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="facility-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook);
 if(process.argv.includes('--replay')){const natural=fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8');const start="replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');}
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

