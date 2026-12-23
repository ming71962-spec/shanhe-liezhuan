const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const validate=w=>{w.thrownItems=w.thrownItems.filter(e=>w.tick-e.at<S.throwLife);const raw=S.serialize(w);ck(finite(JSON.parse(raw)),'NaN');ck(JSON.stringify(canon(JSON.parse(S.serialize(S.restore(raw)))))===JSON.stringify(canon(JSON.parse(raw))),'v13 roundtrip');return hash(raw)};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
 const render=(now,speed,p)=>{window.__fellTrace=[];window.__fragTrace=[];view.render({now,speed,accumulator:1000,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});return {fell:window.__fellTrace.filter(x=>x.p===p),frags:window.__fragTrace.filter(x=>x.p===p)};};
 function chop(){
  replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
  const natural=validate(world),c=world.camps.find(c=>c.formed),u=S.members(world,c).find(u=>u.id!==c.leader&&S.ageOf(world,u)>=18);
  const choices=Array.from(world.map.tiles.keys()).filter(p=>world.map.tiles[p]===S.T.forest&&world.map.resource[p]===S.RESOURCE.wood&&world.map.stock[p]>.65&&!world.map.road[p]&&!world.map.burnt?.[p]&&!S.treeAltarContains(world,p)).sort((a,b)=>S.distance(a,c.p)-S.distance(b,c.p));
  const p=choices[0];ck(u&&p>=0,'actual tree and adult');
  W.interrupt(world,u);u.p=u.previous=p;u.cargo=0;u.hungry=0;u.insideBuilding=null;u.trip=null;u.guard=null;u.embarked=null;u.quarrel=null;u.marching=false;u.attackTarget=null;u.inCombat=false;
  const stock=world.map.stock[p];ck(W.order(world,u,'gather',p,{kind:S.RESOURCE.wood}),'actual chop order');
  let n=0;while(world.map.stock[p]>0&&n++<24)W.taskTick(world,u);
  const event=world.felledTrees.find(e=>e.p===p);ck(event&&world.map.stock[p]===0&&world.map.treeStage[p]===1&&u.cargo>0,'actual harvested mature tree');
  const after=validate(world);view.setWorld(world);view.resize();view.focus(p);view.camera.scale=38;view.clampCamera();
  return {p,stock,cargo:u.cargo,ticks:n,event,natural,after,unit:u.id};
 }
 const real=chop(),p=real.p;
 const start=render(1000,1,p),moving=render(1300,20,p);
 ck(moving.fell.length===1&&moving.fell[0].elapsed===300,'20x real 300ms '+JSON.stringify(moving));
 const pausedAt=render(1400,0,p),pause=render(4400,0,p);
 if(window.__fellingFixed){ck(pause.fell.length===1&&pause.fell[0].elapsed===pausedAt.fell[0].elapsed,'pause freezes exact pose');}
 else ck(pause.fell.length===0,'old paused animation disappears');
 const resumed=render(4500,20,p),fall=render(4800,20,p);
 if(window.__fellingFixed){ck(resumed.fell[0].elapsed===moving.fell[0].elapsed&&fall.fell[0].elapsed===600,'resume uses wall clock not simulation speed');ck(fall.frags.length>0,'actual fragment draw');}
 if(window.__fragmentFixed)ck(fall.frags.every(f=>[f.x,f.y,f.w,f.h].every(n=>Math.abs(n*2-Math.round(n*2))<1e-6)),'half pixel fragments');
 const realCanvas=canvas.toDataURL('image/png');window.__fallCanvas=realCanvas;
 const expired=render(5300,20,p),again=render(6800,20,p);
 ck(!expired.fell.length&&!again.fell.length,'effect expires and never replays');
 const afterVisual=validate(world);ck(real.after===afterVisual,'view has no simulation mutation');
 // The real brush removes the felled stump / its forest; an old animation
 // must not persist over the newly converted water.
 const edit=chop(),q=edit.p;render(7000,1,q);render(7300,1,q);B.terrain(world,'dredge',[q]);
 ck(world.map.tiles[q]===S.T.shallow&&world.map.treeStage[q]===0,'actual terrain conversion');
 const edited=render(7400,1,q);if(window.__fellingFixed)ck(!edited.fell.length,'actual terrain edit invalidates transient');else ck(edited.fell.length===1,'old phantom falling crown on water');
 const editRaw=validate(world);
 window.__showBattle=()=>{view.resize();view.focus(q);view.camera.scale=38;view.clampCamera();render(7400,0,q);};
 pre.textContent=JSON.stringify({ok:true,real,start,moving,pausedAt,pause,resumed,fall,expired,again,afterVisual,editRaw,edited,cardCount:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog()))});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const files=[['before',"D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\154-完整候选源码\\山河列传.html"],['mid',"D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\155-真实倒树时钟候选\\山河列传.html"],['after',"D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\156-真实木屑辨识候选\\山河列传.html"]];
for(const [mode,file] of files){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="fell-qa-'+mode+'">');
 const entry='  function flashNews(){';
 h=h.replace(entry,()=> 'window.__fellingFixed='+(mode!=='before')+';window.__fragmentFixed='+(mode==='after')+';('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n'+entry);
 const draw='    const {item,start}=entry, elapsed=Math.max(0,now-start), dir=item.dir<0?-1:1;';
 A.equal(h.split(draw).length,2);
 h=h.replace(draw,draw+"\n    if(window.__fellTrace)window.__fellTrace.push({p:item.p,elapsed});");
 h=h.replace('      const age=Math.min(1,(elapsed-550)/470);','      const age=Math.min(1,(elapsed-550)/470);window.__fragActive=item.p;');
 const end='      ctx.restore();\n    }\n  }\n\n  const bubbleInk';
 A.equal(h.split(end).length,2);h=h.replace(end,'      window.__fragActive=null;\n'+end);
 const pixel='  function pixel(ctx, x, y, w, h, color) {';
 A.equal(h.split(pixel).length,2);h=h.replace(pixel,pixel+'\n    if(window.__fragTrace&&window.__fragActive!=null)window.__fragTrace.push({p:window.__fragActive,x,y,w,h,color});');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}
