const fs=require('fs'),vm=require('vm'),A=require('assert/strict'),path=require('path');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='repair-proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,R=root.ShanheWorldAbilities,P=root.__repairProof;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const check=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world);check(eq(natural,S.serialize(S.restore(natural))),'natural save');check(R.list().length===0,'production nonempty');
 const impl=!!W.repairSpecialty,spec={id:'world:proof-repair',kind:'building',name:'城防抢修',description:'独立原型验收',target:'structure',clock:'world-ticks',cooldown:8,implementation:'urgent-repair'};
 if(impl){for(const bad of [{...spec,cooldown:7},{...spec,target:'enemy'}]){let refused=false;try{R.register(bad,['test:repair'])}catch(e){refused=true}check(refused,'invalid registration');}}
 else delete spec.implementation;
 R.register(spec,['test:repair']);
 const px=52,py=39,at=S.index(px,py),town=world.camps.find(c=>c.formed);
 for(let y=py-6;y<=py+6;y++)for(let x=px-6;x<=px+6;x++){let p=S.index(x,y);world.map.tiles[p]=S.T.grass;world.map.road[p]=0;world.map.fire[p]=0;}
 world.laws.hunger=false;town.low=false;town.capture=0;town.store.food=200;town.store.wood=80;town.store.stone=50;
 const card=W.makeCard(world,2),base=[8,8,8,8,8,8];Object.assign(card,{key:'test:repair',tier:2,base,caps:base.map(n=>n+4),skills:[],temper:[],abilities:[]});
 world.cards.push(card);const u=S.deploy(world,card.id,at);check(u&&u.legend,'actual deployed legend');W.moveMember(world,u,town.id);u.hp=u.maxHp=160;u.hungry=0;u.job='builder';u.moving=false;
 const target={p:at,type:'watchtower',tier:1,hp:100},mild={p:S.index(px+2,py),type:'palisade',tier:1,hp:200};
 town.buildings.push(mild,target);town.project={type:'house',p:S.index(px-3,py),tier:1,progress:0,materials:true,worker:null};
 const normalKey='test:ordinary';const original=u.card.key;u.card.key=normalKey;
 let people=S.members(world,town);check(P.assignBuilding(world,u,town,people,{canBuild:true,buildCap:2,famine:false}),'normal assign');
 const ordinaryTask=u.task.type;check(ordinaryTask==='build','ordinary project priority '+ordinaryTask);W.interrupt(world,u);town.project.worker=null;
 u.card.key=original;check(P.assignBuilding(world,u,town,people,{canBuild:true,buildCap:2,famine:false}),'special assign');const priority={type:u.task.type,target:u.task.target,reason:u.task.reason};
 check(impl?priority.type==='repair'&&priority.target===at:priority.type==='build','wrong specialty priority');
 W.interrupt(world,u);town.project=null;
 const initial={hp:target.hp,wood:town.store.wood,stone:town.store.stone};
 function task(){
  const hp=target.hp,w=town.store.wood,s=town.store.stone;W.taskTick(world,u);
  return {hp:target.hp-hp,wood:w-town.store.wood,stone:s-town.store.stone,ready:u.brainCooldowns?.[spec.id]??0,emote:u.lifeEmote?.kind,task:u.task?.type};
 }
 function reset(key,opts={}){
  W.interrupt(world,u);u.card.key=key;u.p=opts.p??at;u.previous=u.p;u.hp=u.maxHp=160;u.hungry=opts.hungry??0;u.inCombat=!!opts.combat;u.militia=false;u.job='builder';u.insideBuilding=null;u.brainCooldowns={};u.lifeEmote=null;
  target.hp=opts.hp??100;town.store.wood=opts.wood??80;town.store.stone=opts.stone??50;town.capture=opts.capture??0;town.low=!!opts.low;
  check(W.order(world,u,'repair',at),'order repair');return task();
 }
 const ordinary=reset(normalKey),special=reset(original),cooldown=task();
 const ratio=(x,y)=>Math.abs(x/y-1.5)<1e-7;
 if(impl){check(ratio(special.hp,ordinary.hp)&&ratio(special.wood,ordinary.wood)&&ratio(special.stone,ordinary.stone)&&special.ready===world.tick+8&&special.emote==='repairBurst','wrong actual burst '+JSON.stringify({ordinary,special}));check(Math.abs(cooldown.hp-ordinary.hp)<1e-7&&cooldown.ready===special.ready,'cooldown wrong');}
 else check(special.hp===ordinary.hp&&special.ready===0,'baseline changed');
 const cases={scarce:reset(original,{wood:.5,stone:.25}),empty:reset(original,{wood:.1,stone:.1}),healthy:reset(original,{hp:200}),hungry:reset(original,{hungry:1}),crisis:reset(original,{capture:1}),low:reset(original,{low:true}),offsite:reset(original,{p:S.index(px-4,py)})};
 if(impl){for(const [name,r] of Object.entries(cases))check(r.ready===0&&r.emote!=='repairBurst','invalid burst '+name);check(cases.empty.hp===0&&cases.offsite.hp===0,'phantom repair');check(Math.abs(cases.scarce.hp-ordinary.hp)<1e-7,'no baseline fallback');}
 const exact=reset(original,{wood:.6,stone:.3});
 if(impl)check(exact.hp===7.5&&town.store.wood===0&&town.store.stone===0,'exact materials boundary');
 const final=reset(original),snapshot=S.serialize(world),restored=S.restore(snapshot);check(finite(JSON.parse(snapshot))&&eq(snapshot,S.serialize(restored)),'v13 restore');
 const restoredUnit=S.personAt(restored,u.id);if(impl){check(restoredUnit.brainCooldowns[spec.id]===final.ready,'cd not persisted');const before=restored.camps.find(c=>c.id===town.id).buildings.find(b=>b.p===at).hp;W.taskTick(restored,restoredUnit);const after=restored.camps.find(c=>c.id===town.id).buildings.find(b=>b.p===at).hp;check(Math.abs(after-before-ordinary.hp)<1e-7&&restoredUnit.brainCooldowns[spec.id]===final.ready,'restore burst repeated');}
 openInspector('unit',u.id);$('unit-inspector-nav').querySelector('[data-unit-section="battle"]').click();const chip=[...$('inspector-content').querySelectorAll('.insight-chip')].find(b=>b.innerText.includes('城防抢修'));check(chip,'not shown');chip.click();
 if(impl)check(chip.innerText.includes('冷却')&&$('inspector-content').querySelector('.insight-detail:not([hidden])').innerText.includes('木0.6'),'not accurate detail');
 view.resize();view.focus(at);view.camera.scale=18;view.clampCamera();$('toast').hidden=true;view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let n=0;for(let i=0;i<data.length;i+=400)if(data[i]+data[i+1]+data[i+2]>10)n++;check(n>100,'map blank');
 pre.textContent=JSON.stringify({ok:true,impl,natural:hash(natural),snapshotHash:hash(snapshot),ordinaryTask,priority,ordinary,special,cooldown,cases,exact,final,version:JSON.parse(snapshot).version,cards:S.cardCatalog().length,roundtrip:true,mapPixels:n,chip:chip.innerText});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},80))};
for(const [n,file] of [['before',path.join(process.env.SHANHE_BASE,'山河列传.html')],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="repair-proof-'+n+'">');
 let exp='  root.Shanhe = {';A.equal(h.split(exp).length,2);h=h.replace(exp,'  root.__repairProof={assignBuilding};\n'+exp);
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync(path.join('验收','repair-'+n+'.html'),h);
}
