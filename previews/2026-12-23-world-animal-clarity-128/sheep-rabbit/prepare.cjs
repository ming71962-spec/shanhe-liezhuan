const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const L=root.ShanheLiving,W=S.settlementSim;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const validate=(w,m)=>{w.thrownItems=w.thrownItems.filter(item=>w.tick-item.at<S.throwLife);const raw=S.serialize(w),rest=S.serialize(S.restore(raw));ck(eq(raw,rest),'v13 '+m);ck(finite(JSON.parse(raw)),'finite '+m);return raw};
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=validate(world,'natural');window.__naturalRaw=natural;
 const kinds=['deer','wolf','sheep','rabbit'],counts=Object.fromEntries(kinds.map(k=>[k,world.animals.filter(a=>a.kind===k&&a.hp>0).length]));
 const selectedAnimals=kinds.map(k=>world.animals.find(a=>a.kind===k&&a.hp>0));ck(selectedAnimals.every(Boolean),'natural four species '+JSON.stringify(counts));
 const [a,b]=world.camps.filter(c=>c.formed);ck(a&&b,'two towns');
 for(let yy=32;yy<=65;yy++)for(let xx=30;xx<=75;xx++){const p=S.index(xx,yy);world.map.tiles[p]=S.T.grass;world.map.road[p]=world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.fire[p]=0;}
 world.map.revision++;world.laws.hunger=false;world.laws.armies=false;world.laws.diplomacy=false;world.laws.peacefulMonsters=false;world.warState=null;world.recruits=[];world.raids=[];world.relations={};world.plots={};world.fruits=[];world.zoneCamps.fill(0);world.wildlifeEffects=[];if(world.tree)world.tree.open=false;
 a.p=S.index(32,61);b.p=S.index(74,64);a.project=b.project=null;a.buildings=[{p:a.p,type:'bonfire',tier:1,ruin:false}];b.buildings=[{p:b.p,type:'bonfire',tier:1,ruin:false}];
 for(const person of world.units){W.interrupt(world,person);person.p=person.previous=person.camp===a.id?a.p:b.p;person.guard=null;person.trip=null;person.embarked=null;person.expeditionBoat=null;person.quarrel=null;person.attackTarget=null;person.inCombat=false;person.marching=false;person.militia=false;person.insideBuilding=null;}
 world.animals=selectedAnimals;
 for(let i=0;i<selectedAnimals.length;i++){
   const x=selectedAnimals[i];x.p=x.previous=S.index(42+6*i,48);x.state='roam';x.facing=1;x.threat=null;x.hp=x.maxHp;
 }
 root.ShanheSandbox.updateZones(world);const raw=validate(S.restore(S.serialize(world)),'four actual animals controlled poses'),catalogue=hash(JSON.stringify(S.cardCatalog())),fixture=S.restore(raw);
 function show(w,scale=32,now=1050,speed=0){
   replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(S.index(51,48));view.camera.scale=scale;view.clampCamera();
   view.render({now,speed,accumulator:0,selected,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 }
 function samples(){
   const rect=canvas.getBoundingClientRect(),cam=view.camera,out=[];
   for(const a of world.animals){
     const cx=rect.width/2+(S.xOf(a.p)+.5-cam.x)*cam.scale,cy=rect.height/2+(S.yOf(a.p)+.5-cam.y)*cam.scale,scale=cam.scale/8;
     let hits=[];
     for(let yy=-14;yy<=8;yy++)for(let xx=-14;xx<=14;xx++){
       const x=cx+xx*.5*scale,y=cy+yy*.5*scale;
       if(view.pickAnimal(x,y)?.id===a.id)hits.push([xx,yy]);
     }
     const shadow=view.pickAnimal(cx,cy+4*scale);
     ck(hits.length>10&&shadow?.id!==a.id,'actual silhouette and shadow exclusion '+a.kind);
     const tip=hits.sort((a,b)=>a[1]-b[1]||Math.abs(a[0])-Math.abs(b[0]))[0];
     out.push({kind:a.kind,id:a.id,p:a.p,hp:a.hp,maxHp:a.maxHp,hits:hits.length,top:tip[1]*.5,tip,point:{x:cx+tip[0]*.5*scale+rect.left,y:cy+tip[1]*.5*scale+rect.top}});
   }
   return out;
 }
 show(fixture,22);const picks=samples(); // real actual paint mask near zoom
 const injured=S.restore(raw);injured.animals[0].hp=Math.floor(injured.animals[0].maxHp*.6);validate(injured,'injured animal');
 const moving=S.restore(raw),prey=moving.animals.find(a=>a.kind==='deer'),wolf=moving.animals.find(a=>a.kind==='wolf');
 prey.p=prey.previous=S.index(45,48);wolf.p=wolf.previous=S.index(48,48);wolf.fedUntil=0;
 const traces=[];
 for(let i=0;i<4;i++){moving.tick++;L.livingTick(moving,new Set());traces.push(moving.animals.map(a=>({kind:a.kind,p:a.p,previous:a.previous,state:a.state,hp:a.hp})))}
 ck(traces.some(t=>t.some(a=>a.kind==='deer'&&a.state==='flee'&&a.p!==a.previous)),'actual prey flea move '+JSON.stringify(traces));
 ck(traces.some(t=>t.some(a=>a.kind==='wolf'&&['hunt','roam','raid'].includes(a.state))),'actual wolf active state');
 validate(moving,'natural actual animal movements');
 const nearState=validate(fixture,'render did not mutate');ck(JSON.stringify(JSON.parse(raw).animals)===JSON.stringify(JSON.parse(nearState).animals)&&JSON.parse(raw).tick===JSON.parse(nearState).tick,'actual animal state unchanged by drawing');
 window.__showBattle=()=>show(fixture,22);window.__showInspector=()=>show(fixture,38);
 window.__showClose=()=>show(fixture,38);window.__showInjured=()=>show(injured,38);window.__showMoving=()=>show(moving,34,1640,1);window.__showMoving2=()=>show(moving,34,1840,1);
 show(fixture,22,1100,0);const stationary=samples();show(fixture,22,1750,0);const paused=samples();
 const pauseEqual=JSON.stringify(stationary.map(({point,...x})=>x))===JSON.stringify(paused.map(({point,...x})=>x));
 window.__animalDraws=[];
 show(moving,34,1640,1);const frameA=window.__animalDraws.splice(0);
 show(moving,34,1840,1);const frameB=window.__animalDraws.splice(0);
 show(fixture,22,1900,0);const freeze=window.__animalDraws.splice(0);
 ck(frameA.some(x=>x.moving)&&frameB.some(x=>x.moving)&&frameB.some(x=>x.moving&&frameA.some(y=>y.id===x.id&&y.gait!==x.gait)),'actual moving species and different gait frames');
 ck(freeze.every(x=>!x.moving),'paused cannot show fake walking');
 const frames={movingA:frameA,movingB:frameB,pause:freeze};
 window.__animalPoint=kind=>samples().find(x=>x.kind===kind)?.point;window.__selected=()=>selected;
 show(fixture,22);
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,catalogue,counts,picks,traces,pauseEqual,frames,version:13,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'127-鹿狼像素轮廓候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="animal-clarity-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook);
 if(process.argv.includes('--replay')){const natural=fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8');const start="replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');}
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 h=h.replace('  function drawAnimal(ctx,a,x,y,now,facing,gait,moving,flash,down,pose){','  function drawAnimal(ctx,a,x,y,now,facing,gait,moving,flash,down,pose){if(window.__animalDraws)window.__animalDraws.push({id:a.id,kind:a.kind,moving,gait,state:a.state});');
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}


