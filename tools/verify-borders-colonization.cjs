'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { performance } = require('node:perf_hooks');

const html = fs.readFileSync(path.join(__dirname, '..', '山河列传.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length, 16, '单文件必须包含 16 个内联脚本');
const staticHtml = html.replace(/<script>[\s\S]*?<\/script>/g, '');
const domIds = [...staticHtml.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
assert.equal(domIds.length, 34, '静态 DOM ID 数量须保持 34 个');
assert.ok(html.includes('id="territory"') && html.includes('id="territory-label"'), '须保留领地图层切换按钮');

globalThis.matchMedia = () => ({ matches: false });
scripts.forEach(([, source], part) => {
  const script = new vm.Script(source, { filename: 'inline-' + (part + 1) });
  if (part < 15) script.runInThisContext();
});

const { Shanhe: S, ShanheSandbox: B, ShanheKingdoms: K, ShanheLiving: L } = globalThis;
const W = S.settlementSim;
const pos = S.index;

function timing(samples) {
  const sorted = samples.slice().sort((a, b) => a - b);
  return {
    p95Ms: +sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)].toFixed(3),
    maxMs: +sorted[sorted.length - 1].toFixed(3)
  };
}

function testBorderStealingControl() {
  for (const allowSteal of [true, false]) {
    const world = S.create(701);
    world.map.tiles.fill(S.T.grass);
    world.map.resource.fill(0);
    world.map.stock.fill(0);
    world.map.capacity.fill(0);
    world.map.deposits = [];
    B.setLaw(world, 'expansion', true);
    B.setLaw(world, 'armies', true);
    B.setLaw(world, 'borderStealing', allowSteal);

    const a = W.makeCamp(world, pos(28, 36));
    const b = W.makeCamp(world, pos(52, 36));
    a.formed = b.formed = true;
    Object.assign(a.store, { food: 400, wood: 80, stone: 30 });
    Object.assign(b.store, { food: 400, wood: 80, stone: 30 });
    const catalog = S.createDefaultCardCatalog();
    for (let i = 0; i < 6; i++) {
      const ca = { ...catalog[i], id: world.nextCard++ };
      world.cards.push(ca);
      const ua = S.deploy(world, ca.id, pos(28, 36));
      ua.camp = a.id; ua.joinedDay = 0;
      const cb = { ...catalog[i + 10], id: world.nextCard++ };
      world.cards.push(cb);
      const ub = S.deploy(world, cb.id, pos(52, 36));
      ub.camp = b.id; ub.joinedDay = 0;
    }
    B.updateZones(world);
    assert.ok(K.startWar(world, a.tribe, b.tribe, b.p, true));

    // Find an enemy border zone adjacent to camp a without enemy core buildings.
    const enemyZones = world.zones.flatMap((t, z) => t === b.tribe ? [z] : []);
    const targetZone = enemyZones.find(z => {
      if (z === B.zoneAt(b.p)) return false;
      const cx = z % B.COLS, cy = Math.floor(z / B.COLS);
      const neighbors = [cx > 0 ? z - 1 : -1, cx < B.COLS - 1 ? z + 1 : -1, cy > 0 ? z - B.COLS : -1, cy < B.ROWS - 1 ? z + B.COLS : -1];
      return neighbors.some(n => n >= 0 && world.zones[n] === a.tribe && world.zoneCamps[n] === a.id);
    });
    assert.ok(targetZone != null, '应存在接壤的敌方边境 Zone');
    assert.equal(B.canStealBorder(world, a, targetZone), allowSteal);
    assert.equal(B.canStealBorder(world, a, B.zoneAt(b.p)), false, '敌方核心建筑所在 Zone 不可直接抢边');

    // Place attacking soldiers in the border zone with no defenders inside that zone.
    const standTile = B.zoneCenter(targetZone);
    const soldiers = S.members(world, a).slice(0, 3);
    for (const s of soldiers) {
      s.militia = true;
      s.p = s.previous = standTile;
      s.task = { type: 'patrol', target: standTile, path: [], cursor: 0, progress: -100 };
    }
    const revBefore = world.zoneRevision ?? 0;
    for (let t = 0; t < 6; t++) K.capture(world);
    const stolen = world.milestones.stolenZones ?? 0;
    if (allowSteal) {
      assert.ok(stolen > 0, 'borderStealing=true 时必须实际抢占敌方边境 Zone');
      assert.equal(world.zones[targetZone], a.tribe);
      assert.equal(world.zoneCamps[targetZone], a.id);
      assert.ok((world.zoneRevision ?? 0) > revBefore);
    } else {
      assert.equal(stolen, 0, 'borderStealing=false 时严禁触发战时边境抢占');
      assert.equal(world.zones[targetZone], b.tribe);
    }
  }
}

function testExpansionOffControl() {
  const world = S.create(7, 'continent');
  L.quickStart(world);
  S.advance(world, 400);
  B.setLaw(world, 'expansion', false);
  const campsBefore = world.camps.length;
  const zonesBefore = world.zones.filter(Boolean).length;
  const claimedBefore = world.milestones.claimedZones ?? 0;
  assert.ok(world.units.every(u => u.task?.type !== 'claim_land'), '关闭 expansion 后应立即取消在途 claim_land');
  S.advance(world, 240);
  assert.equal(world.camps.length, campsBefore, 'expansion=false 时不得产生新殖民城池');
  assert.equal(world.milestones.claimedZones ?? 0, claimedBefore, 'expansion=false 时不得新增实体拓边');
  assert.ok(world.zones.filter(Boolean).length <= zonesBefore, 'expansion=false 时领地格数不得增长');
}

function testSmallCityFarmerFloor() {
  const world = S.create(71283);
  const camp = W.makeCamp(world, pos(32, 35));
  camp.formed = true;
  camp.store.food = 1;
  camp.store.wood = 20;
  const fieldTile = pos(33, 35);
  camp.buildings.push({ type: 'field', p: fieldTile, tier: 1, crop: 6, mill: pos(32, 35) });
  const catalog = S.createDefaultCardCatalog();
  for (let i = 0; i < 4; i++) {
    const card = { ...catalog[40 + i], id: world.nextCard++ };
    world.cards.push(card);
    const u = S.deploy(world, card.id, camp.p);
    u.camp = camp.id; u.joinedDay = 0;
    u.job = 'woodcutter'; u.jobUntil = 999;
    u.task = null;
  }
  camp.leader = S.members(world, camp)[0].id;
  let harvested = false;
  for (let t = 0; t < 40; t++) {
    S.advance(world);
    if (S.members(world, camp).some(u => u.task?.type === 'gather' && u.task.field)) harvested = true;
  }
  assert.ok(harvested || camp.store.food > 4, '小城有成熟麦田且粮紧时必须保底指派农夫收割');
}

function testEvolutionScenario(shape, frames, seed) {
  const world = S.create(seed, shape);
  assert.equal(L.quickStart(world)?.length, 2);
  const normal = [], day = [];
  let peakCamps = 0, claimTasksObserved = 0, swimTicks = 0, swimSteps = 0;
  let offRing = 0, waterBuildings = 0, waterRoads = 0, waterFields = 0, militaryWork = 0;
  const seenClaimTasks = new WeakSet();

  for (let tick = 1; tick <= frames; tick++) {
    const t0 = performance.now();
    S.advance(world);
    const dt = performance.now() - t0;
    (tick % S.DAY ? normal : day).push(dt);

    for (const u of world.units) {
      if (!u.alive) continue;
      if (u.task?.type === 'claim_land' && !seenClaimTasks.has(u.task)) {
        seenClaimTasks.add(u.task);
        claimTasksObserved++;
      }
      if (u.militia && ['hunt', 'gather'].includes(u.task?.type)) militaryWork++;
      if (!u.militia && !u.embarked && !u.expeditionBoat && !u.task?.ferry && world.map.tiles[u.p] === S.T.shallow) {
        swimTicks++;
        if (u.p !== u.previous) swimSteps++;
      }
    }
    if (tick % S.DAY === 0) {
      peakCamps = Math.max(peakCamps, world.camps.filter(c => c.formed && S.members(world, c).length).length);
    }
  }

  const { tiles, road } = world.map;
  for (let at = 0; at < tiles.length; at++) if (road[at] && S.isWater(tiles[at])) waterRoads++;
  const activeCamps = world.camps.filter(c => c.formed && S.members(world, c).length);
  const zonePerCamp = activeCamps.map(c => {
    const count = world.zones.reduce((acc, owner, z) => acc + Number(owner === c.tribe && world.zoneCamps[z] === c.id), 0);
    return { id: c.id, tribe: c.tribe, pop: S.members(world, c).length, zones: count, cap: B.campZoneCap(world, c) };
  });
  for (const camp of world.camps) {
    for (const b of [...camp.buildings, camp.project].filter(Boolean)) {
      if (S.isWater(tiles[b.p])) { waterBuildings++; if (b.type === 'field') waterFields++; }
      if (b.type === 'field' && b.mill != null) {
        const d = S.distance(b.p, b.mill);
        if (d < 1 || d > 3) offRing++;
      }
    }
  }
  const capitalHouses = Math.max(0, ...activeCamps
    .filter(c => S.tribeOf(world, c)?.seat === c.id)
    .map(c => c.buildings.filter(b => b.type === 'house').length));
  const meatProducers = world.camps.filter(c => (c.meatHarvests ?? 0) > 0).length;
  const maxZoneCount = Math.max(0, ...zonePerCamp.map(z => z.zones));
  const normPerf = timing(normal), dayPerf = timing(day);

  // Save/load round-trip compatibility including legacy save missing new fields.
  const rawSave = S.serialize(world);
  const reloaded = S.restore(rawSave);
  assert.deepEqual(reloaded.zones, world.zones);
  assert.deepEqual(reloaded.zoneCamps, world.zoneCamps);
  const legacyObj = JSON.parse(rawSave);
  delete legacyObj.state.borderSteal;
  delete legacyObj.state.milestones.claimedZones;
  delete legacyObj.state.milestones.stolenZones;
  assert.ok(S.restore(JSON.stringify(legacyObj)).camps.length === world.camps.length);

  const summary = {
    shape, seed, frames,
    activeCamps: activeCamps.length, peakCamps,
    tribes: new Set(activeCamps.map(c => c.tribe)).size,
    population: world.units.filter(u => u.alive).length,
    claimedZones: world.milestones.claimedZones ?? 0,
    claimTasksObserved,
    maxZoneCount,
    capitalHouses,
    meatProducers,
    swimTicks, swimSteps,
    offRing, waterBuildings, waterRoads, waterFields, militaryWork,
    normal: normPerf, day: dayPerf
  };
  console.log(JSON.stringify(summary));

  assert.ok(peakCamps >= 6, `${shape} 应自然生长出 >= 6 座城池，实际 ${peakCamps}`);
  assert.ok(maxZoneCount <= 22, `${shape} 单城 Zone 数须受上限 <= 22 约束，实际 ${maxZoneCount}`);
  assert.ok(summary.claimedZones > 0 && claimTasksObserved > 0, `${shape} 须有真实的 claim_land 实体拓边记录`);
  assert.ok(swimTicks > 0 && swimSteps > 0, `${shape} 浅水游泳回归须 > 0`);
  assert.equal(offRing, 0, `${shape} 环形麦田 offRing 须为 0`);
  assert.ok(capitalHouses >= 5, `${shape} 主城民居须 >= 5，实际 ${capitalHouses}`);
  assert.ok(meatProducers > 0, `${shape} 鲜肉须正常产出`);
  assert.equal(waterBuildings + waterRoads + waterFields + militaryWork, 0, `${shape} 水上建筑/道路/农田及士兵违规须为 0`);
  if (shape === 'continent') {
    assert.ok(normPerf.p95Ms <= 6, `大陆 4,000t Normal tick p95 须 <= 6ms，实际 ${normPerf.p95Ms}ms`);
    assert.ok(dayPerf.p95Ms <= 12, `大陆 4,000t Day tick p95 须 <= 12ms，实际 ${dayPerf.p95Ms}ms`);
  }
}

testBorderStealingControl();
testExpansionOffControl();
testSmallCityFarmerFloor();
testEvolutionScenario('continent', 4000, 7);
testEvolutionScenario('islands', 2500, 7);
console.log('第 4 步专项验收全部通过：实体拓边、战时抢边、多城殖民、双层疆界兼容与性能达标。');
