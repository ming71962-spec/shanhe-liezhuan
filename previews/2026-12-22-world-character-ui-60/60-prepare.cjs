const fs=require('fs'),vm=require('vm'),path=require('path'),A=require('assert/strict');
const hook=function(){
 addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='registry-proof';pre.hidden=true;document.body.append(pre);
 try{
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const W=S.settlementSim;
 const hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 const reject=(fn)=>{try{fn();return false}catch(e){return e instanceof TypeError}};
 const storage=()=>JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]));
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world),naturalRestored=S.serialize(S.restore(natural));
 const canonical=o=>Array.isArray(o)?o.map(canonical):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canonical(o[k])])):o;check(finite(JSON.parse(natural))&&JSON.stringify(canonical(JSON.parse(natural)))===JSON.stringify(canonical(JSON.parse(naturalRestored))),'natural normalized roundtrip');
 const camp=world.camps.find(x=>x.formed)||world.camps[0];
 const catalog=S.cardCatalog(),card=catalog.find(c=>c.tier>=3&&c.key&&c.skills?.length);
 const catalogHash=hash(JSON.stringify(catalog)),arenaHash=hash(JSON.stringify(window.ShanheAbilities.ABILITIES));
 check(camp&&card,'fixture not found');
 const hero=W.makeUnit(world,{...window.ShanheAbilities.arenaCard(card),id:world.nextCard++},camp.p,null,camp.id);
 openInspector('unit',hero.id);
 const I=window.ShanheWorldAbilities,M=window.ShanheMiniGames;
 const isNew=Boolean(I&&M),actions={};
 if(isNew){
  check(I.list().length===0&&M.list().length===0&&!document.querySelector('.insight-reserved'),'production has fictional skills');
  const worldBefore=S.serialize(world),diskBefore=storage(),key=hero.card.key;
  const single={id:'world:proof-single',kind:'single',name:'验收占位甲',description:'仅测试注册，不会实际发动',icon:'strength',trigger:'on-hit',target:'enemy',clock:'battle-seconds',cooldown:2,radius:3,visual:'proof-flash'};
  actions.rejected=[reject(()=>I.register({...single,id:'arena:fake'},[key])),reject(()=>I.register({...single,kind:'other'},[key])),reject(()=>I.register({...single,clock:null},[key])),reject(()=>I.register({...single,radius:-1},[key])),reject(()=>I.register({...single,execute:()=>0},[key])),reject(()=>I.register(single,[3]))];
  check(actions.rejected.every(Boolean)&&I.list().length===0,'failed validation');
  const keys=[key];const def=I.register(single,keys);single.name='修改原定义';keys.push('unrelated');check(def.name==='验收占位甲'&&def.cardKeys.length===1&&Object.isFrozen(def)&&Object.isFrozen(def.cardKeys),'mutable definition');
  I.register({id:'world:proof-summon',kind:'summon',name:'验收占位乙',description:'仅测试召唤描述',clock:'world-ticks',duration:10,target:'self'},[key]);
  I.register({id:'world:proof-aura',kind:'aura',name:'验收占位丙',description:'仅测试增益描述',target:'allies',radius:5},[key]);
  I.register({id:'world:proof-building',kind:'building',name:'验收占位丁',description:'仅测试建筑描述',target:'tile',blueprint:'proof-building'},[key]);
  check(reject(()=>I.register(single,[key]))&&I.list().length===4&&I.resolve({key:'unrelated'}).length===0&&I.get('world:not-registered')===null,'lookup and duplicate');
  check(Object.isFrozen(I.resolve(hero.card))&&I.resolve(hero.card).length===4,'read-only resolution');
  const miniSpec={id:'mini:proof',name:'验收占位小游戏',description:'仅接口验证',modes:['solo','pve','pvp']};const mini=M.register(miniSpec);miniSpec.modes.push('unknown');
  check(mini.modes.length===3&&Object.isFrozen(mini)&&Object.isFrozen(mini.modes)&&Object.isFrozen(M.list())&&mini.rewardStatus==='unconfigured'&&M.get('mini:unknown')===null,'minigame metadata');
  check(reject(()=>M.register(miniSpec))&&reject(()=>M.register({id:'mini:bad',name:'bad',description:'bad',modes:['invalid']}))&&M.list().length===1,'invalid minigame');
  renderInspector();
  const buttons=[...document.querySelectorAll('.insight-reserved [data-unit-detail]')];
  check(buttons.length===4,'UI not resolved');
  actions.details=[];
  for(const button of buttons){const key=button.dataset.unitDetail;const current=[...document.querySelectorAll('[data-unit-detail]')].find(x=>x.dataset.unitDetail===key);current.click();const text=document.querySelector('.insight-reserved .insight-detail:not([hidden])')?.innerText??'';check(text.includes('尚未接入战斗'),'metadata marked as active');actions.details.push(text)}
  check(S.serialize(world)===worldBefore&&storage()===diskBefore,'metadata changed simulation or storage');
  actions.modeCount=mini.modes.length;actions.namespace=mini.saveNamespace;
 }
 S.advance(world,8);renderInspector();
 const raw=S.serialize(world),restored=S.restore(raw),normalized=S.serialize(restored);
 check(finite(JSON.parse(raw))&&finite(JSON.parse(normalized))&&restored.tick===20,'v13 roundtrip');
 const diffs=[];function diff(a,b,path=''){if(a===b)return;if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)]))diff(a[k],b[k],path+'/'+k);}else if(diffs.length<30)diffs.push(path)}diff(JSON.parse(raw),JSON.parse(normalized));
 check(catalogHash===hash(JSON.stringify(S.cardCatalog()))&&arenaHash===hash(JSON.stringify(window.ShanheAbilities.ABILITIES)),'public data mutation');
 pre.textContent=JSON.stringify({ok:true,isNew,naturalHash:hash(natural),rawHash:hash(raw),normalizedHash:hash(normalized),diffs,actions,cards:catalog.length,tick:world.tick,version:JSON.parse(raw).version});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
 },80))
};
for(const [name,file] of [['before',path.join(process.env.SHANHE_BASE,'山河列传.html')],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="extension-contract-proof-'+name+'">').replace('<head>','<head><script>requestAnimationFrame=()=>0;</script>');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync(path.join('验收',name+'.html'),h);
}