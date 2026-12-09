'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
require('../world.js');
require('../historical-cards.js');
require('../card-provider.js');
require('../combat-sim.js');
require('../arena-maps.js');
require('../arena-abilities.js');
require('../arena-sim.js');
require('../pve.js');
const { Shanhe: S, ShanhePve: P, ShanheCardProvider: provider, ShanheCombat, ShanheArenaMaps, ShanheArena } = globalThis;
const { RealtimeBattleSim, STEP, WEAPONS, combatProfile, calculateDamage } = ShanheCombat;

const fighter = (name, base = [9, 6, 7, 8, 4, 7], tier = 2) => ({ name, base, tier, skills: [], temper: [] });
const rng = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);

test('轮抽同档人物，演武独立快进到后期且不动生涯档', () => {
  const career = S.create();
  const snapshot = S.serialize(career);
  const match = P.create(S.cardCatalog(),rng(25));
  assert.equal(P.begin(match),false);
  assert.equal(P.choose(match,'missing'),false);
  assert.equal(match.map,ShanheArenaMaps.ARENA_MAPS[match.mapId]);
  for (const [i,tier] of [4,3,3,3,3,2,2,2,2,2,2,2,2,2,2].entries()) {
    assert.deepEqual(match.offer.map(card => card.tier),[tier,tier]);
    if (i < 4) assert.ok(match.offer.every(card => card.abilities.includes(['sweep','cannon','frost','summon'][i])));
    const [other, chosen] = match.offer;
    assert.ok(P.choose(match,chosen.key));
    assert.equal(match.computer.at(-1).key,other.key);
    assert.equal(P.choose(match,chosen.key),false);
  }
  assert.equal(new Set([...match.player,...match.computer].map(card => card.key)).size,30);
  assert.ok(P.begin(match));
  const battle = match.battle;
  assert.deepEqual(battle.alive,[35,35]);
  assert.deepEqual(battle.bases.map(base => [base.core,base.regular,base.workers]),[[15,20,8],[15,20,8]]);
  assert.deepEqual(battle.teams.map(team => team.length),[35,35]);
  assert.equal(P.begin(match),false);
  const start = battle.teams[0][0];
  const old = { x:start.x,y:start.y };
  const before = battle.world.map.stock.slice();
  const types = new Set();
  for (let i = 0; i < Math.round(battle.prepTime / STEP) - 1; i++) {
    for (const event of battle.step()) types.add(event.type);
  }
  assert.equal(battle.phase,'prep');
  assert.ok(Math.hypot(start.x - old.x,start.y - old.y) > 1);
  assert.ok(!types.has('hit') && !types.has('death'));
  assert.ok(battle.units.every(unit => (unit.x < S.WIDTH / 2) === (unit.team === 0)));
  assert.ok(battle.world.map.stock.some((stock, p) => stock < before[p]));
  assert.ok(battle.bases.every(base => base.camp.deposits > 0 && base.camp.last.usual > 0 && base.elites >= 8));
  for (const base of battle.bases) {
    assert.ok(base.camp.buildings.some(building => building.type === 'house'));
    assert.ok(base.plans.every(plan => plan.phase === 'done' && plan.assistedWork > 0));
  }
  assert.ok(battle.step().some(event => event.type === 'war'));
  assert.equal(battle.phase,'war');
  for (let i = 0; i < 60 * 150 && !battle.result; i++) for (const event of battle.step()) types.add(event.type);
  assert.ok(['player','computer','draw'].includes(battle.result));
  for (const type of ['slash','hit','death','sweep','explosion','reinforce']) assert.ok(types.has(type), type);
  assert.equal(battle.alive[0] + battle.alive[1],battle.units.filter(unit => unit.hp > 0).length);
  assert.equal(battle.world.milestones.births,0);
  const elapsed = battle.elapsed;
  assert.deepEqual(battle.step(),[]);
  assert.equal(battle.elapsed,elapsed);
  assert.ok(P.begin(match, { replay: true }));
  const roster = current => current.teams.map(team => team.filter(unit => unit.role === 'core').map(unit => unit.card.key));
  assert.deepEqual(roster(match.battle),roster(battle));
  assert.deepEqual(match.battle.alive,[35,35]);
  assert.equal(match.battle.arena.id,battle.arena.id);
  assert.equal(match.battle.arena.seed,battle.arena.seed);
  assert.deepEqual(S.serialize(career),snapshot);
});

test('三张地图支持预告、镜像资源、指定通路与随种子变化', () => {
  for (const [i,[id, lanes, tags]] of [
    ['river',3,['plains','river']], ['islands',2,['island','water']], ['rainforest',3,['forest','rainforest']]
  ].entries()) {
    const match = P.create(S.cardCatalog(),() => (i + .1) / 3);
    assert.equal(match.mapId,id);
    assert.deepEqual(match.map.tags,tags);
    for (const seed of [0,459,7751]) {
      const arena = ShanheArenaMaps.generate(id,seed);
      assert.equal(arena.routes.length,lanes);
      for (const home of arena.capitals) {
        assert.ok(S.isWalkable(arena.data,home));
        const from = S.settlementSim.routes(arena.data,home);
        assert.ok(arena.routes.every(route => from.steps[route.gate] >= 0));
        assert.ok([1,2,3,4].every(kind => from.queue.subarray(0,from.size).some(p => S.distance(p,home) < 18 && arena.data.resource[p] === kind)));
      }
      for (let p = 0; p < arena.data.tiles.length; p++) {
        const opposite = ShanheArenaMaps.mirror(p,1);
        assert.equal(arena.data.tiles[p],arena.data.tiles[opposite]);
        assert.equal(arena.data.stock[p],arena.data.stock[opposite]);
      }
      if (id === 'islands') {
        const crossing = Array.from({ length:S.HEIGHT },(_,y) => S.isWalkable(arena.data,S.index(S.WIDTH / 2,y)));
        assert.equal(crossing.filter((pass,y) => pass && !crossing[y - 1]).length,2);
      }
    }
    const a = ShanheArenaMaps.generate(id,1).data;
    const b = ShanheArenaMaps.generate(id,2).data;
    assert.ok(a.tiles.some((tile,i) => tile !== b.tiles[i]) || a.resource.some((kind,i) => kind !== b.resource[i]));
  }
});

function arenaFixture(keys = ['prototype-1','prototype-5','prototype-7','prototype-6']) {
  const roster = keys.map(key => globalThis.ShanheArenaAbilities.arenaCard(S.cardCatalog().find(card => card.key === key)));
  return new ShanheArena.ArenaBattle([roster,roster],'river',14,{ random: () => .5 });
}

test('仓库遭摧毁后损失库存、工兵归主城，补员同时受主城、库存、冷却和上限约束', () => {
  const battle = arenaFixture();
  const base = battle.bases[0];
  const attacker = battle.teams[1][0];
  const casualty = battle.teams[0].find(unit => unit.role === 'soldier');
  const oldFood = base.camp.store.food;
  battle.damageBuilding(attacker,base.depot,base.depot.hp);
  assert.ok(Math.abs(base.camp.store.food-oldFood*.35)<1e-9);
  assert.equal(base.camp.storeAt,base.camp.p);
  battle.phase = 'war';
  battle.elapsed = 30;
  battle.replenish(0);
  assert.equal(base.regular,20);
  battle.applyDamage(attacker,casualty,casualty.hp,0,0,0);
  const wood = base.camp.store.wood;
  battle.replenish(0);
  assert.equal(base.regular,20);
  assert.equal(base.camp.store.wood,wood - 6);
  const next = battle.teams[0].find(unit => unit.hp && unit.role === 'worker');
  battle.applyDamage(attacker,next,next.hp,0,0,0);
  battle.replenish(0);
  assert.equal(base.regular,19);
  battle.elapsed = 40;
  base.camp.store.food = 0;
  battle.replenish(0);
  assert.equal(base.regular,19);
  battle.elapsed = 50;
  base.camp.store.food = 20;
  battle.damageBuilding(attacker,base.city,base.city.hp);
  battle.replenish(0);
  battle.updateResult();
  assert.equal(battle.result,'computer');
  assert.deepEqual(battle.resultCause,['capital',null]);
  assert.equal(base.regular,19);
  assert.equal(base.core,4);
});

test('工兵沿主世界任务路径到达城下，维修实际扣除木石，缺粮则影响作战节奏', () => {
  const battle = arenaFixture(['prototype-1']);
  const base = battle.bases[0];
  const worker = battle.teams[0].find(unit => unit.role === 'worker');
  battle.damageBuilding(battle.teams[1][0],base.city,1200);
  const hp = base.city.hp, initialWood = base.camp.store.wood;
  assert.ok(battle.assignWork(worker,base));
  assert.equal(worker.resident.task.type,'arena-repair');
  assert.equal(worker.resident.task.target,base.city.p);
  for (let i = 0; i < 300 && base.city.hp === hp; i++) battle.step();
  assert.ok(base.city.hp > hp);
  assert.ok(base.camp.store.wood < initialWood);
  for (const unit of battle.teams[0]) if (unit.resident) unit.resident.hungry = 2;
  battle.beginTick();
  assert.equal(worker.speedFactor,.87);
});

test('专属塔持续减速、实弹落地才结算溅射、横扫群攻与精锐上限独立运行', () => {
  const battle = arenaFixture(['prototype-1','prototype-6','prototype-9','prototype-10']);
  const [vanguard,first,second,third] = battle.teams[0];
  const targets = battle.teams[1].filter(unit => unit.role === 'soldier').slice(0,3);
  const at = S.index(42,43);
  const frost = battle.addStructure('frost',0,at);
  const cannon = battle.addStructure('cannon',0,S.index(40,43));
  battle.phase = 'war';
  battle.elapsed = 10;
  for (const unit of [first,second,third]) battle.trySummon(unit);
  assert.equal(battle.bases[0].elites,16);
  assert.equal(battle.teams[0].filter(unit => unit.caster === first).length,8);
  assert.ok(!battle.teams[0].some(unit => unit.caster === third));
  Object.assign(vanguard,{ x:42.5,y:43.5 });
  targets.forEach((unit,i) => Object.assign(unit,{ x:44.5,y:42.5+i, vx:0,vy:0, speed:0, attackCooldown:1 }));
  battle.beginTick();
  assert.ok(targets.every(unit => unit.speedFactor === .6));
  assert.equal(vanguard.speedFactor,1);
  const initial = targets.map(unit => unit.hp);
  battle.fireCannon(cannon,targets);
  assert.deepEqual(targets.map(unit => unit.hp),initial);
  for (let i = 0; i < 75 && battle.shells.length; i++) battle.endTick(targets);
  assert.ok(battle.events.some(event => event.type === 'explosion'));
  assert.ok(targets.every((unit,i) => unit.hp < initial[i]));
  assert.ok(targets.every(unit => unit.hp > 0));
  battle.trySweep(vanguard,targets);
  assert.ok(battle.events.some(event => event.type === 'sweep'));
  assert.ok(targets.every(unit => unit.hp === 0 && unit.knockX > 0));
  assert.equal(vanguard.abilityReady.sweep,battle.elapsed + 8);
  battle.damageBuilding(battle.teams[1][0],frost,frost.hp);
  battle.beginTick();
  assert.ok(battle.strongholds[0].every(building => building.type !== 'frost'));
});

test('核心全部阵亡时即使其主城仍完好也直接判负，且核心不计入补员', () => {
  const battle = arenaFixture();
  const attacker = battle.teams[0][0];
  for (const core of battle.teams[1].filter(unit => unit.role === 'core')) battle.applyDamage(attacker,core,core.hp,0,0,0);
  battle.updateResult();
  assert.deepEqual(battle.resultCause,[null,'cores']);
  assert.equal(battle.result,'player');
  assert.equal(battle.bases[1].city.hp,battle.bases[1].city.maxHp);
  assert.equal(battle.bases[1].core,0);
  assert.equal(battle.bases[1].regular,20);
});

test('六维与技能性格映射四种武器，同一人物升档提高生命、伤害、攻速和体力', () => {
  for (const [weapon, base] of [
    ['sword', [10,5,6,6,3,6]], ['spear', [6,4,8,5,3,12]],
    ['hammer', [10,12,4,4,7,4]], ['bow', [4,5,11,11,6,5]]
  ]) assert.equal(combatProfile(fighter(weapon, base)).weapon,weapon);
  const card = fighter('属性对照', [7,5,8,7,7,5]);
  assert.notEqual(combatProfile(card).weapon, combatProfile({ ...card, skills: ['巧手'], temper: ['谨慎'] }).weapon);
  const ranks = [2,3,4].map(tier => combatProfile({ ...card, tier }));
  for (const stat of ['maxHp','maxDamage','attackSpeed','maxStamina']) {
    assert.ok(ranks[2][stat] > ranks[1][stat] && ranks[1][stat] > ranks[0][stat]);
  }
  assert.deepEqual(new Set(S.cardCatalog().filter(card => card.tier >= 2).map(card => combatProfile(card).weapon)),new Set(Object.keys(WEAPONS)));
});

test('伤害均匀取样，暴击取两倍上限，护甲线性减伤后保底 1', () => {
  assert.equal(calculateDamage(100, .1, 0, false, 0),10);
  assert.equal(calculateDamage(100, .8, 0, false, .5),90);
  assert.equal(calculateDamage(100, .8, 0, false, 1),100);
  assert.equal(calculateDamage(100, .6, .27, false, .5),58);
  assert.equal(calculateDamage(100, .6, .27, true, 0),146);
  assert.equal(calculateDamage(200, .1, 2, false, 1),2);
  assert.equal(calculateDamage(8, .8, .99, false, .5),1);
});

test('弓箭先飞行后命中，触发击退、击杀和胜负', () => {
  const bow = fighter('弓手', [4,5,11,11,6,5]);
  const battle = new RealtimeBattleSim([[bow],[fighter('步兵')]], { random: () => .5 });
  const [archer, target] = battle.units;
  Object.assign(archer, { x: 20, y: 18 });
  Object.assign(target, { x: 26, y: 18, hp: 1, stun: 3 });
  assert.ok(battle.step().some(event => event.type === 'shot'));
  assert.equal(target.hp,1);
  assert.equal(battle.projectiles.length,1);
  assert.ok(archer.knockX < 0);
  const events = [];
  for (let tick = 0; tick < 60 && !battle.result; tick++) events.push(...battle.step());
  assert.ok(events.some(event => event.type === 'hit' && event.unit === target));
  assert.ok(events.some(event => event.type === 'death' && event.source === archer));
  assert.ok(target.knockX > 0);
  assert.deepEqual(battle.alive,[1,0]);
  assert.equal(target.hp,0);
  assert.equal(battle.result,'player');
  assert.equal(battle.projectiles.length,0);
});

test('弹反优先于格挡，消耗体力并改变箭的归属和飞行方向', () => {
  const battle = new RealtimeBattleSim([[fighter('弓手', [4,5,11,11,6,5])],[fighter('步兵')]], { random: () => 0 });
  const [archer, defender] = battle.units;
  Object.assign(archer, { x: 20, y: 18, stamina: 0 });
  Object.assign(defender, { x: 22.5, y: 18, speed: 0 });
  let events;
  for (let tick = 0; tick < 15; tick++) {
    events = battle.step();
    if (events.some(event => event.type === 'parry')) break;
  }
  assert.ok(events.some(event => event.type === 'parry'));
  assert.ok(!events.some(event => event.type === 'block' || event.type === 'hit'));
  assert.equal(defender.hp,defender.maxHp);
  assert.equal(defender.stamina,defender.maxStamina - 24);
  assert.equal(battle.projectiles[0].source,defender);
  assert.ok(battle.projectiles[0].dx < 0);
});

test('战锤顺劈至多三人，触发眩晕后目标停止攻击', () => {
  const hammer = fighter('战锤', [10,12,4,4,7,4]);
  const battle = new RealtimeBattleSim([[hammer],Array.from({ length: 4 }, (_, i) => fighter(String(i)))], { random: () => .15 });
  const [attacker, ...targets] = battle.units;
  Object.assign(attacker, { x: 20, y: 18 });
  targets.forEach((unit, i) => Object.assign(unit, { x: 20.8, y: 17.1 + i * .6, stamina: 0, attackCooldown: 2 }));
  const hits = battle.step().filter(event => event.type === 'hit');
  assert.equal(hits.length,WEAPONS.hammer.targets);
  for (const { unit } of hits) {
    assert.equal(unit.stun,1.2);
    unit.attackCooldown = 0;
  }
  assert.ok(!battle.step().some(event => event.type === 'slash'));
});

test('冲刺和后撤耗体力并沿目标方向移动，闪避沿侧方移动且免伤', () => {
  const bow = fighter('弓手', [4,5,11,11,6,5]);
  const battle = new RealtimeBattleSim([[fighter('剑士')],[bow]], { random: () => 0 });
  const [sword, archer] = battle.units;
  Object.assign(sword, { x: 20, y: 18 });
  Object.assign(archer, { x: 26, y: 18, attackCooldown: 4 });
  assert.ok(battle.step().some(event => event.type === 'dash'));
  assert.equal(sword.stamina,sword.maxStamina - 19);
  assert.ok(sword.x > 20 + sword.speed * STEP);
  archer.x = sword.x + 2;
  const archerX = archer.x;
  assert.ok(battle.step().some(event => event.type === 'backstep'));
  assert.equal(archer.stamina,archer.maxStamina - 16);
  assert.ok(archer.x > archerX);
  Object.assign(sword, { x: 20, motion: 0, attackCooldown: 0 });
  Object.assign(archer, { x: 21, y: 18, motion: 0, actionCooldown: 0, attackCooldown: 0 });
  const events = battle.step();
  assert.ok(events.some(event => event.type === 'dodge' && event.unit === archer));
  assert.equal(archer.hp,archer.maxHp);
  assert.ok(archer.moveY !== 0);
  assert.equal(sword.attackCooldown,1 / sword.attackSpeed);
});

test('双方同一逻辑帧致死时判平局', () => {
  const battle = new RealtimeBattleSim([[fighter('甲')],[fighter('乙')]], { random: () => .5 });
  battle.units.forEach((unit, i) => Object.assign(unit, { x: 20 + i, y: 18, hp: 1 }));
  const events = battle.step();
  assert.equal(events.filter(event => event.type === 'death').length,2);
  assert.equal(battle.result,'draw');
});

test('两种模式从同一个目录读取人物，生涯开局即可获得高阶卡', () => {
  const catalog = S.cardCatalog();
  assert.throws(() => P.create(catalog.filter(card => card.tier !== 4)),/UR.*2/);
  assert.throws(() => P.create([...catalog,catalog[0]]),/重复/);
  const original = provider.listCards;
  try {
    provider.listCards = () => catalog.map(card => ({ ...card, name: '新名 ' + card.key }));
    const shared = new Map(S.cardCatalog().map(card => [card.key,card]));
    const career = S.create();
    const draws = S.draw(career,30);
    assert.ok(draws.some(card => card.tier >= 2));
    assert.ok(draws.every(card => card.name === shared.get(card.key).name));
    const match = P.create(S.cardCatalog(),() => 0);
    for (let i = 0; i < 15; i++) {
      for (const card of match.offer) assert.equal(card.name,shared.get(card.key).name);
      P.choose(match,match.offer[0].key);
    }
    assert.ok(catalog.some(card => card.rank === 'SR+'));
    assert.notEqual(draws[0].id,draws[1].id);
  } finally {
    provider.listCards = original;
  }
});
