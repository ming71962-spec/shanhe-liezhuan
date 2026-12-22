const fs=require('fs'),vm=require('vm'),path=require('path'),A=require('assert/strict');
const hook=function(){
 addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='nav-proof';pre.hidden=true;document.body.append(pre);
 try{
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const W=S.settlementSim,K=window.ShanheKingdoms;
 const hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const canonical=o=>Array.isArray(o)?o.map(canonical):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canonical(o[k])])):o;
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world),nr=S.serialize(S.restore(natural));check(finite(JSON.parse(natural))&&JSON.stringify(canonical(JSON.parse(natural)))===JSON.stringify(canonical(JSON.parse(nr))),'natural restore');
 const ordinary=world.units.find(x=>x.alive),camp=world.camps.find(x=>x.formed)||world.camps[0];
 const catalog=S.cardCatalog(),card=catalog.find(c=>c.tier>=3&&c.skills?.length);
 const hero=W.makeUnit(world,{...window.ShanheAbilities.arenaCard(card),id:world.nextCard++},camp.p,null,camp.id);
 hero.legend='传奇豪杰';hero.level=8;hero.kills=8;K.foundRelic(world,hero);
 check(hero.gear.weapon?.relic,'not forged');openInspector('unit',hero.id);
 const panel=$('inspector'),body=$('inspector-content'),nav=$('unit-inspector-nav'),isNew=Boolean(nav&&!nav.hidden);
 const header=()=>panel.querySelector('header').getBoundingClientRect(),bounds=()=>panel.getBoundingClientRect();
 const rect=e=>e.getBoundingClientRect();
 const visible=e=>{const r=rect(e);return r.top>=header().bottom-2&&r.top<bounds().bottom-8};
 const actions={initialGearTop:rect(body.querySelector('[data-unit-detail="equip:weapon"]')).top,panelBottom:bounds().bottom};
 const snapshot=S.serialize(world);
 function detail(key){return body.querySelector('[data-unit-detail="'+key+'"]')}
 function click(key){detail(key).click();return body.querySelector('.insight-detail:not([hidden])')}
 function jump(key){nav.querySelector('[data-unit-section="'+key+'"]').click()}
 if(isNew){
  check(nav.querySelectorAll('button').length===5,'nav size');
  actions.navWidths=[...nav.querySelectorAll('button')].map(b=>rect(b).width);
  actions.navHeight=rect(nav.querySelector('button')).height;check(actions.navHeight>=44,'small nav');check($('inspector-kind').textContent===hero.card.name,'missing focused name');
  jump('equip');actions.gearVisible=visible(detail('equip:weapon'));check(actions.gearVisible,'gear not visible');
  const gear=click('equip:weapon');actions.detailVisible=visible(gear);check(actions.detailVisible&&gear.innerText.includes(hero.gear.weapon.name),'detail not visible');
  const scroll=panel.scrollTop;rememberNewsOrigin(true);closeInspector();openInspector('unit',ordinary.id);returnToObservation();
  actions.restored=Boolean(body.querySelector('.insight-detail:not([hidden])')?.innerText.includes(hero.gear.weapon.name));
  actions.scrollDifference=Math.abs(panel.scrollTop-scroll);check(actions.restored&&actions.scrollDifference<=2,'return position or detail');
  check(S.serialize(world)===snapshot,'UI changed simulation');
  S.advance(world,1);renderInspector();actions.afterTick=body.querySelector('[data-unit-detail="equip:weapon"]').getAttribute('aria-expanded');check(actions.afterTick==='true','tick lost scope');
  body.querySelector('.insight-detail-close').click();check(!body.querySelector('.insight-detail:not([hidden])')&&visible(detail('equip:weapon')),'close not visible');
  jump('life');actions.lifeVisible=visible(body.querySelector('.biography'));check(actions.lifeVisible,'life not visible');
  openInspector('camp',camp.id);check(nav.hidden,'nav leaked to camp');openInspector('unit',hero.id);
  jump('battle');const ability=click('ability:0');check(visible(ability),'skill detail hidden');
  actions.battleVisible=visible(ability);actions.stickyName=$('inspector-kind').textContent;check(actions.stickyName===hero.card.name,'sticky name');actions.horizontalOverflow=panel.scrollWidth>panel.clientWidth+1;
  check(!actions.horizontalOverflow,'horizontal overflow');
 }else{
  click('equip:weapon');actions.detailVisible=visible(body.querySelector('.insight-detail:not([hidden])'));
  check(S.serialize(world)===snapshot,'old UI changed simulation');
  S.advance(world,1);renderInspector();
  panel.scrollTop=0;
 }
 const raw=S.serialize(world),restored=S.serialize(S.restore(raw));
 check(finite(JSON.parse(raw))&&JSON.stringify(canonical(JSON.parse(raw)))===JSON.stringify(canonical(JSON.parse(restored))),'controlled v13');
 $('toast').hidden=true;view.resize();view.focus(hero.p);view.camera.scale=12;view.clampCamera();
 view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let nonblack=0;for(let i=0;i<data.length;i+=400)if(data[i]+data[i+1]+data[i+2]>10)nonblack++;
 check(nonblack>100,'no real map pixels');
 actions.mapPixels=nonblack;
 pre.textContent=JSON.stringify({ok:true,isNew,actions,naturalHash:hash(natural),rawHash:hash(raw),normalizedHash:hash(restored),cards:catalog.length,tick:world.tick,version:JSON.parse(raw).version});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
 },80))
};
for(const [name,file] of [['before',path.join(process.env.SHANHE_BASE,'山河列传.html')],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="nav-proof-'+name+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync(path.join('验收',name+'.html'),h);
}