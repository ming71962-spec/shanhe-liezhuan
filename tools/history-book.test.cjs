'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
require('../historical-cards.js');
require('../world.js');
require('../history-book-data.js');
require('../card-provider.js');
require('../history-book.js');
require('../rewards.js');
require('../arena-abilities.js');
require('../arena-maps.js');
require('../arena-sim.js');
require('../pve.js');
const {Shanhe:S, ShanheCardProvider:C}=globalThis;

test('Excel roster produces unique legal sandbox templates and preserves card identity',()=>{
  const catalog=S.cardCatalog();
  assert.equal(catalog.filter(card=>card.key.startsWith('hist:')).length,2000);
  assert.equal(new Set(catalog.map(card=>card.key)).size,catalog.length);
  assert.ok(catalog.every(S.validCardTemplate));
  const cao=catalog.find(card=>card.name==='曹操');
  assert.equal(cao.rank,'SR+');
  assert.equal(C.record(cao.key).attributes.might,78);
  assert.ok(catalog.some(card=>card.tier===4));
  assert.ok(catalog.filter(card=>card.tier===2).length>=20);
});

test('public roster excludes the workbook’s legacy game write-ups, wishes and talent entries',()=>{
  const records=C.records();
  assert.equal(records.length,2000);
  assert.equal(records.filter(card=>card.appearanceEstimated).length,1797);
  assert.equal(records.filter(card=>card.controversy).length,37);
  assert.equal(records.filter(card=>card.biography!==null).length,0);
  assert.equal(records.filter(card=>card.wish!==null).length,0);
  assert.equal(records.filter(card=>card.talents.length).length,0);
  assert.equal(records.filter(card=>card.sourceLead!==null).length,0);
});

test('scoped draws use host tickets and persist valid residents in an old-format save',()=>{
  const legacy=S.create(1234);
  legacy.tickets=1;
  const world=S.restore(S.serialize(legacy));
  const [card]=S.draw(world,1,0,template=>template.key.startsWith('hist:'));
  assert.equal(world.tickets,0);
  assert.equal(world.cards.length,1);
  assert.deepEqual(S.draw(world,1),[]);
  assert.equal(S.deploy(world,card.id,-1),null);
  assert.equal(world.cards.length,1);
  const pos=world.map.tiles.findIndex((_,p)=>S.isWalkable(world.map,p));
  const unit=S.deploy(world,card.id,pos);
  const restored=S.restore(S.serialize(world));
  assert.equal(restored.units.find(person=>person.id===unit.id).card.key,card.key);
  assert.ok(unit.attrs.every(Number.isFinite));
});

test('book reveal restores an already saved hand without charging again and rolls back failed writes',()=>{
  const book=globalThis.ShanheHistoryBook;
  const world=S.create(37);
  const original=S.serialize(world);
  const values=new Map();
  const storage={setItem:(key,value)=>values.set(key,value),getItem:key=>values.get(key)??null};
  assert.throws(()=>book.settle(world,1,null,storage,()=>false),/存档/);
  assert.equal(S.serialize(world),original);
  assert.equal(book.recovered(world,storage),null);
  let saved;
  const cards=book.settle(world,5,null,storage,()=>{saved=S.serialize(world);return true;},3);
  const restored=S.restore(saved);
  assert.deepEqual(book.recovered(restored,storage).cards.map(card=>card.id),cards.map(card=>card.id));
  assert.equal(book.recovered(restored,storage).volume,3);
  assert.equal(restored.tickets,45);
  assert.equal(restored.cards.length,5);
  restored.tickets=0;
  assert.deepEqual(book.settle(restored,1,null,storage,()=>{throw Error('unexpected save');}),[]);
});

test('upstream daily and timed rewards retain their original rule',()=>{
  const rewards=globalThis.ShanheRewards;
  const p=rewards.create(), now=Date.UTC(2026,11,11);
  assert.equal(rewards.claim(p,now),10);
  assert.equal(rewards.claim(p,now),0);
  p.onlineMs=rewards.STEP-100;
  p.owner='tab';
  assert.equal(rewards.activity(p,'tab',now,100).awarded,5);
});

test('the real Excel catalog drafts and starts an arena without mutating the career save',()=>{
  const P=globalThis.ShanhePve;
  const world=S.create(275);
  const saved=S.serialize(world);
  let seed=68;
  const match=P.create(S.cardCatalog(),()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32));
  while(match.offer.length) assert.ok(P.choose(match,match.offer[0].key));
  const drafted=[...match.player,...match.computer];
  assert.ok(drafted.some(card=>card.key.startsWith('hist:') && card.tier===4));
  assert.ok(drafted.every(card=>card.base.every(Number.isFinite)));
  assert.ok(P.begin(match));
  for(let i=0;i<40;i++) match.battle.step();
  assert.ok(match.battle.units.every(unit=>Number.isFinite(unit.hp)));
  assert.equal(S.serialize(world),saved);
});
