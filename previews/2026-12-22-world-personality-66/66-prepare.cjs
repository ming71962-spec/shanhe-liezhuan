const fs=require('fs'),vm=require('vm'),path=require('path'),A=require('assert/strict');
const hook=function(){
 addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='optimism-proof';pre.hidden=true;document.body.append(pre);
 try{
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());const W=S.settlementSim,P=window.__optimismProof;
 const hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const canonical=o=>Array.isArray(o)?o.map(canonical):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canonical(o[k])])):o;
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world),restored=S.serialize(S.restore(natural));check(finite(JSON.parse(natural))&&JSON.stringify(canonical(JSON.parse(natural)))===JSON.stringify(canonical(JSON.parse(restored))),'natural restore');
 const newImpl=Boolean(P.optimisticLeisure),results={};
 let finalUnit;
 function setup(trait,mood,caseName){
  replaceWorld(S.restore(natural),0,false);
  const camp=world.camps.find(c=>c.formed);
  const people=S.members(world,camp).filter(u=>u.alive&&S.ageOf(world,u)>=18&&u.id!==camp.leader);
  const [u,friend]=people;check(u&&friend,'need residents');
  finalUnit=u;
  const cx=S.xOf(camp.p),cy=S.yOf(camp.p);
  for(let y=cy-5;y<=cy+5;y++)for(let x=cx-5;x<=cx+5;x++){
    const p=S.index(x,y);world.map.tiles[p]=S.T.grass;world.map.road[p]=0;world.map.fire[p]=0;
  }
  for(const [v,dx,dy] of [[u,-1,0],[friend,1,2]]){
    v.p=S.index(cx+dx,cy+dy);v.previous=v.p;v.priorTile=v.p;v.insideBuilding=null;v.home=null;v.inCombat=false;v.marching=false;v.militia=false;v.guard=null;v.trip=null;v.embarked=null;v.expeditionBoat=null;v.attackTarget=null;v.quarrel=null;v.hungry=0;v.cargo=0;v.hp=v.maxHp;v.mood=mood;v.brainCooldowns={};v.thoughtUntil=0;v.lifeEmote=null;v.moveBudget=0;
    W.setTask(world,v,{type:'rest',target:v.p,path:[],cursor:0,progress:0,pauseTicks:100});
  }
  W.setTask(world,u,null);
  u.card={...u.card,temper:[...u.card.temper.filter(t=>t!=='乐观'&&t!=='重亲情'),...(trait?['乐观']:[])]};
  u.bestFriend=friend.id;friend.bestFriend=u.id;
  camp.low=false;camp.store.food=200;camp.project=null;camp.stableDays=20;world.laws.armies=false;
  if(caseName==='famine'){camp.low=true;camp.store.food=0}
  if(caseName==='siege')camp.capture=.5;
  if(caseName==='injured')u.hp=u.maxHp*.5;
  if(caseName==='hungry')u.hungry=2;
  if(caseName==='grief'){u.thought='失去了伴侣';u.thoughtUntil=world.tick+S.DAY;u.lifeEmote={kind:'sad',at:world.tick};}
  return {u,friend,camp};
 }
 function choose(name,trait,mood,roll,forced=false,kind=''){
   const f=setup(trait,mood,kind);
   window.__choiceRoll=roll;window.__forceSocial=forced;window.__songRoll=.1;window.__trace=[];
   try{P.assignNext(world,f.u)}finally{window.__choiceRoll=null;window.__forceSocial=false;window.__songRoll=null}
   results[name]={pool:window.__trace.find(t=>t.some(x=>x.n==='socializeAction'))??[],type:f.u.task?.type,partner:f.u.task?.partner??null,thought:f.u.thought,emote:f.u.lifeEmote?.kind??null,mood:f.u.mood,cooldown:(f.u.brainCooldowns.socialize??0)-world.tick};
   return f;
 }
 choose('ordinaryWeights',false,-10,.5);
 choose('optimisticWeights',true,-10,.5);
 const a=results.ordinaryWeights.pool,b=results.optimisticWeights.pool,idx=a.findIndex(x=>x.n==='socializeAction'),idx2=b.findIndex(x=>x.n==='socializeAction');
 check(idx>=0&&idx2>=0,'missing lower option');
 const sum=xs=>xs.reduce((n,x)=>n+x.w,0),lower=xs=>sum(xs.slice(0,xs.findIndex(x=>x.n==='socializeAction')))/sum(xs);
 const roll=0.4689342403628118;
 if(newImpl)check(b[idx2].w===a[idx].w+2&&idx===idx2&&lower(b)<lower(a),'weight mismatch');
 choose('ordinarySameRoll',false,-10,roll);
 choose('optimisticSameRoll',true,-10,roll);
 if(!newImpl)check(results.ordinarySameRoll.type===results.optimisticSameRoll.type,'old trait unexpectedly changed choice');
 if(newImpl)check(results.ordinarySameRoll.type!=='socialize'&&results.optimisticSameRoll.type==='socialize'&&results.optimisticSameRoll.cooldown===16,'same roll did not change choice '+JSON.stringify(results));
 // Force only an existing eligible leisure choice and its existing visible
 // song probability window, not a new task or any extra reward.
 for(const kind of ['famine','siege','injured','hungry','grief']){
  choose(kind+'Mild',true,-10,roll,false,kind);
  const weighted=results[kind+'Mild'].pool.find(x=>x.n==='socializeAction');
  if(newImpl&&weighted)check(weighted.w===a[idx].w,'weight leaked into '+kind);
  choose(kind,true,25,.5,true,kind);
  if(kind==='hungry')check(results[kind].type==='eat','urgent meal interrupted');
  if(newImpl)check(results[kind].emote!=='song','optimistic bonus under '+kind);
 }
 choose('deepGrief',true,-50,.5,true,'grief');check(results.deepGrief.emote==='sad'&&results.deepGrief.thought==='失去了伴侣','grief overwritten');
 choose('ordinarySong',false,25,.5,true);check(results.ordinarySong.emote!=='song','old low mood song');
 const final=choose('optimisticSong',true,25,.5,true);
 if(newImpl)check(results.optimisticSong.type==='socialize'&&results.optimisticSong.emote==='song'&&results.optimisticSong.thought==='哼起了小曲'&&results.optimisticSong.mood===25,'missing true leisure song');
 const active=final.u;
 S.advance(world,1);
 const snap=S.serialize(world),restore=S.serialize(S.restore(snap));
 check(finite(JSON.parse(snap))&&finite(JSON.parse(restore)),'nonfinite');
 const same=JSON.stringify(canonical(JSON.parse(snap)))===JSON.stringify(canonical(JSON.parse(restore)));check(same,'roundtrip');
 if(newImpl)check(active.lifeEmote?.kind==='song'&&active.mood===25,'song state altered mood or lost');
 openInspector('unit',active.id);
 const trait=[...$('inspector-content').querySelectorAll('.insight-temper .insight-chip')].find(b=>b.innerText.includes('乐观'));
 check(trait,'trait missing');trait.click();
 if(newImpl)check($('inspector-content').querySelector('.insight-detail:not([hidden])').innerText.includes('权重增加2'),'trait explanation missing');
 view.resize();view.focus(active.p);view.camera.scale=14;view.clampCamera();$('toast').hidden=true;
 view.render({now:2000,speed:1,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let nonblack=0;for(let i=0;i<data.length;i+=400)if(data[i]+data[i+1]+data[i+2]>10)nonblack++;
 check(nonblack>100,'map blank');pre.textContent=JSON.stringify({ok:true,newImpl,natural:hash(natural),roll,results,roundtrip:same,raw:hash(snap),restored:hash(restore),mapPixels:nonblack,cards:S.cardCatalog().length,tick:world.tick,version:JSON.parse(snap).version});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
 },80))
};
for(const [name,file] of [['before',path.join(process.env.SHANHE_BASE,'山河列传.html')],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="optimism-proof-'+name+'">');
 // In the isolated harness choose a controlled roll in the existing mixed
 // ordinary/leisure decision, never override a level-4 action.
 const inject='    while (pool.length) {';
 h=h.replace('      (!strict && highest<=3 && item.level<=3));','      ((!strict||root.__choiceRoll!=null) && highest<=3 && item.level<=3));');
 h=h.replace(inject,"    if(root.__trace)root.__trace.push(pool.map(item=>({n:item.run.name,w:item.weight,level:item.level})));\n    if(root.__forceSocial&&highest<=3){const s=pool.find(item=>item.run.name==='socializeAction');if(s&&s.run())return true;}\n"+inject);
 h=h.replace('let roll = random(world)*pool.reduce','let roll = (root.__choiceRoll??random(world))*pool.reduce');
 h=h.replace('const roll=hash(world.seed+unit.id*7919+world.tick*1877);','const roll=root.__songRoll??hash(world.seed+unit.id*7919+world.tick*1877);');
 const exportLine='  root.Shanhe = {';A.equal(h.split(exportLine).length,2);h=h.replace(exportLine,'  root.__optimismProof={assignNext,optimisticLeisure:typeof optimisticLeisure===\'function\'?optimisticLeisure:null};\n'+exportLine);
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync(path.join('验收',name+'.html'),h);
}
