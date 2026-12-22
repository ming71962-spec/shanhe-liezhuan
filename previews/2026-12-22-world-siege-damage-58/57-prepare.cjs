const fs=require('fs'),vm=require('vm'),path=require('path'),A=require('assert/strict');
const hook=function(){
 addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='siege-proof';document.body.append(pre);
 try{
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const F=window.ShanheWorldConflict,W=S.settlementSim,K=window.ShanheKingdoms,p=S.index;
 const hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 const initial=S.create(7281,'mainland');replaceWorld(initial,0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world);check(S.restore(natural).tick===12&&finite(JSON.parse(natural)),'natural');
 function scenario(mode,ticks){
 const w=S.create(510,'continent');w.map.tiles.fill(S.T.grass);for(const k of ['resource','stock','capacity','road','treeStage'])w.map[k].fill(0);w.map.deposits=[];w.animals=[];for(const law of Object.keys(w.laws))B.setLaw(w,law,false);B.setLaw(w,'armies',true);
 if(mode==='detour')for(let y=27;y<=53;y++)w.map.tiles[p(49,y)]=S.T.rock;
 function camp(x,y){const c=W.makeCamp(w,p(x,y));c.formed=true;c.store.food=500;return c}
 function soldier(c,x,y){const card=S.cardCatalog().find(c=>c.tier===0);const u=W.makeUnit(w,{...card,id:w.nextCard++,base:[8,7,8,3,3,4],skills:[],temper:[]},p(x,y),null,c.id);u.militia=true;u.task={type:'rest',target:u.p,path:[],cursor:0,progress:-100};return u}
 const a=camp(23,40),b=camp(55,47);
 const friends=[[45,40],[44,39],[44,41]].map(([x,y])=>soldier(a,x,y));
 const resident=soldier(b,55,47);resident.militia=false;
 const near={type:'watchtower',p:p(50,40),tier:1,hp:S.structures.watchtower.hp};
 const far={type:'frost',p:p(46,48),tier:1,hp:S.structures.frost.hp};
 b.buildings.push(...(mode==='single'?[near]:mode==='detour'?[near,far]:[far,near]));
 a.army={soldiers:friends.map(x=>x.id),captain:friends[0].id,max:friends.length,stage:'march',target:b.id,tactic:'standard'};
 w.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:0};replaceWorld(w,0,false);
 const steps=W.landRoute(world,friends[0].p).steps;
 const costs=[steps[near.p],steps[far.p]],rows=[];
 function capture(name){closeInspector();view.resize();view.camera.scale=20;view.camera.x=49;view.camera.y=44;view.clampCamera();view.render({now:2000,speed:0,accumulator:0,hover:-1,selected:null,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});const img=document.createElement('img');img.id='map-'+name;img.hidden=true;img.src=canvas.toDataURL('image/png');document.body.append(img)}
 for(let i=0;i<ticks;i++){
  world.tick++;F.tick(world);
  const v=F.visual(world),u=friends.map(z=>v.units.find(x=>x.person===z));
  check(u.every(Boolean),'actors');
  rows.push({tick:world.tick,goal:u[0].move?.siege,contact:u[0].contact?.key??null,positions:u.map(x=>[x.x,x.y,x.hp]),near:near.hp,far:far.hp,stage:a.army.stage,safe:u.every(x=>world.map.tiles[p(Math.floor(x.x),Math.floor(x.y))]!==S.T.rock)});
  if(mode==='clear' && i===4 || mode==='detour' && i===1)capture(mode);
 }
 const raw=S.serialize(world),restored=S.restore(raw);check(restored.tick===ticks&&finite(JSON.parse(raw))&&rows.every(r=>r.safe),'save or safety');
 return {rows,costs,nearTile:near.p,farTile:far.p,version:JSON.parse(raw).version,rawHash:hash(raw),restoredHash:hash(S.serialize(restored))};
 }
 const clear=scenario('clear',14),detour=scenario('detour',6),single=scenario('single',6);
 pre.textContent=JSON.stringify({ok:true,naturalHash:hash(natural),naturalTick:12,clear,detour,single,cards:S.cardCatalog().length});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
 },80))
};
for(const [name,file] of [['before',path.join(process.env.SHANHE_BASE,'山河列传.html')],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="siege-route-proof-'+name+'">').replace('<head>','<head><script>requestAnimationFrame=()=>0;</script>');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync(path.join('验收',name+'.html'),h);
}