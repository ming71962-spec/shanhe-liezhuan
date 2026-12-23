const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const state=S.serialize(world),tileHash=hash(JSON.stringify(Array.from(world.map.tiles))),m=world.map,soft=new Set([S.T.grass,S.T.meadow,S.T.forest,S.T.hill,S.T.sand]);
 function show(x,y,scale){closeInspector();view.setWorld(world);view.resize();view.camera.x=x;view.camera.y=y;view.camera.scale=scale;view.clampCamera();view.render({now:performance.now(),speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});}
 show(43,62,26);const bitmap=window.__qaTerrain,data=bitmap.getContext('2d').getImageData(0,0,bitmap.width,bitmap.height).data;
 const diff=(x1,y1,x2,y2)=>{const a=(y1*bitmap.width+x1)*4,b=(y2*bitmap.width+x2)*4;return Math.abs(data[a]-data[b])+Math.abs(data[a+1]-data[b+1])+Math.abs(data[a+2]-data[b+2]);};
 const clean=p=>p>=0&&p<S.WIDTH*S.HEIGHT&&soft.has(m.tiles[p])&&!m.road[p]&&!m.burnt?.[p];
 const homo=new Set(),mix=new Set();
 for(let y=1;y<S.HEIGHT-1;y++)for(let x=1;x<S.WIDTH-1;x++){
   const p=S.index(x,y);if(!clean(p))continue;
   let all=true,same=true;
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const q=S.index(x+i,y+j);if(!clean(q))all=false;else if(m.tiles[q]!==m.tiles[p])same=false;}
   if(all){if(same)homo.add(p);else mix.add(p);}
 }
 ck(homo.size>100&&mix.size>100,'real homogeneous and mixed land cells');
 let hsum=0,hn=0,hin=0,hinN=0,bsum=0,bn=0,bmax=0;
 for(const p of homo){const x=S.xOf(p)*8,y=S.yOf(p)*8;
  if(homo.has(p+1)&&m.tiles[p]===m.tiles[p+1])for(let k=0;k<8;k++){hsum+=diff(x+7,y+k,x+8,y+k);hn++;}
  if(homo.has(p+S.WIDTH)&&m.tiles[p]===m.tiles[p+S.WIDTH])for(let k=0;k<8;k++){hsum+=diff(x+k,y+7,x+k,y+8);hn++;}
  for(let k=1;k<7;k++){hin+=diff(x+k,y+4,x+k+1,y+4);hinN++;hin+=diff(x+4,y+k,x+4,y+k+1);hinN++;}
 }
 for(const p of mix){const x=S.xOf(p)*8,y=S.yOf(p)*8;
  if(mix.has(p+1)&&m.tiles[p]!==m.tiles[p+1])for(let k=0;k<8;k++){const a=diff(x+7,y+k,x+8,y+k);bsum+=a;bn++;bmax=Math.max(bmax,a);}
  if(mix.has(p+S.WIDTH)&&m.tiles[p]!==m.tiles[p+S.WIDTH])for(let k=0;k<8;k++){const a=diff(x+k,y+7,x+k,y+8);bsum+=a;bn++;bmax=Math.max(bmax,a);}
 }
 let nonSoft=2166136261,mixed=2166136261,water=2166136261;for(let y=0;y<bitmap.height;y++)for(let x=0;x<bitmap.width;x++){
  const p=S.index(x>>3,y>>3),i=(y*bitmap.width+x)*4;for(let k=0;k<3;k++){const v=data[i+k];if(!soft.has(m.tiles[p]))nonSoft=Math.imul(nonSoft^v,16777619)>>>0;if(mix.has(p))mixed=Math.imul(mixed^v,16777619)>>>0;if(S.isWater(m.tiles[p]))water=Math.imul(water^v,16777619)>>>0;}
 }
 const crop=document.createElement('canvas');crop.width=17*8*4;crop.height=14*8*4;const cc=crop.getContext('2d');cc.imageSmoothingEnabled=false;cc.drawImage(bitmap,32*8,53*8,17*8,14*8,0,0,crop.width,crop.height);window.__flagCanvas=crop.toDataURL('image/png');
 window.__showBattle=()=>show(43,62,26);
 const after=S.serialize(world);ck(hash(state)===hash(after)&&JSON.stringify(canon(JSON.parse(state)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(after))))),'no terrain/state edits and v13');
 ck(finite([world.units,world.camps,world.boats,world.relations,world.warState,world.map.stock,world.map.capacity]),'finite core');
 const edit=[...homo].find(p=>m.tiles[p]===S.T.grass&&m.resource[p]===0&&world.camps.every(c=>Math.hypot(S.xOf(c.p)-S.xOf(p),S.yOf(c.p)-S.yOf(p))>12));
 ck(Number.isInteger(edit),'actual open grass brush cell');
 root.ShanheSandbox.terrain(world,'raise',[edit]);ck(m.tiles[edit]===S.T.hill,'real grass-to-hill brush');
 const fullHash=()=>{const t=window.__qaTerrain,d=t.getContext('2d').getImageData(0,0,t.width,t.height).data;let h=2166136261;for(const v of d)h=Math.imul(h^v,16777619)>>>0;return h;};
 view.render({now:performance.now(),speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const incremental=fullHash(),saved=S.serialize(world);replaceWorld(S.restore(saved),0,false);show(43,62,26);const complete=fullHash();
 ck(incremental===complete,'real grass-to-hill incremental equals full '+incremental+' '+complete);
 replaceWorld(S.restore(state),0,false);show(43,62,26);
 pre.textContent=JSON.stringify({ok:true,brush:{edit,incremental,complete},natural:hash(state),after:hash(after),tileHash,homo:homo.size,mix:mix.size,seam:hsum/hn,hn,interior:hin/hinN,mixedSeam:bsum/bn,bn,bmax,nonSoft,mixed,water,version:13,catalogue:hash(JSON.stringify(S.cardCatalog())),cards:S.cardCatalog().length});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [["before", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\179-自然草地连续底色候选\\山河列传.html"], ["after", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\180-陆地生态过渡细化候选\\山河列传.html"]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="ground180-'+mode+'">');
 const marker='    terrainUpdates();';A.equal(h.split(marker).length,2);h=h.replace(marker,marker+'\n    window.__qaTerrain=terrain;');
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}
