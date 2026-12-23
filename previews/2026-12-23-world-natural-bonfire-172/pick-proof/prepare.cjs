const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const finite=(o,seen=new WeakSet())=>{if(typeof o==='number')return Number.isFinite(o);if(!o||typeof o!=='object'||seen.has(o))return true;seen.add(o);return Object.values(o).every(v=>finite(v,seen));};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());changeSpeed(0,true);replaceWorld(S.restore(NATURAL_FIXTURE),0,false);
 const state=S.serialize(world),camp=world.camps.find(c=>c.formed&&c.buildings.some(b=>b.type==='bonfire')),b=camp.buildings.find(b=>b.type==='bonfire'),p=b.p;
 ck(root.ShanheObservation.structureAt(world,p)?.building===b,'real natural bonfire');
 function show(now=1000){closeInspector();view.setWorld(world);view.resize();view.focus(p);view.camera.scale=38;view.clampCamera();view.render({now,speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});}
 show();
 const rect=canvas.getBoundingClientRect(),screen=(dx,dy)=>({x:(S.xOf(p)+dx/8-view.camera.x)*view.camera.scale+rect.width/2,y:(S.yOf(p)+dy/8-view.camera.y)*view.camera.scale+rect.height/2});
 const point=screen(-1.5,5.5);ck(view.pickStructure(point.x,point.y)===p,'actual stone ring pick');
 const samples=[],sparks=[];let actualProof=null;for(const now of [0,180,360,540,720]){
  show(now);
  const sprite=document.createElement('canvas');sprite.width=34*8;sprite.height=34*8;const cx=sprite.getContext('2d');cx.imageSmoothingEnabled=false;
  cx.setTransform(8,0,0,8,(13-S.xOf(p)*8)*8,(21-S.yOf(p)*8)*8);window.__qaShape(cx,b,'#b5a072',now,null,false,null,null);
  const d=cx.getImageData(0,0,sprite.width,sprite.height).data;let wood=0,flame=0,white=0,solid=0,lower=0,hh=2166136261;
  const woodColors=new Set(['132,83,56','149,96,68','83,55,48','95,58,43','98,59,40','121,72,42','164,103,60','199,148,89','92,54,38','140,86,47','233,179,113']);
  const colors=new Set();
  for(let y=0;y<sprite.height;y++)for(let x=0;x<sprite.width;x++){const i=(y*sprite.width+x)*4;for(let j=0;j<4;j++)hh=Math.imul(hh^d[i+j],16777619)>>>0;if(d[i+3]<200)continue;solid++;const col=[d[i],d[i+1],d[i+2]].join(',');colors.add(col);if(y>=25*8&&woodColors.has(col))wood++;if(d[i]>165&&d[i]>d[i+1]*1.1&&d[i+2]<130)flame++;if(d[i]>245&&d[i+1]>220&&d[i+2]>150)white++;if(y>=25*8)lower++;}
  samples.push({now,wood,flame,white,solid,lower,colors:colors.size,hash:hh});
  const q=v=>Math.round(v*2)/2;
  for(let j=0;j<5;j++){
    const life=((now+p*79+j*131)%655)/655,x=3.5+q(Math.sin(j*2+life*4)*(1+life*4)),y=q(-3-life*9),w=.5+(j%2)*.5;
    if(y> -9)continue;
    const xx=Math.floor((13+x+w/2)*8),yy=Math.floor((21+y+.25)*8),idx=(yy*sprite.width+xx)*4;
    const col=[d[idx],d[idx+1],d[idx+2]].join(',');
    if(d[idx+3]<200||!['255,210,134','246,151,102'].includes(col))continue;
    const local=screen(x+w/2,y+.25),pick=view.pickStructure(local.x,local.y);
    sparks.push({now,j,x:x+w/2,y:y+.25,pick:pick??null,color:col});
  }
  if(now===0)actualProof=sprite.toDataURL('image/png');
 }
 ck(samples.every(a=>a.flame>0&&a.white>0)&&new Set(samples.map(a=>a.hash)).size>=3,'real multilayer animated bonfire');
 ck(sparks.length>=4,'actual detached visible ember samples '+JSON.stringify(sparks));
 if(window.__fixed)ck(sparks.every(x=>x.pick!==p),'detached real embers must not pick bonfire');
 else ck(sparks.some(x=>x.pick===p),'old actual detached spark falsely selects bonfire');
 const fireHit=screen(4,1.5);show(0);ck(view.pickStructure(fireHit.x,fireHit.y)===p,'actual flame still picks building');
 const stoneHit=screen(-1.5,5.5);ck(view.pickStructure(stoneHit.x,stoneHit.y)===p,'actual ring still picks building');
 clearTool();mapClick(view.tileAt(stoneHit.x,stoneHit.y),stoneHit);ck(selected?.kind==='building'&&selected.id===p,'actual map inspector remains bonfire');
 window.__flagCanvas=actualProof;window.__showBattle=()=>show(1000);
 const after=S.serialize(world);ck(hash(state)===hash(after)&&JSON.stringify(canon(JSON.parse(after)))===JSON.stringify(canon(JSON.parse(S.serialize(S.restore(after))))),'readonly visual and v13');ck(finite([world.units,world.camps,world.boats,world.relations,world.warState,world.map.stock,world.map.capacity]),'finite core');
 pre.textContent=JSON.stringify({ok:true,natural:hash(state),after:hash(after),camp:camp.id,p,samples,sparks,version:13,finite:true,catalogue:hash(JSON.stringify(S.cardCatalog())),cards:S.cardCatalog().length});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
for(const [mode,file] of [["before", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\171-篝火柴堆与焰形候选\\山河列传.html"], ["after", "D:\\ChatGPT\\AI视频\\山河列传-云端恢复-20261223\\172-篝火真实拾取候选\\山河列传.html"]]){
 let h=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const scripts=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(scripts.length,20);scripts.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="fire171-'+mode+'">');
 const marker='    terrainUpdates();';A.equal(h.split(marker).length,2);h=h.replace(marker,marker+'\n    window.__qaShape=shapeBuilding;');
 h=h.replace('  function flashNews(){',()=> 'window.__fixed='+(mode==='after')+';('+String(hook).replace('NATURAL_FIXTURE',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8')))+')();\n  function flashNews(){');
 fs.writeFileSync(path.join(__dirname,'building-'+mode+'.html'),h);
}
