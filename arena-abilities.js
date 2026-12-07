(function (root) {
  'use strict';

  const ABILITIES = {
    brace: { name: '阵脚稳固', symbol: '卫', archetype: 'sentinel', weightFactor: 1.12,
      description: '站稳阵脚，击退抗性提高。' },
    sweep: { name: '霸王横扫', symbol: '锋', archetype: 'vanguard', trigger: 'war', cooldown: 8, radius: 3.8,
      description: '近身周期性横扫，对集群造成重伤并击退。' },
    summon: { name: '集结精锐', symbol: '旗', archetype: 'commander', trigger: 'assembly', cooldown: 18, lifetime:31, count: 8, teamLimit: 16,
      description: '每次召集 6–8 名 R 级精锐，场上每名统帅最多 8 人、全队最多 16 人。' },
    cannon: { name: '重型远射炮塔', symbol: '炮', archetype: 'engineer', blueprint: 'cannon',
      description: '消耗木石在前沿建炮塔，远射炮弹造成范围伤害。' },
    frost: { name: '减速结界塔', symbol: '阵', archetype: 'engineer', blueprint: 'frost',
      description: '消耗木石在另一条要道结阵，范围内敌军移速和攻速降低 40%。' }
  };

  const DEFENSES = {
    cannon: { name: ABILITIES.cannon.name, hp: 560, radius: 1.12, armor: .23, cost: { wood: 23, stone: 22 }, work: 25, range: 12.5, cooldown: 3.2, blast: 3.25 },
    frost: { name: ABILITIES.frost.name, hp: 455, radius: 1.02, armor: .20, cost: { wood: 16, stone: 15 }, work: 21, aura: { range: 7.3, factor: .6 } }
  };

  const roster = {
    'prototype-5': 'cannon', 'prototype-8': 'cannon',
    'prototype-7': 'frost', 'prototype-16': 'frost',
    'prototype-6': 'summon', 'prototype-9': 'summon', 'prototype-10': 'summon',
    'prototype-12': 'summon', 'prototype-15': 'summon',
    'prototype-11': 'sweep', 'prototype-13': 'sweep', 'prototype-14': 'sweep'
  };

  function arenaCard(card) {
    const abilities = Array.isArray(card.abilities) ? [...new Set(card.abilities.filter(id => Object.hasOwn(ABILITIES,id)))] : [];
    if (card.tier === 2 && !abilities.length) abilities.push('brace');
    if (card.tier >= 3 && !abilities.length) {
      const fallback = card.base[5] >= 9 ? 'summon' : card.skills.includes('巧作') ?
        (card.base[3] >= 9 ? 'cannon' : 'frost') : 'sweep';
      abilities.push(card.tier === 4 ? 'sweep' : roster[card.key] ?? fallback);
    }
    return { ...card, archetype: card.archetype ?? ABILITIES[abilities[0]]?.archetype ?? 'regular', abilities };
  }

  root.ShanheAbilities = root.ShanheArenaAbilities = { ABILITIES, DEFENSES, arenaCard };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ShanheAbilities;
})(globalThis);
