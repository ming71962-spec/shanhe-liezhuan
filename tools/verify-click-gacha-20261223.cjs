'use strict';
// Local visual/interaction acceptance. Runs only a newly launched Edge with a unique temporary profile.
// Usage: node tools/verify-click-gacha-20261223.cjs [--baseline] [--root=path] [--out=path]
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const opt=k=>process.argv.slice(2).find(s=>s.startsWith('--'+k+'='))?.slice(k.length+3);
const baseline=process.argv.includes('--baseline'),root=path.resolve(opt('root')||path.join(__dirname,'..')),out=opt('out')||fs.mkdtempSync(path.join(os.tmpdir(),'shanhe-click-evidence-'));
fs.mkdirSync(out,{recursive:true});
const edge=process.env.SHANHE_EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', profile=fs.mkdtempSync(path.join(os.tmpdir(),'shanhe-click-qa-profile-')),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const oldClick=process.argv.includes('--old-click');
const report={mode:oldClick?'previous click release timing/audio':baseline?'old baseline':'click acceptance',entry:root,browser:null,standaloneSHA256:require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,'山河列传.html'))).digest('hex'),out,cases:[]}, key='shanhe-liezhuan-v10',jkey='shanhe-liezhuan-v14-book-reveal';
function fixture(c){for(const f of ['historical-cards.js','arena-abilities.js','world.js','history-book-data.js','card-provider.js'])require(path.join(root,f));let s=globalThis.Shanhe,doc=JSON.parse(s.serialize(s.create(c.seed??78647)));doc.state.economy={coins:c.coins??5000,jade:c.jade??500,normalDraws:0,jadeDraws:0,collected:[],pityPacks:c.pity?{srPlus:1}:{}};return JSON.stringify(doc);}
const server=http.createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/,'')||'index.html';if(u.includes('..')||!/^([a-zA-Z0-9._-]+|assets\/[a-zA-Z0-9._/-]+)$/.test(u))throw 0;const f=path.resolve(root,u);if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw 0;const t={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.wav':'audio/wav','.png':'image/png','.svg':'image/svg+xml'}[path.extname(f)];res.writeHead(200,{'Content-Type':t||'application/octet-stream'});fs.createReadStream(f).pipe(res);}catch{res.writeHead(404);res.end();}});
function launch(){
 const child=spawn(edge,['--headless=new','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-sync','--remote-debugging-pipe','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});
 let id=0,buf=Buffer.alloc(0);const pending=new Map(),events=new Map();
 const send=(method,params={},sessionId)=>new Promise((res,rej)=>{const i=++id,timeout=setTimeout(()=>{pending.delete(i);rej(Error('Browser timed out: '+method));},20000);pending.set(i,[res,rej,timeout]);child.stdio[3].write(JSON.stringify({id:i,method,params,sessionId})+'\0');});
 child.stdio[4].on('data',chunk=>{buf=Buffer.concat([buf,chunk]);let n;while((n=buf.indexOf(0))>=0){const slice=buf.subarray(0,n);buf=buf.subarray(n+1);if(!slice.length)continue;const m=JSON.parse(slice);if(m.id&&pending.has(m.id)){const [yes,no,t]=pending.get(m.id);pending.delete(m.id);clearTimeout(t);m.error?no(Error(JSON.stringify(m.error))):yes(m.result);}else if(events.has(m.sessionId))events.get(m.sessionId)(m);}});
 child.on('error',e=>{for(const [,p] of pending){clearTimeout(p[2]);p[1](e);}pending.clear();});
 child.on('exit',()=>{for(const [,p] of pending){clearTimeout(p[2]);p[1](Error('isolated browser exited'));}pending.clear();});
 child.stdio[3].on('error',()=>{});return {send,events,child};
}
function installPreloadProbe(){
 window.__qaCineDecodes=[];
 const native=HTMLImageElement.prototype.decode;
 HTMLImageElement.prototype.decode=function(...args){if(this.hasAttribute("data-cine-preload"))window.__qaCineDecodes.push(this.dataset.cinePreload);return native.apply(this,args);};
}
function installHostTiming() {
 const hooks=window.__qaHooks=[];
 Object.defineProperty(window,'ShanheHistoryBook',{
  configurable:true,set(book){
   const mount=book.mount;
   book.mount=function(dialog,host){
    const wrapped={...host};
    for(const key of ['world','save','renderHand','renderTotals','flushAchievements','drawFolioFigure','drawFace','onOpen']){
     if(typeof host[key]!=='function')continue;
     wrapped[key]=function(...args){
      const start=performance.now(),active=window.__qaReveal?.active;
      try{return host[key].apply(host,args)}finally{if(active)hooks.push({key,start,ms:performance.now()-start})}
     };
    }
    return mount.call(this,dialog,wrapped);
   };
   Object.defineProperty(window,'ShanheHistoryBook',{configurable:true,writable:true,value:book});
  }
 });
}
function installProbe(light=false) {
 const state=window.__qaReveal={active:false,events:[],paint:[],phases:[],actions:[],longtasks:[]};
 try{new PerformanceObserver(list=>{if(state.active)for(const e of list.getEntries())state.longtasks.push({start:e.startTime,ms:e.duration,name:e.name});}).observe({type:'longtask',buffered:false});}catch{}
 const room=document.querySelector('.history-room'),folio=document.querySelector('.history-folio'),dlg=document.querySelector('#history-book');
 state.mapPaints=0;state.mapAfter=0;state.mapCover=0;state.mapClosed=0;state.noteEnds=[];
 document.querySelector(".book-cine-note").addEventListener("animationend",e=>{if(state.active&&e.animationName==="cineNoteFlight")state.noteEnds.push(performance.now())});
 for(const key of ['clearRect','drawImage']){
  const original=CanvasRenderingContext2D.prototype[key];
  CanvasRenderingContext2D.prototype[key]=function(...args){if(this.canvas.id==='map'){if(dlg.open&&room.dataset.bookStage==='cover')state.mapCover++;if(!dlg.open)state.mapClosed++;if(state.active){if(room.dataset.bookStage==='turn')state.mapPaints++;else if(room.dataset.bookStage==='result')state.mapAfter++;}}return original.apply(this,args);};
 }

 function describe(src){const ss=String(src||'');return {src:ss.startsWith('data:')?ss.slice(0,ss.indexOf(';')+1)+'embedded':ss.slice(0,180),flip:!!ss&&(ss===dlg.dataset.sound||ss.endsWith('/turn-opt.wav')||ss==='assets/history-book/turn-opt.wav')};}
 const log=(kind,src)=>{if(state.active)state.events.push({...describe(src),kind,at:performance.now()});};
 const RealAudio=window.Audio;
 window.Audio=new Proxy(RealAudio,{construct(t,argv,nt){log('Audio()',argv[0]);return Reflect.construct(t,argv,nt);},apply(t,that,argv){log('Audio()',argv[0]);return Reflect.apply(t,that,argv);}});
 const play=HTMLMediaElement.prototype.play;
 HTMLMediaElement.prototype.play=function(...argv){log('play()',this.currentSrc||this.getAttribute('src')||this.src);return Reflect.apply(play,this,argv);};
 for(const k of ['click','keydown'])document.addEventListener(k,e=>{if(state.active)state.actions.push({k,button:e.target.closest('button')?.dataset.book||'',at:performance.now()});},true);
 const stamp=()=>{if(!state.active)return;state.phases.push({at:performance.now(),phase:room.dataset.bookStage,marker:room.dataset.revealEntering||'',opacity:+getComputedStyle(folio).opacity,animations:folio.getAnimations().map(a=>({name:a.animationName||'',duration:a.effect?.getTiming()?.duration||0}))});};
 new MutationObserver(stamp).observe(room,{attributes:true,attributeFilter:['data-book-stage','data-reveal-entering']});
 state.arm=()=>{state.active=true;requestAnimationFrame(function f(t){if(!state.active)return;state.paint.push([t,room.dataset.bookStage,room.dataset.revealEntering==='true',light?null:+getComputedStyle(folio).opacity,!light&&room.dataset.bookStage==='turn'?+getComputedStyle(document.querySelector('.book-turn-imprint')).opacity:null,!light&&room.dataset.bookStage==='turn'?+getComputedStyle(document.querySelector('.book-cine-note')).opacity:null]);if(state.paint.length<1500)requestAnimationFrame(f);});};
}

async function run(b,c){
 const rec={name:c.id,entry:c.entry,width:c.w,height:c.h,input:c.touch?'touch':(c.key?'keyboard':'mouse'),checks:[],errors:[]};report.cases.push(rec);
 const check=(yes,label,detail)=>{assert.ok(yes,label+(detail?' '+JSON.stringify(detail):''));rec.checks.push(label);};
 const {browserContextId}=await b.send('Target.createBrowserContext',{disposeOnDetach:true});
 const {targetId}=await b.send('Target.createTarget',{url:'about:blank',browserContextId});
 await b.send('Target.activateTarget',{targetId});
 const {sessionId}=await b.send('Target.attachToTarget',{targetId,flatten:true});
 const call=(m,p={})=>b.send(m,p,sessionId);
 let monitorSound=false;rec.flipWaveRequests=[];
 const record=process.argv.includes('--record')&&c.images&&!c.skip,frames=[];let directory;
 if(record){directory=path.join(out,c.id+'-frames');fs.mkdirSync(directory,{recursive:true});}
 b.events.set(sessionId,m=>{if(monitorSound&&m.method==='Network.requestWillBeSent'&&/\bturn-opt\.wav(?:[?#]|$)/i.test(m.params.request?.url||''))rec.flipWaveRequests.push('turn-opt.wav');if(m.method==='Page.screencastFrame'){const data=m.params;call('Page.screencastFrameAck',{sessionId:data.sessionId}).catch(()=>{});if(record){const file=String(frames.length).padStart(4,'0')+'.jpg';fs.writeFileSync(path.join(directory,file),Buffer.from(data.data,'base64'));frames.push({file,time:data.metadata.timestamp});}}if(m.method==='Runtime.exceptionThrown')rec.errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(m.method==='Network.loadingFailed'&&!m.params.canceled)rec.errors.push(m.params.errorText);});
 const ev=async expr=>{const r=await call('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 const until=async(expr,timeout=6000)=>{const t=Date.now();do{try{if(await ev(expr))return;}catch{}await sleep(45);}while(Date.now()-t<timeout);throw Error('Timed out: '+expr);};
 const q=s=>'document.querySelector('+JSON.stringify(s)+')',phase=q('.history-room')+'.dataset.bookStage',book='button[data-book="open"]',draw='button[data-book="draw"]',stage=q("section[data-book='turn']");
 const point=async sel=>{const r=await ev('(()=>{const e='+q(sel)+';if(!e) return null;e.scrollIntoView({block:"nearest"});const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2,b.width,b.height]})()');assert.ok(r&&r[2]>0&&r[3]>0,'visible target: '+sel+' '+JSON.stringify(r));return r;};
 const dispatch=async(x,y,d=1)=>{if(c.touch){await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}],modifiers:0});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}else {await call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:d});await call('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:d});}};
 const press=async(sel)=>{const [x,y]=await point(sel);await dispatch(x,y);};
 const live=async()=>ev('(()=>{const s=JSON.parse(localStorage.getItem('+JSON.stringify(key)+'))?.state;const j=JSON.parse(localStorage.getItem('+JSON.stringify(jkey)+'));return {coins:s?.economy?.coins,jade:s?.economy?.jade,n:s?.economy?.normalDraws,j:s?.economy?.jadeDraws,journal:j?.items?.map(o=>o.id),refund:j?.jadeRefundTotal??0,pity:s?.economy?.pityPacks?.srPlus??0,hand:s?.cards?.map(o=>o.id),drawCount:s?.drawCount};})()');
 const shot=async name=>{const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(path.join(out,c.id+'-'+name+'.png'),Buffer.from(r.data,'base64'));};
 const layout=async ()=>ev('(()=>{const r=document.querySelector("#history-book"),a=r.querySelector(".history-room"),v=[...a.querySelectorAll(":scope>section[data-book]")].filter(e=>!e.hidden && getComputedStyle(e).display!=="none").map(e=>e.dataset.book);return {visible:v,overflow:r.scrollWidth-r.clientWidth,windowOverflow:document.documentElement.scrollWidth-innerWidth,active:a.dataset.bookStage,liveOpening:r.dataset.liveOpening||"",skip:!document.querySelector("section[data-book=turn]").hidden};})()');
 try{
  await call('Page.enable');await call('Runtime.enable');await call('Network.enable');
  await call('Emulation.setDeviceMetricsOverride',{width:c.w,height:c.h,mobile:!!c.touch,deviceScaleFactor:1});
  if(c.touch)await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:c.reduce?'reduce':'no-preference'}]});
  const preload=await call('Page.addScriptToEvaluateOnNewDocument',{source:'localStorage.setItem('+JSON.stringify(key)+','+JSON.stringify(fixture(c))+');('+installHostTiming.toString()+')();('+installPreloadProbe.toString()+')();'});
  const url=c.entry==='standalone'?pathToFileURL(path.join(root,'山河列传.html')).href:'http://127.0.0.1:'+server.address().port+'/index.html';
  const nav=await call('Page.navigate',{url});if(nav.errorText)throw Error(nav.errorText);await until('document.readyState==="complete"&&!!window.ShanheHistoryBook&&!!document.querySelector(".history-room")',20000);await call('Page.removeScriptToEvaluateOnNewDocument',preload);
  if(!await ev(q('#history-book')+'.open'))await press('#open-book-hud');await until(phase+'==="cover"');
  await sleep(90);
  const base=await live();check(base.coins===(c.coins??5000)&&base.jade===(c.jade??500),'isolated deterministic saved balance',base);
  check(await ev(q('button[data-book="sound"]')+'.getAttribute("aria-pressed")')==='true','game sound enabled before draw');await ev('('+installProbe.toString()+')('+String(process.argv.includes('--light-probe'))+')');
  rec.timingOnly=process.argv.includes('--light-probe');
  const cssVariants={'one-chart':'#history-book .book-cine-chart .cine-comets{display:none!important}', 'simple-paper':'#history-book .book-turn-imprint::before,#history-book .book-turn-imprint::after{display:none!important}', 'simple-bg':'#history-book[open]>.history-room[data-book-stage=turn]{background-image:url(assets/history-book/night-painted-wide.webp)!important}', 'static-chart':'#history-book .book-cine-chart .cine-ring,#history-book .book-cine-chart .cine-comets,#history-book .book-cine-chart .cine-motes{animation:none!important}', 'no-filter':'#history-book .book-turn-imprint,#history-book .book-cine-note{filter:none!important;box-shadow:none!important}', 'no-chart':'#history-book .book-cine-chart{visibility:hidden!important}', 'no-haze':'#history-book .book-cine-haze,#history-book .book-cine-beam{visibility:hidden!important}'};
  if(opt('perf-variant')){const variant=opt('perf-variant');if(!cssVariants[variant])throw Error('unknown diagnostic variant');rec.perfVariant=variant;await ev('(()=>{const s=document.createElement("style");s.textContent='+JSON.stringify(cssVariants[variant])+';document.head.append(s);})()');}
  if(c.currency==='jade')await press('[data-volume-id="jade"]');
  await press('[data-book-count="'+c.count+'"]');await until(q('[data-book-count="'+c.count+'"]')+'.getAttribute("aria-pressed")==="true"');
  const l=await layout();check(l.visible.join()==='cover'&&l.overflow<=2,'only cover visible, no horizontal overflow',l);
  if(!baseline&&!oldClick)check(await ev('getComputedStyle(document.querySelector("#history-book")).animationName==="none"'),'fullscreen book has no inherited popup scaling animation');
  if(!baseline&&!oldClick){await sleep(65);check(await ev('window.__qaReveal.mapCover===0 && getComputedStyle(document.querySelector("#history-book"),"::backdrop").backdropFilter==="none"'),'opaque cover skips needless hidden-map draw and backdrop blur');}
  if(!baseline&&!oldClick){const decoded=await ev('window.__qaCineDecodes');check(decoded.includes('core')&&decoded.every(g=>['core','n','r','sr'].includes(g)),'only shared and ordinary cinematic art decoded before the actual draw',decoded);}
  if(c.images)await shot('cover');
  if(baseline){await press(book);await sleep(110);const after=await live();check(await ev(phase)==='cover'&&after.n===base.n&&after.coins===base.coins,'old ordinary click does not draw');return;}
  check(await ev(q(draw)+'?.tagName')==='BUTTON','native cost CTA');
  if(!baseline){
    const ticket=await ev('(()=>{const b=document.querySelector(".book-cover-cta"),r=b.getBoundingClientRect(),a=b.querySelector(".book-cost-amount").getBoundingClientRect(),icons=Array.from(b.querySelectorAll(".book-ticket-currency svg")).filter(x=>getComputedStyle(x).display!=="none");return {kind:b.dataset.currency,icons:icons.map(x=>x.dataset.ticketIcon),inside:a.left>=r.left&&a.right<=r.right&&a.top>=r.top&&a.bottom<=r.bottom,height:r.height}})()');
    check(ticket.icons.length===1&&ticket.icons[0]===(c.currency==='jade'?'jade':'coins')&&ticket.inside&&ticket.height>=44,'currency-specific antique ticket icon and unclipped cost',ticket);
  }

  if(c.blocked){check(await ev(q(draw)+'.disabled && '+q(book)+'.disabled'),'both entries disabled on shortfall');await press(draw);await press(book);check((await live()).n===0&&await ev(phase)==='cover','unaffordable click cannot settle');return;}
  await ev('window.__qaStages=[];new MutationObserver(()=>{const el=document.querySelector(".history-room");window.__qaStages.push([el.dataset.bookStage,performance.now()]);}).observe(document.querySelector(".history-room"),{attributes:true,attributeFilter:["data-book-stage"]});');
  if(c.pity){await press('button[data-book="pity"]');await until(phase+'==="pity"');}
  const target=c.pity?'.pity-pack-btn:enabled':c.cta?draw:book;const [x,y]=await point(target);
  const coverOrigin=await ev('(()=>{const b=document.querySelector(".book-cover-art").getBoundingClientRect(),d=document.querySelector("#history-book").getBoundingClientRect();return {x:b.x-d.x,y:b.y-d.y,w:b.width,h:b.height}})()');
  if(record){await call('Page.startScreencast',{format:'jpeg',quality:88,maxWidth:c.w,maxHeight:c.h,everyNthFrame:1});await sleep(180);}
  if(c.key)await ev('window.__keys=[];for(const k of ["focusin","keydown","keypress","keyup","click"])document.addEventListener(k,e=>window.__keys.push([k,e.target.dataset.book||e.target.tagName,e.key,e.detail]),true)');
  monitorSound=true;await ev('window.__qaReveal.arm()');
  if(c.key){await ev(q(target)+'.focus()');await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13,text:'\r',unmodifiedText:'\r'});await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});}else{await dispatch(x,y);if(c.double)await dispatch(x,y,2);}
  let mid,preview;if(!c.reduce&&!c.pity){await until(phase+'==="turn"',1000);const bridge=await ev('(()=>{const o=document.querySelector(".book-cine-origin"),s=o.style;return {hidden:o.hidden,x:parseFloat(s.getPropertyValue("--origin-x")),y:parseFloat(s.getPropertyValue("--origin-y")),w:parseFloat(s.getPropertyValue("--origin-w")),h:parseFloat(s.getPropertyValue("--origin-h"))}})()');if(!bridge.hidden){check(Math.abs(bridge.x-coverOrigin.x)<2 && Math.abs(bridge.y-coverOrigin.y)<2 && Math.abs(bridge.w-coverOrigin.w)<2 && Math.abs(bridge.h-coverOrigin.h)<2,'camera bridge starts from exact original cover rectangle',{bridge,coverOrigin});rec.bridge=bridge;}mid=await layout();check(mid.visible.join()==='turn'&&mid.overflow<=2,'dedicated turn hides cover and result',mid);const spread=await ev('(()=>{const b=document.querySelector(".book-turn-imprint"),l=b.querySelector(".cine-spread-left"),r=b.querySelector(".book-turn-typeset");return {width:b.offsetWidth,height:b.offsetHeight,left:l?.offsetWidth||0,right:r?.offsetWidth||0,gap:l&&r?r.offsetLeft+(r.offsetParent===b?0:r.offsetParent.offsetLeft)-(l.offsetLeft+l.offsetWidth):null,texture:getComputedStyle(b).backgroundImage!=="none"}})()');check(spread.width/spread.height>1.30&&spread.left>0&&spread.right>0&&spread.gap>=0&&spread.gap<spread.width*.15&&spread.texture,'complete textured open-book spread has two separate page interiors',spread);rec.spread=spread;const geo=await ev('(()=>{const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};return {bound:rect(".book-turn-stage"),paper:rect(".book-turn-imprint"),skip:rect("button[data-book=skip]"),w:innerWidth,h:innerHeight,top:getComputedStyle(document.querySelector(".book-topbar")).display,selection:String(getSelection()),select:getComputedStyle(document.querySelector(".book-turn-typeset")).userSelect}})()');rec.stageGeometry=geo;
  check(geo.top==='none'&&Math.abs(geo.bound.x)<=20&&Math.abs(geo.bound.y)<=8&&Math.abs(geo.bound.w-geo.w)<=20&&Math.abs(geo.bound.h-geo.h)<=12,'stage spans viewport without obsolete navigation',geo);
  check(geo.paper.x>=-20&&geo.paper.x+geo.paper.w<=geo.w+20&&geo.paper.y>=-20&&geo.paper.y+geo.paper.h<=geo.h+20,'single entering paper remains inside the stage',geo);
  check(geo.skip.y>=0&&geo.skip.y<=56&&geo.skip.w>=43&&geo.skip.h>=43,'skip visible near top with tap area',geo);
  check(geo.selection===''&&geo.select==='none','double tap does not blue-select reveal text',geo);
  preview=await ev('({name:document.querySelector(".cine-note-name").textContent,rank:document.querySelector(".cine-note-rank").textContent,grade:document.querySelector(".history-room").dataset.cinematicGrade})');check(!!preview.name&&!!preview.rank,'actual settled first card shown in the reveal leaf',preview);if(c.expectedRank)check(preview.rank===c.expectedRank&&preview.grade===c.expectedRank.toLowerCase().replace('+','-plus'),'deterministic rarity matches settled outcome',preview);if(c.multiRarity){const actual=await ev('(()=>{const s=JSON.parse(localStorage.getItem("shanhe-liezhuan-v10")).state,j=JSON.parse(localStorage.getItem("shanhe-liezhuan-v14-book-reveal"));return j.items.map(i=>Shanhe.cardRank(i.preview||s.cards.find(c=>c.id===i.id)))})()');const tiers=['N','R','SR','SR+','SSR','UR'];const high=tiers[Math.max(...actual.map(r=>tiers.indexOf(r)))];c.expectedRanks=actual;c.expectedBatchGrade=high.toLowerCase().replace('+','-plus');rec.actualRanks=actual;check(actual.length===c.count&&(c.allowFirstRare||!['SR+','SSR','UR'].includes(actual[0]))&&actual.slice(1).some(r=>['SR+','SSR','UR'].includes(r))&&(!c.sameTier||actual.some((r,i)=>i>1&&['SR+','SSR','UR'].includes(r)&&r===actual[i-1]))&&preview.rank===actual[0]&&preview.grade===c.expectedBatchGrade,'batch maximum omen does not reorder actual first card', {actual,preview});}
  const rarityEffects=await ev('(()=>{const room=document.querySelector(".history-room"),sig=document.querySelector(".cine-tier-signature"),accent=document.querySelector(".cine-tier-accent"),ground=document.querySelector(".cine-guofeng-ground");return {motif:room.dataset.cinematicMotif,signature:sig?getComputedStyle(sig).display:null,signatureImage:sig?getComputedStyle(sig).backgroundImage!=="none":false,accent:accent?getComputedStyle(accent).display:null,accentImage:accent?getComputedStyle(accent).backgroundImage!=="none":false,signatureMotion:sig?getComputedStyle(sig).animationName:null,accentMotion:accent?getComputedStyle(accent).animationName:null,ground:ground?getComputedStyle(ground).backgroundImage!=="none":false,legacy:!!document.querySelector(".cine-ring,.cine-comets,.cine-rare-halo,.cine-ur-celestial"),title:document.querySelector(".book-cine-rare-title span").textContent}})()');const expectedMotif=({"sr-plus":"vermilion-seal","ssr":"golden-cranes","ur":"imperial-dragon"})[preview.grade]||"ink-clouds";check(rarityEffects.motif===expectedMotif&&rarityEffects.ground&&!rarityEffects.legacy&&((rarityEffects.signature!=="none"&&rarityEffects.signatureImage)===(expectedMotif!=="ink-clouds"))&&((rarityEffects.accent!=="none"&&rarityEffects.accentImage)===(expectedMotif!=="ink-clouds"))&&(expectedMotif==="ink-clouds"||rarityEffects.signatureMotion!==rarityEffects.accentMotion),'guofeng motif is unique for settled rarity and no sci-fi orbit remains',rarityEffects);rec.rarityEffects=rarityEffects;
  const hinge=await ev('(()=>{const e=document.querySelector(".book-cine-origin"),a=e.getAnimations().find(k=>k.animationName==="cineOrigin"),s=getComputedStyle(e),d=document.querySelector("#history-book");return {hidden:e.hidden,w:e.offsetWidth,pivot:parseFloat(s.transformOrigin),x:parseFloat(e.style.getPropertyValue("--origin-hinge-x")),frame:d.offsetWidth,frames:a?.effect.getKeyframes().map(k=>[k.offset,+k.opacity,k.transform])||[]}})()');
  if(!hinge.hidden)check(Math.abs(hinge.pivot-hinge.w)<2&&Math.abs(hinge.x+hinge.w-hinge.frame/2)<2&&hinge.frames.some(k=>k[0]===.19&&k[1]>.15&&k[1]<.55)&&hinge.frames.some(k=>k[0]>=.22&&k[1]===0),"actual clicked cover swings toward its right-hand spine before the spread unfolds",hinge);

  if(await ev('!!document.querySelector(".cine-hinged-leaf")')){
    const direct=await ev(`(()=>{const b=document.querySelector(".book-turn-imprint"),c=b.querySelector(".cine-hinged-leaf"),r=b.querySelector(".cine-right-leaf"),a=c.getAnimations().find(x=>x.animationName==="cineDirectHinge"),p=b.getAnimations().find(x=>x.animationName==="cineSpreadArrival");return {book:b.offsetWidth,cover:c.offsetWidth,coverOffset:c.offsetLeft,pivot:parseFloat(getComputedStyle(c).transformOrigin),right:getComputedStyle(r).transform,old:getComputedStyle(document.querySelector(".book-cine-origin")).display,hinge:a?.effect.getKeyframes().map(k=>[k.offset,k.transform]),bookStart:p?.effect.getKeyframes().filter(k=>k.offset<=.30).map(k=>k.transform)}})()`);
    check(direct.old==="none"&&direct.right==="none"&&Math.abs(direct.cover-direct.book/2)<2&&Math.abs(direct.pivot-direct.cover)<2&&Math.abs(direct.coverOffset)<2,"book stays fixed and only half-width cover pivots around the binding",direct);
    check(direct.hinge.some(k=>k[1]==="rotateY(0deg)")&&direct.hinge.some(k=>k[1]==="rotateY(180deg)")&&direct.hinge.every(k=>/^rotateY\(/.test(k[1]))&&new Set(direct.bookStart).size===1,"rightward hinge opens without translating or compressing book",direct);
  }

  const cardMaterial=await ev('(()=>{const s=getComputedStyle(document.querySelector(".book-cine-note"));return {image:s.backgroundImage.slice(0,180),repeat:s.backgroundRepeat,hasGradient:s.backgroundImage.includes("gradient("),size:s.backgroundSize}})()');
  check(!cardMaterial.hasGradient&&cardMaterial.repeat==="no-repeat"&&(c.entry!=="module"||cardMaterial.image.includes("cine-note-material-c17.webp")),"single precomposited archival card material replaces costly multi-layer background",cardMaterial);

  const flightCurve=await ev('(()=>{const f=document.querySelector(".book-cine-note").getAnimations().find(a=>a.animationName==="cineNoteFlight"),p=document.querySelector(".book-turn-imprint").getAnimations().find(a=>a.animationName==="cineSpreadArrival");return {card:f?.effect.getKeyframes().map(k=>[k.offset,+k.opacity,k.transform]),book:p?.effect.getKeyframes().map(k=>[k.offset,+k.opacity,k.transform])}})()');
  check(flightCurve.card?.some(k=>k[0]===.60&&k[1]>=.18&&k[1]<=.65)&&flightCurve.card?.some(k=>k[0]===.68&&k[1]>=.85)&&flightCurve.card.length>=17&&flightCurve.book?.length>=17,"paper rises gradually from the visible book instead of jumping between coarse poses",flightCurve.card?.map(k=>k.slice(0,2)));
  const decoded=await ev('window.__qaCineDecodes');const rareDecoded=decoded.filter(g=>['sr-plus','ssr','ur'].includes(g));check(['sr-plus','ssr','ur'].includes(preview.grade)?rareDecoded.length>0&&rareDecoded.every(g=>g===preview.grade):rareDecoded.length===0,"only the actual settled grade preloads its extra motifs",{grade:preview.grade,rareDecoded});
  const inkSeal=await ev('(()=>{const s=getComputedStyle(document.querySelector(".book-turn-vermilion"));return {image:s.backgroundImage!=="none",motion:s.animationName,filter:s.filter}})()');const stampMotion=({"sr-plus":"cineInkedSealVermilion","ssr":"cineInkedSealCrane","ur":"cineInkedSealImperial"})[preview.grade]||"cineInkedSealCommon";check(inkSeal.image&&inkSeal.motion===stampMotion&&inkSeal.filter==="none","book seal uses textured ink, with distinct actual grade motion rather than generic filtered sticker",inkSeal);
  const paperInk=await ev('(()=>{const e=document.querySelector(".cine-note-inner"),a=e.getAnimations().find(k=>k.animationName==="cineNoteInk");return a?.effect.getKeyframes().map(k=>[k.offset,+k.opacity])||[]})()');
  check(flightCurve.card?.some(k=>k[0]===.54&&k[1]>.05&&k[2].includes("skewY"))&&flightCurve.card?.some(k=>k[0]===.72&&k[2].includes("skewY"))&&paperInk.some(k=>k[0]===.58&&k[1]<.3)&&paperInk.some(k=>k[0]===.76&&k[1]===1),"emerging paper bends visibly and the actual printed card comes naturally into focus",{paperInk,flight:flightCurve.card?.filter(k=>[.54,.60,.72,.76,1].includes(k[0]))});


  const materialArt=await ev('(()=>{const p=getComputedStyle(document.querySelector(".book-turn-imprint")),a=getComputedStyle(document.querySelector(".cine-tier-signature"));return {paper:p.backgroundImage,signature:a.backgroundImage}})()');
  // On module entry asset paths are visible. Standalone ships identical baked images as embedded data.
  if(c.entry==="module"){check(materialArt.paper.includes("cine-archival-left-c21d.webp"),"actual historical paper texture is used in the open spread",materialArt.paper.slice(0,180));if(preview.grade==="sr-plus")check(materialArt.signature.includes("guofeng-seal-upper-sr-plus-c13.webp"),"SR+ uses reworked archival ink motif rather than the old line-art",materialArt.signature.slice(0,180));}

  if(preview.grade==="ssr"||preview.grade==="ur"){const beats=await ev('(()=>{const frames=sel=>document.querySelector(sel).getAnimations()[0].effect.getKeyframes().map(k=>[k.offset,+k.opacity]);return {upper:frames(".cine-tier-signature"),lower:frames(".cine-tier-accent")}})()');check(preview.grade==="ur"?beats.upper.some(k=>k[0]<=.20&&k[1]>=.6):beats.upper.some(k=>k[0]<=.24&&k[1]>=.6)&&beats.lower.some(k=>k[0]<=.34&&k[1]>=.6),'cranes and dragon arrive visibly before the spread obscures the motif',beats);rec.earlyBeats=beats;}
  const localMotion=await ev('(()=>{const a=getComputedStyle(document.querySelector(".cine-wing-upper")),b=getComputedStyle(document.querySelector(".cine-wing-lower")),f=getComputedStyle(document.querySelector(".cine-local-current"));return {upper:a.display!=="none"&&a.backgroundImage!=="none"?a.animationName:"",lower:b.display!=="none"&&b.backgroundImage!=="none"?b.animationName:"",current:f.display!=="none"&&f.backgroundImage!=="none"?f.animationName:""}})()');
  check(preview.grade==="ssr"?!!localMotion.upper&&!!localMotion.lower&&localMotion.upper!==localMotion.lower&&!localMotion.current:preview.grade==="ur"?!!localMotion.current&&!localMotion.upper&&!localMotion.lower:!localMotion.upper&&!localMotion.lower&&!localMotion.current,'localized wing flex and dragon current only appear on matching rare grades',localMotion);rec.localMotion=localMotion;
  if(preview.grade==="ur"&&c.entry==="module"){const gold=await ev('(()=>{const s=[".cine-tier-signature",".cine-local-current",".cine-tier-accent"];return s.map(x=>getComputedStyle(document.querySelector(x)).backgroundImage)})()');check(gold.every(x=>x.includes("-c16.webp")),"UR uses authentic woven dragon, aligned body highlight and imperial clouds",gold.map(x=>x.slice(0,140)));}

  if(preview.grade==="ssr"&&c.entry==="module"){const woven=await ev('(()=>{const s=[".cine-tier-signature",".cine-tier-accent",".cine-wing-upper",".cine-wing-lower"];return s.map(x=>getComputedStyle(document.querySelector(x)).backgroundImage)})()');check(woven.every(x=>x.includes("-c15.webp")),"both actual archival embroidered cranes retain separate body and wing sprites",woven.map(x=>x.slice(0,140)));}

  if(preview.grade==="ssr"||preview.grade==="ur"){const geometry=await ev('(()=>{const a=document.querySelector(".cine-wing-upper"),b=document.querySelector(".cine-wing-lower"),f=document.querySelector(".cine-local-current"),c=document.querySelector(".book-cine-chart");return {upper:a.offsetWidth,lower:b.offsetWidth,current:f.offsetWidth,chart:c.offsetWidth}})()');check(preview.grade==="ssr"?geometry.upper>0&&geometry.lower>0&&geometry.upper<geometry.chart*.32&&geometry.lower<geometry.chart*.32:geometry.current>0&&geometry.current<geometry.chart*.8,"local effect is cropped rather than allocating an opaque full theatre",geometry);rec.localGeometry=geometry;}


  if(expectedMotif!=="ink-clouds"){const illumination=await ev('(()=>{const p=getComputedStyle(document.querySelector(".book-turn-imprint"),"::after"),c=document.querySelector(".book-cine-note"),q=getComputedStyle(c,"::after");return {paper:p.display,light:p.animationName,card:c.dataset.cardGrade,edge:q.animationName}})()');check(illumination.paper!=="none"&&illumination.light!=="none"&&(!["sr-plus","ssr","ur"].includes(illumination.card)||illumination.edge!=="none"),'rare omen casts corresponding material light, card edge follows actual rank',illumination);rec.illumination=illumination;}

  if(c.images){await sleep(140);await shot('turn');if(process.argv.includes('--sequence')&&!c.skip&&!c.reload&&!oldClick){for(const [mark,t] of [...(process.argv.includes('--hinge-sequence')?[['closed',350],['fold',470],['spine',570]]:[]),['omen',635],['flight',940],['mid',1640],['seal',2240],['late',3150]]){await until('performance.now()-window.__qaStages.find(k=>k[0]==="turn")[1]>='+t,4000);if(await ev(phase)==='turn'){const now=await ev('performance.now()-window.__qaStages.find(k=>k[0]==="turn")[1]');await shot('turn-'+mark);(rec.shotAt??={})[mark]=Math.round(now);if(mark==='mid'){const g=await ev('(()=>{const r=document.querySelector(".book-turn-imprint").getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,w:innerWidth,h:innerHeight}})()');rec.zoomBounds=g;check(g.left>=-2&&g.right<=g.w+2&&g.top>=-2&&g.bottom<=g.h+2,'camera push keeps the full book within the visible viewport',g);}
 if(preview.grade==="ssr"||preview.grade==="ur"){(rec.localFrames??={})[mark]=await ev('(()=>{const u=getComputedStyle(document.querySelector(".cine-wing-upper")),l=getComputedStyle(document.querySelector(".cine-wing-lower")),f=getComputedStyle(document.querySelector(".cine-local-current"));return {upper:u.transform,lower:l.transform,current:f.clipPath,opacity:+f.opacity}})()');}
}}}}}
    if(c.key){await sleep(100);rec.keys=await ev('window.__keys');}const settled=await live(),delta=c.currency==='jade'?settled.j-base.j:settled.n-base.n;
  check(delta===(c.pity?0:c.count),'one and only one settlement for '+c.count+' draws',settled);
  check(settled.coins===base.coins-(c.currency==='jade'||c.pity?0:c.count*100)&&settled.jade===base.jade-(c.currency==='jade'?c.count*10:0)+settled.refund,'correct coins/jade with duplicate refund',settled);
  check(settled.journal?.length===c.count,'journal matches number of cards',settled);
  if(c.pity)check(base.pity===1&&settled.pity===0,'pity consumes one owned pack rather than new currency',settled);
  const beforeReload=await ev('window.__qaReveal.events.slice()');
  if(c.reload){await call('Page.reload',{ignoreCache:true});await until('document.readyState==="complete"&&'+phase+'==="result"');const restored=await live();check(JSON.stringify(restored)===JSON.stringify(settled),'refresh during reveal restores identical batch and balance');await ev('('+installProbe.toString()+')('+String(process.argv.includes('--light-probe'))+')');}
  else if(c.skip){await press('button[data-book="skip"]');await until(phase+'==="result"');}
  await until(phase+'==="result"');const post=await layout();check(post.visible.join()==='result'&&!post.skip&&!post.liveOpening&&post.overflow<=2,'clean single result with no old motion overlay or horizontal overflow',post);
  const times=await ev('window.__qaStages||[]');const turn=times.find(k=>k[0]==='turn'),result=times.find(k=>k[0]==='result');if(turn&&result)rec.turnMs=Math.round(result[1]-turn[1]);
  if(!c.skip&&!c.reload&&!c.reduce&&!c.pity)check(oldClick?(rec.turnMs>=800&&rec.turnMs<1500):(rec.turnMs>=3100&&rec.turnMs<=5100),'observed natural unskipped reveal duration',rec.turnMs);
  if(c.reduce&&rec.turnMs!==undefined)check(rec.turnMs<350,'reduced-motion path bypasses long animation',rec.turnMs);
  const natural=!c.reload&&!c.skip&&!c.pity&&!c.reduce;
  if(rec.localFrames&&natural){const frames=Object.values(rec.localFrames);if(preview.grade==="ssr"){check(new Set(frames.map(x=>x.upper)).size>1&&new Set(frames.map(x=>x.lower)).size>1,"actual wing transforms vary over original timeline",frames);}else{check(new Set(frames.map(x=>x.current)).size>1&&frames.some(x=>x.opacity>.2),"gold current travels along dragon during original timeline",frames);}}

  if(preview){const resultName=await ev(q('.history-name')+'.textContent');check(resultName===preview.name,'revealed leaf and first result carry identical real character',preview);}
  if(c.images)await shot('result');
  if(!c.reload)await sleep(natural?510:50);
  const pr=c.reload?null:await ev('(()=>{const s=window.__qaReveal;s.active=false;return {events:s.events,paint:s.paint,phases:s.phases,actions:s.actions,hooks:window.__qaHooks||[],longtasks:s.longtasks,mapPaints:s.mapPaints,mapAfter:s.mapAfter,noteEnds:s.noteEnds}})()');
  monitorSound=false;rec.audio=c.reload?beforeReload:pr.events;
  if(oldClick)check(rec.audio.some(e=>e.kind==='play()'&&e.flip),'previous release invoked the page-flip soundtrack',rec.audio);
  else check(!rec.audio.some(e=>e.flip||e.kind==='play()'||e.kind==='Audio()')&&rec.flipWaveRequests.length===0,'no HTML audio construction/play or page-flip call during this draw',rec.audio);
  if(pr){const reveal=pr.phases.find(e=>e.phase==='result'),skipped=pr.actions.find(e=>e.k==='click'&&e.button==='skip');
    if(c.skip){rec.skipResponseMs=reveal&&skipped?Math.round(reveal.at-skipped.at):null;check(rec.skipResponseMs!==null&&rec.skipResponseMs>=0&&rec.skipResponseMs<300,'skip click reveals promptly',rec.skipResponseMs);}
    if(c.reduce){const trigger=pr.actions.find(e=>e.k==='keydown');rec.keyboardResponseMs=trigger&&reveal?Math.round(reveal.at-trigger.at):null;check(rec.keyboardResponseMs!==null&&rec.keyboardResponseMs>=0&&rec.keyboardResponseMs<350,'reduced-motion keyboard activation reveals promptly',rec.keyboardResponseMs);}
    if(c.pity){check(rec.turnMs<700,'pity does not wait through regular long reveal',rec.turnMs);}
    check(pr.mapPaints===0,'fully occluded world canvas avoids redundant draws during cinematic',pr.mapPaints);
    rec.mapPaintsDuring=pr.mapPaints;rec.mapPaintsAfter=pr.mapAfter;
    if(natural){check(pr.mapAfter>0,'world rendering resumes after cinematic',pr.mapAfter);check(pr.noteEnds.length===1&&pr.noteEnds[0]<=pr.phases.find(x=>x.phase==='result')?.at,'real card animation finishes before reveal',pr.noteEnds);rec.noteEndMs=Math.round(pr.noteEnds[0]-pr.phases.find(x=>x.phase==='turn').at);}

    const turnFrames=pr.paint.filter(k=>k[1]==='turn'),gaps=turnFrames.slice(1).map((k,i)=>k[0]-turnFrames[i][0]).sort((a,b)=>a-b);rec.raf={count:turnFrames.length,p95Ms:+(gaps[Math.floor(gaps.length*.95)]||0).toFixed(1),maxMs:+(gaps.at(-1)||0).toFixed(1)};
    if(turnFrames.length>1){const t0=turnFrames[0][0];rec.raf.largest=turnFrames.slice(1).map((k,i)=>({from:Math.round(turnFrames[i][0]-t0),to:Math.round(k[0]-t0),ms:Math.round(k[0]-turnFrames[i][0])})).sort((a,b)=>b.ms-a.ms).slice(0,5);}
    const trigger=pr.actions.find(x=>x.button==='draw'||x.button==='open');
    rec.diagnostic={trigger:trigger?.at,phase:pr.phases.find(x=>x.phase==='turn')?.at,firstTurnFrame:turnFrames[0]?.[0],hooks:pr.hooks,longtasks:pr.longtasks};
    if(!oldClick&&!rec.timingOnly){const enter=pr.paint.filter(k=>k[1]==='result'&&k[2]);rec.fade={samples:enter.length,minOpacity:enter.length?Math.min(...enter.map(k=>k[3])):null,maxOpacity:enter.length?Math.max(...enter.map(k=>k[3])):null,durationMs:reveal?.animations?.map(a=>a.duration),marker:reveal?.marker};
      if(natural){const last=turnFrames.at(-1);rec.lastPaperOpacity=last?.[4];rec.lastNoteOpacity=last?.[5];check(typeof rec.lastNoteOpacity==='number'&&rec.lastNoteOpacity>=.92&&rec.lastPaperOpacity<=.03,'last frame isolates the actual opaque character leaf', {book:rec.lastPaperOpacity,note:rec.lastNoteOpacity});check(pr.phases.some(e=>e.phase==='result'&&e.marker==='true')&&enter.some(k=>k[3]>.01&&k[3]<.99)&&pr.paint.at(-1)[3]>.99,'natural reveal visibly fades in to full opacity',rec.fade);}
      else check(!pr.phases.some(e=>e.phase==='result'&&e.marker==='true'),'skip, reduced-motion and pity bypass natural fade',rec.fade);}
  }else if(!oldClick){check(await ev('!document.querySelector(".history-room").dataset.revealEntering && +getComputedStyle(document.querySelector(".history-folio")).opacity>.99'),'recovered result is immediate without fade');}
  if(record){await sleep(260);await call('Page.stopScreencast');check(frames.length>=6,'continuous recorded frame series',frames.length);
    const concat=[];for(let i=0;i<frames.length;i++){const fr=frames[i];concat.push("file '"+fr.file+"'","duration "+(i+1<frames.length?Math.max(.001,frames[i+1].time-fr.time):.28).toFixed(5));}concat.push("file '"+frames.at(-1).file+"'");fs.writeFileSync(path.join(directory,'sequence.txt'),concat.join('\n'));
    const clip=path.join(out,c.id+'-original-speed.mp4');const {spawnSync}=require('node:child_process'),enc=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-f','concat','-safe','1','-i',path.join(directory,'sequence.txt'),'-vf','fps=24,scale=trunc(iw/2)*2:trunc(ih/2)*2','-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-crf','18','-movflags','+faststart','-threads','2',clip],{windowsHide:true,encoding:'utf8'});
    check(enc.status===0&&fs.existsSync(clip),'original-speed capture encoded from frame timestamps',enc.stderr||enc.error?.message);rec.recording=clip;rec.frames=frames.length;
    const black=spawnSync('ffmpeg',['-hide_banner','-i',clip,'-vf','blackdetect=d=0.08:pix_th=0.04:pic_th=0.99','-an','-f','null','-'],{windowsHide:true,encoding:'utf8'});const intervals=(black.stderr||'').match(/black_start:[^\r\n]*/g)||[];rec.blackIntervals=intervals;check(black.status===0&&!intervals.length,'no full-frame black interval of 80ms or more in recording',intervals);}
  if(c.bookmarks){const buttons='.book-tabs button';check((await ev('document.querySelectorAll('+JSON.stringify(buttons)+').length'))===3,'three result bookmarks');await press(buttons+':nth-child(2)');await until(q(buttons+':nth-child(2)')+'.getAttribute("aria-pressed")==="true"');await press(buttons+':nth-child(3)');await until(q(buttons+':nth-child(3)')+'.getAttribute("aria-pressed")==="true"');await press('button[data-book="back"]');await until(q(buttons+':nth-child(2)')+'.getAttribute("aria-pressed")==="true"');check((await live()).n===settled.n,'bookmark navigation does not settle again');}
  if(c.expectedRanks){
    const readResult=()=>ev('(()=>{const el=document.querySelector(".book-result-omen"),s=getComputedStyle(el),a=el.getAnimations()[0];window.__omenIds??=new WeakMap();window.__nextOmenId??=1;if(a&&!window.__omenIds.has(a))window.__omenIds.set(a,window.__nextOmenId++);return {rank:document.querySelector(".folio-rank").textContent,omen:document.querySelector(".history-room").dataset.resultOmen||"",shown:s.display!=="none"&&s.backgroundImage!=="none",animationId:a?window.__omenIds.get(a):0}})()');
    check((await readResult()).rank===c.expectedRanks[0],'first actual multi-draw result rank is unchanged');
    const freshIds=new Set();
    for(let i=1;i<c.expectedRanks.length;i++){
      await press('button[data-book="continue"]');const now=await readResult(),rank=c.expectedRanks[i],omen=['SR+','SSR','UR'].includes(rank)?rank.toLowerCase().replace('+','-plus'):'';
      check(now.rank===rank&&now.omen===omen&&now.shown===!!omen&&(!omen||(now.animationId>0&&!freshIds.has(now.animationId))),'each fresh actual rare card receives a new instance of its own tier omen',now);if(omen)freshIds.add(now.animationId);
      if(omen&&c.images)await shot('individual-'+i+'-'+omen);
      if(omen){await press('button[data-book="previous"]');check(!(await readResult()).omen,'previous card never replays rare omen');await press('button[data-book="continue"]');const revisit=await readResult();check(revisit.rank===rank&&!revisit.omen,'revisited rare card does not replay omen',revisit);}
    }
    await press('button[data-book="continue"]');await until(phase+'==="cover"');
  }else{
  if(c.count>1){await press('button[data-book="continue"]');await until('!'+q('button[data-book="previous"]')+'.disabled');await press('button[data-book="previous"]');await until(q('button[data-book="previous"]')+'.disabled');}
  for(let i=0;i<c.count;i++)await press('button[data-book="continue"]');await until(phase+'==="cover"');
  }
  const end=await live();check(end.coins===settled.coins&&end.jade===settled.jade&&end.n===settled.n&&end.j===settled.j&&JSON.stringify(end.hand)===JSON.stringify(settled.hand),'return after browsing all cards does not spend again');check(!end.journal,'finished reveal journal cleared');
  if(!baseline&&!oldClick){await press('button[data-book="close"]');await until('!document.querySelector("#history-book").open');await until('window.__qaReveal.mapClosed>0',1000);check((await live()).n===end.n,'closing book restores actual world canvas without repeat settlement');}
 }finally{b.events.delete(sessionId);await b.send('Target.disposeBrowserContext',{browserContextId}).catch(()=>{});}
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=launch();try{const v=await b.send('Browser.getVersion');report.browser=v.product;const cases=oldClick?[{id:'oldFile',entry:'standalone',w:1280,h:840,count:1},{id:'oldModule',entry:'module',w:390,h:844,touch:true,count:1}]:baseline?[{id:'baseline',entry:'standalone',w:1280,h:840,count:1,images:true}]:[
 {id:'desktop',entry:'standalone',w:1280,h:840,count:1,double:true,images:true,bookmarks:true},
 {id:'mobile390',entry:'standalone',w:390,h:844,touch:true,count:5,cta:true,images:true,bookmarks:true},
 {id:'mobile320',entry:'module',w:320,h:740,touch:true,count:10,skip:true,images:true},
 {id:'refresh',entry:'standalone',w:390,h:844,touch:true,count:5,cta:true,reload:true},
 {id:'jade',entry:'module',w:1280,h:840,count:5,currency:'jade',cta:true,skip:true},
 {id:'short',entry:'standalone',w:320,h:740,touch:true,count:10,coins:700,blocked:true},
 {id:'jadeShort',entry:'module',w:390,h:844,touch:true,count:5,currency:'jade',jade:15,blocked:true},
 {id:'pity',entry:'module',w:1280,h:840,count:1,pity:true},
 {id:'reduced',entry:'standalone',w:1280,h:840,count:1,key:true,reduce:true},
 {id:'rareRepeat',entry:'module',w:390,h:844,touch:true,count:5,currency:'jade',seed:15,multiRarity:true,allowFirstRare:true,sameTier:true,images:true},
 {id:'rareMulti',entry:'module',w:390,h:844,touch:true,count:5,currency:'jade',seed:3,multiRarity:true,images:true},
 {id:'rareSRPlus',entry:'module',w:390,h:844,touch:true,count:1,currency:'jade',seed:18,expectedRank:'SR+',images:true},
 {id:'rareSSRMobile',entry:'module',w:390,h:844,touch:true,count:1,currency:'jade',seed:15,expectedRank:'SSR',images:true},
 {id:'rareURDesktop',entry:'module',w:1280,h:840,count:1,currency:'jade',seed:83,expectedRank:'UR',images:true},
 {id:'rareSSR',entry:'module',w:1280,h:840,count:1,currency:'jade',seed:15,expectedRank:'SSR',images:true},
 {id:'rareUR',entry:'standalone',w:390,h:844,touch:true,count:1,currency:'jade',seed:83,expectedRank:'UR',images:true}
 ];if(process.argv.includes('--extra-layouts')&&!baseline&&!oldClick)cases.push({id:'portrait320Natural',entry:'module',w:320,h:740,touch:true,count:1,currency:'jade',seed:18,expectedRank:'SR+',images:true},{id:'landscape844',entry:'module',w:844,h:390,touch:true,count:1,currency:'jade',seed:83,expectedRank:'UR',images:true,cta:true},{id:'tablet768',entry:'module',w:768,h:1024,touch:true,count:1,currency:'jade',seed:15,expectedRank:'SSR',images:true},{id:'wide1920',entry:'standalone',w:1920,h:1080,count:1,images:true});for(const c of cases.filter(c=>!opt('only')||opt('only').split(',').includes(c.id))){try{if(process.argv.includes('--no-images'))c.images=false;await run(b,c);const rec=report.cases.at(-1);assert.equal(rec.errors.length,0,JSON.stringify(rec.errors));rec.pass=true;console.log('PASS',rec.name,rec.checks.length,rec.turnMs??'-');}catch(e){const rec=report.cases.at(-1);rec.pass=false;rec.failure=e.message;console.log('FAIL',rec.name,e.message,JSON.stringify(rec.errors));process.exitCode=1;}}}
 finally{await b.send('Browser.close').catch(()=>{});server.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log('Evidence:',out);}})().catch(e=>{console.error(e);process.exitCode=1;});
