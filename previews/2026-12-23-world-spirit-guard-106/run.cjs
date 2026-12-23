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
  if(r.ok&&mode==='after'){
   await click('[data-unit-detail="reserved:world:test-spirit-guard"]');await delay(300);r.roster=await ev("document.querySelector('[data-spirit-roster]')?.textContent");A.ok(r.roster&&r.roster.includes('灵卫 2'));
   await screenshot('after-512.png');r.jumpButton=await click('[data-spirit-key]');A.ok(r.jumpButton.height>=44);r.jump=await ev('window.__proofSelection()');A.ok(r.jump.selected.kind==='unit');
   await send('Emulation.setDeviceMetricsOverride',{width:1100,height:850,deviceScaleFactor:1,mobile:false});
   await ev('window.__proofShow()');await delay(300);await click('#inspector-close');await delay(100);r.preBirth=await ev('window.__proofPre()');A.equal(r.preBirth.active,0);await screenshot('after-prebirth-1100.png');
   r.fx0=await ev('window.__proofFrame(performance.now()+100,20)');await screenshot('after-cast-1100.png');
   A.ok(r.fx0.active===2&&r.fx0.fx.some(e=>e.type==='spiritBirth'));r.fx1=await ev('window.__proofFrame(performance.now()+100,20)');await screenshot('after-birth-1100.png');
   r.pause1=await ev('window.__proofFrame(performance.now(),0)');r.pause2=await ev('window.__proofFrame(performance.now()+700,0)');A.deepEqual(r.pause1,r.pause2,'pause real-time envelope freeze');
   r.fxEnd=await ev('(()=>{let result;for(let i=0;i<12;i++)result=window.__proofFrame(performance.now()+100+i*100,20);return result})()');A.ok(!r.fxEnd.fx.length&&r.fxEnd.active===2);await screenshot('after-field-1100.png');r.dismissFx=await ev('window.__proofDismiss()');A.ok(r.dismissFx.active===0&&r.dismissFx.fx.some(e=>e.type==='spiritDismiss'));await delay(300);await click('#inspector-close');await delay(300);r.dismissFx=await ev('window.__proofFrame(performance.now()+100,20)');A.ok(r.dismissFx.active===0&&r.dismissFx.fx.some(e=>e.type==='spiritDismiss'));await screenshot('after-dismiss-1100.png');
  }else await screenshot(mode+'-512.png');
  r.browserErrors=errors;fs.writeFileSync(path.join(__dirname,mode+'-512.json'),JSON.stringify(r,null,2));const natural=await ev('window.__naturalRaw');if(natural&&!fs.existsSync(path.join(__dirname,'natural-fixture.json')))fs.writeFileSync(path.join(__dirname,'natural-fixture.json'),natural);console.log(mode,r.ok,r.error??'',errors);
 }finally{ws.close();proc.kill()}
}
(async()=>{for(const m of process.argv[2]?[process.argv[2]]:['before','mid','after'])await launch(m)})().catch(e=>{console.error(e);process.exitCode=1});
