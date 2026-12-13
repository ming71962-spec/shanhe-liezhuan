(function (root) {
  'use strict';

  const tiers = { 'SR+': 2, SSR: 3, UR: 4 };
  const records = new Map();
  for (const record of root.ShanheHistoryData ?? []) {
    const key = 'hist:' + record.id;
    if (!/^hist:[0-9]+$/.test(key) || records.has(key) || !Object.hasOwn(tiers, record.tier)) {
      throw Error('史书人物编号或品阶无效');
    }
    records.set(key, record);
  }

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const numVal = (v, fallback = 55) => (Number.isFinite(v) ? v : fallback);

  // Calibrate 0..100 historical scores into strictly ordered sandbox base & cap ranges:
  // SR+ (tier 2): base 5..11 (caps 14..16)
  // SSR (tier 3): base 7..13 (caps 16..18)
  // UR  (tier 4): base 9..15 (caps 18..20)
  const TIER_BAND = {
    2: { lo: 5, hi: 11, capLo: 14, capHi: 16 },
    3: { lo: 7, hi: 13, capLo: 16, capHi: 18 },
    4: { lo: 9, hi: 15, capLo: 18, capHi: 20 },
  };
  function mapStat(raw, tier) {
    const band = TIER_BAND[tier] ?? TIER_BAND[3];
    const norm = clamp((numVal(raw, 55) - 25) / 75, 0, 1);
    return Math.round(band.lo + norm * (band.hi - band.lo));
  }

  const JOB_CRAFT = /发明|科学|物理|数学|天文|工程|建筑|水利|农|医|药|化学|生物|地理|工匠|机械|博物|工艺|纺织|陶瓷|冶|算/;
  const JOB_SCHOLAR = /哲学|思想|教育|文学|诗|史|书画|音乐|艺术|经济|法|宗教|神学|著|作|翻译|评论/;
  const JOB_WAR = /将|军|武|兵|骑士|战士|征服|统帅|元帅|大将|舰|骑|侠|起义|革命/;
  const JOB_RULER = /帝|王|皇|君主|政治|首相|总统|宰相|领袖|执政|可汗|法老|外交|改革/;
  const JOB_ROAM = /探险|航海|旅行|商|冒险|飞行|登山|地理|运动|水手/;
  const JOB_FARM = /水利|农|治水|灌溉|植物|博物|医|药/;
  const JOB_BUILD = /建筑|工程|城市|营造|水利|桥梁/;
  const JOB_TEXTILE = /纺织|织|丝绸|服饰|染|裁缝/;
  const JOB_HUNT = /探险|猎|骑|游牧|猛将|征服|航海|探险|边防|西伯利亚|草原/;

  // All emitted skills exist in world.js / combat-sim.js / arena-abilities.js active logic
  function deriveSkills(record, base, tier) {
    const job = String(record.occupation ?? '');
    const place = String(record.place ?? '');
    const skills = [];
    const add = s => { if (!skills.includes(s)) skills.push(s); };
    if (tier === 4 && JOB_RULER.test(job)) add('千古一帝');
    if (JOB_FARM.test(job)) {
      if (tier >= 3 && /水利|农|治水|灌溉/.test(job)) add('治水营田');
      if (tier >= 3 && /水利|农|植物|博物/.test(job)) add('渠田传习');
      else add('识果');
    }
    if (tier >= 3 && JOB_BUILD.test(job)) add('营造法度');
    if (JOB_TEXTILE.test(job)) add('纺具改良');
    if (JOB_CRAFT.test(job)) {
      add(tier >= 3 ? '百工巧作' : '巧作');
      add('熟悉物产');
    }
    if (JOB_SCHOLAR.test(job) && base[3] >= 10) add(skills.includes('百工巧作') ? '巧手' : '巧作');
    if (JOB_WAR.test(job) || base[0] >= 11) {
      add('耐劳');
      if (JOB_HUNT.test(job + place) || base[2] >= 11) add('善猎');
    }
    if (JOB_ROAM.test(job) || base[2] >= 11) add(base[4] >= base[0] ? '识果' : '善猎');
    if (JOB_RULER.test(job) || base[5] >= 11) {
      add('熟悉物产');
      if (tier >= 3 && base[1] >= 10) add('巧居');
    }
    if (base[4] >= 11) add('巧手');
    if (!skills.length) {
      if (base[3] >= base[0] && base[3] >= base[5]) add('巧作');
      else if (base[0] >= base[5]) add('耐劳');
      else add('熟悉物产');
    }
    return skills.slice(0, 3);
  }

  // All emitted tempers exist in world.js / combat-sim.js active logic
  function deriveTemper(record, base) {
    const job = String(record.occupation ?? '');
    const out = [];
    const add = t => { if (!out.includes(t)) out.push(t); };
    if (JOB_WAR.test(job) || base[0] >= 11) add('勇敢');
    if (/征服|猛将|起义|战神|好战/.test(job) || (base[0] >= 12 && numVal(record.attributes?.happiness, 50) < 50)) add('好战');
    if (JOB_CRAFT.test(job) || JOB_SCHOLAR.test(job) || base[3] >= 11) add('谨慎');
    if (JOB_ROAM.test(job) || numVal(record.attributes?.luck, 50) >= 75) add('冒险');
    if (/农|工匠|医|教育|改革|工程|科学/.test(job) || base[4] >= 10) add('勤勉');
    if (numVal(record.attributes?.happiness, 50) >= 65 || /诗|艺术|宗教|哲学/.test(job)) {
      add(base[5] >= 10 ? '宽厚' : '随和');
    }
    if (JOB_RULER.test(job) || base[5] >= 12) add('沉着');
    if (!out.length) add(base[5] >= 10 ? '谨慎' : '勤勉');
    return out.slice(0, 3);
  }

  function deriveWish(record) {
    if (typeof record.wish === 'string' && record.wish.trim()) return record.wish.trim();
    const job = String(record.occupation ?? '');
    if (JOB_RULER.test(job)) return '立国安邦，留名青史。';
    if (JOB_WAR.test(job)) return '披坚执锐，开拓山河疆土。';
    if (JOB_CRAFT.test(job)) return '格物致知，以巧艺造福黎民。';
    if (JOB_ROAM.test(job)) return '远航四海，丈量未知山川。';
    if (JOB_SCHOLAR.test(job)) return '著书立说，使斯文传于后世。';
    return '在山河间开创一方盛世。';
  }

  function template(key, record) {
    const a = record.attributes ?? {};
    const tier = tiers[record.tier];
    const job = String(record.occupation ?? '');
    const agiRaw = (numVal(a.might, 55) * 0.45 + numVal(a.vitality, 55) * 0.35 + numVal(a.luck, 55) * 0.2) +
      (JOB_ROAM.test(job) ? 14 : JOB_WAR.test(job) ? 8 : 0);
    const gatherRaw = (numVal(a.intellect, 55) * 0.45 + numVal(a.vitality, 55) * 0.35 + numVal(a.happiness, 55) * 0.2) +
      (JOB_CRAFT.test(job) ? 14 : /农|医|商/.test(job) ? 10 : 0);
    const base = [
      mapStat(a.might, tier),
      mapStat(a.vitality, tier),
      mapStat(agiRaw, tier),
      mapStat(a.intellect, tier),
      mapStat(gatherRaw, tier),
      mapStat(a.command, tier),
    ];
    const band = TIER_BAND[tier] ?? TIER_BAND[3];
    const caps = base.map(v => clamp(Math.max(band.capLo, v + 4), band.capLo, band.capHi));
    const skills = deriveSkills(record, base, tier);
    const temper = deriveTemper(record, base);
    const vals = Object.values(a).filter(Number.isFinite);
    const score = vals.length ? Math.round(vals.reduce((s, v) => s + v, 0) / vals.length) : undefined;
    const attrs8 = {
      might: numVal(a.might, 55),
      vitality: numVal(a.vitality, 55),
      intellect: numVal(a.intellect, 55),
      command: numVal(a.command, 55),
      happiness: numVal(a.happiness, 50),
      luck: numVal(a.luck, 50),
      appearance: numVal(a.appearance, 50),
      fame: numVal(a.fame, 55),
    };
    return {
      key,
      tier,
      name: record.name,
      sex: record.sex,
      base,
      caps,
      ...(tier === 2 ? { rank: 'SR+' } : {}),
      history: record.biography ?? record.controversy ?? null,
      source: record.source ?? null,
      era: record.era ?? undefined,
      region: record.region ?? undefined,
      job: record.occupation ?? undefined,
      birth: Number.isInteger(record.birth) ? record.birth : undefined,
      death: Number.isInteger(record.death) ? record.death : undefined,
      place: record.place ?? undefined,
      wish: deriveWish(record),
      score,
      attrs8,
      packTags: [record.era, record.region, record.occupation].filter(Boolean),
      skills,
      temper,
      portrait: Number(record.id.slice(-5)) % 700,
    };
  }

  // Procedural ordinary historical civilian generator (N / R / SR) matched to selected volume era & region
  const REGION_POOLS = {
    东亚与太平洋: {
      regions: ['东亚', '东南亚', '大洋洲'],
      regionLabel: '东亚',
      surnames: ['陈','林','周','赵','吴','郑','孙','李','王','张','徐','陆','沈','韩','杨','许','高','谢','宋','唐','梁','崔','孟','苏'],
      givenM: ['安','明','远','衡','诚','川','岳','平','仲','文','青','石','野','山','木','泉','舟','禾','朗','康'],
      givenF: ['兰','梅','清','婉','宁','霜','禾','锦','青','月','竹','云','秀','舒','芷','莹','瑶','素'],
      places: ['关中里坊','江南水乡','齐鲁村郭','巴蜀山驿','河洛渡口','岭南墟市','辽东屯堡','东海渔村'],
    },
    南亚: {
      regions: ['南亚'],
      regionLabel: '南亚',
      surnames: ['阿','拉','维','德','萨','卡','普','马','苏','纳','哈','巴'],
      givenM: ['尔俊','维克','达斯','曼德','拉吉','桑卡','尼尔','帕拉','吉特','穆尼','罗汉'],
      givenF: ['妮塔','普雅','米拉','黛维','拉妮','莎拉','塔拉','玛雅','安妮','苏玛'],
      places: ['恒河渡镇','德干石城','旁遮普村落','孟加拉港市','瓦拉纳西街肆','马尔瓦驿站'],
    },
    西亚: {
      regions: ['西亚'],
      regionLabel: '西亚',
      surnames: ['阿','伊','哈','萨','马','纳','法','塔','优','拉','巴','卡'],
      givenM: ['里姆','桑','米尔','迪克','利德','赛因','曼苏','齐兹','雷扎','达乌','贾法'],
      givenF: ['米娜','莱拉','萨拉','法蒂','雅丝','努尔','玛丽','扎拉','纳迪','希琳'],
      places: ['底格里斯集市','大马士革工坊','巴格达驿馆','伊斯法罕商街','安纳托利亚山城','黎凡特海港'],
    },
    非洲: {
      regions: ['北非', '东非', '西非'],
      regionLabel: '非洲',
      surnames: ['阿','奥','马','科','巴','穆','图','萨','卡','恩','祖','伊'],
      givenM: ['玛尔','曼萨','菲利','达尼','布拉','卡里','西迪','塔里','阿布','塞古','卢卡'],
      givenF: ['米娜','阿莎','扎伊','娜迪','法图','玛丽','萨菲','哈娃','卡迪','丽娜'],
      places: ['尼罗河谷村社','廷巴克图商驿','阿克苏姆高地','开罗匠坊','桑给巴尔商港','迦太基旧埠'],
    },
    欧洲: {
      regions: ['欧洲'],
      regionLabel: '欧洲',
      surnames: ['艾','罗','马','维','奥','克','卢','汉','安','格','弗','贝'],
      givenM: ['伦','伯特','丁','克托','利弗','里斯','卡斯','斯','东尼','雷戈','兰克','尔纳'],
      givenF: ['琳','莎','玛丽','拉拉','娜','薇拉','艾玛','苏菲','海伦','露西','伊莲','格蕾'],
      places: ['莱茵河畔小镇','托斯卡纳农庄','爱琴海渔港','法兰西工坊街','多瑙河渡口','约克石砌集镇'],
    },
    美洲: {
      regions: ['美洲'],
      regionLabel: '美洲',
      surnames: ['阿','卡','马','洛','塞','托','维','胡','拉','帕','埃','迪'],
      givenM: ['尔多','洛斯','特奥','伦佐','巴斯','马斯','克托','安','斐尔','布罗','亚戈'],
      givenF: ['娜','米拉','索菲','伊莎','罗莎','埃琳','玛雅','卡门','露娜','帕洛','克拉'],
      places: ['安第斯山谷聚落','特斯科科湖畔','密西西比河渡','加勒比商港','新英格兰木镇','尤卡坦石台村'],
    },
  };
  const REGION_KEYS = Object.keys(REGION_POOLS);

  const ERA_POOLS = {
    远古: { label: '远古', min: -3200, max: -1050, jobs: ['陶匠','猎手','巫祝','石工','渔民','牧人','采药人','木匠','族老','织麻女'] },
    古代: { label: '古代', min: -950, max: 460, jobs: ['农夫','铁匠','书吏','驿卒','车夫','医徒','陶工','戍卒','商贩','织工','石匠'] },
    中世纪: { label: '中世纪', min: 520, max: 1470, jobs: ['行商','抄经人','铁匠','水手','画师','药师','石匠','卫士','磨坊主','染匠'] },
    近代: { label: '近代', min: 1520, max: 1885, jobs: ['排版工','钟表匠','测绘员','船医','报童','织布工','账房','海员','园艺师','教书先生'] },
    现代: { label: '现代', min: 1905, max: 1985, jobs: ['无线电员','铁道工','图书管理员','记者','小学教员','机械师','护士','邮差','建筑技工','摄影师'] },
  };
  const ERA_KEYS = Object.keys(ERA_POOLS);
  const NORMAL_SKILLS = ['巧手', '识果', '耐劳', '巧居', '善猎', '熟悉物产', '巧作'];
  const NORMAL_TEMPER = ['宽厚', '随和', '勤勉', '勇敢', '好战', '冒险', '谨慎', '忠诚', '坚忍'];

  function pick(list, rng) {
    return list[Math.floor(rng() * list.length) % list.length];
  }

  function generateCivilian(world, tier, volumeMeta, rng) {
    const safeTier = clamp(tier, 0, 2);
    const regionKey = volumeMeta?.regionPool && REGION_POOLS[volumeMeta.regionPool]
      ? volumeMeta.regionPool
      : pick(REGION_KEYS, rng);
    const rPool = REGION_POOLS[regionKey];
    const eraKey = volumeMeta?.eraPool && ERA_POOLS[volumeMeta.eraPool]
      ? volumeMeta.eraPool
      : pick(ERA_KEYS, rng);
    const ePool = ERA_POOLS[eraKey];

    const sex = rng() < 0.5 ? '女' : '男';
    const givenList = sex === '女' ? rPool.givenF : rPool.givenM;
    const rawName = pick(rPool.surnames, rng) + pick(givenList, rng);
    const job = pick(ePool.jobs, rng);
    const place = pick(rPool.places, rng);
    const birth = Math.floor(ePool.min + rng() * (ePool.max - ePool.min));
    const lifespan = 34 + Math.floor(rng() * 38) + safeTier * 4;
    const death = Math.min(2025, birth + lifespan);

    // Sandbox 6-stat bands strictly below SR+ (base sums: N ~24-30, R ~30-37, SR ~37-44)
    const band = [
      { lo: 3, hi: 6, capLo: 9, capHi: 12 },
      { lo: 4, hi: 8, capLo: 11, capHi: 13 },
      { lo: 5, hi: 9, capLo: 13, capHi: 15 },
    ][safeTier];
    const gifted = safeTier === 0 ? (rng() < 0.15 ? 2 : 1) : safeTier === 1 ? (rng() < 0.45 ? 3 : 2) : (rng() < 0.5 ? 4 : 3);
    const order = [0, 1, 2, 3, 4, 5].sort(() => rng() - 0.5);
    const strong = new Set(order.slice(0, gifted));
    const base = [0, 1, 2, 3, 4, 5].map(i =>
      strong.has(i)
        ? Math.min(band.hi, band.lo + 2 + Math.floor(rng() * Math.max(1, band.hi - band.lo - 1)))
        : Math.max(band.lo, band.lo + Math.floor(rng() * Math.max(1, band.hi - band.lo - 2)))
    );
    const caps = base.map((v, i) => strong.has(i) ? band.capHi : Math.max(v + 3, band.capLo));

    const skills = [];
    const skillCount = safeTier === 0 ? (rng() < 0.25 ? 1 : 0) : safeTier === 1 ? (rng() < 0.65 ? 1 : 0) : (rng() < 0.55 ? 2 : 1);
    while (skills.length < skillCount) {
      const s = pick(NORMAL_SKILLS, rng);
      if (!skills.includes(s)) skills.push(s);
    }
    if (safeTier === 2 && /工|匠|医|测绘|机械|陶|钟表/.test(job) && !skills.includes('巧作')) {
      skills[0] = '巧作';
    }
    const temperCount = 1 + Math.floor(rng() * 3);
    const temper = [];
    while (temper.length < temperCount) {
      const t = pick(NORMAL_TEMPER, rng);
      if (!temper.includes(t)) temper.push(t);
    }

    const scale8 = v => clamp(Math.round(v * 8 + 10 + rng() * 14), 22, [68, 78, 86][safeTier]);
    const attrs8 = {
      might: scale8(base[0]),
      vitality: scale8(base[1]),
      intellect: scale8(base[3]),
      command: scale8(base[5]),
      happiness: clamp(Math.round(35 + rng() * 45), 25, 85),
      luck: clamp(Math.round(30 + rng() * 48 + safeTier * 5), 25, 88),
      appearance: clamp(Math.round(35 + rng() * 45), 25, 85),
      fame: clamp(Math.round(12 + rng() * 24 + safeTier * 10), 10, [42, 54, 66][safeTier]),
    };
    const birthText = birth <= 0 ? '公元前 ' + (1 - birth) + ' 年' : '公元 ' + birth + ' 年';
    const history = `生于${birthText}${place}，以${job}为业，享年约 ${lifespan} 岁。虽未见载于正史，亦曾见证山河变迁。`;
    const wish = `盼在${place}安居乐业，把${job}的手艺传给后人。`;

    return {
      key: `civ:${eraKey}:${regionKey}:${world.nextCard}`,
      tier: safeTier,
      name: rawName,
      sex,
      base,
      caps,
      skills,
      temper,
      portrait: Math.floor(rng() * 700),
      era: ePool.label,
      region: rPool.regionLabel,
      job,
      birth,
      death,
      place,
      history,
      wish,
      attrs8,
      packTags: [ePool.label, rPool.regionLabel, job],
      civilian: true,
    };
  }

  root.ShanheCardProvider = {
    record: key => records.get(key),
    records: () => [...records.values()],
    generateCivilian,
    listCards() {
      const originals = root.Shanhe.createDefaultCardCatalog();
      if (!records.size) return originals;
      const names = new Set([...records.values()].map(record => record.name));
      // Keep prototype N/R/SR and non-overlapping SR+ as catalog baseline; replace prototype SSR/UR with real historical roster
      return [
        ...originals.filter(card => card.tier < 3 && (card.rank !== 'SR+' || !names.has(card.name))),
        ...Array.from(records, ([key, record]) => template(key, record)),
      ];
    },
  };
})(globalThis);
