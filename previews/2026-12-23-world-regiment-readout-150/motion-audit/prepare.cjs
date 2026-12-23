const fs=require('fs'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
try{
const W=S.settlementSim,C=root.ShanheWorldConflict,K=root.ShanheKingdoms;
const ck=(x,m)=>{if(!x)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
const check=w=>{w.thrownItems=w.thrownItems.filter(o=>w.tick-o.at<S.throwLife);const r=S.serialize(w);ck(finite(JSON.parse(r)),'NaN');ck(JSON.stringify(canon(JSON.parse(S.serialize(S.restore(r)))))===JSON.stringify(canon(JSON.parse(r))),'v13');return hash(r)};
document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
let current=null;const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-(b.radius??0));const ranges={sword:1.4,spear:2.2,hammer:1.5,bow:9};
const proto=root.__WorldBattle.prototype,steer=proto.steer,integrate=proto.integrate,choose=proto.closestContact;
proto.closestContact=function(u,enemies){
 const old=u.contact;const r=choose.call(this,u,enemies);
 if(current&&u.person?.militia&&u.weapon!=='bow'){
 const next=r[0],q=current.samples;
 if(old?.hp&&next?.hp&&old!==next){q.switches++;if(this.lineStrike(u,old))q.switchValid++;if(q.switchExamples.length<12)q.switchExamples.push({id:u.person.id,at:this.elapsed,old:old.person?.id,next:next.person?.id,oldGap:gap(u,old),newGap:gap(u,next),oldRetreat:!!old.retreat,windup:!!u.windupAt,legalOld:this.lineStrike(u,old)});}
 }
 return r;
};
const flags=new WeakMap();
proto.steer=function(u,m,l){
 const target=m.target,eligible=!!target?.hp&&!u.stun&&!u.motion&&this.lineStrike(u,target);
 const before={x:u.x,y:u.y,vx:u.vx,vy:u.vy,drive:Math.hypot(u.driveX??0,u.driveY??0)};
 const r=steer.call(this,u,m,l);
 if(current&&u.person?.id&&u.person.militia){
 let q=current.samples,drive=Math.hypot(u.driveX??0,u.driveY??0);
 q.total++;if(eligible){q.eligible++;if(drive>1e-6)q.violations++;}
 if(u.lineBraced)q.braced++;
 if(u.weapon!=='bow'&&drive>.25){
 q.meleeDrive++;
 if(u.retreat)q.driveRetreat++;
 else if(u.motion||u.stun)q.driveBurst++;
 else if(!target?.hp)q.driveRoute++;
 else if(!this.canMeleeHit(u,target))q.driveObstructed++;
 else if(target.retreat)q.drivePursuit++;
 else if(gap(u,target)>ranges[u.weapon])q.driveApproach++;
 else {q.driveInRange++;if(q.driveExamples.length<15)q.driveExamples.push({id:u.person.id,at:this.elapsed,weapon:u.weapon,target:target.person?.id,targetArmy:!!target.move?.army,targetRetreat:!!target.retreat,drive,range:ranges[u.weapon],gap:gap(u,target),brace:!!u.lineBraced,windup:!!u.windupAt,formation:this.lineFighter(u),targetFormation:this.lineFighter(target),outside:this.outsideOrder(u,target)});}
 }
 if(u.lineBraced)flags.set(u,{eligible,drive,before,knock:Math.hypot(u.knockX,u.knockY),crowd:Math.hypot(u.vx-u.knockX,u.vy-u.knockY)});
 }
 return r;
};
proto.integrate=function(u){
 const f=flags.get(u);const r=integrate.call(this,u);
 if(current&&f){
 const travel=Math.hypot(u.x-f.before.x,u.y-f.before.y),q=current.samples;q.bracedTravel+=travel;
 if(f.knock>.1)q.bracedKnockTravel+=travel;
 else if(f.crowd>.1)q.bracedCrowdTravel+=travel;
 if(f.knock<.1&&travel>.06){q.bracedLargeCrowd++;if(q.crowdExamples.length<8)q.crowdExamples.push({id:u.person.id,travel,crowd:f.crowd,knock:f.knock});}
 flags.delete(u);
 }
 return r;
};
function setup(shape){
 const w=S.restore(NATURAL_FIXTURE),[a,b]=w.camps.filter(c=>c.formed);ck(a&&b&&a.tribe!==b.tribe,'two camps');
 for(let yy=30;yy<=70;yy++)for(let xx=20;xx<=80;xx++){const p=S.index(xx,yy);w.map.tiles[p]=(shape==='pass'||shape==='narrow')&&xx>=49&&xx<=51&&(yy<(shape==='narrow'?49:48)||yy>(shape==='narrow'?50:52))?S.T.rock:S.T.grass;w.map.road[p]=w.map.resource[p]=w.map.stock[p]=w.map.capacity[p]=w.map.fire[p]=0;w.map.treeStage[p]=0;}
 w.map.revision++;w.laws.hunger=false;w.laws.armies=true;w.laws.diplomacy=true;w.laws.angryVillagers=false;w.warState=null;w.recruits=[];w.raids=[];w.relations={};w.plots={};w.fruits=[];w.zoneCamps.fill(0);
 a.p=S.index(25,50);b.p=S.index(75,50);a.buildings=[{p:a.p,type:'bonfire',tier:1,ruin:false}];b.buildings=[{p:b.p,type:'bonfire',tier:1,ruin:false}];a.project=null;b.project=null;
 for(const person of w.units){W.interrupt(w,person);person.p=person.previous=person.camp===a.id?a.p:b.p;person.guard=null;person.trip=null;person.embarked=null;person.expeditionBoat=null;person.quarrel=null;person.attackTarget=null;person.inCombat=false;person.marching=false;person.militia=false;person.insideBuilding=null;}
 const sides=[a,b].map((c,j)=>{
  const people=S.members(w,c).filter(u=>u.id!==c.leader&&S.ageOf(w,u)>=18);
  while(people.length<10){const card=W.makeCard(w,1),u=W.makeUnit(w,card,c.p,null,c.id);people.push(u);}
  people.splice(10);
  for(let i=0;i<people.length;i++){const u=people[i],bow=i>=7;u.militia=true;
   const yy=shape==='narrow'?49+i%2:shape==='pass'?48+i%5:45+i%7,xx=j?52+Math.floor(i/5)*2:48-Math.floor(i/5)*2;
   u.p=u.previous=S.index(xx,yy);u.hp=u.maxHp=300;u.hungry=0;u.attrs=bow?[4,5,18,18,7,3]:i%3===1?[9,9,7,8,5,22]:[12,8,10,10,5,7];u.card={...u.card,skills:[],temper:[],abilities:[]};u.legend=null;u.level=1;u.titles=[];}
  c.army={soldiers:people.map(u=>u.id),captain:people[0].id,max:people.length,stage:'march',target:j?a.id:b.id,tactic:'standard',departed:S.dayOf(w)};
  return people.map(u=>u.id);
 });
 w.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:S.dayOf(w),lastProgress:S.dayOf(w),target:b.p,tension:100};
 return {w,sides};
}
let last=null;const results=[];
for(const shape of ['open','pass','narrow']){
 const {w,sides}=setup(shape);const initial=check(w);const sample={total:0,eligible:0,violations:0,braced:0,meleeDrive:0,driveRetreat:0,driveBurst:0,driveRoute:0,driveObstructed:0,drivePursuit:0,driveApproach:0,driveInRange:0,driveExamples:[],switches:0,switchValid:0,switchExamples:[],bracedTravel:0,bracedKnockTravel:0,bracedCrowdTravel:0,bracedLargeCrowd:0,crowdExamples:[]};current={samples:sample};let hits=0,shots=0;
 for(let i=0;i<16;i++){w.tick++;for(const u of w.units){u.inCombat=false;u.marching=false;}C.tick(w);const v=C.visual(w);for(const e of v?.effects??[]){if(e.type==='hit')hits++;if(e.type==='shot')shots++;}}
 current=null;const hp=sides.map(ids=>ids.map(id=>S.personAt(w,id).hp));results.push({shape,initial,final:check(w),sample,hits,shots,hp});last=w;
 }
replaceWorld(last,0,false);view.setWorld(world);view.resize();view.focus(S.index(50,50));view.camera.scale=20;view.clampCamera();
pre.textContent=JSON.stringify({ok:true,results,cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog()))});
}catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
let h=fs.readFileSync('../148-cloud-bubble-art/山河列传.html','utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="combat-audit-149">').replace('  root.ShanheWorldConflict = {','  root.__WorldBattle=WorldBattle;\n  root.ShanheWorldConflict = {');
h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync('natural-fixture.json','utf8')))+')();\n  function flashNews(){');
fs.writeFileSync('building-audit.html',h);
