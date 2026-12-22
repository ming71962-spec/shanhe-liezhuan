const fs=require('fs'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='building-proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,B=root.ShanheSandbox,K=root.ShanheKingdoms,O=root.ShanheObservation;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const check=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world);check(eq(natural,S.serialize(S.restore(natural))),'natural restore');
 const impl=!!view.pickStructure,camp=world.camps.find(c=>c.formed),px=52,py=39,
 house=S.index(px,py),tower=S.index(px+6,py),field=S.index(px,py-5),mill=S.index(px-4,py-5),project=S.index(px-6,py),dock=S.index(px+12,py),sea=S.index(px+12,py+1);
 const naturalHouse=camp.buildings.find(b=>b.type==='house');
 function render(at,scale=18){view.focus(at);view.camera.scale=scale;view.clampCamera();view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});}
 const screen=(x,y)=>({x:(x-view.camera.x)*view.camera.scale+canvas.getBoundingClientRect().width/2,y:(y-view.camera.y)*view.camera.scale+canvas.getBoundingClientRect().height/2});
 function click(x,y){const q=screen(x,y);mapClick(view.tileAt(q.x,q.y),q);return q}
 const read=()=>({kind:selected?.kind??null,id:selected?.id??null,text:$('inspector').hidden?'':$('inspector-content').innerText});
 let normal=null;
 clearTool();
 if(naturalHouse&&impl){render(naturalHouse.p);const q=screen(S.xOf(naturalHouse.p)+.5,S.yOf(naturalHouse.p)+.25);normal=view.pickStructure(q.x,q.y);if(normal===naturalHouse.p){mapClick(view.tileAt(q.x,q.y),q);check(read().kind==='building','normal natural selection');}closeInspector();}
 // Controlled, separated real building fixtures, not a naturally developed city.
 for(let y=py-8;y<=py+8;y++)for(let x=px-9;x<=px+16;x++){const p=S.index(x,y);world.map.tiles[p]=x>=px+10&&y>py?S.T.sea:S.T.grass;world.map.road[p]=0;world.map.resource[p]=0;world.map.stock[p]=0;world.map.capacity[p]=0;world.map.fire[p]=0;}
 const h={p:house,type:'house',tier:2},t={p:tower,type:'watchtower',tier:1,hp:145},f={p:field,type:'field',tier:1,crop:8,mill},m={p:mill,type:'windmill',tier:1},d={p:dock,type:'dock',tier:1,sea};
 camp.buildings.push(h,t,f,m,d);camp.project={p:project,type:'barracks',tier:1,progress:0,materials:false,worker:null};camp.store.wood=0;camp.store.stone=0;camp.storeAt=house;
 function make(p){const card=W.makeCard(world,1);world.cards.push(card);const u=S.deploy(world,card.id,p);W.moveMember(world,u,camp.id);u.hp=u.maxHp=160;u.hungry=0;return u;}
 const tenant=make(house),worker=make(field),foreground=make(S.index(px,py+2));
 tenant.home=house;check(W.order(world,tenant,'homeRest',house),'home order');tenant.task.stayTicks=8;tenant.insideBuilding=house;
 check(W.order(world,worker,'gather',field,{kind:S.RESOURCE.food,field:true}),'field worker');
 const boat=K.normalizeBoat({id:world.nextBoat++,camp:camp.id,dock,p:sea,previous:sea,kind:'fishing',passengers:[],stage:'idle',path:[],mode:null},camp);world.boats.push(boat);
 view.setWorld(world);view.resize();clearTool();
 const raw=S.serialize(world);check(eq(raw,S.serialize(S.restore(raw))),'fixture v13 restore');
 function findRoof(at){
  render(at);
  if(!impl)return {x:S.xOf(at)+.5,y:S.yOf(at)-.75};
  for(let dy=-2.5;dy<0;dy+=.125)for(let dx=-1;dx<=2;dx+=.125){
    const x=S.xOf(at)+dx,y=S.yOf(at)+dy,q=screen(x,y);
    if(view.tileAt(q.x,q.y)!==at&&view.pickStructure(q.x,q.y)===at)return {x,y};
  }
  throw Error('no opaque roof '+at);
 }
 const roof=findRoof(house);click(roof.x,roof.y);const roofResult=read();
 if(impl){check(roofResult.kind==='building'&&roofResult.id===house&&roofResult.text.includes('实际分配住户')&&roofResult.text.includes(tenant.card.name)&&roofResult.text.includes('本城公共仓'),'roof detail '+JSON.stringify(roofResult));
   render(house);click(S.xOf(house)+.5,S.yOf(house)+.5);check(selected?.kind==='building','hidden indoor resident beat building');
   const section=$('inspector-content'),button=[...section.querySelectorAll('[data-person]')].find(b=>+b.dataset.person===tenant.id);check(button,'no resident link');button.click();check(selected?.kind==='unit'&&selected.id===tenant.id,'resident link wrong');
   render(house);click(S.xOf(foreground.p)+.5,S.yOf(foreground.p)+.5);check(selected?.kind==='unit'&&selected.id===foreground.id,'foreground resident not selectable');
 }else check(roofResult.kind!=='building','baseline had building inspector');
 // Actual harvested and linked field, click its painted soil.
 closeInspector();render(field);click(S.xOf(field)+.15,S.yOf(field)+.25);const fieldResult=read();
 if(impl){check(fieldResult.kind==='building'&&fieldResult.id===field&&fieldResult.text.includes('8 / 16')&&fieldResult.text.includes('可采收')&&fieldResult.text.includes('在岗 1 人'),'field detail '+JSON.stringify(fieldResult));
   $('inspector-content').querySelector('[data-building]').click();check(selected.id===mill&&selected.kind==='building'&&read().text.includes('1 块'),'linked mill');
 }
 // Construction foundation has real progress and materials rather than inferred completion.
 closeInspector();render(project);click(S.xOf(project)+.5,S.yOf(project)+.7);const projectResult=read();
 if(impl)check(projectResult.kind==='building'&&projectResult.id===project&&projectResult.text.includes('等待材料')&&projectResult.text.includes('尚缺'),'project detail '+JSON.stringify(projectResult));
 // Actual building defense HP and real ruin conversion.
 closeInspector();const towerRoof=findRoof(tower);click(towerRoof.x,towerRoof.y);const towerResult=read();
 if(impl)check(towerResult.kind==='building'&&towerResult.id===tower&&towerResult.text.includes('145 / 290'),'tower HP '+JSON.stringify(towerResult));
 // Reading/clicking and opening/closing remains simulation-identical.
 const directory=!!$('inspector-content').querySelector('[data-city-directory]')||typeof citySites==='function';
 let directoryProof=null;
 openInspector('camp',camp.id);
 if(directory){
   const body=$('inspector-content'),find=k=>body.querySelector('[data-city-directory="'+k+'"]'),site=p=>body.querySelector('[data-city-site="'+p+'"]');
   check(find('toggle')&&!body.querySelector('#city-site-list'),'collapsed initial');
   find('toggle').click();find('guard').click();check(site(tower)?.innerText.includes('受损 145/290'),'damaged tower row');
   const guards=body.querySelectorAll('[data-city-site]').length;check(guards>=1,'guard counts');
   const original={...view.camera};site(tower).click();check(selected?.kind==='building'&&selected.id===tower&&view.camera.scale>=12,'directory locate');
   $('battle-return').click();check(selected?.kind==='camp'&&find('guard').getAttribute('aria-pressed')==='true'&&site(tower),'return preserves filter');
   check(view.camera.x===original.x&&view.camera.y===original.y,'camera return');
   find('project').click();check(site(project),'project row');
   body.querySelector('[data-project-site]').click();check(selected?.kind==='building'&&selected.id===project&&read().text.includes('等待材料'),'construction opens detail');
   $('battle-return').click();check(find('project').getAttribute('aria-pressed')==='true','project return');
   find('ruin').click();check(body.querySelector('#city-site-list').innerText.includes('没有此类建筑'),'empty ruin filter');
   find('all').click();const first=[...body.querySelectorAll('[data-city-site]')].map(b=>+b.dataset.citySite);
   if(find('next')){find('next').click();const second=[...body.querySelectorAll('[data-city-site]')].map(b=>+b.dataset.citySite);check(second.every(p=>!first.includes(p)),'pagination duplicates');find('prev').click();check(first.join() === [...body.querySelectorAll('[data-city-site]')].map(b=>+b.dataset.citySite).join(),'pagination return');}
   check([...body.querySelectorAll('[data-city-directory],[data-city-site]')].every(b=>b.getBoundingClientRect().height>=44),'directory touch targets '+JSON.stringify([...body.querySelectorAll('[data-city-directory],[data-city-site]')].map(b=>[b.textContent,b.getBoundingClientRect().height,getComputedStyle(b).minHeight])));
   check($('inspector').scrollWidth<=$('inspector').clientWidth+1,'directory overflow');
   directoryProof={guards,firstPage:first.length,total:citySites(camp).length,returnFilter:true,project:true};
 }
 const readback=S.serialize(world);check(eq(raw,readback),'UI mutated simulation');
 openInspector('building',tower);B.removeBuilding(world,camp,t);render(tower);if(impl)renderInspector();const ruinResult=read();
 if(impl)check(ruinResult.kind==='building'&&ruinResult.text.includes('废墟')&&ruinResult.text.includes('原属'),'real ruin transition');
 // Direct click actual ruin (around ground). Then remove and verify closed.
 closeInspector();render(tower);click(S.xOf(tower)+.5,S.yOf(tower)+.65);if(impl){check(selected?.kind==='building'&&read().text.includes('废墟'),'ruin click');world.ruins.splice(world.ruins.findIndex(x=>x.p===tower),1);renderInspector();check(selected===null,'stale ruin inspector');}
 // Low zoom retains the original city access; dock's resident boat can still be inspected.
 closeInspector();render(camp.p,5);click(S.xOf(camp.p)+.5,S.yOf(camp.p)+.5);const low=read();if(impl)check(low.kind!=='building','low overview intercepted');
 closeInspector();render(dock);const dockRoof=findRoof(dock);click(dockRoof.x,dockRoof.y);const dockResult=read();
 if(impl){check(dockResult.kind==='building'&&dockResult.id===dock&&dockResult.text.includes('渔船'),'port ships');$('inspector-content').querySelector('[data-boat-id]').click();check(selected?.kind==='boat'&&selected.id===boat.id,'boat link');}
 if(directory){
   openInspector('camp',camp.id);const body=$('inspector-content'),find=k=>body.querySelector('[data-city-directory="'+k+'"]');
   if(!body.querySelector('#city-site-list'))find('toggle').click();
   find('all').click();scrollInspectorTarget(body.querySelector('#city-site-list'),'start'); 
 }
 // Final screenshot of actual building with residents and warehouse. Additional field snapshot for same browser.
 closeInspector();render(house);click(roof.x,roof.y);render(house);
 if(impl){
  const buttons=[...$('inspector-content').querySelectorAll('button')];check(buttons.every(b=>b.getBoundingClientRect().height>=44),'small building buttons');check($('inspector').scrollWidth<=$('inspector').clientWidth+1,'horizontal overflow');
  window.__buildingField=()=>{closeInspector();render(field);click(S.xOf(field)+.15,S.yOf(field)+.25);render(field);};
 }
 if(directory){openInspector('camp',camp.id);render(camp.p,13);const list=$('inspector-content').querySelector('#city-site-list');scrollInspectorTarget(list,'start');window.__buildingField=()=>{openInspector('camp',camp.id);$('inspector-content').querySelector('[data-city-directory="production"]').click();scrollInspectorTarget($('city-site-list'),'start');};}
 const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let n=0;for(let i=0;i<data.length;i+=400)if(data[i]+data[i+1]+data[i+2]>10)n++;check(n>100,'map blank');
 pre.textContent=JSON.stringify({ok:true,impl,directory,directoryProof,natural:hash(natural),normal,rawHash:hash(raw),readbackHash:hash(readback),roof,roofResult,fieldResult,projectResult,towerResult,ruinResult,low,dockResult,cards:S.cardCatalog().length,version:JSON.parse(raw).version,roundtrip:true,mapPixels:n});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [n,file] of [['before','../77-building-inspector/山河列传.html'],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="building-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync('building-'+n+'.html',h);
}
