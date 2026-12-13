'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {createServer}=require('node:http');
const {spawn,execFileSync}=require('node:child_process');
const {createRequire}=require('node:module');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const key='shanhe-liezhuan-v10';
const chrome=process.env.SHANHE_CHROME??'C:/Program Files/Google/Chrome/Application/chrome.exe';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'};

function oldSave(){
  require(path.join(root,'historical-cards.js'));
  require(path.join(root,'arena-abilities.js'));
  require(path.join(root,'world.js'));
  require(path.join(root,'history-book-data.js'));
  require(path.join(root,'card-provider.js'));
  const S=globalThis.Shanhe;
  const world=S.create(1218);
  const [first]=S.draw(world,2);
  const p=world.map.tiles.findIndex((_,i)=>S.isWalkable(world.map,i));
  S.deploy(world,first.id,p);
  world.tick=120; world.tickets=7;
  const raw=JSON.parse(S.serialize(world));
  delete raw.state.economy;
  return JSON.stringify(raw);
}

async function client(url){
  const socket=new WebSocket(url);
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
  let sequence=0;
  const pending=new Map(),errors=[];
  socket.onmessage=({data})=>{
    const message=JSON.parse(data);
    if(pending.has(message.id)){
      const [resolve,reject]=pending.get(message.id);
      pending.delete(message.id);
      if(message.error) reject(Error(message.error.message));
      else resolve(message.result);
    }
    if(message.method==='Runtime.exceptionThrown') errors.push(message.params.exceptionDetails);
    if(message.method==='Network.responseReceived'&&message.params.response.status>=400) errors.push(message.params.response);
    if(message.method==='Network.loadingFailed'&&!message.params.canceled) errors.push(message.params);
  };
  const send=(method,params={})=>new Promise((resolve,reject)=>{
    const id=++sequence;
    pending.set(id,[resolve,reject]);socket.send(JSON.stringify({id,method,params}));
  });
  const evaluate=async expression=>{
    const result=await send('Runtime.evaluate',{expression,returnByValue:true});
    if(result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description??result.exceptionDetails.text);
    return result.result.value;
  };
  const until=async predicate=>{
    for(let i=0;i<100;i++) {
      try {if(await evaluate(predicate))return;}catch {}
      await sleep(60);
    }
    throw Error('Timed out: '+predicate);
  };
  await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
  return {send,evaluate,until,errors,close:()=>socket.close()};
}

async function check(browser,url,width,height,legacy,zero=false){
  const page=await(await fetch(browser+'/json/new?about:blank',{method:'PUT'})).json();
  const {send,evaluate:ev,until,errors,close}=await client(page.webSocketDebuggerUrl);
  const saved='JSON.parse(localStorage.getItem('+JSON.stringify(key)+'))?.state';
  const click=selector=>ev('document.querySelector('+JSON.stringify(selector)+').click()');
  const visible=phase=>'!document.querySelector("#history-book [data-book='+phase+']").hidden';
  try {
    await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<500,deviceScaleFactor:1});
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
    const preload=await send('Page.addScriptToEvaluateOnNewDocument',{source:`
      localStorage.clear();
      localStorage.setItem('shanhe-card-draw-v1','standalone-prototype-sentinel');
      ${legacy ? `localStorage.setItem(${JSON.stringify(key)},${JSON.stringify(legacy)})` : ''}
    `});
    await send('Page.navigate',{url});
    await until('document.readyState==="complete" && !!globalThis.ShanheHistoryBook && document.querySelector("#map").width>0');
    await send('Page.removeScriptToEvaluateOnNewDocument',preload);
    const alreadyOpen=await ev('Boolean(document.querySelector("#history-book")?.open)');
    if(!alreadyOpen){await click('[data-speed="0"]');await click('#open-book-hud');}
    await until(visible('cover'));
    await click('[data-book-count="1"]');
    assert.equal(await ev('document.querySelectorAll(".history-volumes button").length'),14);
    assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth && document.querySelector("#history-book").scrollWidth<=document.querySelector("#history-book").clientWidth+1'),true);
    const initial=legacy?JSON.parse(legacy).state:{tickets:50,units:[],cards:[]};
    const initialHand=initial.cards.length;
    assert.equal(await ev('document.querySelectorAll("#hand [data-card]").length'),initialHand);
    if(zero) {
      assert.equal(await ev('document.querySelector("#history-book button[data-book=open]").disabled'),true);
      assert.match(await ev('document.querySelector(".history-message").textContent'),/金币不足/);
      return;
    }
    const turning=await ev('(()=>{const b=document.querySelector("#history-book button[data-book=open]");b.click();b.click();b.click();return {turn:'+visible('turn')+
      ',message:document.querySelector(".history-message").textContent};})()');
    assert.equal(turning.turn,true,JSON.stringify(turning));
    let state=await ev(saved);
    assert.equal(state.tickets,initial.tickets-1);
    assert.equal(state.cards.length,initialHand+1);
    const newCard=state.cards.at(-1);
    assert.ok(newCard.base.every(Number.isFinite));
    const restored=await ev(`(()=>{try{return Shanhe.restore(localStorage.getItem("shanhe-liezhuan-v10")).cards.length;}
      catch(error){return error.stack;}})()`);
    assert.equal(restored,state.cards.length);
    await send('Page.reload');
    try { await until('document.querySelector("#history-book")?.open && '+visible('result')); }
    catch(error) {
      const detail=await ev(`(()=>{const saved=localStorage.getItem("shanhe-liezhuan-v10");
        const state=JSON.parse(saved)?.state;let restore;
        try {restore=Shanhe.restore(saved).cards.length;} catch(error) {restore=error.message;}
        return {hand:state?.cards.length,seed:state?.seed,drawCount:state?.drawCount,restore,
          reveal:localStorage.getItem("shanhe-liezhuan-v14-book-reveal"),open:document.querySelector("#history-book")?.open,
          coverHidden:document.querySelector("#history-book [data-book=cover]")?.hidden,
          turnHidden:document.querySelector("#history-book [data-book=turn]")?.hidden,
          resultHidden:document.querySelector("#history-book [data-book=result]")?.hidden};})()`);
      throw Error(error.message+' '+JSON.stringify(detail)+' '+JSON.stringify(errors).slice(0,2100));
    }
    assert.equal((await ev(saved)).tickets,initial.tickets-1);
    assert.equal((await ev(saved)).cards.at(-1).id,newCard.id);
    for(const i of [2,3,1]) await click('.book-tabs button:nth-child('+i+')');
    assert.equal(await ev('document.querySelectorAll(".history-details svg [data-score]").length'),8);
    assert.doesNotMatch(await ev('document.querySelector("#history-book").innerText'),/undefined|NaN/);
    await click('[data-book="deploy"]');
    await ev('document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))');
    assert.equal(await ev('document.querySelectorAll("#hand [data-card]").length'),initialHand+1);
    await click('#hand [data-card="'+newCard.id+'"]');
    const box=await ev('(()=>{const r=document.querySelector("#map").getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()');
    let deployed=false;
    for(const dy of [.5,.34,.42,.58,.27,.65]) {
      for(const dx of [.5,.36,.63,.27,.72]) {
        const x=box[0]+box[2]*dx,y=box[1]+box[3]*dy;
        await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});
        await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});
        if(!await ev('!!document.querySelector('+JSON.stringify('#hand [data-card="'+newCard.id+'"]')+')')) {deployed=true;break;}
      }
      if(deployed) break;
    }
    assert.ok(deployed,'map deployment must consume the selected hand card');
    await click('#settings');await click('[data-settings="save"]');
    state=await ev(saved);
    assert.ok(state.units.some(unit=>unit.card.id===newCard.id));
    assert.ok(initial.units.every(old=>state.units.some(unit=>unit.id===old.id&&unit.card.id===old.card.id)));
    assert.ok(initial.cards.every(old=>state.cards.some(card=>card.id===old.id)));
    await send('Page.reload');await until('document.readyState==="complete" && !!document.querySelector("#map").width');
    assert.equal(await ev('document.querySelectorAll("#hand [data-card]").length'),initialHand);
    assert.equal(await ev('localStorage.getItem("shanhe-card-draw-v1")'),'standalone-prototype-sentinel');
    assert.equal(await ev('document.querySelector("#history-book").open'),false);
    assert.deepEqual(errors,[]);
    console.log('PASS',url.startsWith('file:')?'file':'HTTP',width+'×'+height,legacy?'pre-integration save':'new save');
  } finally {close();await fetch(browser+'/json/close/'+page.id).catch(()=>{});}
}

(async()=>{
  const save=oldSave();
  const server=createServer((request,response)=>{
    try {
      if(request.url==='/favicon.ico') {response.writeHead(204).end();return;}
      const file=path.resolve(root,'.'+decodeURIComponent(new URL(request.url,'http://localhost').pathname));
      assert.ok(file.startsWith(root+path.sep));
      response.setHeader('Content-Type',mime[path.extname(file)]??'application/octet-stream');
      response.end(fs.readFileSync(file));
    } catch {response.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),'shanhe-history-check-'));
  const proc=spawn(chrome,['--headless=new','--remote-debugging-port=0','--no-first-run','--user-data-dir='+profile,'about:blank'],
    {stdio:'ignore',windowsHide:true});
  try {
    const portFile=path.join(profile,'DevToolsActivePort');
    for(let i=0;i<80&&!fs.existsSync(portFile);i++) await sleep(100);
    const browser='http://127.0.0.1:'+fs.readFileSync(portFile,'utf8').split('\n')[0];
    const http='http://127.0.0.1:'+server.address().port+'/index.html';
    const file=pathToFileURL(path.join(root,'山河列传.html')).href;
    for(const url of [http,file]) {
      for(const [width,height] of [[1440,900],[390,844]]) {
        await check(browser,url,width,height,null);
        await check(browser,url,width,height,save);
      }
    }
    const empty=JSON.parse(save);empty.state.tickets=0;
    await check(browser,http,390,844,JSON.stringify(empty),true);
    console.log('PASS explicit zero-stock prompt and previous hand preservation');
  } finally {
    proc.kill();server.close();
    await sleep(400);
    const real=fs.realpathSync(profile);
    if(path.dirname(real)===fs.realpathSync(os.tmpdir())&&/^shanhe-history-check-[a-z0-9]+$/i.test(path.basename(real))) {
      try { fs.rmSync(real,{recursive:true,force:true,maxRetries:2}); } catch {}
    }
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
