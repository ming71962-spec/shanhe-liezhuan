'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
require('../world.js');
require('../card-provider.js');
require('../pve.js');
const { Shanhe: S, ShanhePve: P, ShanheCardProvider: provider } = globalThis;

test('演武每轮两名同档人物，双方各 15 人，交战期间阵容固定且不动生涯档', () => {
  const career = S.create();
  const snapshot = S.serialize(career);
  const match = P.create(S.cardCatalog(),() => 0.25);
  assert.equal(P.begin(match),false);
  assert.equal(P.choose(match,'missing'),false);
  for (const tier of [4,3,3,3,3,2,2,2,2,2,2,2,2,2,2]) {
    assert.deepEqual(match.offer.map(card => card.tier),[tier,tier]);
    const [other, chosen] = match.offer;
    assert.ok(P.choose(match,chosen.key));
    assert.equal(match.computer.at(-1).key,other.key);
    assert.equal(P.choose(match,chosen.key),false);
  }
  assert.equal(new Set([...match.player,...match.computer].map(card => card.key)).size,30);
  assert.ok(P.begin(match));
  for (let i = 0; i < 150 && !match.result; i++) assert.ok(P.fightRound(match));
  assert.ok(['player','computer','draw'].includes(match.result));
  assert.deepEqual(match.teams.map(team => team.length),[15,15]);
  assert.equal(P.fightRound(match),false);
  assert.deepEqual(S.serialize(career),snapshot);
});

test('两种模式从同一个目录读取人物，生涯抽卡仍遵循稀有度门槛', () => {
  const catalog = S.cardCatalog();
  assert.throws(() => P.create(catalog.filter(card => card.tier !== 4)),/UR.*2/);
  assert.throws(() => P.create([...catalog,catalog[0]]),/重复/);
  const original = provider.listCards;
  try {
    provider.listCards = () => catalog.map(card => ({ ...card, name: '新名 ' + card.key }));
    const shared = new Map(S.cardCatalog().map(card => [card.key,card]));
    const career = S.create();
    const draws = S.draw(career,30);
    assert.ok(draws.every(card => card.tier < 2 && card.name === shared.get(card.key).name));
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
