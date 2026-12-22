const fs=require('fs'),vm=require('vm'),path=require('path'),A=require('assert/strict');
const hook=function(){
 addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='atlas-proof';pre.hidden=true;document.body.append(pre);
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
 const actions={};
 const snapshot=S.serialize(world);
 function detail(key){return body.querySelector('[data-unit-detail="'+key+'"]')}
 function click(key){detail(key).click();return body.querySelector('.insight-detail:not([hidden])')}
 function jump(key){nav.querySelector('[data-unit-section="'+key+'"]').click()}
 const newAtlas=typeof INSIGHT_TRAITS!=='undefined';
 const glyph=el=>el.querySelector('svg path').getAttribute('d');
 const originalCard=hero.card,originalGear=hero.gear;
 const traits=['忠诚','重亲情','谨慎','好战','随和','勤勉','好奇','坚忍','乐观','独处','节俭','宽厚','勇敢','沉着','冒险'];
 const skills=['巧手','识果','耐劳','巧居','熟悉物产','巧作','百工巧作','治水营田','营造法度','纺具改良','渠田传习','千古一帝','孤军冒进','善猎'];
 const current=()=>body.querySelector('.insight-detail:not([hidden])');
 try{
  hero.card={...originalCard,temper:traits,skills,talents:[]};renderInspector();
  actions.traits=new Set([...body.querySelectorAll('.insight-temper .insight-chip')].map(glyph)).size;
  actions.skills=new Set([...body.querySelectorAll('.insight-talent .insight-chip')].map(glyph)).size;
  const gearIcons=[];
  const real=originalGear.weapon;check(real?.relic,'real relic required');
  for(const kind of ['长剑','战刀','长枪','长戈','重斧']){
   hero.gear={...originalGear,weapon:{...real,kind}};renderInspector();gearIcons.push(glyph(detail('equip:weapon')));
   click('equip:weapon');if(newAtlas)check(current().innerText.includes('实际战斗武器类型'),'gear rule missing');
   current().querySelector('.insight-detail-close').click();
  }
  actions.gear=new Set(gearIcons).size;
  hero.gear={...originalGear,weapon:null,armor:null};renderInspector();actions.empty=glyph(detail('equip:weapon'))!==glyph(detail('equip:armor'));
  if(newAtlas){
   check(actions.traits===15&&actions.skills===14&&actions.gear===5&&actions.empty,'duplicate icons');
   click('temper:5');check(current().innerText.includes('1.07')&&current().innerText.includes('1.08'),'diligent formula');current().querySelector('.insight-detail-close').click();
   click('temper:8');check(current().innerText.includes('未核实'),'unknown effect claimed');current().querySelector('.insight-detail-close').click();
   actions.iconWidth=parseFloat(getComputedStyle(detail('temper:5').querySelector('svg')).width);
   check(actions.iconWidth===32,'not integer scaling');actions.minButton=Math.min(...[...body.querySelectorAll('.insight-chip')].map(b=>rect(b).height));check(actions.minButton>=43,'small targets');
  }
 }finally{hero.card=originalCard;hero.gear=originalGear;renderInspector()}
 check(S.serialize(world)===snapshot,'inspecting altered simulation');
 S.advance(world,1);renderInspector();
 jump('equip');click('equip:weapon');check(current().innerText.includes(hero.gear.weapon.name),'real relic detail');actions.gearVisible=visible(current());
 if(newAtlas)check(actions.gearVisible,'new details hidden');
 actions.horizontalOverflow=panel.scrollWidth>panel.clientWidth+1;check(!actions.horizontalOverflow,'horizontal overflow');
 // Display controlled atlas only after serializing the authentic state below.
 const raw=S.serialize(world),restored=S.serialize(S.restore(raw));
 check(finite(JSON.parse(raw))&&JSON.stringify(canonical(JSON.parse(raw)))===JSON.stringify(canonical(JSON.parse(restored))),'controlled v13');
 $('toast').hidden=true;view.resize();view.focus(hero.p);view.camera.scale=12;view.clampCamera();
 view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let nonblack=0;for(let i=0;i<data.length;i+=400)if(data[i]+data[i+1]+data[i+2]>10)nonblack++;
 check(nonblack>100,'no real map pixels');
 actions.mapPixels=nonblack;

 pre.textContent=JSON.stringify({ok:true,isNew,newAtlas,actions,naturalHash:hash(natural),rawHash:hash(raw),normalizedHash:hash(restored),cards:catalog.length,tick:world.tick,version:JSON.parse(raw).version});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
 },80))
};
for(const [name,file] of [['before',path.join(process.env.SHANHE_BASE,'山河列传.html')],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="atlas-proof-'+name+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync(path.join('验收',name+'.html'),h);
}
