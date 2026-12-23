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
   u.hp=u.maxHp=300;u.hungry=0;u.attrs=i===3?[4,5,16,14,7,3]:[12,8,10,10,5,7];u.card={...u.card,skills:[],temper:[],abilities:[]};u.legend=null;u.level=1;u.titles=[];}
  c.army={soldiers:people.map(u=>u.id),captain:people[0].id,max:people.length,stage:'march',target:j?a.id:b.id,tactic:'standard',departed:S.dayOf(world)};
  return people.map(u=>u.id);
 });
 world.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:S.dayOf(world),lastProgress:S.dayOf(world),target:b.p,tension:100};
 const raw=validate(S.restore(S.serialize(world)),'fixture'),catalogue=hash(JSON.stringify(S.cardCatalog())),cap=typeof root.__WorldBattle.prototype.regroupOrder==='function';


 const [captain,w1,w2,healthy]=sides[0],[enemy1,enemy2,enemy3,enemy4]=sides[1],key=id=>'p:'+id;
 const Croot=root.ShanheWorldConflict;
 const proto=root.__WorldBattle.prototype,old=proto.movement;let traces=null;
 proto.movement=function(u){
   const m=old.call(this,u);
   if(traces&&[captain,healthy].includes(u.person?.id))traces.push({time:this.elapsed,id:u.person.id,command:u.move?.battleCommand??null,goal:m.goal?{x:m.goal.x,y:m.goal.y}:null,target:m.target?.person?.id??null,contact:u.contact?.person?.id??null,retreat:u.retreat});
   return m;
 };
 function setup(mode){
   const w=S.restore(raw),A=S.reportCamp(w,a.id),B=S.reportCamp(w,b.id);w.warState={actors:{},arrows:[],shells:[]};
   function pos(id,x,y,extra={}){
     const u=S.personAt(w,id);u.attrs=[12,8,10,10,5,8];u.card={...u.card,temper:[],skills:[],abilities:[]};u.hp=u.maxHp=300;u.p=u.previous=S.index(Math.floor(x),Math.floor(y));u.mood=10;
     w.warState.actors[key(id)]={x,y,...extra};return u;
   }
   const boss=pos(captain,49.1,48.5),one=pos(w1,48.5,50.5),two=pos(w2,48.5,52.5),friend=pos(healthy,47.4,48.5);
   pos(enemy1,51.4,48.5);pos(enemy2,51.5,50.5);pos(enemy3,52.5,52.5);pos(enemy4,55,51.5);
   function retreat(u){u.hp=55;ck(W.orderRetreat(w,u,A),'actual withdrawing soldier route');w.warState.actors[key(u.id)].retreat=true;w.warState.actors[key(u.id)].wasEngaged=true;}
   retreat(one);if(mode!=='one')retreat(two);if(mode==='onlyCaptain')retreat(friend);
   if(mode==='noEnemy'){for(let i=0;i<4;i++)pos(sides[1][i],66,47+2*i);}
   if(mode==='manual'){boss.attackTarget=enemy1;}
   if(mode==='rush'){A.army.tactic='rush';boss.card.temper=['好战'];}
   if(mode==='defend'||mode==='lastStand'){for(let i=0;i<4;i++)pos(sides[1][i],27,47+i*2);boss.p=boss.previous=S.index(25,48);w.warState.actors[key(captain)]={x:25.5,y:48.5};if(mode==='lastStand'){w.tribes[A.tribe].seat=A.id;A.capture=12;A.captureBy=B.tribe;boss.card.temper=['忠诚','勇敢'];}}
   if(mode==='peace'){w.relations={};A.army.regroupUntil=w.tick+S.DAY;}
   if(mode==='sea'){for(let y=0;y<S.HEIGHT;y++)w.map.tiles[S.index(40,y)]=S.T.sea;w.map.revision++;A.army.regroupUntil=w.tick+S.DAY;}
   return w;
 }
 function run(mode,n=3){
   const w=setup(mode),A=S.reportCamp(w,a.id),person=S.personAt(w,captain),friend=S.personAt(w,healthy);
   traces=[];let first=null,events=new Set();
   for(let i=0;i<n;i++){
     w.tick++;for(const u of w.units){u.inCombat=false;u.marching=false}C.tick(w);const vi=C.visual(w);
     const actor=vi?.units.find(u=>u.person.id===captain),other=vi?.units.find(u=>u.person.id===healthy);
     if(i===0){first={command:A.army?.battleCommand??null,stage:A.army?.stage,until:A.army?.regroupUntil??null,actual:actor&&{x:actor.x,y:actor.y,retreat:actor.retreat,goal:actor.move.goal},friend:other&&{x:other.x,y:other.y,retreat:other.retreat},readout:C.combatReadout(w,person),canContest:root.__canContestCity(w,person)};}
     for(const e of vi?.effects??[])events.add(e.type);
   }
   const t=traces;traces=null;const logs=w.history.filter(e=>e.type==='整军撤退'&&e.unit===captain);
   const out={first,command:A.army?.battleCommand??null,stage:A.army?.stage,until:A.army?.regroupUntil??null,trace:t.slice(0,36),captain:{hp:person.hp,p:person.p,task:person.task?.type},healthy:{hp:friend.hp,p:friend.p,task:friend.task?.type},events:[...events],logs:logs.map(e=>({type:e.type,message:e.message,war:e.warRecordId})),canContest:root.__canContestCity(w,person)};
   validate(w,mode);return {w,out};
 }
 const modes=['regroup','one','onlyCaptain','noEnemy','manual','rush','defend','lastStand','peace','sea'];
 const runs=Object.fromEntries(modes.map(m=>[m,run(m,m==='regroup'?3:2)])),R=Object.fromEntries(modes.map(m=>[m,runs[m].out]));
 const positive=R.regroup;let follow=null;
 if(cap){
   ck(positive.first.command==='regroup'&&positive.first.stage==='muster'&&positive.first.until>world.tick&&positive.logs.length===1,'actual commander order '+JSON.stringify(positive));
   ck(positive.first.actual.x<49.1&&positive.first.friend.x<47.4&&!positive.first.actual.retreat&&!positive.first.friend.retreat&&!positive.first.canContest,'healthy group physically returns, not personal withdrawal '+JSON.stringify(positive.first));
   ck(positive.trace.filter(t=>t.command==='regroup').every(t=>!t.target),'no pursuing target movement on return');
   for(const m of ['one','onlyCaptain','noEnemy','manual','rush','defend','lastStand','peace','sea'])ck(R[m].first.command!=='regroup'&&R[m].logs.length===0,'no false order '+m+' '+JSON.stringify(R[m]));
   ck(R.defend.first.command==='hold'&&R.lastStand.first.command==='lastStand','city defense remains original orders');
   const saved=validate(runs.regroup.w,'regroup saved'),rw=S.restore(saved),A=S.reportCamp(rw,a.id),u=S.personAt(rw,captain);
   const firstX=u.p; S.advance(rw,3);const moving=S.personAt(rw,captain).p;
   follow={before:firstX,after:moving,command:A.army.battleCommand,contest:root.__canContestCity(rw,u),logs:rw.history.filter(e=>e.type==='整军撤退'&&e.unit===captain).length};
   ck(S.xOf(moving)<S.xOf(firstX)&&follow.command==='regroup'&&!follow.contest&&follow.logs===1,'v13 actual continuing return '+JSON.stringify(follow));
   validate(rw,'return after reading');
   const late=S.restore(saved),c=S.reportCamp(late,a.id);late.tick=c.army.regroupUntil+1;C.tick(late);
   follow.late={command:c.army.battleCommand,stage:c.army.stage,contest:root.__canContestCity(late,S.personAt(late,captain))};
   ck(follow.late.command==='regroup'&&follow.late.stage==='muster'&&!follow.late.contest,'expired but not physically home remains regroup');
   validate(late,'late return');
   const back=S.restore(saved),camp=S.reportCamp(back,a.id);back.tick=camp.army.regroupUntil+1;back.warState=null;
   for(let i=0;i<sides[0].length;i++){const x=S.personAt(back,sides[0][i]);W.interrupt(back,x);x.p=x.previous=S.index(25+i,50);x.hp=x.maxHp;x.insideBuilding=null;}
   C.tick(back);follow.back={command:camp.army.battleCommand,stage:camp.army.stage,until:camp.army.regroupUntil??null};
   ck(follow.back.stage==='march'&&follow.back.command==='advance'&&follow.back.until===null,'actual recovered physical quorum resumes '+JSON.stringify(follow.back));
   validate(back,'new sortie');
 }else ck(positive.first.command==='advance'&&positive.first.actual.x>49.1&&positive.logs.length===0,'old healthy survivors continue attack');
 const display=run('regroup',1);
 function show(w,id=null){
   replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(S.personAt(world,captain).p);view.camera.scale=24;view.clampCamera();if(id!=null)openInspector('unit',id);
   view.render({now:performance.now(),speed:0,accumulator:0,selected,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 }
 show(display.w);window.__showBattle=()=>show(display.w);window.__showInspector=()=>show(display.w,captain);
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,catalogue,cap,sides,captain,healthy,results:R,follow,version:13,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'117-正规阵线补位候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="regroup-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook);
 if(process.argv.includes('--replay')){const natural=fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8');const start="replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');}
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 h=h.replace('  root.ShanheKingdoms = {','  root.__canContestCity=canContestCity;\n  root.ShanheKingdoms = {');
 h=h.replace('  root.ShanheWorldConflict = {','  root.__WorldBattle=WorldBattle;\n  root.ShanheWorldConflict = {');
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

