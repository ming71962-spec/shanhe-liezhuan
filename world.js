(function (root) {
  'use strict';

  const WIDTH = 124, HEIGHT = 86, DAY = 8, YEAR = 12, DEFAULT_SEED = 71283;
  const T = { sea: 0, ford: 1, grass: 2, forest: 3, rock: 4, sand: 5, meadow: 6 };
  const tiers = ['N', 'R', 'SR', 'SSR', 'UR'];
  const stats = ['力量', '体质', '敏捷', '智力', '采集', '统御'];
  const rates = [
    [7750, 2020, 230, 0, 0], [7350, 2250, 400, 0, 0], [6940, 2460, 530, 70, 0],
    [6680, 2570, 640, 110, 0], [6390, 2680, 750, 150, 30], [6160, 2680, 920, 195, 45],
    [5940, 2720, 1030, 250, 60], [5730, 2730, 1150, 310, 80], [5520, 2740, 1260, 375, 105],
    [5320, 2750, 1360, 435, 135], [5155, 2750, 1450, 475, 170], [5050, 2750, 1500, 500, 200]
  ];
  const personality = ['忠诚', '重亲情', '谨慎', '好战', '随和', '勤勉', '好奇', '坚忍', '乐观', '独处', '节俭', '宽厚', '勇敢', '沉着', '冒险'];
  const normalTalents = ['巧手', '识果', '耐劳', '巧居'];
  const namedCards = [
    { name: '李冰', tier: 3, sex: '男', base: [6, 7, 6, 10, 10, 8], skills: ['治水营田', '识果'] },
    { name: '张良', tier: 3, sex: '男', base: [5, 6, 7, 13, 8, 10], skills: ['随行参谋', '耐劳'] },
    { name: '黄道婆', tier: 3, sex: '女', base: [5, 8, 8, 10, 12, 8], skills: ['百工巧作', '巧居'] },
    { name: '项羽', tier: 4, sex: '男', base: [10, 10, 9, 5, 8, 11], skills: ['霸王之勇', '孤军冒进'] },
    { name: '秦始皇', tier: 4, sex: '男', base: [8, 9, 8, 11, 8, 13], skills: ['千古一帝', '营造法度'] },
    { name: '爱因斯坦', tier: 4, sex: '男', base: [5, 7, 8, 15, 9, 9], skills: ['求知', '百工巧作'] }
  ];
  const familyNames = [...'沈林陶卫谢柳陆许顾宋闻周梁何曲温祝夏邵岑白乔江方陈唐'];
  const givenNames = ['禾', '予安', '知远', '青岚', '云舒', '望溪', '长乐', '听秋', '明川', '朝宁', '叶初', '照月', '青禾', '嘉言', '允白', '栖迟', '简', '舟', '远山', '景和', '野', '夏宁'];
  const campNames = ['青溪', '松岫', '南芷', '临沅', '石浦', '白苇', '乔原', '温泽', '雁汀', '东岚', '青屿', '柳岸'];
  const RESOURCE = { food: 1, wood: 2, stone: 3, iron: 4 };
  const stockKeys = ['', 'food', 'wood', 'stone', 'iron'];
  const structures = {
    tent: { name: '帐篷', cost: 2, work: 2.8, beds: 3 }, house: { name: '木屋', cost: 6, work: 5.8, beds: 5 },
    field: { name: '田地', cost: 3, work: 3.4, beds: 0 }, quarry: { name: '采石场', cost: 7, work: 4.8, beds: 0 },
    workshop: { name: '石器工坊', cost: 8, work: 5.2, beds: 0 }
  };
  const buildingLimits = [null, { tent: 1, house: 2, field: 2 }, { tent: 1, house: 4, field: 4, quarry: 1, workshop: 1 }, { tent: 1, house: 6, field: 5, quarry: 1, workshop: 1 }];
  const upgradeCost = [null, { food: 6, wood: 10 }, { food: 10, wood: 12, stone: 6, iron: 3 }];
  const stages = [
    { population: 4, sites: 1, days: 5, developed: 0, births: 0 },
    { population: 9, sites: 1, days: 45, developed: 1, births: 2 },
    { population: 18, sites: 2, days: 66, developed: 2, births: 6 },
    { population: 28, sites: 2, days: 90, developed: 2, bornAdults: 6 },
    { population: 40, sites: 3, days: 102, developed: 3, bornAdults: 10 },
    { population: 52, sites: 3, days: 114, developed: 3, bornAdults: 13 },
    { population: 66, sites: 3, days: 90, developed: 3, bornAdults: 14, trips: 1 },
    { population: 82, sites: 4, days: 102, developed: 4, bornAdults: 20, trips: 1, generation: 2 },
    { population: 96, sites: 4, days: 114, developed: 4, bornAdults: 27, trips: 2, generation: 2 },
    { population: 112, sites: 5, days: 132, developed: 5, bornAdults: 33, trips: 3, generation: 3 },
    { population: 132, sites: 6, days: 156, developed: 6, bornAdults: 42, trips: 4, generation: 4 }
  ];
  const qualificationDays = [1, 24, 72, 108, 144, 168, 204, 240, 276, 312, 360];
  const talentText = { '巧手': '伐木产量增加 20%。', '识果': '采集食物产量增加 20%。', '耐劳': '执行工作时效率增加 12%。', '巧居': '实际入住的木屋增加 1 张床，同屋同档至多生效一次。', '熟悉物产': '采集食物产量增加 50%。', '巧作': '建造速度增加 30%。', '治水营田': '在田地劳动时产量增加 75%。', '随行参谋': '智力较高，可帮助附近的项羽解除负面效果。', '百工巧作': '建造速度增加 65%。', '霸王之勇': '近战伤害增加 20%。', '孤军冒进': '附近没有智力至少 8 的同部落成员时，生命恢复减半。', '千古一帝': '声望获取增加 50%，上限为 2000。', '营造法度': '同部落每栋木屋增加 1 张床，最多计入三名携带者。', '求知': '智力成长上限较高。' };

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
  const ageOf = (world, unit) => unit.startAge + Math.floor((dayOf(world) - unit.joinDay) / YEAR);
  const baseline = (world, unit) => ageOf(world, unit) < 10 ? 0.56 : ageOf(world, unit) < 18 ? 0.72 : 1;
  const productivity = (world, unit) => ageOf(world, unit) < 10 ? 0.5 : ageOf(world, unit) < 18 ? 0.8 : 1;
  const isWalkable = (map, p) => p >= 0 && p < map.tiles.length && map.tiles[p] !== T.sea && map.tiles[p] !== T.rock;

  function noise(seed, x, y, scale) {
    const gx = Math.floor(x / scale), gy = Math.floor(y / scale);
    const dx = x / scale - gx, dy = y / scale - gy;
    const f = (a, b) => hash(seed + a * 14813 + b * 7919);
    const sx = dx * dx * (3 - 2 * dx), sy = dy * dy * (3 - 2 * dy);
    return lerp(lerp(f(gx, gy), f(gx + 1, gy), sx), lerp(f(gx, gy + 1), f(gx + 1, gy + 1), sx), sy);
  }

  function makeMap(seed) {
    const size = WIDTH * HEIGHT;
    const tiles = new Uint8Array(size), resource = new Uint8Array(size), stock = new Float32Array(size), capacity = new Uint8Array(size);
    const ellipse = (x, y, cx, cy, rx, ry) => 1 - Math.hypot((x - cx) / rx, (y - cy) / ry);
    const coast = new Float32Array(size);
    for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
      const p = index(x, y);
      const main = Math.max(ellipse(x,y,34,30,29,24), ellipse(x,y,71,28,36,23), ellipse(x,y,38,55,33,24), ellipse(x,y,70,54,26,21));
      const island = Math.max(ellipse(x,y,108,65,11,14), ellipse(x,y,104,55,9,7), ellipse(x,y,106,14,6,5), ellipse(x,y,18,76,8,6));
      coast[p] = Math.max(main, island) + (noise(seed + 5, x, y, 10) - 0.5) * 0.41 + (noise(seed + 31, x, y, 4) - 0.5) * 0.13;
      if (coast[p] < 0.025) continue;
      const river = 57 + Math.sin((y - 11) / 9) * 7 + (y - 42) * 0.11;
      if (Math.abs(x - river) < 1.45 && x > 48 && x < 68) {
        tiles[p] = Math.abs(y - 24) < 2 || Math.abs(y - 59) < 2 ? T.ford : T.sea;
        continue;
      }
      const ridge = noise(seed + 247, x, y, 12) * 0.73 + noise(seed + 831, x, y, 4) * 0.27;
      const mountain = Math.hypot((x - 83) / 16, (y - 20) / 10) < 1.15 && ridge > 0.5;
      const forest = noise(seed + 617, x, y, 7) * 0.8 + hash(seed + p * 17) * 0.2;
      tiles[p] = coast[p] < 0.1 ? T.sand : mountain || ridge > 0.82 ? T.rock : forest > 0.55 ? T.forest : forest < 0.35 ? T.meadow : T.grass;
      const sprout = hash(seed + p * 293);
      if (tiles[p] === T.forest && sprout < 0.38) { resource[p] = 2; capacity[p] = 6 + Math.floor(sprout * 11); }
      else if (tiles[p] >= T.grass && tiles[p] !== T.rock && tiles[p] !== T.sand && sprout > 0.852) { resource[p] = 1; capacity[p] = 4 + Math.floor(sprout * 4); }
      stock[p] = capacity[p];
    }
    const deposits = [];
    for (let p = 0; p < size; p++) {
      if (resource[p] || ![T.grass,T.forest,T.meadow].includes(tiles[p])) continue;
      const roll = hash(seed + p * 367 + 18711);
      const nearRock = neighbors(p).some(q => tiles[q] === T.rock);
      if (roll < (nearRock ? .075 : .009)) resource[p] = RESOURCE.iron;
      else if (roll > (nearRock ? .79 : .941)) resource[p] = RESOURCE.stone;
      if (resource[p]) {
        stock[p] = capacity[p] = resource[p] === RESOURCE.iron ? 19 : 28;
        deposits.push(p);
      }
    }
    return { tiles, resource, capacity, stock, coast, deposits };
  }

  function create(seed = DEFAULT_SEED) {
    return { seed, tick: 0, randomCounter: 0, nextUnit: 1, nextCamp: 1, nextCard: 1, level: 1, qualifiedDays: 0, tickets: 30, drawCount: 0,
      units: [], cards: [], camps: [], tribes: {}, pairs: [], events: [], expeditions: [], nextTrip: 1, ironRevealed: false, packs: [],
      milestones: { births: 0, deaths: 0, cropHarvests: 0, camps: 0, house: false, field: false, trips: 0 }, map: makeMap(seed) };
  }

  function log(world, type, message, at = null, unit = null) {
    world.events.unshift({ tick: world.tick, type, message, at, unit });
    if (world.events.length > 150) world.events.length = 150;
  }

  function rarityFor(level) { return rates[clamp(level, 1, 12) - 1].slice(); }
  function rollTier(world, weights) {
    let roll = random(world) * weights.reduce((sum, weight) => sum + weight, 0);
    for (let i = 0; i < weights.length; i++) { roll -= weights[i]; if (roll < 0) return i; }
    return 0;
  }

  function makeCard(world, tier) {
    const id = world.nextCard++;
    const sex = random(world) < 0.5 ? '女' : '男';
    const shortlist = namedCards.filter(card => card.tier === tier);
    const famous = shortlist.length && random(world) < (tier === 4 ? 0.78 : 0.65) ? shortlist[Math.floor(random(world) * shortlist.length)] : null;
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
    if (famous) {
      return { id, name: famous.name, tier, sex: famous.sex, base: famous.base.slice(), caps: famous.base.map((v,i) => famous.name === '项羽' && i === 0 ? 25 : Math.max(v + 5, [12,13,15,16,18][tier])), skills: famous.skills.slice(), temper, portrait: Math.floor(random(world) * 700) };
    }
    return { id, name, tier, sex, base, caps, skills, temper, portrait: Math.floor(random(world) * 700) };
  }

  function receiveCards(world, amount, level) {
    const result = [];
    for (let i = 0; i < amount; i++) {
      const card = makeCard(world, rollTier(world, rarityFor(level)));
      world.drawCount++;
      world.cards.push(card);
      result.push(card);
    }
    return result;
  }

  function draw(world, count = 1, profileTickets = 0) {
    const drawn = receiveCards(world, Math.min(count, world.tickets + profileTickets), world.level);
    world.tickets = Math.max(0, world.tickets - drawn.length);
    return drawn;
  }

  function openPack(world) {
    const pack = world.packs.shift();
    return pack ? receiveCards(world, pack.count, pack.level) : [];
  }

  function makeUnit(world, card, p, parents = null, camp = null) {
    const unit = { id: world.nextUnit++, card, p, previous: p, camp, home: null, joinDay: dayOf(world), startAge: parents ? 0 : 18,
      parents, spouse: null, task: null, cargo: 0, cargoKind: 0, hp: 88 + card.base[1] * 2, maxHp: 88 + card.base[1] * 2,
      renown: 1, ageLimit: 64 + Math.floor(random(world) * 20), attrs: card.base.slice(), skilledWork: 0, alive: true,
      hungry: 0, outsideTicks: 0, joinedDay: null, trip: null };
    world.units.push(unit);
    return unit;
  }

  function deploy(world, cardId, p) {
    const hand = world.cards.findIndex(card => card.id === cardId);
    if (hand < 0 || !isWalkable(world.map, p) || world.map.tiles[p] === T.ford) return null;
    const [card] = world.cards.splice(hand, 1);
    const unit = makeUnit(world, card, p);
    log(world, '投放', `${card.name}来到山河。`, p, unit.id);
    return unit;
  }

  function neighbors(p) {
    const x = xOf(p), y = yOf(p);
    return [x > 0 ? p - 1 : -1, x + 1 < WIDTH ? p + 1 : -1, y > 0 ? p - WIDTH : -1, y + 1 < HEIGHT ? p + WIDTH : -1];
  }

  function routes(map, start, limit = Infinity, destination = null) {
    const length = map.tiles.length;
    const queue = new Int32Array(length), steps = new Int16Array(length).fill(-1), previous = new Int32Array(length).fill(-1);
    queue[0] = start; steps[start] = 0;
    let read = 0, size = 1;
    while (read < size) {
      const p = queue[read++];
      if (p === destination) break;
      if (steps[p] >= limit) continue;
      for (const n of neighbors(p)) if (isWalkable(map, n) && steps[n] === -1) {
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

  function campAt(world, id) { return world.camps.find(camp => camp.id === id); }
  function personAt(world, id) { return world.units.find(unit => unit.id === id); }
  function members(world, camp) { return world.units.filter(unit => unit.alive && unit.camp === camp.id); }
  function tribeOf(world, camp) { return camp ? world.tribes[camp.tribe] : null; }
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
      buildings: [], project: null, founder: null, leader: null, deposits: 0, today: { gain: 0, usual: 0, extra: 0 },
      last: { gain: 0, usual: 0, extra: 0 }, low: false, lastTrip: -60, stableDays: 0, harvests: 0 };
    world.tribes[camp.tribe] ??= { level: 1, seat: id };
    world.camps.push(camp);
    return camp;
  }

  function join(world, unit, camp) {
    unit.camp = camp.id;
    unit.joinedDay = dayOf(world);
    unit.home = null;
    unit.task = null;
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
    if (building.type !== 'house') return structures[building.type].beds;
    const top = world.units.filter(unit => unit.alive && campAt(world, unit.camp)?.tribe === camp.tribe && has(unit, '营造法度')).length;
    const local = world.units.some(unit => unit.alive && unit.home === building.p && has(unit, '巧居'));
    return 5 + Number(local) + Math.min(3, top);
  }

  function beds(world, camp) { return camp.buildings.reduce((sum, building) => sum + houseCapacity(world, camp, building), 0); }

  function assignHomes(world, camp, people) {
    const homes = camp.buildings.filter(building => structures[building.type].beds);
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

  function gatherSpot(world, unit, camp, kind) {
    if (kind === RESOURCE.iron && (!world.ironRevealed || tribeOf(world,camp).level < 2 || camp.store.tools < 1)) return false;
    const search = routes(world.map, unit.p, 30);
    let best = Infinity, choice = -1, field = false;
    for (const place of kind === 1 ? camp.buildings.filter(building => building.type === 'field' && building.crop >= 1) : []) {
      if (search.steps[place.p] < 0) continue;
      const score = search.steps[place.p] + distance(camp.p, place.p) * 0.68 - 3 + random(world) * 2;
      if (score < best) { choice = place.p; field = true; best = score; }
    }
    for (let i = 0; i < search.size; i++) {
      const p = search.queue[i];
      if (world.map.resource[p] !== kind || world.map.stock[p] < 1 || distance(camp.p,p) > (kind === RESOURCE.iron ? 26 : 20)) continue;
      const claims = world.units.filter(other => other.alive && other.id !== unit.id && other.task?.target === p && other.task.type === 'gather').length;
      const score = search.steps[p] + distance(p, camp.p) * 0.72 + claims * 5 + hash(p + unit.id * 571 + dayOf(world) * 73) * 2;
      if (score < best) { choice = p; field = false; best = score; }
    }
    if (choice < 0) return false;
    unit.task = { type: 'gather', target: choice, path: pathFrom(search, unit.p, choice), cursor: 0, kind, field, progress: 0 };
    return true;
  }

  function buildingPlot(world, camp, type) {
    const search = routes(world.map, camp.p, 6);
    let best = Infinity, at = -1;
    for (let i = 1; i < search.size; i++) {
      const p = search.queue[i];
      if (search.steps[p] < 2 || world.map.tiles[p] === T.ford || blockingResource(world,p) || world.camps.some(other => other.p === p || other.project?.p === p || other.buildings.some(b => b.p === p))) continue;
      const open = [T.grass, T.meadow].includes(world.map.tiles[p]);
      const score = search.steps[p] + (open ? 0 : type === 'field' ? 4 : 1.1) + hash(p + camp.id * 419) * 2;
      if (score < best) { best = score; at = p; }
    }
    return at;
  }

  function updateProject(world, camp, people, need) {
    if (camp.project || !people.length) return;
    const tribe = tribeOf(world,camp);
    const limits = buildingLimits[tribe.level];
    const capacity = beds(world, camp);
    const houses = buildingCount(camp,'house'), fields = buildingCount(camp,'field');
    const stable = camp.store.food >= need * 0.85;
    let type = null;
    if (!capacity) type = 'tent';
    else if (camp.formed && stable) {
      if (!fields) type = 'field';
      else if (houses < limits.house && capacity <= people.length + 1) type = 'house';
      else if (tribe.seat === camp.id && tribe.level === 1 && people.length >= 4) {
        if (fields < limits.field) type = 'field';
        else if (houses < limits.house) type = 'house';
      } else if (tribe.level >= 2 && people.length >= 3) {
        if (!buildingCount(camp,'quarry')) type = 'quarry';
        else if (!buildingCount(camp,'workshop')) type = 'workshop';
      }
      if (!type && fields < Math.min(limits.field, Math.ceil(people.length / 5))) type = 'field';
    }
    if (!type || camp.store.wood < structures[type].cost) return;
    const p = buildingPlot(world, camp, type);
    if (p >= 0) camp.project = { p, type, progress: 0, materials: false, worker: null };
  }

  function assignIndustry(world, unit, camp, people, level) {
    const hasStoneWorker = people.some(person => person.task?.kind === RESOURCE.stone || person.cargoKind === RESOURCE.stone);
    const workshop = camp.buildings.find(building => building.type === 'workshop');
    if (level >= 2 && workshop && !camp.store.tools && camp.store.stone >= 2 && camp.store.wood >= 1 &&
        !people.some(person => person.task?.type === 'craft') && order(world,unit,'craft',workshop.p)) return true;
    const ironWorker = people.some(person => person.task?.type === 'equip' || person.task?.type === 'returnTool' || person.task?.kind === RESOURCE.iron || person.cargoKind === RESOURCE.iron);
    if (level >= 2 && world.ironRevealed && camp.store.tools > 0 && camp.store.iron < 9 && !ironWorker) {
      const reach = routes(world.map,camp.p,30);
      const available = world.map.deposits.some(p => world.map.resource[p] === RESOURCE.iron && world.map.stock[p] >= 1 && reach.steps[p] >= 0 && distance(camp.p,p) <= 26);
      if (available && order(world,unit,'equip',camp.p)) return true;
    }
    return !hasStoneWorker && camp.store.stone < (level >= 2 ? 14 : 3) && gatherSpot(world,unit,camp,RESOURCE.stone);
  }

  function assign(world, unit) {
    const camp = campAt(world, unit.camp);
    if (!camp) { settle(world, unit); return; }
    const trip = world.expeditions.find(item => item.id === unit.trip);
    if (trip && order(world, unit, 'travel', trip.returning ? camp.p : trip.target)) return;
    if (unit.cargo > 0 && order(world, unit, 'haul', camp.p)) return;
    const people = members(world, camp);
    const calories = people.reduce((sum, other) => sum + baseline(world, other), 0);
    const foragers = people.filter(other => other.task?.kind === 1 || other.cargoKind === 1).length;
    const woodcutters = people.filter(other => other.task?.kind === 2 || other.cargoKind === 2).length;
    const project = camp.project;
    if (project && !project.worker && (camp.store.food > calories * 0.45 || project.type === 'tent') && (project.materials || camp.store.wood >= structures[project.type].cost)) {
      const assigned = project.materials ? order(world, unit, 'build', project.p) : order(world, unit, 'pickup', camp.p);
      if (assigned) { project.worker = unit.id; return; }
    }
    const steady = camp.store.food >= calories * 1.25;
    const hasShelter = camp.buildings.some(building => building.type !== 'field');
    const minFoodWorkers = Math.max(1, Math.ceil((people.length - people.filter(other => other.trip).length) * (steady ? 0.46 : 0.65)));
    if ((foragers < minFoodWorkers || unit.hungry > 1) && gatherSpot(world, unit, camp, 1)) return;
    const wantedWood = hasShelter ? 11 : 3;
    if (camp.store.wood < wantedWood && woodcutters < Math.max(1, Math.ceil(people.length * 0.32)) && gatherSpot(world, unit, camp, 2)) return;
    if (steady && camp.formed && assignIndustry(world,unit,camp,people,tribeOf(world,camp).level)) return;
    if (camp.store.food < calories * 4.5 && gatherSpot(world, unit, camp, 1)) return;
    if (camp.store.wood < 18 && gatherSpot(world, unit, camp, 2)) return;
    const target = unit.home ?? camp.p;
    if (order(world, unit, 'rest', target)) return;
    unit.task = { type: 'rest', target: unit.p, path: [], cursor: 0, progress: 0 };
  }

  function buildDone(world, camp, project, unit) {
    const built = { p: project.p, type: project.type, crop: project.type === 'field' ? 2 : 0 };
    camp.buildings.push(built);
    camp.project = null;
    if (project.type === 'house') world.milestones.house = true;
    if (project.type === 'field') world.milestones.field = true;
    assignHomes(world, camp, members(world, camp));
    if (camp.buildings.filter(building => building.type === project.type).length <= 2) log(world, '建造', `${camp.name}建成${structures[project.type].name}。`, project.p, unit.id);
  }

  function taskTick(world, unit) {
    if (!unit.task) assign(world, unit);
    const task = unit.task;
    if (!task) return;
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
        const factor = productivity(world, unit) * (has(unit,'耐劳') ? 1.12 : 1) * (temper(unit,'勤勉') ? 1.07 : 1);
        task.progress += factor;
        if (task.progress < 2.8) return;
        const purchased = Math.min(supply, (crop ? 3.25 : 1.95) + unit.attrs[4] * 0.14);
        let boost = 1;
        if (task.kind === RESOURCE.food) boost += (has(unit,'识果') ? .2 : 0) + (has(unit,'熟悉物产') ? .5 : 0) + (crop && has(unit,'治水营田') ? .75 : 0);
        if (task.kind === RESOURCE.wood && has(unit,'巧手')) boost += .2;
        const taken = task.kind === RESOURCE.stone && buildingCount(camp,'quarry') ? Math.min(supply,purchased * 1.65) : purchased;
        if (crop) { crop.crop -= purchased; camp.harvests++; world.milestones.cropHarvests++; }
        else world.map.stock[unit.p] -= taken;
        unit.cargo = taken * boost;
        unit.cargoKind = task.kind;
        unit.skilledWork++;
        if (unit.skilledWork % 8 === 0) unit.attrs[4] = Math.min(unit.card.caps[4], unit.attrs[4] + 0.15);
        order(world, unit, 'haul', camp.p);
        return;
      }
      case 'haul':
        if (unit.cargoKind === RESOURCE.iron && !camp.store.iron) log(world,'采矿',`${camp.name}的${unit.card.name}运回铁矿石。`,camp.p,unit.id);
        camp.store[stockKeys[unit.cargoKind]] += unit.cargo;
        if (unit.cargoKind === RESOURCE.food) { camp.today.gain += unit.cargo; camp.deposits++; }
        unit.cargo = 0; unit.cargoKind = 0;
        gainRenown(unit, 0.5);
        break;
      case 'equip':
        if (gatherSpot(world,unit,camp,RESOURCE.iron)) return;
        break;
      case 'craft':
        task.progress += productivity(world,unit) * (has(unit,'百工巧作') ? 1.65 : 1);
        if (task.progress < 4) return;
        if (camp.store.stone >= 2 && camp.store.wood >= 1) {
          camp.store.stone -= 2; camp.store.wood -= 1; camp.store.tools++;
          log(world,'制器',`${camp.name}的${unit.card.name}制成一把石器。`,unit.p,unit.id);
        }
        break;
      case 'pickup': {
        const build = camp?.project;
        if (!build || build.worker !== unit.id) break;
        if (camp.store.wood < structures[build.type].cost) { build.worker = null; break; }
        camp.store.wood -= structures[build.type].cost;
        order(world, unit, 'build', build.p, { materials: true });
        return;
      }
      case 'build': {
        const build = camp?.project;
        if (!build || build.worker !== unit.id) break;
        if (task.materials) build.materials = true;
        const skill = has(unit,'百工巧作') ? 1.65 : has(unit,'巧作') ? 1.3 : 1;
        build.progress += productivity(world, unit) * skill;
        if (build.progress < structures[build.type].work) return;
        buildDone(world, camp, build, unit);
        gainRenown(unit, 2);
        break;
      }
      case 'travel': {
        if (unit.trip) return;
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

  function birthRarity(level, a, b) {
    const weight = rarityFor(level);
    const total = a + b;
    weight[2] *= Math.min(0.96, 0.37 + total * 0.065);
    weight[3] *= Math.min(0.95, 0.13 + total * 0.09);
    weight[4] *= Math.min(0.93, 0.0005 + total * total * 0.013);
    const commons = 10000 - weight.slice(2).reduce((sum, value) => sum + value, 0);
    const split = weight[0] / (weight[0] + weight[1]);
    weight[0] = commons * split; weight[1] = commons * (1 - split);
    return weight;
  }

  function sibling(a, b) { return Boolean(a.parents && b.parents && a.parents[0] === b.parents[0] && a.parents[1] === b.parents[1]); }

  function families(world, camp, people, need) {
    const eligible = people.filter(unit => !unit.trip && ageOf(world, unit) >= 18);
    for (const adult of eligible) {
      const spouse = personAt(world, adult.spouse);
      if (spouse?.alive) continue;
      adult.spouse = null;
      const candidate = eligible.find(other => other.id !== adult.id && other.card.sex !== adult.card.sex && !personAt(world, other.spouse)?.alive && !sibling(adult, other));
      if (!candidate) continue;
      adult.spouse = candidate.id; candidate.spouse = adult.id;
      const mother = adult.card.sex === '女' ? adult : candidate, father = mother === adult ? candidate : adult;
      world.pairs.push({ mother: mother.id, father: father.id, count: 0, last: -YEAR, bonded: dayOf(world) });
      if (world.pairs.length <= 5) log(world, '家族', `${mother.card.name}和${father.card.name}结为伴侣。`, camp.p, mother.id);
    }
    if (beds(world, camp) <= people.length || camp.store.food < need * 1.25) return;
    for (const pair of world.pairs) {
      if (pair.count >= 5 || dayOf(world) - pair.last < YEAR || dayOf(world) - pair.bonded < 2) continue;
      const mother = eligible.find(unit => unit.id === pair.mother), father = eligible.find(unit => unit.id === pair.father);
      if (!mother || !father || mother.spouse !== father.id || !mother.home || !father.home) continue;
      if (random(world) > 0.47) continue;
      const card = makeCard(world, rollTier(world, birthRarity(world.level, mother.card.tier, father.card.tier)));
      const child = makeUnit(world, card, mother.home, [mother.id, father.id], camp.id);
      child.joinedDay = dayOf(world);
      pair.count++; pair.last = dayOf(world);
      world.milestones.births++;
      assignHomes(world, camp, members(world, camp));
      log(world, '出生', `${card.name}出生在${camp.name}，父母是${mother.card.name}和${father.card.name}。`, child.p, child.id);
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

  function departure(world, camp, people, need) {
    if (!camp.formed || people.length < 12 || camp.store.food < need * 3.4 || dayOf(world) - camp.lastTrip < 22 || world.expeditions.some(trip => trip.source === camp.id)) return;
    const available = people.filter(unit => ageOf(world, unit) >= 18 && unit.id !== camp.leader && !unit.trip && !unit.cargo && !['pickup', 'build'].includes(unit.task?.type));
    if (available.length < 6) return;
    const search = routes(world.map, camp.p, 31);
    let at = -1, value = 1.8;
    for (let i = 0; i < search.size; i += 2) {
      const p = search.queue[i];
      if (search.steps[p] < 24 || blockingResource(world,p) || ![T.grass, T.meadow].includes(world.map.tiles[p]) || world.camps.some(other => distance(other.p,p) < 14)) continue;
      const score = siteScore(world.map, p) - search.steps[p] * 0.065;
      if (score > value) { at = p; value = score; }
    }
    if (at < 0) return;
    const party = available.sort((a,b) => Number(temper(b,'冒险')) - Number(temper(a,'冒险')) || b.attrs[2] - a.attrs[2]).slice(0, Math.min(4, Math.floor(people.length / 4)));
    if (!party.some(unit => unit.card.sex === '男') || !party.some(unit => unit.card.sex === '女')) {
      const alternate = available.find(unit => unit.card.sex !== party[0].card.sex);
      if (alternate) party[party.length - 1] = alternate;
    }
    const farthest = Math.max(...party.map(unit => routes(world.map, unit.p, Infinity, at).steps[at]));
    if (farthest < 0) return;
    const routeDays = Math.ceil((farthest + search.steps[at]) / DAY);
    const reserve = party.length * (routeDays * 1.3 + 1.5);
    if (camp.store.food - reserve < need * 1.5) return;
    const trip = { id: world.nextTrip++, source: camp.id, target: at, unitIds: party.map(unit => unit.id), food: reserve, opened: dayOf(world), returning: false };
    camp.store.food -= reserve;
    world.expeditions.push(trip); camp.lastTrip = dayOf(world);
    for (const unit of party) { unit.trip = trip.id; order(world, unit, 'travel', at); }
    log(world, '拓荒', `${camp.name}有 ${party.length} 人带着口粮离开，寻找新营地。`, camp.p);
  }

  function upgradeChecks(world, camp, people = members(world,camp)) {
    const tribe = tribeOf(world,camp);
    if (!tribe || !camp.formed || tribe.seat !== camp.id || !upgradeCost[tribe.level]) return [];
    const need = people.reduce((total,unit) => total + baseline(world,unit),0);
    const reserve = Math.ceil(need * 1.5);
    const cost = upgradeCost[tribe.level];
    const project = camp.project;
    const woodCommitted = project && !project.materials && !personAt(world,project.worker)?.task?.materials ? structures[project.type].cost : 0;
    const checks = [];
    function count(label, current, target) {
      checks.push({ label: `${label} ${Math.min(Math.floor(current),target)}/${target}`, passed: current >= target });
    }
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
    return checks;
  }

  function hideCoveredDeposits(world) {
    for (const camp of world.camps) {
      for (const p of [camp.p,camp.project?.p,...camp.buildings.map(building=>building.p)]) {
        if (world.map.resource[p] >= RESOURCE.stone) world.map.stock[p] = 0;
      }
    }
  }

  function upgradeTribe(world, camp, people) {
    const tribe = tribeOf(world,camp);
    const seat = campAt(world,tribe.seat);
    if (camp.formed && (!seat || !members(world,seat).length)) tribe.seat = camp.id;
    const pioneer = upgradeChecks(world,camp,people);
    if (!pioneer.length || !pioneer.every(item => item.passed)) return;
    for (const [stock,amount] of Object.entries(upgradeCost[tribe.level])) camp.store[stock] -= amount;
    tribe.level++;
    log(world,'部落升级',`${camp.name}部落自行升到 ${tribe.level} 级。`,camp.p,camp.leader);
    if (tribe.level === 2 && !world.ironRevealed) {
      hideCoveredDeposits(world);
      world.ironRevealed = true;
      log(world,'世界进化','首个二级部落出现，世界铁矿已显露。',camp.p);
    }
  }

  function industryHint(world, camp) {
    const level = tribeOf(world,camp)?.level ?? 1;
    if (level < 2 || !buildingCount(camp,'workshop')) return '';
    if (!camp.store.tools) return '石器工坊需要 2 份石头和 1 份木材。';
    const reach = routes(world.map,camp.p,30);
    const available = world.map.deposits.some(p => world.map.resource[p] === RESOURCE.iron && world.map.stock[p] > 0 && reach.steps[p] >= 0 && distance(camp.p,p) <= 26);
    if (!available) return '附近缺少可步行到达的铁矿。';
    if (camp.store.iron < 3) return '居民会携带石器开采，并亲自把铁矿石运回仓。';
    return '';
  }

  function updateTrips(world) {
    const remaining = [];
    for (const trip of world.expeditions) {
      const source = campAt(world, trip.source);
      const party = trip.unitIds.map(id => personAt(world, id)).filter(unit => unit?.alive);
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

  function finishDay(world) {
    for (let p = 0; p < world.map.stock.length; p++) {
      if (world.map.resource[p] === RESOURCE.food || world.map.resource[p] === RESOURCE.wood) world.map.stock[p] = Math.min(world.map.capacity[p], world.map.stock[p] + (world.map.resource[p] === RESOURCE.food ? 0.65 : 0.42));
    }
    for (const camp of world.camps) {
      const people = members(world, camp);
      if (!people.length) continue;
      const need = people.reduce((sum, unit) => sum + baseline(world, unit), 0);
      for (const building of camp.buildings) if (building.type === 'field') building.crop = Math.min(13, building.crop + 4.3);
      const daily = camp.today;
      for (const unit of people) {
        const base = baseline(world, unit), extra = base * 0.3 * (unit.outsideTicks / DAY);
        const trip = world.expeditions.find(item => item.id === unit.trip);
        const consumption = base + extra;
        const available = trip ? trip.food : camp.store.food;
        const eaten = Math.min(available, consumption);
        if (trip) trip.food -= eaten;
        else camp.store.food -= eaten;
        daily.usual += Math.min(base, eaten); daily.extra += Math.max(0, eaten - base);
        unit.hungry = eaten >= consumption * 0.83 ? Math.max(0, unit.hungry - 2) : unit.hungry + 1;
        unit.outsideTicks = 0;
      }
      camp.last = daily; camp.today = { gain: 0, usual: 0, extra: 0 };
      const shortage = camp.store.food < need * 0.38;
      if (shortage && !camp.low && camp.formed && dayOf(world) > 8) log(world, '粮食', `${camp.name}的余粮吃紧，居民优先寻找食物。`, camp.p);
      camp.low = shortage;
      const adults = people.filter(unit => ageOf(world, unit) >= 18 && dayOf(world) > unit.joinedDay);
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
      if (camp.formed) families(world, camp, people, need);
      const residents = members(world, camp);
      assignHomes(world, camp, residents);
      const sheltered = residents.filter(unit => unit.home !== null).length;
      const secure = camp.formed && sheltered >= Math.ceil(residents.length * 0.8) && camp.store.food >= need * 1.5;
      camp.stableDays = secure ? camp.stableDays + 1 : 0;
      upgradeTribe(world,camp,residents);
      updateProject(world, camp, people, need);
      departure(world, camp, people, need);
    }
    for (const unit of world.units) {
      if (!unit.alive) continue;
      if (unit.hungry >= 4) unit.hp -= 2.8 + (unit.hungry - 4) * 0.2;
      else if (unit.hp < unit.maxHp) unit.hp = Math.min(unit.maxHp, unit.hp + (has(unit,'孤军冒进') && !support(world,unit) ? 0.6 : 1.2));
      if (unit.hp > 0 && ageOf(world, unit) < unit.ageLimit) continue;
      unit.alive = false;
      const camp = campAt(world, unit.camp);
      if (camp?.project?.worker === unit.id) { camp.project.worker = null; if (unit.task?.materials && !camp.project.materials) camp.store.wood += structures[camp.project.type].cost; }
      unit.task = null;
      world.milestones.deaths++;
      log(world, '逝世', `${unit.card.name}${unit.hp <= 0 ? '因长期缺粮去世' : '走完了一生'}。`, unit.p, unit.id);
    }
  }

  function milestonesFor(world, level = world.level) {
    const stage = stages[level - 1];
    if (!stage) return [];
    const settled = new Map(world.camps.filter(camp => camp.formed).map(camp => [camp.id, camp]));
    const residents = world.units.filter(unit => unit.alive && settled.has(unit.camp));
    const bySite = new Map();
    for (const unit of residents) bySite.set(unit.camp, (bySite.get(unit.camp) ?? 0) + 1);
    const stable = [...settled.values()].filter(camp => (bySite.get(camp.id) ?? 0) >= 4 && camp.stableDays >= stage.days);
    const developed = stable.filter(camp => camp.harvests > 0 && camp.buildings.some(building => building.type === 'house'));
    const goals = [];
    function requireCount(description, current, target) {
      goals.push({ label: `${description} ${Math.min(current,target)}/${target}`, passed: current >= target });
    }
    requireCount('定居人口', residents.length, stage.population);
    requireCount(`安居满 ${stage.days} 日的聚落`, stable.length, stage.sites);
    if (stage.developed) requireCount('有木屋且实际收获过农田的稳定聚落', developed.length, stage.developed);
    if (level === 1) requireCount('达到二级的部落',Object.values(world.tribes).filter(tribe=>tribe.level >= 2).length,1);
    if (level === 2) requireCount('达到三级的部落',Object.values(world.tribes).filter(tribe=>tribe.level >= 3).length,1);
    if (stage.births) requireCount('累计自然出生', world.milestones.births, stage.births);
    if (stage.trips) requireCount('居民成功建立的拓荒营地', world.milestones.trips, stage.trips);
    if (stage.bornAdults) {
      const born = residents.filter(unit => unit.parents && ageOf(world, unit) >= 18);
      requireCount('自然出生后已成年并定居的人物', born.length, stage.bornAdults);
      if (stage.generation) {
        const generation = new Map();
        for (const unit of world.units) {
          const parentDepth = unit.parents ? Math.max(...unit.parents.map(id => generation.get(id) ?? 0)) : -1;
          generation.set(unit.id, parentDepth + 1);
        }
        const matureGeneration = born.reduce((max, unit) => Math.max(max, generation.get(unit.id)), 0);
        requireCount('成年后代的最高代数', matureGeneration, stage.generation);
      }
    }
    const duration = qualificationDays[level - 1];
    if (duration > 1) requireCount('各项达标后连续维持（游戏日）', world.qualifiedDays, duration);
    return goals;
  }

  function reportCamp(world, id) { return campAt(world, id); }
  function advance(world, steps = 1) {
    for (let step = 0; step < steps; step++) {
      world.tick++;
      for (const unit of world.units) if (unit.alive) {
        unit.previous = unit.p;
        taskTick(world, unit);
        const camp = campAt(world, unit.camp);
        if (camp && distance(camp.p, unit.p) > foodRange(camp, members(world, camp))) unit.outsideTicks++;
      }
      if (world.tick % DAY === 0) {
        updateTrips(world);
        finishDay(world);
        const goals = milestonesFor(world);
        const duration = qualificationDays[world.level - 1];
        const prerequisites = duration > 1 ? goals.slice(0, -1) : goals;
        world.qualifiedDays = prerequisites.length && prerequisites.every(goal => goal.passed) ? world.qualifiedDays + 1 : 0;
        if (duration && world.qualifiedDays >= duration) {
          world.level++;
          world.qualifiedDays = 0;
          if (world.level === 3) world.packs.push({ level: 3, count: 2 });
          const unlock = world.level === 3 ? '，SSR 人物进入卡池' : world.level === 5 ? '，UR 人物进入卡池' : '';
          log(world, '世界升级', `世界升到 ${world.level} 级${unlock}。`);
        }
      }
    }
  }

  function serialize(world) {
    const { map, ...state } = world;
    return JSON.stringify({ version: 3, state, stock: Array.from(map.stock) });
  }

  function restore(json) {
    const { version, state, stock } = JSON.parse(json);
    if (![1, 2, 3].includes(version) || !Number.isInteger(state?.seed) || !Array.isArray(state.units) || !Array.isArray(state.camps) || stock?.length !== WIDTH * HEIGHT) throw Error('存档版本不匹配');
    const map = makeMap(state.seed);
    map.stock.set(stock);
    const world = { ...state, map };
    if (version < 3) {
      world.tribes = {};
      world.ironRevealed = false;
      world.packs = [];
      for (const camp of world.camps) {
        world.tribes[camp.tribe] ??= { level: 1, seat: camp.id };
        Object.assign(camp.store,{ stone: 0, iron: 0, tools: 0 });
      }
      for (const p of map.deposits) map.stock[p] = map.capacity[p];
      hideCoveredDeposits(world);
    }
    world.qualifiedDays = Number.isSafeInteger(world.qualifiedDays) && world.qualifiedDays >= 0 ? world.qualifiedDays : 0;
    if (version === 1) {
      const oldLevel = world.level;
      for (const camp of world.camps) {
        camp.stableDays = 0;
        camp.harvests = camp.buildings.some(building => building.type === 'field') && world.milestones.cropHarvests > 0 ? 1 : 0;
      }
      world.level = 1;
      if (oldLevel > 1) log(world, '世界升级', '难度更新，世界将按新的定居条件重新评定等级。');
    }
    return world;
  }

  const actionNames = { join:'前往营地', pioneer:'寻找落脚地', pickup:'取建造木料', build:'建造', rest:'歇息', travel:'外出拓荒', equip:'领取石器', craft:'制作石器', returnTool:'归还石器' };
  function describe(unit) {
    if (!unit.alive) return '已逝';
    const task = unit.task;
    if (task?.type === 'gather') return task.field ? '照料田地' : ['', '寻找食物', '采伐木材', '采集石头', '开采铁矿'][task.kind];
    if (task?.type === 'haul') return ['', '运粮回营', '运木回营', '运石回营', '运铁矿石回营'][unit.cargoKind];
    return actionNames[task?.type] ?? '观察周围';
  }

  root.Shanhe = { WIDTH, HEIGHT, DAY, YEAR, DEFAULT_SEED, T, RESOURCE, tiers, stats, talentText, structures, buildingLimits, index, xOf, yOf, dayOf,
    ageOf, distance, hash, isWalkable, create, draw, deploy, advance, members, reportCamp, personAt, beds, houseCapacity,
    support, describe, rarityFor, birthRarity, milestonesFor, serialize, restore, foodRange, tribeOf, leaderOf, upgradeChecks, industryHint, openPack };
})(globalThis);
