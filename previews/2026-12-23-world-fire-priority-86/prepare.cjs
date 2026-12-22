const fs=require('fs'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='building-proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,B=root.ShanheSandbox,K=root.ShanheKingdoms,C=root.ShanheWorldConflict;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world);ck(eq(natural,S.serialize(S.restore(natural))),'natural restore');
 const [a,b]=world.camps.filter(c=>c.formed);ck(a&&b&&a.tribe!==b.tribe,'two cities');
 const ax=S.xOf(a.p),ay=S.yOf(a.p),bx=S.xOf(b.p),by=S.yOf(b.p),at=(x,y)=>S.index(ax+x,ay+y);
 function land(x,y){for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){if(x+dx<0||y+dy<0||x+dx>=S.WIDTH||y+dy>=S.HEIGHT)continue;const p=S.index(x+dx,y+dy);world.map.tiles[p]=S.T.grass;world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.treeStage[p]=world.map.fire[p]=world.map.road[p]=0;}}
 for(let x=Math.min(ax,bx)-11;x<=Math.max(ax,bx)+3;x++)land(x,ay);
 for(let y=Math.min(ay,by);y<=Math.max(ay,by);y++)land(bx,y);
 world.map.revision++;ck(B.landConnected(world,a.p,b.p),'connected');
 world.laws.armies=false;world.laws.hunger=false;world.laws.diplomacy=false;world.laws.angryVillagers=true;
 ck(B.forceWar(world,a.id,b.id)===null,'war');
 const king=S.leaderOf(world,a),foe=S.personAt(world,b.army.soldiers[0]),worker=S.members(world,a).find(u=>u!==king&&S.ageOf(world,u)>=18);
 ck(worker&&foe,'units');
 for(const camp of [a,b])for(const u of S.members(world,camp)){W.interrupt(world,u);u.p=u.previous=camp.p;u.hp=u.maxHp;u.hungry=0;u.guard=null;u.trip=null;u.expeditionBoat=null;}
 worker.militia=false;a.army.soldiers=a.army.soldiers.filter(id=>id!==worker.id);if(a.army.captain===worker.id)a.army.captain=a.army.soldiers[0]??null;
 worker.p=worker.previous=at(-7,0);foe.p=foe.previous=at(4,0);
 const fire=at(-7,1);world.map.fire[fire]=10;ck(W.order(world,worker,'extinguish',worker.p,{fire}),'actual fire order');
 const raw=S.serialize(world);ck(eq(raw,S.serialize(S.restore(raw))),'fixture restore');
 let calls=0;
 function simulate(mode){
  const w=S.restore(raw),u=S.personAt(w,worker.id),f=S.personAt(w,foe.id),c=S.reportCamp(w,a.id);
  if(mode==='near'||mode==='flee'||mode==='weak')f.p=f.previous=at(-4,0);
  if(mode==='flee')w.laws.angryVillagers=false;
  if(mode==='weak')u.hp=u.maxHp*.3;
  if(mode==='manual'){w.laws.angryVillagers=false;f.p=f.previous=at(-4,0);f.militia=false;const enemyCamp=S.reportCamp(w,b.id);enemyCamp.army.soldiers=enemyCamp.army.soldiers.filter(id=>id!==f.id);if(enemyCamp.army.captain===f.id)enemyCamp.army.captain=enemyCamp.army.soldiers[0]??null;ck(S.commandAttack(w,f.id,u.id)===null,'manual attack');}
  if(mode==='shore'){
   u.militia=true;f.p=f.previous=at(-4,0);
   f.attrs=[3,5,18,18,10,3];f.card={...f.card,abilities:[],temper:['独处'],skills:['识果']};
   ck(C.combatReadout(w,f).weapon==='bow','real bow profile');
   for(let yy=0;yy<S.HEIGHT;yy++){const p=S.index(ax-6,yy);w.map.tiles[p]=S.T.sea;w.map.road[p]=0;w.map.fire[p]=0;}
   w.map.revision++;
   ck(!B.landConnected(w,u.p,f.p),'disconnected banks');
  }
  const hp=u.hp;
  w.tick++;calls++;const paused=C.tick(w);const actors=C.visual(w).units;
  const actor=actors.find(x=>x.person?.id===u.id),enemy=actors.find(x=>x.person?.id===f.id);
  const before={paused:paused.has(u.id),actor:Boolean(actor),enemy:Boolean(enemy),task:u.task?.type??null,contact:actor?.contact?.person?.id??null,enemyContact:enemy?.contact?.person?.id??null,fire:w.map.fire[fire],hp:u.hp};
  if(!paused.has(u.id)&&u.task?.type==='extinguish')W.taskTick(w,u,[]);
  const after={fire:w.map.fire[fire],task:u.task?.type??null,p:u.p,hp:u.hp,initialHP:hp};
  const s=S.serialize(w);ck(eq(s,S.serialize(S.restore(s))),'v13 '+mode);ck(finite(JSON.parse(s)),'finite '+mode);
  return {w,before,after};
 }
 const far=simulate('far'),near=simulate('near'),flee=simulate('flee'),weak=simulate('weak'),manual=simulate('manual'),shore=simulate('shore');
 const implemented=!far.before.actor&&far.after.fire===0,manualFixed=manual.before.actor&&manual.before.enemy&&manual.before.task!=='extinguish';
 if(implemented){
  ck(far.before.task==='extinguish'&&far.after.hp===far.after.initialHP&&!far.before.paused,'real rescue maintained');
  ck(near.before.actor&&near.before.task!=='extinguish'&&near.before.enemy,'near real contact');
  ck(flee.before.task==='flee'&&!flee.before.actor&&weak.before.task==='flee','law and wounded escape');
 }
 if(manualFixed)ck(shore.before.actor&&shore.before.enemy&&shore.before.task!=='extinguish','shore shot registers actual exposed firefighter '+JSON.stringify(shore.before));
 const show=(w)=>{replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(at(-5,0));view.camera.scale=15;view.clampCamera();openInspector('unit',worker.id);view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 show(far.w);window.__buildingField=()=>show(manual.w);
 const out={ok:true,natural:hash(natural),raw:hash(raw),version:JSON.parse(raw).version,cards:S.cardCatalog().length,implemented,manualFixed,calls,finite:true,roundtrip:true};
 for(const [k,v] of Object.entries({far,near,flee,weak,manual,shore}))out[k]={before:v.before,after:v.after};
 pre.textContent=JSON.stringify(out);
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [n,file] of [['before','../84-quiet-rest/山河列传.html'],['shade','../85-fire-priority/山河列传.html'],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="fire-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync('building-'+n+'.html',h);
}
