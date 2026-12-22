const fs=require('fs'),vm=require('vm'),path=require('path'),A=require('assert/strict');
const hook=function(){
 addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='bow-proof';document.body.append(pre);
 try{
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const F=window.ShanheWorldConflict,W=S.settlementSim,K=window.ShanheKingdoms,p=S.index;
 const hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 const initial=S.create(7281,'mainland');replaceWorld(initial,0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world);check(S.restore(natural).tick===12&&finite(JSON.parse(natural)),'natural');
 function scenario(blocked,ticks){
 const w=S.create(510,'continent');w.map.tiles.fill(S.T.grass);for(const k of ['resource','stock','capacity','road','treeStage'])w.map[k].fill(0);w.map.deposits=[];w.animals=[];for(const law of Object.keys(w.laws))B.setLaw(w,law,false);B.setLaw(w,'armies',true);
 if(blocked)for(let y=36;y<=43;y++)w.map.tiles[p(43,y)]=S.T.rock;
 function camp(x,y){const c=W.makeCamp(w,p(x,y));c.formed=true;c.store.food=500;return c}
 function soldier(c,x,y,arch){const card=S.cardCatalog().find(c=>c.tier===0);const u=W.makeUnit(w,{...card,id:w.nextCard++,base:arch?[4,5,12,12,8,3]:[8,7,8,3,3,4],skills:[],temper:[]},p(x,y),null,c.id);u.militia=true;u.task={type:'rest',target:u.p,path:[],cursor:0,progress:-100};return u}
 const a=camp(23,40),b=camp(63,40);
 const archer=soldier(a,40,40,true),near=soldier(b,45,40,false),open=soldier(b,40,48,false);
 a.army={soldiers:[archer.id],captain:archer.id,max:1,stage:'march',target:b.id,tactic:'standard'};
 b.army={soldiers:[near.id,open.id],captain:near.id,max:2,stage:'march',target:a.id,tactic:'standard'};
 w.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:0};replaceWorld(w,0,false);
 const rows=[];let captured=false;
 function capture(v,name){closeInspector();view.resize();view.camera.scale=12;view.camera.x=42;view.camera.y=42;view.clampCamera();view.render({now:2000,speed:0,accumulator:0,hover:-1,selected:null,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});const img=document.createElement('img');img.id='map-'+name;img.hidden=true;img.src=canvas.toDataURL('image/png');document.body.append(img)}
 for(let i=0;i<ticks;i++){
  world.tick++;F.tick(world);
  const v=F.visual(world),u=v.units.find(x=>x.person===archer),n=v.units.find(x=>x.person===near),o=v.units.find(x=>x.person===open);
  check(u?.weapon==='bow'&&n&&o,'actors');
  const shots=v.effects.filter(e=>e.type==='shot'&&e.unit?.key===u.key&&e.time>=v.start);
  rows.push({tick:world.tick,target:u.contact?.key??null,position:[u.x,u.y],near:[n.x,n.y,n.hp],open:[o.x,o.y,o.hp],shots:shots.map(s=>[s.dx,s.dy]),safe:world.map.tiles[p(Math.floor(u.x),Math.floor(u.y))]!==S.T.rock});
  if(blocked&&!captured&&i===2){capture(v,'blocked');captured=true}
 }
 const raw=S.serialize(world),restored=S.restore(raw);check(restored.tick===ticks&&finite(JSON.parse(raw))&&rows.every(r=>r.safe),'save or safety');
 return {nearKey:'p:'+near.id,openKey:'p:'+open.id,rows,version:JSON.parse(raw).version,rawHash:hash(raw),restoredHash:hash(S.serialize(restored))};
 }
 const blocked=scenario(true,12),clear=scenario(false,6);
 pre.textContent=JSON.stringify({ok:true,naturalHash:hash(natural),naturalTick:12,blocked,clear,cards:S.cardCatalog().length});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
 },80))
};
for(const [name,file] of [['before',path.join(process.env.SHANHE_BASE,'山河列传.html')],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="bow-contact-proof-'+name+'">').replace('<head>','<head><script>requestAnimationFrame=()=>0;</script>');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync(path.join('验收',name+'.html'),h);
}