const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const natural=__NATURAL__;window.__naturalRaw=natural;document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
 const W=S.settlementSim,K=root.ShanheKingdoms,actual=root.__armoryDay;
 const snapshots={},results={},traces={};const validate=(w,m)=>{const raw=S.serialize(w);ck(eq(raw,S.serialize(S.restore(raw)))&&finite(JSON.parse(raw)),'v13 '+m);return raw};
 for(const mode of ['wood','copper','iron']){
  const w=S.restore(natural),c=w.camps.find(c=>c.formed),u=S.members(w,c).find(u=>u.id!==c.leader&&u.alive&&S.ageOf(w,u)>=18);
  ck(u&&u.gear.armor==null,'original adult unarmored');
  W.interrupt(w,u);u.militia=true;u.guard=null;u.trip=null;u.embarked=null;u.quarrel=null;u.attackTarget=null;u.inCombat=false;u.marching=false;u.insideBuilding=null;u.hungry=0;
  const at=W.ringSlot(w,c.p,0,8,2,5,{unit:u,filter:p=>S.isWalkable(w.map,p)&&!S.isWater(w.map.tiles[p])});ck(at>=0,'actual valid standing spot');u.p=u.previous=at;
  const level=mode==='wood'?1:mode==='copper'?3:4;w.tribes[c.tribe].level=level;
  const type=mode==='wood'?'workshop':'forge',plot=W.buildingPlot(w,c,type);ck(plot>=0,'controlled actual '+type+' plot');c.buildings.push({p:plot,type,tier:1,ruin:false});c.armory=[];
  c.store.wood=20;c.store.stone=0;c.store.iron=mode==='wood'?0:10;
  if((S.dayOf(w)+c.id)%2)w.tick+=S.DAY;
  const stock={wood:c.store.wood,stone:c.store.stone,iron:c.store.iron};
  if(mode==='wood')snapshots.none={save:validate(w,'unarmored militia'),id:u.id,p:u.p};
  actual(w,c,[u]);const item=u.gear.armor;ck(item?.slot==='armor'&&item.material===mode,'actual '+mode+' armor produced '+JSON.stringify(item));
  const used={wood:stock.wood-c.store.wood,stone:stock.stone-c.store.stone,iron:stock.iron-c.store.iron};
  ck(used.wood>0&&(mode==='wood'||used.iron>0),'real materials consumed');
  snapshots[mode]={save:validate(w,mode),id:u.id,p:u.p};results[mode]={item,used,state:hash(snapshots[mode].save),id:u.id,p:u.p};
 }
 function show(n,zoom=38){
  const f=snapshots[n],w=S.restore(f.save);replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(f.p);view.camera.scale=zoom;view.clampCamera();
  window.__armorTrace=[];view.render({now:2200,speed:0,accumulator:3000,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
  return window.__armorTrace.filter(x=>x.id===f.id);
 }
 for(const n of Object.keys(snapshots))traces[n]=show(n);
 const after=Boolean(window.__armorProof);
 ck(traces.none.length===0,'unarmored must not draw plate');
 for(const n of ['wood','copper','iron']){
  if(after)ck(traces[n].some(x=>x.material===n&&x.visible>=1.5),'real equipped '+n+' plate trace');
  else ck(!traces[n].length,'baseline no chest armor');
 }
 ck(eq(natural,S.serialize(S.restore(natural)))&&finite(JSON.parse(natural)),'natural v13');
 window.__showBattle=()=>show('iron');window.__showSail=()=>show('none');window.__showFish=()=>show('wood');window.__showTrade=()=>show('copper');window.__showIdle=()=>show('iron');show('iron');
 pre.textContent=JSON.stringify({ok:true,after,results,traces,natural:hash(natural),cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),version:13,finite:true,roundtrip:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},250))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'135-军令撤退真实姿态候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="armor-art-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);
 const hookText=String(hook).replace('__NATURAL__',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')));
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 h=h.replace('  root.ShanheKingdoms = {','  root.__armoryDay=armoryDay;\n  root.ShanheKingdoms = {');
 const pos='      drawResident(ctx,rx,ry,color,{';A.equal(h.split(pos).length,2);h=h.replace(pos,'      window.__armoredUnit=unit.id;\n'+pos);
 h=h.replace('      const splash=unit.lifeEmote;','      window.__armoredUnit=null;\n      const splash=unit.lifeEmote;');
 const arm='      const [edge,plate,light]=colors;';const has=h.includes("function paintArmor(cx,top,visible=3)");
 if(has){A.equal(h.split(arm).length,2);h=h.replace(arm,arm+"if(window.__armorTrace)window.__armorTrace.push({id:window.__armoredUnit,material:armor.material,visible,edge,plate,light});");}
 h=h.replace(entry,'  window.__armorProof='+has+';\n'+entry);
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

