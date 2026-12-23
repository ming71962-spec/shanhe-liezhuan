const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,K=root.ShanheKingdoms,C=root.ShanheCombat,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=S.serialize(world), dry=p=>W.safeWalk(world.map,p)&&!S.isWater(world.map.tiles[p]);
 const p=Array.from(world.map.tiles).findIndex((t,p)=>S.xOf(p)>14&&S.xOf(p)<S.WIDTH-15&&S.yOf(p)>10&&S.yOf(p)<S.HEIGHT-10&&Array.from({length:11},(_,i)=>p+i-5).every(q=>dry(q)&&dry(q+S.WIDTH)&&dry(q-S.WIDTH)));
 ck(p>=0,'actual open land');const cases={},frames=[];
 function test(label,weapon,regular=true){
  replaceWorld(S.restore(natural),0,false);world.warState=null;world.recruits=[];world.raids=[];world.boats=[];world.relations={};
  const [ca,cb]=world.camps.filter(c=>c.formed);
  let src=S.members(world,ca).find(u=>S.ageOf(world,u)>=18&&root.ShanheWorldConflict.weaponFor(u)===weapon);
  if(!src){let card;for(let i=0;i<80;i++){const x=W.makeCard(world,1);if(C.combatProfile(x).weapon===weapon){card=x;break}}ck(card,'real generated '+weapon);src=W.makeUnit(world,card,p-4,null,ca.id);}
  const dst=S.members(world,cb).find(u=>S.ageOf(world,u)>=18&&!u.legend);
  for(const [u,pos] of [[src,p-(label==="charge"?3:2)],[dst,p]]){
   W.interrupt(world,u);u.p=u.previous=u.priorTile=pos;u.insideBuilding=null;u.trip=null;u.embarked=null;u.guard=null;u.quarrel=null;u.attackTarget=null;u.inCombat=false;u.marching=false;u.hp=u.maxHp;u.militia=true;
  }
  ca.army={soldiers:[src.id],captain:src.id,max:1,stage:'march',target:cb.id,tactic:'standard',departed:S.dayOf(world)};
  cb.army=regular?{soldiers:[dst.id],captain:dst.id,max:1,stage:'defend',target:ca.id,tactic:'standard',departed:S.dayOf(world)}:null;
  dst.militia=regular;
  world.relations[K.keyFor(ca.tribe,cb.tribe)]={tribes:[ca.tribe,cb.tribe],warSince:0,lastProgress:S.dayOf(world),target:cb.p,tension:100};
  const orders={enemies:new Map([[ca.tribe,new Set([cb.tribe])],[cb.tribe,new Set([ca.tribe])]]),manuals:new Map(),missions:new Map(),treeContacts:new Map(),camps:new Map([[ca.id,ca],[cb.id,cb]]),raids:new Map(),warTribes:new Set([ca.tribe,cb.tribe])};
  const fight=new window.__qaWorldBattle(world,orders);
  const a=fight.actor('p:'+src.id,src,ca.tribe,{camp:ca,goal:p,army:true,assault:true,captain:true},'resident');
  const b=fight.actor('p:'+dst.id,dst,cb.tribe,{camp:cb,goal:p,army:regular,intercept:regular,hold:true},'resident');
  ck(a.weapon===weapon&&a.actionChance>0&&a.stamina>=19&&fight.canMeleeHit(a,b)&&fight.lineFighter(a)&&fight.lineFighter(b)===regular,'actual valid actors '+label+' '+a.weapon);
  a.x=a.beforeX=a.x+(label==="charge"?-.25:label==="walk"?-.42:.1);a.beforeStride=a.stride;b.beforeStride=b.stride;const start=fight.elapsed; b.stun=1.5;b.attackCooldown=2;
  fight.random=()=>0; if(label==="recoil"){a.knockX=-.5;} if(label==="dodge"){ck(fight.residentStrike(b,a,-1,0)==="dodge","actual dodge")};
  const traces=[],allEffects=[];const before={x:a.x,y:a.y,hp:a.hp,targetHp:b.hp,stamina:a.stamina,gap:C.gapTo(a,b),range:C.WEAPONS[a.weapon].range};
  for(let i=0;i<12;i++){
    const preGap=C.gapTo(a,b),preX=a.x,preY=a.y,preMotion=a.motion,preCharge=preMotion>0&&Math.abs(Math.hypot(a.moveX,a.moveY)-12)<.001;
    const events=fight.step();allEffects.push(...events);
    const entry={i:i+1,preGap,gap:C.gapTo(a,b),movement:Math.hypot(a.x-preX,a.y-preY),preMotion,preCharge,motion:a.motion,braced:!!a.lineBraced,stamina:a.stamina,targetHp:b.hp,events:events.filter(e=>e.unit===a||e.unit===b).map(e=>e.type),x:a.x,y:a.y};
    traces.push(entry);ck(fight.canMove(a,a.x,a.y)&&fight.canMove(b,b.x,b.y),'actual traversable');
    // Keep the complete 12-pulse presentation interval even after a hit.
  }
  if(label==='charge')ck(traces.some(t=>t.events.includes('dash')),'actual dash '+label);else ck(!traces.some(t=>t.events.includes('dash')),'not a charge '+label);if(label!=='dodge')ck(traces.some(t=>t.events.includes('windup')),'actual windup '+label);
  const contact=traces.find(t=>t.preGap<=before.range),windup=traces.find(t=>t.events.includes('windup')),hit=traces.find(t=>t.events.includes('hit')&&t.targetHp<before.targetHp);
  if(label!=='dodge')ck(contact&&windup,'actual contact '+label);
  world.warClock=fight.elapsed;window.__qaSaveCombat(fight);
  const raw=S.serialize(world);ck(finite([world.units,world.camps,world.warState,world.boats]),'finite core');ck(JSON.stringify(canon(JSON.parse(raw)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(raw))))),'v13 '+label);
  window.__qaViewByWorld.set(world,{units:fight.units,structures:[],arrows:[],arrowFrames:[[],[]],bannerFrames:null,shells:[],effects:allEffects,start,end:fight.elapsed});
  view.setWorld(world);view.resize();view.focus(p-2);view.camera.scale=38;view.clampCamera();
  const rendered=[];const montage=document.createElement("canvas");montage.width=canvas.width;montage.height=canvas.height*3;const mc=montage.getContext("2d");for(const alpha of [0,.25,.5,.75,1]){view.render({now:1000+alpha*600,speed:1,accumulator:alpha*600,selected:null,following:false,hover:-1,showBounds:false,mapLayer:"terrain",activeBrush:[],grab:null,skyEffects:[]});const pose=window.__qaPoses.get(src.id),opt=pose.sprite?.options;ck(opt,"actual painted actor"); const expected=alpha===0?before.x:traces[Math.round(alpha*12)-1].x;rendered.push({alpha,x:pose.x,y:pose.y,expected,moving:pose.moving,braced:!!opt.braced,planted:!!opt.planted,stride:pose.stride});if([.25,.5,.75].includes(alpha))mc.drawImage(canvas,0,[".25",".5",".75"].indexOf(String(alpha).replace(/^0/,""))*canvas.height);};window.__frameMontage=montage.toDataURL("image/png");
  frames.push(window.__frameMontage); ck(!raw.includes("chargeStop")&&!raw.includes("approachStop"),"transient frame absent from save"); const paused=[];for(const now of [2000,2400]){view.render({now,speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:"terrain",activeBrush:[],grab:null,skyEffects:[]});const pose=window.__qaPoses.get(src.id);paused.push({x:pose.x,y:pose.y,moving:pose.moving,braced:!!pose.sprite.options.braced,stride:pose.stride});}ck(JSON.stringify(paused[0])===JSON.stringify(paused[1]),"pause stable");ck(hash(S.serialize(world))===hash(raw),"render did not mutate model");
  cases[label]={regular,before,contact:contact?.i??null,windup:windup?.i??null,hit:hit?.i??null,approachStop:a.approachStop??a.chargeStop??null,rendered,paused,chargeInside:traces.filter(t=>t.preGap<=before.range&&t.preCharge&&t.motion>0).length,travelAfterContact:traces.filter(t=>t.preGap<=before.range&&t.preCharge).reduce((n,t)=>n+t.movement,0),lowestGap:Math.min(...traces.map(t=>t.gap)),state:hash(raw),traces};
 }
 test('walk','spear');test('charge','spear');test('recoil','spear');test('dodge','spear');
 window.__flagCanvas=frames[0];window.__showBattle=()=>{};
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),p,cases,version:13,cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog()))});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [['before',process.argv[2]],['after',process.argv[3]]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="approach201-'+mode+'">');
 const marker='  root.ShanheWorldConflict = {';A.equal(h.split(marker).length,2);h=h.replace(marker,'  window.__qaWorldBattle=WorldBattle; window.__qaSaveCombat=saveCombat; window.__qaViewByWorld=viewByWorld;\n'+marker);
 h=h.replace("    const {poses,indoors}=residentPositions(world.units,reducedMotion.matches ? 1 : alpha,battleActors,now);","    const {poses,indoors}=residentPositions(world.units,reducedMotion.matches ? 1 : alpha,battleActors,now);window.__qaPoses=poses;");
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}