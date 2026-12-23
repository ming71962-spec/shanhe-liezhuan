const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,C=root.ShanheWorldConflict,K=root.ShanheKingdoms,ck=(x,m)=>{if(!x)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const valid=w=>{w.thrownItems=w.thrownItems.filter(e=>w.tick-e.at<S.throwLife);const r=S.serialize(w);ck(JSON.stringify(canon(JSON.parse(S.serialize(S.restore(r)))))===JSON.stringify(canon(JSON.parse(r))),'v13');return hash(r)};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
 replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=valid(world),[a,b]=world.camps.filter(c=>c.formed);ck(a&&b,'two camps');
 for(let y=35;y<=65;y++)for(let x=20;x<=80;x++){const p=S.index(x,y);world.map.tiles[p]=S.T.grass;world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.road[p]=world.map.fire[p]=0;world.map.treeStage[p]=0;}
 world.map.revision++;world.laws.hunger=false;world.laws.armies=true;world.laws.diplomacy=true;world.laws.angryVillagers=false;world.warState=null;world.recruits=[];world.raids=[];world.fruits=[];world.relations={};world.plots={};world.zoneCamps.fill(0);
 a.p=S.index(25,50);b.p=S.index(75,50);for(const c of [a,b]){c.storeAt=c.p;c.buildings=[{type:'bonfire',p:c.p,tier:1,ruin:false}];c.project=null;}
 for(const p of world.units){W.interrupt(world,p);p.p=p.previous=p.camp===a.id?a.p:b.p;p.insideBuilding=null;p.trip=null;p.guard=null;p.embarked=null;p.expeditionBoat=null;p.quarrel=null;p.marching=false;p.attackTarget=null;p.inCombat=false;p.militia=false;p.hungry=0;}
 const sides=[a,b].map((c,j)=>{const people=S.members(world,c).filter(u=>u.id!==c.leader&&S.ageOf(world,u)>=18).slice(0,4);ck(people.length===4,'4 adults');
  for(let i=0;i<people.length;i++){const u=people[i];u.militia=true;u.card={...u.card,skills:[],temper:[],abilities:[],tactic:undefined};u.legend=null;u.level=1;u.attrs=j?[34,12,8,8,5,5]:[8,10,7,8,6,9];u.hp=u.maxHp=300;u.mood=20;}
  c.army={soldiers:people.map(u=>u.id),captain:people[0].id,max:4,stage:'march',target:j?a.id:b.id,tactic:'standard',departed:S.dayOf(world)};
  return people;
 });
 const [captain,wounded,healthy,other]=sides[0],enemies=sides[1];
 captain.p=captain.previous=S.index(49,50);captain.hp=9;captain.maxHp=20;
 wounded.p=wounded.previous=S.index(49,49);wounded.hp=10;W.orderRetreat(world,wounded,a);
 healthy.p=healthy.previous=S.index(44,49);healthy.attrs=[9,10,7,16,6,24];healthy.card={...healthy.card,temper:['沉着','忠诚']};
 other.p=other.previous=S.index(48,50);other.attrs=[12,10,7,5,6,4];
 if(window.__none){healthy.hp=10;other.hp=10;W.orderRetreat(world,healthy,a);W.orderRetreat(world,other,a);}
 for(let i=0;i<enemies.length;i++){enemies[i].p=enemies[i].previous=S.index(i===0?50:52,50+i*2);}
 world.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:S.dayOf(world),lastProgress:S.dayOf(world),target:b.p,tension:100};
 const initial=valid(world),logs=[];
 const old=root.__WorldBattle.prototype.onDeath;
 root.__WorldBattle.prototype.onDeath=function(unit,source){
  if(unit.person?.id!==captain.id)return old.call(this,unit,source);
  const now=this.elapsed,at={x:unit.x,y:unit.y},roster=this.units.filter(a=>a.person?.id&&a.homeCamp===unit.homeCamp&&a.key!==unit.key).map(a=>({id:a.person.id,hp:a.hp,retreat:!!a.retreat,task:a.person.task?.type,d:Math.hypot(a.x-unit.x,a.y-unit.y),p:a.person.p,personHP:a.person.hp}));
  let response=old.call(this,unit,source);logs.push({now,at,roster,all:a.army.soldiers.map(id=>{const p=S.personAt(world,id);return {id,p:p.p,hp:p.hp,task:p.task?.type,alive:p.alive}}),successor:a.army.captain,killer:source?.person?.id});return response;
 };
 let n=0;
 while(captain.alive&&n++<18){world.tick++;for(const u of world.units){u.inCombat=false;u.marching=false;}C.tick(world);}
 const result={ok:true,natural,initial,dead:!captain.alive,ticks:n,logs,camp:a.id,ids:{captain:captain.id,wounded:wounded.id,healthy:healthy.id,other:other.id},successor:a.army.captain,command:a.army.battleCommand,tactic:a.army.tactic,final:valid(world),catalogue:hash(JSON.stringify(S.cardCatalog()))};
 if(window.__fixed&&window.__none){ck(result.successor==null&&a.army.stage==='muster'&&!result.command,'no fictional commander if all survivors withdrawing');result.stage=a.army.stage;result.regroupUntil=a.army.regroupUntil;ck(world.history.some(e=>e.type==='军旗失落'),'real flag loss event');}
 else if(window.__fixed){ck(result.successor===healthy.id,'real nearby skilled survivor leads');ck(!result.command,'stale fallen command removed');ck(logs[0].roster.find(x=>x.id===other.id).d<logs[0].roster.find(x=>x.id===healthy.id).d,'nearer low command alternative');}
 else ck(result.successor===wounded.id,'old real wrong selection');
 if(window.__fixed&&!window.__none){world.tick++;for(const u of world.units){u.inCombat=false;u.marching=false;}C.tick(world);result.next={captain:a.army.captain,command:a.army.battleCommand,tactic:a.army.tactic,final:valid(world)};ck(result.next.captain===healthy.id&&result.next.command,'actual next commander order');}
 ck(!captain.alive&&logs.length===1,'actual captain death required '+JSON.stringify(result));
 view.setWorld(world);view.resize();view.focus(S.index(49,50));view.camera.scale=38;view.clampCamera();window.__showBattle=()=>{view.resize();view.focus(S.index(49,50));view.camera.scale=38;view.clampCamera();};
 pre.textContent=JSON.stringify(result);
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [['before',"D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\156-真实木屑辨识候选\\山河列传.html"],['after',"D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\157-真实战场接旗候选\\山河列传.html"],['after-none',"D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\157-真实战场接旗候选\\山河列传.html"]]){
let h=fs.readFileSync(file,'utf8');const all=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(all.length,20);all.forEach(m=>new vm.Script(m[1]));
h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="captain-audit-'+mode+'">').replace('  root.ShanheWorldConflict = {','  root.__WorldBattle=WorldBattle;\n  root.ShanheWorldConflict = {');
h=h.replace('  function flashNews(){',()=> 'window.__fixed='+(mode!=='before')+';window.__none='+(mode==='after-none')+';('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}
