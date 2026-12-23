const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const data=__FIXTURE__,natural=__NATURAL__;
 window.__naturalRaw=natural;document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
 const after=Boolean(window.__exactBoatPick),results={};
 function show(name,scale=38){
  const f=data[name],w=S.restore(f.save),boat=w.boats.find(x=>x.id===f.id);ck(eq(f.save,S.serialize(w))&&finite(JSON.parse(f.save)),name+' v13');
  w.boats=w.boats.filter(x=>x.id===f.id);replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(boat.p);view.camera.scale=scale;view.clampCamera();
  view.render({now:2200,speed:0,accumulator:3000,hover:-1,selected,following:false,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
  const pose=window.__boatPoses.get(f.id);ck(pose,'visible '+name);
  const zero=view.atScreen(0,0),pt=(dx,dy)=>[(pose.x+dx/8-zero.x)*view.camera.scale,(pose.y+dy/8-zero.y)*view.camera.scale];
  return {boat,pose,pt};
 }
 for(const name of ['sail','fish','trade','idle']){
  const {boat,pose,pt}=show(name);const proto=CanvasRenderingContext2D.prototype,orig=proto.getImageData;
  let reads=0;proto.getImageData=function(...a){reads++;return orig.apply(this,a)};
  let body,repeat,empty=0,oldArea=0,opaque=0,transparent=0,misses=0,rodOutside=0;const grid=[];
  try{
   const pick=(x,y)=>view.pickBoat(...pt(x,y))?.id??null;
   body=pick(0,1);const first=reads;repeat=pick(0,1);ck(body===boat.id&&repeat===body,'real hull '+name+' '+body);
   ck(reads===first,'mask repeated click cache '+name);
   const mask=pose.maskData,ox=Math.floor(pose.x*8)-24,oy=Math.floor(pose.y*8)-24;
   for(let y=-15.75;y<8;y+=.5){let row='';for(let x=-12.75;x<13;x+=.5){
    const inside=pose.rects.some(([l,t,r,b])=>Math.hypot(Math.max(l-x,0,x-r),Math.max(t-y,0,y-b))<=.6);
    const actual=pick(x,y)===boat.id;
    if(inside){oldArea++;if(!actual)empty++}
    if(mask){const ix=Math.floor((pose.x*8+x-ox)*2),iy=Math.floor((pose.y*8+y-oy)*2),alpha=mask[(iy*96+ix)*4+3];
      if(alpha>=200){opaque++;if(!actual)misses++;if(!inside&&actual)rodOutside++}else{transparent++;if(actual)misses++}}
    row+=actual?'#':'.'
   }grid.push(row)}
   if(after){ck(mask&&first>0,'real mask '+name);ck(misses===0,'exact pixel mismatches '+name+':'+misses);ck(empty>0,'reject transparent silhouette corners '+name);}
   else ck(first===0,'before no mask');
  }finally{proto.getImageData=orig}
  results[name]={id:boat.id,body,repeat,reads,empty,oldArea,opaque,transparent,misses,rodOutside,grid};
 }
 if(after)ck(results.fish.rodOutside>0,'fish visible opaque pixels outside old rect');
 const far=show('fish',6);ck(view.pickBoat(...far.pt(0,1))?.id===far.boat.id,'far accessibility preserved');
 ck(eq(natural,S.serialize(S.restore(natural)))&&finite(JSON.parse(natural)),'natural v13');
 show('sail');window.__showBattle=()=>show('sail');window.__showSail=()=>show('sail');window.__showFish=()=>show('fish');window.__showTrade=()=>show('trade');window.__showIdle=()=>show('idle');
 pre.textContent=JSON.stringify({ok:true,after,results,natural:hash(natural),cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),version:13,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},250))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'129-渔船真实作业辨识候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="boat-pixel-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);
 const hookText=String(hook).replace('__FIXTURE__',()=>fs.readFileSync(path.join(__dirname,'boat-fixtures.json'),'utf8')).replace('__NATURAL__',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')));
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 h=h.replace('    const visibleBoats=new Map();','    const visibleBoats=new Map();window.__boatPoses=visibleBoats;window.__exactBoatPick='+h.includes('function boatPixelAt(')+';');
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}


