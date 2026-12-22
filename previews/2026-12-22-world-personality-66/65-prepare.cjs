const fs=require('fs'),vm=require('vm'),path=require('path'),A=require('assert/strict');
const hook=function(){
 addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='family-proof';pre.hidden=true;document.body.append(pre);
 try{
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const W=S.settlementSim;
 const hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const canonical=o=>Array.isArray(o)?o.map(canonical):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canonical(o[k])])):o;
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world),restored=S.serialize(S.restore(natural));check(finite(JSON.parse(natural))&&JSON.stringify(canonical(JSON.parse(natural)))===JSON.stringify(canonical(JSON.parse(restored))),'natural restore');
 const newImpl=Boolean(window.__familyProof.seekFamily),results={};
 let finalUnit,finalCamp;
 function setup(kind){
  replaceWorld(S.restore(natural),0,false);
  const camp=world.camps.find(c=>c.formed),other=world.camps.find(c=>c.formed&&c!==camp);
  const people=S.members(world,camp).filter(u=>u.alive&&S.ageOf(world,u)>=18&&u.id!==camp.leader);
  check(people.length>=3,'3 adults');
  const [unit,kin,friend]=people;finalUnit=unit;finalCamp=camp;
  const cx=S.xOf(camp.p),cy=S.yOf(camp.p);
  for(let y=cy-5;y<=cy+5;y++)for(let x=cx-5;x<=cx+5;x++){
    const p=S.index(x,y);world.map.tiles[p]=S.T.grass;world.map.road[p]=0;world.map.fire[p]=0;
  }
  for(const [u,dx,dy] of [[unit,-1,0],[kin,2,0],[friend,0,3]]){
    u.p=S.index(cx+dx,cy+dy);u.previous=u.p;u.priorTile=u.p;u.insideBuilding=null;u.home=null;u.inCombat=false;u.marching=false;u.militia=false;u.guard=null;u.trip=null;u.embarked=null;u.expeditionBoat=null;u.attackTarget=null;u.quarrel=null;u.hungry=0;u.cargo=0;u.hp=u.maxHp;u.mood=20;u.brainCooldowns={};u.thoughtUntil=0;u.moveBudget=0;
    W.setTask(world,u,{type:'rest',target:u.p,path:[],cursor:0,progress:0,pauseTicks:100});
  }
  W.setTask(world,unit,null);
  unit.card={...unit.card,temper:[...unit.card.temper.filter(t=>t!=='重亲情'),...(kind==='ordinary'?[]:['重亲情'])]};
  unit.spouse=kin.id;kin.spouse=unit.id;unit.bestFriend=friend.id;friend.bestFriend=unit.id;
  camp.low=false;camp.store.food=200;camp.project=null;camp.stableDays=20;
  // Peaceful controlled fixture: disable recruiting so the selected idle spouse remains available. The earlier ordinary-world test correctly aborted when recruited.
  if(kind==='family'||kind==='cancel'){world.laws.armies=false;kin.p=S.index(cx+1,cy);kin.previous=kin.p;kin.priorTile=kin.p;W.setTask(world,kin,{type:'rest',target:kin.p,path:[],cursor:0,progress:0,pauseTicks:100});}
  if(kind==='busy')W.setTask(world,kin,{type:'gather',target:kin.p,path:[],cursor:0,progress:0,kind:S.RESOURCE.wood});
  if(kind==='crossCamp')kin.camp=other.id;
  if(kind==='dead')kin.alive=false;
  if(kind==='war')kin.inCombat=true;
  if(kind==='water')for(const p of W.neighbors(kin.p))if(p>=0)world.map.tiles[p]=S.T.shallow;
  if(kind==='urgent')unit.hungry=2;
  if(kind==='siege')camp.capture=0.5;
  return {unit,kin,friend,camp};
 }
 function choose(kind){
   const f=setup(kind);
   window.__forceSocial=true;try{window.__familyProof.assign(world,f.unit)}finally{window.__forceSocial=false}
   const t=f.unit.task;
   results[kind]={partner:t?.partner??null,kin:f.kin.id,friend:f.friend.id,type:t?.type,reason:t?.reason??null,path:t?.path?.slice()??null,cooldown:(f.unit.brainCooldowns.socialize??0)-world.tick};
   return f;
 }
 for(const kind of ['ordinary','busy','crossCamp','dead','war','water','urgent','siege','family']){
   const f=choose(kind),r=results[kind];
   if(kind==='ordinary')check(r.type==='socialize'&&r.partner===r.friend&&r.reason!=='探望家人','ordinary fallback');
   if(kind==='family'&&newImpl)check(r.partner===r.kin&&r.reason==='探望家人'&&r.cooldown===16&&r.path.every(p=>W.safeWalk(world.map,p)&&!S.isWater(world.map.tiles[p])),'family real path/cooldown');
   if(kind!=='family')check(r.reason!=='探望家人','unsafe visit '+kind);
   if(kind==='urgent')check(r.type==='eat','urgent meal priority');
 }
 const active=world.units.find(u=>u.id===finalUnit.id);const kin=S.personAt(world,active.spouse);
 const snap=S.serialize(world),snapRestored=S.restore(snap),restoredUnit=S.personAt(snapRestored,active.id);
 check(finite(JSON.parse(snap)),'finite');
 if(newImpl)check(restoredUnit.task?.reason==='探望家人'&&restoredUnit.task.partner===kin.id&&JSON.stringify(restoredUnit.task.path)===JSON.stringify(active.task.path),'inflight v13');
 let reunion=null,arrived=false,trace=[];
 if(newImpl){for(let i=0;i<8;i++){
  S.advance(world,1);trace.push({tick:world.tick,task:active.task?.type,reason:active.task?.reason,progress:active.task?.progress,pos:active.p,kinP:kin.p,kinTask:kin.task?.type,kinInside:kin.insideBuilding,kinFight:kin.inCombat,hungry:active.hungry,kinHungry:kin.hungry,campLow:finalCamp.low,thought:active.thought,kinThought:kin.thought,bestFriend:active.bestFriend});if(S.distance(active.p,kin.p)<=3)arrived=true;
  if(active.thought==='和家人聊了几句'){reunion={tick:world.tick,unitMood:active.mood,kinMood:kin.mood,unitEmote:active.lifeEmote?.kind,kinThought:kin.thought,p:active.p,kinP:kin.p,bestFriend:active.bestFriend};break}
 }}
 else S.advance(world,4);
 if(newImpl)check(reunion&&arrived&&reunion.unitEmote==='chat'&&reunion.kinThought==='和家人聊了几句'&&reunion.bestFriend===results.family.friend,'no actual family reunion '+JSON.stringify(trace));
 // Verify cancellation with direct known in-flight task, then use the completed
 // natural fixture for screenshot/roundtrip rather than mutating its records.
 const completed=S.serialize(world),done=JSON.stringify(canonical(JSON.parse(completed)))===JSON.stringify(canonical(JSON.parse(S.serialize(S.restore(completed)))));
 check(finite(JSON.parse(completed)),'completed finite');
 if(newImpl){
   const f=choose('cancel');check(f.unit.task?.reason==='探望家人','cancel setup');
   f.kin.inCombat=true;window.__familyProof.runTask(world,f.unit);check(f.unit.task?.reason!=='探望家人'&&f.unit.thought!=='和家人聊了几句','danger cancellation');
   replaceWorld(S.restore(completed),0,false);finalUnit=S.personAt(world,active.id);
 }
 openInspector('unit',finalUnit.id);$('unit-inspector-nav').querySelector('[data-unit-section="talent"]').click();
 const trait=[...$('inspector-content').querySelectorAll('.insight-temper .insight-chip')].find(b=>b.innerText.includes('重亲情'));
 if(newImpl){check(trait,'trait missing');trait.click();check($('inspector-content').querySelector('.insight-detail:not([hidden])').innerText.includes('闲暇交流时优先探望'),'actual details')}
 view.resize();view.focus(finalUnit.p);view.camera.scale=12;view.clampCamera();$('toast').hidden=true;
 view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let nonblack=0;for(let i=0;i<data.length;i+=400)if(data[i]+data[i+1]+data[i+2]>10)nonblack++;
 check(nonblack>100,'map blank');
 pre.textContent=JSON.stringify({ok:true,newImpl,results,natural:hash(natural),reunion,trace,done,final:hash(completed),mapPixels:nonblack,cards:S.cardCatalog().length,tick:world.tick,version:JSON.parse(completed).version});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
 },80))
};
for(const [name,file] of [['before',path.join(process.env.SHANHE_BASE,'山河列传.html')],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="family-proof-'+name+'">');
 // Name the original callback for a controlled eligible leisure-choice roll.
 if(name==='before')h=h.replace("add(2,unit.bestFriend?5:3,()=>cooldown('socialize',DAY*2,()=>{","add(2,unit.bestFriend?5:3,function socializeAction(){return cooldown('socialize',DAY*2,()=>{").replace("return Boolean(order(world,unit,'socialize',meet,{partner:partner.id}));\n    }));","return Boolean(order(world,unit,'socialize',meet,{partner:partner.id}));\n    });});");
 const marker='    while (pool.length) {';
 // Only opt into social among the existing lower-priority choices, never override level 4.
 h=h.replace(marker,"    if(root.__forceSocial && highest<=3){const social=choices.find(item=>item.run.name==='socializeAction');if(social&&social.run())return true;}\n"+marker);
 const exportLine='  root.Shanhe = {';
 A.equal(h.split(exportLine).length,2);h=h.replace(exportLine,'  root.__familyProof={assign,runTask,seekFamily:typeof seekFamily===\'function\'?seekFamily:null};\n'+exportLine);
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync(path.join('验收',name+'.html'),h);
}
