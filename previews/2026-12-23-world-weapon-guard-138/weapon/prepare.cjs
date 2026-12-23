const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const natural=__NATURAL__;window.__naturalRaw=natural;document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
 const W=S.settlementSim,C=root.ShanheWorldConflict,K=root.ShanheKingdoms,actual=root.__armoryDay;
 const snapshots={},runtime={},results={},traces={};const validate=(w,m)=>{w.thrownItems=w.thrownItems.filter(item=>w.tick-item.at<S.throwLife);const raw=S.serialize(w);ck(eq(raw,S.serialize(S.restore(raw)))&&finite(JSON.parse(raw)),'v13 '+m);return raw};
 for(const [mode,material,attrs] of [['sword','wood',[20,5,8,5,5,4]],['spear','copper',[9,6,7,8,5,22]],['hammer','iron',[15,22,4,4,5,3]],['bow',null,[4,5,22,22,12,3]]]){
  const w=S.restore(natural),[c,d]=w.camps.filter(c=>c.formed),u=S.members(w,c).find(u=>u.id!==c.leader&&u.alive&&S.ageOf(w,u)>=18),v=S.members(w,d).find(u=>u.id!==d.leader&&u.alive&&S.ageOf(w,u)>=18);
  ck(u&&v&&u.gear.weapon==null,'original adult');
  for(const a of [u,v]){W.interrupt(w,a);a.militia=true;a.guard=null;a.trip=null;a.embarked=null;a.quarrel=null;a.attackTarget=null;a.inCombat=false;a.marching=false;a.insideBuilding=null;a.hungry=0;a.hp=a.maxHp=300;}
  u.attrs=attrs;u.card={...u.card,skills:[],temper:[],abilities:[]};v.card={...v.card,skills:[],temper:[],abilities:[]};
  const at=W.ringSlot(w,c.p,0,8,2,5,{unit:u,filter:p=>S.isWalkable(w.map,p)&&!S.isWater(w.map.tiles[p])&&W.neighbors(p).some(q=>q>=0&&S.isWalkable(w.map,q)&&!S.isWater(w.map.tiles[q]))});ck(at>=0,'actual standing spot');
  u.p=u.previous=at;v.p=v.previous=W.neighbors(at).filter(q=>q>=0&&S.isWalkable(w.map,q)&&!S.isWater(w.map.tiles[q]))[0];
  if(material){
   const level=material==='wood'?1:material==='copper'?3:4;w.tribes[c.tribe].level=level;
   const type=material==='wood'?'workshop':'forge',plot=W.buildingPlot(w,c,type);ck(plot>=0,'actual forge location');c.buildings.push({p:plot,type,tier:1,ruin:false});c.armory=[];
   c.store.wood=20;c.store.stone=0;c.store.iron=material==='wood'?0:10;
   if((S.dayOf(w)+c.id)%2===0)w.tick+=S.DAY;
   actual(w,c,[u]);ck(u.gear.weapon?.material===material&&u.gear.weapon?.slot==='weapon','actual material '+material);
  }
  const expected=C.combatReadout(w,u).weapon,base=root.ShanheCombat.combatProfile(u.card).weapon;ck(expected===mode,'actual profile '+expected+' vs '+mode);
  snapshots[mode]={save:validate(w,mode+' standing'),id:u.id,p:u.p};
  ck(C.manualBattle(w,u,v),'real manual encounter eligibility');u.attackTarget=v.id;v.attackTarget=u.id;w.tick++;C.tick(w);
  const actor=C.visual(w)?.units.find(a=>a.person.id===u.id);ck(actor?.weapon===mode,'actual actor weapon '+actor?.weapon);
  runtime[mode]=w;results[mode]={material,item:u.gear.weapon,base,expected,actor:actor.weapon,before:hash(snapshots[mode].save),after:hash(validate(w,mode+' actor')),hp:[u.hp,v.hp]};
 }
 function show(mode,fight=false,zoom=38){
  const f=snapshots[mode],w=fight?runtime[mode]:S.restore(f.save);replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(f.p);view.camera.scale=zoom;view.clampCamera();
  window.__weaponTrace=[];view.render({now:2200,speed:0,accumulator:3000,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
  return window.__weaponTrace.filter(x=>x.id===f.id);
 }
 for(const mode of Object.keys(snapshots))traces[mode]={standing:show(mode),actor:show(mode,true)};
 const after=Boolean(window.__weaponProof);
 for(const [mode,x] of Object.entries(traces)){
  ck(x.actor.some(v=>v.weapon===mode),'actual actor drawn '+mode);
  const held=x.standing.find(v=>v.kind==='pose');ck(held,'held weapon '+mode);
  if(after){ck(held.weapon===mode,'actual standing role matches '+mode);ck(x.standing.some(v=>v.kind==='material'&&v.material===results[mode].material),'actual drawn material '+mode);}
  else ck(held.weapon===results[mode].base,'old base card role');
 }
 ck(Object.values(results).some(v=>v.base!==v.expected),'actual baseline developed stats mismatch');
 ck(eq(natural,S.serialize(S.restore(natural)))&&finite(JSON.parse(natural)),'natural v13');
 window.__showBattle=()=>show('spear');window.__showSail=()=>show('sword');window.__showFish=()=>show('spear');window.__showTrade=()=>show('hammer');window.__showIdle=()=>show('bow');show('spear');
 pre.textContent=JSON.stringify({ok:true,after,results,traces,natural:hash(natural),cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),version:13,finite:true,roundtrip:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},250))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'136-实际护甲装备辨识候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="weapon-art-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);
 const hookText=String(hook).replace('__NATURAL__',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')));
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 h=h.replace('  root.ShanheKingdoms = {','  root.__armoryDay=armoryDay;\n  root.ShanheKingdoms = {');
 const pos='      drawResident(ctx,rx,ry,color,{';A.equal(h.split(pos).length,2);h=h.replace(pos,'      window.__weaponUnit=unit.id;if(window.__weaponTrace)window.__weaponTrace.push({id:unit.id,kind:"pose",weapon,actor:!!actor});\n'+pos);
 h=h.replace('      const splash=unit.lifeEmote;','      window.__weaponUnit=null;\n      const splash=unit.lifeEmote;');
 const arm='      const [darkBlade,blade,bladeLight]=metal;';const has=h.includes("weaponFor:person=>");
 if(has){A.equal(h.split(arm).length,2);h=h.replace(arm,arm+"if(window.__weaponTrace)window.__weaponTrace.push({id:window.__weaponUnit,kind:'material',weapon,material:material??null,blade,bladeLight});");}
 h=h.replace(entry,'  window.__weaponProof='+has+';\n'+entry);
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

