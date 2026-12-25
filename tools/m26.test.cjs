'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
require('../world.js');
const { Shanhe:S, ShanheLiving:L, ShanheSandbox:B, ShanheKingdoms:K } = globalThis;
const W = S.settlementSim;
const p = S.index;
const template = S.cardCatalog().find(card=>card.tier===0);

function empty(islands=false) {
  const world=S.create(409);
  world.map.tiles.fill(islands?S.T.sea:S.T.grass);
  world.map.resource.fill(0);
  world.map.stock.fill(0);
  world.map.capacity.fill(0);
  world.map.deposits=[];
  world.animals=[];
  for(const law of Object.keys(world.laws))B.setLaw(world,law,false);
  // This fixture exercises the existing settlement and military systems with unrelated laws disabled.
  B.setLaw(world,'expansion',true);
  B.setLaw(world,'armies',true);
  B.setLaw(world,'fireSpread',true);
  if(islands) for(let y=20;y<=45;y++) for(let x=12;x<=82;x++)
    if(x<=33 || x>=58)world.map.tiles[p(x,y)]=S.T.grass;
  return world;
}

function citizen(world,camp,at=camp.p,age=18) {
  const unit=W.makeUnit(world,{...template,id:world.nextCard++},at,null,camp.id);
  unit.startAge=age;
  return unit;
}

function settlement(world,at,count) {
  const camp=W.makeCamp(world,at);
  camp.formed=true;
  camp.store.food=100;
  camp.leader=citizen(world,camp).id;
  for(let i=1;i<count;i++) citizen(world,camp);
  B.updateZones(world);
  K.recruit(world,camp);
  return camp;
}

test('融合单文件 20 个脚本可解析，保留静态 DOM id，v13 往返及旧字段迁移',()=>{
  const file=path.join(__dirname,'..','山河列传.html');
  const html=readFileSync(file,'utf8').replace(/\r\n/g,'\n');
  const scripts=[...html.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];
  assert.equal(scripts.length,20);
  scripts.forEach(([,code],i)=>new vm.Script(code,{filename:'inline-'+(i+1)}));
  const shell=text=>text.replace(/<script>\n[\s\S]*?\n<\/script>\n/g,'');
  const ids=[...shell(html).matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  for(const id of ["book-start-choice","book-founders","compact-menu","unit-inspector-nav","history-book","battle-jump"])assert.ok(ids.includes(id),id);
  const index=readFileSync(path.join(__dirname,'..','index.html'),'utf8').replace(/\r\n/g,'\n');
  const style=readFileSync(path.join(__dirname,'..','style.css'),'utf8').replace(/\r\n/g,'\n');
  const bookDialog=shell(html).match(/<dialog\b[^>]*\sid\s*=\s*["']history-book["'][^>]*>/i)?.[0];
  assert.ok(bookDialog,'standalone history-book dialog is present');
  assert.doesNotMatch(bookDialog,/\sdata-sound(?=[\s=/>])/i,'the history-book dialog does not request a page-turn sound');
  assert.match(html,/#history-book \{/);
  const types={png:'image/png',webp:'image/webp',svg:'image/svg+xml',wav:'audio/wav'};
  const inlineBook=txt=>txt.replace(/assets\/history-book\/[\w.-]+\.(png|webp|svg|wav)\b/g,
    (name,ext)=>'data:'+types[ext]+';base64,'+readFileSync(path.join(__dirname,'..',name)).toString('base64'));
  const bookCss=inlineBook(readFileSync(path.join(__dirname,'..','history-book.css'),'utf8').replace(/\r\n/g,'\n'));
  const compactCss=readFileSync(path.join(__dirname,'..','compact-observer.css'),'utf8').replace(/\r\n/g,'\n');
  const expected=inlineBook(index.replace(/  <script src="[^"]+" defer><\/script>\n/g,'')
    .replace('  <link rel="stylesheet" href="style.css">',()=> '  <style>\n'+style+'\n  </style>')
    .replace('  <link rel="stylesheet" href="history-book.css">',()=> '  <style>\n'+bookCss+'\n  </style>')
    .replace('  <link rel="stylesheet" href="compact-observer.css">',()=> '<style>\n'+compactCss+'</style>'));
  assert.equal(shell(html),expected);
  if(process.env.SHANHE_M26_BASELINE) assert.equal(shell(html),shell(readFileSync(process.env.SHANHE_M26_BASELINE,'utf8').replace(/\r\n/g,'\n')));
  const world=empty(),camp=settlement(world,p(40,36),4),[unit,friend]=S.members(world,camp);
  Object.assign(unit,{job:'smith',mood:-36,bestFriend:friend.id,thought:'采集完了'});
  friend.bestFriend=unit.id;
  world.laws.angryVillagers=true;
  const data=S.serialize(world);
  assert.equal(JSON.parse(data).version,13);
  assert.equal(S.serialize(S.restore(data)),data);
  const old=JSON.parse(data);
  old.version=10;
  for(const layer of ['tiles','resource','capacity','stock','road','fire','burnt','treeStage'])
    old.map[layer]=world.map[layer]?Array.from(world.map[layer]):null;
  old.state.history=JSON.parse(JSON.stringify(world.history));
  for(const person of old.state.units) for(const field of ['job','mood','bestFriend','thought','brainCooldowns']) delete person[field];
  delete old.state.laws.angryVillagers;
  const loaded=S.restore(JSON.stringify(old));
  assert.equal(loaded.laws.angryVillagers,false);
  assert.deepEqual(loaded.units.map(({job,mood,bestFriend,thought})=>[job,mood,bestFriend,thought]),old.state.units.map(()=>[null,20,null,null]));
});

const childTasks=new Set(['play','homeRest','eat','withdraw','flee','rest','treeNap']);
for(const [scenario,frames] of [['continent',4000],['islands',3000],['continent',5000]]) {
  test(scenario+' 双雄 '+frames+' 帧，记录停滞、斗殴、通航、年龄和耗时',t=>{
    const world=S.create(71283,scenario);
    const camps=L.quickStart(world);
    assert.equal(camps?.length,2);
    assert.equal(W.routes(world.map,camps[0].p).steps[camps[1].p]>=0,scenario==='continent');
    const still=new Map(), times=[];
    let anomalies=0, longest=0, combatFrames=0, sailingFrames=0, quayWaitTicks=0, watchedChildren=0, violations=0;
    for(let frame=0;frame<frames;frame++){
      const start=performance.now();
      S.advance(world);
      times.push(performance.now()-start);
      if(world.units.some(unit=>unit.alive && unit.inCombat))combatFrames++;
      if(world.boats.some(boat=>boat.mode==='army' && boat.stage==='sailing'))sailingFrames++;
      const arriving=new Map();
      for(const boat of world.boats)if(boat.mode==='army' && boat.stage==='approaching' &&
          boat.path.length && boat.p!==boat.previous && boat.loading){
        for(const id of boat.people)arriving.set(id,boat.loading.p);
      }
      for(const unit of world.units){
        if(!unit.alive){still.delete(unit.id);continue;}
        if(S.ageOf(world,unit)<10){
          watchedChildren++;
          if(unit.inCombat || unit.militia || unit.guard || unit.trip ||
            unit.task && !childTasks.has(unit.task.type))violations++;
        }
        const recovery=['withdraw','homeRest','eat','extinguish'].includes(unit.task?.type);
        const holdingPost=unit.task?.type==='guard' && unit.guard && !unit.guard.returning &&
          unit.p===unit.guard.target && unit.task.cursor===unit.task.path.length;
        const dock=arriving.get(unit.id);
        const waitingAtQuay=dock!=null && S.distance(unit.p,dock)<=2 && unit.p===unit.previous;
        if(waitingAtQuay)quayWaitTicks++;
        const motionless=unit.militia && !unit.embarked && !unit.inCombat && !recovery && !holdingPost &&
          !waitingAtQuay && unit.p===unit.previous;
        const run=motionless?(still.get(unit.id) ?? 0)+1:0;
        if(run===40)anomalies++;
        longest=Math.max(longest,run);
        still.set(unit.id,run);
      }
    }
    assert.equal(world.tick,frames);
    assert.equal(violations,0);
    assert.ok(watchedChildren>0);
    assert.equal(anomalies,0);
    assert.ok(combatFrames>0);
    if(scenario==='islands')assert.ok(sailingFrames>0 && quayWaitTicks>0);
    const survivors=world.units.filter(unit=>unit.alive).length;
    assert.ok(survivors>=12,'长局须保留可延续的人口');
    const total=times.reduce((sum,ms)=>sum+ms,0);
    times.sort((a,b)=>a-b);
    t.diagnostic(JSON.stringify({frames,anomalies,longest,watchedChildren,violations,combatFrames,sailingFrames,quayWaitTicks,
      survivors,p95Ms:Number(times[Math.floor(frames*.95)].toFixed(3)),totalMs:Math.round(total)}));
    if(frames===5000){
      assert.ok(total/frames<30,'20× 的模拟步长预算为 30ms');
      assert.ok(times[Math.floor(frames*.95)]<13,'95% 模拟步进须低于浏览器每次 13ms 的模拟工作预算');
    }
  });
}

test('年龄护栏校验已有违法存档任务、少年临时轻活与王室专职',()=>{
  const world=empty(),camp=settlement(world,p(40,36),6);
  const child=citizen(world,camp,camp.p,7),teen=citizen(world,camp,camp.p,13);
  const lord=S.leaderOf(world,camp);
  assert.ok(!camp.army.soldiers.includes(lord.id));
  for(const unit of [child,teen,lord]){
    W.order(world,unit,'forge',camp.p);
    W.taskTick(world,unit);
    assert.notEqual(unit.task?.type,'forge');
  }
  assert.match(S.commandAttack(world,child.id,lord.id),/成年/);
});

test('同岗位保持至少 12 日，聊天能形成双向挚友，离世触发悲伤',()=>{
  const world=empty(),camp=settlement(world,p(40,36),5);
  const [first,friend]=S.members(world,camp).filter(unit=>unit.id!==camp.leader && !unit.militia);
  W.taskTick(world,first);
  const {job,jobUntil}=first;
  assert.ok(S.jobs[job]);
  assert.equal(jobUntil,S.dayOf(world)+16+first.id%7);
  world.tick=(jobUntil-1)*S.DAY;
  first.task=null;
  camp.store.wood=100;
  W.taskTick(world,first);
  assert.equal(first.job,job);
  for(let i=0;i<24&&!first.bestFriend;i++){
    first.p=friend.p=camp.p;
    W.order(world,first,'socialize',camp.p,{partner:friend.id});
    for(let frame=0;frame<3;frame++)W.taskTick(world,first);
  }
  assert.equal(first.bestFriend,friend.id);
  assert.equal(friend.bestFriend,first.id);
  const mood=first.mood;
  W.killUnit(world,friend,'逝世','走完了一生。');
  assert.equal(first.bestFriend,null);
  assert.equal(first.mood,mood-25);
});

test('无工程先祖的城邦自主建造哨塔，三级也不会生成炮塔或结界塔',()=>{
  const world=empty(),camp=settlement(world,p(45,36),12);
  world.tribes[camp.tribe].level=2;
  Object.assign(camp.store,{food:500,wood:100,stone:100,iron:10});
  for(const [i,type] of ['house','house','house','field','field','field','quarry','workshop'].entries())
    camp.buildings.push({type,p:p(42+i,38),...(type==='field'?{crop:10}:{})});
  camp.buildings.push({type:'hall',p:p(45,39),tier:2});
  for(let frame=0;frame<560 && !camp.buildings.some(b=>b.type==='watchtower');frame++) S.advance(world);
  assert.ok(camp.buildings.some(b=>b.type==='watchtower'));
  world.tribes[camp.tribe].level=3;
  for(let frame=0;frame<160;frame++){
    S.advance(world);
    assert.ok(![...camp.buildings,camp.project].filter(Boolean).some(b=>b.type==='cannon' || b.type==='frost'));
  }
});

test('城中点火后非参战成人扑火，起步在火上的居民立即逃离，已铺路线绕火',t=>{
  const world=empty(),camp=settlement(world,p(40,36),5);
  const [king,runner]=S.members(world,camp);
  const fire=p(41,36),other=p(43,36);
  king.p=fire;
  runner.p=p(42,36);
  W.order(world,runner,'wander',p(44,36));
  assert.ok(B.ignite(world,fire));
  assert.ok(B.ignite(world,other));
  let footfalls=0;
  for(let n=0;n<12;n++){
    S.advance(world);
    for(const unit of S.members(world,camp))if(world.map.fire[unit.p])footfalls++;
  }
  assert.notEqual(king.p,fire);
  assert.equal(world.map.fire[fire]+world.map.fire[other],0);
  assert.equal(footfalls,0);
  assert.ok(world.history.some(event=>event.type==='救火'));
  t.diagnostic('2 处火焰成功扑灭，12 帧内踩火 0 人次');
});

test('跨海互换时两军坚持攻眼前敌城，停战后能召船返乡',()=>{
  const world=empty(true),a=settlement(world,p(25,35),8),b=settlement(world,p(68,35),8);
  for(const camp of [a,b]){
    camp.store.wood=80;
    K.maritimeDay(world,camp);
    assert.ok(world.boats.some(boat=>boat.camp===camp.id));
  }
  for(const [home,away] of [[a,b],[b,a]])for(const id of home.army.soldiers)S.personAt(world,id).p=away.p;
  assert.ok(K.startWar(world,a.tribe,b.tribe,b.p,true));
  const orders=new Map();
  K.armyOrders(world,orders,new Map([[a.id,S.members(world,a)],[b.id,S.members(world,b)]]));
  assert.equal(orders.get(a.army.captain).goal,b.p);
  assert.equal(orders.get(b.army.captain).goal,a.p);
  assert.ok(orders.get(a.army.captain).assault && orders.get(b.army.captain).assault);
  const relation=world.relations[K.keyFor(a.tribe,b.tribe)];
  K.peace(world,relation);
  assert.equal(relation.truceUntil,36);
  let returned=false;
  for(let i=0;i<250&&!returned;i++){
    S.advance(world);
    returned=[a,b].every(camp=>world.history.some(event=>event.type==='登陆' && event.message.startsWith(camp.name)));
  }
  assert.ok(returned);
  for(const camp of [a,b]){
    const routes=W.routes(world.map,camp.p);
    assert.ok(camp.army.soldiers.every(id=>routes.steps[S.personAt(world,id).p]>=0));
  }
});

test('全民皆兵开启时平民主动跨步迎战并造成伤害；关闭时逃生并在城破后归顺',()=>{
  for(const enabled of [true,false]){
    const world=empty(),a=settlement(world,p(40,36),14),b=settlement(world,p(65,36),5);
    const civilians=S.members(world,b).filter(unit=>!unit.militia && unit.id!==b.leader);
    const army=a.army.soldiers.map(id=>S.personAt(world,id));
    const initial=army.map(unit=>unit.hp);
    world.laws.angryVillagers=enabled;
    K.startWar(world,a.tribe,b.tribe,b.p,true);
    for(const unit of army)unit.p=p(61,36);
    a.army.stage='march';
    // Keep a healthy garrison member away from the front so it cannot account for damage.
    for(const unit of S.members(world,b).filter(unit=>unit.militia)){
      unit.p=p(82,36);
      unit.guard={target:unit.p,food:20,returning:false};
    }
    S.advance(world,1);
    if(enabled){
      assert.ok(civilians.every(unit=>world.warState.actors['p:'+unit.id]));
      assert.ok(civilians.some(unit=>unit.inCombat));
      for(let i=0;i<20 && !army.some((unit,n)=>unit.hp<initial[n]);i++)S.advance(world);
      assert.ok(army.some((unit,n)=>unit.hp<initial[n]));
    }else{
      assert.ok(civilians.every(unit=>unit.task?.type==='flee' && unit.lifeEmote?.kind==='fear'));
      assert.ok(civilians.every(unit=>!world.warState.actors['p:'+unit.id] && unit.hp===unit.maxHp));
      b.capture=99;
      b.captureBy=a.tribe;
      for(const unit of army)unit.p=b.p;
      K.capture(world);
      assert.equal(b.tribe,a.tribe);
      assert.ok(civilians.every(unit=>unit.alive && unit.camp===b.id && !unit.militia && unit.mood===-5));
    }
  }
});
