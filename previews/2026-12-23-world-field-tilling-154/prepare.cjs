const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
try{
const W=S.settlementSim,ck=(x,m)=>{if(!x)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
const validate=w=>{w.thrownItems=w.thrownItems.filter(o=>w.tick-o.at<S.throwLife);const raw=S.serialize(w);ck(finite(JSON.parse(raw)),'NaN');ck(JSON.stringify(canon(JSON.parse(S.serialize(S.restore(raw)))))===JSON.stringify(canon(JSON.parse(raw))),'v13');return hash(raw);};
document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
replaceWorld(S.restore(NATURAL_FIXTURE),0,false);const natural=validate(world);
const c=world.camps.find(x=>x.formed),u=S.members(world,c).find(u=>u.id!==c.leader&&S.ageOf(world,u)>=18);ck(u,'adult');
for(let y=40;y<=60;y++)for(let x=45;x<=65;x++){const p=S.index(x,y);world.map.tiles[p]=S.T.grass;world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.road[p]=world.map.fire[p]=0;world.map.treeStage[p]=0;}
world.map.revision++;c.p=S.index(50,50);c.storeAt=c.p;c.buildings=[{type:'bonfire',p:c.p,tier:1,ruin:false}];const fp=S.index(54,53);
for(const p of world.units){W.interrupt(world,p);p.p=p.previous=p.camp===c.id?c.p:S.index(65,60);p.insideBuilding=null;p.trip=null;p.guard=null;p.embarked=null;p.expeditionBoat=null;p.quarrel=null;p.marching=false;p.attackTarget=null;p.inCombat=false;}
u.cargo=0;u.hungry=0;u.lifeEmote=null;
const project={p:fp,type:'field',tier:1,worker:u.id,progress:0,materials:false};c.project=project;
view.setWorld(world);view.resize();view.focus(fp);view.camera.scale=38;view.clampCamera();
const render=(time,speed=0)=>{window.__tools=[];window.__resident=[];window.__particles=[];view.render({now:time,speed,accumulator:1000,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});return {tools:window.__tools,residents:window.__resident.filter(x=>x.id===u.id),particles:window.__particles};};
const samples=()=>{const rect=canvas.getBoundingClientRect(),screen=(dx,dy)=>({x:rect.width/2+(S.xOf(fp)+dx/8-view.camera.x)*view.camera.scale,y:rect.height/2+(S.yOf(fp)+dy/8-view.camera.y)*view.camera.scale});let hits=0,personHits=0,covered=0,body=null,empty=null;
for(let y=.25;y<8;y+=.5)for(let x=.25;x<8;x+=.5){const pt=screen(x,y),person=view.pick(pt.x,pt.y),structure=view.pickStructure(pt.x,pt.y,person,null,null,null);if(structure===fp){hits++;if(!person&&!empty)empty=pt;}
 if(person?.id===u.id){personHits++;if(structure===fp)covered++;else if(!structure&&!body)body=pt;}}
 return {hits,personHits,covered,body,empty};};
render(1000);const planned=samples(),plannedRaw=validate(world);
if(window.__groundProject)ck(planned.hits>0&&planned.hits<100,'zero work soil not falsely painted');else ck(planned.hits===256,'old draws whole field before actual work');
const wood=c.store.wood;
ck(W.order(world,u,'pickup',c.p),'real pickup');W.taskTick(world,u);
ck(project.materials&&u.task?.type==='build'&&c.store.wood===wood,'real zero-cost build reservation');
const enroute=render(1200);let n=0;
while(u.p!==fp&&n++<30)W.taskTick(world,u);
ck(u.p===fp&&u.task?.type==='build','arrived at project');
while(project.progress===0&&n++<35)W.taskTick(world,u);
ck(c.project===project&&project.progress>0&&project.progress<5,'real tilling progress');
const workingRaw=validate(world),progress=project.progress,workingStatus=W.projectStatus(world,c);
const frames=[];for(let i=0;i<4;i++)frames.push(render(1500+i*117,1));render(2000,0);
const working=samples();
if(window.__groundProject)ck(working.personHits>0&&working.covered===0&&working.body,'worker front of partial soil');
if(window.__hoe){
 ck(enroute.residents.some(x=>x.tool==='hoe'&&x.workPhase<0),'real travel stowed hoe');
 ck(frames.some(f=>f.residents.some(x=>x.tool==='hoe'&&x.workPhase>=0)),'actual field construction uses hoe');
 ck(frames.some(f=>f.tools.some(x=>x.tool==='hoe'&&x.working)),'real hoe drawn');
 ck(frames.some(f=>f.particles.some(x=>x.tool==='hoe')),'actual dirt particle');
 ck(!frames.some(f=>f.residents.some(x=>x.tool==='hammer')),'no hammer on field');
}
window.__show=()=>{closeInspector();view.resize();view.focus(fp);view.camera.scale=38;view.clampCamera();render(2000,0);};
window.__workCanvas=()=>{closeInspector();view.resize();view.focus(fp);view.camera.scale=38;view.clampCamera();render(window.__hoe?1734:1500,1);return canvas.toDataURL('image/png');};
window.__selected=()=>selected;window.__capture=()=>{const r=canvas.getBoundingClientRect();return {x:r.x,y:r.y};};
window.__finish=()=>{let ticks=0;while(c.project&&ticks++<16)W.taskTick(world,u);const b=c.buildings.find(b=>b.p===fp&&b.type==='field');ck(b&&!c.project,'actual completion');const raw=validate(world);ck(W.order(world,u,'gather',fp,{field:true,kind:S.RESOURCE.food}),'real gather after completing plot');W.taskTick(world,u);const f=render(2400,1);ck(f.residents.some(r=>r.tool==='sickle'&&r.workPhase>=0),'harvesting still sickle');return {ticks,crop:b.crop,wood:c.store.wood,raw,harvestTool:f.residents[0].tool};};
pre.textContent=JSON.stringify({ok:true,natural,unit:u.id,field:fp,wood,planned,plannedRaw,enroute,progress,workingStatus,workingRaw,working,frames,cardCount:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog()))});
}catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [n,file] of [['before','../152-crop-growth/山河列传.html'],['mid','../153-field-construction-ground/山河列传.html'],['after','../154-field-hoe/山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="field-project-'+n+'">');
 h=h.replace('  function flashNews(){',()=> 'window.__groundProject='+(n!=='before')+';window.__hoe='+(n==='after')+';('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync('natural-fixture.json','utf8')))+')();\n  function flashNews(){');
 h=h.replace('      drawResident(ctx,rx,ry,color,drawOptions);','      if(window.__resident)window.__resident.push({id:unit.id,tool:drawOptions.tool,workPhase:drawOptions.workPhase});\n      drawResident(ctx,rx,ry,color,drawOptions);');
 h=h.replace('  function drawTool(ctx,x,y,facing,tool,swing,working=true) {','  function drawTool(ctx,x,y,facing,tool,swing,working=true) {\n    if(window.__tools)window.__tools.push({tool,working});');
 h=h.replace('    if(phase<.47 || phase>=.81)return;','    if(phase<.47 || phase>=.81)return;\n    if(window.__particles)window.__particles.push({tool,phase});');
 fs.writeFileSync('building-'+n+'.html',h);
}
