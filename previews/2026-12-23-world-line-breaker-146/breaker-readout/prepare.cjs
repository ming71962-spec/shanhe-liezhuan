const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,C=root.ShanheWorldConflict,K=root.ShanheKingdoms;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const validate=(w,m)=>{w.thrownItems=w.thrownItems.filter(item=>w.tick-item.at<S.throwLife);const raw=S.serialize(w),rest=S.serialize(S.restore(raw));ck(eq(raw,rest),'v13 '+m);ck(finite(JSON.parse(raw)),'finite '+m);return raw};
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=validate(world,'natural');window.__naturalRaw=natural;
 const [a,b]=world.camps.filter(c=>c.formed);ck(a&&b&&a.tribe!==b.tribe,'two kingdoms');
 for(let yy=30;yy<=70;yy++)for(let xx=20;xx<=80;xx++){const p=S.index(xx,yy);world.map.tiles[p]=S.T.grass;world.map.road[p]=world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.fire[p]=0;}
 world.map.revision++;world.laws.hunger=false;world.laws.armies=true;world.laws.diplomacy=true;world.laws.angryVillagers=false;world.warState=null;world.recruits=[];world.raids=[];world.relations={};world.plots={};world.fruits=[];world.zoneCamps.fill(0);
 a.p=S.index(25,50);b.p=S.index(75,50);a.buildings=[{p:a.p,type:'bonfire',tier:1,ruin:false}];b.buildings=[{p:b.p,type:'bonfire',tier:1,ruin:false}];a.project=null;b.project=null;
 for(const person of world.units){W.interrupt(world,person);person.p=person.previous=person.camp===a.id?a.p:b.p;person.guard=null;person.trip=null;person.embarked=null;person.expeditionBoat=null;person.quarrel=null;person.attackTarget=null;person.inCombat=false;person.marching=false;person.militia=false;person.insideBuilding=null;}
 const sides=[a,b].map((c,j)=>{
  const people=S.members(world,c).filter(u=>u.id!==c.leader&&S.ageOf(world,u)>=18).slice(0,4);
  ck(people.length>=3,'adult soldiers '+people.length);
  for(let i=0;i<people.length;i++){const u=people[i];u.militia=true;u.p=u.previous=S.index(j?51:49,48+2*i);if(i===3)u.p=u.previous=S.index(j?56:44,51);
   u.hp=u.maxHp=300;u.hungry=0;u.attrs=i===3?[4,5,16,14,7,3]:i===1?[9,9,7,8,5,22]:[12,8,10,10,5,7];u.card={...u.card,skills:[],temper:[],abilities:[]};u.legend=null;u.level=1;u.titles=[];}
  c.army={soldiers:people.map(u=>u.id),captain:people[0].id,max:people.length,stage:'march',target:j?a.id:b.id,tactic:'standard',departed:S.dayOf(world)};
  return people.map(u=>u.id);
 });
 world.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:S.dayOf(world),lastProgress:S.dayOf(world),target:b.p,tension:100};
 const raw=validate(S.restore(S.serialize(world)),'fixture'),catalogue=hash(JSON.stringify(S.cardCatalog())),cap=typeof root.__WorldBattle.prototype.lineStrike==='function';
 const spec={id:'world:qa-line-breaker',kind:'single',name:'破阵重击',description:'真实重锤命中敌方稳阵时短暂击破守势，消耗体力，不额外增伤。',icon:'line-breaker',target:'enemy',clock:'battle-seconds',cooldown:9,duration:.6,implementation:'line-breaker'};
 const has=Boolean(window.__lineBreakerProof), hero=sides[0][1],key='qa-line-breaker-hero';
 const beforeCatalogue=hash(JSON.stringify(S.cardCatalog())),beforeDefinitions=root.ShanheWorldAbilities.list().length;
 ck(beforeDefinitions===0,'no default card bindings');
 if(has){root.ShanheWorldAbilities.register(spec,[key]);ck(root.ShanheWorldAbilities.resolve({key}).length===1,'explicit synthetic binding only');}
 const proto=root.__WorldBattle.prototype,old=proto.residentStrike;
 let logs=null,currentMode=null;
 proto.residentStrike=function(source,target,dx,dy,arrow){
  const record=logs&&source.person?.id===hero;
  if(record&&currentMode==='low')source.stamina=0;
  const before=record?{t:this.elapsed,hp:target.hp,sourceHP:source.hp,stamina:source.stamina,cd:source.abilityReady?.[spec.id]??0,brace:!!target.lineBraced,stun:target.stun,weapon:source.weapon,arrow:!!arrow,range:this.lineStrike(source,target)}:null;
  const result=old.call(this,source,target,dx,dy,arrow);
  if(record){const cd=source.abilityReady?.[spec.id]??0;logs.push({...before,result,afterHP:target.hp,afterStamina:source.stamina,afterCD:cd,afterStun:target.stun,afterBrace:!!target.lineBraced,trigger:cd>before.cd});}
  return result;
 };
 function real(mode,n){
  currentMode=mode;const w=S.restore(raw),A=S.reportCamp(w,a.id),person=S.personAt(w,hero);person.legend='传奇豪杰';person.card={...person.card,key:mode==='unbound'?'qa-no-binding':key,skills:[],temper:[],abilities:[]};person.attrs=mode==='bow'?[4,5,22,22,12,3]:[18,22,5,5,5,4];
  for(const id of sides.flat()){const u=S.personAt(w,id);u.hp=u.maxHp=500;}
  if(mode==='cooldown')person.abilityReady={[spec.id]:w.warClock+100};
  if(mode==='noLine'){const v=S.personAt(w,sides[1][1]);A.army.stage='patrol';person.attackTarget=v.id;v.attackTarget=person.id;}
  if(mode==='low'){w.warState={actors:{['p:'+hero]:{x:S.xOf(person.p)+.5,y:S.yOf(person.p)+.5,stamina:0}},arrows:[],shells:[]};}
  const events=[];logs=[];let triggerWorld=null;let stop=false;
  for(let i=0;i<n;i++){
   w.tick++;for(const x of w.units){x.inCombat=false;x.marching=false;}C.tick(w);const v=C.visual(w);
   for(const e of v?.effects??[])if(e.type==='lineBreak'&&e.unit?.person?.id===hero){if(!events.some(x=>x.time===e.time))events.push({type:e.type,time:e.time,source:e.unit.person.id,target:e.target.person.id,x:e.x,y:e.y,until:e.until});}
   if(events.length>0&&mode==='bound'){triggerWorld=w;break;}
  }
  const trace=logs;logs=null;const final=validate(w,mode),o={mode,ticks:w.tick-S.restore(raw).tick,trace,events,final:hash(final),heroHP:person.hp,heroReady:person.abilityReady?.[spec.id]??0};
  return {w,o};
 }
 const modes=has?{unbound:12,bound:24,cooldown:12,bow:8,noLine:8,low:12}:{unbound:12};
 const all=Object.fromEntries(Object.entries(modes).map(([m,n])=>[m,real(m,n)])),out=Object.fromEntries(Object.entries(all).map(([m,x])=>[m,x.o]));
 ck(out.unbound.trace.some(t=>t.result==='hit')&&!out.unbound.events.length,'actual unbound combat normal');
 if(has){
   const x=out.bound.trace.find(t=>t.trigger);ck(x&&out.bound.events.length===1,'actual bound skill executes '+JSON.stringify(out.bound));
   ck(x.result==='hit'&&!x.arrow&&x.weapon==='hammer'&&x.brace&&x.range&&x.hp>x.afterHP&&x.afterHP>0&&!x.afterBrace&&x.afterStun===.6&&Math.abs(x.stamina-x.afterStamina-18)<.001&&Math.abs(x.afterCD-x.t-9)<.001,'real hit, exact cost, broken line '+JSON.stringify(x));
   for(const m of ['cooldown','bow','noLine','low'])ck(!out[m].events.length&&!out[m].trace.some(t=>t.trigger),'no false trigger '+m);
   ck(out.bound.trace.every(t=>!t.trigger||t.result==='hit'),'never trigger on dodge');
   ck(out.low.trace.some(t=>t.result==='hit'&&t.stamina<18&&!t.trigger),'actual low stamina hit rejected');
   ck(out.bound.heroReady>0,'existing v13 runtime cooldown');
 }
 ck(beforeCatalogue===hash(JSON.stringify(S.cardCatalog())),'card pool unchanged');
 const actual=all.bound.w,event=out.bound.events[0],visualAfter=Boolean(window.__lineBreakerArt);
 const actor=S.personAt(actual,hero);
 replaceWorld(actual,0,false);view.setWorld(world);view.resize();view.focus(actor.p);view.camera.scale=38;view.clampCamera();
 const read=C.combatReadout(world,actor);
 if(visualAfter){
   ck(read.lineBreaker?.remaining>0&&read.lineBreaker.lastTarget?.id===event.target,'actual skill cooldown and target');
 }else ck(!read.lineBreaker,'old mechanism had no dedicated UI readout');
 openInspector('unit',actor.id);
 const button=document.querySelector('[data-unit-detail="reserved:'+spec.id+'"]');ck(button,'actual skill chip '+spec.id);
 const chip=button.textContent,icon=button.querySelector('svg')?.outerHTML??'';button.click();
 const details=document.querySelector('#insight-reserved-detail')?.textContent??'';
 const targetLink=document.querySelector('#insight-reserved-detail [data-person="'+event.target+'"]');
 if(visualAfter)ck(chip.includes('冷却')&&details.includes('0.6战斗秒')&&targetLink&&icon.includes('viewBox'),'actual skill icon detail/target '+JSON.stringify({chip,details,icon}));
 else ck(chip.includes('未接入'),'old status missing '+chip);
 const ui={chip,details,link:targetLink?.getAttribute('data-person')??null,icon,read:read.lineBreaker??null};
 const render=(now,speed)=>{window.__breakerDrawTrace=[];view.render({now,speed,accumulator:1000,selected,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});return window.__breakerDrawTrace.filter(x=>x.source===hero&&x.target===event.target);};
 const initial=render(1000,20);
 S.advance(actual,4);
 const mid=render(1100,20),paused=render(2100,0),resume=render(2200,20);
 let expired=[];for(let i=0;i<8;i++)expired=render(2300+i*100,20);
 if(visualAfter)ck(initial.length===1&&mid.length===1&&mid[0].age>initial[0].age&&paused[0].age===mid[0].age&&resume[0].age>paused[0].age&&!expired.length,'actual effect in real time including pause and expiry '+JSON.stringify({initial,mid,paused,resume,expired}));
 else ck(!initial.length&&!mid.length&&!paused.length&&!resume.length,'old no dedicated effect');
 const final=validate(actual,'actual battle after visual');
 const show=()=>{const fresh=real('bound',24),w=fresh.w;replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(S.personAt(world,hero).p);view.camera.scale=38;view.clampCamera();openInspector('unit',hero);document.querySelector('[data-unit-detail="reserved:'+spec.id+'"]')?.click();view.render({now:performance.now(),speed:0,accumulator:0,selected,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 window.__showBattle=show;show();
 pre.textContent=JSON.stringify({ok:true,after:visualAfter,hero,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,catalogue:beforeCatalogue,defaultDefinitions:beforeDefinitions,results:out,ui,initial,mid,paused,resume,expired,final:hash(final),version:13,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'145-破阵重击实战原型候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="line-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook);
 if(process.argv.includes('--replay')){const natural=fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8');const start="replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');}
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 h=h.replace('  root.ShanheWorldConflict = {','  root.__WorldBattle=WorldBattle;\n  root.ShanheWorldConflict = {');

 h=h.replace(entry,'  window.__lineBreakerProof='+h.includes("implementation==='line-breaker'")+';\n'+entry);

 const draw="      if(type==='lineBreak'){\n        // Only the successful";
 const hasArt=h.includes(draw);
 if(hasArt){h=h.replace(draw,"      if(type==='lineBreak'){if(window.__breakerDrawTrace)window.__breakerDrawTrace.push({source:unit?.person?.id,target:effect.target?.person?.id,age,life,progress});\n        // Only the successful");}
 h=h.replace(entry,'  window.__lineBreakerArt='+hasArt+';\n'+entry);
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}


