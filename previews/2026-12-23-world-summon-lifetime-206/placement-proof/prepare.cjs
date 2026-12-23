const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,F=root.ShanheWorldConflict,K=root.ShanheKingdoms,C=root.ShanheCombat,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 const validate=(w,label)=>{const raw=S.serialize(w);ck(finite([w.units,w.camps,w.recruits,w.warState]),'finite '+label);ck(JSON.stringify(canon(JSON.parse(raw)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(raw))))),'v13 '+label);return raw;};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=S.serialize(world),catalogue=hash(JSON.stringify(S.cardCatalog()));
 const dry=q=>W.safeWalk(world.map,q)&&!S.isWater(world.map.tiles[q]);
 const oldProbe=new window.__qaBattle(world,{enemies:new Map(),manuals:new Map(),treeContacts:new Map()});
 const pos=p=>({x:S.xOf(p)+.5,y:S.yOf(p)+.5});
 const building=new Set(world.camps.flatMap(c=>c.buildings.filter(b=>b.type!=='field'&&!b.ruin).map(b=>b.p)));
 const spots={};
 for(let p=0;p<world.map.tiles.length;p++){
   if(!dry(p)||building.has(p)||S.xOf(p)<4||S.xOf(p)>S.WIDTH-5||S.yOf(p)<4||S.yOf(p)>S.HEIGHT-5)continue;
   const origin=pos(p),ring=Array.from({length:8},(_,i)=>({x:origin.x+Math.cos(i*Math.PI/4)*1.4,y:origin.y+Math.sin(i*Math.PI/4)*1.4}));
   const legal=ring.map(a=>oldProbe.canMove(origin,a.x,a.y)&&oldProbe.landBetween(origin,a)&&dry(S.index(Math.floor(a.x),Math.floor(a.y))));
   const crossed=ring.filter(a=>oldProbe.canMove(origin,a.x,a.y)&&!oldProbe.landBetween(origin,a)).length;
   const blocked=ring.filter(a=>!oldProbe.canMove(origin,a.x,a.y)).length;
   const reachable=[];
   for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++)if(dx||dy){
     const q=S.index(S.xOf(p)+dx,S.yOf(p)+dy);
     if(dry(q)&&!building.has(q)&&oldProbe.landBetween(origin,pos(q)))reachable.push(q);
   }
   const enemy=reachable.find(q=>S.distance(p,q)>=2&&S.distance(p,q)<=3)??reachable.find(q=>S.distance(p,q)===1);
   if(enemy==null)continue;
   const site={p,enemy,blocked,crossed,reachable:reachable.length,legal:legal.filter(Boolean).length};
   if(!blocked&&!crossed&&legal.every(Boolean)&&reachable.length>=20&&!spots.open)spots.open=site;
   if(blocked>=3&&reachable.length>=10&&!spots.cliff&&ring.some(a=>world.map.tiles[S.index(Math.floor(a.x),Math.floor(a.y))]===S.T.rock))spots.cliff=site;
   if(crossed>0&&reachable.length>=9&&!spots.corner)spots.corner=site;
   if(reachable.length<=5&&!spots.tight)spots.tight=site;
 }
 ck(spots.open&&spots.cliff,'natural sites '+JSON.stringify(spots)); if(!spots.corner)spots.corner={p:spots.open.p,enemy:spots.open.p-1,controlled:'two-rock corner'};if(!spots.tight)spots.tight={p:spots.open.p,enemy:spots.open.p-1,controlled:'two-cell pocket'};
 const template=S.cardCatalog().find(c=>c.tier>=3&&root.ShanheAbilities.arenaCard(c).abilities.includes('summon'));ck(template,'real public commander');
 const cases={},shots=[];const newer=typeof oldProbe.eliteSlots==='function';
 function scenario(label,site){
  replaceWorld(S.restore(natural),0,false);const [ca,cb]=world.camps.filter(c=>c.formed);
  world.laws.hunger=false;world.laws.armies=false;world.warState=null;world.recruits=[];world.raids=[];world.boats=[];world.relations={};
  if(site.controlled){const blocks=site.controlled==='two-rock corner'?[site.p+1,site.p+S.WIDTH]:Array.from({length:49},(_,i)=>S.index(S.xOf(site.p)+i%7-3,S.yOf(site.p)+Math.floor(i/7)-3)).filter(q=>q!==site.p&&q!==site.enemy);for(const q of blocks){world.map.tiles[q]=S.T.rock;world.map.road[q]=world.map.resource[q]=world.map.stock[q]=world.map.capacity[q]=world.map.fire[q]=0;}world.map.revision++;} const card={...structuredClone(template),id:world.nextCard++};world.cards.push(card);const caster=S.deploy(world,card.id,site.p);W.moveMember(world,caster,ca.id);
  const enemy=S.members(world,cb).find(x=>S.ageOf(world,x)>=18&&!x.legend);
  for(const [u,at] of [[caster,site.p],[enemy,site.enemy]]){W.interrupt(world,u);u.p=u.previous=u.priorTile=at;u.insideBuilding=null;u.trip=null;u.embarked=null;u.guard=null;u.quarrel=null;u.attackTarget=null;u.inCombat=false;u.marching=false;u.militia=false;u.hp=u.maxHp;}
  ck(S.commandAttack(world,caster.id,enemy.id)===null,'actual battle order');
  const f=ca.tribe,e=cb.tribe,orders={warTribes:new Set([f,e]),enemies:new Map([[f,new Set([e])],[e,new Set([f])]]),manuals:new Map([['p:'+caster.id,new Set(['p:'+enemy.id])],['p:'+enemy.id,new Set(['p:'+caster.id])]]),treeContacts:new Map(),missions:new Map(),camps:new Map([[ca.id,ca],[cb.id,cb]]),raids:new Map()};
  const battle=new window.__qaBattle(world,orders);
  const a=battle.actor('p:'+caster.id,caster,f,{goal:site.enemy,camp:ca,assault:true},'core'),b=battle.actor('p:'+enemy.id,enemy,e,{goal:site.p,camp:cb},'resident');
  a.contact=b;b.contact=a;ck(a.abilities.includes('summon')&&battle.canSummon(a)&&battle.landBetween(a,b),'actual eligible commander');
  const start=battle.elapsed;const planned=newer?battle.eliteSlots(a,8):null;
  battle.trySummon(a);
  const roster=battle.units.filter(u=>u.role==='elite'),actual=roster.map(u=>({key:u.key,x:u.x,y:u.y,p:S.index(Math.floor(u.x),Math.floor(u.y)),sameLand:battle.landBetween(a,u),dry:dry(S.index(Math.floor(u.x),Math.floor(u.y))),dist:C.distance(a,u),owner:u.person.owner,hp:u.hp,expires:u.person.expires}));
  const metrics={count:roster.length,uniqueTiles:new Set(actual.map(x=>x.p)).size,uniquePositions:new Set(actual.map(x=>x.x+','+x.y)).size,atCaster:actual.filter(x=>x.dist<.8).length,crossed:actual.filter(x=>!x.sameLand).length,wet:actual.filter(x=>!x.dry).length,
   minPair:actual.length>1?Math.min(...actual.flatMap((u,i)=>actual.slice(i+1).map(v=>C.distance(u,v)))):null,cooldown:a.abilityReady.summon??0,cast:battle.events.some(e=>e.type==='summon')};
  if(newer){
    if(roster.length){ck(roster.length>=6&&roster.length<=8&&metrics.uniqueTiles===roster.length&&metrics.uniquePositions===roster.length&&!metrics.atCaster&&!metrics.crossed&&!metrics.wet&&metrics.minPair>=.8-1e-8,'legal distinct actual birth '+label);ck(actual.every(x=>x.hp===70&&Math.abs(x.expires-start-31)<1e-8&&x.owner===a.key),'true unchanged life');ck(Math.abs(metrics.cooldown-start-18)<1e-8&&metrics.cast,'true unchanged cooldown');}
    else ck(planned.length<6&&!metrics.cast&&metrics.cooldown===0,'deferred without cooldown');
  }else ck(roster.length===8,'old always creates full batch');
  const firstEvents=battle.events.slice();for(let i=0;i<12;i++)firstEvents.push(...battle.step());
  world.warClock=battle.elapsed;window.__qaSave(battle);
  const raw=validate(world,label);ck(world.units.some(x=>x.id===caster.id)&&world.recruits.every(x=>x.key.startsWith('e:')),'temporary no citizen');
  window.__qaVisual.set(world,{units:battle.units,structures:[],arrows:[],arrowFrames:[[],[]],bannerFrames:null,shells:[],effects:firstEvents,start,end:battle.elapsed});
  view.setWorld(world);view.resize();view.focus(site.p);view.camera.scale=38;view.clampCamera();view.render({now:1000,speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
  shots.push({label,raw,p:site.p,frame:canvas.toDataURL('image/png')});
  cases[label]={site,metrics,actual,planned,after:world.recruits.length,state:hash(raw)};
 }
 for(const [label,site] of Object.entries(spots))scenario(label,site);
 ck(hash(JSON.stringify(S.cardCatalog()))===catalogue,'catalogue unchanged');
 const s=shots.find(s=>s.label==='cliff');window.__flagCanvas=s.frame;window.__showBattle=()=>{replaceWorld(S.restore(s.raw),0,false);view.setWorld(world);view.resize();view.focus(s.p);view.camera.scale=38;view.clampCamera();view.render({now:2000,speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 window.__showBattle();pre.textContent=JSON.stringify({ok:true,natural:hash(natural),spots,newer,cases,version:13,cards:S.cardCatalog().length,catalogue});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [['before',process.argv[2]],['after',process.argv[3]]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="recruit205-'+mode+'">');
 const mark='  root.ShanheWorldConflict = {';A.equal(h.split(mark).length,2);h=h.replace(mark,'  window.__qaBattle=WorldBattle;window.__qaSave=saveCombat;window.__qaVisual=viewByWorld;\n'+mark);
 h=h.replace('  function flashNews(){',()=> '('+hook.toString().replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}