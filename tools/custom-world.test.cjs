'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
require('../world.js');
const { Shanhe:S, ShanheWorldConflict:battle, ShanheAbilities } = globalThis;
const W = S.settlementSim;
const now = Date.UTC(2026,0,1);

function worldAt(level = 4, seed = 100) {
  const world = S.create(seed);
  world.level = level;
  world.ironRevealed = true;
  world.map.tiles.fill(S.T.grass);
  world.map.resource.fill(0);
  world.map.stock.fill(0);
  return world;
}

function addCamp(world,x,level,y = 40) {
  const camp = W.makeCamp(world,S.index(x,y));
  camp.formed = true;
  Object.assign(camp.store,{ food:850,wood:200,stone:125 });
  world.tribes[camp.tribe].level = level;
  return camp;
}

function resident(world,camp,key,x,y,options = {}) {
  const card = { ...S.cardCatalog().find(card => card.key === `prototype-${key}`), ...options, id:world.nextCard++ };
  world.cards.push(card);
  const unit = S.deploy(world,card.id,S.index(x,y),now);
  assert.ok(unit);
  unit.camp = camp.id;
  unit.joinedDay = 0;
  return unit;
}

test('同卡共用先祖技能，宣战集结后出现真实前摇、远射、横扫、精锐与火炮，交战存档可继续', () => {
  const world = worldAt();
  const left = addCamp(world,37,3), right = addCamp(world,55,3);
  const sources = [1,6,5,7,17,18,19,20,45,46].map((key,i) => resident(world,left,key,37,36+i));
  const archer=[3,8,16,17,9,14];
  const defenders=Array.from({length:12},(_,i)=>resident(world,right,45+i,55,35+i,
    i===0?{base:archer,caps:archer,tactic:'rush'}:{}));
  assert.equal(globalThis.ShanheCombat.combatProfile(defenders[0].card).weapon,'bow');
  left.leader=sources.at(-1).id;
  right.leader=defenders.at(-1).id;
  globalThis.ShanheKingdoms.recruit(world,left);
  globalThis.ShanheKingdoms.recruit(world,right);
  left.buildings.push({ p:S.index(42,39),type:'cannon',hp:560 },{ p:S.index(44,41),type:'frost',hp:455 });
  right.buildings.push({ p:S.index(51,41),type:'palisade',hp:290 });
  for (const unit of sources.slice(0,4)) {
    assert.deepEqual(unit.card.abilities,ShanheAbilities.arenaCard(S.cardCatalog().find(card => card.key === unit.card.key)).abilities);
    const ageBonus=[0,0,8,14,20][unit.card.tier];
    assert.ok(unit.legend && unit.ageLimit>=64+ageBonus && unit.ageLimit<=83+ageBonus);
  }
  assert.equal(S.provokeWar(world,left.id,right.id),null);
  assert.equal(S.diplomacyReport(world)[0].stance,'敌对');
  for(const [unit,x,y] of [[sources[0],44,38],[sources[1],42,41],[defenders[0],48,41],[defenders[1],45,38],[defenders[2],47,42]])
    unit.p=unit.previous=S.index(x,y);
  assert.equal(S.commandAttack(world,sources[0].id,defenders[1].id),null);
  assert.equal(S.commandAttack(world,sources[1].id,defenders[2].id),null);
  assert.equal(S.commandAttack(world,defenders[0].id,sources[1].id),null);
  const types = new Set();
  let restored;
  for (let i=0;i<150;i++) {
    S.advance(world,1,now);
    for (const event of battle.visual(world).effects) types.add(event.type);
    if (!restored && world.warState?.arrows.length && world.recruits.length) {
      restored = S.restore(S.serialize(world),now);
      restored.map.tiles.fill(S.T.grass); restored.map.resource.fill(0);
      assert.deepEqual(restored.warState,world.warState);
    } else if (restored) S.advance(restored,1,now);
  }
  for (const type of ['windup','shot','hit','sweep','summon','cannonFire','explosion','death']) assert.ok(types.has(type),type);
  assert.ok(restored);
  assert.deepEqual(restored.units.map(unit=>[unit.id,unit.p,unit.hp,unit.alive]),world.units.map(unit=>[unit.id,unit.p,unit.hp,unit.alive]));
  assert.ok(world.events.some(event=>event.type==='开战' && event.message.includes('集结')));
  assert.ok(world.events.some(event=>event.type==='占领') || globalThis.ShanheKingdoms.enemies(world,left.tribe,right.tribe));
  assert.ok(world.milestones.deaths > 0);
});

test('成熟部落接壤时可在没有人为干预和共同采集的情况下宣战', () => {
  const world = worldAt(4,320);
  const camps = [addCamp(world,40,3),addCamp(world,58,3)];
  for (const [side,camp] of camps.entries()) for (let i=0;i<14;i++) resident(world,camp,49+i,S.xOf(camp.p),37+i%6);
  for (let i=0;i<55 && !world.events.some(event=>event.type === '开战');i++) {
    for (const camp of camps) camp.store.food=900;
    S.advance(world,S.DAY,now);
  }
  assert.ok(world.events.some(event=>event.type==='谋划' && event.message.includes('宣战')));
  assert.ok(world.events.some(event=>event.type==='开战'));
  assert.ok(!Object.values(world.relations).some(pair=>pair.provokedUntil));
  assert.ok(S.diplomacyReport(world).some(pair=>pair.stance==='敌对'));
});

test('足员聚落主动建造英雄蓝图与军用建筑，缺粮影响派工并在恢复后可用巡逻', () => {
  const world = worldAt();
  const camp = addCamp(world,35,3);
  camp.store.iron=40;
  camp.store.wood=320;
  globalThis.ShanheSandbox.setLaw(world,'reproduction',false);
  for (let i=0;i<12;i++) resident(world,camp,i === 0 ? 5 : i === 1 ? 7 : 45+i,34+i%5,39+(i%3));
  camp.buildings.push({ p:S.index(32,40),type:'house' },{ p:S.index(34,38),type:'house' },
    { p:S.index(35,38),type:'house' },{ p:S.index(36,40),type:'field',crop:10 },
    { p:S.index(34,42),type:'field',crop:10 },{ p:S.index(35,42),type:'field',crop:10 },
    { p:S.index(37,40),type:'quarry' },{ p:S.index(36,42),type:'workshop' },
    { p:S.index(37,42),type:'forge' },{ p:S.index(33,43),type:'granary' },
    { p:S.index(34,37),type:'hall',tier:2 });
  const initial = camp.store.stone;
  let assisted = false, patrolled = false;
  const defenses=['cannon','frost','barracks','watchtower','palisade'];
  const complete=()=>defenses.every(type=>camp.buildings.some(site=>site.type===type)) &&
    camp.buildings.some(b=>b.type==='hall' && b.tier===3);
  for (let i=0;i<600 && !(complete() && assisted && patrolled);i++) {
    S.advance(world,1,now);
    assisted ||= world.units.some(unit => unit.task?.type === 'assistBuild');
    patrolled ||= world.units.some(unit => unit.task?.type === 'patrol');
  }
  for (const type of defenses) assert.ok(camp.buildings.some(site => site.type === type),type);
  assert.ok(camp.buildings.some(b=>b.type==='hall' && b.tier===3));
  assert.ok(camp.store.stone < initial);
  assert.ok(assisted && patrolled);
  S.advance(world,S.DAY,now);
  assert.ok(S.members(world,camp).some(unit => unit.garrisonHp > 0));
  camp.store.food = 0;
  const shortage = S.workNeeds(world,camp);
  assert.ok(shortage.food > 0);
  assert.ok(shortage.target.wood >= 18 && shortage.target.stone >= 14);
});

test('部落升阶发奖只发生一次，保存后保留王国奖励和无门槛卡池', () => {
  const world = worldAt(1);
  const camp = addCamp(world,30,1);
  for (let i=0;i<6;i++) resident(world,camp,45+i,30,40);
  camp.buildings.push({ p:S.index(29,40),type:'house',tier:2 },{ p:S.index(28,40),type:'house',tier:1 },
    { p:S.index(30,41),type:'field',crop:3 },{ p:S.index(30,42),type:'field',crop:3 });
  camp.harvests = 2;
  const tickets = world.tickets;
  S.advance(world,S.DAY,now);
  assert.equal(S.tribeOf(world,camp).level,2);
  assert.equal(world.tickets,tickets + 9);
  const loaded = S.restore(S.serialize(world),now);
  S.advance(loaded,2*S.DAY,now);
  assert.equal(loaded.events.filter(event=>event.type==='里程碑奖励' && event.message.includes('升到部落 2 级')).length,1);
  assert.equal(loaded.events.filter(event=>event.type==='里程碑奖励' && event.message.includes('建国')).length,1);
  assert.ok(loaded.tickets>=tickets + 9);
  assert.equal(S.cardOdds(loaded).ssr,210);
  assert.equal(S.cardOdds(loaded).ur,40);
  const birthOdds = S.birthRarity(loaded,4,4);
  assert.ok(birthOdds[3] > 0 && birthOdds[3] <= 30 && birthOdds[4] === 0);
  const rare = S.draw(loaded,4500,4500).filter(card=>card.tier >= 3);
  assert.ok(rare.some(card=>card.tier===4) && rare.some(card=>card.tier===3));
  assert.ok(rare.every(card=>card.abilities.length));
});

test('自然繁殖保留代际和来源，三类血脉各自生效，后代无需复制先祖卡', () => {
  const world = worldAt(4,20261208);
  const camp = addCamp(world,31,3);
  for (let i=0;i<5;i++) camp.buildings.push({ p:S.index(28+i,41),type:'house' });
  const pairs = [resident(world,camp,1,31,40,{ sex:'女' }),resident(world,camp,5,31,40,{ sex:'女' }),
    resident(world,camp,6,31,40,{ sex:'女' })];
  for (let i=0;i<3;i++) resident(world,camp,45+i,31,40,{ sex:'男' });
  for (let day=0;day<38;day++) {
    camp.store.food=800;
    S.advance(world,S.DAY,now);
  }
  const offspring = world.units.filter(unit => unit.parents);
  assert.ok(offspring.length >= 4);
  assert.ok(offspring.every(unit=>unit.card.tier<3 && !unit.legend));
  const inherited = new Map();
  for (const ancestor of pairs) {
    for (let i=1;i<=300;i++) {
      const model = { id:2000 + i, hp:100,maxHp:100 };
      W.inheritLineage(world,camp,model,[ancestor]);
      if (model.lineage?.relation !== '直系') continue;
      assert.equal(model.lineage.founder,ancestor.id);
      inherited.set(model.lineage.trait,model);
      break;
    }
  }
  assert.deepEqual(new Set(inherited.keys()),new Set(Object.keys(S.BLOODLINES)));
  assert.equal(inherited.get('command').maxHp,108);
  const trial = { ...pairs[1], lineage:{ trait:'craft' } };
  assert.ok(Math.abs(W.buildEffort(world,trial) / W.buildEffort(world,pairs[1]) - 1.15) < 1e-8);
  for (const unit of offspring.filter(unit=>unit.lineage)) assert.ok(S.personAt(world,unit.lineage.founder));
});

test('世界等级缩短流寇周期并加强头目，队伍规模随目标城人口调整', () => {
  const squads = [4,10].map(level => {
    const world = worldAt(level);
    const camp = addCamp(world,45,3);
    for (let i=0;i<8;i++) resident(world,camp,45+i,45,39);
    world.nextRaidDay = 1;
    S.advance(world,S.DAY,now);
    const [raid] = world.raids;
    assert.ok(raid && S.isWalkable(world.map,raid.p) && S.distance(camp.p,raid.p)>8);
    assert.ok(world.events.some(event=>event.type==='威胁' && event.at===raid.p));
    S.advance(world,3*S.DAY,now);
    assert.ok(battle.visual(world).units.some(unit=>unit.role==='raider'));
    assert.equal(S.restore(S.serialize(world),now).raids[0].id,raid.id);
    return {count:raid.people.length,wait:world.nextRaidDay-1,strength:raid.people[0].card.base[0]};
  });
  assert.deepEqual(squads.map(raid=>raid.count),[2,2]);
  assert.ok(squads[1].wait<squads[0].wait);
  assert.ok(squads[1].strength>squads[0].strength);
});
