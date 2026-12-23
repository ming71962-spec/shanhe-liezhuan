const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,F=root.ShanheWorldConflict,K=root.ShanheKingdoms,C=root.ShanheCombat,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 const validate=(w,label)=>{const raw=S.serialize(w);ck(finite([w.units,w.camps,w.recruits,w.warState]),'finite '+label);ck(JSON.stringify(canon(JSON.parse(raw)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(raw))))),'v13 '+label);return raw;};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=S.serialize(world),catalogue=hash(JSON.stringify(S.cardCatalog())),dry=p=>W.safeWalk(world.map,p)&&!S.isWater(world.map.tiles[p]);
 const p=Array.from(world.map.tiles).findIndex((t,p)=>S.xOf(p)>14&&S.xOf(p)<S.WIDTH-15&&S.yOf(p)>10&&S.yOf(p)<S.HEIGHT-10&&Array.from({length:11},(_,i)=>p+i-5).every(q=>dry(q)&&dry(q+S.WIDTH)&&dry(q-S.WIDTH)));
 ck(p>=0,'natural open land');const cases={},shots=[],newer=Boolean(window.__qaNewWeaponFx);
 function test(label,want,evade=false,area=false){
  replaceWorld(S.restore(natural),0,false);const [ca,cb]=world.camps.filter(c=>c.formed);
  world.warState=null;world.recruits=[];world.raids=[];world.boats=[];world.relations={};
  let src=S.members(world,ca).find(u=>S.ageOf(world,u)>=18&&F.weaponFor(u)===want);
  if(!src){let card;for(let i=0;i<120;i++){const c=W.makeCard(world,1);if(C.combatProfile(c).weapon===want){card=c;break}}ck(card,'actual generated weapon '+want);src=W.makeUnit(world,card,p-4,null,ca.id);}
  const enemies=S.members(world,cb).filter(u=>S.ageOf(world,u)>=18&&!u.legend&&F.weaponFor(u)!=='bow');
  ck(enemies.length>=2,'actual opposing residents');
  const dst=enemies[0],dst2=area?enemies[1]:null,sourceP=want==='spear'?p-2:p-1;
  for(const [u,at] of [[src,sourceP],[dst,p],...(area?[[dst2,p+S.WIDTH]]:[])]){
    W.interrupt(world,u);u.p=u.previous=u.priorTile=at;u.insideBuilding=null;u.trip=null;u.embarked=null;u.guard=null;u.quarrel=null;u.attackTarget=null;u.inCombat=false;u.marching=false;u.hp=u.maxHp;u.militia=true;
  }
  ca.army={soldiers:[src.id],captain:src.id,max:1,stage:'march',target:cb.id,tactic:'standard',departed:S.dayOf(world)};
  cb.army={soldiers:[dst.id,...(area?[dst2.id]:[])],captain:dst.id,max:area?2:1,stage:'defend',target:ca.id,tactic:'standard',departed:S.dayOf(world)};
  world.relations[K.keyFor(ca.tribe,cb.tribe)]={tribes:[ca.tribe,cb.tribe],warSince:0,lastProgress:S.dayOf(world),target:cb.p,tension:100};
  const f=ca.tribe,e=cb.tribe,orders={enemies:new Map([[f,new Set([e])],[e,new Set([f])]]),manuals:new Map(),treeContacts:new Map(),missions:new Map(),camps:new Map([[ca.id,ca],[cb.id,cb]]),raids:new Map(),warTribes:new Set([f,e])};
  const battle=new window.__qaBattle(world,orders);
  const a=battle.actor('p:'+src.id,src,f,{goal:p,camp:ca,army:true,assault:true,captain:true},'resident');
  const b=battle.actor('p:'+dst.id,dst,e,{goal:sourceP,camp:cb,army:true,intercept:true,hold:true},'resident');
  let b2=null;if(area)b2=battle.actor('p:'+dst2.id,dst2,e,{goal:sourceP,camp:cb,army:true,intercept:true,hold:true},'resident');
  ck(a.weapon===want&&battle.landBetween(a,b)&&battle.hostile(a,b),'actual legal weapon target');
  b.attackCooldown=20;if(!evade)b.stun=2;if(b2){b2.attackCooldown=20;b2.stun=2;}
  a.abilities=[];battle.random=()=>0;
  const hp=b.hp,hp2=b2?.hp??null,events=[];let slash,windowStart;
  function advance(){
    windowStart=battle.elapsed;for(const u of battle.units){u.beforeX=u.x;u.beforeY=u.y;u.beforeStride=u.stride;delete u.approachStop;}
    for(let i=0;i<12;i++)events.push(...battle.step());
    world.warClock=battle.elapsed;window.__qaSave(battle);
  }
  for(let i=0;i<3&&!slash;i++){advance();slash=events.find(e=>e.type==='slash'&&e.unit===a);}
  ck(slash,'real committed strike '+label);
  const hit=events.filter(e=>e.type==='hit'&&e.source===a),dodge=events.filter(e=>e.type==='dodge'&&e.unit===b);
  ck(evade?dodge.length&&!hit.some(e=>e.unit===b)&&b.hp===hp:hit.some(e=>e.unit===b)&&b.hp<hp,'actual damage or dodge '+label+' '+events.map(e=>e.type));
  if(area)ck(hit.some(e=>e.unit===b2)&&b2.hp<hp2,'actual second sweep target');
  const sampleTime=slash.time+.096;
  if(sampleTime>battle.elapsed)advance();
  const alpha=Math.max(0,Math.min(1,(sampleTime-windowStart)/.2));
  window.__qaVisual.set(world,{units:battle.units,structures:[],arrows:battle.projectiles,arrowFrames:[],bannerFrames:null,shells:[],effects:events,start:windowStart,end:battle.elapsed});
  const raw=validate(world,label);
  view.setWorld(world);view.resize();view.focus(p-1);view.camera.scale=38;view.clampCamera();closeInspector();window.__qaWeaponMarks=[];
  view.render({now:1000,speed:1,accumulator:alpha*600,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
  const marks=window.__qaWeaponMarks.filter(m=>m.source===a.key);
  if(want==='spear'){
    const m=marks.find(m=>m.type==='spear');ck(m,'actual rendered spear trail');
    if(newer)ck(Math.abs(m.tip-m.reach)<.1,'actual aimed reach');else ck(m.tip<m.reach-2,'old short trajectory');
  }else{
    const rings=marks.filter(m=>m.type==='hammer-ring');
    if(newer){ck(rings.length===hit.length&&rings.every(r=>hit.some(h=>h.unit.key===r.target&&h.x===r.x&&h.y===r.y)),'rings only actual impacts '+JSON.stringify(marks));}
    else ck(rings.length===1,'old unconditional ring');
  }
  shots.push(canvas.toDataURL('image/png'));
  ck(hash(S.serialize(world))===hash(raw),'no render mutation');
  cases[label]={weapon:a.weapon,slash:{x:slash.x,y:slash.y,tx:slash.targetX,ty:slash.targetY,time:slash.time},hit:hit.map(h=>({target:h.unit.key,x:h.x,y:h.y,damage:h.damage})),dodges:dodge.length,hpBefore:hp,hpAfter:b.hp,hp2Before:hp2,hp2After:b2?.hp??null,marks,state:hash(raw)};
 }
 test('spear','spear');test('hammerHit','hammer');test('hammerDodge','hammer',true);test('hammerSweep','hammer',true,true);
 ck(hash(JSON.stringify(S.cardCatalog()))===catalogue,'catalogue unchanged');
 const montage=document.createElement('canvas');montage.width=canvas.width;montage.height=canvas.height*shots.length;const mc=montage.getContext('2d');
 Promise.all(shots.map(data=>new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(img);img.src=data}))).then(images=>{
   images.forEach((img,i)=>mc.drawImage(img,0,i*canvas.height));window.__flagCanvas=montage.toDataURL('image/png');window.__showBattle=()=>{};
   pre.textContent=JSON.stringify({ok:true,natural:hash(natural),p,cases,newer,version:13,cards:S.cardCatalog().length,catalogue});
 });
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [['before',process.argv[2]],['after',process.argv[3]]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="weapon208-'+mode+'">');
 const mark='  root.ShanheWorldConflict = {';A.equal(h.split(mark).length,2);h=h.replace(mark,'  window.__qaBattle=WorldBattle;window.__qaSave=saveCombat;window.__qaVisual=viewByWorld;window.__qaNewWeaponFx='+JSON.stringify(mode==='after')+';\n'+mark);
 if(mode==='before'){
   h=h.replace('const tip=5+progress*6;','const tip=5+progress*6;window.__qaWeaponMarks?.push({type:"spear",source:unit.key,tip,reach:Math.max(3,Math.min(28,Math.hypot(effect.targetX-effect.x,effect.targetY-effect.y)*P-1.5))});');
   h=h.replace('const hx=effect.targetX*P, hy=effect.targetY*P+2.8;','const hx=effect.targetX*P, hy=effect.targetY*P+2.8;window.__qaWeaponMarks?.push({type:"hammer-ring",source:unit.key,x:effect.targetX,y:effect.targetY});');
 }else{
   h=h.replace('const tip=reach-Math.min(3,reach*.35)*(1-Math.min(1,progress/.30));','const tip=reach-Math.min(3,reach*.35)*(1-Math.min(1,progress/.30));window.__qaWeaponMarks?.push({type:"spear",source:unit.key,tip,reach});');
   h=h.replace("if(effect.source?.weapon==='hammer'&&!effect.contactResidue&&progress<.65){","if(effect.source?.weapon==='hammer'&&!effect.contactResidue&&progress<.65){window.__qaWeaponMarks?.push({type:'hammer-ring',source:effect.source.key,target:unit.key,x:effect.x,y:effect.y,damage:effect.damage});");
 }
 h=h.replace('  function flashNews(){',()=> '('+hook.toString().replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}