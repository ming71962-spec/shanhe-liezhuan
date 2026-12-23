const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const start=S.serialize(world),camp=world.camps.find(c=>c.formed&&W.buildingPlot(world,c,'well')>=0);ck(camp,'real eligible well plot');
 const p=W.buildingPlot(world,camp,'well'),b={type:'well',p,tier:1};ck(S.isWalkable(world.map,p),'actual dry plot');
 W.clearForestTile(world,p);camp.buildings.push(b);world.map.revision++;
 const before=S.serialize(world),entity=root.ShanheObservation.structureAt(world,p);ck(entity?.building===b,'actual completed controlled well');
 function show(){closeInspector();view.setWorld(world);view.resize();view.focus(p);view.camera.scale=38;view.clampCamera();view.render({now:performance.now(),speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});}
 show();
 const rect=canvas.getBoundingClientRect(),screen=(dx,dy)=>({x:(S.xOf(p)+dx/8-view.camera.x)*view.camera.scale+rect.width/2,y:(S.yOf(p)+dy/8-view.camera.y)*view.camera.scale+rect.height/2});
 const hit=screen(4,5.5);ck(view.pickStructure(hit.x,hit.y)===p,'real well base pick');
 clearTool();mapClick(view.tileAt(hit.x,hit.y),hit);ck(selected?.kind==='building'&&selected.id===p&&document.querySelector('#inspector-content').innerText.includes('水井'),'actual game well inspector');
 const clicked=selected.id,heading=document.querySelector('#inspector-content h2')?.innerText;show();
 const B=root.ShanheSandbox;
 const unit=S.members(world,camp).find(u=>S.ageOf(world,u)>=18&&!u.legend);ck(unit,'actual ordinary resident');
 const px=S.xOf(p),py=S.yOf(p);let fire=-1,stand=-1;
 outer:for(let y=py-2;y<=py+2;y++)for(let x=px-2;x<=px+2;x++){
   const f=S.index(x,y);if(f===p||![S.T.grass,S.T.meadow,S.T.forest].includes(world.map.tiles[f])||world.map.fire[f]||world.map.burnt[f]||camp.buildings.some(b=>b.p===f))continue;
   for(let sy=y-2;sy<=y+2;sy++)for(let sx=x-2;sx<=x+2;sx++){
     const at=S.index(sx,sy);if(S.distance(f,at)!==2||!W.safeWalk(world.map,at)||world.map.fire[at]||!W.rockFreeThrow(world.map,at,f)||camp.buildings.some(b=>b.p===at))continue;
     fire=f;stand=at;break outer;
   }
 }
 ck(fire>=0&&stand>=0,'actual dry fire and two-grid accessible stand');
 W.interrupt(world,unit);unit.p=unit.previous=stand;unit.hp=unit.maxHp;unit.hungry=0;unit.marching=false;unit.inCombat=false;unit.guard=null;unit.trip=null;unit.expeditionBoat=null;unit.quarrel=null;unit.attackTarget=null;
 ck(B.ignite(world,fire),'actual fire');W.setTask(world,unit,{type:'extinguish',target:stand,fire,path:[],cursor:0,progress:0});
 const flaming=S.serialize(world),beforeFire=world.map.fire[fire];ck(beforeFire>0&&S.distance(unit.p,fire)===2&&S.distance(p,fire)<=6,'actual reach test');
 openInspector('building',p);
 const wellPanel=document.querySelector('[data-well-fire-status]'),btn=wellPanel?.querySelector('[data-well-fire]');
 const details=root.ShanheObservation.structureDetails(world,root.ShanheObservation.structureAt(world,p));
 const ui={text:wellPanel?.innerText??null,fireButton:btn?.textContent??null,well:details.well??null,clicked:null};
 if(window.__fixed){
   ck(wellPanel&&btn&&details.well?.fires?.includes(fire)&&details.well?.responders?.some(u=>u.id===unit.id),'true range panel and actual active fire task '+JSON.stringify(ui));
   ck(Number(btn.dataset.wellFire)===fire,'actual fire location');btn.click();ui.clicked={x:view.camera.x,y:view.camera.y};
   ck(Math.abs(ui.clicked.x-(S.xOf(fire)+.5))<.02&&Math.abs(ui.clicked.y-(S.yOf(fire)+.5))<.02,'actual fire jump');openInspector('building',p);
 }else ck(!wellPanel&&!details.well,'old no fire function details');
 document.querySelector('[data-well-fire-status]')?.scrollIntoView({block:'center'});
 view.setWorld(world);view.resize();view.focus(p);view.camera.scale=24;view.clampCamera();
 view.render({now:performance.now(),speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 window.__flagCanvas=canvas.toDataURL('image/png');
 const noWell=S.restore(flaming),noCamp=S.reportCamp(noWell,camp.id),noUnit=S.personAt(noWell,unit.id);
 noCamp.buildings=noCamp.buildings.filter(b=>b.p!==p);W.taskTick(noWell,noUnit);
 const without= noWell.map.fire[fire];ck(without===beforeFire,'two-grid splash without well really does not extinguish');
 W.taskTick(world,unit);const afterFire=world.map.fire[fire];ck(afterFire===0&&unit.lifeEmote?.kind==='fire','actual water well enables two-grid extinguish');
 openInspector('building',p);const next=root.ShanheObservation.structureDetails(world,root.ShanheObservation.structureAt(world,p));
 if(window.__fixed)ck(next.well.fires.length===0&&next.well.responders.length===0&&!document.querySelector('[data-well-fire]'),'actual extinguished fire leaves panel and stale link gone');
 const after=S.serialize(world);ck(JSON.stringify(canon(JSON.parse(after)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(after))))),'v13 readback');ck(finite([world.units,world.camps,world.boats,world.relations,world.warState,world.map.stock,world.map.capacity]),'finite core');
 // Restore the true pre-splash state for actual screenshot, not a rendered mock.
 replaceWorld(S.restore(flaming),0,false);view.setWorld(world);view.resize();view.focus(p);view.camera.scale=24;view.clampCamera();openInspector('building',p);document.querySelector('[data-well-fire-status]')?.scrollIntoView({block:'center'});
 window.__showBattle=()=>{view.resize();view.focus(p);view.camera.scale=24;view.clampCamera();document.querySelector('[data-well-fire-status]')?.scrollIntoView({block:'center'});};
 pre.textContent=JSON.stringify({ok:true,natural:hash(start),state:hash(before),flaming:hash(flaming),camp:camp.id,p,unit:unit.id,fire,stand,beforeFire,without,afterFire,ui,after:hash(after),version:13,finite:true,catalogue:hash(JSON.stringify(S.cardCatalog())),cards:S.cardCatalog().length});
  }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [["before", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\169-水井像素辨识候选\\山河列传.html"], ["after", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\170-水井实际救火详情候选\\山河列传.html"]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="well169-'+mode+'">');
 const marker='    terrainUpdates();';A.equal(h.split(marker).length,2);h=h.replace(marker,marker+'\n    window.__qaShape=shapeBuilding;');
 h=h.replace('  function flashNews(){',()=> 'window.__fixed='+(mode==='after')+';('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}
