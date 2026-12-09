'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const html=fs.readFileSync(path.join(__dirname,'..','山河列传.html'),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,16);
globalThis.matchMedia=()=>({matches:false});
scripts.forEach(([,source],part)=>{
  const script=new vm.Script(source,{filename:'inline-'+(part+1)});
  if(part<15)script.runInThisContext();
});
const {Shanhe:S,ShanheLiving:L}=globalThis;
const W=S.settlementSim;
const p=S.index;
const dry=(world,at)=>S.isWalkable(world.map,at)&&!S.isWater(world.map.tiles[at]);
const nutrition=people=>people.reduce((total,{age})=>total+(age<10?.56:age<18?.72:1),0);
const isEngineer=unit=>unit.legend && unit.card.abilities?.some(id=>id==='cannon' || id==='frost');

function testFoodCompatibility(){
  const world=S.create(71283);
  const camp=W.makeCamp(world,p(32,35));
  camp.foods.bread=6;camp.foods.wheat=2;camp.foods.meat=2;camp.foods.fish=2;
  assert.equal(camp.store.food,12);
  const unit=W.makeUnit(world,{...S.cardCatalog()[50],id:world.nextCard++},camp.p,null,camp.id);
  const mood=unit.mood;
  W.feedCamp(world,camp,[unit]);
  assert.equal(camp.foods.bread,5);
  assert.equal(camp.store.food,11);
  assert.ok(unit.mood>mood);
  camp.store.food+=4;
  assert.equal(camp.foods.berries,4);
  const old=JSON.parse(S.serialize(world));
  delete old.state.camps[0].foods;
  delete old.state.camps[0].buildings[0].tier;
  const loaded=S.restore(JSON.stringify(old)).camps[0];
  assert.deepEqual(loaded.foods,{berries:15,wheat:0,bread:0,meat:0,fish:0});
  assert.equal(loaded.store.food,15);
  assert.equal(loaded.buildings[0].tier,1);
}

function testCivicProduction(){
  const world=S.create(71283),camp=W.makeCamp(world,p(32,35));
  for(const law of Object.keys(world.laws))world.laws[law]=false;
  world.animals=[];
  for(const [type,beds] of [['house',[2,3,4,5,6]],['hall',[1,2,2]],['bonfire',[2]],['well',[0]],['barracks',[2]]])
    beds.forEach((expected,index)=>assert.equal(S.houseCapacity(world,camp,{type,tier:index+1}),expected));
  const template=S.cardCatalog().find(c=>c.tier===0);
  const worker=W.makeUnit(world,{...template,id:world.nextCard++},camp.p,null,camp.id);
  worker.task={type:'rest',target:camp.p,path:[],cursor:0,progress:-100};
  camp.buildings.push({type:'windmill',p:p(34,35),tier:1},{type:'mine',p:p(35,36),tier:1});
  camp.foods.wheat=10;
  world.ironRevealed=true;
  world.tick=S.DAY-1;
  S.advance(world);
  assert.ok(camp.foods.bread>0 && camp.foods.wheat>0);
  assert.equal(camp.foods.bread,(10-camp.foods.wheat)*2);
  assert.ok(camp.store.stone>0 && camp.store.iron>0);
}

function connectedFields(fields) {
  const remaining=new Set(fields.map(b=>b.p));
  let largest=0;
  for(const at of remaining) {
    remaining.delete(at);
    const queue=[at];
    for(const p of queue) for(const q of W.neighbors(p)) if(remaining.delete(q))queue.push(q);
    largest=Math.max(largest,queue.length);
  }
  return largest;
}

function summarize(world,camp){
  const people=S.members(world,camp);
  const buildings=camp.buildings;
  const mills=buildings.filter(b=>b.type==='windmill');
  const fields=buildings.filter(b=>b.type==='field' && mills.some(m=>m.p===b.mill));
  const tier=type=>Math.max(0,...buildings.filter(b=>b.type===type).map(b=>b.tier ?? 1));
  return {camp:camp.id,population:people.length,hall:tier('hall'),house:tier('house'),windmills:mills.length,
    millTier:tier('windmill'),ring:fields.length,connected:connectedFields(fields),
    houses:buildings.filter(b=>b.type==='house').map(b=>b.tier ?? 1),
    meatDeliveries:camp.meatHarvests ?? 0,well:tier('well'),mine:tier('mine'),watchtower:tier('watchtower'),
    foods:Object.fromEntries(Object.entries(camp.foods).map(([key,value])=>[key,Number(value.toFixed(2))])),
    rationDays:Number((camp.store.food/Math.max(1,nutrition(people.map(u=>({age:S.ageOf(world,u)}))))).toFixed(2))};
}

function deployCommoners(world){
  const templates=S.cardCatalog().filter(c=>c.tier===0);
  for(const [side,[x,y]] of [[34,35],[78,44]].entries())for(let i=0;i<8;i++){
    const template=templates.find((c,n)=>n>side*10+i*2 && c.sex===(i%2?'女':'男'));
    const card={...template,id:world.nextCard++};
    world.cards.push(card);
    assert.ok(S.deploy(world,card.id,p(x,y)));
  }
}

function timing(samples){
  samples.sort((a,b)=>a-b);
  return {p95Ms:+samples[Math.ceil(samples.length*.95)-1].toFixed(3),maxMs:+samples.at(-1).toFixed(3)};
}

testFoodCompatibility();
testCivicProduction();
for(const [scenario,frames,natural,seed] of [['continent',4000,false,7],['islands',2500,false,71283],['continent',3000,true,71283]]){
  const world=S.create(seed,scenario);
  if(natural)deployCommoners(world);
  else assert.equal(L.quickStart(world)?.length,2);
  const initial=world.units.length;
  const priorHouses=new Map(),upgradedHouses=new Set(),engineers=new Set();
  const largeStreets=new Map(),smallStreets=new Map(),hunts=new WeakSet();
  const normal=[],day=[];
  let huntTasks=0,militaryWork=0,minorHunts=0,offRing=0,peakPopulation=0,peakCamps=0;
  let swimTicks=0,swimSteps=0,hungry=0,observed=0,surplus=0,sampleDays=0;
  let waterBuildings=0,waterRoads=0,waterFields=0,ringRoads=0,towerViolations=0;
  const start=performance.now();
  for(let tick=1;tick<=frames;tick++){
    const before=performance.now();
    S.advance(world);
    (tick%S.DAY?normal:day).push(performance.now()-before);
    for(const unit of world.units) if(unit.alive){
      if(unit.task?.type==='hunt'){
        if(!hunts.has(unit.task)){hunts.add(unit.task);huntTasks++;}
        if(S.ageOf(world,unit)<18)minorHunts++;
      }
      if(unit.militia && ['hunt','gather'].includes(unit.task?.type))militaryWork++;
      if(!unit.militia && !unit.embarked && !unit.expeditionBoat && !unit.task?.ferry && world.map.tiles[unit.p]===S.T.shallow){
        swimTicks++;
        if(unit.p!==unit.previous)swimSteps++;
      }
      if(isEngineer(unit))engineers.add(unit.camp);
      if(tick>frames-500){observed++;if(unit.hungry>=1)hungry++;}
    }
    if(tick%S.DAY===0){
      peakPopulation=Math.max(peakPopulation,world.units.filter(u=>u.alive).length);
      peakCamps=Math.max(peakCamps,world.camps.filter(c=>c.formed && S.members(world,c).length).length);
      for(const camp of world.camps){
        const pop=S.members(world,camp).length;
        const houses=camp.buildings.filter(b=>b.type==='house').map(b=>b.tier ?? 1);
        if(pop>=10 && houses.length>=3)smallStreets.set(camp.id,{pop,houses});
        if(pop>=20 && S.tribeOf(world,camp)?.seat===camp.id && houses.length>=5 &&
            new Set(houses).size>=2 && houses.some(tier=>tier>=3))largeStreets.set(camp.id,{pop,houses});
      }
    }
    if(tick>frames-500 && tick%S.DAY===0) {
      const people=world.units.filter(unit=>unit.alive);
      const reserve=world.camps.filter(c=>S.members(world,c).length).reduce((total,c)=>total+c.store.food,0);
      sampleDays++;
      if(reserve>=7*nutrition(people.map(u=>({age:S.ageOf(world,u)}))))surplus++;
    }
    const {tiles,road}=world.map;
    for(let at=0;at<tiles.length;at++) if(road[at] && S.isWater(tiles[at]))waterRoads++;
    for(const camp of world.camps){
      const campBuildings=camp.buildings;
      assert.ok(campBuildings.filter(b=>b.type==='windmill').length<=1);
      assert.ok(Math.abs(camp.store.food-Object.values(camp.foods).reduce((a,b)=>a+b,0))<1e-8);
      for(const b of [...campBuildings,camp.project].filter(Boolean)){
        if(S.isWater(tiles[b.p])){waterBuildings++;if(b.type==='field')waterFields++;}
        if(b.type==='field' && b.mill!=null){
          if(road[b.p])ringRoads++;
          const distance=S.distance(b.p,b.mill);
          if(distance<1 || distance>3)offRing++;
        }
        if(['cannon','frost'].includes(b.type) && !engineers.has(camp.id))towerViolations++;
      }
      for(const building of campBuildings) if(building.type==='house'){
        const key=camp.id+':'+building.p,tier=building.tier ?? 1;
        if(priorHouses.get(key)===2 && tier>=3)upgradedHouses.add(key);
        priorHouses.set(key,tier);
      }
    }
  }
  const people=world.units.filter(u=>u.alive);
  const summaries=world.camps.map(camp=>summarize(world,camp));
  const complete=world.camps.filter(camp=>{
    const row=summaries.find(s=>s.camp===camp.id);
    return S.tribeOf(world,camp)?.seat===camp.id && row.population>0 && row.connected>=8;
  });
  const producers=summaries.filter(row=>row.meatDeliveries>0).length;
  const stocked=summaries.filter(row=>row.foods.meat>0).length;
  const data={scenario,natural,seed,frames,timeMs:Math.round(performance.now()-start),initial,population:people.length,
    peakPopulation,peakCamps,normal:timing(normal),day:timing(day),offRing,
    streets20:[...largeStreets],streets10:[...smallStreets],huntTasks,producers,stocked,militaryWork,minorHunts,
    births:world.milestones.births,swimTicks,swimSteps,hungry,observed,hungerPercent:+(hungry/observed*100).toFixed(2),
    surplus,sampleDays,waterBuildings,waterRoads,waterFields,ringRoads,towerViolations,
    upgrades:upgradedHouses.size,complete:complete.map(c=>c.id),camps:summaries};
  console.log(JSON.stringify(data));
  assert.ok(complete.length>0,'主城须形成至少 8 格四向连续麦田');
  assert.ok(upgradedHouses.size>0,'观测到同一地块由 2 级原址升级至至少 3 级');
  assert.ok(largeStreets.size>0 && smallStreets.size>0,'应观察到达到两个人口等级的成型民居街区');
  assert.ok(huntTasks>0 && producers>=2 && stocked>0,'至少两座城实收猎物，期末仍有鲜肉库存');
  assert.ok(people.length>=initial*2 && world.milestones.births>=initial);
  assert.ok(swimTicks>0 && swimSteps>0,'必须观察到非军队居民确实在浅水中移动');
  assert.ok(hungry/observed<.03 && surplus/sampleDays>=.9);
  assert.equal(waterBuildings+waterRoads+waterFields+ringRoads+towerViolations+offRing+militaryWork+minorHunts,0);
  if(natural)assert.equal(world.units.filter(unit=>unit.legend).length,0);
  if(!natural && scenario==='continent'){
    assert.ok(peakPopulation>=60 && peakCamps>=6,'大陆负载应达到 60 人、6 座有居民的城镇');
    assert.ok(data.normal.p95Ms<=6 && data.day.p95Ms<=12,'普通日与日结模拟步进 p95 需达标');
  }
  const save=S.serialize(world),loaded=S.restore(save);
  assert.equal(JSON.parse(save).version,11);
  for(const [i,camp] of world.camps.entries()){
    assert.deepEqual(loaded.camps[i].foods,camp.foods);
    assert.deepEqual(loaded.camps[i].buildings,camp.buildings);
    assert.equal(loaded.camps[i].store.food,camp.store.food);
    assert.ok(loaded.camps[i].buildings.every(b=>dry(loaded,b.p)));
  }
}
console.log('村落经济专项全部通过，包含 v10 旧档迁移和两张地图往返。');
