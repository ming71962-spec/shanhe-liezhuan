const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,B=root.ShanheSandbox,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=S.serialize(world),camp=world.camps[0],fires=[];
 for(const p of [S.index(46,64),S.index(47,64),S.index(46,65),S.index(47,65)])if(B.ignite(world,p))fires.push(p);
 ck(fires.length>=3,'actual neighbouring fires');world.map.fire[fires.at(-1)]=4;world.map.fireRevision++;
 const state=S.serialize(world);ck(B.activeFires(world.map).filter(p=>fires.includes(p)).length===fires.length,'real active map fire');
 function show(scale=38){closeInspector();view.setWorld(world);view.resize();view.camera.x=47;view.camera.y=65;view.camera.scale=scale;view.clampCamera();view.render({now:460,speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});}
 show(38);
 const {fireBody,fireTongues,distantFireSprite,pixel}=window.__qaWildFire;
 const proof=document.createElement('canvas');proof.width=16*6*4;proof.height=20*2*4;const dc=proof.getContext('2d');dc.imageSmoothingEnabled=false;
 const samples=[];for(let shape=0;shape<3;shape++)for(const lift of [0,2])for(const mirror of [false,true]){
   const c=document.createElement('canvas');c.width=16;c.height=20;const g=c.getContext('2d');g.scale(2,2);
   fireBody((a,b,w,h,color)=>pixel(g,4+(mirror?-a-w:a),9+b,w,h,color),fireTongues[shape],lift);
   const direct=g.getImageData(0,0,16,20).data,atlas=distantFireSprite(fireTongues[shape],lift,mirror),ad=atlas.getContext('2d').getImageData(0,0,16,20).data;
   ck(direct.every((v,i)=>v===ad[i]),'actual atlas and direct paint equal');
   let solid=0,bright=0,hh=2166136261;for(let i=0;i<direct.length;i+=4){if(direct[i+3]>=200)solid++;if(direct[i]>220&&direct[i+1]>125&&direct[i+3]>=200)bright++;for(let k=0;k<4;k++)hh=Math.imul(hh^direct[i+k],16777619)>>>0;}
   samples.push({shape,lift,mirror,solid,bright,hash:hh});
   const col=shape*2+Number(mirror),row=lift===0?0:1;dc.drawImage(c,col*64,row*80,64,80);
 }
 ck(samples.length===12&&samples.every(a=>a.solid>0&&a.bright>0),'twelve actual orientations');
 for(let shape=0;shape<3;shape++)ck(samples.find(s=>s.shape===shape&&!s.mirror&&s.lift===2).solid<samples.find(s=>s.shape===shape&&!s.mirror&&s.lift===0).solid,'low fuel visually diminishes');
 // Sample the actual ground renderer only, so neighbour seams and
 // non-burning ground cannot be confused with flames/smoke on the map.
 const x0=45,y0=63;
 const sampleFloor=()=>{
   const c=document.createElement('canvas');c.width=c.height=32;
   const g=c.getContext('2d');g.translate(-x0*8,-y0*8);g.imageSmoothingEnabled=false;
   const actual=B.activeFires(world.map);for(const p of actual)if(S.xOf(p)>=x0&&S.xOf(p)<x0+4&&S.yOf(p)>=y0&&S.yOf(p)<y0+4)window.__qaWildFire.fireFloor(g,p,W.neighbors);
   const d=g.getImageData(0,0,32,32).data,alpha=(x,y)=>d[((y-y0*8)*32+x-x0*8)*4+3];
   let overlap=0,seam=0,pairs=0,painted=0;for(let y=y0*8;y<(y0+4)*8;y++)for(let x=x0*8;x<(x0+4)*8;x++){
     if(alpha(x,y)){painted++;if(!world.map.fire[S.index(x>>3,y>>3)])overlap++;}
   }
   for(const p of actual){
    if(S.xOf(p)<x0||S.xOf(p)>=x0+3||S.yOf(p)<y0||S.yOf(p)>=y0+3)continue;
    if(world.map.fire[p+1]){pairs++;for(let k=0;k<8;k++)if(alpha(S.xOf(p)*8+7,S.yOf(p)*8+k)>0&&alpha(S.xOf(p)*8+8,S.yOf(p)*8+k)>0)seam++;}
    if(world.map.fire[p+S.WIDTH]){pairs++;for(let k=0;k<8;k++)if(alpha(S.xOf(p)*8+k,S.yOf(p)*8+7)>0&&alpha(S.xOf(p)*8+k,S.yOf(p)*8+8)>0)seam++;}
   }
   const proof=document.createElement('canvas');proof.width=proof.height=256;const pc=proof.getContext('2d');pc.imageSmoothingEnabled=false;pc.drawImage(c,0,0,256,256);
   return {overlap,seam,pairs,painted,png:proof.toDataURL('image/png')};
 };
 const floor=sampleFloor();ck(floor.overlap===0&&floor.pairs>=4,'only actual fire cells painted');
 if(window.__fixed)ck(floor.seam>=floor.pairs*6,'actual burning neighbours visually join '+JSON.stringify(floor).slice(0,160));
 else ck(floor.seam===0,'old disconnected fire ground squares');
 window.__flagCanvas=floor.png;delete floor.png;
 window.__showBattle=()=>show(38);
 const after=S.serialize(world);ck(hash(state)===hash(after)&&JSON.stringify(canon(JSON.parse(after)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(after))))),'readonly visual and v13');
 ck(finite([world.units,world.camps,world.boats,world.relations,world.warState,world.map.stock,world.map.capacity]),'finite core');
 const extinguished=fires.at(-1);world.laws.fireSpread=false;world.map.fire[extinguished]=1;world.map.fireRevision++;B.tickFire(world);
 ck(world.map.fire[extinguished]===0&&!B.activeFires(world.map).includes(extinguished),'actual fire expires');
 const floorAfter=sampleFloor();ck(floorAfter.overlap===0&&floorAfter.painted<floor.painted,'expired true fire no longer paints ground overlay');
 const expiration={p:extinguished,painted:floorAfter.painted,overlap:floorAfter.overlap};
 replaceWorld(S.restore(state),0,false);show(38);

 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),state:hash(state),after:hash(after),fires:fires.map(p=>({p,fuel:world.map.fire[p]})),samples,floor,expiration,atlas:window.__qaWildFire.distantFireArt.size,version:13,finite:true,catalogue:hash(JSON.stringify(S.cardCatalog())),cards:S.cardCatalog().length});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [["before", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\173-野火自然焰形候选\\山河列传.html"], ["after", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\174-连续火场地被候选\\山河列传.html"]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="wild173-'+mode+'">');
 const marker='    terrainUpdates();';A.equal(h.split(marker).length,2);h=h.replace(marker,marker+'\n    window.__qaWildFire={fireBody,fireTongues,distantFireSprite,distantFireArt,pixel,fireFloor,wildfire};');
 h=h.replace('  function flashNews(){',()=> 'window.__fixed='+(mode==='after')+';('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}
