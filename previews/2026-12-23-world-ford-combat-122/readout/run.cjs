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
  if(r.ok){await send('Emulation.setDeviceMetricsOverride',{width:1100,height:850,deviceScaleFactor:1,mobile:false});await ev('window.__showBattle()');await delay(350);await screenshot(mode+'-1100.png');}
  if(r.ok&&mode==='after'){
    await send('Emulation.setDeviceMetricsOverride',{width:512,height:850,deviceScaleFactor:1,mobile:false});await ev('window.__showBattle()');await delay(350);
    const pos=await ev('window.__fordClick()');A.ok(pos,'free actual ford tile');
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:pos.x,y:pos.y,button:'left',clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:pos.x,y:pos.y,button:'left',clickCount:1});await delay(350);
    r.panel=await ev("(()=>{const e=document.querySelector('[data-ford-phase]');return e&&{phase:e.dataset.fordPhase,text:e.textContent,buttons:e.querySelectorAll('[data-person]').length}})()");
    r.click=await ev('window.__selected()');
    A.ok(r.click?.kind==='ford'&&r.panel?.phase==='fighting'&&r.panel.buttons===2&&r.panel.text.includes('实际交锋 2 人'),'actual ford inspector '+JSON.stringify({click:r.click,panel:r.panel}));
    await screenshot('after-ford-panel-512.png');await click('[data-ford-phase] [data-person]');await delay(350);
    r.guardClick=await ev('window.__selected()');A.ok(r.guardClick?.kind==='unit'&&r.ids.includes(r.guardClick.id),'actual guard link');
    await screenshot('after-ford-guard-512.png');await ev('window.__showBattle()');await delay(350);await screenshot('after-ford-map-512.png');
  }
  r.browserErrors=errors;fs.writeFileSync(path.join(__dirname,mode+'-512.json'),JSON.stringify(r,null,2));const natural=await ev('window.__naturalRaw');if(natural&&!fs.existsSync(path.join(__dirname,'natural-fixture.json')))fs.writeFileSync(path.join(__dirname,'natural-fixture.json'),natural);console.log(mode,r.ok,r.error??'',errors);
 }finally{ws.close();proc.kill()}
}
(async()=>{for(const m of process.argv[2]?[process.argv[2]]:['before','after'])await launch(m)})().catch(e=>{console.error(e);process.exitCode=1});



