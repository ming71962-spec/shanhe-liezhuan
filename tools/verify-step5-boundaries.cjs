'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname,'..','山河列传.html'),'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,16);
globalThis.matchMedia=()=>({matches:false});
scripts.forEach(([,source],i) => {
  const compiled = new vm.Script(source,{filename:'standalone-script-'+(i+1)});
  if (i < scripts.length-1) compiled.runInThisContext();
});

const {Shanhe:S,ShanheSandbox:B,ShanheKingdoms:K}=globalThis;
const W=S.settlementSim;
assert.equal(Object.keys(S.DEFAULT_LAWS).length,16);
const card=S.cardCatalog().find(c=>c.tier===0);
const create=()=>S.create(71283,'continent');
const at=S.index(34,35);

{
  const world=create();
  W.makeCamp(world,at);
  S.advance(world,20);
  assert.equal(world.camps.length,0);
  assert.equal(Object.keys(world.tribes).length,0);
  console.log('empty camp', {campsLeft:world.camps.length,tribesLeft:Object.keys(world.tribes).length});
}
{
  const world=create(), camp=W.makeCamp(world,at);
  const unit=W.makeUnit(world,{...card,id:world.nextCard++},at);
  W.order(world,unit,'join',at,{site:camp.id});
  world.tick=2*S.DAY;
  assert.equal(K.pruneExtinctRealms(world),0);
  assert.equal(S.members(world,camp).length,0);
  W.moveMember(world,unit,camp.id);
  assert.deepEqual(S.members(world,camp),[unit]);
  W.log(world,'出生','普通平民出生。',at,unit.id);
  W.killUnit(world,unit,'逝世','度过一生。');
  assert.equal(S.members(world,camp).length,0);
  assert.equal(world.history.length,0);
  assert.deepEqual(world.events.map(event=>event.type),['逝世','出生']);
  const leader=W.makeUnit(world,{...card,id:world.nextCard++},at,null,camp.id);
  camp.formed=true;
  camp.leader=leader.id;
  W.killUnit(world,leader,'阵亡','在城中阵亡。');
  K.pruneExtinctRealms(world);
  assert.ok(world.history.some(e=>e.type==='阵亡'&&e.unit===leader.id));
  assert.ok(world.history.some(e=>e.type==='毁灭'&&e.kingdom));
}
{
  const world=create(), first=W.makeCamp(world,at);
  W.makeUnit(world,{...card,id:world.nextCard++},at,null,first.id);
  world.nextCamp=first.id+S.realmColors.length;
  const second=W.makeCamp(world,S.index(36,35));
  assert.notEqual(S.realmColorIndex(world,first.id),S.realmColorIndex(world,second.id));
  const saved=S.serialize(world);
  assert.equal(S.serialize(S.restore(saved)),saved);
  const legacy=JSON.parse(saved);
  delete legacy.state.tribes[second.id].colorIndex;
  assert.equal(S.realmColorIndex(S.restore(JSON.stringify(legacy)),second.id),(second.id-1)%16);
  legacy.state.tribes[second.id].colorIndex=16;
  assert.throws(()=>S.restore(JSON.stringify(legacy)),/存档版本或结构/);
}
{
  for(const enabled of [false,true]){
    const world=create();
    world.map.tiles.fill(S.T.grass);
    const a=W.makeCamp(world,S.index(34,35)), b=W.makeCamp(world,S.index(60,35));
    a.formed=b.formed=true;
    const soldier=W.makeUnit(world,{...card,id:world.nextCard++},S.index(41,35),null,a.id);
    soldier.militia=true;
    const home=B.zoneAt(a.p), border=B.zoneAt(soldier.p);
    world.zones[home]=a.tribe;world.zoneCamps[home]=a.id;
    world.zones[border]=b.tribe;world.zoneCamps[border]=b.id;
    K.startWar(world,a.tribe,b.tribe,b.p,true);
    B.setLaw(world,'borderStealing',enabled);
    K.capture(world);
    assert.equal(world.zones[border],b.tribe);
    world.tick++;
    K.capture(world);
    assert.equal(world.zones[border],enabled?a.tribe:b.tribe);
    assert.equal(world.milestones.stolenZones??0,Number(enabled));
  }
}
{
  for(const enabled of [false,true]){
    const world=create();
    world.map.tiles.fill(S.T.grass);
    const capital=W.makeCamp(world,S.index(22,31));
    const city=W.makeCamp(world,S.index(102,31),capital.tribe);
    capital.formed=city.formed=true;
    capital.leader=W.makeUnit(world,{...card,id:world.nextCard++},capital.p,null,capital.id).id;
    for(let i=0;i<8;i++){
      const resident=W.makeUnit(world,{...card,id:world.nextCard++},city.p,null,city.id);
      city.leader??=resident.id;
    }
    world.tick=30*S.DAY;
    B.setLaw(world,'diplomacy',false);
    B.setLaw(world,'rebellion',enabled);
    K.politicsDay(world);
    const scheme=world.plots['city:'+city.id];
    assert.equal(Boolean(scheme),enabled);
    if(scheme){
      world.tick=scheme.end*S.DAY;
      K.politicsDay(world);
    }
    assert.equal(world.history.filter(e=>e.type==='独立').length,Number(enabled));
    assert.equal(world.history.filter(e=>e.type==='开战').length,0);
  }
}
console.log('16 scripts parsed, member invalidation, chronicle, colors, saves and two-tick border stealing passed.');
