'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const { test }=require('node:test');
require('../world.js');
const {Shanhe:S,ShanheSandbox:B,ShanheLiving:L,ShanheKingdoms:K}=globalThis;
const W=S.settlementSim, {index:p,T,RESOURCE:R}=S;
const card=S.cardCatalog().find(item=>item.tier===0);

function empty(){
  const world=S.create(981);
  world.map.tiles.fill(T.grass);
  for(const key of ['resource','stock','capacity'])world.map[key].fill(0);
  world.map.deposits=[];
  world.animals=[];
  B.setLaw(world,'disasters',false);
  return world;
}

function resident(world,camp,at=camp.p){
  return W.makeUnit(world,{...card,id:world.nextCard++},at,null,camp.id);
}

function home(type='house'){
  const world=empty(), camp=W.makeCamp(world,p(40,40));
  camp.formed=true;
  camp.store.food=100;
  const building={type,p:p(43,40)};
  camp.buildings.push(building);
  const unit=resident(world,camp,building.p);
  unit.home=building.p;
  return {world,camp,unit,building};
}

function markRest(world,unit,type='homeRest'){
  assert.ok(W.order(world,unit,type,unit.home));
  W.taskTick(world,unit);
  assert.equal(unit.insideBuilding,unit.home);
}

test('16 个脚本与 38 个 DOM ID，按 v13 读写屋内状态和字段默认值',()=>{
  const html=fs.readFileSync(require.resolve('../山河列传.html'),'utf8');
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,16);
  scripts.forEach(([,code],i)=>new vm.Script(code,{filename:'inline-'+(i+1)}));
  const markup=source=>source.replace(/\r\n/g,'\n').replace(/<script>[\s\S]*?<\/script>\n/g,'');
  assert.equal(new Set([...markup(html).matchAll(/\sid="([^"]+)"/g)].map(match=>match[1])).size,38);
  if(process.env.SHANHE_ACTION_BASELINE)assert.equal(markup(html),markup(fs.readFileSync(process.env.SHANHE_ACTION_BASELINE,'utf8')));
  const {world,unit}=home();
  markRest(world,unit);
  const json=S.serialize(world), legacy=JSON.parse(json);
  assert.equal(legacy.version,13);
  assert.equal(S.serialize(S.restore(json)),json);
  legacy.version=10;
  for(const layer of ['tiles','resource','capacity','stock','road','fire','burnt','treeStage'])
    legacy.map[layer]=world.map[layer]?Array.from(world.map[layer]):null;
  legacy.state.history=JSON.parse(JSON.stringify(world.history));
  for(const name of ['insideBuilding','facing','priorTile'])delete legacy.state.units[0][name];
  const old=S.restore(JSON.stringify(legacy)).units[0];
  assert.equal(old.insideBuilding,null);
  assert.equal(old.facing,1);
  assert.equal(old.priorTile,old.previous);
});

test('进屋 1,200 tick，点火、拆屋、磁铁、遇敌和死亡立即退出室内',t=>{
  const world=S.create(71283);
  assert.ok(L.quickStart(world));
  let inside=0;
  for(let i=0;i<1200;i++){
    S.advance(world);
    for(const unit of world.units)if(unit.insideBuilding!=null){
      assert.ok(unit.alive && !unit.embarked);
      assert.equal(unit.p,unit.insideBuilding);
      const building=S.reportCamp(world,unit.camp)?.buildings.find(site=>site.p===unit.insideBuilding);
      assert.ok(building);
      if(unit.task?.type==='craft')assert.equal(building.type,'workshop');
      else assert.equal(unit.home,unit.insideBuilding);
      inside++;
    }
  }
  assert.ok(inside>0);
  t.diagnostic('室内单位-tick '+inside);
  const exits=[
    ({world,building})=>B.ignite(world,building.p,true),
    ({world,camp,building})=>B.removeBuilding(world,camp,building),
    ({world,unit})=>B.drop(world,[unit.id],unit.p,p(46,41)),
    ({world,unit})=>W.flee(world,unit,unit.p-1),
    ({world,unit})=>W.killUnit(world,unit,'逝世','离世。'),
    ({world,unit})=>W.interrupt(world,unit)
  ];
  for(const [i,exit] of exits.entries()){
    const setup=home(), {world,unit,building}=setup;
    markRest(world,unit);
    const hp=unit.hp;
    exit(setup);
    assert.equal(unit.insideBuilding,null);
    if(i<=2){
      assert.notEqual(unit.p,building.p);
      assert.equal(unit.hp,hp);
      assert.ok(W.safeWalk(world.map,unit.p));
    }
  }
});

test('心情低落延长回屋时间，负伤休养略微恢复生命',()=>{
  for(const mood of [20,-30]){
    const {world,unit}=home(mood<0?'tent':'house');
    unit.mood=mood;
    unit.hp=unit.maxHp-14;
    markRest(world,unit);
    const initial=unit.hp, duration=unit.task.stayTicks;
    assert.ok(mood>=0?duration>=6 && duration<=10:duration>=10 && duration<=14);
    for(let i=1;i<duration;i++)W.taskTick(world,unit);
    assert.equal(unit.insideBuilding,null);
    assert.ok(unit.hp>initial);
    if(mood<0)assert.ok(unit.mood>mood);
  }
  const {world,unit}=home('barracks');
  unit.hp=20;
  markRest(world,unit,'withdraw');
  assert.match(S.describe(unit),/屋内养伤/);
  for(let i=0;i<6;i++)W.taskTick(world,unit);
  assert.ok(unit.hp>20 && unit.hp<unit.maxHp*.62);
  assert.equal(unit.insideBuilding,unit.home);
});

test('空仓时仍能劳动的成年平民可中止休养并找粮，士兵照常保留军职',()=>{
  const {world,camp,unit}=home();
  const soldier=resident(world,camp);
  soldier.militia=true;
  unit.hp=20;
  markRest(world,unit,'withdraw');
  unit.hungry=soldier.hungry=3;
  camp.store.food=0;
  const fruit=unit.p+1;
  world.map.resource[fruit]=R.food;
  world.map.stock[fruit]=world.map.capacity[fruit]=8;
  W.taskTick(world,unit);
  W.taskTick(world,soldier);
  assert.equal(unit.insideBuilding,null);
  assert.equal(unit.task?.type,'gather');
  assert.notEqual(soldier.task?.type,'gather');
  assert.notEqual(soldier.task?.type,'hunt');
});

test('浅滩与浅水均能游过，有邻近陆路时优先绕行',()=>{
  const {world,unit}=home();
  const at=p(44,40), ford=p(45,40), next=p(46,40), coast=p(47,40);
  unit.p=at;
  unit.attrs[2]=2;
  for(const x of [45,46]) for(let y=0;y<S.HEIGHT;y++) world.map.tiles[p(x,y)]=T.rock;
  world.map.tiles[ford]=T.ford;
  world.map.tiles[next]=T.ford;
  assert.ok(W.order(world,unit,'wander',coast));
  const landings=[];
  while(unit.p!==coast && world.tick<20){
    const before=unit.p;
    world.tick++;W.taskTick(world,unit);
    if(unit.p!==before)landings.push({p:unit.p,tick:world.tick});
  }
  assert.deepEqual(landings.map(entry=>entry.p),[ford,next,coast]);
  assert.ok(landings[2].tick-landings[0].tick>=4);
  world.map.tiles[ford]=T.shallow;
  world.map.tiles[next]=T.shallow;
  for(const x of [45,46])world.map.tiles[p(x,41)]=T.grass;
  assert.ok(W.order(world,unit,'wander',at));
  assert.ok(!unit.task.path.includes(ford));
  for(const x of [45,46])world.map.tiles[p(x,41)]=T.rock;
  assert.ok(W.order(world,unit,'wander',at));
  assert.ok(unit.task.path.includes(ford));
  while(unit.p!==at && world.tick<40){world.tick++;W.taskTick(world,unit);}
  assert.equal(unit.p,at);
});

function canvasView(world){
  const calls=[];
  const make=(record=false)=>{
    const methods={
      measureText:text=>({width:String(text).length*7}),
      ellipse(...args){if(record)calls.push(['ellipse',...args]);},
      fillRect(...args){if(record)calls.push([this.fillStyle,...args]);},
      stroke(){if(record)calls.push(['stroke',this.strokeStyle]);}
    };
    const context=new Proxy(methods,{get:(target,key)=>target[key] ?? (()=>{})});
    return {getContext:()=>context,getBoundingClientRect:()=>({width:900,height:640})};
  };
  const context=vm.createContext({
    Shanhe:S,ShanheSandbox:B,ShanheCombat:globalThis.ShanheCombat,ShanheAbilities:globalThis.ShanheAbilities,
    ShanheWorldConflict:globalThis.ShanheWorldConflict,ShanheKingdoms:K,devicePixelRatio:1,
    document:{createElement:()=>make()},matchMedia:()=>({matches:false})
  });
  vm.runInContext(fs.readFileSync(require.resolve('../sandbox-view.js'),'utf8'),context);
  const view=context.ShanheView.create(make(true));
  view.setWorld(world);
  view.camera.scale=7;
  let now=375;
  return {view,calls,render(opts={}){
    calls.length=0;
    view.render({now:now+=1000/60,speed:1,accumulator:300,showBounds:false,hover:-1,attackPicker:null,skyEffects:[],...opts});
    return calls;
  }};
}

test('Canvas 在 7× 绘制工具、货包、水花、屋内窗光和过弯；点击屋顶可选中屋内人',()=>{
  const {world,unit,building}=home();
  markRest(world,unit);
  const preview=canvasView(world), colors=()=>new Set(preview.calls.map(item=>item[0]));
  preview.render();
  assert.ok(colors().has('#ffc779') && colors().has('#333f47'));
  assert.ok(!colors().has('#efc598'),'屋内不可绘制可见人体');
  const {view}=preview;
  const screenX=450+(S.xOf(building.p)+.5-view.camera.x)*7, screenY=320+(S.yOf(building.p)+.5-view.camera.y)*7;
  assert.equal(view.pick(screenX,screenY)?.id,unit.id);
  W.interrupt(world,unit);
  const poses=[
    [{type:'gather',kind:R.wood},'#4c5e60'],
    [{type:'gather',kind:R.stone},'#8eafb6'],
    [{type:'gather',kind:R.food,field:true},'#91aaa6'],
    [{type:'repair'},'#7b858a'],
    [{type:'extinguish'},'#377da0'],
    [{type:'hunt'},'#f1c78d']
  ];
  for(const [task,ink] of poses){
    unit.task={target:unit.p,path:[],cursor:0,progress:0,...task};
    preview.render();
    assert.ok(colors().has(ink),task.kind || task.type);
  }
  for(const [cargoKind,ink] of [[R.food,'#d77a66'],[R.wood,'#dfb47a'],[R.stone,'#d6e3d6'],[R.iron,'#d5ecee']]){
    unit.cargo=4;unit.cargoKind=cargoKind;
    preview.render();
    assert.ok(colors().has(ink),cargoKind);
  }
  unit.cargo=0;
  unit.attrs[2]=12;
  unit.p=unit.previous=p(43,40);
  assert.ok(W.order(world,unit,'wander',p(44,43)));
  unit.task.path=[p(44,40),p(44,41),p(44,42),p(44,43)];
  const tracking={following:true,selected:{kind:'unit',id:unit.id}};
  preview.render({...tracking,speed:0});
  world.tick++;W.taskTick(world,unit);
  assert.equal(unit.p,p(44,40));
  const samples=[],lift=[];
  for(let frame=0;frame<36;frame++){
    preview.render({...tracking,accumulator:frame*600/36});
    samples.push({x:view.camera.x,y:view.camera.y});
    const head=preview.calls.find(call=>call[0]==='#efc598');
    const feet=preview.calls.find(call=>call[0]==='ellipse' && call[3]===2.5 && call[4]===.5);
    assert.ok(head && feet);
    lift.push(feet[2]-head[2]);
  }
  assert.ok(Math.max(...lift)-Math.min(...lift)>.25,'步态使身体相对地面起伏');
  assert.ok(samples.some((now,i)=>i>0 && now.x<44.5 && now.x>44.05 &&
    now.x-samples[i-1].x>.002 && now.y-samples[i-1].y>.002),'未到格心即开始弧线转弯');
  assert.ok(samples.slice(6).every((now,i)=>Math.hypot(now.x-samples[i+5].x,now.y-samples[i+5].y)>.002),
    '转弯过程持续位移');
  unit.p=unit.previous=p(44,40);
  W.interrupt(world,unit);
  view.setWorld(world);
  view.focus(unit.p,false);view.camera.scale=7;
  for(const water of [T.ford,T.shallow]){
    world.map.tiles[unit.p]=water;
    preview.render({accumulator:420});
    assert.ok(colors().has('#a2dcea') && colors().has('#b9eaf2'),'身体两侧绘制游泳水纹');
    assert.ok(colors().has('#e4faff'),'游泳时绘制白色水花');
    assert.ok(!colors().has('#43382e'),'涉水隐藏双腿');
  }
  world.map.tiles[unit.p]=T.grass;
  unit.facing=-1;
  unit.previous=p(44,39);
  unit.priorTile=p(44,38);
  view.setWorld(world);
  view.focus(unit.p,false);view.camera.scale=7;
  preview.render({speed:0});
  const [head]=preview.calls.filter(call=>call[0]==='#efc598');
  const [eye]=preview.calls.filter(call=>call[0]==='#30241e');
  assert.ok(eye[1]-head[1]<1,'纵向行走时保留朝左的视线');
  const fire=unit.p+1;
  assert.ok(B.ignite(world,fire));
  W.order(world,unit,'extinguish',unit.p,{fire});
  W.taskTick(world,unit);
  preview.render();
  assert.ok(colors().has('#69d8f0') && colors().has('#e1fbff'),'完成扑火后绘制泼水粒子');
});

test('Canvas 绘制脱手货包与落点微光、玩耍弹跳及情绪图标',()=>{
  const {world,unit,building,camp}=home();
  unit.p=unit.previous=p(40,42);
  camp.storeAt=building.p;
  unit.cargo=2;unit.cargoKind=R.wood;
  assert.ok(W.order(world,unit,'haul',camp.storeAt));
  W.taskTick(world,unit);
  assert.equal(camp.store.wood,2);
  assert.equal(unit.cargo,0);
  const preview=canvasView(world);
  assert.ok(preview.render({accumulator:120}).some(call=>call[0]==='#dfb47a'),'离手的木材包可见');
  world.tick+=2;
  assert.ok(preview.render({accumulator:120}).some(call=>call[0]==='#fff8d9'),'仓库落点发光');
  unit.startAge=7;
  unit.playLeapAt=world.tick;
  const leaping=preview.render({accumulator:240}).find(call=>call[0]==='#efc598');
  const standing=preview.render({speed:0}).find(call=>call[0]==='#efc598');
  assert.ok(leaping[2]<standing[2]-1);
  for(const [kind,ink] of [['song','#fff0a7'],['complain','#ffb4a1']]){
    unit.lifeEmote={kind,at:world.tick};
    assert.ok(preview.render().some(call=>call[0]===ink));
  }
});

test('大陆战 4,000 tick，士兵零采集打猎、幼童零违规、两个城邦均延续',t=>{
  const world=S.create(71283,'continent'), camps=L.quickStart(world);
  let soldierFrames=0, farming=0, children=0, childViolations=0, activeWar=0;
  const times=[];
  const labor=new Set(['gather','hunt','build','pickup','assistBuild','repair','forge','craft','haul']);
  for(let i=0;i<4000;i++){
    const start=performance.now();
    S.advance(world);
    times.push(performance.now()-start);
    if(world.units.some(unit=>unit.alive && unit.inCombat))activeWar++;
    for(const unit of world.units)if(unit.alive){
      if(unit.militia){
        soldierFrames++;
        if(unit.task?.type==='gather' || unit.task?.type==='hunt')farming++;
      }
      if(S.ageOf(world,unit)<10){
        children++;
        if(unit.militia || unit.inCombat || labor.has(unit.task?.type))childViolations++;
      }
    }
  }
  assert.ok(soldierFrames>0 && children>0 && activeWar>0);
  assert.equal(farming,0);
  assert.equal(childViolations,0);
  const survivors=camps.map(camp=>S.members(world,camp).length);
  assert.ok(survivors.every(count=>count>=6));
  assert.equal(world.history.filter(event=>event.message.includes('葬身于火灾')).length,0);
  assert.equal(world.history.filter(event=>event.message.includes('长期缺粮去世')).length,0);
  times.sort((a,b)=>a-b);
  const p95=times[Math.floor(times.length*.95)];
  assert.ok(p95<13);
  t.diagnostic(JSON.stringify({soldierFrames,farming,children,childViolations,activeWar,survivors,p95Ms:Number(p95.toFixed(3))}));
});

test('易起林火的大陆种子跑 4,000 tick，发生救火且两城均有足够人口，无饿死或烧死',()=>{
  const world=S.create(7,'continent');
  B.setLaw(world,'diplomacy',false);
  const camps=L.quickStart(world);
  S.advance(world,4000);
  assert.ok(world.history.some(event=>event.type==='救火'));
  assert.ok(camps.every(camp=>S.members(world,camp).length>=6));
  assert.ok(!world.history.some(event=>/长期缺粮去世|葬身于火灾/.test(event.message)));
});
