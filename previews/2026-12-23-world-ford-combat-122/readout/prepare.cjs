const fs=require('fs'),path=require('path'),vm=require('vm'),A=require('assert/strict');
const hook=function(){addEventListener('load',()=>setTimeout(()=>{
 const pre=document.createElement('pre');pre.id='proof';pre.hidden=true;document.body.append(pre);
 try{
 const W=S.settlementSim,C=root.ShanheWorldConflict;
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 const ck=(v,m)=>{if(!v)throw Error(m)},hash=s=>s.length+':'+Array.from(s).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;
 const eq=(a,b)=>JSON.stringify(canon(JSON.parse(a)))===JSON.stringify(canon(JSON.parse(b)));
 const finite=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finite);
 const validate=(w,m)=>{w.thrownItems=w.thrownItems.filter(item=>w.tick-item.at<S.throwLife);const raw=S.serialize(w),rest=S.serialize(S.restore(raw));ck(eq(raw,rest),'v13 '+m);ck(finite(JSON.parse(raw)),'finite '+m);return raw};
 replaceWorld(S.create(7281,'ford'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);
 const natural=validate(world,'natural ford');window.__naturalRaw=natural;
 const [a,b]=world.camps.filter(c=>c.formed);ck(a&&b&&a.tribe!==b.tribe&&world.ford,'two actual ford realms');
 const [west,east]=[a,b].sort((x,y)=>S.xOf(x.p)-S.xOf(y.p)),p=world.ford.p;ck(S.xOf(p)===60&&S.yOf(p)===43&&world.map.tiles[p]===S.T.ford,'actual generated crossing');
 world.laws.hunger=false;world.laws.armies=false;world.laws.diplomacy=true;world.laws.angryVillagers=false;world.warState=null;world.recruits=[];world.raids=[];world.relations={};world.plots={};world.fruits=[];world.zoneCamps.fill(0);if(world.tree)world.tree.open=false;
 west.p=S.fordLandings[0];east.p=S.fordLandings[1];for(const c of [west,east]){ck(S.isWalkable(world.map,c.p),'actual landing');c.buildings=[{p:c.p,type:'bonfire',tier:1,ruin:false}];c.project=null;c.army=null;c.store.food=300;c.store.wood=100;world.tribes[c.tribe].alliance=null;}
 for(const person of world.units){W.interrupt(world,person);person.p=person.previous=person.camp===west.id?west.p:east.p;person.guard=null;person.trip=null;person.embarked=null;person.expeditionBoat=null;person.quarrel=null;person.attackTarget=null;person.inCombat=false;person.marching=false;person.militia=false;person.insideBuilding=null;}
 const [u,v]=[west,east].map(c=>S.members(world,c).find(x=>x.id!==c.leader&&S.ageOf(world,x)>=18));ck(u&&v,'actual adult guards');
 for(const x of [u,v]){x.hp=x.maxHp=300;x.hungry=0;x.attrs=[14,10,11,10,5,8];x.card={...x.card,skills:[],temper:[],abilities:[]};x.legend=null;x.level=1;x.titles=[];}
 world.ford.stage='dispute';world.ford.owner=east.tribe;world.ford.until=S.dayOf(world)+10;world.ford.trades=0;
 const raw=validate(S.restore(S.serialize(world)),'fixture'),catalogue=hash(JSON.stringify(S.cardCatalog())),cap=typeof W.fordBattleParticipants==='function',ids=[u.id,v.id];
 function setup(mode){
   const w=S.restore(raw),f=w.ford,A=S.reportCamp(w,west.id),B=S.reportCamp(w,east.id),U=S.personAt(w,ids[0]),V=S.personAt(w,ids[1]);
   const pos=(x,xx,yy)=>{x.p=x.previous=S.index(xx,yy);ck(S.isWalkable(w.map,x.p),'actual walkable target '+xx+':'+yy);ck(W.order(w,x,'guard',x.p),'actual guard route');x.guard={conflict:'ford:main',target:p,food:40,returnFood:1,returning:false};};
   pos(U,59,43);pos(V,61,43);
   if(mode==='far')pos(U,53,43);
   if(mode==='water'){pos(U,58,43);w.map.tiles[S.index(59,43)]=S.T.sea;w.map.revision++;}
   if(mode==='returning'){V.guard.returning=true;W.order(w,V,'guard',B.p);}
   if(mode==='wrong'){V.guard.conflict='fruit:92';}
   if(mode==='lawoff'){w.laws.diplomacy=false;}
   if(mode==='market'){f.stage='market';f.nextTrade=S.dayOf(w)+20;}
   if(mode==='truce'){f.stage='truce';f.until=S.dayOf(w)+20;}
   if(mode==='held'){f.stage='held';}
   if(mode==='friends'||mode==='heldfriends'){w.tribes[A.tribe].alliance=w.tribes[B.tribe].alliance=7;if(mode==='heldfriends')f.stage='held';}
   if(mode==='expiry'||mode==='expirysole'){f.until=S.dayOf(w);V.hp=190;if(mode==='expirysole'){V.guard.returning=true;W.order(w,V,'guard',B.p);}}
   if(mode==='wrongTarget'){V.guard.target=S.index(61,43);}
   return {w,f,U,V,A,B};
 }
 function run(mode,n=10){
   const {w,f,U,V,A,B}=setup(mode);
   const before=[U.hp,V.hp],roster=cap?W.fordBattleParticipants(w).map(x=>[x.unit.id,x.atSite]):[];
   if(mode!=='lawoff')root.__fordDay(w);
   const afterDecision=[U.hp,V.hp],initial={stage:f.stage,owner:f.owner,until:f.until,sides:f.disputeSides??null};
   let events=new Set(),maxActor=0;const outsider=S.personAt(w,A.leader),outsiderHP=outsider.hp;
   for(let i=0;i<n;i++){
     w.tick++;for(const x of w.units){x.inCombat=false;x.marching=false;}C.tick(w);
     const vis=C.visual(w);maxActor=Math.max(maxActor,vis?.units?.filter(x=>x.hp>0).length??0);
     for(const e of vis?.effects??[])events.add(e.type);
   }
   const saved=S.restore(validate(w,mode)),staticActors=C.restoredActors(saved).map(x=>x.person.id);
   const out={before,afterDecision,after:[U.hp,V.hp],initial,roster,maxActor,events:[...events],outsiderHP:[outsiderHP,outsider.hp],staticActors,relations:Object.keys(w.relations),guards:[U.guard?.returning,V.guard?.returning],logs:w.events.filter(e=>e.type==='渡口'&&e.tick>=world.tick).map(e=>e.message),trips:w.expeditions.filter(x=>x.fordTrade).length};
   return {w,out};
 }
 const modes=['fight','far','water','returning','wrong','lawoff','market','truce','friends','heldfriends','expiry','expirysole','wrongTarget'];
 const runs=Object.fromEntries(modes.map(m=>[m,run(m,m==='fight'?10:2)])),R=Object.fromEntries(modes.map(m=>[m,runs[m].out]));
 if(cap){
   ck(R.fight.afterDecision.every((x,i)=>x===R.fight.before[i]),'no hidden damage '+JSON.stringify(R.fight));
   ck(R.fight.events.includes('hit')&&R.fight.after.some(x=>x<300)&&R.fight.maxActor===2&&R.fight.initial.stage==='dispute','actual ford fight '+JSON.stringify(R.fight));
   ck(R.fight.outsiderHP[0]===R.fight.outsiderHP[1]&&R.fight.relations.length===0&&R.fight.staticActors.length===2,'local actual actors');
   for(const m of modes.filter(m=>m!=='fight'))ck(R[m].maxActor===0&&!R[m].events.includes('hit'),'no phantom combat '+m+' '+JSON.stringify(R[m]));
   ck(R.expiry.initial.stage==='truce'&&R.expiry.initial.owner===east.tribe&&R.expiry.logs.some(x=>x.includes('未决出新')),'stalemate not fake capture '+JSON.stringify(R.expiry));
   ck(R.expirysole.initial.stage==='truce'&&R.expirysole.initial.owner===west.tribe,'actual sole holding wins '+JSON.stringify(R.expirysole));
   for(const m of ['friends','heldfriends'])ck(R[m].initial.stage==='neutral'&&R[m].initial.owner===null&&R[m].logs.some(x=>x.includes('结盟')),'friendly dispute ends '+m);
 }else ck(R.fight.afterDecision.some(x=>x<300)&&R.fight.maxActor===0&&!R.fight.events.includes('hit')&&R.expiry.initial.owner===west.tribe,'old hidden and HP-only victory');
 let follow=null;
 if(cap){
  const {w,f,U,V}=setup('fight');V.hp=170;root.__fordDay(w);const h=[];
  for(let i=1;i<=15;i++){w.tick++;for(const x of w.units){x.inCombat=false;x.marching=false;}C.tick(w);h.push({i,hp:[U.hp,V.hp],returning:!!V.guard?.returning});if(V.guard?.returning)break;}
  ck(V.hp<165&&V.guard?.returning&&w.events.filter(e=>e.type==='撤退'&&e.unit===V.id&&e.message.includes('渡口争夺')).length===1,'actual wounded withdrawal '+JSON.stringify(h));
  const saved=S.restore(validate(w,'withdrawal'));saved.ford.until=S.dayOf(saved);root.__fordDay(saved);
  ck(saved.ford.stage==='truce'&&saved.ford.owner===west.tribe,'real sole guards at deadline');
  follow={history:h,owner:saved.ford.owner,stage:saved.ford.stage,until:saved.ford.until};
  validate(saved,'after expiry');
 }
 let ui=null,mixed=null,trade=null;
 const display=runs.fight.w,uiCap=Object.hasOwn(S.fordReport(display),'phase');
 if(uiCap){
   const reports=Object.fromEntries(modes.map(m=>[m,S.fordReport(runs[m].w)]));
   ck(reports.fight.phase==='fighting'&&reports.fight.fighting===2&&reports.fight.people.length===2,'actual ford readout '+JSON.stringify(reports.fight));
   for(const m of modes.filter(m=>m!=='fight'))ck(reports[m].fighting===0&&reports[m].phase!=='fighting','no false fight label '+m);
   const st=setup('fight'),standoff=S.fordReport(st.w);ck(standoff.phase==='standoff','actual no-contact standoff');
   st.V.guard.returning=true;ck(S.fordReport(st.w).phase!=='standoff','same-tick real departure updates');
   ck(S.fordReport(setup('friends').w).phase==='allied','actual alliance immediately shown');
   ui={reports,standoff};
   const X=setup('fight'),{w,A,B,U,V}=X;
   const fAt=S.index(62,43);ck(S.isWalkable(w.map,fAt)&&!S.isWater(w.map.tiles[fAt]),'actual dry bank');B.p=fAt;
   w.fruits=[{round:93,winner:'a9',members:[A.tribe,B.tribe],keeper:B.tribe,recipient:null,p:fAt,carrier:null,warehouse:B.id,contribution:{},voteDay:S.dayOf(w)+5,used:null,disputed:true,disputeSince:S.dayOf(w)-13,raid:{claimant:A.tribe,starts:S.dayOf(w),ends:S.dayOf(w)+12},raidAttempted:true}];
   const pair=[A,B].map((c,i)=>S.members(w,c).find(x=>x.id!==c.leader&&x.id!==[U.id,V.id][i]&&S.ageOf(w,x)>=18));ck(pair.every(Boolean),'extra fruit guards');
   for(let i=0;i<2;i++){const x=pair[i];W.interrupt(w,x);x.p=x.previous=S.index(62+i,43);x.hp=x.maxHp=300;x.attrs=[14,10,11,10,5,8];x.card={...x.card,skills:[],temper:[],abilities:[]};x.legend=null;W.order(w,x,'guard',x.p);x.guard={conflict:'fruit:93',target:fAt,food:40,returnFood:1,returning:false};}
   const roster=W.localBattleParticipants(w),group=new Map(roster.map(x=>[x.unit.id,x.contest]));ck(roster.length===4&&new Set(group.values()).size===2,'two simultaneous legitimate rivalries');
   let contacts=[];for(let i=0;i<4;i++){w.tick++;C.tick(w);for(const x of C.visual(w)?.units??[])if(x.contact?.person?.id)contacts.push([x.person.id,x.contact.person.id]);}
   ck(contacts.length&&contacts.every(([a,b])=>group.get(a)===group.get(b)),'actual simultaneous contact remains in separate events '+JSON.stringify(contacts));
   mixed={roster:[...group],contacts};validate(w,'mixed contest');
   const t=S.restore(validate(runs.friends.w,'allied trade setup')),trip=t.expeditions.find(x=>x.fordTrade);
   const courier=S.personAt(t,trip?.unitIds?.[0]);ck(courier&&courier.trip===trip.id,'actual friendly merchant party');
   const first=courier.p,tradeBefore=t.ford.trades;S.advance(t,5);const after=S.personAt(t,courier.id).p;
   ck(after!==first&&t.ford.trades===tradeBefore,'actual merchant walking, not fabricated completion');
   trade={first,after,trades:t.ford.trades,target:S.personAt(t,courier.id).task?.target};validate(t,'actual friendly trade moving');
 }
 function show(w,id=null){replaceWorld(w,0,false);view.setWorld(world);view.resize();view.focus(p);view.camera.scale=24;view.clampCamera();if(id!=null)openInspector('unit',id);view.render({now:performance.now(),speed:0,accumulator:0,selected,following:false,hover:-1,showBounds:false,mapLayer:'terrain',activeBrush:[],grab:null,skyEffects:[]});}
 show(display);window.__showBattle=()=>show(display);window.__showInspector=()=>show(display,ids[0]);
 window.__fordClick=()=>{
   const rect=canvas.getBoundingClientRect(),viewC=view.camera;
   for(const tile of [p-1,p+1,p])for(const offset of [-.25,.25,0]){
     const x=rect.width/2+(S.xOf(tile)+.5+offset-viewC.x)*viewC.scale,y=rect.height/2+(S.yOf(tile)+.5-viewC.y)*viewC.scale;
     if(!view.pick(x,y)&&view.tileAt(x,y)===tile)return {x:x+rect.left,y:y+rect.top,tile};
   }
   return null;
 };
 window.__selected=()=>selected;
 if(uiCap){
   const texts=[],old=CanvasRenderingContext2D.prototype.fillText;
   CanvasRenderingContext2D.prototype.fillText=function(t,...args){if(String(t).includes('渡口 · '))texts.push(t);return old.call(this,t,...args)};
   try{show(display)}finally{CanvasRenderingContext2D.prototype.fillText=old;}
   ck(texts.includes('渡口 · 交战 2人'),'actual canvas battle label '+JSON.stringify(texts));ui.mapTexts=texts;ui.wadingWeapons=window.__weaponWades??[];ck(ui.wadingWeapons.includes('sword'),'actual wading combat uses real weapon renderer');
 }
 pre.textContent=JSON.stringify({ok:true,natural:hash(natural),raw:hash(raw),cards:S.cardCatalog().length,catalogue,cap,ids,results:R,follow,uiCap,ui,mixed,trade,version:13,roundtrip:true,finite:true});
 }catch(e){pre.textContent=JSON.stringify({ok:false,error:e.stack})}
},100))};
const root=path.resolve(__dirname,'..'),base=path.dirname(root);
for(const [n,file] of [['before',path.join(base,'121-渡口真实交锋候选','山河列传.html')],['after',path.join(root,'山河列传.html')]]){
 let h=fs.readFileSync(file,'utf8');const ss=[...h.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];A.equal(ss.length,20);ss.forEach(m=>new vm.Script(m[1]));
 h=h.replace('<html lang="zh-CN">','<html lang="zh-CN" data-progress-scope="ford-proof-'+n+'">');
 const entry='  function flashNews(){';A.equal(h.split(entry).length,2);let hookText=String(hook);
 if(process.argv.includes('--replay')){const natural=fs.readFileSync(path.join(__dirname,'natural-fixture.json'),'utf8');const start="replaceWorld(S.create(7281,'ford'),0,false);document.querySelector('#quick-start').click();changeSpeed(0,true);S.advance(world,12);";A.ok(hookText.includes(start));hookText=hookText.replace(start,()=> 'replaceWorld(S.restore('+JSON.stringify(natural)+'),0,false);changeSpeed(0,true);');}
 h=h.replace(entry,()=> '('+hookText+')();\n'+entry);
 if(h.includes('    function paintWeapon(cx,top){'))h=h.replace('    function paintWeapon(cx,top){','    function paintWeapon(cx,top){if(wading&&weapon){window.__weaponWades??=[];if(!window.__weaponWades.includes(weapon))window.__weaponWades.push(weapon);}');
 h=h.replace('  root.Shanhe = {','  root.__fordDay=fordDay;\n  root.Shanhe = {');
 fs.writeFileSync(path.join(__dirname,'building-'+n+'.html'),h);
}

