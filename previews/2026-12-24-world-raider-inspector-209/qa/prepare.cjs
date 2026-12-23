const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,C=root.ShanheWorldConflict,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 const validate=(w,label)=>{const raw=S.serialize(w);ck(finite([w.units,w.camps,w.raids,w.warState]),'finite '+label);ck(JSON.stringify(canon(JSON.parse(raw)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(raw))))),'v13 '+label);return raw;};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=S.serialize(world),catalogue=hash(JSON.stringify(S.cardCatalog())),enabled=typeof view.pickRaider==='function',cases={},shots=[];
 const dry=q=>W.safeWalk(world.map,q)&&!S.isWater(world.map.tiles[q]);
 const p=Array.from(world.map.tiles).findIndex((t,p)=>S.xOf(p)>14&&S.xOf(p)<S.WIDTH-15&&S.yOf(p)>10&&S.yOf(p)<S.HEIGHT-10&&Array.from({length:7},(_,i)=>p+i-3).every(q=>[-2,-1,0,1,2].every(j=>dry(q+j*S.WIDTH)&&!world.map.resource[q+j*S.WIDTH]&&world.map.tiles[q+j*S.WIDTH]!==S.T.forest)));
 ck(p>=0,'natural land');
 const draw=()=>{window.__qaDraw=[];view.render({now:2000,speed:0,accumulator:0,selected,following,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});};
 function show(){closeInspector();view.setWorld(world);view.resize();view.focus(p);view.camera.scale=38;view.clampCamera();draw();}
 const screen=(x,y)=>{const r=canvas.getBoundingClientRect();return {x:r.width/2+(x/8-view.camera.x)*view.camera.scale,y:r.height/2+(y/8-view.camera.y)*view.camera.scale};};
 function clickAt(x,y){const l=screen(x,y);tool=null;selectedCard=null;attackPicker=null;mapClick(view.tileAt(l.x,l.y),l);return selected?{...selected}:null;}
 function pickActual(){for(const a of window.__qaDraw){if(!enabled){return {key:a.key,selected:clickAt(a.px+4,a.py+3)};}const rec=window.__qaRecords.get(a.key);if(!rec)continue;
  for(let yy=1;yy<8;yy+=.5)for(let xx=1;xx<7;xx+=.5){const x=rec.px+xx,y=rec.py+yy,l=screen(x,y);if(!window.__qaMask(rec,x,y)||view.pickRaider(l.x,l.y)?.id!==a.key)continue;const selected=clickAt(x,y);if(selected?.kind==='raider'&&selected.id===a.key)return {key:a.key,selected};}}
 throw Error('no actual raider selection '+window.__qaDraw.length);}
 function fixture(active){
  replaceWorld(S.restore(natural),0,false);world.raids=[];world.recruits=[];world.warState=null;world.boats=[];world.laws.armies=false;world.laws.hunger=false;
  const camp=world.camps.find(c=>c.formed),raid=C.spawnRaid(world,p,camp,4,active);ck(raid?.people.length===4,'real spawn');
  if(active){const defender=S.members(world,camp).find(x=>S.ageOf(world,x)>=18&&!x.legend);W.interrupt(world,defender);defender.p=defender.previous=defender.priorTile=p+1;defender.insideBuilding=null;defender.trip=null;defender.embarked=null;defender.hp=defender.maxHp;
   world.tick++;world.thrownItems=world.thrownItems.filter(i=>world.tick-i.at<S.throwLife);C.tick(world);ck(C.visual(world)?.units.some(u=>u.role==='raider'&&u.hp>0),'real active actors');}
  const raw=validate(world,'raid '+active);show();ck(window.__qaDraw.length>0,'painted');const clicked=pickActual();const checks={};
  if(enabled){const info=C.raiderReadout(world,clicked.key);ck(info&&info.hp===raid.people.find(u=>u.key===clicked.key).hp,'true HP');const text=$('inspector-content').innerText;ck(text.includes('独立流寇')&&text.includes('同队成员')&&text.includes(camp.name),'real detail');checks.text=text;
    const roster=$('inspector-content').querySelectorAll('[data-raider-key]');ck(roster.length===info.roster.length,'roster');const next=[...roster].find(b=>!b.disabled);next.click();ck(selected?.id===next.dataset.raiderKey,'roster actual selection');
    $('inspector-content').querySelector('[data-inspect=follow-raider]').click();ck(following,'follow button');draw();const tracked=world.raids[0].people.find(u=>u.key===selected.id),rec=window.__qaRecords.get(tracked.key),l=screen(rec.px+4,rec.py+4),free=$('inspector').getBoundingClientRect().left-canvas.getBoundingClientRect().left;ck(l.x<free,'follow visible '+l.x+'/'+free);checks.follow={x:l.x,free};
    replaceWorld(S.restore(raw),0,false);show();const re=pickActual();ck(re.selected?.kind==='raider','restored click');checks.restore=C.raiderReadout(world,re.key).state;shots.push({raw,key:re.key});
    const r=window.__qaRecords.get(re.key),l0=screen(r.px-8,r.py-8);ck(view.pickRaider(l0.x,l0.y)?.id!==re.key,'blank rejection');world.raids[0].people.find(u=>u.key===re.key).hp=0;renderInspector();ck(!selected&&$('inspector').hidden&&!C.raiderReadout(world,re.key),'dead closes');ck(view.pickRaider(...Object.values(screen(r.px+4,r.py+3)))?.id!==re.key,'stale click rejected');checks.dead=true;
    const remain=world.raids[0].people.find(u=>u.hp>0);openInspector('raider',remain.key);world.raids[0].ends=S.dayOf(world);renderInspector();ck(!selected&&!C.raiderReadout(world,remain.key),'expired closes');checks.expired=true;
  }else ck(clicked.selected?.kind!=='raider','old gap');
  cases[active?'active':'idle']={hash:hash(raw),clicked,checks};
 }
 fixture(false);fixture(true);
 ck(hash(JSON.stringify(S.cardCatalog()))===catalogue,'catalogue unchanged');
 function shot(i){if(!enabled)return;const o=shots[i];replaceWorld(S.restore(o.raw),0,false);show();openInspector('raider',o.key);draw();}
 window.__showBattle=()=>shot(1);window.__showOwner=()=>shot(0);window.__showFollow=()=>{shot(1);$('inspector-content').querySelector('[data-inspect=follow-raider]').click();draw();};if(enabled)shot(0);
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),p,enabled,cases,version:13,cards:S.cardCatalog().length,catalogue});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [['before',process.argv[2]],['after',process.argv[3]]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="raider209-'+mode+'">');
 h=h.replace('recordCombatBody(actor,x+dx,y+dy);','recordCombatBody(actor,x+dx,y+dy);if(actor.role===\'raider\')window.__qaDraw?.push({key:actor.key,px:x+dx,py:y+dy});');
 if(mode==='before'){h=h.replace("else if(entry.kind==='raider')drawResident(ctx,entry.x,entry.py,'#e29a7b',{weapon:'sword',shield:false});","else if(entry.kind==='raider'){drawResident(ctx,entry.x,entry.py,'#e29a7b',{weapon:'sword',shield:false});window.__qaDraw?.push({key:'idle',px:entry.x,py:entry.py});}");}
 else{h=h.replace('visibleRaiders.set(unit.key,','window.__qaDraw?.push({key:unit.key,px:x,py:y});visibleRaiders.set(unit.key,');h=h.replace('    function pickRaider(px,py){','    window.__qaRecords=visibleRaiders;window.__qaMask=residentPixelAt;\n    function pickRaider(px,py){');}
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}
