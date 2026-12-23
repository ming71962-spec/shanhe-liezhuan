const fs=require('fs'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
try{
const W=S.settlementSim,C=root.ShanheWorldConflict,api=root.ShanheWorldAbilities,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
const check=w=>{const raw=S.serialize(w);const obj=JSON.parse(raw),finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);ck(finite(obj),'finite');ck(JSON.stringify(canon(obj))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(raw))))),'v13');return raw;};
document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
const natural=S.serialize(world),catalogue=hash(JSON.stringify(S.cardCatalog())),enabled=typeof W.recentFireActions==='function',cases={},shots={};
const dry=p=>W.safeWalk(world.map,p)&&!S.isWater(world.map.tiles[p]);
const camp=world.camps.find(c=>c.formed);
const start=Array.from(world.map.tiles).findIndex((t,p)=>S.xOf(p)>5&&S.xOf(p)<S.WIDTH-6&&S.yOf(p)>5&&S.yOf(p)<S.HEIGHT-6&&S.distance(p,camp.p)<6&&[p,p-2,p-1,p+1,p+2,p+S.WIDTH].every(q=>dry(q)&&world.zoneCamps[B.zoneAt(q)]===camp.id&&!camp.buildings.some(b=>b.p===q)&&!world.map.fire[q]));
ck(start>=0,'natural camp dry source '+start);
const fixtureKey='fixture:fire213';
api.register({id:'world:fire213-fixture',kind:'aura',name:'真实连扑测试',description:'仅验收原型',target:'area',clock:'world-ticks',cooldown:12,radius:2,icon:'fire',implementation:'well-rescue'},[fixtureKey]);
function render(now,speed){window.__fireTrace=[];window.__fireDraw=[];view.render({now,speed,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});return {trace:window.__fireTrace.slice(),bodies:window.__fireDraw.slice()};}
function setup(mode){
 replaceWorld(S.restore(natural),0,false);const c=world.camps.find(x=>x.id===camp.id);world.laws.hunger=false;world.laws.fireSpread=false;
 const special=mode==='special',well=special;
 let u=S.members(world,c).find(x=>S.ageOf(world,x)>=18&&!x.legend);
 if(special){const card={...W.makeCard(world,3),key:fixtureKey,id:world.nextCard++};world.cards.push(card);u=S.deploy(world,card.id,start);ck(u.legend,'actual prototype legend');W.moveMember(world,u,c.id);}
 W.interrupt(world,u);u.p=u.previous=u.priorTile=start;u.insideBuilding=null;u.trip=null;u.embarked=null;u.guard=null;u.militia=false;u.expeditionBoat=null;u.inCombat=false;u.marching=false;u.hungry=0;u.hp=u.maxHp;u.cargo=0;u.cargoKind=0;
 c.buildings=c.buildings.filter(b=>b.type!=='well');
 if(well)c.buildings.push({p:start+S.WIDTH,type:'well',tier:1,ruin:false});
 const primary=mode==='ordinary'?start+1:start+2,secondary=start-2;
 ck(B.ignite(world,primary,true),'actual fire ignite');if(special)ck(B.ignite(world,secondary,true),'second actual fire');
 const before=world.map.fire[primary],secondBefore=world.map.fire[secondary];
 W.setTask(world,u,{type:'extinguish',target:start,fire:primary,path:[],cursor:0,progress:0});
 view.setWorld(world);view.resize();view.focus(start);view.camera.scale=38;view.clampCamera();
 const preDraw=render(1000,20);ck(!preDraw.trace.length,'no fake water before actual action');world.tick++;W.taskTick(world,u,[]);
 const success=mode!=='invalid',remaining=world.map.fire[primary],secondRemaining=world.map.fire[secondary];
 ck(success?remaining===0:remaining===before,'real fire suppression '+mode+' '+remaining);
 if(special)ck(secondBefore>0&&secondRemaining===0,'actual secondary suppression');
 const raw=check(world),events=enabled?W.recentFireActions(world).slice():[];
 if(enabled){ck(events.length===(special?2:success?1:0),'real event count '+mode+' '+JSON.stringify(events));
  if(success)ck(events[0].from===start&&events[0].target===primary&&events[0].before===before,'actual fixed source and target');
  if(special)ck(events[1].secondary&&events[1].from===start&&events[1].target===secondary,'actual secondary source');
 }
 const current=render(1020,20);
 if(success){ck(current.trace.length>=1,'actual water after success');shots[mode]={raw,source:start,u:u.id,primary,secondary};}
 else ck(!current.trace.length,'invalid reach no water');
 const laterTick=world.tick+2;world.tick=laterTick;
 // Controlled clock gap only; no extra world tick simulated. Body now takes
 // a different actual tile so residual water cannot follow the actor.
 u.p=u.previous=u.priorTile=start-1;const later=render(1240,20);
 const pause=render(1300,0),paused=render(1900,0),resume=render(1910,20),expired=render(2600,20),noReplay=render(2610,1);
 if(enabled&&success){
  ck(current.bodies.some(x=>x.id===u.id&&x.throwing&&x.tool==='bucket'),'actual bucket pose on source');ck(later.trace.length===(special?2:1)&&later.trace.every(x=>x.from===start),'real-time retained fixed origin across tick gap');
  ck(JSON.stringify(pause.trace)===JSON.stringify(paused.trace),'pause freezes actual water');
  ck(!later.bodies.some(x=>x.id===u.id&&x.throwing),'moved actor no old throw');
  ck(!expired.trace.length&&!noReplay.trace.length,'expiry and speed switch no replay');
 }else if(!enabled&&success)ck(later.trace.length===0,'baseline swallowed after two ticks');
 replaceWorld(S.restore(raw),0,false);view.setWorld(world);view.resize();view.focus(start);view.camera.scale=38;view.clampCamera();
 const restored=render(3000,0);if(enabled)ck(!restored.trace.length,'restored no historical replay');
 cases[mode]={raw:hash(raw),before,remaining,secondBefore,secondRemaining,events,current,later,pause,paused,resume,expired,noReplay,restored};
 return {raw,u:u.id,primary,secondary};
}
setup('ordinary');setup('special');setup('invalid');
ck(hash(JSON.stringify(S.cardCatalog()))===catalogue,'catalogue unchanged');
// Reproduce actual special event for screenshot, not create a visual-only fixture.
function shot(){replaceWorld(S.restore(natural),0,false);const c=world.camps.find(x=>x.id===camp.id),card={...W.makeCard(world,3),key:fixtureKey,id:world.nextCard++};world.cards.push(card);const u=S.deploy(world,card.id,start);W.moveMember(world,u,c.id);W.interrupt(world,u);u.p=u.previous=u.priorTile=start;u.insideBuilding=null;u.cargo=0;u.hungry=0;u.hp=u.maxHp;
 c.buildings=c.buildings.filter(b=>b.type!=='well');c.buildings.push({p:start+S.WIDTH,type:'well',tier:1,ruin:false});B.ignite(world,start+2,true);B.ignite(world,start-2,true);W.setTask(world,u,{type:'extinguish',target:start,fire:start+2,path:[],cursor:0,progress:0});view.setWorld(world);view.resize();view.focus(start);view.camera.scale=38;view.clampCamera();render(4000,20);world.tick++;W.taskTick(world,u,[]);render(4010,20);render(4240,20);render(4241,0);}
window.__showBattle=shot;shot();
pre.textContent=JSON.stringify({ok:true,enabled,natural:hash(natural),start,cases,cards:S.cardCatalog().length,catalogue});
}catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [['before','../recovery212/212/山河列传.html'],['after','../213-fire-action/山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="fire213-'+mode+'">');
 if(mode==='before')h=h.replace('const age=animate?(world.tick-event.at+alpha)/2:.4;','window.__fireTrace?.push({target:event.target});const age=animate?(world.tick-event.at+alpha)/2:.4;');
 else {h=h.replace('function drawFireAction(ctx,event,age){','function drawFireAction(ctx,event,age){window.__fireTrace?.push({...event,age});');h=h.replace('drawResident(ctx,rx,ry,color,drawOptions);','window.__fireDraw?.push({id:unit.id,throwing:drawOptions.fireThrow,tool:drawOptions.tool});drawResident(ctx,rx,ry,color,drawOptions);');}
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync('natural-fixture.json','utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync('building-'+mode+'.html',h);
}
