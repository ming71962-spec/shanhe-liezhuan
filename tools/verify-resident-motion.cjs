'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const standalone = path.join(__dirname,'..','山河列传.html');
const html = fs.readFileSync(standalone,'utf8').replace(/\r\n/g,'\n');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
globalThis.matchMedia=()=>({matches:false});
assert.equal(scripts.length,16);
scripts.forEach(([,code],index)=>{
  const script = new vm.Script(code,{filename:'inline-'+(index+1)});
  if (index<scripts.length-1) script.runInThisContext();
});
const shell = text=>text.replace(/<script>[\s\S]*?<\/script>\n/g,'');
const markup=shell(html);
const ids=[...markup.matchAll(/\sid="([^"]+)"/g)].map(match=>match[1]);
assert.equal(ids.length,38);
assert.equal(new Set(ids).size,ids.length);
const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replace(/\r\n/g,'\n');
const css=fs.readFileSync(path.join(__dirname,'..','style.css'),'utf8').replace(/\r\n/g,'\n');
assert.equal(markup,index.replace(/  <script src="[^"]+" defer><\/script>\n/g,'')
  .replace('  <link rel="stylesheet" href="style.css">',()=> '  <style>\n'+css+'\n  </style>'));

const {Shanhe:S,ShanheLiving:L,ShanheSandbox:B}=globalThis;
const {T,RESOURCE:R,index:p,settlementSim:W}=S;
const card=S.cardCatalog().find(candidate=>candidate.tier===0);
const seed=71283;

function fixture() {
  const world=S.create(seed,'continent');
  for (const law of Object.keys(world.laws)) B.setLaw(world,law,false);
  world.animals=[];
  world.map.tiles.fill(T.rock);
  for (const key of ['road','resource','capacity','stock']) world.map[key].fill(0);
  return world;
}

function resident(world,start,camp=null) {
  return W.makeUnit(world,{...card,id:world.nextCard++},start,null,camp?.id ?? null);
}

function speed(tile,road,agility,{age=18,load=0,wounded=false}={}) {
  const world=fixture();
  const start=p(20,10),target=p(69,10);
  for (let at=start;at<=target;at++) {
    world.map.tiles[at]=tile;
    world.map.road[at]=road;
  }
  const unit=resident(world,start);
  unit.attrs[2]=agility;
  unit.startAge=age;
  unit.cargo=load;
  if(wounded)unit.hp=unit.maxHp*.39;
  assert.ok(W.order(world,unit,'wander',target));
  assert.equal(unit.task.path.length,49);
  let doubles=0,triples=0;
  for (let tick=1;tick<=200;tick++) {
    const before=unit.p;
    world.tick=tick;
    W.taskTick(world,unit);
    const trail=W.residentTrail(world,unit);
    assert.ok(trail && trail.tiles.length-1===unit.p-before);
    assert.ok(unit.p-before>=0 && unit.p-before<=3);
    if (unit.p-before===2) doubles++;
    if (unit.p-before===3) triples++;
    if (unit.p===target) return {ticks:tick,doubles,triples};
  }
  assert.fail('The resident did not finish the 49-tile route');
}

const grass=speed(T.grass,0,6),stone=speed(T.grass,2,6);
const low=speed(T.grass,0,2),high=speed(T.grass,0,12);
const swim=speed(T.shallow,0,6),ford=speed(T.ford,0,6);
assert.ok(stone.ticks<=grass.ticks*.85 && stone.doubles>0);
assert.ok(high.ticks<=low.ticks*.85);
assert.ok(speed(T.grass,2,18).triples>0);
assert.ok(swim.ticks/grass.ticks>=1.8 && ford.ticks/grass.ticks>=1.8);
assert.ok(speed(T.forest,0,6).ticks>grass.ticks);
assert.ok(speed(T.grass,0,6,{age:8}).ticks>grass.ticks);
assert.ok(speed(T.grass,0,6,{age:55}).ticks>grass.ticks);
assert.ok(speed(T.grass,0,6,{wounded:true}).ticks>grass.ticks);
assert.ok(speed(T.grass,0,6,{load:3}).ticks>grass.ticks);
console.log('49 格移速',JSON.stringify({grass,stone,low,high,swim,ford}));

{
  const world=fixture(),map=world.map,start=p(30,30),target=p(31,31);
  const residentUnit=resident(world,start);
  map.tiles[start]=map.tiles[target]=T.grass;
  assert.equal(W.order(world,residentUnit,'wander',target),false,'岩墙双角禁止穿越');
  map.tiles[p(30,31)]=T.grass;
  assert.ok(W.order(world,residentUnit,'wander',target));
  assert.deepEqual(Array.from(residentUnit.task.path),[target]);
  map.fire ??= new Uint8Array(map.tiles.length);
  map.fire[p(30,31)]=2;
  assert.equal(W.order(world,residentUnit,'wander',target),false,'不能经燃烧格穿角');
  map.fire[p(30,31)]=0;
  map.tiles[target]=T.sea;
  assert.equal(W.order(world,residentUnit,'wander',target),false,'深海不能步行');
  const from=p(36,35),to=p(40,35),gap=p(38,35);
  for (let x=36;x<=40;x++) for (const y of [34,35,36]) map.tiles[p(x,y)]=T.grass;
  map.tiles[gap]=T.shallow;
  residentUnit.p=from;
  assert.ok(W.order(world,residentUnit,'wander',to));
  assert.ok(!residentUnit.task.path.includes(gap),'短距离陆路优先');
  map.tiles[p(38,34)]=map.tiles[p(38,36)]=T.rock;
  assert.ok(W.order(world,residentUnit,'wander',to));
  assert.ok(residentUnit.task.path.includes(gap),'陆路中断时游泳过河');
}

{
  const world=S.create(seed,'continent');
  const dry=at=>S.isWalkable(world.map,at) && !S.isWater(world.map.tiles[at]);
  let crossing=null;
  for (let y=32;y<=47 && !crossing;y++) {
    for (let x=51;x<=65 && !crossing;x++) {
      if (world.map.tiles[p(x,y)]!==T.shallow || !dry(p(x-1,y))) continue;
      let end=x;
      while (world.map.tiles[p(end,y)]===T.shallow) end++;
      if (dry(p(end,y))) crossing=[p(x-1,y),p(end,y)];
    }
  }
  assert.ok(crossing,'大陆生成的河道应有浅水两岸');
  const [from,to]=crossing,unit=resident(world,from);
  assert.ok(W.order(world,unit,'wander',to));
  let shallowTicks=0;
  for (let time=0;time<80 && unit.p!==to;time++) {
    world.tick++;
    W.taskTick(world,unit);
    if (world.map.tiles[unit.p]===T.shallow) shallowTicks++;
    assert.notEqual(world.map.tiles[unit.p],T.ford);
  }
  assert.equal(unit.p,to);
  assert.ok(shallowTicks>0);
  console.log('大陆自然河道',JSON.stringify({from:[S.xOf(from),S.yOf(from)],to:[S.xOf(to),S.yOf(to)],shallowTicks}));
}

{
  const world=fixture(),map=world.map;
  for (let y=36;y<=44;y++) for (let x=36;x<=48;x++) map.tiles[p(x,y)]=T.grass;
  const camp=W.makeCamp(world,p(40,40));
  camp.storeAt=p(44,40);
  const unit=resident(world,p(40,40),camp);
  unit.cargo=3;unit.cargoKind=R.wood;
  map.tiles[p(42,40)]=T.rock;
  assert.ok(W.order(world,unit,'haul',camp.storeAt));
  assert.ok(unit.task.path.length>0);
  W.taskTick(world,unit);
  assert.equal(camp.store.wood,0);
  assert.equal(world.thrownItems.length,0);
  while (!camp.store.wood && world.tick<20) { world.tick++;W.taskTick(world,unit); }
  assert.equal(camp.store.wood,3);
  assert.equal(unit.cargo,0);
  assert.ok(unit.task);
  assert.equal(world.thrownItems.length,1);
  assert.notEqual(world.thrownItems[0].from,camp.storeAt);
  assert.equal(world.thrownItems[0].to,camp.storeAt);

  assert.ok(W.order(world,unit,'forgeHaul',camp.storeAt));
  W.taskTick(world,unit);
  assert.equal(camp.store.fittings,1);
  assert.equal(world.thrownItems[1].kind,R.iron);
  unit.moveBudget=.58;
  const json=S.serialize(world);
  assert.equal(S.serialize(S.restore(json)),json);
  const old=JSON.parse(json);
  assert.equal(old.version,13);
  old.version=10;
  for(const layer of ['tiles','resource','capacity','stock','road','fire','burnt','treeStage'])
    old.map[layer]=world.map[layer]?Array.from(world.map[layer]):null;
  old.state.history=JSON.parse(JSON.stringify(world.history));
  assert.equal(Object.keys(old.state.laws).length,16);
  delete old.state.thrownItems;
  for (const person of old.state.units) {
    delete person.moveBudget;delete person.moveVia;delete person.playLeapAt;
  }
  const loaded=S.restore(JSON.stringify(old));
  assert.equal(loaded.units[0].moveBudget,0);
  assert.equal(loaded.units[0].moveVia,null);
  assert.equal(loaded.thrownItems.length,0);
  console.log('单文件及旧存档',JSON.stringify({scripts:scripts.length,domIds:ids.length,version:13,migratedFrom:old.version,laws:16}));
}

let world=S.create(seed,'continent');
assert.equal(L.quickStart(world)?.length,2);
const indoors=new Set();
const stats={steps:0,diagonal:0,earlySteps:0,earlyDiagonal:0,shallowTicks:0,throws:0,eligible:0,none:0,gather:0,hunt:0,homeEnter:0,homeExit:0,combatTicks:0,
  waterBuildingTicks:0,waterRoadTicks:0,waterResourceTicks:0};
let simulationMs=0;
for (let i=1;i<=4500;i++) {
  const started=performance.now();
  S.advance(world);
  simulationMs+=performance.now()-started;
  for(const actor of Object.values(world.warState?.actors ?? {}))
    assert.ok([actor.x,actor.y,actor.vx,actor.vy,actor.driveX,actor.driveY].every(Number.isFinite));
  if (world.units.some(person=>person.alive && person.inCombat)) stats.combatTicks++;
  stats.throws+=world.thrownItems.filter(item=>item.at===world.tick && item.from!==item.to).length;
  for (const camp of world.camps) {
    if (S.isWater(world.map.tiles[camp.p])) stats.waterBuildingTicks++;
    if (camp.project && S.isWater(world.map.tiles[camp.project.p])) stats.waterBuildingTicks++;
    for (const building of camp.buildings) if (S.isWater(world.map.tiles[building.p])) stats.waterBuildingTicks++;
  }
  const {tiles,road,resource}=world.map;
  for (let at=0;at<tiles.length;at++) if ((road[at] || resource[at]) && S.isWater(tiles[at])) {
    if (road[at]) stats.waterRoadTicks++;
    if (resource[at]) stats.waterResourceTicks++;
  }
  for (const unit of world.units) {
    if (!unit.alive) continue;
    assert.ok(Number.isInteger(unit.p) && unit.p>=0 && unit.p<tiles.length);
    assert.ok(Number.isFinite(unit.moveBudget) && !Object.hasOwn(unit,'walkDist'));
    if (unit.militia && unit.task?.type==='gather') stats.gather++;
    if (unit.militia && unit.task?.type==='hunt') stats.hunt++;
    if (unit.insideBuilding!=null) {
      if (!indoors.has(unit.id)) { indoors.add(unit.id);stats.homeEnter++; }
      assert.equal(unit.p,unit.insideBuilding);
      const building=S.reportCamp(world,unit.camp)?.buildings.find(b=>b.p===unit.insideBuilding);
      assert.ok(building);
      if(unit.task?.type==='craft')assert.equal(building.type,'workshop');
      else assert.equal(unit.home,unit.insideBuilding);
      continue;
    }
    if (indoors.delete(unit.id)) stats.homeExit++;
    if (unit.inCombat || unit.marching || unit.quarrel || unit.attackTarget || unit.embarked || unit.expeditionBoat) continue;
    stats.eligible++;
    if (!unit.task) stats.none++;
    if (world.map.tiles[unit.p]===T.shallow && !unit.task?.ferry) stats.shallowTicks++;
    const trail=W.residentTrail(world,unit);
    if (trail) {
      assert.ok(trail.tiles.length<=4);
      for (let step=1;step<trail.tiles.length;step++) {
        const from=trail.tiles[step-1],to=trail.tiles[step];
        const dx=Math.abs(S.xOf(from)-S.xOf(to)),dy=Math.abs(S.yOf(from)-S.yOf(to));
        assert.ok(dx<=1 && dy<=1 && (dx || dy));
        stats.steps++;
        if (dx && dy) stats.diagonal++;
        if(i<=1500){stats.earlySteps++;if(dx && dy)stats.earlyDiagonal++;}
      }
    }
  }
  if(i===2250 || i===4500){
    const save=S.serialize(world);
    assert.equal(JSON.parse(save).version,13);
    world=S.restore(save);
    assert.equal(S.serialize(world),save);
  }
}
assert.equal(world.tick,4500);
const diagonalPercent=stats.diagonal/stats.steps*100,nonePercent=stats.none/stats.eligible*100;
console.log('大陆战',JSON.stringify({seed,...stats,diagonalPercent,nonePercent,ms:Math.round(simulationMs)}));
assert.ok(stats.earlySteps>0 && stats.earlyDiagonal/stats.earlySteps>.15);
assert.ok(diagonalPercent>15);
assert.equal(stats.waterBuildingTicks+stats.waterRoadTicks+stats.waterResourceTicks,0);
assert.ok(stats.throws>0);
assert.ok(nonePercent<3);
assert.equal(stats.gather+stats.hunt,0);
assert.ok(stats.homeEnter>0 && stats.homeExit>0 && stats.combatTicks>0);
assert.ok(simulationMs<25000,'4,500 tick simulation exceeded 25 seconds');
