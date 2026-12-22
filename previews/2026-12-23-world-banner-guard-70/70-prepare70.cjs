const fs=require('fs'),vm=require('vm'),A=require('assert/strict'),path=require('path');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
const pre=document.createElement('pre');pre.id='guard-proof';pre.hidden=true;document.body.append(pre);
try{
document.querySelectorAll('dialog[open]').forEach(d=>d.close());const W=S.settlementSim,C=root.ShanheWorldConflict,B=root.__WorldBattleProof,R=root.ShanheWorldAbilities;
const check=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
const canonical=o=>Array.isArray(o)?o.map(canonical):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canonical(o[k])])):o;
const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
const eq=(a,b)=>JSON.stringify(canonical(JSON.parse(a)))===JSON.stringify(canonical(JSON.parse(b)));
replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
const natural=S.serialize(world);check(eq(natural,S.serialize(S.restore(natural))),'natural restore');check(R.list().length===0,'production nonempty');
const spec={id:'world:proof-banner',kind:'aura',name:'护旗援护',description:'测试用战斗援护',target:'allies',clock:'battle-seconds',cooldown:8,duration:3,radius:4,implementation:'banner-guard'};
const impl=!!B.prototype.refreshBannerGuards;
if(impl){
 for(const bad of [{...spec,duration:5},{...spec,implementation:'unknown'}]){let refused=false;try{R.register(bad,['test:banner'])}catch(e){refused=true}check(refused,'bad registration');}
 R.register(spec,['test:banner']);check(R.resolve({key:'test:banner'})[0].status==='implemented','registry');
}else{delete spec.implementation;R.register(spec,['test:banner']);}
const px=52,py=39,at=S.index(px,py),camp=world.camps.find(c=>c.formed),other=world.camps.find(c=>c.formed&&c!==camp);
for(let y=py-6;y<=py+6;y++)for(let x=px-6;x<=px+6;x++){let p=S.index(x,y);world.map.tiles[p]=S.T.grass;world.map.road[p]=0;world.map.fire[p]=0;}
function make(key,x,y,c){
 const card=W.makeCard(world,1),base=[12,5,10,6,4,6];Object.assign(card,{key,tier:key==='test:banner'?2:1,base,caps:base.map(n=>n+4),skills:[],temper:[],abilities:[]});
 world.cards.push(card);const u=S.deploy(world,card.id,S.index(x,y));check(u,'deploy '+key);W.moveMember(world,u,c.id);u.hp=u.maxHp=160;u.job=null;return u;
}
const caster=make('test:banner',px,py,camp),a=make('test:ally-a',px+1,py,camp),b=make('test:ally-b',px,py+1,camp),enemy=make('test:enemy',px+2,py,other);
for(const u of [caster,a,b])check(S.commandAttack(world,u.id,enemy.id)===null,'attack command '+u.id);
check(S.commandAttack(world,enemy.id,a.id)===null,'enemy command');
let battle=null;const oldEnd=B.prototype.endTick;B.prototype.endTick=function(...args){battle=this;return oldEnd.apply(this,args)};
S.advance(world,1);B.prototype.endTick=oldEnd;check(battle,'no battle');
const actor=u=>battle.index.get('p:'+u.id),c=actor(caster),aa=actor(a),bb=actor(b),e=actor(enemy);
check(c&&aa&&bb&&e,'missing actor');
const castEvents=C.visual(world).effects.filter(e=>e.type==='bannerCast').length;
const ready=c.abilityReady[spec.id]??0,until=c.abilityReady[spec.id+':until']??0;
if(impl){check(caster.legend&&castEvents===1&&ready>world.warClock&&until>world.warClock,'no actual cast '+JSON.stringify({legend:caster.legend,castEvents,ready,until,stamina:c.stamina,contact:c.contact?.key,guard:battle.bannerGuards.size}));check(battle.bannerProtector(aa)===c&&battle.bannerProtector(bb)===c,'two allies not protected')}
const advanced=!!B.prototype.bannerFrame;
const snapshot=S.serialize(world),restored=S.restore(snapshot);
let states=null;
if(advanced){
 const frames=C.visual(world).bannerFrames,first=frames[0],lastFrame=frames.at(-1);
 check(first.recipients.size===0&&lastFrame.recipients.size===2&&lastFrame.casters.get(caster.id).count===2,'incorrect frame lifecycle');
 const cast=C.visual(world).effects.find(ev=>ev.type==='bannerCast');
 check(frames.find(f=>f.recipients.size)?.time>=cast.time,'effect ahead of real cast');
 const read=C.combatReadout(world,caster),support=C.combatReadout(world,a).bannerSupport;
 check(read.banner.count===2&&support.casterId===caster.id&&support.remaining>0,'actual readout incorrect');
 check(!C.combatReadout(world,enemy).bannerSupport,'enemy shown as protected');
 check(!C.combatReadout(restored,S.personAt(restored,a.id)).bannerSupport,'restored phantom recipient');
 states={first:first.recipients.size,last:lastFrame.recipients.size,count:read.banner.count,source:support.name,remaining:support.remaining,castTime:cast.time,firstEffect:frames.find(f=>f.recipients.size).time};
}check(finite(JSON.parse(snapshot))&&eq(snapshot,S.serialize(restored)),'v13 state mismatch');
if(impl){check(S.personAt(restored,caster.id).abilityReady[spec.id]===ready,'cooldown lost');check(restored.warState.actors[c.key].abilityReady[spec.id+':until']===until,'duration lost')}
function hit(target,protectedHit){
 const oldHp=target.hp,oldStun=target.stun,oldKnock=target.knockX,oldRandom=battle.random;target.stun=2;battle.random=()=>.99;
 const outcome=battle.residentStrike(e,target,1,0,null);battle.random=oldRandom;
 const res={outcome,damage:oldHp-target.hp,knock:target.knockX-oldKnock};target.hp=oldHp;target.stun=oldStun;target.knockX=oldKnock;
 check(outcome==='hit'&&res.damage>0,'no real hit');return res;
}
const guarded=hit(aa),second=hit(bb);
let dead,retreat,far,water,stun,expired,hostile;
if(impl){
 let old=c.hp;c.hp=0;dead=hit(aa);c.hp=old;
 c.retreat=true;retreat=hit(aa);c.retreat=false;
 let x=c.x;c.x+=10;far=hit(aa);c.x=x;
 const cell=S.index(Math.floor(aa.x),Math.floor(aa.y)),tile=world.map.tiles[cell];world.map.tiles[cell]=S.T.shallow;water=hit(aa);world.map.tiles[cell]=tile;
 c.stun=1;stun=hit(aa);c.stun=0;
 const t=battle.elapsed;battle.elapsed=until+.01;expired=hit(aa);battle.elapsed=t;
 const h=battle.hostile;battle.hostile=function(src,dst){return src===c&&dst===aa?true:h.call(this,src,dst)};hostile=hit(aa);battle.hostile=h;
 for(const r of [dead,retreat,far,water,stun,expired,hostile])check(Math.abs(guarded.knock/r.knock-.55)<1e-8&&r.damage===guarded.damage,'invalid protection counterexample '+JSON.stringify(r));
 check(c.abilityReady[spec.id]===ready,'cooldown reset');
 S.advance(restored,1);
 check(S.personAt(restored,caster.id).abilityReady[spec.id]===ready,'restored restarted cooldown');
 const resumed=C.visual(restored);check(!resumed.effects.some(ev=>ev.type==='bannerCast'),'restore replayed cast');
 check(restored.warState?.actors[c.key]?.abilityReady[spec.id+':until']===until,'restored lost window');
 if(advanced)check(C.combatReadout(restored,S.personAt(restored,a.id)).bannerSupport?.casterId===caster.id,'resume did not restore true recipient');
}
let recipientChip=null;
if(advanced){
 openInspector('unit',a.id);$('unit-inspector-nav').querySelector('[data-unit-section="battle"]').click();
 recipientChip=[...$('inspector-content').querySelectorAll('.insight-chip')].find(b=>b.innerText.includes('护旗援护'));check(recipientChip&&recipientChip.innerText.includes('受援'),'recipient chip');
 recipientChip.click();check($('inspector-content').querySelector('.insight-detail:not([hidden])').innerText.includes(states.source),'real source detail');
}
openInspector('unit',caster.id);$('unit-inspector-nav').querySelector('[data-unit-section="battle"]').click();
const chip=[...$('inspector-content').querySelectorAll('.insight-chip')].find(b=>b.innerText.includes('护旗援护'));check(chip,'missing chip');chip.click();
 if(advanced){check(chip.innerText.includes('援护 2 人'),'caster actual protected count');check($('inspector-content').querySelector('.insight-detail:not([hidden])').innerText.includes('当前援护'),'caster detail');}
 if(advanced&&innerWidth<700){openInspector('unit',a.id);$('unit-inspector-nav').querySelector('[data-unit-section="battle"]').click();[...$('inspector-content').querySelectorAll('.insight-chip')].find(b=>b.innerText.includes('护旗援护')).click();}
view.resize();view.focus(at);view.camera.scale=18;view.clampCamera();$('toast').hidden=true;
view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let n=0;for(let i=0;i<data.length;i+=400)if(data[i]+data[i+1]+data[i+2]>10)n++;check(n>100,'map blank');
pre.textContent=JSON.stringify({ok:true,impl,advanced,states,snapshotHash:hash(snapshot),natural:hash(natural),cards:S.cardCatalog().length,castEvents,ready,until,guarded,second,dead,retreat,far,water,stun,expired,hostile,version:JSON.parse(snapshot).version,roundtrip:true,mapPixels:n,chip:chip.innerText,recipientChip:recipientChip?.innerText});
}catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},80))};
for(const [name,file] of [['before',path.join(process.env.SHANHE_BASE,'山河列传.html')],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="status-proof-'+name+'">');
 const exportLine='  root.ShanheWorldConflict = {';A.equal(h.split(exportLine).length,2);h=h.replace(exportLine,'  root.__WorldBattleProof=WorldBattle;\n'+exportLine);
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync(path.join('验收','status-'+name+'.html'),h);
}
