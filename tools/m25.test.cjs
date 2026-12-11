'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
require('../world.js');
require('../sandbox-audio.js');
const {Shanhe:S,ShanheLiving:L,ShanheSandbox:B,ShanheKingdoms:K,ShanheAudio:A}=globalThis;
const W=S.settlementSim;
const p=S.index;

function flat(){
  const world=S.create(409);
  world.map.tiles.fill(S.T.grass);
  world.map.resource.fill(0);world.map.stock.fill(0);world.map.capacity.fill(0);
  world.map.deposits=[];world.animals=[];
  for(const key of Object.keys(world.laws))B.setLaw(world,key,false);
  // This fixture exercises the existing settlement and military systems with unrelated laws disabled.
  B.setLaw(world,'expansion',true);
  B.setLaw(world,'armies',true);
  world.tick=1;
  return world;
}

function resident(world,camp,at){
  const normal=S.cardCatalog().find(c=>c.tier===0);
  const person=W.makeUnit(world,{...normal,id:world.nextCard++},at,null,camp.id);
  person.task={type:'rest',target:at,path:[],cursor:0,progress:-100};
  return person;
}

test('住房及农田保留空地，主干接入功能建筑，三级石板路与挖海清路可往返',()=>{
  const world=flat(),camp=W.makeCamp(world,p(40,40));
  camp.formed=true;B.updateZones(world);
  const worker=resident(world,camp,camp.p), buildings=[];
  const center=B.zoneAt(camp.p);
  for(const zone of [center-1,center+1,center-B.COLS,center+B.COLS])assert.ok(B.claimZone(world,camp,zone));
  for(let i=0;i<18;i++){
    const type=i%2?'field':'house',at=W.buildingPlot(world,camp,type);
    assert.ok(at>=0);assert.equal(world.zoneCamps[B.zoneAt(at)],camp.id);
    camp.project={p:at,type,worker:worker.id,materials:true,progress:100};
    worker.p=at;worker.task={type:'build',target:at,path:[],cursor:0,progress:0};
    W.taskTick(world,worker);
    assert.equal(world.map.road[at],0);buildings.push(at);
  }
  assert.equal(new Set(buildings).size,18);
  assert.ok(buildings.every(at=>S.distance(at,camp.p)<=12),'道路相连的街区应集中在中心周围');
  const forge={type:'forge',p:p(46,40)};
  camp.buildings.push(forge);
  assert.ok(L.connect(world,camp,forge));
  const paved=W.routes(world.map,camp.p,Infinity,null,(map,at)=>at>=0&&Boolean(map.road[at])).steps;
  assert.ok(paved[forge.p]>=0);
  world.tribes[camp.tribe].level=3;
  L.connectTown(world,camp);
  assert.equal(world.map.road[forge.p],2);
  const flooded=world.map.road.findIndex((road,i)=>road===2&&i!==camp.p&&i!==forge.p);
  B.terrain(world,'dredge',[flooded]);
  assert.equal(world.map.road[flooded],0);
  assert.deepEqual(S.restore(S.serialize(world)).map.road,world.map.road);
});

test('三档雨刷能熄灭火焰、复绿焦土，润田与增加森林木材',()=>{
  const world=flat(),at=p(45,45),other=p(49,45),char=p(46,45),wood=p(47,47);
  const camp=W.makeCamp(world,at);
  const crop={type:'field',p:at,crop:2};
  camp.buildings.push(crop);
  world.map.tiles[wood]=S.T.forest;
  assert.ok(W.plantForestWood(world.map,wood,25));
  world.map.stock[wood]=7;
  B.thunder(world,at,B.brush(at,3));B.ignite(world,other);
  world.map.burnt[char]=50;world.map.fire[char]=0;
  assert.ok(world.map.fire[at]>0);
  assert.equal(B.rain(world,B.brush(at,1)),1);assert.equal(world.map.fire[at],0);
  assert.equal(B.rain(world,B.brush(at,3)),9);assert.equal(world.map.burnt[char],0);
  assert.equal(world.map.tiles[char],S.T.meadow);assert.ok(crop.crop>2);
  assert.equal(B.rain(world,B.brush(at,5)),25);assert.ok(world.map.stock[wood]>7);
  assert.ok(world.map.fire[other]>0);
});

test('荒野有鹿狼，狼会捕鹿与攻击落单居民，军团能拦截闯入领地的狼',()=>{
  const wild=S.create(409,'islands');
  for(const kind of ['deer','wolf']){
    const animals=wild.animals.filter(a=>a.kind===kind);
    assert.ok(animals.length>=4);
    assert.ok(animals.every(a=>S.isWalkable(wild.map,a.p)&&!S.isWater(wild.map.tiles[a.p])));
  }
  const world=flat(),spot=p(68,50),[deer]=L.spawn(world,'deer',spot),[wolf]=L.spawn(world,'wolf',spot);
  deer.hp=7;
  for(let i=0;i<8&&deer.hp;i++){L.livingTick(world,new Set());world.tick++;}
  assert.equal(deer.hp,0);assert.ok(wolf.food>24);
  const realm=W.makeCamp(world,p(36,36));realm.formed=true;
  const soldier=resident(world,realm,p(37,36));soldier.militia=true;B.updateZones(world);
  const [intruder]=L.spawn(world,'wolf',soldier.p);
  for(let i=0;i<16&&intruder.hp;i++){L.livingTick(world,new Set());world.tick++;}
  assert.equal(intruder.hp,0);
  const wanderer=resident(world,realm,p(28,74)),[stray]=L.spawn(world,'wolf',wanderer.p);
  const old=wanderer.hp;
  L.livingTick(world,new Set());
  assert.ok(wanderer.hp<old);assert.ok(stray.hp>0);
  assert.deepEqual(S.restore(S.serialize(world)).animals,world.animals);
});

test('缺粮时居民能领到狩猎任务并送回食物',()=>{
  const world=flat(),camp=W.makeCamp(world,p(52,50));camp.formed=true;camp.low=true;
  const hunter=resident(world,camp,camp.p);
  const [quarry]=L.spawn(world,'deer',p(53,50));
  B.setLaw(world,'hunger',true);quarry.hp=5;
  assert.ok(L.assignHunt(world,hunter,camp));
  L.livingTick(world,new Set());
  assert.equal(quarry.hp,0);
  assert.equal(hunter.foodKind,'meat');
  assert.equal(camp.foods.meat,0);
  W.taskTick(world,hunter);
  assert.equal(camp.foods.meat,7);assert.equal(camp.store.food,7);
});

test('大陆和群岛双雄即时建成两个不同王国，初始军团、口粮及谋划齐备',()=>{
  for(const mode of ['continent','islands']){
    const world=S.create(409,mode);
    const camps=L.quickStart(world);
    assert.equal(camps?.length,2,mode);
    assert.ok(S.distance(camps[0].p,camps[1].p)>45);
    for(const camp of camps){
      assert.ok(camp.formed);assert.equal(S.members(world,camp).length,6);
      assert.ok(S.leaderOf(world,camp).card.tier>=3);
      assert.ok(!camp.army.soldiers.includes(camp.leader));
      assert.ok(camp.army.soldiers.includes(camp.army.captain));
      assert.ok(camp.buildings.some(b=>b.type==='bonfire' && b.p===camp.p));
      assert.ok(camp.store.food>25);assert.ok(camp.buildings.some(b=>b.type==='field'));
    }
    assert.ok(!L.quickStart(world));
    const opening=Object.values(world.plots).find(plan=>plan.type==='war');
    assert.ok(opening);
    S.advance(world,(opening.end-S.dayOf(world))*S.DAY);
    assert.ok(world.units.filter(u=>u.alive).length>=10);
    assert.ok(world.history.some(event=>event.type==='开战'));
  }
});

test('WebAudio 由手势进入，音效节流、静音、和弦和噪音均走真实合成调用',async()=>{
  const previous=globalThis.AudioContext;
  const calls=[];
  const param={ value:0,setTargetAtTime(value){calls.push(['master',value]);},
    setValueAtTime(){},exponentialRampToValueAtTime(){} };
  class Context{
    constructor(){this.currentTime=2;this.state='suspended';this.sampleRate=1000;Context.active=this;}
    async resume(){this.state='running';calls.push(['resume']);}
    createGain(){return {gain:param,connect(){}};}
    createOscillator(){return {frequency:param,connect(){},start(){calls.push(['tone']);},stop(){}};}
    createBuffer(_,n){return {getChannelData:()=>new Float32Array(n)};}
    createBufferSource(){return {connect(){},start(){calls.push(['noise']);},stop(){}};}
    createBiquadFilter(){return {frequency:{value:0},Q:{value:0},connect(){}};}
  }
  globalThis.AudioContext=Context;
  try{
    const audio=A.create();
    assert.equal(audio.play('click'),false);assert.equal(calls.length,0);
    await audio.unlock();
    assert.equal(audio.play('rare'),true);assert.equal(audio.play('rare'),false);
    assert.equal(calls.filter(entry=>entry[0]==='tone').length,4);
    for(const item of ['thunder','rain','cannon','blade','horn']){
      Context.active.currentTime+=2;
      assert.equal(audio.play(item),true,item);
    }
    assert.ok(calls.filter(entry=>entry[0]==='noise').length>=4);
    audio.setEnabled(false);Context.active.currentTime+=2;
    assert.equal(audio.play('horn'),false);assert.deepEqual(calls.at(-1),['master',0]);
  }finally{globalThis.AudioContext=previous;}
});
