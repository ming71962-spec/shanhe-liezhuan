const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,C=root.ShanheWorldConflict,K=root.ShanheKingdoms,ck=(x,m)=>{if(!x)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 const valid=w=>{ck(finite([w.units,w.camps,w.boats,w.relations,w.warState,w.map.stock,w.map.capacity]),'non-finite gameplay state');w.thrownItems=w.thrownItems.filter(e=>w.tick-e.at<S.throwLife);const r=S.serialize(w);ck(JSON.stringify(canon(JSON.parse(S.serialize(S.restore(r)))))===JSON.stringify(canon(JSON.parse(r))),'v13');return hash(r)};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
 replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=valid(world),[a,b]=world.camps.filter(c=>c.formed);ck(a&&b,'two camps');
 for(let y=35;y<=65;y++)for(let x=20;x<=80;x++){const p=S.index(x,y);world.map.tiles[p]=S.T.grass;world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.road[p]=world.map.fire[p]=0;world.map.treeStage[p]=0;}
 world.map.revision++;world.laws.hunger=false;world.laws.armies=true;world.laws.diplomacy=true;world.laws.angryVillagers=false;world.warState=null;world.recruits=[];world.raids=[];world.fruits=[];world.relations={};world.plots={};world.zoneCamps.fill(0);
 a.p=S.index(25,50);b.p=S.index(75,50);for(const c of [a,b]){c.storeAt=c.p;c.buildings=[{type:'bonfire',p:c.p,tier:1,ruin:false}];c.project=null;}
 for(const p of world.units){W.interrupt(world,p);p.p=p.previous=p.camp===a.id?a.p:b.p;p.insideBuilding=null;p.trip=null;p.guard=null;p.embarked=null;p.expeditionBoat=null;p.quarrel=null;p.marching=false;p.attackTarget=null;p.inCombat=false;p.militia=false;p.hungry=0;}
 const sides=[a,b].map((c,j)=>{const people=S.members(world,c).filter(u=>u.id!==c.leader&&S.ageOf(world,u)>=18).slice(0,4);ck(people.length===4,'4 adults');
  for(let i=0;i<people.length;i++){const u=people[i];u.militia=true;u.card={...u.card,skills:[],temper:[],abilities:[],tactic:undefined};u.legend=null;u.level=1;u.attrs=j?[12,10,8,8,5,5]:[8,10,7,8,6,9];u.hp=u.maxHp=300;u.mood=20;}
  c.army={soldiers:people.map(u=>u.id),captain:people[0].id,max:4,stage:'march',target:j?a.id:b.id,tactic:'standard',departed:S.dayOf(world)};
  return people;
 });
 const [captain,wounded,healthy,other]=sides[0],enemies=sides[1];
 captain.p=captain.previous=S.index(49,50);captain.hp=300;captain.maxHp=300;
 wounded.p=wounded.previous=S.index(49,49);wounded.hp=10;W.orderRetreat(world,wounded,a);
 healthy.p=healthy.previous=S.index(22,40);healthy.attrs=[9,10,7,16,6,24];healthy.card={...healthy.card,temper:['沉着','忠诚']};
 other.p=other.previous=S.index(48,50);other.attrs=[12,10,7,5,6,4];other.hp=10;W.orderRetreat(world,other,a);
 if(window.__none){healthy.hp=10;other.hp=10;W.orderRetreat(world,healthy,a);W.orderRetreat(world,other,a);}
 for(let i=0;i<enemies.length;i++){enemies[i].p=enemies[i].previous=S.index(i===0?50:52,50+i*2);}
 world.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:S.dayOf(world),lastProgress:S.dayOf(world),target:b.p,tension:100};
 if(window.__stand){
 world.tribes[a.tribe].seat=a.id;a.capture=12;a.captureBy=b.tribe;a.army.stage='defend';
 for(let i=0;i<sides[0].length;i++){const u=sides[0][i];u.p=u.previous=S.index(25,48+i*2);W.interrupt(world,u);u.hp=u.maxHp=300;u.card={...u.card,temper:[]};}
 for(let i=0;i<enemies.length;i++){enemies[i].p=enemies[i].previous=S.index(27,48+i*2);}
 captain.card={...captain.card,temper:['忠诚','坚忍','勇敢']};captain.attrs=[12,8,10,10,5,10];captain.mood=15;captain.hp=60;
 world.tick++;C.tick(world);
 const field=C.combatReadout(world,captain),state={captain:a.army.captain,hp:captain.hp,alive:captain.alive,command:a.army.battleCommand,task:captain.task?.type,resolve:field.resolve,retreat:field.retreat,history:world.history.filter(e=>e.type==='接旗'),final:valid(world)};
 ck(state.alive&&state.captain===captain.id&&state.command==='lastStand'&&!state.retreat&&state.resolve==='lastStand'&&!state.history.length,'actual low HP last stand commander retains flag '+JSON.stringify(state));
 window.__showBattle=()=>{view.setWorld(world);view.resize();view.focus(captain.p);view.camera.scale=32;view.clampCamera();};
 window.__showBattle();pre.textContent=JSON.stringify({ok:true,stand:state,cardCount:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog()))});return;
 }
 const initial=valid(world),logs=[];const ao=K.armyOrders;K.armyOrders=function(w,m,bc,ws){const cap=S.personAt(w,a.army.captain);const row={t:w.tick,stage:a.army.stage,captain:a.army.captain,task:cap?.task?.type,retreat:w.warState?.actors?.['p:'+cap?.id]?.retreat,fleet:w.boats.filter(b=>b.camp===a.id&&b.mode==='army').map(b=>b.stage),hostiles:[...(ws.get(a.tribe)??[])],members:sides[0].map(u=>({id:u.id,p:u.p,hp:u.hp,task:u.task?.type,model:w.warState?.actors?.['p:'+u.id]&&{x:w.warState.actors['p:'+u.id].x,y:w.warState.actors['p:'+u.id].y,wasEngaged:w.warState.actors['p:'+u.id].wasEngaged}}))};const r=ao.call(this,w,m,bc,ws);row.after=a.army.captain;row.command=a.army.battleCommand;row.missions=sides[0].map(u=>{const x=m.get(u.id);return {id:u.id,p:u.p,task:u.task?.type,mission:x&&{goal:x.goal,assault:!!x.assault,anchor:x.anchor??null,battleCommand:x.battleCommand??null}}});logs.push(row);return r;};
 function tick(){world.tick++;for(const u of world.units){u.inCombat=false;u.marching=false;}C.tick(world);}
 for(let i=0;i<5;i++)tick();
 ck(captain.alive&&a.army.captain===captain.id&&S.distance(captain.p,healthy.p)>12,'real active field army and commander');
 const naturalCombat=valid(world),beforeInjury={captain:a.army.captain,captainHp:captain.hp,healthyHp:healthy.hp,command:a.army.battleCommand};
 // Controlled wound only. The *actual* next combat pulse determines withdrawal.
 captain.hp=90;ck(!['withdraw','flee'].includes(captain.task?.type)&&!world.warState?.actors?.['p:'+captain.id]?.retreat,'low HP alone not yet withdrawal');
 tick();
 const retreated=Boolean(captain.task?.type==='withdraw'||world.warState?.actors?.['p:'+captain.id]?.retreat),atWithdrawal={captain:a.army.captain,hp:captain.hp,task:captain.task?.type,retreat:retreated,command:a.army.battleCommand};
 ck(captain.alive&&retreated&&a.army.captain===captain.id,'actual retreat begins, no transfer just because HP is low '+JSON.stringify(atWithdrawal));
 const beforeHandover=valid(world);
 view.setWorld(world);view.resize();view.focus(S.index(49,50));view.camera.scale=24;view.clampCamera();
 const flag=(now,speed)=>{window.__flagTrace=[];view.render({now,speed,accumulator:1000,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});return window.__flagTrace;};
 flag(1000,1);tick();
 const next={captain:a.army.captain,stage:a.army.stage,tactic:a.army.tactic,command:a.army.battleCommand??null,oldTask:captain.task?.type,oldHp:captain.hp,healthyHp:healthy.hp,history:world.history.filter(e=>['接旗','军旗失落'].includes(e.type)).slice(0,4),final:valid(world),orders:logs.at(-1)};
 const remote=next.orders.missions.find(x=>x.id===healthy.id);
 ck(captain.alive&&next.oldTask==='withdraw'&&S.distance(captain.p,healthy.p)>12,'actual withdraw and remote survivor');
 if(true){
   ck(next.captain==null&&next.stage==='muster'&&next.command==null,'no unavailable commander and no fake command');
   ck(next.history.some(e=>e.type==='军旗失落'&&e.message.includes('伤退')),'real temporary flag loss after wounded withdrawal');
   ck(remote.mission&&!remote.mission.assault&&remote.mission.anchor==null&&S.distance(remote.mission.goal,a.p)<=6,'actual reachable home regroup mission');
 }else{
   ck(next.captain===captain.id&&remote.mission?.assault&&remote.mission.anchor===captain.id,'old attack order still anchored to withdrawing captain');
 }
 // One subsequent actual combat pulse must retain the loss and home mission, without duplicates.
 tick();const follow={captain:a.army.captain,stage:a.army.stage,command:a.army.battleCommand??null,orders:logs.at(-1),history:world.history.filter(e=>e.type==='军旗失落'),final:valid(world)};
 if(true)ck(follow.captain==null&&follow.stage==='muster'&&follow.history.length===1&&follow.orders.missions.some(m=>m.id===healthy.id&&m.mission&&!m.mission.assault),'no repeated flag loss or assault on next pulse');
  const initialFlag=flag(1200,1),activeFlag=flag(1500,1),pausedFlag=flag(5100,0);window.__flagCanvas=canvas.toDataURL('image/png');
 const later=flag(5200,1),expiredFlag=flag(6500,1),finishedFlag=flag(7000,1);
 const state=valid(world);
 view.setWorld(world);view.resize();view.focus(healthy.p);view.camera.scale=24;view.clampCamera();
 const closeFlag=flag(7100,1),closePaused=flag(7800,0);window.__flagCanvas=canvas.toDataURL('image/png');
 const marker=closeFlag.filter(b=>b.kind==='uncommanded');
 if(window.__fixed){
  ck(marker.length===1&&marker[0].text==='失旗'&&marker[0].person===healthy.id&&marker[0].camp===a.id,'actual one visible fallback marker '+JSON.stringify(closeFlag));
  ck(closePaused.some(b=>b.kind==='uncommanded'&&b.person===healthy.id),'paused state still true');
 }else ck(marker.length===0,'old map omits actual returning regiment');
 view.focus(S.index(65,50));view.camera.scale=24;view.clampCamera();
 const farFlag=flag(7900,0);
 ck(!farFlag.some(b=>b.kind==='uncommanded'),'no label at old battle location for invisible returning team');
 view.focus(healthy.p);view.camera.scale=24;view.clampCamera();
 const returnFlag=flag(8000,0);
 if(window.__fixed)ck(returnFlag.some(b=>b.kind==='uncommanded'),'marker follows real unit when recentered');
 openInspector('camp',a.id);
 const section=document.querySelector('[data-army-field]'),leader=document.querySelector('[data-army-leader-loss]');
 const read=C.regimentReadout(world,a);
 const ui={section:section?.innerText??null,leader:leader?.innerText??null,command:section?.querySelector('[data-army-command]')?.innerText??null,read,button:section?.querySelector('[data-army-return-person]')?.textContent??null};
 if(true){
   ck(section&&leader?.innerText.includes('暂无主将')&&section.innerText.includes('失旗归营')&&ui.command==null&&read.uncommanded&&read.returningUncommanded>=1,'true no-leader panel and actual route '+JSON.stringify(ui));
   const btn=section.querySelector('[data-army-return-person]');ck(btn&&Number(btn.dataset.person)===healthy.id,'real returning person link');btn.click();ck(selected?.kind==='unit'&&selected.id===healthy.id,'actual inspector link');ui.clicked=selected.id;
   openInspector('camp',a.id);
 }else ck(!section&&!leader,'old city panel hides regiment entirely without captain');
 
 view.setWorld(world);view.resize();view.focus(S.index(49,50));view.camera.scale=24;view.clampCamera();const restoredFlag=flag(7200,0);ck(!restoredFlag.some(b=>b.handover),'no restored old event replay');
 view.setWorld(world);view.resize();view.focus(S.index(48,50));view.camera.scale=32;view.clampCamera();
 window.__showBattle=()=>{closeInspector();view.resize();view.focus(healthy.p);view.camera.scale=24;view.clampCamera();};
 closeInspector();view.focus(healthy.p);view.camera.scale=24;view.clampCamera();
 pre.textContent=JSON.stringify({ok:true,natural,initial,naturalCombat,beforeInjury,atWithdrawal,beforeHandover,next,follow,state,ui,marker:{closeFlag,closePaused,farFlag,returnFlag},flags:{initialFlag,activeFlag,pausedFlag,later,expiredFlag,finishedFlag,restoredFlag},ids:{captain:captain.id,wounded:wounded.id,healthy:healthy.id,other:other.id},catalogue:hash(JSON.stringify(S.cardCatalog())),cards:S.cardCatalog().length});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [["before", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\161-失旗军团面板候选\\山河列传.html"], ["after", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\162-失旗归营视觉候选\\山河列传.html"]]){
let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const all=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(all.length,20);all.forEach(m=>new vm.Script(m[1]));
h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="captain-audit-'+mode+'">').replace('  root.ShanheWorldConflict = {','  root.__WorldBattle=WorldBattle;\n  root.ShanheWorldConflict = {');
const marker="      leader(box,x,y-5,retreat?'#c9e5ece0':'#d7c9a36e');";A.equal(h.split(marker).length,2);h=h.replace(marker,"      if(window.__flagTrace&&['army','uncommanded'].includes(banner.kind))window.__flagTrace.push({text:banner.text,kind:banner.kind,person:banner.personId,camp:banner.campId,handover:!!banner.handover,engaged:banner.engaged,x:box.x,y:box.y});\n"+marker);
h=h.replace('  function flashNews(){',()=> 'window.__fixed='+(mode!=='before')+';window.__none=false;window.__stand='+(mode==='after-stand')+';('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}
