const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const state=S.serialize(world),tileHash=hash(JSON.stringify(Array.from(world.map.tiles))),ford=Array.from(world.map.tiles).map((t,p)=>t===S.T.ford?p:-1).filter(p=>p>=0);
 const local=ford.filter(p=>S.xOf(p)>=50&&S.xOf(p)<=57&&S.yOf(p)>=56&&S.yOf(p)<=62);
 ck(ford.length===18&&local.length===9&&ford.every(p=>S.isWalkable(world.map,p)),'real ford crossing cells');
 const adjacent=new Set();for(const p of ford){const x=S.xOf(p),y=S.yOf(p);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(x+dx>=0&&x+dx<S.WIDTH&&y+dy>=0&&y+dy<S.HEIGHT)adjacent.add(S.index(x+dx,y+dy));}
 const nearWet=[...adjacent].filter(p=>world.map.tiles[p]===S.T.shallow||world.map.tiles[p]===S.T.sea);
 // Inspect the actual map walkability rather than guessing from a painted hue.
 const nearWalk=nearWet.filter(p=>S.isWalkable(world.map,p)).length;
 function show(x,y,scale){closeInspector();view.setWorld(world);view.resize();view.camera.x=x;view.camera.y=y;view.camera.scale=scale;view.clampCamera();view.render({now:performance.now(),speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});}
 show(53.5,59.5,38);const bitmap=window.__qaTerrain,d=bitmap.getContext('2d').getImageData(0,0,bitmap.width,bitmap.height).data;
 const rgb=(x,y)=>{const i=(y*bitmap.width+x)*4;return [d[i],d[i+1],d[i+2]]};
 const diff=(a,b)=>a.reduce((t,v,i)=>t+Math.abs(v-b[i]),0);
 let internal=0,seam=0,interN=0,seamN=0,outer=0,outerN=0,ff=2166136261,non=2166136261,unrelated=2166136261;const palette=new Set();
 for(const p of local){const x=S.xOf(p)*8,y=S.yOf(p)*8;for(let j=0;j<8;j++)for(let i=0;i<8;i++){
  palette.add(rgb(x+i,y+j).join(','));
  if(i<7){internal+=diff(rgb(x+i,y+j),rgb(x+i+1,y+j));interN++;}
  if(j<7){internal+=diff(rgb(x+i,y+j),rgb(x+i,y+j+1));interN++;}
  if(i===7&&world.map.tiles[p+1]===S.T.ford){seam+=diff(rgb(x+i,y+j),rgb(x+i+1,y+j));seamN++;}
  if(j===7&&world.map.tiles[p+S.WIDTH]===S.T.ford){seam+=diff(rgb(x+i,y+j),rgb(x+i,y+j+1));seamN++;}
 }}
 for(let y=0;y<bitmap.height;y++)for(let x=0;x<bitmap.width;x++){
  const p=S.index(x>>3,y>>3),i=(y*bitmap.width+x)*4,f=world.map.tiles[p]===S.T.ford;
  for(let j=0;j<3;j++){const v=d[i+j];if(f)ff=Math.imul(ff^v,16777619)>>>0;else {non=Math.imul(non^v,16777619)>>>0;if(!adjacent.has(p))unrelated=Math.imul(unrelated^v,16777619)>>>0;}}
 }
 const crop=document.createElement('canvas');crop.width=11*8*6;crop.height=9*8*6;const cc=crop.getContext('2d');cc.imageSmoothingEnabled=false;cc.drawImage(bitmap,48*8,55*8,11*8,9*8,0,0,crop.width,crop.height);window.__flagCanvas=crop.toDataURL('image/png');
 window.__showBattle=()=>show(53.5,59.5,38);window.__showOverview=()=>show(53.5,59.5,18);
 const after=S.serialize(world);ck(hash(state)===hash(after)&&JSON.stringify(canon(JSON.parse(state)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(after))))),'state and v13');ck(finite([world.units,world.camps,world.boats,world.relations,world.warState,world.map.stock,world.map.capacity]),'finite core');
 const edit=local[0];ck(world.map.tiles[edit]===S.T.ford,'actual ford before brush');
 root.ShanheSandbox.terrain(world,'dredge',[edit]);ck(world.map.tiles[edit]===S.T.shallow,'actual dredge to shallow');
 const fullHash=()=>{const t=window.__qaTerrain,d=t.getContext('2d').getImageData(0,0,t.width,t.height).data;let h=2166136261;for(const v of d)h=Math.imul(h^v,16777619)>>>0;return h;};
 view.render({now:performance.now(),speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const incremental=fullHash(),saved=S.serialize(world);replaceWorld(S.restore(saved),0,false);show(53.5,59.5,38);const complete=fullHash();
 ck(incremental===complete,'real shallow brush local refresh equals full repaint '+incremental+' '+complete);
 replaceWorld(S.restore(state),0,false);show(53.5,59.5,38);
 pre.textContent=JSON.stringify({ok:true,natural:hash(state),after:hash(after),tileHash,ford:ford.length,local:local.length,nearWet:nearWet.length,nearWalk,ff,non,unrelated,brush:{edit,incremental,complete},metrics:{internal:internal/interN,seam:seam/seamN,seamN,palette:palette.size},version:13,catalogue:hash(JSON.stringify(S.cardCatalog())),cards:S.cardCatalog().length});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [["before", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\175-浅滩自然水底候选\\山河列传.html"], ["after", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\176-浅滩水深自然过渡候选\\山河列传.html"]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="ford175-'+mode+'">');
 const marker='    terrainUpdates();';A.equal(h.split(marker).length,2);h=h.replace(marker,marker+'\n    window.__qaTerrain=terrain;');
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}
