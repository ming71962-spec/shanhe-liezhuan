const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const natural=__NATURAL__;window.__naturalRaw=natural;document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
 const W=S.settlementSim,L=root.ShanheLiving,R=S.RESOURCE,after=Boolean(window.__toolProof),snap={},traces={};
 const validate=(w,m)=>{const raw=S.serialize(w);ck(eq(raw,S.serialize(S.restore(raw)))&&finite(JSON.parse(raw)),'v13 '+m);return raw};
 function setup(){
  const w=S.restore(natural),c=w.camps.find(c=>c.formed),u=S.members(w,c).find(u=>u.id!==c.leader&&u.alive&&S.ageOf(w,u)>=18);
  ck(u,'adult');W.interrupt(w,u);u.militia=false;u.guard=null;u.trip=null;u.embarked=null;u.quarrel=null;u.attackTarget=null;u.inCombat=false;u.marching=false;u.insideBuilding=null;u.p=u.previous=c.p;u.hungry=0;u.hp=u.maxHp;u.cargo=0;u.cargoKind=0;u.foodKind=null;
  return {w,c,u};
 }
 const save=(n,w,u)=>{snap[n]={save:validate(w,n),id:u.id,p:u.p,type:u.task?.type,progress:u.task?.progress,cargo:u.cargo??0,foodKind:u.foodKind??null,at:u.task?.target,tile:w.map.tiles[u.p],cursor:u.task?.cursor??0,path:u.task?.path?.length??0}};
 function realTask(kind){
  const {w,c,u}=setup(),map=w.map;
  const eligible=p=>kind==='fish'?map.tiles[p]===S.T.shallow:map.resource[p]===R.food&&map.stock[p]>=4&&!S.isWater(map.tiles[p]);
  const points=[];for(let p=0;p<map.tiles.length;p++)if(eligible(p)&&S.distance(c.p,p)>=3&&S.distance(c.p,p)<=14)points.push(p);
  points.sort((a,b)=>S.distance(c.p,a)-S.distance(c.p,b)||a-b);
  let target=null;for(const p of points)if(W.order(w,u,kind==='fish'?'fish':'gather',p,kind==='fish'?{}:{kind:R.food})){target=p;break}
  ck(target!=null&&u.task.path.length>=2,kind+' actual route');
  save(kind+'Travel',w,u);
  const taskType=kind==='fish'?'fish':'gather';let working=false,carrying=false,ticks=0;
  for(;ticks<48;ticks++){w.tick++;W.taskTick(w,u);
   if(!working&&u.task?.type===taskType&&u.p===target&&u.task.progress>0){save(kind+'Work',w,u);working=true;}
   if(u.cargo>0&&u.task?.type==='haul'){save(kind+'Haul',w,u);carrying=true;break}
  }
  ck(working&&carrying,kind+' true arrival and harvest '+JSON.stringify({target,ticks,task:u.task,cargo:u.cargo,p:u.p}));
  return {target,ticks:ticks+1,cargo:u.cargo,kind:u.foodKind};
 }
 const fish=realTask('fish'),berry=realTask('berry');const fw=S.restore(snap.fishWork.save),[west,east]=W.neighbors(snap.fishWork.p);const depth=p=>p>=0?fw.map.tiles[p]===S.T.sea?3:fw.map.tiles[p]===S.T.shallow?2:fw.map.tiles[p]===S.T.ford?1:0:0;const waterSide=depth(west)>depth(east)?-1:depth(east)>depth(west)?1:0;
 const hunt=setup();
 let assigned=L.assignHunt(hunt.w,hunt.u,hunt.c);if(!assigned){
  const animal=hunt.w.animals.find(a=>a.hp>0&&a.kind!=='wolf'&&S.distance(a.p,hunt.c.p)<24);
  ck(animal,'actual prey');hunt.u.p=hunt.u.previous=animal.p;assigned=L.assignHunt(hunt.w,hunt.u,hunt.c);
 }
 ck(assigned&&hunt.u.task?.type==='hunt','actual hunt task');save('hunt',hunt.w,hunt.u);
 function show(name,zoom=38,now=2200){
  const f=snap[name],w=S.restore(f.save),u=S.personAt(w,f.id);replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(u.p);view.camera.scale=zoom;view.clampCamera();
  window.__toolTrace=[];view.render({now,speed:0,accumulator:3000,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
  return window.__toolTrace.filter(t=>t.id===f.id);
 }
 for(const n of Object.keys(snap))traces[n]=show(n);
 const calls=n=>traces[n].filter(t=>t.kind==='tool'),marks=(n,color)=>traces[n].filter(t=>t.kind==='mark'&&t.color===color).length;
 ck(calls('fishTravel').some(t=>t.tool==='rod'),'actual travel rod');
 ck(calls('berryTravel').some(t=>t.tool==='basket'),'actual travel basket');
 if(after){
  ck(!marks('fishTravel','#b96855')&&!marks('fishTravel','#a8c6c2'),'travel no lure');
  ck(calls('fishWork').some(t=>t.tool==='rod'&&t.working)&&marks('fishWork','#b96855')>0,'actual shallow work rod');
  if(waterSide)ck(calls('fishWork').some(t=>t.tool==='rod'&&t.facing===waterSide),'faces actual water');ck(!marks('berryTravel','#ca6470')&&!marks('berryWork','#ca6470'),'empty basket before real load');
  ck(!calls('hunt').some(t=>t.tool==='bow'),'only actual hunting weapon');
 }else{
  ck(marks('fishTravel','#b96855')>0&&!calls('fishWork').length,'baseline fake travel lure and invisible actual work');
  ck(marks('berryTravel','#ca6470')>0,'baseline premature berries');
  ck(calls('hunt').some(t=>t.tool==='bow'),'baseline duplicate drawn hunting tool');
 }
 ck(eq(natural,S.serialize(S.restore(natural)))&&finite(JSON.parse(natural)),'natural v13');
 window.__showBattle=()=>show('fishWork');window.__showSail=()=>show('fishTravel');window.__showFish=()=>show('fishWork');window.__showTrade=()=>show('berryTravel');window.__showIdle=()=>show('berryHaul');
 show('fishWork');window.__toolFixtures=JSON.stringify(snap);
 pre.textContent=JSON.stringify({ok:true,after,fish,berry,waterSide,huntWeapon:L.huntWeapon(hunt.u),states:Object.fromEntries(Object.entries(snap).map(([k,f])=>[k,{...f,save:hash(f.save)}])),traces,natural:hash(natural),cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),version:13,finite:true,roundtrip:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},250))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'133-道路材质辨识候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="tool-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);
 const hookText=String(hook).replace('__NATURAL__',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')));
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 const match=h.match(/function drawTool\(ctx,x,y,facing,tool,swing(?:,working=true)?\) \{/);A.ok(match);
 h=h.replace(match[0],match[0]+"if(window.__toolTrace)window.__toolTrace.push({id:window.__probeUnit,kind:'tool',tool,swing,facing,working:typeof working==='undefined'?null:working});");
 const mark='    const mark=(dx,dy,w,h,ink)=>pixel(ctx,x+(facing>0?dx:-dx-w),y+dy,w,h,ink);';A.equal(h.split(mark).length,2);
 h=h.replace(mark,"    const mark=(dx,dy,w,h,ink)=>{if(window.__toolTrace)window.__toolTrace.push({id:window.__probeUnit,kind:'mark',tool,color:ink});pixel(ctx,x+(facing>0?dx:-dx-w),y+dy,w,h,ink);};");
 const probe='      drawResident(ctx,rx,ry,color,{';A.equal(h.split(probe).length,2);h=h.replace(probe,'      window.__probeUnit=unit.id;\n'+probe);
 h=h.replace('      const splash=unit.lifeEmote;','      window.__probeUnit=null;\n      const splash=unit.lifeEmote;');
 h=h.replace(entry,'  window.__toolProof='+match[0].includes('working=true')+';\n'+entry);
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}


