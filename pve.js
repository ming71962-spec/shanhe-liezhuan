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
      pools.get(card.tier)?.push(root.ShanheArenaAbilities.arenaCard({ ...card, base: [...card.base], caps: [...card.caps], skills: [...card.skills], temper: [...card.temper] }));
    }
    for (const [tier,count] of quotas) if (pools.get(tier).length < count * 2) {
      throw new Error(tiers[tier] + ' 卡池至少需要 ' + count * 2 + ' 名不同人物。');
    }
    const templates = root.ShanheArenaMaps.ARENA_MAPS;
    const mapIds = Object.keys(templates);
    const mapId = mapIds[Math.floor(random() * mapIds.length)];
    const seed = Math.floor(random() * 2 ** 31);
    const match = { pools, random, mapId, map: templates[mapId], seed, offer: [], player: [], computer: [], battle: null };
    deal(match);
    return match;
  }

  function deal(match) {
    const tier = draftOrder[match.player.length];
    if (tier === undefined) { match.offer = []; return; }
    const pool = match.pools.get(tier);
    const showcase = [null,'cannon','frost','summon'][match.player.length];
    const matches = showcase ? pool.filter(card => card.abilities.includes(showcase)) : [];
    const choices = matches.length >= 2 ? matches : [...pool];
    match.offer = Array.from({ length: 2 },() => {
      const [card] = choices.splice(Math.floor(match.random() * choices.length),1);
      pool.splice(pool.indexOf(card),1);
      return card;
    });
  }

  function choose(match, key) {
    const selected = match.offer.find(card => card.key === key);
    if (!selected) return false;
    match.player.push(selected);
    match.computer.push(match.offer.find(card => card !== selected));
    deal(match);
    return true;
  }

  function begin(match, { replay = false } = {}) {
    if ((match.battle && !replay) || match.player.length !== draftOrder.length) return false;
    match.battle = new root.ShanheArena.ArenaBattle([match.player, match.computer], match.mapId, match.seed, { random: match.random });
    return true;
  }

  root.ShanhePve = { create, choose, begin, tiers, size: draftOrder.length };
})(globalThis);
