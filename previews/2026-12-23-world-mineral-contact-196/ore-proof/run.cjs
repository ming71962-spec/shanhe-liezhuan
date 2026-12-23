const fs=require('fs'),path=require('path'),A=require('assert/strict'),{spawn}=require('child_process'),{pathToFileURL}=require('url');
const delay=n=>new Promise(r=>setTimeout(r,n)),chrome='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
async function launch(mode){
 const profile=path.join(__dirname,'profile-'+mode+'-'+Date.now());fs.mkdirSync(profile,{recursive:true});
 const proc=spawn(chrome,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--disable-extensions','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore',env:{...process.env,TEMP:profile,TMP:profile}});
 let port;for(let i=0;i<120;i++){try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0]);if(port)break}catch{}await delay(100)}A.ok(port,'chrome port');
 const tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json(),tab=tabs.find(t=>t.type==='page');A.ok(tab);
 const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});let seq=0;const pending=new Map(),errors=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const {res,rej}=pending.get(m.id);pending.delete(m.id);m.error?rej(Error(JSON.stringify(m.error))):res(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text+' '+(m.params.exceptionDetails.exception?.description??''));};
 const send=(method,params={})=>new Promise((res,rej)=>{const id=++seq;pending.set(id,{res,rej});ws.send(JSON.stringify({id,method,params}))});
 const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value};
 const screenshot=async name=>{const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(path.join(__dirname,name),Buffer.from(r.data,'base64'))};
 const click=async selector=>{const b=await ev('(()=>{let e=document.querySelector('+JSON.stringify(selector)+');if(!e)throw Error("missing control");e.scrollIntoView({block:"center",behavior:"instant"});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,width:r.width,height:r.height};})()');await delay(100);await send('Input.dispatchMouseEvent',{type:'mousePressed',x:b.x,y:b.y,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:b.x,y:b.y,button:'left',clickCount:1});return b;};
 try{
  await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:512,height:850,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:pathToFileURL(path.join(__dirname,'building-'+mode+'.html')).href});let txt;for(let i=0;i<300;i++){txt=await ev("document.querySelector('#proof')?.textContent??''").catch(()=>null);if(txt)break;await delay(100)}A.ok(txt,'test output');
  const r=JSON.parse(txt);await delay(350);
  await screenshot(mode+'-512.png');
  if(r.ok){await send('Emulation.setDeviceMetricsOverride',{width:1100,height:850,deviceScaleFactor:1,mobile:false});
    for(const [kind,func] of [['atlas','__showAtlas'],['natural','__showNatural'],['variants','__showVariants'],['far','__showFar'],['hidden','__hideIron']]){
      await ev('window.'+func+'()');await delay(250);await screenshot(mode+'-'+kind+'-1100.png');
    }
  }
  if(r.ok&&mode==='after'){
    const tap=async q=>{A.ok(q,'actual hit point');await send('Input.dispatchMouseEvent',{type:'mousePressed',x:q.x,y:q.y,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:q.x,y:q.y,button:'left',clickCount:1});await delay(200);return await ev("(()=>{const d=document.querySelector('[data-world-resource]');return d&&{p:Number(d.dataset.resourceP),type:d.dataset.worldResource,text:d.textContent}})()");};
    await send('Emulation.setDeviceMetricsOverride',{width:1100,height:850,deviceScaleFactor:1,mobile:false});
    r.clicks=[];for(const v of r.places.filter(x=>x.variant==null&&(x.stock===28||x.stock===4||x.stock===12||x.stock===0&&x.kind===1))){await ev('window.__focusResource('+v.p+')');await delay(250);const d=await tap(await ev('window.__pointFor('+v.p+')'));A.ok(d?.p===v.p&&d.text.includes(String(v.stock))&&d.text.includes('30'),'actual resource click '+JSON.stringify({v,d}));r.clicks.push(d);if(v.kind===4&&v.stock===28)await screenshot('after-iron-detail-1100.png');}
    for(const p of [r.woodP,r.seedlingP]){await ev('window.__focusResource('+p+')');await delay(250);const d=await tap(await ev('window.__pointFor('+p+')'));A.ok(d?.p===p&&d.type==='wood','actual timber click');r.clicks.push(d);}
    await send('Emulation.setDeviceMetricsOverride',{width:512,height:850,deviceScaleFactor:1,mobile:false});const berry=r.places.find(v=>v.kind===1&&v.stock===0);await ev('window.__focusResource('+berry.p+')');await delay(300);const b=await tap(await ev('window.__pointFor('+berry.p+')'));A.ok(b?.type==='food'&&b.text.includes('暂无可采浆果'));await screenshot('after-empty-berry-512.png');
    await send('Emulation.setDeviceMetricsOverride',{width:1100,height:850,deviceScaleFactor:1,mobile:false});await ev('window.__hideIron()');await delay(300);const iron=r.places.find(v=>v.kind===4&&v.stock===28);const noIron=await ev('window.__pointFor('+iron.p+')');A.equal(noIron,null);const hidden=await tap(await ev('window.__hiddenPoint('+iron.p+')'));A.ok(!hidden||hidden.p!==iron.p,'hidden iron never selected');r.hidden=true;
    const soldier=r.places.find(v=>v.kind===1&&v.stock===28);const q=await ev('window.__personPriority('+soldier.p+')');await delay(300);await tap(q);r.priority=await ev("document.querySelector('#inspector')?.dataset.entity");A.equal(r.priority,'unit','person pick priority');
  }
  r.browserErrors=errors;fs.writeFileSync(path.join(__dirname,mode+'-512.json'),JSON.stringify(r,null,2));const natural=await ev('window.__naturalRaw');if(natural&&!fs.existsSync(path.join(__dirname,'natural-fixture.json')))fs.writeFileSync(path.join(__dirname,'natural-fixture.json'),natural);console.log(mode,r.ok,r.error??'',errors);
 }finally{ws.close();proc.kill()}
}
(async()=>{for(const m of process.argv[2]?[process.argv[2]]:['before','after'])await launch(m)})().catch(e=>{console.error(e);process.exitCode=1});



