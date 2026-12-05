(function () {
  'use strict';
  const S = globalThis.Shanhe;
  const R = globalThis.ShanheRewards;
  const $ = id => document.getElementById(id);
  const map = $('map');
  const context = map.getContext('2d');
  const WIDTH = S.WIDTH, HEIGHT = S.HEIGHT, P = 8;
  const TICK_INTERVAL = 300;
  const legacyKey = 'shanhe-liezhuan-mvp-v1';
  const storageKey = 'shanhe-liezhuan-mvp-v2';
  const tabId = `${Date.now()}-${Math.random()}`;
  const tribes = ['#e8bb63', '#7ac9c7', '#d99a91', '#b8a3e5', '#c2cf78', '#e2a974', '#b5c7e0'];
  const rankColors = ['#b5c9a6', '#8cd0d8', '#d9acf5', '#fad080', '#ff9e8e'];
  const number = (value, places = 1) => Number(value.toFixed(places)).toLocaleString('zh-CN');
  const esc = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const countAlive = () => world.units.filter(unit => unit.alive).length;
  const tribeColor = id => tribes[((id || 1) - 1) % tribes.length];
  const campLabel = camp => camp.formed ? camp.name : `${camp.name}营地`;
  const dateFor = tick => { const day = Math.floor(tick / S.DAY); return `第 ${1 + Math.floor(day / S.YEAR)} 年 · ${1 + (day % S.YEAR)} 日`; };
  const terrainLabels = ['水面', '浅滩', '原野', '森林', '山脊', '滩地', '草甸'];

  let storageAvailable = true;
  let cached = { rewards: R.create(), world: null, revision: 0 };
  cached = readRecord();
  let profile = cached.rewards, revision = cached.revision;
  let world = load(cached.world);
  let visibleSince = document.hidden ? null : performance.now();
  let speed = 0, selectedCard = null, selected = null, tab = 'observe', showBounds = true;
  let terrain, hover = -1, pointer = null, lastStatus = 0, lastSave = 0, toastTimer;
  let leaderPins = [];
  let viewport = { width: 0, height: 0, ratio: 1 }, camera = { x: WIDTH / 2, y: HEIGHT / 2, scale: 1, fit: 1 };
  let accumulator = 0, lastFrame = 0;

  function readRecord() {
    if (storageAvailable) {
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) {
          const record = JSON.parse(raw);
          if (record.version === 1 && Number.isSafeInteger(record.revision)) {
            return { rewards: R.restore(record.rewards), world: record.world, revision: record.revision };
          }
        }
      } catch { storageAvailable = false; }
    }
    return { ...cached, rewards: { ...cached.rewards } };
  }

  function load(checkpoint) {
    try {
      const data = checkpoint ?? localStorage.getItem(legacyKey);
      if (data) return S.restore(data);
    } catch { /* A fresh world is available without storage. */ }
    return S.create();
  }

  function updateRecord(edit) {
    const run = () => {
      const record = readRecord();
      profile = record.rewards;
      const changed = edit(record);
      cached = record;
      if (changed && storageAvailable) {
        try { localStorage.setItem(storageKey, JSON.stringify({ version: 1, ...record })); }
        catch { storageAvailable = false; }
      }
      return storageAvailable;
    };
    if (!navigator.locks) return Promise.resolve(run());
    let started = false;
    return navigator.locks.request(storageKey, () => { started = true; return run(); })
      .catch(error => { if (started) throw error; return run(); });
  }

  function sameWorld(record) {
    if (record.revision === revision) return true;
    revision = record.revision;
    world = load(record.world);
    refreshWorld();
    notification('已同步另一个标签页保存的世界。');
    return false;
  }

  function checkpoint(record) {
    record.world = S.serialize(world);
    revision = ++record.revision;
    return true;
  }

  function save() {
    return updateRecord(record => sameWorld(record) && checkpoint(record));
  }

  function sampleOnline(release = false) {
    if (visibleSince === null || !release && document.hidden) return;
    const clock = performance.now();
    const elapsed = clock - visibleSince;
    visibleSince = release ? null : clock;
    let awarded = 0;
    updateRecord(record => {
      const result = R.activity(record.rewards, tabId, Date.now(), elapsed, release);
      awarded = result.awarded;
      return result.changed;
    }).then(() => {
      if (awarded) notification(`在线活动 · 获得 ${awarded} 抽。`);
      renderTickets();
      renderRewards();
    });
  }

  function notification(message) {
    $('toast').textContent = message;
    $('toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $('toast').hidden = true; }, 2440);
  }

  function element(html) {
    const template = document.createElement('template');
    template.innerHTML = html.trim();
    return template.content.firstElementChild;
  }

  function pixel(ctx, x, y, w, h, color) {
    ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
  }

  function tree(ctx, x, y, variant) {
    pixel(ctx,x+2,y+7,6,1,'#314733');
    pixel(ctx,x+4,y+4,2,3,'#624934');
    pixel(ctx,x+2,y+2,6,4,'#304d35');
    pixel(ctx,x+3,y+1,4,5,variant ? '#487348' : '#51764b');
    pixel(ctx,x+4,y,3,4,variant ? '#66865a' : '#779059');
    pixel(ctx,x+3,y+2,2,2,variant ? '#5e8250' : '#91a461');
    pixel(ctx,x+6,y+3,2,2,'#3c5f3c');
  }

  function paintTerrain() {
    terrain = document.createElement('canvas');
    terrain.width = WIDTH * P;
    terrain.height = HEIGHT * P;
    const ctx = terrain.getContext('2d', { alpha: false });
    const t = world.map.tiles;
    const variants = [[],['#478985','#428584','#4b9390'],['#71814e','#718550','#788550','#768751'],['#61794b','#627d4a','#687f4c','#637746'],['#777969','#777965','#797b6e'],['#b4ac75','#bcb37d','#c0b580'],['#859353','#85975a','#8d9959','#85935a']];
    for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
      const p = S.index(x,y), type = t[p], dx = x * P, dy = y * P;
      const draw = S.hash(p * 101 + world.seed);
      if (type === S.T.sea) {
        const nearby = (x > 0 && t[p-1] >= 2) || (x < WIDTH-1 && t[p+1] >= 2) || (y > 0 && t[p-WIDTH] >= 2) || (y < HEIGHT-1 && t[p+WIDTH] >= 2);
        const shelf = !nearby && world.map.coast[p] > -0.15;
        pixel(ctx,dx,dy,P,P,nearby ? '#4c8c83' : shelf ? '#387579' : draw > .62 ? '#28616d' : '#285f6a');
        if (draw > .84 || nearby && draw > .30) pixel(ctx,dx+1+Math.floor(draw*2),dy+2,nearby ? 5 : 3,1,nearby ? '#6ba497' : '#38717b');
        if (draw < .075 && shelf) pixel(ctx,dx+2,dy+6,3,1,'#498687');
        continue;
      }
      pixel(ctx,dx,dy,P,P,variants[type][Math.min(variants[type].length-1,Math.floor(draw*variants[type].length))]);
      if (type === S.T.ford) { pixel(ctx,dx+1,dy+3,5,1,'#8baf93'); pixel(ctx,dx+4,dy+5,2,1,'#a3b799'); continue; }
      if (type === S.T.rock) {
        const peak = 1 + (draw > .55 ? 1 : 0);
        pixel(ctx,dx+1,dy+6,7,2,'#525c53');
        pixel(ctx,dx+2,dy+4,5,3,'#62695e');
        pixel(ctx,dx+3,dy+2,4,4,'#949487');
        pixel(ctx,dx+4,dy+peak,2,3,draw > .63 ? '#c0bfa9' : '#a7a690');
        pixel(ctx,dx+5,dy+4,2,3,'#797e70');
        continue;
      }
      if (type === S.T.sand) {
        if (draw > .47) pixel(ctx,dx+1,dy+6,4,1,'#d1c187');
      } else if (draw < .32) {
        pixel(ctx,dx+1,dy+5,3,1,'#9a9c63');
        pixel(ctx,dx+2,dy+4,1,2,'#535f3e');
        if (draw < .105) pixel(ctx,dx+5,dy+2,1,1,'#d1be78');
      } else if (draw > .72) pixel(ctx,dx+3,dy+3,3,1,'#8a9658');
      if (type === S.T.forest && (world.map.resource[p] === 2 || draw > .48)) tree(ctx, dx, dy, draw > .55);
      if (world.map.resource[p] === 1) {
        pixel(ctx,dx+1,dy+5,5,2,'#52663d'); pixel(ctx,dx+2,dy+4,3,1,'#7b9355');
        pixel(ctx,dx+2,dy+5,1,1,'#d68768'); pixel(ctx,dx+4,dy+4,1,1,'#e1a878');
      }
    }
  }

  function resize() {
    const box = map.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const oldFit = camera.fit;
    viewport = { width: box.width, height: box.height, ratio: Math.min(2, devicePixelRatio || 1) };
    map.width = Math.round(box.width * viewport.ratio);
    map.height = Math.round(box.height * viewport.ratio);
    camera.fit = Math.min((box.width - 8) / WIDTH, (box.height - 8) / HEIGHT);
    camera.scale = oldFit <= 1 ? camera.fit : Math.max(camera.fit * .78, Math.min(30, camera.scale * camera.fit / oldFit));
  }

  function fit() { camera.x = WIDTH / 2; camera.y = HEIGHT / 2; camera.scale = camera.fit; }
  function focus(p, zoom = true) { camera.x = S.xOf(p) + .5; camera.y = S.yOf(p) + .5; if (zoom) camera.scale = Math.max(camera.scale,Math.min(17,camera.fit*2.75)); updateHints(); }
  function local(event) { const rect = map.getBoundingClientRect(); return { x: event.clientX - rect.left, y: event.clientY - rect.top }; }
  function atScreen(x, y) { return { x: camera.x + (x - viewport.width / 2) / camera.scale, y: camera.y + (y - viewport.height / 2) / camera.scale }; }
  function tileAt(x,y) { const point = atScreen(x,y); return point.x < 0 || point.y < 0 || point.x >= WIDTH || point.y >= HEIGHT ? -1 : S.index(Math.floor(point.x),Math.floor(point.y)); }
  function zoomAt(factor, x = viewport.width / 2, y = viewport.height / 2) {
    const before = atScreen(x,y);
    camera.scale = Math.max(camera.fit * .8, Math.min(38,camera.scale * factor));
    const after = atScreen(x,y);
    camera.x += before.x - after.x; camera.y += before.y - after.y;
  }

  function shapeBuilding(ctx, building, color) {
    const x = S.xOf(building.p) * P, y = S.yOf(building.p) * P;
    if (building.type === 'quarry') {
      pixel(ctx,x-1,y-1,10,10,'#555b51'); pixel(ctx,x,y,8,8,'#9d9c83');
      pixel(ctx,x+2,y+1,6,2,'#c4bd9b'); pixel(ctx,x+1,y+4,6,2,'#6a7164'); pixel(ctx,x+3,y+6,5,2,'#c4bd9b');
      return;
    }
    if (building.type === 'workshop') {
      pixel(ctx,x-2,y+2,12,7,'#786149'); pixel(ctx,x-2,y,12,3,'#a47855');
      pixel(ctx,x,y-2,9,2,'#d69b67'); pixel(ctx,x+4,y+4,5,2,'#414943'); pixel(ctx,x+6,y+6,2,2,'#ccc0a0');
      return;
    }
    if (building.type === 'field') {
      pixel(ctx,x-2,y-1,12,10,'#504a31'); pixel(ctx,x-1,y,10,8,'#786443');
      for (let line = 0; line < 3; line++) {
        pixel(ctx,x,y+line*3,8,1,building.crop >= 3 ? '#d5ab55' : '#a7965c');
        if (building.crop >= 2) pixel(ctx,x+1+line,y+line*3+1,4,1,'#9c9b54');
      }
      return;
    }
    pixel(ctx,x-2,y+6,13,4,'#384130');
    if (building.type === 'tent') {
      pixel(ctx,x-1,y+4,10,5,'#aa9163'); pixel(ctx,x+1,y+2,7,6,'#ddba7d');
      pixel(ctx,x+2,y,5,3,'#e1c996'); pixel(ctx,x+3,y-1,3,3,'#e7d2a2');
      pixel(ctx,x+4,y+4,3,5,'#68543c'); pixel(ctx,x+3,y+3,1,5,'#f0d3a0');
      return;
    }
    pixel(ctx,x-1,y+2,10,7,'#b08c5b'); pixel(ctx,x+1,y+3,6,6,'#d3ad75');
    pixel(ctx,x-2,y,13,3,'#624636'); pixel(ctx,x,y-2,9,3,'#ac7450');
    pixel(ctx,x+2,y-3,6,3,'#c88b5b'); pixel(ctx,x+4,y+5,3,4,'#634a33');
    pixel(ctx,x+7,y+3,2,2,color);
  }

  function circle(ctx,x,y,r,color,stroke = false) {
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);
    if (stroke) { ctx.strokeStyle = color;ctx.stroke(); } else { ctx.fillStyle = color;ctx.fill(); }
  }

  function drawWorld(now) {
    if (!terrain || !viewport.width) return;
    const ctx = context, ratio = viewport.ratio;
    const xOffset = viewport.width / 2 - camera.x * camera.scale, yOffset = viewport.height / 2 - camera.y * camera.scale;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    pixel(ctx,0,0,viewport.width,viewport.height,'#285f6a');
    ctx.save(); ctx.translate(xOffset,yOffset); ctx.scale(camera.scale / P,camera.scale / P);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(terrain,0,0);
    for (const p of world.map.deposits) {
      const iron = world.map.resource[p] === S.RESOURCE.iron;
      if (world.map.stock[p] < .65 || iron && !world.ironRevealed) continue;
      const x = S.xOf(p)*P, y = S.yOf(p)*P;
      pixel(ctx,x+1,y+5,6,2,'#444c3d');
      pixel(ctx,x+2,y+3,4,3,iron?'#9b6857':'#a5a590');
      pixel(ctx,x+3,y+2,2,2,iron?'#e69c78':'#c4c3a4');
    }
    const labels = [], highlights = [];
    leaderPins = [];
    for (const camp of world.camps) {
      const residents = S.members(world,camp);
      if (!residents.length) continue;
      const x = S.xOf(camp.p) * P + P/2, y = S.yOf(camp.p) * P + P/2, color = tribeColor(camp.tribe);
      const radius = Math.max(2.8,Math.min(9,Math.sqrt(residents.length) + camp.buildings.length * .3));
      if (showBounds && camp.formed) {
        ctx.globalAlpha = .16; circle(ctx,x,y,radius*P,color); ctx.globalAlpha = .45;
        ctx.lineWidth = 1.05; ctx.setLineDash([3,5]); circle(ctx,x,y,radius*P,color,true); ctx.setLineDash([]); ctx.globalAlpha = 1;
      }
      for(const building of camp.buildings) shapeBuilding(ctx,building,color);
      if (camp.project) {
        const bx = S.xOf(camp.project.p)*P, by = S.yOf(camp.project.p)*P;
        pixel(ctx,bx,by+3,8,1,'#ddc78a'); pixel(ctx,bx,by+6,8,1,'#ddc78a');
        pixel(ctx,bx+1,by+1,1,7,'#7e5d3f');pixel(ctx,bx+6,by+1,1,7,'#7e5d3f');
      }
      pixel(ctx,x-3,y+2,6,2,'#4a4732'); pixel(ctx,x-2,y,4,3,'#b17447');
      pixel(ctx,x-1,y-2,2,3,Math.floor(now/150)%3 ? '#e8b558' : '#f5d178');
      if (camera.scale > 8) { ctx.globalAlpha=.35;pixel(ctx,x,y-6-Math.floor(now/240)%3,2,2,'#e0dcb1');ctx.globalAlpha=1; }
      labels.push({x:x/P, y:y/P-1, text:campLabel(camp), color, active:selected?.kind==='camp' && selected.id===camp.id, seats:residents.length, level:camp.formed?S.tribeOf(world,camp).level:null});
    }
    const alpha = speed === 0 ? 1 : Math.min(1,accumulator / (TICK_INTERVAL / speed));
    const lastX = (xOffset + WIDTH*camera.scale), lastY = (yOffset + HEIGHT*camera.scale);
    for(const unit of world.units) {
      if (!unit.alive) continue;
      const x = ((1-alpha)*S.xOf(unit.previous) + alpha*S.xOf(unit.p)) * P;
      const y = ((1-alpha)*S.yOf(unit.previous) + alpha*S.yOf(unit.p)) * P;
      const camp = S.reportCamp(world,unit.camp), color = camp ? tribeColor(camp.tribe) : '#f2e2b1';
      pixel(ctx,x+1,y+6,6,2,'#354431');
      const child = S.ageOf(world,unit)<10;
      pixel(ctx,x+2,y+3+(child?1:0),4,4-(child?1:0),color);
      pixel(ctx,x+3,y+1+(child?1:0),2,3,'#efc69c');
      pixel(ctx,x+2,y+1+(child?1:0),3,1,'#46362d');
      if (unit.cargo || unit.task?.materials) {
        const bundles = ['#a87749','#ead46e','#a87749','#bbb9a6','#df8f6c'];
        pixel(ctx,x+6,y+4,2,3,bundles[unit.cargoKind]);
      }
      if (unit.hungry >= 3) pixel(ctx,x+5,y-1,2,2,'#f29d79');
      const active = selected?.kind==='unit' && selected.id===unit.id;
      if (unit.card.tier >= 2 || active) highlights.push({x:x/P+.5,y:y/P+.5,tier:unit.card.tier,active});
      if (camp?.leader === unit.id) leaderPins.push({ x: xOffset+(x/P+.5)*camera.scale+4, y: yOffset+(y/P+.5)*camera.scale-Math.max(14,camera.scale*.64), id:unit.id, color });
    }
    if (hover >= 0 && selectedCard !== null) {
      const x=S.xOf(hover)*P,y=S.yOf(hover)*P;
      const valid = S.isWalkable(world.map,hover) && world.map.tiles[hover]!==S.T.ford;
      ctx.globalAlpha=.33;pixel(ctx,x,y,P,P,valid?'#f9d78f':'#f87467');ctx.globalAlpha=1;
      ctx.lineWidth=1.25;ctx.strokeStyle=valid?'#ffdf90':'#f88a7c';ctx.strokeRect(x+.6,y+.6,P-1.2,P-1.2);
    }
    ctx.restore();
    for(const unit of highlights) {
      const x=xOffset+unit.x*camera.scale,y=yOffset+unit.y*camera.scale;
      ctx.lineWidth=unit.active?1.7:1.1;circle(ctx,x,y,unit.active?Math.max(8,camera.scale*.61):Math.max(3.6,camera.scale*.4),rankColors[unit.tier],true);
    }
    const used=[];
    for (const label of labels) {
      const x=xOffset+label.x*camera.scale,y=yOffset+label.y*camera.scale;
      if (x<0 || y<8 || x>viewport.width || y>viewport.height || x>lastX || y>lastY) continue;
      const text=label.text+(label.level?` · ${label.level}级`:'')+(camera.scale>9?` · ${label.seats}人`:'');
      ctx.font=`600 ${camera.scale>9?13:11}px "Microsoft YaHei UI", sans-serif`;ctx.textBaseline='middle';
      const width=ctx.measureText(text).width+13;
      if (!label.active && used.some(other=>Math.abs(x-other.x)<(width+other.w)/2 && Math.abs(y-other.y)<20)) continue;
      used.push({x,y,w:width});
      pixel(ctx,Math.round(x-width/2),Math.round(y-17),width,18,label.active?'#4b4935':'#20352ae9');
      pixel(ctx,Math.round(x-width/2),Math.round(y-17),2,18,label.color);
      ctx.fillStyle='#f0e3b8';ctx.textAlign='center';ctx.fillText(text,x,y-8);
    }
    for (const pin of leaderPins) {
      const x = Math.round(pin.x), y = Math.round(pin.y);
      pixel(ctx,x-5,y-7,13,13,'#222b23');
      pixel(ctx,x-4,y-6,2,13,'#ffe2a2');
      pixel(ctx,x-2,y-6,9,8,'#ffe2a2');
      pixel(ctx,x-1,y-5,7,6,pin.color);
      pixel(ctx,x+1,y-3,3,2,'#573b29');
    }
  }

  function face(canvas, card) {
    const ctx=canvas.getContext('2d');canvas.width=18;canvas.height=18;
    const skin=['#eac2a0','#dba985','#ca986e','#deb792','#f0c9a7'][card.portrait%5];
    const dark=['#392e28','#3d352b','#4d3829','#332d2b'][card.portrait%4];
    const cloth=['#786b54','#557a66','#4c696f','#7e674a','#8a6464'][card.portrait%5];
    pixel(ctx,0,0,18,18,'#38483c');pixel(ctx,13,2,5,1,'#898461');pixel(ctx,1,14,4,1,'#68745b');
    pixel(ctx,2,15,14,3,cloth);pixel(ctx,4,13,10,4,cloth);pixel(ctx,7,12,4,4,skin);
    pixel(ctx,4,4,10,9,dark);pixel(ctx,5,6,8,7,skin);pixel(ctx,6,11,6,3,skin);
    pixel(ctx,5,4,8,3,dark);pixel(ctx,6,3,5,2,dark);
    pixel(ctx,6,8,2,1,'#49382f');pixel(ctx,10,8,2,1,'#49382f');pixel(ctx,8,11,2,1,'#a66d56');
    if(card.sex==='女'){pixel(ctx,4,7,1,7,dark);pixel(ctx,13,7,1,7,dark);}
    if(card.tier>=2){pixel(ctx,7,3,4,1,rankColors[card.tier]);pixel(ctx,9,2,1,1,rankColors[card.tier]);}
    pixel(ctx,3,16,3,1,'#b59a6b');pixel(ctx,12,16,3,1,'#b59a6b');
  }

  function renderHand() {
    const hand=$('hand'), scroll=hand.scrollLeft;
    hand.replaceChildren();
    hand.classList.toggle('is-empty',world.cards.length===0);
    $('hand-count').textContent=`${world.cards.length} 张`;
    $('clear-placement').hidden=selectedCard===null;
    if(!world.cards.length) hand.append(element('<p>从人物卡池抽卡，选一张投入山河。</p>'));
    for(const card of world.cards) {
      const rank=S.tiers[card.tier];
      const item=element(`<button class="card rank-${rank}${card.id===selectedCard?' selected':''}" type="button" aria-label="${esc(card.name)}，${rank}，${card.sex}，选择投放" aria-pressed="${card.id===selectedCard}"><canvas class="face" aria-hidden="true"></canvas><div><span class="rank">${rank}</span><strong>${esc(card.name)}</strong><small>${card.sex} · 18 岁</small></div><div class="card-skill">${esc(card.skills[0] ?? `擅长 ${S.stats[card.base.indexOf(Math.max(...card.base))]}`)}</div></button>`);
      item.addEventListener('click',()=>{selectedCard=selectedCard===card.id?null:card.id;renderHand();updateHints();});
      hand.append(item);face(item.querySelector('canvas'),card);
    }
    hand.scrollLeft=scroll;
  }

  function showUnit(id, center = false) {
    const unit=S.personAt(world,Number(id));if(!unit)return;
    cancel(false);selected={kind:'unit',id:unit.id};setTab('observe');
    if(center)focus(unit.p);
  }

  function showCamp(id, center = false) {
    const camp=S.reportCamp(world,Number(id));if(!camp)return;
    cancel(false);selected={kind:'camp',id:camp.id};setTab('observe');
    if(center)focus(camp.p);
  }

  function backLink() { return '<button class="world-back" data-action="world">世界概况</button>'; }
  function campButton(camp) {
    const level = camp.formed ? `部落 ${S.tribeOf(world,camp).level} 级 · ` : '';
    return `<button class="settle-row" data-camp="${camp.id}"><i style="--tribe:${tribeColor(camp.tribe)}"></i>${esc(campLabel(camp))}<small>${level}${S.members(world,camp).length} 人</small></button>`;
  }

  function observeWorld() {
    const camps=world.camps.filter(camp=>S.members(world,camp).length);
    const watched=world.units.filter(unit=>unit.alive && unit.card.tier>=2);
    const goals=S.milestonesFor(world);
    return `<section class="side-section"><h2 class="overview-title">世界概况</h2><div class="hud-figure"><article><strong>${countAlive()}</strong><span>人口</span></article><article><strong>${camps.filter(c=>c.formed).length}</strong><span>聚落</span></article><article><strong>${world.milestones.births}</strong><span>自然出生</span></article></div><h3>下一次升级</h3>${goals.length?`<ul class="goals">${goals.map(goal=>`<li class="${goal.passed?'done':''}"><i aria-hidden="true">${goal.passed?'✓':'○'}</i>${esc(goal.label)}</li>`).join('')}</ul>`:'<p class="quiet">世界已达 12 级。</p>'}</section>
    <section class="side-section"><h3>聚落与营地</h3>${camps.length?camps.map(campButton).join(''):'<p class="quiet">山河上还没有居民。</p>'}${camps.length?'<p class="quiet">安居看连续天数，至少八成居民有床、储粮够一天半。</p>':''}</section>
    <section class="side-section"><h3>人物观察 · SR 以上</h3>${watched.length?watched.map(unit=>`<button class="watch-row rank-${S.tiers[unit.card.tier]}" data-person="${unit.id}"><b style="color:var(--rank)">${S.tiers[unit.card.tier]}</b>${esc(unit.card.name)}<small>${esc(S.describe(unit))}</small></button>`).join(''):'<p class="quiet">地图上的人物可随时点选查看。</p>'}</section>`;
  }

  function observeUnit(unit) {
    const card=unit.card,camp=S.reportCamp(world,unit.camp),advisor=S.support(world,unit);
    const parent=unit.parents?.map(id=>S.personAt(world,id)).filter(Boolean)??[];
    const spouse=S.personAt(world,unit.spouse);
    const condition=card.skills.includes('孤军冒进')?`<p class="condition">${advisor?`参谋在附近 · ${esc(advisor.card.name)}`:'孤军冒进生效 · 回复速度减半'}</p>`:'';
    const title = S.leaderOf(world,camp)?.id === unit.id ? `<span class="leader-badge">${S.tribeOf(world,camp).seat === camp.id ? '部落首领' : '聚落首领'}</span>` : '';
    return `${backLink()}<div class="portrait-head rank-${S.tiers[card.tier]}"><canvas class="face" aria-hidden="true" data-face="${unit.id}"></canvas><div><h2>${esc(card.name)}${title}</h2><p><b style="color:var(--rank)">${S.tiers[card.tier]}</b> · ${card.sex} · ${S.ageOf(world,unit)} 岁</p></div></div>
    <div class="action-line">${esc(S.describe(unit))} · ${camp?esc(campLabel(camp)):'未定居'}${unit.hungry>=3?' · 饥饿':''}</div>
    <section class="side-section"><dl class="statlist"><div><dt>生命</dt><dd>${number(Math.max(0,unit.hp),0)} / ${unit.maxHp}</dd></div><div><dt>声望</dt><dd>${number(unit.renown)}</dd></div>${S.stats.map((label,i)=>`<div><dt>${label}</dt><dd>${number(unit.attrs[i])} <small>/ ${card.caps[i]}</small></dd></div>`).join('')}</dl></section>
    <section class="side-section"><h3>能力天赋</h3>${card.skills.length?`<div class="chips">${card.skills.map(skill=>`<span class="ability" title="${esc(S.talentText[skill]??skill)}">${esc(skill)}</span>`).join('')}</div>`:'<p class="quiet">无</p>'}${condition}<h3 style="margin-top:9px">性格</h3><div class="chips">${card.temper.map(trait=>`<span>${esc(trait)}</span>`).join('')}</div></section>
    <section class="side-section"><h3>${parent.length?'自然出生':'玩家投放'}</h3>${parent.map(person=>`<button class="locate" data-person="${person.id}">${esc(person.card.name)}</button>`).join(' ')}${spouse?`<p class="quiet" style="margin-top:5px">伴侣 <button class="locate" data-person="${spouse.id}">${esc(spouse.card.name)}</button></p>`:''}</section>`;
  }

  function observeCamp(camp) {
    const people=S.members(world,camp),beds=S.beds(world,camp), leader=S.leaderOf(world,camp);
    const tribe=S.tribeOf(world,camp);
    const goals=S.upgradeChecks(world,camp,people);
    const insight=S.industryHint(world,camp);
    const limits=S.buildingLimits[tribe.level];
    const project=camp.project;
    const status=camp.low?'居民正在优先补粮':project?`正在建${S.structures[project.type].name} · ${Math.round(project.progress / S.structures[project.type].work * 100)}%`:!camp.formed?'居民正在寻找并运回资源':beds<=people.length?'床位已满':'居民照常采集与耕作';
    return `${backLink()}<h2 class="overview-title">${esc(campLabel(camp))}${camp.formed?`<span class="leader-badge">部落 ${tribe.level} 级</span>`:''}</h2>${leader?`<button class="locate leader-link" data-person="${leader.id}">首领 · ${esc(leader.card.name)}</button>`:''}<div class="action-line">${status}</div>
    <div class="hud-figure"><article><strong>${people.length}</strong><span>居民</span></article><article><strong>${beds}</strong><span>床位</span></article><article><strong>${number(camp.store.food)}</strong><span>余粮</span></article></div>
    <section class="side-section"><h3>上一日的粮食账</h3><dl class="camp-ledger"><dt>实际带回</dt><dd>+${number(camp.last.gain)}</dd><dt>日常消耗</dt><dd>${number(camp.last.usual)}</dd><dt>在外额外消耗</dt><dd>${number(camp.last.extra)}</dd><dt>木料库存</dt><dd>${number(camp.store.wood)}</dd><dt>连续安居</dt><dd>${camp.stableDays} 日</dd></dl></section>
    ${goals.length?`<section class="side-section"><h3>升到部落 ${tribe.level+1} 级</h3><ul class="goals">${goals.map(goal=>`<li class="${goal.passed?'done':''}"><i aria-hidden="true">${goal.passed?'✓':'○'}</i>${esc(goal.label)}</li>`).join('')}</ul></section>`:''}
    <section class="side-section"><h3>建筑与物资</h3><dl class="camp-ledger">${Object.entries(limits).map(([type, max])=>{
      const count=camp.buildings.filter(building=>building.type===type).length;
      return `<dt>${S.structures[type].name}</dt><dd>${count>max?`${count} · 建造上限 ${max}`:`${count} / ${max}`}</dd>`;
    }).join('')}<dt>石头</dt><dd>${number(camp.store.stone)}</dd><dt>石器</dt><dd>${camp.store.tools}</dd><dt>铁矿石</dt><dd>${number(camp.store.iron)}</dd></dl>${insight?`<p class="quiet">${insight}</p>`:''}</section>
    <section class="side-section"><h3>居民</h3><div class="people-list">${people.map(unit=>`<button class="watch-row" data-person="${unit.id}">${esc(unit.card.name)}${unit.id===leader?.id?'<span class="leader-badge">首领</span>':''}<small>${esc(S.describe(unit))}</small></button>`).join('')}</div></section>`;
  }

  function renderSide() {
    const side=$('side-content');
    const oldScroll=side.scrollTop, focused=side.contains(document.activeElement)?document.activeElement.dataset:null;
    const listScroll=side.querySelector('.people-list')?.scrollTop ?? 0;
    if(tab==='events') {
      side.innerHTML=world.events.length?world.events.map((event,i)=>`<button class="event-row" data-event="${i}" data-kind="${esc(event.type)}"${event.at===null?' disabled':''}><time>${dateFor(event.tick)}</time><span>${esc(event.message)}</span></button>`).join(''):'<p class="quiet">人物投放后，世界中的重要变化会记在这里。</p>';
    } else {
      const unit=selected?.kind==='unit' ? S.personAt(world,selected.id):null;
      const camp=selected?.kind==='camp' ? S.reportCamp(world,selected.id):null;
      side.innerHTML=unit?observeUnit(unit):camp?observeCamp(camp):observeWorld();
      const portrait=side.querySelector('[data-face]');if(portrait&&unit)face(portrait,unit.card);
      const people=side.querySelector('.people-list');if(people)people.scrollTop=listScroll;
    }
    side.scrollTop=oldScroll;
    if(focused) {
      const key=Object.keys(focused)[0];
      if(key) [...side.querySelectorAll('button')].find(btn=>btn.dataset[key]===focused[key])?.focus({preventScroll:true});
    }
  }

  function setTab(value) {
    tab=value;
    for(const option of ['observe','events']) {
      $(`tab-${option}`).classList.toggle('active',value===option);
      $(`tab-${option}`).setAttribute('aria-pressed',String(value===option));
    }
    $('side-content').scrollTop=0;
    renderSide();
  }

  function renderHeader() {
    const goals=S.milestonesFor(world);
    const passed=goals.filter(goal=>goal.passed).length;
    $('date').textContent=dateFor(world.tick);
    $('level').textContent=`世界 ${world.level} 级`;
    $('era').textContent=world.level===1?'荒野':world.level===2?'初居':world.level<5?'聚落兴起':world.level<12?'文明生长':'山河繁盛';
    $('level-next').textContent=goals.find(goal=>!goal.passed)?.label??'世界已繁盛';
    $('progress-bar').style.width=`${goals.length?100*passed/goals.length:100}%`;
    $('map-stat').textContent=`${countAlive()} 人 · ${world.camps.filter(camp=>camp.formed && S.members(world,camp).length).length} 聚落`;
    renderTickets();
  }

  function renderTickets() {
    const available = world.tickets + profile.balance;
    $('tickets').textContent=available;
    $('draw-one').disabled=available < 1;
    $('draw-five').disabled=available < 5;
    $('draw-ten').disabled=available < 10;
    $('rewards').classList.toggle('claimable', profile.dailyDate < R.today(Date.now()) || world.packs.length > 0);
  }

  function changeSpeed(value) {
    speed=value;accumulator=0;
    document.querySelectorAll('[data-speed]').forEach(button=>{const active=Number(button.dataset.speed)===value;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
  }

  function updateHints() {
    const card=world.cards.find(item=>item.id===selectedCard);
    map.classList.toggle('placing',Boolean(card));
    $('map-hint').textContent=card?`投放 ${card.name} · 点击可通行陆地，Esc 取消`:
      countAlive()?'滚轮缩放 · 点击金旗查看首领':world.cards.length?'选一张人物卡，再点击地图落点。':'抽取人物后，选一张卡落在可通行的陆地。';
    const kind = world.map.resource[hover];
    const feature = kind === S.RESOURCE.stone && world.map.stock[hover] >= .65 ? '地表石头' :
      kind === S.RESOURCE.iron && world.ironRevealed && world.map.stock[hover] >= .65 ? '铁矿' : terrainLabels[world.map.tiles[hover]];
    $('map-coordinates').textContent=hover<0?`${Math.round(camera.scale/camera.fit*100)}%`:`${feature} · ${S.xOf(hover)},${S.yOf(hover)}`;
  }

  function cancel(render = true) {
    if(selectedCard===null)return;
    selectedCard=null;
    renderHand();updateHints();
    if(render)map.focus({preventScroll:true});
  }

  async function drawCards(count) {
    let drawn = [];
    await updateRecord(record => {
      if (!sameWorld(record) || world.tickets + record.rewards.balance < count) return false;
      const welcome = world.tickets;
      drawn = S.draw(world, count, record.rewards.balance);
      record.rewards.balance -= Math.max(0, drawn.length - welcome);
      return checkpoint(record);
    });
    if (!drawn.length) { renderTickets(); return; }
    const best=drawn.reduce((a,b)=>a.tier>=b.tier?a:b);
    notification(drawn.length===1?`抽到 ${S.tiers[best.tier]} · ${best.name}`:`抽到 ${drawn.length} 张人物卡 · 最高 ${S.tiers[best.tier]}`);
    renderHand();$('hand').scrollLeft=$('hand').scrollWidth;renderHeader();updateHints();
  }

  async function mapAction(p, point = null) {
    if (point && selectedCard === null) {
      const pin = leaderPins.find(marker => Math.abs(point.x-marker.x) <= 8 && Math.abs(point.y-marker.y) <= 8);
      if (pin) { showUnit(pin.id); return; }
    }
    if(p<0)return;
    if(selectedCard!==null) {
      const first=world.units.length===0;
      const cardId = selectedCard;
      let unit, synced = true;
      await updateRecord(record => {
        synced = sameWorld(record);
        if (!synced) return false;
        unit = S.deploy(world,cardId,p);
        return Boolean(unit) && checkpoint(record);
      });
      if(!unit){if(synced)notification('请选择可落脚的陆地。');return;}
      selectedCard=world.cards[0]?.id??null;
      selected={kind:'unit',id:unit.id};setTab('observe');
      if(first && speed===0)changeSpeed(1);
      notification(`${unit.card.name}已投放。`);renderHand();renderHeader();updateHints();return;
    }
    const nearCamp=world.camps.find(camp=>S.members(world,camp).length && S.distance(camp.p,p)<1.05);
    const unit=world.units.filter(other=>other.alive && S.distance(other.p,p)<1.34).sort((a,b)=>S.distance(a.p,p)-S.distance(b.p,p)||b.card.tier-a.card.tier)[0];
    if(unit && unit.p===p){showUnit(unit.id);return;}
    if(nearCamp){showCamp(nearCamp.id);return;}
    const buildingCamp=world.camps.find(camp=>camp.buildings.some(building=>building.p===p)||camp.project?.p===p);
    if(buildingCamp){showCamp(buildingCamp.id);return;}
    if(unit){showUnit(unit.id);return;}
    selected=null;setTab('observe');
  }

  function dialog(title, body) {
    const modal=$('dialog');$('dialog-title').textContent=title;$('dialog-body').innerHTML=body;
    if(!modal.open)modal.showModal();
  }

  function odds() {
    const values=S.rarityFor(world.level);
    dialog(`世界 ${world.level} 级 · 人物卡池`, `<table class="odds-table"><thead><tr><th scope="col">稀有度</th><th scope="col">单张概率</th></tr></thead><tbody>${values.map((value,i)=>`<tr class="rank-${S.tiers[i]}"><td><strong>${S.tiers[i]}</strong></td><td>${value?`${value/100}%`:i===3?'世界 3 级解锁':'世界 5 级解锁'}</td></tr>`).join('')}</tbody></table><p class="quiet">世界发展会提高获得稀有角色的机会。自然出生使用同一人物池，概率另受父母稀有度影响。</p>`);
  }

  function rewardTime(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    return `${Math.floor(seconds/60)} 分 ${String(seconds % 60).padStart(2,'0')} 秒`;
  }

  function renderRewards() {
    if (!$('daily-claim')) return;
    const claimed = profile.dailyDate >= R.today(Date.now());
    $('daily-claim').disabled = claimed;
    $('daily-claim').textContent = claimed ? '今日已签到' : '签到领 10 抽';
    $('welcome-balance').textContent = `${world.tickets} 抽`;
    $('account-balance').textContent = `${profile.balance} 抽`;
    $('world-packs').hidden = !world.packs.length;
    if (world.packs.length) $('open-world-pack').textContent = `打开世界 ${world.packs[0].level} 级卡包 · ${world.packs[0].count} 张`;
    const earned = Math.floor(profile.onlineMs / R.STEP);
    $('online-progress').value = profile.onlineMs / R.MINUTE;
    $('online-clock').textContent = `${rewardTime(profile.onlineMs)} / 100 分钟`;
    $('online-next').textContent = earned === 10 ? '活动已完成，累计获得 50 抽。' : `已获得 ${earned*5} 抽 · 下次奖励在 ${(earned+1)*10} 分钟到账`;
  }

  function openRewards() {
    dialog('抽卡奖励', '<div class="reward-wallet"><div><span>本世界开荒抽数</span><strong id="welcome-balance"></strong></div><div><span>本机档案抽数</span><strong id="account-balance"></strong></div></div><section class="reward-section" id="world-packs" hidden><h3>世界发展奖励</h3><button class="primary dialog-action" id="open-world-pack"></button></section><section class="reward-section"><h3>每日签到</h3><p class="quiet">北京时间每日 00:00 刷新，领取一次十连。</p><button class="primary dialog-action" id="daily-claim"></button></section><section class="reward-section"><h3>一次性在线活动</h3><p class="quiet">前台累计停留，每 10 分钟自动到账 5 抽，持续到 100 分钟。</p><progress id="online-progress" max="100" aria-label="在线活动进度"></progress><p class="quiet" id="online-clock"></p><p class="quiet" id="online-next"></p></section>');
    renderRewards();
    $('daily-claim').addEventListener('click',async () => {
      let bonus = 0;
      await updateRecord(record => { bonus = R.claim(record.rewards, Date.now()); return bonus > 0; });
      renderTickets();renderRewards();
      if(bonus)notification('每日签到 · 获得 10 抽。');
    });
    $('open-world-pack').addEventListener('click',async () => {
      let cards = [];
      await updateRecord(record => {
        if (!sameWorld(record)) return false;
        cards = S.openPack(world);
        return Boolean(cards.length) && checkpoint(record);
      });
      if (!cards.length) return;
      $('dialog').close();renderHand();renderHeader();updateHints();
      notification(`世界发展卡包 · 获得 ${cards.length} 张人物卡。`);
    });
  }

  function refreshWorld() {
    selected=null;selectedCard=null;hover=-1;
    changeSpeed(0);paintTerrain();fit();renderHand();renderHeader();setTab('observe');updateHints();
  }

  function settings() {
    dialog('存档与设置', '<p class="quiet">当前世界保存在本机浏览器。单击「保存世界」也可立即写入。</p><button class="dialog-action" id="save-now">保存世界</button><button class="dialog-action" id="new-world">新建自然世界</button>');
    $('save-now').addEventListener('click',async()=>notification(await save()?'世界已保存。':'浏览器存档不可用。'));
    $('new-world').addEventListener('click',()=>{
      dialog('新建自然世界', '<p class="quiet">新世界有 30 次开荒抽卡机会。当前世界的手牌、居民和进度将被替换，每日签到和在线活动记录属于本机档案。</p><button class="dialog-action primary" id="confirm-world">确认新建</button>');
      $('confirm-world').addEventListener('click',async()=>{
        let created = false;
        await updateRecord(record => {
          if (!sameWorld(record)) return false;
          world=S.create(Math.floor(Math.random()*2000000000)+1);
          created = true;
          return checkpoint(record);
        });
        if (created) { refreshWorld();$('dialog').close();notification('新世界 · 30 次开荒抽卡机会。'); }
      });
    });
  }

  function frame(now) {
    const elapsed=lastFrame?Math.min(72,now-lastFrame):0;lastFrame=now;
    if(speed && world.units.length) {
      const step=TICK_INTERVAL/speed;
      accumulator+=elapsed;
      let steps=0;while(accumulator>=step && steps<5){S.advance(world);accumulator-=step;steps++;}
    }
    if(now-lastStatus>490) {renderHeader();if(speed || lastStatus===0)renderSide();lastStatus=now;}
    if(speed && now-lastSave>2800){save();lastSave=now;}
    drawWorld(now);requestAnimationFrame(frame);
  }

  $('side-content').addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.action==='world'){selected=null;setTab('observe');}
    if(button.dataset.person)showUnit(button.dataset.person,true);
    if(button.dataset.camp)showCamp(button.dataset.camp,true);
    if(button.dataset.event!==undefined){const item=world.events[Number(button.dataset.event)];if(item?.at!==null){focus(item.at);if(item.unit)showUnit(item.unit);}}
  });
  $('tab-observe').addEventListener('click',()=>setTab('observe'));
  $('tab-events').addEventListener('click',()=>setTab('events'));
  $('draw-one').addEventListener('click',()=>drawCards(1));
  $('draw-five').addEventListener('click',()=>drawCards(5));
  $('draw-ten').addEventListener('click',()=>drawCards(10));
  $('rewards').addEventListener('click',openRewards);
  $('clear-placement').addEventListener('click',()=>cancel());
  $('odds').addEventListener('click',odds);
  $('settings').addEventListener('click',settings);
  document.querySelectorAll('[data-speed]').forEach(button=>button.addEventListener('click',()=>changeSpeed(Number(button.dataset.speed))));
  $('zoom-in').addEventListener('click',()=>{zoomAt(1.35);updateHints();});
  $('zoom-out').addEventListener('click',()=>{zoomAt(1/1.35);updateHints();});
  $('zoom-fit').addEventListener('click',()=>{fit();updateHints();});
  $('terrain').addEventListener('click',event=>{showBounds=!showBounds;event.currentTarget.setAttribute('aria-pressed',String(showBounds));});
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) { sampleOnline(true);save(); }
    else { visibleSince=performance.now();sampleOnline(); }
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('dialog').open)cancel();});
  map.addEventListener('wheel',event=>{event.preventDefault();const pos=local(event);zoomAt(event.deltaY<0?1.18:1/1.18,pos.x,pos.y);hover=tileAt(pos.x,pos.y);updateHints();},{passive:false});
  map.addEventListener('pointerdown',event=>{if(event.button!==0)return;const pos=local(event);pointer={...pos,centerX:camera.x,centerY:camera.y,active:false};map.setPointerCapture(event.pointerId);});
  map.addEventListener('pointermove',event=>{
    const pos=local(event);
    if(pointer){if(!pointer.active&&Math.hypot(pos.x-pointer.x,pos.y-pointer.y)>5){pointer.active=true;map.classList.add('dragging');}
      if(pointer.active){camera.x=Math.max(-12,Math.min(WIDTH+12,pointer.centerX-(pos.x-pointer.x)/camera.scale));camera.y=Math.max(-12,Math.min(HEIGHT+12,pointer.centerY-(pos.y-pointer.y)/camera.scale));}}
    hover=tileAt(pos.x,pos.y);updateHints();
  });
  map.addEventListener('pointerup',event=>{if(!pointer)return;const pos=local(event);if(!pointer.active)mapAction(tileAt(pos.x,pos.y),pos);pointer=null;map.classList.remove('dragging');});
  map.addEventListener('pointercancel',()=>{pointer=null;map.classList.remove('dragging');});
  map.addEventListener('pointerleave',()=>{hover=-1;updateHints();});
  map.addEventListener('keydown',event=>{
    const deltas={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(deltas[event.key]){event.preventDefault();const old=hover>=0?hover:S.index(Math.floor(camera.x),Math.floor(camera.y));const [dx,dy]=deltas[event.key];hover=S.index(Math.max(0,Math.min(WIDTH-1,S.xOf(old)+dx)),Math.max(0,Math.min(HEIGHT-1,S.yOf(old)+dy)));updateHints();}
    if(event.key==='Enter'){event.preventDefault();mapAction(hover);}
  });

  paintTerrain();resize();fit();new ResizeObserver(resize).observe(map);
  changeSpeed(0);renderHand();renderHeader();setTab('observe');updateHints();sampleOnline();
  setInterval(sampleOnline,1000);requestAnimationFrame(frame);
})();
