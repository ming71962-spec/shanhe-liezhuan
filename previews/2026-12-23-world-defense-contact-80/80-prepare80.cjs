const fs=require('fs'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='building-proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,B=root.ShanheSandbox,K=root.ShanheKingdoms,C=root.ShanheWorldConflict;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const check=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=(o,seen=new Set())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);if(ArrayBuffer.isView(o))return [...o].every(Number.isFinite);return Object.values(o).every(v=>finite(v,seen));};
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world);check(eq(natural,S.serialize(S.restore(natural))),'natural restore');
 const [a,b]=world.camps.filter(c=>c.formed);check(a&&b&&a.tribe!==b.tribe,'two cities');
 const ax=S.xOf(a.p),ay=S.yOf(a.p),bx=S.xOf(b.p),by=S.yOf(b.p),near=S.index(ax+3,ay),work=S.index(ax,ay+2);
 function land(x,y){for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){if(x+dx<0||y+dy<0||x+dx>=S.WIDTH||y+dy>=S.HEIGHT)continue;const p=S.index(x+dx,y+dy);world.map.tiles[p]=S.T.grass;world.map.resource[p]=0;world.map.stock[p]=world.map.capacity[p]=0;world.map.treeStage[p]=0;world.map.fire[p]=0;}}
 for(let x=Math.min(ax,bx)-1;x<=Math.max(ax,bx)+3;x++)land(x,ay);
 for(let y=Math.min(ay,by);y<=Math.max(ay,by);y++)land(bx,y);
 world.map.revision++;
 check(B.landConnected(world,a.p,b.p),'connected');
 world.laws.armies=false;world.laws.hunger=false;world.laws.diplomacy=false;
 check(B.forceWar(world,a.id,b.id)===null,'war');
 const king=S.leaderOf(world,a),foe=S.personAt(world,b.army.soldiers[0]);
 check(king?.alive&&foe?.alive&&foe.militia,'king and enemy');
 for(const u of S.members(world,b))if(u!==foe){W.interrupt(world,u);u.p=u.previous=b.p;}
 for(const u of S.members(world,a))if(u!==king){W.interrupt(world,u);u.p=u.previous=a.p;}
 W.interrupt(world,king);king.p=king.previous=a.p;king.hp=king.maxHp;king.hungry=0;king.guard=null;king.trip=null;king.expeditionBoat=null;king.militia=false;
 W.interrupt(world,foe);foe.p=foe.previous=near;foe.hp=foe.maxHp*.25;foe.hungry=0;foe.guard=null;foe.trip=null;foe.expeditionBoat=null;
 world.map.resource[work]=S.RESOURCE.wood;world.map.stock[work]=world.map.capacity[work]=20;
 check(W.order(world,king,'gather',work,{kind:S.RESOURCE.wood}),'king gather');
 check(W.orderRetreat(world,foe,b),'actual enemy withdrawal');
 check(foe.task?.type==='withdraw','withdraw actual task');
 const raw=S.serialize(world);check(eq(raw,S.serialize(S.restore(raw))),'fixture restore');
 const read=w=>{const k=S.personAt(w,king.id),f=S.personAt(w,foe.id),city=S.reportCamp(w,a.id);const v=C.visual(w);return {siege:C.underSiege(w,a.id),attackers:C.siegeAttackers(w,city),kingTask:k.task?.type??null,kingActor:v.units.some(u=>u.person?.id===k.id),foeTask:f.task?.type??null,foeHp:f.hp,foeActor:v.units.some(u=>u.person?.id===f.id),capture:city.capture};};
 function simulate(mode){
   const w=S.restore(raw),k=S.personAt(w,king.id),f=S.personAt(w,foe.id),c=S.reportCamp(w,a.id);
   if(mode==='active'){W.interrupt(w,f);f.hp=f.maxHp;f.p=f.previous=near;}
   if(mode==='flee'){W.interrupt(w,f);f.hp=f.maxHp;check(W.order(w,f,'flee',b.p),'flee');}
   if(mode==='capture')c.capture=12,c.captureBy=b.tribe;
   if(mode==='far'){W.interrupt(w,f);f.hp=f.maxHp;f.p=f.previous=S.index(ax+25,ay);}
   if(mode==='fire'){W.interrupt(w,f);f.hp=f.maxHp;f.p=f.previous=near;w.map.fire[work]=10;check(W.order(w,f,'extinguish',S.index(ax+1,ay+2),{fire:work}),'extinguish');}

   w.tick++;C.tick(w);
   const result=read(w),contacts=[];
   const record=()=>{const vs=C.visual(w).units;const x=vs.find(u=>u.person?.id===k.id),y=vs.find(u=>u.person?.id===f.id);contacts.push({kingHp:k.hp,foeHp:f.hp,kingContact:x?.contact?.person?.id??null,foeContact:y?.contact?.person?.id??null,kingInCombat:k.inCombat,foeInCombat:f.inCombat});};
   record();if(mode==='active')for(let i=0;i<10;i++){w.tick++;C.tick(w);record();if(f.hp<f.maxHp||k.hp<k.maxHp)break;}
   const s=S.serialize(w);check(eq(s,S.serialize(S.restore(s))),'tick restore '+mode);
   check(finite(JSON.parse(s)),'nonfinite '+mode);
   return {result,w,contacts,fingerprint:hash(s)};
 }
 const w=simulate('withdraw'),active=simulate('active'),flee=simulate('flee'),capture=simulate('capture'),far=simulate('far'),fire=simulate('fire');
 check(active.result.siege&&active.result.kingActor&&active.result.kingTask!=='gather','real healthy intruder should mobilize king');
 check(!far.result.foeActor && !fire.result.foeActor,'excluded remote/protected firefighting');
 check(capture.result.kingActor&&capture.result.kingTask!=='gather','capture progress must mobilize king');
 replaceWorld(w.w,0,false);view.setWorld(world);view.resize();view.focus(a.p);view.camera.scale=15;view.clampCamera();openInspector('unit',king.id);view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 window.__buildingField=()=>{replaceWorld(active.w,0,false);view.setWorld(world);view.resize();view.focus(a.p);view.camera.scale=15;view.clampCamera();openInspector('unit',king.id);view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),version:JSON.parse(raw).version,cards:S.cardCatalog().length,withdraw:w.result,active:active.result,flee:flee.result,capture:capture.result,activeHash:active.fingerprint,contacts:active.contacts,far:far.result,fire:fire.result,finite:true,roundtrip:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [n,file] of [['before','../79-combat-review/山河列传.html'],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="combat-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync('building-'+n+'.html',h);
}
