const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const state=S.serialize(world);window.__qaPoses=new Map();
 function show(x,y,scale){closeInspector();view.setWorld(world);view.resize();view.camera.x=x;view.camera.y=y;view.camera.scale=scale;view.clampCamera();view.render({now:performance.now(),speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});}
 for(const c of world.camps) show(S.xOf(c.p),S.yOf(c.p),20);
 for(const unit of world.units)if(!window.__qaPoses.has(unit.id)&&unit.hp>0&&unit.insideBuilding==null)show(S.xOf(unit.p),S.yOf(unit.p),38);
 const poses=[...window.__qaPoses.values()].sort((a,b)=>a.unit.id-b.unit.id);
 ck(poses.length>=8,'actual resident poses '+poses.length);
 const canvas=document.createElement('canvas');canvas.width=6*128;canvas.height=Math.ceil(poses.length/6)*144;
 const c=canvas.getContext('2d');c.fillStyle='#52694e';c.fillRect(0,0,canvas.width,canvas.height);
 const rows=[];
 for(let i=0;i<poses.length;i++){
  const record=poses[i],{unit,color,options}=record;
  const sample=document.createElement('canvas');sample.width=192;sample.height=192;const sc=sample.getContext('2d');sc.imageSmoothingEnabled=false;sc.scale(12,12);
  window.__drawResident(sc,4,4,color,{...options,shadow:false});
  const d=sc.getImageData(0,0,192,192).data;
  const px=Array.from({length:192*192},(_,j)=>d[j*4+3]>0?1:0);let minX=192,maxX=-1,minY=192,maxY=-1,solid=0;const colors=new Set();
  for(let j=0;j<px.length;j++)if(px[j]){const x=j%192,y=Math.floor(j/192);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);solid++;colors.add([d[j*4],d[j*4+1],d[j*4+2],d[j*4+3]].join(','));}
  const sx=(i%6)*128,sy=Math.floor(i/6)*144;
  c.imageSmoothingEnabled=false;c.drawImage(sample,24,24,144,144,sx+16,sy+2,96,96);
  c.fillStyle='#e5e7bc';c.font='12px monospace';c.fillText('ID '+unit.id+' '+(unit.task?.type??'idle'),sx+4,sy+115);c.fillText((options.weapon??options.cargo??options.tool??'civilian')+'',sx+4,sy+131);
  rows.push({id:unit.id,task:unit.task?.type??null,child:options.child,weapon:options.weapon,cargo:options.cargo??null,tool:options.tool??null,nap:options.napping,coat:color,solid,bounds:[minX,minY,maxX,maxY],colors:colors.size});
 }
 window.__flagCanvas=canvas.toDataURL('image/png'); window.__showBattle=()=>show(S.xOf(world.camps[0].p),S.yOf(world.camps[0].p),28);
 window.__showBattle();const after=S.serialize(world);
 ck(hash(state)===hash(after)&&JSON.stringify(canon(JSON.parse(state)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(after))))),'same state and v13');
 ck(finite([world.units,world.camps,world.boats,world.relations,world.warState,world.map.stock,world.map.capacity]),'finite');
 pre.textContent=JSON.stringify({ok:true,natural:hash(state),after:hash(after),rows,version:13,catalogue:hash(JSON.stringify(S.cardCatalog())),cards:S.cardCatalog().length});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [["before","D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\181-居民衣袍立体轮廓候选\\山河列传.html"],["after","D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\182-居民面部朝向休息手势候选\\山河列传.html"]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="resident182-'+mode+'">');
 const marker='  function drawResidentSprite(';A.equal(h.split(marker).length,2);h=h.replace(marker,'  window.__drawResident=drawResident;\n'+marker);
 const anchor='      visual.sprite={unit,px:rx,py:ry,color,options:drawOptions,at:unit.p,previous:unit.previous,inside:unit.insideBuilding};';A.equal(h.split(anchor).length,2);h=h.replace(anchor,anchor+'\n      window.__qaPoses?.set(unit.id,visual.sprite);');
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}