'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
require('../world.js');
const { Shanhe:S, ShanheSandbox:B, ShanheWorldConflict:war } = globalThis;
const W=S.settlementSim, { T,RESOURCE:R }=S;
const pos=(x,y)=>S.index(x,y);
const catalog=S.createDefaultCardCatalog();

function plains(seed=701){
  const world=S.create(seed);
  world.map.tiles.fill(T.grass);world.map.resource.fill(0);world.map.stock.fill(0);world.map.capacity.fill(0);world.map.deposits=[];
  return world;
}
function spawn(world,p,options={}){
  const card={...catalog.find(card=>card.tier===0),...options,id:world.nextCard++};
  world.cards.push(card);
  return S.deploy(world,card.id,p);
}
function found(world,p,count=8){
  const camp=W.makeCamp(world,p);camp.formed=true;
  Object.assign(camp.store,{food:700,wood:95,stone:30});
  for(let i=0;i<count;i++){
    const unit=spawn(world,p,{sex:i%2?'男':'女'});unit.camp=camp.id;unit.joinedDay=0;
    unit.task={type:'rest',target:p,path:[],cursor:0,progress:-1000};
  }
  return camp;
}

test('160×112 地图与 8×8 Zone，从营地 Zone 开始连通扩张',()=>{
  const world=plains();
  assert.deepEqual([S.WIDTH,S.HEIGHT,B.COLS,B.ROWS],[160,112,20,14]);
  const center=pos(36,36),camp=found(world,center);
  B.updateZones(world);
  const zone=B.zoneAt(center);
  const owned=()=>world.zones.flatMap((id,z)=>id===camp.tribe?[z]:[]);
  assert.deepEqual(owned(),[zone]);
  for(const u of S.members(world,camp)) u.task=null;
  S.advance(world,6*S.DAY);
  assert.ok(owned().length>1 && owned().length<=B.campZoneCap(world,camp));
  const connected=new Set([zone]);
  for(let changed=true;changed;){
    changed=false;
    for(const next of owned())if(!connected.has(next) && [...connected].some(at=>
      Math.abs(at%B.COLS-next%B.COLS)+Math.abs(Math.floor(at/B.COLS)-Math.floor(next/B.COLS))===1)){
      connected.add(next);changed=true;
    }
  }
  assert.deepEqual([...connected].sort((a,b)=>a-b),owned());
  assert.ok((world.milestones.claimedZones??0)>=1);
  assert.ok(world.history.some(event=>event.type==='建国'&&event.at===center&&event.kingdom));
  assert.equal(world.tickets,55);
  const edge=owned().find(at=>at!==zone && owned().filter(other=>
    Math.abs(at%B.COLS-other%B.COLS)+Math.abs(Math.floor(at/B.COLS)-Math.floor(other/B.COLS))===1).length===1);
  assert.ok(edge!=null);
  const empty=B.zoneCenter(edge);
  for(let y=S.yOf(empty)-4;y<S.yOf(empty)+4;y++){
    for(let x=S.xOf(empty)-4;x<S.xOf(empty)+4;x++)world.map.tiles[pos(x,y)]=T.deepSea;
  }
  world.map.revision++;
  B.updateZones(world);
  assert.equal(world.zones[edge],0);
});

test('大陆和群岛使用不同地貌，深海、浅海与可步行渡口分别处理',()=>{
  const continent=S.create(71283,'continent'), islands=S.create(71283,'islands');
  assert.notDeepEqual(continent.map.tiles,islands.map.tiles);
  for(const type of [T.deepSea,T.shallow,T.ford,T.sand,T.grass,T.meadow,T.forest,T.rock])assert.ok(continent.map.tiles.includes(type));
  const sample=pos(10,10);continent.map.tiles[sample]=T.shallow;
  assert.equal(S.isWalkable(continent.map,sample),false);
  continent.map.tiles[sample]=T.ford;
  assert.ok(S.isWalkable(continent.map,sample));
});

test('三档画笔裁切边缘，抬升、降海、播林与石铁矿真实修改地图',()=>{
  const world=plains(), p=pos(20,20);
  assert.deepEqual([1,3,5].map(n=>B.brush(p,n).length),[1,9,25]);
  assert.equal(B.brush(0,5).length,9);
  B.terrain(world,'dredge',[p]);assert.equal(world.map.tiles[p],T.shallow);
  B.terrain(world,'dredge',[p]);assert.equal(world.map.tiles[p],T.deepSea);
  for(const type of [T.shallow,T.ford,T.sand,T.grass,T.hill,T.rock]){
    B.terrain(world,'raise',[p]);assert.equal(world.map.tiles[p],type);
  }
  B.terrain(world,'forest',B.brush(p,3));
  const brush=B.brush(p,3).filter(at=>at!==p);
  assert.ok(brush.every(at=>world.map.tiles[at]===T.forest));
  const wooded=brush.filter(at=>world.map.resource[at]===R.wood);
  assert.ok(wooded.length>0);
  for(const at of wooded){
    assert.ok(world.map.stock[at]>0);
    assert.equal(W.hasAdjacentWood(world.map,at),false);
  }
  B.terrain(world,'ore',[p+1]);assert.equal(world.map.resource[p+1],R.stone);
  B.terrain(world,'iron',[p+2]);assert.equal(world.map.resource[p+2],R.iron);
  assert.ok(world.ironRevealed && world.map.deposits.includes(p+2));
});

test('磁铁能安全将成组居民拖到相对位置，目标为海时落到陆地',()=>{
  const world=plains(),origin=pos(35,38), drop=pos(66,38);
  const people=[spawn(world,origin),spawn(world,origin+1)];
  assert.deepEqual(B.drop(world,people.map(unit=>unit.id),origin,drop),{moved:2,redirected:false});
  assert.deepEqual(people.map(unit=>unit.p),[drop,drop+1]);
  const water=pos(69,38);
  B.terrain(world,'dredge',B.brush(water,3));
  const moved=B.drop(world,people.map(unit=>unit.id),drop,water);
  assert.equal(moved.redirected,true);
  assert.ok(people.every(unit=>S.isWalkable(world.map,unit.p)&&!S.isWater(world.map.tiles[unit.p])));
});

test('雷击伤害并击退，火势蔓延到林木和木屋，水能灭火，焦土最终变回草地',()=>{
  const world=plains(), p=pos(40,41), camp=found(world,p-2,1);
  camp.buildings.push({type:'house',p:p+1});
  B.terrain(world,'forest',B.brush(p,5));
  const victim=spawn(world,p),before=victim.hp;
  B.thunder(world,p,[p]);
  assert.equal(victim.hp,before-65);assert.notEqual(victim.p,p);
  assert.ok(world.map.fire[p]>0);
  const burning=()=>world.map.fire.some((value,index)=>index!==p&&value>0);
  let spread=false;
  for(let i=0;i<20;i++){world.tick++;B.tickFire(world);spread||=burning();}
  assert.ok(spread);
  const wet=pos(44,44);B.ignite(world,wet);B.terrain(world,'dredge',[wet]);
  assert.equal(world.map.fire[wet],0);
  for(let i=0;i<64;i++){world.tick++;B.tickFire(world);}
  assert.ok(world.map.burnt[p]>0);
  assert.ok(!camp.buildings.some(building=>building.p===p+1));
  for(let i=0;i<150;i++){
    world.tick++;B.tickFire(world);
    if(world.tick%S.DAY===0)B.natureDay(world);
  }
  assert.equal(world.map.burnt[p],0);assert.equal(world.map.tiles[p],T.grass);
});

test('法则可停止繁殖、老死、口粮消耗与自然袭击，同时允许造物主宣战、停战和投放流寇',()=>{
  const world=plains(),a=found(world,pos(25,20),6),b=found(world,pos(41,20),6);
  for(const camp of [a,b])camp.buildings=[{type:'house',p:camp.p-1},{type:'house',p:camp.p+1}];
  const elder=world.units[0],food=a.store.food;elder.ageLimit=4;elder.hungry=5;
  for(const key of ['reproduction','oldAge','hunger','diplomacy','rebellion','disasters'])B.setLaw(world,key,false);
  world.level=6;world.nextRaidDay=0;
  S.advance(world,5*S.DAY);
  assert.ok(elder.alive);assert.equal(elder.hungry,0);assert.equal(a.store.food,food);
  assert.equal(world.milestones.births,0);assert.equal(world.raids.length,0);assert.equal(Object.keys(world.relations).length,0);
  assert.equal(B.forceWar(world,a.id,b.id),null);
  assert.ok(globalThis.ShanheKingdoms.enemies(world,a.id,b.id));
  S.advance(world,2);
  assert.ok(war.visual(world).units.length>0);
  assert.equal(B.forcePeace(world,a.id),1);assert.equal(world.relations[a.id+':'+b.id].tension,0);
  S.advance(world,1);assert.ok(!war.visual(world).units.some(unit=>unit.contact?.hp));
  assert.ok(war.spawnRaid(world,pos(31,23)));
  assert.equal(world.raids[0].people.length,4);
  elder.hp=12;assert.equal(B.bless(world,[elder.p])>=1,true);assert.equal(elder.hp,elder.maxHp);
  assert.ok(elder.blessedUntil>world.tick);
  B.setLaw(world,'oldAge',true);
  S.advance(world,S.DAY);assert.ok(!elder.alive);
});

test('六档开局都有概率，登场高阶默认星标，击杀、人口跨档与新世代进入纪事',()=>{
  const world=plains(), start=pos(20,20);
  assert.equal(world.tickets,50);
  const odds=S.cardOdds(world);
  assert.ok(['n','r','sr','plus','ssr','ur'].every(key=>odds[key]>0));
  const drawn=S.draw(world,5000,5000);
  for(const rank of ['N','R','SR','SR+','SSR','UR'])assert.ok(drawn.some(card=>S.cardRank(card)===rank),rank);
  const rank=drawn.find(card=>S.cardRank(card)==='UR');
  const hero=S.deploy(world,rank.id,start);
  const old=S.deploy(world,drawn.find(card=>S.cardRank(card)==='SR+').id,start);
  assert.ok(hero.favorite && old.favorite);assert.equal(hero.kills,0);
  W.killUnit(world,old,'阵亡','在交战中阵亡。',hero);
  assert.equal(hero.kills,1);
  assert.ok(world.history.some(event=>event.type==='阵亡'&&event.favorite&&event.at===start));
  const camp=found(world,pos(41,41),20);
  world.units.at(-1).generation=1;
  W.updateWorldDevelopment(world);
  assert.equal(world.tickets,13);
  W.updateWorldDevelopment(world);assert.equal(world.tickets,13);
  assert.ok(world.history.some(event=>event.at===camp.p&&event.type==='建国'));
});

test('地形编辑、火焰、星标、Zone 和法则存档往返，旧格宽与损坏结构安全拒绝',()=>{
  const world=plains(),p=pos(31,31);
  const camp=found(world,p,4);B.updateZones(world);
  const woodland=p+4;
  B.setLaw(world,'oldAge',false);B.terrain(world,'forest',[woodland]);assert.ok(B.ignite(world,woodland));
  const unit=world.units[0];B.favorite(world,unit.id);
  const save=S.serialize(world), loaded=S.restore(save);
  assert.equal(loaded.map.tiles[woodland],T.forest);assert.ok(loaded.map.fire[woodland]>0);
  assert.ok(!loaded.laws.oldAge&&loaded.laws.hunger);assert.ok(S.personAt(loaded,unit.id).favorite);
  assert.equal(loaded.zones[B.zoneAt(camp.p)],camp.tribe);
  assert.throws(()=>S.restore('{'));
  assert.throws(()=>S.restore(JSON.stringify({version:7,state:{seed:1},stock:Array(124*86).fill(0)})),/不匹配/);
  const broken=JSON.parse(save);delete broken.state.camps[0].store;
  assert.throws(()=>S.restore(JSON.stringify(broken)),/不匹配/);
});
