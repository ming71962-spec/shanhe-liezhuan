const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const natural=__NATURAL__;window.__naturalRaw=natural;document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
 const W=S.settlementSim,R=S.RESOURCE,after=Boolean(window.__residentPickProof),snaps={},results={};
 function setup(){const w=S.restore(natural),c=w.camps.find(c=>c.formed),u=S.members(w,c).find(x=>x.id!==c.leader&&x.alive&&S.ageOf(w,x)>=18);ck(u,'actual adult');
  for(const x of w.units){W.interrupt(w,x);x.guard=null;x.trip=null;x.embarked=null;x.quarrel=null;x.attackTarget=null;x.inCombat=false;x.marching=false;x.insideBuilding=null;if(x!==u)x.p=x.previous=S.reportCamp(w,x.camp)?.p??x.p;}
  u.militia=false;u.hungry=0;u.hp=u.maxHp;u.cargo=0;u.cargoKind=0;u.foodKind=null;u.p=u.previous=c.p;
  return {w,c,u};
 }
 const valid=(w,m)=>{const raw=S.serialize(w);ck(eq(raw,S.serialize(S.restore(raw)))&&finite(JSON.parse(raw)),'v13 '+m);return raw};
 const a=setup(),at=W.ringSlot(a.w,a.c.p,0,8,5,8,{unit:a.u,filter:p=>S.isWalkable(a.w.map,p)&&!S.isWater(a.w.map.tiles[p])});ck(at>=0,'actual open tile');a.u.p=a.u.previous=at;a.u.militia=true;a.u.attrs=[9,6,7,8,5,22];a.u.card={...a.u.card,temper:[],skills:[],abilities:[]};ck(root.ShanheWorldConflict.combatReadout(a.w,a.u).weapon==='spear','actual spear role');snaps.spear={save:valid(a.w,'spear'),id:a.u.id,p:a.u.p};
 const b=setup(),targets=[];for(let p=0;p<b.w.map.tiles.length;p++)if(b.w.map.resource[p]===R.food&&b.w.map.stock[p]>5&&!S.isWater(b.w.map.tiles[p])&&S.distance(b.c.p,p)>=3&&S.distance(b.c.p,p)<10)targets.push(p);
 targets.sort((x,y)=>S.distance(b.c.p,x)-S.distance(b.c.p,y)||x-y);let target=null;for(const p of targets)if(W.order(b.w,b.u,'gather',p,{kind:R.food})){target=p;break}ck(target!=null,'actual gather order');
 for(let i=0;i<24&&!(b.u.cargo>0);i++){b.w.tick++;W.taskTick(b.w,b.u)}ck(b.u.cargo>0&&b.u.task?.type==='haul','actual cargo');snaps.cargo={save:valid(b.w,'cargo'),id:b.u.id,p:b.u.p};
 function show(name,scale=38){const f=snaps[name],w=S.restore(f.save);replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(f.p);view.camera.scale=scale;view.clampCamera();view.render({now:2200,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
  const pose=window.__residentPoses.poses.get(f.id);ck(pose,'visible resident '+name);
  const px=pose.sprite?.px??(pose.x-.5)*8,py=pose.sprite?.py??(pose.y-.5)*8,zero=view.atScreen(0,0);
  const pt=(x,y)=>[((px+x)/8-zero.x)*view.camera.scale,((py+y)/8-zero.y)*view.camera.scale];
  return {f,pose,px,py,pt};
 }
 for(const n of ['spear','cargo']){
  const {f,pose,px,py,pt}=show(n),proto=CanvasRenderingContext2D.prototype,orig=proto.getImageData;let reads=0;proto.getImageData=function(...a){reads++;return orig.apply(this,a)};
  const pick=(x,y)=>view.pick(...pt(x,y))?.id??null;let body,repeat,empty=0,extra=0,misses=0,oldN=0,opaque=0;
  try{
   body=pick(4,4);const first=reads;repeat=pick(4,4);ck(body===f.id&&repeat===body,'body '+n);ck(first===reads,'same frame cache');
   const mask=pose.sprite?.maskData,ox=Math.floor(px)-16,oy=Math.floor(py)-16;
   for(let y=-5.75;y<12;y+=.5)for(let x=-5.75;x<14;x+=.5){
    const baseline=Math.hypot((px+x)/8-pose.x,(py+y)/8-pose.y)<.57,actual=pick(x,y)===f.id;
    if(baseline){oldN++;if(!actual)empty++}else if(actual)extra++;
    if(mask){const ix=Math.floor((px+x-ox)*2),iy=Math.floor((py+y-oy)*2),alpha=mask[(iy*64+ix)*4+3];if(alpha>=200){opaque++;if(!actual)misses++;}else if(actual)misses++;}
   }
   if(after)ck(mask&&misses===0&&empty>0&&(n!=='spear'||extra>0)&&first===1,'real exact silhouette '+n+JSON.stringify({misses,empty,extra,opaque,first}));
   else ck(first===0&&empty===0,'old circular picking');
  }finally{proto.getImageData=orig}
  results[n]={body,repeat,reads,empty,extra,oldN,opaque,misses,raw:hash(f.save)};
 }
 const near=show('spear');const u=S.personAt(world,near.f.id);u.alive=false;const dead=view.pick(...near.pt(4,4))?.id??null;if(after)ck(dead===null,'dead not selectable');
 const far=show('spear',6);ck(view.pick(...far.pt(4,4))?.id===far.f.id,'far still selectable');
 ck(eq(natural,S.serialize(S.restore(natural)))&&finite(JSON.parse(natural)),'natural v13');
 window.__showBattle=()=>show('spear');window.__showSail=()=>show('spear');window.__showFish=()=>show('cargo');window.__showTrade=()=>show('cargo',18);window.__showIdle=()=>show('spear',6);show('spear');
 pre.textContent=JSON.stringify({ok:true,after,results,dead,actualCargo:b.u.cargo,natural:hash(natural),cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),version:13,finite:true,roundtrip:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},250))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'138-实际阵线守势辨识候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="resident-pick-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);
 const hookText=String(hook).replace('__NATURAL__',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')));
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 const pos='    visibleResidents={world,poses,indoors};';A.equal(h.split(pos).length,2);
 h=h.replace(pos,pos+'window.__residentPoses=visibleResidents;window.__residentPickProof='+h.includes('function residentPixelAt(')+';');
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}


