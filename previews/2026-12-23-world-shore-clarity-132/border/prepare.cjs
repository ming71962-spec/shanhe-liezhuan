const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const data=__FIXTURE__,natural=__NATURAL__;window.__naturalRaw=natural;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);
 replaceWorld(S.restore(data.fish.save),0,false);view.setWorld(world);view.resize();
 const target=world.boats.find(x=>x.id===data.fish.id),after=Boolean(window.__exactBorder);
 const render=(zoom,layer='kingdom')=>{view.camera.scale=zoom;view.clampCamera();view.render({now:2200,speed:0,accumulator:0,hover:-1,selected,following:false,showBounds:true,mapLayer:layer,activeBrush:[],grab:null,skyEffects:[]});};
 function point(){view.focus(target.p);render(38);return window.__borderProof}
 const first=point(),realm=Array.from(first.realm);const points=[];
 for(let p=0;p<realm.length;p++){if(!realm[p])continue;let x=S.xOf(p),y=S.yOf(p);for(const [dx,dy] of [[-1,0],[1,0],[0,1],[0,-1]]){
  if(x+dx<0||x+dx>=160||y+dy<0||y+dy>=112)continue;const q=p+dx+dy*160;
  if(realm[q]||!S.isWater(world.map.tiles[q]))continue;
  const ox=x*8+(dx===1?8:dx===-1?-1:4),oy=y*8+(dy===1?8:dy===-1?-1:4),ix=ox-dx,iy=oy-dy;
  points.push([ox,oy,ix,iy,p]);
 }}
 ck(points.length>5,'actual water edge points '+points.length);
 const sample=()=>{const v=window.__borderProof,c=v.canvas.getContext('2d'),a=c.getImageData(0,0,v.canvas.width,v.canvas.height).data,w=v.canvas.width;let outside=0,edge=0,inner=0;for(const [ox,oy,ix,iy,p] of points){outside+=a[(oy*w+ox)*4+3];edge+=a[(iy*w+ix)*4+3];const x=S.xOf(p)*8+4,y=S.yOf(p)*8+4;inner+=a[(y*w+x)*4+3];}return {outside,edge,inner,count:points.length,owners:hash(JSON.stringify(Array.from(v.realm))),pix:hash(Array.from(a.filter((v,i)=>i%4===3)).join(',')),revision:v.rev}};
 const close=sample();const c1=window.__borderProof.canvas;render(30);ck(c1===window.__borderProof.canvas,'same zoom tier no rebuild');render(10);const far=sample(),c2=window.__borderProof.canvas;render(12);ck(c2===window.__borderProof.canvas,'same far tier');
 render(38,'diplomacy');const diplomacy=sample();render(38,'kingdom');const nearAgain=sample();ck(close.pix===nearAgain.pix,'deterministic near cache');
 ck(close.owners===far.owners&&far.owners===diplomacy.owners,'no actual owner change');
 if(after){ck(close.outside===0&&far.outside>0,'near shoreline non-owned water not covered');ck(close.edge>0&&close.inner<far.inner,'fainter interior correct');}
 else ck(close.pix===far.pix&&close.outside>0,'baseline thick border');
 ck(eq(natural,S.serialize(S.restore(natural)))&&finite(JSON.parse(natural))&&eq(data.fish.save,S.serialize(S.restore(data.fish.save))),'v13');
 const show=zoom=>{view.focus(target.p);render(zoom);return true};
 window.__showBattle=()=>show(38);window.__showSail=()=>show(38);window.__showFish=()=>show(38);window.__showTrade=()=>show(10);window.__showIdle=()=>show(26);show(38);
 pre.textContent=JSON.stringify({ok:true,after,close,far,diplomacy,nearAgain,natural:hash(natural),cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),version:13,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},250))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'130-船舶真实像素拾取候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="border-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);
 const hookText=String(hook).replace('__FIXTURE__',()=>fs.readFileSync(path.join(__dirname,'boat-fixtures.json'),'utf8')).replace('__NATURAL__',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')));
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 const pos='      // 1. Land tint fill';A.equal(h.split(pos).length,2);
 h=h.replace(pos, '      window.__borderProof={canvas:borders,realm:ownerRealm,rev:revision};window.__exactBorder='+h.includes("const close=camera.scale>=18")+';\n'+pos);
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

