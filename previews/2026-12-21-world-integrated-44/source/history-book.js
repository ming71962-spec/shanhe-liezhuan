(function (root) {
  'use strict';

  const journalKey = 'shanhe-liezhuan-v14-book-reveal';
  const legacyJournalKey = 'shanhe-liezhuan-v10-book-reveal';
  const axes = [
    ['might', '武力'], ['vitality', '体质'], ['intellect', '智力'], ['command', '统御'],
    ['happiness', '幸福'], ['luck', '气运'], ['appearance', '相貌'], ['fame', '名气'],
  ];
  const all = () => true;

  // Curated volumes:
  // - 通卷: 基础卷 (coins), 古玉秘卷 (jade, no N), 特别列传 (coins, SR+ focused)
  // - 断代: 远古卷 (kept independent!), 古代卷, 中世纪卷, 近代卷, 现代卷 (all coins, identical rarity rates)
  // - 地方志: 6 regional packs (all coins, strictly identical rarity rates)
  const volumes = [
    {
      id: 'base', label: '基础卷', category: '通卷', mode: 'normal',
      desc: '全时代全地域综合卡池 · 100 金币/抽 · N 64% / R 24% / SR 9% / SR+ 1% / SSR 1.8% / UR 0.2%',
      filter: all, eraPool: null, regionPool: null,
    },
    {
      id: 'jade', label: '古玉秘卷', category: '通卷', mode: 'jade',
      desc: '高阶名人专卷（剔除 N 卡）· 10 古玉/抽 · R 45% / SR 40.5% / SR+ 3% / SSR 10% / UR 1.5%',
      filter: all, eraPool: null, regionPool: null,
    },
    {
      id: 'special', label: '特别列传', category: '通卷', mode: 'normal',
      desc: '收录史评有议的特别列传人物（SR+ 聚焦）· 100 金币/抽 · 基础品阶概率一致',
      filter: r => r.tier === 'SR+', eraPool: null, regionPool: null,
    },
    ...[
      ['ancient-prime', '远古卷', -Infinity, -1000, '远古'],
      ['ancient', '古代卷', -1000, 500, '古代'],
      ['medieval', '中世纪卷', 500, 1500, '中世纪'],
      ['early-modern', '近代卷', 1500, 1900, '近代'],
      ['modern', '现代卷', 1900, Infinity, '现代'],
    ].map(([id, label, min, max, eraPool]) => ({
      id, label, category: '断代卷', mode: 'normal',
      desc: `${eraPool}时代专题卷 · 100 金币/抽 · 品阶概率与基础卷一致`,
      filter: r => r.birth >= min && r.birth < max, eraPool, regionPool: null,
    })),
    ...[
      ['east-asia', '东亚与太平洋卷', '东亚与太平洋', ['东亚', '东南亚', '大洋洲']],
      ['south-asia', '南亚卷', '南亚', ['南亚']],
      ['west-asia', '西亚卷', '西亚', ['西亚']],
      ['africa', '非洲卷', '非洲', ['北非', '东非', '西非']],
      ['europe', '欧洲卷', '欧洲', ['欧洲']],
      ['americas', '美洲卷', '美洲', ['美洲']],
    ].map(([id, label, regionPool, regions]) => ({
      id, label, category: '地方志卷', mode: 'normal',
      desc: `${regionPool}地方志 · 100 金币/抽 · 各地域卷稀有度概率完全一致`,
      filter: r => regions.includes(r.region), eraPool: null, regionPool,
    })),
  ];

  const PITY_META = {
    srPlus: { label: '保底 SR+ 包', desc: '普通 25 抽赠礼 · SR系 : SSR = 10:1', track: 'normal' },
    ssr: { label: '随机 SSR 包', desc: '普通 50 抽大保底 · 必得随机 SSR', track: 'normal' },
    ssrPlus: { label: '保底 SSR+ 包', desc: '古玉 25 抽赠礼 · SSR : UR = 10:1', track: 'jade' },
    ur: { label: '随机 UR 包', desc: '古玉 50 抽大保底 · 必得随机 UR', track: 'jade' },
  };

  function snapshotEconomy(world) {
    const econ = root.Shanhe.ensureEconomy(world);
    return {
      tickets: world.tickets,
      nextCard: world.nextCard,
      drawCount: world.drawCount,
      randomCounter: world.randomCounter,
      handLength: world.cards.length,
      economy: structuredClone(econ),
    };
  }

  function restoreSnapshot(world, snap) {
    world.tickets = snap.tickets;
    world.nextCard = snap.nextCard;
    world.drawCount = snap.drawCount;
    world.randomCounter = snap.randomCounter;
    world.cards.length = snap.handLength;
    world.economy = snap.economy;
  }

  function settle(world, count, optsOrPrefer, storage, save, volumeIndex = 0) {
    const S = root.Shanhe;
    const provider = root.ShanheCardProvider;
    const isLegacyPrefer = typeof optsOrPrefer === 'function';
    const opts = isLegacyPrefer ? { prefer: optsOrPrefer, mode: 'normal' } : (optsOrPrefer ?? {});
    const vol = volumes[volumeIndex] ?? volumes[0];
    const pityPack = opts.pityPack ?? null;
    const mode = opts.mode ?? vol.mode ?? 'normal';

    if (!pityPack && ![1, 5, 10].includes(count)) return [];
    S.ensureEconomy(world);

    const snap = snapshotEconomy(world);
    try {
      const prefer = typeof opts.prefer === 'function' ? opts.prefer : (card => {
        const rec = provider?.record(card.key);
        return rec ? vol.filter(rec) : false;
      });
      const pull = S.pullGacha(world, {
        mode,
        count: pityPack ? 1 : count,
        prefer,
        volumeMeta: opts.volumeMeta ?? { eraPool: vol.eraPool, regionPool: vol.regionPool, id: vol.id },
        pityPack,
      });
      const expected = pityPack ? 1 : count;
      if (!pull.draws.length) {
        restoreSnapshot(world, snap);
        return [];
      }
      if (pull.draws.length !== expected) throw Error('主游戏未能完成本次抽卡。');

      const items = pull.draws.map(item => ({
        id: item.card.id,
        duplicate: Boolean(item.duplicate),
        duplicateReason: item.duplicateReason || '',
        jadeRefund: item.jadeRefund || 0,
        reincarnation: item.reincarnation || 0,
        // Store compact preview card for duplicate items that are not in world.cards
        preview: item.duplicate ? item.card : null,
      }));
      storage.setItem(journalKey, JSON.stringify({
        seed: world.seed,
        drawCount: world.drawCount,
        volume: volumeIndex,
        pityPack,
        pityEarned: pull.pityEarned,
        jadeRefundTotal: pull.jadeRefundTotal,
        items,
      }));
      if (!save()) throw Error('存档暂不可写，请稍后再翻阅。');
      // Attach metadata on the returned array for rich UI while staying compatible with array callers
      const cards = pull.draws.map(d => d.card);
      cards.draws = pull.draws;
      cards.pityEarned = pull.pityEarned;
      cards.jadeRefundTotal = pull.jadeRefundTotal;
      return cards;
    } catch (error) {
      restoreSnapshot(world, snap);
      throw error;
    }
  }

  function recovered(world, storage) {
    try {
      const raw = storage.getItem(journalKey) ?? storage.getItem(legacyJournalKey);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (data?.seed !== world.seed || data.drawCount !== world.drawCount) return null;
      const volume = Number.isInteger(data.volume) && volumes[data.volume] ? data.volume : 0;

      if (Array.isArray(data.items) && data.items.length) {
        const draws = [];
        for (const item of data.items) {
          const card = item.duplicate ? item.preview : world.cards.find(c => c.id === item.id);
          if (!card) return null;
          draws.push({
            card,
            duplicate: Boolean(item.duplicate),
            duplicateReason: item.duplicateReason || '',
            jadeRefund: item.jadeRefund || 0,
            reincarnation: item.reincarnation || (card.reincarnation ?? 0),
          });
        }
        return {
          cards: draws.map(d => d.card),
          draws,
          volume,
          pityPack: data.pityPack ?? null,
          pityEarned: Array.isArray(data.pityEarned) ? data.pityEarned : [],
          jadeRefundTotal: data.jadeRefundTotal ?? 0,
        };
      }
      // Legacy v10 format
      if (Array.isArray(data.ids) && [1, 5, 10].includes(data.ids.length) && new Set(data.ids).size === data.ids.length) {
        const cards = data.ids.map(id => world.cards.find(c => c.id === id));
        if (!cards.every(Boolean)) return null;
        return {
          cards,
          draws: cards.map(card => ({ card, duplicate: false, duplicateReason: '', jadeRefund: 0, reincarnation: card.reincarnation ?? 0 })),
          volume,
          pityPack: null,
          pityEarned: [],
          jadeRefundTotal: 0,
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  const node = (tag, text, cls) => {
    const item = document.createElement(tag);
    if (text != null) item.textContent = text;
    if (cls) item.className = cls;
    return item;
  };
  const val = text => text ?? '—';
  const year = n => Number.isInteger(n) ? (n <= 0 ? '公元前 ' + (1 - n) : '公元 ' + n) : '—';

  function radar(attributes) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const mark = (tag, properties, text) => {
      const element = document.createElementNS(svg.namespaceURI, tag);
      for (const [key, v] of Object.entries(properties)) element.setAttribute(key, v);
      if (text != null) element.textContent = text;
      svg.append(element);
    };
    svg.setAttribute('viewBox', '0 0 280 222');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '八维雷达图');
    const scale = Math.max(120, ...Object.values(attributes).filter(Number.isFinite));
    const polar = (i, r) => [140 + Math.cos(i * Math.PI / 4 - Math.PI / 2) * r, 104 + Math.sin(i * Math.PI / 4 - Math.PI / 2) * r];
    for (const radius of [14, 28, 42, 56]) mark('polygon', { class: 'history-grid', points: axes.map((_, i) => polar(i, radius).join(',')).join(' ') });
    for (let i = 0; i < axes.length; i++) {
      const [x, y] = polar(i, 56);
      mark('line', { class: 'history-grid', x1: 140, y1: 104, x2: x, y2: y });
    }
    const points = axes.map(([key], i) => Number.isFinite(attributes[key]) ? polar(i, 56 * Math.max(0, attributes[key]) / scale) : null);
    if (points.every(Boolean)) mark('polygon', { class: 'history-value', points: points.map(point => point.join(',')).join(' ') });
    else points.forEach((point, i) => {
      const next = points[(i + 1) % points.length];
      if (point && next) mark('line', { class: 'history-gap', x1: point[0], y1: point[1], x2: next[0], y2: next[1] });
    });
    axes.forEach(([key, label], i) => {
      const [x, y] = polar(i, 80);
      mark('text', { x, y }, label);
      mark('text', { x, y: y + 15, 'data-score': key }, Number.isFinite(attributes[key]) ? attributes[key] : '—');
    });
    return svg;
  }

  function rankClass(card, S) {
    const r = S.cardRank(card);
    return r === 'SR+' ? 'SR' : r;
  }

  function mount(dialog, host) {
    const provider = root.ShanheCardProvider;
    const S = root.Shanhe;
    const button = key => dialog.querySelector('button[data-book="' + key + '"]');
    const panel = key => dialog.querySelector('section[data-book="' + key + '"]');
    const q = selector => dialog.querySelector(selector);

    let stage = 'cover', count = 10, draws = [], selected = 0, volume = 0;
    let lastPityPack = null, lastPityEarned = [], lastJadeRefund = 0;
    let inspectUnit = null, inspectMode = false, timer, focusFrom;
    let achCategory = 'all', achFilter = 'all';

    const room = q('.history-room');
    const topbar = q('.book-topbar');
    const enterWorldBtn = button('close');
    const achBtn = node('button', null, 'book-ach-toggle');
    achBtn.type = 'button';
    achBtn.dataset.book = 'achievements';
    const achBadge = node('span', '0', 'book-ach-badge');
    achBadge.hidden = true;
    achBtn.append('山河功业', achBadge);
    if (topbar && enterWorldBtn) topbar.insertBefore(achBtn, enterWorldBtn);

    const achSection = node('section', null, 'book-ach-stage');
    achSection.dataset.book = 'achievements';
    achSection.hidden = true;
    if (room) room.append(achSection);

    const shelf = q('.history-volumes');
    const tabs = q('.book-tabs');
    const content = q('.history-details');
    const pityBar = q('.book-pity-bar');
    const summaryGrid = q('.book-summary-grid');

    const toPhase = phase => {
      stage = phase;
      for (const name of ['cover', 'turn', 'result', 'achievements']) {
        const el = panel(name);
        if (el) el.hidden = name !== phase;
      }
      achBtn.setAttribute('aria-pressed', String(phase === 'achievements'));
    };
    const buildButton = (label, click, cls) => {
      const result = node('button', label, cls);
      result.type = 'button';
      result.addEventListener('click', click);
      return result;
    };
    const bookStorage=host.storage ?? localStorage;
    const clearJournal = () => {
      try {
        bookStorage.removeItem(journalKey);
        bookStorage.removeItem(legacyJournalKey);
      } catch {}
    };

    function updateWallet() {
      const world = host.world();
      const econ = S.ensureEconomy(world);
      const coinsEl = q('[data-book-wallet="coins"]');
      const jadeEl = q('[data-book-wallet="jade"]');
      const handEl = q('[data-book-wallet="hand"]');
      if (coinsEl) coinsEl.textContent = econ.coins.toLocaleString('zh-CN');
      if (jadeEl) jadeEl.textContent = econ.jade.toLocaleString('zh-CN');
      if (handEl) handEl.textContent = String(world.cards.length);
      updateAchBadge();
    }

    function updateAchBadge() {
      const report = S.getAchievements?.();
      if (!report) return;
      achBadge.hidden = report.claimableCount < 1;
      achBadge.textContent = String(report.claimableCount);
      achBtn.classList.toggle('has-claimable', report.claimableCount > 0);
    }

    function renderAchievements() {
      const world = host.world();
      S.syncAchievements?.(world);
      const report = S.getAchievements?.();
      if (!report) return;
      updateWallet();

      const catLabels = Object.fromEntries((S.ACHIEVEMENT_CATEGORIES ?? []).map(c => [c.id, c.label]));
      achSection.replaceChildren();

      const head = node('div', null, 'ach-head');
      const summary = node('div', null, 'ach-summary');
      const title = node('h2', '山河功业录');
      const meta = node('p',
        `已解锁 ${report.unlockedCount} / ${report.items.length} 项 · 已领古玉 ${report.claimedReward} / ${report.totalReward} · 跨档持久统计（每项终身限领 1 次，领取后计入当前世界）`,
        'ach-meta'
      );
      summary.append(title, meta);

      const actions = node('div', null, 'ach-head-actions');
      const claimAllBtn = buildButton(
        report.claimableCount > 0 ? `一键领取 (${report.claimableCount} 项 · +${report.claimableReward} 古玉)` : '暂无可领功业',
        () => {
          const res = host.claimAchievement?.(() => S.claimAllAchievements(host.world()));
          if (res?.count > 0) {
            host.renderTotals?.();
            host.toast?.(`已领取 ${res.count} 项功业，获得 +${res.totalJade} 古玉！`);
            renderAchievements();
          }
        },
        report.claimableCount > 0 ? 'ach-claim-all ready' : 'ach-claim-all'
      );
      claimAllBtn.disabled = report.claimableCount < 1;
      const backBtn = buildButton('返回史书', () => {
        toPhase('cover');
        updateCover();
      }, 'ach-back-btn');
      actions.append(claimAllBtn, backBtn);
      head.append(summary, actions);

      const catBar = node('div', null, 'ach-cat-bar');
      for (const cat of S.ACHIEVEMENT_CATEGORIES ?? []) {
        const subset = cat.id === 'all' ? report.items : report.items.filter(it => it.cat === cat.id);
        const done = subset.filter(it => it.unlocked).length;
        const claimable = subset.filter(it => it.claimable).length;
        const label = claimable > 0 ? `${cat.label} ${done}/${subset.length} · 待领${claimable}` : `${cat.label} ${done}/${subset.length}`;
        const btn = buildButton(label, () => {
          achCategory = cat.id;
          renderAchievements();
        }, claimable > 0 ? 'ach-cat-btn has-claim' : 'ach-cat-btn');
        btn.setAttribute('aria-pressed', String(achCategory === cat.id));
        catBar.append(btn);
      }

      const filterBar = node('div', null, 'ach-filter-bar');
      const filters = [
        ['all', '全部'],
        ['claimable', `可领取 (${report.claimableCount})`],
        ['pending', `进行中 (${report.items.length - report.unlockedCount})`],
        ['claimed', `已领取 (${report.claimedCount})`],
      ];
      for (const [key, label] of filters) {
        const btn = buildButton(label, () => {
          achFilter = key;
          renderAchievements();
        }, 'ach-filter-btn');
        btn.setAttribute('aria-pressed', String(achFilter === key));
        filterBar.append(btn);
      }

      let visible = report.items.filter(it => achCategory === 'all' || it.cat === achCategory);
      if (achFilter === 'claimable') visible = visible.filter(it => it.claimable);
      else if (achFilter === 'pending') visible = visible.filter(it => !it.unlocked);
      else if (achFilter === 'claimed') visible = visible.filter(it => it.claimed);

      const rankOrder = it => (it.claimable ? 0 : !it.unlocked ? 1 : 2);
      visible.sort((a, b) => {
        const ro = rankOrder(a) - rankOrder(b);
        if (ro !== 0) return ro;
        if (!a.unlocked && !b.unlocked) {
          const pa = a.progress / Math.max(1, a.goal);
          const pb = b.progress / Math.max(1, b.goal);
          if (pb !== pa) return pb - pa;
        }
        return 0;
      });

      const grid = node('div', null, 'ach-grid');
      if (!visible.length) {
        grid.append(node('p', '当前筛选下暂无功业条目。', 'ach-empty'));
      } else {
        for (const it of visible) {
          const card = node('article', null, 'ach-card ' + (it.claimable ? 'is-claimable' : it.claimed ? 'is-claimed' : 'is-pending'));
          const top = node('div', null, 'ach-card-top');
          const titleWrap = node('div', null, 'ach-card-title');
          titleWrap.append(
            node('strong', it.name),
            node('span', catLabels[it.cat] ?? it.cat, 'ach-cat-tag')
          );
          top.append(titleWrap, node('span', `+${it.reward} 古玉`, 'ach-reward-pill'));

          const desc = node('p', it.desc, 'ach-card-desc');

          const bottom = node('div', null, 'ach-card-bottom');
          const progWrap = node('div', null, 'ach-prog-wrap');
          const pct = Math.min(100, Math.round((it.progress / Math.max(1, it.goal)) * 100));
          const bar = node('div', null, 'ach-prog-bar');
          const fill = node('span', null, 'ach-prog-fill');
          fill.style.width = `${pct}%`;
          bar.append(fill);
          progWrap.append(bar, node('small', `${it.progress} / ${it.goal}`));

          let statusEl;
          if (it.claimable) {
            statusEl = buildButton(`领取 +${it.reward} 玉`, () => {
              const res = host.claimAchievement?.(() => S.claimAchievement(host.world(), it.id));
              if (res?.ok) {
                host.renderTotals?.();
                host.toast?.(`领取功业「${it.name}」· 获得 +${res.jade} 古玉`);
                renderAchievements();
              }
            }, 'ach-claim-btn');
          } else if (it.claimed) {
            statusEl = node('span', '已领取', 'ach-status-done');
          } else {
            statusEl = node('span', '未达成', 'ach-status-lock');
          }
          bottom.append(progWrap, statusEl);
          card.append(top, desc, bottom);
          grid.append(card);
        }
      }

      achSection.append(head, catBar, filterBar, grid);
    }

    function renderPityBar() {
      const world = host.world();
      const econ = S.ensureEconomy(world);
      const nMod = econ.normalDraws % S.ECONOMY.MAJOR_PITY;
      const jMod = econ.jadeDraws % S.ECONOMY.MAJOR_PITY;
      const nNextMid = nMod < S.ECONOMY.MID_PITY ? S.ECONOMY.MID_PITY - nMod : S.ECONOMY.MAJOR_PITY - nMod + S.ECONOMY.MID_PITY;
      const nNextMajor = S.ECONOMY.MAJOR_PITY - nMod;
      const jNextMid = jMod < S.ECONOMY.MID_PITY ? S.ECONOMY.MID_PITY - jMod : S.ECONOMY.MAJOR_PITY - jMod + S.ECONOMY.MID_PITY;
      const jNextMajor = S.ECONOMY.MAJOR_PITY - jMod;

      const available=Object.values(econ.pityPacks).reduce((total,n)=>total+n,0);
      const ledgerNote=q('.book-ledger-count');
      ledgerNote.textContent=available>0?'有 '+available+' 份礼卷可开':'';
      ledgerNote.toggleAttribute('hidden',available===0);
      pityBar.replaceChildren();
      const tracks = [
        {
          cls: 'pity-track-normal',
          title: '金币卷保底（50 抽循环）',
          sub: `当前 ${nMod}/50 · 距 SR+包 ${nNextMid} 抽 · 距随机 SSR 包 ${nNextMajor} 抽`,
          pct: (nMod / S.ECONOMY.MAJOR_PITY) * 100,
          packs: ['srPlus', 'ssr'],
        },
        {
          cls: 'pity-track-jade',
          title: '古玉卷保底（50 抽循环）',
          sub: `当前 ${jMod}/50 · 距 SSR+包 ${jNextMid} 抽 · 距随机 UR 包 ${jNextMajor} 抽`,
          pct: (jMod / S.ECONOMY.MAJOR_PITY) * 100,
          packs: ['ssrPlus', 'ur'],
        },
      ];
      for (const t of tracks) {
        const box = node('div', null, 'pity-track ' + t.cls);
        const head = node('div', null, 'pity-track-head');
        head.append(node('strong', t.title), node('span', t.sub));
        const meter = node('div', null, 'pity-meter');
        const fill = node('span', null, 'pity-fill');
        fill.style.width = `${Math.min(100, t.pct)}%`;
        const midMark = node('i', null, 'pity-mid-mark');
        meter.append(fill, midMark);
        const packRow = node('div', null, 'pity-pack-actions');
        for (const pk of t.packs) {
          const owned = econ.pityPacks[pk] ?? 0;
          const meta = PITY_META[pk];
          const btn = buildButton(
            owned > 0 ? `开启 ${meta.label} (${owned})` : `${meta.label} · 0`,
            () => startPity(pk),
            owned > 0 ? 'pity-pack-btn ready' : 'pity-pack-btn'
          );
          btn.title = meta.desc;
          btn.disabled = owned < 1;
          packRow.append(btn);
        }
        box.append(head, meter, packRow);
        pityBar.append(box);
      }
    }

    function updateCover(welcomeMessage = '') {
      const world = host.world();
      const econ = S.ensureEconomy(world);
      const vol = volumes[volume] ?? volumes[0];
      const allRecords = provider.records();
      const scoped = allRecords.filter(vol.filter);
      const collectedSet = new Set(econ.collected);
      const ownedCount = scoped.filter(r => collectedSet.has('hist:' + r.id)).length;
      const ssrCount = scoped.filter(r => r.tier === 'SSR').length;
      const urCount = scoped.filter(r => r.tier === 'UR').length;
      const plusCount = scoped.filter(r => r.tier === 'SR+').length;

      updateWallet();
      renderPityBar();

      q('.book-volume-title').textContent = vol.label;
      const badge = q('.book-volume-badge');
      badge.textContent = vol.mode === 'jade' ? '古玉高阶卷 · 无 N 卡' : `${vol.category} · 金币卷`;
      badge.className = 'book-volume-badge ' + (vol.mode === 'jade' ? 'is-jade' : 'is-coin');

      const intro=vol.id==='base'?'跨时代、跨地域招募名士':vol.id==='jade'?'无 N 卡的古玉卷':vol.id==='special'?'优先收录史评有议的名士':(vol.eraPool??vol.regionPool??vol.label)+'名士';
      q('.book-volume-note').textContent=intro+' · 本世已收 '+ownedCount+' / '+scoped.length+' 位';
      q('.history-rules').textContent =
        `${vol.desc}。本卷收录史料名士 ${scoped.length} 位（UR ${urCount} / SSR ${ssrCount} / SR+ ${plusCount}，本世已收集 ${ownedCount}/${scoped.length}）；普通品阶生成对应时代与地域的普通人。重复获得手牌中或在世名士将返还 50 古玉（5 抽）；已逝世名士再次抽中将开启新一世轮回。`;

      for (const entry of shelf.querySelectorAll('button')) {
        entry.setAttribute('aria-pressed', String(Number(entry.dataset.volume) === volume));
      }
      for (const cBtn of dialog.querySelectorAll('[data-book-count]')) {
        cBtn.setAttribute('aria-pressed', String(Number(cBtn.dataset.bookCount) === count));
      }

      const isJade = vol.mode === 'jade';
      const unitCost = isJade ? S.ECONOMY.JADE_COST : S.ECONOMY.COIN_COST;
      const totalCost = unitCost * count;
      const balance = isJade ? econ.jade : econ.coins;
      const unitName = isJade ? '古玉' : '金币';

      const openBtn = button('open');
      const emblem = openBtn.querySelector('.book-cover-emblem');
      const cta = openBtn.querySelector('.book-cover-cta');
      if (emblem) emblem.textContent = vol.label;
      if (cta) cta.textContent = `翻阅 ${count} 张 · 耗 ${totalCost} ${unitName}`;
      else openBtn.textContent = `翻阅 ${count} 张 · 耗 ${totalCost} ${unitName}`;
      openBtn.disabled = balance < totalCost;

      if (welcomeMessage) {
        q('.history-message').textContent = welcomeMessage;
      } else if (balance < totalCost) {
        q('.history-message').textContent = isJade
          ? `古玉不足（需 ${totalCost}，余 ${balance}）。可通过建国、时代升级、黄金果争夺或名士重逢获取古玉。`
          : `金币不足（需 ${totalCost}，余 ${balance}）。可进入山河大世界发展人口、世代与部落获取金币。`;
      } else {
        q('.history-message').textContent = `当前余 ${balance.toLocaleString('zh-CN')} ${unitName}（可抽 ${Math.floor(balance / unitCost)} 次）`;
      }
    }

    // Build categorized volume shelf
    for (const category of ['通卷', '断代卷', '地方志卷']) {
      const group = node('div', null, 'volume-group');
      group.append(node('strong', category));
      const row = node('div', null, 'volume-list');
      for (const [index, vol] of volumes.entries()) {
        if (vol.category !== category) continue;
        const entry = buildButton(vol.label, () => { volume = index; updateCover(); }, vol.mode === 'jade' ? 'is-jade-vol' : '');
        entry.dataset.volume = index;
        row.append(entry);
      }
      group.append(row);
      shelf.append(group);
    }

    for (const cBtn of dialog.querySelectorAll('[data-book-count]')) {
      cBtn.addEventListener('click', () => {
        count = Number(cBtn.dataset.bookCount);
        updateCover();
      });
    }

    function displayTab(index) {
      const item = draws[selected];
      if (!item) return;
      const card = item.card;
      const record = provider.record(card.key);
      tabs.querySelectorAll('button').forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === index)));

      const attrs = record?.attributes ?? card.attrs8 ?? {
        might: card.base[0] * 10,
        vitality: card.base[1] * 10,
        intellect: card.base[3] * 10,
        command: card.base[5] * 10,
      };
      const abilities = (card.abilities ?? []).map(id => root.ShanheAbilities?.ABILITIES?.[id]?.name).filter(Boolean);
      const talents = [
        ...(record?.talents ?? []).map(t => (t.tier ? t.tier + ' ' : '') + t.name),
        ...(card.skills ?? []),
        ...abilities,
      ];
      const uniqueTalents = [...new Set(talents)];
      content.replaceChildren();

      if (index === 0) {
        const lifeSpanLine = [
          year(record?.birth ?? card.birth),
          year(record?.death ?? card.death),
          val(record?.place ?? card.place ?? card.region),
        ].join(' · ');
        content.append(node('p', lifeSpanLine, 'dossier-meta-line'));
        if (item.duplicate) {
          content.append(node('p', `名士重逢（${item.duplicateReason}）：未生成同名分身，已自动返还 ${item.jadeRefund} 古玉（相当于 5 抽）。`, 'dossier-highlight-dup'));
        } else if ((item.reincarnation ?? card.reincarnation ?? 0) >= 2) {
          const gen = item.reincarnation ?? card.reincarnation;
          content.append(node('p', `前世已逝，此乃该人物在山河中的第 ${gen} 轮回。`, 'dossier-highlight-reinc'));
        }
        content.append(radar(attrs));
        const sbGrid = node('div', null, 'dossier-sandbox-stats');
        S.stats.forEach((label, i) => {
          const cell = node('span');
          cell.append(node('small', label), node('b', `${card.base[i]} / ${card.caps[i]}`));
          sbGrid.append(cell);
        });
        content.append(sbGrid);
        content.append(node('p', '天赋特技 · ' + (uniqueTalents.length ? uniqueTalents.join(' · ') : '暂无特殊天赋'), 'dossier-line'));
        if (card.temper?.length) content.append(node('p', '性情 · ' + card.temper.join('、'), 'dossier-line'));
        if (card.wish) content.append(node('p', '心愿 · ' + card.wish, 'dossier-line'));
      }
      if (index === 1) {
        const bio = record?.biography ?? card.history ?? (card.historical ? '史载名士，生平待补，待你于山河续写新篇。' : '山河众生，经历随时代而起。');
        content.append(node('p', bio, 'dossier-bio'));
        if (record?.controversy) {
          content.append(node('h4', '史家评议'), node('p', record.controversy, 'dossier-bio'));
        }
        const lifeYears = record?.lifeMonths != null
          ? Math.floor(record.lifeMonths / 12)
          : (Number.isInteger(card.birth) && Number.isInteger(card.death) ? Math.max(1, card.death - card.birth) : null);
        if (lifeYears != null) content.append(node('p', `参考寿数 · 约 ${lifeYears} 岁`, 'dossier-line'));
        if (inspectUnit && typeof host.personChronicle === 'function') {
          const entries = host.personChronicle(inspectUnit).slice(0, 12);
          content.append(node('h4', '本世山河纪事'));
          if (entries.length) {
            const ol = node('ol', null, 'dossier-chronicle');
            for (const ev of entries) {
              const li = node('li');
              li.textContent = `${host.chronicleDate ? host.chronicleDate(ev.tick) : ''} · ${ev.type}：${ev.message}`;
              ol.append(li);
            }
            content.append(ol);
          } else {
            content.append(node('p', '此人初临山河，尚未留下重大纪事。', 'dossier-line'));
          }
        }
      }
      if (index === 2) {
        const verified = record?.source ?? card.source;
        const lead = record?.sourceLead;
        content.append(node('p', record || card.historical ? '史料出处与考据信息' : '时代众生档案 · 由山河史书按卷册时代与地域生成', 'dossier-meta-line'));
        for (const [url, label] of [[verified, '查阅已核验史料出处'], [lead, '查阅传记参考线索']]) {
          if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) continue;
          const a = node('a', label);
          a.href = url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          const p = node('p', null, 'dossier-line');
          p.append(a);
          content.append(p);
        }
        if ((record || card.historical) && !verified && !lead) {
          content.append(node('p', '本条目暂未附带外部文献链接。', 'dossier-line'));
        }
        if (record?.appearanceEstimated) {
          content.append(node('p', '注：该人物相貌数值为史料缺载时的推演估值。', 'dossier-line'));
        }
        if (record?.controversy) {
          content.append(node('p', '史评注记 · ' + record.controversy, 'dossier-line'));
        }
      }
    }

    for (const [i, label] of ['命格档案', '生平纪传', '出处考据'].entries()) {
      tabs.append(buildButton(label, () => displayTab(i)));
    }

    function renderSummaryGrid() {
      const showGrid = !inspectMode && draws.length > 1;
      summaryGrid.hidden = !showGrid;
      if (!showGrid) return;
      summaryGrid.replaceChildren();
      draws.forEach((item, idx) => {
        const card = item.card;
        const rank = S.cardRank(card);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `summary-card rank-${rankClass(card, S)}${idx === selected ? ' is-selected' : ''}${item.duplicate ? ' is-dup' : ''}`;
        btn.setAttribute('aria-pressed', String(idx === selected));

        const face = document.createElement('canvas');
        face.width = 24;
        face.height = 24;
        host.drawFace?.(face, card);

        const info = node('span', null, 'summary-card-info');
        info.append(node('strong', card.name));
        let tagText = rank;
        if (item.duplicate) tagText += ' · +50玉';
        else if ((item.reincarnation ?? card.reincarnation ?? 0) >= 2) tagText += ` · 第${item.reincarnation ?? card.reincarnation}轮回`;
        info.append(node('small', tagText));

        btn.append(face, info);
        btn.addEventListener('click', () => {
          selected = idx;
          showCard();
        });
        summaryGrid.append(btn);
      });
    }

    function showCard() {
      clearTimeout(timer);
      toPhase('result');
      updateWallet();
      renderSummaryGrid();

      const item = draws[selected];
      if (!item) return;
      const card = item.card;
      const record = provider.record(card.key);
      const rank = S.cardRank(card);
      const paper = q('.history-paper');
      paper.className = 'history-paper rank-' + rankClass(card, S);

      const portrait = q('.book-portrait');
      if (portrait) host.drawFace?.(portrait, card);

      const volLabel = inspectMode ? '山河原档' : (lastPityPack ? PITY_META[lastPityPack].label : (volumes[volume]?.label ?? '基础卷'));
      q('.history-volume').textContent = inspectMode
        ? `${volLabel} · ${inspectUnit?.alive ? '在世' : '已逝'}`
        : `${volLabel} · ${selected + 1} / ${draws.length}`;

      const hasControversy = Boolean(record?.controversy);
      q('.history-name').textContent = `${rank} · ${card.name}${hasControversy ? ' · 史评有议' : ''}`;
      q('.history-identity').textContent = [
        card.historical ? '历史名士' : '时代众生',
        record?.era ?? card.era,
        record?.region ?? card.region,
        record?.occupation ?? card.job,
        record?.place ?? card.place,
      ].filter(Boolean).join(' · ');

      const badgeBox = q('.book-status-badges');
      badgeBox.replaceChildren();
      if (item.duplicate) {
        badgeBox.append(node('span', `名士重逢 +${item.jadeRefund} 古玉`, 'status-pill is-dup'));
      }
      const life = item.reincarnation ?? card.reincarnation ?? 0;
      if (!item.duplicate && life >= 2) {
        badgeBox.append(node('span', `第 ${life} 轮回`, 'status-pill is-reinc'));
      }

      button('previous').hidden = inspectMode || draws.length <= 1;
      button('next').hidden = inspectMode || draws.length <= 1;
      button('previous').disabled = selected === 0;
      button('next').disabled = selected === draws.length - 1;
      button('continue').hidden = inspectMode;
      button('deploy').hidden = inspectMode || item.duplicate || !host.world().cards.some(c => c.id === card.id);
      button('enter').hidden = inspectMode;

      const econ = S.ensureEconomy(host.world());
      const notices = [];
      if (inspectMode) {
        notices.push('当前正在查阅大世界人物的史书原档。');
      } else {
        const added = draws.filter(d => !d.duplicate).length;
        if (added) notices.push(`新增 ${added} 张手牌`);
        if (lastJadeRefund > 0) notices.push(`名士重逢返还 ${lastJadeRefund} 古玉`);
        if (lastPityEarned.length) {
          notices.push('解锁保底礼卷：' + lastPityEarned.map(k => PITY_META[k].label).join('、'));
        }
        notices.push(`余 ${econ.coins} 金币 / ${econ.jade} 古玉`);
      }
      q('.history-delivery').textContent = notices.join(' · ');

      displayTab(0);
      q('.history-name').focus({ preventScroll: true });
    }

    function runDraw(pityPack = null) {
      if (stage !== 'cover') return;
      if (!pityPack && button('open').disabled) return;
      toPhase('turn');
      inspectMode = false;
      inspectUnit = null;
      lastPityPack = pityPack;
      lastPityEarned = [];
      lastJadeRefund = 0;

      try {
        const vol = volumes[volume] ?? volumes[0];
        const res = settle(host.world(), pityPack ? 1 : count, {
          mode: vol.mode,
          pityPack,
          volumeMeta: { eraPool: vol.eraPool, regionPool: vol.regionPool, id: vol.id },
          prefer: card => {
            const rec = provider.record(card.key);
            return rec ? vol.filter(rec) : false;
          },
        }, bookStorage, host.save, volume);
        if (!res.length) {
          toPhase('cover');
          updateCover();
          return;
        }
        draws = res.draws ?? res.map(card => ({ card, duplicate: false, duplicateReason: '', jadeRefund: 0, reincarnation: card.reincarnation ?? 0 }));
        lastPityEarned = res.pityEarned ?? [];
        lastJadeRefund = res.jadeRefundTotal ?? 0;
      } catch (error) {
        toPhase('cover');
        q('.history-message').textContent = error.message;
        return;
      }

      selected = 0;
      updateAchBadge();
      host.renderHand();
      host.renderTotals?.();
      host.flushAchievements?.();
      if (host.soundEnabled() && dialog.dataset.sound) {
        const audio = new Audio(dialog.dataset.sound);
        void audio.play().catch(() => {});
      }
      button('skip').focus();
      timer = setTimeout(showCard, matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 520);
    }

    function startPity(pk) {
      runDraw(pk);
    }

    function open(amount = 10, opts = {}) {
      if (dialog.open) return;
      focusFrom = document.activeElement;
      inspectMode = false;
      inspectUnit = null;
      if ([1, 5, 10].includes(amount)) count = amount;
      if (Number.isInteger(opts.volume) && volumes[opts.volume]) volume = opts.volume;
      S.syncAchievements?.(host.world());
      if (opts.tab === 'achievements') {
        toPhase('achievements');
        renderAchievements();
      } else {
        toPhase('cover');
        updateCover(opts.welcome ? '开局已赠 5,000 金币（50 抽）。翻阅史书可选自己的开国班底。' : '');
      }
      host.onOpen?.();
      dialog.showModal();
    }

    function inspectCard(card, unit = null) {
      if (!card) return;
      focusFrom = document.activeElement;
      inspectMode = true;
      inspectUnit = unit;
      lastPityPack = null;
      lastPityEarned = [];
      lastJadeRefund = 0;
      draws = [{ card, duplicate: false, duplicateReason: '', jadeRefund: 0, reincarnation: card.reincarnation ?? 0 }];
      selected = 0;
      if (!dialog.open) {
        host.onOpen?.();
        dialog.showModal();
      }
      showCard();
    }

    function close() {
      clearTimeout(timer);
      clearJournal();
      inspectMode = false;
      inspectUnit = null;
      if (dialog.open) dialog.close();
      host.onClose?.();
      if (focusFrom?.isConnected) focusFrom.focus();
    }

    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    achBtn.addEventListener('click', () => {
      if (stage === 'achievements') {
        toPhase('cover');
        updateCover();
      } else {
        toPhase('achievements');
        renderAchievements();
      }
    });
    button('open').addEventListener('click', () => runDraw(null));
    button('skip').addEventListener('click', showCard);
    button('close').addEventListener('click', close);
    button('previous').addEventListener('click', () => { if (selected > 0) { selected--; showCard(); } });
    button('next').addEventListener('click', () => { if (selected < draws.length - 1) { selected++; showCard(); } });
    button('continue').addEventListener('click', () => {
      clearJournal();
      inspectMode = false;
      inspectUnit = null;
      toPhase('cover');
      updateCover();
      button('open').focus();
    });
    button('deploy').addEventListener('click', () => {
      const card = draws[selected]?.card;
      close();
      if (card) host.deploy(card);
    });
    button('enter').addEventListener('click', () => {
      close();
      host.enterWorld?.();
    });

    return {
      open,
      inspectCard,
      clearJournal,
      isOpen: () => dialog.open,
      recover() {
        const reveal = recovered(host.world(), bookStorage);
        if (!reveal) return false;
        draws = reveal.draws;
        volume = reveal.volume;
        lastPityPack = reveal.pityPack;
        lastPityEarned = reveal.pityEarned;
        lastJadeRefund = reveal.jadeRefundTotal;
        count = Math.min(10, Math.max(1, draws.length));
        selected = 0;
        inspectMode = false;
        inspectUnit = null;
        host.onOpen?.();
        dialog.showModal();
        showCard();
        return true;
      },
    };
  }

  root.ShanheHistoryBook = { mount, settle, recovered, journalKey, volumes, PITY_META };
})(globalThis);
