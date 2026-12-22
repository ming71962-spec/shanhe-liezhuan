const fs=require('fs'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='boat-proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,K=root.ShanheKingdoms,B=root.ShanheSandbox;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const check=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);
 S.advance(world,12);const natural=S.serialize(world);check(eq(natural,S.serialize(S.restore(natural))),'natural restore');
 const impl=!!view.pickBoat,[camp,other]=world.camps.filter(c=>c.formed),px=52,py=39;
 for(let y=py-3;y<=py+6;y++)for(let x=px-6;x<=px+12;x++){const p=S.index(x,y);world.map.tiles[p]=y>=py?S.T.sea:S.T.grass;world.map.resource[p]=0;world.map.stock[p]=0;world.map.capacity[p]=0;world.map.road[p]=0;world.map.fire[p]=0;}
 const home=S.index(px,py-1),hSea=S.index(px,py),foreign=S.index(px+5,py-1),fSea=S.index(px+5,py);
 camp.buildings.push({type:'dock',tier:1,p:home,sea:hSea});other.buildings.push({type:'dock',tier:1,p:foreign,sea:fSea});
 const key=K.keyFor(camp.tribe,other.tribe);delete world.plots[key];world.relations[key]={tribes:[camp.tribe,other.tribe],tension:0,highDays:0,peaceful:6};
 for(const c of [camp,other])for(const k of ['wood','stone','iron','gold','food'])c.store[k]=0;
 camp.store.wood=60;other.store.stone=25;
 function ship(kind,p,stage='idle'){
  const boat=K.normalizeBoat({id:world.nextBoat++,camp:camp.id,dock:home,p,previous:p,kind,passengers:[],stage,path:[],mode:null,revision:W.traversalRevision(world.map)},camp);
  world.boats.push(boat);return boat;
 }
 const trade=ship('trade',hSea);world.tick+=(S.DAY-(world.tick+trade.id)%S.DAY)%S.DAY;
 K.boatsTick(world);check(trade.stage==='sailing'&&trade.cargo?.key==='wood'&&trade.cargo.amount===6&&camp.store.wood===54,'real outbound departure '+JSON.stringify({stage:trade.stage,cargo:trade.cargo,wood:camp.store.wood}));
 world.tick++;K.boatsTick(world);check(trade.p!==trade.previous,'real movement');
 B.dirty(world,hSea);view.setWorld(world);clearTool();view.resize();view.focus(trade.p);view.camera.scale=18;view.clampCamera();
 const render=(part=.5)=>view.render({now:2000,speed:1,accumulator:600*part,hover:-1,selected,following,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const pos=(b,part=.5)=>({x:S.xOf(b.previous)+(S.xOf(b.p)-S.xOf(b.previous))*part+.5,y:S.yOf(b.previous)+(S.yOf(b.p)-S.yOf(b.previous))*part+.5});
 const screen=p=>({x:(p.x-view.camera.x)*view.camera.scale+canvas.getBoundingClientRect().width/2,y:(p.y-view.camera.y)*view.camera.scale+canvas.getBoundingClientRect().height/2});
 const clickAt=p=>{const q=screen(p);mapClick(view.tileAt(q.x,q.y),q);return q};
 const read=()=>({selected:selected?.kind??null,id:selected?.id??null,text:$('inspector').hidden?'':$('inspector-content').innerText});
 render();const point=pos(trade),clicked=clickAt(point),outbound=read();
 if(impl){
  check(outbound.selected==='boat'&&outbound.id===trade.id&&outbound.text.includes('6 木材')&&outbound.text.includes('尚未交付'),'outbound info '+JSON.stringify(outbound));
  check(view.pickBoat(clicked.x,clicked.y)?.id===trade.id,'painted interpolated hull selection');
  const empty=screen({x:point.x+3,y:point.y+2});check(!view.pickBoat(empty.x,empty.y),'empty water picked');
  $('inspector-content').querySelector('[data-inspect="follow-boat"]').click();check(following,'follow not enabled');
 }else check(outbound.selected!=='boat','old boat selection unexpectedly available');
 world.tick++;K.boatsTick(world);render();
 const p2=pos(trade),followed={x:view.camera.x,y:view.camera.y,expectedX:p2.x,expectedY:p2.y,following};
 if(impl)check(following&&Math.abs(followed.x-p2.x)<1e-9&&Math.abs(followed.y-p2.y)<1e-9,'follow wrong pose');
 let moves=2;while(trade.stage==='sailing'&&moves<12){world.tick++;K.boatsTick(world);moves++;}
 check(trade.stage==='returning'&&trade.cargo?.key==='stone'&&trade.tradeSettled&&other.store.wood===6,'actual payment not loaded');
 render();if(impl)renderInspector();const returning=read();
 if(impl)check(returning.text.includes('返程易货')&&returning.text.includes('尚未入库')&&returning.text.includes('5 石料'),'return cargo wrong '+JSON.stringify(returning));
 if(impl){$('inspector-content').querySelector('[data-boat-port]').click();check(!following&&Math.abs(view.camera.x-(S.xOf(home)+.5))<1e-9,'port jump failed');}
 while(trade.stage==='returning'&&moves<24){world.tick++;K.boatsTick(world);moves++;}
 check(trade.stage==='idle'&&!trade.cargo&&camp.store.stone===5,'return receipt not actual');
 if(impl){renderInspector();check(read().text.includes('空载'),'false retained cargo');}
 const fishing=ship('fishing',S.index(px+2,py+2),'fishing');fishing.catch=9;fishing.target=fishing.p;
 world.tick++;K.boatsTick(world);check(fishing.catch>9,'actual catch not growing');
 closeInspector();view.focus(fishing.p);render(1);clickAt(pos(fishing,1));const fish=read();
 if(impl)check(fish.selected==='boat'&&fish.id===fishing.id&&fish.text.includes('鱼获（未入库）')&&fish.text.includes(String(fishing.catch)),'fish UI '+JSON.stringify(fish));
 const raw=S.serialize(world),restored=S.restore(raw),readback=S.serialize(restored);
 check(finite(JSON.parse(raw))&&eq(raw,readback),'v13 cargo save mismatch');
 if(impl){const buttons=[...$('inspector-content').querySelectorAll('.inspect-actions button')];check(buttons.every(b=>b.getBoundingClientRect().height>=44),'small touch controls '+JSON.stringify(buttons.map(b=>({height:b.getBoundingClientRect().height,min:getComputedStyle(b).minHeight}))));check($('inspector').scrollWidth<=$('inspector').clientWidth+1,'horizontal overflow');}
 // Controlled passenger fixture: only genuinely embarked residents count.
 const transport=ship('transport',S.index(px+4,py+3),'sailing');transport.mode='colony';transport.loading={p:home,sea:hSea};transport.landing={p:foreign,sea:fSea};
 const person=S.members(world,camp).find(u=>u.alive);person.embarked=transport.id;person.p=transport.p;transport.passengers=[person.id,S.members(world,camp).find(u=>u!==person&&u.alive).id];
 closeInspector();view.focus(transport.p);render(1);clickAt(pos(transport,1));const crew=read();
 if(impl){check(crew.selected==='boat'&&crew.id===transport.id&&crew.text.includes('1 人')&&crew.text.includes(person.card.name),'passenger count');world.boats.splice(world.boats.indexOf(transport),1);renderInspector();check(selected===null,'removed boat remained selected');}
 // Final actual fishing-state view; screenshot via real pose.
 closeInspector();view.focus(fishing.p);render(1);clickAt(pos(fishing,1));render(1);
 const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let n=0;for(let i=0;i<data.length;i+=400)if(data[i]+data[i+1]+data[i+2]>10)n++;check(n>100,'map blank');
 pre.textContent=JSON.stringify({ok:true,impl,natural:hash(natural),snapshotHash:hash(raw),version:JSON.parse(raw).version,cards:S.cardCatalog().length,roundtrip:true,moves,click:clicked,outbound,followed,returning,fish,crew,mapPixels:n});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [n,file] of [['before','../73-generous-border/山河列传.html'],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="boat-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync('boat-'+n+'.html',h);
}
