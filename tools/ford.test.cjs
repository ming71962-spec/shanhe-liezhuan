'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
require('../world.js');
const S = globalThis.Shanhe;
const START = Date.UTC(2025,0,1);

function start() {
  const world = S.create(S.DEFAULT_SEED,'ford');
  const hand = S.draw(world,30,0,START).filter(card => card.tier === 0);
  const land = bank => {
    for (let i = 0; i < 8; i++) {
      const match = hand.findIndex(card => card.sex === (i % 2 ? '女' : '男'));
      assert.ok(match >= 0);
      assert.ok(S.deploy(world,hand.splice(match,1)[0].id,S.fordLandings[bank]));
    }
  };
  land(0);
  return { world, land };
}

function advanceUntil(world, condition, days) {
  const limit = world.tick + days * S.DAY;
  while (!condition() && world.tick < limit) {
    S.advance(world,1);
  }
  assert.ok(condition(), '在第 ' + S.dayOf(world) + ' 日观察到预期的渡口状态');
}

test('两岸同时投放后，居民亲自经过渡口并把粮换来的木材送回', () => {
  let { world, land } = start();
  land(1);
  advanceUntil(world,() => world.expeditions.some(trip => trip.fordTrade && trip.loaded),35);
  const trip = world.expeditions.find(item => item.fordTrade);
  assert.equal(world.ford.trades,0);
  const courier = S.personAt(world,trip.unitIds[0]);
  assert.ok(courier.task.path.includes(world.ford.p));
  assert.equal(trip.cargo.key,'food');
  assert.equal(trip.payment.key,'wood');
  world = S.restore(S.serialize(world));
  advanceUntil(world,() => world.ford.stage === 'market',15);
  assert.equal(world.ford.trades,1);
  assert.ok(world.ford.path.includes(world.ford.p));
  advanceUntil(world,() => !world.expeditions.some(item => item.id === trip.id),12);
  assert.ok(world.events.some(event => event.type === '易货' && event.message.includes('带回了 3 份木材')));
  assert.ok(!world.events.some(event => event.message.includes('开始争夺')));
  assert.equal(S.fordReport(world).owner,'');
});

test('同一批卡晚投 30 日引出争夺、实际驻守和封渡，读档后按期开放', () => {
  let { world, land } = start();
  advanceUntil(world,() => world.ford.stage==='held',45);
  assert.equal(world.ford.stage,'held');
  land(1);
  advanceUntil(world,() => world.ford.stage === 'dispute',32);
  advanceUntil(world,() => world.units.some(unit => unit.alive && unit.guard?.conflict === 'ford:main' && unit.p === world.ford.p),12);
  world = S.restore(S.serialize(world));
  advanceUntil(world,() => world.ford.stage === 'truce',16);
  assert.ok(world.ford.owner);
  const end = world.ford.until;
  assert.equal(end-S.dayOf(world),20);
  const trespass = S.restore(S.serialize(world));
  const wood=S.settlementSim.routes(trespass.map,trespass.ford.p,5).queue.find(at=>
    trespass.map.resource[at]===S.RESOURCE.wood && S.distance(at,trespass.ford.p)<=5);
  assert.ok(wood!=null,'受管辖范围内须有可采木材');
  const worker = trespass.units.find(unit => {
    const camp=S.reportCamp(trespass,unit.camp);
    return camp && camp.tribe!==world.ford.owner && camp.leader!==unit.id && unit.alive &&
      S.ageOf(trespass,unit)>=18 && !unit.militia && !unit.trip && !unit.guard && !unit.cargo && !unit.embarked;
  });
  assert.ok(worker);
  assert.equal(trespass.map.resource[wood],S.RESOURCE.wood);
  worker.task = { type:'gather', kind:S.RESOURCE.wood, target:wood, path:[wood], cursor:0, progress:0 };
  S.advance(trespass,1);
  assert.match(S.personWork(worker).notes[0].message,/渡口林地已有管辖/);
  assert.notEqual(worker.task?.target,wood);
  advanceUntil(world,() => S.dayOf(world) === end-1,20);
  assert.equal(world.ford.trades,0);
  assert.equal(world.ford.stage,'truce');
  const seats=world.camps.filter(c=>c.formed && S.tribeOf(world,c)?.seat===c.id && S.distance(c.p,world.ford.p)<=26);
  const west=seats.find(c=>S.xOf(c.p)<60),east=seats.find(c=>S.xOf(c.p)>60);
  assert.ok(west && east);
  west.store.food=Math.max(west.store.food,S.members(world,west).length*6+20);
  east.store.wood=Math.max(east.store.wood,36);
  advanceUntil(world,()=>S.dayOf(world)===end,1);
  assert.ok(world.events.some(event=>event.type==='渡口' && event.tick===world.tick && event.message.includes('封渡期结束')));
  advanceUntil(world,() => world.ford.stage === 'market',32);
  assert.ok(world.ford.trades > 0);
  assert.equal(world.map.tiles[world.ford.p],S.T.ford);
  assert.ok(world.events.some(event => event.message.includes('封渡期结束')));
});
