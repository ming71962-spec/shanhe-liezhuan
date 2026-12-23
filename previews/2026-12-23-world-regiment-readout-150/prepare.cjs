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
function setup(shape){
 const w=S.restore(NATURAL_FIXTURE),[a,b]=w.camps.filter(c=>c.formed);ck(a&&b&&a.tribe!==b.tribe,'two camps');
 for(let yy=30;yy<=70;yy++)for(let xx=20;xx<=80;xx++){const p=S.index(xx,yy);w.map.tiles[p]=shape==='pass'&&xx>=49&&xx<=51&&(yy<48||yy>52)?S.T.rock:S.T.grass;w.map.road[p]=w.map.resource[p]=w.map.stock[p]=w.map.capacity[p]=w.map.fire[p]=0;w.map.treeStage[p]=0;}
 w.map.revision++;w.laws.hunger=false;w.laws.armies=true;w.laws.diplomacy=true;w.laws.angryVillagers=false;w.warState=null;w.recruits=[];w.raids=[];w.relations={};w.plots={};w.fruits=[];w.zoneCamps.fill(0);
 a.p=S.index(25,50);b.p=S.index(75,50);a.buildings=[{p:a.p,type:'bonfire',tier:1,ruin:false}];b.buildings=[{p:b.p,type:'bonfire',tier:1,ruin:false}];a.project=null;b.project=null;
 for(const person of w.units){W.interrupt(w,person);person.p=person.previous=person.camp===a.id?a.p:b.p;person.guard=null;person.trip=null;person.embarked=null;person.expeditionBoat=null;person.quarrel=null;person.attackTarget=null;person.inCombat=false;person.marching=false;person.militia=false;person.insideBuilding=null;}
 const sides=[a,b].map((c,j)=>{
  const people=S.members(w,c).filter(u=>u.id!==c.leader&&S.ageOf(w,u)>=18);
  while(people.length<10){const card=W.makeCard(w,1),u=W.makeUnit(w,card,c.p,null,c.id);people.push(u);}
  people.splice(10);
  for(let i=0;i<people.length;i++){const u=people[i],bow=i>=7;u.militia=true;
   const yy=shape==='pass'?48+i%5:45+i%7,xx=j?52+Math.floor(i/5)*2:48-Math.floor(i/5)*2;
   u.p=u.previous=S.index(xx,yy);u.hp=u.maxHp=300;u.hungry=0;u.attrs=bow?[4,5,18,18,7,3]:i%3===1?[9,9,7,8,5,22]:[12,8,10,10,5,7];u.card={...u.card,skills:[],temper:[],abilities:[]};u.legend=null;u.level=1;u.titles=[];}
  c.army={soldiers:people.map(u=>u.id),captain:people[0].id,max:people.length,stage:'march',target:j?a.id:b.id,tactic:'standard',departed:S.dayOf(w)};
  return people.map(u=>u.id);
 });
 w.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:S.dayOf(w),lastProgress:S.dayOf(w),target:b.p,tension:100};
 return {w,sides};
}
const {w,sides}=setup('pass');const initial=check(w);
for(let i=0;i<16;i++){w.tick++;for(const u of w.units){u.inCombat=false;u.marching=false;}C.tick(w);}
const final=check(w),camps=w.camps.filter(c=>c.formed),actual=C.visual(w);
const r=()=>camps.map(c=>C.regimentReadout?.(w,c));
const field=r(),has=typeof C.regimentReadout==='function';
const genuine=camps.map(c=>actual.units.filter(a=>a.person?.camp===c.id&&a.person.militia&&a.hp>0&&a.person.alive&&a.move?.camp===c&&(a.move?.army||a.move?.intercept)&&a.contact?.hp));
if(has){
 for(let j=0;j<camps.length;j++){
  const s=field[j],c=camps[j];ck(s.registered===10,'actual roster');ck(s.contacts>0&&s.contacts<=10&&s.contacts===s.contactIds.length,'actual contacts');
  ck(s.braced>0&&s.ranged>0&&s.braced+s.ranged+s.closing<=s.contacts,'detail subsets');
  ck(s.command===c.army.battleCommand&&s.commandLabel,'actual command');
  for(const id of s.contactIds){const a=genuine[j].find(a=>a.person.id===id);ck(a&&(a.windupTarget?.hp||a.contact?.hp)&&K.enemies(w,a.faction,(a.windupTarget?.hp?a.windupTarget:a.contact).faction),'real target');}
  for(const id of s.bracedIds){const a=genuine[j].find(a=>a.person.id===id);ck(a?.lineBraced&&!a.stun&&!a.motion,'real planted');}
  for(const id of s.rangedIds){const a=genuine[j].find(a=>a.person.id===id);ck(a?.weapon==='bow','real bow');}
  ck(s.localContacts>0,'local contact count');
 }
 const restored=S.restore(S.serialize(w));for(const c of restored.camps.filter(c=>c.formed)){
  const s=C.regimentReadout(restored,c);ck(!s.runtime&&!s.contacts&&!s.braced&&!s.ranged&&!s.command,'no restored fake battle');
 }
}
ck(check(w)===final,'readout no mutation');
replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(S.index(50,50));view.camera.scale=20;view.clampCamera();
const render=(scale)=>{view.camera.scale=scale;view.clampCamera();window.__bannerTrace=[];view.render({now:performance.now(),speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});return window.__bannerTrace;};
const low=render(12),near=render(20);
window.__showMap=(scale=20)=>{closeInspector();view.resize();view.focus(S.index(50,50));view.camera.scale=scale;view.clampCamera();return render(scale);};
window.__showPanel=()=>openInspector('camp',camps[0].id);
window.__selected=()=>selected;
window.__expected=()=>field;
window.__negative=()=>{
 const target=S.personAt(w,sides[0][1]);target.hp=1;w.tick++;for(const u of w.units){u.inCombat=false;u.marching=false;}C.tick(w);
 const afterWound=r(),actualRetreat=target.alive&&((target.task?.type==='withdraw')||w.warState?.actors?.['p:'+target.id]?.retreat);
 if(has&&actualRetreat)ck(afterWound[0].withdrawIds.includes(target.id)&&!afterWound[0].contactIds.includes(target.id),'true wounded withdrawal no front contact');
 const pair=w.relations[K.keyFor(camps[0].tribe,camps[1].tribe)];K.peace(w,pair,true);
 const peaceful=r();if(has)ck(peaceful.every(s=>s.contacts===0&&s.localContacts===0&&s.command===null),'peace cancels stale contact');
 return {actualRetreat,alive:target.alive,hp:target.hp,afterWound,peaceful,state:check(w)};
};
window.__showMap();
pre.textContent=JSON.stringify({ok:true,initial,final,has,field,low,near,hp:sides.map(ids=>ids.map(id=>S.personAt(w,id).hp)),cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog()))});
}catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const files=[['before','../148-cloud-bubble-art/山河列传.html'],['mid','../149-regiment-readout/山河列传.html'],['after','../150-regiment-banners/山河列传.html']];
for(const [n,file] of files){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="regiment-qa-'+n+'">');
 const marker='      const bx=Math.round(box.x-width/2),by=Math.round(box.y-height/2);\n      if(retreat){';
 A.equal(h.split(marker).length,2);h=h.replace(marker,"      if(window.__bannerTrace&&banner.kind==='army')window.__bannerTrace.push({text:banner.text,engaged:banner.engaged,x:box.x,y:box.y,w:width,h:height});\n"+marker);
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync('natural-fixture.json','utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync('building-'+n+'.html',h);
}
