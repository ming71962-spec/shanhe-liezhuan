const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,C=root.ShanheWorldConflict,api=root.ShanheWorldAbilities;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const validate=(w,m)=>{const raw=S.serialize(w),rest=S.serialize(S.restore(raw));ck(eq(raw,rest),'v13 '+m);ck(finite(JSON.parse(raw)),'finite '+m);return raw};
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=validate(world,'natural');window.__naturalRaw=natural;
 const [a,b]=world.camps.filter(c=>c.formed);ck(a&&b&&a.tribe!==b.tribe,'two cities');
 for(let yy=38;yy<=62;yy++)for(let xx=38;xx<=62;xx++){const p=S.index(xx,yy);world.map.tiles[p]=S.T.grass;world.map.road[p]=world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.fire[p]=0;}
 world.map.revision++;world.laws.hunger=false;world.laws.armies=false;world.warState=null;world.recruits=[];
 const u=S.members(world,a).find(x=>S.ageOf(world,x)>=18),v=S.members(world,b).find(x=>S.ageOf(world,x)>=18);
 ck(u&&v,'real adults');a.p=S.index(40,40);b.p=S.index(60,60);a.buildings=[{p:a.p,type:'bonfire',tier:1,ruin:false}];b.buildings=[{p:b.p,type:'bonfire',tier:1,ruin:false}];a.project=null;b.project=null;
 const key='fixture:spirit-guard',id='world:test-spirit-guard',cap=typeof root.__BattleProbe.prototype.advanceSpiritCasts==='function',catalogue=hash(JSON.stringify(S.cardCatalog()));
 ck(api.list().length===0,'no default bindings');
 const meta={id,kind:'summon',name:'纸甲灵卫（原型）',description:'在真实接战中召来两名短驻灵卫。',icon:'spirit-guard',target:'allies',clock:'battle-seconds',cooldown:18,duration:8,radius:3.5};
 if(cap){let no=false;try{api.register({...meta,id:'world:bad-spirit',implementation:'spirit-guard',duration:99},[key]);}catch(e){no=true}ck(no,'wrong whitelist rejected')}
 api.register({...meta,...(cap?{implementation:'spirit-guard'}:{})},[key]);
 function setPerson(p,at,cardKey,legend){W.interrupt(world,p);p.p=p.previous=at;p.hp=p.maxHp=200;p.hungry=0;p.guard=null;p.trip=null;p.embarked=null;p.expeditionBoat=null;p.quarrel=null;p.attackTarget=null;p.inCombat=false;p.marching=false;p.militia=false;p.attrs=[10,8,10,8,8,8];p.card={...p.card,key:cardKey,name:legend?'灵卫测试名将':'测试敌军',skills:[],temper:[],abilities:[]};p.legend=legend?'名将':null;p.abilityReady={};}
 setPerson(u,S.index(50,50),key,true);setPerson(v,S.index(52,50),'fixture:opponent',false);
 const uid=u.id,vid=v.id,aid=a.id,bid=b.id;
 const raw=validate(S.restore(S.serialize(world)),'fixture');
 let pulses=0;
 function fixture(mode){
  const w=S.restore(raw),a=S.reportCamp(w,aid),b=S.reportCamp(w,bid),u=S.personAt(w,uid),v=S.personAt(w,vid);
  if(mode==='unbound')u.card={...u.card,key:'fixture:no-binding'};
  if(mode==='far')v.p=v.previous=S.index(57,50);
  if(mode==='water'||mode==='rock'){for(let y=38;y<=62;y++)w.map.tiles[S.index(51,y)]=mode==='water'?S.T.sea:S.T.rock;w.map.revision++;}
  if(mode==='trapped'){for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(dx||dy)w.map.tiles[S.index(50+dx,50+dy)]=S.T.rock;v.p=v.previous=S.index(51,50);w.map.tiles[v.p]=S.T.grass;w.map.revision++;}
  if(mode==='lowHP')u.hp=40;
  if(mode==='dead')v.hp=0;
  if(mode==='shared')u.card={...u.card,abilities:['summon']};
  const f=a.tribe,e=b.tribe,orders={warTribes:new Set([f,e]),enemies:new Map([[f,new Set([e])],[e,new Set([f])]]),manuals:new Map(),missions:new Map(),camps:new Map([[a.id,a],[b.id,b]])};
  const battle=new root.__BattleProbe(w,orders);
  const x=battle.actor('p:'+uid,u,f,{goal:u.p,camp:a,army:true,leash:20,assault:false},'core');
  const y=battle.actor('p:'+vid,v,e,{goal:v.p,camp:b,army:true,leash:20,assault:false},'resident');
  x.attackCooldown=20;y.attackCooldown=20;x.abilities=mode==='shared'?['summon']:[];y.abilities=mode==='interrupt'?['sweep']:[];
  return {w,a,b,u,v,battle,x,y};
 }
 const cases={};let direct=null;
 for(const mode of ['normal','unbound','far','water','rock','trapped','lowHP','dead','stamina','stun','interrupt','shared']){
   const f=fixture(mode);let events=[],spent=null,trace=[];
   for(let i=0;i<(mode==='interrupt'?10:35);i++){
     if(mode==='stamina')f.x.stamina=0;if(mode==='stun')f.x.stun=10;
     if(mode==='far'){f.x.x=50.5;f.x.y=50.5;f.y.x=57.5;f.y.y=50.5;}
     if(mode==='trapped'){f.x.x=50.5;f.x.y=50.5;f.y.x=51.5;f.y.y=50.5;}
     const before=f.x.stamina,e=f.battle.step();pulses++;events.push(...e);if(mode==='normal'&&cap)trace.push({i,t:f.battle.elapsed,x:f.x.x,y:f.x.y,targetX:f.y.x,targetY:f.y.y,motion:f.x.motion,stun:f.x.stun,retreat:f.x.retreat,eligible:f.battle.spiritEligible(f.x),slots:f.battle.spiritSlots(f.x).length,pending:f.x.abilityReady[id+':chant'],events:e.map(a=>a.type)});
     if(e.some(e=>e.type==='spiritCast'))spent=Math.min(f.x.maxStamina,before+root.ShanheCombat.STEP*(6+f.x.maxStamina*.06))-f.x.stamina;
   }
   const born=events.filter(e=>e.type==='spiritBirth'),cast=events.find(e=>e.type==='spiritCast'),chant=events.find(e=>e.type==='spiritChant');
   const roster=f.battle.units.filter(a=>a.person.spiritDesign==='spirit-guard'&&a.hp);
   cases[mode]={born:born.length,oldElite:f.battle.units.filter(a=>a.role==='elite'&&!a.person.spiritDesign).length,chant:chant?.time??null,cast:cast?.time??null,ready:f.x.abilityReady[id]??0,stamina:f.x.stamina,spent,contact:f.x.contact?.key??null,positions:born.map(e=>({x:e.x,y:e.y,p:S.index(Math.floor(e.x),Math.floor(e.y))})),roster:roster.map(a=>({key:a.key,hp:a.hp,expires:a.person.expires,bornAt:a.person.bornAt,owner:a.person.owner}))};
   if(cap&&mode==='normal'){
     ck(born.length===2&&roster.length===2&&cast&&chant&&cast.time-chant.time>=.349,'actual two spirit creation '+JSON.stringify({result:cases[mode],trace}));
     ck(Math.abs(cases[mode].ready-cast.time-18)<1e-7&&roster.every(a=>Math.abs(a.person.expires-cast.time-8)<1e-7)&&Math.abs(spent-24)<1e-7,'actual timer + stamina '+JSON.stringify(cases[mode]));
     ck(born.every(e=>!S.isWater(f.w.map.tiles[S.index(Math.floor(e.x),Math.floor(e.y))])&&!f.w.map.fire[S.index(Math.floor(e.x),Math.floor(e.y))])&&born[0].unit.key!==born[1].unit.key,'valid spawn');
     f.w.warClock=f.battle.elapsed;root.__SaveProbe(f.battle);const saved=validate(f.w,'live recruits');
     ck(f.w.recruits.length===2&&f.w.units.length===S.restore(raw).units.length,'temporary recruits not residents');
     const restored=S.restore(saved);ck(restored.recruits.every(p=>p.owner==='p:'+uid)&&restored.recruits[0].expires===roster[0].person.expires,'persisted source and expiry');
     const victim=roster[0],hp=victim.hp,enemyBefore=f.y.hp;for(let j=0;j<4&&f.y.hp===enemyBefore;j++)f.battle.strike(victim,f.y,-1,0,null);ck(f.y.hp<enemyBefore,'spirit actually deals damage');const enemyAfter=f.y.hp;for(let j=0;j<4&&victim.hp===hp;j++)f.battle.strike(f.y,victim,1,0,null);const afterHit=victim.hp;ck(afterHit<hp,'real harm on spirit');
     for(let j=0;j<10&&victim.hp;j++)f.battle.strike(f.y,victim,1,0,null);ck(victim.hp===0,'actual combat death');
     f.x.hp=0;f.u.alive=false;const dismissal=f.battle.step();ck(!roster[1].hp&&dismissal.some(e=>e.type==='spiritDismiss'),'owner death removes survivor');
     direct={actualHit:{hp,afterHit,dead:true,enemyBefore,enemyAfter},dismiss:dismissal.map(e=>e.type)};
   }else {ck(!born.length,'invalid/nonbinding cast '+mode+' '+JSON.stringify(cases[mode]));if(cap&&mode==='interrupt')ck(events.some(e=>e.type==='spiritFizzle')&&cases[mode].ready===0,'real sweep interrupts chant with no cooldown');}
 }
 ck(cases.shared.oldElite>=6,'shared summon unchanged '+JSON.stringify(cases.shared));
 let integrated=null,viewWorld=null,castSnap=null,dismissWorld=null;
 const w=S.restore(raw),src=S.personAt(w,uid),opp=S.personAt(w,vid);
 ck(S.commandAttack(w,uid,vid)===null,'actual command');
 const events=[];
 for(let i=0;i<12;i++){
   w.tick++;C.tick(w);const current=C.visual(w);for(const e of current?.effects??[])if(!events.includes(e))events.push(e);
   if(w.recruits.some(p=>p.spiritDesign==='spirit-guard')){viewWorld=w;castSnap=validate(w,'integrated actual cast');break;}
 }
 if(cap){
   ck(viewWorld&&w.recruits.filter(p=>p.spiritDesign==='spirit-guard').length===2,'real C.tick produces recruits '+JSON.stringify({events:events.map(e=>e.type),clock:w.warClock,attack:src.attackTarget}));
   const read=C.combatReadout(w,src).spirit;ck(read.recruits.length===2&&read.remaining>0,'actual status');
   const reload=S.restore(castSnap),returned=reload.recruits.map(p=>({key:p.key,expires:p.expires}));
   reload.tick++;C.tick(reload);ck(reload.recruits.every(p=>returned.some(old=>old.key===p.key&&old.expires===p.expires)),'no resummon after restore');
   const exp=S.restore(castSnap);const due=Math.min(...exp.recruits.map(p=>p.expires));exp.warClock=due-.05;exp.tick++;C.tick(exp);
   ck(!exp.recruits.some(p=>p.spiritDesign==='spirit-guard')&&C.visual(exp).effects.some(e=>e.type==='spiritDismiss'),'true lifetime expires');dismissWorld=exp;
   const peace=S.restore(castSnap);S.stopAttack(peace,uid);S.stopAttack(peace,vid);ck(!C.restoredActors(peace).some(u=>u.person.spiritDesign==='spirit-guard')&&!C.combatReadout(peace,S.personAt(peace,uid)).spirit.recruits.length,'static peace hides ghost');peace.tick++;C.tick(peace);ck(!peace.recruits.some(p=>p.spiritDesign==='spirit-guard'),'actual battle closure removes');
   const changed=S.restore(castSnap);W.moveMember(changed,S.personAt(changed,uid),bid);ck(!C.restoredActors(changed).some(u=>u.person.spiritDesign==='spirit-guard'),'static transfer no ghost');changed.tick++;C.tick(changed);ck(!changed.recruits.some(p=>p.spiritDesign==='spirit-guard'),'actual transferred owner removes');
   const withdrawn=S.restore(castSnap);S.personAt(withdrawn,uid).task={type:'withdraw',target:S.personAt(withdrawn,uid).p,path:[],cursor:0,progress:0};ck(!C.restoredActors(withdrawn).some(u=>u.person.spiritDesign==='spirit-guard'),'static retreat no ghost');
   integrated={read,staticNoGhost:true,events:events.map(e=>e.type),returnCount:reload.recruits.length,expiry:true,peace:true,transfer:true,population:w.units.length};
 }
 const show=(x,speed=0,now=2000)=>{replaceWorld(x,0,false);view.setWorld(world);view.resize();view.focus(S.index(50,50));view.camera.scale=16;view.clampCamera();openInspector('unit',uid);view.render({now,speed,accumulator:1000,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 const actual=viewWorld??w;show(actual);
 window.__proofShow=()=>{show(actual,20,performance.now());view.focus(S.index(49,50),false);view.camera.scale=32;view.clampCamera();};
 window.__proofPre=()=>{view.render({now:performance.now(),speed:20,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});return root.__SpiritRenderProof??null;};
 window.__proofDismiss=()=>{show(dismissWorld,20,performance.now());view.focus(S.index(49,50),false);view.camera.scale=32;view.clampCamera();return window.__proofFrame(performance.now()+100,20)};
 window.__proofFrame=(now,speed)=>{view.render({now,speed,accumulator:1000,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});return root.__SpiritRenderProof??null};
 window.__proofSelection=()=>({selected,camera:{x:view.camera.x,y:view.camera.y},p:w.recruits[0]?.p??null});
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,catalogue,version:13,cap,cases,integrated,direct,pulses,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'104-完整候选源码','山河列传.html')],['mid',path.join(base,'105-灵卫召唤候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="spirit-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook);
 if(process.argv.includes('--replay')){const natural=fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8');const start="replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');}
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 h=h.replace('  root.ShanheWorldConflict = {','  root.__BattleProbe=WorldBattle;root.__SaveProbe=saveCombat;\n  root.ShanheWorldConflict = {');
 if(n==='after')h=h.replace('    const {poses,indoors}=residentPositions','    root.__SpiritRenderProof={active:activeNonResidentActors.filter(a=>a.person.spiritDesign==="spirit-guard").length,fx:effects.filter(e=>e.type.startsWith("spirit")).map(e=>({type:e.type,visualAge:e.visualAge,time:e.time,x:e.x,y:e.y}))};\n    const {poses,indoors}=residentPositions');
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}