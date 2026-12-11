'use strict';

const assert=require('node:assert/strict');
const { test }=require('node:test');
require('../world.js');
const { Shanhe:S, ShanheKingdoms:K, ShanheSandbox:B, ShanheWorldConflict:C }=globalThis;
const W=S.settlementSim;
const p=(x,y)=>S.index(x,y);

function field(islands=false){
  const world=S.create(11,islands?'islands':'continent');
  world.map.tiles.fill(islands?S.T.sea:S.T.grass);
  world.map.resource.fill(0);world.map.stock.fill(0);world.map.capacity.fill(0);world.map.deposits=[];
  if(islands)for(const [x0,x1] of [[20,39],[61,83]])for(let y=27;y<52;y++)for(let x=x0;x<=x1;x++)
    world.map.tiles[p(x,y)]=x===x0||x===x1?S.T.sand:S.T.grass;
  for(const law of Object.keys(world.laws))B.setLaw(world,law,false);
  // This fixture exercises the existing settlement and military systems with unrelated laws disabled.
  B.setLaw(world,'expansion',true);
  B.setLaw(world,'armies',true);
  return world;
}

function newCitizen(world,camp,x,y,options={}){
  const card={ ...S.cardCatalog().find(item=>item.key==='prototype-'+(options.tier===4?1:50)),
    temper:[],...options,id:world.nextCard++ };
  world.cards.push(card);
  const unit=S.deploy(world,card.id,p(x,y));
  assert.ok(unit);
  unit.camp=camp.id;unit.joinedDay=-1;
  unit.task={ type:'fixture',target:unit.p,path:[],cursor:0,progress:-1000 };
  return unit;
}

function city(world,x,y,count=12,{ tribe,tactic,rich=true }={}){
  const camp=W.makeCamp(world,p(x,y),tribe);
  camp.formed=true;
  Object.assign(camp.store,{food:rich?450:0,wood:rich?50:0,stone:rich?35:0});
  for(let i=0;i<count;i++){
    const sex=i%2?'女':'男';
    const unit=newCitizen(world,camp,x-(i%2),y+Math.floor(i%6/2),i===0?{tier:4,sex}:i===1 && tactic?{tier:4,tactic,sex}:{sex});
    if(i===0)camp.founder=camp.leader=unit.id;
  }
  B.updateZones(world);K.recruit(world,camp);
  return camp;
}

function until(world,predicate,limit=300){
  for(let i=0;i<limit&&!predicate();i++)S.advance(world);
  assert.ok(predicate(),'simulation condition did not occur within '+limit+' steps');
}

test('军团按 70% 集结，队员以旗手为锚点，阵亡就近接旗',()=>{
  for(const tactic of ['rush','flank','fortify']){
    const required=6;
    const world=field(),a=city(world,28,32,25,{ tactic }),b=city(world,59,32,4,{ rich:false });
    assert.equal(a.army.max,8);
    const captain=S.personAt(world,a.army.captain);
    assert.equal(captain.card.tier,4);
    assert.ok(!a.army.soldiers.includes(a.leader));
    K.startWar(world,a.tribe,b.tribe,b.p,true);
    const soldiers=a.army.soldiers.map(id=>S.personAt(world,id));
    for(const [i,unit] of soldiers.entries())unit.p=i<required-1?a.p:p(17,32-i);
    const byCamp=new Map([[a.id,S.members(world,a)],[b.id,S.members(world,b)]]);
    let orders=new Map(); K.armyOrders(world,orders,byCamp);
    assert.equal(a.army.stage,'muster');
    soldiers[required-1].p=a.p;
    orders=new Map();K.armyOrders(world,orders,byCamp);
    assert.equal(a.army.stage,'march');
    assert.equal(orders.get(soldiers[1].id).anchor,captain.id);
    assert.equal(orders.get(captain.id).pace,K.TACTICS[tactic].pace);
    if(tactic==='flank')assert.notEqual(orders.get(captain.id).goal,b.p);
    if(tactic==='fortify'){
      const engineer=newCitizen(world,a,28,32,{tier:3,abilities:['cannon']});
      byCamp.get(a.id).push(engineer);
      a.project={type:'cannon',p:p(31,31),worker:engineer.id,architect:engineer.id};
      K.armyOrders(world,orders,byCamp);
      assert.equal(a.army.stage,'escort');
      assert.equal(orders.get(captain.id).goal,a.project.p);
    }
    for(const [i,unit] of soldiers.entries())unit.p=i===0?a.p:i===2?p(29,32):p(17,32-i);
    W.killUnit(world,captain,'阵亡','阵亡。');
    assert.equal(a.army.captain,soldiers[2].id);
    assert.ok(world.history.some(event=>event.type==='接旗'));
  }
});

test('塔防将占领锁于 95%，拆塔后原城建筑和分区易主，国王突围后失末城才灭国',()=>{
  const world=field(),a=city(world,28,32,28),b=city(world,54,32,5,{ rich:false }),
    outpost=city(world,81,32,7,{ tribe:b.tribe,rich:false });
  const king=S.leaderOf(world,b), loser=b.tribe;
  const house={type:'house',p:p(55,32)},farm={type:'field',p:p(55,33),crop:10};
  b.buildings.push(house,farm,{type:'cannon',p:p(53,32),hp:1},{type:'frost',p:p(55,34),hp:1});
  const district=world.zoneCamps.flatMap((id,i)=>id===b.id?[i]:[]);
  const outskirt=world.zoneCamps.flatMap((id,i)=>id===outpost.id?[i]:[]);
  assert.ok(district.length && outskirt.length);
  K.startWar(world,a.tribe,b.tribe,b.p,true);
  const attackers=S.members(world,a);
  for(const unit of attackers){unit.militia=true;unit.p=b.p;}
  for(let i=0;i<180;i++)K.capture(world);
  assert.equal(b.capture,95);assert.equal(b.captureLocked,true);
  b.buildings.find(site=>site.type==='cannon').hp=0;
  K.capture(world);
  assert.equal(b.capture,95);
  b.buildings.find(site=>site.type==='frost').hp=0;
  for(let i=0;i<4;i++)K.capture(world);
  assert.equal(b.tribe,a.tribe);
  assert.ok(b.buildings.includes(house) && b.buildings.includes(farm));
  assert.ok(district.every(id=>world.zones[id]===a.tribe));
  assert.ok(outskirt.every(id=>world.zones[id]===loser));
  assert.equal(king.camp,outpost.id);
  assert.equal(world.tribes[loser].seat,outpost.id);
  assert.ok(world.history.some(event=>event.type==='突围'));
  for(const unit of attackers)unit.p=outpost.p;
  for(let i=0;i<55;i++)K.capture(world);
  assert.ok(!world.tribes[loser]);
  assert.equal(outpost.tribe,a.tribe);
  assert.ok(world.history.some(event=>event.type==='灭国'));
});

test('哨塔真实射箭并锁城，进攻军团拆塔后继续占领',()=>{
  const world=field(),a=city(world,28,32,28),b=city(world,54,32,3,{rich:false});
  const tower={type:'watchtower',p:p(54,31),tier:2,hp:110};
  b.buildings.push(tower);
  assert.ok(K.startWar(world,a.tribe,b.tribe,b.p,true));
  const soldiers=a.army.soldiers.map(id=>S.personAt(world,id));
  for(const [i,u] of soldiers.entries())u.p=u.previous=p(51+i%3,32+Math.floor(i/3));
  for(let i=0;i<100;i++)K.capture(world);
  assert.equal(b.capture,95);
  assert.ok(b.captureLocked);
  const original=b.tribe;
  a.army.stage='march';
  const orders=new Map();
  K.armyOrders(world,orders,new Map([[a.id,S.members(world,a)],[b.id,S.members(world,b)]]));
  assert.equal(orders.get(a.army.captain)?.siege,tower.p);
  let fired=false;
  for(let i=0;i<150 && b.tribe===original;i++){
    S.advance(world);
    fired ||= C.visual(world)?.effects.some(event=>event.type==='shot' && event.unit?.type==='watchtower');
  }
  assert.ok(fired,'必须观察到哨塔发箭');
  assert.ok(!b.buildings.includes(tower),'必须由战斗拆毁哨塔');
  assert.ok(world.history.some(event=>event.type==='破阵' && event.at===tower.p));
  assert.equal(b.tribe,a.tribe);
  assert.equal(b.captureLocked,false);
});

test('自然联盟与叛乱有谋划期，关闭法则撤销；策反可强制独立开战',()=>{
  const world=field(),a=city(world,23,35),b=city(world,45,35),border=city(world,100,35,12,{ tribe:a.tribe });
  world.tick=24*S.DAY;
  const king=S.leaderOf(world,a), lord=S.leaderOf(world,border);
  king.attrs[3]=king.attrs[5]=2;
  lord.card.temper=['好战','冒险'];
  B.setLaw(world,'rebellion',true);
  B.setLaw(world,'diplomacy',true);
  const key=K.keyFor(a.tribe,b.tribe);
  world.relations[key]={ tribes:[a.tribe,b.tribe],tension:0 };
  K.plot(world,'alliance',a.tribe,b.tribe,a.p);
  K.politicsDay(world);
  assert.equal(a.loyalty,1000);assert.ok(border.loyalty<0);
  assert.equal(K.plotLeader(world,world.plots['city:'+border.id]),lord);
  B.setLaw(world,'rebellion',false);
  assert.equal(world.plots['city:'+border.id],undefined);
  world.tick+=6*S.DAY;K.politicsDay(world);
  assert.equal(world.tribes[a.tribe].alliance,world.tribes[b.tribe].alliance);
  assert.equal(K.revolt(world,a.id,true),'请选择一座非首都分城。');
  assert.equal(K.revolt(world,border.id,true),null);
  assert.ok(K.enemies(world,border.tribe,a.tribe));
  assert.equal(K.office(world,lord),'国王');
  assert.ok(world.zones.every((id,i)=>world.zoneCamps[i]!==border.id || id===border.tribe));
  assert.equal(K.overview(world).length,3);
  world.tick+=60*S.DAY;K.politicsDay(world);
  assert.ok(K.enemies(world,border.tribe,a.tribe));
});

test('自然战争在无进展时谋划议和；关闭自动外交不终止已经开战的双方',()=>{
  const world=field(),a=city(world,20,30,6),b=city(world,53,30,6);
  B.setLaw(world,'diplomacy',true);
  K.startWar(world,a.tribe,b.tribe,b.p);
  const key=K.keyFor(a.tribe,b.tribe);
  world.tick=19*S.DAY;K.politicsDay(world);
  assert.equal(world.plots[key].type,'peace');
  B.setLaw(world,'diplomacy',false);
  assert.ok(!world.plots[key]);assert.ok(K.enemies(world,a.tribe,b.tribe));
  B.setLaw(world,'diplomacy',true);K.politicsDay(world);
  world.tick+=6*S.DAY;K.politicsDay(world);
  assert.ok(!K.enemies(world,a.tribe,b.tribe));
  assert.ok(world.history.some(event=>event.type==='停战'&&event.message.includes('议和')));
});

test('孤岛军团建码头，整队登船，载员航行存档往返，最终在敌岛登陆',()=>{
  let world=field(true);
  for(const law of Object.keys(world.laws))B.setLaw(world,law,false);
  // This fixture exercises the existing settlement and military systems with unrelated laws disabled.
  B.setLaw(world,'expansion',true);
  B.setLaw(world,'armies',true);
  const a=city(world,34,35,12,{ tactic:'flank' }),b=city(world,75,35,3,{ rich:false });
  a.lastTrip=0;
  K.maritimeDay(world,a);
  assert.ok(a.buildings.some(site=>site.type==='dock'));
  assert.deepEqual(world.boats.map(boat=>boat.kind).sort(),['fishing','trade','transport']);
  assert.ok(W.routes(world.map,a.p).steps[b.p]<0);
  K.startWar(world,a.tribe,b.tribe,b.p,true);
  until(world,()=>world.boats[0]?.stage==='sailing',180);
  const embarked=world.boats[0].people.slice();
  assert.ok(embarked.length>=Math.ceil(a.army.soldiers.length*.7));
  assert.ok(embarked.every(id=>S.personAt(world,id).embarked===world.boats[0].id));
  world=S.restore(S.serialize(world));
  assert.equal(world.boats[0].stage,'sailing');
  until(world,()=>world.history.some(event=>event.type==='登陆'),110);
  const enemyIsland=W.routes(world.map,b.p);
  assert.ok(embarked.every(id=>{const u=S.personAt(world,id);return !u.embarked&&enemyIsland.steps[u.p]>=0;}));
});

test('无陆路拓荒点时，4–6 名拓荒者乘船建立同国分城',()=>{
  const world=field(true),a=city(world,31,37,14);
  a.lastSurvey={day:0,outcome:'noSite'};
  K.maritimeDay(world,a);
  assert.equal(world.boats[0]?.mode,'colony');
  const group=world.boats[0].people.slice();
  assert.ok(group.length>=4&&group.length<=6);
  until(world,()=>world.camps.length===2,180);
  const colony=world.camps[1];
  assert.equal(colony.tribe,a.tribe);assert.ok(colony.formed);
  assert.ok(world.zoneCamps.includes(colony.id));
  assert.ok(group.every(id=>S.personAt(world,id).camp===colony.id));
  assert.ok(world.history.some(event=>event.type==='拓荒'&&event.message.includes('跨海登陆')));
});

test('新版卡兼容、战功称号只触发一次、黄金树报告与版本 13 校验',()=>{
  const world=field(),a=city(world,27,37,3),b=city(world,54,37,7);
  const killer=newCitizen(world,a,27,38,{ no:'GLOBAL-7',score:98,era:'测试时代',region:'江畔',job:'将军',
    wish:'渡海远行',tactic:'flank',talents:[{name:'巧手'}],packTags:['史诗'] });
  for(const field of ['no','score','era','region','job','wish','tactic','talents','packTags'])assert.ok(killer.card[field]!=null,field);
  const normal=S.members(world,a)[0];assert.ok(normal.card.no);assert.ok(normal.card.wish);
  const prior=killer.maxHp, king=S.leaderOf(world,b);
  K.startWar(world,a.tribe,b.tribe,b.p,true);
  let veteranBonus=0;
  for(const victim of S.members(world,b).filter(unit=>unit!==king)){
    W.killUnit(world,victim,'阵亡','阵亡。',killer);
    if(killer.kills===5)veteranBonus=killer.maxHp-prior-(killer.level-1)*8;
  }
  W.killUnit(world,king,'阵亡','阵亡。',killer);
  assert.deepEqual(killer.titles,['veteran','regicide']);
  assert.ok(killer.level>1 && veteranBonus>=Math.round(prior*.15));
  assert.equal(killer.maxHp,prior+(killer.level-1)*8+veteranBonus);
  assert.equal(killer.kills,7);assert.ok(killer.favorite);
  assert.ok(world.history.some(event=>event.type==='弑君'&&event.favorite));
  world.tree={p:a.p,zone:[a.p],round:1,open:false,nextAt:world.tick+16,present:{}};
  assert.equal(S.treeReport(world).next,2);
  const saved=S.serialize(world);
  assert.equal(JSON.parse(saved).version,13);
  assert.deepEqual(S.personAt(S.restore(saved),killer.id).titles,killer.titles);
  assert.throws(()=>S.restore(JSON.stringify({...JSON.parse(saved),version:8})),/不匹配/);
});


test('单文件存档入口保存、导出版本 13、导入替换、拒绝旧文件并支持新建',async()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const html=fs.readFileSync(require.resolve('../山河列传.html'),'utf8');
  const app=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
  require('../world-observation.js');
  const initial=field(true);
  city(initial,34,35,10);
  const key='shanhe-liezhuan-v10';
  const storage=new Map([['shanhe-liezhuan-m2','{"version":9}'],[key,S.serialize(initial)]]);
  const elements=new Map();
  let download=null,blob=null,observed=null;
  const makeNode=id=>({
    id,events:{},dataset:{},classList:{toggle(){},remove(){}},style:{},querySelectorAll(){return [];},querySelector(){return null;},
    setAttribute(){},addEventListener(type,handler){this.events[type]=handler;},
    showModal(){this.open=true;},close(){this.open=false;this.events.close?.();},
    append(){},remove(){},click(){if(this.download)download=this.download;else this.events.click?.();}
  });
  const element=id=>{if(!elements.has(id))elements.set(id,makeNode(id));return elements.get(id);};
  const doc=makeNode('document');doc.getElementById=element;doc.createElement=makeNode;doc.body=makeNode('body');
  const context={
    Shanhe:S,ShanheKingdoms:K,ShanheSandbox:B,ShanheLiving:globalThis.ShanheLiving,ShanheObservation:globalThis.ShanheObservation,
    ShanheAudio:{create:()=>({setEnabled(){},play(){},unlock(){}})},
    ShanheView:{create:()=>({setWorld(world){observed=world;},resize(){}})},
    window:makeNode('window'),document:doc,localStorage:{getItem:key=>storage.get(key),setItem:(key,val)=>storage.set(key,val)},
    ResizeObserver:class { observe(){} },requestAnimationFrame(){},Blob,
    URL:{createObjectURL(file){blob=file;return 'blob:fake';},revokeObjectURL(){}},setTimeout(){return 0;},clearTimeout(){}
  };
  function action(dataset){element('dialog-body').events.click({target:{closest:()=>({dataset})}});}
  const importFile=async raw=>{
    const input=element('import-file');input.files=[{text:async()=>raw}];
    await element('dialog-body').events.change({target:input});
  };
  vm.runInNewContext(app,context);
  assert.equal(observed.seed,initial.seed);
  element('laws').events.click();
  assert.match(element('dialog-body').innerHTML,/文明法则[\s\S]*自然与生态/);
  assert.equal([...element('dialog-body').innerHTML.matchAll(/data-law="([^"]+)"/g)].length,16);
  await element('dialog-body').events.change({target:{dataset:{law:'erosion'},checked:false}});
  assert.equal(observed.laws.erosion,false);
  action({lawReset:''});
  assert.deepEqual(observed.laws,S.DEFAULT_LAWS);
  assert.match(element('dialog-body').innerHTML,/data-law="erosion" checked/);
  action({settings:'save'});
  action({settings:'export'});
  assert.equal(download,'山河列传-'+initial.seed+'.json');
  const exported=await blob.text();
  assert.equal(JSON.parse(exported).version,13);
  action({confirmSeed:'341',shape:'continent'});
  assert.equal(observed.seed,341);
  assert.equal(JSON.parse(storage.get(key)).state.scenario,'continent');
  await importFile(exported);
  assert.equal(observed.seed,initial.seed);
  assert.equal(observed.camps.length,1);
  await importFile('{"version":8}');
  assert.equal(observed.seed,initial.seed);
  assert.match(element('toast').textContent,/不兼容/);
  storage.delete(key);
  vm.runInNewContext(app,context);
  assert.equal(observed.seed,S.DEFAULT_SEED);
  assert.match(element('toast').textContent,/旧版/);
  assert.equal(storage.get('shanhe-liezhuan-m2'),'{"version":9}');
});
