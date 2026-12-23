const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const before=S.serialize(world),terrainHash=hash(JSON.stringify(Array.from(world.map.tiles))),P=8;
 ck(finite([world.units,world.camps,world.boats,world.relations,world.warState,world.map.stock,world.map.capacity]),'core finite');
 const rock=Array.from(world.map.tiles).map((t,p)=>t===S.T.rock?p:-1).filter(p=>p>=0);
 const valley=[];for(let y=46;y<=49;y++)for(const x of [32,37])if(S.isWalkable(world.map,S.index(x,y)))valley.push(S.index(x,y));
 ck(rock.length===175&&rock.every(p=>!S.isWalkable(world.map,p))&&valley.length>=6,'actual rock and narrow pass');
 const groups=[[29,47,31,49],[33,46,36,49],[38,46,39,49]].map(([x1,y1,x2,y2])=>{
  const cells=rock.filter(p=>S.xOf(p)>=x1&&S.xOf(p)<=x2&&S.yOf(p)>=y1&&S.yOf(p)<=y2);return {cells,bounds:[x1,y1,x2,y2]};
 });
 ck(groups.map(g=>g.cells.length).join(',')==='8,16,7','real cluster shapes');
 function show(x,y,scale){view.setWorld(world);view.resize();view.camera.x=x;view.camera.y=y;view.camera.scale=scale;view.clampCamera();view.render({now:performance.now(),speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});}
 show(34.5,48.2,38);
 const bitmap=window.__qaTerrain, data=bitmap.getContext('2d').getImageData(0,0,bitmap.width,bitmap.height).data;
 const rgb=(x,y)=>{const p=(y*bitmap.width+x)*4;return [data[p],data[p+1],data[p+2]]};
 const ramp=new Map();for(const group of window.__qaRockRamps)for(let i=0;i<group.length;i++){const v=parseInt(group[i].slice(1),16);ramp.set([(v>>16)&255,(v>>8)&255,v&255].join(','),i);}
 const counts=groups.map(g=>{
   let pixels=0,dark=0,light=0,edge=0,outer=0,edgeStone=0;const shades=new Set();
   for(const p of g.cells){const x=S.xOf(p),y=S.yOf(p);
     for(let sy=0;sy<8;sy++)for(let sx=0;sx<8;sx++){
       const col=rgb(x*8+sx,y*8+sy).join(','),k=ramp.get(col);
       if(k!=null){pixels++;shades.add(col);if(k<=2)dark++;if(k>=4)light++;}
       const exposed=[[sx===0,x-1,y],[sx===7,x+1,y],[sy===0,x,y-1],[sy===7,x,y+1]].some(([at,nx,ny])=>at&&world.map.tiles[S.index(nx,ny)]!==S.T.rock);
       if(exposed){outer++;if(k!=null)edgeStone++;}
     }
   }
   return {bounds:g.bounds,cells:g.cells.length,pixels,dark,light,outer,edgeStone,shades:shades.size};
 });
 const perRock=rock.map(p=>{let n=0;for(let j=0;j<8;j++)for(let i=0;i<8;i++)if(ramp.has(rgb(S.xOf(p)*8+i,S.yOf(p)*8+j).join(',')))n++;return n;});ck(Math.min(...perRock)>=22,'every actual rock tile retains visible rock');
 let non=2166136261,unrelated=2166136261,rockHash=2166136261,pass=2166136261,passStone=0;
 const near=new Set();for(const p of rock){const x=S.xOf(p),y=S.yOf(p);for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(x+i>=0&&x+i<S.WIDTH&&y+j>=0&&y+j<S.HEIGHT)near.add(S.index(x+i,y+j));}
 const valleySet=new Set(valley);for(let y=0;y<bitmap.height;y++)for(let x=0;x<bitmap.width;x++){
   const p=S.index(x>>3,y>>3),i=(y*bitmap.width+x)*4,stone=world.map.tiles[p]===S.T.rock;
   for(let j=0;j<3;j++){const v=data[i+j];if(stone)rockHash=Math.imul(rockHash^v,16777619)>>>0;else{non=Math.imul(non^v,16777619)>>>0;if(!near.has(p))unrelated=Math.imul(unrelated^v,16777619)>>>0;if(valleySet.has(p))pass=Math.imul(pass^v,16777619)>>>0;}}
   if(valleySet.has(p)&&ramp.has([data[i],data[i+1],data[i+2]].join(',')))passStone++;
 }
 const peaks=window.__qaMountainPeaks??[];ck(!peaks.length||peaks.every(m=>world.map.tiles[m.p]===S.T.rock&&m.right>m.left&&m.h>=8),'actual peaks anchored to rock'); const peakInfo=peaks.map(m=>({p:m.p,left:m.left,right:m.right,h:m.h,y:m.y})); const crop=document.createElement('canvas');crop.width=13*8*6;crop.height=8*8*6;const cc=crop.getContext('2d');cc.imageSmoothingEnabled=false;cc.drawImage(bitmap,28*8,44*8,13*8,8*8,0,0,crop.width,crop.height);window.__terrainCrop=crop.toDataURL('image/png');const shot=document.createElement('canvas');shot.width=canvas.width;shot.height=Math.min(canvas.height,430);const sc=shot.getContext('2d');sc.imageSmoothingEnabled=false;sc.drawImage(canvas,0,Math.max(0,(canvas.height-shot.height)/2),shot.width,shot.height,0,0,shot.width,shot.height);window.__flagCanvas=shot.toDataURL('image/png');
 const after=S.serialize(world);ck(hash(before)===hash(after)&&JSON.stringify(canon(JSON.parse(after)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(after))))),'render unchanged and v13');
 // A real terrain brush must refresh the affected cliff and ground
 // contact exactly as a full reload. No private/user save is involved.
 const edited=S.index(33,46);ck(world.map.tiles[edited]===S.T.rock,'real corner rock');
 root.ShanheSandbox.terrain(world,'dredge',[edited]);ck(world.map.tiles[edited]===S.T.shallow,'actual terrain brush');
 const fullHash=()=>{const t=window.__qaTerrain,d=t.getContext('2d').getImageData(0,0,t.width,t.height).data;let h=2166136261;for(const v of d)h=Math.imul(h^v,16777619)>>>0;return h;};
 view.render({now:performance.now(),speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const incremental=fullHash(),editRaw=S.serialize(world),editPeaks=JSON.stringify((window.__qaMountainPeaks??[]).map(m=>[m.p,m.left,m.right,m.h,m.y]));
 replaceWorld(S.restore(editRaw),0,false);show(34.5,48.2,38);
 const complete=fullHash(),fullPeaks=JSON.stringify((window.__qaMountainPeaks??[]).map(m=>[m.p,m.left,m.right,m.h,m.y]));ck(editPeaks===fullPeaks,'incremental peak anchors equal full');ck(incremental===complete,'incremental and full terrain repaint equal '+incremental+' '+complete);
 const editProof={p:edited,incremental,complete,terrain:world.map.tiles[edited]};
 replaceWorld(S.restore(before),0,false);show(34.5,48.2,38);
 window.__showBattle=()=>show(34.5,48.2,38);window.__showOverview=()=>show(35,49,18);
 pre.textContent=JSON.stringify({ok:true,natural:hash(before),after:hash(after),terrainHash,rocks:rock.length,valley:valley.length,peakInfo,counts,minRock:Math.min(...perRock),totalRockPixels:perRock.reduce((a,b)=>a+b,0),non,unrelated,rockHash,pass,passStone,editProof,version:13,finite:true,catalogue:hash(JSON.stringify(S.cardCatalog())),cards:S.cardCatalog().length});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [["before", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\190-真实船舶命中沉没候选\\山河列传.html"], ["after", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\191-山体连贯高差光影候选\\山河列传.html"]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="mountain191-'+mode+'">');
 const marker='    terrainUpdates();';A.equal(h.split(marker).length,2);h=h.replace(marker,marker+'\n    window.__qaTerrain=terrain;window.__qaRockRamps=rockRamps;');
 const pm='    refreshMountainPeaks();';if(h.includes(pm))h=h.replace(pm,pm+'\n    window.__qaMountainPeaks=mountainPeaks;');
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}
