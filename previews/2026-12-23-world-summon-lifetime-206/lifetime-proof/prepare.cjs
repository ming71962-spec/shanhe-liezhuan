const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,C=root.ShanheWorldConflict,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 const validate=(w,label)=>{const raw=S.serialize(w);ck(finite([w.units,w.camps,w.recruits,w.warState]),'finite '+label);ck(JSON.stringify(canon(JSON.parse(raw)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(raw))))),'v13 '+label);return raw;};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=S.serialize(world),catalogue=hash(JSON.stringify(S.cardCatalog()));
 const p=6627,dry=q=>W.safeWalk(world.map,q)&&!S.isWater(world.map.tiles[q]);
 ck(dry(p-1)&&dry(p+1),'actual natural battlefield');
 const [ca,cb]=world.camps.filter(c=>c.formed);
 world.laws.hunger=false;world.laws.armies=false;world.warState=null;world.recruits=[];world.raids=[];world.boats=[];world.relations={};
 const template=S.cardCatalog().find(x=>x.tier>=3&&root.ShanheAbilities.arenaCard(x).abilities.includes('summon'));ck(template,'actual public commander');
 const card={...structuredClone(template),id:world.nextCard++};world.cards.push(card);const caster=S.deploy(world,card.id,p-1);W.moveMember(world,caster,ca.id);
 const enemy=S.members(world,cb).find(x=>S.ageOf(world,x)>=18&&!x.legend);
 for(const [u,at] of [[caster,p-1],[enemy,p+1]]){
   W.interrupt(world,u);u.p=u.previous=u.priorTile=at;u.insideBuilding=null;u.trip=null;u.embarked=null;u.guard=null;u.quarrel=null;u.attackTarget=null;u.inCombat=false;u.marching=false;u.militia=false;u.hp=u.maxHp;
 }
 ck(S.commandAttack(world,caster.id,enemy.id)===null,'real attack order');
 const uid=caster.id,eid=enemy.id,newer=Boolean(window.__qaHasExpiry);
 world.tick++;world.thrownItems=world.thrownItems.filter(item=>world.tick-item.at<S.throwLife);C.tick(world);
 const view0=C.visual(world),cast=view0.effects.find(e=>e.type==='summon'&&e.unit?.person.id===uid),roster=world.recruits.filter(u=>u.owner==='p:'+uid);
 ck(cast&&roster.length===8,'actual 8 recruit cast '+JSON.stringify({roster:roster.length,events:view0.effects.map(e=>e.type)}));
 ck(roster.every(u=>u.hp>0&&Math.abs(u.expires-cast.time-31)<1e-7)&&Math.abs(S.personAt(world,uid).abilityReady.summon-cast.time-18)<1e-7,'unchanged actual lifetime cooldown');
 const raw=validate(world,'at cast');ck(!raw.includes('recruitBornAt'),'birth keyframe absent from save');const initial=roster.map(u=>u.key);
 const originalExpiry=roster[0].expires,clockStart=view0.start,clockEnd=view0.end;
 function setScene(){view.setWorld(world);view.resize();view.focus(p);view.camera.scale=38;view.clampCamera();closeInspector();}
 const snapshots=[];
 function draw(now,speed,alpha=1){
   window.__qaDraw=[];
   view.render({now,speed,accumulator:speed?alpha*600/speed:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
   return {alpha,active:window.__qaDraw.filter(k=>initial.includes(k)),effect:window.__qaDismiss??[]};
 }
 setScene();const birthFrames=[];
 for(const alpha of [0,.25,.49,.5,.75,1]){
   const frame=draw(1000+alpha*30,20,alpha);birthFrames.push(frame);
   if([.25,.75].includes(alpha))snapshots.push(canvas.toDataURL('image/png'));
 }
 if(newer){ck(!birthFrames[0].active.length&&!birthFrames[1].active.length&&!birthFrames[2].active.length,'not born before actual cast');ck(birthFrames[4].active.length===8,'real cohort appears after cast');}
 else ck(birthFrames[1].active.length===8,'legacy pre-cast ghost cohort');
 ck(hash(S.serialize(world))===hash(raw),'render did not mutate live save');
 replaceWorld(S.restore(raw),0,false);setScene();const restored=draw(1600,0,1);ck(restored.active.length===8,'paused v13 restored visible true recruits');
 // Controlled clock just before the actual recorded lifetime boundary.
 // Delay only the fixture owner's next cast to isolate old cohort expiry.
 world.warClock=originalExpiry-.025;
 const own=S.personAt(world,uid),opp=S.personAt(world,eid);own.abilityReady.summon=originalExpiry+18;
 world.warState.actors['p:'+uid].abilityReady.summon=originalExpiry+18;
 opp.hp=opp.maxHp=500;
 const kills=opp.kills??0;world.tick++;world.thrownItems=world.thrownItems.filter(item=>world.tick-item.at<S.throwLife);C.tick(world);
 const expiryView=C.visual(world),dismiss=expiryView.effects.filter(e=>e.type==='recruitDismiss'&&initial.includes(e.unit?.key)).map(e=>({key:e.unit.key,time:e.time,x:e.x,y:e.y}));
 const left=world.recruits.filter(u=>initial.includes(u.key));
 const post=validate(world,'expiry');ck((S.personAt(world,eid).kills??0)===kills,'no fake kill');
 setScene();const expiryFrames=[];
 for(const alpha of [0,.04,.09,.25,.5,1])expiryFrames.push(draw(2000+alpha*30,20,alpha));
 const pause=draw(2040,0,1),pause2=draw(2400,0,1),resume=draw(2416,20,1),expired=draw(2820,20,1),noReplay=draw(2850,20,1);
 if(newer){
   ck(!left.length&&dismiss.length===8&&dismiss.every(e=>e.time>=originalExpiry-1e-7&&e.time-originalExpiry<=1/60+1e-7),'actual expiry within one pulse');
   ck(expiryFrames[0].active.length===8&&!expiryFrames[3].active.length&&!expiryFrames.at(-1).active.length,'render true expiry boundary');
   ck(JSON.stringify(pause.effect)===JSON.stringify(pause2.effect)&&!expired.effect.length&&!noReplay.effect.length,'dismiss pause/expiry/no replay');
 }else ck(left.length===8&&expiryFrames.at(-1).active.length===8,'legacy late removal reproduced');
 if(newer){replaceWorld(S.restore(post),0,false);setScene();const r=draw(3000,0,1);ck(!r.active.length&&!r.effect.length,'restored expiry no replay');}
 function showBirth(){replaceWorld(S.restore(raw),0,false);setScene();draw(4000,0,1);}
 const montage=document.createElement('canvas');montage.width=canvas.width;montage.height=canvas.height*2;const mc=montage.getContext('2d');
 Promise.all(snapshots.map(data=>new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(img);img.src=data}))).then(images=>{
   images.forEach((img,i)=>mc.drawImage(img,0,i*canvas.height));window.__flagCanvas=montage.toDataURL('image/png');
   window.__showBattle=()=>showBirth();showBirth();
   pre.textContent=JSON.stringify({ok:true,newer,natural:hash(natural),cards:S.cardCatalog().length,catalogue,version:13,cast:{time:cast.time,start:clockStart,end:clockEnd,count:roster.length,expiry:originalExpiry,raw:hash(raw)},birthFrames,restored,expiry:{left:left.length,dismiss,frames:expiryFrames,pause,pause2,resume,expired,noReplay,state:hash(post)}});
 });
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [['before',process.argv[2]],['after',process.argv[3]]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="recruit206-'+mode+'">');
 h=h.replace('  root.ShanheWorldConflict = {','  window.__qaHasExpiry=typeof WorldBattle.prototype.dismissExpiredElites==="function";\n  root.ShanheWorldConflict = {');
 const mark='recordCombatBody(actor,x+dx,y+dy);';A.equal(h.split(mark).length,2);h=h.replace(mark,mark+'window.__qaDraw?.push(actor.key);');
 const d='    const {poses,indoors}=residentPositions';A.equal(h.split(d).length,2);h=h.replace(d,'    window.__qaDismiss=effects.filter(e=>e.type==="recruitDismiss").map(e=>({key:e.unit?.key,x:e.x,y:e.y,age:e.visualAge??battleTime-e.time}));\n'+d);
 h=h.replace('  function flashNews(){',()=> '('+hook.toString().replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}