const fs=require('fs'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='building-proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,B=root.ShanheSandbox,C=root.ShanheWorldConflict,Combat=root.ShanheCombat,O=root.ShanheObservation;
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
 const [fighter,ally]=S.members(world,a).filter(u=>S.ageOf(world,u)>=18),[wounded,active]=S.members(world,b).filter(u=>S.ageOf(world,u)>=18);
 ck(fighter&&wounded&&active,'real fixture persons');
 function setPerson(u,p,bow=false){W.interrupt(world,u);u.p=u.previous=p;u.hp=u.maxHp;u.hungry=0;u.guard=null;u.trip=null;u.embarked=null;u.expeditionBoat=null;u.attrs=bow?[3,5,18,18,10,3]:[12,6,6,5,3,5];u.card={...u.card,skills:bow?['识果']:[],temper:[],abilities:[]};}
 setPerson(fighter,S.index(50,50));setPerson(wounded,S.index(53,50));setPerson(active,S.index(50,54));setPerson(ally,S.index(50,55));
 world.warState=null;const raw=S.serialize(world);ck(eq(raw,S.serialize(S.restore(raw))),'fixture restore');
 let pulses=0;
 function probe(mode){
  const w=S.restore(raw),u=S.personAt(w,fighter.id),p=S.personAt(w,wounded.id),q=S.personAt(w,active.id),f=S.personAt(w,ally.id),city=S.reportCamp(w,a.id),enemyCamp=S.reportCamp(w,b.id);
  city.p=S.index(45,56);enemyCamp.p=S.index(57,56);
  if(mode!=='ordinary')u.card={...u.card,temper:['勇敢']};
  if(mode!=='healthyFriend')f.hp=f.maxHp*.25;
  if(mode==='immediate'||mode==='retreatEnemy')p.p=p.previous=S.index(51,50);
  if(mode==='retreatEnemy')p.hp=p.maxHp*.25;
  if(mode==='low')u.hp=u.maxHp*.55;
  if(mode==='blocked')for(let x=40;x<=60;x++)w.map.tiles[S.index(x,53)]=S.T.rock;
  const own=city.tribe,enemy=enemyCamp.tribe;
  root.ShanheKingdoms.startWar(w,own,enemy,enemyCamp.p,true);
  const orders={warTribes:new Set([own,enemy]),enemies:new Map([[own,new Set([enemy])],[enemy,new Set([own])]]),manuals:new Map(),missions:new Map(),camps:new Map([[city.id,city],[enemyCamp.id,enemyCamp]])};
  if(mode==='manual')orders.manuals.set('p:'+u.id,new Set(['p:'+p.id]));
  const battle=new root.__BattleProbe(w,orders);
  const add=(person,tribe,camp)=>battle.actor('p:'+person.id,person,tribe,{goal:S.index(55,53),camp,army:true,leash:20,assault:false},'resident');
  const actor=add(u,own,city),first=add(p,enemy,enemyCamp),second=add(q,enemy,enemyCamp),friend=add(f,own,city);
  if(mode==='deadFriend')friend.hp=0; if(mode==='stunned')second.stun=2;
  // Disable damage during the short decision test via the genuine existing
  // long attack timer; movement and target acquisition remain simulated.
  for(const v of battle.units){v.attackCooldown=2;v.actionCooldown=2;}
  const trace=[];
  for(let i=0;i<8;i++){
    battle.step();pulses++;
    trace.push({tick:battle.tick,contact:actor.contact?.person?.id??null,attackerTarget:second.contact?.person?.id??null,friendRetreat:friend.retreat,dx:actor.x-50.5,dy:actor.y-50.5,friendX:friend.x,friendY:friend.y,attackerX:second.x,attackerY:second.y});
  }
  const out={mode,weapon:actor.weapon,reach:Combat.WEAPONS[actor.weapon].range,contact:actor.contact?.person?.id??null,near:p.id,attacker:q.id,friend:f.id,trace};
  w.warClock=battle.elapsed;root.__SaveProbe(battle);const saved=S.serialize(w);ck(eq(saved,S.serialize(S.restore(saved))),'v13 '+mode);ck(finite(JSON.parse(saved)),'finite '+mode);
  root.__PublishProbe(w,battle);
  const contact=O.battleContact(w,u);
  out.retreating=Boolean(contact?.retreating);out.actualContact=contact?.key??null;out.escort=contact?.escort??null;out.task=f.task?.type??null;
  out.choice=actor.escortChoice?.ally?.person?.id??null;
  ck(eq(saved,S.serialize(w)),'observer pure '+mode);ck(!saved.includes('escortChoice'),'no transient in v13');
  const restored=S.restore(saved);ck(!O.battleContact(restored,S.personAt(restored,u.id)),'no restored live proof');
  return {w,out,battle,actor,first,second,friend};
 }
 const modes=['ordinary','brave','healthyFriend','immediate','low','manual','blocked','deadFriend','stunned','retreatEnemy'];
 const results=Object.fromEntries(modes.map(m=>[m,probe(m)]));const R=Object.fromEntries(modes.map(m=>[m,results[m].out]));
 ck(R.brave.weapon!=='bow'&&R.brave.trace[0].attackerTarget===R.brave.friend&&R.brave.trace[0].friendRetreat,'real attacker and withdrawal');
 const implemented=R.brave.contact===R.brave.attacker;
 ck(R.ordinary.contact===R.ordinary.near,'ordinary baseline');
 for(const m of ['healthyFriend','immediate','low','manual','blocked','deadFriend','stunned'])ck(R[m].contact===R[m].near,'control '+m+' '+JSON.stringify(R[m]));
 if(implemented)ck(R.brave.trace[0].contact===R.brave.near&&R.brave.trace.at(-1).dy>R.ordinary.trace.at(-1).dy,'real changed movement after contact');
 const hasFeature=typeof C.escortIntent==='function';
 ck(R.brave.actualContact==='p:'+R.brave.attacker,'real battleContact target');
 if(hasFeature){
   ck(R.brave.escort?.allyId===R.brave.friend&&R.brave.choice===R.brave.friend,'real escort '+JSON.stringify(R.brave));
   for(const m of modes.filter(m=>m!=='brave'))ck(!R[m].escort,'no false escort '+m);
 }
 const result=results.brave, {w,battle,actor,first,second,friend}=result, u=actor.person, f=friend.person;
 const visible=()=>Boolean(O.battleContact(w,u)?.escort);
 const negatives={};
 function mutate(name,obj,key,value){const old=obj[key];obj[key]=value;negatives[name]=visible();obj[key]=old;}
 mutate('enemy-retarget',second,'contact',actor);
 mutate('enemy-windup-other',second,'windupTarget',actor);
 mutate('friend-recovered',friend,'retreat',false);
 mutate('friend-dead',f,'alive',false);
 mutate('friend-indoors',f,'insideBuilding',12);
 mutate('friend-embarked',f,'embarked',1);
 mutate('own-retreat',actor,'retreat',true);
 mutate('own-retarget',actor,'contact',first);
 mutate('own-stun',actor,'stun',1);
 const pair=Object.values(w.relations).find(x=>x.tribes.includes(actor.faction)&&x.tribes.includes(second.faction));ck(pair,'war pair');mutate('peace',pair,'warSince',null);
 if(hasFeature){ck(Object.values(negatives).every(x=>!x),'stale marker '+JSON.stringify(negatives));ck(visible(),'restored valid intent');}
 const show=(r)=>{replaceWorld(r.w,0,false);view.setWorld(world);view.resize();view.focus(S.index(50,50));view.camera.scale=17;view.clampCamera();openInspector('unit',fighter.id);view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 show(result);window.__showBrave=()=>show(result);window.__buildingField=()=>show(results.ordinary);
 window.__retreatEnemy=()=>{show(results.retreatEnemy);return document.querySelector("[data-combat-contact]")?.textContent};
 window.__pins=()=>activeContactFocus(performance.now());
 window.__retarget=()=>{second.contact=actor;renderInspector();};
 window.__selected=()=>({selected,camera:{x:view.camera.x,y:view.camera.y,scale:view.camera.scale},ally:f.id,enemy:second.person.id});
 const ui={contacts:document.querySelectorAll('[data-combat-contact]').length,earlier:!!document.querySelector('.unit-insight [data-combat-contact]'),escort:document.querySelector('[data-tactical-intent]')?.textContent??null,ally:document.querySelector('[data-escort-person]')?.dataset.person??null,button:document.querySelector('[data-inspect="combat-contact"]')?.textContent??null};
 if(hasFeature)ck(ui.earlier&&ui.escort&&Number(ui.ally)===f.id&&ui.contacts===1,'inspector '+JSON.stringify(ui));
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,version:JSON.parse(raw).version,hasFeature,pulses,results:R,negatives,ui,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [n,file] of [['before','../90-brave-escort/山河列传.html'],['mid','../91-tactical-inspector/山河列传.html'],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="frontline-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);
 const testExpose='  root.ShanheWorldConflict = {';A.equal(h.split(testExpose).length,2);h=h.replace(testExpose,'  root.__BattleProbe=WorldBattle;root.__SaveProbe=saveCombat;root.__PublishProbe=(w,b)=>viewByWorld.set(w,{units:b.units,structures:b.structures,arrows:b.projectiles,shells:b.shells,effects:[],start:b.elapsed,end:b.elapsed});\n'+testExpose);
 fs.writeFileSync('building-'+n+'.html',h);
}
