(function (root) {
  'use strict';

  const {Math,Number,Object,Array,Map,Set}=root;
  let kingdoms,sandbox,living,conflict;

  const WIDTH = 160, HEIGHT = 112, DAY = 8, YEAR = 12, DEFAULT_SEED = 71283;
  const DEFAULT_LAWS = Object.freeze({
    reproduction:true, oldAge:true, hunger:true, diplomacy:true, rebellion:true, angryVillagers:false,
    expansion:true, borderStealing:true, armies:true,
    vegetationGrowth:true, mineralRegen:true, fireSpread:true, erosion:true, animalSpawn:true, peacefulMonsters:false, disasters:true
  });
  const historicalCards = root.ShanheHistoricalCards ??
    (typeof require === 'function' ? require('./historical-cards.js') : []);
  const sharedAbilities = root.ShanheAbilities ?? (typeof require === 'function' ? require('./arena-abilities.js') : null);
  const T = { sea:0, deepSea:0, ford:1, grass:2, forest:3, rock:4, sand:5, meadow:6, shallow:7, hill:8 };
  const tiers = ['N', 'R', 'SR', 'SSR', 'UR'];
  const stats = ['力量', '体质', '敏捷', '智力', '采集', '统御'];
  const PLUS_SHARE = .10;
  const personality = ['忠诚', '重亲情', '谨慎', '好战', '随和', '勤勉', '好奇', '坚忍', '乐观', '独处', '节俭', '宽厚', '勇敢', '沉着', '冒险'];
  const normalTalents = ['巧手', '识果', '耐劳', '巧居'];
  const catalogSurnames = [...'沈林陶卫谢柳陆许顾宋闻周梁何曲温祝夏邵岑白乔江方陈唐'];
  const familyNames = [...catalogSurnames,...'孟韩杜苏程卢赵秦冯罗任袁钟段傅邱戴高石姜','欧阳','司马','上官','公孙'];
  const givenNames = ['禾', '予安', '知远', '青岚', '云舒', '望溪', '长乐', '听秋', '明川', '朝宁', '叶初', '照月', '青禾', '嘉言', '允白', '栖迟', '简', '舟', '远山', '景和', '野', '夏宁', '星野', '怀瑾', '绮罗', '泽兰', '映雪', '临风', '玉生', '秋实', '文柏', '清和', '攸宁', '兰因', '南棠', '怀朴', '临渊', '子衿', '承露'];
  const campNames = ['青溪', '松岫', '南芷', '临沅', '石浦', '白苇', '乔原', '温泽', '雁汀', '东岚', '青屿', '柳岸'];
  const campNameHeads = [...'青松南临石白乔温雁东柳云沧玉桐兰溪岚枫竹锦清望明'];
  const campNameTails = [...'溪岫芷沅浦苇原泽汀岚屿岸川州陵阳亭津关城'];
  const RESOURCE = { food: 1, wood: 2, stone: 3, iron: 4, gold:5 };
  const WORK_RANGE = 30, IRON_RANGE = 36, PROSPECT_STOCK = 7;
  const BORDER_WORK_DAYS = 8, BORDER_WORK_RANGE = 10;
  const borderResources = { [RESOURCE.wood]: '林地', [RESOURCE.stone]: '采石地', [RESOURCE.iron]: '矿带' };
  const SURVEY_RANGE = 32, SURVEY_RETRY = 8;
  const TREE_RANGE = 6, CLAIM_DAYS = 50, FRUIT_REST = 24;
  const stockKeys = ['', 'food', 'wood', 'stone', 'iron', 'gold'];
  const foodKinds=['berries','wheat','bread','meat','fish'];
  const mealOrder=['bread','meat','fish','berries','wheat'];
  const frugalMealOrder=['berries','bread','meat','fish','wheat'];
  const WOOD_WORK = 9;
  const buildingTiers={
    house:[null,{cost:3,work:10,beds:2},{cost:5,work:18,beds:3},{cost:7,stone:3,work:26,beds:4},
      {cost:10,stone:6,iron:1,work:36,beds:5},{cost:14,stone:10,iron:2,work:48,beds:6}],
    hall:[null,{cost:8,work:22,beds:1,houseLimit:2},{cost:11,stone:5,work:34,beds:2,houseLimit:3},
      {cost:17,stone:12,iron:2,work:50,beds:2,houseLimit:4}],
    windmill:[null,{cost:7,work:18},{cost:9,stone:4,work:28}],
    watchtower:[null,{cost:9,stone:3,work:24},{cost:7,stone:10,work:34}]
  };
  const structures = {
    tent: { name: '帐篷', cost: 2, work:9, beds: 2 },
    house: { name:'民居', ...buildingTiers.house[1] }, hall: { name:'市政厅', ...buildingTiers.hall[1] },
    bonfire: {name:'篝火',cost:0,work:2,beds:2,houseLimit:2},
    windmill: {name:'风车',...buildingTiers.windmill[1]}, well: {name:'水井',cost:5,stone:2,work:16,beds:0,houseLimit:2},
    mine: {name:'矿井',cost:8,stone:2,work:24,beds:0},
    watchtower: {name:'哨塔',...buildingTiers.watchtower[1],beds:0,hp:290,armor:.17},
    field: { name: '麦田', cost: 0, work:5, beds: 0 }, quarry: { name: '采石场', cost: 7, work:16, beds: 0 },
    workshop: { name: '石器工坊', cost: 8, work:18, beds: 0 },
    dock: { name: '沿海码头', cost: 8, work:14, beds: 0 },
    forge: { name: '锻炉', cost: 9, work:20, beds: 0 },
    granary: { name: '粮仓', cost: 8, work:16, beds: 0 },
    barracks: { name: '兵营', cost: 12, stone: 5, work:34, beds: 2, hp: 340, armor: .18 },
    palisade: { name: '木墙', cost: 10, stone: 2, work:26, beds: 0, hp: 290, armor: .20 },
    rampart: {name:'城墙',cost:2,stone:1,work:8,beds:0,hp:180,armor:.23},
    citygate: {name:'城门',cost:4,stone:2,work:12,beds:0,hp:220,armor:.20},
    capital: { name: '石制主城', cost: 20, stone: 14, work:56, beds: 2, houseLimit:4, hp: 1200, armor: .32 },
    ...Object.fromEntries(Object.entries(sharedAbilities?.DEFENSES ?? {}).map(([type,defense]) => [type,
      { ...defense,cost:defense.cost.wood,stone:defense.cost.stone,beds:0 }]))
  };
  const buildingLimits = [null,...Array.from({length:6},()=>({field:16,palisade:1,watchtower:1,barracks:1,cannon:1,frost:1}))];
  const upgradeCost = [null, { food: 6, wood: 10 }, { food: 10, wood: 12, stone: 6, iron: 3 }];
  const reliefGranaryDesign='relief-granary', reliefGranaryCapacity=32;
  const isReliefGranary=b=>b?.type==='granary'&&b.design===reliefGranaryDesign;
  const recipe=building=>{
    if(building.type==='dock'&&building.shipKind!=null)return kingdoms.shipRecipe(building.shipKind);
    const spec=isReliefGranary(building)?{...structures.granary,cost:12,stone:4,work:26}:buildingTiers[building.type]?.[building.tier ?? 1] ?? structures[building.type];
    if (!spec || !building.repair) return spec;
    return {...spec,cost:Math.floor(spec.cost*.6),stone:Math.floor((spec.stone??0)*.6),
      iron:Math.floor((spec.iron??0)*.6),work:Math.max(1,spec.work*.65)};
  };
  const hallTier=camp=>camp.buildings.some(b=>b.type==='capital')?3:camp.buildings.find(b=>b.type==='hall')?.tier ?? 0;
  const funded=(camp,build)=>{
    const cost=recipe(build);
    return camp.store.wood>=cost.cost && camp.store.stone>=(cost.stone ?? 0) && camp.store.iron>=(cost.iron ?? 0);
  };
  // In v13 the material flag reserves supplies at pickup; the leading builder's
  // carryMaterials flag distinguishes transport until the first real work tick.
  // Older saves with positive progress already have an established worksite.
  function projectMaterialsOnSite(world,camp){
    const build=camp?.project;
    if(!build)return false;
    if(build.progress>0)return true;
    if(!build.materials)return false;
    const lead=personAt(world,build.worker);
    return !(lead?.task?.type==='build'&&lead.task.target===build.p&&lead.task.carryMaterials);
  }
  function refundProject(camp,build){
    const cost=recipe(build);
    if(!cost)return;
    camp.store.wood+=cost.cost;
    if(cost.stone)camp.store.stone+=cost.stone;
    if(cost.iron)camp.store.iron+=cost.iron;
    build.materials=false;
  }
  // Observation only: distinguish reserved supplies from materials actually on site.
  function projectStatus(world,camp,people=members(world,camp)){
    const project=camp.project,spec=project&&recipe(project);
    if(!spec)return null;
    const lead=people.find(u=>u.id===project.worker);
    const ready=u=>u.alive && !u.embarked && !u.inCombat && !u.attackTarget && u.insideBuilding==null;
    const crew=people.filter(u=>ready(u)&&u.task?.target===project.p &&
      (u.task.type==='assistBuild' || u.task.type==='build'&&u.id===project.worker));
    const present=crew.filter(u=>u.p===project.p && u.task.cursor>=u.task.path.length);
    const delivered=projectMaterialsOnSite(world,camp);
    const transport=lead && ready(lead)&&!delivered&&lead.task?.type==='build'&&lead.task.target===project.p&&
      Boolean(lead.task.carryMaterials);
    const progress=Math.max(0,Math.min(1,(project.progress||0)/Math.max(1,spec.work)));
    const shortages=project.materials?[]:[['木材','wood',spec.cost],['石料','stone',spec.stone??0],['铁料','iron',spec.iron??0]]
      .filter(([,key,n])=>n>camp.store[key]).map(([label,key,n])=>({label,amount:n-camp.store[key]}));
    const wallPause=fortificationType(project.type)&&fortificationThreatened(world,camp);
    const closingBlocked=project.type==='rampart'&&delivered&&present.some(u=>project.progress+buildEffort(world,u)>=spec.work)&&!wallClosingCrew(world,camp,project);
    const state=wallPause?'战事迫近 · 城防停工':closingBlocked?'等待墙基腾空 · 暂缓合龙':
      transport?(present.length?'材料运送中 · 工人等候':'材料运送中'):present.length&&delivered?'施工中':progress>0?'等待工人续建':
      delivered?'材料已备，等待工人':shortages.length?'等待材料':lead&&ready(lead)&&lead.task?.type==='pickup'?'工人正在取料':'等待工人';
    return {progress,delivered,transport:Boolean(transport),shortages,crew,present,state};
  }
  const BLOODLINES = {
    conquest: { name:'霸王血脉', text:'近战伤害提高 9%，击退提高 20%。' },
    craft: { name:'巧匠传人', text:'采集和建造工作效率提高 15%。' },
    command: { name:'将门之后', text:'生命上限提高 8%，选入常备军的权重提高。' }
  };
  const talentText = { '巧手': '伐木产量增加 20%。', '识果': '采集食物产量增加 20%。', '耐劳': '执行工作时效率增加 12%。', '巧居': '实际入住的木屋增加 1 张床，同屋同档至多生效一次。', '熟悉物产': '采集食物产量增加 50%。', '巧作': '建造速度增加 30%。', '治水营田': '在田地劳动时产量增加 75%。', '随行参谋': '智力较高，可帮助附近的项羽解除负面效果。', '百工巧作': '建造速度增加 65%。', '霸王之勇': '近战伤害增加 20%。', '孤军冒进': '附近没有智力至少 8 的同部落成员时，生命恢复减半。', '千古一帝': '声望获取增加 50%，上限为 2000。', '营造法度': '同部落每栋木屋增加 1 张床，最多计入三名携带者。', '求知': '智力成长上限较高。' };

  talentText['渠田传习'] = '在本聚落参与日常建设时，本地农田每日长势提升 25%。多名携带者的效果不叠加。';
  talentText['纺具改良'] = '在本聚落时，最早建成的三栋木屋各增加 1 张床。可与巧居同时生效。';
  talentText['善猎'] = '具备狩猎专长，部落有猎物时会优先外出捕猎获取肉食。';

  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x21f0aaad);
    n = Math.imul(n ^ (n >>> 15), 0x735a2d97);
    return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
  }
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const lerp = (a, b, t) => a + (b - a) * t;
  const index = (x, y) => y * WIDTH + x;
  const xOf = p => p % WIDTH;
  const yOf = p => Math.floor(p / WIDTH);
  const tileDistances = Float64Array.from({length:WIDTH*HEIGHT},(_,p)=>Math.hypot(xOf(p),yOf(p)));
  function distance(a,b) {
    const dx = Math.abs(xOf(a)-xOf(b)), dy = Math.abs(yOf(a)-yOf(b));
    return tileDistances[dy*WIDTH+dx] ?? Math.hypot(dx,dy);
  }
  function random(world) { return hash(world.seed + Math.imul(++world.randomCounter, 15485863)); }
  const dayOf = world => Math.floor(world.tick / DAY);
  const CHILD_GROWTH = 2.5;
  const ageOf = (world, unit) => {
    if (unit.deathAge != null) return unit.deathAge;
    const elapsed = Math.max(0, (world.tick - unit.joinDay * DAY) / (DAY * YEAR));
    if (unit.startAge >= 18) return unit.startAge + Math.floor(elapsed);
    const youthSpan = (18 - unit.startAge) / CHILD_GROWTH;
    return elapsed < youthSpan ? unit.startAge + Math.floor(elapsed * CHILD_GROWTH) : 18 + Math.floor(elapsed - youthSpan);
  };
  const baseline = (world, unit) => ageOf(world, unit) < 10 ? 0.56 : ageOf(world, unit) < 18 ? 0.72 : 1;
  const productivity = (world, unit) => ageOf(world, unit) < 10 ? 0.5 : ageOf(world, unit) < 18 ? 0.8 : 1;
  const isWater = type => type === T.sea || type === T.shallow || type === T.ford;
  const isWalkable = (map,p) => Number.isInteger(p) && p >= 0 && p < map.tiles.length &&
    (map.tiles[p] === T.ford || !isWater(map.tiles[p]) && map.tiles[p] !== T.rock);

  function noise(seed, x, y, scale) {
    const gx = Math.floor(x / scale), gy = Math.floor(y / scale);
    const dx = x / scale - gx, dy = y / scale - gy;
    const f = (a, b) => hash(seed + a * 14813 + b * 7919);
    const sx = dx * dx * (3 - 2 * dx), sy = dy * dy * (3 - 2 * dy);
    return lerp(lerp(f(gx, gy), f(gx + 1, gy), sx), lerp(f(gx, gy + 1), f(gx + 1, gy + 1), sx), sy);
  }

  const FORD = index(60,43), FORD_GUARD = 'ford:main';
  const fordLandings = [index(46,43),index(74,43)];
  const mineralGround=(map,p)=>map.tiles[p]===T.hill || neighbors(p).some(q=>map.tiles[q]===T.rock);

  // Keep orthogonal routes around each proposed ridge tile. A narrowing may end
  // in a pass, but can never cut an existing dry-land connection.
  function ridgeCanClose(map,p) {
    const ring=[p-WIDTH-1,p-WIDTH,p-WIDTH+1,p+1,p+WIDTH+1,p+WIDTH,p+WIDTH-1,p-1];
    const open=ring.map(q=>dryLand(map,q));
    const first=open.findIndex((value,i)=>value && i%2===1);
    if (first<0) return false;
    const reachable=new Set([first]);
    for (const step of [-1,1]) for (let i=1;i<8;i++) {
      const side=(first+i*step+8)%8;
      if (!open[side]) break;
      reachable.add(side);
    }
    return open.every((value,i)=>!value || i%2===0 || reachable.has(i));
  }

  function removeLooseRock(tiles,ridgeTiles) {
    const seen=new Uint8Array(tiles.length);
    for (const [start] of ridgeTiles) {
      if (seen[start] || tiles[start]!==T.rock) continue;
      const group=[start];
      seen[start]=1;
      for (let i=0;i<group.length;i++) for (const next of neighbors(group[i])) {
        if (!seen[next] && tiles[next]===T.rock) { seen[next]=1;group.push(next); }
      }
      if (group.length<4) for (const p of group) tiles[p]=T.hill;
    }
  }

  const sandboxMaps = new WeakSet();

  function hasAdjacentWood(map,p) {
    const px=xOf(p),py=yOf(p);
    for(let y=Math.max(0,py-1);y<=Math.min(HEIGHT-1,py+1);y++)
      for(let x=Math.max(0,px-1);x<=Math.min(WIDTH-1,px+1);x++){
        const q=index(x,y);
        if(q!==p && map.resource[q]===RESOURCE.wood) return true;
      }
    return false;
  }

  function plantForestWood(map,p,capacity) {
    if(map.tiles[p]!==T.forest || map.resource[p] || map.treeStage?.[p] || map.road?.[p] ||
        map.fire?.[p] || map.burnt?.[p] || hasAdjacentWood(map,p))return false;
    map.resource[p]=RESOURCE.wood;
    map.capacity[p]=map.stock[p]=clamp(capacity,4,7);
    return true;
  }

  function seedForest(map,seed,ford) {
    const candidates=[];
    let forest=0;
    for(let p=0;p<map.tiles.length;p++)if(map.tiles[p]===T.forest){
      forest++;
      if(map.resource[p] || ford && fordLandings.includes(p))continue;
      const x=xOf(p), y=yOf(p);
      // Low-frequency organic grove clustering so forests form natural patches and clearings.
      const grove=noise(seed+1301,x,y,11)*.65+noise(seed+2719,x,y,5)*.35;
      const jitter=hash(seed+p*491+317);
      candidates.push([p,grove+jitter*.32,jitter]);
    }
    const goal=Math.floor(forest*.135);
    let planted=0;
    candidates.sort((a,b)=>b[1]-a[1]);
    for(const [p,,roll] of candidates){
      if(planted>=goal)return;
      const basin=ford && xOf(p)>=34 && xOf(p)<=86 && yOf(p)>=32 && yOf(p)<=54;
      const capacity=basin?5+Math.floor(roll*3):4+Math.floor(roll*2);
      if(plantForestWood(map,p,capacity))planted++;
    }
  }

  function makeMap(seed, scenario = null) {
    const ford = scenario === 'ford';
    const size = WIDTH * HEIGHT;
    const tiles = new Uint8Array(size), resource = new Uint8Array(size), stock = new Float32Array(size), capacity = new Uint8Array(size);
    const ellipse = (x, y, cx, cy, rx, ry) => 1 - Math.hypot((x - cx) / rx, (y - cy) / ry);
    const coast = new Float32Array(size);
    const ridgeTiles=[];
    const ridges=scenario==='islands' ? [[30,29,15],[83,25,15],[119,29,12],[60,71,13],
      [104,81,17],[30,82,10],[142,70,10]] : [[34,50,17],[82,23,25],[137,39,10],[71,94,17],[109,65,8]];
    for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
      const p = index(x, y), sample = x < 124 && y < 86 ? x + y * 124 : p + 20_000;
      const main = Math.max(ellipse(x,y,34,30,29,24), ellipse(x,y,71,28,36,23), ellipse(x,y,38,55,33,24), ellipse(x,y,70,54,26,21));
      const island = Math.max(ellipse(x,y,108,65,11,14), ellipse(x,y,104,55,9,7), ellipse(x,y,106,14,6,5), ellipse(x,y,18,76,8,6));
      const outer = Math.max(ellipse(x,y,139,38,16,22),ellipse(x,y,124,89,15,11),ellipse(x,y,71,94,26,11),ellipse(x,y,29,97,13,9));
      const chain = Math.max(ellipse(x,y,30,29,22,19),ellipse(x,y,83,25,21,14),ellipse(x,y,119,29,18,17),
        ellipse(x,y,60,71,20,19),ellipse(x,y,104,81,24,17),ellipse(x,y,30,82,14,17),ellipse(x,y,142,70,13,21));
      coast[p] = (scenario === 'islands' ? chain : Math.max(main,island,outer)) + (noise(seed + 5, x, y, 10) - 0.5) * 0.41 + (noise(seed + 31, x, y, 4) - 0.5) * 0.13;
      if (ford && x >= 59 && x <= 61) {
        if (y === 43) tiles[p] = T.ford;
        continue;
      }
      const basin = ford && x >= 34 && x <= 86 && y >= 32 && y <= 54;
      if (basin) coast[p] = Math.max(coast[p],.2);
      if (coast[p] < 0.025) { if (coast[p] >= -.075) tiles[p] = T.shallow; continue; }
      const river = 57 + Math.sin((y - 11) / 9) * 7 + (y - 42) * 0.11;
      if (!ford && scenario !== 'islands' && Math.abs(x - river) < 1.45 && x > 48 && x < 68) {
        tiles[p] = Math.abs(y - 24) < 2 || Math.abs(y - 59) < 2 ? T.ford : T.shallow;
        continue;
      }
      let ridge=Infinity;
      if (!basin && coast[p]>=.18 && x>0 && y>0 && x<WIDTH-1 && y<HEIGHT-1) {
        for (const [cx,cy,span] of ridges) if (Math.abs(x-cx)<span) {
          const line=cy+Math.sin((x-cx)/6+hash(seed+cx)*5)*3+(x-cx)*.16;
          ridge=Math.min(ridge,Math.abs(y-line)+Math.abs(x-cx)/span*2+noise(seed+247,x,y,5));
        }
      }
      const forest = noise(seed + 617, x, y, 7) * 0.8 + hash(seed + sample * 17) * 0.2;
      tiles[p] = coast[p] < 0.1 ? T.sand : ridge<5.5 ? T.hill :
        forest > 0.55 ? T.forest : forest < 0.35 ? T.meadow : T.grass;
      if (ridge<2.4) ridgeTiles.push([p,ridge]);
      const sprout = hash(seed + sample * 293);
      const adjFood = (x > 0 && resource[p - 1] === RESOURCE.food) || (y > 0 && resource[p - WIDTH] === RESOURCE.food);
      if (basin) {
        const west = x < 59;
        const landing = fordLandings.includes(p);
        tiles[p] = !landing && forest > (west ? .56 : .43) ? T.forest : T.grass;
        if (!landing && !adjFood && sprout < (west ? .095 : .048)) { resource[p] = RESOURCE.food; capacity[p] = 16; }
      }
      else if ([T.grass,T.meadow,T.forest].includes(tiles[p]) && !adjFood && sprout > 0.918) {
        resource[p] = RESOURCE.food;
        capacity[p] = 15 + Math.floor(hash(seed + sample * 509) * 3);
      }
      stock[p] = capacity[p];
    }
    const deposits = [];
    const terrain={tiles};
    ridgeTiles.sort((a,b)=>a[1]-b[1]);
    for (const [p] of ridgeTiles) if (!neighbors(p).some(q=>tiles[q]===T.ford) && ridgeCanClose(terrain,p)) tiles[p]=T.rock;
    removeLooseRock(tiles,ridgeTiles);
    const map={ tiles, resource, capacity, stock, coast, deposits, road:new Uint8Array(size), treeStage:new Uint8Array(size), revision:0 };
    seedForest(map,seed,ford);
    for (let p = 0; p < size; p++) {
      if (resource[p] || ford && fordLandings.includes(p) || ![T.grass,T.forest,T.meadow,T.hill].includes(tiles[p])) continue;
      const x = xOf(p), y = yOf(p);
      // Prevent consecutive horizontal/vertical ore rows on hills
      if ((x > 0 && resource[p - 1] >= RESOURCE.stone) || (y > 0 && resource[p - WIDTH] >= RESOURCE.stone)) continue;
      const sample = x < 124 && y < 86 ? x + y * 124 : p + 20_000;
      const roll = hash(seed + sample * 367 + 18711);
      const mineral=mineralGround(terrain,p);
      const ironChance = ford && x >= 63 && x <= 87 ? .032 : mineral ? .078 : .004;
      let candidate = 0;
      if (roll < ironChance) candidate = RESOURCE.iron;
      else if (roll > (mineral ? .825 : .982)) candidate = RESOURCE.stone;
      else if (mineral && roll < ironChance+.018) candidate = RESOURCE.gold;
      if (candidate) {
        // Also avoid tight diagonal chains of the exact same ore type
        const sameDiag = (x > 0 && y > 0 && resource[p - WIDTH - 1] === candidate) ||
          (x + 1 < WIDTH && y > 0 && resource[p - WIDTH + 1] === candidate);
        if (sameDiag && hash(seed + sample * 829) < .7) continue;
        resource[p] = candidate;
        stock[p] = capacity[p] = candidate === RESOURCE.iron ? 36 : candidate === RESOURCE.gold ? 20 : 50;
        deposits.push(p);
      }
    }
    sandboxMaps.add(map);
    return map;
  }

  function create(seed = DEFAULT_SEED, scenario = null, terrain = null) {
    kingdoms??=root.ShanheKingdoms;
    sandbox??=root.ShanheSandbox;
    living??=root.ShanheLiving;
    conflict??=root.ShanheWorldConflict;
    const ford = scenario === 'ford' ? { p: FORD, owner: null, stage: 'neutral', trades: 0 } : null;
    const world={ seed, scenario:scenario ?? 'continent', tick: 0, randomCounter: 0, nextUnit: 1, nextCamp: 1, nextCard: 1, level: 1, tickets: 50, drawCount: 0,
      economy: createEconomy(50),
      units: [], cards: [], camps: [], tribes: {}, clans:{}, nextClan:1, nextGear:1, pairs: [], events: [], expeditions: [], nextTrip: 1, ironRevealed: false, packs: [],
      tree: null, fruits: [], relations: {}, quarrels: [], raids: [], recruits: [], warClock: 0, ford,
      laws:{ ...DEFAULT_LAWS }, zones:Array(WIDTH*HEIGHT/64).fill(0), zoneCamps:Array(WIDTH*HEIGHT/64).fill(0), boats:[], nextBoat:1, plots:{}, history:[], discoveries:{ kingdoms:[], population:0, generation:0 },
      animals:[],nextAnimal:1,thrownItems:[],felledTrees:[],ruins:[],
      milestones: { births: 0, deaths: 0, cropHarvests: 0, camps: 0, house: false, field: false, trips: 0 }, map: terrain ?? makeMap(seed,scenario) };
    world.map.road??=new Uint8Array(WIDTH*HEIGHT);
    world.map.treeStage??=new Uint8Array(WIDTH*HEIGHT);
    if(!terrain)living.populate(world);
    return world;
  }

  // Optional archive in v13: keep the opening, the latest city changes, and the recorded ending.
  function appendWarRecord(world,event,meta) {
    if(!meta)return;
    if(meta.skip){event.warRecordId=null;return;}
    if(!Array.isArray(world.warArchive))world.warArchive=[];
    const books=world.warArchive;
    let book=books.find(x=>x?.id===meta.id && Array.isArray(x.rows));
    if(!book){
      book={id:meta.id,sides:meta.sides,rows:[],captures:0,omitted:0,opening:false,ending:null};
      books.push(book);
    }
    event.warRecordId=meta.id;
    const {sequence,tick,type,message,at,unit}=event;
    const row={sequence,tick,type,message,at,unit};
    if(Number.isSafeInteger(meta.breachCamp)){
      row.breachCamp=meta.breachCamp;
      if(!Array.isArray(book.breachCities))book.breachCities=[];
      if(!book.breachCities.includes(meta.breachCamp))book.breachCities.push(meta.breachCamp);
    }
    book.rows.push(row);
    book.last=sequence;
    if(type==='开战')book.opening=true;
    if(type==='占领')book.captures++;
    if(meta.ending)book.ending=meta.ending;
    if(book.rows.length>24){
      const minor=book.rows.findIndex(row=>row.type==='迫退'||row.type==='临阵脱逃'||row.type==='整军撤退');
      // Prefer to retain each city's first actual breach and the opening.
      // If the book contains only milestones, retain the earliest breach
      // and newest ones; the city ledger still prevents a duplicate.
      let drop=minor;
      if(drop<0&&book.rows.some(r=>Number.isSafeInteger(r.breachCamp))){
        drop=book.rows.findIndex((r,i)=>i<book.rows.length-1&&r.type!=='开战'&&!Number.isSafeInteger(r.breachCamp));
        if(drop<0){
          const breaches=book.rows.map((r,i)=>Number.isSafeInteger(r.breachCamp)?i:-1).filter(i=>i>=0);
          drop=breaches.find(i=>i!==breaches[0]&&i<book.rows.length-1)??(book.opening?1:0);
        }
      }
      book.rows.splice(drop<0?(book.opening?1:0):drop,1);
      book.omitted++;
    }
    if(books.length>48){
      const ended=books.filter(b=>b?.ending && b!==book).sort((a,b)=>a.last-b.last)[0];
      const oldest=ended??books.find(b=>b!==book);
      if(oldest)books.splice(books.indexOf(oldest),1);
    }
  }

  function log(world, type, message, at = null, unit = null, wasLeader = false, warRecord = null) {
    const kingdom = ['定居','建国','领袖','结盟','开战','备战','停战','破阵','城防破口','迫退','临阵脱逃','整军撤退','自治','威胁','争议','独立','占领','毁灭','灭国','拓疆','通航','突围','谋划','接旗','军旗失落','登陆','归港','码头','造船','远航','拓荒','名器','氏族','继位','易姓'].includes(type);
    const person = personAt(world,unit);
    const favorite = Boolean(person?.favorite);
    const life = ['出生','逝世','阵亡'].includes(type);
    const notable = life && (wasLeader || favorite || Boolean(person?.legend) ||
      (unit != null && world.camps.some(camp => camp.leader === unit)));
    const event = { tick:world.tick, type,message,at,unit,kingdom,favorite, sequence:world.eventSequence = (world.eventSequence ?? 0) + 1 };
    appendWarRecord(world,event,warRecord);
    world.events.unshift(event);
    if (world.events.length > 150) world.events.length = 150;
    const firstRescue = type === '救火' && !world.history.some(entry => entry.type === '救火');
    if (life ? notable : kingdom || firstRescue || favorite && type !== '救火' || ['天命','里程碑奖励','黄金果','星标','战功','弑君'].includes(type)) {
      world.history.unshift(event);
      if (world.history.length > 600) world.history.length = 600;
    }
    achOnLog(type, message);
  }

  const ACHIEVEMENT_STORAGE_KEY = 'shanhe-achievements-v1';
  const ACHIEVEMENT_CATEGORIES = [
    { id: 'all', label: '全部功业' },
    { id: 'gacha', label: '抽卡与气运' },
    { id: 'collection', label: '图鉴与轮回' },
    { id: 'civilization', label: '文明与建设' },
    { id: 'lineage', label: '繁衍与血脉' },
    { id: 'world', label: '大世界奇观' },
  ];
  const RARE_AWAKEN_SKILLS = ['治水营田', '渠田传习', '营造法度', '百工巧作', '纺具改良', '霸王之勇'];

  const ACHIEVEMENTS = [
    // 一、抽卡与气运（20 项，185 古玉）
    { id: 'gacha_draws_10', cat: 'gacha', name: '初展史卷', desc: '累计翻阅山河史书 10 抽', reward: 3, goal: 10, stat: 'totalDraws' },
    { id: 'gacha_draws_50', cat: 'gacha', name: '手不释卷', desc: '累计翻阅山河史书 50 抽', reward: 5, goal: 50, stat: 'totalDraws' },
    { id: 'gacha_draws_150', cat: 'gacha', name: '博览群史', desc: '累计翻阅山河史书 150 抽', reward: 8, goal: 150, stat: 'totalDraws' },
    { id: 'gacha_draws_500', cat: 'gacha', name: '万卷藏锋', desc: '累计翻阅山河史书 500 抽', reward: 12, goal: 500, stat: 'totalDraws' },
    { id: 'gacha_draws_1500', cat: 'gacha', name: '史海浩瀚', desc: '累计翻阅山河史书 1500 抽', reward: 20, goal: 1500, stat: 'totalDraws' },
    { id: 'gacha_jade_10', cat: 'gacha', name: '初试秘卷', desc: '古玉秘卷累计翻阅 10 抽', reward: 5, goal: 10, stat: 'jadeDraws' },
    { id: 'gacha_jade_50', cat: 'gacha', name: '玉简长明', desc: '古玉秘卷累计翻阅 50 抽', reward: 10, goal: 50, stat: 'jadeDraws' },
    { id: 'gacha_jade_150', cat: 'gacha', name: '天府秘藏', desc: '古玉秘卷累计翻阅 150 抽', reward: 20, goal: 150, stat: 'jadeDraws' },
    { id: 'gacha_pity_1', cat: 'gacha', name: '初启礼卷', desc: '首次开启保底礼卷', reward: 5, goal: 1, stat: 'pityOpens' },
    { id: 'gacha_pity_10', cat: 'gacha', name: '礼卷纷呈', desc: '累计开启 10 次保底礼卷', reward: 10, goal: 10, stat: 'pityOpens' },
    { id: 'gacha_pity_ssr', cat: 'gacha', name: '名臣降世', desc: '开启 1 次「随机 SSR 包」', reward: 5, goal: 1, stat: 'pitySsrOpens' },
    { id: 'gacha_pity_ur', cat: 'gacha', name: '天命降临', desc: '开启 1 次「随机 UR 包」', reward: 10, goal: 1, stat: 'pityUrOpens' },
    { id: 'gacha_lucky_normal_ssr', cat: 'gacha', name: '紫气东来', desc: '在普通金币卷中直出 1 张 SSR', reward: 8, goal: 1, stat: 'normalRawSsr' },
    { id: 'gacha_lucky_raw_ur', cat: 'gacha', name: '金光破晓', desc: '在非保底卡池中直出 1 张 UR', reward: 12, goal: 1, stat: 'rawUr' },
    { id: 'gacha_multi_gold', cat: 'gacha', name: '一发入魂', desc: '单次十连内同时抽出至少 2 张 SSR/UR', reward: 12, goal: 1, stat: 'multiGoldTen' },
    { id: 'gacha_no_n_ten', cat: 'gacha', name: '满堂华彩', desc: '单次十连零 N 卡且至少 3 张 SR 及以上', reward: 8, goal: 1, stat: 'noNTen' },
    { id: 'gacha_n_streak_10', cat: 'gacha', name: '纯黑非酋', desc: '连续 10 抽全部抽出 N 卡', reward: 5, goal: 10, stat: 'maxNStreak' },
    { id: 'gacha_n_streak_20', cat: 'gacha', name: '极黑非酋', desc: '连续 20 抽全部抽出 N 卡', reward: 12, goal: 20, stat: 'maxNStreak' },
    { id: 'gacha_dup_1', cat: 'gacha', name: '名士重逢', desc: '首次触发重复名士返还古玉', reward: 5, goal: 1, stat: 'dupRefunds' },
    { id: 'gacha_dup_10', cat: 'gacha', name: '故人频归', desc: '累计触发 10 次重复名士返还古玉', reward: 10, goal: 10, stat: 'dupRefunds' },

    // 二、史书图鉴与轮回（16 项，170 古玉）
    { id: 'col_hist_5', cat: 'collection', name: '青史初识', desc: '史书图鉴累计收录 5 位历史名士', reward: 4, goal: 5, value: s => s.collectedIds.length },
    { id: 'col_hist_20', cat: 'collection', name: '群贤毕至', desc: '史书图鉴累计收录 20 位历史名士', reward: 6, goal: 20, value: s => s.collectedIds.length },
    { id: 'col_hist_60', cat: 'collection', name: '星河璀璨', desc: '史书图鉴累计收录 60 位历史名士', reward: 10, goal: 60, value: s => s.collectedIds.length },
    { id: 'col_hist_150', cat: 'collection', name: '百代名流', desc: '史书图鉴累计收录 150 位历史名士', reward: 16, goal: 150, value: s => s.collectedIds.length },
    { id: 'col_hist_400', cat: 'collection', name: '千秋万象', desc: '史书图鉴累计收录 400 位历史名士', reward: 24, goal: 400, value: s => s.collectedIds.length },
    { id: 'col_ssr_1', cat: 'collection', name: '初得名臣', desc: '图鉴收录 1 位 SSR 名士', reward: 5, goal: 1, value: s => s.collectedSsrIds.length },
    { id: 'col_ssr_10', cat: 'collection', name: '名将云集', desc: '图鉴收录 10 位不同 SSR 名士', reward: 12, goal: 10, value: s => s.collectedSsrIds.length },
    { id: 'col_ur_1', cat: 'collection', name: '初见天命', desc: '图鉴收录 1 位 UR 名士', reward: 10, goal: 1, value: s => s.collectedUrIds.length },
    { id: 'col_ur_5', cat: 'collection', name: '帝王将相', desc: '图鉴收录 5 位不同 UR 名士', reward: 20, goal: 5, value: s => s.collectedUrIds.length },
    { id: 'col_region_3', cat: 'collection', name: '行遍九州', desc: '收录来自至少 3 个大区的历史名士', reward: 6, goal: 3, value: s => s.collectedRegions.length },
    { id: 'col_region_6', cat: 'collection', name: '环宇通史', desc: '集齐全部 6 大地域历史名士', reward: 15, goal: 6, value: s => s.collectedRegions.length },
    { id: 'col_era_3', cat: 'collection', name: '古今贯通', desc: '收录来自至少 3 个不同时代的名士', reward: 8, goal: 3, value: s => s.collectedEras.length },
    { id: 'col_deploy_10', cat: 'collection', name: '初入尘寰', desc: '累计向大世界投放 10 张人物卡', reward: 3, goal: 10, stat: 'totalDeploys' },
    { id: 'col_deploy_100', cat: 'collection', name: '百人入世', desc: '累计向大世界投放 100 张人物卡', reward: 8, goal: 100, stat: 'totalDeploys' },
    { id: 'col_reinc_1', cat: 'collection', name: '再世为人', desc: '召唤 1 位第 2 轮回及以上历史名士', reward: 8, goal: 1, stat: 'reincarnationDraws' },
    { id: 'col_reinc_5', cat: 'collection', name: '三生三世', desc: '累计触发 5 次名士轮回或单人达第 3 轮回', reward: 15, goal: 5, value: s => s.maxReincarnation >= 3 ? 5 : s.reincarnationDraws },

    // 三、文明演进与建设（16 项，133 古玉）
    { id: 'civ_camp_1', cat: 'civilization', name: '薪火初燃', desc: '建立首个定居聚落', reward: 4, goal: 1, stat: 'maxCamps' },
    { id: 'civ_lv2', cat: 'civilization', name: '农耕铁器', desc: '任意聚落升至 2 级', reward: 4, goal: 2, stat: 'maxTribeLevel' },
    { id: 'civ_lv3', cat: 'civilization', name: '工坊商路', desc: '任意聚落升至 3 级', reward: 6, goal: 3, stat: 'maxTribeLevel' },
    { id: 'civ_lv4', cat: 'civilization', name: '粮仓坚壁', desc: '任意聚落升至 4 级', reward: 8, goal: 4, stat: 'maxTribeLevel' },
    { id: 'civ_lv5', cat: 'civilization', name: '王城初立', desc: '任意聚落升至 5 级', reward: 10, goal: 5, stat: 'maxTribeLevel' },
    { id: 'civ_lv6', cat: 'civilization', name: '文明极盛', desc: '任意聚落使用黄金果登顶 6 级', reward: 15, goal: 6, stat: 'maxTribeLevel' },
    { id: 'civ_kingdom_1', cat: 'civilization', name: '首建王国', desc: '世界诞生第 1 座王国', reward: 6, goal: 1, stat: 'maxKingdoms' },
    { id: 'civ_kingdom_2', cat: 'civilization', name: '双雄并立', desc: '同世同时存在 2 座王国', reward: 10, goal: 2, stat: 'maxKingdoms' },
    { id: 'civ_kingdom_4', cat: 'civilization', name: '群雄逐鹿', desc: '同世同时存在 4 座王国', reward: 15, goal: 4, stat: 'maxKingdoms' },
    { id: 'civ_house_field', cat: 'civilization', name: '安居乐业', desc: '同世建成首栋木屋与农田', reward: 3, goal: 1, stat: 'houseAndField' },
    { id: 'civ_stone_tool', cat: 'civilization', name: '石器初成', desc: '聚落居民制成首把石器', reward: 3, goal: 1, stat: 'stoneTools' },
    { id: 'civ_iron_fitting', cat: 'civilization', name: '百炼成钢', desc: '聚落锻造出首件铁件', reward: 5, goal: 1, stat: 'ironFittings' },
    { id: 'civ_capital', cat: 'civilization', name: '石城雄峙', desc: '聚落建成石制主城', reward: 10, goal: 1, stat: 'capitalsBuilt' },
    { id: 'civ_buildings_50', cat: 'civilization', name: '大兴土木', desc: '跨档累计建成或升级 50 座建筑', reward: 10, goal: 50, stat: 'buildingsBuilt' },
    { id: 'civ_pop_50', cat: 'civilization', name: '人丁兴旺', desc: '同世在世人口达到 50 人', reward: 8, goal: 50, stat: 'maxPopulation' },
    { id: 'civ_pop_120', cat: 'civilization', name: '盛世宏图', desc: '同世在世人口达到 120 人', reward: 16, goal: 120, stat: 'maxPopulation' },

    // 四、繁衍与血脉演化（14 项，215 古玉）
    { id: 'lin_birth_1', cat: 'lineage', name: '初闻啼哭', desc: '迎来第 1 位自然繁衍新生儿', reward: 3, goal: 1, stat: 'totalBirths' },
    { id: 'lin_birth_25', cat: 'lineage', name: '瓜瓞绵绵', desc: '跨档累计迎来 25 位自然新生儿', reward: 6, goal: 25, stat: 'totalBirths' },
    { id: 'lin_birth_150', cat: 'lineage', name: '宗族繁盛', desc: '跨档累计迎来 150 位自然新生儿', reward: 12, goal: 150, stat: 'totalBirths' },
    { id: 'lin_birth_600', cat: 'lineage', name: '生生不息', desc: '跨档累计迎来 600 位自然新生儿', reward: 20, goal: 600, stat: 'totalBirths' },
    { id: 'lin_pairs_10', cat: 'lineage', name: '百年好合', desc: '单世促成至少 10 对伴侣结亲', reward: 5, goal: 10, stat: 'maxPairs' },
    { id: 'lin_gen_5', cat: 'lineage', name: '五世同堂', desc: '自然繁衍诞生第 5 代后代', reward: 10, goal: 5, stat: 'maxGeneration' },
    { id: 'lin_gen_10', cat: 'lineage', name: '十代世家', desc: '自然繁衍诞生第 10 代后代', reward: 18, goal: 10, stat: 'maxGeneration' },
    { id: 'lin_blood_1', cat: 'lineage', name: '血脉初醒', desc: '自然繁衍首次继承名士血脉', reward: 6, goal: 1, stat: 'lineageBirths' },
    { id: 'lin_blood_3types', cat: 'lineage', name: '三脉齐聚', desc: '累计见证霸王血脉、巧匠传人、将门之后 3 种传承', reward: 15, goal: 3, value: s => s.lineageTypes.length },
    { id: 'lin_blood_gen3', cat: 'lineage', name: '世胄绵延', desc: '诞生第 3 代及以上血脉继承者', reward: 15, goal: 3, stat: 'maxLineageGen' },
    { id: 'lin_rare_skill_1', cat: 'lineage', name: '奇能初现', desc: '自然繁衍首次觉醒高阶稀有技能（治水营田/百工巧作等）', reward: 20, goal: 1, stat: 'rareSkillBirths' },
    { id: 'lin_rare_skill_5', cat: 'lineage', name: '绝艺传承', desc: '跨档累计自然觉醒 5 次高阶稀有技能', reward: 25, goal: 5, stat: 'rareSkillBirths' },
    { id: 'lin_prodigy_ssr', cat: 'lineage', name: '天纵奇才', desc: '自然繁衍诞生 1 位天生 SSR 后代（极小概率）', reward: 25, goal: 1, stat: 'prodigySsrBirths' },
    { id: 'lin_miracle_child', cat: 'lineage', name: '旷世神童', desc: '自然繁衍诞生天生 SSR 且带稀有技能，或六维全优后代', reward: 35, goal: 1, stat: 'miracleBirths' },

    // 五、大世界奇观与征伐（14 项，137 古玉）
    { id: 'wld_survey', cat: 'world', name: '陆路踏勘', desc: '探路者带回首处可拓荒地点', reward: 3, goal: 1, stat: 'surveys' },
    { id: 'wld_branch_camp', cat: 'world', name: '开枝散叶', desc: '拓荒队成功建立分城', reward: 8, goal: 1, stat: 'branchCamps' },
    { id: 'wld_ford_trade', cat: 'world', name: '渡口通商', desc: '两岸聚落首次在渡口易货通商', reward: 8, goal: 1, stat: 'fordTrades' },
    { id: 'wld_overseas', cat: 'world', name: '跨海通航', desc: '两个王国建立跨海外交往来', reward: 10, goal: 1, stat: 'overseasLinks' },
    { id: 'wld_trades_20', cat: 'world', name: '四海商旅', desc: '跨档累计完成 20 次行旅易货或补给', reward: 10, goal: 20, stat: 'tradeDeliveries' },
    { id: 'wld_tree_ripe', cat: 'world', name: '圣树结实', desc: '见证黄金之树结出黄金果', reward: 5, goal: 1, stat: 'fruitsRipened' },
    { id: 'wld_fruit_1', cat: 'world', name: '初尝仙果', desc: '首次见证聚落夺得黄金果', reward: 10, goal: 1, stat: 'fruitsWon' },
    { id: 'wld_fruit_3', cat: 'world', name: '三度问鼎', desc: '跨档累计见证 3 次黄金果归属', reward: 18, goal: 3, stat: 'fruitsWon' },
    { id: 'wld_renown_500', cat: 'world', name: '名扬四海', desc: '出现声望达到 500 的人物', reward: 8, goal: 500, stat: 'maxRenown' },
    { id: 'wld_renown_1200', cat: 'world', name: '千古留名', desc: '出现声望达到 1200 的传奇人物', reward: 15, goal: 1200, stat: 'maxRenown' },
    { id: 'wld_age_80', cat: 'world', name: '期颐之寿', desc: '出现寿龄达到 80 岁的高寿人物', reward: 10, goal: 80, stat: 'maxAge' },
    { id: 'wld_kills_5', cat: 'world', name: '战功赫赫', desc: '出现累计击败 5 名对手的战将', reward: 12, goal: 5, stat: 'maxKills' },
    { id: 'wld_firefight', cat: 'world', name: '烈火英雄', desc: '聚落居民成功扑灭城中火灾', reward: 8, goal: 1, stat: 'firesPutOut' },
    { id: 'wld_rebuild', cat: 'world', name: '浴火重生', desc: '聚落在原址修复被毁建筑', reward: 12, goal: 1, stat: 'rebuilds' },
  ];

  let achCustomStorage = null;
  let achCache = null;
  const achNoticeQueue = [];

  function defaultAchStats() {
    return {
      totalDraws: 0, jadeDraws: 0, pityOpens: 0, pitySsrOpens: 0, pityUrOpens: 0,
      normalRawSsr: 0, rawUr: 0, multiGoldTen: 0, noNTen: 0, nStreak: 0, maxNStreak: 0,
      dupRefunds: 0, totalDeploys: 0, reincarnationDraws: 0, maxReincarnation: 0,
      collectedIds: [], collectedSsrIds: [], collectedUrIds: [], collectedRegions: [], collectedEras: [],
      maxCamps: 0, maxTribeLevel: 1, maxKingdoms: 0, houseAndField: 0, stoneTools: 0,
      ironFittings: 0, capitalsBuilt: 0, buildingsBuilt: 0, maxPopulation: 0,
      totalBirths: 0, maxPairs: 0, maxGeneration: 0, lineageBirths: 0, lineageTypes: [], maxLineageGen: 0,
      rareSkillBirths: 0, prodigySsrBirths: 0, miracleBirths: 0,
      surveys: 0, branchCamps: 0, fordTrades: 0, overseasLinks: 0, tradeDeliveries: 0,
      fruitsRipened: 0, fruitsWon: 0, maxRenown: 0, maxAge: 0, maxKills: 0, firesPutOut: 0, rebuilds: 0,
    };
  }

  function achStorage() {
    if (achCustomStorage) return achCustomStorage;
    try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
  }

  function loadAchState() {
    if (achCache) return achCache;
    const base = { version: 1, unlocked: {}, claimed: {}, stats: defaultAchStats() };
    const store = achStorage();
    if (store) {
      try {
        const raw = store.getItem(ACHIEVEMENT_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            if (parsed.unlocked && typeof parsed.unlocked === 'object') base.unlocked = { ...parsed.unlocked };
            if (parsed.claimed && typeof parsed.claimed === 'object') base.claimed = { ...parsed.claimed };
            if (parsed.stats && typeof parsed.stats === 'object') {
              for (const [k, defVal] of Object.entries(base.stats)) {
                const v = parsed.stats[k];
                if (Array.isArray(defVal)) base.stats[k] = Array.isArray(v) ? [...new Set(v)] : [];
                else if (Number.isFinite(v)) base.stats[k] = v;
              }
            }
          }
        }
      } catch {}
    }
    achCache = base;
    return achCache;
  }

  function saveAchState() {
    if (!achCache) return;
    const store = achStorage();
    if (!store) return;
    try { store.setItem(ACHIEVEMENT_STORAGE_KEY, JSON.stringify(achCache)); } catch {}
  }

  function normalizeMacroRegion(region) {
    if (!region) return null;
    if (['东亚', '东南亚', '大洋洲'].includes(region)) return '东亚';
    if (region === '南亚') return '南亚';
    if (region === '西亚') return '西亚';
    if (['非洲', '北非', '东非', '西非'].includes(region)) return '非洲';
    if (region === '欧洲') return '欧洲';
    if (region === '美洲') return '美洲';
    return null;
  }

  function pushUnique(arr, val) {
    if (val != null && !arr.includes(val)) { arr.push(val); return true; }
    return false;
  }

  function recordCollectedHistorical(stats, hk) {
    if (!hk) return false;
    let changed = pushUnique(stats.collectedIds, hk);
    const rec = root.ShanheCardProvider?.record?.(hk);
    if (rec) {
      if (rec.tier === 'SSR') changed = pushUnique(stats.collectedSsrIds, hk) || changed;
      if (rec.tier === 'UR') changed = pushUnique(stats.collectedUrIds, hk) || changed;
      const macro = normalizeMacroRegion(rec.region);
      if (macro) changed = pushUnique(stats.collectedRegions, macro) || changed;
      if (rec.era) changed = pushUnique(stats.collectedEras, rec.era) || changed;
    }
    return changed;
  }

  function achProgressOf(item, stats) {
    const val = typeof item.value === 'function' ? item.value(stats) : (stats[item.stat] ?? 0);
    return Math.max(0, Number.isFinite(val) ? Math.floor(val) : 0);
  }

  function evaluateAchievements() {
    const state = loadAchState();
    let changed = false;
    const now = Date.now();
    for (const item of ACHIEVEMENTS) {
      if (state.unlocked[item.id]) continue;
      if (achProgressOf(item, state.stats) >= item.goal) {
        state.unlocked[item.id] = now;
        changed = true;
        achNoticeQueue.push({ id: item.id, name: item.name, reward: item.reward, cat: item.cat });
        if (achNoticeQueue.length > 40) achNoticeQueue.shift();
      }
    }
    if (changed) saveAchState();
    return changed;
  }

  function achOnLog(type, message) {
    const state = loadAchState();
    const s = state.stats;
    let dirty = false;
    if (type === '建造') {
      s.buildingsBuilt++; dirty = true;
      if (message.includes('石制主城')) s.capitalsBuilt++;
    } else if (type === '重建') { s.rebuilds++; dirty = true; }
    else if (type === '救火') { s.firesPutOut++; dirty = true; }
    else if (type === '制器') { s.stoneTools++; dirty = true; }
    else if (type === '锻造') { s.ironFittings++; dirty = true; }
    else if (type === '踏勘' && message.includes('可拓荒')) { s.surveys++; dirty = true; }
    else if (type === '拓荒' && message.includes('建立分城')) { s.branchCamps++; dirty = true; }
    else if (type === '渡口' && message.includes('商路开通')) { s.fordTrades++; dirty = true; }
    else if (type === '通航') { s.overseasLinks++; dirty = true; }
    else if (type === '易货' || type === '补给') { s.tradeDeliveries++; dirty = true; }
    else if (type === '黄金之树' && message.includes('已成熟')) { s.fruitsRipened++; dirty = true; }
    if (dirty) {
      if (!evaluateAchievements()) saveAchState();
    }
  }

  function achOnPull(draws, { mode, pityPack }) {
    if (!draws.length) return;
    const state = loadAchState();
    const s = state.stats;
    if (pityPack) {
      s.pityOpens++;
      if (pityPack === 'ssr') s.pitySsrOpens++;
      if (pityPack === 'ur') s.pityUrOpens++;
    } else {
      s.totalDraws += draws.length;
      if (mode === 'jade') s.jadeDraws += draws.length;
    }
    let highCount = 0, nCount = 0, srPlusCount = 0;
    for (const d of draws) {
      const card = d.card;
      if (card.tier === 0) {
        nCount++;
        s.nStreak++;
        if (s.nStreak > s.maxNStreak) s.maxNStreak = s.nStreak;
      } else {
        s.nStreak = 0;
      }
      if (card.tier >= 2) srPlusCount++;
      if (card.tier >= 3) highCount++;
      if (!pityPack) {
        if (mode !== 'jade' && card.tier === 3) s.normalRawSsr++;
        if (card.tier === 4) s.rawUr++;
      }
      if (d.duplicate && d.jadeRefund > 0) s.dupRefunds++;
      if (d.reincarnation >= 2) {
        s.reincarnationDraws++;
        if (d.reincarnation > s.maxReincarnation) s.maxReincarnation = d.reincarnation;
      }
      if (card.historical) recordCollectedHistorical(s, card.historical);
    }
    if (!pityPack && draws.length >= 10) {
      if (highCount >= 2) s.multiGoldTen++;
      if (nCount === 0 && srPlusCount >= 3) s.noNTen++;
    }
    if (!evaluateAchievements()) saveAchState();
  }

  function achOnDeploy() {
    const state = loadAchState();
    state.stats.totalDeploys++;
    if (!evaluateAchievements()) saveAchState();
  }

  function achOnBirth(world, child) {
    const state = loadAchState();
    const s = state.stats;
    s.totalBirths++;
    if (world.pairs.length > s.maxPairs) s.maxPairs = world.pairs.length;
    if (child.generation > s.maxGeneration) s.maxGeneration = child.generation;
    if (child.lineage) {
      s.lineageBirths++;
      pushUnique(s.lineageTypes, child.lineage.trait);
      if (child.lineage.generation > s.maxLineageGen) s.maxLineageGen = child.lineage.generation;
    }
    if (child.card.rareAwakened) s.rareSkillBirths++;
    if (child.card.naturalProdigy) s.prodigySsrBirths++;
    if ((child.card.naturalProdigy && child.card.rareAwakened) || child.card.sixGifted) s.miracleBirths++;
    if (!evaluateAchievements()) saveAchState();
  }

  function achOnWorldSync(world) {
    if (!world) return;
    const state = loadAchState();
    const s = state.stats;
    let dirty = false;
    const bump = (key, val) => { if (val > s[key]) { s[key] = val; dirty = true; } };
    const alive = world.units.filter(u => u.alive);
    const formedCamps = world.camps.filter(c => c.formed).length;
    const kingdoms = activeSeats(world);
    const highest = kingdoms.reduce((v, seat) => Math.max(v, seat.tribe.level), 1);
    bump('maxCamps', formedCamps);
    bump('maxKingdoms', kingdoms.length);
    bump('maxTribeLevel', highest);
    bump('maxPopulation', alive.length);
    bump('maxPairs', world.pairs?.length ?? 0);
    if (world.milestones?.house && world.milestones?.field) bump('houseAndField', 1);
    for (const camp of world.camps) {
      if (camp.buildings?.some(b => b.type === 'capital')) bump('capitalsBuilt', 1);
    }
    for (const u of alive) {
      bump('maxGeneration', u.generation ?? 0);
      bump('maxRenown', Math.floor(u.renown ?? 0));
      bump('maxAge', ageOf(world, u));
      bump('maxKills', u.kills ?? 0);
      if (u.lineage) {
        if (pushUnique(s.lineageTypes, u.lineage.trait)) dirty = true;
        bump('maxLineageGen', u.lineage.generation ?? 0);
      }
    }
    if (Array.isArray(world.economy?.collected)) {
      for (const hk of world.economy.collected) {
        if (recordCollectedHistorical(s, hk)) dirty = true;
      }
    }
    if (dirty) {
      if (!evaluateAchievements()) saveAchState();
    }
  }

  function getAchievements() {
    const state = loadAchState();
    evaluateAchievements();
    let unlockedCount = 0, claimedCount = 0, claimableCount = 0, totalReward = 0, claimedReward = 0, claimableReward = 0;
    const items = ACHIEVEMENTS.map(item => {
      const progress = Math.min(item.goal, achProgressOf(item, state.stats));
      const unlocked = Boolean(state.unlocked[item.id]);
      const claimed = Boolean(state.claimed[item.id]);
      totalReward += item.reward;
      if (unlocked) unlockedCount++;
      if (claimed) { claimedCount++; claimedReward += item.reward; }
      else if (unlocked) { claimableCount++; claimableReward += item.reward; }
      return {
        id: item.id, cat: item.cat, name: item.name, desc: item.desc,
        reward: item.reward, goal: item.goal, progress,
        unlocked, claimed, claimable: unlocked && !claimed,
        unlockedAt: state.unlocked[item.id] ?? 0,
      };
    });
    return { items, stats: { ...state.stats }, unlockedCount, claimedCount, claimableCount, totalReward, claimedReward, claimableReward };
  }

  function claimAchievement(world, id) {
    const item = ACHIEVEMENTS.find(a => a.id === id);
    if (!item || !world) return { ok: false, jade: 0, item: null };
    const state = loadAchState();
    evaluateAchievements();
    if (!state.unlocked[id] || state.claimed[id]) return { ok: false, jade: 0, item };
    state.claimed[id] = Date.now();
    saveAchState();
    grantCurrency(world, { jade: item.reward }, `功业「${item.name}」`);
    return { ok: true, jade: item.reward, item };
  }

  function claimAllAchievements(world) {
    if (!world) return { count: 0, totalJade: 0, ids: [] };
    const state = loadAchState();
    evaluateAchievements();
    const ids = [];
    let totalJade = 0;
    const now = Date.now();
    for (const item of ACHIEVEMENTS) {
      if (state.unlocked[item.id] && !state.claimed[item.id]) {
        state.claimed[item.id] = now;
        ids.push(item.id);
        totalJade += item.reward;
      }
    }
    if (ids.length) {
      saveAchState();
      grantCurrency(world, { jade: totalJade }, `领取 ${ids.length} 项山河功业`);
    }
    return { count: ids.length, totalJade, ids };
  }

  function drainAchievementNotices() {
    return achNoticeQueue.splice(0, achNoticeQueue.length);
  }

  function resetAchievements() {
    achCache = null;
    achNoticeQueue.length = 0;
    const store = achStorage();
    if (store) { try { store.removeItem(ACHIEVEMENT_STORAGE_KEY); } catch {} }
  }

  function setAchievementStorage(storage) {
    achCustomStorage = storage || null;
    achCache = null;
  }

  const ECONOMY = {
    COIN_COST: 100,
    JADE_COST: 10,
    START_COINS: 5000,
    START_JADE: 0,
    DUP_JADE_REFUND: 50,
    MID_PITY: 25,
    MAJOR_PITY: 50,
    PITY_RATIO_HIGH: 1 / 11,
    NORMAL_RATES: { n: 6400, r: 2400, sr: 900, plus: 100, ssr: 180, ur: 20 },
    JADE_RATES: { n: 0, r: 4500, sr: 4050, plus: 300, ssr: 1000, ur: 150 },
  };

  function createEconomy(startTickets = 50) {
    const coins = Math.max(0, Math.floor(startTickets)) * ECONOMY.COIN_COST;
    return {
      coins,
      jade: ECONOMY.START_JADE,
      normalDraws: 0,
      jadeDraws: 0,
      pityPacks: { srPlus: 0, ssr: 0, ssrPlus: 0, ur: 0 },
      reincarnations: {},
      collected: [],
      _syncedTickets: Math.floor(coins / ECONOMY.COIN_COST),
    };
  }

  function ensureEconomy(world) {
    if (!world.economy || typeof world.economy !== 'object') {
      world.economy = createEconomy(world.tickets ?? 50);
      world.economy.normalDraws = Math.max(0, Math.floor(world.drawCount ?? 0));
      const collected = new Set();
      const deadLives = {};
      for (const c of world.cards ?? []) {
        const hk = c.historical ?? (c.key?.startsWith('hist:') ? c.key : null);
        if (hk) collected.add(hk);
      }
      for (const u of world.units ?? []) {
        const hk = u.card?.historical ?? (u.card?.key?.startsWith('hist:') ? u.card.key : null);
        if (!hk) continue;
        collected.add(hk);
        if (!u.alive) deadLives[hk] = Math.max(deadLives[hk] ?? 0, u.card.reincarnation ?? 1);
      }
      world.economy.collected = [...collected];
      world.economy.reincarnations = deadLives;
    }
    const econ = world.economy;
    econ.coins = Math.max(0, Math.floor(Number.isFinite(econ.coins) ? econ.coins : (world.tickets ?? 0) * ECONOMY.COIN_COST));
    econ.jade = Math.max(0, Math.floor(Number.isFinite(econ.jade) ? econ.jade : 0));
    econ.normalDraws = Math.max(0, Math.floor(Number.isFinite(econ.normalDraws) ? econ.normalDraws : 0));
    econ.jadeDraws = Math.max(0, Math.floor(Number.isFinite(econ.jadeDraws) ? econ.jadeDraws : 0));
    econ.pityPacks = {
      srPlus: Math.max(0, Math.floor(econ.pityPacks?.srPlus ?? 0)),
      ssr: Math.max(0, Math.floor(econ.pityPacks?.ssr ?? 0)),
      ssrPlus: Math.max(0, Math.floor(econ.pityPacks?.ssrPlus ?? 0)),
      ur: Math.max(0, Math.floor(econ.pityPacks?.ur ?? 0)),
    };
    if (!econ.reincarnations || typeof econ.reincarnations !== 'object') econ.reincarnations = {};
    if (!Array.isArray(econ.collected)) econ.collected = [];
    // Reconcile if external caller or legacy test directly mutated world.tickets
    if (Number.isFinite(world.tickets) && Number.isFinite(econ._syncedTickets) && world.tickets !== econ._syncedTickets) {
      const delta = world.tickets - econ._syncedTickets;
      econ.coins = Math.max(0, econ.coins + delta * ECONOMY.COIN_COST);
    }
    world.tickets = Math.floor(econ.coins / ECONOMY.COIN_COST);
    econ._syncedTickets = world.tickets;
    return econ;
  }

  function syncTickets(world) {
    const econ = world.economy;
    if (!econ) return;
    world.tickets = Math.floor(econ.coins / ECONOMY.COIN_COST);
    econ._syncedTickets = world.tickets;
  }

  function grantCurrency(world, { coins = 0, jade = 0 } = {}, reason = null, at = null, unit = null) {
    const econ = ensureEconomy(world);
    const addCoins = Math.max(0, Math.floor(coins));
    const addJade = Math.max(0, Math.floor(jade));
    econ.coins += addCoins;
    econ.jade += addJade;
    syncTickets(world);
    if (reason && (addCoins || addJade)) {
      const parts = [];
      if (addCoins) parts.push(`${addCoins} 金币`);
      if (addJade) parts.push(`${addJade} 古玉`);
      log(world, '里程碑奖励', `${reason}，获得 ${parts.join('、')}。`, at, unit);
    }
    return { coins: econ.coins, jade: econ.jade };
  }

  function spendCurrency(world, currency, amount) {
    const econ = ensureEconomy(world);
    const cost = Math.max(0, Math.floor(amount));
    if (currency === 'coins') {
      if (econ.coins < cost) return false;
      econ.coins -= cost;
      syncTickets(world);
      return true;
    }
    if (currency === 'jade') {
      if (econ.jade < cost) return false;
      econ.jade -= cost;
      return true;
    }
    return false;
  }

  function historicalKeyOf(card) {
    if (!card) return null;
    if (typeof card.historical === 'string' && card.historical) return card.historical;
    if (typeof card.key === 'string' && card.key.startsWith('hist:')) return card.key;
    if (card.rank === 'SR+' && typeof card.key === 'string') return card.key;
    return null;
  }

  function historicalState(world, key) {
    const econ = ensureEconomy(world);
    const inHand = world.cards.some(c => historicalKeyOf(c) === key);
    const aliveOnMap = world.units.some(u => u.alive && historicalKeyOf(u.card) === key);
    const deadUnits = world.units.filter(u => !u.alive && historicalKeyOf(u.card) === key);
    const maxDeadLife = deadUnits.reduce((m, u) => Math.max(m, u.card.reincarnation ?? 1), 0);
    const recorded = econ.reincarnations[key] ?? 0;
    const pastLives = Math.max(recorded, maxDeadLife, deadUnits.length);
    return { inHand, aliveOnMap, pastLives, collected: econ.collected.includes(key) };
  }

  function rarityFor() {
    return [6400, 2400, 1000, 180, 20];
  }

  function gachaRates(mode = 'normal') {
    return mode === 'jade' ? { ...ECONOMY.JADE_RATES } : { ...ECONOMY.NORMAL_RATES };
  }

  function availableHistorical(world, catalog = cardCatalog()) {
    const acquired = new Set([...world.cards,...world.units.map(unit => unit.card)].map(card => card.historical ?? card.key));
    return catalog.filter(card => card.rank === 'SR+' && !acquired.has(card.key));
  }

  function cardOdds(world) {
    const catalog = cardCatalog();
    const r = { ...ECONOMY.NORMAL_RATES };
    if (!catalog.some(card => card.tier === 3)) { r.n += r.ssr; r.ssr = 0; }
    if (!catalog.some(card => card.tier === 4)) { r.n += r.ur; r.ur = 0; }
    return r;
  }

  function cardRank(card) { return card.rank === 'SR+' || (card.historical && card.tier === 2) ? 'SR+' : tiers[card.tier]; }
  function cardHistory(card) {
    if (card.historical && card.history && card.source) return card;
    return historicalCards.find(item => item.key === card.historical);
  }
  function rollTier(world, weights) {
    let roll = random(world) * weights.reduce((sum, weight) => sum + weight, 0);
    for (let i = 0; i < weights.length; i++) { roll -= weights[i]; if (roll < 0) return i; }
    return 0;
  }

  function uniqueName(world, preferred, id = world.nextCard) {
    const used = new Set(world.units.filter(unit => unit.alive).map(unit => unit.card.name));
    for (const card of world.cards) used.add(card.name);
    if (preferred && !used.has(preferred)) return preferred;
    const surname = Math.floor(random(world) * familyNames.length);
    const given = Math.floor(random(world) * givenNames.length);
    for (let i = 0; i < familyNames.length * givenNames.length; i++) {
      const name = familyNames[(surname + Math.floor((given + i) / givenNames.length)) % familyNames.length] +
        givenNames[(given + i) % givenNames.length];
      if (!used.has(name)) return name;
    }
    return familyNames[surname] + givenNames[given] + ' ' + id;
  }

  function makeCard(world, tier, birthOpts = null) {
    const id = world.nextCard++;
    const sex = random(world) < 0.5 ? '女' : '男';
    const ordered = stats.map((_, i) => ({ index: i, roll: random(world) })).sort((a,b) => a.roll - b.roll);
    const roll = random(world);
    const gifted = tier === 0 ? roll < 0.0001 ? 6 : roll < 0.008 ? 3 : roll < 0.12 ? 2 : roll < 0.84 ? 1 : 0 :
      tier === 1 ? 1 + Number(roll < 0.72) + Number(roll < 0.18) : tier === 2 ? 2 + Number(roll < 0.8) + Number(roll < 0.2) : 4 + Number(roll < 0.7) + Number(roll < 0.2);
    const stronger = new Set(ordered.slice(0, gifted).map(item => item.index));
    const base = stats.map((_, i) => stronger.has(i) ? 7 + Math.floor(random(world) * (2 + tier)) : 3 + Math.floor(random(world) * 4));
    const caps = stats.map((_, i) => stronger.has(i) ? [12, 13, 15, 17, 18][tier] : 10 + Math.max(0, tier - 1));
    const skills = [];
    const chance = random(world);
    const one = [0.1, 0.31, 0.53, 0.8, 0.96][tier];
    const two = [0.03, 0.08, 0.25, 0.51, 0.74][tier];
    if (chance < one) skills.push(normalTalents[Math.floor(random(world) * normalTalents.length)]);
    if (chance < two) skills.push(normalTalents.filter(t => !skills.includes(t))[Math.floor(random(world) * 3)]);
    if (tier >= 2) skills.push(random(world) < 0.62 ? '熟悉物产' : '巧作');
    const temper = personality.map(label => ({ label, roll: random(world) })).sort((a,b) => a.roll - b.roll).slice(0, 1 + Math.floor(random(world) * 5)).map(item => item.label);
    const name = world.units ? uniqueName(world) :
      catalogSurnames[Math.floor(random(world)*catalogSurnames.length)] + givenNames[Math.floor(random(world)*22)];
    const card = { id, name, tier, sex, base, caps, skills, temper, portrait: Math.floor(random(world) * 700) };
    if (gifted === 6) card.sixGifted = true;
    if (birthOpts) {
      if (tier === 3) card.naturalProdigy = true;
      const rareChance = Math.min(0.0035, 0.0015 + (birthOpts.parentTierSum ?? 0) * 0.0002 + (birthOpts.hasLineage ? 0.0005 : 0));
      // Use deterministic hash keyed by seed + card id so world.randomCounter stays unperturbed for replay seeds.
      if (hash((world.seed ?? 1) + id * 31337 + 911) < rareChance) {
        const pool = RARE_AWAKEN_SKILLS.filter(sk => !skills.includes(sk));
        if (pool.length) {
          skills.push(pool[Math.floor(hash((world.seed ?? 1) + id * 7919 + 433) * pool.length)]);
          card.rareAwakened = true;
        }
      }
    }
    return card;
  }

  function validCardTemplate(card) {
    return typeof card?.key === 'string' && card.key.length > 0 &&
      Number.isInteger(card.tier) && card.tier >= 0 && card.tier <= 4 &&
      (card.rank === undefined || (card.rank === 'SR+' && card.tier === 2)) &&
      typeof card.name === 'string' && card.name.trim().length > 0 && ['女','男'].includes(card.sex) &&
      [card.base,card.caps].every(values => Array.isArray(values) && values.length === stats.length &&
        values.every(value => Number.isFinite(value) && value > 0)) &&
      card.base.every((value,i) => value <= card.caps[i]) &&
      [card.skills,card.temper].every(values => Array.isArray(values) && values.every(value => typeof value === 'string'));
  }

  function materializeCard(world, template) {
    const { key,name,tier,sex,base,caps,skills,temper,portrait,rank,history,source,birth,death,place,attrs8,civilian,reincarnation } = template;
    const card = { id: world.nextCard++, key, name, tier, sex, base: [...base], caps: [...caps],
      skills: [...skills], temper: [...temper], portrait: Number.isInteger(portrait) ? portrait : 0, ...kingdoms.cardFields(template) };
    if (rank === 'SR+' || key.startsWith('hist:')) Object.assign(card,{ historical: key, history, source });
    else if (history) card.history = history;
    if (rank === 'SR+') card.rank = 'SR+';
    if (Number.isInteger(birth)) card.birth = birth;
    if (Number.isInteger(death)) card.death = death;
    if (place) card.place = place;
    if (attrs8) card.attrs8 = { ...attrs8 };
    if (civilian) card.civilian = true;
    if (Number.isInteger(reincarnation) && reincarnation >= 1) card.reincarnation = reincarnation;
    return tier >= 2 ? (root.ShanheAbilities?.arenaCard({ ...card, abilities: template.abilities, archetype: template.archetype }) ?? card) : card;
  }

  function createDefaultCardCatalog() {
    const roster = { seed: 48321, randomCounter: 0, nextCard: 1 };
    const common = [[4,4],[3,12],[2,30],[1,48],[0,96]].flatMap(([tier,count]) => Array.from({ length: count },() => {
      const card = makeCard(roster,tier);
      return { ...card, key: 'prototype-' + card.id };
    }));
    return [...common,...historicalCards.map(card => ({ ...card, tier: 2, rank: 'SR+' }))];
  }

  let cachedProvider, cachedCatalog;
  function cardCatalog() {
    const provider = root.ShanheCardProvider?.listCards ?? createDefaultCardCatalog;
    if (cachedProvider === provider) return cachedCatalog;
    const cards = provider();
    if (!Array.isArray(cards) || cards.some(card => !validCardTemplate(card)) ||
        new Set(cards.map(card => card.key)).size !== cards.length) throw new Error('总卡池含有无效人物或重复的人物编号。');
    if ([0,1,2].some(tier => !cards.some(card => card.tier === tier && card.rank !== 'SR+'))) {
      throw new Error('总卡池至少需要一张普通 N、R、SR 人物卡。');
    }
    cachedCatalog = structuredClone(cards);
    cachedProvider = provider;
    return cachedCatalog;
  }

  function rollSlot(world, rateObj) {
    const entries = [['n', rateObj.n], ['r', rateObj.r], ['sr', rateObj.sr], ['plus', rateObj.plus], ['ssr', rateObj.ssr], ['ur', rateObj.ur]];
    const total = entries.reduce((sum, [, w]) => sum + w, 0);
    let r = random(world) * total;
    for (const [slot, w] of entries) {
      r -= w;
      if (r < 0) return slot;
    }
    return 'n';
  }

  function resolveSinglePull(world, slot, { catalog, ordinary, plusPool, ssrPool, urPool, prefer, volumeMeta }) {
    const econ = ensureEconomy(world);
    const provider = root.ShanheCardProvider;
    const filterFn = typeof prefer === 'function' ? prefer : null;
    const pickFrom = list => list[Math.floor(random(world) * list.length)];

    // Decide template
    let template = null;
    if (slot === 'ur') {
      const scoped = filterFn ? urPool.filter(filterFn) : urPool;
      template = scoped.length ? pickFrom(scoped) : (urPool.length ? pickFrom(urPool) : null);
    } else if (slot === 'ssr') {
      const scoped = filterFn ? ssrPool.filter(filterFn) : ssrPool;
      template = scoped.length ? pickFrom(scoped) : (ssrPool.length ? pickFrom(ssrPool) : null);
    } else if (slot === 'plus') {
      const scoped = filterFn ? plusPool.filter(filterFn) : plusPool;
      if (scoped.length) {
        template = pickFrom(scoped);
      } else if (volumeMeta && typeof provider?.generateCivilian === 'function') {
        // Volume has 0 SR+ records (e.g. 远古卷 / 南亚卷): smoothly produce era/region-matched high SR civilian
        template = provider.generateCivilian(world, 2, volumeMeta, () => random(world));
      } else if (plusPool.length) {
        template = pickFrom(plusPool);
      } else {
        template = pickFrom(ordinary[2]);
      }
    } else {
      const tier = slot === 'sr' ? 2 : slot === 'r' ? 1 : 0;
      if (volumeMeta && typeof provider?.generateCivilian === 'function') {
        template = provider.generateCivilian(world, tier, volumeMeta, () => random(world));
      } else {
        const pool = ordinary[tier];
        const scoped = filterFn ? pool.filter(filterFn) : [];
        template = pickFrom(scoped.length ? scoped : pool);
      }
    }
    if (!template) template = pickFrom(ordinary[0]);

    const hk = historicalKeyOf(template);
    if (hk) {
      if (!econ.collected.includes(hk)) econ.collected.push(hk);
      const state = historicalState(world, hk);
      if (state.inHand || state.aliveOnMap) {
        const preview = materializeCard(world, template);
        econ.jade += ECONOMY.DUP_JADE_REFUND;
        world.drawCount++;
        return {
          card: preview,
          duplicate: true,
          duplicateReason: state.inHand ? '手牌已有未投放' : '该名士仍在世间',
          jadeRefund: ECONOMY.DUP_JADE_REFUND,
          reincarnation: 0,
        };
      }
      const life = state.pastLives > 0 ? state.pastLives + 1 : 1;
      const card = materializeCard(world, { ...template, reincarnation: life });
      world.drawCount++;
      world.cards.push(card);
      return { card, duplicate: false, duplicateReason: '', jadeRefund: 0, reincarnation: life };
    }

    const card = materializeCard(world, template);
    world.drawCount++;
    world.cards.push(card);
    return { card, duplicate: false, duplicateReason: '', jadeRefund: 0, reincarnation: 0 };
  }

  function pullGacha(world, opts = {}) {
    const econ = ensureEconomy(world);
    const { mode = 'normal', count = 1, prefer = null, volumeMeta = null, pityPack = null } = opts;
    const catalog = cardCatalog();
    const ordinary = tiers.map((_, tier) => catalog.filter(c => c.tier === tier && c.rank !== 'SR+'));
    const plusPool = catalog.filter(c => c.rank === 'SR+');
    const ssrPool = ordinary[3];
    const urPool = ordinary[4];
    const ctx = { catalog, ordinary, plusPool, ssrPool, urPool, prefer, volumeMeta };
    const draws = [];
    const pityEarned = [];

    if (pityPack) {
      if (!Object.hasOwn(econ.pityPacks, pityPack) || econ.pityPacks[pityPack] < 1) {
        return { draws: [], pityEarned: [], jadeRefundTotal: 0 };
      }
      econ.pityPacks[pityPack]--;
      let slot = 'ssr';
      if (pityPack === 'srPlus') {
        slot = random(world) < ECONOMY.PITY_RATIO_HIGH ? 'ssr' : (random(world) < 0.12 ? 'plus' : 'sr');
      } else if (pityPack === 'ssr') {
        slot = 'ssr';
      } else if (pityPack === 'ssrPlus') {
        slot = random(world) < ECONOMY.PITY_RATIO_HIGH ? 'ur' : 'ssr';
      } else if (pityPack === 'ur') {
        slot = 'ur';
      }
      draws.push(resolveSinglePull(world, slot, ctx));
    } else {
      const currency = mode === 'jade' ? 'jade' : 'coins';
      const unitCost = currency === 'jade' ? ECONOMY.JADE_COST : ECONOMY.COIN_COST;
      const totalCost = unitCost * count;
      if (count <= 0 || !spendCurrency(world, currency, totalCost)) {
        return { draws: [], pityEarned: [], jadeRefundTotal: 0 };
      }
      const rates = gachaRates(mode);
      if (!ssrPool.length) { rates.n += rates.ssr; rates.ssr = 0; }
      if (!urPool.length) { rates.n += rates.ur; rates.ur = 0; }
      for (let i = 0; i < count; i++) {
        const slot = rollSlot(world, rates);
        draws.push(resolveSinglePull(world, slot, ctx));
        if (mode === 'jade') {
          econ.jadeDraws++;
          const phase = econ.jadeDraws % ECONOMY.MAJOR_PITY;
          if (phase === ECONOMY.MID_PITY) { econ.pityPacks.ssrPlus++; pityEarned.push('ssrPlus'); }
          else if (phase === 0) { econ.pityPacks.ur++; pityEarned.push('ur'); }
        } else {
          econ.normalDraws++;
          const phase = econ.normalDraws % ECONOMY.MAJOR_PITY;
          if (phase === ECONOMY.MID_PITY) { econ.pityPacks.srPlus++; pityEarned.push('srPlus'); }
          else if (phase === 0) { econ.pityPacks.ssr++; pityEarned.push('ssr'); }
        }
      }
    }
    syncTickets(world);
    achOnPull(draws, { mode, pityPack });
    const jadeRefundTotal = draws.reduce((s, d) => s + (d.jadeRefund ?? 0), 0);
    return { draws, pityEarned, jadeRefundTotal };
  }

  function receiveCards(world, amount, prefer) {
    const result = [];
    const rates = rarityFor();
    const catalog = cardCatalog();
    const ordinary = tiers.map((_,tier) => catalog.filter(card => card.tier === tier && card.rank !== 'SR+'));
    for (const tier of [3,4]) if (!ordinary[tier].length) { rates[0] += rates[tier]; rates[tier] = 0; }
    for (let i = 0; i < amount; i++) {
      const tier = rollTier(world,rates);
      const special = tier === 2 ? availableHistorical(world,catalog) : [];
      const pool = special.length && random(world) < PLUS_SHARE ? special : ordinary[tier];
      const preferred = typeof prefer==='function' ? pool.filter(prefer) : [];
      const candidates = preferred.length ? preferred : pool;
      const card = materializeCard(world,candidates[Math.floor(random(world) * candidates.length)]);
      world.drawCount++;
      world.cards.push(card);
      result.push(card);
    }
    return result;
  }

  function draw(world, count = 1, profileTickets = 0, prefer) {
    ensureEconomy(world);
    const available = world.tickets + profileTickets;
    const take = Math.min(count, available);
    const drawn = receiveCards(world, take, prefer);
    const spentTickets = Math.min(world.tickets, drawn.length);
    world.economy.coins = Math.max(0, world.economy.coins - spentTickets * ECONOMY.COIN_COST);
    syncTickets(world);
    return drawn;
  }

  function openPack(world) {
    const pack = world.packs.shift();
    return pack ? receiveCards(world, pack.count) : [];
  }

  function initialRenown(card) {
    const attrs8 = card.attrs8 ?? (card.historical ? root.ShanheCardProvider?.record(card.historical)?.attributes : null);
    const fame = Number.isFinite(attrs8?.fame) ? clamp(attrs8.fame, 0, 100) : null;
    if (fame == null) return 1;
    const isHist = Boolean(card.historical || card.rank === 'SR+');
    if (card.tier >= 4) return Math.round(80 + (fame / 100) * 80);
    if (card.tier === 3) return Math.round(35 + (fame / 100) * 55);
    if (isHist && card.tier === 2) return Math.round(15 + (fame / 100) * 25);
    return Math.max(1, Math.round(1 + (fame / 100) * [3, 5, 7][clamp(card.tier ?? 0, 0, 2)]));
  }

  function initialMood(card) {
    const attrs8 = card.attrs8 ?? (card.historical ? root.ShanheCardProvider?.record(card.historical)?.attributes : null);
    const happiness = Number.isFinite(attrs8?.happiness) ? clamp(attrs8.happiness, 0, 100) : null;
    if (happiness == null) return 20;
    return clamp(Math.round(5 + (happiness / 100) * 40), -100, 100);
  }

  function makeUnit(world, card, p, parents = null, camp = null) {
    card = { ...card, ...kingdoms.cardFields(card) };
    if (!card.historical && !cardRank(card).includes('+') && world.units.some(unit=>unit.alive && unit.card.name===card.name)) {
      card.name=uniqueName(world,card.name,card.id);
    }
    const startRenown = parents ? 1 : initialRenown(card);
    const startMood = parents ? 20 : initialMood(card);
    const unit = { id: world.nextUnit++, card, p, previous: p, priorTile:p, moveBudget:0, moveVia:null, facing:1, camp, home:null, insideBuilding:null, joinDay: dayOf(world), startAge: parents ? 0 : 18,
      level:1,xp:0,gear:{weapon:null,armor:null},clan:null,parents, generation:parents ? 1 + Math.max(...parents.map(id=>personAt(world,id)?.generation ?? 0)) : 0, favorite:false, kills:0, titles:[], spouse: null, task: null, cargo: 0, cargoKind: 0, hp: 88 + card.base[1] * 2, maxHp: 88 + card.base[1] * 2,
      renown: startRenown, ageLimit: 64 + Math.floor(random(world) * 20), attrs: card.base.slice(), skilledWork: 0, alive: true,
      hungry: 0, mood:startMood, thought:null, bestFriend:null, job:null, brainCooldowns:{}, outsideTicks: 0, joinedDay: null, trip: null };
    world.units.push(unit);
    membersChanged(world);
    return unit;
  }

  function deploy(world, cardId, p) {
    const hand = world.cards.findIndex(card => card.id === cardId);
    if (hand < 0 || !isWalkable(world.map, p) || isWater(world.map.tiles[p])) return null;
    const [card] = world.cards.splice(hand, 1);
    const unit = makeUnit(world, card, p);
    makeFounder(unit);
    unit.favorite = card.tier >= 3 || cardRank(card) === 'SR+';
    log(world, '投放', card.reincarnation >= 2 ? `${card.name}（第 ${card.reincarnation} 轮回）重临山河。` : `${card.name}来到山河。`, p, unit.id);
    achOnDeploy();
    return unit;
  }

  function makeFounder(unit, migrating = false) {
    if (unit.parents || unit.card.tier < 2 || unit.legend) return;
    const card = root.ShanheAbilities?.arenaCard(unit.card) ?? unit.card;
    unit.card = card;
    const tier = card.tier;
    unit.legend = ['','','开国先祖','传奇豪杰','不世名将'][tier];
    unit.ageLimit += [0,0,8,14,20][tier];
    if (migrating) return;
    unit.hp = unit.maxHp = Math.round(unit.maxHp * [1,1,1.11,1.24,1.47][tier]);
  }

  const tileNeighbors = Array.from({length:WIDTH*HEIGHT},(_,p)=>{
    const x = xOf(p), y = yOf(p);
    return [x > 0 ? p-1 : -1,x+1 < WIDTH ? p+1 : -1,y > 0 ? p-WIDTH : -1,y+1 < HEIGHT ? p+WIDTH : -1];
  });
  const neighbors = p => tileNeighbors[p] ?? [-1,-1,-1,-1];

  function routes(map, start, limit = Infinity, destination = null, canWalk = isWalkable) {
    const length = map.tiles.length;
    const radius = Math.max(0,Math.ceil(limit));
    const queue = new Int16Array(Math.min(length,1+2*radius*(radius+1)));
    const steps = new Int16Array(length).fill(-1), previous = new Int16Array(length).fill(-1);
    const {tiles}=map;
    const land=canWalk===isWalkable, resident=canWalk===residentTerrain;
    const walkable=at=>land ? tiles[at]!==T.sea && tiles[at]!==T.shallow && tiles[at]!==T.rock :
      resident ? residentTerrain(map,at) : canWalk(map,at);
    queue[0] = start; steps[start] = 0;
    let read = 0, size = 1;
    while (read < size) {
      const p = queue[read++];
      if (p === destination) break;
      if (steps[p] >= limit) continue;
      const x=p%WIDTH, nextStep=steps[p]+1;
      let n=p-1;
      if(x>0 && steps[n]===-1 && walkable(n)){queue[size++]=n;steps[n]=nextStep;previous[n]=p;}
      n=p+1;
      if(x<WIDTH-1 && steps[n]===-1 && walkable(n)){queue[size++]=n;steps[n]=nextStep;previous[n]=p;}
      n=p-WIDTH;
      if(n>=0 && steps[n]===-1 && walkable(n)){queue[size++]=n;steps[n]=nextStep;previous[n]=p;}
      n=p+WIDTH;
      if(n<length && steps[n]===-1 && walkable(n)){queue[size++]=n;steps[n]=nextStep;previous[n]=p;}
    }
    return {queue,size,steps,previous};
  }

  const landRoutes = new WeakMap();
  function landRoute(world,p) {
    return cachedTerrainRoute(landRoutes,world.map,p,Infinity,fortificationHas(world.map)?wallLand:isWalkable,72);
  }

  function pathFrom(search, start, target) {
    if (target < 0 || search.steps[target] < 0) return null;
    const path = [];
    for (let p = target; p !== start; p = search.previous[p]) path.push(p);
    return path.reverse();
  }

  const fortificationsByMap=new WeakMap();
  const fortificationType=type=>type==='rampart'||type==='citygate';
  const fortificationAt=(map,p)=>fortificationsByMap.get(map)?.get(p)??null;
  const wallBlocks=(map,p)=>fortificationAt(map,p)?.building.type==='rampart';
  const fortificationHas=map=>Boolean(fortificationsByMap.get(map)?.size);
  function militaryWallBlocks(world,p,faction){
    const item=fortificationAt(world.map,p);
    if(!item)return false;
    return item.building.type==='rampart'||faction!=null&&faction!==item.camp.tribe&&
      (faction<0||kingdoms.enemies(world,faction,item.camp.tribe));
  }
  function refreshFortifications(world){
    const old=fortificationsByMap.get(world.map),next=new Map();
    for(const camp of world.camps)for(const b of camp.buildings)
      if(fortificationType(b.type)&&!b.ruin&&b.hp>0&&isWalkable(world.map,b.p)&&!isWater(world.map.tiles[b.p]))
        next.set(b.p,{camp,building:b});
    for(const camp of world.camps)if(camp.fortification&&!camp.fortification.established){
      const ring=ringTiles(camp,camp.fortification.radius);
      if(ring.length&&ring.every(({p})=>next.get(p)?.camp===camp))camp.fortification.established=true;
    }
    if(next.size!== (old?.size??0)||[...next].some(([p,item])=>old?.get(p)?.building!==item.building)){
      fortificationsByMap.set(world.map,next);world.map.revision=(world.map.revision??0)+1;
    }
  }
  const safeWalk = (map,p) => isWalkable(map,p) && !map.fire?.[p] && !wallBlocks(map,p);
  const wallLand=(map,p)=>isWalkable(map,p)&&!wallBlocks(map,p);
  // Legacy radius-only v13 walls keep their original square semantics.
  // A constrained town can instead store four extents of the same closed perimeter.
  function fortificationBounds(camp,r=camp.fortification?.radius,bounds=camp.fortification?.bounds){
    return bounds??[r,r,r,r];
  }
  function fortificationEdge(camp,p,corner=false){
    if(!camp.fortification)return false;
    const [l,r,t,b]=fortificationBounds(camp),dx=xOf(p)-xOf(camp.p),dy=yOf(p)-yOf(camp.p);
    const xEdge=dx===-l||dx===r,yEdge=dy===-t||dy===b;
    return dx>=-l&&dx<=r&&dy>=-t&&dy<=b&&(corner?xEdge&&yEdge:xEdge||yEdge);
  }
  function insideFortification(camp,p){
    if(!camp.fortification?.established)return true;
    const [l,r,t,b]=fortificationBounds(camp),dx=xOf(p)-xOf(camp.p),dy=yOf(p)-yOf(camp.p);
    return dx>-l&&dx<r&&dy>-t&&dy<b;
  }
  function ringTiles(camp,r=camp.fortification?.radius,bounds=camp.fortification?.bounds){
    const cx=xOf(camp.p),cy=yOf(camp.p),out=[],[l,right,t,b]=fortificationBounds(camp,r,bounds);
    if(!Number.isInteger(l)||cx-l<0||cy-t<0||cx+right>=WIDTH||cy+b>=HEIGHT)return out;
    for(let dy=-t;dy<=b;dy++)for(let dx=-l;dx<=right;dx++){
      const xEdge=dx===-l||dx===right,yEdge=dy===-t||dy===b;
      if(!xEdge&&!yEdge)continue;
      const axis=yEdge?'h':'v';
      out.push({p:index(cx+dx,cy+dy),axis,gate:(dx===0||dy===0)});
    }
    return out;
  }
  const fortificationRing=camp=>camp.fortification?ringTiles(camp):[];
  const fortificationCorner=(camp,p)=>fortificationEdge(camp,p,true);
  let asymmetricCandidates;
  function fallbackBounds(){
    if(asymmetricCandidates)return asymmetricCandidates;
    const out=[];
    // Bounded search ordered by material cost, then balanced offsets.
    for(let l=3;l<=9;l++)for(let r=3;r<=9;r++)for(let t=3;t<=9;t++)for(let b=3;b<=9;b++)
      if(!(l===r&&r===t&&t===b))out.push([l,r,t,b]);
    const sum=a=>a[0]+a[1]+a[2]+a[3],imbalance=a=>Math.abs(a[0]-a[1])+Math.abs(a[2]-a[3]);
    return asymmetricCandidates=out.sort((a,b)=>sum(a)-sum(b)||imbalance(a)-imbalance(b)||Math.max(...a)-Math.max(...b));
  }
  function validFortificationShape(camp){
    const p=camp.fortification;
    if(p?.bounds==null)return true;
    return Array.isArray(p.bounds)&&p.bounds.length===4&&p.bounds.every(v=>Number.isInteger(v)&&v>=3&&v<=9)&&
      p.radius===Math.max(4,...p.bounds)&&ringTiles(camp).length===2*p.bounds.reduce((a,b)=>a+b,0)&&
      p.gates?.every(q=>fortificationEdge(camp,q));
  }
  function wallWorkLegal(world,camp,p){
    const z=sandbox.zoneAt(p),owner=world.zoneCamps[z],realm=world.zones[z];
    return dryLand(world.map,p)&&!treeAltarContains(world,p)&&world.map.resource[p]<RESOURCE.stone&&
      (!owner||owner===camp.id)&&(!realm||realm===camp.tribe);
  }
  // Read-only work order target: unlike repairWorkTarget, this is valid
  // on the way to a repair and does not require materials to be available.
  function repairOrderTarget(world,unit,camp){
    const task=unit?.task;
    if(task?.type!=='repair'||!unit.alive||!camp||unit.camp!==camp.id||
      unit.inCombat||unit.attackTarget||unit.embarked||unit.insideBuilding!=null)return null;
    const b=camp.buildings.find(b=>b.p===(task.wallTarget??task.target)&&!b.ruin);
    const max=structures[b?.type]?.hp;
    if(!max||!(b.hp>0&&b.hp<max)||!dryLand(world.map,b.p)||world.map.fire?.[b.p])return null;
    if(fortificationType(b.type)&&!wallWorkLegal(world,camp,b.p))return null;
    if(b.type==='rampart'){
      if(task.wallTarget!==b.p||!neighbors(b.p).includes(task.target)||
        !factionWalk(world,unit,familyWalk)(world.map,task.target))return null;
    }else if(task.wallTarget!=null||task.target!==b.p)return null;
    return b;
  }
  // Shared read-only eligibility for real repairs and their visual pose.
  function repairWorkTarget(world,unit,camp){
    const task=unit.task;
    if(task?.type!=='repair'||!camp)return null;
    const target=camp.buildings.find(b=>b.p===(task.wallTarget??task.target));
    if(task.wallTarget!=null&&(!target||target.type!=='rampart'||unit.p!==task.target||
      !neighbors(target.p).includes(unit.p)||!factionWalk(world,unit,familyWalk)(world.map,unit.p)))return null;
    if(fortificationType(target?.type)&&(!wallWorkLegal(world,camp,target.p)||target.ruin||
      !(target.hp>0)||world.map.fire?.[target.p]))return null;
    const maxHp=structures[target?.type]?.hp;
    if(!maxHp||!(target.hp<maxHp)||camp.store.wood<.4||camp.store.stone<.2)return null;
    return target;
  }
  function reservedWall(camp,p,world=null){
    return Boolean(fortificationEdge(camp,p)&&(!world||wallWorkLegal(world,camp,p)));
  }
  function wallSiteLegal(world,camp,p){
    return wallWorkLegal(world,camp,p)&&!world.camps.some(other=>other.p===p||
      other!==camp&&reservedWall(other,p,world)||
      [...other.buildings,other.project].filter(Boolean).some(b=>b.p===p&&(other!==camp||!fortificationType(b.type))));
  }
  function cancelFortificationPlan(world,camp){
    if(!camp.fortification)return false;
    if(fortificationType(camp.project?.type))sandbox.removeBuilding(world,camp,camp.project);
    delete camp.fortification;
    log(world,'城防',camp.name+'的原城墙规划已取消；现存墙体依旧独立存在。',camp.p);
    return true;
  }
  function validateFortificationPlan(world,camp){
    if(!camp.fortification)return true;
    // An established enclosure is a physical historic core, not a claim to
    // every zone along its perimeter. Only actual town relocation removes
    // that core; lost/edited segments remain genuine breaches. No hostile
    // land segment may receive new works or repairs.
    if(camp.fortification.established){
      if(fortificationType(camp.project?.type)&&!wallSiteLegal(world,camp,camp.project.p))sandbox.removeBuilding(world,camp,camp.project);
      return true;
    }
    const ring=ringTiles(camp,camp.fortification.radius);
    const occupied=new Set();
    for(const other of world.camps){
      occupied.add(other.p);
      for(const b of [...other.buildings,other.project].filter(Boolean))
        if(other!==camp||!fortificationType(b.type))occupied.add(b.p);
      if(other!==camp&&other.fortification)for(const {p} of ringTiles(other,other.fortification.radius))if(reservedWall(other,p,world))occupied.add(p);
    }
    if(!ring.length||ring.some(({p})=>!wallWorkLegal(world,camp,p)||occupied.has(p))){
      cancelFortificationPlan(world,camp);return false;
    }
    return true;
  }
  function fortificationThreatened(world,camp){
    if(!camp.fortification)return false;
    const r=camp.fortification.radius+5;
    // A nearby but disconnected island is not an invasion route. Reuse
    // territory connectivity (fords connect; fortification walls do not
    // hide the besieging army), without a new path search per worker.
    // Actual ongoing combat remains a reason to be cautious even across water.
    const near=u=>distance(u.p,camp.p)<=r;
    const connected=u=>sandbox.landConnected(world,camp.p,u.p);
    return aliveUnits(world).some(u=>u.militia&&!u.embarked&&!u.trip&&u.camp!==camp.id&&near(u)&&
      kingdoms.enemies(world,camp.tribe,campAt(world,u.camp)?.tribe)&&
      (u.inCombat||((conflict?.activeWarIntruder?.(world,u)??true)&&connected(u))))||
      world.raids.some(raid=>raid.people.some(u=>u.hp>0&&near(u)&&
        (connected(u)||conflict?.activeRaidContact?.(world,u,camp))));
  }
  // Every planned gate needs a real reachable interior approach and usable
  // exterior land. A road crossing the contour may not become a blind gate.
  function reachableRingGates(world,camp,hall,ring,bounds){
    const map=world.map,cx=xOf(camp.p),cy=yOf(camp.p),[l,r,t,b]=bounds;
    const core=routes(map,camp.p,Infinity,null,(m,p)=>{
      const dx=xOf(p)-cx,dy=yOf(p)-cy;
      return dx>-l&&dx<r&&dy>-t&&dy<b&&safeWalk(m,p);
    });
    if(core.steps[hall.p]<0)return null;
    const gates=ring.filter(q=>{
      if(!q.gate&&!map.road[q.p])return false;
      const dx=xOf(q.p)-cx,dy=yOf(q.p)-cy;
      const ex=dx===-l||dx===r,ey=dy===-t||dy===b;
      if(ex&&ey)return false;
      const step=ex?(dx<0?-1:1):(dy<0?-WIDTH:WIDTH);
      const inner=q.p-step,outer=q.p+step;
      return outer>=0&&outer<WIDTH*HEIGHT&&safeWalk(map,inner)&&safeWalk(map,outer)&&
        (!ex||yOf(outer)===yOf(q.p))&&dryLand(map,inner)&&dryLand(map,outer)&&core.steps[inner]>=0;
    });
    return gates.length>=2&&!ring.some(q=>map.road[q.p]&&!gates.includes(q))?gates:null;
  }
  function planFortification(world,camp,people,need){
    if(!validateFortificationPlan(world,camp))return false;
    if(campInCrisis(world,camp)||fortificationThreatened(world,camp)||camp.low||hallTier(camp)<2||people.length<12||
       buildingCount(camp,'house')<4||buildingCount(camp,'field')<2||!buildingCount(camp,'well')||beds(world,camp)<people.length||
       camp.store.food<need*2||camp.store.wood<14||camp.store.stone<5)return false;
    const map=world.map;
    if(camp.fortification?.lastProject!=null&&dayOf(world)-camp.fortification.lastProject<2)return false;
    if(!camp.fortification){
      const hall=camp.buildings.find(b=>['hall','capital'].includes(b.type));
      if(!hall)return false;
      const occupied=new Set(world.camps.flatMap(c=>[c.p,c.project?.p,...c.buildings.map(b=>b.p),...(c!==camp&&c.fortification?ringTiles(c,c.fortification.radius).filter(t=>reservedWall(c,t.p,world)).map(t=>t.p):[])]));
      const ruinTiles=new Set(world.ruins.map(b=>b.p));
      for(let r=4;r<=9;r++){
        if(Math.max(Math.abs(xOf(hall.p)-xOf(camp.p)),Math.abs(yOf(hall.p)-yOf(camp.p)))>=r-2)continue;
        const ring=ringTiles(camp,r);
        if(!ring.length||ring.some(({p})=>!wallWorkLegal(world,camp,p)||occupied.has(p)||ruinTiles.has(p)))continue;
        const gates=reachableRingGates(world,camp,hall,ring,[r,r,r,r]);
        if(!gates)continue;
        camp.fortification={radius:r,gates:gates.map(t=>t.p)};
        log(world,'城防',camp.name+'开始筹建围合城心的城墙。',camp.p);
        break;
      }
      // Do not flatten the map or move existing houses when a river, mine or
      // road occupies all symmetric outlines. Try a compact offset rectangle,
      // keeping the original hall clearance and at least two reachable gates.
      if(!camp.fortification){
        const cx=xOf(camp.p),cy=yOf(camp.p),hx=xOf(hall.p)-cx,hy=yOf(hall.p)-cy;
        const legal=new Map(),ok=p=>{
          if(!legal.has(p))legal.set(p,wallWorkLegal(world,camp,p)&&!occupied.has(p)&&!ruinTiles.has(p));
          return legal.get(p);
        };
        for(const bounds of fallbackBounds()){
          const [l,r,t,b]=bounds;
          if(hx<=-l+2||hx>=r-2||hy<=-t+2||hy>=b-2)continue;
          if(cx-l<0||cx+r>=WIDTH||cy-t<0||cy+b>=HEIGHT)continue;
          const ring=ringTiles(camp,Math.max(4,...bounds),bounds);
          if(!ring.length||ring.some(({p})=>!ok(p)))continue;
          const gates=reachableRingGates(world,camp,hall,ring,bounds);
          if(!gates)continue;
          camp.fortification={radius:Math.max(4,...bounds),bounds:bounds.slice(),gates:gates.map(q=>q.p)};
          log(world,'城防',camp.name+'依山临水调整城墙走向，开始筹建城防。',camp.p);
          break;
        }
      }
    }
    const plan=camp.fortification;
    if(!plan)return false;
    const ring=ringTiles(camp,plan.radius),occupied=new Set(world.camps.flatMap(c=>[c.p,c.project?.p,...c.buildings.map(b=>b.p)]));
    // Build gates first so partial walls never seal the town; no instant full ring.
    const next=ring.filter(t=>!occupied.has(t.p)&&!world.ruins.some(b=>b.p===t.p)&&wallSiteLegal(world,camp,t.p))
      .sort((a,b)=>Number(plan.gates.includes(b.p))-Number(plan.gates.includes(a.p))||a.p-b.p)[0];
    if(!next)return false;
    if(map.road[next.p]&&!plan.gates.includes(next.p))plan.gates.push(next.p);
    const type=plan.gates.includes(next.p)?'citygate':'rampart';
    const project={p:next.p,type,tier:1,wallAxis:next.axis,progress:0,materials:false,worker:null};
    if(!funded(camp,project))return false;
    camp.project=project;plan.lastProject=dayOf(world);standingByWorld.delete(world);return true;
  }

  const diagonalStep = 1.414;
  const throwRange = 4.5;
  const throwLife = 3;
  // Window for the renderer to see newly felled trees even after a batched step.
  const fellingRetention = 64;
  const residentTerrain = (map,p) => {
    const tile=map.tiles[p];
    return tile!==undefined && tile!==T.sea && tile!==T.rock && !wallBlocks(map,p);
  };
  const canSwimWalk = (map,p) => residentTerrain(map,p) && !map.fire?.[p];
  const dryLand = (map,p) => isWalkable(map,p) && !isWater(map.tiles[p]);
  const swimmingTile = tile => tile===T.ford || tile===T.shallow;

  function residentEdge(map,from,to,canWalk=canSwimWalk) {
    if (!canWalk(map,to)||wallBlocks(map,to)) return false;
    const dx=xOf(to)-xOf(from),dy=yOf(to)-yOf(from);
    if (Math.abs(dx)>1 || Math.abs(dy)>1 || (!dx && !dy)) return false;
    return !dx || !dy || canWalk(map,from+dx)&&!wallBlocks(map,from+dx) || canWalk(map,from+dy*WIDTH)&&!wallBlocks(map,from+dy*WIDTH);
  }

  function rockFreeThrow(map,from,to) {
    if (map.tiles[from]===T.rock) return false;
    const dx=xOf(to)-xOf(from),dy=yOf(to)-yOf(from);
    const width=Math.abs(dx),height=Math.abs(dy),sx=Math.sign(dx),sy=Math.sign(dy)*WIDTH;
    let x=0,y=0,p=from;
    while (x<width || y<height) {
      const horizontal=(2*x+1)*height,vertical=(2*y+1)*width;
      if (horizontal===vertical && (map.tiles[p+sx]===T.rock||wallBlocks(map,p+sx)) && (map.tiles[p+sy]===T.rock||wallBlocks(map,p+sy))) return false;
      if (horizontal<=vertical) { x++;p+=sx; }
      if (vertical<=horizontal) { y++;p+=sy; }
      if (map.tiles[p]===T.rock||wallBlocks(map,p)) return false;
    }
    return true;
  }

  function canDeliver(map,from,to) {
    const dx=xOf(to)-xOf(from),dy=yOf(to)-yOf(from);
    return dx*dx+dy*dy<=throwRange*throwRange && dryLand(map,to) && rockFreeThrow(map,from,to);
  }
  const residentDirections = [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
  const routeScratch = {
    visits:new Uint32Array(WIDTH*HEIGHT), costs:new Float64Array(WIDTH*HEIGHT),
    previous:new Int32Array(WIDTH*HEIGHT), epoch:0
  };
  // Natural changes between dry terrain types preserve route connectivity.
  const traversalRevision = map => (map.revision ?? 0) - (map.dryRevision ?? 0);
  const residentRegions=new WeakMap();
  const simulatingMaps=new WeakSet();

  function movementRegions(map) {
    const cacheable=simulatingMaps.has(map);
    const cached=cacheable?residentRegions.get(map):null;
    if (cached && cached.revision===traversalRevision(map)) return cached.labels;
    const labels=new Int32Array(map.tiles.length), queue=new Int32Array(map.tiles.length);
    let region=0;
    // A permitted diagonal always has an orthogonal approach, so four neighbors give the same components.
    for (let at=0;at<labels.length;at++) {
      if (labels[at] || !residentTerrain(map,at)) continue;
      labels[at]=++region;
      queue[0]=at;
      let tail=1;
      for(let head=0;head<tail;head++){
        const p=queue[head];
        for(const next of neighbors(p)){
          if(labels[next]!==0 || !residentTerrain(map,next))continue;
          labels[next]=region;queue[tail++]=next;
        }
      }
    }
    if (cacheable) residentRegions.set(map,{revision:traversalRevision(map),labels});
    return labels;
  }

  function sameMovementRegion(map,start,target,delivery) {
    const labels=movementRegions(map),region=labels[start];
    if (region && labels[target]===region) return true;
    const exits=region ? null : neighbors(start);
    if (exits && !exits.some(p=>canSwimWalk(map,p))) return false;
    if (!delivery) return Boolean(exits?.some(p=>canSwimWalk(map,p) && labels[p]===labels[target]));
    const tx=xOf(target),ty=yOf(target);
    for(let y=Math.max(0,ty-4);y<=Math.min(HEIGHT-1,ty+4);y++)
      for(let x=Math.max(0,tx-4);x<=Math.min(WIDTH-1,tx+4);x++){
        const p=index(x,y);
        if(labels[p] && (labels[p]===region || exits?.some(q=>canSwimWalk(map,q) && labels[p]===labels[q])) &&
            canDeliver(map,p,target))return true;
      }
    return false;
  }

  function routePush(heap,node) {
    let i=heap.length;
    heap.push(node);
    while (i>0) {
      const parent=(i-1)>>1;
      if (heap[parent].priority<=node.priority) break;
      heap[i]=heap[parent];i=parent;
    }
    heap[i]=node;
  }

  function routePop(heap) {
    const first=heap[0],last=heap.pop();
    if (!heap.length) return first;
    let i=0;
    while (2*i+1<heap.length) {
      let child=2*i+1;
      if (child+1<heap.length && heap[child+1].priority<heap[child].priority) child++;
      if (last.priority<=heap[child].priority) break;
      heap[i]=heap[child];i=child;
    }
    heap[i]=last;
    return first;
  }

  function residentPath(map,start,target,delivery=false,limit=Math.max(32,Math.ceil(distance(start,target)*2)+16),canWalk=canSwimWalk) {
    if (delivery ? !dryLand(map,target) : !canWalk(map,target)) return null;
    if (delivery ? canDeliver(map,start,target) : start===target) return [];
    // Two road steps cost at least 1.44, so an adjacent dry tile costs less directly.
    if (!delivery && dryLand(map,target) && residentEdge(map,start,target,canWalk)) return [target];
    if (!sameMovementRegion(map,start,target,delivery)) return null;
    const {visits,costs,previous}=routeScratch;
    const epoch=++routeScratch.epoch;
    if (epoch===0xffffffff) { visits.fill(0);routeScratch.epoch=0; }
    const sx=xOf(start),sy=yOf(start),tx=xOf(target),ty=yOf(target);
    const left=Math.max(0,sx-limit),right=Math.min(WIDTH-1,sx+limit);
    const top=Math.max(0,sy-limit),bottom=Math.min(HEIGHT-1,sy+limit);
    const near=(x,y)=>{
      const dx=Math.abs(tx-x),dy=Math.abs(ty-y);
      const length=Math.max(dx,dy)+(diagonalStep-1)*Math.min(dx,dy);
      return Math.max(0,length-(delivery?throwRange*diagonalStep:0))*.72;
    };
    // A* uses the lowest possible road cost as its distance bound.
    const heap=[{p:start,cost:0,priority:near(sx,sy)}];
    visits[start]=epoch;costs[start]=0;
    while (heap.length) {
      const {p,cost}=routePop(heap);
      if (cost!==costs[p]) continue;
      if (delivery ? canDeliver(map,p,target) : p===target) {
        const path=[];
        for (let q=p;q!==start;q=previous[q]) path.push(q);
        return path.reverse();
      }
      const x=xOf(p),y=yOf(p);
      for (const offset of residentDirections) {
        const dx=offset[0],dy=offset[1];
        const nx=x+dx,ny=y+dy;
        if (nx<left || nx>right || ny<top || ny>bottom) continue;
        const next=p+dx+dy*WIDTH,diagonal=dx && dy;
        if (!canWalk(map,next) || diagonal && !canWalk(map,p+dx) && !canWalk(map,p+dy*WIDTH)) continue;
        const tile=map.tiles[next],road=map.road[next];
        const terrainCost=tile===T.shallow?2.15:tile===T.ford?1.7:road===2?.72:road===1?.86:1;
        const total=cost+terrainCost*(diagonal?diagonalStep:1);
        if (visits[next]===epoch && costs[next]<=total) continue;
        visits[next]=epoch;costs[next]=total;previous[next]=p;
        routePush(heap,{p:next,cost:total,priority:total+near(nx,ny)});
      }
    }
    return null;
  }

  const deliveryTask = type => type==='haul' || type==='forgeHaul';
  const failedResidentPaths = new WeakMap();
  const residentPathCache = new WeakMap();

  // Fast common path cache remains terrain-only; recheck gate permissions
  // at the actual use site. Diplomatic closure can invalidate an old saved
  // path without changing the terrain revision.
  function factionWalk(world,unit,base){
    if(!fortificationHas(world.map))return base;
    const faction=campAt(world,unit.camp)?.tribe;
    return (m,p)=>base(m,p)&&!militaryWallBlocks(world,p,faction);
  }
  function routeResident(world,unit,target,delivery){
    const path=routeResidentBase(world,unit,target,delivery);
    if(!path||!fortificationHas(world.map))return path;
    const walk=factionWalk(world,unit,canSwimWalk);let from=unit.p;
    for(const next of path){
      if(!residentEdge(world.map,from,next,walk))return residentPath(world.map,unit.p,target,delivery,undefined,walk);
      from=next;
    }
    return path;
  }
  function routeResidentBase(world,unit,target,delivery) {
    const {map}=world;
    if (!simulatingMaps.has(map)) return residentPath(map,unit.p,target,delivery);
    const failure = failedResidentPaths.get(unit);
    const revision = traversalRevision(map);
    if (failure && failure.target === target && failure.start === unit.p &&
        failure.delivery === delivery && failure.revision === revision && failure.fire===map.fireRevision &&
        failure.until > world.tick) return null;
    let cache=residentPathCache.get(map);
    if (!cache || cache.revision!==revision || cache.roads!==map.roadRevision || cache.fire!==map.fireRevision) {
      cache={revision,roads:map.roadRevision,fire:map.fireRevision,paths:new Map()};
      residentPathCache.set(map,cache);
    }
    const key=(unit.p*map.tiles.length+target)*2+Number(delivery);
    const cached=cache.paths.get(key);
    if (cached) return cached;
    const path = residentPath(map,unit.p,target,delivery);
    if (!path) failedResidentPaths.set(unit,{target,start:unit.p,delivery,revision,fire:map.fireRevision,until:world.tick+4});
    else if (path.length>1) {
      if (cache.paths.size>=2048) cache.paths.clear();
      cache.paths.set(key,path);
    }
    return path;
  }
  function warehouseFor(camp,unit,world){
    if(unit.cargoKind===RESOURCE.food&&unit.foodKind==='wheat'){
      const relief=reliefGranaryIntake(world,camp,unit);
      if(relief){
        const target=relief.building.p,task=unit.task, next=task?.path?.[task.cursor];
        // Reuse the already walking path; an unreachable special warehouse
        // never blocks ordinary wheat delivery. A failed route falls back.
        if(canDeliver(world.map,unit.p,target)||
           task?.type==='haul'&&task.target===target&&next!=null&&residentTerrain(world.map,next)&&!world.map.fire?.[next]||
           routeResident(world,unit,target,true))return target;
      }
      return buildingIndex(camp).first.windmill?.p ?? camp.storeAt ?? camp.p;
    }
    return camp.storeAt ?? camp.p;
  }

  const occupancyByWorld = new WeakMap();
  const treeGrowthByMap = new WeakMap();
  const treeGrowthAge = map => {
    let ages = treeGrowthByMap.get(map);
    if (!ages) { ages = new Uint8Array(WIDTH * HEIGHT); treeGrowthByMap.set(map, ages); }
    return ages;
  };
  function clearTreeStage(world, p) {
    const map = world?.map;
    if (!map?.treeStage || p < 0 || p >= map.treeStage.length) return;
    if (map.treeStage[p] !== 0) {
      map.treeStage[p] = 0;
      treeGrowthAge(map)[p] = 0;
      sandbox?.dirty(world, p);
      if (p >= WIDTH) sandbox?.dirty(world, p - WIDTH);
    }
  }
  function inCampClearing(world,p) {
    const x=xOf(p),y=yOf(p);
    return world.camps.some(camp=>Math.abs(x-xOf(camp.p))<=3 && Math.abs(y-yOf(camp.p))<=3);
  }

  function clearForestTile(world,p) {
    const map=world.map;
    if(!sandboxMaps.has(map) || !Number.isInteger(p) || p<0 || p>=map.tiles.length)return false;
    const wood=map.resource[p]===RESOURCE.wood;
    const stage=Boolean(map.treeStage?.[p]);
    const forest=map.tiles[p]===T.forest;
    if(!wood && !stage && !forest)return false;
    if(wood)map.resource[p]=map.stock[p]=map.capacity[p]=0;
    if(forest)map.tiles[p]=T.grass;
    if(stage)clearTreeStage(world,p);
    sandbox?.dirty(world,p);
    for(const q of neighbors(p))if(q>=0)sandbox?.dirty(world,q);
    return true;
  }

  function clearCampForest(world,camp) {
    if(!sandboxMaps.has(world.map))return;
    const x=xOf(camp.p),y=yOf(camp.p);
    for(let yy=Math.max(0,y-3);yy<=Math.min(HEIGHT-1,y+3);yy++)
      for(let xx=Math.max(0,x-3);xx<=Math.min(WIDTH-1,x+3);xx++)clearForestTile(world,index(xx,yy));
  }

  function tileOccupancy(world) {
    let cache = occupancyByWorld.get(world);
    if (!cache || cache.tick !== world.tick) {
      const counts = new Map(), targets = new Map();
      for (const u of aliveUnits(world)) {
        if (u.embarked || u.insideBuilding != null) continue;
        counts.set(u.p, (counts.get(u.p) ?? 0) + 1);
        const t = u.task?.target;
        if (t != null) targets.set(t, (targets.get(t) ?? 0) + 1);
      }
      cache = { tick: world.tick, counts, targets, reserved:new Map() };
      occupancyByWorld.set(world, cache);
    }
    return cache;
  }
  function claimSpreadSlot(world, p) {
    const { reserved } = tileOccupancy(world);
    reserved.set(p, (reserved.get(p) ?? 0) + 1);
  }
  const standingByWorld = new WeakMap();
  function standingTiles(world) {
    let layout=standingByWorld.get(world);
    if (layout?.tick===world.tick) return layout.blocked;
    const blocked=new Set();
    for (const camp of world.camps) {
      blocked.add(camp.p);
      if (camp.project && camp.project.type!=='field') blocked.add(camp.project.p);
      for (const building of camp.buildings) if (building.type!=='field') blocked.add(building.p);
    }
    for (const ruin of world.ruins) if (ruin.type!=='field') blocked.add(ruin.p);
    standingByWorld.set(world,{tick:world.tick,blocked});
    return blocked;
  }

  const canStand = (map,blocked,p) => dryLand(map,p) && !map.fire?.[p] && !blocked.has(p);
  function standingPenalty(map,blocked,p) {
    let closed=0;
    for (const q of neighbors(p)) if (!canStand(map,blocked,q)) closed++;
    return (closed>=2 ? 5 : 0) + closed*.85 + (map.road[p] ? -.5 : map.tiles[p]===T.forest ? .5 : 0);
  }

  function standingLoad(occupancy,p,unit) {
    const {counts,targets,reserved}=occupancy;
    return Math.max((counts.get(p) ?? 0)-Number(unit?.p===p),
      (targets.get(p) ?? 0)-Number(unit?.task?.target===p),reserved.get(p) ?? 0);
  }

  function spreadTarget(world, target, unit, radius = 2, filter = null) {
    const map = world.map;
    if (target == null || target < 0 || target >= map.tiles.length) return -1;
    const occupancy=tileOccupancy(world), blocked=standingTiles(world);
    const load = p => standingLoad(occupancy,p,unit);
    const ok = p => canStand(map,blocked,p) && (!filter || filter(p));
    if (ok(target) && load(target) < 1 && standingPenalty(map,blocked,target)<=.85) {
      claimSpreadSlot(world, target);
      return target;
    }
    const cx = xOf(target), cy = yOf(target);
    let best = ok(target) ? target : -1;
    let bestScore = best >= 0 ? load(target)*30 + standingPenalty(map,blocked,target) : Infinity;
    const uid = unit?.id ?? 1;
    for (let dy = -radius; dy <= radius; dy++) {
      const ny = cy + dy;
      if (ny < 0 || ny >= HEIGHT) continue;
      for (let dx = -radius; dx <= radius; dx++) {
        const nx = cx + dx;
        if (nx < 0 || nx >= WIDTH || (dx === 0 && dy === 0)) continue;
        const p = ny * WIDTH + nx;
        if (!ok(p)) continue;
        const score = load(p)*30 + standingPenalty(map,blocked,p) + Math.hypot(dx,dy) + hash(uid*313+p*71)*.45;
        if (score < bestScore) { bestScore = score; best = p; }
      }
    }
    if (best >= 0) { claimSpreadSlot(world, best); return best; }
    return -1;
  }
  function ringSlot(world, center, slotIndex, total = 8, minR = 1, maxR = 3, options = {}) {
    const map = world.map;
    if (center == null || center < 0 || center >= map.tiles.length) return -1;
    const cx = xOf(center), cy = yOf(center);
    const {unit,filter,formation}=options;
    const blocked=standingTiles(world), occupancy=formation ? null : tileOccupancy(world);
    const count = Math.max(1, total);
    const baseAngle = hash(center * 71 + 19) * Math.PI * 2;
    const desired = (baseAngle+(slotIndex/count)*2*Math.PI+Math.PI)%(2*Math.PI)-Math.PI;
    const desiredR = minR + (maxR - minR) * (0.45 + 0.45 * ((slotIndex % 2) ? 1 : 0));
    let best = -1, bestScore = Infinity;
    for (let dy = -maxR; dy <= maxR; dy++) {
      const ny = cy + dy;
      if (ny < 0 || ny >= HEIGHT) continue;
      for (let dx = -maxR; dx <= maxR; dx++) {
        const nx = cx + dx;
        if (nx < 0 || nx >= WIDTH) continue;
        const dist = Math.hypot(dx, dy);
        if (dist < minR || dist > maxR) continue;
        const p = ny * WIDTH + nx;
        if (!canStand(map,blocked,p) || formation?.has(p) || filter && !filter(p)) continue;
        const diff=Math.abs(Math.atan2(dy,dx)-desired);
        const load=occupancy ? standingLoad(occupancy,p,unit) : 0;
        const score = load*30 + standingPenalty(map,blocked,p) + Math.min(diff,2*Math.PI-diff)*2.2 + Math.abs(dist-desiredR)*.9;
        if (score < bestScore) { bestScore = score; best = p; }
      }
    }
    if (best >= 0) {
      if (formation) formation.add(best);
      else claimSpreadSlot(world,best);
    }
    return best;
  }

  function militaryCenter(world,camp) {
    const {first}=buildingIndex(camp);
    for (const site of [first.barracks,first.watchtower])
      if (site && (site.hp ?? 1)>0 && safeWalk(world.map,site.p)) return site.p;
    const blocked=standingTiles(world), map=world.map;
    const nearby=roamTiles(map,camp.p,5,safeWalk);
    return nearby.find(p=>distance(p,camp.p)>=3 && world.zoneCamps[sandbox.zoneAt(p)]===camp.id &&
      canStand(map,blocked,p) && standingPenalty(map,blocked,p)<=0 &&
      (map.road[p] || map.tiles[p]===T.grass || map.tiles[p]===T.meadow)) ?? camp.p;
  }

  function orderAtCamp(world,unit,type,camp,preferred=null) {
    if (preferred!=null && order(world,unit,type,preferred)) return true;
    const center=camp.storeAt ?? camp.p;
    const attempted=new Set();
    for (let i=0;i<3;i++) {
      const slot=ringSlot(world,center,unit.id%31,31,2,5,{unit,filter:p=>!attempted.has(p)});
      if (slot<0) break;
      if (order(world,unit,type,slot)) return true;
      attempted.add(slot);
    }
    return false;
  }

  function order(world, unit, type, target, other = {}) {
    if (target==null || target<0) return false;
    let path = null;
    if (deliveryTask(type)) {
      const spot = spreadTarget(world, target, unit, 2, p => canDeliver(world.map, p, target));
      if (spot >= 0 && spot !== target) path = routeResident(world, unit, spot, false);
    }
    path ??= type==='withdraw'&&unit.militia&&safeWalk(world.map,unit.p)?
      pathFrom(routes(world.map,unit.p,Infinity,target,factionWalk(world,unit,safeWalk)),unit.p,target):
      routeResident(world,unit,target,deliveryTask(type));
    if (!path) return false;
    setTask(world,unit,{ type, target, path, cursor: 0, progress: 0, ...other });
    unit.insideBuilding=null;
    return true;
  }

  function ferryRoute(map, start, target) {
    const land = routes(map,start,Infinity,target,safeWalk);
    if (land.steps[target] >= 0) return land;
    return routes(map,start,Infinity,target,(terrain,p) => p >= 0 && p < terrain.tiles.length && terrain.tiles[p] !== T.rock && !terrain.fire?.[p]);
  }

  function orderFerry(world, unit, type, target) {
    const path = pathFrom(ferryRoute(world.map,unit.p,target),unit.p,target);
    if (!path) return false;
    unit.insideBuilding=null;
    setTask(world,unit,{ type, target, path, cursor: 0, progress: 0, ferry:true });
    return true;
  }

  const campIndex = new WeakMap();
  function campAt(world,id) {
    if (id == null) return undefined;
    let cache = campIndex.get(world);
    if (!cache || cache.list !== world.camps || cache.size !== world.camps.length) {
      cache = { list:world.camps,size:world.camps.length,ids:new Map(world.camps.map(camp=>[camp.id,camp])) };
      campIndex.set(world,cache);
    }
    return cache.ids.get(id);
  }
  const peopleIndex = new WeakMap();
  function personAt(world, id) {
    if (id == null) return undefined;
    let cache = peopleIndex.get(world);
    if (!cache || cache.list !== world.units || cache.size !== world.units.length) {
      cache = { list:world.units, size:world.units.length, ids:new Map(world.units.map(unit => [unit.id,unit])) };
      peopleIndex.set(world,cache);
    }
    return cache.ids.get(id);
  }
  const campMembers = new WeakMap();
  const noMembers = Object.freeze([]);
  function membersChanged(world) {
    world.memberRevision = (world.memberRevision ?? 0) + 1;
  }
  function ensureMembersCache(world) {
    let cache = campMembers.get(world);
    if (!cache || cache.tick !== world.tick || cache.revision !== world.memberRevision || cache.units !== world.units || cache.size !== world.units.length) {
      const buckets = new Map(), alive = [];
      for (const unit of world.units) if (unit.alive) {
        alive.push(unit);
        const bucket = buckets.get(unit.camp);
        if (bucket) bucket.push(unit);
        else buckets.set(unit.camp,[unit]);
      }
      cache = { tick:world.tick, revision:world.memberRevision, units:world.units, size:world.units.length, buckets, alive };
      campMembers.set(world,cache);
    }
    return cache;
  }
  function members(world, camp) {
    return ensureMembersCache(world).buckets.get(camp.id) ?? noMembers;
  }
  function membersByCamp(world) {
    return ensureMembersCache(world).buckets;
  }
  function aliveUnits(world) {
    return ensureMembersCache(world).alive;
  }

  function moveMember(world,unit,campId) {
    if (unit.camp === campId) return;
    // A transfer cannot carry the old city's freight membership into a new city.
    const trip=unit.trip==null?null:world.expeditions.find(t=>t.id===unit.trip);
    if(isFreight(trip))releaseFreightMember(world,unit,trip);
    unit.camp = campId;
    membersChanged(world);
  }
  function tribeOf(world, camp) { return camp ? world.tribes[camp.tribe] : null; }
  function tribePopulation(world, id) {
    const out = [];
    for (const camp of world.camps) if (camp.formed && camp.tribe === id) {
      for (const unit of members(world, camp)) out.push(unit);
    }
    return out;
  }
  function leaderOf(world, camp) {
    const leader = camp ? personAt(world, camp.leader) : null;
    return leader?.alive && leader.camp === camp.id ? leader : null;
  }
  const cityBuildings=new WeakMap();
  function buildingIndex(camp) {
    const {buildings}=camp;
    let info=cityBuildings.get(camp);
    if (!info || info.buildings!==buildings || info.count!==buildings.length) {
      info={buildings,count:buildings.length,first:Object.create(null),counts:Object.create(null),homes:new Map()};
      for (const b of buildings) {
        info.first[b.type] ??= b;
        info.counts[b.type]=(info.counts[b.type] ?? 0)+1;
        if (structures[b.type]?.beds && !info.homes.has(b.p)) info.homes.set(b.p,b);
      }
      cityBuildings.set(camp,info);
    }
    return info;
  }
  function buildingCount(camp, type) { return buildingIndex(camp).counts[type] ?? 0; }
  const has = (unit, skill) => unit.card.skills.includes(skill);
  const temper = (unit, trait) => unit.card.temper.includes(trait);
  // Existing rare-awakening talent: world combat only, never ranged or Arena.
  const meleeDamageFactor = (unit,weapon='sword') => weapon!=='bow'&&unit?.card?.skills?.includes('霸王之勇')?1.2:1;

  function foodTotal(camp) {
    const {berries,wheat,bread,meat,fish}=camp.foods;
    return berries+wheat+bread+meat+fish;
  }

  function eatFood(camp,amount,unit=null) {
    // Same ration, different food choice. Never skip a necessary meal or
    // eat raw wheat before bread: wheat is also a real milling input.
    const frugal=Boolean(unit&&temper(unit,'节俭')&&!unit.guard&&!unit.trip&&!unit.embarked&&!unit.expeditionBoat);
    const offeredPremium=frugal?camp.foods.bread+camp.foods.meat+camp.foods.fish:0;
    let left=amount,premium=0,berries=0;
    for (const kind of frugal?frugalMealOrder:mealOrder) {
      const eaten=Math.min(left,camp.foods[kind]);
      camp.foods[kind]-=eaten;
      left-=eaten;
      if (kind==='berries')berries+=eaten;
      else if(kind!=='wheat')premium+=eaten;
      if (left<=1e-9) break;
    }
    if (unit && premium>=amount*.5 && amount>0) unit.mood=clamp(unit.mood+1,-100,100);
    // Only report a choice if a meaningful alternate meal was available and
    // berries actually replaced it; forced berry-only meals are not a virtue.
    return frugal&&amount>0&&left<=1e-9&&offeredPremium>=amount*.5&&berries>=amount*.5;
  }

  const frugalMealThought='吃些浆果，把好粮留给大家';
  function showFrugalMeal(world,unit,camp,chose) {
    return Boolean(chose&&unit.alive&&camp?.formed&&!camp.low&&!campInCrisis(world,camp)&&
      !unit.inCombat&&!unit.marching&&!unit.attackTarget&&!unit.quarrel&&!unit.guard&&!unit.trip&&
      !unit.embarked&&!unit.expeditionBoat&&!unit.militia&&!world.map.fire?.[unit.p]&&
      !(unit.thoughtUntil>=world.tick)&&(!unit.task||['eat','rest','wander','homeRest','play','socialize','treeNap'].includes(unit.task.type)));
  }

  function wireFood(camp) {
    const legacy=camp.store.food;
    if (!camp.foods || foodKinds.some(kind=>!Number.isFinite(camp.foods[kind]) || camp.foods[kind]<0))
      camp.foods={berries:Number.isFinite(legacy)?Math.max(0,legacy):0,wheat:0,bread:0,meat:0,fish:0};
    Object.defineProperty(camp.store,'food',{enumerable:true,configurable:true,get:()=>foodTotal(camp),set:value=>{
      if (!Number.isFinite(value)) return;
      const delta=Math.max(0,value)-foodTotal(camp);
      if (delta>0) camp.foods.berries+=delta;
      else if (delta<0) eatFood(camp,-delta);
    }});
  }

  function ensureBonfire(world,camp) {
    if (dryLand(world.map,camp.p) && !world.ruins.some(b=>b.p===camp.p) &&
        !camp.buildings.some(b=>b.type==='bonfire' || b.p===camp.p))
      camp.buildings.unshift({type:'bonfire',p:camp.p,tier:1});
  }

  function legacyCampName(world, id) {
    const used = new Set();
    for (const c of world.camps) if (c.name) used.add(c.name);
    for (const t of Object.values(world.tribes ?? {})) if (t?.name) used.add(t.name);
    if (id <= campNames.length) {
      const first = campNames[(id + world.seed) % campNames.length];
      if (!used.has(first)) return first;
      for (const n of campNames) if (!used.has(n)) return n;
    }
    const total = campNameHeads.length * campNameTails.length;
    const start = Math.abs((world.seed * 31 + id * 17) % total);
    for (let step = 0; step < total; step++) {
      const idx = (start + step * 7) % total;
      const head = campNameHeads[Math.floor(idx / campNameTails.length)];
      const tail = campNameTails[idx % campNameTails.length];
      if (head === tail) continue;
      const candidate = head + tail;
      if (!used.has(candidate)) return candidate;
    }
    return campNameHeads[id % campNameHeads.length] + campNameTails[(id * 3) % campNameTails.length];
  }

  // Place and polity names use their own deterministic hash, never the simulation RNG.
  // A custom map (Arena) retains the legacy naming path.
  const placeNames = {
    coast: '沧浦 澄湾 白沙 海陵 云港 望潮 临海 珠湾 鲸津 盐渚 鸥洲 长汀 明浦 鹭湾 鹤汀 听涛 东浦 远帆 碧涛 潮安 石港 松湾 碧浦 曲湾'.split(' '),
    river: '临津 云津 渭川 柳渡 洛川 泽阳 清河 淮安 望津 临沅 曲水 广津 河阳 雁汀 临泽 白芦 澄川 石渡 南津 兰渚 泉口 汀原 平渡 江陵'.split(' '),
    mountain: '雁门 苍陵 云关 石梁 岐山 青峪 松岫 长岭 云中 白崖 陇西 岳阳 鹿鸣 岩关 北岭 鹤岭 鹿门 松关 望岳 峻谷 铁岭 寒岩 山阴 嵩原'.split(' '),
    forest: '松原 栖梧 竹溪 枫桥 鹿林 兰溪 棠阴 鹤林 青梧 桐庐 望林 安松 曲林 竹坞 柏林 清樾 枫原 翠谷 叶塘 柞原 秀林 榆溪 木兰 松泉'.split(' '),
    plain: '广野 平阳 安陆 长宁 景阳 怀宁 永安 望原 乐平 丰城 华亭 文昌 定远 新野 禾原 安丰 嘉禾 明原 昭宁 宁朔 兴平 金城 阳谷 高阳'.split(' ')
  };
  const realmSingle = [...'雍岐燕虞代陈黎越魏郑宋卫鲁齐楚吴晋秦梁韩舒徐邢薛许唐纪申丰滕蔡宁周息霍庸巴蜀'];
  const realmDouble = {
    coast:'沧澜 海宁 东海 临海 潮安 澜州'.split(' '),
    river:'云泽 江淮 淮宁 清川 泽宁 澄安'.split(' '),
    mountain:'云中 朔宁 苍岭 安西 北辰 定山'.split(' '),
    forest:'青梧 长乐 林安 兰陵 永宁 昭林'.split(' '),
    plain:'广宁 西宁 永安 大宁 宣平 天和'.split(' ')
  };
  // Fictional regional naming palettes. The input is the explicit source-place label,
  // not inferred ethnicity, personal names, combat attributes, or any card mutation.
  const namingProfiles={
    local:{label:'山河本土'},
    china:{label:'华夏风'},
    japan:{label:'和风',realms:'月濑 瑞穗 出云 朝日 白川 若狭 天城 青岚'.split(' '),
      cities:{
        coast:'潮见 白滨 雾浦 海音 青湾 汐原'.split(' '),river:'水原 清濑 川端 八桥 花渡 木津'.split(' '),
        mountain:'雾坂 青峰 赤岭 高坂 风峪 云坂'.split(' '),forest:'森野 杉原 松影 椿森 若叶 青木'.split(' '),plain:'稻泽 春野 丰丘 朝野 花原 夕原'.split(' ')
      }},
    korea:{label:'朝鲜半岛风',realms:'海东 松岳 晨光 白岳 金原 月城 鹤原 青罗'.split(' '),
      cities:{
        coast:'海津 松津 白浦 鹤浦 云港 青浦'.split(' '),river:'清川 江华 柳津 月川 白川 松川'.split(' '),
        mountain:'白岘 鹤岭 松岘 云岳 青岭 明岳'.split(' '),forest:'松林 青松 白杨 鹤林 乌竹 云林'.split(' '),plain:'平原 金泉 田原 芳谷 明德 新坪'.split(' ')
      }},
    britain:{label:'不列颠风',realms:'诺兰 艾尔德 韦斯顿 布兰维 格里芬 洛森 温德尔 贝尔文'.split(' '),stems:'奥文 布莱 格林 赫斯 埃文 贝尔 温德 克兰'.split(' ')},
    french:{label:'法兰西风',realms:'瓦洛 诺维尔 阿尔登 贝尔维 洛兰 奥蒙 维朗 塞文'.split(' '),stems:'阿维 贝尔 瓦洛 蒙特 索尔 诺维 洛兰 莫林'.split(' ')},
    germanic:{label:'中北欧风',realms:'维尔登 埃德兰 格伦堡 诺德 斯坦 贝格 哈尔德 瓦尔'.split(' '),stems:'林德 斯塔 贝格 诺德 埃尔 瓦尔 奥特 哈森'.split(' ')},
    slavic:{label:'东欧风',realms:'诺瓦 维斯克 格罗德 罗斯 卡林 米列 克拉维 兹拉'.split(' '),stems:'诺瓦 维拉 斯拉 索林 米尔 格罗 卡林 达林'.split(' ')},
    mediterranean:{label:'地中海风',realms:'赛拉 奥瑞亚 维兰特 卡洛瓦 艾利亚 弗洛 诺瓦 拉菲'.split(' '),stems:'赛拉 卢卡 奥瑞 维塔 卡洛 罗萨 贝纳 阿卡'.split(' ')},
    europe:{label:'欧洲混融风',realms:'阿尔文 诺兰 维兰 贝尔文 奥瑞 格伦 瓦伦 洛森'.split(' '),stems:'阿尔 诺兰 贝尔 瓦伦 维拉 格伦 奥文 赛拉'.split(' ')},
    southasia:{label:'南亚风',realms:'维兰 德瓦 阿南 萨拉 帕拉 罗阇 伽兰 明陀'.split(' '),stems:'莲那 德瓦 阿南 维拉 帕拉 吉兰 萨兰 摩罗'.split(' ')},
    westasia:{label:'西亚风',realms:'纳希尔 萨兰 塔维尔 阿玛尔 拉希尔 阿扎尔 米兰 达兰'.split(' '),stems:'纳希 萨兰 塔维 阿玛 拉希 达兰 米兰 泽兰'.split(' ')},
    southeast:{label:'东南亚风',realms:'安澜 南罗 清越 丹伽 嘉宁 兰纳 金湾 海宁'.split(' '),stems:'清罗 安河 嘉宁 兰纳 南嘉 金兰 明罗 海安'.split(' ')},
    northafrica:{label:'北非风',realms:'阿尔玛 塔米拉 纳赛尔 卡西尔 阿玛尔 塔拉 米萨 达玛'.split(' '),stems:'阿玛 塔米 纳赛 卡西 塔拉 米萨 达玛 纳尔'.split(' ')},
    africa:{label:'非洲多地域风',realms:'塞纳 卡鲁 恩加 塔鲁 马拉 苏纳 基兰 卢玛'.split(' '),stems:'塞纳 卡鲁 恩加 塔鲁 马拉 苏纳 基兰 卢玛'.split(' ')},
    northamerica:{label:'北美多地域风',realms:'枫湾 银岭 白松 星野 诺拉 远潮 蓝山 金溪'.split(' '),stems:'枫 银 松 雪 星 青 灰 鹿'.split(' ')},
    latinamerica:{label:'拉丁美洲风',realms:'索拉 卡斯蒂 洛萨 维拉 阿尔玛 塞拉 蒙塔 莫拉'.split(' '),stems:'索拉 洛萨 维拉 阿玛 塞拉 蒙塔 莫拉 卡萨'.split(' ')}
  };
  // Match exact country strings from the public card metadata; broad regions are a
  // fallback only. Unknown or mixed East Asian records are not assumed Chinese.
  const countryNamingGroups={
    china:['中国'],japan:['日本'],korea:['韩国','朝鲜'],
    britain:['英国','爱尔兰'],french:['法国','比利时'],
    germanic:['德国','奥地利','瑞士','荷兰','丹麦','瑞典','挪威','芬兰','冰岛'],
    slavic:['俄罗斯','乌克兰','白俄罗斯','波兰','捷克','斯洛伐克','塞尔维亚','保加利亚','克罗地亚','斯洛文尼亚'],
    mediterranean:['意大利','西班牙','葡萄牙','希腊','马耳他'],
    northamerica:['美国','加拿大'],latinamerica:['巴西','阿根廷','智利','墨西哥','秘鲁','哥伦比亚','古巴','乌拉圭','巴拉圭','委内瑞拉','厄瓜多尔','玻利维亚','尼加拉瓜','危地马拉','哥斯达黎加','巴拿马']
  };
  const explicitNamingStyles=new Map(Object.entries(countryNamingGroups).flatMap(([style,places])=>places.map(place=>[place,style])));
  const regionNamingStyles={欧洲:'europe',南亚:'southasia',西亚:'westasia',东南亚:'southeast',北非:'northafrica',
    东非:'africa',西非:'africa',非洲:'africa'};
  const terrainNameEnds={
    coast:['港','湾','浦','岬'],river:['津','渡','溪','河'],mountain:['岭','谷','峰','关'],forest:['林','森','谷','原'],plain:['原','野','丘','镇']
  };
  function cardNamingStyle(card){
    if(!card)return null;
    const place=typeof card.place==='string'?card.place.trim():'';
    const region=typeof card.region==='string'?card.region.trim():'';
    return explicitNamingStyles.get(place)??regionNamingStyles[region]??null;
  }
  function knownPersonStyle(world,unit,depth=0){
    const direct=cardNamingStyle(unit?.card);if(direct)return direct;
    if(depth>=2||!unit?.parents?.length)return null;
    const styles=unit.parents.map(id=>knownPersonStyle(world,personAt(world,id),depth+1));
    return styles.length>=2&&styles.every(s=>s&&s===styles[0])?styles[0]:null;
  }
  function royalNamingStyle(world,camp,leader=leaderOf(world,camp),includeFounder=true){
    // Only observed royal participants in the founding city vote. A founder and
    // sovereign each have two shares; actual adult clan members / spouse each one.
    const participants=new Map(),clan=leader?.clan;
    const add=(u,weight)=>{if(u?.alive&&ageOf(world,u)>=18&&u.camp===camp.id)
      participants.set(u.id,{u,weight:Math.max(weight,participants.get(u.id)?.weight??0)});};
    add(leader,2);if(includeFounder)add(personAt(world,camp.founder),2);
    if(leader?.spouse!=null)add(personAt(world,leader.spouse),1);
    if(clan!=null&&world.clans[clan])for(const u of members(world,camp))if(u.clan===clan)add(u,1);
    const scores=new Map();let total=0,known=0;
    for(const {u,weight} of participants.values()){
      total+=weight;const style=knownPersonStyle(world,u);
      if(style){known+=weight;scores.set(style,(scores.get(style)??0)+weight);}
    }
    const ordered=[...scores].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
    return known>=total*.5&&ordered[0]&&ordered[0][1]>=known*.60?ordered[0][0]:'local';
  }
  const namingStyleLabel=style=>namingProfiles[style]?.label??'山河本土';
  function culturePlaces(style,kind){
    const profile=namingProfiles[style];if(!profile||style==='local'||style==='china')return [];
    if(profile.cities)return profile.cities[kind]??[];
    return (profile.stems??[]).flatMap(stem=>terrainNameEnds[kind].map(tail=>stem+tail));
  }
  function nameTerrain(world,at){
    const cx=xOf(at),cy=yOf(at),tiles=world.map.tiles;
    let water=0,mountain=0,forest=0,total=0,near=Infinity,ford=0;
    for(let y=Math.max(0,cy-6);y<=Math.min(HEIGHT-1,cy+6);y++)
      for(let x=Math.max(0,cx-6);x<=Math.min(WIDTH-1,cx+6);x++){
        const d=Math.hypot(cx-x,cy-y);
        if(d>6)continue;
        const t=tiles[index(x,y)];total++;
        if(t===T.ford)ford++;
        if(isWater(t)||t===T.ford){water++;near=Math.min(near,d);}
        else if(t===T.rock||t===T.hill)mountain++;
        else if(t===T.forest)forest++;
      }
    if(near<=3 && water>=5){
      if(!ford&&(world.scenario==='islands'||water>total*.28))return 'coast';
      return 'river';
    }
    if(mountain>total*.17)return 'mountain';
    if(forest>total*.20)return 'forest';
    return 'plain';
  }
  function namesInUse(world,archive=false){
    const used=new Set(world.camps.map(c=>c.name));
    for(const realm of Object.values(world.tribes))if(realm?.name)used.add(realm.name);
    if(archive)for(const book of Object.values(world.royalArchive??{}))if(book?.name)used.add(book.name);
    return used;
  }
  function firstUnused(pool,seed,used){
    const offset=Math.floor(hash(seed)*pool.length);
    for(let i=0;i<pool.length;i++){
      const candidate=pool[(i+offset)%pool.length];
      if(!used.has(candidate))return candidate;
    }
    return null;
  }
  function pickCampName(world,id,at,style='local'){
    if(!sandboxMaps.has(world.map))return legacyCampName(world,id);
    const used=namesInUse(world),kind=nameTerrain(world,at);
    const seed=world.seed^Math.imul(id,1973)^Math.imul(at,431);
    const pool=placeNames[kind],cultural=culturePlaces(style,kind);
    let candidate=firstUnused(cultural,seed,used)??firstUnused(pool,seed,used);
    if(candidate)return candidate;
    // Preserve the regional vocabulary even if a heavily populated world exhausts its pool.
    for(const prefix of ['新','上','下','东','西','南','北']){
      candidate=firstUnused(pool.map(n=>prefix+n),seed,used);
      if(candidate)return candidate;
    }
    let n=id;while(used.has('聚落'+n))n++;
    return '聚落'+n;
  }
  function newRealmName(world,id,at,reserved=null,style='local'){
    const used=namesInUse(world,true),kind=nameTerrain(world,at);if(reserved)used.add(reserved);
    const seed=world.seed^Math.imul(id,3407)^Math.imul(at,811)^0x4d17;
    const regional=realmDouble[kind].filter(n=>!n.endsWith('国'));
    const cultural=namingProfiles[style]?.realms??[];
    const pools=[cultural,...(hash(seed+97)<.68?[realmSingle,regional]:[regional,realmSingle])];
    for(const pool of [...pools,Object.values(realmDouble).flat().filter(n=>!n.endsWith('国'))]){
      const compatible=reserved?pool.filter(n=>!reserved.includes(n)&&!n.includes(reserved)):pool;
      const name=firstUnused(compatible,seed,used);
      if(name)return name;
    }
    // A late world can exhaust both lists; add meaningful two-character alternatives.
    for(const prefix of ['新','上','东','西','南','北']){
      const name=firstUnused(realmSingle.map(n=>prefix+n),seed,used);
      if(name)return name;
    }
    let n=id;while(used.has('邦'+n))n++;
    return '邦'+n;
  }
  function royalRestorationName(world,id,leader){
    // A restoration is a declared continuity of an observed royal clan, never a surname guess.
    if(!Number.isSafeInteger(leader?.clan)||!world.clans?.[leader.clan])return null;
    const active=new Set(Object.entries(world.tribes).filter(([key])=>Number(key)!==id).map(([,realm])=>realm.name));
    const matches=Object.entries(world.royalArchive??{}).filter(([key,book])=>{
      const last=book?.rows?.at(-1);
      return Number(key)!==id&&!world.tribes[key]&&last?.kind==='end'&&
        last.from?.clan===leader.clan&&typeof book.name==='string'&&book.name!=='未载国名'&&
        !active.has(book.name);
    }).sort((a,b)=>b[1].rows.at(-1).tick-a[1].rows.at(-1).tick||Number(a[0])-Number(b[0]));
    return matches[0]?.[1].name??null;
  }

  const realmColors = Object.freeze([
    '#ffd16b','#58e1eb','#ff8e97','#c7a2ff','#bcdf59','#ffa276','#70b4ff','#f183d3',
    '#70e1ab','#eed39f','#ff566c','#b2c7ff','#f4f479','#e286ff','#ffb4ec','#f2f4ed'
  ]);
  function realmColorIndex(world,id) {
    return world?.tribes[id]?.colorIndex ?? (Math.max(1,id ?? 1)-1)%realmColors.length;
  }

  function newRealmColor(world,id,p,sourceCamp) {
    const used = new Map(), nearby = new Map(), adjacentColors = new Set();
    const adjacent = sourceCamp == null ? null : sandbox.neighboringRealms(world,sourceCamp);
    for (const camp of world.camps) if (camp.tribe !== id && world.tribes[camp.tribe] && members(world,camp).length) {
      const color = realmColorIndex(world,camp.tribe);
      if (adjacent?.has(camp.tribe)) adjacentColors.add(color);
      used.set(color,(used.get(color) ?? 0)+1);
      const gap = distance(p,camp.p);
      nearby.set(color,Math.min(gap,nearby.get(color) ?? Infinity));
    }
    const fallback = realmColorIndex(null,id);
    const colors = realmColors.map((_,index)=>(index+fallback)%realmColors.length);
    return colors.find(index=>!used.has(index)) ?? colors.sort((a,b)=>
      Number(adjacentColors.has(a))-Number(adjacentColors.has(b)) || nearby.get(b)-nearby.get(a) || used.get(a)-used.get(b))[0];
  }

  function makeCamp(world, at, tribe = null, founderCard=null) {
    const id = world.nextCamp++;
    const sandboxNaming=sandboxMaps.has(world.map);
    const style=sandboxNaming?(world.tribes[tribe]?.nameStyle??cardNamingStyle(founderCard)??'local'):'local';
    const name = pickCampName(world, id, at,style);
    const camp = { id, p: at, tribe: tribe ?? id, name, formed: false, opened: dayOf(world), store: { food: 0, wood: 0, stone: 0, iron: 0, tools: 0 },
      buildings: [], project: null, army:null, capture:0, captureBy:null, captureLocked:false, loyalty:1000, armory:[], founder: null, leader: null, deposits: 0, today: { gain: 0, usual: 0, extra: 0 },
      last: { gain: 0, usual: 0, extra: 0 }, low: false, lastTrip: -60, stableDays: 0, harvests: 0 };
    world.tribes[camp.tribe] ??= { level: 1, seat: id, name:sandboxNaming?newRealmName(world,camp.tribe,at,name,style):name, ...(sandboxNaming?{nameStyle:style,namePending:true}:{}), maxCities:2, colorIndex:newRealmColor(world,camp.tribe,at) };
    wireFood(camp);
    clearCampForest(world,camp);
    ensureBonfire(world,camp);
    world.camps.push(camp);
    return camp;
  }

  function join(world, unit, camp) {
    moveMember(world,unit,camp.id);
    unit.joinedDay = dayOf(world);
    unit.home = null;
    unit.insideBuilding=null;
    setTask(world,unit,null);
    unit.pausedWood = null;
    unit.jobUntil = null;
    if (camp.formed) log(world, '迁居', `${unit.card.name}在${camp.name}安顿下来。`, camp.p, unit.id);
  }

  const siteWeights = [];
  for (let dy=-8;dy<=8;dy++) for (let dx=-8;dx<=8;dx++){
    const d=Math.hypot(dx,dy);
    if(d<=8)siteWeights.push([dx,dy,d,1/(1+d*.32)]);
  }

  function siteScore(map,p) {
    let food=0,edgeWood=0,coreOpen=0;
    const px=xOf(p), py=yOf(p), resources=map.resource;
    const open=t=>t===T.grass || t===T.meadow;
    for (const [dx,dy,d,weight] of siteWeights) {
      const x=px+dx, y=py+dy;
      if (x<0 || y<0 || x>=WIDTH || y>=HEIGHT) continue;
      const q=index(x,y);
      if(d<=3 && open(map.tiles[q]))coreOpen++;
      if(d<=5.2 && resources[q]===RESOURCE.food)food+=weight;
      if(d>=4 && resources[q]===RESOURCE.wood && map.stock[q]>=.65)edgeWood+=weight;
    }
    const land=map.tiles[p];
    return Math.min(8,food)*1.35+Math.min(3.2,edgeWood)*1.85+
      coreOpen*.10+(open(land)?5:land===T.forest?-6:0);
  }

  function settle(world, unit) {
    const search = routes(world.map, unit.p, 17);
    const locals = world.camps.filter(camp => search.steps[camp.p] >= 0 && members(world,camp).length).sort((a,b) => search.steps[a.p] - search.steps[b.p]);
    if (locals.length) { order(world, unit, 'join', locals[0].p, { site: locals[0].id }); return; }
    if(!world.laws.expansion) {
      const next=neighbors(unit.p).filter(p=>safeWalk(world.map,p) && !isWater(world.map.tiles[p]));
      if(next.length)order(world,unit,'wander',next[(unit.id+world.tick)%next.length]);
      return;
    }
    let target = dryLand(world.map,unit.p)?unit.p:-1, best = -Infinity;
    for (let i = 0; i < search.size; i++) {
      const p = search.queue[i];
      if (search.steps[p] > 6 || !dryLand(world.map,p) || blockingResource(world,p)) continue;
      const score = siteScore(world.map, p) - search.steps[p] * 0.35;
      if (score > best) { target = p; best = score; }
    }
    if (target>=0) order(world, unit, 'pioneer', target);
  }

  const housingTalents = new WeakMap();
  function housingBonuses(world,camp,people) {
    let talents=housingTalents.get(world);
    if (!talents || talents.tick!==world.tick || talents.revision!==world.memberRevision) {
      talents={tick:world.tick,revision:world.memberRevision,builders:[],tenants:[]};
      for (const unit of aliveUnits(world)) {
        if (has(unit,'巧居')) talents.tenants.push(unit);
        if (has(unit,'营造法度')) talents.builders.push(unit);
      }
      housingTalents.set(world,talents);
    }
    const local = new Set();
    let top = 0;
    for (const unit of talents.tenants) if (unit.home != null) local.add(unit.home);
    for (const unit of talents.builders) {
      if (campAt(world,unit.camp)?.tribe === camp.tribe && ++top === 3) break;
    }
    const improved = people.some(unit => !unit.trip && !unit.guard && ageOf(world,unit) >= 18 && has(unit,'纺具改良'))
      ? new Set(camp.buildings.filter(item => item.type === 'house').slice(0,3)) : null;
    return {local,top,improved};
  }

  function houseCapacity(world,camp,building,bonuses) {
    const base = recipe(building)?.beds ?? 0;
    if (building.type !== 'house') return base;
    const {local,top,improved} = bonuses ?? housingBonuses(world,camp,members(world,camp));
    return base + Number(local.has(building.p)) + top + Number(Boolean(improved?.has(building)));
  }

  function beds(world, camp) {
    const bonuses = housingBonuses(world,camp,members(world,camp));
    return camp.buildings.reduce((sum,building) => sum + houseCapacity(world,camp,building,bonuses),0);
  }

  function assignHomes(world, camp, people) {
    const bonuses = housingBonuses(world,camp,people);
    const homes=camp.buildings.filter(b=>recipe(b)?.beds).map(b=>({b,left:houseCapacity(world,camp,b,bonuses)}));
    const civic=homes.find(({b})=>b.type==='hall' || b.type==='capital');
    const lord=leaderOf(world,camp);
    if (civic && lord && lord.home!==civic.b.p) {
      if (lord.insideBuilding!=null) interrupt(world,lord);
      lord.home=civic.b.p;
    }
    const byTile=new Map(homes.map(home=>[home.b.p,home]));
    const accepts=(home,person)=>home!==civic || !lord || lord===person || lord.spouse===person.id;
    for(const unit of people){
      const home=byTile.get(unit.home);
      if(home?.left && accepts(home,unit))home.left--;
      else unit.home=null;
      if(unit.insideBuilding!=null && unit.insideBuilding!==unit.home && !(unit.task?.type==='withdraw' && validInside(world,unit,camp,unit.task)))interrupt(world,unit);
    }
    homes.sort((a,b)=>Number(b.b.type==='house')-Number(a.b.type==='house'));
    for(const unit of people) if(unit.home===null){
      const home=homes.find(item=>item.left>0 && accepts(item,unit));
      if(home){unit.home=home.b.p;home.left--;}
    }
  }

  function blockingResource(world, p) {
    const kind = world.map.resource[p];
    return kind && (kind !== RESOURCE.iron || world.ironRevealed);
  }

  const ironRoutes = new WeakMap();
  function reachableIron(world, camp) {
    const search = cachedTerrainRoute(ironRoutes,world.map,camp.p,IRON_RANGE,isWalkable,24);
    return { search, deposits: world.map.deposits.filter(p =>
      world.map.resource[p] === RESOURCE.iron && world.map.stock[p] >= 1 && search.steps[p] >= 0) };
  }

  function fordWoodDenied(world, camp, p) {
    return world.ford?.owner && world.ford.owner !== camp?.tribe && distance(world.ford.p,p) <= 5;
  }

  const gatheringRoutes = new WeakMap();
  const plotRoutes = new WeakMap();
  const frontierRoutes = new WeakMap();
  const supplyRoutes = new WeakMap();

  function cachedTerrainRoute(cache,map,start,limit,canWalk,maximum) {
    let entry=cache.get(map);
    if (!entry || entry.revision!==traversalRevision(map)) {
      entry={revision:traversalRevision(map),searches:new Map()};
      cache.set(map,entry);
    }
    const key=limit===Infinity ? start : start*64+limit;
    if (entry.searches.has(key)) return entry.searches.get(key);
    const search=routes(map,start,limit,null,canWalk);
    if (entry.searches.size>=maximum) entry.searches.delete(entry.searches.keys().next().value);
    entry.searches.set(key,search);
    return search;
  }

  function gatherRoutes(world,p,canWalk) {
    const radius=22;
    return canWalk===canSwimWalk ? cachedTerrainRoute(gatheringRoutes,world.map,p,radius,residentTerrain,80) :
      routes(world.map,p,radius,null,canWalk);
  }

  const claimedGatherTargets = new WeakMap();
  function addGatherClaim(counts,task,delta) {
    if (task?.type !== 'gather') return;
    const count = (counts.get(task.target) ?? 0) + delta;
    if (count > 0) counts.set(task.target,count);
    else counts.delete(task.target);
  }

  // Older v13 saves encode a finished fitting in the delivery task itself.
  // Keep that physical cargo if a real interruption replaces the task.
  const hasFittingCargo=unit=>Boolean(unit?.alive&&(unit.fittingCargo===true||unit.task?.type==='forgeHaul'));
  function setTask(world,unit,task,consumedFitting=false) {
    if(sandboxMaps.has(world.map)){
      if(!unit.alive||consumedFitting)delete unit.fittingCargo;
      else if(unit.task?.type==='forgeHaul'&&task?.type!=='forgeHaul')unit.fittingCargo=true;
    }
    const claimed = claimedGatherTargets.get(world);
    if (claimed?.tick === world.tick) {
      addGatherClaim(claimed.counts,unit.task,-1);
      if (unit.alive) addGatherClaim(claimed.counts,task,1);
    }
    const occupancy=occupancyByWorld.get(world);
    if (occupancy?.tick===world.tick && unit.alive && !unit.embarked) {
      const {targets}=occupancy;
      const previous=unit.insideBuilding==null?unit.task?.target:null;
      if (targets.get(previous)>1) targets.set(previous,targets.get(previous)-1);
      else targets.delete(previous);
      if (task?.target!=null) targets.set(task.target,(targets.get(task.target) ?? 0)+1);
    }
    unit.task = task;
  }

  function gatherClaims(world) {
    let claimed = claimedGatherTargets.get(world);
    if (!claimed || claimed.tick !== world.tick) {
      claimed = { tick:world.tick, counts:new Map() };
      for (const unit of world.units) if (unit.alive) addGatherClaim(claimed.counts,unit.task,1);
      claimedGatherTargets.set(world,claimed);
    }
    return claimed.counts;
  }

  function gatherSpot(world, unit, camp, kind, canWalk = isWalkable, fields = 'either') {
    if (unit.militia) return false;
    const walking = canWalk === isWalkable ? canSwimWalk : canWalk;
    const search = fields==='field'?null:gatherRoutes(world,unit.p,walking);
    const contested = Object.values(world.relations).filter(pair => pair.yielding === camp.tribe &&
      pair.disputed && pair.resource === kind && !kingdoms.war(pair));
    const claimsAt = gatherClaims(world);
    const mine=(kind===RESOURCE.stone || kind===RESOURCE.iron) ?
      camp.buildings.find(building=>building.type==='mine' || building.type==='quarry') : null;
    const ownTarget = unit.task?.type === 'gather' ? unit.task.target : -1;
    const claimed = p => (claimsAt.get(p) ?? 0) - Number(p === ownTarget);
    let best = Infinity, choice = -1, field = false;
    const fieldOptions=[];
    for (const place of kind === 1 && fields !== 'wild' ? camp.buildings.filter(building => building.type === 'field' && building.crop >= (building.mill==null?1:5)) : []) {
      if (search && search.steps[place.p]<0 || !dryLand(world.map,place.p) || world.map.fire?.[place.p]) continue;
      const score = (search?search.steps[place.p]:distance(unit.p,place.p)) + distance(camp.p, place.p) * 0.68 -
        (has(unit,'治水营田') ? 10 : 3) + claimed(place.p)*4
        - aptitude(unit,'field') * .6 + random(world) * 2;
      if (fields==='field') fieldOptions.push({p:place.p,score});
      if (score < best) { choice = place.p; field = true; best = score; }
    }
    for (let i = 0; fields !== 'field' && i < search.size; i++) {
      const p = search.queue[i];
      // The other score terms are nonnegative, except a stale self-claim can subtract five.
      if (search.steps[p] > best+5) break;
      if (world.map.resource[p] !== kind || world.map.stock[p] < 1 || !dryLand(world.map,p) || world.map.fire?.[p] || distance(camp.p,p) > 20) continue;
      if (kind === RESOURCE.wood && ((world.map.treeStage?.[p] ?? 0) !== 0 || fordWoodDenied(world,camp,p))) continue;
      const claims = claimed(p);
      const avoiding = contested.some(pair => distance(pair.target,p) <= BORDER_WORK_RANGE);
      const score = search.steps[p] + distance(p, camp.p) * 0.72 + (mine?Math.min(6,distance(p,mine.p)*.65):0) +
        claims * 5 + Number(avoiding) * 10 + hash(p + unit.id * 571 + dayOf(world) * 73) * 2;
      if (score < best) { choice = p; field = false; best = score; }
    }
    if (fields==='field') return fieldOptions.sort((a,b)=>a.score-b.score).some(option=>order(world,unit,'gather',option.p,{kind,field:true}));
    if (choice < 0) return false;
    return order(world,unit,'gather',choice,{kind,field});
  }

  const farmOffsets=[];
  for(let y=-3;y<=3;y++) for(let x=-3;x<=3;x++){
    const span=x*x+y*y;
    if(span>=1 && span<=9)farmOffsets.push([x,y,span]);
  }
  farmOffsets.sort((a,b)=>a[2]-b[2]);

  function farmArea(center) {
    const x=xOf(center),y=yOf(center);
    return farmOffsets.flatMap(([dx,dy])=>x+dx>=0 && x+dx<WIDTH && y+dy>=0 && y+dy<HEIGHT?[index(x+dx,y+dy)]:[]);
  }

  const buildingDistances=new WeakMap();
  function distanceFromBuildings(camp,p) {
    const {buildings}=camp;
    let entry=buildingDistances.get(camp);
    if (!entry || entry.buildings!==buildings || entry.count!==buildings.length) {
      entry={buildings,count:buildings.length,distances:new Map()};
      buildingDistances.set(camp,entry);
    }
    let nearest=entry.distances.get(p);
    if (nearest===undefined) {
      nearest=Infinity;
      for (const building of buildings) nearest=Math.min(nearest,distance(building.p,p));
      entry.distances.set(p,nearest);
    }
    return nearest;
  }

  const LARGE_BUILDINGS = new Set(['hall', 'capital', 'windmill']);
  function landPatch3x3(map, p) {
    if (!dryLand(map, p)) return false;
    const x = xOf(p), y = yOf(p);
    if (x <= 0 || x >= WIDTH - 1 || y <= 0 || y >= HEIGHT - 1) return false;
    for (let dy = -1; dy <= 1; dy++) {
      const row = (y + dy) * WIDTH;
      for (let dx = -1; dx <= 1; dx++) {
        if (isWater(map.tiles[row + x + dx])) return false;
      }
    }
    return true;
  }
  function outerRingWater(map, p) {
    const x = xOf(p), y = yOf(p);
    let water = 0;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== 2) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || nx >= WIDTH || ny < 0 || ny >= HEIGHT || isWater(map.tiles[ny * WIDTH + nx])) water++;
      }
    }
    return water;
  }

  // Reserve no extra plots. Prefer an otherwise legal watchtower just
  // inside a wall beside a gate, with real walkable approaches on both sides.
  // Use the actual planned rectangle including asymmetric city contours.
  // The gate's own inner corridor remains free; only the two flank squares
  // are candidates. A planned wall may be unfinished, but not illegal.
  function gateWatchPlots(world,camp){
    const plan=camp.fortification, map=world.map, sites=new Set();
    if(!plan)return sites;
    const [l,r,t,b]=fortificationBounds(camp),cx=xOf(camp.p),cy=yOf(camp.p);
    const inside=p=>p>=0&&p<WIDTH*HEIGHT&&xOf(p)>cx-l&&xOf(p)<cx+r&&yOf(p)>cy-t&&yOf(p)<cy+b;
    const land=p=>p>=0&&p<WIDTH*HEIGHT&&dryLand(map,p)&&safeWalk(map,p);
    const legalSegment=(p,type)=>{
      const actual=fortificationAt(map,p);
      return actual?actual.camp===camp&&actual.building.type===type:!plan.established&&wallSiteLegal(world,camp,p);
    };
    for(const gate of plan.gates??[]){
      if(!fortificationEdge(camp,gate)||fortificationCorner(camp,gate)||!legalSegment(gate,'citygate'))continue;
      const dx=xOf(gate)-cx,dy=yOf(gate)-cy;
      const outward=dx===-l?-1:dx===r?1:dy===-t?-WIDTH:WIDTH;
      const tangent=Math.abs(outward)===1?WIDTH:1;
      if(!inside(gate-outward)||!land(gate-outward)||!land(gate+outward))continue;
      for(const flank of [gate-tangent,gate+tangent]){
        if(!fortificationEdge(camp,flank)||fortificationCorner(camp,flank)||plan.gates.includes(flank)||map.road[flank]||!legalSegment(flank,'rampart'))continue;
        const p=flank-outward;
        if(inside(p)&&land(p)&&!map.road[p]&&land(flank+outward))sites.add(p);
      }
    }
    if(!sites.size)return sites;
    // Work crews must reach the plot from the interior without crossing a
    // wall, water or fire. Only this optional preference needs the extra
    // small bounded search; all other plots retain their existing ordering.
    const route=routes(map,camp.p,28,null,(m,p)=>inside(p)&&safeWalk(m,p));
    for(const p of sites)if(route.steps[p]<0)sites.delete(p);
    return sites;
  }

  function buildingPlot(world, camp, type) {
    const {map,zoneCamps}=world;
    const district=camp.formed && zoneCamps.includes(camp.id);
    const search=cachedTerrainRoute(plotRoutes,map,camp.p,district?28:6,isWalkable,24);
    const front = ['cannon','frost'].includes(type) && camp.army?.tactic==='fortify' &&
      (campAt(world,camp.army.target) ?? world.camps.find(other=>other.formed && kingdoms.enemies(world,camp.tribe,other.tribe)));
    const watchPlots=type==='watchtower'&&camp.fortification?gateWatchPlots(world,camp):null;
    const civil=['house','field'].includes(type), buildings=camp.buildings;
    const isLarge = LARGE_BUILDINGS.has(type);
    const depth = type === 'house'
      ? Math.min(18, 4 + buildings.filter(b => b.type === 'house').length * 1.25)
      : type === 'field'
        ? Math.min(16, 4.5 + buildings.filter(b => b.type === 'field').length * 1.1)
        : 0;
    const districtUse=new Map();
    if(district && civil)for(const building of buildings)if(['field','house'].includes(building.type)){
      const zone=sandbox.zoneAt(building.p);
      districtUse.set(zone,(districtUse.get(zone) ?? 0)+1);
    }
    const taken=new Set(world.ruins.map(ruin=>ruin.p));
    const anchorMap = new Map();
    const recordAnchor = (p, itemType) => {
      if (p == null) return;
      taken.add(p);
      if (itemType === 'field'||fortificationType(itemType)) return;
      const large = LARGE_BUILDINGS.has(itemType);
      const bonfire = itemType === 'bonfire';
      const prev = anchorMap.get(p);
      anchorMap.set(p, {
        p, x: xOf(p), y: yOf(p),
        large: large || Boolean(prev?.large),
        bonfire: bonfire || Boolean(prev?.bonfire),
        windmill: itemType === 'windmill' || Boolean(prev?.windmill)
      });
    };
    for (const site of world.camps) {
      recordAnchor(site.p, 'bonfire');
      if (site.project) recordAnchor(site.project.p, site.project.type);
      for (const building of site.buildings) recordAnchor(building.p, building.type);
    }
    for (const ruin of world.ruins) if (ruin.type!=='field') recordAnchor(ruin.p, ruin.type);
    for (const p of treeAltarTiles(world)) taken.add(p);
    for(const site of world.camps)if(site.fortification)for(const t of ringTiles(site,site.fortification.radius))if(reservedWall(site,t.p,world))taken.add(t.p);
    const maxRange = district ? 36 : 14;
    const anchors = [];
    for (const anchor of anchorMap.values()) {
      if (distance(camp.p, anchor.p) <= maxRange) anchors.push(anchor);
    }
    const fieldBlocked = p => {
      const px = xOf(p), py = yOf(p);
      for (const a of anchors) {
        if (a.windmill) continue;
        const cheb = Math.max(Math.abs(px - a.x), Math.abs(py - a.y));
        if (cheb === 0) return true;
        if (a.bonfire && cheb <= 1) return true;
        if (a.large && cheb <= 1) return true;
      }
      return false;
    };
    const farms=buildings.filter(b=>b.type==='windmill' || b.type==='granary');
    const fieldSite=p=>landPatch3x3(map,p) && !map.road[p] && !blockingResource(world,p) && !taken.has(p) &&
      !fieldBlocked(p) && (!district || zoneCamps[sandbox.zoneAt(p)]===camp.id) && search.steps[p]>=0;
    if (type==='field' && farms.length) {
      for (const mill of farms) {
        const cluster=new Set([mill.p,...buildings.filter(b=>b.type==='field' && b.mill===mill.p).map(b=>b.p)]);
        const candidates=farmArea(mill.p).filter(p=>fieldSite(p) && neighbors(p).some(q=>cluster.has(q)));
        if(!candidates.length)continue;
        // The same connected legal sites remain available. Prefer the
        // visible foreground/side of the farm center over the roof/rotor's
        // northward overhang; never ban a covered tile on cramped islands.
        if(sandboxMaps.has(map)){
          const [left,top,right,bottom]=mill.type==='windmill'?[-5,-16,13,8]:[-7,-11,15,8];
          const cover=p=>{
            const dx=(xOf(p)-xOf(mill.p))*8,dy=(yOf(p)-yOf(mill.p))*8;
            return Math.max(0,Math.min(dx+8,right)-Math.max(dx,left))*
              Math.max(0,Math.min(dy+8,bottom)-Math.max(dy,top));
          };
          // Stable ties retain the original nearest-first farm ordering.
          candidates.sort((a,b)=>cover(a)-cover(b));
        }
        return candidates[0];
      }
      return -1;
    }
    const reserved=farms.length?new Set(farms.flatMap(b=>farmArea(b.p))):null;
    const mineralSites=['mine','quarry'].includes(type)?map.deposits.filter(p=>
      search.steps[p]>=0 && map.stock[p]>=1 &&
      (map.resource[p]===RESOURCE.stone || type==='mine' && world.ironRevealed && map.resource[p]===RESOURCE.iron)):[];
    let best = Infinity, bestGroup = Infinity, at = -1;
    for (let i = 1; i < search.size; i++) {
      const p=search.queue[i], steps=search.steps[p];
      if(steps<2 || !landPatch3x3(map,p) || district && zoneCamps[sandbox.zoneAt(p)]!==camp.id || blockingResource(world,p) || taken.has(p))continue;
      if (type==='field' && fieldBlocked(p)) continue;
      if (reserved?.has(p) && type!=='windmill' && type!=='granary' && type!=='field') continue;
      const ringSpace=type==='windmill' && steps<=13?farmArea(p).filter(fieldSite).length:0;
      if (type==='windmill' && ringSpace<8) continue;
      let group = 0;
      if (type !== 'field') {
        const px = xOf(p), py = yOf(p);
        let blocked = false, tightHouse = false, closeHouse = false;
        for (const a of anchors) {
          const dx = Math.abs(px - a.x), dy = Math.abs(py - a.y);
          const cheb = Math.max(dx, dy);
          if (isLarge || a.large) {
            if (cheb < 4) { blocked = true; break; }
          } else if (a.bonfire) {
            // Keep at least 2 clear plaza tiles around bonfire; prefer >= 5 tiles for houses.
            if (cheb < 3) { blocked = true; break; }
            if (type === 'house' && cheb < 5) closeHouse = true;
          } else if (cheb < 3) {
            // Regular buildings require >= 3 tiles (24px); house may gracefully fall back to >= 2.5 on tiny islands.
            if (type === 'house' && Math.hypot(dx, dy) >= 2.5) tightHouse = true;
            else { blocked = true; break; }
          } else if (type === 'house' && cheb < 4) {
            closeHouse = true;
          }
        }
        if (blocked) continue;
        if (isLarge) group = outerRingWater(map, p) <= 2 ? 0 : 1;
        else group = tightHouse ? 2 : closeHouse ? 1 : 0;
      }
      // Never relax the existing legal plot/spacing rules. This only
      // changes the rank of a verified plot beside a usable gate.
      if(watchPlots?.has(p))group=-1;
      if(group>bestGroup) continue;
      const open=[T.grass,T.meadow].includes(map.tiles[p]);
      let placement=steps;
      if(front)placement=distance(p,front.p)-distance(camp.p,front.p)+Math.abs(steps-5)*1.35;
      if(depth){
        const edge=Math.min(steps,distanceFromBuildings(camp,p));
        const roadside=neighbors(p).some(q=>map.road[q]);
        const centerPenalty=steps<5?(5-steps)*2.2:0;
        placement=steps*.16+Math.abs(steps-depth)*.7+edge*.2+centerPenalty-Number(roadside)*1.8+Number(Boolean(map.road[p]))*2+(districtUse.get(sandbox.zoneAt(p)) ?? 0)*1.6;
      }
      if (type==='windmill') placement-=ringSpace*1.3;
      if(mineralSites.length){
        let closest=16;
        for(const ore of mineralSites) closest=Math.min(closest,distance(p,ore));
        placement+=closest*1.3;
      }
      const score = placement + (open ? 0 : type === 'field' ? 4 : 1.1) + hash(p + camp.id * 419) * 2;
      if (group<bestGroup || score<best) { bestGroup=group; best=score; at=p; }
    }
    return at;
  }

  function planDockProject(world,camp,people=members(world,camp)){
    if(camp.project)return false;
    const plan=kingdoms.dockProjectPlan(world,camp,people);
    if(!plan)return false;
    camp.project=plan;
    standingByWorld.delete(world);
    return true;
  }

  function planShipProject(world,camp,people){
    if(camp.project)return false;
    const plan=kingdoms.shipProjectPlan(world,camp,people);
    if(!plan)return false;
    camp.project=plan;
    standingByWorld.delete(world);
    return true;
  }

  function updateProject(world, camp, people, need) {
    if(camp.fortification&&!validateFortificationPlan(world,camp))return;
    if (camp.project || !people.length) return;
    ensureBonfire(world,camp);
    if (!camp.formed) return;
    let repairRoutes;
    for (const ruin of world.ruins) {
      const p=ruin.p, zone=world.zoneCamps[sandbox.zoneAt(p)];
      if(fortificationType(ruin.type)&&(!camp.fortification||!reservedWall(camp,p,world)||!wallSiteLegal(world,camp,p)||ruin.formerCamp!==camp.id||campInCrisis(world,camp)||fortificationThreatened(world,camp)))continue;
      if ((zone!==camp.id && (zone || ruin.formerCamp!==camp.id)) || !safeWalk(world.map,p) ||
          treeAltarContains(world,p) || world.camps.some(c=>c.project?.p===p || c!==camp && c.p===p ||
            c.buildings.some(b=>b.p===p))) continue;
      repairRoutes ??= landRoute(world,camp.p).steps;
      if (repairRoutes[p]<0) continue;
      const sea=ruin.type==='dock' ? neighbors(p).find(q=>world.map.tiles[q]===T.shallow || world.map.tiles[q]===T.sea) : undefined;
      if (ruin.type==='dock' && sea===undefined) continue;
      const project={p,type:ruin.type,tier:ruin.tier ?? 1,repair:true,progress:0,materials:false,worker:null,...(fortificationType(ruin.type)?{wallAxis:ruin.wallAxis}: {})};
      if (sea!==undefined) project.sea=sea;
      if (!funded(camp,project)) continue;
      camp.project=project;
      standingByWorld.delete(world);
      return;
    }
    const level=tribeOf(world,camp).level, limits=buildingLimits[level];
    const hall=camp.buildings.find(b=>b.type==='hall'), civic=hallTier(camp);
    const mill=camp.buildings.find(b=>b.type==='windmill');
    const farm=mill ?? camp.buildings.find(b=>b.type==='granary');
    const fields=buildingCount(camp,'field'), capacity=beds(world,camp);
    const fieldLimit=mill?.tier>=2?limits.field:11;
    const houses=camp.buildings.filter(b=>b.type==='house' || b.type==='tent');
    const houseCount=buildingCount(camp,'house');
    const parcels=sandbox.campZoneCount(world,camp.id);
    const houseLimit=Math.min(18,2+Math.floor(parcels/2)+camp.buildings.reduce((total,b)=>total+(recipe(b)?.houseLimit ?? 0),0));
    const streetSize=Math.min(houseLimit,Math.max(4,Math.ceil(people.length/3.5)));
    const houseTier=Math.min(5,civic===3?5:civic===2?3:2);
    const stable=camp.store.food>=need*.8;
    // A growing mature city must not reserve its sole construction crew for
    // dozens of new wall segments while available housing is already full.
    // Existing emergency repairs above remain higher priority.
    const housingPressure=civic>=2&&people.length>=12&&houseCount>=4&&capacity<=people.length+2;
    // The port has a genuine turn in the normal city planning queue. Do not
    // replace urgent repair, essential starter housing or an existing job.
    if(!housingPressure&&farm&&fields>=2&&houseCount>=2&&(planDockProject(world,camp,people)||
      (capacity>=people.length&&planShipProject(world,camp,people))))return;
    if(!housingPressure&&planFortification(world,camp,people,need))return;
    const choices=[];
    const add=(type,tier=1,site=null)=>choices.push({type,tier,site});
    const savingForMill=!mill && camp.low && camp.store.wood<7;
    if (!farm && people.length>=12 && !fields && camp.store.food<need*.38) add('field');
    if (!farm) add('windmill');
    if (farm && fields<2) add('field');
    if (farm && houseCount<2 || savingForMill && houseCount===0 && camp.store.wood>=3) add('house');
    if (farm && houseCount>=2 && fields>=2 && fields<Math.min(5,fieldLimit)) add('field');
    if (farm && !mill) add('windmill');
    if (houses.length<streetSize) add('house');
    if (!civic && stable && people.length>=3) add('hall');
    if (hall?.tier===1 && stable && (camp.stableDays>=4 || camp.harvests>=4)) add('hall',2,hall);
    if (capacity<=people.length+Math.max(4,Math.ceil(capacity*.24)) ||
        houses.length>=streetSize && people.length>=9 && !houses.some(b=>b.tier>=3)) {
      for (const home of houses.slice().sort((a,b)=>(b.tier ?? 1)-(a.tier ?? 1))) {
        const tier=(home.tier ?? 1)+1;
        if (tier<=houseTier) add('house',tier,home);
      }
      if (houses.length<houseLimit) add('house');
    }
    if (!buildingCount(camp,'well')) add('well');
    if (stable && people.length>=4) for (const {type} of defensePlan(world,camp,people)) add(type);
    if (hall?.tier===2 && level>=3 && camp.stableDays>=12) add('hall',3,hall);
    if (civic>=2 || level>=2) {
      if (!buildingCount(camp,'mine') && !buildingCount(camp,'quarry')) add('mine');
      if (!buildingCount(camp,'workshop')) add('workshop');
      if (level>=3 && !buildingCount(camp,'forge')) add('forge');
      if (!buildingCount(camp,'granary')) add('granary');
    }
    if (farm && houseCount>=2 && fields<Math.min(8,fieldLimit)) add('field');
    if (mill?.tier===1 && civic>=2 && fields>=8) add('windmill',2,mill);
    if (farm && houseCount>=2 && fields<fieldLimit) add('field');
    const tower=camp.buildings.find(b=>b.type==='watchtower' && (b.tier ?? 1)===1);
    if (tower && civic===3 && camp.stableDays>=24) add('watchtower',2,tower);
    const patron=reliefGranaryPatron(world,camp,people,need);
    const ordinaryGranary=camp.buildings.find(b=>b.type==='granary'&&!isReliefGranary(b)&&!b.ruin);
    if(patron&&ordinaryGranary)add('granary',1,ordinaryGranary);
    // Prefer actual affordable home construction or upgrades; if there is
    // no legal site, try ordinary civic projects rather than freezing a city.
    if(housingPressure)choices.sort((a,b)=>Number(b.type==='house')-Number(a.type==='house'));
    const searched=new Set();
    for (const {type,tier,site} of choices) {
      if (savingForMill && !farm && type!=='field' && (type!=='house' || tier!==1 || houseCount>0)) continue;
      if (!funded(camp,{type,tier})) continue;
      if (!site && searched.has(type)) continue;
      if (!site) searched.add(type);
      const p=site?.p ?? buildingPlot(world,camp,type);
      if (p<0 || !dryLand(world.map,p)) continue;
      const architect=people.find(u=>u.alive && u.legend && u.card.abilities?.some(id=>root.ShanheAbilities.ABILITIES[id]?.blueprint===type));
      // The prototype only replaces a legal ordinary granary plan, or upgrades
      // that existing granary after all ordinary construction options.
      const specialized=type==='granary'&&patron&&(!site||site===ordinaryGranary)&&
        safeWalk(world.map,p)&&sandbox.landConnected(world,camp.p,p);
      if(type==='granary'&&site&&!specialized)continue;
      camp.project={p,type,tier,progress:0,materials:false,worker:null,
        ...(site?{upgradeFrom:site.type}:{}),...(architect?{architect:architect.id}:{}),
        ...(specialized?{design:reliefGranaryDesign,designPatron:patron.id}:{})};
      standingByWorld.delete(world);
      if (type==='windmill' && !site) world.map.fieldRevision=(world.map.fieldRevision ?? 0)+1;
      return;
    }
    // If the city cannot actually add any civic project (e.g. an island
    // with no legal plot), don't leave an otherwise viable wall plan stalled.
    if(housingPressure&&capacity>=people.length)planFortification(world,camp,people,need);
    if(!camp.project&&!housingPressure&&(!planDockProject(world,camp,people))&&capacity>=people.length)planShipProject(world,camp,people);
  }

  function reliefGranaryPatron(world,camp,people=members(world,camp),need=rationNeed(world,people)){
    if(!camp?.formed||!world.laws.hunger||camp.low||!people.some(u=>u.legend&&root.ShanheWorldAbilities?.resolve(u.card).some(spec=>spec.implementation===reliefGranaryDesign))||campInCrisis(world,camp)||
       hallTier(camp)<2||people.length<8||beds(world,camp)<people.length+4||
       buildingCount(camp,'house')<2||buildingCount(camp,'field')<2||!buildingCount(camp,'well')||
       camp.store.food<need*3||camp.store.wood<22||camp.store.stone<4||
       camp.buildings.some(isReliefGranary))return null;
    return people.find(u=>u.alive&&u.legend&&u.camp===camp.id&&ageOf(world,u)>=18&&
      u.hp>=u.maxHp*.65&&!u.hungry&&!u.inCombat&&!u.marching&&!u.attackTarget&&!u.trip&&!u.guard&&
      !u.embarked&&!u.expeditionBoat&&!u.quarrel&&safeWalk(world.map,u.p)&&
      root.ShanheWorldAbilities?.resolve(u.card).some(spec=>spec.implementation===reliefGranaryDesign)&&
      sandbox.landConnected(world,u.p,camp.p))??null;
  }
  function reliefGranary(world,camp){
    const building=camp?.buildings.find(b=>isReliefGranary(b)&&!b.ruin);
    if(!building)return null;
    const reserve=Number.isFinite(building.reliefWheat)?clamp(building.reliefWheat,0,reliefGranaryCapacity):0;
    const usable=camp.formed&&dryLand(world.map,building.p)&&safeWalk(world.map,building.p)&&sandbox.landConnected(world,camp.p,building.p);
    return {building,reserve,capacity:reliefGranaryCapacity,usable,patron:personAt(world,building.designPatron)??null};
  }
  function reliefGranaryIntake(world,camp,unit){
    if(!world.laws.hunger||camp.low||unit.foodKind!=='wheat'||!(unit.cargo>0)||
       camp.store.food<rationNeed(world,members(world,camp))*3)return null;
    const state=reliefGranary(world,camp);
    if(!state?.usable||state.reserve>=state.capacity||campInCrisis(world,camp)||
       !sandbox.landConnected(world,unit.p,state.building.p))return null;
    return state;
  }
  // Presentation-only records of committed grain transfers. A restored
  // world is a new key, so saving/loading cannot replay an old delivery.
  const granaryFlowByWorld=new WeakMap();
  function recordGranaryFlow(world,camp,state,kind,amount,actor=null){
    if(!Number.isFinite(amount)||amount<=0)return;
    let record=granaryFlowByWorld.get(world);
    if(!record){record={sequence:0,events:[]};granaryFlowByWorld.set(world,record);}
    record.events.push(Object.freeze({sequence:++record.sequence,at:world.tick,camp:camp.id,p:state.building.p,kind,amount,
      before:state.reserve,after:state.building.reliefWheat,actor,building:state.building}));
    if(record.events.length>64)record.events.splice(0,record.events.length-64);
  }
  function granaryFlows(world){
    const record=granaryFlowByWorld.get(world);
    return record?record.events.filter(x=>world.tick>=x.at&&world.tick-x.at<=96):[];
  }
  function granaryDeposit(world,camp,unit,amount,warehouse){
    if(unit.foodKind!=='wheat')return 0;
    const state=reliefGranaryIntake(world,camp,unit);
    if(!state||warehouse!==state.building.p||!canDeliver(world.map,unit.p,warehouse))return 0;
    const stored=Math.min(reliefGranaryCapacity-state.reserve,Math.floor(amount*3)/10);
    if(stored>0){state.building.reliefWheat=state.reserve+stored;recordGranaryFlow(world,camp,state,'deposit',stored,unit.id);}
    return stored;
  }
  function granaryRelease(world,camp,people,portion=1){
    const state=reliefGranary(world,camp);
    if(!state?.usable||!world.laws.hunger||state.reserve<=0)return 0;
    const need=rationNeed(world,people)*portion;
    const amount=Math.min(state.reserve,Math.max(0,need*1.5-camp.store.food));
    if(amount>0){
      state.building.reliefWheat=state.reserve-amount;
      camp.foods.wheat+=amount;
      recordGranaryFlow(world,camp,state,'release',amount);
      log(world,'赈济',camp.name+'的义仓开仓，实际拨出 '+Number(amount.toFixed(1))+' 份储粮。',state.building.p,state.patron?.id);
    }
    return amount;
  }

  function defensePlan(world,camp,people) {
    const level = tribeOf(world,camp)?.level ?? 1;
    if (level < 2) return [];
    const entries = [];
    if (level >= 3) for (const unit of people) if (unit.legend) {
      for (const id of unit.card.abilities ?? []) {
        const type = root.ShanheAbilities?.ABILITIES[id]?.blueprint;
        if (['cannon','frost'].includes(type) && !entries.some(entry => entry.type === type)) entries.push({ type });
      }
    }
    if (hallTier(camp)>=2 || buildingCount(camp,'capital')) entries.push({type:'watchtower'});
    entries.push({ type:'barracks' },{ type:'palisade' });
    return entries.filter(({ type }) => buildingCount(camp,type) < (type === 'palisade' ? 1 : buildingLimits[level][type]));
  }

  function workNeeds(world,camp,people = members(world,camp)) {
    const need = rationNeed(world,people);
    const capacity = beds(world,camp);
    const plan = defensePlan(world,camp,people)[0];
    const site = camp.project?recipe(camp.project):structures[plan?.type];
    const level=tribeOf(world,camp)?.level ?? 1, civic=hallTier(camp);
    const harbor=buildingCount(camp,'dock')>0, smithy=buildingCount(camp,'forge')>0;
    const target = { food:Math.ceil(need * (civic>=2?4.5:2.2)),
      wood:Math.max(civic>=2?44+Math.min(55,people.length*.70):27,(site?.cost ?? 0)+10)
        + (harbor?14:0) + (smithy?8:0),
      stone:Math.max(level>=2?18:6,(site?.stone ?? 0)+4) + (civic>=2?Math.min(40,10+people.length*.35):0),
      iron:Math.max(10, (site?.iron ?? 0)+4) + (smithy?Math.min(34,6+people.length*.35):0),
      beds:people.length+2 };
    return { target, food:Math.max(0,target.food - camp.store.food), wood:Math.max(0,target.wood - camp.store.wood),
      stone:Math.max(0,target.stone - camp.store.stone), beds:Math.max(0,target.beds - capacity),
      freeBeds:Math.max(0,capacity - people.length) };
  }

  function staffCamp(world,camp,people) {
    if (!camp.formed) return;
    camp.needs = workNeeds(world,camp,people);
    if(tribeOf(world,camp).seat===camp.id)tribeOf(world,camp).founded ??= dayOf(world);
    kingdoms.recruit(world,camp,people);
    dispatchIdleWallBuilder(world,camp,people);
    const hasGarrison = hallTier(camp)>=3;
    for (const unit of people) {
      const health = hasGarrison ? Math.round((unit.maxHp - (unit.garrisonHp ?? 0)) * .10) : 0;
      if (health !== (unit.garrisonHp ?? 0)) {
        const change = health - (unit.garrisonHp ?? 0);
        unit.maxHp += change;
        unit.hp = Math.max(1,Math.min(unit.maxHp,unit.hp + Math.max(0,change)));
        unit.garrisonHp = health;
      }
    }
  }

  const roamVisits = new Uint32Array(WIDTH*HEIGHT);
  let roamEpoch = 0;
  function roamTiles(map,base,radius,canWalk) {
    if (roamEpoch === 0xffffffff) { roamVisits.fill(0); roamEpoch = 0; }
    const epoch = ++roamEpoch, queue = [base];
    roamVisits[base] = epoch;
    let head = 0;
    for (let depth=0; depth<radius; depth++) {
      const end = queue.length;
      if (head === end) break;
      for (; head<end; head++) for (const next of neighbors(queue[head])) {
        if (next < 0 || roamVisits[next] === epoch || !canWalk(map,next)) continue;
        roamVisits[next] = epoch;
        queue.push(next);
      }
    }
    return queue;
  }

  const ZONE_SIZE = 8, ZONE_COLS = WIDTH / ZONE_SIZE, ZONE_ROWS = HEIGHT / ZONE_SIZE;

  function pickZoneTile(world, zone, unit, salt, eligible) {
    const zx = (zone % ZONE_COLS) * ZONE_SIZE, zy = Math.floor(zone / ZONE_COLS) * ZONE_SIZE;
    const start = Math.floor(hash(world.seed + unit.id * 499 + world.tick * 97 + salt * 31) * 64);
    for (let i = 0; i < 16; i++) {
      const k = (start + i * 11) % 64;
      const p = (zy + (k >> 3)) * WIDTH + (zx + (k & 7));
      if (eligible(p) && dryLand(world.map,p) && safeWalk(world.map,p)) return p;
    }
    return -1;
  }

  function roam(world,unit,camp,type,base=camp.p,radius=4,center=camp.p) {
    const casual=['wander','play','socialize'].includes(type);
    const governing=type==='govern', patrolling=type==='patrol', playing=type==='play';
    const minMove=type==='wander' || type==='socialize' ? 5 : playing ? 4 : patrolling ? 3 : 1;
    const eligible=p=>distance(unit.p,p)>=minMove &&
      (!patrolling || p!==unit.previous && p!==unit.priorTile && distance(base,p)>=3 && distance(base,p)<=radius) &&
      (!governing || world.zoneCamps[sandbox.zoneAt(p)]===camp.id);
    const playSpot=p=>eligible(p) && distance(center,p)>=5 && distance(center,p)<=14 &&
      [T.grass,T.meadow,T.forest].includes(world.map.tiles[p]);
    const outerSpot=p=>eligible(p) && distance(center,p)>=6 && distance(center,p)<=22;
    const roll = hash(world.seed + unit.id * 391 + world.tick * 79);
    if ((casual || governing) && camp) {
      const owned = [];
      for (let z = 0; z < world.zoneCamps.length; z++) if (world.zoneCamps[z] === camp.id) owned.push(z);
      if (owned.length) {
        const useNeighbor = !governing && !playing && roll >= 0.88;
        let pick = -1;
        const allowHome = !governing && !useNeighbor && unit.home != null && roll < 0.10 &&
          (!playing || distance(unit.home, camp.p) > 5);
        if (allowHome) {
          const nearHome = roamTiles(world.map, unit.home, 6, safeWalk);
          const off = Math.floor(hash(world.seed + unit.id * 613 + world.tick * 43) * nearHome.length);
          for (let i = 0; i < Math.min(10, nearHome.length); i++) {
            const q = nearHome[(off + i) % nearHome.length];
            if (eligible(q) && dryLand(world.map,q) && safeWalk(world.map,q)) { pick = q; break; }
          }
        }
        if (pick < 0) {
          const zoneDist = z => {
            const zx = (z % ZONE_COLS) * ZONE_SIZE + 4, zy = Math.floor(z / ZONE_COLS) * ZONE_SIZE + 4;
            return Math.hypot(zx - xOf(center), zy - yOf(center));
          };
          const outerOwned = owned.filter(z => {
            const d = zoneDist(z);
            return playing ? d >= 5 && d <= 16 : d >= 6 && d <= 22;
          });
          const preferOuter = !governing && outerOwned.length > 0 && hash(world.seed + unit.id * 503 + world.tick * 67) < 0.84;
          const pool = preferOuter ? outerOwned : owned;
          const zIdx = pool[Math.floor(hash(world.seed + unit.id * 719 + world.tick * 53) * pool.length)];
          let targetZone = zIdx;
          if (useNeighbor) {
            const zc = zIdx % ZONE_COLS, zr = Math.floor(zIdx / ZONE_COLS);
            const adjZones = [];
            for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nc = zc + dx, nr = zr + dy;
              if (nc >= 0 && nc < ZONE_COLS && nr >= 0 && nr < ZONE_ROWS) adjZones.push(nr * ZONE_COLS + nc);
            }
            if (adjZones.length) targetZone = adjZones[Math.floor(hash(world.seed + unit.id * 827 + world.tick * 61) * adjZones.length)];
          }
          const prefCheck = playing ? playSpot : (casual && preferOuter ? outerSpot : eligible);
          pick = pickZoneTile(world,targetZone,unit,1,prefCheck);
          if (pick < 0 && prefCheck !== eligible) pick = pickZoneTile(world,targetZone,unit,2,eligible);
        }
        if (pick >= 0 && (governing || distance(center,pick)<=26)) {
          const dest=spreadTarget(world,pick,unit,2,eligible);
          if (order(world,unit,type,dest)) return true;
        }
      }
    }
    const effRadius = playing ? Math.max(radius, 12) : casual ? Math.max(radius, 10) : radius;
    const maxSpan = playing ? 16 : casual ? 24 : 15;
    const choices = roamTiles(world.map,base,effRadius,casual?canSwimWalk:safeWalk);
    const offset = Math.floor(roll * choices.length);
    for (const strictOuter of (casual ? [true, false] : [false])) {
      for (let i = 0; i < Math.min(20,choices.length); i++) {
        const raw = choices[(offset+i)%choices.length];
        if (!eligible(raw) || raw===base || distance(center,raw)>maxSpan || !dryLand(world.map,raw)) continue;
        if (strictOuter && (playing ? !playSpot(raw) : distance(center,raw)<6)) continue;
        const p=spreadTarget(world,raw,unit,2,eligible);
        if (order(world,unit,type,p)) return true;
      }
    }
    if (patrolling || casual) {
      const relaxed = p => distance(unit.p,p)>=(patrolling ? 3 : 2) &&
        (!patrolling || p!==unit.previous && distance(base,p)<=radius);
      for (let i = 0; i < Math.min(12,choices.length); i++) {
        const raw = choices[(offset+i)%choices.length];
        if (!relaxed(raw) || raw===base || distance(center,raw)>maxSpan || !dryLand(world.map,raw)) continue;
        const p=spreadTarget(world,raw,unit,2,relaxed);
        if (order(world,unit,type,p)) return true;
      }
    }
    return false;
  }

  // The same mature, harvestable tree that the terrain renderer actually shows.
  function napTreeValid(world,p) {
    const map=world.map;
    return map.tiles[p]===T.forest && (map.treeStage?.[p]??0)===0 &&
      !map.fire?.[p] && !map.burnt?.[p] && !map.road[p] && !treeAltarContains(world,p) &&
      map.resource[p]===RESOURCE.wood && map.stock[p]>=.65;
  }
  function napSafe(world,unit,camp) {
    return Boolean(camp && !campInCrisis(world,camp) && !unit.militia && !unit.guard &&
      !unit.inCombat && !unit.marching && !unit.attackTarget && !unit.trip && !unit.embarked &&
      !unit.expeditionBoat && unit.hungry<1 && familyWalk(world.map,unit.p) &&
      (!world.laws.hunger || camp.store.food>=rationNeed(world,members(world,camp))*.38));
  }
  function findNapTree(world, unit, camp) {
    if(!napSafe(world,unit,camp))return null;
    const map = world.map;
    const takenTrees = new Set(), nearby=[];
    const solitude=temper(unit,'独处');
    for (const u of aliveUnits(world)) {
      if (u.id === unit.id) continue;
      if(solitude && !u.embarked && !u.expeditionBoat && u.insideBuilding==null && distance(unit.p,u.p)<=8)nearby.push(u.p);
      if (u.task?.type === 'treeNap') {
        takenTrees.add(u.task.target);
        takenTrees.add(u.p);
      }
    }
    const search=routes(map,unit.p,6,null,familyWalk);
    const candidates=search.queue.subarray(0,search.size);
    const offset = Math.floor(hash(world.seed + unit.id * 911 + world.tick * 107) * candidates.length);
    let best=null;
    for (let i = 0; i < candidates.length; i++) {
      const p = candidates[(offset + i) % candidates.length];
      if (!napTreeValid(world,p) || takenTrees.has(p) || distance(camp.p,p)>22) continue;
      if(!solitude)return {p,path:pathFrom(search,unit.p,p)};
      // Only score nearby, visible living residents during this existing leisure decision.
      const crowd=nearby.reduce((n,at)=>n+(distance(at,p)<=2?1:0),0);
      if(!best || crowd<best.crowd)best={p,crowd,path:pathFrom(search,unit.p,p),quiet:Boolean(best)};
      if(crowd===0)break;
    }
    return best;
  }
  function napTaskValid(world,unit,camp,task) {
    return napSafe(world,unit,camp) && napTreeValid(world,task.target) &&
      distance(camp.p,task.target)<=22 &&
      (task.cursor<task.path.length ? task.path.slice(task.cursor).every(p=>familyWalk(world.map,p)) : unit.p===task.target);
  }

  function occupied(world, p) {
    return treeAltarContains(world,p) || world.ruins.some(ruin=>ruin.p===p) ||
      world.camps.some(camp => camp.p === p || camp.project?.p === p || camp.buildings.some(building => building.p === p));
  }

  // A remembered job or abandoned work order is not a production site.
  // The sandbox must have the actual intact, safe, local facility; Arena's
  // existing shared worker rules are intentionally left alone.
  function industrySiteAvailable(world,camp,p,taskType){
    const type=taskType==='craft'?'workshop':taskType==='forge'?'forge':null;
    return Boolean(type&&camp?.formed&&Number.isInteger(p)&&dryLand(world.map,p)&&!world.map.fire?.[p]&&
      camp.buildings.some(b=>b.p===p&&b.type===type&&!b.ruin&&(b.hp??1)>0));
  }

  function industryInputAvailable(camp,taskType){
    const store=camp?.store;
    return Boolean(store&&store.wood>=1&&(taskType==='craft'?store.stone>=2:taskType==='forge'&&store.iron>=.65));
  }

  function assignIndustry(world, unit, camp, people, level) {
    const sandboxIndustry=sandboxMaps.has(world.map);
    if(sandboxIndustry&&hasFittingCargo(unit))return false;
    const workshop = camp.buildings.find(building => building.type === 'workshop'&&
      (!sandboxIndustry||industrySiteAvailable(world,camp,building.p,'craft')));
    const forge = camp.buildings.find(building => building.type === 'forge'&&
      (!sandboxIndustry||industrySiteAvailable(world,camp,building.p,'forge')));
    const tools = Math.min(10,Math.max(1,Math.ceil(people.length/12)));
    const fittings = Math.min(34,Math.max(10,Math.ceil(people.length*.6)));
    const wantTools = level>=2 && workshop && camp.store.tools<tools &&
      camp.store.stone>=(camp.store.tools?4:2) && camp.store.wood>=1;
    const craft = () => wantTools && !people.some(person=>person.task?.type==='craft') && order(world,unit,'craft',workshop.p);
    if (!camp.store.tools && craft()) return true;
    if (forge && (unit.job==='blacksmith' || !people.some(person=>person.job==='blacksmith' && !person.militia)) && ((camp.store.fittings ?? 0)<fittings || recentDeliveries(world,camp)<2) &&
        camp.store.iron>=.65 && camp.store.wood>=1 &&
        !people.some(person=>person.task?.type==='forge') && order(world,unit,'forge',forge.p)) return true;
    return craft();
  }

  const fishingSites=new WeakMap();

  function fishingSite(world,camp) {
    const {map}=world,dock=camp.buildings.find(b=>b.type==='dock')?.p;
    const old=fishingSites.get(camp);
    if (old && old.revision===map.revision && old.center===camp.p && old.dock===dock) return old.at;
    const search=routes(map,camp.p,12,null,safeWalk);
    let at=-1;
    const dockShallow=dock!=null && neighbors(dock).find(q=>map.tiles[q]===T.shallow && !map.fire?.[q]);
    if (Number.isInteger(dockShallow)) at=dockShallow;
    else for (let i=0;i<search.size && at<0;i++) {
      const p=search.queue[i];
      if (!dryLand(map,p)) continue;
      at=neighbors(p).find(q=>map.tiles[q]===T.shallow && !map.fire?.[q]) ?? -1;
    }
    if (at<0 && dock!=null && neighbors(dock).some(q=>map.tiles[q]===T.sea)) at=dock;
    fishingSites.set(camp,{revision:map.revision,center:camp.p,dock,at});
    return at;
  }

  function assignFishing(world,unit,camp) {
    const people=members(world,camp);
    if (!world.laws.hunger || unit.militia || camp.foods.fish>Math.max(18,people.length*1.2) ||
        people.filter(other=>other.task?.type==='fish').length>=Math.min(3,1+Math.floor(people.length/18))) return false;
    const at=fishingSite(world,camp);
    return at>=0 && order(world,unit,'fish',at);
  }

  function assignMining(world,unit,camp,people,level) {
    const stoneWorkers = people.filter(person=>person.task?.kind===RESOURCE.stone || person.cargoKind===RESOURCE.stone).length;
    const ironWorkers = people.filter(person=>person.task?.type==='equip' || person.task?.type==='returnTool' ||
      person.task?.kind===RESOURCE.iron || person.cargoKind===RESOURCE.iron).length;
    const slots=Math.min(5,1+Math.floor(people.length/9));
    const stoneTarget=camp.needs?.target.stone ?? (level>=2?18:6);
    const ironTarget=camp.needs?.target.iron ?? 10;
    const canIron=level>=2 && world.ironRevealed && camp.store.tools>0 && camp.store.iron<ironTarget && ironWorkers<slots;
    const iron = () => canIron && reachableIron(world,camp).deposits.length>0 && order(world,unit,'equip',camp.p);
    if (canIron && (camp.store.iron<3 || camp.store.iron/ironTarget<camp.store.stone/stoneTarget) && iron()) return true;
    if (stoneWorkers<slots && camp.store.stone<stoneTarget && gatherSpot(world,unit,camp,RESOURCE.stone)) return true;
    if (iron()) return true;
    return level>=3 && (camp.store.gold ?? 0)<Math.max(12,people.length*.7) && !people.some(person=>person.task?.kind===RESOURCE.gold ||
      person.cargoKind===RESOURCE.gold) && gatherSpot(world,unit,camp,RESOURCE.gold);
  }

  const trades = {
    field: { label: '耕作', traits: ['勤勉','沉着'], skills: ['治水营田','渠田传习'] },
    food: { label: '寻粮', traits: ['好奇','独处'], skills: ['识果','熟悉物产'] },
    wood: { label: '伐木', traits: ['坚忍','勤勉'], skills: ['巧手'] },
    build: { label: '营造', traits: ['谨慎','勤勉'], skills: ['巧作','百工巧作'] },
    stone: { label: '采石', traits: ['坚忍','沉着'], skills: [] },
    iron: { label: '采矿', traits: ['坚忍','谨慎'], skills: [] },
    craft: { label: '制器', traits: ['谨慎','勤勉'], skills: ['百工巧作'] },
    forge: { label: '锻造', traits: ['沉着','勤勉'], skills: [] },
    scout: { label: '踏勘', traits: ['好奇','冒险','勇敢'], skills: [] }
  };

  function aptitude(unit, key) {
    const trade = trades[key];
    return trade.traits.filter(trait => temper(unit,trait)).length * .8 +
      trade.skills.filter(skill => has(unit,skill)).length * 2.6 +
      Math.min(2.4, (unit.practice?.[key] ?? 0) * .24);
  }

  function practice(unit, key) {
    unit.practice ??= {};
    unit.practice[key] = Math.min(10, (unit.practice[key] ?? 0) + 1);
  }

  function assignFood(world, unit, camp, reason, need) {
    if (camp.store.food>=pantryTarget(world,camp,undefined,need)) return false;
    if (has(unit,'善猎') && living.assignHunt(world,unit,camp))return true;
    const hasMatureField = camp.buildings.some(b => b.type === 'field' && (b.crop ?? 0) >= 5);
    if (!(hasMatureField && gatherSpot(world,unit,camp,RESOURCE.food,isWalkable,'field')) && !gatherSpot(world,unit,camp,RESOURCE.food))return living.assignHunt(world,unit,camp) || assignFishing(world,unit,camp);
    unit.task.reason = reason;
    return true;
  }

  function noteWork(world, unit, message, p) {
    const notes = unit.workNotes ??= [];
    notes.unshift({ tick: world.tick, message, p });
    if (notes.length > 4) notes.pop();
  }

  function woodMentorEligible(world,unit,camp) {
    return Boolean(unit?.alive&&camp?.formed&&unit.camp===camp.id&&ageOf(world,unit)>=18&&
      unit.hp>=unit.maxHp*.5&&!unit.hungry&&!unit.militia&&!unit.trip&&!unit.guard&&!unit.embarked&&
      !unit.expeditionBoat&&!unit.inCombat&&!unit.marching&&!unit.attackTarget&&!unit.quarrel&&
      unit.insideBuilding==null&&dryLand(world.map,unit.p)&&safeWalk(world.map,unit.p)&&!campInCrisis(world,camp));
  }
  function woodMentorSpec(world,unit,camp) {
    if(!unit?.legend)return null;
    const spec=root.ShanheWorldAbilities?.resolve(unit.card).find(entry=>entry.implementation==='wood-mentor');
    return spec&&(unit.practice?.wood??0)>=3&&woodMentorEligible(world,unit,camp)?spec:null;
  }
  function woodMentorStatus(world,unit) {
    const camp=campAt(world,unit.camp);
    const spec=woodMentorSpec(world,unit,camp),task=unit.task;
    const helper=task?.type==='gather'&&task.kind===RESOURCE.wood?personAt(world,task.helper):null;
    return {eligible:!!spec,teaching:Boolean(spec&&helper?.alive&&helper.camp===unit.camp&&helper.task?.type==='helpWood'&&
      helper.task.mentor===unit.id&&!helper.task.light)};
  }
  function graduateWoodMentor(world,unit,camp,task) {
    const training=unit.woodTraining;
    if(!task.woodIndependent||!training?.specialty||training.camp!==camp?.id||!woodMentorEligible(world,unit,camp)||
        (unit.practice?.wood??0)>=10)return;
    const mentor=personAt(world,training.mentor),spec=woodMentorSpec(world,mentor,camp);
    if(!spec||spec.id!==training.specialty||(mentor.brainCooldowns?.[spec.id]??0)>world.tick||
        distance(unit.p,mentor.p)>8)return;
    // At graduation the mentor must still be reachable on the same dry, safe
    // local land path. Solo harvesting and delivery already actually happened.
    const route=routes(world.map,unit.p,8,mentor.p,familyWalk);
    if(route.steps[mentor.p]<0)return;
    practice(unit,'wood');
    training.specialtyEarned=true;
    (mentor.brainCooldowns??={})[spec.id]=world.tick+24;
    noteWork(world,unit,'独立采木入仓，获得师承额外伐木经验。',camp.p);
    noteWork(world,mentor,unit.card.name+'完成独立采木，传艺告成。',camp.p);
    emote(world,unit,'apprentice');
    log(world,'师承',unit.card.name+'完成'+mentor.card.name+'的伐木传艺。',camp.p,unit.id);
  }
  function woodLesson(world, unit, people, light=false) {
    if (!light && (unit.woodTraining || (unit.practice?.wood ?? 0) >= 2 || ageOf(world,unit) < 18) ||
        unit.hungry || unit.pausedWood || people.some(person => person.task?.type === 'helpWood')) return false;
    const camp=campAt(world,unit.camp);
    const candidate=person=>person!==unit&&person.task?.type==='gather'&&
      person.task.kind===RESOURCE.wood&&!person.task.helper&&ageOf(world,person)>=18&&
      (light?distance(camp.p,person.task.target)<=5:(person.practice?.wood??0)>=3);
    const first=people.find(candidate);
    // Keep the original first ordinary choice. A reachable, eligible rare
    // teacher can be preferred, but never bypass the real travel deadline.
    const specialist=!light&&root.ShanheWorldAbilities?.list().some(entry=>entry.implementation==='wood-mentor')&&
      woodMentorEligible(world,unit,camp)?people.filter(person=>candidate(person)&&woodMentorSpec(world,person,camp)):[];
    const choices=[...new Set([...specialist,...(first?[first]:[])])];
    for(const mentor of choices){
      const task=mentor.task;
      const timeLeft=task.path.length-task.cursor+Math.ceil(Math.max(0,WOOD_WORK-task.progress)/1.8);
      const time=light?Math.min(6,timeLeft):timeLeft;
      const path=residentPath(world.map,unit.p,task.target,false,time);
      if(!path||path.length>time)continue;
      unit.insideBuilding=null;
      setTask(world,unit,{type:'helpWood',mentor:mentor.id,target:task.target,path,cursor:0,progress:0,light});
      task.helper=unit.id;
      return true;
    }
    return false;
  }

  function handOffWood(world, mentor, camp, amount) {
    const helper = personAt(world,mentor.task.helper);
    if (!helper?.alive || helper.camp !== camp.id || helper.p !== mentor.p || helper.cargo ||
        helper.task?.type !== 'helpWood' || helper.task.mentor !== mentor.id) return false;
    const light=helper.task.light;
    const mentorSpec=!light?woodMentorSpec(world,mentor,camp):null;
    const spec=mentorSpec&&woodMentorEligible(world,helper,camp)?mentorSpec:null;
    if(!order(world,helper,'haul',camp.storeAt??camp.p,{woodMentor:light?null:mentor.id,
        ...(spec?{woodLessonSpec:spec.id,woodLessonCamp:camp.id}:{})}))return false;
    helper.lightCargo=Boolean(light);
    helper.cargo = amount;
    helper.cargoKind = RESOURCE.wood;
    noteWork(world,helper,`接过${mentor.card.name}砍下的 ${Number(amount.toFixed(1))} 份木材。`,helper.p);
    noteWork(world,mentor,`把木材交给${helper.card.name}运回。`,mentor.p);
    return true;
  }

  const jobs = { farmer:'农夫',woodcutter:'伐木工',miner:'矿工',builder:'营造工',smith:'工匠',
    blacksmith:'铁匠',hunter:'猎手／采集者',fisher:'渔民' };
  const jobTrade = { farmer:'field',woodcutter:'wood',miner:'stone',builder:'build',smith:'craft',
    blacksmith:'forge',hunter:'food',fisher:'food' };
  const workTasks = new Set(['gather','haul','hunt','fish','build','assistBuild','pickup','repair','craft','forge','forgeHaul',
    'equip','returnTool','helpWood','scout','reportSurvey','claim_land','aidWounded']);
  const lifeTasks = new Set(['play','socialize','homeRest','wander','rest','govern','patrol','treeNap']);
  const emote = (world,unit,kind) => { unit.lifeEmote = { kind,at:world.tick }; };

  function moodEvent(world,unit,amount,thought,kind) {
    if (!unit?.alive) return;
    unit.mood = clamp((unit.mood ?? 20) + amount,-100,100);
    unit.thought = thought;
    unit.thoughtUntil = world.tick + DAY;
    if (kind) emote(world,unit,kind);
  }

  const homeTasks=new Set(['homeRest','withdraw','rest']);
  function hasHome(world,unit,camp=campAt(world,unit.camp)) {
    if (unit.home==null || !camp || !dryLand(world.map,unit.home) || world.map.fire?.[unit.home]) return false;
    const home=buildingIndex(camp).homes.get(unit.home);
    return Boolean(home && (home.hp ?? 1)>0);
  }
  // A refuge is a real friendly building, not a residential bed assignment.
  function retreatShelterAt(world,camp,p) {
    if(p==null || !camp || !dryLand(world.map,p) || world.map.fire?.[p])return false;
    const b=buildingIndex(camp).homes.get(p);
    return Boolean(b && ['house','tent','hall','capital'].includes(b.type) && !b.ruin && (b.hp??1)>0);
  }

  // The ruler is normally not enlisted, so soldiers' land-only recovery
  // did not cover a wounded king. Keep the existing retreat thresholds and
  // order priorities, but select a real accessible friendly refuge.
  const royalCrisis=(world,unit,camp=campAt(world,unit.camp))=>
    sandboxMaps.has(world.map)&&camp?.leader===unit.id&&campInCrisis(world,camp);
  const royalRetreatBase=(world,unit)=>safeWalk(world.map,unit.p)?safeWalk:canSwimWalk;
  function royalOpenRefuge(world,camp,p){
    if(!Number.isInteger(p)||!dryLand(world.map,p)||!safeWalk(world.map,p)||
       !insideFortification(camp,p)||distance(p,camp.p)>5)return false;
    const owner=world.zoneCamps[sandbox.zoneAt(p)];
    if(owner&&owner!==camp.id)return false;
    return !camp.buildings.some(b=>b.p===p&&(b.type!=='bonfire'||b.ruin))&&
      !world.ruins.some(b=>b.p===p);
  }
  function retreatPathValid(world,unit,target,path){
    if(!Array.isArray(path))return false;
    const walk=factionWalk(world,unit,royalRetreatBase(world,unit));
    let from=unit.p;
    for(const q of path){if(!residentEdge(world.map,from,q,walk))return false;from=q;}
    return from===target;
  }
  function royalRetreatTaskValid(world,unit,camp){
    const task=unit.task;
    return Boolean(task?.type==='withdraw'&&
      (retreatShelterAt(world,camp,task.target)||royalOpenRefuge(world,camp,task.target))&&
      retreatPathValid(world,unit,task.target,task.path?.slice(task.cursor??0)));
  }
  function ensureRoyalRetreat(world,unit,camp){
    if(!camp)return false;
    if(royalRetreatTaskValid(world,unit,camp))return true;
    // Use land/real gates when already ashore; only someone already in water
    // can use the original swimming terrain to get back onto dry ground.
    const walk=factionWalk(world,unit,royalRetreatBase(world,unit));
    const land=routes(world.map,unit.p,Infinity,null,walk);
    const choices=camp.buildings.filter(b=>retreatShelterAt(world,camp,b.p)&&land.steps[b.p]>=0)
      .sort((a,b)=>Number(insideFortification(camp,b.p))-Number(insideFortification(camp,a.p))||
        Number(['hall','capital'].includes(b.type))-Number(['hall','capital'].includes(a.type))||
        land.steps[a.p]-land.steps[b.p]||a.p-b.p);
    let target=choices[0]?.p;
    // If no building is reachable, keep to real open ground near the core;
    // never label a destroyed or burning building as a refuge.
    if(target==null){
      let score=Infinity;
      for(let i=0;i<land.size;i++){
        const q=land.queue[i];
        if(!royalOpenRefuge(world,camp,q))continue;
        const n=distance(q,camp.p)*2+land.steps[q];
        if(n<score){target=q;score=n;}
      }
    }
    if(unit.task)interrupt(world,unit);
    if(target==null)return false;
    // Retain the ordinary efficient diagonal route if it is legal on land.
    // Only replace a swimming/blocked shortcut with the verified land path.
    let path=routeResident(world,unit,target,false);
    if(!retreatPathValid(world,unit,target,path))path=pathFrom(land,unit.p,target);
    if(!path)return false;
    unit.insideBuilding=null;
    setTask(world,unit,{type:'withdraw',target,path,cursor:0,progress:0});
    return true;
  }

  function orderRetreat(world,unit,camp,preferred=unit.home) {
    if(!camp)return false;
    if(royalCrisis(world,unit,camp))return ensureRoyalRetreat(world,unit,camp);
    // A wounded soldier should reach an intact friendly refuge by land
    // instead of swimming across a river merely to get to his own bed.
    // Search once for real reachable buildings; a nearby home gets a small
    // preference, not priority over a much closer shelter.
    if(unit.militia&&safeWalk(world.map,unit.p)){
      const land=routes(world.map,unit.p,Infinity,null,factionWalk(world,unit,safeWalk));
      const choices=camp.buildings.filter(b=>retreatShelterAt(world,camp,b.p)&&land.steps[b.p]>=0)
        .sort((a,b)=>(land.steps[a.p]-(a.p===preferred?2:0))-(land.steps[b.p]-(b.p===preferred?2:0))||a.p-b.p);
      if(choices.length){
        const target=choices[0].p,path=pathFrom(land,unit.p,target);
        unit.insideBuilding=null;
        setTask(world,unit,{type:'withdraw',target,path,cursor:0,progress:0});
        return true;
      }
      // If no building is reachable, keep the original open-ground ring,
      // but the withdrawal order below will also use actual safe land.
      return orderAtCamp(world,unit,'withdraw',camp);
    }
    if(retreatShelterAt(world,camp,preferred) && order(world,unit,'withdraw',preferred))return true;
    const options=camp.buildings.filter(b=>b.p!==preferred && retreatShelterAt(world,camp,b.p))
      .sort((a,b)=>distance(unit.p,a.p)-distance(unit.p,b.p)||a.p-b.p);
    for(const b of options.slice(0,4))if(order(world,unit,'withdraw',b.p))return true;
    return orderAtCamp(world,unit,'withdraw',camp);
  }

  function insideTaskAt(world,unit,camp,task,p) {
    if(task.type==='withdraw')return task.target===p && retreatShelterAt(world,camp,p);
    return unit.home===p && task.target===p && hasHome(world,unit,camp);
  }


  function shelteringFromBattle(world,unit,camp) {
    const p=unit.insideBuilding;
    return p!=null && unit.p===p && unit.task?.type==='withdraw' &&
      unit.task.target===p && retreatShelterAt(world,camp,p);
  }

  function hasWorkshopAt(world,camp,p) {
    if(sandboxMaps.has(world.map))return industrySiteAvailable(world,camp,p,'craft');
    if (p==null || !camp || !dryLand(world.map,p) || world.map.fire?.[p]) return false;
    return camp.buildings.some(b=>b.type==='workshop' && b.p===p && !b.ruin);
  }
  function validInside(world,unit,camp,task) {
    if (unit.insideBuilding==null || !task || unit.p!==unit.insideBuilding) return false;
    if (homeTasks.has(task.type)) return insideTaskAt(world,unit,camp,task,unit.insideBuilding);
    if (task.type==='craft') return task.target===unit.insideBuilding && hasWorkshopAt(world,camp,unit.insideBuilding);
    return false;
  }

  function exitBuilding(world,unit) {
    if(unit.insideBuilding==null)return;
    unit.insideBuilding=null;
    const next=neighbors(unit.p).filter(p=>safeWalk(world.map,p) && !isWater(world.map.tiles[p]));
    if(next.length)unit.p=next[unit.id%next.length];
  }

  function beginHomeStay(world,unit,task) {
    unit.insideBuilding=task.target;
    // A combat subframe can set these flags before the resident completes
    // the real doorway step in the same global tick. Once actually inside a
    // valid friendly refuge, the resident is no longer fighting or marching.
    if(task.type==='withdraw'&&unit.p===task.target&&retreatShelterAt(world,campAt(world,unit.camp),unit.p))
      unit.inCombat=unit.marching=false;
    const base=unit.mood<0?10:6;
    task.stayTicks=base+Math.floor(hash(world.seed+unit.id*1097+world.tick*389)*5);
    task.progress=0;
  }

  // An enlisted soldier may recover longer inside an intact friendly shelter.
  // The fallback on open ground keeps its old cap; food and fire can still interrupt.
  function recoveryPlan(world,unit,task,camp){
    const sheltered=unit.militia && task?.type==='withdraw' &&
      unit.insideBuilding===unit.p && task.target===unit.p &&
      retreatShelterAt(world,camp,unit.p) &&
      (!world.laws.hunger || (unit.hungry<1 && camp.store.food>=.2));
    return sheltered ? {cap:72, hp:.65} : {cap:24, hp:.62};
  }

  function stayHome(world,unit,task,camp) {
    if(unit.insideBuilding==null)beginHomeStay(world,unit,task);
    task.progress++;
    if(task.progress%3===0){
      const recovering=task.type==='withdraw';
      if(recovering && camp.store.food>=.2)camp.store.food-=.2;
      unit.hp=Math.min(unit.maxHp,unit.hp+(recovering?1.6:.45));
    }
    if(task.progress%4===0 && unit.mood<0)unit.mood=Math.min(0,unit.mood+1);
    if(task.type!=='withdraw')return task.progress<task.stayTicks;
    const recovery=recoveryPlan(world,unit,task,camp);
    if(withdrawBlocked(world,unit,camp) || task.progress>=recovery.cap)return false;
    return task.progress<task.stayTicks || unit.hp<unit.maxHp*recovery.hp;
  }

  // World-only specialist prototype, never bound to a public card here.
  // A medic must actually stand at the door of an occupied safe shelter.
  const careReceivedKey='shelterCareReceived';
  const careEvents=new WeakMap(),careActionsByWorld=new WeakMap();
  const recentCareActions=world=>careActionsByWorld.get(world)??[];
  function careSpec(unit){
    return unit?.legend&&unit.alive?root.ShanheWorldAbilities?.resolve(unit.card).find(entry=>entry.implementation==='shelter-medic')??null:null;
  }
  function careEligible(world,unit,camp,spec=careSpec(unit)){
    return Boolean(spec&&camp?.formed&&unit.camp===camp.id&&camp.leader!==unit.id&&
      ageOf(world,unit)>=18&&unit.hp>=unit.maxHp*.65&&!unit.hungry&&!unit.militia&&!unit.cargo&&
      !unit.carryMaterials&&!unit.guard&&!unit.trip&&!unit.embarked&&!unit.expeditionBoat&&!unit.quarrel&&
      !unit.marching&&!unit.inCombat&&!unit.attackTarget&&unit.insideBuilding==null&&
      familyWalk(world.map,unit.p)&&!camp.low&&!campInCrisis(world,camp)&&
      camp.store.food>=rationNeed(world,members(world,camp))*2+.6);
  }
  function carePatient(world,patient,camp){
    return Boolean(patient?.alive&&patient.hp>0&&patient.camp===camp?.id&&patient.militia&&
      ageOf(world,patient)>=18&&patient.hp<=patient.maxHp*.65-1.6+1e-8&&!patient.hungry&&
      !patient.inCombat&&!patient.marching&&!patient.attackTarget&&!patient.guard&&!patient.trip&&
      !patient.embarked&&!patient.expeditionBoat&&!patient.quarrel&&
      !(patient.brainCooldowns?.[careReceivedKey]>world.tick)&&
      shelteringFromBattle(world,patient,camp)&&patient.task.cursor>=patient.task.path.length&&
      !withdrawBlocked(world,patient,camp)&&patient.task.progress<recoveryPlan(world,patient,patient.task,camp).cap);
  }
  function careTaskValid(world,unit,camp,task,spec=careSpec(unit)){
    const patient=personAt(world,task?.patient);
    return Boolean(task?.type==='aidWounded'&&careEligible(world,unit,camp,spec)&&
      !(unit.brainCooldowns?.[spec.id]>world.tick)&&carePatient(world,patient,camp)&&
      patient!==unit&&neighbors(patient.p).includes(task.target)&&familyWalk(world.map,task.target)&&
      Array.isArray(task.path)&&task.path.slice(task.cursor).every(p=>familyWalk(world.map,p))&&
      (task.cursor<task.path.length||unit.p===task.target));
  }
  function assignShelterCare(world,unit,camp,people){
    const spec=careSpec(unit);
    if(!careEligible(world,unit,camp,spec)||(unit.brainCooldowns?.[spec.id]??0)>world.tick)return false;
    const claimed=new Set(people.filter(other=>other!==unit&&other.task?.type==='aidWounded').map(other=>other.task.patient));
    const candidates=people.filter(patient=>patient!==unit&&!claimed.has(patient.id)&&
      distance(unit.p,patient.p)<=9&&carePatient(world,patient,camp));
    if(!candidates.length)return false;
    const route=routes(world.map,unit.p,8,null,familyWalk);
    const choices=[];
    for(const patient of candidates){
      const at=neighbors(patient.p).filter(p=>p>=0&&familyWalk(world.map,p)&&route.steps[p]>=0)
        .sort((a,b)=>route.steps[a]-route.steps[b]||a-b)[0];
      if(at!==undefined)choices.push({patient,at,steps:route.steps[at]});
    }
    choices.sort((a,b)=>a.patient.hp/a.patient.maxHp-b.patient.hp/b.patient.maxHp||a.steps-b.steps||a.patient.id-b.patient.id);
    const choice=choices[0];if(!choice)return false;
    setTask(world,unit,{type:'aidWounded',patient:choice.patient.id,target:choice.at,
      path:pathFrom(route,unit.p,choice.at),cursor:0,progress:0,reason:'前往照料休养伤兵'});
    return true;
  }
  function finishShelterCare(world,unit,camp,task){
    const spec=careSpec(unit);
    if(!careTaskValid(world,unit,camp,task,spec)||unit.p!==task.target||task.cursor<task.path.length)return false;
    if(++task.progress<3)return true;
    const patient=personAt(world,task.patient),delta=Math.min(4.8,Math.max(0,patient.maxHp*.65-patient.hp));
    if(delta<1.6-1e-8)return false;
    const cost=delta/8;
    if(camp.store.food<cost)return false;
    // This is the existing real grain store; no extra medicine item or free
    // life regeneration. Do not clear the patient's withdrawal task.
    camp.store.food-=cost;patient.hp=Math.min(patient.maxHp*.65,patient.hp+delta);
    (unit.brainCooldowns??={})[spec.id]=world.tick+24;
    (patient.brainCooldowns??={})[careReceivedKey]=world.tick+24;
    const event=Object.freeze({at:world.tick,patient:patient.id,p:task.target,delta,cost,
      unitId:unit.id,from:unit.p,target:patient.insideBuilding,campId:camp.id});
    careEvents.set(unit,event);
    let actions=careActionsByWorld.get(world);
    if(!actions)careActionsByWorld.set(world,actions=[]);
    actions.push(event);
    if(actions.length>32)actions.shift();
    noteWork(world,unit,'耗用照护口粮，为'+patient.card.name+'提供额外休养恢复。',task.target);
    noteWork(world,patient,'在庇护所接受'+unit.card.name+'的照护。',patient.p);
    log(world,'救护',unit.card.name+'照料了正在休养的'+patient.card.name+'。',patient.p,unit.id);
    return false;
  }
  function shelterCareEvent(world,unit){
    const event=careEvents.get(unit);
    return event&&world.tick-event.at>=0&&world.tick-event.at<2?event:null;
  }
  function shelterCareStatus(world,unit){
    const spec=careSpec(unit),camp=campAt(world,unit.camp),task=unit.task;
    const active=Boolean(spec&&careTaskValid(world,unit,camp,task,spec));
    const patient=active?personAt(world,task.patient):null,event=shelterCareEvent(world,unit);
    return {eligible:careEligible(world,unit,camp,spec),remaining:spec?Math.max(0,(unit.brainCooldowns?.[spec.id]??0)-world.tick):0,
      patient:patient?.id??null,target:active?task.target:null,stage:active?(task.cursor<task.path.length?'在途':'到场照护中'):null,
      progress:active?Math.min(2,Math.max(0,task.progress??0)):0,
      event};
  }

  function interrupt(world,unit) {
    unit.insideBuilding=null;
    const camp = campAt(world,unit.camp);
    if (camp?.project?.worker === unit.id) releaseBuilder(camp,unit);
    setTask(world,unit,null);
  }

  function validWork(world,unit,camp,task) {
    if (!workTasks.has(task.type)) return true;
    const age = ageOf(world,unit);
    if (age < 10) return false;
    if(sandboxMaps.has(world.map)&&task.type==='forgeHaul')return hasFittingCargo(unit)&&!unit.guard&&!unit.trip;
    if (camp?.leader === unit.id) return emergencyLeaderForager(world,unit,camp) &&
      (task.type==='fish' || task.type==='gather' && task.kind===RESOURCE.food ||
        task.type==='haul' && unit.cargoKind===RESOURCE.food);
    if (age < 18) return task.type === 'haul' && (unit.cargoKind === RESOURCE.food || unit.lightCargo) ||
      task.type==='helpWood' && task.light===true ||
      task.type === 'gather' && task.kind === RESOURCE.food && !task.field && world.laws.hunger &&
      (camp?.low || camp?.store.food<1);
    return !unit.militia || task.type==='haul' && unit.cargo>0;
  }

  function needsSmallCityFarmer(camp,people,calories) {
    const threshold = people.length < 8 ? calories * 4 : calories;
    if (camp.store.food >= threshold) return false;
    const hasMature = camp.buildings.some(b => b.type === 'field' && (b.crop ?? 0) >= 5);
    if (!hasMature) return false;
    return !people.some(other => other.task?.type === 'gather' && other.task.kind === RESOURCE.food && other.task.field);
  }

  const foundationCrews=new WeakMap();
  const foundationTask = task => task && (['pickup','build','assistBuild','helpWood'].includes(task.type) ||
    task.kind===RESOURCE.wood);

  function foundationCrew(world,camp,people,calories) {
    if (!world.laws.hunger || !camp.formed || camp.store.wood>=12 ||
        buildingCount(camp,'house')>=2 && buildingCount(camp,'windmill')>0 ||
        !camp.low && camp.store.food>=(calories ?? rationNeed(world,people))*.38) return noMembers;
    const cached=foundationCrews.get(camp);
    if (cached?.tick===world.tick) return cached.crew;
    const eligible=people.filter(unit=>unit.alive && unit.id!==camp.leader && !unit.militia &&
      !unit.trip && !unit.guard && !unit.embarked && !unit.inCombat && !unit.marching &&
      unit.hp>=unit.maxHp*.5 && ageOf(world,unit)>=18 && ageOf(world,unit)<60);
    const priority=unit=>Number(Boolean(foundationTask(unit.task)))*2+Number(['woodcutter','builder'].includes(unit.job));
    const crew=eligible.sort((a,b)=>priority(b)-priority(a) || a.id-b.id).slice(0,eligible.length>=6?2:1);
    foundationCrews.set(camp,{tick:world.tick,crew});
    return crew;
  }

  function bindJob(world,unit,camp,people,calories) {
    const day=dayOf(world), urgentFarmer=needsSmallCityFarmer(camp,people,calories);
    const crew=foundationCrew(world,camp,people,calories);
    if (crew.includes(unit)) {
      if (!Object.hasOwn(jobs,unit.job) || day>=unit.jobUntil && unit.job!=='woodcutter' && unit.job!=='builder') {
        unit.job=camp.project && unit===crew[0]?'builder':'woodcutter';
        unit.jobUntil=day+16+unit.id%7;
      }
      return;
    }
    const level=tribeOf(world,camp).level;
    const hasFields=buildingCount(camp,'field')>0, hasWorkshop=buildingCount(camp,'workshop')>0;
    const hasForge=buildingCount(camp,'forge')>0, canFish=world.laws.hunger && fishingSite(world,camp)>=0;
    const possible=Object.keys(jobs).filter(job=>
      (job!=='farmer' || hasFields) && (job!=='smith' || hasWorkshop) &&
      (job!=='blacksmith' || hasForge) && (job!=='fisher' || canFish));
    if (possible.includes(unit.job) && day<unit.jobUntil &&
        !(urgentFarmer && unit.job!=='farmer' && !people.some(other=>other.job==='farmer' && other!==unit && !other.militia))) return;
    const counts=Object.fromEntries(possible.map(job=>[job,0]));
    for (const other of people) if (other!==unit && !other.militia && other.id!==camp.leader &&
        Object.hasOwn(counts,other.job) && ageOf(world,other)>=18) counts[other.job]++;
    const woodTarget=camp.needs?.target.wood??27, stoneTarget=camp.needs?.target.stone??(level>=2?18:6);
    const ironTarget=camp.needs?.target.iron??10;
    const foodAbundant=camp.formed && camp.store.food>=calories*2.5;
    const demand = {
      farmer:foodAbundant?5:8+Math.min(12,calories*4/(camp.store.food+1)),
      hunter:foodAbundant?3:(camp.foods.meat<Math.max(12,people.length*.7)?(hasFields?8:16):hasFields?3:11),
      woodcutter:camp.store.wood<woodTarget*.6?12:camp.store.wood<woodTarget?5:3,
      miner:camp.store.stone<stoneTarget || level>=2 && camp.store.iron<ironTarget?11:4,
      builder:camp.project?14:4,
      smith:camp.store.tools<Math.max(1,people.length/12)?14:3,
      blacksmith:(camp.store.fittings??0)<Math.max(12,people.length*.6)?12:4,
      fisher:foodAbundant?2:(camp.foods.fish<Math.max(18,people.length)?10:2)
    };
    if (!counts.builder && camp.project) demand.builder+=4;
    if (hasFields && !counts.farmer) demand.farmer+=5;
    if (urgentFarmer && !counts.farmer) demand.farmer+=22;
    const score=job=>demand[job]+aptitude(unit,jobTrade[job])*.55-counts[job]*7+Number(unit.job===job)*4;
    unit.job=possible.reduce((best,job)=>score(job)>score(best)?job:best,possible[0]);
    unit.jobUntil=day+16+unit.id%7;
  }

  function campJobCaps(world,camp,people,calories,unit=null) {
    const famine=world.laws.hunger && camp.store.food<calories*.38;
    const early=!camp.formed;
    const woodTarget=camp.needs?.target.wood ?? 27;
    let builders=0, woodcutters=0, foodWorkers=0;
    for (const other of people) {
      if (other===unit) continue;
      const t=other.task;
      if (!t) continue;
      if (t.type==='build' || t.type==='pickup' || t.type==='assistBuild') builders++;
      else if (t.type==='helpWood' || t.type==='gather' && t.kind===RESOURCE.wood) woodcutters++;
      else if (t.type==='hunt' || t.type==='gather' && t.kind===RESOURCE.food) foodWorkers++;
    }
    const buildCap=camp.project && recipe(camp.project).work>=22 && people.length>=10 ? 3 : 2;
    const woodCap=(early || famine)
      ? Math.max(3,Math.ceil(people.length*.4))
      : camp.store.wood>=woodTarget*.6 ? 1 : (people.length>=14 || camp.store.wood<woodTarget*.25 ? 3 : 2);
    const foodAbundant=!famine && !early && !camp.low && camp.store.food>=calories*2.5;
    const foodCap=foodAbundant ? (people.length>=10 || camp.store.food<calories*5 ? 2 : 1) : Infinity;
    return {
      famine, early, woodTarget, builders, buildCap, woodcutters, woodCap, foodWorkers, foodCap, foodAbundant,
      canBuild:builders<buildCap, canWood:woodcutters<woodCap, canFood:foodWorkers<foodCap
    };
  }

  const urgentRepairReason='优先抢修受损城防';
  function urgentRepairSpec(world,unit,camp) {
    if(!unit.legend || !unit.alive)return null;
    const spec=root.ShanheWorldAbilities?.resolve(unit.card).find(entry=>entry.implementation==='urgent-repair');
    if(!spec || !camp?.formed || unit.camp!==camp.id || camp.leader===unit.id ||
       unit.militia || unit.guard || unit.trip || unit.embarked || unit.marching || unit.inCombat ||
       unit.insideBuilding!=null || ageOf(world,unit)<18 || unit.hungry || unit.hp<unit.maxHp*.5 ||
       camp.low || campInCrisis(world,camp) || world.map.fire?.[unit.p] ||
       world.laws.hunger && camp.store.food<rationNeed(world,members(world,camp))*.38)return null;
    return spec;
  }
  function urgentRepairTarget(world,target) {
    const max=structures[target?.type]?.hp;
    return Boolean(max && target.hp>0 && target.hp<max*.55 && !target.ruin &&
      dryLand(world.map,target.p) && !world.map.fire?.[target.p]);
  }
  function assignUrgentRepair(world,unit,camp,people,limits) {
    if(!urgentRepairSpec(world,unit,camp)||limits.famine||!limits.canBuild||camp.store.wood<2||camp.store.stone<1)return false;
    const damaged=camp.buildings.filter(b=>urgentRepairTarget(world,b)&&(!fortificationType(b.type)||wallWorkLegal(world,camp,b.p))&&
      !people.some(other=>other!==unit&&other.task?.type==='repair'&&(other.task.wallTarget??other.task.target)===b.p));
    if(!damaged.length)return false;
    // Real dry-safe route, only local worksites; never invent an offsite repair.
    const search=routes(world.map,unit.p,32,null,factionWalk(world,unit,safeWalk));
    let wallSearch=null;
    const wallWalk=factionWalk(world,unit,familyWalk);
    damaged.sort((a,b)=>a.hp/structures[a.type].hp-b.hp/structures[b.type].hp||
      distance(unit.p,a.p)-distance(unit.p,b.p)||a.p-b.p);
    for(const b of damaged){
      let stand=b.p,route=search;
      if(b.type==='rampart'){
        // A solid wall is repaired from a reachable adjacent worksite, not
        // from inside the wall. Keep the actual structure separately.
        wallSearch??=routes(world.map,unit.p,32,null,wallWalk);
        route=wallSearch;
        stand=neighbors(b.p).filter(p=>wallWalk(world.map,p)&&route.steps[p]>=0)
          .sort((a,b)=>route.steps[a]-route.steps[b]||a-b)[0];
        if(stand==null)continue;
      }
      const path=pathFrom(route,unit.p,stand);
      if(!path)continue;
      setTask(world,unit,{type:'repair',target:stand,path,cursor:0,progress:0,reason:urgentRepairReason,
        ...(b.type==='rampart'?{wallTarget:b.p}:{})});
      unit.insideBuilding=null;
      return true;
    }
    return false;
  }

  function repairSpecialty(world,unit) {
    const camp=campAt(world,unit.camp),spec=urgentRepairSpec(world,unit,camp);
    if(!spec)return {eligible:false,ready:false,remaining:0,working:false};
    const remaining=Math.max(0,(unit.brainCooldowns?.[spec.id]??0)-world.tick);
    const task=unit.task,target=repairWorkTarget(world,unit,camp);
    const working=Boolean(target && unit.p===task.target && task.cursor>=(task.path?.length??Infinity));
    const ready=working&&urgentRepairTarget(world,target)&&remaining===0&&camp.store.wood>=.6&&camp.store.stone>=.3;
    return {eligible:true,ready,remaining,working,spec};
  }

  function assignBuilding(world,unit,camp,people,caps=null) {
    const project = camp.project;
    const limits = caps ?? campJobCaps(world,camp,people,rationNeed(world,people),unit);
    if(assignUrgentRepair(world,unit,camp,people,limits))return true;
    if (project && !project.worker && limits.canBuild && (project.materials || funded(camp,project))) {
      const ready=project.materials || project.type==='field' && project.tier===1;
      if (!order(world,unit,ready?'build':'pickup',ready?project.p:camp.p)) return false;
      if (ready) project.materials=true;
      project.worker = unit.id;
      return true;
    }
    const assistantLimit = Math.max(1, limits.buildCap - 1);
    if (project?.materials && project.worker!==unit.id && limits.canBuild &&
        people.filter(person=>person.task?.type==='assistBuild' && person.task.target===project.p).length<assistantLimit &&
        order(world,unit,'assistBuild',project.p)) return true;
    const damage = camp.store.wood >= 2 && camp.store.stone >= 1 && camp.buildings.find(building =>
      structures[building.type]?.hp && building.hp < structures[building.type].hp*(hallTier(camp)>=2?.91:.70) &&
      (!fortificationType(building.type)||wallWorkLegal(world,camp,building.p)) &&
      !people.some(other => other.task?.type==='repair' && (other.task.wallTarget??other.task.target)===building.p));
    if(damage?.type==='rampart'){
      const sites=neighbors(damage.p).filter(p=>safeWalk(world.map,p)).sort((a,b)=>distance(unit.p,a)-distance(unit.p,b));
      return sites.some(p=>order(world,unit,'repair',p,{wallTarget:damage.p}));
    }
    return Boolean(damage && order(world,unit,'repair',damage.p));
  }

  // A new wall project should not wait for a nearby trained builder to finish
  // a long purposeless stroll. Only one available builder is recalled by the
  // daily staffing pass, using the existing real paid pickup/build workflow.
  // Housing, urgent care, food, military duty and productive work win first.
  function dispatchIdleWallBuilder(world,camp,people) {
    const build=camp.project;
    if(!build||build.worker||!fortificationType(build.type)||camp.low||
       campInCrisis(world,camp)||fortificationThreatened(world,camp)||
       !wallSiteLegal(world,camp,build.p)||beds(world,camp)<=people.length+2||
       !(build.materials||funded(camp,build)))return false;
    const calories=rationNeed(world,people),limits=campJobCaps(world,camp,people,calories);
    if(!limits.canBuild||!limits.foodAbundant)return false;
    const target=build.materials?build.p:camp.p;
    if(!familyWalk(world.map,target))return false;
    const candidates=people.filter(u=>u.job==='builder'&&u.id!==camp.leader&&ageOf(world,u)>=18&&
      (!u.task||u.task.type==='wander')&&familyAvailable(world,u,camp)&&!u.hungry&&
      u.hp>=u.maxHp*.75&&!u.cargo&&!hasFittingCargo(u)&&!u.carryMaterials&&!u.pausedWood&&
      !(u.woodTraining&&!u.woodTraining.complete)&&!careSpec(u)&&!urgentRepairSpec(world,u,camp)&&
      distance(u.p,target)<=12);
    if(!candidates.length)return false;
    const walk=factionWalk(world,candidates[0],familyWalk),search=routes(world.map,target,12,null,walk);
    candidates.sort((a,b)=>(search.steps[a.p]<0?Infinity:search.steps[a.p])-
      (search.steps[b.p]<0?Infinity:search.steps[b.p])||a.id-b.id);
    for(const unit of candidates){
      if(search.steps[unit.p]<0)continue;
      // Confirm the ordinary resident route is dry and reachable too; the
      // actual order has the same path machinery and still pays at pickup.
      const path=routeResident(world,unit,target,false);
      if(!path||!path.every(p=>walk(world.map,p)))continue;
      if(!assignBuilding(world,unit,camp,people,limits)||build.worker!==unit.id)continue;
      unit.task.reason=build.materials?'前往续建城防':'赴仓领取城防物料';
      if(!(unit.thoughtUntil>=world.tick))unit.thought=describe(unit);
      return true;
    }
    return false;
  }

  function assignClaimLand(world,unit,camp,people,calories) {
    const famine = world.laws.hunger && camp.store.food < calories * .38;
    const foodFloor = Math.max(24, people.length * 2.5);
    if (!world.laws.expansion || !camp?.formed || camp.low || famine || camp.store.food < foodFloor || camp.store.wood < 5) return false;
    const foodWorkers = people.filter(other => other.id !== unit.id && (other.job === 'farmer' || other.job === 'hunter' ||
      other.task?.type === 'hunt' || other.task?.type === 'fish' ||
      (other.task?.type === 'gather' && other.task.kind === RESOURCE.food))).length;
    const minFoodWorkers = Math.max(1, Math.floor(people.length / 6));
    if (foodWorkers < minFoodWorkers && camp.store.food < Math.max(36, people.length * 4)) return false;
    const day = dayOf(world);
    if (day - (camp.lastClaimDay ?? -4) < 2 || day < (camp.claimRetryDay ?? 0)) return false;
    if (people.some(other => other.task?.type === 'claim_land')) return false;
    const cand = sandbox?.claimCandidate?.(world,camp);
    if (!cand) { camp.claimRetryDay = day + 3; return false; }
    return order(world,unit,'claim_land',cand.p,{ zone:cand.zone, reason:'前往边境宣称新领地' });
  }

  function work(world,unit,camp,people,calories,caps=null) {
    const level = tribeOf(world,camp).level;
    const limits = caps ?? campJobCaps(world,camp,people,calories,unit);
    if (foundationCrew(world,camp,people,calories).includes(unit) &&
        (camp.project && assignBuilding(world,unit,camp,people,limits) || limits.canWood && gatherSpot(world,unit,camp,RESOURCE.wood))) return true;
    if (needsSmallCityFarmer(camp,people,calories) && gatherSpot(world,unit,camp,RESOURCE.food,isWalkable,'field')) return true;
    if (unit.woodTraining && !unit.woodTraining.complete && !unit.hungry &&
        gatherSpot(world,unit,camp,RESOURCE.wood)) return true;
    if (camp.project && limits.canBuild && assignBuilding(world,unit,camp,people,limits)) return true;
    switch (unit.job) {
      case 'farmer': return limits.canFood && camp.store.food<pantryTarget(world,camp,people,calories) && gatherSpot(world,unit,camp,RESOURCE.food,isWalkable,'field');
      case 'hunter': {
        if (!limits.canFood) return false;
        const needsMeat=camp.foods.meat<Math.max(10,people.length*.6);
        const meatFirst=needsMeat && camp.foods.meat<=camp.foods.fish;
        return (meatFirst && living.assignHunt(world,unit,camp)) || assignFishing(world,unit,camp) ||
          (needsMeat && !meatFirst && living.assignHunt(world,unit,camp)) ||
          (camp.store.food<pantryTarget(world,camp,people,calories) && gatherSpot(world,unit,camp,RESOURCE.food,isWalkable,'wild'));
      }
      case 'fisher': return (!limits.foodAbundant || limits.canFood) && (assignFishing(world,unit,camp) ||
        (limits.canFood && camp.store.food<pantryTarget(world,camp,people,calories) && gatherSpot(world,unit,camp,RESOURCE.food,isWalkable,'wild')));
      case 'woodcutter':
        if((!limits.canWood && !unit.pausedWood) || camp.store.wood >= limits.woodTarget)return false;
        if(!unit.woodTraining && woodLesson(world,unit,people))return true;
        if(!gatherSpot(world,unit,camp,RESOURCE.wood))return false;
        if(unit.pausedWood){
          unit.pausedWood=null;
          unit.task.reason='余粮恢复，回来补木材';
          noteWork(world,unit,'余粮恢复，恢复伐木。',unit.task.target);
        }
        return true;
      case 'builder': return assignBuilding(world,unit,camp,people,limits);
      case 'miner': return assignMining(world,unit,camp,people,level);
      case 'smith':
      case 'blacksmith': return assignIndustry(world,unit,camp,people,level);
    }
    return false;
  }

  function chooseAction(world,choices,strict) {
    const highest = Math.max(...choices.map(item=>item.level));
    const pool = choices.filter(item=>item.level===highest ||
      (!strict && highest<=3 && item.level<=3));
    while (pool.length) {
      let roll = random(world)*pool.reduce((total,item)=>total+item.weight,0);
      const i = pool.findIndex(item=>(roll-=item.weight)<0);
      if (pool.splice(Math.max(0,i),1)[0].run()) return true;
    }
    return false;
  }

  function campInCrisis(world, camp) {
    if (!camp) return false;
    return (camp.capture ?? 0) > 0 || Boolean(conflict?.underSiege?.(world, camp.id));
  }

  function emergencyLeaderForager(world,unit,camp) {
    if (campInCrisis(world,camp)) return false;
    if (!world.laws.hunger || camp.leader!==unit.id || !unit.hungry || camp.store.food>=1) return false;
    const people=members(world,camp);
    if (unit.hungry>=4 && people.length<=2) return true;
    return !people.some(person=>person!==unit && !person.militia && !person.embarked && !person.trip && !person.guard &&
      !person.inCombat && ageOf(world,person)>=18);
  }

  function hasObtainableFood(world,camp) {
    if (!camp) return false;
    if (camp.store.food >= 1) return true;
    if (camp.buildings.some(b => b.type==='field' && (b.crop ?? 0) >= (b.mill==null ? 1 : 5))) return true;
    const range = foodRange(camp, members(world,camp));
    const cx = xOf(camp.p), cy = yOf(camp.p);
    const minY = Math.max(0, cy - range), maxY = Math.min(HEIGHT - 1, cy + range);
    const minX = Math.max(0, cx - range), maxX = Math.min(WIDTH - 1, cx + range);
    for (let y = minY; y <= maxY; y += 2) {
      const row = y * WIDTH;
      for (let x = minX; x <= maxX; x += 2) {
        if (world.map.resource[row + x] === RESOURCE.food) return true;
      }
    }
    return false;
  }

  function withdrawBlocked(world,unit,camp) {
    if (!world.laws.hunger) return false;
    if (unit.hungry >= 1) return true;
    return Boolean(camp?.low && hasObtainableFood(world,camp));
  }

  function needsToForage(world,unit,camp) {
    return Boolean(camp && world.laws.hunger && unit.hungry>=1 && camp.store.food<baseline(world,unit) &&
      !unit.militia && (camp.leader!==unit.id || emergencyLeaderForager(world,unit,camp)) && ageOf(world,unit)>=18 &&
      !foundationCrew(world,camp,members(world,camp)).includes(unit));
  }

  const productionTasks = new Set(['gather','haul','build','forge','hunt','fish','repair']);
  const townLabor = new WeakMap();
  function laborShare(world,camp,people) {
    let tally=townLabor.get(camp);
    if (tally?.world===world && tally.tick===world.tick) return tally.share;
    let adults=0,working=0;
    for(const resident of people) if(!resident.militia && resident.id!==camp.leader && ageOf(world,resident)>=18){
      adults++;
      if(productionTasks.has(resident.task?.type) && !resident.embarked && !resident.inCombat) working++;
    }
    tally={world,tick:world.tick,share:adults?working/adults:0};
    townLabor.set(camp,tally);
    return tally.share;
  }

  function patrol(world,unit,camp) {
    const center=militaryCenter(world,camp);
    if (camp.army?.captain===unit.id) return roam(world,unit,camp,'patrol',center,6,center);
    const roster=camp.army?.soldiers ?? [];
    const slotIdx=Math.max(0,roster.indexOf(unit.id));
    const attempted=new Set();
    for (let i=0;i<3;i++) {
      const slot=ringSlot(world,center,slotIdx,Math.max(4,roster.length),3,center===camp.p?7:6,
        {unit,filter:p=>!attempted.has(p) && distance(unit.p,p)>=3 && p!==unit.previous && p!==unit.priorTile});
      if (slot<0) break;
      if (order(world,unit,'patrol',slot)) return true;
      attempted.add(slot);
    }
    return roam(world,unit,camp,'patrol',center,6,center);
  }

  // Personality affects the choice of companion during existing leisure,
  // not the priority or reward of work, evacuation or military orders.
  const familyReason='探望家人',amiableReason='主动结识同伴',companionReason='拜访同伴';
  const groundVisit=task=>task?.type==='socialize';
  const familyWalk=(map,p)=>dryLand(map,p)&&safeWalk(map,p);
  const closeFamily=(a,b)=>a!==b && (a.spouse===b.id&&b.spouse===a.id ||
    a.parents?.includes(b.id) || b.parents?.includes(a.id));
  const familyIdle=unit=>!unit.task || ['rest','wander','play','socialize'].includes(unit.task.type);
  function familyAvailable(world,unit,camp) {
    return Boolean(camp?.formed && !camp.low && !campInCrisis(world,camp) &&
      unit?.alive && unit.camp===camp.id && ageOf(world,unit)>=10 &&
      !unit.inCombat && !unit.marching && !unit.quarrel && !unit.attackTarget &&
      !unit.militia && !unit.guard && !unit.trip && !unit.embarked && !unit.expeditionBoat &&
      unit.insideBuilding==null && !(unit.cargo>0) && !(unit.hungry>=1) && unit.hp>=unit.maxHp*.35 &&
      familyWalk(world.map,unit.p) && distance(unit.p,camp.p)<=22 && familyIdle(unit));
  }
  function seekFamily(world,unit,camp,people) {
    if(!temper(unit,'重亲情') || !familyAvailable(world,unit,camp))return false;
    const relatives=people.filter(other=>closeFamily(unit,other)&&familyAvailable(world,other,camp));
    if(!relatives.length)return false;
    const search=routes(world.map,unit.p,12,null,familyWalk);
    const partner=relatives.filter(other=>search.steps[other.p]>=0).sort((a,b)=>
      search.steps[a.p]-search.steps[b.p] || a.id-b.id)[0];
    if(!partner)return false;
    // A bounded safe ground route, including the valid zero-length case.
    const path=pathFrom(search,unit.p,partner.p);
    if(!path)return false;
    setTask(world,unit,{type:'socialize',target:partner.p,path,cursor:0,progress:0,partner:partner.id,reason:familyReason});
    return true;
  }
  function familyVisitValid(world,unit,camp,task,partner=personAt(world,task.partner)) {
    return Boolean(temper(unit,'重亲情') && familyAvailable(world,unit,camp) &&
      familyAvailable(world,partner,camp) && closeFamily(unit,partner) &&
      distance(task.target,partner.p)<=3 &&
      task.path.slice(task.cursor).every(p=>familyWalk(world.map,p)));
  }

  // Amiable residents can choose a *different real person* during an ordinary
  // leisure choice. No additional social roll, reward, work interruption or
  // distant teleport: the same three-tick conversation still has to occur.
  function amiablePartner(world,unit,camp,partner){
    return Boolean(partner && partner!==unit && partner.id!==unit.bestFriend && !closeFamily(unit,partner) &&
      familyAvailable(world,partner,camp));
  }
  function seekAmiable(world,unit,camp,people){
    if(!temper(unit,'随和')||!familyAvailable(world,unit,camp))return false;
    const options=people.filter(other=>amiablePartner(world,unit,camp,other));
    if(!options.length)return false;
    const search=routes(world.map,unit.p,12,null,familyWalk);
    const partner=options.filter(other=>search.steps[other.p]>=0)
      .sort((a,b)=>search.steps[a.p]-search.steps[b.p]||a.id-b.id)[0];
    if(!partner)return false;
    const path=pathFrom(search,unit.p,partner.p);
    if(!path)return false;
    setTask(world,unit,{type:'socialize',target:partner.p,path,cursor:0,progress:0,partner:partner.id,reason:amiableReason});
    return true;
  }
  function amiableVisitValid(world,unit,camp,task,partner=personAt(world,task.partner)){
    return Boolean(temper(unit,'随和')&&familyAvailable(world,unit,camp)&&
      amiablePartner(world,unit,camp,partner)&&distance(task.target,partner.p)<=3&&
      task.path.slice(task.cursor).every(p=>familyWalk(world.map,p)));
  }

  // Ordinary conversation also needs a real partner and a real land route.
  // Keep the original best-friend preference, cooldown and mood reward.
  function seekCompanion(world,unit,camp,people){
    if(!familyAvailable(world,unit,camp))return false;
    const options=people.filter(other=>other!==unit&&familyAvailable(world,other,camp));
    if(!options.length)return false;
    const search=routes(world.map,unit.p,12,null,familyWalk);
    const partner=options.filter(other=>search.steps[other.p]>=0)
      .sort((a,b)=>(b.id===unit.bestFriend)-(a.id===unit.bestFriend)||
        search.steps[a.p]-search.steps[b.p]||a.id-b.id)[0];
    if(!partner)return false;
    const path=pathFrom(search,unit.p,partner.p);
    if(!path)return false;
    setTask(world,unit,{type:'socialize',target:partner.p,path,cursor:0,progress:0,partner:partner.id,reason:companionReason});
    return true;
  }
  function companionVisitValid(world,unit,camp,task,partner=personAt(world,task.partner)){
    return Boolean(partner&&partner!==unit&&familyAvailable(world,unit,camp)&&
      familyAvailable(world,partner,camp)&&distance(task.target,partner.p)<=3&&
      task.path.slice(task.cursor).every(p=>familyWalk(world.map,p)));
  }
  function socialVisitValid(world,unit,camp,task){
    return task.reason===familyReason?familyVisitValid(world,unit,camp,task):
      task.reason===amiableReason?amiableVisitValid(world,unit,camp,task):companionVisitValid(world,unit,camp,task);
  }

  function socialVisitStatus(world,unit){
    const task=unit.task,camp=campAt(world,unit.camp);
    if(!groundVisit(task)||!socialVisitValid(world,unit,camp,task))return null;
    const partner=personAt(world,task.partner);
    const present=task.cursor>=task.path.length&&distance(unit.p,partner.p)<=3&&
      routes(world.map,unit.p,3,partner.p,familyWalk).steps[partner.p]>=0;
    return {partner:partner.id,reason:task.reason||companionReason,
      stage:task.cursor<task.path.length?'在途':present?'相聚中':'等候见面',
      progress:present?Math.max(0,Math.min(2,task.progress||0)):0};
  }

  // Optimism changes a safe leisure choice and its visible expression.
  // It never reduces grief, hunger, danger or the priority of urgent work.
  function optimisticLeisure(world,unit,camp,need=null) {
    if(!temper(unit,'乐观') || !familyAvailable(world,unit,camp) || unit.hp<unit.maxHp*.65)return false;
    if(world.laws.hunger && camp.store.food<(need??rationNeed(world,members(world,camp)))*.38)return false;
    if(unit.thoughtUntil>=world.tick && /失去|阵亡|去世|逝世/.test(unit.thought??''))return false;
    if(['sad','wound','fear'].includes(unit.lifeEmote?.kind) && unit.lifeEmote.at>world.tick-DAY)return false;
    return true;
  }

  function assign(world,unit) {
    const camp = campAt(world,unit.camp);
    if (!camp) {
      if(ageOf(world,unit)>=18) settle(world,unit);
      if (!unit.task) order(world,unit,'rest',unit.p);
      return;
    }
    if (unit.guard) {
      if(world.tree?.open&&!unit.guard.conflict&&!unit.guard.returning&&unit.guard.round===world.tree.round&&unit.guard.target===world.tree.p){
        const post=treeGuardPost(world,unit,world.tree);
        if(post>=0&&orderFerry(world,unit,'guard',post))return;
      }
      const baseTarget = unit.guard.returning ? camp.p : unit.guard.target;
      const peers = aliveUnits(world).filter(u => u.guard && u.guard.conflict === unit.guard.conflict && u.guard.returning === unit.guard.returning)
        .sort((a,b) => a.id - b.id);
      const slotIdx = Math.max(0, peers.findIndex(u => u.id === unit.id));
      const target = peers.length > 1 ? ringSlot(world, baseTarget, slotIdx, peers.length, 1, 2) : spreadTarget(world, baseTarget, unit, 2);
      if (target>=0 && (unit.guard.conflict ? order(world,unit,'guard',target) : orderFerry(world,unit,'guard',target))) return;
      if (target !== baseTarget && (unit.guard.conflict ? order(world,unit,'guard',baseTarget) : orderFerry(world,unit,'guard',baseTarget))) return;
    }
    let trip = world.expeditions.find(item=>item.id===unit.trip);
    if(isFreight(trip)&&!freightMember(unit,trip)){releaseFreightMember(world,unit,trip);trip=null;}
    if(!trip&&unit.trip!=null&&unit.task?.type==='travel'&&['supply','exchange'].includes(unit.task.mission)){unit.trip=null;setTask(world,unit,null);}
    if (trip) {
      const target=trip.returning || trip.phase==='loading' ? camp.p : trip.target;
      if(trip.reliefSpec&&!trip.returning)orderReliefTravel(world,unit,trip,target);
      else order(world,unit,'travel',target,{ mission:trip.kind,returning:trip.returning });
      return;
    }
    const age = ageOf(world,unit), adult = age>=18, ruler = camp.leader===unit.id;
    if(ruler)unit.job=null;
    const rulerCrisis = ruler && campInCrisis(world,camp);
    if (rulerCrisis) {
      const sanctuary = camp.buildings.find(b=>(b.type==='capital'||b.type==='hall')&&retreatShelterAt(world,camp,b.p))?.p;
      if (unit.hp < unit.maxHp * .35) {
        if(sandboxMaps.has(world.map))ensureRoyalRetreat(world,unit,camp);
        else orderAtCamp(world,unit,'withdraw',camp,sanctuary);
        return;
      }
      orderAtCamp(world,unit,'govern',camp,sanctuary);
      return;
    }
    if(sandboxMaps.has(world.map)&&hasFittingCargo(unit)&&age>=10){
      // Health and food remain urgent; unit guards/trips and ruler crisis were
      // handled above. No further production while a paid fitting is held.
      if(world.laws.hunger&&unit.hungry>=1&&camp.store.food>=baseline(world,unit)&&
         orderAtCamp(world,unit,'eat',camp,camp.storeAt))return;
      if(unit.hp<unit.maxHp*.35&&!withdrawBlocked(world,unit,camp)&&!needsToForage(world,unit,camp)&&
         orderAtCamp(world,unit,'withdraw',camp,hasHome(world,unit,camp)?unit.home:null))return;
      if(unit.cargo>0&&order(world,unit,'haul',warehouseFor(camp,unit,world)))return;
      if(order(world,unit,'forgeHaul',camp.storeAt??camp.p))return;
      order(world,unit,'rest',unit.p);return;
    }
    const choices = [], lower = [];
    const add = (level,weight,run) => (level>=4?choices:lower).push({level,weight,run});
    const people = members(world,camp), calories = rationNeed(world,people);
    const famine = world.laws.hunger && camp.store.food < calories*.38;
    const home = unit.home ?? camp.p;
    const ready = key => (unit.brainCooldowns?.[key] ?? 0) <= world.tick;
    const cooldown = (key,duration,run) => {
      if (!ready(key) || !run()) return false;
      (unit.brainCooldowns ??= {})[key] = world.tick+duration;
      return true;
    };
    if (world.laws.hunger && unit.hungry>=1 && camp.store.food>=baseline(world,unit))
      add(4,12,()=>orderAtCamp(world,unit,'eat',camp,camp.storeAt));
    if (unit.hp<unit.maxHp*.35 && !withdrawBlocked(world,unit,camp) && !needsToForage(world,unit,camp) && ready('withdraw')) add(4,16,()=>cooldown('withdraw',DAY,
      ()=>(unit.militia?orderRetreat(world,unit,camp,hasHome(world,unit,camp)?home:null):
        orderAtCamp(world,unit,'withdraw',camp,hasHome(world,unit,camp)?home:null)) &&
        (moodEvent(world,unit,-15,'负伤回城休养','wound'),true)));
    if (unit.cargo>0 && age>=10 && (!ruler || emergencyLeaderForager(world,unit,camp)) && (adult || unit.cargoKind===RESOURCE.food || unit.lightCargo)) add(4,9,()=>order(world,unit,'haul',warehouseFor(camp,unit,world)));
    if (adult && ruler) add(3,11,()=>roam(world,unit,camp,'govern',camp.p,6));
    if (adult && unit.militia && !ruler) add(3,12,()=>patrol(world,unit,camp));
    const onFoundation=foundationCrew(world,camp,people,calories).includes(unit);
    if(!onFoundation && assignShelterCare(world,unit,camp,people))return;
    if (adult && !ruler && !unit.militia) {
      bindJob(world,unit,camp,people,calories);
      const caps=campJobCaps(world,camp,people,calories,unit);
      const active=camp.formed && people.length>=6 ? laborShare(world,camp,people) : 0;
      const crew=()=>work(world,unit,camp,people,calories,caps) ||
        (caps.canWood && camp.store.wood<Math.min(33,caps.woodTarget) && gatherSpot(world,unit,camp,RESOURCE.wood)) ||
        (caps.canBuild && assignBuilding(world,unit,camp,people,caps)) ||
        ((!caps.foodAbundant || caps.canFood) && assignFishing(world,unit,camp)) ||
        (caps.canFood && assignFood(world,unit,camp,'为聚落储备粮食',calories)) ||
        (!famine && assignClaimLand(world,unit,camp,people,calories));
      if (onFoundation) add(4,10,crew);
      else if (camp.formed && !famine && active>=.46 && !unit.pausedWood && !(unit.woodTraining && !unit.woodTraining.complete) && !(camp.project && caps.canBuild)) {
        add(2,active<.55?5:2,crew);
        add(2,active<.55?6:10,()=>roam(world,unit,camp,'wander',camp.p,14));
      } else add(3,famine?3:active<.35?16:12,crew);
    }
    const canForage = !unit.militia && (adult && (!ruler || emergencyLeaderForager(world,unit,camp)) || age>=10 && age<18 && unit.id%3===0 &&
      world.laws.hunger && (camp.low || camp.store.food<1));
    if(!unit.militia && age>=10 && !adult && unit.id%3===0 && camp.store.wood<3)
      add(2,4,()=>cooldown('lightHaul',DAY*2,()=>woodLesson(world,unit,people,true)));
    const reserveLow = world.laws.hunger && people.length>=40 && camp.store.food<calories*1.6;
    if (canForage && (!onFoundation && (famine || reserveLow) || !camp.formed && camp.store.food<calories*3)) {
      add(4,8,()=>adult?assignFood(world,unit,camp,'城中缺粮，先寻找食物',calories):
        gatherSpot(world,unit,camp,RESOURCE.food,isWalkable,'wild'));
    }
    if (!camp.formed && adult && !ruler && !unit.militia) {
      if (camp.project) add(3,14,()=>assignBuilding(world,unit,camp,people));
      if (camp.store.wood<5) add(3,8,()=>gatherSpot(world,unit,camp,RESOURCE.wood));
    }
    // Add only a small weight to the existing level-2 social option during
    // a mild setback; do not change the task's actual reward or cooldown.
    const optimisticSocial=unit.mood>=-20&&unit.mood<=20&&optimisticLeisure(world,unit,camp,calories);
    if (age>=10 && ready('socialize')) add(2,(unit.bestFriend?5:3)+(optimisticSocial?2:0),function socializeAction(){return cooldown('socialize',DAY*2,()=>{
      if(!famine && seekFamily(world,unit,camp,people))return true;
      if(!famine && seekAmiable(world,unit,camp,people))return true;
      return !famine && seekCompanion(world,unit,camp,people);
    });});
    if (hasHome(world,unit,camp) && ready('homeRest')) add(2,unit.mood<0?12:6,()=>cooldown('homeRest',DAY*2,()=>order(world,unit,'homeRest',home)));
    if (!famine && !unit.militia && unit.hungry < 1 && ready('treeNap')) {
      add(2,unit.mood<15?2.5:2,()=>cooldown('treeNap',DAY*4,()=>{
        const spot = findNapTree(world, unit, camp);
        if (!spot) return false;
        const napTicks = 8 + Math.floor(hash(world.seed + unit.id * 1153 + world.tick * 223) * 9);
        setTask(world,unit,{type:'treeNap',target:spot.p,path:spot.path,cursor:0,progress:0,napTicks,...(spot.quiet?{reason:"偏爱清静树荫"}:{})});
        unit.insideBuilding=null;return true;
      }));
    }
    if (age<18) {
      add(2,9,()=>roam(world,unit,camp,'play',camp.p,12));
    }
    add(1,4,()=>roam(world,unit,camp,age<10?'play':'wander',camp.p,age<10?12:10));
    if (choices.length && chooseAction(world,choices,true)) return;
    const highest = Math.max(...lower.map(item=>item.level));
    if (chooseAction(world,lower,random(world)<.8)) return;
    for(let level=highest-1;level>0;level--) if(chooseAction(world,lower.filter(item=>item.level<=level),true)) return;
    const restSpot = hasHome(world,unit,camp) ? home : spreadTarget(world, home, unit, 2);
    if (!order(world,unit,'rest',restSpot)) order(world,unit,'rest',unit.p);
  }

  const workBudgets = new WeakMap();
  function assignNext(world,unit) {
    const budget = workBudgets.get(world);
    const camp = budget?.tick === world.tick ? campAt(world,unit.camp) : null;
    if (camp && !camp.low && !unit.hungry && !unit.cargo && !(sandboxMaps.has(world.map)&&hasFittingCargo(unit)) && !unit.trip && !unit.guard && !unit.militia &&
        unit.hp >= unit.maxHp*.35 && world.map.tiles[unit.p] !== T.shallow) {
      const pop = members(world,camp).length;
      if (pop >= 40) {
        const remaining = budget.camps.get(camp.id) ?? Math.ceil(pop*.42);
        if (remaining <= 0) return;
        budget.camps.set(camp.id,remaining-1);
      }
    }
    assign(world,unit);
    if (!(unit.thoughtUntil>=world.tick)) unit.thought=describe(unit);
    const type=unit.task?.type;
    if (!lifeTasks.has(type) || unit.lifeEmote?.at>world.tick-4) return;
    const roll=hash(world.seed+unit.id*7919+world.tick*1877);
    if (unit.mood<=-45 && roll<.24) {
      emote(world,unit,'complain');
      unit.task.ponderUntil=world.tick+1;
    } else if ((type==='socialize' || type==='wander') && roll<.34) {
      const optimisticSong=unit.mood>=15&&unit.mood<55&&optimisticLeisure(world,unit,campAt(world,unit.camp));
      if(unit.mood>=55 || optimisticSong){
        emote(world,unit,'song');
        if(optimisticSong && !(unit.thoughtUntil>=world.tick)){
          unit.thought='哼起了小曲';unit.thoughtUntil=world.tick+3;
        }
      }
    }
  }

  function escapeFire(world,unit) {
    if (!world.map.fire?.[unit.p]) return false;
    const map=world.map;
    if(unit.insideBuilding!=null)interrupt(world,unit);
    const reachable=routes(map,unit.p,8,null,fortificationHas(map)?factionWalk(world,unit,wallLand):isWalkable);
    const exit=reachable.queue.subarray(1,reachable.size).find(p=>safeWalk(map,p) && !isWater(map.tiles[p]));
    if (exit===undefined) return false;
    interrupt(world,unit);
    unit.p=pathFrom(reachable,unit.p,exit)[0];
    unit.thought='快离开火场';
    unit.thoughtUntil=world.tick+DAY;
    emote(world,unit,'fear');
    return true;
  }

  const WELL_FIRE_RADIUS=6,WELL_FIRE_REACH=2;
  const wellCoversFire=(building,fire)=>building.type==='well'&&distance(building.p,fire)<=WELL_FIRE_RADIUS;
  const fireReach=(camp,fire)=>camp?.buildings.some(b=>wellCoversFire(b,fire))?WELL_FIRE_REACH:1;

  // Read-only inspector: reuse the real fire dispatch eligibility and
  // actual resident tasks, not a water inventory or imaginary firefighter.
  function wellFireStatus(world,camp,building){
    if(!camp?.buildings.includes(building)||building.type!=='well'||building.ruin)return null;
    const {map}=world,{area}=fireCoverage(camp);
    const fires=sandbox.activeFires(map).filter(p=>isWalkable(map,p)&&wellCoversFire(building,p)&&
      (world.zoneCamps[sandbox.zoneAt(p)]===camp.id||distance(p,camp.p)<=6||area.has(p)))
      .sort((a,b)=>distance(building.p,a)-distance(building.p,b)||a-b);
    const active=new Set(fires);
    const responders=members(world,camp).filter(u=>u.alive&&ageOf(world,u)>=18&&u.task?.type==='extinguish'&&
      active.has(u.task.fire)&&!u.embarked&&!u.trip&&!u.expeditionBoat&&!u.guard&&!u.quarrel&&!u.attackTarget&&
      !u.inCombat&&!u.marching&&!map.fire[u.p]);
    return {radius:WELL_FIRE_RADIUS,normalReach:1,reach:WELL_FIRE_REACH,fires,responders};
  }

  // A second real splash is presentation-only, keyed by the actual resident.
  // No visual event is reconstructed from an ability cooldown after loading.
  const rescueSplashByUnit=new WeakMap(),fireActionsByWorld=new WeakMap();
  // Actual event coordinates are transient presentation data, not v13 state.
  // Only record a successful fire suppression, never an assigned task.
  function recordFireAction(world,unit,target,before,secondary=false){
    if(!(before>0))return;
    let list=fireActionsByWorld.get(world);
    if(!list)fireActionsByWorld.set(world,list=[]);
    list.push(Object.freeze({unitId:unit.id,from:unit.p,target,at:world.tick,before,secondary}));
    if(list.length>64)list.splice(0,list.length-64);
  }
  const recentFireActions=world=>fireActionsByWorld.get(world)??[];
  function rescueSpec(world,unit,camp){
    if(!unit.legend||!unit.alive)return null;
    const spec=root.ShanheWorldAbilities?.resolve(unit.card).find(entry=>entry.implementation==='well-rescue');
    if(!spec||!camp?.formed||unit.camp!==camp.id||ageOf(world,unit)<18||unit.hp<unit.maxHp*.5||
      unit.inCombat||unit.marching||unit.guard||unit.trip||unit.embarked||unit.expeditionBoat||unit.quarrel||
      unit.attackTarget||unit.hungry>=2||!dryLand(world.map,unit.p)||world.map.fire?.[unit.p])return null;
    return spec;
  }
  function rescueSpecialty(world,unit){
    const camp=campAt(world,unit.camp),spec=rescueSpec(world,unit,camp),task=unit.task;
    return {eligible:Boolean(spec),onDuty:task?.type==='extinguish',
      well:Boolean(camp?.buildings.some(b=>b.type==='well'&&!b.ruin)),
      event:rescueSplashByUnit.get(unit)?.at===world.tick};
  }
  function supplementalRescue(world,unit,camp,primary){
    const spec=rescueSpec(world,unit,camp),map=world.map;
    const served=p=>world.zoneCamps[sandbox.zoneAt(p)]===camp.id &&
      dryLand(map,p)&&camp.buildings.some(b=>b.type==='well'&&!b.ruin&&
        dryLand(map,b.p)&&!map.fire[b.p]&&distance(b.p,p)<=6);
    if(!spec || (unit.brainCooldowns?.[spec.id]??0)>world.tick || !served(primary))return;
    const {core,near}=fireCoverage(camp),x=xOf(unit.p),y=yOf(unit.p),candidates=[];
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
      if(x+dx<0||y+dy<0||x+dx>=WIDTH||y+dy>=HEIGHT)continue;
      const p=(y+dy)*WIDTH+x+dx;
      if(p===primary||!map.fire[p]||distance(unit.p,p)>2||!served(p)||!rockFreeThrow(map,unit.p,p))continue;
      candidates.push(p);
    }
    candidates.sort((a,b)=>Number(core.has(b))-Number(core.has(a))||Number(near.has(b))-Number(near.has(a))||
      distance(unit.p,a)-distance(unit.p,b)||a-b);
    const second=candidates[0];if(second===undefined)return;
    const before=map.fire[second];
    map.fire[second]=0;map.fireRevision=(map.fireRevision??0)+1;sandbox.dirty(world,second);
    recordFireAction(world,unit,second,before,true);
    (unit.brainCooldowns??={})[spec.id]=world.tick+12;
    rescueSplashByUnit.set(unit,Object.freeze({at:world.tick,target:second}));
    log(world,'救火',unit.card.name+'依托水井连扑第二处火焰。',second,unit.id);
  }
  function rescueSplash(world,unit){
    const event=rescueSplashByUnit.get(unit);
    return event&&world.tick-event.at>=0&&world.tick-event.at<2?event:null;
  }

  const fireCoverageByCamp=new WeakMap();
  function fireCoverage(camp) {
    const {buildings}=camp;
    let coverage=fireCoverageByCamp.get(camp);
    if (!coverage || coverage.buildings!==buildings || coverage.count!==buildings.length) {
      const near=new Set(),core=new Set();
      for (const b of buildings) {
        const important=b.type==='hall' || b.type==='capital' || b.type==='windmill' || b.type==='forge';
        near.add(b.p);
        if (important) core.add(b.p);
        for (const p of neighbors(b.p)) if (p>=0) {
          near.add(p);
          if (important) core.add(p);
        }
      }
      const area=new Set(near);
      for (const p of near) for (const q of neighbors(p)) if (q>=0) area.add(q);
      coverage={buildings,count:buildings.length,near,area,core};
      fireCoverageByCamp.set(camp,coverage);
    }
    return coverage;
  }

  function dispatchFire(world,blocked) {
    const { map } = world;
    if (!map.fire) return;
    const fire = sandbox.activeFires(map).filter(p=>isWalkable(map,p));
    if (!fire.length) return;
    const responders = new Set();
    const B = sandbox;
    for (const camp of world.camps) {
      const {near:endangered,area,core}=fireCoverage(camp);
      const fires = fire.filter(p=>world.zoneCamps[B.zoneAt(p)]===camp.id || distance(p,camp.p)<=6 ||
        area.has(p));
      if (!fires.length) continue;
      fires.sort((a,b)=>Number(endangered.has(b))-Number(endangered.has(a)) || distance(a,camp.p)-distance(b,camp.p));
      const eligible=members(world,camp).filter(unit=>ageOf(world,unit)>=18 && !blocked.has(unit.id) &&
        !unit.inCombat && !unit.marching && !unit.trip && !unit.guard && !unit.embarked && !unit.expeditionBoat && !unit.quarrel &&
        !unit.attackTarget && !map.fire[unit.p] && !responders.has(unit.id) && !emergencyLeaderForager(world,unit,camp));
      fires.sort((a,b)=>Number(core.has(b))-Number(core.has(a)));
      let slots=fires.length>=4 || fires.some(p=>core.has(p))?5:3;
      for(const unit of eligible) if(unit.task?.type==='extinguish' && map.fire[unit.task.fire]){
        responders.add(unit.id);slots--;
      }
      for(const p of fires){
        if(slots<=0)break;
        if(eligible.some(unit=>responders.has(unit.id) && unit.task?.fire===p)) continue;
        const score=unit=>distance(unit.p,p)+(camp.low && (unit.job==='farmer' || unit.cargoKind===RESOURCE.food)?5:0);
        const near=eligible.filter(unit=>!responders.has(unit.id) && distance(unit.p,p)<=16)
          .sort((a,b)=>score(a)-score(b) || a.id-b.id);
        for(const unit of near){
          const route=routes(map,unit.p,20,null,safeWalk);
          const reach=fireReach(camp,p);
          const at=reach===1?neighbors(p).filter(q=>route.steps[q]>=0).sort((a,b)=>route.steps[a]-route.steps[b])[0]:
            route.queue.subarray(0,route.size).find(q=>q!==p && distance(q,p)<=reach && rockFreeThrow(map,q,p));
          if(at===undefined) continue;
          interrupt(world,unit);
          setTask(world,unit,{type:'extinguish',target:at,fire:p,path:pathFrom(route,unit.p,at),cursor:0,progress:0});
          responders.add(unit.id);slots--;break;
        }
      }
    }
  }

  function flee(world,unit,threat,seenAt=world.tick) {
    const camp=campAt(world,unit.camp);
    if (!camp || unit.embarked || unit.trip || unit.guard || unit.quarrel) return false;
    const running=unit.task?.type==='flee'?unit.task:null;
    if(running){
      running.fleeFrom=threat;
      running.fleeSeenAt=seenAt;
      if(running.path.length-running.cursor>2)return true;
    }
    if(unit.insideBuilding!=null)interrupt(world,unit);
    const search=routes(world.map,unit.p,10,null,safeWalk);
    let at=unit.p, score=0;
    const threatGap=distance(unit.p,threat), campGap=distance(unit.p,camp.p);
    for(const p of search.queue.subarray(1,search.size)){
      const away=distance(p,threat)-threatGap;
      const shelter=campGap-distance(p,camp.p);
      const value=away*2+shelter*.65;
      if(away>0 && value>score){at=p;score=value;}
    }
    if(at===unit.p) return Boolean(running && running.cursor<running.path.length);
    const path=pathFrom(search,unit.p,at);
    if(running){
      setTask(world,unit,{...running,target:at,path,cursor:0});
      return true;
    }
    interrupt(world,unit);
    setTask(world,unit,{type:'flee',target:at,path,cursor:0,progress:0,fleeFrom:threat,fleeSeenAt:world.tick});
    if (!unit.brainCooldowns?.fear || unit.brainCooldowns.fear<=world.tick) {
      (unit.brainCooldowns ??= {}).fear=world.tick+DAY;
      emote(world,unit,'fear');
    }
    unit.thought='躲避来袭者';unit.thoughtUntil=world.tick+DAY;
    return true;
  }

  // Check live positions only at the final rampart step. Workers can take
  // a real adjacent step off the masonry; other people are never moved or
  // trapped by construction. Preserve the delivered recipe while waiting.
  function wallClosingCrew(world,camp,project){
    const occupants=aliveUnits(world).filter(u=>u.p===project.p&&!u.embarked&&u.insideBuilding==null);
    const crew=u=>u.camp===camp.id&&!u.inCombat&&!u.attackTarget&&
      u.task?.target===project.p&&u.task.cursor>=u.task.path.length&&
      (u.task.type==='assistBuild'||u.task.type==='build'&&project.worker===u.id);
    if(occupants.some(u=>!crew(u)))return null;
    const exits=neighbors(project.p).filter(p=>dryLand(world.map,p)&&safeWalk(world.map,p)&&!militaryWallBlocks(world,p,camp.tribe));
    if(occupants.length&&!exits.length)return null;
    const used=new Set(),layout=standingTiles(world),near=aliveUnits(world);
    return occupants.map(u=>{
      // Prefer the inner side, an open unoccupied tile, then a stable index.
      const score=q=>Number(used.has(q))*40+Number(layout.has(q))*15+
        near.filter(other=>other.p===q&&!other.embarked&&other.insideBuilding==null).length*8+
        (camp.fortification?.established&&!insideFortification(camp,q)?4:0)+distance(q,camp.p)*.1;
      const q=exits.slice().sort((a,b)=>score(a)-score(b)||a-b)[0];
      used.add(q);return {unit:u,p:q};
    });
  }
  function stepClearWallCrew(world,crew,site){
    const occupancy=occupancyByWorld.get(world);
    for(const {unit,p} of crew){
      unit.previous=unit.priorTile=site;unit.p=p;
      residentTrails.delete(unit);
      if(occupancy?.tick===world.tick){
        const n=occupancy.counts.get(site)??0;
        if(n>1)occupancy.counts.set(site,n-1);else occupancy.counts.delete(site);
        occupancy.counts.set(p,(occupancy.counts.get(p)??0)+1);
      }
    }
  }
  function buildDone(world, camp, project, unit) {
    if(project.shipKind!=null){
      if(kingdoms.launchShip(world,camp,project,unit)){
        unit.lifeEmote={kind:'spark',at:world.tick};
        (world.sceneSounds??=new Set()).add('buildDone');
      }
      camp.project=null;
      return;
    }
    const hp = structures[project.type].hp;
    const built = {p:project.p,type:project.type,tier:project.tier ?? 1,ruin:false,...(hp?{hp}:{}),
      ...(isReliefGranary(project)?{design:reliefGranaryDesign,designPatron:project.designPatron,reliefWheat:0}:{})};
    clearForestTile(world, project.p);
    if (project.type==='dock') built.sea=project.sea;
    if(fortificationType(project.type))built.wallAxis=project.wallAxis;
    if (project.type==='field') {
      const mill=camp.buildings.find(b=>isFarmCenter(b) && distance(b.p,project.p)<=3);
      built.crop=mill?0:2;
      if (mill) built.mill=mill.p;
    }
    if (isFarmCenter(project)) world.map.fieldRevision=(world.map.fieldRevision ?? 0)+1;
    if (project.repair) {
      const index=world.ruins.findIndex(ruin=>ruin.p===project.p);
      if (index>=0) world.ruins.splice(index,1);
      world.map.fieldRevision=(world.map.fieldRevision ?? 0)+1;
      world.milestones.ruinsRebuilt=(world.milestones.ruinsRebuilt ?? 0)+1;
      log(world,'重建',camp.name+'在原址修复了'+structures[project.type].name+'。',project.p,unit.id);
    }
    const previous=project.upgradeFrom && camp.buildings.find(b=>b.p===project.p && b.type===project.upgradeFrom);
    if (previous) Object.assign(previous,built);
    else camp.buildings.push(built);
    if(fortificationType(built.type)){
      refreshFortifications(world);
      if(built.type==='rampart')living.displaceWallAnimals(world,built.p);
      if(built.type==='rampart'&&world.map.road[built.p]){world.map.road[built.p]=0;world.map.roadRevision=(world.map.roadRevision??0)+1;sandbox.dirty(world,built.p);}
    }
    if (built.type==='granary') camp.storeAt=built.p;
    if (built.type==='dock') {
      if(!project.repair)world.map.fieldRevision=(world.map.fieldRevision??0)+1;
      living.repairRoads(world,[built.p]);
    }
    else if (built.type==='hall' && built.tier>=2) living.connectTown(world,camp);
    else living.connect(world,camp,built);
    unit.lifeEmote={kind:'spark',at:world.tick};
    camp.project = null;
    (world.sceneSounds ??= new Set()).add('buildDone');
    if (project.type === 'house') world.milestones.house = true;
    if (project.type === 'field') world.milestones.field = true;
    assignHomes(world, camp, members(world, camp));
    if(built.type==='dock'&&!project.repair)log(world,'码头',camp.name+'在海岸建成了码头。',built.p,unit.id);
    else if (previous || camp.buildings.filter(building => building.type === project.type).length <= 2)
      log(world,'建造',`${camp.name}${previous?'原址升级':'建成'}${isReliefGranary(built)?'义仓':structures[project.type].name}${buildingTiers[project.type]?' '+built.tier+' 级':''}。`,project.p,unit.id);
  }

  function buildEffort(world, unit) {
    return productivity(world, unit) * (has(unit,'百工巧作') ? 1.65 : has(unit,'巧作') ? 1.3 : 1) *
      (unit.lineage?.trait === 'craft' ? 1.15 : 1) * (unit.blessedUntil > world.tick ? 1.2 : 1);
  }

  function moveSpeed(world,unit,p) {
    const {tiles,road}=world.map,tile=tiles[p];
    const age=ageOf(world,unit);
    let speed=.72+unit.attrs[2]*.066;
    if (age<10) speed*=.86;
    if (age>=55) speed*=.88;
    if (unit.hp<unit.maxHp*.4) speed*=.84;
    if (unit.cargo>0 || unit.carryMaterials || unit.task?.carryMaterials || unit.task?.type==='forgeHaul') speed*=.90;
    speed=Math.max(.65,speed);
    if (!isWater(tile)) speed*=road[p]===2?1.35:road[p]===1?1.18:1;
    if (tile===T.forest) speed*=.86;
    if (swimmingTile(tile)) speed*=.42;
    // A recently sighted threat produces a short burst of actual running.
    // Walking home after losing sight of it, and all aquatic movement, stay unchanged.
    if(unit.task?.type==='flee' && unit.task.fleeSeenAt>=world.tick-2 &&
       !isWater(tile) && tile!==T.ford)
      speed*=unit.hp<unit.maxHp*.4?1.10:1.24;
    return speed;
  }

  const ferryWalk = (map,p) => p>=0 && p<map.tiles.length && map.tiles[p]!==T.rock && !map.fire?.[p];

  function replanTask(world,unit,task,target=task.target) {
    const path=task.type==='withdraw'&&royalCrisis(world,unit)?
      pathFrom(routes(world.map,unit.p,Infinity,target,factionWalk(world,unit,royalRetreatBase(world,unit))),unit.p,target):
      task.type==='withdraw'&&unit.militia&&safeWalk(world.map,unit.p)?
      pathFrom(routes(world.map,unit.p,Infinity,target,factionWalk(world,unit,safeWalk)),unit.p,target):
      task.type==='gather'&&task.reason===borderYieldReason?
      pathFrom(routes(world.map,unit.p,22,target,borderYieldWalk),unit.p,target):
      task.type==='treeNap'?pathFrom(routes(world.map,unit.p,6,target,familyWalk),unit.p,target):
      task.type==='aidWounded'?pathFrom(routes(world.map,unit.p,8,target,familyWalk),unit.p,target):
      task.reliefRoute?pathFrom(routes(world.map,unit.p,68,target,safeWalk),unit.p,target):
      groundVisit(task)?pathFrom(routes(world.map,unit.p,12,target,familyWalk),unit.p,target):task.ferry ? pathFrom(ferryRoute(world.map,unit.p,target),unit.p,target) :
      routeResident(world,unit,target,deliveryTask(task.type));
    if (!path) return false;
    const claims = claimedGatherTargets.get(world);
    if (task.type === 'gather' && target !== task.target && claims?.tick === world.tick) {
      addGatherClaim(claims.counts,task,-1);
      addGatherClaim(claims.counts,{type:'gather',target},1);
    }
    Object.assign(task,{target,path,cursor:0});
    return true;
  }

  // Keep every waypoint of a simulation step available to the renderer, including thirds.
  const residentTrails=new WeakMap();
  const trailBatchIds=new WeakMap();
  const beginFrameBatch=world=>{
    const next=(trailBatchIds.get(world) ?? 0)+1;
    trailBatchIds.set(world,next);
    return next;
  };
  const residentTrail=(world,unit)=>{
    const trail=residentTrails.get(unit);
    if(!trail || trail.tiles.at(-1)!==unit.p)return null;
    const batchId=trailBatchIds.get(world) ?? 0;
    if(batchId>0 && trail.batchId===batchId)return trail;
    return trail.tick===world.tick ? trail : null;
  };
  const walkCost=(from,to)=>xOf(from)!==xOf(to) && yOf(from)!==yOf(to)?diagonalStep:1;

  function walkResident(world,unit,task,warehouse) {
    const map=world.map,canWalk=factionWalk(world,unit,task.type==='withdraw'&&royalCrisis(world,unit)?royalRetreatBase(world,unit):
      task.type==='withdraw'&&unit.militia&&safeWalk(map,unit.p)?safeWalk:
      task.type==='gather'&&task.reason===borderYieldReason?borderYieldWalk:
      (groundVisit(task)||task.type==='treeNap'||task.type==='aidWounded')?familyWalk:task.reliefRoute?safeWalk:task.ferry?ferryWalk:canSwimWalk);
    let trail=residentTrails.get(unit);
    if(!trail)residentTrails.set(unit,trail={tiles:[],batchId:0,lastTick:-1,lastTaskRef:null,lastEndNext:null,lastEndDist:0});
    const batchId=trailBatchIds.get(world) ?? 0;
    const firstNext=task.path[task.cursor];
    const continuous=trail.lastTick===world.tick-1 && trail.lastTaskRef===task &&
      firstNext!=null && trail.lastEndNext===firstNext;
    const stepStart=continuous ? Math.min(trail.lastEndDist ?? 0,walkCost(unit.p,firstNext)) : 0;
    const appending=batchId>0 && trail.batchId===batchId && trail.tiles.length>0 &&
      trail.tiles[trail.tiles.length-1]===unit.p;
    if(!appending){
      trail.batchId=batchId;
      trail.tiles.length=1;
      trail.tiles[0]=unit.p;
      trail.start=stepStart;
    }else if(trail.tiles.length===1 && !continuous){
      trail.start=stepStart;
    }
    trail.tick=world.tick;
    trail.next=null;
    trail.end=0;
    trail.lastTick=world.tick;
    trail.lastTaskRef=task;
    trail.lastEndNext=null;
    trail.lastEndDist=0;
    unit.moveBudget=(unit.moveBudget ?? 0)+moveSpeed(world,unit,unit.p);
    for (let step=0;step<3 && task.cursor<task.path.length;step++) {
      let next=task.path[task.cursor];
      if (!residentEdge(map,unit.p,next,canWalk)) {
        if (!replanTask(world,unit,task)) { interrupt(world,unit);break; }
        if(step===0 && (!appending || trail.tiles.length===1))trail.start=0;
        next=task.path[task.cursor];
        if (next===undefined) break;
        if(!residentEdge(map,unit.p,next,canWalk)){interrupt(world,unit);break;}
      }
      const cost=walkCost(unit.p,next);
      if (unit.moveBudget<cost) break;
      unit.moveBudget-=cost;
      if (step===1) unit.moveVia=unit.p;
      const entersWater=!swimmingTile(map.tiles[unit.p]) && swimmingTile(map.tiles[next]);
      unit.p=next;task.cursor++;
      trail.tiles.push(next);
      if (warehouse!=null && canDeliver(map,next,warehouse) || entersWater) return;
    }
    const next=task.path[task.cursor];
    if(unit.task===task && next!=null && residentEdge(map,unit.p,next,canWalk)){
      trail.next=next;
      trail.end=Math.min(unit.moveBudget,walkCost(unit.p,next)*.98);
      trail.lastEndNext=next;
      trail.lastEndDist=trail.end;
    }
  }

  // Appearance metadata is transient. The persisted v13 delivery record
  // remains exactly the same; restored legacy throws cannot invent a food type.
  const deliveryFood=new WeakMap(),deliveryEvents=new WeakMap();
  const deliveryFoodKind=item=>deliveryFood.get(item)??null;
  const recentDeliveryItems=world=>deliveryEvents.get(world)??[];
  function tossDelivery(world,unit,to,kind) {
    if(unit.p===to)return;
    const item={from:unit.p,to,kind,at:world.tick};
    if(kind===RESOURCE.food&&unit.cargo>0&&unit.cargoKind===RESOURCE.food){
      const food=unit.foodKind??'berries';
      if(foodKinds.includes(food))deliveryFood.set(item,food);
    }
    world.thrownItems.push(item);
    // Visual-only bounded history, independent of the saved throwLife.
    let recent=deliveryEvents.get(world);
    if(!recent)deliveryEvents.set(world,recent=[]);
    recent.push(item);
    if(recent.length>96)recent.splice(0,recent.length-96);
  }

  const canReassign = unit => unit.alive && unit.insideBuilding==null && !unit.inCombat && !unit.marching &&
    !unit.quarrel && !unit.attackTarget && !unit.embarked && !unit.expeditionBoat;

  function taskTick(world, unit, dailyReassign=null) {
    if (unit.militia && !unit.guard && world.map.tiles[unit.p]===T.shallow && !unit.task?.swimAshore) {
      const land=routes(world.map,unit.p,12,null,canSwimWalk);
      const shore=land.queue.subarray(1,land.size).find(at=>dryLand(world.map,at));
      if (shore!==undefined) order(world,unit,'patrol',shore,{swimAshore:true});
    }
    if (unit.task?.type==='hunt' && validWork(world,unit,campAt(world,unit.camp),unit.task)) return;
    runTask(world,unit);
    // Reassignment ends the tick, so a newly assigned task can never settle recursively.
    if (!unit.task && canReassign(unit)) {
      if (dailyReassign) dailyReassign.push(unit);
      else assignNext(world,unit);
    }
  }

  function runTask(world, unit) {
    const town=campAt(world,unit.camp);
    if(unit.trip!=null&&unit.task?.type==='travel'&&['supply','exchange'].includes(unit.task.mission)&&
       !world.expeditions.some(t=>t.id===unit.trip)){unit.trip=null;setTask(world,unit,null);}
    if (world.map.fire?.[unit.p] && escapeFire(world,unit)) return;
    if(unit.guard && ageOf(world,unit)<18) returnGuard(world,unit);
    const current=unit.task;
    if(unit.insideBuilding!=null && !validInside(world,unit,town,current))interrupt(world,unit);
    if (unit.task && current && (workTasks.has(current.type) && !validWork(world,unit,town,current) ||
        current.type==='extinguish' && !world.map.fire?.[current.fire] ||
        current.type==='withdraw' && (withdrawBlocked(world,unit,town) || needsToForage(world,unit,town) || (current.progress ?? 0)>=recoveryPlan(world,unit,current,town).cap) ||
        !unit.trip && !unit.guard && (lifeTasks.has(current.type) || current.type==='gather' && current.kind!==RESOURCE.iron) &&
          (unit.hp<unit.maxHp*.35 && !withdrawBlocked(world,unit,town) && !needsToForage(world,unit,town) && !(unit.brainCooldowns?.withdraw>world.tick) ||
           world.laws.hunger && unit.hungry>=1 && town?.store.food>=baseline(world,unit)))) interrupt(world,unit);
    if (!unit.task) assignNext(world,unit);
    let task = unit.task;
    if(task?.type==='withdraw'&&royalCrisis(world,unit,town)&&!royalRetreatTaskValid(world,unit,town)){
      if(!ensureRoyalRetreat(world,unit,town))return;
      task=unit.task;
    }
    if (!task || task.type==='hunt') return;
    if(sandboxMaps.has(world.map)&&(task.type==='craft'||task.type==='forge')){
      if(hasFittingCargo(unit)){interrupt(world,unit);return;}
      if(!industrySiteAvailable(world,town,task.target,task.type)){
        noteWork(world,unit,(task.type==='craft'?'原石器工坊':'原锻炉')+'已失效，停止生产，另寻工作。',task.target);
        interrupt(world,unit);return;
      }
      // Inputs may have been spent by another resident or removed while
      // this order was in progress. Stop the unproductive order, rather
      // than spending several more work ticks on a nonexistent recipe.
      if(!industryInputAvailable(town,task.type)){
        noteWork(world,unit,(task.type==='craft'?'石器工坊缺少木材或石料':'锻炉缺少木材或铁矿')+'，停止生产，另寻工作。',task.target);
        interrupt(world,unit);return;
      }
      // A displaced worker with a completed/stale path must actually return
      // to the facility. Never finish a recipe at the current wrong tile.
      if(task.cursor>=task.path.length&&unit.p!==task.target){
        if(!replanTask(world,unit,task))interrupt(world,unit);
        return;
      }
    }
    if(task.type==='aidWounded' && !careTaskValid(world,unit,town,task)){
      interrupt(world,unit);return;
    }
    if(task.type==='treeNap' && !napTaskValid(world,unit,town,task)){
      interrupt(world,unit);return;
    }
    if(groundVisit(task) && !socialVisitValid(world,unit,town,task)){
      interrupt(world,unit);return;
    }
    if (task.ponderUntil>=world.tick) return;
    if (task.type === 'helpWood') {
      const mentor = personAt(world,task.mentor);
      if (!mentor?.alive || mentor.camp !== unit.camp || mentor.task?.helper !== unit.id || mentor.task.target !== task.target) {
        noteWork(world,unit,'同行采木已中止，重新领活。',unit.p);
        setTask(world,unit,null);
        return;
      }
    }
    if (task.type==='gather') {
      const at=task.target,map=world.map,camp=town;
      if(task.reason===borderYieldReason&&!borderYieldTarget(world,camp,task.kind,at)){
        interrupt(world,unit);return;
      }
      const wood=task.kind===RESOURCE.wood,iron=task.kind===RESOURCE.iron;
      const field=task.field && camp?.buildings.find(b=>b.p===at && b.type==='field' && !b.ruin);
      const denied=wood && fordWoodDenied(world,camp,at);
      const unavailable=!dryLand(map,at) || Boolean(map.fire?.[at]) ||
        (task.field ? !field || !(field.crop>=.65) :
          map.resource[at]!==task.kind || !(map.stock[at]>=.65) ||
          wood && (map.treeStage?.[at] ?? 0)!==0);
      // Another worker/harvest, painting or a fire can remove a worksite
      // while somebody is still walking there. Validate the actual destination
      // before spending a movement tick, not only on arrival.
      if (denied || unavailable) {
        const reason=denied?'渡口林地已有管辖':
          !dryLand(map,at)||map.fire?.[at]?'原工作地点已不可采':
          task.field?'原处农田已收完或失效':
          wood?'原处木材已经采完':
          task.kind===RESOURCE.food?'原处浆果已采完':'原处矿藏已采完或失效';
        const changed=camp && (iron ? startMining(world,unit,camp) :
          gatherSpot(world,unit,camp,task.kind,isWalkable,task.field?'field':'wild'));
        if(changed){
          unit.task.reason=reason+'，已改去另一处';
          noteWork(world,unit,unit.task.reason+'。',at);
        }else if(iron && camp && order(world,unit,'returnTool',camp.p)){
          unit.task.reason=reason+'，回营归还石器';
          noteWork(world,unit,unit.task.reason+'。',at);
        }else{
          noteWork(world,unit,reason+'，附近暂无同类工作地点。',at);
          setTask(world,unit,null);
        }
        return;
      }
    }
    const warehouse=deliveryTask(task.type) && town?warehouseFor(town,unit,world):null;
    if (deliveryTask(task.type) && (warehouse==null ||
        task.target!==warehouse && !replanTask(world,unit,task,warehouse))) {
      interrupt(world,unit);
      return;
    }
    let delivering=warehouse!=null && canDeliver(world.map,unit.p,warehouse);
    if(task.type==='flee' && task.path.length-task.cursor<=2 && task.fleeSeenAt>=world.tick-2 &&
        distance(unit.p,task.fleeFrom)<=8){
      flee(world,unit,task.fleeFrom,task.fleeSeenAt);
      task=unit.task;
    }
    if (!delivering && task.cursor < task.path.length) {
      walkResident(world,unit,task,warehouse);
      if (!unit.task) return;
      if(task.cursor===task.path.length && homeTasks.has(task.type) && insideTaskAt(world,unit,town,task,unit.p))
        beginHomeStay(world,unit,task);
      else if(task.cursor===task.path.length && task.type==='craft' && unit.p===task.target && hasWorkshopAt(world,town,task.target))
        unit.insideBuilding=task.target;
      delivering=warehouse!=null && canDeliver(world.map,unit.p,warehouse);
      if (!delivering) return;
    }
    if (warehouse!=null && !delivering) {
      if (!replanTask(world,unit,task,warehouse)) interrupt(world,unit);
      return;
    }
    unit.moveBudget=0;
    const camp = town;
    if(homeTasks.has(task.type) && insideTaskAt(world,unit,camp,task,unit.p)){
      if(stayHome(world,unit,task,camp))return;
      exitBuilding(world,unit);
      setTask(world,unit,null);
      return;
    }
    switch (task.type) {
      case 'patrol':
      case 'wander': {
        if (task.pauseTicks<4 || task.pauseTicks==null)
          task.pauseTicks=4+Math.floor(hash(world.seed+unit.id*977+task.target*131)*7);
        if (++task.progress<task.pauseTicks) return;
        break;
      }
      case 'extinguish':
        if (world.map.fire?.[task.fire] && distance(unit.p,task.fire)<=fireReach(camp,task.fire) && rockFreeThrow(world.map,unit.p,task.fire)) {
          const before=world.map.fire[task.fire];
          world.map.fire[task.fire]=0;
          world.map.fireRevision=(world.map.fireRevision ?? 0)+1;
          sandbox.dirty(world,task.fire);
          recordFireAction(world,unit,task.fire,before);
          unit.lifeEmote={kind:'fire',at:world.tick,target:task.fire};
          log(world,'救火',unit.card.name+'扑灭了城中的火焰。',task.fire,unit.id);
          supplementalRescue(world,unit,camp,task.fire);
        }
        break;
      case 'eat':
        if (unit.hungry>0 && camp?.store.food>=baseline(world,unit)) {
          const frugal=eatFood(camp,baseline(world,unit),unit);
          unit.hungry=0;
          unit.hp=Math.min(unit.maxHp,unit.hp+3);
          moodEvent(world,unit,8,showFrugalMeal(world,unit,camp,frugal)?frugalMealThought:'吃饱了','happy');
        }
        break;
      case 'homeRest':
        if (++task.progress<7) return;
        unit.hp=Math.min(unit.maxHp,unit.hp+1);
        break;
      case 'socialize': {
        const partner=personAt(world,task.partner);
        if (!partner?.alive || partner.camp!==unit.camp || partner.inCombat || partner.trip || distance(unit.p,partner.p)>3) break;
        if(task.reason===familyReason){
          // Close in screen coordinates is not enough: no conversation
          // through an intervening ridge, fire or water.
          if(!familyVisitValid(world,unit,camp,task,partner)||
             routes(world.map,unit.p,3,partner.p,familyWalk).steps[partner.p]<0)break;
          if(++task.progress<3)return;
          moodEvent(world,unit,6,'和家人聊了几句','chat');
          moodEvent(world,partner,6,'和家人聊了几句','chat');
          break;
        }
        if(!socialVisitValid(world,unit,camp,task)||
           routes(world.map,unit.p,3,partner.p,familyWalk).steps[partner.p]<0)break;
        if (++task.progress<3) return;
        moodEvent(world,unit,6,task.reason===amiableReason?'主动和同伴聊了几句':'和同伴聊了几句','chat');
        moodEvent(world,partner,6,'和同伴聊了几句','chat');
        if (!unit.bestFriend && !partner.bestFriend && Math.abs(unit.mood-partner.mood)<=25 && random(world)<.25) {
          unit.bestFriend=partner.id;partner.bestFriend=unit.id;
          moodEvent(world,unit,20,'交到了一位挚友','happy');
          moodEvent(world,partner,20,'交到了一位挚友','happy');
        }
        break;
      }
      case 'flee':
        break;
      case 'join': {
        const destination = campAt(world, task.site);
        if (destination) join(world, unit, destination);
        break;
      }
      case 'pioneer': {
        const search = routes(world.map, unit.p, 13);
        const local = world.camps.filter(camp => search.steps[camp.p] >= 0 && members(world,camp).length)
          .sort((a,b) => search.steps[a.p] - search.steps[b.p])[0];
        if (local && local.p !== unit.p) { order(world, unit, 'join', local.p, { site: local.id }); return; }
        if(local || world.laws.expansion && dryLand(world.map,unit.p) && !treeAltarContains(world,unit.p))
          join(world, unit, local ?? makeCamp(world, unit.p, null, unit.card));
        break;
      }
      case 'gather': {
        if (!dryLand(world.map,unit.p) || (!task.field && world.map.resource[unit.p]!==task.kind)) break;
        const crop = task.field ? camp?.buildings.find(building => building.p === unit.p) : null;
        if (task.field && crop?.type!=='field') break;
        const supply = crop ? crop.crop : world.map.stock[unit.p];
        if (supply < 0.65) {
          if (task.kind === RESOURCE.iron) { order(world,unit,'returnTool',camp.p); return; }
          break;
        }
        const factor = productivity(world, unit) * (has(unit,'耐劳') ? 1.12 : 1) * (temper(unit,'勤勉') ? 1.07 : 1) *
          (unit.lineage?.trait === 'craft' ? 1.15 : 1) * (unit.blessedUntil > world.tick ? 1.2 : 1);
        const wood = task.kind===RESOURCE.wood;
        const work = crop ? 4.5 : wood ? WOOD_WORK : task.kind===RESOURCE.stone ? 10 : task.kind===RESOURCE.iron ? 12 : 5;
        task.progress += factor * (wood ? 1.8 : 1);
        if (task.progress < work) return;
        const largeMill = crop?.mill != null && members(world,camp).length >= 40;
        const purchased = Math.min(supply, (crop ? crop.mill!=null?(largeMill?9.4:8.5):11 : task.kind===RESOURCE.stone ? 2.8 : task.kind===RESOURCE.iron ? 2.5 : 5.2) + unit.attrs[4] * 0.18);
        let boost = 1;
        if (task.kind === RESOURCE.food) boost += (has(unit,'识果') ? .2 : 0) + (has(unit,'熟悉物产') ? .5 : 0) + (crop && has(unit,'治水营田') ? .75 : 0);
        const taken = task.kind === RESOURCE.stone && (buildingCount(camp,'quarry') || buildingCount(camp,'mine')) ? Math.min(supply,purchased * 1.35) : purchased;
        if (crop) { crop.crop -= purchased; camp.harvests++; world.milestones.cropHarvests++; unit.lifeEmote={kind:'harvest',at:world.tick}; }
        else {
          world.map.stock[unit.p] = wood ? 0 : supply - taken;
          if (wood && world.map.tiles[unit.p] === T.forest) {
            unit.lifeEmote = {kind:'wood',at:world.tick};
            world.map.treeStage[unit.p] = 1;
            treeGrowthAge(world.map)[unit.p] = 0;
            world.felledTrees.push({p:unit.p,at:world.tick,dir:unit.facing===-1?-1:1});
            (world.sceneSounds ??= new Set()).add('treeFall');
            if (unit.p >= WIDTH) sandbox.dirty(world,unit.p-WIDTH);
          }
          sandbox.dirty(world,unit.p);
          if (borderResources[task.kind]) (camp.workingGround ??= {})[unit.p] = { day: dayOf(world), kind: task.kind, unit: unit.id };
        }
        practice(unit,crop ? 'field' : stockKeys[task.kind]);
        kingdoms.gainXP(world,unit,crop?4:2);
        unit.skilledWork++;
        if (unit.skilledWork % 8 === 0) unit.attrs[4] = Math.min(unit.card.caps[4], unit.attrs[4] + 0.15);
        const timber = 3.5 + unit.attrs[4] * .09 + (has(unit,'巧手') ? .25 : 0);
        const amount = wood ? Math.min(4.5,timber) : taken * boost;
        if (task.helper && handOffWood(world,unit,camp,amount)) {
          setTask(world,unit,null);
          return;
        }
        unit.cargo = amount;
        unit.cargoKind = task.kind;
        unit.foodKind=task.kind===RESOURCE.food?(crop?'wheat':'berries'):null;
        if (!order(world,unit,'haul',warehouseFor(camp,unit,world),{soloWood:task.kind===RESOURCE.wood,
          ...(wood&&!task.helper&&unit.woodTraining?.specialty&&!unit.woodTraining.complete?{woodIndependent:true}:{})}))setTask(world,unit,null);
        return;
      }
      case 'fish':
        if (++task.progress<4) return;
        if (world.map.tiles[unit.p]!==T.shallow && !neighbors(unit.p).some(p=>world.map.tiles[p]===T.shallow || world.map.tiles[p]===T.sea)) break;
        unit.cargo=6;unit.cargoKind=RESOURCE.food;unit.foodKind='fish';
        if (!order(world,unit,'haul',warehouseFor(camp,unit,world))) setTask(world,unit,null);
        return;
      case 'helpWood':
        return;
      case 'haul':
        if (!(unit.cargo>0) || !stockKeys[unit.cargoKind]) break;
        tossDelivery(world,unit,warehouse,unit.cargoKind);
        if (unit.cargoKind === RESOURCE.iron && !camp.store.iron) log(world,'采矿',`${camp.name}的${unit.card.name}运回铁矿石。`,camp.p,unit.id);
        if (unit.cargoKind===RESOURCE.food) {
          const reserved=granaryDeposit(world,camp,unit,unit.cargo,warehouse);
          camp.foods[unit.foodKind ?? 'berries'] += unit.cargo-reserved;
          if (unit.foodKind==='meat') camp.meatHarvests=(camp.meatHarvests ?? 0)+1;
        }
        else camp.store[stockKeys[unit.cargoKind]] = (camp.store[stockKeys[unit.cargoKind]] ?? 0)+unit.cargo;
        if (unit.cargoKind === RESOURCE.wood) {
          noteWork(world,unit,`运回 ${Number(unit.cargo.toFixed(1))} 份木材，已入仓。`,camp.p);
          if(task.woodMentor)unit.woodTraining={mentor:task.woodMentor,complete:false,
            ...(task.woodLessonSpec&&task.woodLessonCamp===camp.id?{specialty:task.woodLessonSpec,camp:camp.id}:{})};
          if (task.soloWood && unit.woodTraining && !unit.woodTraining.complete) {
            unit.woodTraining.complete = true;
            practice(unit,'wood');
            noteWork(world,unit,'首次独立采木并运回，伐木经验增加。',camp.p);
            graduateWoodMentor(world,unit,camp,task);
          }
        }
        if (unit.cargoKind === RESOURCE.food) { camp.today.gain += unit.cargo; camp.deposits++; }
        unit.cargo = 0; unit.cargoKind = 0;unit.foodKind=null;
        unit.lightCargo=false;
        gainRenown(unit, 0.5);
        break;
      case 'equip':
        if (camp.store.tools > 0 && startMining(world,unit,camp)) return;
        break;
      case 'craft':
        if (unit.insideBuilding == null && hasWorkshopAt(world, camp, task.target) && unit.p === task.target) unit.insideBuilding = task.target;
        task.progress += productivity(world,unit) * (has(unit,'百工巧作') ? 1.65 : 1);
        if (task.progress < 4) return;
        if (camp.store.stone >= 2 && camp.store.wood >= 1) {
          camp.store.stone -= 2; camp.store.wood -= 1; camp.store.tools++;
          practice(unit,'craft');
          kingdoms.gainXP(world,unit,3);
          log(world,'制器',`${camp.name}的${unit.card.name}制成一把石器。`,unit.p,unit.id);
        }
        if (unit.insideBuilding != null) exitBuilding(world, unit);
        break;
      case 'forge':
        task.progress += productivity(world,unit);
        if (task.progress < 4) return;
        if (camp.store.iron >= .65 && camp.store.wood >= 1 && order(world,unit,'forgeHaul',camp.storeAt ?? camp.p)) {
          camp.store.iron -= .65;
          camp.store.wood--;
          if(sandboxMaps.has(world.map))unit.fittingCargo=true;
          practice(unit,'forge');
          kingdoms.gainXP(world,unit,5);
          return;
        }
        break;
      case 'forgeHaul':
        tossDelivery(world,unit,warehouse,RESOURCE.iron);
        camp.store.fittings = (camp.store.fittings ?? 0) + 1;
        camp.forgeDeliveries = (camp.forgeDeliveries ?? []).filter(day => day >= dayOf(world) - 24);
        camp.forgeDeliveries.push(dayOf(world));
        if (camp.store.fittings === 1) log(world,'锻造',camp.name + '的首件铁件入仓。',camp.p,unit.id);
        if(sandboxMaps.has(world.map)){setTask(world,unit,null,true);return;}
        break;
      case 'guard':
        if (unit.guard && !unit.guard.returning) return;
        if (unit.guard) camp.store.food += unit.guard.food;
        unit.guard = null;
        break;
      case 'fruit':
        if (world.fruits.some(fruit => fruit.carrier === unit.id)) return;
        break;
      case 'pickup': {
        const build = camp?.project;
        if (!build || build.worker !== unit.id) break;
        if(fortificationType(build.type)&&!wallSiteLegal(world,camp,build.p)){sandbox.removeBuilding(world,camp,build);break;}
        if(build.type==='dock'&&!kingdoms.dockProjectValid(world,camp,build)){sandbox.removeBuilding(world,camp,build);break;}
        const cost = recipe(build);
        if (!funded(camp,build)) { build.worker = null; break; }
        camp.store.wood -= cost.cost;
        if (cost.stone) camp.store.stone -= cost.stone;
        if (cost.iron) camp.store.iron -= cost.iron;
        build.materials=true;
        if(!order(world,unit,'build',build.p,{carryMaterials:true})){
          // Pickup reserved supplies but no route exists: return the reservation.
          refundProject(camp,build);
          interrupt(world,unit);
        }
        return;
      }
      case 'assistBuild':
      case 'build': {
        const build = camp?.project;
        if(build&&fortificationType(build.type)){
          if(!wallSiteLegal(world,camp,build.p)){sandbox.removeBuilding(world,camp,build);break;}
          if(fortificationThreatened(world,camp))return;
        }
        if(build?.type==='dock'&&!kingdoms.dockProjectValid(world,camp,build)){sandbox.removeBuilding(world,camp,build);break;}
        if (!build || !dryLand(world.map,build.p) || task.type === 'build' && build.worker !== unit.id || task.type === 'assistBuild' && (!build.materials || build.p !== task.target)){
          if(build?.worker===unit.id)releaseBuilder(camp,unit);
          break;
        }
        // Helpers can travel to the site, but cannot build with undelivered
        // supplies. This also applies to a v13 archive mid-delivery.
        if(task.type==='assistBuild' && !projectMaterialsOnSite(world,camp))return;
        delete task.carryMaterials;
        if (task.materials) build.materials = true;
        const nextProgress=build.progress+buildEffort(world,unit),work=recipe(build).work;
        let clearCrew=null;
        if(nextProgress>=work&&build.type==='rampart'){
          clearCrew=wallClosingCrew(world,camp,build);
          if(clearCrew===null)return;
        }
        build.progress=nextProgress;
        if (build.progress < work) return;
        if(clearCrew)stepClearWallCrew(world,clearCrew,build.p);
        buildDone(world, camp, build, unit);
        if(clearCrew)for(const entry of clearCrew)if(entry.unit!==unit)setTask(world,entry.unit,null);
        practice(unit,'build');
        kingdoms.gainXP(world,unit,5);
        gainRenown(unit, 2);
        break;
      }
      case 'travel': {
        if (unit.trip) return;
        break;
      }
      case 'aidWounded': {
        if(finishShelterCare(world,unit,camp,task))return;
        break;
      }
      case 'withdraw': {
        if (camp && !withdrawBlocked(world,unit,camp) && unit.hp < unit.maxHp*.62 && (task.progress ?? 0) < 24) {
          if (++task.progress % 3) return;
          if (camp.store.food>=.2) camp.store.food-=.2;
          unit.hp=Math.min(unit.maxHp,unit.hp+1.6);
          return;
        }
        break;
      }
      case 'repair': {
        const target=repairWorkTarget(world,unit,camp);
        if(!target)break;
        const maxHp=structures[target.type].hp;
        const specialty=repairSpecialty(world,unit);
        // Extra labor spends proportionally more real materials. If the rare
        // burst cannot run, ordinary repair retains its original formula.
        const burst=specialty.ready;
        const base=5*buildEffort(world,unit),factor=burst?Math.min(1.5,(maxHp-target.hp)/base):1;
        target.hp=Math.min(maxHp,target.hp+base*factor);
        camp.store.wood-=factor===1.5?.6:.4*factor;
        camp.store.stone-=factor===1.5?.3:.2*factor;
        if(burst){
          (unit.brainCooldowns??={})[specialty.spec.id]=world.tick+8;
          noteWork(world,unit,'抢修城防：额外修复与耗材均已结算。',target.p);
          emote(world,unit,'repairBurst');
        }
        if (target.hp < maxHp) return;
        break;
      }
      case 'scout': {
        if (order(world,unit,'reportSurvey',camp.p,{ site: task.target })) return;
        break;
      }
      case 'reportSurvey': {
        if (task.site == null) break;
        camp.survey = { p: task.site, day: dayOf(world), unit: unit.id };
        practice(unit,'scout');
        gainRenown(unit,1);
        log(world,'踏勘',`${unit.card.name}回到${camp.name}，带回一处可拓荒的地点。`,task.site,unit.id);
        break;
      }
      case 'claim_land': {
        if (!world.laws.expansion || !camp?.formed || task.zone == null || world.zones[task.zone]) break;
        if (++task.progress < 3) return;
        if (sandbox?.claimZone?.(world,camp,task.zone,unit)) gainRenown(unit,0.3);
        break;
      }
      case 'treeNap':
        if (!napTreeValid(world,unit.p) || unit.p!==task.target) break;
        if (task.progress === 0) emote(world, unit, 'nap');
        task.progress++;
        if (task.progress % 4 === 0) {
          unit.hp = Math.min(unit.maxHp, unit.hp + 0.35);
          unit.mood = clamp((unit.mood ?? 20) + 0.6, -100, 100);
        }
        if (task.progress < (task.napTicks ?? 12)) return;
        break;
      case 'play':
        if (task.progress===0 && ageOf(world,unit)<10 &&
            hash(world.seed+unit.id*7937+world.tick*3089)<.32) unit.playLeapAt=world.tick;
        task.pauseTicks ??= 3 + Math.floor(hash(world.seed + unit.id * 977 + task.target * 131) * 6);
        if (++task.progress < task.pauseTicks) {
          if (task.progress % 3 === 0) unit.facing = -(unit.facing || 1);
          return;
        }
        break;
      default:
        task.pauseTicks ??= 3 + Math.floor(hash(world.seed + unit.id * 977 + task.target * 131) * 6);
        if (++task.progress < task.pauseTicks) {
          if (task.progress % 3 === 0) unit.facing = -(unit.facing || 1);
          return;
        }
        break;
    }
    setTask(world,unit,null);
  }

  function gainRenown(unit, value) {
    const cap = has(unit,'千古一帝') ? 2000 : [200, 250, 420, 750, 1200][unit.card.tier];
    unit.renown = Math.min(cap, unit.renown + value * (has(unit,'千古一帝') ? 1.5 : 1) * (temper(unit,'勤勉') ? 1.08 : 1));
  }

  function birthRarity(world, a, b, hasLineage = false) {
    const weight = rarityFor(world);
    const total = Math.max(0, (a ?? 0) + (b ?? 0));
    // Ultra-rare natural SSR prodigy: 0.05% base up to 0.30% cap (5~30 / 10000); UR stays strictly 0%.
    weight[3] = Math.min(30, 5 + total * 2.5 + (hasLineage ? 5 : 0));
    weight[4] = 0;
    weight[2] *= Math.min(0.96, 0.37 + total * 0.065);
    const commons = 10000 - weight.slice(2).reduce((sum, value) => sum + value, 0);
    const split = weight[0] / (weight[0] + weight[1]);
    weight[0] = commons * split; weight[1] = commons * (1 - split);
    return weight;
  }

  function sibling(a, b) { return Boolean(a.parents && b.parents && a.parents[0] === b.parents[0] && a.parents[1] === b.parents[1]); }

  function founderTrait(unit) {
    const abilities = unit.card.abilities ?? [];
    return abilities.includes('sweep') ? 'conquest' : abilities.some(id => root.ShanheAbilities?.ABILITIES[id]?.blueprint) ? 'craft' :
      abilities.includes('summon') ? 'command' : unit.attrs[4] >= unit.attrs[0] && unit.attrs[4] >= unit.attrs[5] ? 'craft' :
        unit.attrs[5] > unit.attrs[0] ? 'command' : 'conquest';
  }

  function inheritLineage(world,camp,child,parents) {
    const ancestry = parent => parent.lineage ?? (parent.legend ? { trait:founderTrait(parent), founder:parent.id,
      name:parent.card.name, generation:0 } : null);
    const direct = parents.map(ancestry).filter(Boolean);
    const roll = hash(world.seed + child.id * 17317 + camp.id * 117);
    let inherited = direct.length && roll < .12 ? direct[Math.floor(roll / .12 * direct.length)] : null;
    const relation = inherited ? '直系' : '部落传承';
    if (!inherited && roll >= .12 && roll < .155) {
      const founders = world.units.filter(unit => unit.camp === camp.id && unit.legend);
      const founder = founders[Math.floor((roll - .12) / .035 * founders.length)];
      if (founder) inherited = ancestry(founder);
    }
    if (!inherited) return;
    child.lineage = { ...inherited, generation:inherited.generation + 1, relation };
    if (inherited.trait === 'command') child.hp = child.maxHp = Math.round(child.maxHp * 1.08);
  }

  const readyFamilies=new WeakMap();
  function families(world, camp, people, need) {
    const day=dayOf(world);
    const eligible = people.filter(unit => !unit.trip && !unit.guard && !unit.marching && !unit.inCombat && ageOf(world, unit) >= 18);
    const singles = eligible.filter(unit => !personAt(world,unit.spouse)?.alive);
    for (const adult of singles) {
      const spouse = personAt(world, adult.spouse);
      if (spouse?.alive) continue;
      adult.spouse = null;
      const candidate = singles.find(other => other.card.sex !== adult.card.sex && !personAt(world, other.spouse)?.alive && !sibling(adult, other));
      if (!candidate) continue;
      adult.spouse = candidate.id; candidate.spouse = adult.id;
      moodEvent(world,adult,25,'成亲了','heart');
      moodEvent(world,candidate,25,'成亲了','heart');
      const mother = adult.card.sex === '女' ? adult : candidate, father = mother === adult ? candidate : adult;
      world.pairs.push({ mother: mother.id, father: father.id, count: 0, last: -YEAR, bonded: day });
      if (world.pairs.length <= 5) log(world, '家族', `${mother.card.name}和${father.card.name}结为伴侣。`, camp.p, mother.id);
    }
    if (kingdoms.besieged(world,camp) || beds(world, camp) <= people.length || camp.store.food < need * 1.25) return;
    const children = people.filter(unit => ageOf(world, unit) < 18).length;
    if (children >= 3 && people.length > 0 && children / people.length >= .35) return;
    const birthGap = Math.round(YEAR * 1.35);
    let ready=readyFamilies.get(world);
    if (ready?.day!==day) {
      ready={day,camps:new Map()};
      for (const pair of world.pairs) if (pair.count<6 && day-pair.last>=birthGap && day-pair.bonded>=2) {
        const mother=personAt(world,pair.mother);
        if (!mother?.alive) continue;
        const list=ready.camps.get(mother.camp);
        if (list) list.push(pair);
        else ready.camps.set(mother.camp,[pair]);
      }
      readyFamilies.set(world,ready);
    }
    const couples=ready.camps.get(camp.id);
    if (!couples) return;
    const present = new Map(eligible.map(unit => [unit.id,unit]));
    const established=camp.stableDays>=30 && hallTier(camp)>=2;
    const familyLimit=established ? (camp.stableDays>=120 && people.length>=20 && camp.store.food>=need*5?6:5) : 4;
    for (const pair of couples) {
      if (pair.count >= familyLimit || day-pair.last<birthGap) continue;
      const mother = present.get(pair.mother), father = present.get(pair.father);
      if (!mother || !father || mother.spouse !== father.id || !mother.home || !father.home) continue;
      if (random(world) > 0.42) continue;
      const hasLineage = Boolean(mother.lineage || father.lineage || mother.legend || father.legend);
      const parentTierSum = (mother.card.tier ?? 0) + (father.card.tier ?? 0);
      const card = makeCard(world, rollTier(world, birthRarity(world, mother.card.tier, father.card.tier, hasLineage)), { parentTierSum, hasLineage });
      const child = makeUnit(world, card, mother.home, [mother.id, father.id], camp.id);
      inheritLineage(world,camp,child,[mother,father]);
      kingdoms.inheritClan(world,camp,child,[mother,father]);
      child.joinedDay = dayOf(world);
      pair.count++; pair.last = day;
      moodEvent(world,mother,30,'家里添了孩子','heart');
      moodEvent(world,father,30,'家里添了孩子','heart');
      world.milestones.births++;
      assignHomes(world, camp, members(world, camp));
      const lineage = child.lineage ? `传承了${child.lineage.name}的「${BLOODLINES[child.lineage.trait].name}」。` : '';
      const prodigyTag = card.naturalProdigy ? '【天生SSR奇才】' : card.rareAwakened ? '【异禀觉醒】' : card.sixGifted ? '【六维全优】' : '';
      if (prodigyTag) child.favorite = true;
      log(world, '出生', `${prodigyTag}${card.name}出生在${camp.name}，父母是${mother.card.name}和${father.card.name}。${lineage}`, child.p, child.id);
      achOnBirth(world, child);
      return;
    }
  }

  function support(world, unit) {
    if (!has(unit, '孤军冒进')) return null;
    const tribe = campAt(world, unit.camp)?.tribe;
    if (tribe === undefined) return null;
    return world.units.find(other => other.alive && other.id !== unit.id && other.attrs[3] >= 8 && campAt(world, other.camp)?.tribe === tribe && distance(unit.p, other.p) <= 6) ?? null;
  }

  function foodRange(camp, people) {
    return 10 + Math.min(10, Math.floor(Math.sqrt(people.length + camp.buildings.length * 3)));
  }

  function frontierHousehold(world, camp, available, size, population) {
    for (const adult of available) {
      const spouse = personAt(world,adult.spouse);
      if (!available.includes(spouse) || spouse.spouse !== adult.id) continue;
      const children = world.units.filter(child => child.alive && child.parents?.includes(adult.id) &&
        child.parents.includes(spouse.id) && ageOf(world,child) < 18);
      if (children.length > 3 || children.some(child => child.camp !== camp.id || ageOf(world,child)<10 || !canTravel(child))) continue;
      const household = [adult,spouse,...children];
      if (population - household.length >= 5) return household;
    }
    const singles = available.filter(unit => !personAt(world,unit.spouse)?.alive);
    for (const adult of singles) {
      const partner = singles.find(unit => unit.card.sex !== adult.card.sex && !sibling(unit,adult));
      if (partner) return [adult,partner,...singles.filter(unit => unit !== adult && unit !== partner)].slice(0,size);
    }
    return null;
  }

  function viableFrontier(world, p) {
    return !treeAltarContains(world,p) && !blockingResource(world,p) && [T.grass,T.meadow].includes(world.map.tiles[p]) &&
      sandbox.zoneLand(world,p) >= 18 &&
      !world.camps.some(other => distance(other.p,p) < 14 && members(world,other).length);
  }

  function frontierSite(world, search) {
    let at = -1, value = 1.4;
    const B = sandbox;
    for (let i = 0; i < search.size; i++) {
      const p = search.queue[i];
      const d = search.steps[p];
      if (d > 32) break;
      if (d < 20 || !viableFrontier(world,p)) continue;
      if (B && world.zones?.[B.zoneAt(p)]) continue;
      const base = siteScore(world.map, p) - d * 0.055;
      if (base + 2.5 <= value) continue;
      const freeZones = B?.freeLandZonesAround ? B.freeLandZonesAround(world, p) : 3;
      if (freeZones < 3) continue;
      const score = base + 2.5;
      if (score > value) { at = p; value = score; }
    }
    return at;
  }

  function surveyReport(world, camp) {
    const scout = members(world,camp).find(unit => ['scout','reportSurvey'].includes(unit.task?.type));
    if (scout) return { unit: scout.id, p: scout.task.site ?? scout.task.target, label: scout.task.type === 'scout' ? '正在步行踏勘' : '正在回营报信' };
    if (camp.survey) return { p: camp.survey.p, label: '已踏勘，等待人手与口粮' };
    if (camp.lastSurvey?.outcome === 'noSite') return { label: '步行范围内暂无合适的拓荒地' };
    return null;
  }

  function sendScout(world, camp, people, need) {
    if (people.some(unit => ['scout','reportSurvey'].includes(unit.task?.type)) || camp.store.food < need * 2.4 ||
        dayOf(world) - (camp.lastSurvey?.day ?? -SURVEY_RETRY) < SURVEY_RETRY) return;
    const available = people.filter(unit => ageOf(world,unit) >= 18 && unit.id !== camp.leader && !unit.militia &&
      canTravel(unit) && unit.hungry < 2 && !['equip','returnTool','craft'].includes(unit.task?.type) &&
      (unit.task?.type !== 'gather' || unit.task.kind === RESOURCE.wood));
    if (!available.length) return;
    const at = frontierSite(world,cachedTerrainRoute(frontierRoutes,world.map,camp.p,SURVEY_RANGE,isWalkable,24));
    camp.lastSurvey = { day: dayOf(world), outcome: at < 0 ? 'noSite' : 'departed' };
    if (at < 0) return;
    available.sort((a,b) => aptitude(b,'scout') - aptitude(a,'scout') || b.attrs[2] - a.attrs[2] || a.id - b.id);
    const unit = available[0];
    if (order(world,unit,'scout',at,{ reason:'为聚落寻找可落脚的边地' })) {
      log(world,'踏勘',`${unit.card.name}离开${camp.name}，沿陆路踏勘。`,unit.p,unit.id);
    }
  }

  function departure(world, camp, people, need) {
    const realm = tribeOf(world,camp);
    const isCapital = realm?.seat === camp.id;
    const tripCooldown = isCapital ? 16 : 12;
    if (!world.laws.expansion || !camp.formed || people.length < 6 || dayOf(world) - camp.lastTrip < tripCooldown ||
        world.expeditions.some(trip => trip.source === camp.id && !trip.dest)) return;
    const realmCities = world.camps.filter(c => c.formed && c.tribe === camp.tribe).length;
    if (realmCities >= (realm?.maxCities ?? 2) + 2 ||
        world.scenario==='islands' && kingdoms.fragileOutpost(world,camp.tribe)) return;
    const minPop = isCapital ? (realmCities >= 3 ? 22 : realmCities >= 2 ? 16 : 12) : 12;
    if (camp.survey && !viableFrontier(world,camp.survey.p)) camp.survey = null;
    if (!camp.survey) { sendScout(world,camp,people,need); return; }
    if (people.length < minPop || camp.store.food < Math.max(need * 2.2, people.length * 3 + 18) || world.expeditions.some(trip => trip.source === camp.id)) return;
    const youngAdult = unit => {
      const age = ageOf(world, unit);
      return age >= 18 && age <= 38 && ((unit.ageLimit ?? 70) - age) >= 20;
    };
    const available = people.filter(unit => youngAdult(unit) && unit.id !== camp.leader && !unit.militia && canTravel(unit));
    if (available.length < 3) return;
    const at = camp.survey.p;
    const search = cachedTerrainRoute(frontierRoutes, world.map, camp.p, SURVEY_RANGE, isWalkable, 24);
    available.sort((a,b) => Number(!personAt(world,b.spouse)?.alive) - Number(!personAt(world,a.spouse)?.alive) ||
      Number(temper(b,'冒险')) - Number(temper(a,'冒险')) || b.attrs[2] - a.attrs[2] || a.id - b.id);
    const size = isCapital && realmCities < 2 ? 2 : Math.max(2, Math.min(4, Math.floor((people.length - 4) / 2)));
    const singles = available.filter(unit => !personAt(world,unit.spouse)?.alive);
    let singlePair = null;
    for (const a of singles) {
      const b = singles.find(other => other !== a && other.card.sex !== a.card.sex && !sibling(a, other));
      if (b) { singlePair = [a, b, ...singles.filter(u => u !== a && u !== b)].slice(0, size); break; }
    }
    let marriedPair = null;
    if (!singlePair && (!isCapital || people.length >= 16)) {
      for (const a of available) {
        const sp = personAt(world, a.spouse);
        if (sp && available.includes(sp) && sp.spouse === a.id) {
          marriedPair = [a, sp, ...singles].slice(0, size);
          break;
        }
      }
    }
    const party = singlePair ?? frontierHousehold(world,camp,available,size,people.length) ?? marriedPair;
    if (!party || party.length < 2) return;
    const fromTarget = cachedTerrainRoute(frontierRoutes, world.map, at, SURVEY_RANGE + 16, isWalkable, 24);
    const lengths = party.map(unit => fromTarget.steps[unit.p]);
    if (lengths.some(steps => steps < 0) || search.steps[at] < 0) return;
    const farthest = Math.max(...lengths);
    const routeDays = Math.ceil((farthest + search.steps[at]) / DAY);
    const reserve = party.length * (routeDays * 1.2 + 1.5);
    if (camp.store.food - reserve < need * 1.2) return;
    const startWood = Math.min(8, Math.max(0, Math.floor(camp.store.wood - 6)));
    const trip = { id: world.nextTrip++, source: camp.id, target: at, unitIds: party.map(unit => unit.id), food: reserve, wood: startWood, opened: dayOf(world), returning: false };
    camp.store.food -= reserve;
    camp.store.wood -= startWood;
    world.expeditions.push(trip); camp.lastTrip = dayOf(world); camp.survey = null;
    for (const unit of party) { unit.trip = trip.id; order(world, unit, 'travel', at); }
    log(world, '拓荒', `${camp.name}有 ${party.length} 人带着口粮离开，前往已踏勘的营地。`, camp.p, party[0].id);
  }

  function upgradeChecks(world, camp, people = members(world,camp)) {
    const tribe = tribeOf(world,camp);
    if (!tribe || !camp.formed || tribe.seat !== camp.id || tribe.level >= 6) return [];
    const need = people.reduce((total,unit) => total + baseline(world,unit),0);
    const reserve = Math.ceil(need * 1.5);
    const cost = upgradeCost[tribe.level];
    const project = camp.project;
    const woodCommitted = project && !project.materials && !personAt(world,project.worker)?.task?.materials ? recipe(project).cost : 0;
    const checks = [];
    function count(label, current, target) {
      checks.push({ label: `${label} ${Math.min(Math.floor(current),target)}/${target}`, passed: current >= target });
    }
    if (tribe.level >= 3) {
      const population = tribe.level < 5 ? tribePopulation(world,camp.tribe) : people;
      const adults = population.filter(unit => ageOf(world,unit) >= 18).length;
      if (tribe.level === 3) {
        count('全族定居人口',population.length,12);
        count('成年居民',adults,6);
        count('连续安居',camp.stableDays,18);
        count('粮仓',buildingCount(camp,'granary'),1);
        count('运回仓库的铁件',camp.store.fittings ?? 0,3);
        count('仓库粮木石铁合计',stockTotal(camp),Math.ceil(need * 1.5) + 9);
      } else if (tribe.level === 4) {
        count('全族定居人口',population.length,16);
        count('成年居民',adults,8);
        count('维持两日口粮和守卫（连续日）',camp.watchDays ?? 0,24);
        count('近 24 日的物资运输日',recentDeliveries(world,camp),2);
        count('仓库粮木石铁合计',stockTotal(camp),Math.ceil(need * 2));
      } else {
        count('主聚落仓库内的黄金果',Number(Boolean(readyFruit(world,camp))),1);
        count('两日口粮',camp.store.food,Math.ceil(need * 2));
      }
      return checks;
    }
    count('定居人口',people.length,tribe.level === 1 ? 4 : 5);
    if (tribe.level === 1) {
      count('居住床位',beds(world,camp),people.length+1);
      count('农田',buildingCount(camp,'field'),2);
      count('农田收获',camp.harvests,2);
    } else {
      count('矿井或采石场',buildingCount(camp,'mine')+buildingCount(camp,'quarry'),1);
      count('石器工坊',buildingCount(camp,'workshop'),1);
      count('石头',camp.store.stone,cost.stone);
      count('铁矿石',camp.store.iron,cost.iron);
    }
    count(`留足 ${reserve} 份口粮后的余粮`,Math.max(0,camp.store.food - reserve),cost.food);
    count('可用木材',Math.max(0,camp.store.wood - woodCommitted),cost.wood);
    count('仓库粮木石铁合计',stockTotal(camp),reserve + Object.values(cost).reduce((sum,value) => sum + value,0));
    return checks;
  }

  function stockTotal(camp) { return camp.store.food + camp.store.wood + camp.store.stone + camp.store.iron; }

  function hideCoveredDeposits(world) {
    for (const camp of world.camps) {
      for (const p of [camp.p,camp.project?.p,...camp.buildings.map(building=>building.p)]) {
        if (world.map.resource[p]>=RESOURCE.stone && world.map.stock[p]) {
          world.map.stock[p]=0;
          sandbox.dirty(world,p);
        }
      }
    }
  }

  function startMining(world, unit, camp) {
    const { search, deposits } = reachableIron(world,camp);
    const mine=camp.buildings.find(building=>building.type==='mine');
    const claims=gatherClaims(world);
    const score=p=>search.steps[p]+distance(camp.p,p)*.72+(mine?Math.min(7,distance(p,mine.p))*.7:0)+
      (claims.get(p)??0)*9+hash(p+unit.id*571+dayOf(world)*73)*2;
    return deposits.slice().sort((a,b)=>score(a)-score(b)).some(p=>
      dryLand(world.map,p) && !world.map.fire?.[p] && order(world,unit,'gather',p,{kind:RESOURCE.iron,field:false}));
  }

  function addProspectedIron(map, p) {
    map.resource[p] = RESOURCE.iron;
    map.capacity[p] = PROSPECT_STOCK;
    map.deposits.push(p);
  }

  function prospectIron(world, camp, people) {
    const tribe = tribeOf(world,camp);
    if (tribe.level !== 2 || tribe.seat !== camp.id || camp.prospectedIron != null ||
        camp.store.iron >= upgradeCost[2].iron || !camp.store.tools ||
        people.some(unit => unit.cargoKind === RESOURCE.iron || unit.task?.kind === RESOURCE.iron)) return;
    const { search, deposits } = reachableIron(world,camp);
    if (deposits.length) return;
    let target = -1, best = Infinity;
    for (let i = 0; i < search.size; i++) {
      const p = search.queue[i], steps = search.steps[p];
      if (steps < 2 || steps > 14 || ![T.grass,T.forest,T.meadow].includes(world.map.tiles[p]) || world.map.resource[p] || occupied(world,p)) continue;
      const score = Math.abs(steps - 7) + hash(p + world.seed);
      if (score < best) { target = p; best = score; }
    }
    if (target < 0) return;
    camp.prospectedIron = target;
    addProspectedIron(world.map,target);
    world.map.stock[target] = PROSPECT_STOCK;
    sandbox.dirty(world,target);
    log(world,'勘矿',`${camp.name}的居民在附近勘出一处浅层铁矿。`,target);
  }

  function upgradeTribe(world, camp, people) {
    const tribe = tribeOf(world,camp);
    const seat = campAt(world,tribe.seat);
    if (camp.formed && (!seat || !members(world,seat).length)) kingdoms.replaceCapital(world,camp.tribe);
    const pioneer = upgradeChecks(world,camp,people);
    if (!pioneer.length || !pioneer.every(item => item.passed)) return;
    for (const [stock,amount] of Object.entries(upgradeCost[tribe.level] ?? {})) camp.store[stock] -= amount;
    if (tribe.level === 5) {
      const fruit = readyFruit(world,camp);
      fruit.used = camp.tribe;
      log(world,'黄金果',camp.name + '使用了第 ' + fruit.round + ' 轮的黄金果。',camp.p,camp.leader);
    }
    tribe.level++;
    if(tribe.level===3)for(const site of world.camps)if(site.tribe===camp.tribe)living.connectTown(world,site);
    log(world,'部落升级',`${camp.name}部落自行升到 ${tribe.level} 级。`,camp.p,camp.leader);
    if ((tribe.rewardedLevel ?? tribe.level - 1) < tribe.level) {
      tribe.rewardedLevel = tribe.level;
      const rewardCoins = 2 * tribe.level * ECONOMY.COIN_COST;
      const rewardJade = tribe.level === 2 ? 15 : tribe.level === 4 ? 20 : tribe.level === 6 ? 30 : 0;
      grantCurrency(world, { coins: rewardCoins, jade: rewardJade }, `${camp.name}升到部落 ${tribe.level} 级`, camp.p, camp.leader);
    }
    if (tribe.level === 2 && !world.ironRevealed) {
      hideCoveredDeposits(world);
      world.ironRevealed = true;
      log(world,'世界进化','首个二级部落出现，世界铁矿已显露。',camp.p);
    }
    const aState = loadAchState();
    if (tribe.level > aState.stats.maxTribeLevel) {
      aState.stats.maxTribeLevel = tribe.level;
      if (!evaluateAchievements()) saveAchState();
    }
  }

  function industryHint(world, camp) {
    const tribe = tribeOf(world,camp);
    if (tribe?.level !== 2 || tribe.seat !== camp.id || !buildingCount(camp,'workshop') || camp.store.iron >= upgradeCost[2].iron) return '';
    if (!camp.store.tools) return '石器工坊需要 2 份石头和 1 份木材。';
    if (members(world,camp).some(unit => unit.cargoKind === RESOURCE.iron)) return '居民正在把铁矿石运回仓库。';
    if (reachableIron(world,camp).deposits.length) return '居民会携带石器开采，并亲自把铁矿石运回仓。';
    return camp.prospectedIron == null ? '附近没有可采铁矿，居民会在可步行到达的空地尝试勘矿。' : '附近的铁矿已经采尽。';
  }

  function settlementHint(world, camp) {
    if (camp.store.wood >= structures.house.cost || camp.buildings.some(b=>b.type==='house' || b.type==='tent')) return '';
    const search = routes(world.map,camp.p,WORK_RANGE,null,canSwimWalk);
    for (let i = 0; i < search.size; i++) {
      const p = search.queue[i];
      if (world.map.resource[p] === RESOURCE.wood && distance(camp.p,p) <= 20) return '';
    }
    return '搭建民居需要木材，附近没有可步行采伐的林木。';
  }

  const SUPPLY_LABELS = { food: '粮食', wood: '木材', iron: '铁矿石' };
  const rationTotals = new WeakMap();
  function rationNeed(world,people) {
    if (!people.length) return 0;
    const day=dayOf(world), saved=rationTotals.get(people);
    if (saved?.day===day && saved.world===world) return saved.total;
    const total=people.reduce((sum,unit)=>sum+baseline(world,unit),0);
    rationTotals.set(people,{world,day,total});
    return total;
  }
  const pantryTarget=(world,camp,people=members(world,camp),need=rationNeed(world,people))=>
    Math.max(28,need*((buildingCount(camp,'granary')?36:26)+(camp.army?.soldiers?.length?3:0)));

  function relationFor(world, a, b) {
    return world.relations[Math.min(a,b) + ':' + Math.max(a,b)];
  }

  const oppositeBanks = (a,b) => (xOf(a.p) < 60) !== (xOf(b.p) < 60);
  const fordClosed = ford => ford && ['held','dispute','truce'].includes(ford.stage);

  function canSupply(world, source, destination, exchange) {
    if (source.tribe === destination.tribe) return true;
    if (fordClosed(world.ford) && oppositeBanks(source,destination)) return false;
    const a = tribeOf(world,source), b = tribeOf(world,destination);
    const pair = relationFor(world,source.tribe,destination.tribe);
    if (kingdoms.war(pair) || world.plots[kingdoms.keyFor(source.tribe,destination.tribe)]?.type==='war') return false;
    return Boolean(a?.alliance && a.alliance === b?.alliance ||
      exchange && a?.level >= 3 && b?.level >= 3 && (!pair || pair.tension <= 25));
  }

  function canTravel(unit) {
    return !unit.trip && !unit.guard && !unit.cargo && !unit.embarked && !unit.expeditionBoat &&
      !['pickup','build','fruit','forge','forgeHaul','equip','returnTool','scout','reportSurvey','helpWood'].includes(unit.task?.type) &&
      unit.task?.kind !== RESOURCE.iron;
  }

  // A freight job is civilian work, not a reason to conscript recovering
  // or fighting soldiers. The shared canTravel still serves frontier guards
  // and existing family migration rules unchanged.
  function civilianCourierReady(world,unit,camp,loading=false){
    return Boolean(unit?.alive&&camp?.formed&&unit.camp===camp.id&&unit.id!==camp.leader&&
      ageOf(world,unit)>=18&&unit.hp>=unit.maxHp*.65&&!unit.hungry&&!unit.militia&&
      !unit.guard&&!unit.embarked&&!unit.expeditionBoat&&!unit.cargo&&!unit.carryMaterials&&
      !unit.inCombat&&!unit.marching&&!unit.attackTarget&&!unit.quarrel&&unit.insideBuilding==null&&
      camp.project?.worker!==unit.id&&familyWalk(world.map,unit.p)&&!campInCrisis(world,camp)&&
      (loading?unit.task?.type==='travel':canTravel(unit)&&
        !['withdraw','flee','extinguish','aidWounded','assistBuild','repair'].includes(unit.task?.type))&&
      root.ShanheSandbox.landConnected(world,unit.p,camp.p));
  }

  function availableStock(world, camp, key) {
    if (key === 'food') return Math.max(0,camp.store.food - rationNeed(world,members(world,camp)) * 3);
    if (key === 'wood') {
      const committed = camp.project && !camp.project.materials && !personAt(world,camp.project.worker)?.task?.materials
        ? recipe(camp.project).cost : 0;
      return Math.max(0,camp.store.wood - 10 - committed);
    }
    return Math.max(0,camp.store.iron - 4);
  }

  function requestedSupply(source, destination) {
    const a = source.camp, b = destination.camp;
    if (b.store.food < destination.need * 2 && a.store.food > source.need * 4 + 8) {
      const emergency=b.low && destination.people.length>=16;
      const reserve=Math.floor(a.store.food-source.need*4-8);
      const amount=Math.min(emergency?90:20,reserve,Math.ceil(destination.need*(emergency?5:3)-b.store.food));
      return {key:'food',amount,priority:emergency?5:3};
    }
    if (b.store.wood < 5 && a.store.wood >= 16) return { key: 'wood', amount: 5, priority: 2 };
    if (b.store.iron < 1.3 && a.store.iron >= 6 && buildingCount(b,'forge')) return { key: 'iron', amount: 2, priority: 1 };
    return null;
  }

  function chooseShipment(world, source, destination) {
    const allied = canSupply(world,source.camp,destination.camp,false);
    if (allied) {
      const cargo = requestedSupply(source,destination);
      return cargo ? { cargo, payment: null } : null;
    }
    if (!canSupply(world,source.camp,destination.camp,true)) return null;
    const cargo = requestedSupply(source,destination) ?? marketOffer(source,destination);
    const payment = requestedSupply(destination,source) ?? marketOffer(destination,source);
    return cargo && payment && cargo.key !== payment.key ? { cargo, payment } : null;
  }

  function marketOffer(source, destination) {
    const a = source.camp, b = destination.camp;
    if (buildingCount(b,'forge') && b.store.iron < 6 && a.store.iron >= 8) return { key: 'iron', amount: 2, priority: 1 };
    if (b.store.wood < 14 && a.store.wood >= 18) return { key: 'wood', amount: 4, priority: 1 };
    if (b.store.food < destination.need * 8 && a.store.food > source.need * 12 + 10) return { key: 'food', amount: 8, priority: 1 };
    return null;
  }

  function householdFor(world, source, destination) {
    const residents = source.people;
    if (source.camp.tribe !== destination.camp.tribe || destination.camp.stableDays < 8 ||
        destination.camp.store.food < destination.need * 2) return null;
    const vacancies = (destination.beds ??= beds(world,destination.camp)) - destination.people.length;
    if (vacancies < 1) return null;
    for (const local of residents) {
      const distant = personAt(world,local.spouse);
      if (!distant?.alive || distant.camp !== destination.camp.id || distant.spouse !== local.id ||
          distant.trip || local.id === source.camp.leader || !canTravel(local)) continue;
      const children = residents.filter(child => ageOf(world,child) < 18 && child.parents?.includes(local.id) &&
        child.parents.includes(distant.id));
      if (children.some(child => ageOf(world,child)<10 || !canTravel(child))) continue;
      const group = [local,...children];
      if (group.length <= vacancies && residents.length - group.length >= 3) return group;
    }
    if (source.camp.id !== tribeOf(world,source.camp).seat || residents.length < 12 ||
        destination.people.length >= 10 || vacancies < 2 || destination.camp.stableDays < 12) return null;
    for (const pair of world.pairs) {
      if (pair.count >= 5) continue;
      const parents = [personAt(world,pair.mother),personAt(world,pair.father)];
      if (!parents.every(unit => unit?.alive && unit.camp === source.camp.id && unit.id !== source.camp.leader && canTravel(unit))) continue;
      if (parents[0].spouse !== parents[1].id || parents[1].spouse !== parents[0].id) continue;
      const children = world.units.filter(unit => unit.alive && ageOf(world,unit) < 18 &&
        unit.parents?.[0] === pair.mother && unit.parents?.[1] === pair.father);
      if (children.some(unit => unit.camp !== source.camp.id || ageOf(world,unit)<10 || !canTravel(unit))) continue;
      const group = [...parents,...children];
      if (group.length <= vacancies && residents.length - group.length >= 8) return group;
    }
    return null;
  }

  function orderReliefTravel(world,unit,trip,target){
    if(!safeWalk(world.map,unit.p)||!safeWalk(world.map,target))return false;
    const path=pathFrom(routes(world.map,unit.p,68,target,safeWalk),unit.p,target);
    if(!path)return false;
    setTask(world,unit,{type:'travel',target,path,cursor:0,progress:0,mission:trip.kind,returning:false,reliefRoute:true});
    unit.insideBuilding=null;
    return true;
  }
  function isFreight(trip){
    return Boolean(trip?.dest&&['supply','exchange'].includes(trip.kind));
  }
  function freightMember(unit,trip){
    return Boolean(unit?.alive&&unit.camp===trip.source&&unit.trip===trip.id&&trip.unitIds.includes(unit.id));
  }
  function releaseFreightMember(world,unit,trip){
    if(unit?.trip!==trip.id)return;
    unit.trip=null;
    // Only release the old freight task, not the person's new work or orders.
    const source=campAt(world,trip.source),dest=campAt(world,trip.dest);
    if(unit.task?.type==='travel'&&unit.task.mission===trip.kind&&
       [source?.p,dest?.p,trip.target].includes(unit.task.target))setTask(world,unit,null);
  }
  function freightArrived(unit,trip,p){
    return freightMember(unit,trip)&&!unit.embarked&&!unit.expeditionBoat&&unit.p===p&&
      unit.task?.type==='travel'&&unit.task.mission===trip.kind&&unit.task.target===p&&
      Boolean(unit.task.returning)===Boolean(trip.returning);
  }
  function routeParty(world, trip, party, p) {
    for (const unit of party){
      if(isFreight(trip)&&!freightMember(unit,trip))continue;
      // Returning freight does not cancel a temporary emergency or a new order.
      if(isFreight(trip)&&trip.returning&&unit.task&&unit.task.type!=='travel')continue;
      const ordered=trip.reliefSpec&&!trip.returning?orderReliefTravel(world,unit,trip,p):
        order(world,unit,'travel',p,{ mission: trip.kind, returning: trip.returning });
      if(!ordered&&isFreight(trip)&&unit.task?.type==='travel'&&unit.task.mission===trip.kind)setTask(world,unit,null);
    }
  }

  function startRouteTrip(world, source, destination, party, options, steps) {
    const trip = { id: world.nextTrip++, source: source.id, target: destination.p, dest: destination.id,
      unitIds: party.map(unit => unit.id), food: 0, steps, opened: dayOf(world), phase: 'loading', returning: false, ...options };
    for (const unit of party) unit.trip = trip.id;
    routeParty(world,trip,party,source.p);
    world.expeditions.push(trip);
  }

  // World-only governance prototype. Decide among routes the ordinary
  // economy can already fund and walk; never add a route or a unit of grain.
  function grainReliefSpec(world,leader,camp){
    if(!leader?.alive||!leader.legend||!camp?.formed||leader.camp!==camp.id||camp.leader!==leader.id||
       ageOf(world,leader)<18||!familyWalk(world.map,leader.p)||leader.hp<leader.maxHp*.65||leader.hungry||leader.inCombat||leader.marching||leader.attackTarget||
       leader.guard||leader.trip||leader.embarked||leader.expeditionBoat||leader.quarrel||
       camp.low||campInCrisis(world,camp)||!world.laws.hunger)return null;
    return root.ShanheWorldAbilities?.resolve(leader.card).find(entry=>entry.implementation==='grain-relief')??null;
  }
  function grainReliefStatus(world,leader){
    const camp=campAt(world,leader.camp),spec=leader.legend&&camp?.leader===leader.id&&
      root.ShanheWorldAbilities?.resolve(leader.card).find(entry=>entry.implementation==='grain-relief');
    if(!spec)return {eligible:false,remaining:0,trip:null};
    const trip=world.expeditions.find(t=>t.source===camp.id&&t.reliefLeader===leader.id&&
      t.reliefSpec===spec.id&&t.kind==='supply'&&t.cargo?.key==='food'&&!t.payment);
    const destination=trip&&campAt(world,trip.dest);
    return {eligible:Boolean(grainReliefSpec(world,leader,camp)),remaining:Math.max(0,(leader.brainCooldowns?.[spec.id]??0)-world.tick),trip:trip&&destination?{
      dest:destination.id,amount:trip.cargo.amount,phase:trip.returning?(trip.reliefDelivered?'已交粮·返程':trip.loaded?'携粮返程':'未装粮返程'):
        trip.loaded?'已装粮·在途':'已安排·待装粮',courier:trip.unitIds.find(id=>{const person=personAt(world,id);return freightMember(person,trip);})??null
    }:null};
  }

  function supplyDay(world) {
    const day = dayOf(world);
    const camps = world.camps.filter(camp => camp.formed && tribeOf(world,camp).level >= 2)
      .map(camp => {
        const people = members(world,camp);
        return { camp, people, need: rationNeed(world,people) };
      }).filter(item => item.people.length);
    for (const source of camps) {
      if (source.people.length < 4 || (source.camp.nextRouteDay ?? 0) > day ||
          world.expeditions.some(trip => trip.source === source.camp.id)) continue;
      const couriers = source.people.filter(unit => civilianCourierReady(world,unit,source.camp));
      const courier = couriers.find(unit => !personAt(world,unit.spouse)?.alive) ??
        couriers.find(unit => !unit.task || unit.task.type === 'rest') ?? couriers[0];
      const leader=personAt(world,source.camp.leader),spec=grainReliefSpec(world,leader,source.camp);
      const reliefReady=spec&&!(leader.brainCooldowns?.[spec.id]>world.tick);
      let search = null, candidate = null, relief = null, reliefRoute=null;
      for (const destination of camps) {
        const limit = source.camp.tribe === destination.camp.tribe ? 48 : 68;
        if (source === destination || distance(source.camp.p,destination.camp.p) > limit ||
            world.expeditions.some(trip => trip.dest === destination.camp.id && !trip.returning ||
              trip.source === destination.camp.id && trip.dest === source.camp.id)) continue;
        const group = householdFor(world,source,destination);
        const shipment = group || !courier ? null : chooseShipment(world,source,destination);
        if (!group && !shipment) continue;
        search ??= cachedTerrainRoute(supplyRoutes,world.map,source.camp.p,68,isWalkable,24);
        const steps = search.steps[destination.camp.p];
        if (steps < 0 || steps > limit) continue;
        const score = (group ? 130 : shipment.cargo.priority * 24) - steps;
        if (!candidate || score > candidate.score) candidate = { destination, group, shipment, steps, score };
        if(reliefReady && !group && shipment?.cargo.key==='food'&&!shipment.payment&&
           destination.camp.low&&destination.camp.store.food<destination.need&&
           !campInCrisis(world,destination.camp)){
          // A bounded safe land route must really be available at planning.
          reliefRoute??=routes(world.map,source.camp.p,68,null,safeWalk);
          const safeSteps=reliefRoute.steps[destination.camp.p];
          if(safeSteps>=0&&safeSteps<=limit){
            const ratio=destination.camp.store.food/destination.need;
            if(!relief||ratio<relief.ratio||ratio===relief.ratio&&safeSteps<relief.steps)
              relief={destination,group,shipment,steps:safeSteps,score,ratio};
          }
        }
      }
      if (!candidate) continue;
      // A pending household reunion is not displaced. The prototype only
      // changes a freight decision when there is a different, real urgent route.
      const specialized=relief&&!candidate.group&&relief.destination!==candidate.destination;
      if(specialized)candidate=relief;
      const { destination, group, shipment, steps } = candidate;
      const options = group ? { kind: 'household' } : { kind: shipment.payment ? 'exchange' : 'supply', ...shipment };
      if(specialized){options.reliefLeader=leader.id;options.reliefSpec=spec.id;}
      const convoy=shipment?.cargo.key==='food' && shipment.cargo.amount>20;
      const party=group??[courier,...(convoy?couriers.filter(unit=>unit!==courier).slice(0,2):[])];
      if(convoy)options.cargo={...options.cargo,amount:Math.min(options.cargo.amount,party.length*30)};
      startRouteTrip(world,source.camp,destination.camp,party,options,steps);
      source.camp.nextRouteDay = day + (group?22:convoy?6:10);
    }
  }

  function noteDelivery(world, source, destination, trip, count) {
    const kind = trip.kind === 'exchange' ? '易货' : '补给';
    world.milestones.deliveries = (world.milestones.deliveries ?? 0) + 1;
    if (trip.kind === 'exchange') world.milestones.exchanges = (world.milestones.exchanges ?? 0) + 1;
    if (trip.fordTrade) {
      const ford = world.ford;
      ford.trades++;
      ford.stage = 'market';
      ford.path = [source.p,...pathFrom(routes(world.map,source.p,68,destination.p),source.p,destination.p)];
      if (ford.trades === 1) log(world,'渡口',source.name + '与' + destination.name + '首次在渡口易货，商路开通。',ford.p,trip.unitIds[0]);
    }
    for (const [camp, other] of [[destination,source],[source,destination]]) {
      camp.routeDeliveries = (camp.routeDeliveries ?? []).filter(day => day > dayOf(world) - 24);
      camp.routeDeliveries.push(dayOf(world));
      camp.lastRouteContact = { camp: other.id, day: dayOf(world), kind, resource: trip.cargo.key, amount: count };
    }
    if (source.tribe !== destination.tribe) {
      const tribes = [source.tribe,destination.tribe].sort((a,b) => a-b);
      const key = tribes.join(':');
      const pair = world.relations[key] ??= { tribes, tension: 0, highDays: 0, peaceful: 0 };
      pair.tension = Math.max(0,pair.tension - 8);
      (pair.delivered ??= {})[source.tribe] = dayOf(world);
    }
    return kind;
  }

  function returnRouteTrip(world, trip, party, source) {
    trip.returning = true;
    trip.phase = 'travel';
    routeParty(world,trip,party,source.p);
    return true;
  }

  function finishRouteTrip(world, trip, party, source, destination) {
    destination.store.food += trip.food;
    for (const unit of party) {
      unit.trip = null;
      if (destination.id !== source.id) join(world,unit,destination);
      else setTask(world,unit,null);
    }
  }

  function updateRouteTrip(world, trip, source, party) {
    const destination = campAt(world,trip.dest);
    const exchange = trip.kind === 'exchange';
    if (!party.length) {
      if (trip.loaded || trip.reply) log(world,'行旅',source.name + '的行旅队未能返回，途中物资已失落。',trip.lastAt ?? source.p);
      return false;
    }
    trip.lastAt = party[0].p;
    if(isFreight(trip)){
      const goal=trip.returning||trip.phase==='loading'?source.p:destination?.p;
      // A legitimate old/mismatched travel task must target the current leg;
      // no teleport or completion by merely standing on a warehouse tile.
      if(goal!=null)for(const member of party){
        const task=member.task;
        if(task?.type==='travel'&&(!task.mission||task.mission===trip.kind)&&
           (task.target!==goal||task.mission!==trip.kind||Boolean(task.returning)!==Boolean(trip.returning)))
          routeParty(world,trip,[member],goal);
      }
    }
    if (trip.returning) {
      if (!party.every(unit => isFreight(trip)?freightArrived(unit,trip,source.p):unit.p===source.p)) return true;
      if (trip.loaded && trip.cargo) source.store[trip.cargo.key] += trip.cargo.amount;
      if (trip.reply) {
        source.store[trip.reply.key] += trip.reply.amount;
        log(world,'易货',source.name + '的行旅带回了 ' + trip.reply.amount + ' 份' + SUPPLY_LABELS[trip.reply.key] + '。',source.p,party[0].id);
      }
      finishRouteTrip(world,trip,party,source,source);
      return false;
    }

    const residents = destination ? members(world,destination) : [];
    const allowed = Boolean(destination?.formed && residents.length &&
      (trip.kind === 'household' ? source.tribe === destination.tribe &&
        beds(world,destination) >= residents.length + party.length :
        trip.fordTrade ? !fordClosed(world.ford) && source.tribe !== destination.tribe : canSupply(world,source,destination,exchange)) &&
      (!trip.reliefSpec || sandbox.landConnected(world,source.p,destination.p)));
    if (trip.phase === 'loading') {
      // A planned, not-yet-loaded freight trip has no cargo to return.
      // If an assigned member has since been injured, called to arms or moved,
      // release the reservation without overwriting urgent tasks or spending food.
      if(!trip.loaded && trip.kind!=='household' &&
         (party.length!==trip.unitIds.length||party.some(unit=>unit.trip!==trip.id||!civilianCourierReady(world,unit,source,true)))){
        for(const unit of party)if(unit.trip===trip.id){
          releaseFreightMember(world,unit,trip);
        }
        return false;
      }
      if (!party.every(unit => isFreight(trip)?freightArrived(unit,trip,source.p):unit.p===source.p) && dayOf(world) - trip.opened < 10) return true;
      const food = Math.ceil(party.length * (2 + trip.steps / DAY * 2.6));
      const reserve = rationNeed(world,members(world,source)) * 2;
      const cargo = trip.cargo;
      const foodCargo = cargo?.key === 'food' ? cargo.amount : 0;
      if (!allowed || trip.reliefSpec&&routes(world.map,source.p,68,destination?.p,safeWalk).steps[destination?.p]<0 ||
          source.store.food < reserve + food + foodCargo ||
          cargo && availableStock(world,source,cargo.key) < cargo.amount ||
          !party.every(unit => isFreight(trip)?freightArrived(unit,trip,source.p):unit.p===source.p)) return returnRouteTrip(world,trip,party,source);
      source.store.food -= food;
      trip.food = food;
      trip.provisioned = true;
      if (cargo) source.store[cargo.key] -= cargo.amount;
      trip.loaded = true;
      if(trip.reliefSpec){
        const organizer=personAt(world,trip.reliefLeader),spec=grainReliefSpec(world,organizer,source);
        if(spec?.id===trip.reliefSpec)(organizer.brainCooldowns??={})[spec.id]=world.tick+spec.cooldown;
      }
      trip.phase = 'travel';
      routeParty(world,trip,party,destination.p);
      log(world,'行旅',trip.kind === 'household' ? source.name + '的一户居民启程迁往' + destination.name + '。' :
        source.name + '派人把' + SUPPLY_LABELS[cargo.key] + '运往' + destination.name + '。',source.p,party[0].id);
      return true;
    }

    if(isFreight(trip)&&!trip.loaded)return returnRouteTrip(world,trip,party,source);
    if (!allowed) {
      log(world,'返程','通往' + (destination?.name ?? '原目的地') + '的行旅已中止，队伍携带余货返回。',party[0].p,party[0].id);
      return returnRouteTrip(world,trip,party,source);
    }
    if (!party.every(unit => isFreight(trip)?freightArrived(unit,trip,destination.p):unit.p===destination.p)) return true;
    if (trip.kind === 'household') {
      world.milestones.households = (world.milestones.households ?? 0) + 1;
      finishRouteTrip(world,trip,party,source,destination);
      log(world,'迁居',party.length + ' 名家人在' + destination.name + '安顿下来。',destination.p,party[0].id);
      return false;
    }
    const paymentStock=exchange && (trip.fordTrade?destination.store[trip.payment.key]:availableStock(world,destination,trip.payment.key));
    if (exchange && paymentStock < trip.payment.amount) {
      log(world,'易货',destination.name + '的回程货物不足，行旅带着原货返回。',destination.p,party[0].id);
      return returnRouteTrip(world,trip,party,source);
    }
    destination.store[trip.cargo.key] += trip.cargo.amount;
    if(trip.reliefSpec){
      trip.reliefDelivered=true;
      const organizer=personAt(world,trip.reliefLeader);
      if(organizer?.alive&&organizer.camp===source.id&&source.leader===organizer.id&&
         root.ShanheWorldAbilities?.resolve(organizer.card).some(spec=>spec.id===trip.reliefSpec&&spec.implementation==='grain-relief')){
        noteWork(world,organizer,'救荒粮队实际入仓 '+trip.cargo.amount+' 份粮。',destination.p);
        log(world,'救荒',organizer.card.name+'调度的粮队已在'+destination.name+'实际交粮。',destination.p,organizer.id);
      }
    }
    if (exchange) {
      destination.store[trip.payment.key] -= trip.payment.amount;
      trip.reply = trip.payment;
    }
    trip.loaded = false;
    const kind = noteDelivery(world,source,destination,trip,trip.cargo.amount);
    log(world,kind,destination.name + '收到' + source.name + '送来的 ' + trip.cargo.amount + ' 份' + SUPPLY_LABELS[trip.cargo.key] + '。',destination.p,party[0].id);
    return returnRouteTrip(world,trip,party,source);
  }

  function routeReport(world) {
    return world.expeditions.filter(trip => trip.dest).map(trip => ({
      source: trip.source, destination: trip.dest, unit: trip.unitIds.find(id => isFreight(trip)?freightMember(personAt(world,id),trip):personAt(world,id)?.alive),
      phase: trip.returning ? '返程' : trip.phase === 'loading' ? '集结' : '在途',
      label: trip.kind === 'household' ? '迁户' : (trip.kind === 'exchange' ? '易货' : '补给') +
        ' · ' + (trip.returning && trip.reply ? SUPPLY_LABELS[trip.reply.key] : SUPPLY_LABELS[trip.cargo.key])
    }));
  }

  function updateTrips(world) {
    const remaining = [];
    for (const trip of world.expeditions) {
      const source = campAt(world, trip.source);
      let party = trip.unitIds.map(id => personAt(world, id)).filter(unit => unit?.alive);
      if(isFreight(trip)){
        const assigned=party;
        party=assigned.filter(unit=>source&&freightMember(unit,trip));
        for(const unit of assigned)if(!party.includes(unit))releaseFreightMember(world,unit,trip);
        // Loading is an all-or-nothing reservation. Only after real departure
        // may surviving members take custody of the party's remaining manifest.
        if(trip.phase!=='loading')trip.unitIds=party.map(unit=>unit.id);
      }
      if (source && trip.dest) {
        if (updateRouteTrip(world,trip,source,party)) remaining.push(trip);
        continue;
      }
      if (!source || !party.length) continue;
      const targetOccupied = treeAltarContains(world,trip.target) ||
        world.camps.some(camp => distance(camp.p,trip.target) < 10 && members(world,camp).length);
      const arrived = party.every(unit => unit.p === trip.target);
      const travelLeft = Math.max(...party.map(unit => (unit.task?.path.length ?? 0) - (unit.task?.cursor ?? 0)));
      if (!trip.returning && (!world.laws.expansion || targetOccupied || !arrived && trip.food < party.length * (travelLeft / DAY * 1.3 + 1))) {
        trip.returning = true;
        for (const unit of party) order(world, unit, 'travel', source.p);
        log(world, '返程', `${source.name}的拓荒队改为返回补给。`, party[0].p);
      }
      if (party.every(unit => unit.p === (trip.returning ? source.p : trip.target))) {
        const destination = trip.returning ? source : makeCamp(world, trip.target, source.tribe);
        destination.store.food += trip.returning ? trip.food : Math.max(trip.food, party.length * 4);
        if (trip.returning) {
          destination.store.wood += trip.wood ?? 0;
        } else {
          destination.store.wood += Math.max(10, trip.wood ?? 0);
          destination.formed = true;
          destination.founder = party[0].id;
          destination.leader = party[0].id;
          world.milestones.camps++;
        }
        for (const unit of party) { unit.trip = null; join(world, unit, destination); }
        if (!trip.returning) {
          sandbox?.updateZones(world);
          world.milestones.trips++;
          log(world, '拓荒', `${source.name}的拓荒队建立分城${destination.name}。`, destination.p, destination.leader);
        }
      } else remaining.push(trip);
    }
    world.expeditions = remaining;
  }

  function cancelExpansion(world) {
    for(const camp of world.camps) {
      camp.survey=null;
      camp.lastSurvey=null;
    }
    for(const unit of world.units) if(['scout','reportSurvey','pioneer','claim_land'].includes(unit.task?.type))interrupt(world,unit);
    for(const trip of world.expeditions) {
      if(trip.dest || trip.returning)continue;
      const source=campAt(world,trip.source);
      if(!source)continue;
      trip.returning=true;
      for(const id of trip.unitIds){
        const unit=personAt(world,id);
        if(unit?.alive && !order(world,unit,'travel',source.p))interrupt(world,unit);
      }
    }
  }

  function renewStocks(world, onRecovered = null) {
    if(!world.laws.vegetationGrowth)return;
    const { tiles, stock, resource, capacity, fire, burnt, road } = world.map;
    const stages = world.map.treeStage ??= new Uint8Array(stock.length);
    const ages = treeGrowthAge(world.map);
    let builtTiles = null;
    for (let p = 0; p < stock.length; p++) {
      let stage = stages[p];
      if (!stage && tiles[p]===T.forest && resource[p]===RESOURCE.wood && stock[p]===0 &&
          !road[p] && !fire?.[p] && !burnt?.[p] && !treeAltarContains(world,p)){
        stage=stages[p]=1;
        ages[p]=0;
        sandbox.dirty(world,p);
      }
      if (stage > 0) {
        if (tiles[p] !== T.forest || road[p] || fire?.[p] || burnt?.[p]) {
          stages[p] = 0; ages[p] = 0;
          sandbox.dirty(world, p);
          continue;
        }
        if (!builtTiles) {
          builtTiles = new Set(world.ruins.map(r => r.p));
          for (const c of world.camps) {
            builtTiles.add(c.p);
            if (c.project) builtTiles.add(c.project.p);
            for (const b of c.buildings) builtTiles.add(b.p);
          }
        }
        if (builtTiles.has(p) || treeAltarContains(world,p)) {
          stages[p] = 0; ages[p] = 0;
          sandbox.dirty(world, p);
          continue;
        }
        const age = ++ages[p];
        if (stage === 1) {
          const sproutNeed = 18 + Math.floor(hash(world.seed + p * 31) * 9);
          if (age >= sproutNeed) {
            stages[p] = 2; ages[p] = 0;
            sandbox.dirty(world, p);
          }
        } else if (stage === 2) {
          const matureNeed = 20 + Math.floor(hash(world.seed + p * 53) * 9);
          if (age >= matureNeed) {
            stages[p] = 0; ages[p] = 0;
            const before = stock[p];
            stock[p] = capacity[p];
            sandbox.dirty(world, p);
            if (p >= WIDTH) sandbox.dirty(world, p - WIDTH);
            if (onRecovered && before < .65 && stock[p] >= .65) onRecovered(p);
          }
        }
        continue;
      }
      const kind = resource[p];
      if (kind !== RESOURCE.food || stock[p]>=capacity[p] || fire?.[p] || burnt?.[p]) continue;
      const before = stock[p];
      stock[p] = Math.min(capacity[p], before + 1.45);
      if(stock[p]!==before)sandbox.dirty(world,p);
      if (onRecovered && before < .65 && stock[p] >= .65) onRecovered(p);
    }
  }

  const isFarmCenter = b => b.type==='windmill' || b.type==='granary';

  function growFields(world, camp, people) {
    const millGrowth = people.length>=40 ? 5.3 : 4.9;
    const irrigation = people.some(unit => !unit.trip && !unit.guard && ageOf(world,unit) >= 18 && has(unit,'渠田传习'));
    const centers=camp.buildings.filter(isFarmCenter);
    for (const building of camp.buildings) if (building.type === 'field') {
      if (!centers.some(center=>center.p===building.mill)) {
        const alternative=centers.find(center=>distance(center.p,building.p)<=5);
        if (alternative) building.mill=alternative.p;
        else if (building.mill!=null) {
          building.fallowDays=(building.fallowDays ?? 0)+1;
          building.crop=Math.max(0,(building.crop ?? 0)-2.4);
          continue;
        }
      }
      if (building.fallowDays) delete building.fallowDays;
      building.crop = Math.min(building.mill!=null?16:22,(building.crop ?? 0) + (building.mill!=null?millGrowth:4.3) * (irrigation ? 1.25 : 1));
    }
  }

  function produceVillage(world,camp,people) {
    const mill=camp.buildings.find(b=>b.type==='windmill');
    if (mill || buildingCount(camp,'hall') || buildingCount(camp,'workshop')) {
      const flour=Math.min(camp.foods.wheat*.77,mill?.tier>=2?Math.max(32,people.length*.55):mill?24:10,
        Math.max(0,(rationNeed(world,people)*12-camp.foods.bread)*.5));
      camp.foods.wheat-=flour;
      camp.foods.bread+=flour*2;
    }
    if (dayOf(world)%3===0 && buildingCount(camp,'well')) for (const person of people)
      if (!person.trip && !person.embarked) person.mood=clamp(person.mood+1,-100,100);
  }

  function feedCamp(world, camp, people, portion = 1) {
    granaryRelease(world,camp,people,portion);
    const daily = camp.today;
    for (const unit of people) {
      const base = baseline(world, unit) * portion, extra = base * 0.3 * (unit.outsideTicks / DAY);
      const found = unit.trip==null ? null : world.expeditions.find(item => item.id === unit.trip);
      const trip=isFreight(found)&&!freightMember(unit,found)?null:found;
      const consumption = base + extra;
      const provisions = trip && (!trip.dest || trip.provisioned) ? trip : unit.guard;
      const available = provisions ? provisions.food : camp.store.food;
      const eaten = Math.min(available, consumption);
      let frugal=false;
      if (provisions) provisions.food -= eaten;
      else frugal=eatFood(camp,eaten,unit);
      daily.usual += Math.min(base, eaten); daily.extra += Math.max(0, eaten - base);
      if (eaten >= consumption*.83) {
        const chose=showFrugalMeal(world,unit,camp,frugal&&eaten>=consumption-1e-9);
        if (unit.hungry>0) {
          moodEvent(world,unit,8,chose?frugalMealThought:'吃饱了','happy');
          unit.hp=Math.min(unit.maxHp,unit.hp+3);
        } else if(chose) {
          unit.thought=frugalMealThought;unit.thoughtUntil=world.tick+3;
        }
        unit.hungry=Math.max(0,unit.hungry-2);
      } else {
        unit.hungry++;
        moodEvent(world,unit,-10,'肚子饿了','sad');
      }
      unit.outsideTicks = 0;
    }
    camp.last = daily; camp.today = { gain: 0, usual: 0, extra: 0 };
  }

  function reassignFoodWorkers(world,camp,people,need) {
    const crew=foundationCrew(world,camp,people,need);
    for (const unit of crew) {
      const task=unit.task;
      if (unit.cargo || task?.type==='eat' || task?.type==='extinguish' || foundationTask(task)) continue;
      bindJob(world,unit,camp,people,need);
      if (camp.project && assignBuilding(world,unit,camp,people) || gatherSpot(world,unit,camp,RESOURCE.wood))
        unit.pausedWood=null;
    }
    const supplying=people.filter(unit=>unit.task?.kind===RESOURCE.food || unit.task?.type==='hunt' || unit.cargoKind===RESOURCE.food).length;
    const allowance=people.length>=40?Math.ceil(people.length/8):people.length;
    let replacements=Math.ceil(people.length*.65)-supplying, attempts=0;
    const start=people.length>=40?world.tick%people.length:0;
    for(let i=0;i<people.length && replacements>0 && attempts<allowance;i++) {
      const unit=people[(start+i)%people.length];
      const task=unit.task;
      if(crew.includes(unit) || unit.id===camp.leader || unit.militia || unit.trip || unit.guard || unit.inCombat || unit.marching ||
          unit.cargo || !task || ageOf(world,unit)<18 || task.kind===RESOURCE.food ||
          !lifeTasks.has(task.type) && !['gather','helpWood'].includes(task.type)) continue;
      attempts++;
      if(!assignFood(world,unit,camp,'聚落告急，暂停原工作补粮',need)) continue;
      replacements--;
      if(task.kind===RESOURCE.wood){
        unit.pausedWood=true;
        noteWork(world,unit,'聚落缺粮，暂停伐木，改去找粮。',unit.p);
      }
    }
  }

  function finishDay(world) {
    for (const camp of world.camps) {
      const people = members(world, camp);
      if (!people.length) continue;
      const need = rationNeed(world,people);
      growFields(world,camp,people);
      produceVillage(world,camp,people);
      if (world.laws.hunger) feedCamp(world,camp,people);
      const shortage = world.laws.hunger && camp.store.food < need * 0.38;
      if (shortage && !camp.low && camp.formed && dayOf(world) > 8) log(world, '粮食', `${camp.name}的余粮吃紧，居民优先寻找食物。`, camp.p);
      camp.low = shortage;
      if (shortage && camp.formed) reassignFoodWorkers(world,camp,people,need);
      const needsLeader = !leaderOf(world,camp);
      const adults = !camp.formed || needsLeader ? people.filter(unit =>
        !unit.embarked && ageOf(world,unit) >= 18 && dayOf(world) > unit.joinedDay) : noMembers;
      if (!camp.formed && adults.length >= 2 && camp.deposits >= 2) {
        camp.formed = true;
        clearCampForest(world,camp);
        camp.founder = adults[0].id;
        world.milestones.camps++;
        log(world, '定居', `${camp.name}成立，${people.length} 名居民开始共同生活。`, camp.p);
      }
      if (camp.formed && needsLeader) {
        const leader = adults.filter(unit => !unit.trip).sort((a,b) => b.renown - a.renown || a.id - b.id)[0];
        if (leader) { camp.leader = leader.id; interrupt(world,leader); if(tribeOf(world,camp).seat===camp.id)moodEvent(world,leader,45,'登基称王','happy'); log(world, '领袖', `${leader.card.name}成为${camp.name}的领袖。`, camp.p, leader.id); }
      }
      if (camp.formed && world.laws.reproduction) families(world, camp, people, need);
      const residents = members(world, camp);
      assignHomes(world, camp, residents);
      let sheltered=0;
      for (const unit of residents) {
        if (unit.home!==null) sheltered++;
        if (!unit.trip && !unit.guard && !unit.embarked) {
          if (unit.home==null && !unit.withoutShelter) moodEvent(world,unit,-15,'今晚没有住处','sad');
          unit.withoutShelter=unit.home==null;
        }
      }
      const secure = camp.formed && sheltered >= Math.ceil(residents.length * 0.8) && camp.store.food >= need * 1.5;
      camp.stableDays = secure ? camp.stableDays + 1 : 0;
      if (tribeOf(world,camp).level === 4 && tribeOf(world,camp).seat === camp.id) {
        const equipped = (camp.store.fittings ?? 0) >= 3 && tribePopulation(world,camp.tribe).filter(unit => ageOf(world,unit) >= 18).length >= 8;
        camp.watchDays = equipped && camp.store.food >= need * 2 ? (camp.watchDays ?? 0) + 1 : 0;
      }
      upgradeTribe(world,camp,residents);
      if (!world.dayWorkStagger || residents.length<8) {
        const day=dayOf(world);
        if ((day+camp.id)%2===0 || camp.ironSite==null) prospectIron(world,camp,residents);
        updateProject(world,camp,people,need);
        staffCamp(world,camp,residents);
        if ((day+camp.id)%2===0 || camp.survey) departure(world,camp,people,need);
      } else {
        camp.planningDay=dayOf(world);
        camp.planningPhase=residents.length>=40?6:camp.id%2?2:4;
        staffCamp(world,camp,residents);
      }
    }
    for (const unit of world.units) {
      if (!unit.alive) continue;
      if (!world.laws.hunger) unit.hungry = 0;
      if (world.laws.hunger && unit.hungry >= 4) unit.hp -= 2.8 + (unit.hungry - 4) * 0.2;
      else if (unit.hp < unit.maxHp) unit.hp = Math.min(unit.maxHp, unit.hp + (has(unit,'孤军冒进') && !support(world,unit) ? 0.6 : 1.2));
      if (unit.hp > 0 && (!world.laws.oldAge || ageOf(world, unit) < unit.ageLimit)) continue;
      killUnit(world,unit,'逝世',unit.hp <= 0 ? '因长期缺粮去世' : '走完了一生。');
    }
  }

  function killUnit(world,unit,type,reason,killer=null,commandContext=null) {
    if (!unit.alive) return false;
    unit.deathAge = ageOf(world,unit);
    unit.diedDay = dayOf(world);
    const wasLeader = campAt(world,unit.camp)?.leader === unit.id;
    unit.alive = false;
    const deadKey = historicalKeyOf(unit.card);
    if (deadKey) {
      const econ = ensureEconomy(world);
      econ.reincarnations[deadKey] = Math.max(econ.reincarnations[deadKey] ?? 0, unit.card.reincarnation ?? 1);
    }
    membersChanged(world);
    unit.insideBuilding=null;
    unit.hp = 0;
    const camp = campAt(world,unit.camp);
    if (camp?.project?.worker === unit.id) releaseBuilder(camp,unit);
    setTask(world,unit,null);
    unit.attackTarget = null;
    unit.quarrel = null;
    const friend=personAt(world,unit.bestFriend), spouse=personAt(world,unit.spouse);
    if(friend?.alive && friend.bestFriend===unit.id){
      friend.bestFriend=null;
      moodEvent(world,friend,-25,'失去了一位挚友','sad');
    }
    unit.bestFriend=null;
    if(spouse?.alive) moodEvent(world,spouse,-45,'失去了伴侣','sad');
    for(const parent of unit.parents ?? []) moodEvent(world,personAt(world,parent),-55,'失去了孩子','sad');
    world.milestones.deaths++;
    const K=kingdoms;
    if (killer?.alive && killer.id && killer !== unit) {
      killer.kills = (killer.kills ?? 0) + 1;
      if (killer.gear.weapon) killer.gear.weapon.kills++;
      const aState = loadAchState();
      if (killer.kills > aState.stats.maxKills) {
        aState.stats.maxKills = killer.kills;
        if (!evaluateAchievements()) saveAchState();
      }
      K.gainXP(world,killer,25+(unit.level??1)*6+(wasLeader || unit.legend?30:0));
    }
    K.onDeath(world,unit,killer,commandContext);
    K.inheritEquipment(world,unit,killer,type==='阵亡');
    log(world,type,unit.card.name + reason,unit.p,unit.id,wasLeader);
    if (wasLeader && camp?.formed) K.succession(world,camp,unit);
    if (killer?.favorite) log(world,'战绩',killer.card.name + '击败了' + unit.card.name + '。',unit.p,killer.id);
    return true;
  }

  function pruneDeadUnits(world) {
    const day = dayOf(world);
    const before = world.units.length;
    const kept = world.units.filter(unit => unit.alive || unit.favorite || unit.legend || (day - (unit.diedDay ?? 0)) < 20);
    if (kept.length === before) return 0;
    world.units = kept;
    membersChanged(world);
    const aliveIds = new Set(kept.filter(u => u.alive).map(u => u.id));
    if (Array.isArray(world.pairs)) {
      world.pairs = world.pairs.filter(pair => aliveIds.has(pair.mother) && aliveIds.has(pair.father));
    }
    return before - kept.length;
  }

  function releaseBuilder(camp,unit) {
    const build = camp.project;
    build.worker = null;
    if(build.materials&&!(build.progress>0)&&unit.task?.type==='build'&&
        unit.task.target===build.p&&unit.task.carryMaterials){
      // No construction has occurred; interrupted transport releases exactly
      // the reserved recipe. Never refund a delivered or begun project.
      refundProject(camp,build);
      return;
    }
    if (!unit.task?.materials || build.materials) return;
    const costs = recipe(build);
    camp.store.wood += costs.cost;
    if (costs.stone) camp.store.stone += costs.stone;
    if (costs.iron) camp.store.iron += costs.iron;
  }

  function dispatchBorderGuard(world, seat, relation, target) {
    const { camp, people } = seat;
    const adults = people.filter(unit => ageOf(world,unit) >= 18);
    const reserve = people.reduce((total,unit) => total + baseline(world,unit),0) * 2;
    const route = routes(world.map,camp.p,40,target).steps[target];
    if (route < 0) return;
    const isFord=relation===FORD_GUARD,isFruit=relation.startsWith('fruit:');
    const rations=(isFord?13:6)+Math.ceil(route / DAY * (isFord?3.15:2.6));
    const candidates = adults.filter(unit => unit.id !== camp.leader && !unit.trip && !unit.guard && !unit.cargo &&
      unit.hp > unit.maxHp * .75 && (!(isFruit||isFord)||canTravel(unit)&&!unit.inCombat&&!unit.marching&&!unit.attackTarget&&!unit.quarrel&&unit.insideBuilding==null&&!unit.carryMaterials&&
        !['extinguish','aidWounded','withdraw','flee','repair','assistBuild'].includes(unit.task?.type)&&(!unit.militia||!camp.army||camp.army.stage==='patrol')) && (relation === FORD_GUARD
        ? canTravel(unit) && unit.task?.kind !== RESOURCE.food && unit.task?.type !== 'craft'
        : (!unit.task || lifeTasks.has(unit.task.type)) || unit.militia &&
          camp.project?.worker !== unit.id && !['build','pickup','assistBuild','repair','craft','forge','forgeHaul','equip','returnTool'].includes(unit.task?.type)));
    candidates.sort((a,b) => Number(Boolean(b.militia)) - Number(Boolean(a.militia)) || b.attrs[0] - a.attrs[0] || a.id - b.id);
    const limit = Math.min(3,Math.floor(adults.length / 4));
    const present = adults.filter(unit => unit.guard?.conflict === relation && !unit.guard.returning).length;
    let dispatched = 0;
    for (const unit of candidates.slice(0,Math.max(0,limit - present))) {
      const slot = limit > 1 ? ringSlot(world, target, present + dispatched, limit, 1, 2) : target;
      if (camp.store.food - rations < reserve || !(order(world,unit,'guard',slot) || slot !== target && order(world,unit,'guard',target))) continue;
      dispatched++;
      camp.store.food -= rations;
      unit.guard = { food: rations, returning: false, conflict: relation, target, returnFood: Math.ceil(route / DAY * 1.3) + 1 };
    }
  }

  function fordExchange(world, west, east, day) {
    const ford = world.ford;
    const source = west.camp, destination = east.camp;
    if (day < (ford.nextTrade ?? 0) || world.expeditions.some(trip => trip.source === source.id || trip.fordTrade)) return;
    const steps = routes(world.map,source.p,68,destination.p).steps[destination.p];
    if (steps < 0) return;
    const provisions = Math.ceil(2 + steps / DAY * 2.6);
    if (availableStock(world,source,'food') < 5 || source.store.food < rationNeed(world,west.people) * 2 + provisions + 5 ||
        availableStock(world,destination,'wood') < 3) return;
    const courier = west.people.find(unit => civilianCourierReady(world,unit,source));
    if (!courier) return;
    startRouteTrip(world,source,destination,[courier],{ kind:'exchange', fordTrade:true,
      cargo:{ key:'food', amount:5 }, payment:{ key:'wood', amount:3 } },steps);
    ford.nextTrade = day + 14;
  }

  function fordSeats(world){
    const ford=world.ford;if(!ford)return [];
    return activeSeats(world).filter(seat=>distance(seat.camp.p,ford.p)<=26&&seat.people.length>=4);
  }
  function fordSides(world,seats=fordSeats(world)){
    const ids=world.ford?.stage==='dispute'?world.ford.disputeSides:null;
    const eligible=Array.isArray(ids)&&ids.length===2?seats.filter(x=>ids.includes(x.id)):seats;
    return [eligible.find(seat=>xOf(seat.camp.p)<60),eligible.find(seat=>xOf(seat.camp.p)>60)];
  }
  function fordFriends(west,east){return !!(west?.tribe.alliance&&west.tribe.alliance===east?.tribe.alliance);}
  function fordSiteGuards(world,people=aliveUnits(world),sides=fordSides(world)){
    const ford=world.ford;if(!ford||!safeWalk(world.map,ford.p))return [];
    const allowed=new Set(sides.filter(Boolean).map(x=>x.id));let local=null;
    return people.filter(unit=>{
      const g=unit.guard;if(!unit.alive||g?.conflict!==FORD_GUARD||g.returning||g.target!==ford.p||!(g.food>g.returnFood))return false;
      const camp=campAt(world,unit.camp);
      if(!camp?.formed||!allowed.has(camp.tribe)||ageOf(world,unit)<18||unit.hp<unit.maxHp*.55||
        unit.embarked||unit.expeditionBoat||unit.trip||unit.quarrel||unit.attackTarget||unit.insideBuilding!=null||
        unit.task?.type!=='guard'||distance(unit.p,ford.p)>6||!safeWalk(world.map,unit.p))return false;
      local??=shortSiteSteps(world,ford.p,true);
      return local.has(unit.p);
    }).map(unit=>({unit,tribe:unitTribe(world,unit),side:unitTribe(world,unit),contest:FORD_GUARD,anchor:ford.p,
      atSite:distance(unit.p,ford.p)<=2&&local.get(unit.p)<=3}));
  }
  function fordBattleParticipants(world,people=aliveUnits(world)){
    const ford=world.ford;if(!world.laws.diplomacy||ford?.stage!=='dispute'||dayOf(world)>=ford.until)return [];
    const sides=fordSides(world);if(!sides.every(Boolean)||fordFriends(...sides))return [];
    return fordSiteGuards(world,people,sides);
  }

  function fordDay(world) {
    const ford = world.ford, day = dayOf(world);
    const seats=fordSeats(world);
    const [west,east]=fordSides(world,seats);
    const both = Boolean(west && east);
    const guards = world.units.filter(unit => unit.alive && unit.guard?.conflict === FORD_GUARD && !unit.guard.returning);
    for (const unit of guards) if (unit.hp<unit.maxHp*.55||unit.guard.food <= unit.guard.returnFood || ['market','truce'].includes(ford.stage)) returnGuard(world,unit);
    const presence=fordSiteGuards(world,guards,[west,east]),present=presence.filter(x=>x.atSite).map(x=>x.unit);
    const owner = seats.find(seat => seat.id === ford.owner);
    if (!owner) ford.owner = null;
    if (ford.stage === 'truce') {
      if (day < ford.until) return;
      ford.stage = 'neutral';
      log(world,'渡口','停战封渡期结束，两岸可重新派出商队。',ford.p);
    }
    // An actual alliance cannot turn provisions into a compulsory fight.
    if(both&&fordFriends(west,east)&&['held','dispute'].includes(ford.stage)){
      ford.stage='neutral';ford.owner=null;delete ford.disputeSides;
      for(const unit of guards)if(!unit.guard.returning)returnGuard(world,unit);
      log(world,'渡口','两岸已结盟，取消渡口争夺并恢复商路。',ford.p);
      fordExchange(world,west,east,day);return;
    }
    if (ford.stage === 'dispute') {
      if (both && day < ford.until) {
        if(!Array.isArray(ford.disputeSides))ford.disputeSides=[west.id,east.id];
        dispatchBorderGuard(world,west,FORD_GUARD,ford.p);
        dispatchBorderGuard(world,east,FORD_GUARD,ford.p);
        return;
      }
      const held=new Set(presence.filter(x=>x.atSite).map(x=>x.side));
      const nearby=new Set(presence.map(x=>x.side)),stillContested=nearby.size>1;
      const winner=!stillContested&&held.size===1?[...held][0]:null;
      // A timed truce is not a simulated victory. If both forces still
      // contest the site, preserve only a genuinely still-held old title.
      ford.owner=winner??(stillContested&&held.has(ford.owner)?ford.owner:null);
      ford.stage='truce';ford.until=day+20;delete ford.disputeSides;
      const note=winner!=null?tribeName(world,winner)+'取得渡口管辖，两岸停战并封渡二十日。':
        stillContested?'双方仍相持，未决出新的渡口管辖，两岸停战并封渡二十日。':
        '守卫撤离，两岸停战并封渡二十日。';
      log(world,'渡口',note,ford.p);
      for (const unit of guards) if (!unit.guard.returning) returnGuard(world,unit);
      return;
    }
    if (ford.stage === 'held') {
      if (!owner) { ford.stage = 'neutral'; ford.owner = null; }
      else if (both && [west,east].every(seat => seat.people.filter(unit => ageOf(world,unit) >= 18).length >= 4 &&
          seat.camp.store.food >= rationNeed(world,seat.people) * 2 + 6)) {
        ford.stage = 'dispute'; ford.until = day + 10;ford.disputeSides=[west.id,east.id];
        log(world,'渡口','两岸已有人手和口粮，开始争夺原先由' + owner.camp.name + '驻守的渡口。',ford.p);
      } else dispatchBorderGuard(world,owner,FORD_GUARD,ford.p);
      return;
    }
    if (both) {
      for (const unit of guards) if (!unit.guard.returning) returnGuard(world,unit);
      fordExchange(world,west,east,day);
    } else if (!ford.trades && !ford.owner && seats.length === 1 && seats[0].camp.stableDays >= 14) {
      if (present.length) {
        ford.owner = seats[0].id; ford.stage = 'held';
        log(world,'渡口',seats[0].camp.name + '的守卫抵达，开始驻守渡口。',ford.p);
      } else dispatchBorderGuard(world,seats[0],FORD_GUARD,ford.p);
    }
  }

  function sharedWork(world, left, right) {
    if (!left.size || !right.size) return null;
    for (const [site, work] of left) {
      if (right.has(site) && right.get(site).kind === work.kind) return { site,kind:work.kind,unit:work.unit };
      if (!work.kind) continue;
      let steps;
      for (const [p,other] of right) {
        if (other.kind !== work.kind || distance(site,p) > BORDER_WORK_RANGE) continue;
        steps ??= routes(world.map,site,BORDER_WORK_RANGE).steps;
        if (steps[p] >= 0) return { site,kind:work.kind,unit:work.unit };
      }
    }
    return null;
  }

  function diplomacyDay(world) {
    if (!world.laws.diplomacy) return;
    const seats = activeSeats(world);
    const borders = sandbox.realmBorders(world);
    const day = dayOf(world);
    const citiesByTribe = new Map(seats.map(seat => [seat.id,[]]));
    const populationByTribe = new Map();
    const workByTribe = new Map(seats.map(seat => [seat.id,new Map()]));
    for (const camp of world.camps) {
      const cities = citiesByTribe.get(camp.tribe);
      if (!cities) continue;
      const population = members(world,camp).length;
      if (camp.formed) {
        cities.push(camp);
        populationByTribe.set(camp.tribe,(populationByTribe.get(camp.tribe) ?? 0)+population);
      }
      if (!camp.workingGround || !population) continue;
      const work = workByTribe.get(camp.tribe);
      for (const [key, record] of Object.entries(camp.workingGround)) {
        const site = Number(key);
        const entry = typeof record === 'number' ? { day: record, kind: world.map.resource[site] } : record;
        if (entry.day < day - BORDER_WORK_DAYS) delete camp.workingGround[key];
        else if (!work.has(site) || work.get(site).day < entry.day) work.set(site,entry);
      }
    }
    const K=kingdoms;
    for (const [key,pair] of Object.entries(world.relations)) {
      if (!pair.tribes.every(id => world.tribes[id])) {
        delete world.relations[key];
        delete world.plots[key];
      }
    }
    for (const unit of world.units) {
      const key = unit.guard?.conflict;
      if (!unit.alive || !key || key === FORD_GUARD || unit.guard.returning) continue;
      if (unit.guard.food <= unit.guard.returnFood || (key.startsWith('fruit:')? !world.fruits.some(f=>!f.used&&f.recipient==null&&f.raid&&key==='fruit:'+f.round&&dayOf(world)<f.raid.ends) : !K.war(world.relations[key]))) returnGuard(world,unit);
    }
    for (let i = 0; i < seats.length; i++) for (let j = i + 1; j < seats.length; j++) {
      const a = seats[i], b = seats[j], key = a.id + ':' + b.id;
      let pair = world.relations[key];
      if (K.war(pair)) continue;
      if (world.ford && oppositeBanks(a.camp,b.camp)) continue;
      const border = borders.has(key);
      const firstCities = citiesByTribe.get(a.id), secondCities = citiesByTribe.get(b.id);
      const mature = [a,b].every(seat => seat.tribe.level >= 2 && populationByTribe.get(seat.id) >= 12);
      let closest = Infinity, first, second;
      for (const left of firstCities) for (const right of secondCities) {
        const gap = distance(left.p,right.p);
        if (gap < closest) { closest = gap; first = left; second = right; }
      }
      const shared = closest <= 72 ? sharedWork(world,workByTribe.get(a.id),workByTribe.get(b.id)) : null;
      if (!border && !mature && !shared) continue;
      const connectedByLand = !border && closest <= 72 && K.landContact(world,firstCities,secondCities);
      const overseas = mature && K.seaContact(world,firstCities,secondCities);
      if (!border && !connectedByLand && !overseas) continue;
      pair ??= world.relations[key] = { tribes:[a.id,b.id], tension:0, highDays:0, peaceful:0 };
      delete pair.unreachable;
      if (overseas && !pair.overseas) log(world,'通航',a.camp.name+'与'+b.camp.name+'建立了跨海外交往来。',second.p);
      pair.overseas = Boolean(overseas);
      if (a.tribe.alliance && a.tribe.alliance === b.tribe.alliance) continue;
      const shortage = a.camp.low || b.camp.low;
      const provoked = (pair.provokedUntil ?? 0) > day;
      const royals = [a,b].map(seat => leaderOf(world,seat.camp)).filter(Boolean);
      const aggression = royals.reduce((n,king) => n + Number(temper(king,'好战'))*2 + Number(temper(king,'冒险')),0);
      const goodwill = royals.reduce((n,king) => n + ['宽厚','忠诚','随和'].filter(trait => temper(king,trait)).length,0);
      if (pair.truceUntil > day) {
        if (mature && goodwill && pair.settledWars >= 2 && !a.tribe.alliance && !b.tribe.alliance &&
            day >= pair.truceUntil - 10 && !shared)
          K.plot(world,'alliance',a.id,b.id,first.p);
        continue;
      }
      const ratio = Math.max(a.people.length,b.people.length)/Math.min(a.people.length,b.people.length);
      const friction = shared ? 5 + Number(shortage) : border ? 3 + Number(shortage) : aggression || provoked ? 1 : -2;
      const pressure = mature ? friction + aggression + Number(ratio >= 1.6) - goodwill :
        shared ? 4 + Number(shortage)*2 : -2;
      pair.tension = clamp(pair.tension + pressure,0,100);
      if (shared && pair.tension >= 18 && !world.plots[key] && !pair.disputed) {
        pair.target = shared.site;
        pair.resource = shared.kind;
        pair.disputed = true;
        const worker = personAt(world,shared.unit);
        const cautious = [a,b].find(seat => {
          const leader = leaderOf(world,seat.camp);
          return leader && temper(leader,'谨慎');
        });
        if (cautious && shared.kind !== RESOURCE.iron) pair.yielding = cautious.id;
        const subject = worker ? worker.card.name : a.camp.name + '的居民';
        const response = pair.yielding ? '，' + cautious.camp.name + '会优先另寻采集点。' : '。';
        log(world,'争议',subject + '出工的' + (borderResources[shared.kind] ?? '采集地') + '附近，' + b.camp.name + '的居民也在采集' + response,shared.site,worker?.id);
      }
      if (pair.tension === 0) {
        pair.disputed = false;
        pair.yielding = null;
      }
      pair.highDays = pair.tension >= 60 ? pair.highDays + 1 : 0;
      pair.peaceful = mature && pair.tension < 15 && !shared ? (pair.peaceful ?? 0) + 1 : 0;
      if (pair.peaceful >= (goodwill ? 24 : 42) && !a.tribe.alliance && !b.tribe.alliance)
        K.plot(world,'alliance',a.id,b.id,first.p);
      const ready = world.laws.armies && (mature || shared && [a,b].every(seat => seat.tribe.level >= 3)) &&
        [a,b].some(seat => seat.people.filter(unit => ageOf(world,unit) >= 18).length >= 3 && !seat.camp.low);
      if (world.plots[key]?.type==='war' && !world.plots[key].forced && (!ready || pair.tension<55)) delete world.plots[key];
      if (!world.plots[key] && pair.highDays >= 10 && ready) {
        pair.target = shared?.site ?? second.p;
        K.plot(world,'war',a.id,b.id,pair.target);
      }
    }
  }

  function borderTile(world,first,second) {
    const path = pathFrom(routes(world.map,first.p,40,second.p),first.p,second.p);
    return path?.[Math.floor(path.length / 2)] ?? null;
  }

  function provokeWar(world,firstId,secondId) {
    const first = campAt(world,firstId), second = campAt(world,secondId);
    if (!first?.formed || !second?.formed || first.tribe === second.tribe || world.ford && oppositeBanks(first,second)) return '请选择两个可独立宣战的部落。';
    const target = borderTile(world,first,second);
    if (target == null || !members(world,first).length || !members(world,second).length) return '两部落之间没有可集结的边防路线。';
    const tribes = [first.tribe,second.tribe].sort((a,b) => a - b);
    const key = tribes.join(':');
    const pair = world.relations[key] ??= { tribes, tension:0, highDays:0, peaceful:0 };
    if (kingdoms.war(pair) || world.plots[key]) return '双方已在谋划或交战。';
    if (pair.truceUntil > dayOf(world)) return '双方仍处于停战期。';
    const [a,b] = tribes.map(id => world.tribes[id]);
    if (a.alliance && a.alliance === b.alliance) b.alliance = null;
    Object.assign(pair,{ tension:78, provokedUntil:dayOf(world) + 18, target, unreachable:false });
    kingdoms.plot(world,'war',first.tribe,second.tribe,target,3,true);
    return null;
  }

  function frontierReport(world,camp) {
    const plan=world.plots['city:'+camp.id];
    return plan ? { days:Math.max(0,plan.end-dayOf(world)),loyalty:camp.loyalty } : null;
  }

  function diplomacyReport(world) {
    const day = dayOf(world);
    return Object.values(world.relations).filter(pair => !pair.unreachable).map(pair => {
      const [a,b] = pair.tribes.map(id => world.tribes[id]);
      const plan=world.plots[pair.tribes.join(':')], atWar=kingdoms.war(pair);
      const stance = atWar || pair.tension >= 55 ? '敌对' : a?.alliance && a.alliance === b?.alliance ? '友好' : '中立';
      return { names:pair.tribes.map(id => tribeName(world,id)), p:pair.target ?? null, tension:pair.tension, stance,
        status:plan ? '谋划'+kingdoms.PLOTS[plan.type][0]+' · 剩 '+Math.max(0,plan.end-day)+' 日' : atWar ? '交战' :
          pair.truceUntil > day ? '停战' : pair.disputed ? (borderResources[pair.resource] ?? '资源') + '争议' : stance };
    });
  }

  function fordReport(world) {
    const ford = world.ford;
    if (!ford) return null;
    const status = {
      neutral:'两岸尚未开市',
      market:'商路开放 · 粮食换木材',
      held:'一方已先行驻守 · 跨岸易货受限',
      dispute:'两岸争夺渡口 · 跨岸易货暂停',
      truce:'停战封渡 · 跨岸易货暂停'
    }[ford.stage];
    const pair=ford.stage==='dispute'?fordSides(world):[],allied=pair.length===2&&fordFriends(...pair);
    const active=ford.stage==='dispute'&&world.laws.diplomacy&&dayOf(world)<ford.until&&pair.every(Boolean)&&!allied;
    const guards=active?fordSiteGuards(world,aliveUnits(world),pair):[],byId=new Map(guards.map(x=>[x.unit.id,x]));
    const fighting=new Set();
    if(active)for(const actor of root.ShanheWorldConflict?.visual(world)?.units??[]){
      const a=byId.get(actor.person?.id),b=byId.get(actor.contact?.person?.id);
      if(actor.hp&&actor.move?.treeFight&&actor.contact?.hp&&a&&b&&localContestRivals(world,a,b)){
        fighting.add(a.unit.id);fighting.add(b.unit.id);
      }
    }
    const sides=ford.stage==='dispute'?pair.filter(Boolean).map(x=>({id:x.id,name:tribeName(world,x.id),
      near:guards.filter(g=>g.side===x.id).length,arrived:guards.filter(g=>g.side===x.id&&g.atSite).length})):[];
    const present=sides.filter(s=>s.arrived>0).length,both=sides.length===2&&sides.every(s=>s.near>0);
    const phase=ford.stage!=='dispute'?ford.stage:!world.laws.diplomacy?'paused':allied?'allied':!active?'closing':
      fighting.size?'fighting':both&&present?'standoff':present?'sole':guards.length?'approaching':'waiting';
    const labels={neutral:'待开市',market:'商路开放',held:'驻守',truce:'停战封渡',paused:'法则暂停',allied:'结盟待解争',closing:'待结算',fighting:'实时交战',standoff:'双方对峙',sole:'单方到场',approaching:'守卫接近',waiting:'等待守卫'};
    return { p:ford.p,stage:ford.stage,phase,label:labels[phase],status,owner:ford.owner?tribeName(world,ford.owner):'',trades:ford.trades,
      fighting:fighting.size,sides,people:guards.map(x=>({id:x.unit.id,name:x.unit.card.name,arrived:x.atSite,fighting:fighting.has(x.unit.id)})),
      days:['dispute','truce'].includes(ford.stage)?Math.max(0,ford.until-dayOf(world)):null };
  }

  function recentDeliveries(world, camp) {
    return new Set([...(camp.forgeDeliveries ?? []), ...(camp.routeDeliveries ?? [])]
      .filter(day => day > dayOf(world) - 24)).size;
  }

  function readyFruit(world, camp) {
    return world.fruits.find(fruit => !fruit.used && fruit.recipient === camp.tribe && fruit.warehouse === camp.id);
  }

  function activeSeats(world) {
    return Object.entries(world.tribes).map(([id, tribe]) => {
      const camp = campAt(world,tribe.seat);
      const people = camp?.formed ? members(world,camp) : [];
      return { id: Number(id), tribe, camp, people };
    }).filter(seat => seat.people.length);
  }

  function unitTribe(world, unit) {
    const camp = campAt(world,unit.camp);
    return camp?.formed ? camp.tribe : null;
  }

  function treeContains(world, p) {
    return Boolean(world.tree?.open && world.tree.zone.includes(p));
  }

  const TREE_ALTAR_RADIUS = 2;
  const treeAltarContains = (world,p) => world.tree != null && distance(world.tree.p,p)<=TREE_ALTAR_RADIUS;

  function treeGround(p,radius) {
    const cells=[], x=xOf(p), y=yOf(p);
    for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++) {
      if(dx*dx+dy*dy>radius*radius || x+dx<0 || x+dx>=WIDTH || y+dy<0 || y+dy>=HEIGHT) continue;
      cells.push(index(x+dx,y+dy));
    }
    return cells;
  }

  function treeAltarTiles(world) {
    return world.tree ? treeGround(world.tree.p,TREE_ALTAR_RADIUS) : [];
  }

  function treeSite(world,seats) {
    const {map}=world, center=index(Math.floor(WIDTH/2),Math.floor(HEIGHT/2));
    const footprints=new Set(world.ruins.map(ruin=>ruin.p));
    for(const camp of world.camps) {
      footprints.add(camp.p);
      if(camp.project)footprints.add(camp.project.p);
      for(const building of camp.buildings)footprints.add(building.p);
    }
    const ferryPassable=(terrain,p)=>terrain.tiles[p]!==T.rock && !terrain.fire?.[p];
    const reachable=new Uint8Array(map.tiles.length);
    for(const {camp,tribe} of seats) {
      if(tribe.level<4)continue;
      const {queue,size}=routes(map,camp.p,Infinity,null,ferryPassable);
      for(let i=0;i<size;i++)if(reachable[queue[i]]<2)reachable[queue[i]]++;
    }
    const candidates=[];
    for(let p=0;p<map.tiles.length;p++) {
      if(reachable[p]<2 || ![T.grass,T.forest,T.meadow].includes(map.tiles[p]) ||
          map.resource[p] && map.resource[p]!==RESOURCE.wood || footprints.has(p))continue;
      const d=distance(center,p);
      const neutral=!world.zoneCamps[sandbox.zoneAt(p)];
      const centralNeutral=neutral && d<=Math.min(WIDTH,HEIGHT)*.26;
      candidates.push({p,score:d+(centralNeutral?0:WIDTH)+(neutral?0:Math.min(WIDTH,HEIGHT)*.23)});
    }
    candidates.sort((a,b)=>a.score-b.score || a.p-b.p);
    let best=Infinity,result=null;
    for(const {p,score} of candidates) {
      if(score>=best)break;
      const base=treeGround(p,TREE_ALTAR_RADIUS);
      if(base.length<13 || base.some(q=>footprints.has(q) || !dryLand(map,q) || map.fire?.[q] ||
          map.resource[q] && map.resource[q]!==RESOURCE.wood))continue;
      const clearing=treeGround(p,3);
      let clearance=13;
      for(const q of footprints)clearance=Math.min(clearance,distance(p,q));
      const rank=score+Math.max(0,13-clearance)*2.2+
        clearing.filter(q=>map.resource[q]===RESOURCE.wood || map.treeStage?.[q]).length*.55+
        clearing.filter(q=>map.tiles[q]===T.forest).length*.24+base.filter(q=>map.road[q]).length*.65;
      if(rank>=best)continue;
      const search=routes(map,p,TREE_RANGE*2,null,(terrain,q)=>distance(p,q)<=TREE_RANGE && safeWalk(terrain,q));
      const zone=Array.from(search.queue.subarray(0,search.size));
      if(zone.filter(q=>dryLand(map,q)).length<25)continue;
      best=rank;
      result={p,zone};
    }
    return result;
  }

  function sideOf(tree, tribe) {
    return tree.sides[tribe] ?? 't' + tribe;
  }

  function tribeName(world, id) {
    return kingdoms.name(world,id);
  }

  function sideName(world, side) {
    if (side?.startsWith('a')) return '联盟 ' + side.slice(1);
    return side ? tribeName(world,Number(side.slice(1))) : '';
  }

  function openTreeRound(world, seats) {
    const tree = world.tree;
    tree.round++;
    tree.open = true;
    tree.owner = null;
    tree.since = null;
    tree.claimTicks=0;tree.traveling={};tree.fighting=0;tree.contested=false;
    tree.sides = Object.fromEntries(seats.map(({id,tribe}) => [id,tribe.alliance ? 'a' + tribe.alliance : 't' + id]));
    tree.present = {};
    tree.contribution = {};
    log(world,'黄金之树','第 ' + tree.round + ' 轮黄金果已成熟。',tree.p);
  }

  // Only the actual dispatched, current-round, land-arrived guards can
  // control the altar. Passers-by, swimmers, wounded or departing guards
  // cannot grant a kingdom capture progress.
  function treeGuardEligible(world,unit,atAltar=true){
    const tree=world.tree,g=unit?.guard,camp=unit?.alive?campAt(world,unit.camp):null;
    if(!world.laws.diplomacy||!tree?.open||!camp?.formed||!g||g.conflict||g.returning||
       g.round!==tree.round||g.target!==tree.p||!(g.food>g.returnFood)||
       ageOf(world,unit)<18||unit.hp<unit.maxHp*.55||unit.embarked||unit.expeditionBoat||
       unit.trip||unit.quarrel||unit.attackTarget||unit.insideBuilding!=null)return false;
    return !atAltar||(tree.zone.includes(unit.p)&&dryLand(world.map,unit.p)&&safeWalk(world.map,unit.p));
  }
  function treeContestants(world,people=aliveUnits(world)){
    if(!world.tree?.open||!world.laws.diplomacy)return [];
    return people.filter(u=>treeGuardEligible(world,u)).map(unit=>{
      const tribe=unitTribe(world,unit);return {unit,tribe,side:sideOf(world.tree,tribe)};
    });
  }

  // A tree fight may carry a guard a few dry steps beyond the ring.
  // Keep those real opponents in combat; never count them as occupiers.
  function treeBattleParticipants(world,people=aliveUnits(world)){
    if(!world.tree?.open||!world.laws.diplomacy)return [];
    return people.filter(u=>treeGuardEligible(world,u,false)&&distance(u.p,world.tree.p)<=TREE_RANGE+2&&
      dryLand(world.map,u.p)&&safeWalk(world.map,u.p)).map(unit=>{
      const tribe=unitTribe(world,unit);return {unit,tribe,side:sideOf(world.tree,tribe)};
    });
  }
  // Stored fruit disputes are local rivalries between actually dispatched guards.
  function fruitRaidActive(world,fruit){
    const raid=fruit?.raid,day=dayOf(world);
    if(!world.laws.diplomacy||!raid||fruit.used||fruit.recipient!=null||!fruit.disputed||fruit.carrier!=null||
      day<raid.starts||day>=raid.ends||raid.claimant===fruit.keeper||!fruit.members?.includes(raid.claimant)||
      !fruit.members?.includes(fruit.keeper))return false;
    const keeper=campAt(world,fruit.warehouse),claimant=campAt(world,world.tribes[raid.claimant]?.seat);
    return Boolean(keeper?.formed&&keeper.tribe===fruit.keeper&&keeper.p===fruit.p&&
      claimant?.formed&&claimant.tribe===raid.claimant&&dryLand(world.map,fruit.p)&&safeWalk(world.map,fruit.p));
  }
  // Small, actual local approaches. A distant global land connection is not
  // the same as being able to occupy a site through intervening terrain.
  function shortSiteSteps(world,anchor,allowFord){
    const local=new Map([[anchor,0]]),queue=[anchor];
    for(let i=0;i<queue.length;i++){
      const at=queue[i],step=local.get(at);if(step>=8)continue;
      for(const n of neighbors(at))if(n>=0&&!local.has(n)&&safeWalk(world.map,n)&&(allowFord||dryLand(world.map,n))){
        local.set(n,step+1);queue.push(n);
      }
    }
    return local;
  }
  function fruitRaidGuards(world,fruit,people=aliveUnits(world)){
    if(!fruitRaidActive(world,fruit))return [];
    let local=null;
    function nearStore(p){local??=shortSiteSteps(world,fruit.p,false);return local.has(p);}
    return people.filter(unit=>{
      const g=unit.guard;if(!unit.alive||g?.conflict!=='fruit:'+fruit.round||g.returning||g.target!==fruit.p||!(g.food>g.returnFood))return false;
      const camp=campAt(world,unit.camp);
      return camp?.formed&&[fruit.keeper,fruit.raid.claimant].includes(camp.tribe)&&
        ageOf(world,unit)>=18&&unit.hp>=unit.maxHp*.55&&!unit.embarked&&!unit.expeditionBoat&&
        !unit.trip&&!unit.quarrel&&!unit.attackTarget&&unit.insideBuilding==null&&
        unit.task?.type==='guard'&&
        distance(unit.p,fruit.p)<=6&&dryLand(world.map,unit.p)&&safeWalk(world.map,unit.p)&&nearStore(unit.p);
    }).map(unit=>({unit,tribe:unitTribe(world,unit),side:unitTribe(world,unit),contest:'fruit:'+fruit.round,anchor:fruit.p,atSite:distance(unit.p,fruit.p)<=2&&local.get(unit.p)<=3}));
  }
  // Read-only, real-site report for the current stored-fruit rivalry.
  function fruitRaidReadout(world,fruit){
    if(!fruit?.raid||fruit.used||fruit.recipient!=null)return null;
    const raid=fruit.raid,day=dayOf(world);
    const active=fruitRaidActive(world,fruit),guards=active?fruitRaidGuards(world,fruit):[];
    const byId=new Map(guards.map(x=>[x.unit.id,x]));
    const fighting=new Set();
    for(const actor of active?root.ShanheWorldConflict?.visual(world)?.units??[]:[]){
      const first=byId.get(actor.person?.id),second=byId.get(actor.contact?.person?.id);
      if(actor.hp&&actor.move?.treeFight&&actor.contact?.hp&&first&&second&&localContestRivals(world,first,second)){
        fighting.add(first.unit.id);fighting.add(second.unit.id);
      }
    }
    const sides=[fruit.raid.claimant,fruit.keeper].map(id=>({id,name:tribeName(world,id),
      near:guards.filter(x=>x.side===id).length,arrived:guards.filter(x=>x.side===id&&x.atSite).length}));
    const present=sides.filter(x=>x.arrived>0).length,both=sides.every(x=>x.near>0);
    const phase=!world.laws.diplomacy?'paused':day<raid.starts?'preparing':!active?'closing':
      fighting.size?'fighting':both&&present?'standoff':present?'sole':guards.length?'approaching':'waiting';
    const labels={paused:'法则暂停',preparing:'备战',closing:'待结算',fighting:'实时交战',standoff:'双方对峙',sole:'单方到场',approaching:'护卫接近',waiting:'等待抵达'};
    const value={round:fruit.round,p:fruit.p,phase,label:labels[phase],active,days:Math.max(0,(phase==='preparing'?raid.starts:raid.ends)-day),
      sides,fighting:fighting.size,people:guards.map(x=>({id:x.unit.id,name:x.unit.card.name,side:x.side,arrived:x.atSite,fighting:fighting.has(x.unit.id)}))};
    return value;
  }
  function localBattleParticipants(world,people=aliveUnits(world)){
    const result=treeBattleParticipants(world,people).map(x=>({...x,contest:'tree:'+world.tree.round,anchor:world.tree.p,atSite:world.tree.zone.includes(x.unit.p)}));
    for(const fruit of world.fruits??[])if(fruit.raid)result.push(...fruitRaidGuards(world,fruit,people));
    if(world.ford?.stage==='dispute')result.push(...fordBattleParticipants(world,people));
    return result;
  }
  function localContestRivals(world,a,b){
    return a&&b&&a.unit!==b.unit&&a.contest===b.contest&&a.anchor===b.anchor&&a.side!==b.side&&
      (a.atSite||b.atSite)&&distance(a.unit.p,b.unit.p)<=12&&root.ShanheSandbox.landConnected(world,a.unit.p,b.unit.p);
  }
  function localContestPresent(world,person){
    const roster=localBattleParticipants(world),entry=roster.find(x=>x.unit===person);
    return !!entry&&roster.some(other=>localContestRivals(world,entry,other));
  }

  function treeGuardPost(world,unit,tree){
    const peers=aliveUnits(world).filter(u=>u.guard&&!u.guard.conflict&&!u.guard.returning&&u.guard.round===tree.round).sort((a,b)=>a.id-b.id);
    const slot=peers.findIndex(u=>u.id===unit.id);
    return ringSlot(world,tree.p,slot>=0?slot:unit.id%16,slot>=0?Math.max(8,peers.length):16,3,5,
      {unit,filter:p=>tree.zone.includes(p)&&dryLand(world.map,p)&&safeWalk(world.map,p)});
  }

  function dispatchTreeGuards(world, seats) {
    const tree = world.tree;
    for (const { id, tribe } of seats) for (const camp of world.camps) {
      if (!camp.formed || camp.tribe !== id) continue;
      const people = members(world,camp);
      const adults = people.filter(unit => ageOf(world,unit) >= 18);
      const party = adults.filter(unit => unit.guard && !unit.guard.conflict && !unit.guard.returning);
      const need = people.reduce((sum,unit) => sum + baseline(world,unit),0);
      const size = Math.min(4,Math.floor(adults.length / 4));
      if (!tree.open || tribe.level < 4 || party.length >= size || camp.store.food < need * 2 + 5) continue;
      const route = ferryRoute(world.map,camp.p,tree.p).steps[tree.p];
      if (route < 0) continue;
      const provisions = Math.ceil(route / DAY * 2.6) + 6;
      const candidates = adults.filter(unit => unit.id !== camp.leader && !unit.trip && !unit.guard && !unit.cargo&&
        !unit.inCombat&&!unit.marching&&!unit.attackTarget&&!unit.embarked&&!unit.expeditionBoat&&!unit.quarrel&&
        !['extinguish','aidWounded','withdraw','flee','repair','assistBuild'].includes(unit.task?.type)&&
        (!unit.militia||!camp.army||camp.army.stage==='patrol')&&
        unit.hp > unit.maxHp * .75 && canTravel(unit));
      candidates.sort((a,b) => b.attrs[0] + b.attrs[1] - a.attrs[0] - a.attrs[1] || a.id - b.id);
      for (const unit of candidates.slice(0,size - party.length)) {
        const post=treeGuardPost(world,unit,tree);
        if (camp.store.food-provisions<need*2||post<0||!orderFerry(world,unit,'guard',post))continue;
        camp.store.food -= provisions;
        unit.guard = { food: provisions, returning: false, round: tree.round, target: tree.p, returnFood: Math.ceil(route / DAY * 1.3) + 1 };
        if (!party.length && camp.lastTreeRound !== tree.round) {
          camp.lastTreeRound = tree.round;
          log(world,'争夺',tribeName(world,id) + '派出守卫争夺黄金果。',camp.p,unit.id);
        }
      }
    }
  }

  function returnGuard(world, unit) {
    const camp = campAt(world,unit.camp);
    if (!camp) return;
    const returning = unit.guard.conflict ? order(world,unit,'guard',camp.p) : orderFerry(world,unit,'guard',camp.p);
    if (returning) unit.guard.returning = true;
  }

  const contactRange = 10;
  const contact = (a,b) => a === b || neighbors(a).includes(b);

  function disputedGround(world, pair) {
    const [a,b] = pair?.tribes ?? [];
    const clan = world.tribes[a], neighbor = world.tribes[b];
    return pair?.disputed && !kingdoms.war(pair) && !world.plots[pair.tribes.join(':')] && !(pair.truceUntil > dayOf(world)) &&
      clan && neighbor && !(clan.alliance && clan.alliance === neighbor.alliance);
  }

  function beginQuarrel(world, first, second, relation = null) {
    if(first.insideBuilding!=null)interrupt(world,first);
    if(second.insideBuilding!=null)interrupt(world,second);
    const fight = { people:[first.id,second.id], origins:[first.p,second.p], relation, exchanges:0, started:world.tick };
    first.quarrel = second.id;
    second.quarrel = first.id;
    world.quarrels.push(fight);
  }

  function resumeTaskAfterFight(world, unit, from) {
    if (unit?.alive && Number.isInteger(unit.task?.target) && from != null && from !== unit.p) {
      const task = unit.task;
      if (!replanTask(world,unit,task)) interrupt(world,unit);
    }
  }

  function resumeAfterAttack(world, unit, from = null) {
    if (!unit) return;
    unit.attackTarget = null;
    resumeTaskAfterFight(world,unit,unit.attackFrom ?? from);
    unit.attackFrom = null;
  }

  function stopAttack(world, attackerId) {
    const attacker = personAt(world,attackerId);
    if (!attacker?.attackTarget) return false;
    const fight = world.quarrels.find(item=>item.relation===null && item.people[0]===attackerId);
    if (fight) {
      endQuarrel(world,fight,fight.people.map(id=>personAt(world,id)));
      world.quarrels = world.quarrels.filter(item=>item!==fight);
    } else resumeAfterAttack(world,attacker);
    return true;
  }

  function commandAttack(world, attackerId, targetId) {
    const attacker = personAt(world,attackerId), target = personAt(world,targetId);
    if (!attacker?.alive || !target?.alive || attacker===target) return '请选择另一名在世人物。';
    if (ageOf(world,attacker)<18 || ageOf(world,target)<18) return '只能令成年人物交手。';
    if (attacker.embarked || target.embarked) return '请等待人物登陆后下令。';
    if (!attacker.trip && !target.trip && !attacker.guard && !target.guard &&
        routes(world.map,attacker.p,Infinity,target.p).steps[target.p]<0 &&
        !(conflict?.manualBattle(world,attacker,target) && conflict.canEngageRanged(world,attacker,target.p,0))) return '两人之间没有可步行的路线。';
    if (attacker.attackTarget===targetId) return null;
    stopAttack(world,attackerId);
    if(attacker.insideBuilding!=null)interrupt(world,attacker);
    attacker.attackTarget = targetId;
    log(world,'攻击指令',attacker.card.name + '奉命攻击' + target.card.name + '。',attacker.p,attacker.id);
    return null;
  }

  function advanceAttackOrders(world,escaping) {
    const pursuing = new Set();
    for (const attacker of aliveUnits(world)) {
      if (!attacker.attackTarget || attacker.quarrel) continue;
      const target = personAt(world,attacker.attackTarget);
      if (escaping.has(attacker.id) || escaping.has(target?.id)) continue;
      if (!attacker.alive || !target?.alive || ageOf(world,attacker)<18 || ageOf(world,target)<18) { resumeAfterAttack(world,attacker); continue; }
      if (conflict?.manualBattle(world,attacker,target)) continue;
      if (attacker.embarked || target.embarked || attacker.trip || target.trip || attacker.guard || target.guard || target.quarrel) continue;
      if (contact(attacker.p,target.p)) {
        beginQuarrel(world,attacker,target);
        continue;
      }
      const search = routes(world.map,attacker.p,Infinity,target.p,safeWalk);
      const path = pathFrom(search,attacker.p,target.p);
      if (!path?.length) {
        resumeAfterAttack(world,attacker);
        log(world,'攻击取消',attacker.card.name + '无法再接近' + target.card.name + '。',attacker.p,attacker.id);
        continue;
      }
      attacker.attackFrom ??= attacker.p;
      attacker.p = path[0];
      pursuing.add(attacker.id);
    }
    return pursuing;
  }

  function endQuarrel(world, fight, people, loser = null) {
    fight.finished = true;
    if (fight.relation===null) {
      const [attacker,target] = people;
      for (const unit of people.filter(Boolean)) unit.quarrel = null;
      resumeAfterAttack(world,attacker,fight.origins?.[0]);
      resumeTaskAfterFight(world,target,fight.origins?.[1]);
      if (fight.exchanges && attacker && target) {
        const result = loser ? loser.card.name + '先停手。' : '双方分开。';
        log(world,'交手结束',attacker.card.name + '与' + target.card.name + '交手结束，' + result,attacker.p,attacker.id);
      }
      return;
    }
    const pair = world.relations[fight.relation];
    if (pair) pair.nextQuarrel = dayOf(world)+6;
    for (const unit of people.filter(Boolean)) {
      unit.quarrel = null;
      if (unit.task?.type==='gather' && !unit.guard && !unit.trip) setTask(world,unit,null);
      if (!unit.alive || unit !== loser) continue;
      const camp = campAt(world,unit.camp);
      if (camp && !withdrawBlocked(world,unit,camp)) orderAtCamp(world,unit,'withdraw',camp,hasHome(world,unit,camp)?unit.home:null);
      log(world,'退让',unit.card.name + '受伤离开采集地，返回聚落。',unit.p,unit.id);
    }
  }

  function fightExchange(world, fight, first, second) {
    const people = [first,second], tick = world.tick;
    fight.origins ??= people.map(unit=>unit.p);
    if (!fight.actions) {
      const initiative = unit => unit.attrs[2] + (temper(unit,'勇敢') ? 2 : 0);
      const leads = initiative(first)+1 >= initiative(second) ? first : second;
      fight.actions = Object.fromEntries(people.map(unit=>[unit.id,
        { readyAt:tick+Number(unit!==leads), defendAt:0, strikeAt:null, aim:null }]));
    }
    const actions = people.map(unit=>fight.actions[unit.id]);
    const swings = actions.map(action=>action.strikeAt === tick);
    const braced = new Set();
    for (const [i,defender] of people.entries()) {
      const striker=people[1-i], action=actions[i];
      if (!swings[1-i] || action.strikeAt !== null || action.defendAt > tick ||
          !contact(defender.p,striker.p)) continue;
      const cautious = temper(defender,'谨慎');
      const quick = defender.attrs[2] >= striker.attrs[2]+2;
      const retreat = cautious || quick ? neighbors(defender.p).find(p=>isWalkable(world.map,p) && !contact(p,striker.p)) : null;
      action.defendAt=tick+6;
      action.readyAt=Math.max(action.readyAt,tick+1);
      if (retreat != null) {
        defender.p=retreat;
        defender.fightReaction={ tick, kind:'dodge', from:striker.p };
      } else {
        braced.add(defender.id);
        defender.fightReaction={ tick, kind:'block', from:striker.p };
      }
    }
    for (const [i,attacker] of people.entries()) {
      if (!swings[i]) continue;
      const defender=people[1-i], action=actions[i];
      const reaches=contact(attacker.p,defender.p);
      const kind=!reaches ? 'miss' : braced.has(defender.id) ? 'block' : 'hit';
      attacker.fightSwing={ tick, kind, aim:action.aim };
      action.strikeAt=null;
      action.readyAt=tick+(attacker.attrs[2]>=9 ? 2 : 3);
      fight.exchanges++;
      fight.last={ from:attacker.id, to:defender.id, kind };
      if (!reaches) continue;
      const impact = clamp(4+(attacker.attrs[0]-defender.attrs[1])*.6,2,10)*meleeDamageFactor(attacker)*
        (1+(attacker.level-1)*.04+(attacker.gear.weapon?.power??0)*.012)*
        (1-(defender.level-1)*.02-(defender.gear.armor?.power??0)*.008);
      if(kind!=='block')kingdoms.gainXP(world,attacker,4);
      defender.hp=Math.max(1,defender.hp-(kind==='block' ? impact*.28 : impact));
      if (kind==='hit') {
        defender.quarrelHit=tick;
        defender.fightReaction={ tick, kind, from:attacker.p };
        if (defender.attrs[1]+2 < attacker.attrs[0] && !swings[1-i]) {
          actions[1-i].strikeAt=null;
          actions[1-i].readyAt=Math.max(actions[1-i].readyAt,tick+1);
        }
      }
    }
    if (swings.some(Boolean)) return;
    if (!contact(first.p,second.p)) {
      const i=actions.findIndex(action=>action.readyAt<=tick && action.strikeAt===null);
      if (i === -1) return;
      const mover=people[i], target=people[1-i];
      const path=pathFrom(routes(world.map,mover.p,contactRange,target.p),mover.p,target.p);
      if (path?.length) mover.p=path[0];
      return;
    }
    for (const [i,attacker] of people.entries()) {
      const action=actions[i];
      if (action.strikeAt !== null || tick<action.readyAt) continue;
      action.strikeAt=tick+1;
      action.aim=people[1-i].p;
    }
  }

  function advanceQuarrels(world,escaping) {
    for (const fight of world.quarrels) {
      const people = fight.people.map(id=>personAt(world,id));
      const [first,second] = people;
      const pair = world.relations[fight.relation];
      const manual = fight.relation===null;
      if (!people.every(unit=>unit?.alive && !unit.guard && !unit.trip && ageOf(world,unit)>=18 && !escaping.has(unit.id)) ||
          (manual ? first.attackTarget!==second.id : !disputedGround(world,pair) ||
            pair.tribes.some(id=>!people.some(unit=>unitTribe(world,unit)===id)))) {
        endQuarrel(world,fight,people);
        continue;
      }
      fightExchange(world,fight,first,second);
      if (fight.exchanges >= 7 || people.some(unit=>unit.hp < unit.maxHp*.7) || world.tick-fight.started>=31) {
        const loser = first.hp/first.maxHp === second.hp/second.maxHp ? null :
          first.hp/first.maxHp < second.hp/second.maxHp ? first : second;
        endQuarrel(world,fight,people,loser);
      }
    }
    world.quarrels = world.quarrels.filter(fight=>!fight.finished);
  }

  const borderYieldReason='避开争议，改采本城资源';
  const borderYieldWalk=(map,p)=>dryLand(map,p)&&safeWalk(map,p);
  function borderYieldTarget(world,camp,kind,p) {
    const {map}=world;
    return Boolean(camp?.formed && borderYieldWalk(map,p) && map.resource[p]===kind && map.stock[p]>=1 &&
      distance(camp.p,p)<=20 && world.zoneCamps[sandbox.zoneAt(p)]===camp.id &&
      (kind!==RESOURCE.wood || (map.treeStage?.[p]??0)===0&&!fordWoodDenied(world,camp,p)) &&
      !Object.values(world.relations).some(pair=>pair.resource===kind && disputedGround(world,pair) &&
        distance(pair.target,p)<=BORDER_WORK_RANGE));
  }
  function tryBorderYield(world,unit,pair) {
    if(!temper(unit,'宽厚')||!unit.alive||unit.militia||unit.inCombat||unit.marching||unit.embarked||
      unit.expeditionBoat||unit.insideBuilding!=null||unit.guard||unit.trip||unit.attackTarget||unit.quarrel||
      unit.cargo||!borderYieldWalk(world.map,unit.p)||unit.hungry>=2)return false;
    const camp=campAt(world,unit.camp),task=unit.task;
    if(!camp?.formed||task?.type!=='gather'||task.kind!==pair.resource||task.helper)return false;
    const route=routes(world.map,unit.p,22,null,borderYieldWalk),claims=gatherClaims(world);
    let choice=-1,best=Infinity;
    for(let i=1;i<route.size;i++){
      const p=route.queue[i];
      if(route.steps[p]>best)break;
      if(p===task.target||claims.get(p)>0||!borderYieldTarget(world,camp,task.kind,p))continue;
      const score=route.steps[p]+distance(camp.p,p)*.5;
      if(score<best){choice=p;best=score;}
    }
    if(choice<0)return false;
    const path=pathFrom(route,unit.p,choice);if(!path)return false;
    setTask(world,unit,{type:'gather',kind:task.kind,target:choice,path,cursor:0,progress:0,field:false,reason:borderYieldReason});
    noteWork(world,unit,'为免边境冲突，改去本城安全的同类资源点。',choice);
    if(!(unit.thoughtUntil>=world.tick)){
      unit.thought='何必争这一处，换个地方干活';unit.thoughtUntil=world.tick+DAY;
    }
    log(world,'退让',unit.card.name+'避开资源争议，改采本城'+borderResources[task.kind]+'。',choice,unit.id);
    return true;
  }

  function findQuarrels(world) {
    for (const [relation,pair] of Object.entries(world.relations)) {
      if (!disputedGround(world,pair) || pair.nextQuarrel > dayOf(world) ||
          world.quarrels.some(fight=>fight.relation===relation) ||
          ![RESOURCE.wood,RESOURCE.stone].includes(pair.resource)) continue;
      const workers = [[],[]];
      for (const unit of aliveUnits(world)) {
        const task=unit.task;
        if (task?.type!=='gather' || task.kind!==pair.resource || task.helper || unit.quarrel || unit.attackTarget ||
            unit.cargo || unit.trip || unit.guard || unit.hp<unit.maxHp*.8 || ageOf(world,unit)<18 ||
            distance(task.target,pair.target)>BORDER_WORK_RANGE || distance(unit.p,pair.target)>BORDER_WORK_RANGE) continue;
        const side=pair.tribes.indexOf(unitTribe(world,unit));
        if (side>=0) workers[side].push(unit);
      }
      let found = null;
      for (const first of workers[0]) {
        const nearby = workers[1].filter(unit=>distance(first.p,unit.p)<=contactRange &&
          (first.p===first.task.target || unit.p===unit.task.target));
        if (!nearby.length) continue;
        const search = routes(world.map,first.p,contactRange);
        const second = nearby.find(unit=>search.steps[unit.p]>=0);
        if (second) { found = [first,second]; break; }
      }
      if (!found) continue;
      const [first,second] = found;
      if(tryBorderYield(world,first,pair)||tryBorderYield(world,second,pair))continue;
      beginQuarrel(world,first,second,relation);
      log(world,'冲突',first.card.name + '和' + second.card.name + '在有争议的' + borderResources[pair.resource] + '发生冲突。',first.p,first.id);
    }
  }

  function awardFruit(world, tree, winner) {
    const members = Object.keys(tree.sides).map(Number).filter(id => sideOf(tree,id) === winner);
    if (winner.startsWith('t') && !members.length) members.push(Number(winner.slice(1)));
    members.sort((a,b) => (tree.contribution[b] ?? 0) - (tree.contribution[a] ?? 0) || a - b);
    world.fruits.push({ round: tree.round, winner, members, keeper: members[0], recipient: members.length === 1 ? members[0] : null,
      p: tree.p, carrier: null, warehouse: null, contribution: { ...tree.contribution }, voteDay: dayOf(world) + 3, used: null });
    tree.open = false;
    tree.nextAt = world.tick + FRUIT_REST * DAY;
    log(world,'黄金果',sideName(world,winner) + '赢得第 ' + tree.round + ' 轮黄金果。',tree.p);
    grantCurrency(world, { jade: 20 }, `第 ${tree.round} 轮黄金果归属`, tree.p);
    if (world.level < 6) world.level = 6;
    const aState = loadAchState();
    aState.stats.fruitsWon++;
    if (!evaluateAchievements()) saveAchState();

  }

  function treeTick(world, newDay) {
    const tree = world.tree;
    if (!tree && (!newDay || world.level < 5 || dayOf(world) <= YEAR * 2)) return;
    if (!tree) {
      const seats = activeSeats(world);
      if (seats.filter(seat => seat.tribe.level >= 5).length < 2) return;
      const site = treeSite(world,seats);
      if (!site) return;
      world.tree = { ...site, round: 0 };
      for (const p of treeGround(site.p,3)) clearForestTile(world,p);
      living.repairRoads(world,treeAltarTiles(world));
      openTreeRound(world,seats);
      (world.sceneSounds ??= new Set()).add('treeContest');
    } else if (!tree.open && world.tick >= tree.nextAt) {
      openTreeRound(world,activeSeats(world));
      if(world.tree.open)(world.sceneSounds ??= new Set()).add('treeContest');
    }

    const current = world.tree;
    if (newDay) {
      for (const unit of world.units) if (unit.alive && unit.guard && !unit.guard.conflict && !unit.guard.returning &&
        (!current.open || unit.guard.round !== current.round || unit.guard.food <= unit.guard.returnFood||unit.hp<unit.maxHp*.55)) returnGuard(world,unit);
      // Old saves may still have every guard assigned to the exact altar.
      // Redeploy them to real perimeter posts only outside active fighting.
      for(const unit of aliveUnits(world))if(treeGuardEligible(world,unit,false)&&!unit.inCombat&&
        unit.task?.type==='guard'&&distance(unit.task.target,current.p)<3){
        const post=treeGuardPost(world,unit,current);if(post>=0)orderFerry(world,unit,'guard',post);
      }
      dispatchTreeGuards(world,activeSeats(world));
    }
    if (!current.open) return;
    const occupants=new Map(),traveling=new Map();
    const participants=treeContestants(world);
    const arrived=new Set(participants.map(({unit})=>unit.id));
    for(const {unit,tribe,side} of participants){
      occupants.set(side,(occupants.get(side)??0)+1);
      if(newDay)current.contribution[tribe]=(current.contribution[tribe]??0)+1;
    }
    for(const unit of aliveUnits(world))if(!arrived.has(unit.id)&&!unit.inCombat&&treeGuardEligible(world,unit,false)){
      const side=sideOf(current,unitTribe(world,unit));
      traveling.set(side,(traveling.get(side)??0)+1);
    }
    current.present=Object.fromEntries(occupants);current.traveling=Object.fromEntries(traveling);
    const fighting=treeBattleParticipants(world).filter(({unit})=>unit.inCombat);
    current.fighting=fighting.length;
    const fightingSides=new Set(fighting.map(x=>x.side));
    current.contested=occupants.size>1||(occupants.size>0&&[...occupants.keys()].some(side=>[...fightingSides].some(rival=>rival!==side)));
    // Local encounters are now handled by the real combat engine each tick.
    // Legacy skirmish remains for other conflicts only; no double damage.
    if(!Number.isFinite(current.claimTicks))current.claimTicks=current.since==null?0:Math.max(0,world.tick-current.since-1);
    if (current.owner != null && !occupants.has(current.owner)) {
      log(world,'争夺',sideName(world,current.owner) + '撤出树圈，占领进度清零。',current.p);
      current.owner = null;
      current.since = null;current.claimTicks=0;
    }
    if (current.owner == null && occupants.size === 1) {
      current.owner = occupants.keys().next().value;
      current.since = world.tick;current.claimTicks=0;
      log(world,'争夺',sideName(world,current.owner) + '开始占领黄金之树。',current.p);
    }
    if(current.owner!=null&&occupants.size===1&&occupants.has(current.owner)&&!current.contested){
      if(current.since!==world.tick)current.claimTicks++;
      if(current.claimTicks>=CLAIM_DAYS*DAY)awardFruit(world,current,current.owner);
    }
  }

  function strength(seat) {
    return seat.people.length + Math.min(12,(seat.camp.store.fittings ?? 0) * 1.5) + Math.min(12,seat.camp.store.food / 10);
  }

  function fruitVote(world, fruit, seats) {
    const voters = seats.filter(seat => fruit.members.includes(seat.id));
    const candidates = voters.filter(seat => seat.tribe.level === 5);
    if (!candidates.length) return;
    const ballots = new Map();
    for (const voter of voters) {
      const leader = leaderOf(world,voter.camp);
      const ambitious = leader && (temper(leader,'好战') || temper(leader,'冒险'));
      const generous = leader && (temper(leader,'宽厚') || temper(leader,'随和'));
      let choice, best = -Infinity;
      for (const candidate of candidates) {
        const contribution = fruit.contribution?.[candidate.id] ?? 0;
        const supplied = relationFor(world,voter.id,candidate.id)?.delivered?.[candidate.id];
        const trust = supplied != null && dayOf(world) - supplied <= 36 ? 4 : 0;
        const score = strength(candidate) + Math.min(8,contribution / 15) + trust +
          (ambitious && candidate.id === voter.id ? 16 : 0) + (generous && candidate.id !== voter.id ? 2 : 0);
        if (score > best) { choice = candidate; best = score; }
      }
      ballots.set(choice.id,(ballots.get(choice.id) ?? 0) + 1);
    }
    for (const [id,count] of ballots) if (count * 2 > voters.length) {
      fruit.recipient = id;
      fruit.disputed = false;
      log(world,'议事',sideName(world,fruit.winner) + '决定把黄金果交给' + tribeName(world,id) + '。',fruit.p);
      return;
    }
    if (!fruit.disputed) {
      fruit.disputeSince = dayOf(world);
      log(world,'议事',sideName(world,fruit.winner) + '未能就黄金果归属达成多数。',fruit.p);
    }
    fruit.disputed = true;
  }

  function fruitDispute(world, fruit, seats, newDay) {
    const day = dayOf(world), key = 'fruit:' + fruit.round;
    const keeper = seats.find(seat => seat.id === fruit.keeper);
    if (newDay && !fruit.raid && fruit.disputed && fruit.warehouse && day - fruit.disputeSince >= 12 && keeper) {
      const claimant = seats.find(seat => {
        const leader = leaderOf(world,seat.camp);
        return seat.id !== keeper.id && fruit.members.includes(seat.id) && seat.tribe.level === 5 &&
          leader && (temper(leader,'好战') || temper(leader,'冒险')) &&
          routes(world.map,seat.camp.p,40,fruit.p).steps[fruit.p] >= 0;
      });
      if (claimant && !fruit.raidAttempted) {
        fruit.raid = { claimant: claimant.id, starts: day + 4, ends: day + 16 };
        fruit.raidAttempted = true;
        log(world,'备战',claimant.camp.name + '为争夺盟内黄金果开始备战。',fruit.p);
      }
    }
    const raid = fruit.raid;
    if (!raid || day < raid.starts) return;
    const claimant = seats.find(seat => seat.id === raid.claimant);
    if (claimant && keeper && fruitRaidActive(world,fruit)) {
      if (!raid.started) {
        if (day===raid.starts||claimant.tribe.alliance!=null) {
          claimant.tribe.alliance = null;
          log(world,'开战',claimant.camp.name + '退出联盟，试图夺取黄金果。',fruit.p);
        }
        raid.started=true;
      }
      if(newDay)for (const seat of [claimant,keeper]) dispatchBorderGuard(world,seat,key,fruit.p);
      for(const unit of world.units)if(unit.alive&&unit.guard?.conflict===key&&!unit.guard.returning&&
        (unit.hp<unit.maxHp*.55||unit.guard.food<=unit.guard.returnFood))returnGuard(world,unit);
      const guards=fruitRaidGuards(world,fruit);
      // In range defenders prevent appropriation; a distant defender is not
      // magically a combatant, and a claimant must actually reach the store.
      if (!guards.some(x=>x.side===claimant.id&&x.atSite) || guards.some(x=>x.side===keeper.id)) return;
      fruit.keeper = claimant.id;
      fruit.recipient = claimant.id;
      fruit.warehouse = null;
      fruit.disputed = false;
      log(world,'黄金果',claimant.camp.name + '夺得盟内争议中的黄金果。',fruit.p);
    } else {
      log(world,'停战','第 ' + fruit.round + ' 轮黄金果的盟内争夺告一段落。',fruit.p);
    }
    for (const unit of world.units) if (unit.alive && unit.guard?.conflict === key && !unit.guard.returning) returnGuard(world,unit);
    fruit.raid = null;
  }

  function fruitCourier(world, fruit, destination) {
    const guard = world.units.find(unit => unit.alive && unit.guard && !unit.guard.conflict && !unit.guard.returning && unit.p === fruit.p &&
      [fruit.keeper,fruit.recipient].includes(unitTribe(world,unit)));
    const adults=destination.people.filter(unit=>unit.alive && !unit.trip && !unit.guard && !unit.cargo && ageOf(world,unit)>=18);
    const courier=guard ?? adults.find(unit=>unit.id!==destination.camp.leader &&
      (!unit.task || lifeTasks.has(unit.task.type))) ??
      (adults.length===1 && adults[0].id===destination.camp.leader && adults[0].p===fruit.p ? adults[0] : null);
    if (!courier || !orderFerry(world,courier,'fruit',fruit.p)) return;
    if (courier.guard) {
      campAt(world,courier.camp).store.food += courier.guard.food;
      courier.guard = null;
    }
    fruit.carrier = courier.id;
    fruit.loaded = false;
    fruit.warehouse = null;
  }

  function fruitsTick(world, newDay) {
    const pending = world.fruits.filter(fruit => !fruit.used);
    if(newDay)for(const fruit of world.fruits)if(fruit.raid&&(fruit.used||fruit.recipient!=null)){
      for(const unit of world.units)if(unit.alive&&unit.guard?.conflict==='fruit:'+fruit.round&&!unit.guard.returning)returnGuard(world,unit);
      fruit.raid=null;
    }
    if (!pending.length) return;
    const seats = activeSeats(world);
    for (const fruit of pending) {
      if (newDay && fruit.recipient == null && !fruit.raid && dayOf(world) >= fruit.voteDay) {
        fruitVote(world,fruit,seats);
        fruit.voteDay = dayOf(world) + 5;
      }
      if ((newDay||fruit.raid) && fruit.recipient == null) fruitDispute(world,fruit,seats,newDay);
      const courier = personAt(world,fruit.carrier);
      let destination = seats.find(seat => seat.id === (fruit.recipient ?? fruit.keeper));
      if (!destination && newDay) {
        if (courier?.alive && fruit.loaded) fruit.p = courier.p;
        const successor = seats.filter(seat => seat.tribe.level === 5 &&
          (!fruit.members.some(id => seats.some(member => member.id === id)) || fruit.members.includes(seat.id)))
          .filter(seat => ferryRoute(world.map,seat.camp.p,fruit.p).steps[fruit.p] >= 0)
          .sort((a,b) => distance(a.camp.p,fruit.p) - distance(b.camp.p,fruit.p))[0];
        if (successor) {
          fruit.keeper = fruit.recipient = successor.id;
          fruit.disputed = false;
          destination = successor;
          log(world,'黄金果',successor.camp.name + '派人接收失去保管者的黄金果。',fruit.p);
        }
      }
      if (courier?.alive) {
        if (!destination) {
          fruit.carrier = null;
          const camp = campAt(world,courier.camp);
          if (!camp || !orderFerry(world,courier,'fruit',camp.p)) setTask(world,courier,null);
        } else if (!fruit.loaded && courier.p === fruit.p) {
          fruit.loaded = orderFerry(world,courier,'fruit',destination.camp.p);
        } else if (fruit.loaded) {
          fruit.p = courier.p;
          if (courier.task?.target !== destination.camp.p) orderFerry(world,courier,'fruit',destination.camp.p);
          if (courier.p === destination.camp.p) {
            fruit.warehouse = destination.camp.id;
            fruit.keeper = destination.id;
            fruit.carrier = null;
            setTask(world,courier,null);
            log(world,'黄金果',courier.card.name + '将第 ' + fruit.round + ' 轮的黄金果送入' + destination.camp.name + '。',fruit.p,courier.id);
          }
        }
      } else {
        if (courier && fruit.loaded) fruit.p = courier.p;
        fruit.carrier = null;
        if (newDay && destination && fruit.warehouse !== destination.camp.id) fruitCourier(world,fruit,destination);
      }
    }
  }

  function treeReport(world, historyLimit=5) {
    const tree = world.tree;
    if (!tree) return null;
    return { p: tree.p, zone: tree.zone, round: tree.round, open: tree.open, owner: sideName(world,tree.owner),
      occupied: tree.since==null?0:(Number.isFinite(tree.claimTicks)?tree.claimTicks:world.tick-tree.since)/DAY, required: CLAIM_DAYS,
      paused:!world.laws.diplomacy,contested:tree.contested??Object.keys(tree.present??{}).length>1,fighting:tree.fighting??0,traveling:Object.entries(tree.traveling??{}).map(([side,count])=>({name:sideName(world,side),count})),
      next: Number.isFinite(tree.nextAt)?Math.max(0,Math.ceil((tree.nextAt-world.tick)/DAY)):0,
      presence: Object.entries(tree.present).map(([side,count]) => ({ name: sideName(world,side), count })),
      fruits: (historyLimit===0?[]:world.fruits.slice(-historyLimit).reverse()).map(fruit => {
        const stored = fruit.warehouse != null && world.tribes[fruit.recipient]?.seat === fruit.warehouse;
        const raid=fruitRaidReadout(world,fruit);
        const status = fruit.used ? tribeName(world,fruit.used) + '已使用' :
          fruit.recipient != null ? tribeName(world,fruit.recipient) + (stored ? ' · 已入仓' : fruit.carrier ? ' · 运输中' : ' · 待交付') :
          raid ? '盟内争夺 · ' + tribeName(world,fruit.raid.claimant)+' · '+raid.label :
          fruit.disputed ? '联盟议事僵持' : '等待联盟分配';
        return { round: fruit.round, p: fruit.p, winner: sideName(world,fruit.winner), status, carrier: fruit.carrier, ...(raid?{raid}:{}) };
      }) };
  }

  function updateWorldDevelopment(world) {
    const alive = world.units.filter(unit => unit.alive);
    const kingdoms = activeSeats(world);
    const highest = kingdoms.reduce((value,seat) => Math.max(value,seat.tribe.level),1);
    world.level = Math.min(12,Math.max(world.level,highest,1 + Math.floor(alive.length / 16)));
    const discovery = world.discoveries;
    for (const { id,camp,tribe } of kingdoms) if (!discovery.kingdoms.includes(id)) {
      discovery.kingdoms.push(id);
      // Only explicitly pending new realms can adopt a founding royal style.
      // Existing and imported polity names are not re-evaluated at succession.
      if(tribe.namePending===true){
        const style=royalNamingStyle(world,camp);
        if(style!==tribe.nameStyle)tribe.name=newRealmName(world,id,camp.p,camp.name,style);
        tribe.nameStyle=style;delete tribe.namePending;
        if(world.royalArchive?.[id])world.royalArchive[id].name=tribe.name;
      }
      // An old unformed save keeps its original polity name.
      const revival=sandboxMaps.has(world.map)&&tribe.name!==camp.name?
        royalRestorationName(world,id,leaderOf(world,camp)):null;
      if(revival){
        tribe.name=revival;
        if(world.royalArchive?.[id])world.royalArchive[id].name=revival;
      }
      const title=tribe.name??camp.name;
      log(world,'建国',revival?camp.name+'宗室重立'+title+'国，续其国号。':camp.name+'建立'+title+'国。',camp.p,camp.leader);
      grantCurrency(world, { coins: 500, jade: 10 }, title + '建国', camp.p, camp.leader);
    }
    const bands = Math.floor(alive.length / 20);
    if (bands > discovery.population) {
      grantCurrency(world, { coins: (bands - discovery.population) * 500 }, '全图人口达到 ' + bands * 20 + ' 人');
      discovery.population = bands;
    }
    for (const unit of alive) if (unit.generation > discovery.generation) {
      discovery.generation = unit.generation;
      grantCurrency(world, { coins: 300 }, '诞生第 ' + discovery.generation + ' 代', unit.p, unit.id);
    }
    achOnWorldSync(world);
  }

  function reportCamp(world, id) { return campAt(world, id); }
  function damageBoat(world,boat,amount,source) { return kingdoms.damageBoat(world,boat,amount,source); }
  function advance(world, steps = 1) {
    simulatingMaps.add(world.map);
    try {
      advanceWorld(world,steps);
    } finally {
      simulatingMaps.delete(world.map);
    }
  }

  function advanceWorld(world,steps) {
    if(steps>0)kingdoms.observeRoyalSeats(world);
    for (let step = 0; step < steps; step++) {
      world.tick++;
      refreshFortifications(world);
      workBudgets.set(world,{tick:world.tick,camps:new Map()});
      ensureMembersCache(world);
      world.sceneSounds?.clear();
      const newDay=world.tick%DAY===0;
      if(newDay)world.dayWorkStagger=aliveUnits(world).length>=100;
      const stagger=world.dayWorkStagger;
      // Daily rationing and expedition dispatch can take over a just-completed task.
      const dailyReassign=newDay?[]:null;
      if (world.thrownItems.length && world.tick-world.thrownItems[0].at>=throwLife)
        world.thrownItems=world.thrownItems.filter(item=>world.tick-item.at<throwLife);
      if (world.felledTrees?.length && world.tick-world.felledTrees[0].at>=fellingRetention)
        world.felledTrees=world.felledTrees.filter(item=>world.tick-item.at<fellingRetention);
      for (const unit of aliveUnits(world)) {
        // Adults retain their occupations while travelling/resting; give newly eligible
        // residents a trade even if the AI does not pick a new task this tick.
        if (!Object.hasOwn(jobs,unit.job) && !unit.militia && unit.camp!=null && ageOf(world,unit)>=18) {
          const camp=campAt(world,unit.camp);
          if(camp && unit.id!==camp.leader){
            const people=members(world,camp);
            bindJob(world,unit,camp,people,rationNeed(world,people));
          }
        }
        if (unit.p!==unit.previous) {
          const dx=xOf(unit.p)-xOf(unit.previous);
          if(dx)unit.facing=Math.sign(dx);
        }
        unit.priorTile=unit.previous;
        unit.previous=unit.p;
        unit.moveVia=null;
      }
      const fleet=kingdoms.boatsTick(world);
      const fireEscape=new Set();
      for(const unit of aliveUnits(world)) if(!unit.embarked && !fleet.has(unit.id) && escapeFire(world,unit)) fireEscape.add(unit.id);
      dispatchFire(world,new Set([...fleet,...fireEscape]));
      advanceQuarrels(world,fireEscape);
      const pursuing = advanceAttackOrders(world,fireEscape);
      for (const unit of aliveUnits(world)) if (unit.inCombat || unit.marching) unit.inCombat = unit.marching = false;
      const fighters = conflict?.tick(world,fireEscape) ?? new Set();
      kingdoms.capture(world);
      const wildlife=living.livingTick(world,new Set([...fighters,...pursuing,...fireEscape]));
      const ranges = new Map();
      for (const camp of world.camps) ranges.set(camp.id,foodRange(camp,members(world,camp)));
      for (const unit of aliveUnits(world)) if (!fleet.has(unit.id) && !fireEscape.has(unit.id) && !unit.embarked) {
        if(wildlife?.has(unit.id)){
          if (!unit.task && canReassign(unit)) {
            if (dailyReassign) dailyReassign.push(unit);
            else assignNext(world,unit);
          }
          continue;
        }
        if (fighters.has(unit.id)) unit.rejoinTask ??= unit.previous;
        else if (!unit.quarrel && !pursuing.has(unit.id)) {
          if (unit.rejoinTask != null) {
            resumeTaskAfterFight(world,unit,unit.rejoinTask);
            unit.rejoinTask = null;
          }
          taskTick(world,unit,dailyReassign);
        }
        const camp = campAt(world, unit.camp);
        if (camp && distance(camp.p, unit.p) > ranges.get(camp.id)) unit.outsideTicks++;
      }
      sandbox?.tickFire(world);
      const dayPhase = world.tick % DAY;
      if (newDay) {
        const day = dayOf(world);
        if (world.ruins.length) {
          const standing=world.ruins.filter(ruin=>day-ruin.ruinSince<42 ||
            world.camps.some(c=>c.project?.repair && c.project.p===ruin.p));
          if (standing.length!==world.ruins.length) {
            world.ruins=standing;
            world.map.fieldRevision=(world.map.fieldRevision ?? 0)+1;
          }
        }
        updateTrips(world);
        finishDay(world);
        kingdoms.pruneExtinctRealms(world);
        if (day > 0 && day % 30 === 0) pruneDeadUnits(world);
        if (!stagger) {
          if (world.ford && world.laws.diplomacy) fordDay(world);
          diplomacyDay(world);
        updateWorldDevelopment(world);
          conflict?.pressureDay(world);
          kingdoms.politicsDay(world);
        } else updateWorldDevelopment(world);
      } else if (dayPhase === 1 && stagger) {
        if (world.ford && world.laws.diplomacy) fordDay(world);
        diplomacyDay(world);
      } else if (dayPhase === 2) {
        sandbox?.natureDay(world);
      } else if (dayPhase === 3 && stagger) {
        conflict?.pressureDay(world);
        kingdoms.politicsDay(world);
      } else if (dayPhase === 4) {
        const day = dayOf(world);
        for (const camp of world.camps) if (camp.formed && ((day + camp.id) % 3 === 0 || !camp.maritimeInit)) {
          camp.maritimeInit = true;
          kingdoms.maritimeDay(world, camp);
        }
      } else if (dayPhase === 7) {
        kingdoms.developmentDay(world);
      } else if (dayPhase === 5) {
        if (world.level >= 3) supplyDay(world);
      }
      if (stagger && (dayPhase===2 || dayPhase===4 || dayPhase===6)) {
        const day=dayOf(world);
        for (const camp of world.camps) if(camp.planningDay===day && (camp.planningPhase ?? 6)===dayPhase) {
          const people=members(world,camp);
          delete camp.planningDay;
          delete camp.planningPhase;
          if(!people.length || !camp.formed)continue;
          const need=rationNeed(world,people);
          if((day+camp.id)%2===0 || camp.ironSite==null)prospectIron(world,camp,people);
          updateProject(world,camp,people,need);
          dispatchIdleWallBuilder(world,camp,people);
          if((day+camp.id)%2===0 || camp.survey)departure(world,camp,people,need);
        }
      }
      if (dayPhase===6 && dayOf(world)%3===0) {
        kingdoms.pruneExtinctRealms(world);
        sandbox?.updateZones(world,true);
      }
      if (!newDay && world.laws.hunger) for (const camp of world.camps) if (camp.formed && camp.low) {
        const people=members(world,camp);
        if (people.length<40) continue;
        const need=rationNeed(world,people);
        if(camp.store.food<need*.38) reassignFoodWorkers(world,camp,people,need);
      }
      if (world.laws.diplomacy) {
        treeTick(world,newDay);
        fruitsTick(world,newDay);
        findQuarrels(world);
      }
      if (dailyReassign) for (const unit of dailyReassign) {
        if (!unit.task && canReassign(unit)) assignNext(world,unit);
      }
      kingdoms.observeRoyalSeats(world);
    }
  }

  function serialize(world) {
    const { map, memberRevision, felledTrees, wildlifeEffects, sceneSounds, ...state } = world;
    const building = item => ({...item,tier:item.tier ?? 1,ruin:false});
    state.camps=state.camps.map(camp=>({...camp,buildings:camp.buildings.map(building),
      project:camp.project?building(camp.project):null}));
    const recent=new Map(state.events.filter(event=>Number.isSafeInteger(event.sequence)).map(event=>[event.sequence,event]));
    state.history=state.history.map(event=>{
      const copy=recent.get(event.sequence);
      return copy && (copy===event || JSON.stringify(copy)===JSON.stringify(event)) ? event.sequence : event;
    });
    return JSON.stringify({ version:13, width:WIDTH, height:HEIGHT, state, map:{
      tiles:packLayer(map.tiles), resource:packLayer(map.resource), capacity:packLayer(map.capacity),
      stock:packLayer(map.stock,value=>{
        if (Number.isInteger(value)) return value;
        // Nine significant digits preserve floats after the Float32Array restore.
        const short=Number(value.toPrecision(9));
        return Math.fround(short)===value?short:value;
      }),
      road:packLayer(map.road),fire:map.fire ? packLayer(map.fire) : null, burnt:map.burnt ? packLayer(map.burnt) : null,
      treeStage:map.treeStage ? packLayer(map.treeStage) : null,
      treeAge:treeGrowthByMap.has(map) ? packLayer(treeGrowthAge(map)) : null
    } });
  }

  function packLayer(layer,convert) {
    const values=Array.from(layer,convert), runs=[];
    for (let start=0;start<values.length;) {
      const value=values[start];
      let end=start+1;
      while (end<values.length && values[end]===value) end++;
      runs.push(end-start,value);
      start=end;
    }
    return runs.length<values.length ? {runs} : values;
  }

  function unpackLayer(layer,size) {
    if (Array.isArray(layer) || layer==null) return layer;
    const {runs}=layer;
    if (!Array.isArray(runs) || runs.length%2!==0 || runs.length>size*2) throw Error('存档地图数据无效');
    const result=new Array(size);
    let start=0;
    for (let i=0;i<runs.length;i+=2) {
      const length=runs[i],value=runs[i+1];
      if (!Number.isInteger(length) || length<1 || start+length>size) throw Error('存档地图区段无效');
      result.fill(value,start,start+length);
      start+=length;
    }
    if (start!==size) throw Error('存档地图长度不匹配');
    return result;
  }

  function restore(json) {
    kingdoms??=root.ShanheKingdoms;
    sandbox??=root.ShanheSandbox;
    living??=root.ShanheLiving;
    conflict??=root.ShanheWorldConflict;
    const { version,width,height,state,map:stored } = JSON.parse(json);
    const size = WIDTH * HEIGHT;
    if (version>=12 && stored && typeof stored==='object') {
      for (const key of ['tiles','resource','capacity','stock','road','fire','burnt','treeStage','treeAge']) {
        stored[key]=unpackLayer(stored[key],size);
      }
      if (Array.isArray(state?.events) && Array.isArray(state.history)) {
        const recent=new Map(state.events.map(event=>[event?.sequence,event]));
        state.history=state.history.map(entry=>{
          if (typeof entry!=='number') return entry;
          if (!recent.has(entry)) throw Error('存档纪事引用无效');
          return recent.get(entry);
        });
      }
    }
    const position = p => Number.isInteger(p) && p >= 0 && p < size;
    const card = item => item && Number.isInteger(item.tier) && item.tier >= 0 && item.tier <= 4 &&
      typeof item.name === 'string' && [item.base,item.caps,item.skills,item.temper].every(Array.isArray) && item.base.length === 6;
    const array = (list,max) => Array.isArray(list) && list.length === size && list.every(n=>Number.isFinite(n) && n>=0 && n<=max);
    const score = n => Number.isFinite(n) && n >= 0;
    if (![10,11,12,13].includes(version) || width !== WIDTH || height !== HEIGHT || !Number.isInteger(state?.seed) || !Number.isSafeInteger(state.tick) || !score(state.tick) ||
        !['tickets','level','nextUnit','nextCard','nextCamp','warClock','nextBoat'].every(key=>score(state[key])) ||
        !Array.isArray(state.units) || state.units.some(unit=>!unit || !position(unit.p) || !position(unit.previous) || !card(unit.card) ||
          !Number.isInteger(unit.id) || !Array.isArray(unit.attrs) || unit.attrs.length!==6 || !score(unit.hp) || !score(unit.maxHp) ||
          unit.task && (!Array.isArray(unit.task.path) || !unit.task.path.every(position))) ||
        !Array.isArray(state.cards) || !state.cards.every(card) || !Array.isArray(state.camps) ||
        state.camps.some(camp=>!camp || !position(camp.p) || !camp.store || !Array.isArray(camp.buildings) ||
          camp.buildings.some(building=>!position(building?.p) || !structures[building.type] || fortificationType(building.type)&&(!score(building.hp)||!['h','v'].includes(building.wallAxis))) ||
          camp.fortification&&(!Number.isInteger(camp.fortification.radius)||camp.fortification.radius<4||camp.fortification.radius>9||camp.fortification.established!=null&&typeof camp.fortification.established!=='boolean'||camp.fortification.lastProject!=null&&!score(camp.fortification.lastProject)||!Array.isArray(camp.fortification.gates)||!camp.fortification.gates.every(position)||!validFortificationShape(camp)) ||
          (camp.project && (!position(camp.project.p) || !structures[camp.project.type] ||
             camp.project.shipKind!=null&&(camp.project.type!=='dock'||camp.project.upgradeFrom!=='dock'||camp.project.repair||!kingdoms.shipRecipe(camp.project.shipKind))))) ||
        !state.tribes || !state.milestones || !state.relations ||
        !['events','history','pairs','raids','recruits','expeditions','fruits','quarrels','zones','zoneCamps','boats'].every(key=>Array.isArray(state[key])) ||
        state.zones.length!==size/64 || state.zones.some(owner=>!Number.isInteger(owner)||owner<0) ||
        state.zoneCamps.length!==size/64 || state.zoneCamps.some(id=>!Number.isInteger(id)||id<0) ||
        !kingdoms.validState(state,position,version) ||
        version>=11 && !kingdoms.validDevelopment(state) ||
        version>=12 && (!Array.isArray(state.ruins) || state.ruins.some(b=>!position(b?.p) || !structures[b.type] ||
          b.ruin!==true || !Number.isInteger(b.ruinSince) || !score(b.ruinSince))) ||
        !living.validAnimals(state,position) ||
        !Array.isArray(state.discoveries?.kingdoms) ||
        !array(stored?.tiles,T.hill) || !array(stored.resource,RESOURCE.gold) || !array(stored.capacity,255) || !array(stored.stock,255) ||
        !array(stored.road,2) || stored.road.some(n=>!Number.isInteger(n)) ||
        stored.fire && !array(stored.fire,255) || stored.burnt && !array(stored.burnt,255) ||
        stored.treeStage && !array(stored.treeStage,2) || stored.treeAge && !array(stored.treeAge,255)) throw Error('存档版本或结构不匹配');
    const map = makeMap(state.seed,state.scenario);
    map.tiles.set(stored.tiles); map.resource.set(stored.resource); map.capacity.set(stored.capacity); map.stock.set(stored.stock);
    for(let p=0;p<size;p++)if(isWalkable(map,p)&&!isWater(map.tiles[p]))map.road[p]=stored.road[p];
    map.deposits = [];
    for (let p=0;p<size;p++) if (map.resource[p]>=RESOURCE.stone) map.deposits.push(p);
    if (stored.fire) map.fire = Uint8Array.from(stored.fire);
    if (stored.burnt) map.burnt = Uint8Array.from(stored.burnt);
    if (stored.treeStage) map.treeStage.set(stored.treeStage);
    if (stored.treeAge) treeGrowthAge(map).set(stored.treeAge);
    for(let p=0;p<size;p++)if(map.tiles[p]===T.forest && map.resource[p]===RESOURCE.wood &&
        map.stock[p]===0 && !map.treeStage[p])map.treeStage[p]=1;
    const world = { ...create(state.seed,state.scenario,map), ...state, map, felledTrees:[],
      laws:Object.fromEntries(Object.entries(DEFAULT_LAWS).map(([key,value])=>[key, typeof state.laws?.[key] === 'boolean' ? state.laws[key] : value])) };
    if (state.royalArchive) world.royalArchive=kingdoms.restoreRoyalArchive(state.royalArchive,state.tick,state.tribes);
    if (!state.economy) delete world.economy;
    ensureEconomy(world);
    for(const animal of world.animals)living.normalizeAnimal(world,animal);
    membersChanged(world);
    for (const boat of world.boats) kingdoms.normalizeBoat(boat,campAt(world,boat.camp));
    if(version===10){
      world.clans={};world.nextClan=1;world.nextGear=1;
      for(const realm of Object.values(world.tribes))delete realm.royalClan;
    }
    for (const camp of world.camps) {
      if(version===10)camp.armory=[];
      wireFood(camp);
      for (const item of [...camp.buildings,camp.project].filter(Boolean)) {
        item.ruin ??= false;
        if (!Number.isInteger(item.tier) || item.tier<1 || item.tier>=(buildingTiers[item.type]?.length ?? 2)) item.tier=1;
      }
      if (!camp.buildings.some(b=>b.type==='bonfire')) ensureBonfire(world,camp);
    }
    refreshFortifications(world);
    world.thrownItems=Array.isArray(state.thrownItems) ? state.thrownItems.filter(item=>item &&
      position(item.from) && position(item.to) && stockKeys[item.kind] && Number.isInteger(item.at) &&
      item.at<=world.tick && world.tick-item.at<throwLife) : [];
    for (const unit of world.units) {
      if(version===10){
        unit.level=1;unit.xp=0;unit.gear={weapon:null,armor:null};unit.clan=null;
        delete unit.relicForged;
      }
      if(version===10 && unit.militia && unit.task && workTasks.has(unit.task.type) && unit.task.type!=='haul')interrupt(world,unit);
      if(unit.fittingCargo!==true||!unit.alive)delete unit.fittingCargo;
      unit.priorTile=position(unit.priorTile)?unit.priorTile:unit.previous;
      unit.moveBudget=Number.isFinite(unit.moveBudget)?Math.max(0,unit.moveBudget):0;
      unit.moveVia=position(unit.moveVia)?unit.moveVia:null;
      if (unit.foodKind && !foodKinds.includes(unit.foodKind)) unit.foodKind=null;
      unit.facing=unit.facing===-1?-1:1;
      if(!unit.alive || unit.embarked || !validInside(world,unit,campAt(world,unit.camp),unit.task) ||
        (homeTasks.has(unit.task?.type) && !Number.isFinite(unit.task.stayTicks)))unit.insideBuilding=null;
      unit.job=Object.hasOwn(jobs,unit.job)?unit.job:null;
      unit.mood=Number.isFinite(unit.mood)?clamp(unit.mood,-100,100):20;
      unit.bestFriend=Number.isInteger(unit.bestFriend)?unit.bestFriend:null;
      unit.thought=typeof unit.thought==='string'?unit.thought:null;
      unit.brainCooldowns=unit.brainCooldowns && typeof unit.brainCooldowns==='object' && !Array.isArray(unit.brainCooldowns)?unit.brainCooldowns:{};
      unit.kills ??= 0;
      unit.titles ??= [];
      unit.favorite ??= !unit.parents && (unit.card.tier >= 3 || cardRank(unit.card) === 'SR+');
      makeFounder(unit,true);
    }
    return world;
  }

  const actionNames = { join:'前往营地', pioneer:'寻找落脚地', pickup:'取建造木料', build:'建造', rest:'歇息', travel:'外出拓荒', scout:'踏勘边地', reportSurvey:'回营报信', claim_land:'拓边宣称', equip:'领取石器', craft:'制作石器', returnTool:'归还石器',
    helpWood:'给伐木者搭手', assistBuild:'协助搭建防御工事', patrol:'巡逻领地', wander:'在村边散步', repair:'维修防御工事',
    aidWounded:'照料休养伤兵', eat:'回仓进食', homeRest:'回屋歇息', socialize:'找同伴聊天', play:'在城里玩耍', govern:'巡视城中', flee:'惊慌避敌', extinguish:'赶去扑火', treeNap:'树荫下打盹',
    forge:'锻造铁件', forgeHaul:'运铁件回仓', guard:'争夺黄金之树', fruit:'运送黄金果' };
  function describe(unit) {
    if (!unit.alive) return '已逝';
    if (unit.quarrel) return unit.attackTarget ? '执行攻击指令' : '正在交手';
    if (unit.embarked) return '船上航行';
    if (unit.expeditionBoat) return '前往海岸登船';
    if (unit.task?.type==='withdraw' && !unit.attackTarget && unit.insideBuilding==null) return '受伤退回聚落';
    if (unit.task?.type==='flee' && !unit.attackTarget) return '惊慌避敌';
    if (unit.inCombat) return '正在交战';
    if (unit.marching) return '集结推进';
    if (unit.insideBuilding!=null) return unit.task?.type==='withdraw'?'正在屋内养伤':unit.task?.type==='craft'?'正在工坊制器':'正在屋内歇息';
    if (unit.task?.type==='hunt') return '正在狩猎';
    if (unit.attackTarget) return '正在接近攻击目标';
    if (unit.task?.type==='withdraw') return '受伤退回聚落';
    if (unit.guard?.returning) return '守卫回营';
    if (unit.guard?.conflict === FORD_GUARD) return '前往渡口驻守';
    if (unit.guard?.conflict?.startsWith('fruit:')) return '参与黄金果争夺';
    if (unit.guard?.conflict) return '参与边境争夺';
    const task = unit.task;
    if (task?.type === 'travel' && task.mission) {
      if (task.returning) return '行旅返程';
      return task.mission === 'household' ? '随家人迁居' : task.mission === 'exchange' ? '运送易货' : '运送补给';
    }
    if(task?.type==='gather'&&task.reason===borderYieldReason&&task.cursor<task.path.length)return '避开争议，另寻采集地';
    if (task?.type === 'gather') return task.field ? '照料田地' : ['', '寻找食物', '采伐木材', '采集石头', '开采铁矿','开采金矿'][task.kind];
    if (task?.type === 'haul') return ['', '运粮回营', '运木回营', '运石回营', '运铁矿石回营','运金矿石回营'][unit.cargoKind];
    if(task?.type==='socialize' && task.reason===familyReason)return '去探望家人';
    if(task?.type==='socialize' && task.reason===amiableReason)return '主动去结识同伴';
    return actionNames[task?.type] ?? '观察周围';
  }

  function personWork(unit) {
    const learned = Object.entries(unit.practice ?? {}).filter(([key,count]) => trades[key] && count >= 2)
      .sort((a,b) => b[1] - a[1] || aptitude(unit,b[0]) - aptitude(unit,a[0]));
    const task = unit.task;
    const walking = task?.cursor < task?.path.length;
    const wood = unit.alive && (task?.type === 'gather' && task.kind === RESOURCE.wood || task?.type === 'haul' && unit.cargoKind === RESOURCE.wood);
    const phase = wood ? (task.type === 'gather' ? (walking ? 0 : 1) : (walking ? 2 : 3)) : null;
    return {
      specialty: learned[0] ? trades[learned[0][0]].label : '',
      reason: task?.reason ?? (task?.type === 'reportSurvey' ? '把实地见闻带回营地' : ''),
      destination: unit.alive && walking ? task.target : null,
      wood: wood ? { phase, cargo: unit.cargo } : null,
      pausedWood: unit.alive && Boolean(unit.pausedWood),
      woodPartner: task?.mentor ?? task?.woodMentor ?? task?.helper ?? null,
      woodTraining: unit.woodTraining ?? null,
      notes: unit.workNotes ?? []
    };
  }

  root.Shanhe = { WIDTH, HEIGHT, DAY, YEAR, DEFAULT_SEED, T, RESOURCE, tiers, stats, talentText, structures, buildingLimits, index, xOf, yOf, dayOf,
    ageOf, distance, hash, realmColors, realmColorIndex, newRealmColor, newRealmName, royalNamingStyle, namingStyleLabel, isWalkable, create, draw, deploy, advance, members, membersByCamp, aliveUnits, reportCamp, personAt, beds, houseCapacity,
    support, describe, rarityFor, birthRarity, serialize, restore, foodRange, tribeOf, leaderOf, upgradeChecks, industryHint, settlementHint, openPack,
    treeReport, fruitRaidReadout, treeContains, treeAltarContains, treeAltarTiles, diplomacyReport, routeReport, frontierReport, surveyReport, personWork, fordReport, fordLandings, cardOdds, cardRank, cardHistory, isWater, DEFAULT_LAWS,
    validCardTemplate, createDefaultCardCatalog, cardCatalog, commandAttack, stopAttack, workNeeds, provokeWar, BLOODLINES,
    ECONOMY, ensureEconomy, grantCurrency, spendCurrency, historicalState, pullGacha, gachaRates,
    ACHIEVEMENTS, ACHIEVEMENT_CATEGORIES, RARE_AWAKEN_SKILLS, getAchievements, claimAchievement, claimAllAchievements,
    syncAchievements: achOnWorldSync, drainAchievementNotices, resetAchievements, setAchievementStorage,
    throwLife, jobs, pruneDeadUnits, damageBoat, settlementSim: { repairOrderTarget,repairWorkTarget,fortificationAt,fortificationHas,fortificationType,militaryWallBlocks,refreshFortifications,insideFortification,fortificationRing,fortificationCorner,planFortification,reservedWall,validateFortificationPlan,cancelFortificationPlan,hasFittingCargo,industrySiteAvailable,industryInputAvailable,deliveryFoodKind,recentDeliveryItems,treeGuardEligible,treeContestants,treeBattleParticipants,granaryFlows,fordSiteGuards,fordBattleParticipants,fruitRaidActive,fruitRaidGuards,localBattleParticipants,localContestRivals,localContestPresent, reliefGranary, reliefGranaryPatron, freightMember, freightArrived, socialVisitStatus, woodMentorStatus, shelterCareStatus, shelterCareEvent, recentCareActions, grainReliefStatus, wellFireStatus, rescueSpecialty, rescueSplash, recentFireActions, repairSpecialty, meleeDamageFactor, recipe, projectStatus, projectMaterialsOnSite, gainRenown, landRoute, traversalRevision, membersChanged, moveMember, setTask, uniqueName, safeWalk, residentTerrain, residentTrail, beginFrameBatch, hallTier, moodEvent, interrupt, flee, escapeFire, exitBuilding, routes, order, gatherSpot, woodLesson, buildingPlot, reachableIron, farmArea, makeCamp, makeCard, makeUnit, taskTick, buildEffort, renewStocks, cancelExpansion, growFields, feedCamp, releaseBuilder, log, random, inheritLineage, neighbors, killUnit, pruneDeadUnits, returnGuard, resumeTaskAfterFight, updateWorldDevelopment, canTravel, viableFrontier, frontierSite, withdrawBlocked, rockFreeThrow, updateProject, planDockProject, spreadTarget, ringSlot, militaryCenter, orderAtCamp, orderRetreat, ensureRoyalRetreat, royalRetreatTaskValid, retreatPathValid, retreatShelterAt, shelteringFromBattle, hasHome, clearTreeStage, clearForestTile, clearCampForest, inCampClearing, hasAdjacentWood, plantForestWood } };

  if (typeof module !== 'undefined' && module.exports) {
    require('./combat-sim.js');
    require('./battle-abilities.js');
    require('./world-conflict.js');
    require('./sandbox.js');
    require('./kingdom.js');
    require('./living-world.js');
  }
})(globalThis);
