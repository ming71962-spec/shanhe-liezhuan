(function (root) {
  'use strict';

  const tiers = {'SR+':2, SSR:3, UR:4};
  const records = new Map();
  for (const record of root.ShanheHistoryData ?? []) {
    const key = 'hist:' + record.id;
    if (!/^hist:[0-9]+$/.test(key) || records.has(key) || !Object.hasOwn(tiers,record.tier)) {
      throw Error('史书人物编号或品阶无效');
    }
    records.set(key,record);
  }
  const sandboxScore = value => Number.isFinite(value) ? Math.min(12,Math.max(3,Math.round(value / 10))) : 6;
  function template(key, record) {
    const a = record.attributes;
    const base = [sandboxScore(a.might),sandboxScore(a.vitality),6,sandboxScore(a.intellect),6,sandboxScore(a.command)];
    const tier = tiers[record.tier];
    return {
      key, tier, name:record.name, sex:record.sex, base, caps:base.map(value=>Math.max(12,value+4)),
      ...(tier===2 ? {rank:'SR+'} : {}), history:record.biography ?? record.controversy,
      source:record.source, skills:[], temper:[], portrait:Number(record.id.slice(-5)) % 700
    };
  }
  root.ShanheCardProvider ??= {
    record: key => records.get(key),
    records: () => [...records.values()],
    listCards() {
      const originals = root.Shanhe.createDefaultCardCatalog();
      if (!records.size) return originals;
      const names = new Set([...records.values()].map(record=>record.name));
      return [...originals.filter(card=>card.tier<4 && (card.rank!=='SR+' || !names.has(card.name))),
        ...Array.from(records,([key,record])=>template(key,record))];
    },
  };
})(globalThis);
