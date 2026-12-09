'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dir = path.resolve(__dirname, '..');
require(path.join(dir, 'world.js'));

const S = globalThis.Shanhe;
const B = globalThis.ShanheSandbox;
const K = globalThis.ShanheKingdoms;
const L = globalThis.ShanheLiving;

function deployCommoners(world) {
  const catalog = S.cardCatalog().filter(c => c.tier === 0);
  const landTiles = [];
  for (let p = 0; p < world.map.tiles.length; p++) {
    if (S.isWalkable(world.map, p) && !S.isWater(world.map.tiles[p]) && world.map.resource[p] === S.RESOURCE.food) {
      landTiles.push(p);
    }
  }
  const center = landTiles[Math.floor(landTiles.length / 3)] ?? S.index(34, 35);
  const cx = S.xOf(center), cy = S.yOf(center);
  for (let i = 0; i < 10; i++) {
    const sex = i % 2 ? '女' : '男';
    const tpl = catalog.find(c => c.sex === sex) ?? catalog[0];
    const card = { ...tpl, id: world.nextCard++ };
    world.cards.push(card);
    S.deploy(world, card.id, S.index(cx, cy));
  }
}

function landCountForZone(world, z) {
  const cx = (z % B.COLS) * B.ZONE;
  const cy = Math.floor(z / B.COLS) * B.ZONE;
  let land = 0;
  for (let dy = 0; dy < B.ZONE; dy++) {
    for (let dx = 0; dx < B.ZONE; dx++) {
      const p = S.index(cx + dx, cy + dy);
      if (!S.isWater(world.map.tiles[p])) land++;
    }
  }
  return land;
}

function testGodWipeout() {
  const world = S.create(71283, 'continent');
  assert.equal(L.quickStart(world)?.length, 2);
  S.advance(world, 600);
  const formed = world.camps.filter(c => c.formed);
  assert.ok(formed.length >= 1, 'Expected at least 1 formed camp');
  // Pick a 1-city kingdom (or isolate the first city as a 1-city kingdom).
  let targetCamp = formed.find(c => formed.filter(o => o.tribe === c.tribe).length === 1);
  if (!targetCamp) {
    targetCamp = formed[0];
    // Move other cities of this tribe out for clean 1-city kingdom test.
    for (const other of world.camps) {
      if (other.id !== targetCamp.id && other.tribe === targetCamp.tribe) {
        other.tribe = other.id;
        world.tribes[other.tribe] = { seat: other.id, level: 1, name: other.name, maxCities: 2 };
      }
    }
    B.updateZones(world);
  }
  const tribeId = targetCamp.tribe;
  const campId = targetCamp.id;
  // Give it a docked boat to verify boat cleanup too.
  world.boats.push({ id: world.nextBoat++, camp: campId, p: 0, previous: 0, people: [], stage: 'idle', path: [], mode: null });
  // Wipe out every living member of this city.
  for (const u of S.members(world, targetCamp)) {
    S.settlementSim.killUnit(world, u, '天谴', '在天谴中殒命。');
  }
  assert.equal(S.members(world, targetCamp).length, 0);
  S.advance(world, 20);

  assert.equal(world.camps.some(c => c.id === campId), false, 'Extinct city should be removed from world.camps');
  assert.equal(Boolean(world.tribes[tribeId]), false, 'Extinct kingdom should be removed from world.tribes');
  const residualZones = world.zones.filter(z => z === tribeId).length;
  assert.equal(residualZones, 0, 'Residual zones for extinct kingdom must be 0');
  assert.equal(world.boats.some(b => b.camp === campId), false, 'Boats belonging to extinct city must be removed');
  assert.equal(K.overview(world).some(r => r.id === tribeId || r.population <= 0), false, 'No 0-pop kingdom in overview');
  console.log('[PASS] 1. God wipeout test:', { campId, tribeId, residualZones });
}

function testIslands6000() {
  const world = S.create(71283, 'islands');
  assert.equal(L.quickStart(world)?.length, 2);
  S.advance(world, 6000);
  const formed = world.camps.filter(c => c.formed);
  const zeroPopCamps = formed.filter(c => S.members(world, c).length === 0).length;
  const zeroPopTribes = Object.keys(world.tribes).filter(id => {
    const tid = Number(id);
    const pop = world.camps.filter(c => c.tribe === tid).reduce((s, c) => s + S.members(world, c).length, 0);
    return pop === 0;
  }).length;
  const zeroZoneCamps = formed.filter(c => !world.zoneCamps.some(cid => cid === c.id)).length;
  const digitNames = world.camps.filter(c => /\d/.test(c.name)).map(c => c.name);
  const campCenters = new Set(formed.map(c => B.zoneAt(c.p)));
  let waterHeavyNonCore = 0;
  let waterHeavyAll = 0;
  for (let z = 0; z < world.zones.length; z++) {
    if (!world.zones[z]) continue;
    if (landCountForZone(world, z) < 18) {
      waterHeavyAll++;
      if (!campCenters.has(z)) waterHeavyNonCore++;
    }
  }
  const pops = formed.map(c => S.members(world, c).length);
  const tinyCamps = pops.filter(p => p <= 2).length;
  const totalPop = world.units.filter(u => u.alive).length;

  console.log('[INFO] 2. Islands 6000t (seed=71283):', {
    camps: formed.length,
    tribes: Object.keys(world.tribes).length,
    totalPop,
    pops,
    tinyCamps,
    zeroPopCamps,
    zeroPopTribes,
    zeroZoneCamps,
    digitNames,
    waterHeavyNonCore,
    waterHeavyAll
  });

  assert.equal(zeroPopCamps, 0, 'zeroPopCamps must be 0');
  assert.equal(zeroPopTribes, 0, 'zeroPopTribes must be 0');
  assert.equal(zeroZoneCamps, 0, 'zeroZoneCamps must be 0');
  assert.equal(digitNames.length, 0, 'No city names should contain digits: ' + digitNames.join(','));
  assert.equal(waterHeavyNonCore, 0, 'Non-core water-heavy zones (<18 land) must be 0');
  assert.ok(tinyCamps <= Math.max(1, Math.floor(formed.length * 0.25)), `Too many tiny (<=2 pop) camps: ${tinyCamps}/${formed.length}`);

  // Also verify sandbox-view.js guards empty boat banners with count > 0.
  const viewSrc = fs.readFileSync(path.join(dir, 'sandbox-view.js'), 'utf8');
  assert.ok(viewSrc.includes("if(count>0) banners.push({x,y,dx:0,dy:-14,text:String(count),color,kind:'boat'})"),
    'Empty boat 0-banner guard must exist in sandbox-view.js');
  console.log('[PASS] 2. Islands 6000t lifecycle & quality checks');
}

function testNaturalContinent3000() {
  const world = S.create(71283, 'continent');
  deployCommoners(world);
  let hungryTicks = 0;
  let totalUnitTicks = 0;
  for (let t = 0; t < 3000; t++) {
    S.advance(world, 1);
    if (t >= 2500) {
      for (const u of world.units) {
        if (!u.alive) continue;
        totalUnitTicks++;
        if (u.hungry >= 1) hungryTicks++;
      }
    }
  }
  const hungerRate = totalUnitTicks > 0 ? (hungryTicks / totalUnitTicks) * 100 : 0;
  const alive = world.units.filter(u => u.alive).length;
  const formed = world.camps.filter(c => c.formed).length;
  console.log('[INFO] 3. Natural continent 3000t (seed=71283):', {
    formed,
    alive,
    hungerRate: Number(hungerRate.toFixed(2)) + '%'
  });
  assert.ok(hungerRate < 5, `Hunger rate too high: ${hungerRate.toFixed(2)}%`);
  assert.ok(alive >= 25, `Population too low: ${alive}`);
  console.log('[PASS] 3. Natural continent 3000t hunger & growth');
}

function testContinent8000AndTerritoryCache() {
  const world = S.create(71283, 'continent');
  assert.equal(L.quickStart(world)?.length, 2);
  S.advance(world, 8000);
  const alive = world.units.filter(u => u.alive).length;
  const deadInUnits = world.units.filter(u => !u.alive).length;
  const totalDeaths = world.milestones.deaths;
  const saveBytes = Buffer.byteLength(S.serialize(world), 'utf8');
  const digitNames = world.camps.filter(c => /\d/.test(c.name)).map(c => c.name);

  console.log('[INFO] 4. Continent 8000t (seed=71283):', {
    camps: world.camps.filter(c => c.formed).length,
    tribes: Object.keys(world.tribes).length,
    alive,
    deadInUnits,
    totalDeaths,
    saveKB: Number((saveBytes / 1024).toFixed(1)),
    digitNames
  });

  assert.equal(digitNames.length, 0, 'No city names should contain digits');
  if (totalDeaths >= 20) {
    assert.ok(deadInUnits < totalDeaths * 0.5, `Dead units not effectively pruned: ${deadInUnits} / ${totalDeaths}`);
  }

  // Verify territory() does NOT redraw offscreen canvas when zoneRevision/map/camps/layer/diplo are unchanged across days.
  const viewSrc = fs.readFileSync(path.join(dir, 'sandbox-view.js'), 'utf8');
  assert.equal(viewSrc.includes('popSig'), false, 'popSig must be removed from territory() borderRevision');

  let canvasCreates = 0;
  const noop = () => {};
  const fakeCtx = new Proxy({}, {
    get: (_t, prop) => prop === 'measureText' ? () => ({ width: 40 }) : noop
  });
  globalThis.document = {
    createElement: () => {
      canvasCreates++;
      return { width: 0, height: 0, getContext: () => fakeCtx };
    }
  };
  globalThis.matchMedia = () => ({ matches: true });
  globalThis.devicePixelRatio = 1;
  globalThis.window = {
    devicePixelRatio: 1,
    matchMedia: globalThis.matchMedia,
    addEventListener: noop
  };
  require(path.join(dir, 'sandbox-view.js'));
  const canvas = {
    width: 800, height: 600,
    getBoundingClientRect: () => ({ width: 800, height: 600, left: 0, top: 0 }),
    getContext: () => fakeCtx
  };
  const view = globalThis.ShanheView.create(canvas);
  view.setWorld(world);
  const renderOpts = { showBounds: true, mapLayer: 'kingdom', speed: 1, accumulator: 0, now: 100 };
  view.render(renderOpts);
  const afterFirst = canvasCreates;
  // Advance tick by 3 full days without changing zoneRevision/camps/map.revision/diplomacy.
  const savedTick = world.tick;
  world.tick = savedTick + S.DAY;
  view.render({ ...renderOpts, now: 200 });
  world.tick = savedTick + S.DAY * 3;
  view.render({ ...renderOpts, now: 300 });
  const afterStaticDays = canvasCreates;
  assert.equal(afterStaticDays, afterFirst, `territory() redrew offscreen canvas across unchanged days: ${afterFirst} -> ${afterStaticDays}`);

  // Now bump zoneRevision and confirm it DOES redraw once.
  world.zoneRevision = (world.zoneRevision ?? 0) + 1;
  view.render({ ...renderOpts, now: 400 });
  assert.equal(canvasCreates, afterStaticDays + 1, 'territory() should redraw when zoneRevision changes');
  console.log('[PASS] 4. Continent 8000t dead-unit pruning & territory() cache stability');
}

testGodWipeout();
testIslands6000();
testNaturalContinent3000();
testContinent8000AndTerritoryCache();
console.log('ALL STEP 4.5 CHECKS PASSED');
