const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const L=root.ShanheLiving,W=S.settlementSim,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=S.serialize(world);
 const dry=(map,p)=>p>=0&&p<S.WIDTH*S.HEIGHT&&S.isWalkable(map,p)&&!S.isWater(map.tiles[p])&&!map.fire[p];
 const c=world.camps.find(c=>c.formed);
 const same=(p,q)=>S.yOf(p)===S.yOf(q);
 const blocked=Array.from(world.map.tiles).findIndex((t,p)=>same(p,p+5)&&S.distance(p,c.p)<=20&&[p,p+4,p+5].every(x=>dry(world.map,x))&&[p+1,p+2,p+3].some(q=>world.map.tiles[q]===S.T.rock)&&W.routes(world.map,p,24,p+4,dry).steps[p+4]>=0);
 const clear=Array.from(world.map.tiles).findIndex((t,p)=>same(p,p+5)&&S.distance(p,c.p)<=15&&[p,p+1,p+2,p+3,p+4,p+5].every(x=>dry(world.map,x)));
 ck(blocked>=0&&clear>=0,'natural rock and clear strip '+blocked+' '+clear);
 const cases={};
 const shots=[];
 function play(label,p,guard=false,n=1,quarryP=p+4){
   replaceWorld(S.restore(natural),0,false);const camp=world.camps.find(c=>c.formed);
   let card=null;for(let i=0;i<80;i++){const x=W.makeCard(world,1);if(root.ShanheCombat.combatProfile(x).weapon==='bow'){card=x;break}}
   ck(card,'valid generated bow profile');const hunter=W.makeUnit(world,card,p,null,camp.id);hunter.huntReady=0;
   const target=world.animals.find(a=>a.kind===(guard?'wolf':'deer')&&a.hp>0);
   target.p=target.previous=quarryP;target.hp=target.maxHp;target.hitAt=null;target.threat=null;target.fedUntil=0;target.ready=world.tick+12;
   world.animals=[target];world.laws.animalSpawn=false;world.laws.peacefulMonsters=!guard;world.laws.hunger=!guard;world.wildlifeEffects=[];
   if(guard){
     const victim=world.units.find(u=>u.id===2);W.interrupt(world,victim);victim.p=victim.previous=p+5;victim.insideBuilding=null;victim.militia=false;victim.guard=null;victim.trip=null;victim.quarrel=null;victim.attackTarget=null;victim.embarked=null;
     hunter.militia=true;hunter.guard=true;
     for(const u of world.units)if(u!==hunter&&u!==victim&&S.distance(u.p,target.p)<=11){u.p=u.previous=camp.p;}
   }else ck(L.assignHunt(world,hunter,camp),'actual hunt assigned '+label);
   const terrain=Array.from(world.map.tiles.slice(p,p+6)),targetStart=quarryP,lineBefore=root.ShanheWorldConflict.clearWildlifeShot(world,p,quarryP),hpBefore=target.hp,trace=[];
   for(let i=0;i<n;i++){const before=hunter.p,preyBefore=target.p;world.tick++;world.thrownItems=world.thrownItems.filter(item=>world.tick-item.at<S.throwLife);for(const u of world.units){if(u.p!==u.previous){const dx=S.xOf(u.p)-S.xOf(u.previous);if(dx)u.facing=Math.sign(dx)}u.priorTile=u.previous;u.previous=u.p;u.moveVia=null;}L.livingTick(world,new Set());const events=(world.wildlifeEffects??[]).filter(e=>e.at===world.tick&&e.source===hunter.id).map(e=>({...e}));trace.push({tick:world.tick,from:before,to:hunter.p,preyBefore,preyAfter:target.p,hp:target.hp,events:events.map(e=>({...e,clear:root.ShanheWorldConflict.clearWildlifeShot(world,e.from,e.to),distance:S.distance(e.from,e.to)})),task:hunter.task?.type??null,path:hunter.task?.path?.slice()??[]});if(events.some(e=>e.type==="arrow"))break;}
   const raw=S.serialize(world);ck(finite([world.units,world.animals,world.camps,world.boats,world.relations,world.warState]),'finite core');try{const ra=canon(JSON.parse(raw)),rb=canon(JSON.parse(S.serialize(S.restore(raw)))); const diff=(a,b,k='')=>{if(a===b)return null;if(a&&b&&typeof a==='object'&&typeof b==='object')for(const x of new Set([...Object.keys(a),...Object.keys(b)])){const d=diff(a[x],b[x],k+'.'+x);if(d)return d;}else return [k,a,b];return null};const delta=diff(ra,rb);ck(!delta,'v13 '+label+' '+JSON.stringify(delta));}catch(e){throw Error(label+' v13 '+String(e)+' / hunter='+JSON.stringify({p:hunter.p,previous:hunter.previous,task:hunter.task})+' / animal='+JSON.stringify(target)+' / invalid='+JSON.stringify(world.units.filter(u=>!Number.isInteger(u.p)||!Number.isInteger(u.previous)||u.task?.path?.some(p=>p<0||!Number.isInteger(p))).map(u=>({id:u.id,p:u.p,previous:u.previous,task:u.task}))))}
   cases[label]={p,terrain,targetStart,lineBefore,guard,hunter:hunter.id,animal:target.id,hpBefore,hpAfter:target.hp,trace,state:hash(raw)};
   shots.push({label,p,raw,events:world.wildlifeEffects?.map(e=>({...e}))??[]});
 }
 play('hunterClear',clear);play('hunterBlocked',blocked,false,10);play('guardClear',clear,true);play('guardBlocked',blocked,true,10);play('hunterAlt',7402,false,8,8039);
 function show(i){const s=shots[i];replaceWorld(S.restore(s.raw),0,false);world.wildlifeEffects=s.events.map(e=>({...e}));view.setWorld(world);view.resize();view.focus(s.p+2);view.camera.scale=38;view.clampCamera();view.render({now:5000,speed:1,accumulator:390,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});}
 const cv=document.createElement('canvas');cv.width=canvas.width;cv.height=canvas.height*2;const context=cv.getContext('2d');show(1);context.drawImage(canvas,0,0);show(3);context.drawImage(canvas,0,canvas.height);window.__flagCanvas=cv.toDataURL('image/png');
 window.__showBattle=()=>show(1);window.__showBattle();
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),blocked,clear,cases,cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),version:13});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [["before","D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\187-野外狩猎岩石射界候选\\山河列传.html"],["after","D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\188-野外弓手实际走位射点候选\\山河列传.html"]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="wild188-'+mode+'">');
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}