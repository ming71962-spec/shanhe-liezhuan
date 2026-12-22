const fs=require('fs'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='yield-proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,B=root.ShanheSandbox,K=root.ShanheKingdoms,P=root.__yieldProof;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const check=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=S.serialize(world);check(eq(natural,S.serialize(S.restore(natural))),'natural restore');
 const impl=P.implemented, px=52,py=39,site=S.index(px,py),alt=S.index(px-12,py),otherAt=S.index(px+1,py),z=B.zoneAt(alt);
 let current;
 function fixture(opts={}){
  replaceWorld(S.restore(natural),0,false);
  const c=world.camps.filter(c=>c.formed);check(c.length>=2,'two camps not available');const [camp,other]=c;
  camp.p=S.index(px-8,py);other.p=S.index(px+6,py);
  for(let y=py-22;y<=py+22;y++)for(let x=px-22;x<=px+22;x++){
   if(x<0||y<0||x>=S.WIDTH||y>=S.HEIGHT)continue;
   const p=S.index(x,y);world.map.tiles[p]=S.T.grass;world.map.resource[p]=0;world.map.stock[p]=0;world.map.fire[p]=0;world.map.road[p]=0;
  }
  const kind=opts.stone?S.RESOURCE.stone:S.RESOURCE.wood;
  world.map.tiles[site]=kind===S.RESOURCE.wood?S.T.forest:S.T.hill;world.map.resource[site]=kind;world.map.stock[site]=kind===S.RESOURCE.wood?6:40;
  world.map.tiles[otherAt]=world.map.tiles[site];world.map.resource[otherAt]=kind;world.map.stock[otherAt]=kind===S.RESOURCE.wood?6:40;
  world.map.tiles[alt]=world.map.tiles[site];world.map.resource[alt]=kind;world.map.stock[alt]=opts.empty?0:kind===S.RESOURCE.wood?6:40;
  if(world.map.treeStage){world.map.treeStage[site]=0;world.map.treeStage[otherAt]=0;world.map.treeStage[alt]=opts.stump?1:0;}
  world.zoneCamps[z]=opts.foreign?other.id:camp.id;world.zones[z]=opts.foreign?other.tribe:camp.tribe;
  if(opts.block)for(let y=py-22;y<=py+22;y++)if(y>=0&&y<S.HEIGHT)world.map.tiles[S.index(px-6,y)]=S.T.shallow;
  if(opts.fire)world.map.fire[alt]=1;
  function make(camp,pos,trait){
    const card=W.makeCard(world,1);card.temper=trait?['宽厚']:[];card.skills=[];world.cards.push(card);
    const unit=S.deploy(world,card.id,pos);check(unit,'deploy');W.moveMember(world,unit,camp.id);unit.hp=unit.maxHp=160;unit.hungry=0;unit.job=kind===S.RESOURCE.wood?'woodcutter':'miner';unit.task=null;
    return unit;
  }
  const a=make(camp,site,!opts.ordinary),b=make(other,otherAt,false);
  check(W.order(world,a,'gather',site,{kind})&&W.order(world,b,'gather',otherAt,{kind}),'gather assignment');
  if(opts.claim){const holder=make(camp,alt,false);check(W.order(world,holder,'gather',alt,{kind}),'claim assignment');}
  const key=K.keyFor(camp.tribe,other.tribe),pair=world.relations[key]={tribes:[camp.tribe,other.tribe].sort((a,b)=>a-b),tension:25,highDays:0,peaceful:0,disputed:true,target:site,resource:kind,nextQuarrel:0};
  if(opts.war)pair.warSince=0;
  delete world.plots[key];
  const before=JSON.stringify(pair),stock=world.map.stock[alt],cargo=a.cargo;
  P.findQuarrels(world);
  const result={quarrel:world.quarrels.length,task:a.task?.type,target:a.task?.target,reason:a.task?.reason??null,stock:world.map.stock[alt],cargo:a.cargo,otherTarget:b.task?.target,relationSame:before===JSON.stringify(pair),path:a.task?.path?.length};
  check(stock===result.stock&&cargo===result.cargo&&result.otherTarget===otherAt&&result.relationSame,'unrelated state changed');
  current={a,b,camp,kind,key};return result;
 }
 const ordinary=fixture({ordinary:true}),width=fixture(),stone=fixture({stone:true});
 check(ordinary.quarrel===1,'ordinary did not have real quarrel '+JSON.stringify(ordinary));
 if(impl){for(const r of [width,stone])check(r.quarrel===0&&r.target===alt&&r.path===12&&r.reason?.includes('避开争议'),'no real reroute '+JSON.stringify(r));}else check(width.quarrel===1&&stone.quarrel===1,'baseline changed');
 const cases={empty:fixture({empty:true}),stump:fixture({stump:true}),foreign:fixture({foreign:true}),blocked:fixture({block:true}),fire:fixture({fire:true}),claimed:fixture({claim:true}),war:fixture({war:true})};
 for(const [name,r] of Object.entries(cases))check(name==='war'?r.quarrel===0&&r.target===site:r.quarrel===1&&r.target===site,'unexpected avoid '+name+' '+JSON.stringify(r));
 const final=fixture(),a=current.a,raw=S.serialize(world),restored=S.restore(raw);
 check(finite(JSON.parse(raw))&&eq(raw,S.serialize(restored)),'v13 restore');const ra=S.personAt(restored,a.id);check(ra.task?.target===a.task?.target,'restore target');
 let walked=null;
 if(impl){
   const oldStock=restored.map.stock[alt];
   for(let i=0;i<20&&ra.task?.type==='gather';i++){restored.tick++;W.taskTick(restored,ra);}
   walked={p:ra.p,stock:restored.map.stock[alt],oldStock,cargo:ra.cargo,task:ra.task?.type};
   check(walked.p===alt&&walked.stock<oldStock&&walked.cargo>0&&walked.task==='haul','did not actually collect alternate '+JSON.stringify(walked));
 }
 openInspector('unit',a.id);$('unit-inspector-nav').querySelector('[data-unit-section="talent"]').click();const chip=[...$('inspector-content').querySelectorAll('.insight-chip')].find(b=>b.innerText.includes('宽厚'));check(chip,'trait missing');chip.click();
 if(impl)check($('inspector-content').querySelector('.insight-detail:not([hidden])').innerText.includes('无替代地点'),'trait detail');
 view.resize();view.focus(site);view.camera.scale=12;view.clampCamera();$('toast').hidden=true;view.render({now:2000,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let n=0;for(let i=0;i<data.length;i+=400)if(data[i]+data[i+1]+data[i+2]>10)n++;check(n>100,'map blank');
 pre.textContent=JSON.stringify({ok:true,impl,natural:hash(natural),ordinary,width,stone,cases,final,walked,version:JSON.parse(raw).version,cards:S.cardCatalog().length,roundtrip:true,mapPixels:n,chip:chip.innerText});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},80))};
for(const [n,file] of [['before','../73-baseline/山河列传.html'],['after','山河列传.html']]){
 let h=fs.readFileSync(file,'utf8');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="yield-proof-'+n+'">');
 const exp='  root.Shanhe = {';A.equal(h.split(exp).length,2);h=h.replace(exp,'  root.__yieldProof={findQuarrels,disputedGround,implemented:typeof tryBorderYield===\'function\'};\n'+exp);
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);h=h.replace(entry,()=> '('+hook+')();\n'+entry);fs.writeFileSync('yield-'+n+'.html',h);
}
