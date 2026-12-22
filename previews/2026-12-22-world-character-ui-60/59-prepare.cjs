const fs=require('fs'),vm=require('vm'),path=require('path'),A=require('assert/strict');
const hook=function(){
 addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='insight-proof';pre.hidden=true;document.body.append(pre);
 try{
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const W=S.settlementSim,K=window.ShanheKingdoms;
 const hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const raw=S.serialize(world);check(finite(JSON.parse(raw))&&S.restore(raw).tick===12,'natural restore');
 const ordinary=world.units.find(x=>x.alive),camp=world.camps.find(x=>x.formed)||world.camps[0];
 const catalog=S.cardCatalog(),card=catalog.find(c=>c.tier>=3&&c.skills?.length);
 check(ordinary&&camp&&card,'natural/hero fixture missing');
 const hero=W.makeUnit(world,{...window.ShanheAbilities.arenaCard(card),id:world.nextCard++},camp.p,null,camp.id);
 hero.legend='传奇豪杰';hero.level=8;hero.kills=8;K.foundRelic(world,hero);
 check(hero.gear.weapon?.relic,'not forged');openInspector('unit',hero.id);
 const body=document.querySelector('#inspector-content'),isNew=Boolean(body.querySelector('[data-unit-detail]'));
 let snapshot=S.serialize(world);
 const actions={};
 function click(key){const el=[...body.querySelectorAll('[data-unit-detail]')].find(b=>b.dataset.unitDetail===key);check(el,'missing '+key);el.click();return body.querySelector('.insight-detail:not([hidden])')?.innerText??''}
 if(isNew){
  check(body.querySelectorAll('.insight-attrs .insight-chip').length===6,'six stats');
  actions.attr=click('attr:0');check(actions.attr.includes('原卡基础')&&actions.attr.includes('原卡上限'),'attr detail');
  S.advance(world,1);renderInspector();snapshot=S.serialize(world);check(body.querySelector('[data-unit-detail="attr:0"]').getAttribute('aria-expanded')==='true','lost detail after real tick');
  actions.ability=click('ability:0');check(actions.ability.includes('状态'),'ability');
  actions.talent=click('talent:0');check(actions.talent.includes('信息来源'),'talent');
  actions.weapon=click('equip:weapon');check(actions.weapon.includes(hero.gear.weapon.name)&&actions.weapon.includes('历代持有者'),'relic provenance');
  actions.armor=click('equip:armor');check(actions.armor.includes('未装备'),'empty slot');
  click('equip:armor');check(!body.querySelector('.insight-detail:not([hidden])'),'close detail');
  click('attr:0');openInspector('unit',ordinary.id);check(!body.querySelector('.insight-detail:not([hidden])'),'detail leaked to other unit');
  openInspector('unit',hero.id);click('ability:0');
  const cardEl=body.querySelector('[data-unit-detail="attr:0"]');actions.hitSize=cardEl.getBoundingClientRect().height;
  const ins=document.querySelector('#inspector'),r=ins.getBoundingClientRect();
  actions.panel=[r.x,r.y,r.width,r.height];actions.viewport=[innerWidth,innerHeight];actions.horizontalOverflow=ins.scrollWidth>ins.clientWidth+1;
  check(actions.hitSize>=44&&!actions.horizontalOverflow,'touch or overflow');
  check(S.serialize(world)===snapshot,'UI mutated save');
  openInspector('unit',hero.id);document.querySelector('#inspector').scrollTop=0;
 }else{
  S.advance(world,1);renderInspector();snapshot=S.serialize(world);actions.oldSix=body.querySelectorAll('.inspect-grid span').length;actions.oldHP=body.querySelector('.bar-hp')?.getBoundingClientRect().top;check(S.serialize(world)===snapshot,'old UI mutated');
 }
 const save=S.serialize(world),restored=S.restore(save);const restoredHero=S.personAt(restored,hero.id);check(finite(JSON.parse(save))&&restored.tick===world.tick&&restoredHero?.card.name===hero.card.name&&restoredHero.hp===hero.hp&&restoredHero.gear.weapon?.name===hero.gear.weapon?.name,'v13 restore identity');const normalized=S.serialize(restored);check(finite(JSON.parse(normalized)),'restored finite');const diffs=[];function diff(a,b,path=''){if(a===b)return;if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)]))diff(a[k],b[k],path+'/'+k);}else if(diffs.length<30)diffs.push([path,a,b]);}diff(JSON.parse(save),JSON.parse(normalized));
 $('toast').hidden=true;view.resize();view.focus(hero.p);view.camera.scale=12;view.clampCamera();view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});pre.textContent=JSON.stringify({ok:true,isNew,actions,diffs,normalizedHash:hash(normalized),hero:hero.card.name,ability:hero.card.abilities,weapon:hero.gear.weapon.name,naturalHash:hash(raw),saveHash:hash(save),cards:catalog.length,tick:world.tick,version:JSON.parse(save).version});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
 },80))
};
for(const [name,file] of [['before',path.join(process.env.SHANHE_BASE,'山河列传.html')],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="unit-insight-proof-'+name+'">').replace('<head>','<head><script>requestAnimationFrame=()=>0;</script>');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync(path.join('验收',name+'.html'),h);
}