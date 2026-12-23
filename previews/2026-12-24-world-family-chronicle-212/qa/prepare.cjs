const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 const validate=(w,label)=>{const raw=S.serialize(w);ck(finite([w.units,w.camps,w.history,w.events,w.pairs,w.warState]),'finite '+label);ck(JSON.stringify(canon(JSON.parse(raw)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(raw))))),'v13 '+label);return raw;};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=S.serialize(world),catalogue=hash(JSON.stringify(S.cardCatalog())),first=world.pairs.find(p=>S.personAt(world,p.mother)?.alive&&S.personAt(world,p.father)?.alive);
 ck(first,'natural actual pair');const m=S.personAt(world,first.mother),f=S.personAt(world,first.father),rel=O.relatives(world,m),enabled=Object.hasOwn(rel,'spouse'),checks={};
 ck(m.spouse===f.id&&f.spouse===m.id,'actual reciprocal pair');
 function draw(){view.render({now:performance.now(),speed:0,accumulator:0,selected,following,contactFocus:activeContactFocus(),hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});}
 function openLife(u){view.setWorld(world);view.resize();view.focus(u.p);view.camera.scale=20;view.clampCamera();openInspector('unit',u.id);jumpUnitSection('life');draw();}
 openLife(m);
 if(enabled){ck(rel.spouse?.person===f&&rel.spouse.relation==='现任伴侣'&&rel.spouse.bonded===first.bonded,'actual spouse date');const row=$('inspector-content').querySelector('[data-family-tree]');ck(row?.innerText.includes('现任伴侣')&&row.innerText.includes(f.card.name),'actual spouse panel');const button=row.querySelector('[data-family-person="'+f.id+'"]');ck(button,'actual spouse link');button.click();ck(selected?.id===f.id,'spouse reverse link');$('battle-return').click();ck(selected?.id===m.id,'return reading');checks.pair=true;}else ck(!$('inspector-content').querySelector('[data-family-tree]'),'baseline spouse omitted');
 // Real ordinary world ticks on the natural map; protect provisioning/peace only in this isolated fixture.
 world.laws.oldAge=false;world.laws.disasters=false;world.laws.hunger=false;world.laws.armies=false;world.laws.diplomacy=false;world.laws.reproduction=true;
 for(const c of world.camps){c.store.food=Math.max(1000,c.store.food);c.store.wood=Math.max(100,c.store.wood);}
 const existing=new Set(world.units.map(u=>u.id));let ticks=0,child,event;
 for(;ticks<64;ticks++){S.advance(world);child=world.units.find(u=>!existing.has(u.id)&&u.parents?.length===2);if(child){event=world.events.find(e=>e.unit===child.id&&e.type==='出生');if(event)break;}}
 ck(child&&event,'actual birth within 64 ticks; pairs '+JSON.stringify(world.pairs)+' population '+world.units.length);const raw=validate(world,'natural birth'),mother=S.personAt(world,child.parents[0]),father=S.personAt(world,child.parents[1]);
 ck(mother&&father,'actual child parent IDs');const birthSequence=event.sequence,who=child.id,parents=child.parents.slice(),birthP=event.at;
 if(enabled){for(const parent of [mother,father]){const entries=O.personChronicle(world,parent),e=entries.find(e=>e.sequence===birthSequence);ck(e?.relatedChild===who&&e.at===birthP&&O.historySite(world,birthSequence,parent.id)?.p===birthP,'actual same birth in both parents');ck(entries.some(e=>e.type==='入世'||e.type==='投放'||e.type==='出生'&&!e.relatedChild),'own origin not lost');}
  ck(!O.historySite(world,birthSequence,999999),'unrelated denied');openLife(father);const item=$('inspector-content').querySelector('[data-chronicle-entry="'+birthSequence+'"]');
  ck(item?.innerText.includes('子女出生')&&item.innerText.includes(child.card.name),'actual father chronicle');
  const btn=item.querySelector('[data-family-person="'+who+'"]');ck(btn,'child linked');btn.click();ck(selected?.id===who,'actual child selected then parents');const tree=$('inspector-content').querySelector('[data-family-tree]');ck(tree.innerText.includes(mother.card.name)&&tree.innerText.includes(father.card.name),'actual parents');
  $('battle-return').click();ck(selected?.id===father.id,'parent return');$('inspector-content').querySelector('[data-history-site="'+birthSequence+'"]').click();ck(activeContactFocus()?.[0]?.p===birthP,'birth location from parent');checks.birth=true;
 }else{ck(!O.personChronicle(world,father).some(e=>e.sequence===birthSequence)&&!O.personChronicle(world,mother).some(e=>e.sequence===birthSequence),'baseline birth missing parent chronicle');}
 // Controls: generated residents using actual model parent IDs, not fake event records.
 const camp=S.reportCamp(world,mother.camp),sib=W.makeUnit(world,W.makeCard(world,0),child.p,parents,camp.id);
 const other=world.units.find(u=>u.alive&&u.id!==mother.id&&u.id!==father.id&&u.card.sex==='男'&&!u.parents);
 ck(other,'half sibling other parent');const half=W.makeUnit(world,W.makeCard(world,0),child.p,[mother.id,other.id],camp.id);
 if(enabled){const r=O.relatives(world,child);ck(r.siblings.some(s=>s.person===sib&&s.relation==='同父母')&&r.siblings.some(s=>s.person===half&&s.relation==='共享一位父母'),'exact shared parent classification');ck(!O.personChronicle(world,mother).some(e=>e.relatedChild===sib.id||e.relatedChild===half.id),'no invented birth event');checks.siblings=true;}
 const sibRaw=validate(world,'sibling fixtures');
 // Death is a real transition; no follow a departed person.
 ck(W.killUnit(world,father,'逝世','走完了一生。'),'actual father death');
 const deadRaw=validate(world,'deceased father');
 if(enabled){const r=O.relatives(world,mother);ck(r.spouse?.person===father&&!father.alive&&r.spouse.relation==='最后记录的伴侣','deceased spouse status');openLife(mother);const btn=$('inspector-content').querySelector('[data-family-tree] [data-family-person="'+father.id+'"]'),camera={...view.camera};ck(btn?.innerText.includes('卒于'),'actual deceased chip');btn.click();ck(selected?.id===father.id&&!following&&view.camera.x===camera.x&&view.camera.y===camera.y,'deceased link not false camera');checks.dead=true;
   replaceWorld(S.restore(deadRaw),0,false);const restored=S.personAt(world,mother.id),rr=O.relatives(world,restored);ck(rr.spouse?.person?.id===father.id&&!rr.spouse.person.alive&&O.personChronicle(world,restored).some(e=>e.sequence===birthSequence&&e.relatedChild===who),'restored family evidence');checks.restore=true;
 }
 ck(hash(JSON.stringify(S.cardCatalog()))===catalogue,'catalogue');
 function shot(which){document.querySelectorAll('dialog[open]').forEach(d=>d.close());replaceWorld(S.restore(which==='dead'?deadRaw:which==='sibs'?sibRaw:raw),0,false);const u=S.personAt(world,which==='sibs'?who:which==='dead'?mother.id:father.id);openLife(u);if(enabled&&which!=='birth')$('inspector-content').querySelector('[data-family-tree]')?.scrollIntoView({block:'center'});}
 window.__showBattle=()=>shot('dead');window.__showOwner=()=>shot('sibs');window.__showFollow=()=>shot('birth');shot('birth');
 pre.textContent=JSON.stringify({ok:true,enabled,natural:hash(natural),ticks:ticks+1,parents,child:who,childName:child.card.name,birth:event,initialPair:{mother:m.id,father:f.id,bonded:first.bonded},raw:hash(raw),sibs:hash(sibRaw),dead:hash(deadRaw),checks,cards:S.cardCatalog().length,catalogue});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [['before',process.argv[2]],['after',process.argv[3]]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="family212-'+mode+'">');
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}
