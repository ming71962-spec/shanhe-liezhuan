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
for(let y=40;y<=60;y++)for(let x=45;x<=78;x++){const p=S.index(x,y);world.map.tiles[p]=S.T.grass;world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.road[p]=world.map.fire[p]=0;world.map.treeStage[p]=0;}
world.map.revision++;
for(const p of world.units){W.interrupt(world,p);p.p=p.previous=S.index(p.camp===c.id?45:77,42);p.insideBuilding=null;p.trip=null;p.guard=null;p.embarked=null;p.expeditionBoat=null;p.quarrel=null;p.marching=false;p.attackTarget=null;p.inCombat=false;}
c.buildings=c.buildings.filter(b=>!['field','windmill','granary'].includes(b.type));
const fields=[];
function addCol(x){
 for(let y=53;y<=54;y++){const p=S.index(x,y);ck(!c.buildings.some(b=>b.p===p),'no overlap');const b={p,type:'field',crop:0,tier:1,ruin:false};c.buildings.push(b);fields.push(b);}
}
addCol(52);W.growFields(world,c,S.members(world,c));W.growFields(world,c,S.members(world,c));
addCol(53);W.growFields(world,c,S.members(world,c));
addCol(54);W.growFields(world,c,S.members(world,c));addCol(55);
const mill=S.index(71,52),linked=S.index(71,54);c.buildings.push({p:mill,type:'windmill',tier:1,ruin:false});
const millField={p:linked,type:'field',crop:0,tier:1,ruin:false,mill};c.buildings.push(millField);
// Normal field actual stock: four growth calls; linked plot included only
// in a separate real growFields call after recording its own initial zero.
const stock=fields.map(b=>b.crop),details=fields.map(b=>O.structureDetails(world,O.structureAt(world,b.p)).field);
const stage=typeof O.fieldGrowth==='function'?fields.map(b=>O.fieldGrowth(b)):null;
if(stage){ck(stage.map(s=>s.stage).join(',')==='3,3,2,2,1,1,0,0','actual stocks show four stages '+JSON.stringify(stage));ck(stage.every((s,i)=>s.crop===stock[i]&&s.cap===22),'real field crop');ck(O.fieldGrowth(millField).cap===16,'actual linked field cap');}
const field=fields[0],fp=field.p;u.p=u.previous=fp;u.cargo=0;u.hungry=0;u.lifeEmote=null;
ck(W.order(world,u,'gather',fp,{field:true,kind:S.RESOURCE.food}),'real farm task');W.taskTick(world,u);ck(u.task?.type==='gather'&&u.task.progress>0,'actually farming');
const beforeHarvest=validate(world);
view.setWorld(world);view.resize();view.focus(S.index(54,53));view.camera.scale=38;view.clampCamera();
const render=(time,speed=0)=>{view.render({now:time,speed,accumulator:1000,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
render(1000);
const rect=canvas.getBoundingClientRect(),screen=(p,dx,dy)=>({x:rect.width/2+(S.xOf(p)+dx/8-view.camera.x)*view.camera.scale,y:rect.height/2+(S.yOf(p)+dy/8-view.camera.y)*view.camera.scale});
let unitHits=0,covered=0,emptyHits=0,example=null,empty=null;
for(let y=.25;y<8;y+=.5)for(let x=.25;x<8;x+=.5){
 const pt=screen(fp,x,y),person=view.pick(pt.x,pt.y);
 const structure=view.pickStructure(pt.x,pt.y,person,null,null,null);
 if(person?.id===u.id){unitHits++;if(structure===fp)covered++;else if(structure==null&&!example)example=pt;}
 else if(structure===fp){emptyHits++;if(!empty)empty=pt;}
}
ck(unitHits>0&&emptyHits>0,'actual body and empty field mask '+JSON.stringify({unitHits,covered,emptyHits}));
if(window.__groundFixed)ck(covered===0&&example,'actual working body wins click');else ck(covered>0,'old soil wrongly over worker');
const expectedButton=example;
window.__show=()=>{closeInspector();view.resize();view.focus(S.index(54,53));view.camera.scale=38;view.clampCamera();render(1000);};
window.__openField=()=>openInspector('building',fp);window.__selected=()=>selected;
window.__capture=()=>{const r=canvas.getBoundingClientRect();return {x:r.x,y:r.y};};
window.__harvest=()=>{
 let n=0;const initial=field.crop;
 while(u.task?.type==='gather'&&n++<16)W.taskTick(world,u);
 ck(u.cargo>0&&field.crop<initial,'true harvest');
 const after=validate(world),d=O.structureDetails(world,O.structureAt(world,fp)).field;
 return {initial,remaining:field.crop,ticks:n,cargo:u.cargo,after,d};
};
pre.textContent=JSON.stringify({ok:true,natural,beforeHarvest,stock,details,stage,mill:stage?O.fieldGrowth(millField):null,unit:u.id,field:fp,unitHits,covered,emptyHits,example:expectedButton,empty,cardCount:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog()))});
}catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const files=[['before','../150-regiment-banners/山河列传.html'],['mid','../151-field-ground/山河列传.html'],['after','../152-crop-growth/山河列传.html']];
for(const [n,file] of files){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="farm-qa-'+n+'">');
 h=h.replace('  function flashNews(){',()=> 'window.__groundFixed='+(n!=='before')+';('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync('natural-fixture.json','utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync('building-'+n+'.html',h);
}
