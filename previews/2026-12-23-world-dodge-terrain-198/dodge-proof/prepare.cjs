const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,K=root.ShanheKingdoms,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=S.serialize(world), dry=p=>W.safeWalk(world.map,p)&&!S.isWater(world.map.tiles[p]);
 const spots={};
 for(let p=0;p<world.map.tiles.length;p++){
   if(!dry(p)||S.xOf(p)<4||S.yOf(p)<4||S.xOf(p)>S.WIDTH-5||S.yOf(p)>S.HEIGHT-5)continue;
   for(const [dx,dy,step,left] of [[1,0,1,S.WIDTH],[0,1,S.WIDTH,-1],[-1,0,-1,-S.WIDTH],[0,-1,-S.WIDTH,1]]){
     if(!dry(p-step))continue;
     const neg=[p-left,p-2*left],pos=[p+left,p+2*left],n=neg.every(dry),v=pos.every(dry);
     const record={p,source:p-step,dx,dy,negative:neg.map(q=>world.map.tiles[q]),positive:pos.map(q=>world.map.tiles[q])};
     if(n&&v&&!spots.open)spots.open=record;
     if(world.map.tiles[neg[0]]===S.T.rock&&v&&!spots.one)spots.one=record;
     if(!dry(neg[0])&&!dry(pos[0])&&[neg[0],pos[0]].some(q=>world.map.tiles[q]===S.T.rock)&&!spots.blocked)spots.blocked=record;
   }
 }
 ck(spots.open&&spots.one&&spots.blocked,'natural open, one-sided, and blocked sites '+JSON.stringify(spots));
 const cases={},frames=[];
 function test(label,site,arrow=false){
   replaceWorld(S.restore(natural),0,false);world.warState=null;world.recruits=[];world.raids=[];
   const [ca,cb]=world.camps.filter(c=>c.formed);
   const src=S.members(world,ca).find(u=>S.ageOf(world,u)>=18&&root.ShanheWorldConflict.weaponFor(u)!=='bow');
   const dst=S.members(world,cb).find(u=>S.ageOf(world,u)>=18&&!u.legend);
   ck(src&&dst,'real adults');
   for(const [u,p] of [[src,site.source],[dst,site.p]]){
     W.interrupt(world,u);u.p=u.previous=u.priorTile=p;u.insideBuilding=null;u.trip=null;u.embarked=null;u.guard=null;u.quarrel=null;u.attackTarget=null;u.inCombat=false;u.marching=false;u.hp=u.maxHp;
   }
   const enemies=new Map([[ca.tribe,new Set([cb.tribe])],[cb.tribe,new Set([ca.tribe])]]);
   const orders={enemies,manuals:new Map(),missions:new Map(),treeContacts:new Map(),camps:new Map([[ca.id,ca],[cb.id,cb]]),raids:new Map(),warTribes:new Set([ca.tribe,cb.tribe])};
   const fight=new window.__qaWorldBattle(world,orders);
   const a=fight.actor('p:'+src.id,src,ca.tribe,{camp:ca,goal:site.p,assault:true},'resident');
   const b=fight.actor('p:'+dst.id,dst,cb.tribe,{camp:cb,goal:site.source,assault:false},'resident');
   b.defenseSkill={parry:0,block:0}; b.stamina=b.maxStamina; b.actionCooldown=0;b.motion=0;b.stun=0;
   ck(b.actionChance>0&&b.stamina>=13&&fight.canMeleeHit(a,b),'legal genuine attack');
   const length=9*.17*fight.terrainPace(b)*(b.speedFactor??1);
   const direction=[-site.dy,site.dx];
   const lanes=[-1,1].map(sign=>{const end={x:b.x+direction[0]*length*sign,y:b.y+direction[1]*length*sign};return fight.canMove(b,end.x,end.y)&&fight.landBetween(b,end)});
   ck((label.startsWith('open')&&lanes.every(Boolean))||(label.startsWith('one')&&!lanes[0]&&lanes[1])||(label.startsWith('blocked')&&!lanes.some(Boolean)),'actual lane status '+label+' '+lanes);
   const before={hp:b.hp,stamina:b.stamina,x:b.x,y:b.y,chance:b.actionChance,weapon:a.weapon};
   let rolls=0;fight.random=()=>[0,.25,.5,.5][rolls++]??.5;
   const result=fight.residentStrike(a,b,site.dx,site.dy,arrow?{power:a.maxDamage,reflections:0}:null);
   const after={hp:b.hp,stamina:b.stamina,moveX:b.moveX,moveY:b.moveY,motion:b.motion,cooldown:b.actionCooldown};
   const effects=fight.events.slice();
   // Use actual combat integration for the committed displacement.
   const trail=[];for(let i=0;i<12;i++){
     b.motion=Math.max(0,b.motion-root.ShanheCombat.STEP);fight.steer(b,{goal:null},[a,b]);fight.integrate(b);
     trail.push([b.x,b.y,fight.canMove(b,b.x,b.y)]);
   }
   ck(trail.every(x=>x[2]),'no illegal displacement');
   fight.elapsed+=12*root.ShanheCombat.STEP;world.warClock=fight.elapsed;window.__qaSaveCombat(fight);
   const raw=S.serialize(world);ck(finite([world.units,world.camps,world.warState,world.boats]),'finite core');
   const restored=S.restore(raw);ck(JSON.stringify(canon(JSON.parse(raw)))===JSON.stringify(canon(JSON.parse(S.serialize(restored)))),'v13 '+label);
   window.__qaViewByWorld.set(world,{units:fight.units,structures:[],arrows:[],arrowFrames:[[],[]],bannerFrames:null,shells:[],effects,start:fight.elapsed-.2,end:fight.elapsed});
   view.setWorld(world);view.resize();view.camera.scale=38;view.focus(site.p);view.clampCamera();
   view.render({now:1000,speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
   frames.push(canvas.toDataURL('image/png'));
   cases[label]={site,lanes,before,after,result,rolls,trail,displacement:Math.hypot(b.x-before.x,b.y-before.y),effects:effects.map(e=>({type:e.type,unit:e.unit?.key,damage:e.damage??null,x:e.x,y:e.y})),state:hash(raw)};
 }
 test('open',spots.open);test('one',spots.one);test('blocked',spots.blocked);test('blockedArrow',spots.blocked,true);
 window.__flagCanvas=frames[2];window.__showBattle=()=>{};
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),spots,cases,version:13,cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog()))});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [['before',process.argv[2]],['after',process.argv[3]]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="dodge198-'+mode+'">');
 const marker='  root.ShanheWorldConflict = {';A.equal(h.split(marker).length,2);h=h.replace(marker,'  window.__qaWorldBattle=WorldBattle; window.__qaSaveCombat=saveCombat; window.__qaViewByWorld=viewByWorld;\n'+marker);
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}