(function (root) {
  'use strict';

  // C01: one restrained cinematic plane, no game-state dependence except settled grade.
  const CINEMATIC_MS = 3400;
  const cinematicRanks = ['N','R','SR','SR+','SSR','UR'];
  function cinematicGrade(settled, engine) {
    const highest = Math.max(0,...settled.map(item => cinematicRanks.indexOf(engine.cardRank(item.card))));
    return ['n','r','sr','sr-plus','ssr','ur'][highest];
  }
  const cinematicMotifs = Object.freeze({
    'sr-plus':'vermilion-seal',ssr:'golden-cranes',ur:'imperial-dragon',
  });
  const cinematicTitles = Object.freeze({
    'sr-plus':'朱 印 · 入 卷',ssr:'祥 鹤 · 临 卷',ur:'金 龙 · 天 命',
  });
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
    let previousReveal = null, wroteReveal = false;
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
      previousReveal = storage.getItem(journalKey);
      storage.setItem(journalKey, JSON.stringify({
        seed: world.seed,
        drawCount: world.drawCount,
        volume: volumeIndex,
        pityPack,
        pityEarned: pull.pityEarned,
        jadeRefundTotal: pull.jadeRefundTotal,
        items,
      }));
      wroteReveal = true;
      if (!save()) throw Error('存档暂不可写，请稍后再翻阅。');
      // Attach metadata on the returned array for rich UI while staying compatible with array callers
      const cards = pull.draws.map(d => d.card);
      cards.draws = pull.draws;
      cards.pityEarned = pull.pityEarned;
      cards.jadeRefundTotal = pull.jadeRefundTotal;
      return cards;
    } catch (error) {
      restoreSnapshot(world, snap);
      if (wroteReveal) {
        try {
          if (previousReveal === null) storage.removeItem?.(journalKey);
          else storage.setItem(journalKey, previousReveal);
        } catch { /* Preserve the underlying save error if storage itself became unavailable. */ }
      }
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

  function folioBiography(card, record) {
    const clean = value => typeof value === 'string' ? value.trim() : '';
    const historical = Boolean(record || card.historical || /^hist:/.test(card.key ?? ''));
    const name = clean(record?.name ?? card.name) || '此人';
    if (historical) {
      const era = clean(record?.era ?? card.era);
      const occupation = clean(record?.occupation ?? card.job);
      const place = clean(record?.place ?? card.place);
      const region = clean(record?.region ?? card.region);
      const birth = record?.birth ?? card.birth;
      const death = record?.death ?? card.death;
      const dates = [Number.isInteger(birth) ? year(birth) + '生' : '', Number.isInteger(death) ? year(death) + '卒' : ''].filter(Boolean);
      const facts = [era ? '时代：' + era : '', occupation ? '身份：' + occupation : '',
        place || region ? '档案所载地名：' + (place || region) : '', dates.join('，')].filter(Boolean);
      const source = record?.source ?? card.source;
      return {kind:'historical', text:clean(record?.biography) || (facts.length
        ? name + '。' + facts.join('；') + '。'
        : name + '。暂无可核实的详细生平。'),
        source:typeof source === 'string' && /^https?:\/\//i.test(source) ? source : null};
    }
    const place = clean(card.place ?? card.region) || '一处小聚落';
    const job = clean(card.job);
    const era = clean(card.era);
    let seed = 2166136261;
    for (const ch of [card.key,card.id,card.name,card.birth].join('|')) seed=Math.imul(seed^ch.codePointAt(0),16777619);
    function pick(lines) {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      return lines[(seed >>> 0) % lines.length];
    }
    const turningPoint = pick([
      '有一年，洪水冲毁渡口，此人与邻人一起重开通路。', '赶集途中遇见远行的商旅，从此开始记录各地的风俗。',
      '遇上歉收，便和乡邻一起清点存粮，轮流照料孤老。', '一次道路断绝，只得改走山径，后来常替新来的人指路。',
      '迁居之初一无所有，此人与新邻合力修好了荒屋。', '见村里少有识路的人，便把近处的水源和道路一一记下。'
    ]);
    const later = pick([
      '自此再逢过路求助者，往往愿意留人歇脚。', '后来最珍惜的，是与同乡一道过安稳日子。',
      '往后的日子仍愿把所学教给身边的人。', '此后常想再出门走走，也惦记着家中平安。',
      '多年未改旧志，只盼下一辈少吃一些苦。', '这段经历成了乡邻多年后仍会提起的小事。'
    ]);
    return {kind:'fictional', text:(era ? era + '时，' : '') + name + '出身于' + place +
      (job ? '，以' + job + '为业。' : '。') + turningPoint + later, source:null};
  }

  // Fixed display thresholds across all cards and axes; see docs/history-book-folio-colors.md.
  function folioScoreBand(score) {
    if (!Number.isFinite(score)) return 'missing';
    if (score >= 120) return 'legend';
    if (score >= 100) return 'rare';
    if (score >= 85) return 'strong';
    if (score >= 70) return 'solid';
    if (score >= 50) return 'base';
    return 'muted';
  }

  // Prefer the score already used by the main game; civilians lack a stored score.
  function folioOverallScore(card) {
    if (Number.isFinite(card?.score)) return card.score;
    const values = axes.map(([key]) => card?.attrs8?.[key]);
    return values.every(Number.isFinite) ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : null;
  }

  const folioTalentGrades = ['N', 'R', 'SR', 'SSR', 'UR'];

  function radar(attributes, folio = false) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const mark = (tag, properties, text) => {
      const element = document.createElementNS(svg.namespaceURI, tag);
      for (const [key, v] of Object.entries(properties)) element.setAttribute(key, v);
      if (text != null) element.textContent = text;
      svg.append(element);
    };
    svg.setAttribute('viewBox', '0 0 280 222');
    if (folio) svg.classList.add('folio-engraving');
    const outer = folio ? 65 : 56;
    const labelRadius = 80;
    const cy = folio ? 110 : 104;
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '八维雷达图');
    const scale = Math.max(120, ...Object.values(attributes).filter(Number.isFinite));
    if (folio) svg.setAttribute('aria-label', '八维属性：' + axes.map(([key, label]) =>
      label + ' ' + (Number.isFinite(attributes[key]) ? attributes[key] : '未记录')).join('，') + '。外圈 ' + scale);
    const polar = (i, r) => [140 + Math.cos(i * Math.PI / 4 - Math.PI / 2) * r, cy + Math.sin(i * Math.PI / 4 - Math.PI / 2) * r];
    const octagon = r => axes.map((_, i) => polar(i, r).join(',')).join(' ');
    for (const fraction of [.25, .5, .75, 1]) mark('polygon', {
      class: 'history-grid' + (folio && fraction === 1 ? ' folio-grid-perimeter' : ''), points: octagon(outer * fraction),
    });
    if (folio) mark('polygon', {class:'folio-grid-rule', points:octagon(outer + 4)});
    for (let i = 0; i < axes.length; i++) {
      const [x, y] = polar(i, outer);
      mark('line', { class: 'history-grid', x1: 140, y1: cy, x2: x, y2: y });
      if (folio) {
        const [u, v] = polar(i, outer + 4);
        const [w, z] = polar(i, outer + 9);
        mark('line', {class:'folio-axis-tick', x1:u, y1:v, x2:w, y2:z});
      }
    }
    const points = axes.map(([key], i) => Number.isFinite(attributes[key]) ? polar(i, outer * Math.max(0, attributes[key]) / scale) : null);
    if (points.every(Boolean)) mark('polygon', { class: 'history-value', points: points.map(point => point.join(',')).join(' ') });
    else points.forEach((point, i) => {
      const next = points[(i + 1) % points.length];
      if (point && next) mark('line', { class: 'history-gap', x1: point[0], y1: point[1], x2: next[0], y2: next[1] });
    });
    if (folio) for (const point of points) if (point) mark('circle', {class:'folio-radar-dot',cx:point[0],cy:point[1],r:2.75});
    const inscriptions = [[140,24],[216,46],[241,108],[214,172],[140,198],[66,172],[39,108],[64,46]];
    axes.forEach(([key, label], i) => {
      const [x, y] = folio ? inscriptions[i] : polar(i, labelRadius);
      mark('text', { x, y: folio ? y + 15 : y, ...(folio ? {class:'folio-axis-label'} : {}) }, label);
      const score = attributes[key];
      mark('text', { x, y: folio ? y : y + 15, 'data-score': key,
        ...(folio ? {'data-score-band': folioScoreBand(score)} : {}),
      }, Number.isFinite(score) ? score : '—');
    });
    return svg;
  }

  function rankClass(card, S) {
    const r = S.cardRank(card);
    return r === 'SR+' ? 'SR' : r;
  }

  // Click is the only purchase event. Remember travel solely to reject swipes;
  // never capture a pointer or animate/settle during movement.
  function bindDrawActivation(control, activate) {
    if (!control) return; // During a modular upgrade an older page can still have a passive cost label.
    let press = null, cancelled = false;
    control.addEventListener('pointerdown', event => {
      if (event.isPrimary === false || event.button !== 0) return;
      press = { id: event.pointerId, x: event.clientX, y: event.clientY, held: true };
      cancelled = false;
    });
    control.addEventListener('pointermove', event => {
      if (press?.id === event.pointerId &&
          Math.hypot(event.clientX - press.x, event.clientY - press.y) > 12) cancelled = true;
    });
    control.addEventListener('pointerup', event => {
      if (press?.id === event.pointerId) press.held = false;
    });
    // Touch sends pointerleave after pointerup as part of a normal tap.
    control.addEventListener('pointerleave', event => {
      if (press?.id === event.pointerId && press.held) cancelled = true;
    });
    control.ownerDocument?.defaultView?.addEventListener('blur', () => {
      if (press) cancelled = true;
    });
    control.addEventListener('pointercancel', event => {
      if (press?.id === event.pointerId) cancelled = true;
    });
    control.addEventListener('click', event => {
      const moved = press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 12;
      const allow = !control.disabled && (event.detail === 0 || (!cancelled && !moved && event.button === 0));
      press = null; cancelled = false;
      if (allow) activate();
    });
  }

  function mount(dialog, host) {
    const provider = root.ShanheCardProvider;
    const S = root.Shanhe;
    const button = key => dialog.querySelector('button[data-book="' + key + '"]');
    const panel = key => dialog.querySelector('section[data-book="' + key + '"]');
    const q = selector => dialog.querySelector(selector);

    let stage = 'cover', count = 10, draws = [], selected = 0, volume = 0;
    const seenOmen = new Set();
    let lastPityPack = null, lastPityEarned = [], lastJadeRefund = 0;
    let inspectUnit = null, inspectMode = false, timer, focusFrom, cancelCinematicEnd;
    let catalogueEntry = null;
    let sideOrigin = null, activeBookmark = 0;
    const bookmarkTrail = [];
    let achCategory = 'all', achFilter = 'all';

    const room = q('.history-room');
    const dock = q('.book-dock');
    const achBtn = button('achievements');
    const achBadge = achBtn.querySelector('.book-reward-badge');
    const pityBadge = button('pity').querySelector('.book-reward-badge');
    const catalogueRecords = provider.records();
    const catalogueCards = S.cardCatalog().filter(card => provider.record(card.key) || card.rank === 'SR+');
    const catalogueList = q('.book-catalogue-list');

    const achSection = node('section', null, 'book-ach-stage');
    achSection.dataset.book = 'achievements';
    achSection.hidden = true;
    if (room) room.append(achSection);

    const shelf = q('.history-volumes');
    const tabs = q('.book-tabs');
    const content = q('.history-details');
    const pityBar = panel('pity').querySelector('.book-pity-bar');
    const summaryGrid = q('.book-summary-grid');
    const motion = root.ShanheBookMotion?.mount(dialog, host.drawFolioFigure ?? host.drawFace);

    const toPhase = phase => {
      clearTimeout(timer);
      cancelCinematicEnd?.();cancelCinematicEnd=null;
      delete room.dataset.revealEntering;
      delete room.dataset.resultOmen;
      motion?.stop();
      if(phase !== 'turn' && phase !== 'result') {delete room.dataset.cinematicGrade;delete room.dataset.cinematicMotif;}
      const folio = q('.history-folio');
      if (folio) delete folio.dataset.leafTurn;
      stage = phase;
      room.dataset.bookStage = phase;
      button('back').hidden = phase === 'cover';
      for (const section of room.querySelectorAll(':scope > section[data-book]')) {
        section.hidden = section.dataset.book !== phase;
      }
      dock.hidden = phase !== 'cover' && phase !== 'catalogue';
      button('home').setAttribute('aria-pressed', String(phase === 'cover'));
      button('catalogue').setAttribute('aria-pressed', String(phase === 'catalogue'));
      dialog.scrollTop = 0;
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
      q('[data-book-wallet="coins"]').textContent = econ.coins.toLocaleString('zh-CN');
      q('[data-book-wallet="jade"]').textContent = econ.jade.toLocaleString('zh-CN');
      panel('pity').querySelector('.book-read-count').textContent = `已阅 ${world.drawCount ?? 0} 页`;
      const readyPacks = Object.values(econ.pityPacks).reduce((total, count) => total + count, 0);
      pityBadge.hidden = readyPacks === 0;
      pityBadge.textContent = String(readyPacks);
      const soundOn = host.soundEnabled();
      button('sound').textContent = soundOn ? '音效 · 开' : '音效 · 关';
      button('sound').setAttribute('aria-pressed', String(soundOn));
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
      const backBtn = buildButton('返回上一页', goBack, 'ach-back-btn');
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
      const scoped = catalogueRecords.filter(vol.filter);
      const collectedSet = new Set(econ.collected);
      const ownedCount = scoped.filter(r => collectedSet.has('hist:' + r.id)).length;
      const totalOwned = catalogueCards.filter(card => collectedSet.has(card.key)).length;
      const ssrCount = scoped.filter(r => r.tier === 'SSR').length;
      const urCount = scoped.filter(r => r.tier === 'UR').length;
      const plusCount = scoped.filter(r => r.tier === 'SR+').length;

      updateWallet();
      q('.book-catalogue-count').textContent = `${totalOwned.toLocaleString('zh-CN')} / ${catalogueCards.length.toLocaleString('zh-CN')}`;
      const progress = q('.book-catalogue-progress');
      progress.max = Math.max(1, catalogueCards.length);
      progress.value = totalOwned;

      q('.book-volume-title').textContent = vol.label;

      const intro=vol.id==='base'?'跨时代、跨地域招募名士':vol.id==='jade'?'无 N 卡的古玉卷':vol.id==='special'?'优先收录史评有议的名士':(vol.eraPool??vol.regionPool??vol.label)+'名士';
      const volumeNote=q('.book-volume-note');
      if (volumeNote) volumeNote.textContent=intro+' · 本世已收 '+ownedCount+' / '+scoped.length+' 位';
      q('.history-rules').textContent =
        `${vol.desc}。本卷收录史料名士 ${scoped.length} 位（UR ${urCount} / SSR ${ssrCount} / SR+ ${plusCount}，本世已收集 ${ownedCount}/${scoped.length}）；普通品阶生成对应时代与地域的普通人。重复获得手牌中或在世名士将返还 50 古玉（5 抽）；已逝世名士再次抽中将开启新一世轮回。新抽到的人物入世年龄为 18–45 岁，抽定后不会重掷。年龄不区分卡牌身份：同一历史人物仍在手牌或地图存活时，不会再获得一张不同年龄的同人卡。`;

      const available = {
        normal: Math.floor(econ.coins / S.ECONOMY.COIN_COST),
        jade: Math.floor(econ.jade / S.ECONOMY.JADE_COST),
      };
      for (const tab of q('.book-category-switch').querySelectorAll('button')) {
        tab.setAttribute('aria-pressed', String(tab.dataset.category === vol.category));
      }
      for (const row of shelf.querySelectorAll('.volume-list')) {
        row.hidden = row.dataset.category !== vol.category;
      }
      for (const entry of shelf.querySelectorAll('button')) {
        const slot = Number(entry.dataset.volume);
        const remaining = available[volumes[slot].mode];
        entry.setAttribute('aria-pressed', String(slot === volume));
        entry.classList.toggle('is-empty', remaining === 0);
        entry.querySelector('.book-mini-remaining').textContent = `×${remaining}`;
        entry.setAttribute('aria-label', `${volumes[slot].label}，可翻阅 ${remaining} 次`);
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
      const coverLabel = openBtn.querySelector('.book-cover-emblem');
      coverLabel.textContent = vol.label;
      coverLabel.style.setProperty('--book-label-length', Array.from(vol.label).length);
      const costText = `${totalCost.toLocaleString('zh-CN')} ${unitName}`;
      const costTicket = q('.book-cover-cta');
      costTicket.dataset.currency = isJade ? 'jade' : 'coins';
      const countLabel = ({ 1: '单抽', 5: '五连', 10: '十连' })[count];
      const ticketCount = costTicket.querySelector('.book-cost-count');
      const ticketAmount = costTicket.querySelector('.book-cost-amount');
      if (ticketCount.textContent !== countLabel) ticketCount.textContent = countLabel;
      if (ticketAmount.textContent !== costText) ticketAmount.textContent = costText;
      openBtn.setAttribute('aria-label', `翻阅${vol.label} ${count} 张，本次花费 ${costText}`);
      q('.book-volume-badge').textContent = `×${available[vol.mode]}`;
      openBtn.disabled = balance < totalCost;
      costTicket.disabled = openBtn.disabled;
      costTicket.setAttribute('aria-label', openBtn.getAttribute('aria-label'));

      const shortfall = Math.max(0,totalCost-balance);
      const note = q('.book-shortfall');
      note.hidden = shortfall === 0;
      note.querySelector('.book-shortfall-mark').textContent = shortfall ? unitName + '不足' : '';
      note.querySelector('.book-shortfall-amount').textContent = shortfall
        ? '还差 ' + shortfall.toLocaleString('zh-CN') + ' ' + unitName : '';
      costTicket.toggleAttribute('data-shortfall', shortfall > 0);
      q('.history-message').textContent = welcomeMessage || '';
    }

    function showCover(focus = button('home')) {
      toPhase('cover');
      updateCover();
      focus.focus({ preventScroll: true });
    }

    function showCatalogue(focusKey = null) {
      const world = host.world();
      const collected = new Set(S.ensureEconomy(world).collected);
      catalogueList.replaceChildren();
      let focus = q('.book-catalogue-stage h3');
      for (const template of catalogueCards) {
        const { key } = template;
        if (!collected.has(key)) continue;
        const record = provider.record(key);
        const entry = buildButton(null, () => {
          const unit = world.units.find(u => u.alive && (u.card?.historical ?? u.card?.key) === key);
          const hand = world.cards.find(card => (card.historical ?? card.key) === key);
          const card = unit?.card ?? hand ?? template;
          inspectCard({ ...card, historical: key }, unit, key);
        }, 'book-catalogue-entry');
        entry.dataset.catalogueKey = key;
        entry.append(node('span', S.cardRank(template), 'book-catalogue-rank'), node('strong', template.name),
          node('small', [record?.era ?? template.era, record?.occupation ?? template.job].filter(Boolean).join(' · ')));
        const item = node('li');
        item.append(entry);
        catalogueList.append(item);
        if (key === focusKey) focus = entry;
      }
      q('.book-catalogue-empty').hidden = catalogueList.childElementCount > 0;
      toPhase('catalogue');
      updateWallet();
      focus.focus();
    }

    for (const [category, label] of [['通卷', '通卷'], ['断代卷', '断代'], ['地方志卷', '地方志']]) {
      const categoryButton = buildButton(label, () => {
        if (volumes[volume].category === category) return;
        volume = volumes.findIndex(vol => vol.category === category);
        updateCover();
      });
      categoryButton.dataset.category = category;
      q('.book-category-switch').append(categoryButton);
      const row = node('div', null, 'volume-list');
      row.dataset.category = category;
      for (const [index, vol] of volumes.entries()) {
        if (vol.category !== category) continue;
        const entry = buildButton(null, () => { volume = index; updateCover(); }, vol.mode === 'jade' ? 'is-jade-vol' : '');
        entry.dataset.volume = index;
        entry.dataset.volumeId = vol.id;
        const book = node('span', null, 'book-mini-cover');
        const labelEl = node('span', vol.label, 'book-mini-label');
        labelEl.style.setProperty('--book-label-length', Array.from(vol.label).length);
        book.append(labelEl);
        entry.append(book, node('span', null, 'book-mini-remaining'));
        row.append(entry);
      }
      shelf.append(row);
    }

    for (const cBtn of dialog.querySelectorAll('[data-book-count]')) {
      cBtn.addEventListener('click', () => {
        count = Number(cBtn.dataset.bookCount);
        updateCover();
      });
    }

    function sandboxStats(card, detailed) {
      const grid = node('div', null, 'dossier-sandbox-stats');
      S.stats.forEach((label, i) => {
        const cell = node('span');
        if (detailed) {
          const value = node('b', null, 'folio-stat-pair');
          value.append(node('strong', card.base[i], 'folio-stat-current'), node('em', ' / ' + card.caps[i], 'folio-stat-cap'));
          cell.append(node('small', label), value);
        } else cell.append(node('small', label), node('b', card.base[i] + ' / ' + card.caps[i]));
        grid.append(cell);
      });
      return grid;
    }

    function displayTab(index) {
      const item = draws[selected];
      if (!item) return;
      const card = item.card;
      const record = provider.record(card.key);
      activeBookmark = index;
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
      const folioMode = room.dataset.resultView === 'folio';
      if (folioMode && index !== 0) {
        const page = node('section', null, 'folio-bookmark-page');
        page.dataset.bookmarkPage = index === 1 ? 'data' : 'bio';
        if (index === 1) {
          page.append(node('h4', '大世界 · 人物六维'),
            node('p', '左为入世初值，右为成长上限。', 'dossier-meta-line'), sandboxStats(card, true));
        } else {
          const bio = folioBiography(card, record);
          page.dataset.biography = bio.kind;
          page.append(node('h4', bio.kind === 'historical' ? '史载生平' : '虚构小传'),
            node('p', bio.text, 'dossier-bio'));
          if (bio.kind === 'fictional') page.append(node('p', '由游戏按人物生成，并非史实。', 'dossier-meta-line'));
          if (bio.source) {
            const source = node('a', '查阅史料出处');
            source.href = bio.source; source.target = '_blank'; source.rel = 'noopener noreferrer';
            const row = node('p', null, 'dossier-line');
            row.append(source); page.append(row);
          }
          if (record?.appearanceEstimated) page.append(node('p', '雷达图中的相貌为游戏估值。', 'dossier-meta-line'));
          if (record?.controversy) page.append(node('h4', '史家评议'), node('p', record.controversy, 'dossier-bio'));
        }
        content.append(page);
        return;
      }

      if (index === 0) {
        const lifeSpanLine = [
          year(record?.birth ?? card.birth),
          year(record?.death ?? card.death),
          val(record?.place ?? card.place ?? card.region),
        ].join(' · ');
        if (!folioMode) content.append(node('p', lifeSpanLine, 'dossier-meta-line'));

        const world = host.world();
        const current = inspectUnit ?? (Number.isInteger(card.id) ? world.units?.find(unit => unit.card?.id === card.id) : null);
        const preview = room.dataset.resultView === 'folio' && !current ? S.previewDeployment?.(card) : null;
        const years = (record?.lifeMonths != null && Number.isFinite(record.lifeMonths))
          ? Math.floor(record.lifeMonths / 12)
          : (Number.isInteger(record?.birth ?? card.birth) && Number.isInteger(record?.death ?? card.death)
            ? (record?.death ?? card.death) - (record?.birth ?? card.birth) : null);
        const age = current && S.ageOf ? S.ageOf(world, current) : null;
        const hasHealth = Number.isFinite(current?.hp) && Number.isFinite(current?.maxHp) && current.maxHp > 0;
        const maxMana = current?.maxMana ?? preview?.maxMana;
        const mana = current?.mana ?? preview?.maxMana;
        const hasMana = Number.isFinite(mana) && Number.isFinite(maxMana) && maxMana > 0;
        const vitals = node('dl', null, 'folio-vitals');
        for (const [key, label, value, progress] of [
          ['age', preview ? '入世年龄' : '年龄', Number.isFinite(age) ? age + '岁' : preview ? preview.age + '岁' : '未入世'],
          ['lifespan', folioMode && !current ? (record || card.historical ? '史载寿命' : '设定寿命') : '寿命', Number.isFinite(current?.ageLimit) ? (world.laws?.oldAge === false ? '不限' : current.ageLimit + '岁') : years > 0 ? '约' + years + '岁' : '未记载'],
          ['hp', preview ? '初始生命' : '生命值', hasHealth ? Math.ceil(current.hp) + '/' + current.maxHp : Number.isFinite(preview?.maxHp) ? String(preview.maxHp) : '入世后显示', hasHealth ? [current.hp, current.maxHp] : null],
          ['mana', preview ? '初始法力' : '法力', hasMana ? Math.ceil(mana) + '/' + maxMana : '入世后显示', hasMana ? [mana, maxMana] : null],
        ]) {
          const stat = node('div', null, 'folio-vital');
          stat.dataset.vital = key;
          stat.dataset.numeric = /[0-9]/.test(String(value));
          if (preview && (key === 'age' || key === 'hp')) {
            stat.title = '卡牌投放时的初始数值，不是实时状态';
          }
          if (key === 'mana' && preview) stat.title = '品级底值 + 3 × 入世智力 + 入世统御；入世时满值';
          stat.append(node('dt', label), node('dd', value));
          if (progress) {
            const bar = node('progress');
            bar.max = progress[1];
            bar.value = Math.max(0, Math.min(progress[0], progress[1]));
            bar.setAttribute('aria-label', label);
            stat.append(bar);
          }
          vitals.append(stat);
        }
        content.append(vitals);
        if (room.dataset.resultView === 'folio' && card.wish) {
          const wish = node('p', null, 'folio-wish');
          wish.append(node('strong', '此时的愿望'), node('span', card.wish));
          content.append(wish);
        }

        if (item.duplicate) {
          content.append(node('p', `名士重逢（${item.duplicateReason}）：未生成同名分身，已自动返还 ${item.jadeRefund} 古玉（相当于 5 抽）。`, 'dossier-highlight-dup'));
        } else if ((item.reincarnation ?? card.reincarnation ?? 0) >= 2) {
          const gen = item.reincarnation ?? card.reincarnation;
          content.append(node('p', `前世已逝，此乃该人物在山河中的第 ${gen} 轮回。`, 'dossier-highlight-reinc'));
        }
        if (room.dataset.resultView === 'folio') {
          const plate = node('div', null, 'folio-attribute-plate');
          const caption = node('div', null, 'folio-attribute-caption');
          caption.append(node('h4', '人物八维'));
          plate.append(caption, radar(attrs, true));
          content.append(plate);
        } else {
          content.append(radar(attrs), sandboxStats(card, false));
        }
        const inFolio = room.dataset.resultView === 'folio';
        if (inFolio) {
          // The grade seals describe existing skill/ability categories, not a new combat stat.
          const entries = new Map();
          const add = (name, grade, order) => {
            if (typeof name !== 'string' || !name.trim()) return;
            name = name.trim();
            if (!entries.has(name) || entries.get(name).order < order) entries.set(name, {name, grade, order});
          };
          for (const skill of card.skills ?? []) add(skill, 'N', 0);
          for (const id of card.abilities ?? []) {
            const order = id === 'brace' ? 1 : 2;
            add(root.ShanheAbilities?.ABILITIES?.[id]?.name, folioTalentGrades[order], order);
          }
          for (const talent of record?.talents ?? []) {
            const sourceGrade = String(talent.tier ?? '').trim().toUpperCase();
            const order = folioTalentGrades.indexOf(sourceGrade);
            if (order >= 0) add(talent.name, sourceGrade, order);
            else if (sourceGrade === 'SR+') add(talent.name, sourceGrade, 2);
            else add(talent.name, 'N', 0);
          }
          const section = node('section', null, 'folio-talents');
          section.append(node('h4', '天赋', 'folio-talents-title'));
          if (!entries.size) section.append(node('p', '暂无天赋', 'folio-talents-empty'));
          else {
            const list = node('ul', null, 'folio-talent-list');
            for (const {name, grade, order} of [...entries.values()].sort((a,b) => b.order-a.order)) {
              const line = node('li', null, 'folio-talent');
              line.dataset.grade = order;
              line.append(node('span', grade, 'folio-talent-grade'), node('strong', name, 'folio-talent-name'));
              list.append(line);
            }
            section.append(list);
          }
          content.append(section);
        } else {
          content.append(node('p', '天赋特技 · ' + (uniqueTalents.length ? uniqueTalents.join(' · ') : '暂无特殊天赋'), 'dossier-line'));
          if (card.temper?.length) content.append(node('p', '性情 · ' + card.temper.join('、'), 'dossier-line'));
          if (card.wish && room.dataset.resultView !== 'folio') content.append(node('p', '心愿 · ' + card.wish, 'dossier-line'));
        }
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

    const inspectBookmarks = ['命格档案', '生平纪传', '出处考据'];
    const folioBookmarks = ['命格', '数据', '生平'];
    for (const [i, label] of inspectBookmarks.entries()) {
      tabs.append(buildButton(label, () => {
        if (i === activeBookmark) return;
        bookmarkTrail.push(activeBookmark);
        if (bookmarkTrail.length > 30) bookmarkTrail.shift();
        displayTab(i);
      }));
    }

    function renderSummaryGrid() {
      summaryGrid.hidden = true;
      summaryGrid.replaceChildren();
    }

    function showCard() {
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

      const resultView = !inspectMode;
      room.dataset.resultView = resultView ? 'folio' : 'inspect';
      tabs.querySelectorAll('button').forEach((btn, i) => { btn.textContent = (resultView ? folioBookmarks : inspectBookmarks)[i]; });
      button('close').textContent = '返回大世界';
      if (resultView) {
        const artwork = q('.folio-person');
        (host.drawFolioFigure ?? host.drawFace)?.(artwork, card);
        q('.folio-rank').textContent = rank;
        const badge = q('.folio-page-number');
        const score = folioOverallScore(card);
        badge.textContent = score ?? '—';
        badge.removeAttribute('aria-hidden');
        badge.setAttribute('aria-label', score == null ? '综合评分未记录' : '综合评分 ' + score);
        badge.title = '综合评分';
      }


      const portrait = q('.book-portrait');
      if (portrait) host.drawFace?.(portrait, card);

      const volLabel = inspectMode ? '山河原档' : (lastPityPack ? PITY_META[lastPityPack].label : (volumes[volume]?.label ?? '基础卷'));
      q('.history-volume').textContent = catalogueEntry ? '本世图鉴 · 已收录' : inspectMode
        ? `${volLabel} · ${inspectUnit?.alive ? '在世' : '已逝'}`
        : `${volLabel} · ${selected + 1} / ${draws.length}`;

      const hasControversy = Boolean(record?.controversy);
      q('.history-name').textContent = resultView ? card.name : `${rank} · ${card.name}${hasControversy ? ' · 史评有议' : ''}`;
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

      button('previous').hidden = inspectMode;
      button('next').hidden = true;
      button('previous').disabled = selected === 0;
      button('next').disabled = true;
      button('continue').hidden = inspectMode;
      button('deploy').hidden = true; // Deployment stays available from the world's hand.
      button('enter').hidden = true;
      button('back-catalogue').hidden = !catalogueEntry;

      const econ = S.ensureEconomy(host.world());
      const notices = [];
      if (catalogueEntry) {
        notices.push('本世已收录 · 查阅人物档案');
      } else if (inspectMode) {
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

      bookmarkTrail.length = 0;
      displayTab(0);
      q('.history-name').focus({ preventScroll: true });
    }

    function revealIndividualOmen() {
      if(inspectMode || seenOmen.has(selected) || !draws[selected]) return;
      seenOmen.add(selected);
      const grade=cinematicGrade([draws[selected]],S);
      preloadCinematic([grade]);
      if(cinematicMotifs[grade] && !matchMedia('(prefers-reduced-motion: reduce)').matches){
        // Flush the removed marker before reapplying it: consecutive new
        // cards of the same tier must restart the same animation name.
        void q('.book-result-omen')?.offsetWidth;
        room.dataset.resultOmen=grade;
      }
    }

    function revealSettledTurn(reason) {
      if (stage !== 'turn' || !dialog.open || !draws.length) return;
      showCard();
      if (reason === 'natural' && !lastPityPack) {
        room.dataset.revealEntering = 'true';
        const grade=cinematicGrade([draws[selected]],S);
        // Multi-draw stage signals the batch maximum, never changes card order.
        // If its first actual card has a different rare tier, show its own omen.
        if(grade!==room.dataset.cinematicGrade)revealIndividualOmen();
      }
      seenOmen.add(selected);
    }

    // Decode shared/ordinary textures before entry, and only the actually
    // settled rare motif after the draw. Avoid competing decode jobs for
    // ranks which are not used. The cache is per dialog instance.
    const cineDecoded = new WeakSet();
    function preloadCinematic(groups) {
      for (const image of dialog.querySelectorAll('img[data-cine-preload]')) {
        if (!groups.includes(image.dataset.cinePreload) || cineDecoded.has(image)) continue;
        cineDecoded.add(image);
        try { image.decode?.().catch(()=>cineDecoded.delete(image)); }
        catch { cineDecoded.delete(image); }
      }
    }
    function runDraw(pityPack = null) {
      if (!dialog.open || stage !== (pityPack ? 'pity' : 'cover')) return;
      if (!pityPack && button('open').disabled) return;
      seenOmen.clear();
      // C31: direct opening uses the fixed spread, not a translated/scaled copy.
      const origin=q('.book-cine-origin');
      if(origin)origin.hidden=true;
      // Lock both entry points synchronously before settling once. The stage
      // is an independent screen; no selected-cover DOM is moved into it.
      toPhase('turn');
      inspectMode = false;
      inspectUnit = null;
      catalogueEntry = null;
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

      const revealGrade = cinematicGrade(draws,S);
      preloadCinematic([revealGrade]);
      room.dataset.cinematicGrade = revealGrade;
      room.dataset.cinematicMotif=cinematicMotifs[revealGrade]||'ink-clouds';
      const rareTitle=q('.book-cine-rare-title span');
      if(rareTitle)rareTitle.textContent=cinematicTitles[revealGrade]||'';
      // Preview the first actually settled card, not an invented rare card or a reorder.
      const first = draws[0]?.card;
      const preview = q('.book-cine-note');
      if(first && preview){
        preview.dataset.cardGrade = cinematicGrade([draws[0]],S);
        q('.cine-note-name').textContent = first.name;
        q('.cine-note-rank').textContent = S.cardRank(first);
        const figure=q('.cine-note-figure');
        if(figure)(host.drawFolioFigure ?? host.drawFace)?.(figure,first);
      }
      selected = 0;
      updateAchBadge();
      host.renderHand();
      host.renderTotals?.();
      host.flushAchievements?.();
      const turnVolume = q('.book-turn-volume'), turnCount = q('.book-turn-count');
      if (turnVolume) turnVolume.textContent = pityPack ? PITY_META[pityPack].label : volumes[volume].label;
      if (turnCount) turnCount.textContent = ({ 1: '单抽', 5: '五连', 10: '十连' })[draws.length];
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        revealSettledTurn();
        return;
      }
      button('skip').focus({ preventScroll: true });
      // A cold browser may populate the theatre after the click timer starts.
      // Transition only after the actual paper animation finishes and a final
      // frame can paint. Keep a bounded fallback and existing immediate skip.
      if(!pityPack && preview?.getAnimations && typeof requestAnimationFrame==='function'){
        let frame1=0,frame2=0;
        const finish=e=>{
          if(e.target!==preview||e.animationName!=='cineNoteFlight')return;
          preview.removeEventListener('animationend',finish);
          clearTimeout(timer);
          frame1=requestAnimationFrame(()=>{frame2=requestAnimationFrame(()=>revealSettledTurn('natural'));});
          timer=setTimeout(()=>revealSettledTurn('natural'),280);
        };
        preview.addEventListener('animationend',finish);
        cancelCinematicEnd=()=>{
          preview.removeEventListener('animationend',finish);
          if(frame1)cancelAnimationFrame(frame1);
          if(frame2)cancelAnimationFrame(frame2);
        };
        timer=setTimeout(()=>revealSettledTurn('natural'),CINEMATIC_MS+1500);
      }else timer = setTimeout(() => revealSettledTurn('natural'), pityPack ? 160 : CINEMATIC_MS);
    }

    function startPity(pk) {
      runDraw(pk);
    }

    function open(amount = 10, opts = {}) {
      if (dialog.open) return;
      // Decode existing stage textures ahead of the click without delaying entry.
      preloadCinematic(['core','n','r','sr']);
      sideOrigin = null;
      focusFrom = document.activeElement;
      inspectMode = false;
      inspectUnit = null;
      catalogueEntry = null;
      button('close').textContent = opts.welcome ? '进入大世界' : '返回大世界';
      if ([1, 5, 10].includes(amount)) count = amount;
      if (Number.isInteger(opts.volume) && volumes[opts.volume]) volume = opts.volume;
      S.syncAchievements?.(host.world());
      if (opts.tab === 'achievements') {
        toPhase('achievements');
        renderAchievements();
      } else {
        toPhase('cover');
        updateCover(opts.welcome ? '先翻阅史书招募人物，再入山河投放手牌。' : '');
      }
      host.onOpen?.();
      dialog.showModal();
    }

    function inspectCard(card, unit = null, fromCatalogue = null) {
      if (!card) return;
      if (!dialog.open) { sideOrigin = null; focusFrom = document.activeElement; }
      inspectMode = true;
      inspectUnit = unit;
      catalogueEntry = fromCatalogue;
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
      motion?.stop();
      sideOrigin = null;
      clearTimeout(timer);
      cancelCinematicEnd?.();cancelCinematicEnd=null;
      clearJournal();
      inspectMode = false;
      inspectUnit = null;
      catalogueEntry = null;
      if (dialog.open) dialog.close();
      host.onClose?.();
      if (focusFrom?.isConnected) focusFrom.focus();
    }

    function backToCatalogue() {
      const key = catalogueEntry;
      catalogueEntry = null;
      inspectUnit = null;
      inspectMode = false;
      showCatalogue(key);
    }

    function openSidePage(page) {
      if (stage === 'turn') return; // Do not discard a paid, pending reveal for a detour into rules.
      sideOrigin = { phase:stage, scroll:dialog.scrollTop, button:button(page) };
      toPhase(page);
      if (page === 'pity') renderPityBar();
      if (page === 'achievements') renderAchievements();
      button('back').focus({preventScroll:true});
    }
    function goBack() {
      if (stage === 'cover') { close(); return; }
      if (stage === 'result' && bookmarkTrail.length) {
        const prior = bookmarkTrail.pop();
        displayTab(prior);
        tabs.children[prior]?.focus({preventScroll:true});
        return;
      }
      if (stage === 'result' && catalogueEntry) { backToCatalogue(); return; }
      if (stage === 'turn' || stage === 'result') {
        clearTimeout(timer);
        clearJournal();
        if (lastPityPack) {
          lastPityPack = null;
          toPhase('pity');
          renderPityBar();
          button('back').focus({preventScroll:true});
          return;
        }
        inspectMode = false;
        inspectUnit = null;
        showCover(button('open'));
        return;
      }
      const origin = sideOrigin;
      sideOrigin = null;
      if (origin?.phase === 'catalogue') showCatalogue();
      else showCover(origin?.button ?? button('home'));
      origin?.button?.focus({preventScroll:true});
      if (origin) dialog.scrollTop = origin.scroll;
    }
    dialog.addEventListener('cancel', event => { event.preventDefault(); goBack(); });
    button('back').addEventListener('click', goBack);
    achBtn.addEventListener('click', () => openSidePage('achievements'));
    button('home').addEventListener('click', () => showCover());
    button('catalogue').addEventListener('click', () => showCatalogue());
    button('back-catalogue').addEventListener('click', backToCatalogue);
    button('pity').addEventListener('click', () => openSidePage('pity'));
    button('rules').addEventListener('click', () => openSidePage('rules'));
    button('back-rules').addEventListener('click', goBack);
    button('back-pity').addEventListener('click', goBack);
    button('sound').addEventListener('click', () => {
      host.toggleSound?.();
      updateWallet();
    });
    for (const control of [button('open'), button('draw')]) {
      bindDrawActivation(control, () => runDraw(null));
    }
    button('skip').addEventListener('click', () => revealSettledTurn('skip'));
    button('close').addEventListener('click', close);
    const resultFolio = q('.history-folio');
    const turningSheet = q('.folio-flipping-sheet');
    function turnResultLeaf() {
      if(inspectMode || !turningSheet || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
      delete resultFolio.dataset.leafTurn;
      void turningSheet.offsetWidth;
      resultFolio.dataset.leafTurn='ltr';
    }
    turningSheet?.addEventListener('animationend', () => { delete resultFolio.dataset.leafTurn; });
    button('previous').addEventListener('click', () => {
      if (selected > 0) {selected--;showCard();}
    });
    button('next').addEventListener('click', () => { if (selected < draws.length - 1) { selected++; showCard(); revealIndividualOmen(); } });
    button('continue').addEventListener('click', () => {
      if (stage !== 'result' || inspectMode) return;
      if (selected < draws.length - 1) {
        selected++;
        showCard();
        revealIndividualOmen();
        motion?.advance();
        return;
      }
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
        sideOrigin = null;
        const reveal = recovered(host.world(), bookStorage);
        if (!reveal) return false;
        draws = reveal.draws;
        seenOmen.clear();seenOmen.add(0);
        volume = reveal.volume;
        lastPityPack = reveal.pityPack;
        lastPityEarned = reveal.pityEarned;
        lastJadeRefund = reveal.jadeRefundTotal;
        count = Math.min(10, Math.max(1, draws.length));
        selected = 0;
        inspectMode = false;
        inspectUnit = null;
        catalogueEntry = null;
        host.onOpen?.();
        dialog.showModal();
        showCard();
        return true;
      },
    };
  }

  root.ShanheHistoryBook = { mount, settle, recovered, bindDrawActivation, journalKey, volumes, PITY_META, folioScoreBand, folioOverallScore, folioBiography, cinematicGrade };
})(globalThis);
