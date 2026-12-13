
'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
require('../world.js');
const S=globalThis.Shanhe;

test('开局与发展后的牌池权重一致，普通抽卡不受任何现实时间影响',()=>{
  const world=S.create(42);
  const starting=S.cardOdds(world);
  assert.ok(starting.sr>0&&starting.plus>0&&starting.ssr>0&&starting.ur>0);
  world.level=8;world.tick=80*S.DAY;
  assert.deepEqual(S.cardOdds(world),starting);
  assert.deepEqual(S.cardOdds(S.restore(S.serialize(world))),starting);
  assert.strictEqual('calendar' in world,false);
});

test('历史样卡仍只出现一次，计入 SR 总概率并保留文明效果',()=>{
  const world=S.create(42);
  const hand=S.draw(world,30).filter(card=>card.tier===0);
  for(let i=0;i<8;i++){
    const id=hand.findIndex(card=>card.sex===(i%2?'女':'男'));
    assert.ok(S.deploy(world,hand.splice(id,1)[0].id,S.index(34,35)));
  }
  S.advance(world,60*S.DAY);
  const before=S.cardOdds(world);
  assert.ok(before.plus>0);
  const drawn=S.draw(world,5000,5000);
  const historical=drawn.filter(card=>S.cardRank(card)==='SR+');
  assert.deepEqual(historical.map(card=>card.name).sort(),['李冰','黄道婆'].sort());
  assert.ok(historical.every(card=>S.cardHistory(card)?.source.startsWith('https://')));
  assert.equal(S.cardOdds(world).plus,0);
  assert.equal(S.cardOdds(world).sr,before.sr+before.plus);
  const birthOdds=S.birthRarity(world,4,4);
  assert.ok(birthOdds[3]>0 && birthOdds[3]<=30 && birthOdds[4]===0);
  const camp=world.camps[0],house=camp.buildings.find(item=>item.type==='house'),field=camp.buildings.find(item=>item.type==='field');
  const control=S.restore(S.serialize(world)), controlCamp=control.camps[0], controlField=controlCamp.buildings.find(item=>item.p===field.p);
  const beds=S.houseCapacity(world,camp,house);
  for(const card of historical){
    const figure=S.deploy(world,card.id,camp.p);
    assert.ok(figure.favorite);
    figure.camp=camp.id;figure.joinedDay=S.dayOf(world);
  }
  assert.equal(S.houseCapacity(world,camp,house),beds+1);
  for(const unit of world.units)unit.task={type:'rest',target:unit.p,progress:-100,path:[],cursor:0};
  field.crop=0;S.advance(world,S.DAY);
  controlField.crop=0;
  S.settlementSim.growFields(control,controlCamp,S.members(control,controlCamp));
  assert.equal(field.crop,controlField.crop*1.25);
});
