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
 const fighter=S.members(world,a).find(u=>S.ageOf(world,u)>=18),[wounded,active]=S.members(world,b).filter(u=>S.ageOf(world,u)>=18);
 ck(fighter&&wounded&&active,'real fixture persons');
 function setPerson(u,p,bow=false){W.interrupt(world,u);u.p=u.previous=p;u.hp=u.maxHp;u.hungry=0;u.guard=null;u.trip=null;u.embarked=null;u.expeditionBoat=null;u.attrs=bow?[3,5,18,18,10,3]:[12,6,6,5,3,5];u.card={...u.card,skills:bow?['识果']:[],temper:[],abilities:[]};}
 setPerson(fighter,S.index(50,50));setPerson(wounded,S.index(52,50));setPerson(active,S.index(50,55));
 world.warState=null;const raw=S.serialize(world);ck(eq(raw,S.serialize(S.restore(raw))),'fixture restore');
 let pulses=0;
 function probe(mode){
  const w=S.restore(raw),u=S.personAt(w,fighter.id),p=S.personAt(w,wounded.id),q=S.personAt(w,active.id),city=S.reportCamp(w,a.id),enemyCamp=S.reportCamp(w,b.id);
  city.p=S.index(45,50);enemyCamp.p=S.index(57,56);
  p.hp=p.maxHp*.25;
  if(mode==='immediate')p.p=p.previous=S.index(51,50);
  if(mode==='far')q.p=q.previous=S.index(50,60);
  if(mode==='healthy')p.hp=p.maxHp;
  if(mode==='bow')setPerson(u,u.p,true);
  if(mode==='blocked')for(let x=40;x<=60;x++)w.map.tiles[S.index(x,53)]=S.T.rock;
  const own=city.tribe,enemy=enemyCamp.tribe;
  const orders={warTribes:new Set([own,enemy]),enemies:new Map([[own,new Set([enemy])],[enemy,new Set([own])]]),manuals:new Map(),missions:new Map(),camps:new Map([[city.id,city],[enemyCamp.id,enemyCamp]])};
  if(mode==='manual')orders.manuals.set('p:'+u.id,new Set(['p:'+p.id]));
  if(mode==='noRetreat')orders.manuals.set('p:'+p.id,new Set(['p:'+u.id]));
  const battle=new root.__BattleProbe(w,orders);
  const add=(person,tribe,camp)=>battle.actor('p:'+person.id,person,tribe,{goal:S.index(55,53),camp,army:true,leash:20,assault:false},'resident');
  let actor,first,second=null;
  if(mode==='reverse'){first=add(p,enemy,enemyCamp);second=add(q,enemy,enemyCamp);actor=add(u,own,city);}
  else{actor=add(u,own,city);first=add(p,enemy,enemyCamp);if(mode!=='single')second=add(q,enemy,enemyCamp);}
  if(mode==='dead')second.hp=0;
  actor.attackCooldown=1;actor.actionCooldown=1;
  const events=battle.step();pulses++;
  const out={mode,weapon:actor.weapon,reach:Combat.WEAPONS[actor.weapon].range,contact:actor.contact?.person?.id??null,wounded:p.id,active:q.id,retreat:first.retreat,firstHp:first.hp,firstX:first.x,firstY:first.y,dx:actor.x-50.5,dy:actor.y-50.5,events:events.map(e=>e.type)};
  w.warClock=battle.elapsed;root.__SaveProbe(battle);const saved=S.serialize(w);ck(eq(saved,S.serialize(S.restore(saved))),'v13 '+mode);ck(finite(JSON.parse(saved)),'finite '+mode);
  return {w,out};
 }
 const modes=['normal','reverse','single','far','blocked','healthy','manual','noRetreat','immediate','dead','bow'];
 const results=Object.fromEntries(modes.map(m=>[m,probe(m)]));const R=Object.fromEntries(modes.map(m=>[m,results[m].out]));
 ck(R.normal.weapon!=='bow'&&R.normal.retreat&&R.reverse.retreat,'actual retreat and melee');
 const implemented=R.normal.contact===R.normal.active;
 if(implemented){ck(R.reverse.contact===R.reverse.active,'order independent');ck(R.normal.dy>0&&Math.abs(R.normal.dx)<.1,'real change in movement');}
 for(const m of ['single','far','blocked','healthy','manual','noRetreat','immediate','dead'])ck(R[m].contact===R[m].wounded,'control '+m+' '+JSON.stringify(R[m]));
 ck(!R.noRetreat.retreat && !R.healthy.retreat,'no false retreat');
 const show=w=>{replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(S.index(50,50));view.camera.scale=17;view.clampCamera();openInspector('unit',fighter.id);view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 show(results.normal.w);window.__buildingField=()=>show(results.reverse.w);
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,version:JSON.parse(raw).version,implemented,pulses,results:R,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [n,file] of [['before','../88-cautious-archer/山河列传.html'],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="frontline-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);
 const testExpose='  root.ShanheWorldConflict = {';A.equal(h.split(testExpose).length,2);h=h.replace(testExpose,'  root.__BattleProbe=WorldBattle;root.__SaveProbe=saveCombat;\n'+testExpose);
 fs.writeFileSync('building-'+n+'.html',h);
}
