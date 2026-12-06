'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
require('../world.js');
const S = globalThis.Shanhe;
const START = Date.UTC(2025,0,1);
const HOUR = S.REAL_HOUR;

function found(seed = 42) {
  const world = S.create(seed);
  const hand = S.draw(world,30,0,START - 300 * HOUR).filter(card => card.tier === 0);
  const region = S.index(34,35);
  for (let i = 0; i < 8; i++) {
    const sex = i % 2 ? '女' : '男';
    const card = hand.splice(hand.findIndex(item => item.sex === sex),1)[0];
    assert.ok(S.deploy(world,card.id,region,START));
  }
  return world;
}

test('空世界在首次投放前不计时，快速推进和存读档无法跳过世界 3 的真实门槛', () => {
  const empty = S.create();
  S.draw(empty,10,0,START - 300 * HOUR);
  assert.equal(empty.calendar.startedAt,null);
  let world = found();
  assert.equal(world.calendar.startedAt,START);
  S.advance(world,110 * S.DAY,START + 24 * HOUR - 1);
  assert.equal(world.level,2);
  assert.equal(world.packs.length,0);
  world = S.restore(S.serialize(world),START + 20 * HOUR);
  assert.equal(world.calendar.seenAt,START + 24 * HOUR - 1);
  assert.ok(S.draw(world,500,500,START + 24 * HOUR - 1).every(card => card.tier < 2));
  S.advance(world,S.DAY,START + 24 * HOUR);
  assert.equal(world.level,3);
  assert.equal(world.calendar.world3At,START + 24 * HOUR);
  assert.equal(S.cardOdds(world).sr,35);
  assert.equal(S.openPack(world,START + 24 * HOUR).length,2);
});

test('晚升世界 3 时，世界 5 仍需再等 24 小时', () => {
  const world = found();
  S.advance(world,100 * S.DAY,START + 65 * HOUR);
  assert.equal(world.level,3);
  S.observeTime(world,START + 89 * HOUR - 1);
  let gate = S.milestonesFor(world,4).find(goal => goal.realTime);
  assert.equal(gate.passed,false);
  S.observeTime(world,START + 89 * HOUR);
  gate = S.milestonesFor(world,4).find(goal => goal.realTime);
  assert.equal(gate.passed,true);
});

test('后期世界等级按上次升级时刻分别计时，存读档保留时刻', () => {
  let world = found();
  const last = START + 80 * HOUR;
  world.level = 7;
  world.calendar.lastWorldAt = last;
  world = S.restore(S.serialize(world),last + 24 * HOUR - 1);
  assert.equal(S.milestonesFor(world).find(goal => goal.realTime).passed,false);
  S.observeTime(world,last + 24 * HOUR);
  assert.equal(S.milestonesFor(world).find(goal => goal.realTime).passed,true);
});

test('SR+ 属于 SR 概率，传记样卡在真实门槛前锁定且不会遗传或重复出现', () => {
  const world = found();
  world.level = 4;
  S.observeTime(world,START + 48 * HOUR - 1);
  assert.deepEqual([S.cardOdds(world).sr,S.cardOdds(world).plus],[55,0]);
  S.observeTime(world,START + 48 * HOUR);
  assert.deepEqual([S.cardOdds(world).sr,S.cardOdds(world).plus],[49.5,5.5]);
  world.level = 12;
  assert.equal(S.cardOdds(world).sr + S.cardOdds(world).plus,100);
  const draws = S.draw(world,12_000,12_000,START + 48 * HOUR);
  assert.ok(draws.every(card => card.tier <= 2));
  const historical = draws.filter(card => S.cardRank(card) === 'SR+');
  assert.deepEqual(historical.map(card => card.name).sort(),['李冰','黄道婆'].sort());
  assert.ok(historical.every(card => S.cardHistory(card)?.source.startsWith('https://')));
  assert.equal(S.cardOdds(world).plus,0);
  assert.equal(S.cardOdds(world).sr,100);
  assert.deepEqual(S.birthRarity(world,4,4).slice(3),[0,0]);
  S.advance(world,20 * S.DAY,START + 48 * HOUR);
  const camp = world.camps[0];
  const house = camp.buildings.find(item => item.type === 'house');
  const field = camp.buildings.find(item => item.type === 'field');
  const formerBeds = S.houseCapacity(world,camp,house);
  for (const card of historical) {
    const figure = S.deploy(world,card.id,camp.p,START + 48 * HOUR);
    figure.camp = camp.id;
    figure.joinedDay = S.dayOf(world);
  }
  assert.equal(S.houseCapacity(world,camp,house),formerBeds + 1);
  for (const unit of world.units) unit.task = { type: 'rest', progress: -100, path: [], cursor: 0 };
  field.crop = 0;
  S.advance(world,S.DAY,START + 48 * HOUR);
  assert.equal(field.crop,4.3 * 1.25);
});

test('无可信时间来源的旧进度重新计时，原有高稀有度角色仍可读取', () => {
  const old = JSON.parse(S.serialize(found()));
  old.version = 6;
  delete old.state.calendar;
  old.state.level = 5;
  old.state.units[0].card.tier = 4;
  old.state.units[0].card.name = '秦始皇';
  const world = S.restore(JSON.stringify(old),START + 200 * HOUR);
  assert.equal(world.calendar.startedAt,START + 200 * HOUR);
  assert.equal(S.cardOdds(world).sr,0);
  assert.ok(world.units.some(unit => unit.card.name === '秦始皇' && S.cardRank(unit.card) === 'UR'));
});
