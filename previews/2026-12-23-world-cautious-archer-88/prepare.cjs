const fs=require('fs'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='building-proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,B=root.ShanheSandbox,C=root.ShanheWorldConflict,Combat=root.ShanheCombat;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world);ck(eq(natural,S.serialize(S.restore(natural))),'natural restore');
 const [a,b]=world.camps.filter(c=>c.formed);ck(a&&b&&a.tribe!==b.tribe,'two cities');
 for(let yy=40;yy<=60;yy++)for(let xx=40;xx<=60;xx++){const p=S.index(xx,yy);world.map.tiles[p]=S.T.grass;world.map.road[p]=world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.fire[p]=0;}
 world.map.revision++;world.laws.hunger=false;world.laws.armies=false;
 const archer=S.members(world,a).find(u=>S.ageOf(world,u)>=18), [primary,secondary,third]=S.members(world,b).filter(u=>S.ageOf(world,u)>=18);
 ck(archer&&primary&&secondary&&third,'real fixture persons');
 function setPerson(u,p,bow=false,cautious=false){W.interrupt(world,u);u.p=u.previous=p;u.hp=u.maxHp;u.hungry=0;u.guard=null;u.trip=null;u.embarked=null;u.expeditionBoat=null;u.attrs=bow?[3,5,18,18,10,3]:[12,6,6,5,3,5];u.card={...u.card,skills:bow?['识果']:[],temper:cautious?['谨慎']:[],abilities:[]};}
 setPerson(archer,S.index(50,50),true);setPerson(primary,S.index(48,50));setPerson(secondary,S.index(52,49));setPerson(third,S.index(52,51));
 world.warState=null;const raw=S.serialize(world);ck(eq(raw,S.serialize(S.restore(raw))),'fixture restore');
 let pulses=0;
 function probe(mode){
  const w=S.restore(raw),u=S.personAt(w,archer.id),p=S.personAt(w,primary.id),q=S.personAt(w,secondary.id),r=S.personAt(w,third.id),city=S.reportCamp(w,a.id),enemyCamp=S.reportCamp(w,b.id);
  const cautious=mode==='cautious'||mode==='singleCautious';
  if(cautious)u.card={...u.card,temper:['谨慎']};
  if(mode==='wide'||mode==='cautious')q.p=q.previous=S.index(54,49);
  if(mode==='terrain')w.map.tiles[S.index(51,50)]=S.T.rock;
  if(mode==='water')w.map.tiles[S.index(51,49)]=S.T.sea;
  const own=city.tribe,enemy=enemyCamp.tribe;
  const orders={warTribes:new Set([own,enemy]),enemies:new Map([[own,new Set([enemy])],[enemy,new Set([own])]]),manuals:new Map(),missions:new Map(),camps:new Map([[city.id,city],[enemyCamp.id,enemyCamp]])};
  const battle=new root.__BattleProbe(w,orders);
  const actor=battle.actor('p:'+u.id,u,own,{goal:p.p,camp:city,intercept:true,assault:false},'resident');
  const first=battle.actor('p:'+p.id,p,enemy,{goal:u.p,camp:enemyCamp,intercept:true,assault:false},'resident');
  let other=null;const single=mode==='single'||mode==='singleCautious'||mode==='terrain';
  if(!single)other=battle.actor('p:'+q.id,q,mode==='ally'?own:enemy,{goal:u.p,camp:enemyCamp,intercept:true,assault:false},'resident');
  if(mode==='closed')battle.actor('p:'+r.id,r,enemy,{goal:u.p,camp:enemyCamp,intercept:true,assault:false},'resident');
  if(mode==='dead')other.hp=0;
  if(mode==='retreat'){enemyCamp.p=S.index(56,52);other.retreat=true;other.hp=other.maxHp*.25;}
  if(mode==='low')actor.stamina=5;
  actor.attackCooldown=1;actor.actionCooldown=0;
  // Same actual deterministic roll; no mock or forced result.
  let c=w.randomCounter;while(S.hash(w.seed+Math.imul(c+1,15485863))>=actor.actionChance)c++;
  w.randomCounter=c;
  const stamina=actor.stamina,initial={x:actor.x,y:actor.y};
  // Actual pulse executes original readiness, contact, stamina, movement, integrate and events.
  const events=battle.step();pulses++;
  const event=events.find(e=>e.type==='backstep'&&e.unit===actor);
  const moved={x:actor.x,y:actor.y},vec={x:actor.moveX,y:actor.moveY};
  const end={x:initial.x+vec.x*.21,y:initial.y+vec.y*.21};
  const gap=other?Combat.gapTo(end,other):null;
  const out={weapon:actor.weapon,firstWeapon:first.weapon,initial,contact:actor.contact?.person?.id??null,primary:p.id,stamina,afterStamina:actor.stamina,maxStamina:actor.maxStamina,actionCooldown:actor.actionCooldown,action:Boolean(event),vec,end,moved,otherGap:gap,otherReach:other?Combat.WEAPONS[other.weapon].range:null,randomDelta:w.randomCounter-c};
  w.warClock=battle.elapsed;root.__SaveProbe(battle);const saved=S.serialize(w);ck(eq(saved,S.serialize(S.restore(saved))),'v13 '+mode);ck(finite(JSON.parse(saved)),'finite '+mode);
  return {w,out};
 }
 const modes=['single','threat','wide','cautious','singleCautious','ally','dead','retreat','terrain','closed','low'];
 const results=Object.fromEntries(modes.map(m=>[m,probe(m)]));
 const R=Object.fromEntries(modes.map(m=>[m,results[m].out]));
 ck(R.single.weapon==='bow'&&R.single.firstWeapon!=='bow'&&R.single.action&&R.single.vec.x>8&&Math.abs(R.single.vec.y)<.001,'single original direction '+JSON.stringify(R.single));
 ck(R.threat.action,'threat valid action '+JSON.stringify(R.threat));
 const implemented=Math.abs(R.threat.vec.y)>.1;
 const cautiousImplemented=Math.abs(R.cautious.vec.y-R.wide.vec.y)>.1;
 if(implemented){
  ck(R.threat.otherGap>R.threat.otherReach&&R.threat.stamina-R.threat.afterStamina===16,'avoids other reach at original cost '+JSON.stringify(R.threat));
  ck(R.ally.action&&R.dead.action&&R.retreat.action&&Math.abs(R.ally.vec.y)<.01&&Math.abs(R.dead.vec.y)<.01&&Math.abs(R.retreat.vec.y)<.01,'only actual active hostile '+JSON.stringify([R.ally,R.dead,R.retreat]));
 }
 if(cautiousImplemented)ck(R.cautious.otherGap>R.wide.otherGap+.35&&R.cautious.stamina-R.cautious.afterStamina===16&&R.cautious.randomDelta===R.wide.randomDelta,'cautious real decision same cost and roll');
 ck(R.singleCautious.action&&R.singleCautious.vec.x===R.single.vec.x&&R.singleCautious.vec.y===R.single.vec.y,'single unaffected by trait');
 ck(!R.low.action,'no action low stamina');
 // Display actual saved actor step on the map; this is a controlled fixture, not natural battle.
 const show=(w)=>{replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(S.index(50,50));view.camera.scale=17;view.clampCamera();openInspector('unit',archer.id);view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 show(results.cautious.w);window.__buildingField=()=>show(results.threat.w);
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,version:JSON.parse(raw).version,implemented,cautiousImplemented,pulses,results:R,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [n,file] of [['before','../86-fire-target/山河列传.html'],['shade','../87-archer-clear-lane/山河列传.html'],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="archer-lane-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);
 const testExpose='  root.ShanheWorldConflict = {';A.equal(h.split(testExpose).length,2);h=h.replace(testExpose,'  root.__BattleProbe=WorldBattle;root.__SaveProbe=saveCombat;\n'+testExpose);
 fs.writeFileSync('building-'+n+'.html',h);
}
