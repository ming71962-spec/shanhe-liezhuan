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

function lateWorld(allied = false, options = {}) {
  const { seed = 71283, locations = [[34,35],[76,43]], minimal = true } = options;
  const world = S.create(seed);
  const hand = S.draw(world,20,0,START).filter(card => card.tier === 0);
  for (const [x,y] of locations) {
    for (const sex of ['女','男','女','男']) {
      const card = hand.splice(hand.findIndex(item => item.sex === sex),1)[0];
      assert.ok(S.deploy(world,card.id,S.index(x,y),START));
    }
  }
  advance(world,30 * S.DAY);
  assert.equal(world.camps.length,2);
  world.level = 5;
  for (const camp of world.camps) {
    const tribe = S.tribeOf(world,camp);
    tribe.level = 5;
    camp.store.food = 1000;
    if (allied) tribe.alliance = 1;
    if (minimal) for (const unit of S.members(world,camp).slice(1)) unit.alive = false;
  }
  advance(world,S.DAY);
  assert.ok(world.tree?.open);
  return world;
}

function stand(unit,p) {
  unit.p = p;
  unit.cargo = 0;
  unit.cargoKind = 0;
  unit.task = { type: 'rest', target: p, path: [], cursor: 0, progress: -2000 };
}

test('黄金树在挑战中继续计时，首次结算、入仓使用和下一轮各发生一次', () => {
  let world = lateWorld();
  const [first,second] = world.camps;
  const defender = S.members(world,first)[0];
  const challenger = S.members(world,second)[0];
  stand(defender,world.tree.p);
  advance(world);
  assert.ok(world.tree.owner);
  const began = world.tree.since;
  advance(world,25 * S.DAY);
  stand(challenger,world.tree.p);
  advance(world,25 * S.DAY - 1);
  assert.equal(world.fruits.length,0);
  assert.equal(world.tree.since,began);
  world = S.restore(S.serialize(world),world.calendar.seenAt);
  advance(world);
  assert.equal(world.level,6);
  assert.equal(world.fruits.length,1);
  assert.equal(world.fruits[0].recipient,first.tribe);
  assert.equal(world.fruits[0].used,null);
  advance(world,23 * S.DAY);
  assert.equal(world.fruits[0].used,first.tribe);
  assert.equal(world.tribes[first.tribe].level,6);
  assert.equal(world.tribes[second.tribe].level,5);
  advance(world,S.DAY);
  assert.equal(world.tree.round,2);
  assert.equal(world.fruits.length,1);
});

test('部落撤空当步清零，另一方从零开始', () => {
  const world = lateWorld();
  const [first,second] = world.camps;
  const defending = S.members(world,first)[0], challenging = S.members(world,second)[0];
  stand(defending,world.tree.p);
  advance(world,40 * S.DAY);
  stand(challenging,world.tree.p);
  stand(defending,first.p);
  advance(world);
  assert.equal(world.tree.since,world.tick);
  assert.equal(world.tree.owner,'t' + second.tribe);
  assert.equal(world.fruits.length,0);
});

test('黄金果已经入仓时仍须等满 72 小时及首胜后 24 小时', () => {
  let world = lateWorld();
  const [first,second] = world.camps;
  const defender = S.members(world,first)[0];
  stand(defender,world.tree.p);
  stand(S.members(world,second)[0],second.p);
  const wonAt = START + 48 * S.REAL_HOUR + 1;
  world.calendar.seenAt = wonAt;
  world.calendar.world3At = START + REAL_DAY;
  S.advance(world,50 * S.DAY + 1,wonAt);
  assert.equal(world.level,6);
  assert.equal(world.calendar.firstFruitAt,wonAt);
  S.advance(world,30 * S.DAY,START + 72 * S.REAL_HOUR);
  assert.equal(world.fruits[0].warehouse,first.id);
  assert.equal(world.fruits[0].used,null);
  assert.equal(world.tree.round,1);
  assert.equal(world.tribes[first.tribe].level,5);
  world = S.restore(S.serialize(world),START + 50 * S.REAL_HOUR);
  S.advance(world,S.DAY,wonAt + REAL_DAY);
  assert.equal(world.tribes[first.tribe].level,6);
  assert.equal(world.fruits[0].used,first.tribe);
  assert.equal(world.tree.round,2);
});

test('联盟胜利时果实先进入分配，较强的部落可以获得果实', () => {
  const world = lateWorld(true);
  const [first,second] = world.camps;
  const officials = [first,second].map(camp => S.members(world,camp)[0]);
  for (const unit of officials) {
    unit.card.temper = ['忠诚'];
    stand(unit,world.tree.p);
  }
  first.store.fittings = 12;
  advance(world,50 * S.DAY + 1);
  assert.equal(world.fruits[0].winner,'a1');
  assert.equal(world.fruits[0].recipient,null);
  assert.equal(S.tribeOf(world,first).level,5);
  advance(world,4 * S.DAY);
  assert.equal(world.fruits[0].recipient,first.tribe);
});

test('四版存档可恢复黄金树及外交的新状态默认值', () => {
  const old = JSON.parse(S.serialize(S.create()));
  old.version = 4;
  delete old.state.tree;
  delete old.state.fruits;
  delete old.state.relations;
  const world = S.restore(JSON.stringify(old),START);
  assert.equal(world.tree,null);
  assert.deepEqual(world.fruits,[]);
  assert.deepEqual(world.relations,{});
});

test('孤岛的守卫携带本部落口粮并乘渡船进入争夺区', () => {
  const world = lateWorld(false,{ seed: 42, locations: [[106,14],[76,43]], minimal: false });
  const island = world.camps.find(camp => S.xOf(camp.p) > 100);
  assert.ok(island);
  let atSea = false, arrived = false;
  for (let i = 0; i < 200 && !arrived; i++) {
    advance(world);
    for (const unit of S.members(world,island)) {
      if (!unit.guard || unit.guard.returning) continue;
      atSea ||= world.map.tiles[unit.p] === S.T.sea;
      arrived ||= S.treeContains(world,unit.p);
    }
  }
  assert.equal(atSea,true);
  assert.equal(arrived,true);
});

test('盟内双方都坚持本部落领果时，会从僵持进入公开备战', () => {
  const world = lateWorld(true,{ locations: [[34,35],[35,60]] });
  for (const camp of world.camps) {
    const leader = S.members(world,camp)[0];
    camp.leader = leader.id;
    leader.card.temper = ['好战'];
    stand(leader,world.tree.p);
  }
  advance(world,50 * S.DAY + 1);
  assert.equal(world.fruits.length,1);
  advance(world,24 * S.DAY);
  const fruit = world.fruits[0];
  assert.equal(fruit.recipient,null);
  assert.ok(fruit.disputed);
  assert.equal(world.tree.round,2);
  assert.equal(world.fruits.length,1);
  assert.ok(world.events.some(event => event.type === '备战' && event.message.includes('盟内黄金果')));
  assert.ok(world.events.some(event => event.type === '开战' && event.message.includes('退出联盟')));
});

test('相邻势力先公开共同采集点的争夺计划，再交战并停战', () => {
  const world = lateWorld(false,{ locations: [[34,35],[35,60]], minimal: false });
  const site = S.index(34,47);
  const camps = world.camps;
  for (const unit of world.units) {
    unit.guard = null;
    unit.task = null;
  }
  world.tree = null;
  world.level = 4;
  let dispatched = false;
  for (let day = 0; day < 50; day++) {
    for (const camp of camps) {
      camp.store.food = 1000;
      camp.workingGround = { [site]: S.dayOf(world) };
    }
    advance(world,S.DAY);
    dispatched ||= world.units.some(unit => unit.alive && unit.guard?.conflict);
  }
  assert.ok(dispatched);
  for (const type of ['备战','开战','停战']) assert.ok(world.events.some(event => event.type === type && event.at === site),type);
});

test('自然开局有可定位的林地争议，另一处投放保持和平', () => {
  for (const [second, disputed] of [[[34,51],true], [[76,43],false]]) {
    const world = S.create(20261206);
    const hand = S.draw(world,30,0,START).filter(card => card.tier === 0);
    for (const [x,y] of [[34,35],second]) {
      for (const sex of ['女','男','女','男','女','男','女','男']) {
        const n = hand.findIndex(card => card.sex === sex);
        assert.notEqual(n,-1);
        assert.ok(S.deploy(world,hand.splice(n,1)[0].id,S.index(x,y),START));
      }
    }
    advance(world,6 * S.DAY);
    const first = world.camps[0];
    if (disputed) S.leaderOf(world,first).card.temper.push('谨慎');
    advance(world,2 * S.DAY);
    const event = world.events.find(item => item.type === '争议');
    assert.equal(Boolean(event),disputed);
    assert.equal(world.events.some(item => item.type === '开战'),false);
    if (event) {
      assert.ok(world.level < 3);
      assert.ok(world.units.some(unit => unit.id === event.unit));
      assert.ok(S.diplomacyReport(world).some(item => item.p === event.at && item.status === '林地争议'));
      const secondCamp = world.camps[1];
      assert.ok(Object.keys(first.workingGround).every(site => !Object.hasOwn(secondCamp.workingGround,site)));
      assert.equal(Object.values(world.relations)[0].yielding,first.tribe);
    }
  }
});

function routeWorld(shared) {
  const world = lateWorld(false,{ locations: [[34,35],[35,60]], minimal: false });
  const [source,destination] = world.camps;
  world.level = 3;
  world.tree = null;
  world.expeditions = [];
  if (shared) {
    delete world.tribes[destination.tribe];
    destination.tribe = source.tribe;
  }
  for (const camp of world.camps) {
    camp.project = null;
    camp.store.food = 300;
    camp.lastTrip = S.dayOf(world);
    for (const unit of S.members(world,camp)) {
      unit.guard = null;
      unit.trip = null;
      stand(unit,camp.p);
    }
  }
  return { world, source, destination };
}

function waitForRoute(world, predicate, step = () => advance(world)) {
  for (let i = 0; i < 20 * S.DAY && !predicate(); i++) step();
  assert.ok(predicate());
}

test('同部落木材装货、在途和送达只各修改一次库存，读档继续运输', () => {
  let { world, source, destination } = routeWorld(true);
  source.store.wood = 30;
  destination.store.wood = 0;
  const step = () => {
    for (const unit of world.units) if (unit.alive && !unit.trip && !unit.guard) stand(unit,unit.p);
    advance(world);
  };
  waitForRoute(world,() => world.expeditions.some(trip => trip.kind === 'supply'),step);
  assert.equal(source.store.wood,30);
  assert.equal(destination.store.wood,0);
  waitForRoute(world,() => world.expeditions.some(trip => trip.loaded),step);
  assert.equal(source.store.wood,25);
  assert.equal(destination.store.wood,0);
  world = S.restore(S.serialize(world),world.calendar.seenAt);
  destination = world.camps[1];
  waitForRoute(world,() => world.milestones.deliveries === 1,step);
  assert.equal(destination.store.wood,5);
  assert.equal(world.camps[0].store.wood,25);
  waitForRoute(world,() => world.expeditions.length === 0,step);
  assert.equal(world.milestones.deliveries,1);
});

test('易货有实物回程，备战时未交付的物资退回原仓', () => {
  for (const interrupted of [false,true]) {
    const { world, source, destination } = routeWorld(false);
    source.store.wood = 1;
    destination.store.wood = 30;
    destination.store.food = 0;
    const step = () => {
      // Isolate transport accounting from residents and newborns starting local work.
      for (const unit of world.units) if (unit.alive && !unit.trip && !unit.guard) {
        stand(unit,S.reportCamp(world,unit.camp).p);
        unit.task.type = 'fixture';
      }
      advance(world);
    };
    waitForRoute(world,() => world.expeditions.some(trip => trip.kind === 'exchange' && trip.loaded),step);
    assert.equal(world.expeditions.filter(trip => trip.kind === 'exchange').length,1);
    const manifest = world.expeditions.find(trip => trip.kind === 'exchange');
    if (interrupted) {
      Object.values(world.relations)[0].planUntil = S.dayOf(world) + 40;
      waitForRoute(world,() => world.events.some(event => event.type === '返程' && event.message.includes('行旅')),step);
    }
    waitForRoute(world,() => !world.expeditions.includes(manifest),step);
    assert.equal(source.store.wood,interrupted ? 1 : 6);
    assert.equal(destination.store.wood,interrupted ? 30 : 25);
    assert.equal(world.milestones.exchanges ?? 0,interrupted ? 0 : 1);
  }
});

test('已经分居的伴侣会在粮食与床位允许时移居团聚', () => {
  const { world, source, destination } = routeWorld(true);
  const local = S.members(world,source).find(unit => unit.id !== source.leader);
  const distant = S.members(world,destination)[0];
  for (const unit of [local,distant]) {
    const former = S.personAt(world,unit.spouse);
    if (former) former.spouse = null;
  }
  local.spouse = distant.id;
  distant.spouse = local.id;
  destination.stableDays = 20;
  destination.buildings.push({ type: 'house', p: destination.p, crop: 0 });
  waitForRoute(world,() => world.milestones.households > 0);
  assert.equal(local.camp,distant.camp);
  assert.equal(local.spouse,distant.id);
  assert.equal(distant.spouse,local.id);
});

test('成熟边地先公开自治计划，再带着原有居民与物资独立', () => {
  const { world, source, destination } = routeWorld(true);
  world.level = 5;
  world.frontierSince = S.dayOf(world) - 36;
  const site = S.index(34,67);
  assert.ok(S.isWalkable(world.map,site));
  destination.p = site;
  for (const card of S.draw(world,7,0,world.calendar.seenAt)) {
    const unit = S.deploy(world,card.id,site,world.calendar.seenAt);
    unit.camp = destination.id;
    unit.joinedDay = S.dayOf(world) - 5;
    stand(unit,site);
  }
  const residents = S.members(world,destination);
  destination.leader = residents[0].id;
  residents[0].card.temper = ['冒险'];
  destination.stableDays = 30;
  for (let i = 0; i < 3; i++) destination.buildings.push({ p: site + i, type: 'house', crop: 0 });
  advance(world,S.DAY);
  assert.equal(world.frontierPlan?.camp,destination.id);
  assert.equal(S.frontierReport(world,destination)?.days,12);
  assert.equal(destination.tribe,source.tribe);
  advance(world,12 * S.DAY);
  assert.equal(destination.tribe,destination.id);
  assert.ok(residents.every(unit => unit.camp === destination.id));
  assert.ok(destination.store.food > 100);
  assert.ok(world.events.some(event => event.type === '独立' && event.at === destination.p));
});
