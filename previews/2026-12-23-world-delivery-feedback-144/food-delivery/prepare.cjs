const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const natural=__NATURAL__;window.__naturalRaw=natural;document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
 const W=S.settlementSim,R=S.RESOURCE,after=typeof W.deliveryFoodKind==='function',snaps={},results={},traces={};
 const valid=(w,m)=>{const raw=S.serialize(w);ck(eq(raw,S.serialize(S.restore(raw)))&&finite(JSON.parse(raw)),'v13 '+m);return raw};
 function setup(){
  const w=S.restore(natural),c=w.camps.find(c=>c.formed),u=S.members(w,c).find(x=>x.id!==c.leader&&x.alive&&S.ageOf(w,x)>=18);
  ck(u,'adult');for(const x of w.units){W.interrupt(w,x);x.guard=null;x.trip=null;x.embarked=null;x.quarrel=null;x.attackTarget=null;x.inCombat=false;x.marching=false;x.insideBuilding=null;x.militia=false;}
  u.p=u.previous=c.p;u.hungry=0;u.hp=u.maxHp;u.cargo=0;u.cargoKind=0;u.foodKind=null;w.thrownItems=[];
  return {w,c,u};
 }
 for(const kind of ['fish','berries','wheat']){
  const {w,c,u}=setup(),map=w.map,targets=[];
  if(kind==='wheat'){for(const h of c.buildings)if(h.type==='field'&&h.crop>=5)targets.push(h.p);}
  else for(let p=0;p<map.tiles.length;p++)if((kind==='fish'?map.tiles[p]===S.T.shallow:map.resource[p]===R.food&&map.stock[p]>=4&&!S.isWater(map.tiles[p]))&&S.distance(c.p,p)>=3&&S.distance(c.p,p)<=14)targets.push(p);
  targets.sort((a,b)=>S.distance(c.p,a)-S.distance(c.p,b)||a-b);
  let target=null;for(const at of targets)if(W.order(w,u,kind==='fish'?'fish':'gather',at,kind==='fish'?{}:{kind:R.food,field:kind==='wheat'})){target=at;break}
  ck(target!=null,'actual task '+kind);let cargo=null,before=0,arrival=0,tick=0;
  for(;tick<55;tick++){w.tick++;W.taskTick(w,u);
   if(cargo==null&&u.cargo>0&&u.task?.type==='haul'){cargo=u.cargo;before=c.foods[kind]??0;ck(u.foodKind===kind,'actual cargo '+kind);}
   if(cargo!=null&&!u.cargo&&w.thrownItems.length){arrival=c.foods[kind]??0;break}
  }
  ck(cargo>0&&w.thrownItems.length===1&&arrival>before,'real delivery '+kind+' '+JSON.stringify({cargo,tick,before,arrival,task:u.task}));
  const item=w.thrownItems[0];ck(item.kind===R.food&&item.from!==item.to&&Object.keys(item).sort().join(',')==='at,from,kind,to','unchanged v13 item shape');
  if(after)ck(W.deliveryFoodKind(item)===kind,'actual food metadata '+kind);
  const raw=valid(w,kind);
  snaps[kind]={w,raw,id:u.id,p:item.to};
  results[kind]={cargo,before,arrival,added:arrival-before,ticks:tick+1,item,raw:hash(raw)};
 }
 function show(kind,restore=false){const f=snaps[kind],w=restore?S.restore(f.raw):f.w;replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(f.p);view.camera.scale=38;view.clampCamera();window.__deliveryTrace=[];
  view.render({now:2200,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});return window.__deliveryTrace;
 }
 for(const kind of Object.keys(snaps)){
  const live=show(kind),rest=show(kind,true);ck(live.length===1&&rest.length===1,'actual throw draw '+kind);
  if(after)ck(live[0].food===kind&&rest[0].food==='unknown','live actual and legacy neutral '+kind);
  else ck(live[0].food===null&&rest[0].food===null,'old generic/berry arc');
  traces[kind]={live,rest};
 }
 ck(eq(natural,S.serialize(S.restore(natural)))&&finite(JSON.parse(natural)),'natural v13');
 window.__showBattle=()=>show('fish');window.__showSail=()=>show('fish');window.__showFish=()=>show('wheat');window.__showTrade=()=>show('berries');window.__showIdle=()=>show('fish',true);show('fish');
 pre.textContent=JSON.stringify({ok:true,after,results,traces,natural:hash(natural),cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),version:13,finite:true,roundtrip:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},250))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'142-跟随建筑透明拾取候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="delivery-food-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);
 const hookText=String(hook).replace('__NATURAL__',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')));
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 const m=h.match(/if \(part<1\) drawBundle\(ctx,x,y-3-Math.sin\(part\*Math.PI\)\*\(9\+S.distance\(from,to\)\*2\),kind(?:,foodKind)?\);/);A.ok(m);
 h=h.replace(m[0],"if(part<1&&window.__deliveryTrace)window.__deliveryTrace.push({from,to,kind,part,food:typeof foodKind==='undefined'?null:foodKind});"+m[0]);
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

