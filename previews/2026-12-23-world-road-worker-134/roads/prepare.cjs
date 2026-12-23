const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const natural=__NATURAL__;window.__naturalRaw=natural;document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
 const W=S.settlementSim,L=root.ShanheLiving;const w=S.restore(natural);replaceWorld(w,0,false);view.setWorld(world);view.resize();
 const camp=world.camps.find(c=>c.formed),map=world.map,origin=camp.p;ck(camp,'camp');const land=(m,p)=>S.isWalkable(m,p)&&!S.isWater(m.tiles[p])&&m.tiles[p]!==S.T.sand;
 const route=W.routes(map,origin,18,null,land),types=['workshop','granary','barracks','well'],points=[];
 const used=new Set(camp.buildings.map(b=>b.p));
 for(const [i,[dx,dy]] of [[-1,0],[0,-1],[1,0],[0,1]].entries()){
  const options=[];for(let p=0;p<map.tiles.length;p++){if(route.steps[p]<6||route.steps[p]>12||used.has(p))continue;const x=S.xOf(p)-S.xOf(origin),y=S.yOf(p)-S.yOf(origin);if(dx*x+dy*y<5||Math.abs(dx*y-dy*x)>3)continue;if(!W.neighbors(p).every(q=>q>=0&&land(map,q)))continue;options.push(p);}
  options.sort((a,b)=>Math.abs(route.steps[a]-9)-Math.abs(route.steps[b]-9)||a-b);
  if(options.length){const p=options[0];camp.buildings.push({p,type:types[i],tier:1,ruin:false});used.add(p);points.push(p);}
 }
 ck(points.length>=2,'controlled targets '+points);
 const existing=camp.buildings.find(b=>b.type==='hall');if(!existing)camp.buildings.push({p:origin,type:'hall',tier:1,ruin:false});else existing.tier=1;
 L.connectTown(world,camp);
 const dirtSave=S.serialize(world),dirt=Array.from(map.road),dirtN=dirt.filter(v=>v===1).length;ck(dirtN>=8,'actual dirt route '+dirtN);
 const hall=camp.buildings.find(b=>b.type==='hall');hall.tier=3;L.connectTown(world,camp);
 const stoneSave=S.serialize(world),stone=Array.from(map.road),stoneN=stone.filter(v=>v===2).length;
 ck(stoneN>=8,'actual paving '+stoneN);ck(points.every(p=>map.road[p]===2),'every connected worksite has stone road');
 const all=[dirtSave,stoneSave];window.__roadFixtures=JSON.stringify(all);
 const branches=stone.map((v,p)=>v===2?W.neighbors(p).filter(q=>q>=0&&stone[q]===2).length:0);const junction=branches.findIndex(v=>v>=3);
 ck(junction>=0,'branching route');const target=junction;
 function show(n,zoom=38){const ww=S.restore(all[n]);replaceWorld(ww,0,false);view.setWorld(world);view.resize();view.focus(target);view.camera.scale=zoom;view.clampCamera();view.render({now:2200,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});return true;}
 function digest(n){show(n);const ca=window.__terrainProof,px=ca.getContext('2d').getImageData(0,0,ca.width,ca.height).data;let road=2166136261,other=2166136261,rt=0,ot=0;
 for(let y=0;y<ca.height;y++)for(let x=0;x<ca.width;x++){const p=Math.floor(y/8)*160+Math.floor(x/8),i=(y*ca.width+x)*4;if(world.map.road[p]){for(let c=0;c<3;c++)road=Math.imul(road^px[i+c],16777619)>>>0;rt++;}else{for(let c=0;c<3;c++)other=Math.imul(other^px[i+c],16777619)>>>0;ot++;}}
 return {road,other,rt,ot,roadData:hash(JSON.stringify(Array.from(world.map.road)))};
 }
 const dry=digest(0),paved=digest(1);
 ck(eq(natural,S.serialize(S.restore(natural)))&&all.every(raw=>eq(raw,S.serialize(S.restore(raw)))&&finite(JSON.parse(raw))),'v13 exact');
 window.__showBattle=()=>show(1);window.__showSail=()=>show(0);window.__showFish=()=>show(1);window.__showTrade=()=>show(1,18);window.__showIdle=()=>show(0,26);show(1);
 pre.textContent=JSON.stringify({ok:true,dirtN,stoneN,points,target,branch:branches[target],dry,paved,natural:hash(natural),dirtSave:hash(dirtSave),stoneSave:hash(stoneSave),cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),version:13,finite:true,roundtrip:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},250))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'132-浅滩通行地形辨识候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="road-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);
 const hookText=String(hook).replace('__NATURAL__',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')));
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 const pos='      terrain=document.createElement(\'canvas\');terrain.width=WIDTH*P;terrain.height=HEIGHT*P;';A.equal(h.split(pos).length,2);
 h=h.replace(pos,pos+'window.__terrainProof=terrain;');
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

