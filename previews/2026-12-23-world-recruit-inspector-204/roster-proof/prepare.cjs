const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,C=root.ShanheWorldConflict,K=root.ShanheKingdoms,api=root.ShanheWorldAbilities,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 const validate=(w,label)=>{const raw=S.serialize(w);ck(finite([w.units,w.camps,w.recruits,w.warState]),'finite '+label);const old=canon(JSON.parse(raw)),newVal=canon(JSON.parse(S.serialize(S.restore(raw)))); const diff=(a,b,k='')=>{if(a===b)return null;if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const x of new Set([...Object.keys(a),...Object.keys(b)])){const d=diff(a[x],b[x],k+'.'+x);if(d)return d;}return null;}return [k,a,b]};if(JSON.stringify(old)!==JSON.stringify(newVal))throw Error('v13 '+label+' '+JSON.stringify(diff(old,newVal)));return raw;};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=S.serialize(world),catalogue=hash(JSON.stringify(S.cardCatalog()));
 const dry=q=>W.safeWalk(world.map,q)&&!S.isWater(world.map.tiles[q]);
 const p=Array.from(world.map.tiles).findIndex((t,p)=>S.xOf(p)>14&&S.xOf(p)<S.WIDTH-15&&S.yOf(p)>10&&S.yOf(p)<S.HEIGHT-10&&Array.from({length:7},(_,i)=>p+i-3).every(q=>[-2,-1,0,1,2].every(j=>dry(q+j*S.WIDTH)&&!world.map.resource[q+j*S.WIDTH]&&world.map.tiles[q+j*S.WIDTH]!==S.T.forest)));
 ck(p>=0,'real open natural land');const cases={},shots=[];const enabled=typeof view.pickRecruit==='function';
 const template=S.cardCatalog().find(x=>x.tier>=3&&root.ShanheAbilities.arenaCard(x).abilities.includes('summon'));ck(template,'real public commander template');
 const spiritKey='fixture:inspect-spirit';api.register({id:'world:inspect-spirit-test',kind:'summon',name:'纸甲灵卫（测试原型）',description:'真实战斗临时召唤',icon:'spirit-guard',target:'allies',clock:'battle-seconds',cooldown:18,duration:8,radius:3.5,implementation:'spirit-guard'},[spiritKey]);
 function scenario(spirit){
  replaceWorld(S.restore(natural),0,false);const [ca,cb]=world.camps.filter(c=>c.formed);
  world.laws.hunger=false;world.laws.armies=false;world.warState=null;world.recruits=[];world.raids=[];world.boats=[];world.relations={};
  const start=p-1,oppP=p+1;
  let card=spirit?{...W.makeCard(world,3),key:spiritKey,abilities:['brace']}:{...structuredClone(template),id:world.nextCard++};
  if(spirit)card.name='灵卫测试名将';
  world.cards.push(card);const caster=S.deploy(world,card.id,start);ck(caster?.legend,'actual deployed founder');
  W.moveMember(world,caster,ca.id);
  const enemy=S.members(world,cb).find(x=>S.ageOf(world,x)>=18&&!x.legend);ck(enemy,'actual opposing adult');
  for(const [u,at] of [[caster,start],[enemy,oppP]]){
    W.interrupt(world,u);u.p=u.previous=u.priorTile=at;u.insideBuilding=null;u.trip=null;u.embarked=null;u.guard=null;u.quarrel=null;u.attackTarget=null;u.inCombat=false;u.marching=false;u.militia=false;u.hp=u.maxHp;
  }
  ck(caster.camp===ca.id&&S.commandAttack(world,caster.id,enemy.id)===null,'actual manual battle order');
  const residents=world.units.length,startClock=world.warClock;let ticks=0,events=[];
  for(;ticks<10;ticks++){world.tick++;world.thrownItems=world.thrownItems.filter(item=>world.tick-item.at<S.throwLife);C.tick(world);const v=C.visual(world);for(const e of v?.effects??[])if(!events.includes(e))events.push(e);if(world.recruits.some(u=>spirit?u.spiritDesign==='spirit-guard':!u.spiritDesign))break;}
  const recruits=world.recruits.filter(u=>spirit?u.spiritDesign==='spirit-guard':!u.spiritDesign);
  ck(recruits.length===(spirit?2:8)&&world.units.length===residents,'actual temporary roster '+spirit+' '+recruits.length+' '+events.map(e=>e.type));
  ck(events.some(e=>e.type===(spirit?'spiritBirth':'summon')),'actual cast event');
  const raw=validate(world,'live '+spirit),who=caster.id;
  function show(){
    view.setWorld(world);view.resize();view.focus(p);view.camera.scale=38;view.clampCamera();window.__qaDraw=[];
    view.render({now:2000,speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
    ck(window.__qaDraw.some(x=>x.role==='elite'),'actual painted temporary actors');
  }
  const clickAt=(x,y)=>{const rect=canvas.getBoundingClientRect();const local={x:rect.width/2+(x/8-view.camera.x)*view.camera.scale,y:rect.height/2+(y/8-view.camera.y)*view.camera.scale};tool=null;selectedCard=null;attackPicker=null;mapClick(view.tileAt(local.x,local.y),local);return {local,selected:selected?{...selected}:null};};
  const pickActual=()=>{
    for(const a of window.__qaDraw.filter(a=>a.role==='elite')){
      if(!enabled){const r=clickAt(a.px+4,a.py+3);return {key:a.key,...r};}
      const rec=window.__qaRecords.get(a.key);if(!rec)continue;
      for(let yy=1;yy<8;yy+=.5)for(let xx=1;xx<7;xx+=.5){
        const x=rec.px+xx,y=rec.py+yy,rect=canvas.getBoundingClientRect();
        if(!window.__qaMask(rec,x,y))continue;
        const local={x:rect.width/2+(x/8-view.camera.x)*view.camera.scale,y:rect.height/2+(y/8-view.camera.y)*view.camera.scale};
        if(view.pickRecruit(local.x,local.y)?.id!==a.key)continue;
        const result=clickAt(x,y);
        if(result.selected?.kind==='recruit'&&result.selected.id===a.key)return {key:a.key,...result};
      }
    }
    throw Error('no exact selectable recruit');
  };
  show();const clicked=pickActual();let ui=null,checks={};
  if(enabled){
    const rec=C.recruitReadout(world,clicked.key),text=$('inspector-content').innerText;
    ck(rec&&text.includes(rec.name)&&text.includes(caster.card.name)&&text.includes('剩余存在时间')&&text.includes('临时召唤战斗单位'),'actual inspector');
    ck(rec.hp===recruits.find(u=>u.key===clicked.key).hp&&rec.ownerId===who,'matches authoritative data');
    ui={text,detail:$('inspector-content').querySelector('[data-recruit-detail]')?.dataset.recruitDetail,rank:rec.rank,weapon:rec.weapon,remaining:rec.remaining,attrs:rec.attrs,hp:rec.hp};
    $('inspector-content').querySelector('[data-inspect="follow-recruit"]').click();ck(following,'actual follow button');
    view.render({now:2020,speed:0,accumulator:0,selected,following,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
    const model=world.warState.actors[clicked.key],rect0=canvas.getBoundingClientRect(),panel=$('inspector').getBoundingClientRect(),screenX=rect0.width/2+(model.x-view.camera.x)*view.camera.scale;
    checks.follow={x:view.camera.x,y:view.camera.y,actorX:model.x,actorY:model.y,screenX,free:panel.left-rect0.left};ck(Math.abs(view.camera.y-model.y)<.01,'actual vertical tracking');
    $('inspector-content').querySelector('[data-person="'+who+'"]').click();ck(selected?.kind==='unit'&&selected.id===who,'owner link');checks.owner=true;
    const roster=$('inspector-content').querySelector('[data-active-recruits]');
    checks.roster=roster?.querySelectorAll('button[data-recruit-key]').length??0;
    if(roster){
      ck(checks.roster===recruits.length&&screenX<panel.left-rect0.left,'actual roster and compact follow visibility');
      if(!spirit){
        const chip=[...$('inspector-content').querySelectorAll('[data-unit-detail]')].find(b=>b.textContent.includes('集结精锐'));
        ck(chip,'actual ability chip');chip.click();
        const desc=$('inspector-content').innerText;ck(desc.includes('当前可新增')&&desc.includes('至少有6个空位'),'live quota explanation');checks.quota=true;
      }
      const list=$('inspector-content').querySelector('[data-active-recruits]'),button=list.querySelector('button[data-recruit-key]'),selectedKey=button.dataset.recruitKey;button.click();ck(selected?.kind==='recruit'&&selected.id===selectedKey,'actual roster to recruit');
      checks.rosterLink=true;
    }
    // Draw the restored (not replayed) world and inspect the very same live entity.
    replaceWorld(S.restore(raw),0,false);show();const re=pickActual();ck(re.selected?.kind==='recruit','restored click');
    checks.restore={key:re.key,hp:C.recruitReadout(world,re.key).hp,remaining:C.recruitReadout(world,re.key).remaining};
    const activeKey=re.key,record=world.recruits.find(x=>x.key===activeKey);
    // Capture real game+panel before the expiry boundary.
    shots.push({kind:spirit?'spirit':'elite',raw:S.serialize(world),select:activeKey,p});
    const live=C.recruitReadout(world,activeKey);ck(live&&live.state.includes('快照'),'restored status');
    const center=window.__qaRecords.get(activeKey),rect=canvas.getBoundingClientRect();
    const empty={x:rect.width/2+((center.px-8)/8-view.camera.x)*view.camera.scale,y:rect.height/2+((center.py-8)/8-view.camera.y)*view.camera.scale};
    // A distant empty corner must not return the selected temporary unit.
    checks.empty=view.pickRecruit(empty.x,empty.y)?.id!==activeKey;
    ck(checks.empty,'empty corner');
    world.warClock=record.expires+.01;renderInspector();ck(!selected&&$('inspector').hidden&&!C.recruitReadout(world,activeKey),'expired closes without ghost');
    checks.expiry=true;
  } else ck(clicked.selected?.kind!=='recruit','baseline cannot pick temporary unit');
  cases[spirit?'spirit':'elite']={ticks:ticks+1,who,ownerName:caster.card.name,count:recruits.length,roster:recruits.map(x=>({key:x.key,hp:x.hp,owner:x.owner,expires:x.expires})),clock:world.warClock,startClock,raw:hash(raw),clicked,ui,checks};
 }
 scenario(false);scenario(true);
 ck(hash(JSON.stringify(S.cardCatalog()))===catalogue,'catalogue unchanged');
 function showShot(i){const obj=shots[i];if(!obj)return;replaceWorld(S.restore(obj.raw),0,false);view.setWorld(world);view.resize();view.focus(obj.p);view.camera.scale=38;view.clampCamera();openInspector('recruit',obj.select);view.render({now:2500,speed:0,accumulator:0,selected,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});}
 window.__showBattle=()=>showShot(0);window.__showOwner=()=>{showShot(0);const info=recruitAt(shots[0].select);openInspector('unit',info.ownerId);jumpUnitSection('battle');};window.__showFollow=()=>{showShot(0);const button=document.getElementById("inspector-content").querySelector('[data-inspect=follow-recruit]');button.click();view.render({now:2600,speed:0,accumulator:0,selected,following,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};if(enabled)showShot(0);
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),p,enabled,cases,version:13,cards:S.cardCatalog().length,catalogue});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [['before',process.argv[2]],['after',process.argv[3]]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="recruit204-'+mode+'">');
 const mark='recordCombatBody(actor,x+dx,y+dy);';A.equal(h.split(mark).length,2);h=h.replace(mark,mark+'window.__qaDraw?.push({key:actor.key,role:actor.role,px:x+dx,py:y+dy});');
 {const m='    function pickRecruit(px,py){';A.equal(h.split(m).length,2);h=h.replace(m,'    window.__qaRecords=visibleRecruits;window.__qaMask=residentPixelAt;\n'+m);}
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}