const fs=require('fs'),vm=require('vm'),A=require('assert/strict'),path=require('path');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='rescue-proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,R=root.ShanheWorldAbilities,B=root.ShanheSandbox;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const check=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world);check(eq(natural,S.serialize(S.restore(natural))),'natural restore');check(R.list().length===0,'production nonempty');
 const impl=!!W.rescueSpecialty,spec={id:'world:proof-rescue',kind:'aura',name:'水井连扑',description:'合成技能测试',target:'area',clock:'world-ticks',cooldown:12,radius:2,implementation:'well-rescue'};
 if(impl){for(const bad of [{...spec,radius:3},{...spec,clock:'battle-seconds'}]){let refused=false;try{R.register(bad,['test:rescue'])}catch(e){refused=true}check(refused,'bad schema');}}
 else delete spec.implementation;
 R.register(spec,['test:rescue']);
 const px=52,py=39,at=S.index(px,py),primary=S.index(px,py-1),secondary=S.index(px,py+2),third=S.index(px+1,py),wellAt=S.index(px-2,py),rockAt=S.index(px,py+1);
 check(B.zoneAt(primary)!==B.zoneAt(secondary),'fixture zone boundary');
 let last=null;
 function setup(opts={}){
  replaceWorld(S.restore(natural),0,false);
  const camp=world.camps.find(c=>c.formed),other=world.camps.find(c=>c.formed&&c!==camp);
  for(let y=py-6;y<=py+6;y++)for(let x=px-6;x<=px+6;x++){let p=S.index(x,y);world.map.tiles[p]=S.T.grass;world.map.road[p]=0;world.map.fire[p]=0;}
  for(const p of [primary,secondary,third,wellAt,at]){const z=B.zoneAt(p);world.zoneCamps[z]=camp.id;world.zones[z]=camp.tribe;}
  if(opts.foreign){world.zoneCamps[B.zoneAt(secondary)]=other.id;world.zones[B.zoneAt(secondary)]=other.tribe;}
  if(!opts.noWell)camp.buildings.push({p:wellAt,type:'well',tier:1,ruin:!!opts.ruin});
  if(opts.core)camp.buildings.push({p:secondary,type:'forge',tier:1});
  if(opts.rock)world.map.tiles[rockAt]=S.T.rock;
  if(opts.burningWell)world.map.fire[wellAt]=1;
  const card=W.makeCard(world,2),base=[8,8,8,8,8,8];Object.assign(card,{key:opts.ordinary?'test:ordinary':'test:rescue',tier:2,base,caps:base.map(n=>n+4),skills:[],temper:[],abilities:[]});
  world.cards.push(card);const u=S.deploy(world,card.id,at);check(u&&u.legend,'legend deploy');W.moveMember(world,u,camp.id);u.hp=u.maxHp=160;u.hungry=0;u.job='builder';u.inCombat=!!opts.combat;
  if(opts.cooling)u.brainCooldowns[spec.id]=world.tick+6;
  world.map.fire[primary]=opts.noPrimary?0:1;world.map.fire[secondary]=opts.noSecond?0:1;if(opts.third)world.map.fire[third]=1;
  if(opts.outOfRange){world.map.fire[secondary]=0;world.map.fire[S.index(px,py+3)]=1;}
  check(W.order(world,u,'extinguish',at,{fire:primary}),'assign actual task');
  last={u,camp};return last;
 }
 function run(opts={}){
  const {u}=setup(opts);const before=world.map.fireRevision??0;W.taskTick(world,u);
  return {primary:world.map.fire[primary],second:world.map.fire[secondary],third:world.map.fire[third],far:world.map.fire[S.index(px,py+3)],changes:(world.map.fireRevision??0)-before,ready:u.brainCooldowns?.[spec.id]??0,splash:W.rescueSplash?.(world,u)?.target??null};
 }
 const normal=run({ordinary:true}),special=run(),bounded=run({third:true,core:true});
 check(normal.primary===0&&normal.second===1&&normal.changes===1,'wrong baseline '+JSON.stringify(normal));
 if(impl){check(special.primary===0&&special.second===0&&special.changes===2&&special.ready===world.tick+12&&special.splash===secondary,'actual secondary failed '+JSON.stringify(special));check(bounded.second===0&&bounded.third===1&&bounded.changes===2,'not bounded or core priority '+JSON.stringify(bounded));}
 else check(special.second===1&&special.changes===1,'old bonus');
 const cases={noWell:run({noWell:true}),ruin:run({ruin:true}),burningWell:run({burningWell:true}),rock:run({rock:true}),foreign:run({foreign:true}),cooling:run({cooling:true}),noSecond:run({noSecond:true}),noPrimary:run({noPrimary:true}),outOfRange:run({outOfRange:true}),combat:run({combat:true})};
 if(impl){for(const [name,r] of Object.entries(cases))check(r.changes<=1&&r.splash===null&&(name==='cooling'?r.ready===world.tick+6:r.ready===0),'invalid second '+name+' '+JSON.stringify(r));check(cases.foreign.second===1&&cases.rock.second===1&&cases.noWell.second===1&&cases.outOfRange.far===1,'false extinguish');}
 const final=run({third:true,core:true}),u=last.u,raw=S.serialize(world),restored=S.restore(raw);check(eq(raw,S.serialize(restored))&&finite(JSON.parse(raw)),'restore');
 const restoredUnit=S.personAt(restored,u.id);
 if(impl){check(restoredUnit.brainCooldowns[spec.id]===final.ready&&!W.rescueSplash(restored,restoredUnit),'restore cd/event');restored.map.fire[primary]=1;restored.map.fire[secondary]=1;check(W.order(restored,restoredUnit,'extinguish',at,{fire:primary}),'restore task');W.taskTick(restored,restoredUnit);check(restored.map.fire[primary]===0&&restored.map.fire[secondary]===1&&restoredUnit.brainCooldowns[spec.id]===final.ready,'restore cooldown triggered again')}
 openInspector('unit',u.id);$('unit-inspector-nav').querySelector('[data-unit-section="battle"]').click();const chip=[...$('inspector-content').querySelectorAll('.insight-chip')].find(b=>b.innerText.includes('水井连扑'));check(chip,'not shown');chip.click();
 if(impl)check(chip.innerText.includes('刚完成连扑')&&$('inspector-content').querySelector('.insight-detail:not([hidden])').innerText.includes('真实火焰'),'ui state');
 view.resize();view.focus(at);view.camera.scale=18;view.clampCamera();$('toast').hidden=true;view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let n=0;for(let i=0;i<data.length;i+=400)if(data[i]+data[i+1]+data[i+2]>10)n++;check(n>100,'map blank');
 pre.textContent=JSON.stringify({ok:true,impl,natural:hash(natural),snapshotHash:hash(raw),normal,special,bounded,cases,final,version:JSON.parse(raw).version,cards:S.cardCatalog().length,roundtrip:true,mapPixels:n,chip:chip.innerText});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},80))};
for(const [n,file] of [['before',path.join(process.env.SHANHE_BASE,'山河列传.html')],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="rescue-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync(path.join('验收','rescue-'+n+'.html'),h);
}
