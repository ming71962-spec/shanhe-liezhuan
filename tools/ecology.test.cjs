'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const { test }=require('node:test');
require('../world.js');
const { Shanhe:S, ShanheSandbox:B, ShanheLiving:L, ShanheKingdoms:K }=globalThis;
const W=S.settlementSim, { T, RESOURCE:R, index:p }=S;
const newLaws=['expansion','borderStealing','armies','vegetationGrowth','mineralRegen','fireSpread','erosion','animalSpawn','peacefulMonsters'];

function barren(seed=409){
  const world=S.create(seed);
  world.map.tiles.fill(T.grass);
  for(const key of ['resource','stock','capacity'])world.map[key].fill(0);
  world.map.deposits=[];
  world.animals=[];
  for(const key of Object.keys(world.laws))B.setLaw(world,key,false);
  return world;
}

function plant(map,p,kind,stock=5){
  map.resource[p]=kind;
  map.capacity[p]=12;
  map.stock[p]=stock;
  if(kind>=R.stone)map.deposits.push(p);
  if(kind===R.wood)map.tiles[p]=T.forest;
}

function count(array,value){return array.reduce((n,item)=>n+Number(item===value),0);}

function twoIslands(){
  const world=barren();
  world.map.tiles.fill(T.sea);
  for(let y=28;y<52;y++)for(let x=20;x<=82;x++)if(x<=37 || x>=61)world.map.tiles[p(x,y)]=T.grass;
  B.setLaw(world,'expansion',true);
  return world;
}

const card=S.cardCatalog().find(card=>card.tier===0);
function town(world,pos,population=12){
  const camp=W.makeCamp(world,pos);
  camp.formed=true;
  Object.assign(camp.store,{food:800,wood:70,stone:25});
  for(let i=0;i<population;i++){
    const unit=W.makeUnit(world,{...card,sex:i%2?'女':'男',id:world.nextCard++},pos,null,camp.id);
    if(i===0)camp.leader=unit.id;
  }
  B.updateZones(world);
  K.recruit(world,camp);
  return camp;
}

test('16 个脚本语法和 38 个 DOM ID，16 个法则可经 v13 保存及补齐',()=>{
  const html=fs.readFileSync(require.resolve('../山河列传.html'),'utf8');
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,16);
  scripts.forEach(([,code],i)=>new vm.Script(code,{filename:'inline-'+(i+1)}));
  function shell(source){return source.replace(/\r\n/g,'\n').replace(/<script>[\s\S]*?<\/script>\n/g,'').replace(/<style>[\s\S]*?<\/style>/,'');}
  const staticHTML=shell(html), ids=[...staticHTML.matchAll(/\sid="([^"]+)"/g)].map(match=>match[1]);
  assert.equal(ids.length,38);
  assert.equal(new Set(ids).size,38);
  if(process.env.SHANHE_ECOLOGY_BASELINE){
    assert.equal(staticHTML,shell(fs.readFileSync(process.env.SHANHE_ECOLOGY_BASELINE,'utf8')));
  }
  assert.equal(Object.keys(S.DEFAULT_LAWS).length,16);
  assert.ok(Object.values(S.DEFAULT_LAWS).every(value=>typeof value==='boolean'));
  const world=S.create(178);
  for(const key of newLaws)B.setLaw(world,key,!S.DEFAULT_LAWS[key]);
  B.setLaw(world,'hunger',false);
  const json=S.serialize(world), old=JSON.parse(json);
  assert.equal(old.version,13);
  assert.equal(S.serialize(S.restore(json)),json);
  old.version=10;
  for(const layer of ['tiles','resource','capacity','stock','road','fire','burnt','treeStage'])
    old.map[layer]=world.map[layer]?Array.from(world.map[layer]):null;
  old.state.history=JSON.parse(JSON.stringify(world.history));
  for(const key of newLaws)delete old.state.laws[key];
  const restored=S.restore(JSON.stringify(old));
  assert.equal(restored.laws.hunger,false);
  for(const key of newLaws)assert.equal(restored.laws[key],S.DEFAULT_LAWS[key],key);
});

test('空图 2,000 tick 对照验证森林、浆果、石铁矿、海岸与动物恢复',t=>{
  const results=[];
  for(const on of [false,true]){
    const world=barren();
    const {map}=world;
    for(let y=16;y<91;y++){
      map.tiles[p(0,y)]=T.sea;
      map.tiles[p(1,y)]=T.shallow;
      for(let x=94;x<97;x++)map.tiles[p(x,y)]=T.rock;
    }
    const wood=p(41,39), food=p(37,42), stone=p(93,40), iron=p(97,42);
    plant(map,wood,R.wood,0);plant(map,food,R.food,0);
    plant(map,stone,R.stone,0);plant(map,iron,R.iron,0);
    for(const key of ['vegetationGrowth','mineralRegen','erosion','animalSpawn'])B.setLaw(world,key,on);
    S.advance(world,2000);
    const result={
      on, forest:count(map.tiles,T.forest)-1, trees:count(map.resource,R.wood)-1, berries:count(map.resource,R.food)-1,
      stone:count(map.resource,R.stone)-1, iron:count(map.resource,R.iron)-1,
      beach:count(map.tiles,T.sand), animals:world.animals.filter(a=>a.hp>0).length
    };
    results.push(result);
    for(const [key,value] of Object.entries(result))if(key!=='on')assert.ok(on?value>0:value===0,key+' '+value);
    assert.equal(new Set(map.deposits).size,map.deposits.length);
    assert.ok(map.deposits.every(at=>map.resource[at]>=R.stone && S.isWalkable(map,at)));
    assert.equal(map.stock[wood]>0,on);
    assert.equal(map.stock[food]>0,on);
    assert.equal(map.revision>0,on);
    if(on)assert.ok(map.dirty.has(wood) && map.dirty.has(food));
  }
  t.diagnostic(JSON.stringify(results));
});

test('矿脉更新只重绘，海岸避让道路、建筑、码头和浅滩通路',()=>{
  const world=barren();
  const {map}=world;
  for(let y=30;y<58;y++)map.tiles[p(44,y)]=T.rock;
  B.setLaw(world,'mineralRegen',true);
  S.advance(world,4*S.DAY);
  assert.deepEqual(map.deposits.map(at=>map.resource[at]).sort(),[R.stone,R.iron,R.gold]);
  assert.equal(map.revision,0);
  assert.ok(map.deposits.every(at=>map.dirty.has(at)));
  const house=p(30,31),dock=p(30,32),road=p(30,33),approach=p(30,34),ford=p(31,34);
  for(let y=8;y<S.HEIGHT-8;y++)map.tiles[p(31,y)]=T.shallow;
  map.tiles[ford]=T.ford;
  map.road[road]=1;
  const camp=W.makeCamp(world,p(30,30));
  camp.buildings=[{type:'house',p:house},{type:'dock',p:dock,sea:p(31,32)}];
  B.setLaw(world,'erosion',true);
  S.advance(world,2000);
  assert.ok(count(map.tiles,T.sand)>0);
  for(const at of [camp.p,house,dock,road,approach])assert.equal(map.tiles[at],T.grass);
  assert.equal(map.tiles[ford],T.ford);
});

test('火势开关对照，关时不蔓延不烧林，开时成焦土并能复草',t=>{
  for(const spread of [false,true]){
    const world=barren(137);
    const origin=p(42,40), adjacent=W.neighbors(origin);
    for(const at of [origin,...adjacent])plant(world.map,at,R.wood);
    B.setLaw(world,'fireSpread',spread);
    B.ignite(world,origin);
    const reached=new Set();
    for(let frame=0;frame<28;frame++){
      S.advance(world);
      for(const at of adjacent)if(world.map.fire[at])reached.add(at);
    }
    assert.equal(Boolean(reached.size),spread);
    assert.equal(world.map.fire[origin],0);
    assert.equal(world.map.tiles[origin],spread?T.grass:T.forest);
    assert.equal(Boolean(world.map.burnt[origin]),spread);
    assert.equal(world.map.stock[origin],spread?0:5);
    if(spread){
      S.advance(world,200);
      assert.equal(world.map.burnt[origin],1);
      B.setLaw(world,'vegetationGrowth',true);
      S.advance(world,400);
      assert.equal(world.map.burnt[origin],0);
    }
    t.diagnostic(JSON.stringify({spread,adjacentIgnited:reached.size}));
  }
});

test('和平野兽不会伤人、猎鹿或引来护卫；人工放置独立于自然繁衍',t=>{
  for(const peaceful of [true,false]){
    const world=barren();
    B.setLaw(world,'expansion',true);B.setLaw(world,'armies',true);
    const camp=town(world,p(44,44),6);
    const [deer]=L.spawn(world,'deer',camp.p+1);
    const [wolf]=L.spawn(world,'wolf',camp.p);
    B.setLaw(world,'peacefulMonsters',peaceful);
    let hits=0;
    for(let i=0;i<48;i++){
      S.advance(world);
      if(wolf.hit===world.tick || deer.hit===world.tick ||
        S.members(world,camp).some(unit=>unit.lifeEmote?.at===world.tick && ['wound','fear'].includes(unit.lifeEmote.kind)))hits++;
    }
    assert.equal(hits===0,peaceful);
    t.diagnostic(JSON.stringify({peaceful,hits}));
  }
});

test('灾祸法则控制自然雷击，手动雷击独立',()=>{
  for(const enabled of [false,true]){
    const world=barren(137);
    world.map.tiles.fill(T.forest);
    B.setLaw(world,'disasters',enabled);
    S.advance(world,2000);
    assert.equal(world.history.some(event=>event.type==='天命' && event.message.includes('天雷')),enabled);
    if(!enabled){
      const origin=p(36,36);
      B.thunder(world,origin,[origin]);
      assert.ok(world.map.fire[origin]>0);
    }
  }
});

test('关闭扩张立即撤销勘察与派遣，在途陆队返城，加固领地不会长出新 Zone',()=>{
  const world=barren();
  B.setLaw(world,'expansion',true);
  const camp=town(world,p(50,50),14);
  const people=S.members(world,camp), surveyor=people[0], traveler=people[1];
  camp.survey={p:p(80,50),day:0,unit:surveyor.id};
  W.order(world,surveyor,'scout',camp.survey.p);
  traveler.p=p(53,50);
  world.expeditions.push({id:1,source:camp.id,target:p(78,50),unitIds:[traveler.id],food:16,returning:false});
  traveler.trip=1;W.order(world,traveler,'travel',p(78,50));
  const zones=[...world.zones];
  B.setLaw(world,'expansion',false);
  assert.equal(camp.survey,null);
  assert.equal(surveyor.task,null);
  assert.equal(world.expeditions[0].returning,true);
  const outsider=W.makeUnit(world,{...card,id:world.nextCard++},p(120,60));
  S.advance(world,640);
  assert.equal(outsider.camp,null);
  assert.deepEqual(world.zones,zones);
  assert.equal(world.camps.length,1);
  assert.equal(world.expeditions.filter(trip=>!trip.dest).length,0);
  assert.equal(traveler.camp,camp.id);
});

test('关闭扩张取消码头待发殖民并且返还补给',()=>{
  const world=twoIslands();
  const camp=town(world,p(29,39),14);
  world.tick=48*S.DAY;
  camp.lastTrip=0;
  camp.lastSurvey={day:0,outcome:'noSite'};
  K.maritimeDay(world,camp);
  const [boat]=world.boats;
  assert.equal(boat?.mode,'colony');
  const food=camp.store.food, wood=camp.store.wood, reserved=[boat.colonyFood,boat.colonyWood];
  B.setLaw(world,'expansion',false);
  assert.equal(boat.mode,null);
  assert.equal(camp.store.food,food+reserved[0]);
  assert.equal(camp.store.wood,wood+reserved[1]);
  assert.ok(S.members(world,camp).every(unit=>!unit.expeditionBoat));
  S.advance(world,120);
  assert.equal(world.camps.length,1);
});

test('关闭法则让已出海的殖民船和运兵船返航，航行存档可以恢复',()=>{
  for(const mode of ['colony','army']){
    let world=twoIslands();
    if(mode==='army'){
      B.setLaw(world,'expansion',false);
      B.setLaw(world,'armies',true);
    }
    const camp=town(world,p(29,39),14);
    const home=camp.id;
    world.tick=48*S.DAY;
    camp.lastTrip=0;
    camp.lastSurvey={day:0,outcome:'noSite'};
    if(mode==='army'){
      const enemy=town(world,p(68,39),6);
      K.startWar(world,camp.tribe,enemy.tribe,enemy.p,true);
    }
    K.maritimeDay(world,camp);
    for(let frame=0;frame<160 && !world.boats.some(boat=>boat.camp===home && boat.mode===mode && boat.stage==='sailing');frame++)S.advance(world);
    const boat=world.boats.find(item=>item.camp===home && item.mode===mode);
    assert.equal(boat.stage,'sailing',mode);
    assert.equal(boat.mode,mode);
    const passengers=boat.people.slice();
    B.setLaw(world,mode==='army'?'armies':'expansion',false);
    const dock=camp.buildings.find(building=>building.type==='dock');
    assert.equal(boat.landing.p,dock.p);
    world=S.restore(S.serialize(world));
    S.advance(world,100);
    assert.equal(world.camps.length,mode==='army'?2:1);
    assert.ok(passengers.every(id=>{
      const unit=S.personAt(world,id);
      return unit.alive && !unit.embarked && !unit.expeditionBoat && unit.camp===home;
    }));
    if(mode==='army')assert.equal(S.reportCamp(world,home).army.soldiers.length,0);
  }
});

test('战时边界钩子须满足交战和接壤，关闭军团清空和平编制并禁止新出征',()=>{
  const world=barren();
  B.setLaw(world,'expansion',true);B.setLaw(world,'armies',true);B.setLaw(world,'borderStealing',true);
  const a=town(world,p(30,35)), b=town(world,p(46,35));
  const frontier=B.zoneAt(p(38,35));
  assert.ok(B.claimZone(world,b,frontier));
  const enemyZones=world.zones.flatMap((tribe,zone)=>tribe===b.tribe?[zone]:[]);
  assert.ok(a.army.soldiers.length>0 && b.army.soldiers.length>0);
  assert.ok(enemyZones.every(zone=>!B.canStealBorder(world,a,zone)));
  B.setLaw(world,'armies',false);
  assert.ok(world.units.every(unit=>!unit.militia));
  assert.ok(world.camps.every(camp=>(camp.army?.soldiers.length??0)===0));
  assert.ok(K.startWar(world,a.tribe,b.tribe,b.p,true));
  assert.ok(enemyZones.some(zone=>B.canStealBorder(world,a,zone)));
  B.setLaw(world,'borderStealing',false);
  assert.ok(enemyZones.every(zone=>!B.canStealBorder(world,a,zone)));
  S.advance(world,160);
  assert.ok(world.camps.every(camp=>(camp.army?.soldiers.length??0)===0));
  assert.ok(world.units.every(unit=>!unit.militia && !unit.marching));
});
