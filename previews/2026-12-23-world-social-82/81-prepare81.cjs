const fs=require('fs'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='building-proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim;document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const check=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world);check(eq(natural,S.serialize(S.restore(natural))),'natural restore');
 const camp=world.camps.find(c=>c.formed),x=S.xOf(camp.p)+7,y=S.yOf(camp.p),start=S.index(x,y),near=S.index(x,y+3),oldFriend=S.index(x+5,y);
 for(let dy=-5;dy<=7;dy++)for(let dx=-5;dx<=10;dx++){const p=S.index(x+dx,y+dy);world.map.tiles[p]=S.T.grass;world.map.resource[p]=world.map.stock[p]=world.map.capacity[p]=world.map.treeStage[p]=world.map.fire[p]=0;}
 world.map.revision++;world.laws.hunger=false;world.laws.diplomacy=false;camp.low=false;camp.capture=0;
 for(const u of S.members(world,camp)){W.interrupt(world,u);u.inCombat=true;}
 function make(p){const card=W.makeCard(world,1);card.temper=[];world.cards.push(card);const u=S.deploy(world,card.id,p);W.moveMember(world,u,camp.id);u.startAge=16;u.mood=0;u.hunger=0;u.home=null;u.task=null;u.militia=false;u.inCombat=false;return u;}
 const unit=make(start),friend=make(oldFriend),stranger=make(near);unit.bestFriend=friend.id;friend.bestFriend=unit.id;unit.card.temper=['随和'];
 unit.brainCooldowns={treeNap:world.tick+100,homeRest:world.tick+100};
 // Make the same existing social leisure lottery win in both versions.
 let counter=world.randomCounter;for(let i=0;i<500;i++,counter++){const a=S.hash(world.seed+Math.imul(counter+1,15485863)),b=S.hash(world.seed+Math.imul(counter+2,15485863));if(a<.8&&b<.2)break;}
 world.randomCounter=counter;
 const raw=S.serialize(world);check(eq(raw,S.serialize(S.restore(raw))),'fixture restore');
 let calls=0;
 function tick(w,u){w.tick++;calls++;W.taskTick(w,u,[]);}
 const info=(w)=>{const u=S.personAt(w,unit.id),p=S.personAt(w,stranger.id),f=S.personAt(w,friend.id);return {p:u.p,task:u.task?.type??null,reason:u.task?.reason??null,partner:u.task?.partner??null,progress:u.task?.progress??null,path:u.task?.path??null,cooldown:u.brainCooldowns.socialize??null,mood:u.mood,strangerMood:p.mood,friendMood:f.mood,emote:u.lifeEmote?.kind??null};};
 function select(mode){
  const w=S.restore(raw),u=S.personAt(w,unit.id),p=S.personAt(w,stranger.id),c=S.reportCamp(w,camp.id);
  if(mode==='control')u.card.temper=[];
  if(mode==='busy')check(W.order(w,p,'gather',p.p,{kind:S.RESOURCE.wood}),'busy order');
  if(mode==='water'){for(let xx=0;xx<S.WIDTH;xx++)w.map.tiles[S.index(xx,y+2)]=S.T.sea;w.map.revision++;}
  if(mode==='capture')c.capture=10;
  if(mode==='hungry'){w.laws.hunger=true;c.store.food=100;u.hungry=2;}
  tick(w,u);return {w,u,initial:info(w)};
 }
 const trait=select('trait'),control=select('control'),busy=select('busy'),water=select('water'),capture=select('capture'),hungry=select('hungry');
 check(trait.initial.task==='socialize'&&control.initial.task==='socialize','controlled leisure choice');
 const implemented=trait.initial.reason==='主动结识同伴',planned=S.serialize(trait.w);
 check(eq(planned,S.serialize(S.restore(planned))),'planned restore');
 const progress=[trait.initial];
 for(let i=0;i<12&&trait.u.task?.type==='socialize';i++){tick(trait.w,trait.u);progress.push(info(trait.w));}
 const final=info(trait.w),end=S.serialize(trait.w);check(eq(end,S.serialize(S.restore(end))),'completion restore');
 const lost=S.restore(planned),lostUnit=S.personAt(lost,unit.id),lostPartner=S.personAt(lost,stranger.id);lostPartner.inCombat=true;tick(lost,lostUnit);
 if(implemented){
   check(trait.initial.partner===stranger.id&&control.initial.partner===friend.id,'real partner preference');
   check(progress.slice(0,-1).every(r=>r.mood===0&&r.strangerMood===0)&&final.mood===6&&final.strangerMood===6&&final.friendMood===0,'real arrival three progress +6');
   check(busy.initial.reason!=='主动结识同伴'&&water.initial.reason!=='主动结识同伴'&&capture.initial.reason!=='主动结识同伴'&&hungry.initial.task==='eat','invalid candidates or priority '+JSON.stringify([busy.initial,water.initial,capture.initial,hungry.initial]));
   check(info(lost).reason!=='主动结识同伴'&&info(lost).mood===0,'interruption');
 }
 function show(w){replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(start);view.camera.scale=17;view.clampCamera();openInspector('unit',unit.id);view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});}
 show(S.restore(planned));window.__buildingField=()=>show(trait.w);
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),version:JSON.parse(raw).version,cards:S.cardCatalog().length,implemented,trait:trait.initial,control:control.initial,busy:busy.initial,water:water.initial,capture:capture.initial,hungry:hungry.initial,progress,final,lost:info(lost),calls,roundtrip:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [n,file] of [['before','../80-defender-contact/山河列传.html'],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="social-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync('building-'+n+'.html',h);
}
