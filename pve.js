(function (root) {
  'use strict';

  const quotas = [[4,1],[3,4],[2,10]];
  const tiers = ['', '', 'SR', 'SSR', 'UR'];
  const draftOrder = quotas.flatMap(([tier,count]) => Array(count).fill(tier));

  function create(cards, random = Math.random) {
    if (!Array.isArray(cards)) throw new Error('卡池接口需要返回人物卡数组。');
    const keys = new Set();
    const pools = new Map(quotas.map(([tier]) => [tier,[]]));
    for (const card of cards) {
      if (!root.Shanhe.validCardTemplate(card) || keys.has(card.key)) throw new Error('卡池含有无效人物或重复的人物编号。');
      keys.add(card.key);
      pools.get(card.tier)?.push({ ...card, base: [...card.base], caps: [...card.caps], skills: [...card.skills], temper: [...card.temper] });
    }
    for (const [tier,count] of quotas) if (pools.get(tier).length < count * 2) {
      throw new Error(tiers[tier] + ' 卡池至少需要 ' + count * 2 + ' 名不同人物。');
    }
    const match = { pools, random, offer: [], player: [], computer: [], teams: null, round: 0, result: null, latest: [] };
    deal(match);
    return match;
  }

  function deal(match) {
    const tier = draftOrder[match.player.length];
    if (tier === undefined) { match.offer = []; return; }
    const pool = match.pools.get(tier);
    match.offer = Array.from({ length: 2 },() => pool.splice(Math.floor(match.random() * pool.length),1)[0]);
  }

  function choose(match, key) {
    const selected = match.offer.find(card => card.key === key);
    if (!selected) return false;
    match.player.push(selected);
    match.computer.push(match.offer.find(card => card !== selected));
    deal(match);
    return true;
  }

  function begin(match) {
    if (match.teams || match.player.length !== draftOrder.length) return false;
    match.teams = [match.player,match.computer].map(roster => roster.map(card => {
      const hp = 42 + card.base[1] * 6;
      return { card, hp, maxHp: hp };
    }));
    return true;
  }

  function fightRound(match) {
    if (!match.teams || match.result) return false;
    const ready = match.teams.map(team => team.filter(unit => unit.hp > 0));
    const damage = new Map();
    match.round++;
    match.latest = [];
    for (const [index,team] of ready.entries()) {
      const front = ready[1 - index].slice(0,5);
      for (const unit of team) {
        const [strength,,agility,,,command] = unit.card.base;
        const target = front[Math.floor(match.random() * front.length)];
        const hit = Math.max(1,Math.round(strength + command * .35 + agility * .25 -
          target.card.base[1] * .45 + match.random() * 5));
        damage.set(target,(damage.get(target) ?? 0) + hit);
      }
    }
    for (const [unit,hit] of damage) {
      unit.hp = Math.max(0,unit.hp - hit);
      if (!unit.hp) match.latest.push(unit.card.name);
    }
    const surviving = match.teams.map(team => team.some(unit => unit.hp > 0));
    if (!surviving[0] || !surviving[1]) match.result = surviving[0] ? 'player' : surviving[1] ? 'computer' : 'draw';
    return true;
  }

  root.ShanhePve = { create, choose, begin, fightRound, tiers, size: draftOrder.length };
})(globalThis);
