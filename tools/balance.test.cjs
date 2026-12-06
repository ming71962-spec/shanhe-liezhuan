'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
require('../world.js');
const S = globalThis.Shanhe;
const START = Date.UTC(2025,0,1);
const REAL_DAY = 24 * S.REAL_HOUR;

function advance(world, steps = 1) {
  for (let i = 0; i < steps; i++) {
    const now = START + Math.floor((world.tick + 1) / S.DAY) * REAL_DAY;
    S.advance(world,1,now);
  }
}

function start(seed, x, y) {
  const world = S.create(seed);
  const hand = S.draw(world,30,0,START).filter(card => card.tier === 0);
  for (let i = 0; i < 8; i++) {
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

test('旧岛屿存档可勘矿，矿工往返后才能升级，读档保留矿量', () => {
  let world = start(42,106,14);
  advanceUntil(world, () => world.camps[0]?.store.tools > 0, 25);
  const old = JSON.parse(S.serialize(world));
  old.version = 3;
  assert.equal(old.state.camps[0].prospectedIron, undefined);
  world = S.restore(JSON.stringify(old),world.calendar.seenAt);
  let camp = world.camps[0];
  advanceUntil(world, () => camp.prospectedIron != null, 25);
  const deposit = camp.prospectedIron;
  assert.equal(world.map.resource[deposit], S.RESOURCE.iron);
  assert.equal(world.map.stock[deposit], world.map.capacity[deposit]);
  assert.equal(camp.store.iron, 0);

  advanceUntil(world, () => world.units.some(unit => unit.cargoKind === S.RESOURCE.iron), 30);
  const stock = world.map.stock[deposit];
  assert.ok(stock < world.map.capacity[deposit]);
  assert.equal(camp.store.iron, 0);
  world = S.restore(S.serialize(world),world.calendar.seenAt);
  camp = world.camps[0];
  assert.equal(world.map.resource[deposit], S.RESOURCE.iron);
  assert.equal(world.map.stock[deposit], stock);
  assert.equal(world.map.deposits.filter(p => p === deposit).length, 1);

  advanceUntil(world, () => S.tribeOf(world,camp).level === 3, 32);
  assert.ok(world.events.some(event => event.type === '采矿' && event.at === camp.p));
  const residents = S.members(world,camp);
  const rations = residents.reduce((total, unit) => {
    const age = S.ageOf(world,unit);
    return total + (age < 10 ? .56 : age < 18 ? .72 : 1);
  }, 0);
  assert.ok(camp.store.food >= Math.ceil(rations * 1.5));
  advanceUntil(world, () => world.level === 3, 90);
  assert.equal(world.events.filter(event => event.type === '勘矿').length, 1);
  assert.ok(S.rarityFor(world)[2] > 0);
  assert.equal(S.openPack(world,world.calendar.seenAt).length, 2);
  assert.equal(S.openPack(S.restore(S.serialize(world),world.calendar.seenAt),world.calendar.seenAt).length, 0);
});

test('绕行可以采到天然铁矿，无需生成浅层矿', () => {
  const world = start(5,83,21);
  advanceUntil(world, () => world.camps[0] && S.tribeOf(world,world.camps[0]).level === 3, 60);
  assert.equal(world.camps[0].prospectedIron, undefined);
});

test('无林岛保留住房限制，并提示缺少可达林木', () => {
  const world = start(7,106,14);
  advance(world, S.DAY * 60);
  const camp = world.camps[0];
  assert.equal(S.beds(world,camp), 0);
  assert.equal(camp.store.wood, 0);
  assert.match(S.settlementHint(world,camp), /没有可步行采伐的林木/);
});

test('先亲自踏勘并回营，读档后才派队去勘察过的位置扎营', () => {
  let world = start(71283,34,35);
  let scout;
  advanceUntil(world, () => (scout = world.units.find(unit => unit.task?.type === 'scout')), 30);
  const { id } = scout;
  const target = scout.task.target;
  assert.ok(S.distance(world.camps[0].p,target) >= 14);
  assert.equal(S.surveyReport(world,world.camps[0]).unit,id);
  assert.equal(world.camps[0].survey,undefined);
  assert.ok(!world.expeditions.length);

  world = S.restore(S.serialize(world),world.calendar.seenAt);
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
  camp.store.food = 0;
  for (const unit of residents) {
    unit.p = camp.p;
    unit.cargo = 0;
    unit.cargoKind = 0;
    unit.task = { type: 'gather', kind: S.RESOURCE.wood, target: camp.p, path: [camp.p,camp.p], cursor: 0, progress: 0 };
  }
  const maker = residents[0];
  maker.task.type = 'craft';
  delete maker.task.kind;
  const carrier = residents[1];
  carrier.cargo = 2;
  carrier.cargoKind = S.RESOURCE.wood;
  carrier.task.type = 'haul';
  advance(world);
  assert.equal(maker.task.type,'craft');
  assert.equal(carrier.task.type,'haul');
  assert.equal(carrier.cargo,2);
  const reassigned = residents.find(unit => unit.task.kind === S.RESOURCE.food && S.personWork(unit).reason.includes('暂停原工作'));
  assert.ok(reassigned);
  assert.ok(S.personWork(reassigned).pausedWood);
  assert.ok(residents.some(unit => unit.task.kind === S.RESOURCE.wood));
  camp.store.food = 100;
  camp.store.wood = 1;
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
  advanceUntil(world, () => S.personWork(worker).wood?.phase === 2, 20);
  const oldWood = camp.store.wood;
  const amount = worker.cargo;
  assert.ok(amount > 0);
  world = S.restore(S.serialize(world),world.calendar.seenAt);
  worker = S.personAt(world,id);
  assert.equal(worker.cargo,amount);
  advanceUntil(world, () => S.personWork(worker).wood?.phase === 3, 25);
  assert.equal(S.reportCamp(world,worker.camp).store.wood,oldWood);
  advance(world);
  assert.equal(worker.cargo,0);
  assert.equal(S.reportCamp(world,worker.camp).store.wood,oldWood + amount);
  assert.equal(S.personWork(worker).notes.filter(note => note.message.includes('已入仓')).length,1);
});

test('熟手砍下的同一批木材交给生手，完成入仓后生手才开始独立练习', () => {
  let world = start(71283,34,35);
  let helper;
  advanceUntil(world, () => (helper = world.units.find(unit => unit.task?.type === 'helpWood')), 18);
  const id = helper.id, mentorId = helper.task.mentor, forest = helper.task.target;
  const campId = helper.camp;
  assert.equal(S.personWork(helper).woodPartner,mentorId);

  const saved = S.serialize(world);
  const control = S.restore(saved,world.calendar.seenAt);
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
  world = S.restore(S.serialize(world),world.calendar.seenAt);
  helper = S.personAt(world,id);
  const camp = S.reportCamp(world,campId);
  assert.equal(helper.cargo,amount);
  advanceUntil(world, () => S.personWork(helper).wood?.phase === 3, 25);
  for (const unit of S.members(world,camp)) if (unit.id !== id) {
    unit.task = { type: 'rest', target: unit.p, path: [], cursor: 0, progress: -100 };
  }
  const before = camp.store.wood;
  const deliveries = S.personWork(helper).notes.filter(note => note.message.includes('已入仓')).length;
  advance(world);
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
  const world = start(71283,34,35);
  let helper;
  advanceUntil(world, () => (helper = world.units.find(unit => unit.task?.type === 'helpWood')), 18);
  const practice = helper.practice?.wood;
  S.personAt(world,helper.task.mentor).alive = false;
  advance(world);
  assert.equal(helper.task,null);
  assert.equal(helper.cargo,0);
  assert.equal(helper.woodTraining,undefined);
  assert.equal(helper.practice?.wood,practice);
  assert.match(S.personWork(helper).notes[0].message,/同行采木已中止/);
});
