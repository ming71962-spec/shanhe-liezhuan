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

  const ENGINEER_JOB = /发明|科学|物理|数学|天文|工程|建筑|水利|农学|医学|医生|化学|生物|地理|工匠|机械|学者|哲学|思想|教育|天文学|博物|经济|法学/;
  const COMMANDER_JOB = /帝|王|皇|领袖|政治|统帅|将领|军事|首相|总统|宰相|君主|可汗|法老|执政|外交|改革|战略|太祖|大帝/;
  const VANGUARD_JOB = /武|剑|侠|骑士|战士|猛将|征服|拳|探险|航海|革命|起义/;

  function pickHighTierAbility(card) {
    if (roster[card.key]) return roster[card.key];
    const [might, , , intellect, , command] = card.base;
    const job = String(card.job ?? '');
    const skills = Array.isArray(card.skills) ? card.skills : [];
    const isEngineer = skills.includes('巧作') || skills.includes('百工巧作') || ENGINEER_JOB.test(job);
    const isCommander = COMMANDER_JOB.test(job);
    const isVanguard = VANGUARD_JOB.test(job);

    if (isEngineer && intellect >= might && intellect >= command - 1) {
      return (might >= 9 || intellect >= 13) ? 'cannon' : 'frost';
    }
    if (isCommander || (command >= might && command >= intellect && command >= 9)) {
      return 'summon';
    }
    if (isVanguard || (might >= command && might >= intellect && might >= 10)) {
      return 'sweep';
    }
    if (skills.includes('巧作') || skills.includes('百工巧作')) return intellect >= 10 ? 'cannon' : 'frost';
    if (command >= intellect && command >= might) return 'summon';
    if (intellect > might) return intellect >= 11 ? 'cannon' : 'frost';
    return 'sweep';
  }

  function arenaCard(card) {
    const abilities = Array.isArray(card.abilities) ? [...new Set(card.abilities.filter(id => Object.hasOwn(ABILITIES,id)))] : [];
    if (card.tier === 2 && !abilities.length) abilities.push('brace');
    if (card.tier >= 3 && !abilities.length) abilities.push(pickHighTierAbility(card));
    return { ...card, archetype: card.archetype ?? ABILITIES[abilities[0]]?.archetype ?? 'regular', abilities };
  }

  root.ShanheAbilities = root.ShanheArenaAbilities = { ABILITIES, DEFENSES, arenaCard };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ShanheAbilities;
})(globalThis);
