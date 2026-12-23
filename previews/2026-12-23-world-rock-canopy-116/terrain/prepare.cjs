const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const validate=(w,m)=>{w.thrownItems=w.thrownItems.filter(item=>w.tick-item.at<S.throwLife);const raw=S.serialize(w),rest=S.serialize(S.restore(raw));ck(eq(raw,rest),'v13 '+m);ck(finite(JSON.parse(raw)),'finite '+m);return raw};
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=validate(world,'natural');window.__naturalRaw=natural;const NW=S.restore(natural);NW.ironRevealed=true;
 const w=S.restore(natural),rocks=[],valley=[],T=S.T;
 for(let y=39;y<=61;y++)for(let x=35;x<=65;x++){
   const p=S.index(x,y);w.map.tiles[p]=x>=62?T.shallow:T.grass;w.map.road[p]=w.map.resource[p]=w.map.stock[p]=w.map.capacity[p]=w.map.fire[p]=0;w.map.treeStage[p]=0;
 }
 w.map.deposits=Array.from(w.map.deposits).filter(p=>!(S.xOf(p)>=35&&S.xOf(p)<=65&&S.yOf(p)>=39&&S.yOf(p)<=61));
 const set=(x,y,group)=>{let p=S.index(x,y);w.map.tiles[p]=T.rock;rocks.push({p,group,x,y});};
 set(42,45,'solo');
 for(let x=46;x<=48;x++)for(let y=44;y<=46;y++)set(x,y,'block');
 for(let y=50;y<=54;y++){for(let x=42;x<=43;x++)set(x,y,'valleyWest');for(let x=45;x<=46;x++)set(x,y,'valleyEast');valley.push(S.index(44,y));}
 for(let x=51;x<=53;x++)for(let y=48;y<=52;y++)if(x===51||y>=51)set(x,y,'bend');
 for(let x=59;x<=61;x++)for(let y=47;y<=49;y++)set(x,y,'shore');
 w.map.revision++;
 ck(rocks.every(v=>!S.isWalkable(w.map,v.p))&&valley.every(p=>S.isWalkable(w.map,p)),'real impassable cliffs/open valley');
 const controlled=validate(w,'real terrain fixture');
 function show(source,p,scale=38){
   replaceWorld(source,0,false);view.setWorld(world);view.resize();view.focus(p);view.camera.scale=scale;view.clampCamera();
   view.render({now:performance.now(),speed:0,accumulator:0,selected:null,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});
 }
 const center=S.index(50,49);show(w,center);
 window.__showControlled=()=>show(w,center,38);
 window.__showNatural=()=>show(NW,2632,38);
 window.__showFar=()=>show(NW,2632,12);
 window.__sampleRock=()=>{
   const colors=new Set(),cool=[[35,46,49],[51,62,65],[75,88,89],[102,115,113],[133,144,135],[168,176,157]],warm=[[51,49,43],[65,67,57],[87,94,76],[113,120,96],[145,150,118],[178,179,148]];
   const warmNew=[[51,49,43],[65,67,60],[87,94,85],[113,120,109],[145,150,135],[178,179,160]];
   for(const ramp of [warm,warmNew])for(let i=0;i<=16;i++)for(let j=0;j<6;j++)colors.add(cool[j].map((n,k)=>Math.round(n+(ramp[j][k]-n)*i/16)).join(','));
   const rect=canvas.getBoundingClientRect(),ctx=canvas.getContext('2d'),data=ctx.getImageData(0,0,canvas.width,canvas.height),scale=view.camera.scale;
   const ratioX=canvas.width/rect.width,ratioY=canvas.height/rect.height;
   const sample=(x,y)=>{let n=0;for(let sy=0;sy<8;sy++)for(let sx=0;sx<8;sx++){
     const px=Math.floor(((x+(sx+.5)/8-view.camera.x)*scale+rect.width/2)*ratioX),py=Math.floor(((y+(sy+.5)/8-view.camera.y)*scale+rect.height/2)*ratioY);
     if(px<0||py<0||px>=data.width||py>=data.height)continue;
     const i=(py*data.width+px)*4;if(colors.has([data.data[i],data.data[i+1],data.data[i+2]].join(',')))n++;
   }return n;};
   const groups={};for(const r of rocks)(groups[r.group]??=[]).push(sample(r.x,r.y));return {groups,valley:valley.map(p=>sample(S.xOf(p),S.yOf(p))),total:rocks.length};
 };
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(controlled),cards:S.cardCatalog().length,catalogue:hash(JSON.stringify(S.cardCatalog())),rocks:rocks.length,valley:valley.length,version:13,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'114-资源详情与生态辨识候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="rock-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook);
 if(process.argv.includes('--replay')){const natural=fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8');const start="replaceWorld(S.create(7281,'mainland'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');}
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

