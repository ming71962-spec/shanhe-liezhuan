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
 const validate=(w,m)=>{w.thrownItems=w.thrownItems.filter(item=>w.tick-item.at<S.throwLife);const raw=S.serialize(w),rest=S.serialize(S.restore(raw));if(!eq(raw,rest)){const dif=(a,b,k='')=>{if(typeof a!==typeof b||a==null||b==null||typeof a!=='object')return a===b?null:{k,a,b};for(const n of new Set([...Object.keys(a),...Object.keys(b)])){const r=dif(a[n],b[n],k+'/'+n);if(r)return r;}return null;};throw Error('v13 '+m+' '+JSON.stringify(dif(JSON.parse(raw),JSON.parse(rest))))}ck(finite(JSON.parse(raw)),'finite '+m);return raw};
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
 const raw=validate(S.restore(S.serialize(world)),'fixture'),catalogue=hash(JSON.stringify(S.cardCatalog())),cap=typeof root.__WorldBattle.prototype.lineOpenLane==='function';


 const [a1,a2,reserve,a4]=sides[0],[e1,e2,e3,e4]=sides[1],unitKey=id=>'p:'+id;
 const proto=root.__WorldBattle.prototype,orig=proto.closestContact;
 let trace=null;
 proto.closestContact=function(unit,enemies){
   const result=orig.call(this,unit,enemies);
   if(trace&&unit.person?.id===reserve)trace.push({t:this.elapsed,old:unit.contact?.person?.id??null,target:result[0]?.person?.id??null,gap:result[1],fill:unit.lineFillChoice??null});
   return result;
 };
 function setup(mode){
   const w=S.restore(raw);w.warState={actors:{},arrows:[],shells:[]};
   const pos=(id,x,y,target=null,extra={})=>{
     const u=S.personAt(w,id);u.card={...u.card,temper:[],skills:[],abilities:[]};u.attrs=[12,8,10,10,5,7];u.hp=u.maxHp=300;u.p=u.previous=S.index(Math.floor(x),Math.floor(y));u.mood=10;
     w.warState.actors[unitKey(id)]={x,y,...(target?{lineContactKey:unitKey(target)}:{}),...extra};
     return u;
   };
   pos(a1,49,48.3,e1);pos(a2,49,49.2,e1);pos(reserve,47.4,48.5);pos(a4,40,55);
   pos(e1,50.2,48.5,a1);pos(e2,50.2,51.1);pos(e3,62,54);pos(e4,63,55);
   if(mode==='casualty'){
     const u=pos(a4,49.1,51.1,e2,{stamina:0,actionCooldown:2});
     u.hp=10;u.maxHp=45;u.card.temper=['忠诚','坚忍'];u.mood=10;
     const foe=S.personAt(w,e2);foe.attrs=[24,8,10,10,5,7];w.warState.actors[unitKey(e2)].lineContactKey=unitKey(a4);
   }
   if(mode==='narrow'){
     pos(a1,49,48.2,e1);pos(a2,49,48.8,e1);pos(reserve,47.4,48.5);pos(e1,50.2,48.5,a1);pos(e2,51.9,48.5);
     for(let x=44;x<=55;x++)for(let y=46;y<=50;y++)if(y!==48)w.map.tiles[S.index(x,y)]=S.T.rock;
     w.map.revision++;
   }
   if(mode==='wall'){for(let x=45;x<=55;x++)w.map.tiles[S.index(x,50)]=S.T.rock;w.map.revision++;}
   if(mode==='water'){for(let x=45;x<=55;x++)w.map.tiles[S.index(x,50)]=S.T.sea;w.map.revision++;}
   if(mode==='one'){pos(e2,64,57);}
   if(mode==='retreater'){const foe=S.personAt(w,e2);foe.hp=30;W.orderRetreat(w,foe,S.reportCamp(w,b.id));w.warState.actors[unitKey(e2)].retreat=true;}
   if(mode==='manual'){S.personAt(w,reserve).attackTarget=e1;}
   if(mode==='bow'){S.personAt(w,reserve).attrs=[4,5,16,14,7,3];}
   if(mode==='committed'){pos(reserve,49.3,48.8,e1);}
   return w;
 }
 function run(mode,n=12){
   const w=setup(mode);trace=[];const hitTimes=[],unique=new Set(),events=new Set();let first=null,uiWorld=null,switches=0,prev=null,rockHits=0,casualtyTick=null;
   for(let i=0;i<n;i++){
     w.tick++;for(const u of w.units){u.inCombat=false;u.marching=false}C.tick(w);
     const vi=C.visual(w),u=vi?.units.find(u=>u.person.id===reserve),one=vi?.units.find(u=>u.person.id===a1),two=vi?.units.find(u=>u.person.id===a2);
     if(i===0){first={target:u?.contact?.person?.id??null,one:one?.contact?.person?.id??null,two:two?.contact?.person?.id??null,readout:C.combatReadout(w,S.personAt(w,reserve)),positions:u&&[u.x,u.y],army:S.reportCamp(w,a.id).army.stage};}
     if(u?.lineFillChoice&&u.contact?.key===u.lineFillChoice&&!uiWorld&&C.combatReadout(w,S.personAt(w,reserve)).lineFilling)uiWorld=w;
     if(u?.contact?.person?.id!==prev&&prev!=null)switches++;prev=u?.contact?.person?.id??null;
     for(const e of vi?.effects??[]){
       events.add(e.type);
       if(e.type==='death'&&e.unit?.person?.id===a4&&casualtyTick===null)casualtyTick=i+1;
       if(e.type==='hit'&&e.source?.person?.id===reserve){
         const k=e.time+':'+e.unit?.person?.id;if(!unique.has(k)){unique.add(k);hitTimes.push({tick:i+1,t:e.time,target:e.unit?.person?.id,damage:e.damage});}
       }
     }
     if(mode==='gap'&&i===0&&cap&&C.combatReadout(w,S.personAt(w,reserve)).lineFilling){
       // A separate saved view preserves the real first actual actor; no
       // further tick here, so the next screenshot can use it directly.
       const firstView=vi,copy=S.restore(S.serialize(w));window.__firstGap={w:copy,view:firstView};
     }
   }
   const t=trace;trace=null;const out={first,trace:t.slice(0,25),firstHitE2:hitTimes.find(h=>h.target===e2)??null,hitTimes,switches,events:[...events],victimDead:!S.personAt(w,a4).alive,casualtyTick,foeHp:[S.personAt(w,e1).hp,S.personAt(w,e2).hp]};
   validate(w,mode);return {w,out};
 }
 const modes=['gap','casualty','narrow','wall','water','one','retreater','manual','bow','committed'];
 const runs=Object.fromEntries(modes.map(m=>[m,run(m,m==='gap'||m==='casualty'?14:2)])),R=Object.fromEntries(modes.map(m=>[m,runs[m].out]));
 if(cap){
   ck(R.gap.trace[0]?.target===e2&&R.gap.first.target===e2&&R.gap.first.one===e1&&R.gap.first.two===e1,'real gap picked without abandoning committed units '+JSON.stringify(R.gap));
   ck(R.gap.firstHitE2&&R.gap.firstHitE2.damage>0,'actual reserve hit into gap');
   ck(R.gap.trace.some(t=>t.fill===unitKey(e2)),'actual line fill state');
   ck(R.casualty.victimDead&&R.casualty.casualtyTick&&R.casualty.firstHitE2,'actual front casualty and gap combat '+JSON.stringify(R.casualty));
   for(const m of ['narrow','wall','water','one','retreater','manual','bow','committed'])ck(!R[m].trace.some(t=>t.fill),'no false gap fill '+m+' '+JSON.stringify(R[m]));
 }else ck(R.gap.trace[0]?.target===e1,'old crowded contact reproduced '+JSON.stringify(R.gap));
 function show(w,selectedId=null){
   replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(S.index(49,50));view.camera.scale=24;view.clampCamera();
   if(selectedId!=null)openInspector('unit',selectedId);
   view.render({now:performance.now(),speed:0,accumulator:0,selected,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 }
 const fill=run('gap',1);show(runs.gap.w);window.__showBattle=()=>show(runs.gap.w);window.__showInspector=()=>show(fill.w,reserve);
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,catalogue,cap,sides,reserve,e1,e2,results:R,version:13,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'116-真实树冠拾取候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="linefill-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook);
 if(process.argv.includes('--replay')){const natural=fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8');const start="replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');}
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 h=h.replace('  root.ShanheWorldConflict = {','  root.__WorldBattle=WorldBattle;\n  root.ShanheWorldConflict = {');
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

