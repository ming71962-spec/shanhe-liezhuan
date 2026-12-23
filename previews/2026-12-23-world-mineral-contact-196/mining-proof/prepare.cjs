const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const validate=w=>{const raw=S.serialize(w);ck(finite(JSON.parse(raw))&&JSON.stringify(canon(JSON.parse(raw)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(raw))))),'v13 finite');return raw};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=validate(world),W=S.settlementSim,R=S.RESOURCE,results=[],scenes=[];
 function show(w,p,id,running=false){
   replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(p);view.camera.scale=38;view.clampCamera();
   const now=540*20.62-(id*137)%1000;
   view.render({now,speed:running?1:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 }
 for(const [kind,mineral] of [[R.stone,'stone'],[R.iron,'iron'],[R.gold,'gold']]){
   const w=S.restore(natural);w.ironRevealed=true;
   const u=w.units.find(u=>u.alive&&!u.militia&&S.ageOf(w,u)>=18&&w.camps.some(c=>c.id===u.camp&&c.leader!==u.id));
   ck(u,'adult worker');const camp=w.camps.find(c=>c.id===u.camp);
   const tiles=w.map.tiles,p=w.map.deposits.filter(p=>w.map.resource[p]===kind&&w.map.stock[p]>=10&&S.isWalkable(w.map,p)&&!S.isWater(tiles[p])&&tiles[p]!==S.T.forest&&!w.camps.some(c=>c.buildings.some(b=>S.distance(b.p,p)<3))&&W.neighbors(p).every(q=>q>=0&&tiles[q]!==S.T.rock&&tiles[q]!==S.T.forest)&&!w.units.some(u=>S.distance(u.p,p)<2)).sort((a,b)=>S.distance(camp.p,a)-S.distance(camp.p,b))[0];
   ck(p!=null,'real natural deposit '+mineral);
   W.interrupt(w,u);u.p=u.previous=u.priorTile=p;u.insideBuilding=null;u.trip=null;u.embarked=null;u.hungry=0;u.hp=u.maxHp;u.cargo=0;u.cargoKind=0;
   ck(W.order(w,u,'gather',p,{kind,field:false}),'actual task order');
   const initial=w.map.stock[p];W.taskTick(w,u);ck(u.task?.type==='gather'&&u.task.progress>0&&u.p===p,'actual gather has progressed '+JSON.stringify(u.task));
   const raw=validate(w);scenes.push({raw,p,id:u.id,mineral});
   show(w,p,u.id,true);
   const pose=window.__qaPoses.get(u.id),spr=pose?.sprite;ck(spr&&spr.options.tool==='pick'&&spr.options.workPhase>=.47&&spr.options.workPhase<.81,'actual painted miner active');
   const rect=canvas.getBoundingClientRect(),cx=S.xOf(p)*8+4,cy=S.yOf(p)*8+4,dx=spr.px+4-cx,dy=spr.py+4-cy;
   const point=(x,y)=>({x:(x/8-view.camera.x)*38+rect.width/2,y:(y/8-view.camera.y)*38+rect.height/2});
   const geo=window.__qaOreGeometry(p,mineral);
   let covered=0,exposed=0,bodyHits=0,anchorSolid=false,orePoint=null,bodyPoint=null;
   for(let row=0;row<geo.height;row++)for(let col=0;col<geo.rows[row].length;col++){
    if(geo.rows[row][col]==='.')continue;
    const q=geo.flip?geo.width-1-col:col,x=geo.x+q*.5+.25,y=geo.y+row*.5+.25,c=point(x,y);
    if(view.pick(c.x,c.y)?.id===u.id)covered++;else if(view.pickResource(c.x,c.y)===p){exposed++;orePoint??=c;}
    if(spr.options.mineAnchor&&Math.abs(x-(spr.px+spr.options.mineAnchor.dx))<.001&&Math.abs(y-(spr.py+spr.options.mineAnchor.dy))<.001)anchorSolid=true;
   }
   for(let yy=1;yy<6;yy+=.5)for(let xx=1;xx<7;xx+=.5){
      const c=point(spr.px+xx,spr.py+yy);
      if(view.pick(c.x,c.y)?.id===u.id){bodyHits++;bodyPoint??=c;}
   }
   ck(exposed>0&&bodyHits>0,'both actual ore and person accessible');
   tool=null;attackPicker=null;selectedCard=null;mapClick(view.tileAt(orePoint.x,orePoint.y),orePoint);
   ck(selected?.kind==='resource'&&selected.id===p,'actual ore inspector click');mapClick(view.tileAt(bodyPoint.x,bodyPoint.y),bodyPoint);
   ck(selected?.kind==='unit'&&selected.id===u.id,'actual person click');
   let pause=null;show(w,p,u.id,false);const paused=window.__qaPoses.get(u.id).sprite;
   pause={animate:paused.options.animate,phase:paused.options.workPhase,dx:paused.px+4-cx};
   ck(!pause.animate&&pause.phase===.28,'paused mining no particles');
   ck(hash(validate(w))===hash(raw),'render unchanged');
   let steps=1;while(w.map.stock[p]===initial&&steps<30){W.taskTick(w,u);steps++;}
   ck(w.map.stock[p]<initial&&u.cargo>0&&u.cargoKind===kind&&u.task?.type==='haul','actual extraction and hauling '+JSON.stringify({kind,steps,stock:w.map.stock[p],task:u.task,cargo:u.cargo}));
   show(w,p,u.id,false);const hauling=window.__qaPoses.get(u.id).sprite;
   ck(hauling.options.cargo===kind&&hauling.options.mineAnchor==null&&!window.__qaPoses.get(u.id).workSide,'no retained mining offset on haul');
   results.push({p,id:u.id,mineral,initial,final:w.map.stock[p],cargo:u.cargo,steps,covered,exposed,bodyHits,dx,dy,facing:spr.options.facing,anchor:spr.options.mineAnchor??null,anchorSolid,pause,raw:hash(raw),after:hash(validate(w))});
 }
 function showScene(i,running=true){const s=scenes[i];show(S.restore(s.raw),s.p,s.id,running);}
 showScene(0);window.__showBattle=()=>showScene(0);window.__showOverview=()=>showScene(0,false);window.__showRange2=()=>showScene(1);window.__showRange3=()=>showScene(2);
 // Capture actual canvas directly at the real swing phase on each deposit.
 const shots=[];for(let i=0;i<3;i++){showScene(i);const shot=document.createElement('canvas');shot.width=256;shot.height=220;const c=shot.getContext('2d');c.drawImage(canvas,Math.max(0,(canvas.width-256)/2),Math.max(0,(canvas.height-220)/2),256,220,0,0,256,220);shots.push(shot.toDataURL('image/png'));}
 window.__mineShots=shots;window.__flagCanvas=shots[0];showScene(0);
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),results,version:13,finite:true,catalogue:hash(JSON.stringify(S.cardCatalog())),cards:S.cardCatalog().length});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const root=path.resolve(__dirname,'..');
for(const [mode,file] of [['before',process.argv[2]],['after',process.argv[3]]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="mining196-'+mode+'">');
 let marker='    visibleResidents={world,poses,indoors};';A.equal(h.split(marker).length,2);h=h.replace(marker,marker+'\n    window.__qaPoses=poses;window.__qaOreGeometry=oreGeometry;');
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}