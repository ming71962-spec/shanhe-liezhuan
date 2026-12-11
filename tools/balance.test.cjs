'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
require('../world.js');
const S = globalThis.Shanhe;
const START = Date.UTC(2025,0,1);

function advance(world, steps = 1) {
  for (let i = 0; i < steps; i++) {
    S.advance(world,1);
  }
}

function start(seed, x, y, population=8) {
  const world = S.create(seed);
  const hand = S.draw(world,30,0,START).filter(card => card.tier === 0);
  for (let i = 0; i < population; i++) {
    const sex = i % 2 ? '女' : '男';
    const card = hand.splice(hand.findIndex(item => item.sex === sex), 1)[0];
    assert.ok(S.deploy(world, card.id, S.index(x,y),START));
  }
  return world;
}

function advanceUntil(world, condition, day) {
  while (!condition() && S.dayOf(world) < day) advance(world);
  assert.ok(condition(), '里程碑应在第 ' + day + ' 日前达成');
}

test('岛屿存档可勘矿，矿工往返后才能升级，读档保留矿量', () => {
  let world = start(42,106,14);
  advanceUntil(world,()=>world.camps[0]?.formed,25);
  const setup=world.camps[0], W=S.settlementSim;
  for (const p of world.map.deposits) if (world.map.resource[p]===S.RESOURCE.iron) {
    world.map.resource[p]=0;world.map.stock[p]=world.map.capacity[p]=0;
  }
  world.map.deposits=world.map.deposits.filter(p=>world.map.resource[p]);
  for (const law of ['armies','reproduction','diplomacy','mineralRegen']) world.laws[law]=false;
  world.ironRevealed=true;
  S.tribeOf(world,setup).level=2;
  Object.assign(setup.store,{food:140,wood:45,stone:25,tools:1});
  for (const type of ['quarry','workshop']) {
    const p=W.buildingPlot(world,setup,type);
    assert.ok(p>=0);
    setup.buildings.push({p,type,tier:1});
  }
  const old = JSON.parse(S.serialize(world));
  assert.equal(old.state.camps[0].prospectedIron, undefined);
  world = S.restore(JSON.stringify(old));
  let camp = world.camps[0];
  advanceUntil(world, () => camp.prospectedIron != null, S.dayOf(world)+3);
  const deposit = camp.prospectedIron;
  assert.equal(world.map.resource[deposit], S.RESOURCE.iron);
  assert.equal(world.map.stock[deposit], world.map.capacity[deposit]);
  assert.equal(camp.store.iron, 0);

  const miner=S.members(world,camp).find(unit=>unit.id!==camp.leader && !unit.militia && S.ageOf(world,unit)>=18);
  assert.ok(miner && W.order(world,miner,'equip',camp.p));
  advanceUntil(world, () => miner.cargoKind===S.RESOURCE.iron, S.dayOf(world)+12);
  const stock = world.map.stock[deposit];
  assert.ok(stock < world.map.capacity[deposit]);
  assert.equal(camp.store.iron, 0);
  world = S.restore(S.serialize(world));
  camp = world.camps[0];
  assert.equal(world.map.resource[deposit], S.RESOURCE.iron);
  assert.equal(world.map.stock[deposit], stock);
  assert.equal(world.map.deposits.filter(p => p === deposit).length, 1);

  advanceUntil(world, () => S.tribeOf(world,camp).level >= 3, S.dayOf(world)+12);
  assert.ok(world.events.some(event => event.type === '采矿' && event.at === camp.p));
  const residents = S.members(world,camp);
  const rations = residents.reduce((total, unit) => {
    const age = S.ageOf(world,unit);
    return total + (age < 10 ? .56 : age < 18 ? .72 : 1);
  }, 0);
  assert.ok(camp.store.food >= Math.ceil(rations * 1.5));
  assert.ok(world.level >= 3);
  assert.equal(world.events.filter(event => event.type === '勘矿').length, 1);
  assert.ok(S.rarityFor(world)[2] > 0);
});

test('绕行可以采到天然铁矿，无需生成浅层矿', () => {
  const world=start(5,83,21),W=S.settlementSim;
  advanceUntil(world,()=>world.camps[0]?.formed,25);
  const camp=world.camps[0];
  for(const law of ['armies','mineralRegen','diplomacy'])world.laws[law]=false;
  globalThis.ShanheKingdoms.recruit(world,camp);
  world.ironRevealed=true;
  S.tribeOf(world,camp).level=2;
  Object.assign(camp.store,{food:140,wood:35,stone:20,tools:1});
  for(const type of ['quarry','workshop']){
    const at=W.buildingPlot(world,camp,type);
    assert.ok(at>=0);
    camp.buildings.push({type,p:at,tier:1});
  }
  const ore=new Set(world.map.deposits.filter(at=>world.map.resource[at]===S.RESOURCE.iron && world.map.stock[at]>0));
  const miner=S.members(world,camp).find(u=>u.id!==camp.leader && S.ageOf(world,u)>=18);
  assert.ok(W.order(world,miner,'equip',camp.p));
  advanceUntil(world,()=>miner.task?.kind===S.RESOURCE.iron,S.dayOf(world)+12);
  assert.ok(ore.has(miner.task.target));
  advanceUntil(world,()=>S.tribeOf(world,camp).level>=3,S.dayOf(world)+16);
  assert.equal(camp.prospectedIron,undefined);
});

test('无林岛保留住房限制，并提示缺少可达林木', () => {
  const world = start(7,106,14);
  const reachable=S.settlementSim.routes(world.map,S.index(106,14));
  for(let p=0;p<world.map.tiles.length;p++){
    if(world.map.tiles[p]===S.T.shallow)world.map.tiles[p]=S.T.sea;
    if(reachable.steps[p]>=0 && world.map.resource[p]===S.RESOURCE.wood){
      world.map.resource[p]=0;world.map.stock[p]=world.map.capacity[p]=0;
    }
  }
  world.laws.vegetationGrowth=false;
  world.laws.hunger=false;
  advance(world, S.DAY * 60);
  const camp = world.camps[0];
  assert.equal(S.beds(world,camp), 2);
  assert.ok(!camp.buildings.some(b=>b.type==='house' || b.type==='tent'));
  assert.equal(camp.store.wood, 0);
  assert.match(S.settlementHint(world,camp), /没有可步行采伐的林木/);
});

test('先亲自踏勘并回营，读档后才派队去勘察过的位置扎营', () => {
  let world = start(71283,34,35,12);
  globalThis.ShanheSandbox.setLaw(world,'disasters',false);
  globalThis.ShanheSandbox.setLaw(world,'animalSpawn',false);
  world.animals=[];
  let scout;
  advanceUntil(world, () => (scout = world.units.find(unit => unit.task?.type === 'scout')), 30);
  const { id } = scout;
  const target = scout.task.target;
  assert.ok(S.distance(world.camps[0].p,target) >= 14);
  assert.equal(S.surveyReport(world,world.camps[0]).unit,id);
  assert.equal(world.camps[0].survey,undefined);
  assert.ok(!world.expeditions.length);

  world = S.restore(S.serialize(world));
  const camp = world.camps[0];
  advanceUntil(world, () => camp.survey?.p === target, 40);
  assert.equal(S.personAt(world,id).p,camp.p);
  assert.equal(S.personAt(world,id).practice.scout,1);
  assert.ok(!world.expeditions.length);
  advanceUntil(world, () => world.camps.some(site => site.p === target && site.tribe === camp.tribe), 65);
});

test('缺粮触发伐木改派，工业任务不中断', () => {
  const world = start(71283,34,35);
  advanceUntil(world, () => world.camps[0]?.formed, 12);
  const camp = world.camps[0];
  while (world.tick % S.DAY !== S.DAY - 1) advance(world);
  const residents = S.members(world,camp);
  const workers=residents.filter(unit=>unit.id!==camp.leader);
  world.laws.armies=false;
  globalThis.ShanheKingdoms.recruit(world,camp);
  camp.store.food = 0;
  for (const unit of residents) {
    unit.p = camp.p;
    unit.cargo = 0;
    unit.cargoKind = 0;
    S.settlementSim.gatherSpot(world,unit,camp,S.RESOURCE.wood);
  }
  const maker = workers[0];
  assert.ok(S.settlementSim.order(world,maker,'craft',camp.p));
  const carrier = workers[1];
  carrier.p=S.settlementSim.routes(world.map,camp.p,12).queue.find(p=>S.distance(camp.p,p)>=8 && !S.isWater(world.map.tiles[p]));
  carrier.cargo = 2;
  carrier.cargoKind = S.RESOURCE.wood;
  assert.ok(S.settlementSim.order(world,carrier,'haul',camp.storeAt ?? camp.p));
  advance(world);
  assert.equal(maker.task.type,'craft');
  assert.equal(carrier.task.type,'haul');
  assert.equal(carrier.cargo,2);
  const reassigned = workers.find(unit => unit.task?.kind === S.RESOURCE.food && S.personWork(unit).reason.includes('暂停原工作'));
  assert.ok(reassigned);
  assert.ok(S.personWork(reassigned).pausedWood);
  camp.store.food = 100;
  camp.store.wood = 1;
  reassigned.job='woodcutter';reassigned.jobUntil=S.dayOf(world)+20;
  reassigned.task = null;
  advanceUntil(world, () => reassigned.workNotes?.some(note => note.message.includes('恢复伐木')), S.dayOf(world) + 6);
  assert.ok(!S.personWork(reassigned).pausedWood);
});

test('林木提前被采完立即改道，运木存读档后只入仓一次', () => {
  let world = start(71283,34,35);
  let worker;
  advanceUntil(world, () => (worker = world.units.find(unit => S.personWork(unit).wood?.phase === 0)), 12);
  const { id, p } = worker;
  const oldTarget = worker.task.target;
  const camp = S.reportCamp(world,worker.camp);
  world.map.stock[oldTarget] = 0;
  for (const unit of S.members(world,camp)) if (unit !== worker) {
    unit.task = { type: 'rest', target: unit.p, path: [], cursor: 0, progress: -100 };
  }
  advance(world);
  assert.equal(worker.p,p);
  assert.notEqual(worker.task.target,oldTarget);
  assert.match(S.personWork(worker).reason,/已经采完/);
  assert.equal(S.personWork(worker).notes[0].p,oldTarget);
  advanceUntil(world, () => S.personWork(worker).wood?.phase === 1, 20);
  advanceUntil(world, () => worker.task?.type==='haul' && worker.cargoKind===S.RESOURCE.wood, 20);
  const oldWood = camp.store.wood;
  const amount = worker.cargo;
  assert.ok(amount > 0);
  world = S.restore(S.serialize(world));
  worker = S.personAt(world,id);
  assert.equal(worker.cargo,amount);
  assert.equal(S.reportCamp(world,worker.camp).store.wood,oldWood);
  advanceUntil(world, () => worker.cargo===0, 25);
  assert.equal(worker.cargo,0);
  assert.equal(S.reportCamp(world,worker.camp).store.wood,oldWood + amount);
  assert.equal(S.personWork(worker).notes.filter(note => note.message.includes('已入仓')).length,1);
});

function woodFixture(){
  const world=S.create(71283),W=S.settlementSim,p=S.index;
  for(const law of Object.keys(world.laws)) world.laws[law]=false;
  world.animals=[];
  world.map.tiles.fill(S.T.grass);
  for(const layer of ['resource','stock','capacity']) world.map[layer].fill(0);
  const camp=W.makeCamp(world,p(34,35)), forest=p(42,35);
  camp.formed=true;
  world.map.tiles[forest]=S.T.forest;
  world.map.resource[forest]=S.RESOURCE.wood;
  world.map.stock[forest]=world.map.capacity[forest]=24;
  const template=S.cardCatalog().find(c=>c.tier===0);
  const mentor=W.makeUnit(world,{...template,id:world.nextCard++},forest,null,camp.id);
  const helper=W.makeUnit(world,{...template,id:world.nextCard++},forest,null,camp.id);
  const ruler=W.makeUnit(world,{...template,id:world.nextCard++},camp.p,null,camp.id);
  camp.leader=ruler.id;
  ruler.task={type:'rest',target:camp.p,path:[],cursor:0,progress:-1000};
  mentor.practice={wood:4};helper.job='woodcutter';helper.jobUntil=100;
  assert.ok(W.order(world,mentor,'gather',forest,{kind:S.RESOURCE.wood}));
  assert.ok(W.woodLesson(world,helper,[mentor,helper]));
  return {world,helper};
}

test('熟手砍下的同一批木材交给生手，完成入仓后生手才开始独立练习', () => {
  let {world,helper}=woodFixture();
  const id = helper.id, mentorId = helper.task.mentor, forest = helper.task.target;
  const campId = helper.camp;
  assert.equal(S.personWork(helper).woodPartner,mentorId);

  // Compare the same resource harvest with both workers already at the work site.
  const mentor = S.personAt(world,mentorId);
  for (const unit of [helper,mentor]) {
    unit.p=forest;
    unit.task.cursor=unit.task.path.length;
  }
  for (const unit of world.units.filter(unit=>unit!==helper && unit!==mentor)) {
    unit.task={type:'rest',target:unit.p,path:[],cursor:0,progress:-100};
  }

  const saved = S.serialize(world);
  const control = S.restore(saved);
  S.personAt(control,id).task = { type: 'rest', target: helper.p, path: [], cursor: 0, progress: -100 };
  delete S.personAt(control,mentorId).task.helper;
  advanceUntil(world, () => helper.task?.woodMentor === mentorId, 20);
  advanceUntil(control, () => S.personAt(control,mentorId).cargoKind === S.RESOURCE.wood, 20);
  assert.equal(helper.p,forest);
  assert.equal(S.dayOf(world),S.dayOf(control));
  assert.equal(world.map.stock[forest],control.map.stock[forest]);
  assert.equal(helper.cargo,S.personAt(control,mentorId).cargo);
  assert.equal(S.personAt(world,mentorId).cargo,0);
  assert.equal(helper.woodTraining,undefined);

  const amount = helper.cargo;
  world = S.restore(S.serialize(world));
  helper = S.personAt(world,id);
  const camp = S.reportCamp(world,campId);
  assert.equal(helper.cargo,amount);
  for (const unit of S.members(world,camp)) if (unit.id !== id) {
    unit.task = { type: 'rest', target: unit.p, path: [], cursor: 0, progress: -100 };
  }
  const before = camp.store.wood;
  const deliveries = S.personWork(helper).notes.filter(note => note.message.includes('已入仓')).length;
  advanceUntil(world,()=>helper.cargo===0,25);
  assert.equal(camp.store.wood,before + amount);
  assert.deepEqual(helper.woodTraining,{ mentor: mentorId, complete: false });
  assert.equal(helper.cargo,0);
  assert.equal(S.personWork(helper).notes.filter(note => note.message.includes('已入仓')).length,deliveries + 1);

  advanceUntil(world, () => helper.task?.soloWood, 45);
  assert.equal(helper.woodTraining.complete,false);
  const practice = helper.practice.wood;
  advanceUntil(world, () => helper.woodTraining.complete, 45);
  assert.equal(helper.practice.wood,practice + 1);
  assert.ok(S.personWork(helper).notes.some(note => note.message.includes('首次独立采木')));
});

test('同行熟手离开时，生手放弃交接并保留原来的经验', () => {
  const {world,helper}=woodFixture();
  const practice = helper.practice?.wood;
  S.personAt(world,helper.task.mentor).alive = false;
  advance(world);
  assert.notEqual(helper.task?.type,'helpWood');
  assert.equal(helper.cargo,0);
  assert.equal(helper.woodTraining,undefined);
  assert.equal(helper.practice?.wood,practice);
  assert.match(S.personWork(helper).notes[0].message,/同行采木已中止/);
});
