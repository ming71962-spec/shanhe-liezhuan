const fs=require('fs'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='building-proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim;document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world);ck(eq(natural,S.serialize(S.restore(natural))),'natural restore');
 const camp=world.camps.find(c=>c.formed),x=S.xOf(camp.p)+7,y=S.yOf(camp.p),start=S.index(x,y);
 for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){const p=S.index(x+dx,y+dy);world.map.tiles[p]=S.T.grass;world.map.road[p]=world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.treeStage[p]=world.map.fire[p]=world.map.burnt[p]=0;}
 world.map.revision++;world.laws.hunger=false;world.laws.diplomacy=false;camp.low=false;camp.capture=0;
 for(const u of S.members(world,camp)){W.interrupt(world,u);u.inCombat=true;}
 function make(p){const card=W.makeCard(world,1);card.temper=[];world.cards.push(card);const u=S.deploy(world,card.id,p);W.moveMember(world,u,camp.id);u.startAge=16;u.mood=0;u.hungry=0;u.home=null;u.task=null;u.militia=false;u.inCombat=false;return u;}
 const unit=make(start);unit.hp=unit.maxHp-10;unit.brainCooldowns={socialize:world.tick+100,homeRest:world.tick+100};
 const q=W.routes(world.map,start,6,null,W.safeWalk);const order=Array.from(q.queue.subarray(0,q.size));
 const off=Math.floor(S.hash(world.seed+unit.id*911+(world.tick+1)*107)*order.length);
 const pair=[S.index(x,y-3),S.index(x,y+3)].sort((a,b)=>(order.indexOf(a)-off+order.length)%order.length-(order.indexOf(b)-off+order.length)%order.length);
 const [crowded,quiet]=pair;
 const other=make(crowded);other.inCombat=true;
 function tree(w,p){w.map.tiles[p]=S.T.forest;w.map.resource[p]=S.RESOURCE.wood;w.map.stock[p]=w.map.capacity[p]=20;}
 tree(world,crowded);tree(world,quiet);
 let counter=world.randomCounter;for(let i=0;i<500;i++,counter++){const a=S.hash(world.seed+Math.imul(counter+1,15485863)),b=S.hash(world.seed+Math.imul(counter+2,15485863));if(a<.8&&b<.12)break;}
 world.randomCounter=counter;
 const raw=S.serialize(world);ck(eq(raw,S.serialize(S.restore(raw))),'fixture restore');
 let calls=0;function tick(w,u){w.tick++;calls++;W.taskTick(w,u,[]);}
 const info=u=>({p:u.p,task:u.task?.type??null,target:u.task?.target??null,reason:u.task?.reason??null,progress:u.task?.progress??null,path:u.task?.path??null,napTicks:u.task?.napTicks??null,hp:u.hp,mood:u.mood,cooldown:u.brainCooldowns.treeNap??null});
 function select(mode){
  const w=S.restore(raw),u=S.personAt(w,unit.id),c=S.reportCamp(w,camp.id);
  if(mode==='trait')u.card.temper=['独处'];
  if(mode==='empty'){w.map.resource[crowded]=w.map.resource[quiet]=0;}
  if(mode==='water'){for(let xx=0;xx<S.WIDTH;xx++)for(let yy of [y-1,y+1])w.map.tiles[S.index(xx,yy)]=S.T.ford;w.map.revision++;}
  if(mode==='capture')c.capture=10;
  tick(w,u);return {w,u,initial:info(u)};
 }
 const control=select('control'),trait=select('trait'),empty=select('empty'),water=select('water'),capture=select('capture');
 ck(control.initial.task==='treeNap'&&trait.initial.task==='treeNap','expected original leisure choice '+JSON.stringify([control.initial,trait.initial]));
 const implemented=empty.initial.task!=='treeNap',quietImplemented=trait.initial.reason==='偏爱清静树荫';
 if(implemented){
  ck(control.initial.target===crowded,'ordinary target');
  ck(water.initial.task!=='treeNap'&&capture.initial.task!=='treeNap','no nap over ford/in siege');
 }
 if(quietImplemented)ck(trait.initial.target===quiet&&control.initial.target===crowded&&trait.initial.napTicks===control.initial.napTicks,'quiet vs ordinary same lottery');
 const planned=S.serialize(trait.w);ck(eq(planned,S.serialize(S.restore(planned))),'planned restore');
 function legacy(mode){
  const w=S.restore(raw),u=S.personAt(w,unit.id);u.p=u.previous=crowded;
  ck(W.order(w,u,'treeNap',crowded,{napTicks:12}),'legacy order');
  if(mode==='empty')w.map.resource[crowded]=0;
  if(mode==='stump')w.map.treeStage[crowded]=1;
  if(mode==='stock')w.map.stock[crowded]=.1;
  if(mode==='road')w.map.road[crowded]=1;
  if(mode==='capture')S.reportCamp(w,camp.id).capture=10;
  const initial=S.serialize(w);ck(eq(initial,S.serialize(S.restore(initial))),'legacy restore '+mode);
  const initialHP=u.hp;
  for(let i=0;i<4&&u.task?.type==='treeNap';i++)tick(w,u);
  ck(eq(S.serialize(w),S.serialize(S.restore(S.serialize(w)))),'legacy final restore '+mode);
  return {state:info(u),deltaHP:u.hp-initialHP};
 }
 const legacyResults=Object.fromEntries(['valid','empty','stump','stock','road','capture'].map(m=>[m,legacy(m)]));
 ck(Math.abs(legacyResults.valid.deltaHP-.35)<1e-8&&legacyResults.valid.state.mood===.6,'original nap recovery');
 if(implemented)for(const m of ['empty','stump','stock','road','capture'])ck(legacyResults[m].deltaHP===0&&legacyResults[m].state.mood===0&&legacyResults[m].state.task!=='treeNap','invalid nap '+m);
 const lost=S.restore(planned),lu=S.personAt(lost,unit.id),p0=lu.p;lost.map.resource[lu.task.target]=0;tick(lost,lu);
 if(implemented)ck(lu.p===p0&&lu.task?.type!=='treeNap'&&lu.mood===0,'tree cut while en route');
 const originalHP=trait.u.hp,frames=[];
 for(let i=0;i<12&&trait.u.task?.type==='treeNap'&&trait.u.task.progress<4;i++){tick(trait.w,trait.u);frames.push(info(trait.u));}
 ck(Math.abs(trait.u.hp-originalHP-.35)<1e-8&&trait.u.mood===.6,'arrival + four genuine progress');
 ck(eq(S.serialize(trait.w),S.serialize(S.restore(S.serialize(trait.w)))),'arrived restore');
 function show(w){replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(quiet);view.camera.scale=17;view.clampCamera();openInspector('unit',unit.id);view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});}
 show(trait.w);
 const label=$('inspector-content').querySelector('[data-nap-reason]');if(quietImplemented)ck(label?.innerText.includes('树下休息'),'real rest UI');
 if(label)label.scrollIntoView({block:'center'});
 window.__buildingField=()=>{closeInspector();view.render({now:2400,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),version:JSON.parse(raw).version,cards:S.cardCatalog().length,implemented,quietImplemented,treeTargets:{crowded,quiet},control:control.initial,trait:trait.initial,empty:empty.initial,water:water.initial,capture:capture.initial,legacyResults,lost:info(lu),frames,ui:label?.innerText??null,calls,roundtrip:true,finite:[...trait.w.units].every(u=>[u.hp,u.maxHp,u.p,u.mood].every(Number.isFinite))});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [n,file] of [['before','../82-real-social/山河列传.html'],['shade','../83-real-shade/山河列传.html'],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="nap-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync('building-'+n+'.html',h);
}
