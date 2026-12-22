const fs=require('fs'),vm=require('vm'),path=require('path'),A=require('assert/strict');
const hook=function(){
 addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='tower-proof';document.body.append(pre);
 try{
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const F=window.ShanheWorldConflict,W=S.settlementSim,K=window.ShanheKingdoms,p=S.index;
 const hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 const initial=S.create(7281,'mainland');replaceWorld(initial,0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world);check(S.restore(natural).tick===12&&finite(JSON.parse(natural)),'natural');
 function scenario(hp,tier,ticks){
 const w=S.create(510,'continent');w.map.tiles.fill(S.T.grass);for(const k of ['resource','stock','capacity','road','treeStage'])w.map[k].fill(0);w.map.deposits=[];w.animals=[];for(const law of Object.keys(w.laws))B.setLaw(w,law,false);B.setLaw(w,'armies',true);
 function camp(x,y){const c=W.makeCamp(w,p(x,y));c.formed=true;c.store.food=500;return c}
 function soldier(c,x,y){const card=S.cardCatalog().find(c=>c.tier===0);const u=W.makeUnit(w,{...card,id:w.nextCard++,base:[8,7,8,3,3,4],skills:[],temper:[]},p(x,y),null,c.id);u.militia=true;u.task={type:'rest',target:u.p,path:[],cursor:0,progress:-100};return u}
 const a=camp(23,40),b=camp(55,47);
 const friends=[[45,40],[44,39],[44,41]].map(([x,y])=>soldier(a,x,y));
 const resident=soldier(b,55,47);resident.militia=false;
 const tower={type:'watchtower',p:p(50,40),tier,hp};
 b.buildings.push(tower);a.army={soldiers:friends.map(x=>x.id),captain:friends[0].id,max:friends.length,stage:'march',target:b.id,tactic:'standard'};
 w.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:0};replaceWorld(w,0,false);
 let sample=null;const rows=[];
 function render(name,phase){
   let seen=null;window.__towerProof=b=>{if(b.p===tower.p&&b.type==='watchtower')seen=b.hp};
   closeInspector();view.resize();view.camera.scale=32;view.camera.x=50;view.camera.y=40;view.clampCamera();view.render({now:2000,speed:phase===0?1:0,accumulator:0,hover:-1,selected:null,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
   const img=document.createElement('img');img.id='map-'+name;img.hidden=true;img.src=canvas.toDataURL('image/png');document.body.append(img);delete window.__towerProof;return seen;
 }
 for(let i=0;i<ticks;i++){
  const old=tower.hp;world.tick++;F.tick(world);const v=F.visual(world);
  const u=v.units.find(x=>x.person===friends[0]);check(u,'actor');
  rows.push({tick:world.tick,old,hp:tower.hp,pos:[u.x,u.y,u.hp]});
  if(!sample&&tower.hp<old&&tower.hp>0){
   sample={tick:world.tick,old,resolved:tower.hp,first:render('tier'+tier+'-start',0),last:render('tier'+tier+'-end',1)};
  }
 }
 check(sample,'no hit observed');const raw=S.serialize(world),restored=S.restore(raw);check(restored.tick===ticks&&finite(JSON.parse(raw)),'save');
 return {rows,sample,version:JSON.parse(raw).version,rawHash:hash(raw),restoredHash:hash(S.serialize(restored))};
 }
 const timber=scenario(290,1,10),stone=scenario(120,2,8);
 pre.textContent=JSON.stringify({ok:true,naturalHash:hash(natural),naturalTick:12,timber,stone,cards:S.cardCatalog().length});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
 },80))
};
for(const [name,file] of [['before',path.join(process.env.SHANHE_BASE,'山河列传.html')],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="tower-damage-proof-'+name+'">').replace('<head>','<head><script>requestAnimationFrame=()=>0;</script>');
 const sprite='function shapeBuilding(ctx,building,color,now=0,fieldTiles=null,occupied=false,operation=null,mark=null) {';
 A.equal(h.split(sprite).length,2);h=h.replace(sprite,sprite+'\nwindow.__towerProof?.(building);');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync(path.join('验收',name+'.html'),h);
}