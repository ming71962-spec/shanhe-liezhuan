const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const L=root.ShanheLiving,W=S.settlementSim,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=S.serialize(world); const original=world.animals.filter(a=>a.hp>0);
 const wolf=original.find(a=>a.kind==='wolf'),prey=original.find(a=>a.kind==='deer');
 ck(wolf&&prey,'natural wolf and deer');
 const dry=p=>p>=0&&p<S.WIDTH*S.HEIGHT&&S.isWalkable(world.map,p)&&!S.isWater(world.map.tiles[p])&&!world.map.fire[p];
 let start=Array.from(world.map.tiles).findIndex((t,p)=>S.xOf(p)>4&&S.xOf(p)<S.WIDTH-5&&S.yOf(p)>4&&S.yOf(p)<S.HEIGHT-5&&world.units.every(u=>S.distance(u.p,p)>16)&&[p-2,p-1,p,p+1,p+2,p+3,p-S.WIDTH,p+S.WIDTH].every(dry));
 ck(start>=0,'real empty dry land corridor');
 world.animals=[wolf,prey];world.laws.hunger=false;world.laws.animalSpawn=false;world.laws.peacefulMonsters=false;
 world.wildlifeEffects=[];wolf.p=wolf.previous=start;wolf.fedUntil=0;wolf.ready=0;wolf.hp=wolf.maxHp;prey.p=prey.previous=start+1;prey.hp=prey.maxHp;prey.threat=null;prey.hitAt=-100;
 const originalPreyHp=prey.hp,startWolf=wolf.p;
 const traces=[];let event=null;for(let i=0;i<4&&!event;i++){world.tick++;L.livingTick(world,new Set());traces.push({tick:world.tick,wolf:wolf.p,prey:prey.p,hp:prey.hp,previousWolf:wolf.previous});event=world.wildlifeEffects.find(e=>e.type==='bite'&&e.source===wolf.id&&e.target===prey.id&&e.at===world.tick);}
 ck(event&&prey.hp<originalPreyHp,'actual wolf bite and damage '+JSON.stringify(traces));
 const current=S.serialize(world),currentEvents=world.wildlifeEffects.map(e=>({...e})),actual={event:{...event},wolf: wolf.p,prey:prey.p,hpBefore:originalPreyHp,hpAfter:prey.hp,fromDist:S.distance(event.from,event.to),contactDist:S.distance(wolf.p,prey.p)};
 function show(w,rate,phase=0.6,now=5000){
   replaceWorld(S.restore(w),0,false);world.wildlifeEffects=(w===current?currentEvents:staleEvents).map(e=>({...e}));view.setWorld(world);view.resize();view.focus(start);view.camera.scale=38;view.clampCamera();window.__qaWildlife=[];
   view.render({now,speed:rate,accumulator:rate?phase*600/rate:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
   return {draw:[...window.__qaWildlife],map:window.__qaActiveWildlife??null,pose:window.__qaAnimalPoses??null};
 }
 const next=world;next.tick++;L.livingTick(next,new Set());const retained=(next.wildlifeEffects??[]).filter(e=>e.at<next.tick);
 ck(retained.some(e=>e.type==='bite'),'one-tick retained real event');ck(!next.wildlifeEffects.some(e=>e.at===next.tick),'no new impact on next tick');
 const stale=S.serialize(next),staleEvents=next.wildlifeEffects.map(e=>({...e}));
 const runs={running:show(current,1,.45),paused:show(current,0),staleRunning:show(stale,1,.45),stalePaused:show(stale,0)};
 const stable=S.serialize(world);ck(hash(stable)===hash(stale),'renderer does not mutate stale state');ck(JSON.stringify(canon(JSON.parse(stable)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(stable))))),'v13 roundtrip');
 ck(finite([world.units,world.animals,world.camps,world.boats,world.relations,world.warState]),'finite core state');
 window.__showBattle=()=>show(stale,0);
 const source=canvas,cv=document.createElement('canvas');cv.width=source.width;cv.height=source.height*2;const c=cv.getContext('2d');
 show(current,0);c.drawImage(source,0,0);show(stale,0);c.drawImage(source,0,source.height);window.__flagCanvas=cv.toDataURL('image/png');
 window.__showBattle();
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),current:hash(current),stale:hash(stale),start,actual,traces,runs,retained:retained.length,cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),version:13});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [["before","D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\184-真实鱼麦货物轮廓候选\\山河列传.html"],["after","D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\185-野生战斗过期反馈候选\\山河列传.html"]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="wild185-'+mode+'">');
 const marker='    if(age<0 || age>=1)return;\n    const {type,from,to}=effect;';A.equal(h.split(marker).length,2);h=h.replace(marker,marker+'\n    window.__qaWildlife?.push({type,from,to,age,at:effect.at,source:effect.source,target:effect.target});');
 const a='    visibleAnimals=new Map();';A.equal(h.split(a).length,2);h=h.replace(a,'    window.__qaActiveWildlife={sources:[...wildlifeBy.keys()],targets:[...wildlifeHits.keys()]};\n'+a);
 const b="    if(following && selected?.kind==='animal'){";A.equal(h.split(b).length,2);h=h.replace(b,'    window.__qaAnimalPoses=[...visibleAnimals.values()].map(p=>({id:p.a.id,x:p.x,y:p.y,moving:p.moving,flash:p.flash,down:p.down}));\n'+b);
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}