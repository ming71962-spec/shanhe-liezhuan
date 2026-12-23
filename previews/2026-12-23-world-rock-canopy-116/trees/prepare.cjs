const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const validate=(w,m)=>{w.thrownItems=w.thrownItems.filter(item=>w.tick-item.at<S.throwLife);const raw=S.serialize(w),rest=S.serialize(S.restore(raw));ck(eq(raw,rest),'v13 '+m);ck(finite(JSON.parse(raw)),'finite '+m);return raw};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=validate(world,'natural');window.__naturalRaw=natural;
 const w=S.restore(natural),T=S.T,R=S.RESOURCE,OR=S.settlementSim;
 for(let y=39;y<=61;y++)for(let x=35;x<=65;x++){
   const p=S.index(x,y);w.map.tiles[p]=T.grass;w.map.road[p]=w.map.resource[p]=w.map.stock[p]=w.map.capacity[p]=w.map.fire[p]=0;w.map.treeStage[p]=0;
 }
 w.map.deposits=Array.from(w.map.deposits).filter(p=>!(S.xOf(p)>=35&&S.xOf(p)<=65&&S.yOf(p)>=39&&S.yOf(p)<=61));
 const single=S.index(43,49),rear=S.index(48,47),front=S.index(48,48),stump=S.index(53,48),seedling=S.index(53,51);
 const trees=[single,rear,front,stump,seedling];
 for(const [p,stage,stock] of [[single,0,30],[rear,0,30],[front,0,30],[stump,1,0],[seedling,2,0]]){
   w.map.tiles[p]=T.forest;w.map.treeStage[p]=stage;w.map.resource[p]=stage===0?R.wood:0;w.map.capacity[p]=40;w.map.stock[p]=stock;
 }
 const stone=S.index(46,52),food=S.index(55,52),iron=S.index(46,54);
 for(const [p,kind,stock] of [[stone,R.stone,28],[food,R.food,0],[iron,R.iron,28]]){w.map.resource[p]=kind;w.map.capacity[p]=30;w.map.stock[p]=stock;if(kind!==R.food)w.map.deposits.push(p);}
 w.ironRevealed=false;w.map.revision++;const controlled=validate(w,'tree fixture');
 const center=S.index(48,49),cap=typeof view.__qaTreeRecords==='function';
 function draw(now=performance.now(),opts={}){
   view.render({now,speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[],...opts});
 }
 function show(source,p=center,scale=38){
   replaceWorld(source,0,false);view.setWorld(world);view.resize();view.focus(p);view.camera.scale=scale;view.clampCamera();draw();
 }
 function screen(x,y){const rect=canvas.getBoundingClientRect(),scale=view.camera.scale;return {x:(x/8-view.camera.x)*scale+rect.width/2,y:(y/8-view.camera.y)*scale+rect.height/2};}
 function global(q){const rect=canvas.getBoundingClientRect();return {x:q.x+rect.left,y:q.y+rect.top};}
 function rec(p){return view.__qaTreeRecords().find(r=>r.p===p)}
 const canvasRead=CanvasRenderingContext2D.prototype.getImageData;let lazy=0;
 CanvasRenderingContext2D.prototype.getImageData=function(x,y,w,h,...rest){if(this.canvas.width===24&&this.canvas.height===32&&w===24&&h===32)lazy++;return canvasRead.call(this,x,y,w,h,...rest)};
 function pixels(r){return canvasRead.call(r.sprite.getContext('2d'),0,0,r.sprite.width,r.sprite.height).data}
 function getAlpha(r,wx,wy){const ix=Math.floor(wx-r.x),iy=Math.floor(wy-r.y);if(ix<0||iy<0||ix>=r.sprite.width||iy>=r.sprite.height)return 0;return pixels(r)[(iy*r.sprite.width+ix)*4+3]}
 function pointFor(r,region){
   const a=pixels(r);
   const candidates=[];
   for(let y=0;y<r.sprite.height;y++)for(let x=0;x<r.sprite.width;x++){
     const wx=r.x+x+.5,wy=r.y+y+.5;
     if(a[(y*r.sprite.width+x)*4+3]>=128&&region(wx,wy,x,y)){const q=screen(wx,wy);if(view.pickResource(q.x,q.y)===r.p)candidates.push({wx,wy,q,x,y});}
   }
   return candidates[Math.floor(candidates.length/2)]??null;
 }
 function pick(q){return view.pickResource(q.x,q.y)}
 show(w);
 const result={};
 if(cap){
   const initialReads=lazy;draw();draw();ck(lazy===initialReads,'no lazy read in normal frame');
   const r=rec(single);ck(r,'real painted single tree');
   const canopy=pointFor(r,(x,y)=>Math.floor(y/8)<S.yOf(single));
   ck(canopy,'canopy above resource tile');const reads=lazy;pick(canopy.q);pick(canopy.q);ck(lazy===reads,'cached alpha reuse');
   const trunk=pointFor(r,(x,y)=>y>r.y+26);ck(trunk,'actual trunk hit');
   const shadow=screen(r.x+12,r.y+31.5);ck(pick(shadow)===null,'shadow no hit');
   const empty=screen(r.x+1.5,r.y+2.5);ck(pick(empty)===null,'transparent sprite corner no hit');
   const r1=rec(rear),r2=rec(front);let overlap=null;
   for(let y=0;y<r2.sprite.height&&!overlap;y++)for(let x=0;x<r2.sprite.width;x++){
     const wx=r2.x+x+.5,wy=r2.y+y+.5;if(getAlpha(r2,wx,wy)>=128&&getAlpha(r1,wx,wy)>=128){overlap={q:screen(wx,wy),wx,wy};break;}
   }
   ck(overlap&&pick(overlap.q)===front,'front tree beats overlapping rear');
   for(const p of [stump,seedling])ck(pointFor(rec(p),()=>true),'real growth stage sprite');
   result.canopy={p:single,x:canopy.wx,y:canopy.wy,actualTile:view.tileAt(canopy.q.x,canopy.q.y)};
   result.trunk={x:trunk.wx,y:trunk.wy};result.shadow=true;result.empty=true;result.overlap={front,rear,x:overlap.wx,y:overlap.wy};result.reads=lazy;
   // Legitimate stage change between renders must invalidate the old shape.
   w.map.treeStage[single]=1;w.map.stock[single]=0;ck(pick(canopy.q)===null,'stale painted canopy rejected');w.felledTrees=[{p:single,at:w.tick,dir:1}];draw();
   ck(rec(single).stage===1&&pointFor(rec(single),()=>true)&&pick(canopy.q)===null,'actual stump only despite falling sprite');
   result.stale=true;result.falling=true;w.map.treeStage[single]=0;w.map.stock[single]=30;
   const chopper=S.restore(controlled),u=chopper.units.find(u=>u.alive&&!u.embarked);
   OR.interrupt(chopper,u);u.p=u.previous=single;u.insideBuilding=null;u.task={type:'gather',kind:R.wood,target:single,stand:single,path:[],cursor:0,progress:1};
   show(chopper,single);const still=rec(single).x;const now=555*.625-(u.id*137)%1000+555*10;draw(now,{speed:1});
   const shifted=rec(single);ck(Math.abs(shifted.x-still)>.1&&pointFor(shifted,(x,y)=>y<shifted.y+25),'actual axe animation offset hit');result.shake=shifted.x-still;
   // Foreground aperture belongs to a real followed resident; the tree
   // must not capture the deliberately transparent inner window.
   const follow=S.restore(controlled),watch=follow.units.find(u=>u.alive&&!u.embarked);OR.interrupt(follow,watch);watch.p=watch.previous=single- S.WIDTH;watch.insideBuilding=null;
   show(follow,single);draw(1000,{following:true,selected:{kind:'unit',id:watch.id}});
   const aper=rec(single);ck(aper.focus,'actual follow aperture rendered');
   let hole=null;for(let y=aper.focus.y+1;y<aper.focus.y+7&&!hole;y+=.5)for(let x=aper.focus.x-3.5;x<aper.focus.x+3.5;x+=.5)
      if(getAlpha(aper,x,y)>=128&&pick(screen(x,y))===null){hole={x,y};break;}
   ck(hole,'transparent inner aperture no tree hit');result.aperture=hole;
 }else{
   const q=screen((S.xOf(single)+.5)*8,(S.yOf(single)-.25)*8);
   result.oldCanopy=pick(q);
 }
 show(S.restore(controlled),center);
 window.__treeClick=(which)=>{
   const p=({single,rear,front,stump,seedling})[which];
   show(S.restore(controlled),p);
   if(!cap)return null;
   const r=rec(p),q=pointFor(r,(x,y)=>which==='single'||which==='front'?Math.floor(y/8)<S.yOf(p):true);
   ck(q,'actual painted point '+which);return {p,...global(q.q)};
 };
 window.__otherClick=(kind)=>{
   const p=({stone,food,iron})[kind];show(S.restore(controlled),p);
   for(let y=.05;y<1;y+=.0625)for(let x=.05;x<1;x+=.0625){const q=screen((S.xOf(p)+x)*8,(S.yOf(p)+y)*8);if(pick(q)===p)return {p,...global(q)}}
   return null;
 };
 window.__personPriority=()=>{
   const f=S.restore(controlled),u=f.units.find(u=>u.alive&&!u.embarked);OR.interrupt(f,u);u.p=u.previous=single;u.insideBuilding=null;show(f,single);
   const r=rec(single),a=pixels(r);
   for(let y=19;y<r.sprite.height;y++)for(let x=0;x<r.sprite.width;x++)if(a[(y*r.sprite.width+x)*4+3]>=128){
       const q=screen(r.x+x+.5,r.y+y+.5);if(pick(q)===single&&view.pick(q.x,q.y)?.id===u.id)return{id:u.id,...global(q)};
   }return null;
 };
 window.__buildingPriority=()=>{
   const f=S.restore(controlled),camp=f.camps.find(c=>c.buildings.length),b=camp.buildings.find(b=>b.type==='house')??camp.buildings[0];
   const p=single-S.WIDTH;b.p=p;f.map.tiles[p]=T.grass;show(f,single);
   const r=rec(single),a=pixels(r);
   for(let y=0;y<r.sprite.height;y++)for(let x=0;x<r.sprite.width;x++)if(a[(y*r.sprite.width+x)*4+3]>=128){
      const q=screen(r.x+x+.5,r.y+y+.5);if(pick(q)===single&&view.pickStructure(q.x,q.y)===p)return{p,...global(q)};
   }return null;
 };
 window.__showOverview=()=>show(S.restore(controlled),center);
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(controlled),cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),cap,trees,result,version:13,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'115-连续山岩地形候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="tree-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook);
 if(process.argv.includes('--replay')){const natural=fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8');const start="replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');}
 if(n==='after'){const a='return { setWorld,resize,fit,focus,zoom';A.equal(h.split(a).length,2);h=h.replace(a,'return { __qaTreeRecords:()=>visibleTrees, setWorld,resize,fit,focus,zoom');}
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

