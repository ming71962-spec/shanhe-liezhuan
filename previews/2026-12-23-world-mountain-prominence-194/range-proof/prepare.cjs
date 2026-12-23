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
 const realPeaks=window.__qaMountainPeaks,painted=realPeaks.filter(m=>m.art),artRefs=painted.map(m=>m.art);
 const grass=S.index(70,9);
 const changedGround=Array.from(world.map.tiles).findIndex((t,p)=>t===S.T.grass&&S.xOf(p)<20&&S.yOf(p)<32&&!world.map.resource[p]);
 ck(changedGround>=0,'actual grass');
 const rev=world.map.revision,groundBefore=world.map.tiles[changedGround];
 root.ShanheSandbox.terrain(world,'raise',[changedGround]);
 ck(world.map.tiles[changedGround]!==groundBefore&&world.map.tiles[changedGround]!==S.T.rock&&world.map.revision>rev,'actual grass brush');
 view.render({now:performance.now(),speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const postPeaks=window.__qaMountainPeaks,existing=painted.filter((m,i)=>postPeaks.includes(m)&&m.art===artRefs[i]).length;
 const cacheProof={p:changedGround,before:groundBefore,after:world.map.tiles[changedGround],revision:[rev,world.map.revision],painted:painted.length,existing,same:realPeaks===postPeaks};
 ck(painted.length>0,'actual cached visible art');
 replaceWorld(S.restore(before),0,false);show(34.5,48.2,38);
 const edited=S.index(33,46);ck(world.map.tiles[edited]===S.T.rock,'real corner rock');
 root.ShanheSandbox.terrain(world,'dredge',[edited]);ck(world.map.tiles[edited]===S.T.shallow,'actual terrain brush');
 const fullHash=()=>{const t=window.__qaTerrain,d=t.getContext('2d').getImageData(0,0,t.width,t.height).data;let h=2166136261;for(const v of d)h=Math.imul(h^v,16777619)>>>0;return h;};
 view.render({now:performance.now(),speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const incremental=fullHash(),editRaw=S.serialize(world),editPeaks=JSON.stringify((window.__qaMountainPeaks??[]).map(m=>[m.p,m.left,m.right,m.h,m.y]));
 replaceWorld(S.restore(editRaw),0,false);show(34.5,48.2,38);
 const complete=fullHash(),fullPeaks=JSON.stringify((window.__qaMountainPeaks??[]).map(m=>[m.p,m.left,m.right,m.h,m.y]));ck(editPeaks===fullPeaks,'incremental peak anchors equal full');ck(incremental===complete,'incremental and full terrain repaint equal '+incremental+' '+complete);
 const editProof={p:edited,incremental,complete,terrain:world.map.tiles[edited]};
 replaceWorld(S.restore(before),0,false);show(34.5,48.2,38);

 const occlusion={};
 // Choose a real walkable tile behind a real projected opaque summit, not a fabricated screen hit.
 show(34.5,48.2,38);
 const rect=canvas.getBoundingClientRect();
 const xy=p=>({x:rect.width/2+(S.xOf(p)+.5-view.camera.x)*view.camera.scale,y:rect.height/2+(S.yOf(p)+.5-view.camera.y)*view.camera.scale});
 let behind=null,anchor=null;
 for(const m of window.__qaMountainPeaks??[]){
   if(!m.art||S.xOf(m.p)<29||S.xOf(m.p)>39)continue;
   const {canvas:art,l,t}=m.art,d=art.getContext('2d').getImageData(0,0,art.width,art.height).data;
   for(let yy=Math.max(0,Math.floor(t/8));yy<S.yOf(m.p);yy++)for(let xx=Math.floor(l/8);xx<Math.ceil((l+art.width)/8);xx++){
     const p=S.index(xx,yy);
     if(!S.isWalkable(world.map,p)||S.isWater(world.map.tiles[p])||world.map.resource[p]||world.map.tiles[p]===S.T.forest)continue;
     const ix=Math.floor((xx+.5)*8-l),iy=Math.floor((yy+.5)*8-t);
     if(ix<0||iy<0||ix>=art.width||iy>=art.height||d[(iy*art.width+ix)*4+3]<200)continue;
     const s=xy(p);if(s.x<10||s.x>rect.width-10||s.y<10||s.y>rect.height-10)continue;
     behind=p;anchor=m.p;break;
   }
   if(behind!=null)break;
 }
 ck(behind!=null,'real dry tile behind opaque peak');
 const u=world.units.find(u=>u.id===2);S.settlementSim.interrupt(world,u);u.p=u.previous=u.priorTile=behind;u.insideBuilding=null;u.trip=null;u.embarked=null;
 show(34.5,48.2,38);const click=xy(behind),unit=view.pick(click.x,click.y),mountain=view.pickFrontMountain?.(click.x,click.y)??null;
 const front=view.pickFrontEntity(unit,null,null,null,mountain);
 tool=null;attackPicker=null;mapClick(behind,click);
 occlusion.behind={behind,anchor,unit:unit?.id??null,mountain:mountain?.p??null,front:front?.kind??null,selected:selected?.kind??null};
 let open=null;
 for(let yy=50;yy<53;yy++)for(let xx=31;xx<39;xx++){
   const p=S.index(xx,yy),point=xy(p);
   if(S.isWalkable(world.map,p)&&!S.isWater(world.map.tiles[p])&&world.map.tiles[p]!==S.T.forest&&!world.map.resource[p]&&!view.pickFrontMountain?.(point.x,point.y)){open=p;break}
 }
 ck(open!=null,'real open control');u.p=u.previous=u.priorTile=open;show(34.5,48.2,38);const c=xy(open);occlusion.control={p:open,unit:view.pick(c.x,c.y)?.id??null};
 ck(occlusion.control.unit===2,'front control resident still selectable');
 if(view.pickFrontMountain)ck(occlusion.behind.unit===null&&occlusion.behind.front==='mountain'&&occlusion.behind.selected!== 'unit','mountain occlusion actual selection');
 else ck(occlusion.behind.unit===2,'previous projected mountain click passed through');
 replaceWorld(S.restore(before),0,false);show(34.5,48.2,38);
 
 window.__showBattle=()=>show(34.5,48.2,38);window.__showOverview=()=>show(35,49,18);window.__showRange2=()=>show(135,36,34);window.__showRange3=()=>show(73,94,34);
 pre.textContent=JSON.stringify({ok:true,natural:hash(before),after:hash(after),terrainHash,rocks:rock.length,valley:valley.length,peakInfo,occlusion,cacheProof,counts,minRock:Math.min(...perRock),totalRockPixels:perRock.reduce((a,b)=>a+b,0),non,unrelated,rockHash,pass,passStone,editProof,version:13,finite:true,catalogue:hash(JSON.stringify(S.cardCatalog())),cards:S.cardCatalog().length});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [["before", process.argv[2]], ["after", process.argv[3]]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="mountain194-'+mode+'">');
 const marker='    terrainUpdates();';A.equal(h.split(marker).length,2);h=h.replace(marker,marker+'\n    window.__qaTerrain=terrain;window.__qaRockRamps=rockRamps;');
 const pm='    refreshMountainPeaks();';if(h.includes(pm))h=h.replace(pm,pm+'\n    window.__qaMountainPeaks=mountainPeaks;');
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}
