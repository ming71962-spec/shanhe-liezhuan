const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const natural=__NATURAL__;window.__naturalRaw=natural;document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
 const W=S.settlementSim,after=typeof W.recentDeliveryItems==='function';
 const valid=(w,m)=>{const raw=S.serialize(w);ck(eq(raw,S.serialize(S.restore(raw)))&&finite(JSON.parse(raw)),'v13 '+m);return raw};
 function createReal(){
  const w=S.restore(natural),c=w.camps.find(c=>c.formed),u=S.members(w,c).find(x=>x.id!==c.leader&&x.alive&&S.ageOf(w,x)>=18);ck(u,'actual adult');
  for(const x of w.units){W.interrupt(w,x);x.guard=null;x.trip=null;x.embarked=null;x.quarrel=null;x.attackTarget=null;x.inCombat=false;x.marching=false;x.insideBuilding=null;x.militia=false;}
  u.p=u.previous=c.p;u.hungry=0;u.hp=u.maxHp;u.cargo=0;u.cargoKind=0;u.foodKind=null;w.thrownItems=[];
  replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(c.p);view.camera.scale=38;view.clampCamera();
  const render=(now,speed)=>{window.__deliveryClockTrace=[];view.render({now,speed,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});return window.__deliveryClockTrace.slice();};
  render(900,20);
  const points=[];for(let p=0;p<w.map.tiles.length;p++)if(w.map.tiles[p]===S.T.shallow&&S.distance(c.p,p)>=3&&S.distance(c.p,p)<=14)points.push(p);
  points.sort((a,b)=>S.distance(c.p,a)-S.distance(c.p,b)||a-b);
  let target=null;for(const p of points)if(W.order(w,u,'fish',p)){target=p;break}ck(target!=null,'actual fish order');
  const before=c.foods.fish;let ticks=0;
  for(;ticks<55&&!w.thrownItems.length;ticks++){w.tick++;W.taskTick(w,u);}
  ck(w.thrownItems.length===1&&c.foods.fish-before===6,'actual deposit');
  const item=w.thrownItems[0];ck(W.deliveryFoodKind(item)==='fish','actual fish');
  const raw=valid(w,'initial actual delivered');
  return {w,c,item,raw,ticks,render};
 }
 const o=createReal();
 const key=o.item.from+':'+o.item.to+':'+o.item.at;
 const sample=(now,speed)=>o.render(now,speed).filter(x=>x.key===key);
 const initial=sample(1000,20);ck(initial.length===1,'actual initial draw');
 S.advance(o.w,4);ck(!o.w.thrownItems.includes(o.item),'actual saved throwLife expired');
 const mid=sample(1200,20),paused=sample(2200,0),resume=sample(2300,20),expired=sample(2900,20),later=sample(3100,20);
 if(after){
  ck(mid.length===1&&mid[0].part>initial[0].part&&mid[0].part<1,'20x live animation after sim expiry');
  ck(paused.length===1&&paused[0].part===mid[0].part,'paused freeze');
  ck(resume.length===1&&resume[0].part>mid[0].part,'resume');
  ck(!expired.length&&!later.length,'no expired replay');
 }else ck(!mid.length&&!paused.length&&!resume.length&&!expired.length,'old animation swallowed by simulated expiry');
 const final=valid(o.w,'actual world after four ticks');
 const restored=S.restore(o.raw);replaceWorld(restored,0,false);view.setWorld(world);view.resize();view.focus(o.item.to);view.camera.scale=38;view.clampCamera();window.__deliveryClockTrace=[];
 view.render({now:4000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const legacy=window.__deliveryClockTrace.filter(x=>x.key===key);ck(legacy.length===1&&legacy[0].part>0&&legacy[0].food==='unknown','old v13 saved phase not replay from origin');
 function showMid(){const x=createReal();x.render(1000,20);S.advance(x.w,4);x.render(1200,20);x.render(1200,0);}
 window.__showBattle=showMid;window.__showSail=showMid;window.__showFish=showMid;window.__showTrade=showMid;window.__showIdle=showMid;
 showMid();
 pre.textContent=JSON.stringify({ok:true,after,ticks:o.ticks,food:6,initial,mid,paused,resume,expired,later,legacy,raw:hash(o.raw),final:hash(final),natural:hash(natural),cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),version:13,finite:true,roundtrip:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},250))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'143-真实交付物资辨识候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="delivery-clock-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);
 const hookText=String(hook).replace('__NATURAL__',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')));
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 const trace="if(window.__deliveryClockTrace)window.__deliveryClockTrace.push({key:from+':'+to+':'+item.at,part,food:foodKind});";
 if(h.includes('function paintDelivery(ctx,item,part,glow=1)')){
  const m='    if(part<1)drawBundle(ctx,x,y-3-Math.sin(part*Math.PI)*Math.min(7,2+S.distance(from,to)*1.1),kind,foodKind);';A.equal(h.split(m).length,2);h=h.replace(m,trace+m);
 }else{
  const m='      if (part<1) drawBundle(ctx,x,y-3-Math.sin(part*Math.PI)*(9+S.distance(from,to)*2),kind,foodKind);';A.equal(h.split(m).length,2);h=h.replace(m,trace+m);
 }
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

