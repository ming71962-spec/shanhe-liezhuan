const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const state=S.serialize(world);window.__qaPoses=new Map();
 function show(p,scale=34){closeInspector();view.setWorld(world);view.resize();view.camera.x=S.xOf(p);view.camera.y=S.yOf(p);view.camera.scale=scale;view.clampCamera();view.render({now:performance.now(),speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});}
 const capture=id=>{const unit=world.units.find(u=>u.id===id);show(unit.p);const rec=window.__qaPoses.get(id);ck(rec,'actual pose '+id);return rec};
 const swimmer=capture(4),land=capture(6);
 ck(swimmer.options.swimming&&swimmer.options.cargo!=null&&swimmer.options.foodKind==='fish','actual swimming fish cargo');
 ck(!land.options.swimming&&!land.options.wading&&land.options.cargo!=null,'actual land cargo control');
 const unit=world.units.find(u=>u.id===4),ford=Array.from(world.map.tiles).findIndex(t=>t===S.T.ford);
 ck(ford>=0&&S.isWalkable(world.map,ford),'actual walkable ford');
 unit.p=unit.previous=ford;const wader=capture(4);
 ck(wader.options.wading&&!wader.options.swimming&&wader.options.cargo===swimmer.options.cargo&&wader.options.foodKind===swimmer.options.foodKind,'controlled real ford pose');
 const controlled=hash(S.serialize(world));
 const cases=[['NATURAL SWIM',swimmer],['REAL FORD / CONTROLLED',wader],['NATURAL LAND CONTROL',land]];
 const canvas=document.createElement('canvas');canvas.width=3*240;canvas.height=256;const c=canvas.getContext('2d');c.fillStyle='#52694e';c.fillRect(0,0,canvas.width,canvas.height);
 const rows=[];
 for(let i=0;i<cases.length;i++){
  const [label,{unit,color,options}]=cases[i];const sample=document.createElement('canvas');sample.width=32;sample.height=32;const sc=sample.getContext('2d');sc.imageSmoothingEnabled=false;sc.scale(2,2);
  window.__drawResident(sc,4,4,color,{...options,shadow:false,pickMask:true});
  const d=sc.getImageData(0,0,32,32).data,mask=Array.from({length:1024},(_,j)=>d[j*4+3]>=128?1:0);
  const components=[];for(let j=0;j<mask.length;j++){if(!mask[j])continue;mask[j]=0;const queue=[j];let n=0,minX=32,maxX=-1,minY=32,maxY=-1;for(let k=0;k<queue.length;k++){const p=queue[k],x=p%32,y=p>>5;n++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);for(const v of [x>0?p-1:-1,x<31?p+1:-1,y>0?p-32:-1,y<31?p+32:-1])if(v>=0&&mask[v]){mask[v]=0;queue.push(v)}}components.push({n,bounds:[minX,minY,maxX,maxY]})}
  const sx=i*240;c.imageSmoothingEnabled=false;c.drawImage(sample,4,4,24,24,sx+24,0,192,192);
  c.fillStyle='#e5e7bc';c.font='13px monospace';c.fillText(label,sx+6,210);c.fillText('ID '+unit.id+' '+options.foodKind,sx+6,230);
  rows.push({label,id:unit.id,swimming:options.swimming,wading:options.wading,cargo:options.cargo,foodKind:options.foodKind,facing:options.facing,components,rgbaHash:hash(Array.from(d).join(','))});
 }
 window.__flagCanvas=canvas.toDataURL('image/png');
 replaceWorld(S.restore(state),0,false);window.__showBattle=()=>show(world.units.find(u=>u.id===4).p,38);window.__showBattle();
 const final=S.serialize(world);ck(hash(state)===hash(final)&&JSON.stringify(canon(JSON.parse(state)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(final))))),'v13 natural state preserved');
 ck(finite([world.units,world.camps,world.boats,world.relations,world.warState,world.map.stock,world.map.capacity]),'finite');
 pre.textContent=JSON.stringify({ok:true,natural:hash(state),final:hash(final),controlled,ford,rows,version:13,catalogue:hash(JSON.stringify(S.cardCatalog())),cards:S.cardCatalog().length});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [["before","D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\182-居民面部朝向休息手势候选\\山河列传.html"],["after","D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\183-涉水搬运真实承托候选\\山河列传.html"]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="swim183-'+mode+'">');
 const marker='  function drawResidentSprite(';A.equal(h.split(marker).length,2);h=h.replace(marker,'  window.__drawResident=drawResident;\n'+marker);
 const anchor='      visual.sprite={unit,px:rx,py:ry,color,options:drawOptions,at:unit.p,previous:unit.previous,inside:unit.insideBuilding};';A.equal(h.split(anchor).length,2);h=h.replace(anchor,anchor+'\n      window.__qaPoses?.set(unit.id,visual.sprite);');
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}