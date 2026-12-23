const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const natural=__NATURAL__;window.__naturalRaw=natural;document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
 const w=S.restore(natural);replaceWorld(w,0,false);view.setWorld(world);view.resize();
 const map=world.map,points=[];for(let p=0;p<map.tiles.length;p++)if(map.tiles[p]===S.T.ford&&S.isWalkable(map,p))points.push(p);
 ck(points.length>=3,'actual walkable ford '+points.length);
 const score=p=>S.settlementSim.neighbors(p).filter(q=>q>=0&&map.tiles[q]===S.T.ford).length;
 const target=points.slice().sort((a,b)=>score(b)-score(a)||S.distance(a,S.index(80,56))-S.distance(b,S.index(80,56)))[0];
 function show(zoom=38){view.focus(target);view.camera.scale=zoom;view.clampCamera();view.render({now:2200,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});return target;}
 show();const canvas=window.__terrainProof,px=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
 let ford=2166136261,other=2166136261,ft=0,ot=0;
 for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
  const p=Math.floor(y/8)*160+Math.floor(x/8),i=(y*canvas.width+x)*4;
  if(map.tiles[p]===S.T.ford){for(let c=0;c<3;c++)ford=Math.imul(ford^px[i+c],16777619)>>>0;ft++;}
  else{for(let c=0;c<3;c++)other=Math.imul(other^px[i+c],16777619)>>>0;ot++;}
 }
 const neighbors=S.settlementSim.neighbors(target);ck(neighbors.some(q=>q>=0&&map.tiles[q]===S.T.ford),'contiguous ford');
 ck(eq(natural,S.serialize(S.restore(natural)))&&finite(JSON.parse(natural)),'v13');
 const terrain=hash(JSON.stringify(Array.from(map.tiles))),roads=hash(JSON.stringify(Array.from(map.road)));
 window.__showBattle=()=>show(38);window.__showSail=()=>show(38);window.__showFish=()=>show(38);window.__showTrade=()=>show(18);window.__showIdle=()=>show(26);
 pre.textContent=JSON.stringify({ok:true,points:points.length,target,neighbors,ford,other,ft,ot,terrain,roads,natural:hash(natural),cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),version:13,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},250))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'131-国界近景减遮挡候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="ford-terrain-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);
 const hookText=String(hook).replace('__NATURAL__',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')));
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 const pos='      terrain=document.createElement(\'canvas\');terrain.width=WIDTH*P;terrain.height=HEIGHT*P;';A.equal(h.split(pos).length,2);
 h=h.replace(pos,pos+'window.__terrainProof=terrain;');
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}


