'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
require('../world.js');
const {Shanhe:S,ShanheSandbox:B,ShanheKingdoms:K,ShanheWorldConflict:C,ShanheCombat:combat}=globalThis;
const W=S.settlementSim, p=S.index;
const bow=[4,5,12,12,8,3], spear=[5,5,5,3,3,12];
const fastSword=[12,4,12,6,3,4], heavyHammer=[7,12,2,3,4,3];

function flat(seed=409) {
  const world=S.create(seed,'continent');
  world.map.tiles.fill(S.T.grass);
  for(const layer of ['resource','stock','capacity','road','treeStage'])world.map[layer].fill(0);
  world.map.fire=new Uint8Array(S.WIDTH*S.HEIGHT);
  world.map.burnt=new Uint8Array(S.WIDTH*S.HEIGHT);
  world.map.deposits=[];
  world.animals=[];
  for(const law of Object.keys(world.laws))B.setLaw(world,law,false);
  return world;
}

function camp(world,x,y,level=1) {
  const site=W.makeCamp(world,p(x,y));
  site.formed=true;
  world.tribes[site.tribe].level=level;
  site.store.food=500;
  return site;
}

function soldier(world,site,x,y,base) {
  const card=S.cardCatalog().find(card=>card.tier===0);
  const unit=W.makeUnit(world,{...card,id:world.nextCard++,base,skills:[],temper:[]},p(x,y),null,site.id);
  unit.militia=true;
  unit.task={type:'rest',target:unit.p,path:[],cursor:0,progress:-100};
  return unit;
}

function strait(world,x1,x2,tile=S.T.sea) {
  for(let y=0;y<S.HEIGHT;y++)for(let x=x1;x<=x2;x++)world.map.tiles[p(x,y)]=tile;
}

function pulses(world,steps) {
  const events=new Set();
  const shots=new Set();
  for(let i=0;i<steps;i++){
    world.tick++;
    C.tick(world);
    for(const event of C.visual(world).effects){
      events.add(event.type);
      if(event.type==='shot')shots.add(event.unit.key);
    }
  }
  return {events,shots};
}

test('弓手绕到斜向近岸，真实飞矢跨海命中，长枪敌军留在原岸，v13 可续战',()=>{
  const world=flat(),a=camp(world,58,50),b=camp(world,72,53);
  strait(world,61,67);
  // No direct eastward exit from the starting tile. The accessible firing line is southeast.
  for(let x=57;x<=60;x++)world.map.tiles[p(x,51)]=S.T.sea;
  for(let x=59;x<=60;x++)world.map.tiles[p(x,50)]=S.T.sea;
  world.map.tiles[p(63,54)]=S.T.shallow;
  const archer=soldier(world,a,58,50,bow), enemy=soldier(world,b,69,54,spear);
  assert.equal(combat.combatProfile(archer.card).weapon,'bow');
  assert.equal(combat.combatProfile(enemy.card).weapon,'spear');
  assert.match(S.commandAttack(world,enemy.id,archer.id),/没有可步行/);
  assert.equal(S.commandAttack(world,archer.id,enemy.id),null);
  const initial=archer.p, enemyHp=enemy.hp;
  const marched=pulses(world,6);
  assert.notEqual(archer.p,initial);
  assert.equal(marched.events.has('slash'),false);
  const json=S.serialize(world), restored=S.restore(json);
  assert.equal(JSON.parse(json).version,13);
  assert.equal(S.serialize(restored),json);
  const {shots,events}=pulses(restored,45);
  assert.ok(shots.has('p:'+archer.id));
  assert.equal(events.has('slash'),false);
  assert.ok(S.personAt(restored,enemy.id).hp<enemyHp);
  const reached=S.personAt(restored,archer.id).p;
  assert.ok(S.xOf(reached)<=60 && !S.isWater(restored.map.tiles[reached]));
});

test('海上箭矢和箭塔遇山岩受阻，火焰与浅水不遮挡',()=>{
  for(const blocked of [false,true]){
    const world=flat(510),a=camp(world,50,50),b=camp(world,58,50);
    strait(world,51,54,S.T.shallow);
    world.map.fire[p(53,50)]=24;
    if(blocked)strait(world,52,52,S.T.rock);
    const tower={type:'watchtower',p:p(50,50),tier:1};
    a.buildings.push(tower);
    const archer=soldier(world,a,50,50,bow),enemy=soldier(world,b,55,50,spear);
    world.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:0};
    const hp=enemy.hp, {shots,events}=pulses(world,24);
    assert.equal(shots.has(`b:${a.id}:${tower.p}:watchtower`),!blocked);
    assert.equal(shots.has('p:'+archer.id),!blocked);
    assert.equal(enemy.hp<hp,!blocked);
    assert.equal(events.has('slash'),false);
  }
});

test('远程单位接敌后实际射伤敌船',()=>{
  const world=flat(614),a=camp(world,50,50),b=camp(world,70,50);
  strait(world,53,67);
  const tower={type:'watchtower',p:p(52,50),tier:1};
  a.buildings.push(tower);
  const archer=soldier(world,a,50,50,bow);
  const boat=K.normalizeBoat({id:world.nextBoat++,kind:'transport',p:p(56,50),
    previous:p(56,50),camp:b.id,stage:'idle',passengers:[],path:[]},b);
  world.boats.push(boat);
  world.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:0};
  const hp=boat.hp, {shots}=pulses(world,14);
  assert.ok(shots.has('p:'+archer.id));
  assert.ok(shots.has(`b:${a.id}:${tower.p}:watchtower`));
  assert.ok(boat.hp<hp);
});

test('弓手和哨塔能隔海或渡口锁定无驻军的建筑',()=>{
  for(const water of [S.T.sea,S.T.ford]){
    const world=flat(615),a=camp(world,50,50),b=camp(world,62,50);
    strait(world,51,54,water);
    const homeTower={type:'watchtower',p:p(50,50),tier:1};
    const enemyTower={type:'watchtower',p:p(55,50),tier:1};
    a.buildings.push(homeTower);
    b.buildings.push(enemyTower);
    const archer=soldier(world,a,50,50,bow);
    world.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:0};
    const {shots}=pulses(world,24);
    assert.ok(shots.has('p:'+archer.id));
    assert.ok(shots.has(`b:${a.id}:${homeTower.p}:watchtower`));
    assert.ok(enemyTower.hp<S.structures.watchtower.hp);
  }
});

test('宽渡口已有陆路时，弓手优先走到本岸射击位',()=>{
  const world=flat(620),a=camp(world,50,50),b=camp(world,70,50);
  strait(world,53,58,S.T.ford);
  const target={type:'watchtower',p:p(61,50),tier:1};
  b.buildings.push(target);
  const archer=soldier(world,a,50,50,bow);
  world.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:0};
  let shot=false;
  for(let step=0;step<36;step++){
    const {shots}=pulses(world,1);
    shot ||= shots.has('p:'+archer.id);
    assert.ok(S.xOf(archer.p)<=52);
    if(shot && target.hp<S.structures.watchtower.hp)break;
  }
  assert.ok(shot && target.hp<S.structures.watchtower.hp);
});

test('黄金之树选中心无主可达陆地，圣坛拦截建筑、农田和播林，另存 v13',()=>{
  const world=flat(716), a=camp(world,57,56,5), b=camp(world,105,56,5);
  soldier(world,a,57,56,bow);
  soldier(world,b,105,56,spear);
  B.setLaw(world,'diplomacy',true);
  B.setLaw(world,'vegetationGrowth',true);
  B.updateZones(world,true);
  const center=p(S.WIDTH/2,S.HEIGHT/2);
  for(let y=52;y<=60;y++)for(let x=75;x<=85;x++){
    const at=p(x,y);
    world.map.tiles[at]=S.T.forest;
    if((x+y)%3===0)W.plantForestWood(world.map,at,21);
  }
  world.tick=(S.YEAR*2+1)*S.DAY-1;
  world.level=5;
  const old=S.serialize(world);
  const game=S.restore(old);
  S.advance(game);
  const tree=game.tree;
  assert.ok(tree?.open);
  assert.ok(S.distance(tree.p,center)<=8);
  assert.equal(Boolean(game.zoneCamps[B.zoneAt(tree.p)]),false);
  assert.ok(tree.zone.filter(at=>!S.isWater(game.map.tiles[at])).length>=25);
  assert.ok(tree.zone.every(at=>S.distance(at,tree.p)<=6));
  assert.ok(tree.zone.includes(p(S.xOf(tree.p)+4,S.yOf(tree.p)+4)));
  const altar=S.treeAltarTiles(game);
  assert.equal(altar.length,13);
  assert.ok(altar.every(at=>game.map.tiles[at]!==S.T.forest && game.map.resource[at]===0));
  B.terrain(game,'forest',altar);
  assert.ok(altar.every(at=>game.map.tiles[at]!==S.T.forest));
  for(let day=0;day<20;day++){
    game.tick+=S.DAY;
    B.natureDay(game);
  }
  assert.ok(altar.every(at=>game.map.tiles[at]!==S.T.forest && game.map.resource[at]===0));
  const nearby=S.reportCamp(game,a.id);
  nearby.p=p(S.xOf(tree.p)-4,S.yOf(tree.p));
  for(const type of ['house','field']){
    const at=W.buildingPlot(game,nearby,type);
    assert.ok(at>=0 && !S.treeAltarContains(game,at));
  }
  const saved=S.serialize(game);
  assert.equal(JSON.parse(saved).version,13);
  assert.equal(S.serialize(S.restore(saved)),saved);
});

function opposingArmies(left,right) {
  const world=flat(721),a=camp(world,23,52),b=camp(world,105,52);
  const first=soldier(world,a,left,52,spear),second=soldier(world,b,right,52,spear);
  for(const [site,enemy,unit,y] of [[a,b,first,76],[b,a,second,29]]){
    site.army={stage:'march',tactic:'flank',captain:unit.id,soldiers:[unit.id],max:1,
      target:enemy.id,flankPoint:p(S.xOf(unit.p),y)};
  }
  B.setLaw(world,'armies',true);
  world.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],warSince:0};
  return {world,a,b,first,second};
}

test('迂回军团越过目标点警戒范围迎战近敌，脱离后恢复迂回路点',()=>{
  const {world,a,first,second}=opposingArmies(60,66);
  const waypoint=a.army.flankPoint;
  pulses(world,1);
  const actors=C.visual(world).units;
  const captain=actors.find(unit=>unit.person===first);
  assert.ok(captain.move.hold && captain.move.leash===3);
  assert.equal(captain.contact?.person,second);
  assert.equal(pulses(world,30).events.has('slash'),true);
  second.p=second.previous=p(101,52);
  const prevY=S.yOf(first.p);
  pulses(world,24);
  assert.equal(a.army.flankPoint,waypoint);
  assert.ok(S.yOf(first.p)>prevY+2);
});

test('相距 13 格的野外军团绕过 19 步山岩，超过 22 步的阻隔不触发绕袭',()=>{
  for(const blocked of [false,true]){
    const {world,first,second}=opposingArmies(60,73);
    const radius=blocked?7:2;
    for(let y=52-radius;y<=52+radius;y++)world.map.tiles[p(66,y)]=S.T.rock;
    assert.equal(W.routes(world.map,first.p,22,second.p,W.safeWalk).steps[second.p],blocked?-1:19);
    pulses(world,1);
    const captain=C.visual(world).units.find(unit=>unit.person===first);
    assert.equal(captain.contact?.person?.id,blocked?undefined:second.id);
    if(!blocked){
      assert.ok(pulses(world,80).events.has('slash'));
      assert.ok(first.hp<first.maxHp || second.hp<second.maxHp);
      assert.ok([first,second].every(unit=>world.map.tiles[unit.p]!==S.T.rock));
    }
  }
});

test('高敏剑士追上负伤撤退的重锤手，v13 前摇读档后继续命中',()=>{
  let {world,first,second}=opposingArmies(60,66);
  const hunter=first.id, runner=second.id;
  first.attrs=fastSword.slice();
  second.attrs=heavyHammer.slice();
  second.maxHp=400;second.hp=132;
  assert.equal(combat.combatProfile({...first.card,base:first.attrs}).weapon,'sword');
  assert.equal(combat.combatProfile({...second.card,base:second.attrs}).weapon,'hammer');
  let winding=false;
  for(let i=0;i<60 && !winding;i++){
    pulses(world,1);
    winding=world.warState.actors['p:'+hunter]?.windupTargetKey==='p:'+runner;
  }
  assert.ok(winding,'追兵应追上正在撤退的目标并起手');
  assert.ok(world.warState.actors['p:'+runner]?.retreat);
  const saved=S.serialize(world);
  world=S.restore(saved);
  assert.equal(JSON.parse(saved).version,13);
  assert.equal(S.serialize(world),saved);
  let hits=0;
  const seen=new Set();
  for(let i=0;i<75 && hits<3;i++){
    pulses(world,1);
    for(const event of C.visual(world).effects){
      if(event.type!=='hit' || event.unit?.person?.id!==runner || event.source?.person?.id!==hunter || seen.has(event.time))continue;
      seen.add(event.time);hits++;
    }
  }
  assert.ok(hits>=2,'追兵应连续命中，实际 '+hits+' 次');
});

test('近战只在正常射程起手，已起手可在 1.4 倍内结算且不能穿墙',()=>{
  for(const [gap,wall,hit] of [[1.8,false,true],[2.04,false,false],[1.8,true,false]]){
    const battle=new combat.RealtimeBattleSim([[],[]],{random:()=>.99});
    const card=base=>({base,tier:0,skills:[],temper:[]});
    const sword=battle.addUnit(card(fastSword),0,20,20);
    const target=battle.addUnit(card(heavyHammer),1,21.7,20);
    battle.updateResult();
    sword.windupDuration=.13;
    target.attackCooldown=20;
    battle.movement=()=>({goal:null});
    assert.equal(battle.step().some(event=>event.type==='windup'),false);
    target.x=21.2;
    assert.ok(battle.step().some(event=>event.type==='windup'));
    target.x=sword.x+gap;
    battle.canMeleeHit=()=>!wall;
    const initial=target.hp;
    for(let i=0;i<12;i++)battle.step();
    assert.equal(target.hp<initial,hit);
    assert.equal(sword.windupAt,null);
  }
});

test('居民移速区分敏捷、伤势、年迈和路面，单 tick 最多记录三步',()=>{
  function trip({agility=7,age=18,wounded=false,cargo=0,road=0}={}){
    const world=flat(),site=camp(world,30,40);
    world.map.road.fill(road);
    const unit=soldier(world,site,30,40,spear);
    unit.militia=false;
    unit.attrs[2]=agility;
    unit.startAge=age;
    unit.cargo=cargo;
    if(wounded)unit.hp=unit.maxHp*.39;
    assert.ok(W.order(world,unit,'wander',p(64,40)));
    let maxSteps=0;
    while(unit.p!==p(64,40) && world.tick<120){
      unit.priorTile=unit.previous;unit.previous=unit.p;
      world.tick++;W.taskTick(world,unit);
      const trail=W.residentTrail(world,unit);
      assert.ok(trail.tiles.length<=4);
      maxSteps=Math.max(maxSteps,trail.tiles.length-1);
    }
    assert.equal(unit.p,p(64,40));
    return {ticks:world.tick,maxSteps};
  }
  assert.ok(trip({agility:12}).ticks < trip({agility:2}).ticks*.72);
  assert.ok(trip({age:60,wounded:true,cargo:1}).ticks > trip().ticks*1.25);
  assert.equal(trip({agility:18,road:2}).maxSteps,3);

  const world=flat(),site=camp(world,30,40),runner=soldier(world,site,52,40,spear);
  assert.ok(W.flee(world,runner,p(50,40)));
  assert.ok(runner.task.path.length>=8 && runner.task.path.length<=10);
  const oldTarget=runner.task.target;
  runner.task.cursor=runner.task.path.length-2;
  runner.p=runner.task.path[runner.task.cursor-1];
  assert.ok(W.flee(world,runner,p(S.xOf(runner.p)-2,S.yOf(runner.p))));
  assert.ok(runner.task.path.length>=8 && runner.task.target!==oldTarget);
});
