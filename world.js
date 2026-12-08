(function (root) {
  'use strict';

  const WIDTH = 160, HEIGHT = 112, DAY = 8, YEAR = 12, DEFAULT_SEED = 71283;
  const DEFAULT_LAWS = Object.freeze({ reproduction:true, oldAge:true, hunger:true, diplomacy:true, disasters:true, rebellion:true });
  const historicalCards = root.ShanheHistoricalCards ??
    (typeof require === 'function' ? require('./historical-cards.js') : []);
  const sharedAbilities = root.ShanheAbilities ?? (typeof require === 'function' ? require('./arena-abilities.js') : null);
  const T = { sea:0, deepSea:0, ford:1, grass:2, forest:3, rock:4, sand:5, meadow:6, shallow:7 };
  const tiers = ['N', 'R', 'SR', 'SSR', 'UR'];
  const stats = ['力量', '体质', '敏捷', '智力', '采集', '统御'];
  const PLUS_SHARE = .10;
  const personality = ['忠诚', '重亲情', '谨慎', '好战', '随和', '勤勉', '好奇', '坚忍', '乐观', '独处', '节俭', '宽厚', '勇敢', '沉着', '冒险'];
  const normalTalents = ['巧手', '识果', '耐劳', '巧居'];
  const familyNames = [...'沈林陶卫谢柳陆许顾宋闻周梁何曲温祝夏邵岑白乔江方陈唐'];
  const givenNames = ['禾', '予安', '知远', '青岚', '云舒', '望溪', '长乐', '听秋', '明川', '朝宁', '叶初', '照月', '青禾', '嘉言', '允白', '栖迟', '简', '舟', '远山', '景和', '野', '夏宁'];
  const campNames = ['青溪', '松岫', '南芷', '临沅', '石浦', '白苇', '乔原', '温泽', '雁汀', '东岚', '青屿', '柳岸'];
  const RESOURCE = { food: 1, wood: 2, stone: 3, iron: 4 };
  const WORK_RANGE = 30, IRON_RANGE = 36, PROSPECT_STOCK = 7;
  const BORDER_WORK_DAYS = 8, BORDER_WORK_RANGE = 10;
  const borderResources = { [RESOURCE.wood]: '林地', [RESOURCE.stone]: '采石地', [RESOURCE.iron]: '矿带' };
  const SURVEY_RANGE = 31, SURVEY_RETRY = 12;
  const TREE_RANGE = 6, CLAIM_DAYS = 50, FRUIT_REST = 24;
  const stockKeys = ['', 'food', 'wood', 'stone', 'iron'];
  const structures = {
    tent: { name: '帐篷', cost: 2, work: 2.8, beds: 3 }, house: { name: '木屋', cost: 6, work: 5.8, beds: 5 },
    field: { name: '田地', cost: 3, work: 3.4, beds: 0 }, quarry: { name: '采石场', cost: 7, work: 4.8, beds: 0 },
    workshop: { name: '石器工坊', cost: 8, work: 5.2, beds: 0 },
    dock: { name: '沿海码头', cost: 8, work: 4, beds: 0 },
    forge: { name: '锻炉', cost: 9, work: 6, beds: 0 },
    granary: { name: '粮仓', cost: 8, work: 5, beds: 0 },
    barracks: { name: '兵营', cost: 12, stone: 5, work: 10, beds: 3, hp: 340, armor: .18 },
    palisade: { name: '木墙', cost: 10, stone: 2, work: 8, beds: 0, hp: 290, armor: .20 },
    capital: { name: '石制主城', cost: 20, stone: 14, work: 16, beds: 6, hp: 1200, armor: .32 },
    ...Object.fromEntries(Object.entries(sharedAbilities?.DEFENSES ?? {}).map(([type,defense]) => [type,
      { ...defense,cost:defense.cost.wood,stone:defense.cost.stone,beds:0 }]))
  };
  const buildingLimits = [null, { tent: 1, house: 2, field: 2 }, { tent: 1, house: 4, field: 4, quarry: 1, workshop: 1 }, { tent: 1, house: 6, field: 5, quarry: 1, workshop: 1 }];
  const upgradeCost = [null, { food: 6, wood: 10 }, { food: 10, wood: 12, stone: 6, iron: 3 }];
  for (let level = 3; level <= 6; level++) {
    buildingLimits[level] = { ...buildingLimits[3], house: level + 3, field: level + 2, forge: 1, granary: 1 };
  }
  for (let level = 2; level <= 6; level++) Object.assign(buildingLimits[level],{ barracks:1,palisade:2,capital:Number(level >= 3),cannon:1,frost:1 });
  const BLOODLINES = {
    conquest: { name:'霸王血脉', text:'近战伤害提高 9%，击退提高 20%。' },
    craft: { name:'巧匠传人', text:'采集和建造工作效率提高 15%。' },
    command: { name:'将门之后', text:'生命上限提高 8%，选入常备军的权重提高。' }
  };
  const talentText = { '巧手': '伐木产量增加 20%。', '识果': '采集食物产量增加 20%。', '耐劳': '执行工作时效率增加 12%。', '巧居': '实际入住的木屋增加 1 张床，同屋同档至多生效一次。', '熟悉物产': '采集食物产量增加 50%。', '巧作': '建造速度增加 30%。', '治水营田': '在田地劳动时产量增加 75%。', '随行参谋': '智力较高，可帮助附近的项羽解除负面效果。', '百工巧作': '建造速度增加 65%。', '霸王之勇': '近战伤害增加 20%。', '孤军冒进': '附近没有智力至少 8 的同部落成员时，生命恢复减半。', '千古一帝': '声望获取增加 50%，上限为 2000。', '营造法度': '同部落每栋木屋增加 1 张床，最多计入三名携带者。', '求知': '智力成长上限较高。' };

  talentText['渠田传习'] = '在本聚落参与日常建设时，本地农田每日长势提升 25%。多名携带者的效果不叠加。';
  talentText['纺具改良'] = '在本聚落时，最早建成的三栋木屋各增加 1 张床。可与巧居同时生效。';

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
  const distance = (a, b) => Math.hypot(xOf(a) - xOf(b), yOf(a) - yOf(b));
  function random(world) { return hash(world.seed + Math.imul(++world.randomCounter, 15485863)); }
  const dayOf = world => Math.floor(world.tick / DAY);
  const ageOf = (world, unit) => unit.deathAge ?? unit.startAge + Math.floor((dayOf(world) - unit.joinDay) / YEAR);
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

  function makeMap(seed, scenario = null) {
    const ford = scenario === 'ford';
    const size = WIDTH * HEIGHT;
    const tiles = new Uint8Array(size), resource = new Uint8Array(size), stock = new Float32Array(size), capacity = new Uint8Array(size);
    const ellipse = (x, y, cx, cy, rx, ry) => 1 - Math.hypot((x - cx) / rx, (y - cy) / ry);
    const coast = new Float32Array(size);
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
      const ridge = noise(seed + 247, x, y, 12) * 0.73 + noise(seed + 831, x, y, 4) * 0.27;
      const mountain = Math.hypot((x - 83) / 16, (y - 20) / 10) < 1.15 && ridge > 0.5;
      const forest = noise(seed + 617, x, y, 7) * 0.8 + hash(seed + sample * 17) * 0.2;
      tiles[p] = coast[p] < 0.1 ? T.sand : mountain || ridge > 0.82 ? T.rock : forest > 0.55 ? T.forest : forest < 0.35 ? T.meadow : T.grass;
      const sprout = hash(seed + sample * 293);
      if (basin) {
        const west = x < 59;
        const landing = fordLandings.includes(p);
        tiles[p] = !landing && forest > (west ? .56 : .43) ? T.forest : T.grass;
        if (!landing && sprout < (west ? .20 : .10)) { resource[p] = RESOURCE.food; capacity[p] = 8; }
        else if (!landing && tiles[p] === T.forest && sprout > .50) { resource[p] = RESOURCE.wood; capacity[p] = west ? 9 : 15; }
      }
      else if (tiles[p] === T.forest && sprout < 0.38) { resource[p] = 2; capacity[p] = 6 + Math.floor(sprout * 11); }
      else if (tiles[p] >= T.grass && tiles[p] !== T.rock && tiles[p] !== T.sand && sprout > 0.852) { resource[p] = 1; capacity[p] = 4 + Math.floor(sprout * 4); }
      stock[p] = capacity[p];
    }
    const deposits = [];
    for (let p = 0; p < size; p++) {
      if (resource[p] || ford && fordLandings.includes(p) || ![T.grass,T.forest,T.meadow].includes(tiles[p])) continue;
      const sample = xOf(p) < 124 && yOf(p) < 86 ? xOf(p) + yOf(p) * 124 : p + 20_000;
      const roll = hash(seed + sample * 367 + 18711);
      const nearRock = neighbors(p).some(q => tiles[q] === T.rock);
      const ironChance = ford && xOf(p) >= 63 && xOf(p) <= 87 ? .035 : nearRock ? .075 : .009;
      if (roll < ironChance) resource[p] = RESOURCE.iron;
      else if (roll > (nearRock ? .79 : .941)) resource[p] = RESOURCE.stone;
      if (resource[p]) {
        stock[p] = capacity[p] = resource[p] === RESOURCE.iron ? 19 : 28;
        deposits.push(p);
      }
    }
    return { tiles, resource, capacity, stock, coast, deposits,road:new Uint8Array(size),revision:0 };
  }

  function create(seed = DEFAULT_SEED, scenario = null, terrain = null) {
    const ford = scenario === 'ford' ? { p: FORD, owner: null, stage: 'neutral', trades: 0 } : null;
    const world={ seed, scenario:scenario ?? 'continent', tick: 0, randomCounter: 0, nextUnit: 1, nextCamp: 1, nextCard: 1, level: 1, tickets: 50, drawCount: 0,
      units: [], cards: [], camps: [], tribes: {}, pairs: [], events: [], expeditions: [], nextTrip: 1, ironRevealed: false, packs: [],
      tree: null, fruits: [], relations: {}, quarrels: [], raids: [], recruits: [], warClock: 0, ford,
      laws:{ ...DEFAULT_LAWS }, zones:Array(WIDTH*HEIGHT/64).fill(0), zoneCamps:Array(WIDTH*HEIGHT/64).fill(0), boats:[], nextBoat:1, plots:{}, history:[], discoveries:{ kingdoms:[], population:0, generation:0 },
      animals:[],nextAnimal:1,
      milestones: { births: 0, deaths: 0, cropHarvests: 0, camps: 0, house: false, field: false, trips: 0 }, map: terrain ?? makeMap(seed,scenario) };
    world.map.road??=new Uint8Array(WIDTH*HEIGHT);
    if(!terrain)root.ShanheLiving.populate(world);
    return world;
  }

  function log(world, type, message, at = null, unit = null) {
    const kingdom = ['定居','建国','领袖','结盟','开战','备战','停战','破阵','自治','威胁','争议','独立','占领','灭国','突围','谋划','接旗','登陆','码头','造船','远航','拓荒'].includes(type);
    const favorite = Boolean(personAt(world,unit)?.favorite);
    const event = { tick:world.tick, type,message,at,unit,kingdom,favorite, sequence:world.eventSequence = (world.eventSequence ?? 0) + 1 };
    world.events.unshift(event);
    if (world.events.length > 150) world.events.length = 150;
    if (kingdom || favorite || ['出生','逝世','阵亡','天命','里程碑奖励','黄金果','星标','战功','弑君'].includes(type)) {
      world.history.unshift(event);
      if (world.history.length > 600) world.history.length = 600;
    }
  }

  function rarityFor() {
    return [6250,2450,1050,210,40];
  }

  function availableHistorical(world, catalog = cardCatalog()) {
    const acquired = new Set([...world.cards,...world.units.map(unit => unit.card)].map(card => card.historical ?? card.key));
    return catalog.filter(card => card.rank === 'SR+' && !acquired.has(card.key));
  }

  function cardOdds(world) {
    const catalog = cardCatalog();
    let [n,r,sr,ssr,ur] = rarityFor();
    if (!catalog.some(card => card.tier === 3)) { n += ssr; ssr = 0; }
    if (!catalog.some(card => card.tier === 4)) { n += ur; ur = 0; }
    const plus = availableHistorical(world,catalog).length ? sr * PLUS_SHARE : 0;
    return { n,r,sr:sr-plus,plus,ssr,ur };
  }

  function cardRank(card) { return card.historical || card.rank === 'SR+' ? 'SR+' : tiers[card.tier]; }
  function cardHistory(card) {
    if (card.historical && card.history && card.source) return card;
    return historicalCards.find(item => item.key === card.historical);
  }
  function rollTier(world, weights) {
    let roll = random(world) * weights.reduce((sum, weight) => sum + weight, 0);
    for (let i = 0; i < weights.length; i++) { roll -= weights[i]; if (roll < 0) return i; }
    return 0;
  }

  function makeCard(world, tier) {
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
    const name = familyNames[Math.floor(random(world) * familyNames.length)] + givenNames[Math.floor(random(world) * givenNames.length)];
    return { id, name, tier, sex, base, caps, skills, temper, portrait: Math.floor(random(world) * 700) };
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
    const { key,name,tier,sex,base,caps,skills,temper,portrait,rank,history,source } = template;
    const card = { id: world.nextCard++, key, name, tier, sex, base: [...base], caps: [...caps],
      skills: [...skills], temper: [...temper], portrait: Number.isInteger(portrait) ? portrait : 0, ...root.ShanheKingdoms.cardFields(template) };
    if (rank === 'SR+') Object.assign(card,{ historical: key, history, source });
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

  function receiveCards(world, amount) {
    const result = [];
    const rates = rarityFor();
    const catalog = cardCatalog();
    const ordinary = tiers.map((_,tier) => catalog.filter(card => card.tier === tier && card.rank !== 'SR+'));
    for (const tier of [3,4]) if (!ordinary[tier].length) { rates[0] += rates[tier]; rates[tier] = 0; }
    for (let i = 0; i < amount; i++) {
      const tier = rollTier(world,rates);
      const special = tier === 2 ? availableHistorical(world,catalog) : [];
      const candidates = special.length && random(world) < PLUS_SHARE ? special : ordinary[tier];
      const card = materializeCard(world,candidates[Math.floor(random(world) * candidates.length)]);
      world.drawCount++;
      world.cards.push(card);
      result.push(card);
    }
    return result;
  }

  function draw(world, count = 1, profileTickets = 0) {
    const drawn = receiveCards(world, Math.min(count, world.tickets + profileTickets));
    world.tickets = Math.max(0, world.tickets - drawn.length);
    return drawn;
  }

  function openPack(world) {
    const pack = world.packs.shift();
    return pack ? receiveCards(world, pack.count) : [];
  }

  function makeUnit(world, card, p, parents = null, camp = null) {
    card = { ...card, ...root.ShanheKingdoms.cardFields(card) };
    const unit = { id: world.nextUnit++, card, p, previous: p, camp, home: null, joinDay: dayOf(world), startAge: parents ? 0 : 18,
      parents, generation:parents ? 1 + Math.max(...parents.map(id=>personAt(world,id)?.generation ?? 0)) : 0, favorite:false, kills:0, titles:[], spouse: null, task: null, cargo: 0, cargoKind: 0, hp: 88 + card.base[1] * 2, maxHp: 88 + card.base[1] * 2,
      renown: 1, ageLimit: 64 + Math.floor(random(world) * 20), attrs: card.base.slice(), skilledWork: 0, alive: true,
      hungry: 0, outsideTicks: 0, joinedDay: null, trip: null };
    world.units.push(unit);
    return unit;
  }

  function deploy(world, cardId, p) {
    const hand = world.cards.findIndex(card => card.id === cardId);
    if (hand < 0 || !isWalkable(world.map, p) || isWater(world.map.tiles[p])) return null;
    const [card] = world.cards.splice(hand, 1);
    const unit = makeUnit(world, card, p);
    makeFounder(unit);
    unit.favorite = card.tier >= 3 || cardRank(card) === 'SR+';
    log(world, '投放', `${card.name}来到山河。`, p, unit.id);
    return unit;
  }

  function makeFounder(unit, migrating = false) {
    if (unit.parents || unit.card.tier < 2 || unit.legend) return;
    const card = root.ShanheAbilities?.arenaCard(unit.card) ?? unit.card;
    unit.card = card;
    const tier = card.tier;
    unit.legend = ['','','开国先祖','传奇豪杰','不世名将'][tier];
    unit.ageLimit += [0,0,25,43,62][tier];
    if (migrating) return;
    unit.hp = unit.maxHp = Math.round(unit.maxHp * [1,1,1.11,1.24,1.47][tier]);
  }

  function neighbors(p) {
    const x = xOf(p), y = yOf(p);
    return [x > 0 ? p - 1 : -1, x + 1 < WIDTH ? p + 1 : -1, y > 0 ? p - WIDTH : -1, y + 1 < HEIGHT ? p + WIDTH : -1];
  }

  function routes(map, start, limit = Infinity, destination = null, canWalk = isWalkable) {
    const length = map.tiles.length;
    const queue = new Int32Array(length), steps = new Int16Array(length).fill(-1), previous = new Int32Array(length).fill(-1);
    queue[0] = start; steps[start] = 0;
    let read = 0, size = 1;
    while (read < size) {
      const p = queue[read++];
      if (p === destination) break;
      if (steps[p] >= limit) continue;
      for (const n of neighbors(p)) if (canWalk(map, n) && steps[n] === -1) {
        queue[size++] = n; steps[n] = steps[p] + 1; previous[n] = p;
      }
    }
    return { queue, size, steps, previous };
  }

  function pathFrom(search, start, target) {
    if (target < 0 || search.steps[target] < 0) return null;
    const path = [];
    for (let p = target; p !== start; p = search.previous[p]) path.push(p);
    return path.reverse();
  }

  function order(world, unit, type, target, other = {}) {
    const search = routes(world.map, unit.p, Infinity, target);
    const path = pathFrom(search, unit.p, target);
    if (!path) return false;
    unit.task = { type, target, path, cursor: 0, progress: 0, ...other };
    return true;
  }

  function ferryRoute(map, start, target) {
    const land = routes(map,start,Infinity,target);
    if (land.steps[target] >= 0) return land;
    return routes(map,start,Infinity,target,(terrain,p) => p >= 0 && p < terrain.tiles.length && terrain.tiles[p] !== T.rock);
  }

  function orderFerry(world, unit, type, target) {
    const path = pathFrom(ferryRoute(world.map,unit.p,target),unit.p,target);
    if (!path) return false;
    unit.task = { type, target, path, cursor: 0, progress: 0 };
    return true;
  }

  function campAt(world, id) { return world.camps.find(camp => camp.id === id); }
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
  function members(world, camp) { return world.units.filter(unit => unit.alive && unit.camp === camp.id); }
  function tribeOf(world, camp) { return camp ? world.tribes[camp.tribe] : null; }
  function tribePopulation(world, id) {
    const camps = new Set(world.camps.filter(camp => camp.formed && camp.tribe === id).map(camp => camp.id));
    return world.units.filter(unit => unit.alive && camps.has(unit.camp));
  }
  function leaderOf(world, camp) {
    const leader = camp ? personAt(world, camp.leader) : null;
    return leader?.alive && leader.camp === camp.id ? leader : null;
  }
  function buildingCount(camp, type) { return camp.buildings.filter(building => building.type === type).length; }
  const has = (unit, skill) => unit.card.skills.includes(skill);
  const temper = (unit, trait) => unit.card.temper.includes(trait);

  function makeCamp(world, at, tribe = null) {
    const id = world.nextCamp++;
    const name = campNames[(id + world.seed) % campNames.length] + (id > campNames.length ? ` ${id}` : '');
    const camp = { id, p: at, tribe: tribe ?? id, name, formed: false, opened: dayOf(world), store: { food: 0, wood: 0, stone: 0, iron: 0, tools: 0 },
      buildings: [], project: null, army:null, capture:0, captureBy:null, captureLocked:false, loyalty:1000, founder: null, leader: null, deposits: 0, today: { gain: 0, usual: 0, extra: 0 },
      last: { gain: 0, usual: 0, extra: 0 }, low: false, lastTrip: -60, stableDays: 0, harvests: 0 };
    world.tribes[camp.tribe] ??= { level: 1, seat: id, name, maxCities:2 };
    world.camps.push(camp);
    return camp;
  }

  function join(world, unit, camp) {
    unit.camp = camp.id;
    unit.joinedDay = dayOf(world);
    unit.home = null;
    unit.task = null;
    unit.pausedWood = null;
    if (camp.formed) log(world, '迁居', `${unit.card.name}在${camp.name}安顿下来。`, camp.p, unit.id);
  }

  function siteScore(map, p) {
    let food = 0, wood = 0;
    for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
      const x = xOf(p) + dx, y = yOf(p) + dy;
      if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT || dx * dx + dy * dy > 27) continue;
      const i = index(x,y), weight = 1 / (1 + Math.hypot(dx,dy) * 0.32);
      if (map.resource[i] === 1) food += weight;
      if (map.resource[i] === 2) wood += weight;
    }
    return Math.min(8, food) * 1.35 + Math.min(7, wood) * 0.65;
  }

  function settle(world, unit) {
    const search = routes(world.map, unit.p, 17);
    const locals = world.camps.filter(camp => search.steps[camp.p] >= 0 && members(world,camp).length).sort((a,b) => search.steps[a.p] - search.steps[b.p]);
    if (locals.length) { order(world, unit, 'join', locals[0].p, { site: locals[0].id }); return; }
    let target = unit.p, best = -Infinity;
    for (let i = 0; i < search.size; i++) {
      const p = search.queue[i];
      if (search.steps[p] > 6 || world.map.tiles[p] === T.ford || blockingResource(world,p)) continue;
      const score = siteScore(world.map, p) - search.steps[p] * 0.35;
      if (score > best) { target = p; best = score; }
    }
    order(world, unit, 'pioneer', target);
  }

  function houseCapacity(world, camp, building) {
    if (building.type !== 'house') return structures[building.type]?.beds ?? 0;
    const top = world.units.filter(unit => unit.alive && campAt(world, unit.camp)?.tribe === camp.tribe && has(unit, '营造法度')).length;
    const local = world.units.some(unit => unit.alive && unit.home === building.p && has(unit, '巧居'));
    const improved = world.units.some(unit => unit.alive && unit.camp === camp.id &&
      !unit.trip && !unit.guard && ageOf(world,unit) >= 18 && has(unit,'纺具改良')) &&
      camp.buildings.filter(item => item.type === 'house').slice(0,3).includes(building);
    return 5 + Number(local) + Math.min(3, top) + Number(improved);
  }

  function beds(world, camp) { return camp.buildings.reduce((sum, building) => sum + houseCapacity(world, camp, building), 0); }

  function assignHomes(world, camp, people) {
    const homes = camp.buildings.filter(building => structures[building.type]?.beds);
    for (const unit of people) if (!homes.some(home => home.p === unit.home)) unit.home = null;
    for (const home of homes) {
      const limit = houseCapacity(world, camp, home);
      people.filter(unit => unit.home === home.p).slice(limit).forEach(unit => { unit.home = null; });
    }
    for (const unit of people) if (unit.home === null) {
      const home = homes.find(building => people.filter(resident => resident.home === building.p).length < houseCapacity(world, camp, building));
      if (home) unit.home = home.p;
    }
  }

  function blockingResource(world, p) {
    const kind = world.map.resource[p];
    return kind && (kind !== RESOURCE.iron || world.ironRevealed);
  }

  function reachableIron(world, camp) {
    const search = routes(world.map, camp.p, IRON_RANGE);
    return { search, deposits: world.map.deposits.filter(p =>
      world.map.resource[p] === RESOURCE.iron && world.map.stock[p] >= 1 && search.steps[p] >= 0) };
  }

  function fordWoodDenied(world, camp, p) {
    return world.ford?.owner && world.ford.owner !== camp?.tribe && distance(world.ford.p,p) <= 5;
  }

  const gatheringRoutes = new WeakMap();
  function gatherRoutes(world, p, canWalk) {
    if (canWalk !== isWalkable) return routes(world.map,p,WORK_RANGE,null,canWalk);
    let cache = gatheringRoutes.get(world);
    if (!cache || cache.tick !== world.tick || cache.revision !== world.map.revision) {
      cache = { tick:world.tick, revision:world.map.revision, searches:new Map() };
      gatheringRoutes.set(world,cache);
    }
    if (cache.searches.has(p)) return cache.searches.get(p);
    const search = routes(world.map,p,WORK_RANGE);
    if (cache.searches.size < 48) cache.searches.set(p,search);
    return search;
  }

  function gatherSpot(world, unit, camp, kind, canWalk = isWalkable) {
    const search = gatherRoutes(world,unit.p,canWalk);
    const contested = Object.values(world.relations).filter(pair => pair.yielding === camp.tribe &&
      pair.disputed && pair.resource === kind && !root.ShanheKingdoms.war(pair));
    const claimed = new Map();
    for (const other of world.units) if (other.alive && other !== unit && other.task?.type === 'gather') {
      const p = other.task.target;
      claimed.set(p,(claimed.get(p) ?? 0) + 1);
    }
    let best = Infinity, choice = -1, field = false;
    for (const place of kind === 1 ? camp.buildings.filter(building => building.type === 'field' && building.crop >= 1) : []) {
      if (search.steps[place.p] < 0) continue;
      const score = search.steps[place.p] + distance(camp.p, place.p) * 0.68 - (has(unit,'治水营田') ? 10 : 3)
        - aptitude(unit,'field') * .6 + random(world) * 2;
      if (score < best) { choice = place.p; field = true; best = score; }
    }
    for (let i = 0; i < search.size; i++) {
      const p = search.queue[i];
      if (world.map.resource[p] !== kind || world.map.stock[p] < 1 || distance(camp.p,p) > 20) continue;
      if (kind === RESOURCE.wood && fordWoodDenied(world,camp,p)) continue;
      const claims = claimed.get(p) ?? 0;
      const avoiding = contested.some(pair => distance(pair.target,p) <= BORDER_WORK_RANGE);
      const score = search.steps[p] + distance(p, camp.p) * 0.72 + claims * 5 + Number(avoiding) * 10 +
        hash(p + unit.id * 571 + dayOf(world) * 73) * 2;
      if (score < best) { choice = p; field = false; best = score; }
    }
    if (choice < 0) return false;
    unit.task = { type: 'gather', target: choice, path: pathFrom(search, unit.p, choice), cursor: 0, kind, field, progress: 0 };
    return true;
  }

  function buildingPlot(world, camp, type) {
    const {map,zoneCamps}=world, sandbox=root.ShanheSandbox;
    const district=camp.formed && zoneCamps.includes(camp.id);
    const search=routes(map,camp.p,district?Infinity:6);
    const front = ['cannon','frost'].includes(type) && camp.army?.tactic==='fortify' &&
      (campAt(world,camp.army.target) ?? world.camps.find(other=>other.formed && root.ShanheKingdoms.enemies(world,camp.tribe,other.tribe)));
    const civil=['house','field'].includes(type), buildings=camp.buildings;
    const depth=civil?Math.min(18,Math.max(0,(buildings.filter(b=>b.type==='house'||b.type==='field').length-4)*1.4)):0;
    const taken=new Set(world.camps.flatMap(site=>[site.p,site.project?.p,...site.buildings.map(b=>b.p)]));
    taken.add(world.tree?.p);
    let best = Infinity, at = -1;
    for (let i = 1; i < search.size; i++) {
      const p=search.queue[i], steps=search.steps[p];
      if(steps<2 || map.tiles[p]===T.ford || district && zoneCamps[sandbox.zoneAt(p)]!==camp.id || blockingResource(world,p) || taken.has(p))continue;
      const open=[T.grass,T.meadow].includes(map.tiles[p]);
      let placement=steps;
      if(front)placement=distance(p,front.p)-distance(camp.p,front.p)+Math.abs(steps-5)*1.35;
      if(depth){
        const edge=buildings.reduce((nearest,b)=>Math.min(nearest,distance(b.p,p)),steps);
        const roadside=neighbors(p).some(q=>map.road[q]);
        placement=steps*.23+Math.abs(steps-depth-2)*.82+edge*.85-Number(roadside)*1.45+Number(Boolean(map.road[p]))*1.8;
      }
      const score = placement + (open ? 0 : type === 'field' ? 4 : 1.1) + hash(p + camp.id * 419) * 2;
      if (score < best) { best = score; at = p; }
    }
    return at;
  }

  function updateProject(world, camp, people, need) {
    if (camp.project || !people.length) return;
    const tribe = tribeOf(world,camp);
    const limits = buildingLimits[tribe.level];
    const parcels=world.zoneCamps.filter(id=>id===camp.id).length;
    const extra=Math.floor(Math.max(0,parcels-4)/2);
    const capacity = beds(world, camp);
    const houses = buildingCount(camp,'house'), fields = buildingCount(camp,'field');
    const stable = camp.store.food >= need * 0.85;
    let type = null;
    if (!capacity) type = 'tent';
    else if (camp.formed && stable) {
      if (!fields) type = 'field';
      else if (houses < limits.house+extra && capacity <= people.length + 1) type = 'house';
      else if (tribe.seat === camp.id && tribe.level === 1 && people.length >= 4) {
        if (fields < limits.field || fields < limits.field+extra && fields < Math.ceil(people.length/4)) type = 'field';
        else if (houses < limits.house || houses < limits.house+extra && capacity <= people.length+3) type = 'house';
      } else if (tribe.level >= 2 && people.length >= 3) {
        if (!buildingCount(camp,'quarry')) type = 'quarry';
        else if (!buildingCount(camp,'workshop')) type = 'workshop';
        else if (tribe.level >= 3 && tribe.seat === camp.id && world.level >= 3) {
          if (!buildingCount(camp,'forge')) type = 'forge';
          else if (!buildingCount(camp,'granary')) type = 'granary';
        }
      }
      if (!type && fields < Math.min(limits.field+extra, Math.ceil(people.length / 5))) type = 'field';
      if (!type && tribe.level >= 2 && people.length >= 6 && camp.store.food >= need * 1.85) {
        type = defensePlan(world,camp,people).find(plan => camp.store.wood >= structures[plan.type].cost &&
          camp.store.stone >= structures[plan.type].stone)?.type ?? null;
      }
    }
    if (!type || camp.store.wood < structures[type].cost || camp.store.stone < (structures[type].stone ?? 0)) return;
    const p = buildingPlot(world, camp, type);
    if (p >= 0) {
      const owner = people.find(unit => unit.alive && unit.legend && unit.card.abilities?.includes(type));
      camp.project = { p, type, progress: 0, materials: false, worker: null, ...(owner ? { architect:owner.id } : {}) };
    }
  }

  function defensePlan(world,camp,people) {
    const level = tribeOf(world,camp)?.level ?? 1;
    if (level < 2) return [];
    const entries = [];
    if (level >= 3) for (const unit of people) if (unit.legend) {
      for (const id of unit.card.abilities ?? []) {
        const type = root.ShanheAbilities?.ABILITIES[id]?.blueprint;
        if (type && !entries.some(entry => entry.type === type)) entries.push({ type });
      }
    }
    entries.push({ type:'barracks' },{ type:'palisade' });
    if (level >= 3) entries.splice(2,0,{ type:'capital' });
    return entries.filter(({ type }) => buildingCount(camp,type) < (type === 'palisade' ? 1 : buildingLimits[level][type]));
  }

  function workNeeds(world,camp,people = members(world,camp)) {
    const need = people.reduce((n,unit) => n + baseline(world,unit),0);
    const capacity = beds(world,camp);
    const plan = defensePlan(world,camp,people)[0];
    const site = structures[camp.project?.type ?? plan?.type];
    const target = { food:Math.ceil(need * 2.2), wood:Math.max(18,(site?.cost ?? 0) + 6),
      stone:Math.max(tribeOf(world,camp)?.level >= 2 ? 14 : 3,site?.stone ?? 0), beds:people.length + 2 };
    return { target, food:Math.max(0,target.food - camp.store.food), wood:Math.max(0,target.wood - camp.store.wood),
      stone:Math.max(0,target.stone - camp.store.stone), beds:Math.max(0,target.beds - capacity),
      freeBeds:Math.max(0,capacity - people.length) };
  }

  function staffCamp(world,camp,people) {
    if (!camp.formed) return;
    camp.needs = workNeeds(world,camp,people);
    root.ShanheKingdoms.recruit(world,camp,people);
    for (const unit of people) {
      const health = buildingCount(camp,'capital') ? Math.round((unit.maxHp - (unit.garrisonHp ?? 0)) * .10) : 0;
      if (health !== (unit.garrisonHp ?? 0)) {
        const change = health - (unit.garrisonHp ?? 0);
        unit.maxHp += change;
        unit.hp = Math.max(1,Math.min(unit.maxHp,unit.hp + Math.max(0,change)));
        unit.garrisonHp = health;
      }
    }
  }

  function roam(world,unit,camp,type) {
    const base = camp.p;
    const search = routes(world.map,base,type === 'patrol' ? 9 : 4);
    for (let i = 0; i < 5; i++) {
      const p = search.queue[Math.floor(hash(world.seed + unit.id * 391 + world.tick * 79 + i * 153) * search.size)];
      if (p === unit.p || search.steps[p] < (type === 'patrol' ? 5 : 1)) continue;
      if (order(world,unit,type,p)) return true;
    }
    return false;
  }

  function occupied(world, p) {
    return world.tree?.p === p || world.camps.some(camp => camp.p === p || camp.project?.p === p || camp.buildings.some(building => building.p === p));
  }

  function assignIndustry(world, unit, camp, people, level) {
    const hasStoneWorker = people.some(person => person.task?.kind === RESOURCE.stone || person.cargoKind === RESOURCE.stone);
    const workshop = camp.buildings.find(building => building.type === 'workshop');
    if (level >= 2 && workshop && !camp.store.tools && camp.store.stone >= 2 && camp.store.wood >= 1 &&
        !people.some(person => person.task?.type === 'craft') && order(world,unit,'craft',workshop.p)) return true;
    const forge = camp.buildings.find(building => building.type === 'forge');
    if (forge && ((camp.store.fittings ?? 0) < 9 || recentDeliveries(world,camp) < 2) && camp.store.iron >= .65 && camp.store.wood >= 1 &&
        !people.some(person => ['forge','forgeHaul'].includes(person.task?.type)) && order(world,unit,'forge',forge.p)) return true;
    const ironWorker = people.some(person => person.task?.type === 'equip' || person.task?.type === 'returnTool' || person.task?.kind === RESOURCE.iron || person.cargoKind === RESOURCE.iron);
    if (level >= 2 && world.ironRevealed && camp.store.tools > 0 && camp.store.iron < 9 && !ironWorker) {
      if (reachableIron(world,camp).deposits.length && order(world,unit,'equip',camp.p)) return true;
    }
    return !hasStoneWorker && camp.store.stone < (camp.needs?.target.stone ?? (level >= 2 ? 14 : 3)) && gatherSpot(world,unit,camp,RESOURCE.stone);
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

  function assignFood(world, unit, camp, reason) {
    if (has(unit,'善猎') && root.ShanheLiving.assignHunt(world,unit,camp))return true;
    if (!gatherSpot(world,unit,camp,RESOURCE.food))return root.ShanheLiving.assignHunt(world,unit,camp);
    unit.task.reason = reason;
    return true;
  }

  function noteWork(world, unit, message, p) {
    const notes = unit.workNotes ??= [];
    notes.unshift({ tick: world.tick, message, p });
    if (notes.length > 4) notes.pop();
  }

  function woodLesson(world, unit, people) {
    if (unit.woodTraining || (unit.practice?.wood ?? 0) >= 2 || ageOf(world,unit) < 18 ||
        unit.hungry || unit.pausedWood || people.some(person => person.task?.type === 'helpWood')) return false;
    const mentor = people.find(person => person !== unit && person.task?.type === 'gather' &&
      person.task.kind === RESOURCE.wood && !person.task.helper && ageOf(world,person) >= 18 && (person.practice?.wood ?? 0) >= 3);
    if (!mentor) return false;
    const task = mentor.task;
    const timeLeft = task.path.length - task.cursor + Math.ceil(Math.max(0,2.8 - task.progress));
    const search = routes(world.map,unit.p,timeLeft,task.target);
    const path = pathFrom(search,unit.p,task.target);
    if (!path) return false;
    unit.task = { type: 'helpWood', mentor: mentor.id, target: task.target, path, cursor: 0, progress: 0 };
    task.helper = unit.id;
    return true;
  }

  function handOffWood(world, mentor, camp, amount) {
    const helper = personAt(world,mentor.task.helper);
    if (!helper?.alive || helper.camp !== camp.id || helper.p !== mentor.p || helper.cargo ||
        helper.task?.type !== 'helpWood' || helper.task.mentor !== mentor.id ||
        !order(world,helper,'haul',camp.p,{ woodMentor: mentor.id })) return false;
    helper.cargo = amount;
    helper.cargoKind = RESOURCE.wood;
    noteWork(world,helper,`接过${mentor.card.name}砍下的 ${Number(amount.toFixed(1))} 份木材。`,helper.p);
    noteWork(world,mentor,`把木材交给${helper.card.name}运回。`,mentor.p);
    return true;
  }

  function discretionaryWork(world, unit, camp, calories) {
    const jobs = [];
    if (camp.store.food < calories * 4.5) jobs.push({
      kind: RESOURCE.food,
      value: Math.max(aptitude(unit,'food'),camp.buildings.some(plot => plot.type === 'field' && plot.crop >= 1) ? aptitude(unit,'field') : 0) +
        (1 - camp.store.food / (calories * 4.5)) * 3
    });
    if (!unit.pausedWood && camp.store.wood < 18) jobs.push({ kind: RESOURCE.wood, value: aptitude(unit,'wood') + (1 - camp.store.wood / 18) * 3 });
    return jobs.sort((a,b) => b.value - a.value).some(job => {
      if (!gatherSpot(world,unit,camp,job.kind)) return false;
      unit.task.reason = job.kind === RESOURCE.food ? '补充日常粮食储备' : '补充日常用木';
      return true;
    });
  }

  function emergencyWork(world, camp, people) {
    const present = people.filter(unit => !unit.trip && !unit.guard);
    let needed = Math.ceil(present.length * .65) -
      present.filter(unit => unit.task?.kind === RESOURCE.food || unit.cargoKind === RESOURCE.food).length;
    const candidates = present.filter(unit => !unit.cargo && (['rest','helpWood'].includes(unit.task?.type) ||
      unit.task?.type === 'gather' && [RESOURCE.wood,RESOURCE.stone].includes(unit.task.kind)));
    candidates.sort((a,b) => b.hungry - a.hungry || aptitude(b,'food') - aptitude(a,'food'));
    for (const unit of candidates) {
      if (needed <= 0) break;
      const task = unit.task;
      if (!assignFood(world,unit,camp,'聚落告急，暂停原工作补粮')) continue;
      needed--;
      if (task.kind === RESOURCE.wood) {
        unit.pausedWood = true;
        noteWork(world,unit,'聚落缺粮，暂停伐木，改去找粮。',unit.p);
      }
      if (task.type === 'helpWood') noteWork(world,unit,'聚落缺粮，暂且离开林地补粮。',unit.p);
    }
  }

  function assign(world, unit) {
    const camp = campAt(world, unit.camp);
    if (!camp) { settle(world, unit); return; }
    if (unit.guard) {
      const target = unit.guard.returning ? camp.p : unit.guard.target;
      if (unit.guard.conflict ? order(world,unit,'guard',target) : orderFerry(world,unit,'guard',target)) return;
    }
    const trip = world.expeditions.find(item => item.id === unit.trip);
    if (trip && order(world,unit,'travel',trip.returning || trip.phase === 'loading' ? camp.p : trip.target,
      { mission: trip.kind, returning: trip.returning })) return;
    if (unit.cargo > 0 && order(world, unit, 'haul', camp.p)) return;
    if (!unit.legend && unit.hp < unit.maxHp * .32 && unit.p !== camp.p && camp.store.food > 2 && order(world,unit,'withdraw',camp.p)) return;
    const people = members(world, camp);
    const calories = people.reduce((sum, other) => sum + baseline(world, other), 0);
    const foragers = people.filter(other => other.task?.kind === 1 || other.cargoKind === 1).length;
    const woodcutters = people.filter(other => other.task?.kind === 2 || other.cargoKind === 2).length;
    const project = camp.project;
    if (project && !project.worker && (camp.store.food > calories * 0.45 || project.type === 'tent') &&
        (project.materials || camp.store.wood >= structures[project.type].cost && camp.store.stone >= (structures[project.type].stone ?? 0))) {
      const assigned = project.materials ? order(world, unit, 'build', project.p) : order(world, unit, 'pickup', camp.p);
      if (assigned) { project.worker = unit.id; return; }
    }
    if (project?.architect && project.materials && (unit.id === project.architect || camp.store.food > calories * 1.4 &&
        !people.some(other => other.task?.type === 'assistBuild' && other.id !== project.architect)) &&
        order(world,unit,'assistBuild',project.p)) return;
    const steady = camp.store.food >= calories * 1.25;
    const hasShelter = camp.buildings.some(building => building.type !== 'field');
    const minFoodWorkers = Math.max(1, Math.ceil((people.length - people.filter(other => other.trip || other.guard).length) * (steady ? 0.46 : 0.65)));
    if (unit.pausedWood && camp.store.wood >= 18) unit.pausedWood = null;
    if (unit.pausedWood && camp.store.food >= calories * 2.5 && woodcutters < Math.max(1, Math.ceil(people.length * .32)) &&
        gatherSpot(world,unit,camp,RESOURCE.wood)) {
      unit.pausedWood = null;
      unit.task.reason = '余粮恢复，回来补木材';
      noteWork(world,unit,'余粮恢复，恢复伐木。',unit.task.target);
      return;
    }
    if ((foragers < minFoodWorkers || unit.hungry > 1) && assignFood(world,unit,camp,steady ? '维持聚落供粮' : '聚落余粮不足，优先补粮')) return;
    if (camp.store.wood >= 2 && camp.store.stone >= 1 && steady) {
      const damage = camp.buildings.find(building => structures[building.type]?.hp && building.hp < structures[building.type].hp * .65 &&
        !people.some(other => other.task?.type === 'repair' && other.task.target === building.p));
      if (damage && order(world,unit,'repair',damage.p)) return;
    }
    if (unit.militia && steady && people.length >= 10 && tribeOf(world,camp).level >= 2 && roam(world,unit,camp,'patrol')) return;
    if (unit.pausedWood && steady && woodcutters < Math.max(1, Math.ceil(people.length * .32)) &&
        gatherSpot(world,unit,camp,RESOURCE.wood)) {
      unit.pausedWood = null;
      unit.task.reason = '余粮恢复，回来补木材';
      noteWork(world,unit,'余粮恢复，恢复伐木。',unit.task.target);
      return;
    }
    const wantedWood = hasShelter ? Math.max(11,camp.needs?.target.wood - 6 || 0) : 3;
    if (!unit.pausedWood && camp.store.wood < wantedWood && woodcutters < Math.max(1, Math.ceil(people.length * 0.32)) && gatherSpot(world, unit, camp, 2)) return;
    if (steady && camp.formed && assignIndustry(world,unit,camp,people,tribeOf(world,camp).level)) return;
    if (camp.formed && steady) {
      if (camp.store.wood < 18 && unit.woodTraining && !unit.woodTraining.complete && !unit.pausedWood &&
          gatherSpot(world,unit,camp,RESOURCE.wood)) {
        unit.task.reason = '跟着熟手运过木材，这次自己试做';
        return;
      }
      if (people.length >= 6 && camp.store.food >= calories * 2 && camp.store.wood < 18 && woodLesson(world,unit,people)) return;
      if (discretionaryWork(world,unit,camp,calories)) return;
    } else {
      if (camp.store.food < calories * 4.5 && assignFood(world,unit,camp,'补充日常粮食储备')) return;
      if (!unit.pausedWood && camp.store.wood < 18 && gatherSpot(world,unit,camp,RESOURCE.wood)) return;
    }
    const target = unit.home ?? camp.p;
    if (camp.formed && !unit.hungry && unit.hp >= unit.maxHp * .7 && (world.tick + unit.id) % 3 !== 0 && roam(world,unit,camp,'wander')) return;
    if (order(world, unit, 'rest', target)) return;
    unit.task = { type: 'rest', target: unit.p, path: [], cursor: 0, progress: 0 };
  }

  function buildDone(world, camp, project, unit) {
    const hp = structures[project.type].hp;
    const built = { p: project.p, type: project.type, crop: project.type === 'field' ? 2 : 0, ...(hp ? { hp } : {}) };
    camp.buildings.push(built);
    root.ShanheLiving.connect(world,camp,built);
    unit.lifeEmote={kind:'spark',at:world.tick};
    camp.project = null;
    if (project.type === 'house') world.milestones.house = true;
    if (project.type === 'field') world.milestones.field = true;
    assignHomes(world, camp, members(world, camp));
    if (camp.buildings.filter(building => building.type === project.type).length <= 2) log(world, '建造', `${camp.name}建成${structures[project.type].name}。`, project.p, unit.id);
  }

  function buildEffort(world, unit) {
    return productivity(world, unit) * (has(unit,'百工巧作') ? 1.65 : has(unit,'巧作') ? 1.3 : 1) *
      (unit.lineage?.trait === 'craft' ? 1.15 : 1) * (unit.blessedUntil > world.tick ? 1.2 : 1);
  }

  function taskTick(world, unit) {
    if (!unit.task) assign(world, unit);
    const task = unit.task;
    if (!task) return;
    if (task.type === 'helpWood') {
      const mentor = personAt(world,task.mentor);
      if (!mentor?.alive || mentor.camp !== unit.camp || mentor.task?.helper !== unit.id || mentor.task.target !== task.target) {
        noteWork(world,unit,'同行采木已中止，重新领活。',unit.p);
        unit.task = null;
        return;
      }
    }
    if (task.type === 'gather' && task.kind === RESOURCE.wood) {
      const camp = campAt(world,unit.camp);
      const denied = fordWoodDenied(world,camp,task.target);
      if (denied || world.map.stock[task.target] < .65) {
        const changed = gatherSpot(world,unit,camp,RESOURCE.wood);
        const reason = denied ? '渡口林地已有管辖' : '原处木材已经采完';
        noteWork(world,unit,reason + (changed ? '，改去另一处。' : '，附近暂无可采林木。'),task.target);
        if (changed) unit.task.reason = reason;
        else unit.task = null;
        return;
      }
    }
    if (task.cursor < task.path.length) {
      unit.p = task.path[task.cursor++];
      return;
    }
    const camp = campAt(world, unit.camp);
    switch (task.type) {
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
        join(world, unit, local ?? makeCamp(world, unit.p));
        break;
      }
      case 'gather': {
        const crop = task.field ? camp?.buildings.find(building => building.p === unit.p) : null;
        const supply = crop ? crop.crop : world.map.stock[unit.p];
        if (supply < 0.65) {
          if (task.kind === RESOURCE.iron) { order(world,unit,'returnTool',camp.p); return; }
          break;
        }
        const factor = productivity(world, unit) * (has(unit,'耐劳') ? 1.12 : 1) * (temper(unit,'勤勉') ? 1.07 : 1) *
          (unit.lineage?.trait === 'craft' ? 1.15 : 1) * (unit.blessedUntil > world.tick ? 1.2 : 1);
        task.progress += factor;
        if (task.progress < 2.8) return;
        const purchased = Math.min(supply, (crop ? 3.25 : 1.95) + unit.attrs[4] * 0.14);
        let boost = 1;
        if (task.kind === RESOURCE.food) boost += (has(unit,'识果') ? .2 : 0) + (has(unit,'熟悉物产') ? .5 : 0) + (crop && has(unit,'治水营田') ? .75 : 0);
        if (task.kind === RESOURCE.wood && has(unit,'巧手')) boost += .2;
        const taken = task.kind === RESOURCE.stone && buildingCount(camp,'quarry') ? Math.min(supply,purchased * 1.65) : purchased;
        if (crop) { crop.crop -= purchased; camp.harvests++; world.milestones.cropHarvests++; unit.lifeEmote={kind:'spark',at:world.tick}; }
        else {
          world.map.stock[unit.p] -= taken;
          if (borderResources[task.kind]) (camp.workingGround ??= {})[unit.p] = { day: dayOf(world), kind: task.kind, unit: unit.id };
        }
        practice(unit,crop ? 'field' : stockKeys[task.kind]);
        unit.skilledWork++;
        if (unit.skilledWork % 8 === 0) unit.attrs[4] = Math.min(unit.card.caps[4], unit.attrs[4] + 0.15);
        const amount = taken * boost;
        if (task.helper && handOffWood(world,unit,camp,amount)) {
          unit.task = null;
          return;
        }
        unit.cargo = amount;
        unit.cargoKind = task.kind;
        order(world,unit,'haul',camp.storeAt ?? camp.p,{ soloWood: task.kind === RESOURCE.wood });
        return;
      }
      case 'helpWood':
        return;
      case 'haul':
        if (unit.cargoKind === RESOURCE.iron && !camp.store.iron) log(world,'采矿',`${camp.name}的${unit.card.name}运回铁矿石。`,camp.p,unit.id);
        camp.store[stockKeys[unit.cargoKind]] += unit.cargo;
        if (unit.cargoKind === RESOURCE.wood) {
          noteWork(world,unit,`运回 ${Number(unit.cargo.toFixed(1))} 份木材，已入仓。`,camp.p);
          if (task.woodMentor) unit.woodTraining = { mentor: task.woodMentor, complete: false };
          if (task.soloWood && unit.woodTraining && !unit.woodTraining.complete) {
            unit.woodTraining.complete = true;
            practice(unit,'wood');
            noteWork(world,unit,'首次独立采木并运回，伐木经验增加。',camp.p);
          }
        }
        if (unit.cargoKind === RESOURCE.food) { camp.today.gain += unit.cargo; camp.deposits++; }
        unit.cargo = 0; unit.cargoKind = 0;
        gainRenown(unit, 0.5);
        break;
      case 'equip':
        if (camp.store.tools > 0 && startMining(world,unit,camp)) return;
        break;
      case 'craft':
        task.progress += productivity(world,unit) * (has(unit,'百工巧作') ? 1.65 : 1);
        if (task.progress < 4) return;
        if (camp.store.stone >= 2 && camp.store.wood >= 1) {
          camp.store.stone -= 2; camp.store.wood -= 1; camp.store.tools++;
          practice(unit,'craft');
          log(world,'制器',`${camp.name}的${unit.card.name}制成一把石器。`,unit.p,unit.id);
        }
        break;
      case 'forge':
        task.progress += productivity(world,unit);
        if (task.progress < 4) return;
        if (camp.store.iron >= .65 && camp.store.wood >= 1) {
          camp.store.iron -= .65;
          camp.store.wood--;
          practice(unit,'forge');
          order(world,unit,'forgeHaul',camp.p);
          return;
        }
        break;
      case 'forgeHaul':
        camp.store.fittings = (camp.store.fittings ?? 0) + 1;
        camp.forgeDeliveries = (camp.forgeDeliveries ?? []).filter(day => day >= dayOf(world) - 24);
        camp.forgeDeliveries.push(dayOf(world));
        if (camp.store.fittings === 1) log(world,'锻造',camp.name + '的首件铁件入仓。',camp.p,unit.id);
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
        const cost = structures[build.type];
        if (camp.store.wood < cost.cost || camp.store.stone < (cost.stone ?? 0)) { build.worker = null; break; }
        camp.store.wood -= cost.cost;
        if (cost.stone) camp.store.stone -= cost.stone;
        order(world, unit, 'build', build.p, { materials: true });
        return;
      }
      case 'assistBuild':
      case 'build': {
        const build = camp?.project;
        if (!build || task.type === 'build' && build.worker !== unit.id || task.type === 'assistBuild' && (!build.materials || build.p !== task.target)) break;
        if (task.materials) build.materials = true;
        build.progress += buildEffort(world, unit);
        if (build.progress < structures[build.type].work) return;
        buildDone(world, camp, build, unit);
        practice(unit,'build');
        gainRenown(unit, 2);
        break;
      }
      case 'travel': {
        if (unit.trip) return;
        break;
      }
      case 'withdraw': {
        if (camp && camp.store.food >= .2 && unit.hp < unit.maxHp * .7) {
          camp.store.food -= .2;
          unit.hp = Math.min(unit.maxHp,unit.hp + 2.5);
          return;
        }
        break;
      }
      case 'repair': {
        const target = camp?.buildings.find(building => building.p === task.target);
        const maxHp = structures[target?.type]?.hp;
        if (!maxHp || !(target.hp < maxHp) || camp.store.wood < .4 || camp.store.stone < .2) break;
        target.hp = Math.min(maxHp,target.hp + 5 * buildEffort(world,unit));
        camp.store.wood -= .4;
        camp.store.stone -= .2;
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
      default:
        if (++task.progress < 2 + (unit.id % 3)) return;
        break;
    }
    unit.task = null;
  }

  function gainRenown(unit, value) {
    const cap = has(unit,'千古一帝') ? 2000 : [200, 250, 420, 750, 1200][unit.card.tier];
    unit.renown = Math.min(cap, unit.renown + value * (has(unit,'千古一帝') ? 1.5 : 1) * (temper(unit,'勤勉') ? 1.08 : 1));
  }

  function birthRarity(world, a, b) {
    const weight = rarityFor(world);
    weight[3] = weight[4] = 0;
    const total = a + b;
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

  function families(world, camp, people, need) {
    const eligible = people.filter(unit => !unit.trip && !unit.guard && !unit.marching && !unit.inCombat && ageOf(world, unit) >= 18);
    for (const adult of eligible) {
      const spouse = personAt(world, adult.spouse);
      if (spouse?.alive) continue;
      adult.spouse = null;
      const candidate = eligible.find(other => other.id !== adult.id && other.card.sex !== adult.card.sex && !personAt(world, other.spouse)?.alive && !sibling(adult, other));
      if (!candidate) continue;
      adult.spouse = candidate.id; candidate.spouse = adult.id;
      adult.lifeEmote=candidate.lifeEmote={kind:'heart',at:world.tick};
      const mother = adult.card.sex === '女' ? adult : candidate, father = mother === adult ? candidate : adult;
      world.pairs.push({ mother: mother.id, father: father.id, count: 0, last: -YEAR, bonded: dayOf(world) });
      if (world.pairs.length <= 5) log(world, '家族', `${mother.card.name}和${father.card.name}结为伴侣。`, camp.p, mother.id);
    }
    if (beds(world, camp) <= people.length || camp.store.food < need * 1.25) return;
    const present = new Map(eligible.map(unit => [unit.id,unit]));
    for (const pair of world.pairs) {
      if (pair.count >= 5 || dayOf(world) - pair.last < YEAR || dayOf(world) - pair.bonded < 2) continue;
      const mother = present.get(pair.mother), father = present.get(pair.father);
      if (!mother || !father || mother.spouse !== father.id || !mother.home || !father.home) continue;
      if (random(world) > 0.47) continue;
      const card = makeCard(world, rollTier(world, birthRarity(world, mother.card.tier, father.card.tier)));
      const child = makeUnit(world, card, mother.home, [mother.id, father.id], camp.id);
      inheritLineage(world,camp,child,[mother,father]);
      child.joinedDay = dayOf(world);
      pair.count++; pair.last = dayOf(world);
      world.milestones.births++;
      assignHomes(world, camp, members(world, camp));
      const lineage = child.lineage ? `传承了${child.lineage.name}的「${BLOODLINES[child.lineage.trait].name}」。` : '';
      log(world, '出生', `${card.name}出生在${camp.name}，父母是${mother.card.name}和${father.card.name}。${lineage}`, child.p, child.id);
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
      if (children.length > 3 || children.some(child => child.camp !== camp.id || !canTravel(child))) continue;
      const household = [adult,spouse,...children];
      if (population - household.length >= 8) return household;
    }
    const singles = available.filter(unit => !personAt(world,unit.spouse)?.alive);
    for (const adult of singles) {
      const partner = singles.find(unit => unit.card.sex !== adult.card.sex && !sibling(unit,adult));
      if (partner) return [adult,partner,...singles.filter(unit => unit !== adult && unit !== partner)].slice(0,size);
    }
    return null;
  }

  function viableFrontier(world, p) {
    return !blockingResource(world,p) && [T.grass,T.meadow].includes(world.map.tiles[p]) &&
      !world.camps.some(other => distance(other.p,p) < 14 && members(world,other).length);
  }

  function frontierSite(world, search) {
    let at = -1, value = 1.8;
    for (let i = 0; i < search.size; i++) {
      const p = search.queue[i];
      if (search.steps[p] < 24 || !viableFrontier(world,p)) continue;
      const score = siteScore(world.map, p) - search.steps[p] * 0.065;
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
    const available = people.filter(unit => ageOf(world,unit) >= 18 && unit.id !== camp.leader &&
      canTravel(unit) && unit.hungry < 2 && !['equip','returnTool','craft'].includes(unit.task?.type) &&
      (unit.task?.type !== 'gather' || unit.task.kind === RESOURCE.wood));
    if (!available.length) return;
    const at = frontierSite(world,routes(world.map,camp.p,SURVEY_RANGE));
    camp.lastSurvey = { day: dayOf(world), outcome: at < 0 ? 'noSite' : 'departed' };
    if (at < 0) return;
    available.sort((a,b) => aptitude(b,'scout') - aptitude(a,'scout') || b.attrs[2] - a.attrs[2] || a.id - b.id);
    const unit = available[0];
    if (order(world,unit,'scout',at,{ reason:'为聚落寻找可落脚的边地' })) {
      log(world,'踏勘',`${unit.card.name}离开${camp.name}，沿陆路踏勘。`,unit.p,unit.id);
    }
  }

  function departure(world, camp, people, need) {
    if (!camp.formed || people.length < 6 || dayOf(world) - camp.lastTrip < 22 ||
        world.expeditions.some(trip => trip.source === camp.id && !trip.dest)) return;
    if (camp.survey && !viableFrontier(world,camp.survey.p)) camp.survey = null;
    if (!camp.survey) { sendScout(world,camp,people,need); return; }
    if (people.length < 12 || camp.store.food < need * 3.4 || world.expeditions.some(trip => trip.source === camp.id)) return;
    const available = people.filter(unit => ageOf(world,unit) >= 18 && unit.id !== camp.leader && canTravel(unit));
    if (available.length < 6) return;
    const at = camp.survey.p;
    const search = routes(world.map, camp.p, SURVEY_RANGE, at);
    available.sort((a,b) => Number(temper(b,'冒险')) - Number(temper(a,'冒险')) || b.attrs[2] - a.attrs[2]);
    const size = Math.min(4, Math.floor(people.length / 4));
    const party = world.level >= 3 ? frontierHousehold(world,camp,available,size,people.length) : available.slice(0,size);
    if (!party) return;
    if (!party.some(unit => unit.card.sex === '男') || !party.some(unit => unit.card.sex === '女')) {
      const alternate = available.find(unit => unit.card.sex !== party[0].card.sex);
      if (alternate) party[party.length - 1] = alternate;
    }
    const lengths = party.map(unit => routes(world.map, unit.p, Infinity, at).steps[at]);
    if (lengths.some(steps => steps < 0) || search.steps[at] < 0) return;
    const farthest = Math.max(...lengths);
    const routeDays = Math.ceil((farthest + search.steps[at]) / DAY);
    const reserve = party.length * (routeDays * 1.3 + 1.5);
    if (camp.store.food - reserve < need * 1.5) return;
    const trip = { id: world.nextTrip++, source: camp.id, target: at, unitIds: party.map(unit => unit.id), food: reserve, opened: dayOf(world), returning: false };
    camp.store.food -= reserve;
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
    const woodCommitted = project && !project.materials && !personAt(world,project.worker)?.task?.materials ? structures[project.type].cost : 0;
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
      count('正式木屋',buildingCount(camp,'house'),2);
      count('农田',buildingCount(camp,'field'),2);
      count('农田收获',camp.harvests,2);
    } else {
      count('采石场',buildingCount(camp,'quarry'),1);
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
        if (world.map.resource[p] >= RESOURCE.stone) world.map.stock[p] = 0;
      }
    }
  }

  function startMining(world, unit, camp) {
    const { search, deposits } = reachableIron(world,camp);
    let target = -1, best = Infinity;
    for (const p of deposits) {
      const score = search.steps[p] + distance(camp.p,p) * .72 + hash(p + unit.id * 571 + dayOf(world) * 73) * 2;
      if (score < best) { target = p; best = score; }
    }
    if (target < 0) return false;
    unit.task = { type: 'gather', target, path: pathFrom(search,camp.p,target), cursor: 0, kind: RESOURCE.iron, field: false, progress: 0 };
    return true;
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
    log(world,'勘矿',`${camp.name}的居民在附近勘出一处浅层铁矿。`,target);
  }

  function upgradeTribe(world, camp, people) {
    const tribe = tribeOf(world,camp);
    const seat = campAt(world,tribe.seat);
    if (camp.formed && (!seat || !members(world,seat).length)) tribe.seat = camp.id;
    const pioneer = upgradeChecks(world,camp,people);
    if (!pioneer.length || !pioneer.every(item => item.passed)) return;
    for (const [stock,amount] of Object.entries(upgradeCost[tribe.level] ?? {})) camp.store[stock] -= amount;
    if (tribe.level === 5) {
      const fruit = readyFruit(world,camp);
      fruit.used = camp.tribe;
      log(world,'黄金果',camp.name + '使用了第 ' + fruit.round + ' 轮的黄金果。',camp.p,camp.leader);
    }
    tribe.level++;
    if(tribe.level===3)for(const site of world.camps)if(site.tribe===camp.tribe)root.ShanheLiving.connectTown(world,site);
    log(world,'部落升级',`${camp.name}部落自行升到 ${tribe.level} 级。`,camp.p,camp.leader);
    if ((tribe.rewardedLevel ?? tribe.level - 1) < tribe.level) {
      tribe.rewardedLevel = tribe.level;
      const reward = 2 * tribe.level;
      world.tickets += reward;
      log(world,'里程碑奖励',`${camp.name}升到部落 ${tribe.level} 级，获得 ${reward} 抽。`,camp.p,camp.leader);
    }
    if (tribe.level === 2 && !world.ironRevealed) {
      hideCoveredDeposits(world);
      world.ironRevealed = true;
      log(world,'世界进化','首个二级部落出现，世界铁矿已显露。',camp.p);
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
    if (camp.store.wood >= structures.tent.cost || beds(world,camp)) return '';
    const search = routes(world.map,camp.p,WORK_RANGE);
    for (let i = 0; i < search.size; i++) {
      const p = search.queue[i];
      if (world.map.resource[p] === RESOURCE.wood && distance(camp.p,p) <= 20) return '';
    }
    return '建帐篷需要木材，附近没有可步行采伐的林木。';
  }

  const SUPPLY_LABELS = { food: '粮食', wood: '木材', iron: '铁矿石' };
  const rationNeed = (world, people) => people.reduce((total,unit) => total + baseline(world,unit),0);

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
    if (root.ShanheKingdoms.war(pair) || world.plots[root.ShanheKingdoms.keyFor(source.tribe,destination.tribe)]?.type==='war') return false;
    return Boolean(a?.alliance && a.alliance === b?.alliance ||
      exchange && a?.level >= 3 && b?.level >= 3 && (!pair || pair.tension <= 25));
  }

  function canTravel(unit) {
    return !unit.trip && !unit.guard && !unit.cargo && !unit.embarked && !unit.expeditionBoat &&
      !['pickup','build','fruit','forge','forgeHaul','equip','returnTool','scout','reportSurvey','helpWood'].includes(unit.task?.type) &&
      unit.task?.kind !== RESOURCE.iron;
  }

  function availableStock(world, camp, key) {
    if (key === 'food') return Math.max(0,camp.store.food - rationNeed(world,members(world,camp)) * 3);
    if (key === 'wood') {
      const committed = camp.project && !camp.project.materials && !personAt(world,camp.project.worker)?.task?.materials
        ? structures[camp.project.type].cost : 0;
      return Math.max(0,camp.store.wood - 10 - committed);
    }
    return Math.max(0,camp.store.iron - 4);
  }

  function requestedSupply(source, destination) {
    const a = source.camp, b = destination.camp;
    if (b.store.food < destination.need * 2 && a.store.food > source.need * 4 + 8) {
      return { key: 'food', amount: Math.min(20,Math.ceil(destination.need * 3 - b.store.food)), priority: 3 };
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
    const vacancies = beds(world,destination.camp) - destination.people.length;
    if (source.camp.tribe !== destination.camp.tribe || vacancies < 1 || destination.camp.stableDays < 8 ||
        destination.camp.store.food < destination.need * 2) return null;
    for (const local of residents) {
      const distant = personAt(world,local.spouse);
      if (!distant?.alive || distant.camp !== destination.camp.id || distant.spouse !== local.id ||
          distant.trip || local.id === source.camp.leader || !canTravel(local)) continue;
      const children = residents.filter(child => ageOf(world,child) < 18 && child.parents?.includes(local.id) &&
        child.parents.includes(distant.id));
      if (children.some(child => !canTravel(child))) continue;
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
      if (children.some(unit => unit.camp !== source.camp.id || !canTravel(unit))) continue;
      const group = [...parents,...children];
      if (group.length <= vacancies && residents.length - group.length >= 8) return group;
    }
    return null;
  }

  function routeParty(world, trip, party, p) {
    for (const unit of party) order(world,unit,'travel',p,{ mission: trip.kind, returning: trip.returning });
  }

  function startRouteTrip(world, source, destination, party, options, steps) {
    const trip = { id: world.nextTrip++, source: source.id, target: destination.p, dest: destination.id,
      unitIds: party.map(unit => unit.id), food: 0, steps, opened: dayOf(world), phase: 'loading', returning: false, ...options };
    for (const unit of party) unit.trip = trip.id;
    routeParty(world,trip,party,source.p);
    world.expeditions.push(trip);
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
      const couriers = source.people.filter(unit => unit.id !== source.camp.leader && ageOf(world,unit) >= 18 && canTravel(unit));
      const courier = couriers.find(unit => !personAt(world,unit.spouse)?.alive) ??
        couriers.find(unit => !unit.task || unit.task.type === 'rest') ?? couriers[0];
      if (!courier) continue;
      let search = null, candidate = null;
      for (const destination of camps) {
        const limit = source.camp.tribe === destination.camp.tribe ? 48 : 68;
        if (source === destination || distance(source.camp.p,destination.camp.p) > limit ||
            world.expeditions.some(trip => trip.dest === destination.camp.id && !trip.returning ||
              trip.source === destination.camp.id && trip.dest === source.camp.id)) continue;
        const group = householdFor(world,source,destination);
        const shipment = group ? null : chooseShipment(world,source,destination);
        if (!group && !shipment) continue;
        search ??= routes(world.map,source.camp.p,68);
        const steps = search.steps[destination.camp.p];
        if (steps < 0 || steps > limit) continue;
        const score = (group ? 130 : shipment.cargo.priority * 24) - steps;
        if (!candidate || score > candidate.score) candidate = { destination, group, shipment, steps, score };
      }
      if (!candidate) continue;
      const { destination, group, shipment, steps } = candidate;
      const options = group ? { kind: 'household' } : { kind: shipment.payment ? 'exchange' : 'supply', ...shipment };
      startRouteTrip(world,source.camp,destination.camp,group ?? [courier],options,steps);
      source.camp.nextRouteDay = day + (group ? 22 : 10);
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
      else unit.task = null;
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
    if (trip.returning) {
      if (!party.every(unit => unit.p === source.p)) return true;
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
        trip.fordTrade ? !fordClosed(world.ford) && source.tribe !== destination.tribe : canSupply(world,source,destination,exchange)));
    if (trip.phase === 'loading') {
      if (!party.every(unit => unit.p === source.p) && dayOf(world) - trip.opened < 10) return true;
      const food = Math.ceil(party.length * (2 + trip.steps / DAY * 2.6));
      const reserve = rationNeed(world,members(world,source)) * 2;
      const cargo = trip.cargo;
      const foodCargo = cargo?.key === 'food' ? cargo.amount : 0;
      if (!allowed || source.store.food < reserve + food + foodCargo ||
          cargo && availableStock(world,source,cargo.key) < cargo.amount ||
          !party.every(unit => unit.p === source.p)) return returnRouteTrip(world,trip,party,source);
      source.store.food -= food;
      trip.food = food;
      trip.provisioned = true;
      if (cargo) source.store[cargo.key] -= cargo.amount;
      trip.loaded = true;
      trip.phase = 'travel';
      routeParty(world,trip,party,destination.p);
      log(world,'行旅',trip.kind === 'household' ? source.name + '的一户居民启程迁往' + destination.name + '。' :
        source.name + '派人把' + SUPPLY_LABELS[cargo.key] + '运往' + destination.name + '。',source.p,party[0].id);
      return true;
    }

    if (!allowed) {
      log(world,'返程','通往' + (destination?.name ?? '原目的地') + '的行旅已中止，队伍携带余货返回。',party[0].p,party[0].id);
      return returnRouteTrip(world,trip,party,source);
    }
    if (!party.every(unit => unit.p === destination.p)) return true;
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
      source: trip.source, destination: trip.dest, unit: trip.unitIds.find(id => personAt(world,id)?.alive),
      phase: trip.returning ? '返程' : trip.phase === 'loading' ? '集结' : '在途',
      label: trip.kind === 'household' ? '迁户' : (trip.kind === 'exchange' ? '易货' : '补给') +
        ' · ' + (trip.returning && trip.reply ? SUPPLY_LABELS[trip.reply.key] : SUPPLY_LABELS[trip.cargo.key])
    }));
  }

  function updateTrips(world) {
    const remaining = [];
    for (const trip of world.expeditions) {
      const source = campAt(world, trip.source);
      const party = trip.unitIds.map(id => personAt(world, id)).filter(unit => unit?.alive);
      if (source && trip.dest) {
        if (updateRouteTrip(world,trip,source,party)) remaining.push(trip);
        continue;
      }
      if (!source || !party.length) continue;
      const targetOccupied = world.camps.some(camp => distance(camp.p,trip.target) < 10 && members(world,camp).length);
      const arrived = party.every(unit => unit.p === trip.target);
      const travelLeft = Math.max(...party.map(unit => (unit.task?.path.length ?? 0) - (unit.task?.cursor ?? 0)));
      if (!trip.returning && (targetOccupied || !arrived && trip.food < party.length * (travelLeft / DAY * 1.3 + 1))) {
        trip.returning = true;
        for (const unit of party) order(world, unit, 'travel', source.p);
        log(world, '返程', `${source.name}的拓荒队改为返回补给。`, party[0].p);
      }
      if (party.every(unit => unit.p === (trip.returning ? source.p : trip.target))) {
        const destination = trip.returning ? source : makeCamp(world, trip.target, source.tribe);
        destination.store.food += trip.food;
        for (const unit of party) { unit.trip = null; join(world, unit, destination); }
        if (!trip.returning) { world.milestones.trips++; log(world, '拓荒', `${source.name}的拓荒队在新的地点扎营。`, destination.p); }
      } else remaining.push(trip);
    }
    world.expeditions = remaining;
  }

  function renewStocks(world, onRecovered = null) {
    const { stock, resource, capacity } = world.map;
    for (let p = 0; p < stock.length; p++) {
      const kind = resource[p];
      if (kind !== RESOURCE.food && kind !== RESOURCE.wood) continue;
      const before = stock[p];
      stock[p] = Math.min(capacity[p], before + (kind === RESOURCE.food ? 0.65 : 0.42));
      if (onRecovered && before < .65 && stock[p] >= .65) onRecovered(p);
    }
  }

  function growFields(world, camp, people) {
    const irrigation = people.some(unit => !unit.trip && !unit.guard && ageOf(world,unit) >= 18 && has(unit,'渠田传习'));
    for (const building of camp.buildings) if (building.type === 'field') {
      building.crop = Math.min(13,building.crop + 4.3 * (irrigation ? 1.25 : 1));
    }
  }

  function feedCamp(world, camp, people, portion = 1) {
    const daily = camp.today;
    for (const unit of people) {
      const base = baseline(world, unit) * portion, extra = base * 0.3 * (unit.outsideTicks / DAY);
      const trip = world.expeditions.find(item => item.id === unit.trip);
      const consumption = base + extra;
      const provisions = trip && (!trip.dest || trip.provisioned) ? trip : unit.guard;
      const available = provisions ? provisions.food : camp.store.food;
      const eaten = Math.min(available, consumption);
      if (provisions) provisions.food -= eaten;
      else camp.store.food -= eaten;
      daily.usual += Math.min(base, eaten); daily.extra += Math.max(0, eaten - base);
      unit.hungry = eaten >= consumption * 0.83 ? Math.max(0, unit.hungry - 2) : unit.hungry + 1;
      unit.outsideTicks = 0;
    }
    camp.last = daily; camp.today = { gain: 0, usual: 0, extra: 0 };
  }

  function finishDay(world) {
    renewStocks(world);
    for (const camp of world.camps) {
      const people = members(world, camp);
      if (!people.length) continue;
      const need = people.reduce((sum, unit) => sum + baseline(world, unit), 0);
      growFields(world,camp,people);
      if (world.laws.hunger) feedCamp(world,camp,people);
      const shortage = world.laws.hunger && camp.store.food < need * 0.38;
      if (shortage && !camp.low && camp.formed && dayOf(world) > 8) log(world, '粮食', `${camp.name}的余粮吃紧，居民优先寻找食物。`, camp.p);
      camp.low = shortage;
      if (shortage && camp.formed) emergencyWork(world,camp,people);
      const adults = people.filter(unit => !unit.embarked && ageOf(world, unit) >= 18 && dayOf(world) > unit.joinedDay);
      if (!camp.formed && adults.length >= 2 && camp.deposits >= 2) {
        camp.formed = true;
        camp.founder = adults[0].id;
        world.milestones.camps++;
        log(world, '定居', `${camp.name}成立，${people.length} 名居民开始共同生活。`, camp.p);
      }
      if (camp.formed && !leaderOf(world,camp)) {
        const leader = adults.filter(unit => !unit.trip).sort((a,b) => b.renown - a.renown || a.id - b.id)[0];
        if (leader) { camp.leader = leader.id; log(world, '领袖', `${leader.card.name}成为${camp.name}的领袖。`, camp.p, leader.id); }
      }
      if (camp.formed && world.laws.reproduction) families(world, camp, people, need);
      const residents = members(world, camp);
      assignHomes(world, camp, residents);
      const sheltered = residents.filter(unit => unit.home !== null).length;
      const secure = camp.formed && sheltered >= Math.ceil(residents.length * 0.8) && camp.store.food >= need * 1.5;
      camp.stableDays = secure ? camp.stableDays + 1 : 0;
      if (tribeOf(world,camp).level === 4 && tribeOf(world,camp).seat === camp.id) {
        const equipped = (camp.store.fittings ?? 0) >= 3 && tribePopulation(world,camp.tribe).filter(unit => ageOf(world,unit) >= 18).length >= 8;
        camp.watchDays = equipped && camp.store.food >= need * 2 ? (camp.watchDays ?? 0) + 1 : 0;
      }
      upgradeTribe(world,camp,residents);
      prospectIron(world,camp,residents);
      updateProject(world, camp, people, need);
      staffCamp(world,camp,residents);
      departure(world, camp, people, need);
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

  function killUnit(world,unit,type,reason,killer=null) {
    if (!unit.alive) return false;
    unit.deathAge = ageOf(world,unit);
    unit.alive = false;
    unit.hp = 0;
    const camp = campAt(world,unit.camp);
    if (camp?.project?.worker === unit.id) releaseBuilder(camp,unit);
    unit.task = null;
    unit.attackTarget = null;
    unit.quarrel = null;
    world.milestones.deaths++;
    if (killer?.id && killer !== unit) killer.kills = (killer.kills ?? 0) + 1;
    root.ShanheKingdoms.onDeath(world,unit,killer);
    log(world,type,unit.card.name + reason,unit.p,unit.id);
    if (killer?.favorite) log(world,'战绩',killer.card.name + '击败了' + unit.card.name + '。',unit.p,killer.id);
    return true;
  }

  function releaseBuilder(camp,unit) {
    const build = camp.project;
    build.worker = null;
    if (!unit.task?.materials || build.materials) return;
    const costs = structures[build.type];
    camp.store.wood += costs.cost;
    if (costs.stone) camp.store.stone += costs.stone;
  }

  function dispatchBorderGuard(world, seat, relation, target) {
    const { camp, people } = seat;
    const adults = people.filter(unit => ageOf(world,unit) >= 18);
    const reserve = people.reduce((total,unit) => total + baseline(world,unit),0) * 2;
    const route = routes(world.map,camp.p,40,target).steps[target];
    if (route < 0) return;
    const rations = 6 + Math.ceil(route / DAY * 2.6);
    const candidates = adults.filter(unit => unit.id !== camp.leader && !unit.trip && !unit.guard && !unit.cargo &&
      unit.hp > unit.maxHp * .75 && (relation === FORD_GUARD
        ? canTravel(unit) && unit.task?.kind !== RESOURCE.food && unit.task?.type !== 'craft'
        : ['', 'rest','wander','patrol'].includes(unit.task?.type ?? '') || unit.militia &&
          camp.project?.worker !== unit.id && !['build','pickup','assistBuild','repair','craft','forge','forgeHaul','equip','returnTool'].includes(unit.task?.type)));
    candidates.sort((a,b) => Number(Boolean(b.militia)) - Number(Boolean(a.militia)) || b.attrs[0] - a.attrs[0] || a.id - b.id);
    const limit = Math.min(3,Math.floor(adults.length / 4));
    const present = adults.filter(unit => unit.guard?.conflict === relation && !unit.guard.returning).length;
    for (const unit of candidates.slice(0,Math.max(0,limit - present))) {
      if (camp.store.food - rations < reserve || !order(world,unit,'guard',target)) continue;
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
    const courier = west.people.find(unit => unit.id !== source.leader && ageOf(world,unit) >= 18 && canTravel(unit) && !unit.hungry);
    if (!courier) return;
    startRouteTrip(world,source,destination,[courier],{ kind:'exchange', fordTrade:true,
      cargo:{ key:'food', amount:5 }, payment:{ key:'wood', amount:3 } },steps);
    ford.nextTrade = day + 14;
  }

  function fordDay(world) {
    const ford = world.ford, day = dayOf(world);
    const seats = activeSeats(world).filter(seat => distance(seat.camp.p,ford.p) <= 26 && seat.people.length >= 4);
    const west = seats.find(seat => xOf(seat.camp.p) < 60), east = seats.find(seat => xOf(seat.camp.p) > 60);
    const both = Boolean(west && east);
    const guards = world.units.filter(unit => unit.alive && unit.guard?.conflict === FORD_GUARD && !unit.guard.returning);
    for (const unit of guards) if (unit.guard.food <= unit.guard.returnFood || ['market','truce'].includes(ford.stage)) returnGuard(world,unit);
    const present = guards.filter(unit => !unit.guard.returning && distance(unit.p,ford.p) <= 2);
    const owner = seats.find(seat => seat.id === ford.owner);
    if (!owner) ford.owner = null;
    if (ford.stage === 'truce') {
      if (day < ford.until) return;
      ford.stage = 'neutral';
      log(world,'渡口','停战封渡期结束，两岸可重新派出商队。',ford.p);
    }
    if (ford.stage === 'dispute') {
      if (both && day < ford.until) {
        dispatchBorderGuard(world,west,FORD_GUARD,ford.p);
        dispatchBorderGuard(world,east,FORD_GUARD,ford.p);
        skirmish(world,present,unit => unitTribe(world,unit),ford.p);
        return;
      }
      const holding = present.filter(unit => !unit.guard.returning && seats.some(seat => seat.id === unitTribe(world,unit)));
      const strengthAtFord = seat => holding.filter(unit => unitTribe(world,unit) === seat.id).reduce((score,unit) => score + unit.hp,0);
      const winner = seats.slice().sort((a,b) => strengthAtFord(b)-strengthAtFord(a) || Number(b.id === ford.owner)-Number(a.id === ford.owner))[0];
      ford.owner = winner && strengthAtFord(winner) ? winner.id : null;
      ford.stage = 'truce'; ford.until = day + 20;
      log(world,'渡口',ford.owner ? tribeName(world,ford.owner) + '取得渡口管辖，两岸停战并封渡二十日。' :
        '守卫撤离，两岸停战并封渡二十日。',ford.p);
      for (const unit of guards) if (!unit.guard.returning) returnGuard(world,unit);
      return;
    }
    if (ford.stage === 'held') {
      if (!owner) { ford.stage = 'neutral'; ford.owner = null; }
      else if (both && [west,east].every(seat => seat.people.filter(unit => ageOf(world,unit) >= 18).length >= 4 &&
          seat.camp.store.food >= rationNeed(world,seat.people) * 2 + 6)) {
        ford.stage = 'dispute'; ford.until = day + 10;
        log(world,'渡口','两岸已有人手和口粮，开始争夺原先由' + owner.camp.name + '驻守的渡口。',ford.p);
      }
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
    const rightSites = [...right];
    for (const [site, work] of left) {
      if (right.get(site)?.kind === work.kind && right.has(site)) return { site, kind: work.kind, unit: work.unit };
      const nearby = rightSites.filter(([p, other]) => other.kind === work.kind && work.kind && distance(site,p) <= BORDER_WORK_RANGE);
      if (!nearby.length) continue;
      const walks = routes(world.map,site,BORDER_WORK_RANGE).steps;
      const nearest = nearby.find(([p]) => walks[p] >= 0);
      if (nearest) return { site, kind: work.kind, unit: work.unit };
    }
    return null;
  }

  function diplomacyDay(world) {
    const seats = activeSeats(world);
    const day = dayOf(world);
    const workByTribe = new Map(seats.map(seat => [seat.id,new Map()]));
    for (const camp of world.camps) {
      const work = workByTribe.get(camp.tribe);
      if (!camp.workingGround || !work || !members(world,camp).length) continue;
      for (const [key, record] of Object.entries(camp.workingGround)) {
        const site = Number(key);
        const entry = typeof record === 'number' ? { day: record, kind: world.map.resource[site] } : record;
        if (entry.day < day - BORDER_WORK_DAYS) delete camp.workingGround[key];
        else if (!work.has(site) || work.get(site).day < entry.day) work.set(site,entry);
      }
    }
    const K=root.ShanheKingdoms;
    for (const [key,pair] of Object.entries(world.relations)) {
      if (!pair.tribes.every(id => world.tribes[id])) {
        delete world.relations[key];
        delete world.plots[key];
      }
    }
    for (const unit of world.units) {
      const key = unit.guard?.conflict;
      if (!unit.alive || !key || key === FORD_GUARD || unit.guard.returning) continue;
      if (unit.guard.food <= unit.guard.returnFood || !key.startsWith('fruit:') && !K.war(world.relations[key])) returnGuard(world,unit);
    }
    for (let i = 0; i < seats.length; i++) for (let j = i + 1; j < seats.length; j++) {
      const a = seats[i], b = seats[j], key = a.id + ':' + b.id;
      let pair = world.relations[key];
      if (K.war(pair)) continue;
      if (!world.laws.diplomacy || world.ford && oppositeBanks(a.camp,b.camp) || distance(a.camp.p,b.camp.p) > 40) continue;
      if (!pair) {
        pair = world.relations[key] = { tribes: [a.id,b.id], tension: 0, highDays: 0, peaceful: 0 };
      }
      if (!Object.hasOwn(pair,'unreachable')) {
        const reachable = routes(world.map,a.camp.p,40,b.camp.p).steps[b.camp.p] >= 0;
        pair.unreachable = !reachable && [a.camp.id,b.camp.id];
      }
      if (pair.unreachable) {
        if (pair.unreachable[0] === a.camp.id && pair.unreachable[1] === b.camp.id) continue;
        delete world.relations[key];
        continue;
      }
      if (pair.truceUntil > day || a.tribe.alliance && a.tribe.alliance === b.tribe.alliance) continue;
      const shared = sharedWork(world,workByTribe.get(a.id),workByTribe.get(b.id));
      const shortage = a.camp.low || b.camp.low;
      const border = world.level >= 3 && [a,b].every(seat => seat.people.length >= 10 && seat.tribe.level >= 3) &&
        distance(a.camp.p,b.camp.p) <= 12 + Math.min(18,Math.floor((a.people.length + b.people.length) / 2));
      const provoked = (pair.provokedUntil ?? 0) > day;
      pair.tension = clamp(pair.tension + (shared ? 4 + Number(shortage) * 2 : border ? 2 + Number(shortage) : provoked ? 1 : -2),0,100);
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
      const established = world.level >= 3 && a.tribe.level >= 3 && b.tribe.level >= 3;
      pair.peaceful = established && pair.tension < 15 && !shared ? pair.peaceful + 1 : 0;
      const cooperative = [a,b].map(seat => leaderOf(world,seat.camp)).some(leader =>
        leader && (temper(leader,'忠诚') || temper(leader,'谨慎') || temper(leader,'随和')));
      if (pair.peaceful >= 36 && cooperative && !a.tribe.alliance && !b.tribe.alliance)
        K.plot(world,'alliance',a.id,b.id,a.camp.p);
      const ready = provoked || established && [a,b].every(seat => seat.tribe.level >= (shared ? 4 : 3) &&
        seat.people.filter(unit => ageOf(world,unit) >= 18).length >= 4 &&
        seat.camp.store.food >= seat.people.reduce((n,unit) => n + baseline(world,unit),0) * 2 + 8);
      if (world.plots[key]?.type==='war' && !world.plots[key].forced && (!ready || !shared && !border ||
          pair.tension<55)) delete world.plots[key];
      if (!world.plots[key] && pair.highDays >= 10 && ready && (shared || border)) {
        pair.target = shared?.site ?? borderTile(world,a.camp,b.camp);
        if (pair.target != null) K.plot(world,'war',a.id,b.id,pair.target);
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
    if (root.ShanheKingdoms.war(pair) || world.plots[key]) return '双方已在谋划或交战。';
    if (pair.truceUntil > dayOf(world)) return '双方仍处于停战期。';
    const [a,b] = tribes.map(id => world.tribes[id]);
    if (a.alliance && a.alliance === b.alliance) b.alliance = null;
    Object.assign(pair,{ tension:78, provokedUntil:dayOf(world) + 18, target, unreachable:false });
    root.ShanheKingdoms.plot(world,'war',first.tribe,second.tribe,target,3,true);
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
      const plan=world.plots[pair.tribes.join(':')], atWar=root.ShanheKingdoms.war(pair);
      const stance = atWar || pair.tension >= 55 ? '敌对' : a?.alliance && a.alliance === b?.alliance ? '友好' : '中立';
      return { names:pair.tribes.map(id => tribeName(world,id)), p:pair.target ?? null, tension:pair.tension, stance,
        status:plan ? '谋划'+root.ShanheKingdoms.PLOTS[plan.type][0]+' · 剩 '+Math.max(0,plan.end-day)+' 日' : atWar ? '交战' :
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
    return { p: ford.p, status, owner: ford.owner ? tribeName(world,ford.owner) : '', trades: ford.trades,
      days: ['dispute','truce'].includes(ford.stage) ? Math.max(0,ford.until-dayOf(world)) : null };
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

  function treeSite(world) {
    const center = index(WIDTH / 2,HEIGHT / 2);
    let best = Infinity, result = null;
    for (let p = 0; p < world.map.tiles.length; p++) {
      const d = distance(center,p);
      if (d >= best || ![T.grass,T.forest,T.meadow].includes(world.map.tiles[p]) || world.map.resource[p] || occupied(world,p)) continue;
      const search = routes(world.map,p,TREE_RANGE);
      if (search.size < 25) continue;
      best = d;
      result = { p, zone: Array.from(search.queue.subarray(0,search.size)) };
    }
    return result;
  }

  function sideOf(tree, tribe) {
    return tree.sides[tribe] ?? 't' + tribe;
  }

  function tribeName(world, id) {
    return root.ShanheKingdoms.name(world,id);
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
    tree.sides = Object.fromEntries(seats.map(({id,tribe}) => [id,tribe.alliance ? 'a' + tribe.alliance : 't' + id]));
    tree.present = {};
    tree.contribution = {};
    log(world,'黄金之树','第 ' + tree.round + ' 轮黄金果已成熟。',tree.p);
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
      const candidates = adults.filter(unit => unit.id !== camp.leader && !unit.trip && !unit.guard && !unit.cargo &&
        unit.hp > unit.maxHp * .75 && canTravel(unit));
      candidates.sort((a,b) => b.attrs[0] + b.attrs[1] - a.attrs[0] - a.attrs[1] || a.id - b.id);
      for (const unit of candidates.slice(0,size - party.length)) {
        if (camp.store.food - provisions < need * 2 || !orderFerry(world,unit,'guard',tree.p)) continue;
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

  function skirmish(world, units, side, p) {
    const teams = new Map();
    for (const unit of units) {
      const key = side(unit);
      if (!teams.has(key)) teams.set(key,[]);
      teams.get(key).push(unit);
    }
    if (teams.size < 2) return;
    const opponents = [...teams.values()];
    for (const team of opponents) {
      const enemies = opponents.filter(other => other !== team).flat();
      for (const unit of team) {
        const nearby = enemies.filter(other => distance(unit.p,other.p) <= 2);
        if (!nearby.length) continue;
        const power = nearby.reduce((total,other) => total + other.attrs[0] + other.attrs[5] * .35,0);
        unit.hp = Math.max(1,unit.hp - Math.min(18,power / team.length * .52));
        if (unit.hp < unit.maxHp * .55) {
          returnGuard(world,unit);
          log(world,'撤退',unit.card.name + '负伤撤离争夺地点。',p,unit.id);
        }
      }
    }
  }

  const contactRange = 10;
  const contact = (a,b) => a === b || neighbors(a).includes(b);

  function disputedGround(world, pair) {
    const [a,b] = pair?.tribes ?? [];
    const clan = world.tribes[a], neighbor = world.tribes[b];
    return pair?.disputed && !root.ShanheKingdoms.war(pair) && !world.plots[pair.tribes.join(':')] && !(pair.truceUntil > dayOf(world)) &&
      clan && neighbor && !(clan.alliance && clan.alliance === neighbor.alliance);
  }

  function beginQuarrel(world, first, second, relation = null) {
    const fight = { people:[first.id,second.id], origins:[first.p,second.p], relation, exchanges:0, started:world.tick };
    first.quarrel = second.id;
    second.quarrel = first.id;
    world.quarrels.push(fight);
  }

  function resumeTaskAfterFight(world, unit, from) {
    if (unit?.alive && Number.isInteger(unit.task?.target) && from != null && from !== unit.p) {
      const task = unit.task;
      const path = pathFrom(routes(world.map,unit.p,Infinity,task.target),unit.p,task.target);
      if (path) Object.assign(task,{path,cursor:0});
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
    if (attacker.embarked || target.embarked) return '请等待人物登陆后下令。';
    if (!attacker.trip && !target.trip && !attacker.guard && !target.guard &&
        routes(world.map,attacker.p,Infinity,target.p).steps[target.p]<0) return '两人之间没有可步行的路线。';
    if (attacker.attackTarget===targetId) return null;
    stopAttack(world,attackerId);
    attacker.attackTarget = targetId;
    log(world,'攻击指令',attacker.card.name + '奉命攻击' + target.card.name + '。',attacker.p,attacker.id);
    return null;
  }

  function advanceAttackOrders(world) {
    const pursuing = new Set();
    for (const attacker of world.units) {
      if (!attacker.attackTarget || attacker.quarrel) continue;
      const target = personAt(world,attacker.attackTarget);
      if (!attacker.alive || !target?.alive) { resumeAfterAttack(world,attacker); continue; }
      if (root.ShanheWorldConflict?.manualBattle(world,attacker,target)) continue;
      if (attacker.embarked || target.embarked || attacker.trip || target.trip || attacker.guard || target.guard || target.quarrel) continue;
      if (contact(attacker.p,target.p)) {
        beginQuarrel(world,attacker,target);
        continue;
      }
      const search = routes(world.map,attacker.p,Infinity,target.p);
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
      if (unit.task?.type==='gather' && !unit.guard && !unit.trip) unit.task = null;
      if (!unit.alive || unit !== loser) continue;
      const camp = campAt(world,unit.camp);
      if (camp) order(world,unit,'withdraw',camp.p);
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
      const impact = clamp(4+(attacker.attrs[0]-defender.attrs[1])*.6,2,10);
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

  function advanceQuarrels(world) {
    for (const fight of world.quarrels) {
      const people = fight.people.map(id=>personAt(world,id));
      const [first,second] = people;
      const pair = world.relations[fight.relation];
      const manual = fight.relation===null;
      if (!people.every(unit=>unit?.alive && !unit.guard && !unit.trip) ||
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

  function findQuarrels(world) {
    for (const [relation,pair] of Object.entries(world.relations)) {
      if (!disputedGround(world,pair) || pair.nextQuarrel > dayOf(world) ||
          world.quarrels.some(fight=>fight.relation===relation) ||
          ![RESOURCE.wood,RESOURCE.stone].includes(pair.resource)) continue;
      const workers = pair.tribes.map(id=>world.units.filter(unit=>unit.alive && unitTribe(world,unit)===id &&
        ageOf(world,unit)>=18 && !unit.quarrel && !unit.attackTarget && !unit.cargo && !unit.trip && !unit.guard && unit.hp>=unit.maxHp*.8 &&
        unit.task?.type==='gather' && unit.task.kind===pair.resource && !unit.task.helper &&
        distance(unit.task.target,pair.target)<=BORDER_WORK_RANGE && distance(unit.p,pair.target)<=BORDER_WORK_RANGE));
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
    if (world.level < 6) world.level = 6;

  }

  function treeTick(world, newDay) {
    const tree = world.tree;
    if (!tree && (!newDay || world.level < 5 || dayOf(world) <= YEAR * 2)) return;
    if (!tree) {
      const seats = activeSeats(world);
      if (seats.filter(seat => seat.tribe.level >= 5).length < 2) return;
      const site = treeSite(world);
      if (!site) return;
      world.tree = { ...site, round: 0 };
      openTreeRound(world,seats);
    } else if (!tree.open && world.tick >= tree.nextAt) {
      openTreeRound(world,activeSeats(world));
    }

    const current = world.tree;
    if (newDay) {
      for (const unit of world.units) if (unit.alive && unit.guard && !unit.guard.conflict && !unit.guard.returning &&
        (!current.open || unit.guard.round !== current.round || unit.guard.food <= unit.guard.returnFood)) returnGuard(world,unit);
      dispatchTreeGuards(world,activeSeats(world));
    }
    if (!current.open) return;
    const occupants = new Map();
    const guards = [];
    for (const unit of world.units) {
      if (!unit.alive || !current.zone.includes(unit.p)) continue;
      const id = unitTribe(world,unit);
      if (id == null) continue;
      const side = sideOf(current,id);
      occupants.set(side,(occupants.get(side) ?? 0) + 1);
      if (newDay) {
        current.contribution[id] = (current.contribution[id] ?? 0) + 1;
        if (unit.guard && !unit.guard.conflict && !unit.guard.returning) guards.push(unit);
      }
    }
    current.present = Object.fromEntries(occupants);
    if (newDay) skirmish(world,guards,unit => sideOf(current,unitTribe(world,unit)),current.p);
    if (current.owner != null && !occupants.has(current.owner)) {
      log(world,'争夺',sideName(world,current.owner) + '撤出树圈，占领进度清零。',current.p);
      current.owner = null;
      current.since = null;
    }
    if (current.owner == null && occupants.size === 1) {
      current.owner = occupants.keys().next().value;
      current.since = world.tick;
      log(world,'争夺',sideName(world,current.owner) + '开始占领黄金之树。',current.p);
    }
    if (current.owner != null && world.tick - current.since >= CLAIM_DAYS * DAY) awardFruit(world,current,current.owner);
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

  function fruitDispute(world, fruit, seats) {
    const day = dayOf(world), key = 'fruit:' + fruit.round;
    const keeper = seats.find(seat => seat.id === fruit.keeper);
    if (!fruit.raid && fruit.disputed && fruit.warehouse && day - fruit.disputeSince >= 12 && keeper) {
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
    if (claimant && keeper && day < raid.ends) {
      if (day === raid.starts) {
        claimant.tribe.alliance = null;
        log(world,'开战',claimant.camp.name + '退出联盟，试图夺取黄金果。',fruit.p);
      }
      for (const seat of [claimant,keeper]) dispatchBorderGuard(world,seat,key,fruit.p);
      const guards = world.units.filter(unit => unit.alive && unit.guard?.conflict === key &&
        !unit.guard.returning && distance(unit.p,fruit.p) <= 2);
      skirmish(world,guards,unit => unitTribe(world,unit),fruit.p);
      if (!guards.some(unit => unitTribe(world,unit) === claimant.id) ||
          guards.some(unit => unitTribe(world,unit) === keeper.id && !unit.guard.returning)) return;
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
    const courier = guard ?? destination.people.find(unit => unit.alive && !unit.trip && !unit.guard && !unit.cargo &&
      ageOf(world,unit) >= 18 && ['', 'rest'].includes(unit.task?.type ?? ''));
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
    if (!pending.length) return;
    const seats = activeSeats(world);
    for (const fruit of pending) {
      if (newDay && fruit.recipient == null && !fruit.raid && dayOf(world) >= fruit.voteDay) {
        fruitVote(world,fruit,seats);
        fruit.voteDay = dayOf(world) + 5;
      }
      if (newDay && fruit.recipient == null) fruitDispute(world,fruit,seats);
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
          if (!camp || !orderFerry(world,courier,'fruit',camp.p)) courier.task = null;
        } else if (!fruit.loaded && courier.p === fruit.p) {
          fruit.loaded = orderFerry(world,courier,'fruit',destination.camp.p);
        } else if (fruit.loaded) {
          fruit.p = courier.p;
          if (courier.task?.target !== destination.camp.p) orderFerry(world,courier,'fruit',destination.camp.p);
          if (courier.p === destination.camp.p) {
            fruit.warehouse = destination.camp.id;
            fruit.keeper = destination.id;
            fruit.carrier = null;
            courier.task = null;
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

  function treeReport(world) {
    const tree = world.tree;
    if (!tree) return null;
    return { p: tree.p, zone: tree.zone, round: tree.round, open: tree.open, owner: sideName(world,tree.owner),
      occupied: tree.since == null ? 0 : (world.tick - tree.since) / DAY, required: CLAIM_DAYS,
      next: Math.max(0,Math.ceil((tree.nextAt - world.tick) / DAY)),
      presence: Object.entries(tree.present).map(([side,count]) => ({ name: sideName(world,side), count })),
      fruits: world.fruits.slice(-5).reverse().map(fruit => {
        const stored = fruit.warehouse != null && world.tribes[fruit.recipient]?.seat === fruit.warehouse;
        const status = fruit.used ? tribeName(world,fruit.used) + '已使用' :
          fruit.recipient != null ? tribeName(world,fruit.recipient) + (stored ? ' · 已入仓' : fruit.carrier ? ' · 运输中' : ' · 待交付') :
          fruit.raid ? '盟内争夺 · ' + tribeName(world,fruit.raid.claimant) :
          fruit.disputed ? '联盟议事僵持' : '等待联盟分配';
        return { round: fruit.round, p: fruit.p, winner: sideName(world,fruit.winner), status };
      }) };
  }

  function updateWorldDevelopment(world) {
    const alive = world.units.filter(unit => unit.alive);
    const kingdoms = activeSeats(world);
    const highest = kingdoms.reduce((value,seat) => Math.max(value,seat.tribe.level),1);
    world.level = Math.min(12,Math.max(world.level,highest,1 + Math.floor(alive.length / 16)));
    const discovery = world.discoveries;
    const grant = (count,text,at=null,unit=null) => {
      world.tickets += count;
      log(world,'里程碑奖励',text + '，获得 ' + count + ' 抽。',at,unit);
    };
    for (const { id,camp } of kingdoms) if (!discovery.kingdoms.includes(id)) {
      discovery.kingdoms.push(id);
      log(world,'建国',camp.name + '建立王国。',camp.p,camp.leader);
      grant(5,camp.name + '建国',camp.p,camp.leader);
    }
    const bands = Math.floor(alive.length / 20);
    if (bands > discovery.population) {
      grant((bands-discovery.population)*5,'全图人口达到 ' + bands*20 + ' 人');
      discovery.population = bands;
    }
    for (const unit of alive) if (unit.generation > discovery.generation) {
      discovery.generation = unit.generation;
      grant(3,'诞生第 ' + discovery.generation + ' 代',unit.p,unit.id);
    }
  }

  function reportCamp(world, id) { return campAt(world, id); }
  function advance(world, steps = 1) {
    for (let step = 0; step < steps; step++) {
      world.tick++;
      for (const unit of world.units) if (unit.alive) unit.previous = unit.p;
      const fleet=root.ShanheKingdoms.boatsTick(world);
      advanceQuarrels(world);
      const pursuing = advanceAttackOrders(world);
      for (const unit of world.units) if (unit.inCombat || unit.marching) unit.inCombat = unit.marching = false;
      const fighters = root.ShanheWorldConflict?.tick(world) ?? new Set();
      root.ShanheKingdoms.capture(world);
      const wildlife=root.ShanheLiving.livingTick(world,new Set([...fighters,...pursuing]));
      const ranges = new Map(world.camps.map(camp => [camp.id,foodRange(camp,members(world,camp))]));
      for (const unit of world.units) if (unit.alive && !fleet.has(unit.id) && !unit.embarked) {
        if(wildlife?.has(unit.id))continue;
        if (fighters.has(unit.id)) unit.rejoinTask ??= unit.previous;
        else if (!unit.quarrel && !pursuing.has(unit.id)) {
          if (unit.rejoinTask != null) {
            resumeTaskAfterFight(world,unit,unit.rejoinTask);
            unit.rejoinTask = null;
          }
          taskTick(world,unit);
        }
        const camp = campAt(world, unit.camp);
        if (camp && distance(camp.p, unit.p) > ranges.get(camp.id)) unit.outsideTicks++;
      }
      root.ShanheSandbox?.tickFire(world);
      const newDay = world.tick % DAY === 0;
      if (newDay) {
        updateTrips(world);
        finishDay(world);
        if (world.ford && world.laws.diplomacy) fordDay(world);
        diplomacyDay(world);
        updateWorldDevelopment(world);
        root.ShanheSandbox?.updateZones(world,true);
        root.ShanheWorldConflict?.pressureDay(world);
        if (world.level >= 3) supplyDay(world);
        root.ShanheKingdoms.daily(world);
      }
      if (world.laws.diplomacy) {
        treeTick(world,newDay);
        fruitsTick(world,newDay);
        findQuarrels(world);
      }

    }
  }

  function serialize(world) {
    const { map, ...state } = world;
    return JSON.stringify({ version:10, width:WIDTH, height:HEIGHT, state, map:{
      tiles:Array.from(map.tiles), resource:Array.from(map.resource), capacity:Array.from(map.capacity), stock:Array.from(map.stock),
      road:Array.from(map.road),fire:map.fire ? Array.from(map.fire) : null, burnt:map.burnt ? Array.from(map.burnt) : null
    } });
  }

  function restore(json) {
    const { version,width,height,state,map:stored } = JSON.parse(json);
    const size = WIDTH * HEIGHT;
    const position = p => Number.isInteger(p) && p >= 0 && p < size;
    const card = item => item && Number.isInteger(item.tier) && item.tier >= 0 && item.tier <= 4 &&
      typeof item.name === 'string' && [item.base,item.caps,item.skills,item.temper].every(Array.isArray) && item.base.length === 6;
    const array = (list,max) => Array.isArray(list) && list.length === size && list.every(n=>Number.isFinite(n) && n>=0 && n<=max);
    const score = n => Number.isFinite(n) && n >= 0;
    if (version !== 10 || width !== WIDTH || height !== HEIGHT || !Number.isInteger(state?.seed) || !Number.isSafeInteger(state.tick) || !score(state.tick) ||
        !['tickets','level','nextUnit','nextCard','nextCamp','warClock','nextBoat'].every(key=>score(state[key])) ||
        !Array.isArray(state.units) || state.units.some(unit=>!unit || !position(unit.p) || !position(unit.previous) || !card(unit.card) ||
          !Number.isInteger(unit.id) || !Array.isArray(unit.attrs) || unit.attrs.length!==6 || !score(unit.hp) || !score(unit.maxHp) ||
          unit.task && (!Array.isArray(unit.task.path) || !unit.task.path.every(position))) ||
        !Array.isArray(state.cards) || !state.cards.every(card) || !Array.isArray(state.camps) ||
        state.camps.some(camp=>!camp || !position(camp.p) || !camp.store || !Array.isArray(camp.buildings) ||
          camp.buildings.some(building=>!position(building?.p) || !structures[building.type]) ||
          (camp.project && (!position(camp.project.p) || !structures[camp.project.type]))) ||
        !state.tribes || !state.milestones || !state.relations ||
        !['events','history','pairs','raids','recruits','expeditions','fruits','quarrels','zones','zoneCamps','boats'].every(key=>Array.isArray(state[key])) ||
        state.zones.length!==size/64 || state.zones.some(owner=>!Number.isInteger(owner)||owner<0) ||
        state.zoneCamps.length!==size/64 || state.zoneCamps.some(id=>!Number.isInteger(id)||id<0) ||
        !root.ShanheKingdoms.validState(state,position) ||
        !root.ShanheLiving.validAnimals(state,position) ||
        !Array.isArray(state.discoveries?.kingdoms) ||
        !array(stored?.tiles,7) || !array(stored.resource,4) || !array(stored.capacity,255) || !array(stored.stock,255) ||
        !array(stored.road,2) || stored.road.some(n=>!Number.isInteger(n)) ||
        stored.fire && !array(stored.fire,255) || stored.burnt && !array(stored.burnt,255)) throw Error('存档版本或结构不匹配');
    const map = makeMap(state.seed,state.scenario);
    map.tiles.set(stored.tiles); map.resource.set(stored.resource); map.capacity.set(stored.capacity); map.stock.set(stored.stock);
    for(let p=0;p<size;p++)if(isWalkable(map,p)&&!isWater(map.tiles[p]))map.road[p]=stored.road[p];
    map.deposits = [];
    for (let p=0;p<size;p++) if (map.resource[p]>=RESOURCE.stone) map.deposits.push(p);
    if (stored.fire) map.fire = Uint8Array.from(stored.fire);
    if (stored.burnt) map.burnt = Uint8Array.from(stored.burnt);
    const world = { ...create(state.seed,state.scenario,map), ...state, map,
      laws:Object.fromEntries(Object.entries(DEFAULT_LAWS).map(([key,value])=>[key, typeof state.laws?.[key] === 'boolean' ? state.laws[key] : value])) };
    for (const unit of world.units) {
      unit.kills ??= 0;
      unit.titles ??= [];
      unit.favorite ??= !unit.parents && (unit.card.tier >= 3 || cardRank(unit.card) === 'SR+');
      makeFounder(unit,true);
    }
    return world;
  }

  const actionNames = { join:'前往营地', pioneer:'寻找落脚地', pickup:'取建造木料', build:'建造', rest:'歇息', travel:'外出拓荒', scout:'踏勘边地', reportSurvey:'回营报信', equip:'领取石器', craft:'制作石器', returnTool:'归还石器',
    helpWood:'给伐木者搭手', assistBuild:'协助搭建防御工事', patrol:'巡逻领地', wander:'在村边散步', repair:'维修防御工事',
    forge:'锻造铁件', forgeHaul:'运铁件回仓', guard:'争夺黄金之树', fruit:'运送黄金果' };
  function describe(unit) {
    if (!unit.alive) return '已逝';
    if (unit.quarrel) return unit.attackTarget ? '执行攻击指令' : '正在交手';
    if (unit.embarked) return '船上航行';
    if (unit.expeditionBoat) return '前往海岸登船';
    if (unit.inCombat) return '正在交战';
    if (unit.marching) return '集结推进';
    if (unit.task?.type==='hunt') return '正在狩猎';
    if (unit.attackTarget) return '正在接近攻击目标';
    if (unit.task?.type==='withdraw') return '受伤退回聚落';
    if (unit.guard?.returning) return '守卫回营';
    if (unit.guard?.conflict === FORD_GUARD) return '前往渡口驻守';
    if (unit.guard?.conflict) return '参与边境争夺';
    const task = unit.task;
    if (task?.type === 'travel' && task.mission) {
      if (task.returning) return '行旅返程';
      return task.mission === 'household' ? '随家人迁居' : task.mission === 'exchange' ? '运送易货' : '运送补给';
    }
    if (task?.type === 'gather') return task.field ? '照料田地' : ['', '寻找食物', '采伐木材', '采集石头', '开采铁矿'][task.kind];
    if (task?.type === 'haul') return ['', '运粮回营', '运木回营', '运石回营', '运铁矿石回营'][unit.cargoKind];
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
    ageOf, distance, hash, isWalkable, create, draw, deploy, advance, members, reportCamp, personAt, beds, houseCapacity,
    support, describe, rarityFor, birthRarity, serialize, restore, foodRange, tribeOf, leaderOf, upgradeChecks, industryHint, settlementHint, openPack,
    treeReport, treeContains, diplomacyReport, routeReport, frontierReport, surveyReport, personWork, fordReport, fordLandings, cardOdds, cardRank, cardHistory, isWater, DEFAULT_LAWS,
    validCardTemplate, createDefaultCardCatalog, cardCatalog, commandAttack, stopAttack, workNeeds, provokeWar, BLOODLINES,
    settlementSim: { routes, order, gatherSpot, buildingPlot, makeCamp, makeUnit, taskTick, buildEffort, renewStocks, growFields, feedCamp, releaseBuilder, log, random, inheritLineage, neighbors, killUnit, returnGuard, resumeTaskAfterFight, updateWorldDevelopment, canTravel, viableFrontier, frontierSite } };

  if (typeof module !== 'undefined' && module.exports) {
    require('./combat-sim.js');
    require('./battle-abilities.js');
    require('./world-conflict.js');
    require('./sandbox.js');
    require('./kingdom.js');
    require('./living-world.js');
  }
})(globalThis);
