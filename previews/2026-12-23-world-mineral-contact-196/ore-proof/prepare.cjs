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
 const NW=S.restore(natural),R=S.RESOURCE,tiles=NW.map.tiles;
 let best=null,bestScore=-1;
 for(let y=12;y<S.HEIGHT-12;y+=4)for(let x=12;x<S.WIDTH-12;x+=4){
  const n=[0,0,0,0],kinds=[R.stone,R.iron,R.gold,R.food];
  for(let dy=-7;dy<=7;dy++)for(let dx=-9;dx<=9;dx++){
   const p=S.index(x+dx,y+dy),i=kinds.indexOf(NW.map.resource[p]);if(i>=0&&NW.map.stock[p]>=.65)n[i]++;
  }
  const score=n.reduce((sum,count,i)=>sum+(count?5:0)+Math.min(4,count)*2,0);
  if(score>bestScore){bestScore=score;best={p:S.index(x,y),counts:n};}
 }
 ck(best&&best.counts.filter(c=>c>0).length>=3,'natural resource area '+JSON.stringify(best));
 const naturalArea=best;NW.ironRevealed=true;
 const w=S.restore(natural),places=[],kinds=[R.stone,R.iron,R.gold,R.food];
 for(let y=40;y<=60;y++)for(let x=35;x<=66;x++){
  const p=S.index(x,y);w.map.tiles[p]=x<60?S.T.grass:S.T.meadow;w.map.road[p]=w.map.resource[p]=w.map.stock[p]=w.map.capacity[p]=w.map.fire[p]=0;w.map.treeStage[p]=0;
 }
 w.map.deposits=Array.from(w.map.deposits).filter(p=>!(S.xOf(p)>=35&&S.xOf(p)<=66&&S.yOf(p)>=40&&S.yOf(p)<=60));
 for(let i=0;i<kinds.length;i++){
  const x=42+i*4;
  for(let j=0;j<3;j++){const y=45+j*4,p=S.index(x,y),kind=kinds[i],stock=[28,4,0][j];
   w.map.resource[p]=kind;w.map.capacity[p]=30;w.map.stock[p]=stock;
   if(kind!==R.food)w.map.deposits.push(p);
   places.push({p,kind,stock,capacity:30});
  }
 }
 // A row of rich variants, selected with the actual stable tile hash.
 for(let i=0;i<4;i++){
  const kind=kinds[i],target=4;let found=new Set();
  for(let y=56;y<=59&&found.size<3;y++)for(let x=36+i*7;x<43+i*7&&found.size<3;x++){
   const p=S.index(x,y),variant=Math.floor(S.hash(w.seed+p*(i===3?5987:733)+(i===3?331:367))*3);
   if(found.has(variant))continue;found.add(variant);
   w.map.resource[p]=kind;w.map.capacity[p]=30;w.map.stock[p]=28;if(kind!==R.food)w.map.deposits.push(p);
   places.push({p,kind,stock:28,capacity:30,variant});
  }
  ck(found.size===3,'all variants');
 }
 for(let i=0;i<3;i++){const p=S.index(42+i*4,41);w.map.resource[p]=kinds[i];w.map.capacity[p]=30;w.map.stock[p]=12;w.map.deposits.push(p);places.push({p,kind:kinds[i],stock:12,capacity:30});}
 const woodP=S.index(58,49),seedlingP=S.index(58,53);
 for(const [p,stage,stock] of [[woodP,0,30],[seedlingP,2,0]]){w.map.tiles[p]=S.T.forest;w.map.treeStage[p]=stage;w.map.resource[p]=stage===0?R.wood:0;w.map.capacity[p]=40;w.map.stock[p]=stock;}
 w.map.revision++;w.ironRevealed=true;
 const controlled=validate(w,'controlled actual stock fixture');
 function show(source,p,scale=38){
   replaceWorld(source,0,false);view.setWorld(world);view.resize();view.focus(p);view.camera.scale=scale;view.clampCamera();
   view.render({now:performance.now(),speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 }
 const center=S.index(48,49);show(w,center);window.__showAtlas=()=>show(w,center);window.__showNatural=()=>show(NW,naturalArea.p,38);window.__showFar=()=>show(w,center,12);window.__showVariants=()=>show(w,S.index(49,56),38);
 window.__hideIron=()=>{const hidden=S.restore(controlled);hidden.ironRevealed=false;show(hidden,center)};
 const cap=typeof view.pickResource==='function';
 const O=root.ShanheObservation;
 const points=()=>places.filter(v=>v.variant==null).map(v=>({...v,name:O.resourceAt?.(w,v.p)?.name??null}));
 window.__pointFor=(p)=>{
   const rect=canvas.getBoundingClientRect(),vx=view.camera.x,vy=view.camera.y,scale=view.camera.scale;
   const px=S.xOf(p),py=S.yOf(p);
   for(let y=.25;y<1;y+=.0625)for(let x=.0625;x<1;x+=.0625){
    const sx=(px+x-vx)*scale+rect.width/2,sy=(py+y-vy)*scale+rect.height/2;
    if(sx>=0&&sx<rect.width&&sy>=0&&sy<rect.height&&view.pickResource?.(sx,sy)===p)return {x:sx+rect.left,y:sy+rect.top};
   }
   return null;
 };
 window.__focusResource=(p)=>show(w,p,38);
 window.__hiddenPoint=p=>{const rect=canvas.getBoundingClientRect();return {x:(S.xOf(p)+.5-view.camera.x)*view.camera.scale+rect.width/2+rect.left,y:(S.yOf(p)+.65-view.camera.y)*view.camera.scale+rect.height/2+rect.top}};
 window.__personPriority=p=>{
   const f=S.restore(controlled),u=f.units.find(u=>u.alive&&!u.embarked);
   S.settlementSim.interrupt(f,u);u.p=u.previous=p;u.insideBuilding=null;
   show(f,p,38);const rect=canvas.getBoundingClientRect(),q={x:(S.xOf(p)+.5-view.camera.x)*38+rect.width/2,y:(S.yOf(p)+.65-view.camera.y)*38+rect.height/2};return {id:u.id,x:q.x+rect.left,y:q.y+rect.top};
 };
 if(cap){
   for(const v of places){const d=O.resourceAt(w,v.p);ck(v.stock>=.65||v.kind===R.food?d?.stock===v.stock&&d.capacity===30:!d,'resource actual stock '+JSON.stringify(v));}
   ck(O.resourceAt(w,woodP)?.stock===30&&O.resourceAt(w,seedlingP)?.state==='嫩苗生长中','tree source state');
   const hidden=S.restore(controlled);hidden.ironRevealed=false;ck(!O.resourceAt(hidden,places.find(v=>v.kind===R.iron&&v.stock>0).p,true),'hidden ore even inspector');
   ck(!O.resourceAt(w,S.index(39,49)),'no fake decoration resource');
 }
 const paintProof=[],ctx=document.createElement('canvas').getContext('2d');
 ctx.canvas.width=16;ctx.canvas.height=16;
 for(const v of places.filter(v=>v.variant==null&&v.kind!==R.food&&v.stock>0)){
    let fills=0,images=0;const oldFill=ctx.fillRect,oldImg=ctx.drawImage;
    ctx.fillRect=function(...args){fills++;return oldFill.apply(this,args)};
    ctx.drawImage=function(...args){images++;return oldImg.apply(this,args)};
    ctx.setTransform(2,0,0,2,-S.xOf(v.p)*16,-S.yOf(v.p)*16);ctx.clearRect(S.xOf(v.p)*8,S.yOf(v.p)*8,8,8);
    window.__qaDrawOre(ctx,v.p,v.kind,1);
    const data=ctx.getImageData(0,0,16,16).data,opaque=Array.from({length:256},(_,i)=>data[i*4+3]).filter(a=>a>=250).length;
    let hit=0,miss=0,bad=0;
    show(w,v.p,38);
    const rect=canvas.getBoundingClientRect();
    for(let j=0;j<16;j++)for(let i=0;i<16;i++){
      const actual=view.pickResource((S.xOf(v.p)+(i+.5)/16-view.camera.x)*38+rect.width/2,(S.yOf(v.p)+(j+.5)/16-view.camera.y)*38+rect.height/2)===v.p;
      const solid=data[(j*16+i)*4+3]>=250;
      if(actual)hit++;else miss++;
      if(actual!==solid)bad++;
    }
    paintProof.push({p:v.p,kind:v.kind,stock:v.stock,opaque,hit,miss,bad,fills,images});
    ctx.fillRect=oldFill;ctx.drawImage=oldImg;
 }
 show(w,center);
 pre.textContent=JSON.stringify({ok:true,paintProof,natural:hash(natural),raw:hash(controlled),cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),naturalArea,places,cap,points:points(),woodP,seedlingP,version:13,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const root=path.resolve(__dirname,'..'),base=root;
for(const [n,file] of [['before',process.argv[2]],['after',process.argv[3]]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="resource195-proof-'+n+'">');
 const marker='    terrainUpdates();';A.equal(h.split(marker).length,2);h=h.replace(marker,marker+'\n    window.__qaDrawOre=drawDeposit;');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook);
 if(process.argv.includes('--replay')){const natural=fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8');const start="replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');}
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

