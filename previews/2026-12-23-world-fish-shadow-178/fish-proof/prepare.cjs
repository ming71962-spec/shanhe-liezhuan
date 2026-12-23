const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const state=S.serialize(world);
 function show(x,y,now){closeInspector();view.setWorld(world);view.resize();view.camera.x=x/8;view.camera.y=y/8;view.camera.scale=38;view.clampCamera();view.render({now,speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});}
 show(S.xOf(world.camps[0].p)*8,S.yOf(world.camps[0].p)*8,0);
 const {fishLayer,fish}=window.__qaFish;ck(fish.length>0&&fish.length<=24,'actual bounded decorative fish');
 const wet=(x,y)=>{const tx=Math.floor(x/8),ty=Math.floor(y/8);return tx>=0&&ty>=0&&tx<S.WIDTH&&ty<S.HEIGHT&&S.isWater(world.map.tiles[S.index(tx,ty)]);};
 const q=v=>Math.round(v*2)/2,candidates=[];let first=null;
 outer:for(let now=0;now<180000;now+=120)for(let id=0;id<fish.length;id++){
   const f=fish[id],a=now/1000*f.speed+f.phase,fx=f.x+Math.cos(a)*f.rx,fy=f.y+Math.sin(a*1.4)*f.ry;
   if(!wet(fx,fy))continue;
   const px=q(fx),py=q(fy),dir=Math.sin(a)>0?-1:1,wag=Math.sin(now/1000*5.5+f.phase)>0?.5:0;
   const rects=[[px-1,py,2,1],[px+(dir>0?-2:1),py+wag,1,.5]];
   let spill=0;for(const [x,y,w,h] of rects)for(let sy=0;sy<h;sy+=.5)for(let sx=0;sx<w;sx+=.5)if(!wet(x+sx+.25,y+sy+.25))spill++;
   if(spill){candidates.push({id,now,fx,fy,spill,dir});if(candidates.length>=8)break outer;}
 }
 ck(candidates.length>=1,'found actual generated fish touching bank');
 const sample=candidates[0];show(sample.fx,sample.fy,sample.now);
 const sampleLayer=(candidate)=>{
   const x0=Math.floor(candidate.fx)-7,y0=Math.floor(candidate.fy)-6;
   const c=document.createElement('canvas');c.width=28;c.height=24;
   const g=c.getContext('2d');g.setTransform(2,0,0,2,-x0*2,-y0*2);g.imageSmoothingEnabled=false;
   window.__qaFish.fishLayer(g,candidate.now);
   const pixels=g.getImageData(0,0,c.width,c.height).data;let dry=0,water=0,colors=new Set();
   for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;if(!pixels[i+3])continue;
     if(wet(x0+(x+.5)/2,y0+(y+.5)/2))water++;else dry++;
     colors.add([pixels[i],pixels[i+1],pixels[i+2],pixels[i+3]].join(','));
   }
   const out=document.createElement('canvas');out.width=c.width*8;out.height=c.height*8;
   const cc=out.getContext('2d');cc.imageSmoothingEnabled=false;
   cc.drawImage(window.__qaFish.terrain,x0,y0,14,12,0,0,out.width,out.height);cc.drawImage(c,0,0,out.width,out.height);
   return {dry,water,colors:colors.size,png:out.toDataURL('image/png')};
 };
 const results=[];for(const f of candidates){show(f.fx,f.fy,f.now);const res=sampleLayer(f);if(!results.length)window.__flagCanvas=res.png;delete res.png;results.push({...f,...res});}
 ck(results.every(r=>r.water>0),'actual wet visible fish');
 if(window.__fixed)ck(results.every(r=>r.dry===0),'actual fish shadow never paints on land');
 else ck(results.some(r=>r.dry>0),'old actual fish stripe leaks onto land');
 show(sample.fx,sample.fy,sample.now);window.__showBattle=()=>show(sample.fx,sample.fy,sample.now);
 const after=S.serialize(world);ck(hash(state)===hash(after)&&JSON.stringify(canon(JSON.parse(after)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(after))))),'same real state + v13');
 ck(finite([world.units,world.camps,world.boats,world.relations,world.warState,world.map.stock,world.map.capacity]),'finite core');
 pre.textContent=JSON.stringify({ok:true,natural:hash(state),after:hash(after),fish:fish.length,results,version:13,catalogue:hash(JSON.stringify(S.cardCatalog())),cards:S.cardCatalog().length});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [["before", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\176-浅滩水深自然过渡候选\\山河列传.html"], ["after", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\177-浅水鱼影真实轮廓候选\\山河列传.html"]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="fish177-'+mode+'">');
 const marker='    terrainUpdates();';A.equal(h.split(marker).length,2);h=h.replace(marker,marker+'\n    window.__qaFish={fishLayer,fish:shallowFish,terrain};');
 h=h.replace('  function flashNews(){',()=> 'window.__fixed='+(mode==='after')+';('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}
