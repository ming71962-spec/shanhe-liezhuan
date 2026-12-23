const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const validate=w=>{w.thrownItems=w.thrownItems.filter(item=>w.tick-item.at<S.throwLife);const raw=S.serialize(w),rest=S.serialize(S.restore(raw));ck(JSON.stringify(canon(JSON.parse(raw)))===JSON.stringify(canon(JSON.parse(rest))),'v13 roundtrip');ck(finite(JSON.parse(raw)),'finite');return hash(raw)};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 replaceWorld(S.restore(NATURAL_FIXTURE),0,false);changeSpeed(0,true);
 const natural=validate(world),catalogue=hash(JSON.stringify(S.cardCatalog()));
 const c=world.camps.find(c=>c.formed);
 const u=S.members(world,c).filter(u=>u.id!==c.leader&&S.ageOf(world,u)>=18)[0];ck(u,'adult');
 const field=S.index(54,54);
 const reset=()=>{
   for(let y=46;y<=61;y++)for(let x=46;x<=61;x++){const p=S.index(x,y);world.map.tiles[p]=S.T.grass;world.map.road[p]=world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.fire[p]=0;world.map.treeStage[p]=0;}
   world.map.revision++;world.laws.hunger=true;
   for(const p of world.units){W.interrupt(world,p);p.insideBuilding=null;p.trip=null;p.guard=null;p.embarked=null;p.expeditionBoat=null;p.quarrel=null;p.marching=false;p.attackTarget=null;p.inCombat=false;p.previous=p.p;}
   u.p=u.previous=field;u.hungry=0;u.lifeEmote=null;u.cargo=0;
   for(const k of Object.keys(c.foods))c.foods[k]=0;
   if(c.buildings.some(b=>b.p===field))throw Error('occupied');
   c.buildings.push({p:field,type:'field',crop:40,tier:1,ruin:false});
   view.setWorld(world);view.resize();view.focus(field);view.camera.scale=38;view.clampCamera();selected=null;following=false;
 };
 reset();
 const render=(now,speed,scale=38)=>{view.camera.scale=scale;view.clampCamera();window.__queue=[];window.__art=[];view.render({now,speed,accumulator:1000,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});return {q:window.__queue.filter(v=>v.id===u.id),art:window.__art};};
 W.feedCamp(world,c,[u]);ck(u.hungry===1,'real hunger from no food');const rawH=validate(world);
 const first=render(1000,1),visible=render(1300,1);
 ck(visible.q.some(b=>b.kind==='hungry'),'true hunger queued '+JSON.stringify({first,visible,unit:u.id,at:u.p,scale:view.camera.scale}));
 const pause=render(1400,0),paused=render(4400,0);
 const expected=window.__clockFixed;
 if(expected){ck(paused.q.some(b=>b.kind==='hungry'),'pause retained true status');ck(paused.q[0].age===pause.q[0].age,'pause no tick');}
 view.setWorld(world);view.resize();view.focus(field);view.camera.scale=38;view.clampCamera();
 render(4600,1);const preFeed=render(4900,1);ck(preFeed.q.some(b=>b.kind==='hungry'),'visible before actual feeding');
 c.foods.berries=10;W.feedCamp(world,c,[u]);ck(u.hungry===0&&c.foods.berries<10,'real meal');
 const actualBerries=c.foods.berries,feed=render(4950,1),rawA=validate(world);
 if(expected)ck(!feed.q.some(v=>v.kind==='hungry'),'fed no false hunger');else ck(feed.q.some(v=>v.kind==='hungry'),'old displays stale hunger');
 // Actual crop harvest, not an invented icon event. Use an independent view state.
 ck(W.order(world,u,'gather',field,{field:true,kind:S.RESOURCE.food}),'actual harvest order');
 const crop=c.buildings.find(b=>b.p===field);let n=0;
 while(u.lifeEmote?.kind!=='harvest'&&n++<24)W.taskTick(world,u);
 ck(u.lifeEmote?.kind==='harvest'&&crop.crop<40&&u.cargo>0,'actual harvest performed '+JSON.stringify({task:u.task,crop:crop.crop,emote:u.lifeEmote,cargo:u.cargo}));
 const rawB=validate(world),harvest={crop:crop.crop,cargo:u.cargo,ticks:n,at:u.lifeEmote.at};
 view.setWorld(world);view.resize();view.focus(field);view.camera.scale=38;view.clampCamera();
 const harvestStart=render(5000,1),harvestVisible=render(5300,1);
 ck(harvestVisible.q.some(b=>b.kind==='harvest'),'real harvest queued');
 const medium=render(5400,1,18);
 const near=render(5500,1,38);
 let repeated=[];
 for(let t=6500;t<=19500;t+=1000){const b=render(t,1);if(t>=17500&&b.q.some(v=>v.kind==='harvest'))repeated.push({t,q:b.q});}
 if(expected)ck(repeated.length===0,'same event did not replay');
 if(window.__artFixed){ck(near.art.some(b=>b.kind==='harvest'&&b.scale===2),'38x actual draw 2x '+JSON.stringify(near));ck(medium.art.some(b=>b.kind==='harvest'&&b.scale===1),'18x actual draw 1x '+JSON.stringify(medium));}
 const rawFinal=validate(world);
 // Screenshot uses the real crop event at known pixel position, frozen by view clock.
 window.__show=()=>{view.setWorld(world);view.resize();view.focus(field);view.camera.scale=38;view.clampCamera();const now=performance.now();render(now,1);render(now+300,1);render(now+301,0);};
 window.__show();
 pre.textContent=JSON.stringify({ok:true,mode:window.__clockFixed,artFix:window.__artFixed,unit:u.id,actualBerries,harvest,natural,catalogue,cards:S.cardCatalog().length,first,visible,pause,paused,preFeed,feed,harvestStart,harvestVisible,medium,near,repeated,rawA,rawB,rawH,rawFinal,version:13,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const modes=[['before','../recovery146/production.html'],['mid','../147-cloud-life-bubbles/山河列传.html'],['after','../148-cloud-bubble-art/山河列传.html']];
for(const [mode,f] of modes){
 let h=fs.readFileSync(f,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="life-qa-'+mode+'">');
 h=h.replace(entry,()=> 'window.__clockFixed='+ (mode!=='before') +';window.__artFixed='+ (mode==='after') +';('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync('natural-fixture.json','utf8')))+')();\n'+entry);
 if(mode==='before')h=h.replaceAll('microBubbles.push({ x:', 'microBubbles.push({id:unit.id,x:');
 else h=h.replace('microBubbles.push({x:', 'microBubbles.push({id:unit.id,x:');
 h=h.replace('    if (showMicroBubbles && !far) {','    if(window.__queue)window.__queue.push(...microBubbles);\n    if (showMicroBubbles && !far) {');
 h=h.replace('    if(!rows || !ink || alphaFade<=0)return;','    if(!rows || !ink || alphaFade<=0)return;\n    if(window.__art)window.__art.push({kind,scale:typeof scale==="undefined"?1:scale,x,y,alphaFade,rows});');
 fs.writeFileSync('building-'+mode+'.html',h);
}
