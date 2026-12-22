const fs=require('fs'),vm=require('vm'),path=require('path'),A=require('assert/strict');
const hook=function(){
 addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='melee-proof';document.body.append(pre);
 try{
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const F=window.ShanheWorldConflict,W=S.settlementSim,K=window.ShanheKingdoms,p=S.index;
 const hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 const initial=S.create(7281,'mainland');replaceWorld(initial,0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world);check(S.restore(natural).tick===12&&finite(JSON.parse(natural)),'natural');
 function scenario(two,ticks){
 const w=S.create(510,'continent');w.map.tiles.fill(S.T.grass);for(const k of ['resource','stock','capacity','road','treeStage'])w.map[k].fill(0);w.map.deposits=[];w.animals=[];for(const law of Object.keys(w.laws))B.setLaw(w,law,false);B.setLaw(w,'armies',true);
 function camp(x,y){const c=W.makeCamp(w,p(x,y));c.formed=true;c.store.food=500;return c}
 function soldier(c,x,y){const card=S.cardCatalog().find(c=>c.tier===0);const u=W.makeUnit(w,{...card,id:w.nextCard++,base:[8,7,8,3,3,4],skills:[],temper:[]},p(x,y),null,c.id);u.militia=true;u.task={type:'rest',target:u.p,path:[],cursor:0,progress:-100};return u}
 const a=camp(23,40),b=camp(63,40);
 const friends=[[40,40],[40,39],[40,41],[41,39],[40,40],[41,40]].map(([x,y])=>soldier(a,x,y));
 const foes=[soldier(b,44,40)];if(two)foes.push(soldier(b,44,42));
 a.army={soldiers:friends.map(x=>x.id),captain:friends[0].id,max:friends.length,stage:'march',target:b.id,tactic:'standard'};
 b.army={soldiers:foes.map(x=>x.id),captain:foes[0].id,max:foes.length,stage:'march',target:a.id,tactic:'standard'};
 w.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:0};replaceWorld(w,0,false);
 const rows=[];
 function capture(name){closeInspector();view.resize();view.camera.scale=24;view.camera.x=42;view.camera.y=41;view.clampCamera();view.render({now:2000,speed:0,accumulator:0,hover:-1,selected:null,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});const img=document.createElement('img');img.id='map-'+name;img.hidden=true;img.src=canvas.toDataURL('image/png');document.body.append(img)}
 for(let i=0;i<ticks;i++){
  world.tick++;F.tick(world);
  const v=F.visual(world),u=friends.map(z=>v.units.find(x=>x.person===z)),f=foes.map(z=>v.units.find(x=>x.person===z));
  check(u.every(Boolean)&&f.every(Boolean),'actors');
  const actions=v.effects.filter(e=>e.type==='hit'&&e.source?.faction===a.tribe&&e.time>=v.start);
  rows.push({tick:world.tick,targets:u.map(x=>x.contact?.key??null),positions:u.map(x=>[x.x,x.y,x.hp]),foes:f.map(x=>[x.key,x.x,x.y,x.hp]),hits:actions.map(e=>[e.unit?.key,e.damage]),safe:u.every(x=>world.map.tiles[p(Math.floor(x.x),Math.floor(x.y))]!==S.T.rock)});
  if(two && (i===0 || i===3))capture('two-'+(i+1));
 }
 const raw=S.serialize(world),restored=S.restore(raw);check(restored.tick===ticks&&finite(JSON.parse(raw))&&rows.every(r=>r.safe),'save or safety');
 return {rows,version:JSON.parse(raw).version,rawHash:hash(raw),restoredHash:hash(S.serialize(restored))};
 }
 const two=scenario(true,12),single=scenario(false,6);
 pre.textContent=JSON.stringify({ok:true,naturalHash:hash(natural),naturalTick:12,two,single,cards:S.cardCatalog().length});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
 },80))
};
for(const [name,file] of [['before',path.join(process.env.SHANHE_BASE,'山河列传.html')],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="melee-contact-proof-'+name+'">').replace('<head>','<head><script>requestAnimationFrame=()=>0;</script>');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync(path.join('验收',name+'.html'),h);
}