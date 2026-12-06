'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = process.argv[2] ?? path.join(__dirname, '..', 'world.js');
const days = Number(process.argv[3] ?? 420);
const targetLevel = Number(process.env.SHANHE_TARGET_LEVEL ?? 3);
const startTime = Date.UTC(2025,0,1);
const wallHoursPerDay = Number(process.env.SHANHE_WALL_HOURS_PER_DAY ?? 24);
require('../historical-cards.js');
const sim = vm.runInThisContext(fs.readFileSync(source === '-' ? 0 : source, 'utf8') + '\nShanhe');
const seeds = process.argv.length > 4 ? process.argv.slice(4).map(Number) : [71283, 42, 20261206, 918273];
const plans = [
  ['west-4', [[34, 35, 4]]],
  ['west-8', [[34, 35, 8]]],
  ['two-banks', [[34, 35, 8], [76, 43, 8]]],
  ['foothills', [[83, 21, 8]]],
  ['southeast', [[108, 65, 8]]],
  ['small-island', [[106, 14, 8]]],
];

function distances(map, start) {
  const steps = new Int16Array(map.tiles.length).fill(-1);
  steps[start] = 0;
  const queue = [start];
  for (const p of queue) {
    const x = sim.xOf(p), y = sim.yOf(p);
    const adjacent = [x ? p - 1 : -1, x + 1 < sim.WIDTH ? p + 1 : -1,
      y ? p - sim.WIDTH : -1, y + 1 < sim.HEIGHT ? p + sim.WIDTH : -1];
    for (const q of adjacent) {
      if (sim.isWalkable(map, q) && steps[q] < 0) {
        steps[q] = steps[p] + 1;
        queue.push(q);
      }
    }
  }
  return { steps, area: queue.length };
}

function dropPoint(map, x, y) {
  const target = sim.index(x, y);
  const points = Array.from(map.tiles.keys()).filter(p => sim.isWalkable(map, p) && map.tiles[p] !== sim.T.ford);
  return points.reduce((nearest, p) => sim.distance(p, target) < sim.distance(nearest, target) ? p : nearest);
}

function mineRange(map, p, kind, radius) {
  const { steps, area } = distances(map, p);
  const mines = map.deposits.filter(q => map.resource[q] === kind && steps[q] >= 0);
  const working = mines.filter(q => steps[q] <= 30 && sim.distance(p, q) <= radius);
  return { area, nearest: mines.length ? Math.min(...mines.map(q => steps[q])) : null,
    working: working.length, available: working.filter(q => map.stock[q] >= 1).length };
}

function run(seed, plan) {
  const [name, groups] = plan;
  const world = sim.create(seed);
  const hand = sim.draw(world,30,0,startTime).filter(card => card.tier === 0);
  const origin = [];
  for (const [x, y, n] of groups) {
    const p = dropPoint(world.map, x, y);
    origin.push([sim.xOf(p), sim.yOf(p)]);
    for (let i = 0; i < n; i++) {
      const sex = i % 2 ? '女' : '男';
      const card = hand.find(item => item.sex === sex) ?? hand[0];
      if (!card || !sim.deploy(world,card.id,p,startTime)) throw Error('开荒手牌不足或落点不可投放');
      hand.splice(hand.indexOf(card), 1);
    }
  }
  const events = new Map();
  const camps = new Map();
  let observed = null;
  const record = (key, event) => { if (!events.has(key)) events.set(key, event.tick); };
  while (world.tick < days * sim.DAY && world.units.some(unit => unit.alive) && world.level < targetLevel) {
    const now = startTime + Math.floor((world.tick + 1) / sim.DAY) * wallHoursPerDay * 3_600_000;
    sim.advance(world,1,now);
    for (const event of world.events) {
      if (event === observed) break;
      if (event.type === '部落升级') record('t' + event.message.match(/ (\d+) 级/)?.[1], event);
      if (event.type === '采矿') record('iron', event);
      if (event.type === '制器') record('tools', event);
      if (event.type === '勘矿') record('prospect', event);
      if (event.type === '世界升级') record('w' + event.message.match(/\d+/)?.[0], event);
      if (event.type === '拓荒' && event.message.includes('扎营')) record('outpost', event);
    }
    observed = world.events[0];
    if (world.tick % sim.DAY) continue;
    for (const camp of world.camps) {
      const people = sim.members(world, camp);
      if (!people.length) continue;
      const beds = sim.beds(world, camp);
      if (!camps.has(camp.id)) {
        camps.set(camp.id, { xy: [sim.xOf(camp.p), sim.yOf(camp.p)],
          ironInitial: mineRange(world.map, camp.p, sim.RESOURCE.iron, 26),
          stoneInitial: mineRange(world.map, camp.p, sim.RESOURCE.stone, 20),
          nearestWood: distances(world.map, camp.p).steps.reduce((best, steps, p) =>
            sim.RESOURCE.wood === world.map.resource[p] && steps >= 0 && (best === null || steps < best) ? steps : best, null),
          stableMax: 0, underhousedDays: 0, shortageDays: 0, maxPop: 0 });
      }
      const stats = camps.get(camp.id);
      stats.stableMax = Math.max(stats.stableMax, camp.stableDays);
      stats.maxPop = Math.max(stats.maxPop, people.length);
      stats.underhousedDays += Number(camp.formed && beds < people.length);
      stats.shortageDays += Number(camp.formed && camp.low);
    }
  }
  function eventDay(key) {
    return events.has(key) ? Math.round(events.get(key) / sim.DAY * 1000) / 1000 : null;
  }
  const campResults = world.camps.filter(camp => camps.has(camp.id)).map(camp => ({
    ...camps.get(camp.id), pop: sim.members(world, camp).length, beds: sim.beds(world, camp),
    store: Object.fromEntries(Object.entries(camp.store).map(([key, value]) => [key, +value.toFixed(1)])),
    buildings: camp.buildings.map(building => building.type), tribe: sim.tribeOf(world, camp).level,
    missing: sim.upgradeChecks(world, camp).filter(goal => !goal.passed).map(goal => goal.label),
    industry: sim.industryHint(world, camp),
    settlement: sim.settlementHint?.(world, camp),
  }));
  return { seed, name, origin, sexes: world.units.filter(unit => !unit.parents).map(unit => unit.card.sex).join(''),
    t2: eventDay('t2'), tools: eventDay('tools'), prospect: eventDay('prospect'), iron: eventDay('iron'), t3: eventDay('t3'),
    outpost: eventDay('outpost'), w3: eventDay('w3'), w4: eventDay('w4'), w5: eventDay('w5'), w6: eventDay('w6'),
    t4: eventDay('t4'), t5: eventDay('t5'), t6: eventDay('t6'),
    rounds: world.tree?.round ?? 0, fruits: world.fruits?.length ?? 0,
    deliveries: world.milestones.deliveries ?? 0, exchanges: world.milestones.exchanges ?? 0,
    households: world.milestones.households ?? 0,
    endDay: sim.dayOf(world), births: world.milestones.births,
    worldLevel: world.level, missing: world.level < targetLevel ? sim.milestonesFor(world).filter(goal => !goal.passed).map(goal => goal.label) : [],
    camps: campResults };
}

for (const seed of seeds) {
  for (const plan of plans) console.log(JSON.stringify(run(seed, plan)));
}
