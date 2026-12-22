const fs=require('fs'),vm=require('vm'),path=require('path'),A=require('assert/strict');
const hook=function(){
 addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='frugal-proof';pre.hidden=true;document.body.append(pre);
 try{
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());const W=S.settlementSim,P=window.__frugalProof;
 const hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const canonical=o=>Array.isArray(o)?o.map(canonical):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canonical(o[k])])):o;
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world),nr=S.serialize(S.restore(natural));check(finite(JSON.parse(natural))&&JSON.stringify(canonical(JSON.parse(natural)))===JSON.stringify(canonical(JSON.parse(nr))),'natural restore');
 const newImpl=Boolean(P.showFrugalMeal),results={};
 const inventory=(berries=10,bread=10,wheat=10,meat=0,fish=0)=>({berries,wheat,bread,meat,fish});
 function setup(trait,stock,kind=''){
  replaceWorld(S.restore(natural),0,false);
  const camp=world.camps.find(c=>c.formed),u=S.members(world,camp).find(v=>v.alive&&S.ageOf(world,v)>=18&&v.id!==camp.leader);
  check(u,'no adult');
  u.card={...u.card,temper:[...u.card.temper.filter(t=>t!=='节俭'),...(trait?['节俭']:[])]};
  u.p=camp.p;u.previous=u.p;u.priorTile=u.p;u.insideBuilding=null;u.home=null;u.inCombat=false;u.marching=false;u.militia=false;u.guard=null;u.trip=null;u.embarked=null;u.expeditionBoat=null;u.attackTarget=null;u.quarrel=null;u.hungry=1;u.cargo=0;u.hp=u.maxHp-5;u.mood=20;u.brainCooldowns={};u.thoughtUntil=0;u.lifeEmote=null;u.moveBudget=0;u.outsideTicks=0;
  W.setTask(world,u,null);camp.low=false;camp.capture=0;camp.foods={...stock};camp.today={gain:0,usual:0,extra:0};
  if(kind==='grief'){u.hungry=0;u.thought='失去了伴侣';u.thoughtUntil=world.tick+S.DAY;u.lifeEmote={kind:'sad',at:world.tick}}
  if(kind==='work'){u.hungry=0;u.thought='采伐木材';W.setTask(world,u,{type:'gather',target:u.p,path:[],cursor:0,progress:0,kind:S.RESOURCE.wood})}
  if(kind==='guard'){u.guard={food:2};u.hungry=0}
  if(kind==='routine'){u.hungry=0;u.thought='休息'}
  return {u,camp};
 }
 function snapshot(f,before){
  const {u,camp}=f;const consumed=Object.fromEntries(Object.keys(before).map(k=>[k,Math.round((before[k]-camp.foods[k])*1000)/1000]));
  return {consumed,total:Object.values(consumed).reduce((a,b)=>a+b,0),food:camp.store.food,mood:u.mood,hungry:u.hungry,hp:u.hp,maxHp:u.maxHp,thought:u.thought,emote:u.lifeEmote?.kind??null,guardFood:u.guard?.food??null,daily:camp.last};
 }
 const meal=(name,trait,stock,kind='')=>{const f=setup(trait,stock,kind),before={...f.camp.foods};W.feedCamp(world,f.camp,[f.u],1);results[name]=snapshot(f,before);return f};
 meal('normalRich',false,inventory());
 meal('frugalRich',true,inventory());
 meal('normalSparse',false,inventory(.25,10));
 meal('frugalSparse',true,inventory(.25,10));
 meal('normalBread',false,inventory(0,10));
 meal('frugalBread',true,inventory(0,10));
 meal('normalBerryOnly',false,inventory(10,0,0));
 meal('frugalBerryOnly',true,inventory(10,0,0));
 meal('frugalWheatReserve',true,inventory(0,10,20));
 meal('normalShort',false,inventory(.25,0,0));
 meal('frugalShort',true,inventory(.25,0,0));
 meal('frugalRoutine',true,inventory(),'routine');
 meal('frugalGrief',true,inventory(),'grief');
 meal('frugalWork',true,inventory(),'work');
 meal('frugalGuard',true,inventory(),'guard');
 {const f=setup(true,inventory()),before={...f.camp.foods};f.camp.store.food=f.camp.store.food-1;results.setter=snapshot(f,before)}
 const a=results.normalRich,b=results.frugalRich;
 for(const k of ['total','food','hungry','hp','maxHp'])check(a[k]===b[k],'ration or heal changed '+k);
 check(results.frugalBread.consumed.bread===1&&results.frugalWheatReserve.consumed.wheat===0,'no raw wheat priority');
 check(results.frugalSparse.total===1&&results.frugalSparse.hungry===0,'sparse meal short');
 check(results.frugalShort.total===.25&&results.frugalShort.hungry===2&&results.frugalShort.mood===10,'shortage altered');
 check(results.frugalBerryOnly.thought==='吃饱了','fake berry-only preference');
 check(results.frugalGuard.guardFood===1&&results.frugalGuard.total===0,'guard provisions changed');
 check(results.setter.consumed.bread===1&&results.setter.consumed.berries===0,'stock setter changed');
 check(results.frugalGrief.thought==='失去了伴侣'&&results.frugalGrief.emote==='sad','bereavement overwritten');
 check(results.frugalWork.thought==='采伐木材','work thought overwritten');
 if(newImpl){
  check(a.consumed.bread===1&&b.consumed.berries===1&&b.consumed.bread===0&&a.mood===29&&b.mood===28,'frugal true choice');
  check(b.thought.includes('把好粮留给大家'),'frugal meal not visible');
  check(results.frugalSparse.consumed.berries===.25&&results.frugalSparse.consumed.bread===.75&&results.frugalSparse.mood===29,'fallback food invalid');
  check(results.frugalRoutine.mood===20&&results.frugalRoutine.thought.includes('把好粮留给大家'),'routine frugal thought');
 }else check(a.consumed.bread===1&&b.consumed.bread===1,'unexpected original frugal effect');
 // Real active eating task via S.advance, not the daily feed probe.
 const final=setup(true,inventory());const active=final.u,before={...final.camp.foods};check(W.order(world,active,'eat',active.p),'eat order');
 S.advance(world,1);
 results.actual=snapshot(final,before);
 check(active.hungry===0&&active.hp===active.maxHp-2,'actual eat task not completed');
 if(newImpl)check(active.thought.includes('把好粮留给大家')&&results.actual.consumed.berries>=1,'actual frugal task missing');
 const snap=S.serialize(world),restore=S.serialize(S.restore(snap));check(finite(JSON.parse(snap))&&finite(JSON.parse(restore)),'nonfinite');
 const same=JSON.stringify(canonical(JSON.parse(snap)))===JSON.stringify(canonical(JSON.parse(restore)));check(same,'roundtrip');
 openInspector('unit',active.id);
 const trait=[...$('inspector-content').querySelectorAll('.insight-temper .insight-chip')].find(b=>b.innerText.includes('节俭'));check(trait,'trait missing');trait.click();
 if(newImpl)check($('inspector-content').querySelector('.insight-detail:not([hidden])').innerText.includes('优先选择浆果'),'trait explanation missing');
 view.resize();view.focus(active.p);view.camera.scale=12;view.clampCamera();$('toast').hidden=true;
 view.render({now:2000,speed:1,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let nonblack=0;for(let i=0;i<data.length;i+=400)if(data[i]+data[i+1]+data[i+2]>10)nonblack++;
 check(nonblack>100,'map blank');pre.textContent=JSON.stringify({ok:true,newImpl,natural:hash(natural),results,roundtrip:same,raw:hash(snap),restored:hash(restore),mapPixels:nonblack,cards:S.cardCatalog().length,tick:world.tick,version:JSON.parse(snap).version});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
 },80))
};
for(const [name,file] of [['before',path.join(process.env.SHANHE_BASE,'山河列传.html')],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="frugal-proof-'+name+'">');
 const exportLine='  root.Shanhe = {';A.equal(h.split(exportLine).length,2);h=h.replace(exportLine,'  root.__frugalProof={showFrugalMeal:typeof showFrugalMeal===\'function\'?showFrugalMeal:null};\n'+exportLine);
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync(path.join('验收',name+'.html'),h);
}
