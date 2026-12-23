const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 const validate=(w,label)=>{const raw=S.serialize(w);ck(finite([w.units,w.camps,w.history,w.events,w.warState]),'finite '+label);ck(JSON.stringify(canon(JSON.parse(raw)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(raw))))),'v13 '+label);return raw;};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const natural=S.serialize(world),catalogue=hash(JSON.stringify(S.cardCatalog())),enabled=typeof O.favoriteDirectory==='function';
 const dry=q=>W.safeWalk(world.map,q)&&!S.isWater(world.map.tiles[q]);
 const p=Array.from(world.map.tiles).findIndex((t,p)=>S.xOf(p)>14&&S.xOf(p)<S.WIDTH-15&&S.yOf(p)>10&&S.yOf(p)<S.HEIGHT-10&&Array.from({length:7},(_,i)=>p+i-3).every(q=>[-2,-1,0,1,2].every(j=>dry(q+j*S.WIDTH)&&!world.map.resource[q+j*S.WIDTH]&&world.map.tiles[q+j*S.WIDTH]!==S.T.forest)));
 ck(p>=0,'natural land');const template=S.cardCatalog().find(x=>x.tier>=3&&root.ShanheAbilities.arenaCard(x).abilities.includes('summon'));ck(template,'real card');
 const card={...structuredClone(template),id:world.nextCard++};world.cards.push(card);const hero=S.deploy(world,card.id,p);ck(hero?.favorite,'actual public deployment starred');
 const who=hero.id,entry=world.events.find(e=>e.unit===who&&e.type==='投放');ck(entry?.at===p,'real deployment event');const [camp]=world.camps.filter(c=>c.formed);W.moveMember(world,hero,camp.id);
 // Controlled position change only; no fabricated event.
 hero.p=hero.previous=hero.priorTile=p+3;const aliveRaw=validate(world,'alive'),checks={};
 function draw(){window.__qaPins=[];const pins=activeContactFocus();view.render({now:performance.now(),speed:0,accumulator:0,selected,following,contactFocus:pins,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});return pins;}
 function openLife(u){view.setWorld(world);view.resize();view.focus(u.p);view.camera.scale=22;view.clampCamera();openInspector('unit',u.id);jumpUnitSection('life');draw();}
 openLife(hero);
 const row=$('inspector-content').querySelector('[data-chronicle-entry="'+entry.sequence+'"]');
 ck(row,'actual biography entry');const button=enabled?row.querySelector('[data-history-site]'):row.querySelector('[data-event]');ck(button,'actual event button');button.click();
 if(enabled){
   ck(!selected&&view.camera.x===S.xOf(p)+.5&&view.camera.y===S.yOf(p)+.5,'historic site exactly');
   const pins=draw();ck(pins?.length===1&&pins[0].p===p&&pins[0].historical,'fixed history pin');ck(window.__qaPins.some(x=>x.p===p&&x.caption==='史迹 · 投放'),'actual rendered pin');checks.site={p,pins,trace:window.__qaPins};
   ck(O.historySite(world,entry.sequence,who).p===p&&!O.historySite(world,entry.sequence,who+999),'wrong subject refused');
   $('battle-return').click();ck(selected?.id===who&&view.camera.x===S.xOf(hero.p)+.5,'return prior person/camera');checks.return=true;
 }else ck(view.camera.x===S.xOf(hero.p)+.5,'old jumps current person, not history');
 const liveLocation=hero.p;ck(W.killUnit(world,hero,'逝世','走完了一生。'),'actual death');const death=world.events.find(e=>e.unit===who&&e.type==='逝世');ck(death?.at===liveLocation&&hero.favorite&&!hero.alive,'real death event');
 const deadRaw=validate(world,'dead');showFavorites();
 const favoriteText=$('dialog-body').innerText,deadButton=$('dialog-body').querySelector('[data-track="'+who+'"]');
 if(enabled){
  const dir=O.favoriteDirectory(world);ck(dir.deceased.some(u=>u.id===who)&&!dir.living.some(u=>u.id===who)&&!O.mapMarkers(world).favorites.some(u=>u.id===who),'real directory not map marker');
  ck(deadButton&&favoriteText.includes('故人列传'),'deceased visible');deadButton.click();ck(selected?.id===who&&!following,'opens dead life no follow');ck($('inspector-content').innerText.includes('走完了一生'),'real death entry');checks.dead=true;
  const deathButton=$('inspector-content').querySelector('[data-history-site="'+death.sequence+'"]');ck(deathButton,'death site');deathButton.click();ck(draw()[0].p===liveLocation&&window.__qaPins.some(x=>x.p===liveLocation),'actual death place');checks.deathSite=liveLocation;
  replaceWorld(S.restore(deadRaw),0,false);const restored=S.personAt(world,who);ck(!restored.alive&&restored.favorite&&O.favoriteDirectory(world).deceased.some(u=>u.id===who),'old v13 restores');showFavorites();ck($('dialog-body').querySelector('[data-track="'+who+'"]'),'restored directory');
  checks.restore=true;
 }else ck(!deadButton,'old drops dead starred');
 checks.favoriteText=favoriteText;
 ck(hash(JSON.stringify(S.cardCatalog()))===catalogue,'catalogue');
 function shot(mode){document.querySelectorAll('dialog[open]').forEach(d=>d.close());replaceWorld(S.restore(mode==='dead'?deadRaw:aliveRaw),0,false);const u=S.personAt(world,who);openLife(u);if(mode==='dead')showFavorites();else if(mode==='site'&&enabled){$('inspector-content').querySelector('[data-history-site="'+entry.sequence+'"]').click();draw();}}
 window.__showBattle=()=>shot('site');window.__showOwner=()=>shot('dead');window.__showFollow=()=>shot('life');shot('dead');
 pre.textContent=JSON.stringify({ok:true,enabled,natural:hash(natural),who,name:hero.card.name,entry,death,current:liveLocation,alive:hash(aliveRaw),dead:hash(deadRaw),checks,cards:S.cardCatalog().length,catalogue});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [['before',process.argv[2]],['after',process.argv[3]]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="history211-'+mode+'">');
 if(mode==='after'){const marker='ctx.fillStyle=pin.ink;ctx.fillText(pin.caption,box.x,box.y+.5);';A.equal(h.split(marker).length,2);h=h.replace(marker,marker+'if(pin.historical)window.__qaPins?.push({p:pin.p,caption:pin.caption,x,y});');}
 h=h.replace('  function flashNews(){',()=> '('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}
