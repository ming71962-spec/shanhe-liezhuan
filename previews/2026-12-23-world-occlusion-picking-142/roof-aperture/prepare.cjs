const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const natural=__NATURAL__;window.__naturalRaw=natural;document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
 const W=S.settlementSim,after=Boolean(window.__buildingApertureProof),w=S.restore(natural);
 const c=w.camps.find(c=>c.formed),u=S.members(w,c).find(x=>x.id!==c.leader&&x.alive&&S.ageOf(w,x)>=18);ck(u,'real adult');
 for(const x of w.units){W.interrupt(w,x);x.guard=null;x.trip=null;x.embarked=null;x.quarrel=null;x.attackTarget=null;x.inCombat=false;x.marching=false;x.insideBuilding=null;x.militia=false;if(x!==u)x.p=x.previous=S.reportCamp(w,x.camp)?.p??x.p;}
 w.animals=[];w.boats=[];const base=S.serialize(w),homes=c.buildings.filter(x=>x.type==='house'&&!x.ruin);ck(homes.length,'actual houses');
 function show(p,follow=false){const wr=S.restore(base),unit=S.personAt(wr,u.id);unit.p=unit.previous=p;replaceWorld(wr,0,false);view.setWorld(world);view.resize();view.focus(p);view.camera.scale=38;view.clampCamera();window.__apertures=[];
  view.render({now:2200,speed:0,accumulator:0,hover:-1,selected:follow?{kind:'unit',id:u.id}:null,following:follow,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});return unit;}
 const local=(x,y)=>{const z=view.atScreen(0,0);return{x:(x/8-z.x)*view.camera.scale,y:(y/8-z.y)*view.camera.scale}};
 const choose=(x,y)=>{const l=local(x,y),p=view.tileAt(l.x,l.y);mapClick(p,l);return {kind:selected?.kind,id:selected?.id}};
 let found=null;
 for(const h of homes){
  for(const dx of [0,-1,1]){
   const p=h.p-160+dx;if(p<0||!S.isWalkable(w.map,p)||S.isWater(w.map.tiles[p])||w.map.resource[p]===S.RESOURCE.wood)continue;
   show(p);const px=S.xOf(p)*8,py=S.yOf(p)*8;
   for(let y=1.75;y<6.5&&!found;y+=.5)for(let x=2.25;x<6&&!found;x+=.5){
    const wx=px+x,wy=py+y,l=local(wx,wy),unit=view.pick(l.x,l.y),tree=view.pickFrontTree(l.x,l.y);
    if(unit?.id!==u.id||tree||view.pickTree(l.x,l.y)||view.pickStructure(l.x,l.y,unit,null,null,tree)!==h.p)continue;
    // The true front roof must be selected without a follow aperture.
    const normal=choose(wx,wy);if(normal.kind!=='building'||normal.id!==h.p)continue;
    show(p,true);const fl=local(wx,wy),fUnit=view.pick(fl.x,fl.y),fTree=view.pickFrontTree(fl.x,fl.y);
    const actual=window.__apertures.find(a=>a.p===h.p);
    if(!actual||fUnit?.id!==u.id||fTree)continue;
    const fx=wx-actual.focus.x,fy=wy-actual.focus.y,inner=fy>=1&&fy<7.5&&fx>=-4&&fx<4;if(!inner)continue;
    const aperture=choose(wx,wy);if(after)ck(aperture.kind==='unit'&&aperture.id===u.id,'follow window must pick actual visible person '+JSON.stringify(aperture));
    else ck(aperture.kind==='building'&&aperture.id===h.p,'baseline transparent roof intercepts '+JSON.stringify(aperture));
    found={p,building:h.p,wx,wy,normal,aperture,focus:actual.focus};
   }
   if(found)break;
  }if(found)break;
 }
 ck(found,'real building overlaps actual person');
 const {p,building}=found;show(p,true);let solid=null;const bx=S.xOf(building)*8,by=S.yOf(building)*8;
 for(let y=-14;y<7&&!solid;y+=.5)for(let x=-6;x<14&&!solid;x+=.5){
  const wx=bx+x,wy=by+y,f=found.focus;
  if(Math.abs(wx-f.x)<6&&wy>=f.y-3&&wy<=f.y+11)continue;
  const l=local(wx,wy),unit=view.pick(l.x,l.y),tree=view.pickFrontTree(l.x,l.y);
  if(unit||tree||view.pickTree(l.x,l.y)||view.pickStructure(l.x,l.y,null,null,null,tree)!==building)continue;
  const hit=choose(wx,wy);if(hit.kind==='building'&&hit.id===building)solid={wx,wy,hit};
 }
 ck(solid,'solid roof remains clickable');
 function showMode(follow){show(p,follow);choose(found.wx,found.wy);}
 window.__showBattle=()=>showMode(true);window.__showSail=()=>showMode(false);window.__showFish=()=>showMode(true);window.__showTrade=()=>{show(p,true);choose(solid.wx,solid.wy)};window.__showIdle=()=>showMode(false);showMode(true);
 const raw=S.serialize(world);ck(eq(raw,S.serialize(S.restore(raw)))&&finite(JSON.parse(raw))&&eq(natural,S.serialize(S.restore(natural))),'v13');
 pre.textContent=JSON.stringify({ok:true,after,found,solid,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),version:13,finite:true,roundtrip:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},250))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'141-真实树冠遮挡选择候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="building-aperture-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);
 const hookText=String(hook).replace('__NATURAL__',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')));
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 const pos='      foregroundAperture(ctx,foregroundSprite,x,y,followWindow);';A.equal(h.split(pos).length,2);
 const has=h.includes('structureRecord.focus=focus');h=h.replace(pos,pos+'if(window.__apertures)window.__apertures.push({p:building.p,focus:{...followWindow}});');
 h=h.replace(entry,'  window.__buildingApertureProof='+has+';\n'+entry);
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

