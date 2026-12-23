const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const start=S.serialize(world),camp=world.camps.find(c=>c.formed&&W.buildingPlot(world,c,'well')>=0);ck(camp,'real eligible well plot');
 const p=W.buildingPlot(world,camp,'well'),b={type:'well',p,tier:1};ck(S.isWalkable(world.map,p),'actual dry plot');
 W.clearForestTile(world,p);camp.buildings.push(b);world.map.revision++;
 const before=S.serialize(world),entity=root.ShanheObservation.structureAt(world,p);ck(entity?.building===b,'actual completed controlled well');
 function show(){closeInspector();view.setWorld(world);view.resize();view.focus(p);view.camera.scale=38;view.clampCamera();view.render({now:performance.now(),speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});}
 show();
 const rect=canvas.getBoundingClientRect(),screen=(dx,dy)=>({x:(S.xOf(p)+dx/8-view.camera.x)*view.camera.scale+rect.width/2,y:(S.yOf(p)+dy/8-view.camera.y)*view.camera.scale+rect.height/2});
 const hit=screen(4,5.5);ck(view.pickStructure(hit.x,hit.y)===p,'real well base pick');
 clearTool();mapClick(view.tileAt(hit.x,hit.y),hit);ck(selected?.kind==='building'&&selected.id===p&&document.querySelector('#inspector-content').innerText.includes('水井'),'actual game well inspector');
 const clicked=selected.id,heading=document.querySelector('#inspector-content h2')?.innerText;show();
 const sprite=document.createElement('canvas');sprite.width=32*8;sprite.height=26*8;const cx=sprite.getContext('2d');cx.imageSmoothingEnabled=false;
 cx.setTransform(8,0,0,8,(12-S.xOf(p)*8)*8,(13-S.yOf(p)*8)*8);window.__qaShape(cx,b,'#b5a072',0,null,false,null,null);
 const d=cx.getImageData(0,0,sprite.width,sprite.height).data;let minX=999,minY=999,maxX=-1,maxY=-1,solid=0;const colors=new Set();
 for(let y=0;y<sprite.height;y++)for(let x=0;x<sprite.width;x++){const i=(y*sprite.width+x)*4;if(d[i+3]<200)continue;solid++;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);colors.add([d[i],d[i+1],d[i+2]].join(','));}
 const visual={w:(maxX-minX+1)/8,h:(maxY-minY+1)/8,solid,colors:colors.size};
 const head=screen(4,-5);const highPick=view.pickStructure(head.x,head.y);
 if(window.__fixed)ck(visual.w>=11&&visual.h>=12&&highPick===p,'new recognisable taller well and real upper pick '+JSON.stringify({visual,highPick,p}));
 else ck(visual.h<11&&highPick!==p,'old low trough-like silhouette');
 window.__flagCanvas=sprite.toDataURL('image/png');window.__showBattle=show;
 const after=S.serialize(world);ck(hash(before)===hash(after)&&JSON.stringify(canon(JSON.parse(after)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(after))))),'read-only visual and v13');ck(finite([world.units,world.camps,world.boats,world.relations,world.warState,world.map.stock,world.map.capacity]),'finite core');
 pre.textContent=JSON.stringify({ok:true,natural:hash(start),state:hash(before),after:hash(after),camp:camp.id,p,clicked,heading,visual,highPick,version:13,finite:true,catalogue:hash(JSON.stringify(S.cardCatalog())),cards:S.cardCatalog().length});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [["before", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\168-岩山断崖与自然阴影候选\\山河列传.html"], ["after", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\169-水井像素辨识候选\\山河列传.html"]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="well169-'+mode+'">');
 const marker='    terrainUpdates();';A.equal(h.split(marker).length,2);h=h.replace(marker,marker+'\n    window.__qaShape=shapeBuilding;');
 h=h.replace('  function flashNews(){',()=> 'window.__fixed='+(mode==='after')+';('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}
