(function (root) {
  'use strict';

  const S = root.Shanhe;
  const { WIDTH, HEIGHT, T, RESOURCE: R } = S;
  const midpoint = WIDTH / 2;
  const centers = [S.index(18,43), S.index(WIDTH - 19,43)];
  const tile = (x, y) => S.index(x, y);
  const mirror = (p, team) => team ? tile(WIDTH - 1 - S.xOf(p), S.yOf(p)) : p;
  const ellipse = (x, y, a, b, rx, ry) => Math.hypot((x - a) / rx, (y - b) / ry);
  const lane = (y, staging, bastion) => ({ gate: tile(midpoint - 1,y), staging: tile(...staging), bastion: tile(...bastion) });

  function riverValley(x, y, seed) {
    const edge = 57 + 1.5 * Math.sin((y + seed % 19) / 9);
    const crossing = [22, 43, 63].some(at => Math.abs(y - at) <= 2);
    if (x >= edge) return crossing ? T.ford : x < edge + .9 ? T.ford : T.sea;
    const hill = ellipse(x,y,44,32,9,7) < 1 || ellipse(x,y,48,53,7,6) < 1;
    if (hill && S.hash(seed + tile(x,y) * 21) > .82) return T.rock;
    return hill ? T.meadow : S.hash(seed + tile(Math.floor(x / 4),Math.floor(y / 4)) * 97) > .72 ? T.forest : T.grass;
  }

  function twinIsles(x, y, seed) {
    if ([26,59].some(at => Math.abs(y - at) <= 2) && x >= 40) return T.ford;
    const radius = ellipse(x,y,27,43,27,36) + Math.sin((y + seed % 23) / 5) * .06;
    if (radius > 1.08) return T.sea;
    if (radius > 1) return x > 42 ? T.sea : T.ford;
    if (radius > .90) return T.sand;
    return S.hash(seed + tile(Math.floor(x / 5),Math.floor(y / 4)) * 79) > .56 ? T.forest : T.grass;
  }

  function rainforest(x, y, seed) {
    const bend = Math.sin((midpoint - 1 - x) / 7) * 4 + Math.sin((midpoint - 1 - x) / 15) * 2;
    const clearing = [22,43,64].some((at,i) => Math.abs(y - at - (i === 1 ? -bend : bend)) < 2.15);
    if (clearing || ellipse(x,y,20,43,10,12) < 1) return T.meadow;
    const gulch = 35 + 3.4 * Math.sin(y / 7 + (seed % 11) / 7);
    if (Math.abs(x - gulch) < 1.2 || ellipse(x,y,54,33,5,5) < 1 && y > 31) return T.rock;
    return S.hash(seed + tile(Math.floor(x / 3),Math.floor(y / 3)) * 77) > .09 ? T.forest : T.grass;
  }

  function deposits({ x, y, type, roll, id }) {
    if (type === T.rock || type < T.grass || Math.hypot(x - 18, y - 43) < 5) return 0;
    const local = Math.hypot(x - 18,y - 43) < 19;
    const upland = id === 'river' && x > 33 && x < 54;
    if (type === T.forest && roll < (id === 'rainforest' ? .76 : .52)) return R.wood;
    if (roll > .96 && (local || upland)) return R.stone;
    if (roll > .927 && (local || upland)) return R.iron;
    if (roll > .83 && (local || type === T.meadow)) return R.food;
    return 0;
  }

  const ARENA_MAPS = {
    river: {
      name: '平原河谷', description: '三条浅河渡口通向开阔高地，正面交锋与侧翼推进可以同时展开。',
      tags: ['plains', 'river'], terrain: riverValley, resources: deposits, capitals: centers,
      routes: [lane(22,[40,24],[50,22]), lane(43,[40,43],[50,43]), lane(63,[40,61],[50,63])]
    },
    islands: {
      name: '双岛海域', description: '海水分隔两座大岛，南北两条浅滩承担陆军通行，岛岸适合交叉火力。',
      tags: ['island', 'water'], terrain: twinIsles, resources: deposits, capitals: centers,
      routes: [lane(26,[35,28],[41,29]), lane(59,[35,57],[41,56])]
    },
    rainforest: {
      name: '苍翠雨林', description: '密林降低部队视野与移速，岩脊间的三条弯曲空地提供侧翼路线。',
      tags: ['forest', 'rainforest'], terrain: rainforest, resources: deposits, capitals: centers,
      routes: [lane(22,[40,25],[48,22]), lane(43,[40,41],[48,43]), lane(64,[40,65],[48,64])]
    }
  };

  function generate(id, seed) {
    const template = ARENA_MAPS[id];
    const { capitals, routes } = template;
    const length = WIDTH * HEIGHT;
    const data = { tiles: new Uint8Array(length), resource: new Uint8Array(length), capacity: new Uint8Array(length),
      stock: new Float32Array(length), coast: new Float32Array(length), deposits: [] };
    const sites = { depot: tile(14,47), barracks: tile(23,47) };
    const cleared = [capitals[0], ...Object.values(sites), ...routes.flatMap(route => [route.staging, route.bastion])];
    const reserve = [[13,39,R.wood],[13,42,R.wood],[23,36,R.wood],[23,40,R.stone],[22,45,R.stone],
      [18,37,R.food],[14,44,R.food],[18,48,R.food],[19,36,R.iron]];
    const reserveAt = new Map(reserve.map(([x,y,kind]) => [tile(x,y),kind]));
    for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < midpoint; x++) {
      const a = tile(x,y);
      const inSite = cleared.some(site => S.distance(site,a) < 1.6);
      let type = template.terrain(x,y,seed);
      if (inSite && (type !== T.ford || x < 41)) type = T.meadow;
      const forced = reserveAt.get(a);
      if (forced) type = forced === R.wood ? T.forest : T.meadow;
      const roll = S.hash(seed + a * 293);
      const kind = forced ?? (inSite ? 0 : template.resources({ x,y,type,roll,id }));
      const stock = kind ? ({ [R.food]: 18, [R.wood]: 23, [R.stone]: 28, [R.iron]: 21 }[kind] + Math.floor(roll * 8)) : 0;
      for (const p of [a, mirror(a,1)]) {
        data.tiles[p] = type;
        data.resource[p] = kind;
        data.stock[p] = data.capacity[p] = stock;
        data.coast[p] = type === T.sea ? -.25 : .3;
        if (kind >= R.stone) data.deposits.push(p);
      }
    }
    return { id, template, seed, width: WIDTH, height: HEIGHT, data, sites, capitals, routes };
  }

  root.ShanheArenaMaps = { ARENA_MAPS, generate, mirror };
})(globalThis);
