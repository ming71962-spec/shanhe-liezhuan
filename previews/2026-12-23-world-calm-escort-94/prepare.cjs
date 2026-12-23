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
 for(let yy=35;yy<=65;yy++)for(let xx=35;xx<=80;xx++){const p=S.index(xx,yy);world.map.tiles[p]=S.T.grass;world.map.road[p]=world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.fire[p]=0;}
 world.map.revision++;world.laws.hunger=false;world.laws.armies=false;
 const [fighter,follower,engineer]=S.members(world,a).filter(u=>S.ageOf(world,u)>=18&&u.id!==a.leader);
 const [enemy]=S.members(world,b).filter(u=>S.ageOf(world,u)>=18&&u.id!==b.leader);
 ck(fighter&&follower&&engineer&&enemy,'real non-ruler fixture persons');
 const K=root.ShanheKingdoms;
 function setPerson(u,p){W.interrupt(world,u);u.p=u.previous=p;u.hp=u.maxHp;u.hungry=0;u.guard=null;u.trip=null;u.embarked=null;u.expeditionBoat=null;u.attrs=[12,6,6,5,3,5];u.card={...u.card,skills:[],temper:[],abilities:[]};u.militia=true;}
 for(const u of world.units)u.militia=false;
 setPerson(fighter,S.index(54,50));setPerson(follower,S.index(53,51));setPerson(engineer,S.index(54,51));setPerson(enemy,S.index(60,50));
 engineer.militia=false;engineer.card={...engineer.card,abilities:['cannon']};
 a.p=S.index(48,50);b.p=S.index(70,50);
 a.buildings=[];b.buildings=[];a.project={p:S.index(54,50),type:'cannon',tier:1,progress:0,materials:false,worker:engineer.id,architect:engineer.id};
 a.army={soldiers:[fighter.id,follower.id],captain:fighter.id,max:2,stage:'march',target:b.id,tactic:'fortify',departed:S.dayOf(world)};
 b.army={soldiers:[enemy.id],captain:enemy.id,max:1,stage:'march',target:a.id,tactic:'standard',departed:S.dayOf(world)};
 world.laws.armies=true;world.warState=null;const raw=S.serialize(S.restore(S.serialize(world)));ck(eq(raw,S.serialize(S.restore(raw))),'fixture restore');
 let pulses=0;
 function probe(mode){
  const w=S.restore(raw),u=S.personAt(w,fighter.id),v=S.personAt(w,follower.id),p=S.personAt(w,enemy.id),city=S.reportCamp(w,a.id),enemyCamp=S.reportCamp(w,b.id);
  const own=city.tribe,foe=enemyCamp.tribe;
  K.startWar(w,own,foe,enemyCamp.p,true);
  if(['inside','calm','ordinary','calmActive','cross'].includes(mode))p.p=p.previous=S.index(57,50);
  if(mode==='immediate'||mode==='strike'){u.p=u.previous=S.index(58,50);p.p=p.previous=S.index(59,50);}
  if(mode==='bow'||mode==='bowFar'){u.attrs=[3,5,18,18,10,3];u.card={...u.card,skills:['识果']};if(mode==='bowFar')p.p=p.previous=S.index(65,50);}
  if(mode==='ownWithdraw')u.hp=u.maxHp*.25;
  if(mode==='muster'){city.army.stage='muster';city.army.max=20;city.army.musterSince=S.dayOf(w);city.project=null;}
  if(mode==='open')city.project=null;
  if(mode==='follower'){u.p=u.previous=S.index(50,54);v.p=v.previous=S.index(50,50);}
  if(['outside','ordinary','calm','immediate','open','manual'].includes(mode))p.hp=p.maxHp*.25;
  if(['calm','calmActive'].includes(mode))u.card={...u.card,temper:['沉着']};
  const missions=new Map(),rivals=new Map([[own,new Set([foe])],[foe,new Set([own])]]);
  K.armyOrders(w,missions,S.membersByCamp(w),rivals);
  const stage=city.army.stage, move=missions.get(mode==='follower'?v.id:u.id), foeMove=missions.get(p.id);
  ck(move&&foeMove,'real army orders '+mode+' '+stage);
  if(mode==='muster')ck(stage==='muster'&&move.leash===3,'actual muster');else if(mode!=='open')ck(stage==='escort'&&move.hold&&move.leash===4&&move.goal===city.project.p,'genuine engineering order '+mode+' '+JSON.stringify({stage,move:move?.goal,hold:move?.hold,leash:move?.leash}));
  else ck(move.leash===9&&!move.hold,'open march actual');
  const orders={warTribes:new Set([own,foe]),enemies:rivals,manuals:new Map(),missions,camps:new Map([[city.id,city],[enemyCamp.id,enemyCamp]])};
  if(mode==='manual')orders.manuals.set('p:'+u.id,new Set(['p:'+p.id]));
  const battle=new root.__BattleProbe(w,orders);
  const add=(person,tribe)=>battle.actor('p:'+person.id,person,tribe,missions.get(person.id),'resident');
  const captain=add(u,own),actor=mode==='follower'?add(v,own):captain;
  const target=add(p,foe);
  if(mode==='follower')target.hp=0;
  for(const q of battle.units){q.attackCooldown=1;q.actionCooldown=1;}
  const pos={x:actor.x,y:actor.y};const events=[];if(mode==='strike')actor.attackCooldown=0;for(let i=0;i<(mode==='strike'?16:1);i++){events.push(...battle.step().filter(e=>e.unit===actor||e.source===actor).map(e=>e.type));pulses++;}
  let crossed=null;
  if(mode==='cross'){target.x=60.5;target.y=50.5;const m=battle.movement(actor);crossed={chase:m.target===target,goal:m.goal?{x:m.goal.x,y:m.goal.y}:null};}
  const out={mode,stage,weapon:actor.weapon,order:{goal:move.goal,hold:move.hold,leash:move.leash,anchor:move.anchor??null},contact:actor.contact?.person?.id??null,target:p.id,retreat:target.retreat,dx:actor.x-pos.x,dy:actor.y-pos.y,crossed,ownRetreat:actor.retreat,events,targetHp:target.hp};
  w.warClock=battle.elapsed;root.__SaveProbe(battle);const saved=S.serialize(w);ck(eq(saved,S.serialize(S.restore(saved))),'v13 '+mode);ck(finite(JSON.parse(saved)),'finite '+mode);
  return {w,out};
 }
 const modes=['outside','activeOutside','inside','calm','ordinary','calmActive','immediate','manual','open','follower','cross','bow','bowFar','muster','ownWithdraw','strike'];
 const results=Object.fromEntries(modes.map(m=>[m,probe(m)]));const R=Object.fromEntries(modes.map(m=>[m,results[m].out]));
 const bounded=typeof root.__BattleProbe.prototype.orderBoundary==='function';
 ck(R.outside.retreat,'real retreat');ck(!R.activeOutside.retreat,'actual active');
 for(const m of ['inside','ordinary','calmActive','immediate','manual','open','bow'])ck(R[m].contact===R[m].target,'control '+m+' '+JSON.stringify(R[m]));
 if(bounded){ck(R.outside.contact===null&&R.activeOutside.contact===null,'outside no chase');ck(!R.cross.crossed.chase,'cross between refresh');ck(R.bowFar.contact===null&&R.muster.contact===null,'far bow and real muster');ck(R.follower.dx>0&&Math.abs(R.follower.dy)<.02,'fixed hold returns to goal '+JSON.stringify(R.follower));}
 ck(R.ownWithdraw.ownRetreat&&R.ownWithdraw.dx<0,'real own retreat '+JSON.stringify(R.ownWithdraw));ck(R.strike.events.includes('windup')&&R.strike.events.includes('hit'),'real strike '+JSON.stringify(R.strike));
 const calm=R.calm.contact===null;
 if(calm)ck(R.ordinary.contact===R.ordinary.target&&R.calmActive.contact===R.calmActive.target,'real calm difference');
 // Integrated actual engagements: broad alert at 12 grid cells from camp,
 // construction guard from a real armyOrders mission. Compare actor.move.
 function integrated(inner){
  const w=S.restore(raw),u=S.personAt(w,fighter.id),p=S.personAt(w,enemy.id),city=S.reportCamp(w,a.id),enemyCamp=S.reportCamp(w,b.id);
  if(inner)p.p=p.previous=S.index(55,50);
  K.startWar(w,city.tribe,enemyCamp.tribe,enemyCamp.p,true);
  C.tick(w);const actor=C.visual(w)?.units.find(x=>x.person===u);
  const out={inner,stage:city.army.stage,actor:!!actor,army:!!actor?.move.army,intercept:!!actor?.move.intercept,hold:!!actor?.move.hold,goal:actor?.move.goal??null,construction:city.project?.p??null,contact:actor?.contact?.person?.id??null};
  const saved=S.serialize(w);ck(eq(saved,S.serialize(S.restore(saved))),'integrated v13');ck(finite(JSON.parse(saved)),'integrated finite');
  return {w,out};
 }
 const broad=integrated(false),inner=integrated(true);
 ck(broad.out.actor&&broad.out.stage==='escort','integrated real escort '+JSON.stringify(broad.out));ck(inner.out.actor,'integrated inner actor '+JSON.stringify(inner.out));
 if(calm)ck(broad.out.army&&broad.out.hold&&broad.out.goal===broad.out.construction,'broad preserves true escort '+JSON.stringify(broad.out));
 const show=w=>{replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(S.index(54,50));view.camera.scale=17;view.clampCamera();openInspector('unit',fighter.id);view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 show(broad.w);window.__buildingField=()=>show(results.calm.w);
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,version:JSON.parse(raw).version,bounded,calm,pulses,results:R,broad:broad.out,inner:inner.out,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [n,file] of [['before','../92-tactical-map/山河列传.html'],['mid','../93-bounded-order/山河列传.html'],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="frontline-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);
 const testExpose='  root.ShanheWorldConflict = {';A.equal(h.split(testExpose).length,2);h=h.replace(testExpose,'  root.__BattleProbe=WorldBattle;root.__SaveProbe=saveCombat;\n'+testExpose);
 fs.writeFileSync('building-'+n+'.html',h);
}
