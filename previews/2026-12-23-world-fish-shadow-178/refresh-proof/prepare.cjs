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
 const B=root.ShanheSandbox,fish=window.__qaFish.fish;
 ck(fish.length>0&&fish.length<=24,'real generated ambient fish');
 const centers=()=>window.__qaFish.fish.map(f=>S.index(Math.floor(f.x/8),Math.floor(f.y/8)));
 const before=centers(),edited=before[0];ck(world.map.tiles[edited]===S.T.shallow,'real shallow fish origin');
 B.terrain(world,'dredge',[edited]);ck(world.map.tiles[edited]===S.T.sea,'real brush turned fish origin deep');
 view.render({now:0,speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const increment=centers(),saved=S.serialize(world);
 replaceWorld(S.restore(saved),0,false);show(S.xOf(edited)*8+4,S.yOf(edited)*8+4,0);const full=centers();
 if(window.__fixed)ck(!increment.includes(edited)&&JSON.stringify(increment)===JSON.stringify(full),'real incremental fish origins match reload');
 else ck(increment.includes(edited)&&!full.includes(edited),'old fish origin remained stale until reload');
 const ref=window.__qaFish.fish;view.render({now:50,speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 ck(ref===window.__qaFish.fish,'unchanged terrain must not regenerate fish every frame');
 ck(finite([world.units,world.camps,world.boats,world.relations,world.warState,world.map.stock,world.map.capacity]),'finite core');
 const afterBrush=S.serialize(world);ck(JSON.stringify(canon(JSON.parse(saved)))===JSON.stringify(canon(JSON.parse(afterBrush))),'actual brush v13 readback unchanged by visual correction');
 // Fresh natural island map, no long simulation. Verify the bounded
 // candidates are spread by deterministic seed rather than first N rows.
 replaceWorld(S.create(7281,'islands'),0,false);show(640,448,0);
 const eligible=[];for(let y=2;y<S.HEIGHT-2;y+=3)for(let x=2;x<S.WIDTH-2;x+=3){
  const p=S.index(x,y);if(world.map.tiles[p]!==S.T.shallow||S.hash(world.seed+p*1609+53)>.14)continue;
  const waterN=[p-1,p+1,p-S.WIDTH,p+S.WIDTH].filter(q=>S.isWater(world.map.tiles[q])).length;
  if(waterN>=3)eligible.push(p);
 }
 const chosen=centers(),expected=eligible.length<=24?eligible.slice():eligible.slice().sort((a,b)=>S.hash(world.seed+a*1637+809)-S.hash(world.seed+b*1637+809)||a-b).slice(0,24);
 ck(chosen.length===Math.min(24,eligible.length)&&chosen.every(p=>eligible.includes(p)),'real eligible island fish and bound');
 if(window.__fixed)ck(JSON.stringify(chosen)===JSON.stringify(expected),'stable seeded placement across whole map');
 const bounds=arr=>({min:Math.min(...arr.map(S.yOf)),max:Math.max(...arr.map(S.yOf)),zones:new Set(arr.map(p=>Math.floor(S.yOf(p)/(S.HEIGHT/4)))).size});
 const island={eligible:eligible.length,chosen:chosen.length,eligibleBounds:bounds(eligible),selectedBounds:bounds(chosen),expectedBounds:bounds(expected),first:chosen[0],last:chosen.at(-1)};
 const screenshotP=chosen.at(-1);show(S.xOf(screenshotP)*8+4,S.yOf(screenshotP)*8+4,0);window.__showBattle=()=>show(S.xOf(screenshotP)*8+4,S.yOf(screenshotP)*8+4,0);
 const islandSaved=S.serialize(world);ck(JSON.stringify(canon(JSON.parse(islandSaved)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(islandSaved))))),'islands actual v13');
 pre.textContent=JSON.stringify({ok:true,natural:hash(state),edited,oldCount:before.length,incrementCount:increment.length,fullCount:full.length,stale:increment.includes(edited),incrementEqual:JSON.stringify(increment)===JSON.stringify(full),brush:hash(afterBrush),island,version:13,catalogue:hash(JSON.stringify(S.cardCatalog())),cards:S.cardCatalog().length});
  }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [["before", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\177-浅水鱼影真实轮廓候选\\山河列传.html"], ["after", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\178-浅水鱼群分布与笔刷更新候选\\山河列传.html"]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="fish177-'+mode+'">');
 const marker='    terrainUpdates();';A.equal(h.split(marker).length,2);h=h.replace(marker,marker+'\n    window.__qaFish={fishLayer,fish:shallowFish,terrain};');
 h=h.replace('  function flashNews(){',()=> 'window.__fixed='+(mode==='after')+';('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}
