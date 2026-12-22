const fs=require('fs'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='mentor-proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,R=root.ShanheWorldAbilities,O=root.ShanheObservation;
 const observing=!!O.woodApprenticeship,phases={};
 const phase=(w,u)=>O.woodApprenticeship?.(w,u)??null;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const check=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world);check(eq(natural,S.serialize(S.restore(natural))),'natural restore');check(R.list().length===0,'default registry not empty');
 const impl=!!W.woodMentorStatus,spec={id:'world:proof-mentor',kind:'aura',name:'伐木传艺',description:'独立师承验证',target:'allies',clock:'world-ticks',cooldown:24,radius:8,implementation:'wood-mentor'};
 if(impl){let rejected=false;try{R.register({...spec,radius:9},['test:mentor'])}catch(e){rejected=true}check(rejected,'bad registry');}
 else delete spec.implementation;
 R.register(spec,['test:mentor']);
 const px=52,py=39,home=S.index(px,py),tree=S.index(px+6,py),solo=S.index(px+3,py+1),otherTree=S.index(px+5,py-1);
 const [camp,neighbor]=world.camps.filter(c=>c.formed);
 camp.p=home;camp.storeAt=home;camp.store.wood=10;camp.store.food=200;camp.low=false;world.laws.hunger=false;
 for(let y=py-8;y<=py+8;y++)for(let x=px-8;x<=px+8;x++){const p=S.index(x,y);world.map.tiles[p]=S.T.grass;world.map.road[p]=0;world.map.fire[p]=0;world.map.resource[p]=0;world.map.stock[p]=0;world.map.capacity[p]=0;}
 for(const p of [tree,solo,otherTree]){world.map.tiles[p]=S.T.forest;world.map.resource[p]=S.RESOURCE.wood;world.map.stock[p]=6;world.map.capacity[p]=6;world.map.treeStage[p]=0;}
 function make(key,tier,p,practice){const c=W.makeCard(world,tier),base=[8,8,8,8,8,8];Object.assign(c,{key,tier,base,caps:base.map(n=>n+4),skills:[],temper:[],abilities:[]});world.cards.push(c);const u=S.deploy(world,c.id,p);check(u,'deploy');W.moveMember(world,u,camp.id);u.hp=u.maxHp=160;u.hungry=0;u.job='woodcutter';u.practice={wood:practice};return u;}
 const mentor=make('test:mentor',2,tree,3),student=make('test:student',1,tree,0),ordinary=make('test:ordinary',1,otherTree,3);
 check(mentor.legend&&W.order(world,mentor,'gather',tree,{kind:S.RESOURCE.wood})&&W.order(world,ordinary,'gather',otherTree,{kind:S.RESOURCE.wood}),'mentor setup');
 check(W.woodLesson(world,student,[ordinary,mentor,student]),'actual lesson selection');const preferred=student.task.mentor;
 check(preferred===(impl?mentor.id:ordinary.id),'preference wrong '+preferred);
 W.interrupt(world,student);delete mentor.task.helper;delete ordinary.task.helper;
 check(W.woodLesson(world,student,[mentor,student]),'actual apprentice task');check(student.task.mentor===mentor.id&&!student.woodTraining,'premature training');
 const teaching=impl?W.woodMentorStatus(world,mentor).teaching:null;if(impl)check(teaching,'actual teaching state absent');
 phases.studentMeeting=phase(world,student);phases.teacher=phase(world,mentor);
 if(observing){
  check(phases.studentMeeting.phase==='meeting'&&phases.teacher.phase==='teaching'&&phases.studentMeeting.step===0,'real reciprocal pair readout');
  delete mentor.task.helper;phases.interrupted=phase(world,student);check(phases.interrupted.phase==='interrupted'&&!phase(world,mentor),'fake teacher after pair invalid');mentor.task.helper=student.id;
  openInspector('unit',student.id);let section=$('inspector-content').querySelector('[data-apprentice-phase]');
  check(section?.dataset.apprenticePhase==='meeting'&&section.querySelectorAll('[data-learning-step="done"]').length===0,'meeting UI premature');
  section.querySelector('[data-inspect="worksite"]').click();check(!selected&&Math.abs(view.camera.x-(S.xOf(tree)+.5))<1e-8,'worksite button not actual tree');
  openInspector('unit',student.id);section=$('inspector-content').querySelector('[data-apprentice-phase]');
  section.querySelector('[data-person]').click();check(selected?.kind==='unit'&&selected.id===mentor.id,'teacher link not actual person');
 }else{openInspector('unit',student.id);check(!$('inspector-content').querySelector('[data-apprentice-phase]'),'old panel existed');}

 let taskCalls=0;
 function tick(w,u){w.tick++;taskCalls++;if(w.thrownItems.length&&w.tick-w.thrownItems[0].at>=S.throwLife)w.thrownItems=w.thrownItems.filter(item=>w.tick-item.at<S.throwLife);W.taskTick(w,u,[]);}
 mentor.task.progress=8;tick(world,mentor);check(world.map.stock[tree]===0&&world.map.treeStage[tree]===1&&student.cargo>0&&student.task.type==='haul'&&!student.woodTraining,'real handoff');
 const handoff={cargo:student.cargo,marker:student.task.woodLessonSpec??null,treeStock:world.map.stock[tree],warehouse:camp.store.wood};
 phases.handoff=phase(world,student);phases.teacherWaiting=phase(world,mentor);
 if(observing){check(phases.handoff.phase==='handoff'&&phases.handoff.step===1&&phases.teacherWaiting.phase==='await-graduation','actual handoff UI phase');
  openInspector('unit',student.id);const section=$('inspector-content').querySelector('[data-apprentice-phase]');check(section?.innerText.includes('尚未运回入仓')&&section.querySelectorAll('[data-learning-step="done"]').length===1,'handoff falsely delivered');}
 check(impl?handoff.marker===spec.id:handoff.marker===null,'incorrect provenance');
 const firstRaw=S.serialize(world),w=S.restore(firstRaw);check(eq(firstRaw,S.serialize(w)),'handoff readback');
 const st=S.personAt(w,student.id),mt=S.personAt(w,mentor.id),ct=S.reportCamp(w,camp.id);
 for(let i=0;i<6&&st.cargo>0;i++)tick(w,st);
 check(st.cargo===0&&st.woodTraining?.mentor===mt.id&&!st.woodTraining.complete,'first delivery not settled');
 const firstDelivery={warehouse:ct.store.wood,training:st.woodTraining,practice:st.practice.wood};
 phases.firstDelivery=phase(w,st);if(observing)check(phases.firstDelivery.step===2&&phases.firstDelivery.phase==='wait-solo','actual first deposit phase');
 check(Math.abs(ct.store.wood-(10+handoff.cargo))<1e-8,'first stock wrong');
 // Real solo gathering from a short but separate route. Ordinary task logic, no synthetic cargo.
 check(W.order(w,st,'gather',solo,{kind:S.RESOURCE.wood}),'solo order');
 for(let i=0;i<12&&st.task?.type==='gather';i++)tick(w,st);
 check(st.task?.type==='haul'&&st.cargo>0&&w.map.stock[solo]===0&&w.map.treeStage[solo]===1,'actual solo cut');
 const soloState={cargo:st.cargo,practice:st.practice.wood,warehouse:ct.store.wood,marker:!!st.task.woodIndependent,p:st.p};
 phases.solo=phase(w,st);if(observing)check(phases.solo.phase==='solo-haul'&&phases.solo.step===2&&!phases.solo.earned,'fake graduation before arrival');
 check(impl?soloState.marker:!soloState.marker,'independent flag mismatch');
 const preGraduate=S.serialize(w);check(eq(preGraduate,S.serialize(S.restore(preGraduate))),'pre-graduate readback tasks '+taskCalls);
 function graduate(opts={}){
  const x=S.restore(preGraduate),s=S.personAt(x,st.id),m=S.personAt(x,mt.id),c=S.reportCamp(x,ct.id);
  if(opts.dead)m.alive=false;
  if(opts.away)W.moveMember(x,m,neighbor.id);
  if(opts.cooldown)m.brainCooldowns[spec.id]=x.tick+12;
  if(opts.old){delete s.woodTraining.specialty;delete s.woodTraining.camp;delete s.task.woodIndependent;}
  if(opts.guard)m.inCombat=true;
  if(opts.independent)delete s.task.woodIndependent;
  if(opts.wall)for(let y=py-8;y<=py+8;y++)x.map.tiles[S.index(px+4,y)]=S.T.shallow;
  if(opts.cap)s.practice.wood=10;
  if(opts.repeat)s.woodTraining.complete=true;
  const start=s.practice.wood,stock=c.store.wood;
  for(let i=0;i<4&&s.cargo>0;i++)tick(x,s);
  check(s.cargo===0,'graduate delivery not settled');
  const r={practice:s.practice.wood-start,total:s.practice.wood,earned:!!s.woodTraining.specialtyEarned,
    complete:!!s.woodTraining.complete,stock:c.store.wood-stock,ready:m.brainCooldowns?.[spec.id]??0,emote:s.lifeEmote?.kind??null};
  check(Math.abs(r.stock-soloState.cargo)<1e-8,'free wood produced');
  return {x,s,m,r};
 }
 const normal=graduate(),res=normal.r;
 check(res.complete&&res.practice===(impl?2:1)&&res.earned===impl,'actual graduation '+JSON.stringify(res));
 const cases={};for(const [name,opts] of Object.entries({dead:{dead:true},old:{old:true}})){
 const test=graduate(opts),r=test.r;cases[name]=r;check(!r.earned&&r.practice===1,'false bonus '+name);
 if(observing){const v=phase(test.x,test.s);phases[name]=v;check(v.phase==='complete'&&!v.earned,'ordinary training completion incorrectly flagged');if(name==='dead')check(v.partner.status==='已离世','dead mentor shown alive');}
 }
 const final=S.serialize(normal.x);check(finite(JSON.parse(final))&&eq(final,S.serialize(S.restore(final))),'final roundtrip');
 phases.completed=phase(normal.x,normal.s);
 replaceWorld(normal.x,0,false);openInspector('unit',normal.s.id);
 if(observing){
  check(phases.completed.phase==='complete'&&phases.completed.step===3&&phases.completed.earned,'actual graduate state');
  const section=$('inspector-content').querySelector('[data-apprentice-phase]');
  check(section?.dataset.apprenticePhase==='complete'&&section.querySelectorAll('[data-learning-step="done"]').length===3&&section.innerText.includes('额外 1 点')&&section.querySelector('progress').value===3,'graduation UI wrong');
  const vital=$('inspector-content').querySelector('.insight-vitals');check(vital.getBoundingClientRect().top<section.getBoundingClientRect().top,'health moved below training');check(section.querySelector('[data-person]').getBoundingClientRect().height>=44,'mentor button too small');
  section.querySelector('[data-person]').click();check(selected?.id===normal.m.id,'historical mentor link');openInspector('unit',normal.s.id);
  window.__showTrainingStage=()=>{replaceWorld(S.restore(preGraduate),0,false);openInspector('unit',st.id);view.focus(solo);view.camera.scale=18;view.clampCamera();view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]})};
 }else check(!$('inspector-content').querySelector('[data-apprentice-phase]'),'old panel exists');
 const chip={innerText:observing?'完成':'无'};

 view.resize();view.focus(home);view.camera.scale=18;view.clampCamera();$('toast').hidden=true;view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let n=0;for(let i=0;i<data.length;i+=400)if(data[i]+data[i+1]+data[i+2]>10)n++;check(n>100,'map blank');
 pre.textContent=JSON.stringify({ok:true,impl,observing,phases,snapshotHash:hash(final),natural:hash(natural),preferred,mentorId:mentor.id,ordinaryId:ordinary.id,teaching,handoff,firstDelivery,soloState,res,cases,taskCalls,cards:S.cardCatalog().length,version:JSON.parse(final).version,roundtrip:true,mapPixels:n,chip:chip.innerText});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [n,file] of [['before','../75-wood-mentor/山河列传.html'],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="learning-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync('learning-'+n+'.html',h);
}
