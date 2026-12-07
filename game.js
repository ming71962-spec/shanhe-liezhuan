(function () {
  'use strict';
  const S = globalThis.Shanhe;
  const R = globalThis.ShanheRewards;
  const $ = id => document.getElementById(id);
  const map = $('map');
  const context = map.getContext('2d');
  const startScreen = $('start-screen');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const WIDTH = S.WIDTH, HEIGHT = S.HEIGHT, P = 8;
  const TICK_INTERVAL = 600;
  const wallAtOpen = Date.now(), browserAtOpen = performance.now();
  const gameNow = () => wallAtOpen + Math.floor(performance.now() - browserAtOpen);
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
  let rewardWorld = world, rewardTick = world.tick;
  let visibleSince = document.hidden ? null : performance.now();
  let speed = 0, selectedCard = null, selected = null, tab = 'observe', showBounds = true;
  let attackPicker = null;
  let following = false;
  let terrain, hover = -1, pointer = null, lastStatus = 0, lastSave = 0, toastTimer;
  let leaderPins = [];
  let visibleResidents = { world:null, poses:new Map() };
  let lastQuarrelSound = null;
  let viewport = { width: 0, height: 0, ratio: 1 }, camera = { x: WIDTH / 2, y: HEIGHT / 2, scale: 1, fit: 1 };
  let accumulator = 0, lastFrame = 0, lastClockMinute = -1;
  let starting = true, startOpened = performance.now(), playView = null;
  let menuScenes = [], sceneIndex = 0, previousShot = null;
  let menuRipples = [];
  const soundKey = 'shanhe-liezhuan-ui-sound';
  let soundEnabled = true, feedbackAudio = null, lastTickSound = -Infinity;
  try { soundEnabled = localStorage.getItem(soundKey) !== 'off'; } catch { /* Use the session preference. */ }

  function renderSound() {
    for (const id of ['start-sound','settings-sound']) {
      const button = $(id);
      if (!button) continue;
      button.setAttribute('aria-pressed',String(soundEnabled));
      button.querySelector('span').textContent = soundEnabled ? '开启' : '关闭';
    }
  }

  function createFeedbackAudio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return null;
    const audio = new Audio();
    const master = audio.createGain();
    master.gain.value = .2;
    master.connect(audio.destination);
    const noise = audio.createBuffer(1,Math.round(audio.sampleRate*.035),audio.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
    return { audio, master, noise };
  }

  function playFeedback(kind, gesture = false) {
    if (!soundEnabled || document.hidden) return;
    if (kind === 'tick' && performance.now()-lastTickSound < 85) return;
    if (!feedbackAudio && gesture) {
      try { feedbackAudio = createFeedbackAudio(); } catch { return; }
    }
    if (!feedbackAudio) return;
    const { audio, master, noise } = feedbackAudio;
    const play = () => {
      if (!soundEnabled || audio.state !== 'running') return;
      if (kind === 'tick' && performance.now()-lastTickSound < 85) return;
      if (kind === 'tick') lastTickSound=performance.now();
      const at = audio.currentTime, pitch = 2 ** ((Math.random()-.5)*.13);
      const tap = audio.createBufferSource(), filter = audio.createBiquadFilter(), touch = audio.createGain();
      const tick = kind === 'tick';
      const impact = kind === 'impact';
      const swish = kind === 'swish';
      const block = kind === 'block';
      tap.buffer=noise;
      tap.playbackRate.value=pitch;
      filter.type='bandpass';filter.frequency.value=(tick?2850:impact?1620:swish?720:block?2270:1050)*pitch;filter.Q.value=.85;
      touch.gain.setValueAtTime(tick?.29:impact?.48:swish?.19:.35,at);
      touch.gain.exponentialRampToValueAtTime(.001,at+.027);
      tap.connect(filter).connect(touch).connect(master);
      tap.start(at);tap.stop(at+.034);
      const body = audio.createOscillator(), envelope = audio.createGain();
      body.type=tick?'sine':'triangle';
      body.frequency.setValueAtTime((tick?980:impact?185:swish?135:block?392:244)*pitch,at);
      body.frequency.exponentialRampToValueAtTime((tick?650:impact?82:swish?72:block?238:137)*pitch,at+(tick?.024:.12));
      envelope.gain.setValueAtTime(.001,at);
      envelope.gain.exponentialRampToValueAtTime(tick?.11:swish?.085:.36,at+.008);
      envelope.gain.exponentialRampToValueAtTime(.001,at+(tick?.041:.165));
      body.connect(envelope).connect(master);
      body.start(at);body.stop(at+(tick?.045:.17));
    };
    if (audio.state === 'running') play();
    else if (gesture) audio.resume().then(play).catch(()=>{});
  }

  function toggleSound() {
    soundEnabled = !soundEnabled;
    if (feedbackAudio) feedbackAudio.master.gain.value = soundEnabled ? .2 : 0;
    try { localStorage.setItem(soundKey,soundEnabled?'on':'off'); } catch { /* Keep the session preference. */ }
    renderSound();
    if (soundEnabled) playFeedback('confirm',true);
  }

  function closestScenery(x, y, valid) {
    const target = S.index(x,y);
    let point = target, nearest = Infinity;
    for (let p=0;p<world.map.tiles.length;p++) {
      if (!valid(world.map.tiles[p])) continue;
      const distance = S.distance(target,p);
      if (distance < nearest) { point=p; nearest=distance; }
    }
    return point;
  }

  function menuDetails() {
    const occupied = world.units.length > 0 || world.cards.length > 0 || world.tick > 0;
    $('start-enter').textContent = occupied ? '继续生涯' : '生涯 · 进入山河';
    $('start-new').hidden = !occupied;
    $('start-session').hidden = !occupied;
    $('start-session-level').textContent = '世界 ' + world.level + ' 级';
    $('start-session-date').textContent = dateFor(world.tick);
    const site = world.camps.find(camp => camp.formed && S.members(world,camp).length);
    menuScenes = [
      { key:'valley', label:'河谷', point:closestScenery(56,50,tile=>tile===S.T.ford), zoom:1.62 },
      { key:'ridge', label:'山麓', point:closestScenery(82,27,tile=>tile===S.T.rock), zoom:1.74 },
      { key:'bay', label:'海湾', point:closestScenery(100,56,tile=>tile===S.T.sand), zoom:1.45 }
    ];
    if (site) menuScenes.unshift({ key:'camp', label:'聚落', title:campLabel(site), point:site.p, zoom:1.76 });
    const nav=$('start-views');
    nav.replaceChildren(...menuScenes.map((scene,index)=>{
      const button=document.createElement('button');
      button.type='button';button.dataset.scenery=index;button.textContent=scene.label;
      return button;
    }));
    sceneIndex=0;previousShot=null;startOpened=performance.now();
    renderScenery();
  }

  function renderScenery() {
    const scene=menuScenes[sceneIndex];
    startScreen.dataset.scene=scene.key;
    for (const button of $('start-views').children) button.setAttribute('aria-pressed',String(Number(button.dataset.scenery)===sceneIndex));
    $('start-region').textContent = scene.title ? '聚落' : '山河取景';
    $('start-place-name').textContent = scene.title ?? scene.label;
    $('start-status').textContent = S.xOf(scene.point) + ' · ' + S.yOf(scene.point);
  }

  function chooseScenery(index) {
    if (index===sceneIndex || !menuScenes[index]) return;
    previousShot={x:camera.x,y:camera.y,scale:camera.scale};
    startOpened=performance.now();
    sceneIndex=index;
    renderScenery();
  }

  function menuCamera(now) {
    const scene = menuScenes[sceneIndex];
    const phase = reducedMotion.matches ? 0 : 1 - Math.exp(-Math.max(0,now-startOpened)/6100);
    const cover = Math.max(viewport.width/WIDTH,viewport.height/HEIGHT);
    const scale = cover * (scene.zoom + phase * .18);
    const desktop = viewport.width > 690;
    const offset = desktop ? viewport.width/scale*.14 : 0;
    const edgeX=viewport.width/(2*scale), edgeY=viewport.height/(2*scale);
    const x=Math.max(edgeX,Math.min(WIDTH-edgeX,S.xOf(scene.point)-offset+phase*4.8));
    const y=Math.max(edgeY,Math.min(HEIGHT-edgeY,S.yOf(scene.point)+(desktop?0:9)-phase*3.5));
    if (previousShot && !reducedMotion.matches) {
      const blend=1-(1-Math.max(0,Math.min(1,(now-startOpened)/1000)))**3;
      camera.x=previousShot.x+(x-previousShot.x)*blend;
      camera.y=previousShot.y+(y-previousShot.y)*blend;
      camera.scale=previousShot.scale+(scale-previousShot.scale)*blend;
      if(blend<1)return;
    }
    previousShot=null;
    camera.x=x;camera.y=y;camera.scale=scale;
  }

  function enterWorld() {
    starting = false;
    startScreen.hidden = true;
    document.body.classList.remove('on-start');
    document.querySelector('.top').inert = false;
    document.querySelector('.layout').inert = false;
    resize();
    fit();
    if (playView) {
      camera.x=playView.x;camera.y=playView.y;camera.scale=camera.fit*playView.zoom;
      changeSpeed(playView.speed);
      playView=null;
    }
    renderHeader();renderSide();updateHints();
    drawWorld(performance.now());
    map.focus({preventScroll:true});
  }

  function returnToMenu() {
    if (starting) return;
    playView={x:camera.x,y:camera.y,zoom:camera.scale/camera.fit,speed};
    changeSpeed(0);
    cancel(false);
    hover=-1;
    starting=true;
    startOpened=performance.now();
    menuDetails();
    $('dialog').close();
    document.querySelector('.top').inert=true;
    document.querySelector('.layout').inert=true;
    document.body.classList.add('on-start');
    startScreen.hidden=false;
    resize();
    menuCamera(startOpened);
    drawWorld(startOpened);
    $('start-enter').focus({preventScroll:true});
    save();
  }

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
      if (data) return S.restore(data,gameNow());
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
    S.observeTime(world,gameNow());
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
    menuRipples=[];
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
        if (draw > .982) menuRipples.push({ x:dx, y:dy, phase:draw * p });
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
    const military = S.structures[building.type]?.hp;
    if (military) {
      ctx.save();
      ctx.scale(P / arenaScale,P / arenaScale);
      const x=S.xOf(building.p)+.5,y=S.yOf(building.p)+.5;
      if (building.type === 'frost') {
        const radius=arenaRules.BUILDINGS.frost.aura.range*arenaScale;
        ctx.fillStyle='#8ee6e919';ctx.beginPath();ctx.arc(x*arenaScale,y*arenaScale,radius,0,Math.PI*2);ctx.fill();
        arenaRing(ctx,x*arenaScale,y*arenaScale,radius,'#a8efed80',1);
      }
      arenaBuilding(ctx,{ ...building,x,y,color,hp:building.hp ?? military,maxHp:military,
        radius:building.type === 'capital' ? 1.35 : 1 },world.warClock ?? 0);
      ctx.restore();
      return;
    }
    const x = S.xOf(building.p) * P, y = S.yOf(building.p) * P;
    const mark = (left,top,width,height,ink) => pixel(ctx,x+left,y+top,width,height,ink);
    if (building.type === 'field') {
      mark(.25,.55,7.5,7.15,'#514333'); mark(.9,1.1,6.2,5.9,'#836344');
      for (let row = 0; row < 3; row++) {
        const top=1.55+row*1.7;
        mark(1.25,top,5.5,.55,'#5b4a34');
        for (let column = 0; column < 4; column++) {
          if (building.crop < 1.3 && (row+column)%3!==0) continue;
          mark(1.55+column*1.33,top-.42,.75,.82,building.crop>=3?'#d0ac62':'#9d9b57');
        }
      }
      mark(.55,6.8,6.9,.5,'#ba9061');
      return;
    }
    mark(.95,5.7,6.95,1.75,'#303e30');
    mark(.45,7.15,6.7,.65,'#71614a');
    if (building.type === 'quarry') {
      mark(.5,2.6,6.5,4.3,'#595e51'); mark(.9,2.2,5.9,3.5,'#93927d');
      mark(2,2,3,1,'#c2baa1'); mark(1.5,4.1,4.5,.7,'#686b5d'); mark(3.2,5.25,2.8,1,'#b0aa92');
      return;
    }
    if (building.type === 'tent') {
      mark(.8,5.3,6.2,1.6,'#a88555'); mark(1.65,3.5,4.9,2.2,'#cca771');
      mark(2.65,2,3.2,1.75,'#dbc08d'); mark(3.3,1.1,1.3,1.5,'#efdaa8');
      mark(3.8,4.4,1.6,2.5,'#5f513e');mark(3.15,4, .65,2.8,'#ebd09c');
      return;
    }
    const [wall,roof,light] = ({
      house:['#c69d69','#925841','#cd8760'],
      workshop:['#ad8b63','#6e563d','#b68759'],
      forge:['#8f8c77','#545e54','#8b9384'],
      granary:['#be9a65','#806342','#bc9864']
    })[building.type] ?? ['#c69d69','#925841','#cd8760'];
    mark(1,3.55,5.8,3.4,'#71604a'); mark(1.25,3.65,4.3,3.15,wall);
    mark(.45,3.1,7.05,1,'#4c3c32'); mark(.85,2.35,6.65,1.1,roof);
    mark(1.55,1.65,5.45,.85,roof); mark(2.3,.95,3.6,.95,light);
    mark(1.8,3,4.2,.35,light); mark(3.25,4.8,1.4,2.05,'#574336');
    mark(1.85,4.55,.85,.85,building.type==='forge'?'#f4ad62':'#f2d094');
    mark(5.85,4.6,.65,.75,color);
    if(building.type==='forge')mark(5.45,.35,.9,2.3,'#757368');
  }

  function drawResident(ctx,x,y,color,{ moving=false, phase=0, facing=1, child=false, flash=false } = {}) {
    const sway=moving ? phase%2 ? -1 : 1 : 0;
    const lift=moving && phase%4===1 ? .65 : 0;
    pixel(ctx,x+1,y+6.8,6,1.5,'#303d31');
    pixel(ctx,x+2.3+sway*.55,y+6.35,1.25,1.55,'#493d31');
    pixel(ctx,x+4.4-sway*.55,y+6.35,1.25,1.55,'#3d342c');
    const headY=y+(child?2:1)-lift;
    pixel(ctx,x+2.05,headY+2.15,4,child?2.75:3.65,flash?'#f6dcb1':color);
    pixel(ctx,x+2.3,headY,3.35,2.6,flash?'#ffe8bd':'#ecc396');
    pixel(ctx,x+2.3,headY,3.35,.9,'#513b2f');
    pixel(ctx,x+(facing>0?4.8:2.6),headY+1.1,.55,.55,'#3f3029');
    pixel(ctx,x+(facing>0?5.3:1.4),headY+3.35+sway*.36,1.1,1.15,'#c59473');
    pixel(ctx,x+2.25,headY+4.3,3.15,.55,'#5b4937');
  }

  function circle(ctx,x,y,r,color,stroke = false) {
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);
    if (stroke) { ctx.strokeStyle = color;ctx.stroke(); } else { ctx.fillStyle = color;ctx.fill(); }
  }

  function residentPositions(units,alpha,actors) {
    const poses = new Map(), bins = new Map();
    for (const unit of units) if (unit.alive) {
      const real = actors.get(unit.id);
      const next = unit.task?.path?.[unit.task.cursor];
      const px = S.xOf(unit.previous), py = S.yOf(unit.previous), x = S.xOf(unit.p), y = S.yOf(unit.p);
      const curve = next != null && unit.previous !== unit.p ? alpha * alpha * (1 - alpha) * .55 : 0;
      const dx = next == null || px !== x ? 0 : S.xOf(next) - x;
      const dy = next == null || py !== y ? 0 : S.yOf(next) - y;
      const pose = real ? { x:real.beforeX + (real.x-real.beforeX)*alpha,y:real.beforeY + (real.y-real.beforeY)*alpha,index:unit.id } :
        { x:px + (x-px)*alpha + .5 + dx*curve,y:py + (y-py)*alpha + .5 + dy*curve,index:unit.id };
      poses.set(unit.id,pose);
      const cell = S.index(Math.floor(pose.x),Math.floor(pose.y));
      if (!bins.has(cell)) bins.set(cell,[]);
      bins.get(cell).push(pose);
    }
    for (const unit of units) if (unit.alive && !actors.has(unit.id)) {
      const pose = poses.get(unit.id);
      let dx=0,dy=0;
      const p = S.index(Math.floor(pose.x),Math.floor(pose.y));
      const crowd = bins.get(p)?.length ?? 0;
      if (crowd > 8) {
        const angle = S.hash(unit.id * 397) * Math.PI * 2;
        const radius = .25 + S.hash(unit.id * 513) * .23;
        poses.set(unit.id,{ x:pose.x + Math.cos(angle)*radius, y:pose.y + Math.sin(angle)*radius });
        continue;
      }
      for (const row of [-WIDTH,0,WIDTH]) for (const col of [-1,0,1]) for (const other of bins.get(p+row+col) ?? []) {
        if (other === pose) continue;
        const push = combat.separation(pose,other,.62);
        if (push) { dx+=push[0];dy+=push[1]; }
      }
      const jitter = S.hash(unit.id * 397) - .5;
      poses.set(unit.id,{ x:pose.x + Math.min(.32,Math.max(-.32,dx*.26)) + (dy ? jitter*.32 : 0),
        y:pose.y + Math.min(.32,Math.max(-.32,dy*.24)) });
    }
    return poses;
  }

  function worldBattleLayer(ctx,view,time,alpha) {
    if (!view) return;
    ctx.save();ctx.scale(P/arenaScale,P/arenaScale);
    const effects = view.effects.map(event => ({ ...event,life:combatEffectLife[event.type] ?? 0,
      x:event.x ?? event.unit?.x,y:event.y ?? event.unit?.y })).filter(event => time >= event.time && time - event.time < event.life);
    drawGroundArrows(ctx,effects,time);
    const ghosts = effects.filter(event => event.type === 'death' && !view.units.includes(event.unit)).map(event => event.unit);
    for (const unit of [...view.units.filter(unit => !unit.person.id || !unit.hp),...ghosts]) {
      if (time < unit.fallenAt) continue;
      const x = unit.beforeX + (unit.x-unit.beforeX)*alpha, y = unit.beforeY + (unit.y-unit.beforeY)*alpha;
      arenaUnit(ctx,{ ...unit,x,y,color:unit.faction < 0 ? '#ee9576' : tribeColor(unit.faction), sizeScale:.65,showHealth:true },time);
    }
    drawBattleShots(ctx,view.arrows,view.shells);
    drawBattleEffects(ctx,effects,time);
    ctx.restore();
  }

  function drawWorld(now) {
    if (!terrain || !viewport.width) return;
    const alpha = speed === 0 ? 1 : Math.min(1,accumulator / (TICK_INTERVAL / speed));
    const watched = !starting && selected?.kind === 'unit' ? S.personAt(world,selected.id) : null;
    const battleView = !starting ? globalThis.ShanheWorldConflict.visual(world) : null;
    const battleTime = battleView ? battleView.start + (battleView.end-battleView.start)*alpha : world.warClock;
    const battleActors = new Map((battleView?.units ?? []).filter(unit => unit.person.id && unit.hp).map(unit => [unit.person.id,unit]));
    const poses = residentPositions(world.units,reducedMotion.matches ? 1 : alpha,battleActors);
    if (!starting) visibleResidents = { world,poses };
    if (following && watched?.alive) {
      ({ x:camera.x,y:camera.y } = poses.get(watched.id));
    }
    const ctx = context, ratio = viewport.ratio;
    const xOffset = viewport.width / 2 - camera.x * camera.scale, yOffset = viewport.height / 2 - camera.y * camera.scale;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    pixel(ctx,0,0,viewport.width,viewport.height,'#285f6a');
    ctx.save(); ctx.translate(xOffset,yOffset); ctx.scale(camera.scale / P,camera.scale / P);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(terrain,0,0);
    if (starting) {
      for (const ripple of menuRipples) {
        const wave = (Math.sin(now/1050+ripple.phase)+1)/2;
        ctx.globalAlpha = wave*.25;
        pixel(ctx,ripple.x+1+Math.floor(wave*2),ripple.y+3,4,1,'#a4c6a4');
      }
      ctx.globalAlpha=1;
    }
    const observed = !starting && selected?.kind === 'unit' ? S.personAt(world,selected.id) : null;
    for (const raid of world.raids ?? []) if (!starting) {
      const x=(S.xOf(raid.p)+.5)*P,y=(S.yOf(raid.p)+.5)*P;
      circle(ctx,x,y,14,'#a35c4880');ctx.lineWidth=1.3;circle(ctx,x,y,14,'#eead7f',true);
      pixel(ctx,x-2,y-11,2,14,'#543a30');pixel(ctx,x,y-11,8,5,'#ed916f');
    }
    if (observed?.task?.mission) {
      const route = observed.task.path.slice(observed.task.cursor);
      ctx.beginPath(); ctx.moveTo((S.xOf(observed.p)+.5)*P,(S.yOf(observed.p)+.5)*P);
      for (const p of route) ctx.lineTo((S.xOf(p)+.5)*P,(S.yOf(p)+.5)*P);
      ctx.strokeStyle='#ead78fb0'; ctx.lineWidth=1.4; ctx.stroke();
    }
    if (world.tree) {
      const tree = world.tree;
      if (!starting && tree.open) {
        ctx.globalAlpha=.22;
        for (const p of tree.zone) pixel(ctx,S.xOf(p)*P,S.yOf(p)*P,P,P,'#f9c756');
        ctx.globalAlpha=1;
      }
      const x=S.xOf(tree.p)*P+P/2, y=S.yOf(tree.p)*P+P/2;
      pixel(ctx,x-1,y-1,2,5,'#765030');
      circle(ctx,x,y-4,5,tree.open?'#f4c759':'#a69a63');
      if(tree.open)circle(ctx,x+3,y-3,1.8,'#fff3bb');
    }
    for (const p of world.map.deposits) {
      const iron = world.map.resource[p] === S.RESOURCE.iron;
      if (world.map.stock[p] < .65 || iron && !world.ironRevealed) continue;
      const x = S.xOf(p)*P, y = S.yOf(p)*P;
      pixel(ctx,x+1,y+5,6,2,'#444c3d');
      pixel(ctx,x+2,y+3,4,3,iron?'#9b6857':'#a5a590');
      pixel(ctx,x+3,y+2,2,2,iron?'#e69c78':'#c4c3a4');
    }
    const labels = [], highlights = [];
    if (!starting && world.ford) {
      const { p, stage, owner, path } = world.ford;
      const point = tile => [S.xOf(tile)*P+P/2,S.yOf(tile)*P+P/2];
      if (stage === 'market' && path?.length) {
        ctx.beginPath(); ctx.moveTo(...point(path[0]));
        for (const tile of path.slice(1)) ctx.lineTo(...point(tile));
        ctx.setLineDash([2.5,2.5]); ctx.lineWidth=1.45; ctx.strokeStyle='#ffe6a4'; ctx.stroke(); ctx.setLineDash([]);
      }
      const [x,y] = point(p);
      const color = stage === 'dispute' ? '#ed8065' : owner ? tribeColor(owner) : '#f0cb83';
      circle(ctx,x,y,7,'#142722'); ctx.lineWidth=1.4; circle(ctx,x,y,6,color,true);
      pixel(ctx,x-2,y-2,4,4,color);
      labels.push({x:x/P,y:y/P-1,text:stage==='market'?'两岸商渡':stage==='dispute'?'渡口争夺':'河心渡口',color,active:true});
      for (const tile of S.fordLandings) {
        const [px,py] = point(tile);
        ctx.lineWidth=.9; circle(ctx,px,py,3.5,'#e2c393',true);
      }
    }
    leaderPins = [];
    for (const camp of world.camps) {
      const residents = S.members(world,camp);
      if (!residents.length) continue;
      const x = S.xOf(camp.p) * P + P/2, y = S.yOf(camp.p) * P + P/2, color = tribeColor(camp.tribe);
      const radius = Math.max(2.8,Math.min(9,Math.sqrt(residents.length) + camp.buildings.length * .3));
      if (!starting && showBounds && camp.formed) {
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
      const top = Math.min(S.yOf(camp.p),...camp.buildings.map(building=>S.yOf(building.p)),
        camp.project ? S.yOf(camp.project.p) : Infinity);
      labels.push({x:x/P, y:top-1, text:campLabel(camp), color, active:selected?.kind==='camp' && selected.id===camp.id, seats:residents.length, level:camp.formed?S.tribeOf(world,camp).level:null});
    }
    const lastX = (xOffset + WIDTH*camera.scale), lastY = (yOffset + HEIGHT*camera.scale);
    const route = watched?.alive && !watched.attackTarget ? watched.task : null;
    if (!watched?.quarrel && route && route.cursor < route.path.length) {
      const mid = p => [S.xOf(p)*P+P/2,S.yOf(p)*P+P/2];
      ctx.beginPath(); ctx.moveTo(...mid(watched.p));
      for (let i=route.cursor;i<route.path.length;i++) ctx.lineTo(...mid(route.path[i]));
      ctx.setLineDash([3,2]); ctx.lineWidth=1.25; ctx.strokeStyle='#f5d889'; ctx.stroke(); ctx.setLineDash([]);
      const [endX,endY]=mid(route.target);
      circle(ctx,endX,endY,3,'#ffe7ab',true);
    }
    const quarrels = new Map((world.quarrels ?? []).flatMap(fight=>fight.people.map(id=>[id,fight])));
    if (!starting && speed && lastQuarrelSound !== world.tick) {
      const swings=world.units.filter(unit=>unit.fightSwing?.tick===world.tick).map(unit=>unit.fightSwing.kind);
      const effect=swings.includes('hit')?'impact':swings.includes('block')?'block':swings.length?'swish':null;
      if(effect){playFeedback(effect);lastQuarrelSound=world.tick;}
    }
    for(const unit of world.units) {
      if (!unit.alive) continue;
      const visual = poses.get(unit.id), actor = battleActors.get(unit.id);
      const x = (visual.x-.5)*P, y = (visual.y-.5)*P;
      if (x*camera.scale/P+xOffset < -40 || x*camera.scale/P+xOffset > viewport.width+40 ||
          y*camera.scale/P+yOffset < -40 || y*camera.scale/P+yOffset > viewport.height+40) continue;
      const camp = S.reportCamp(world,unit.camp), color = camp ? tribeColor(camp.tribe) : '#f2e2b1';
      if (world.map.tiles[unit.p]===S.T.sea) {
        pixel(ctx,x,y+6,8,2,'#624334');pixel(ctx,x+1,y+8,6,1,'#c59766');
      }
      const child = S.ageOf(world,unit)<10;
      const rival = S.personAt(world,unit.quarrel ?? unit.attackTarget);
      const fight = quarrels.get(unit.id);
      const action=fight?.actions?.[unit.id];
      const swing=unit.fightSwing?.tick===world.tick ? unit.fightSwing : null;
      const reaction=unit.fightReaction?.tick===world.tick ? unit.fightReaction : null;
      const preparing=action?.strikeAt>world.tick;
      const focusTile=swing?.aim ?? (preparing ? action.aim : rival?.p) ?? unit.task?.path[unit.task.cursor] ?? unit.previous;
      const faceX=S.xOf(unit.p)-S.xOf(unit.previous) || S.xOf(focusTile)-S.xOf(unit.p);
      const horizontal = Math.sign(S.xOf(focusTile)-S.xOf(unit.p));
      const vertical = Math.sign(S.yOf(focusTile)-S.yOf(unit.p));
      const pressed = rival && unit.p===rival.p ? unit.id<rival.id ? -1 : 1 : 0;
      const impact = reaction?.kind==='hit' && alpha<.57;
      const block = reaction?.kind==='block' && alpha<.72;
      const evade = reaction?.kind==='dodge' && alpha<.75;
      const posed = reducedMotion.matches ? 0 : 1;
      const pose = posed*(impact ? -(1-alpha)*1.55 : preparing ? -.45-alpha*.7 : swing ? (1-alpha)*1.45 : 0);
      if (actor) {
        ctx.save();ctx.scale(P/arenaScale,P/arenaScale);
        arenaUnit(ctx,{ ...actor, x:visual.x,y:visual.y+.2,color,sizeScale:child ? .49 : .64,showHealth:true },battleTime);
        ctx.restore();
      } else {
        drawResident(ctx,x+pressed*1.2+horizontal*pose,y+vertical*pose,color,{
          child, facing:(horizontal||faceX)<0?-1:1, phase:world.tick*2+Math.floor(alpha*4), flash:impact,
          moving:Boolean(speed) && unit.previous!==unit.p && !reducedMotion.matches });
      }
      if (preparing || (swing && alpha<.8)) {
        const extension = preparing ? -1.5-alpha*.7*posed : 1.5+Math.sin(alpha*Math.PI)*2.8*posed;
        const baseX=x+3.5+pressed*1.2, baseY=y+4;
        const dx=horizontal || (vertical ? 0 : pressed<0 ? 1 : faceX<0 ? -1 : 1);
        ctx.beginPath();
        ctx.moveTo(baseX,baseY);
        ctx.lineTo(baseX+dx*extension,baseY+vertical*extension-(preparing?1.25:0));
        ctx.strokeStyle=preparing?'#d2a473':'#efc498';
        ctx.lineWidth=1.22;
        ctx.stroke();
      }
      if (impact || block) {
        const dx=Math.sign(S.xOf(reaction.from)-S.xOf(unit.p)), dy=Math.sign(S.yOf(reaction.from)-S.yOf(unit.p));
        const glint=block?'#e6dda1':'#ffbb86';
        pixel(ctx,x+3+dx*3,y+3+dy*3,2,1,glint);
        pixel(ctx,x+4+dx*4,y+1+dy*3,1,1,glint);
        if(block)pixel(ctx,x+2+dx*2,y+2+dy*2,1,3,'#f5eac3');
      }
      if (evade) {
        const dustX=S.xOf(unit.previous)*P, dustY=S.yOf(unit.previous)*P;
        pixel(ctx,dustX+2,dustY+6,.95,.95,'#ae9f73');
        pixel(ctx,dustX+5,dustY+7,1.2,.75,'#c2af7d');
      }
      if ((fight || reaction || unit.task?.type==='withdraw') && unit.hp<unit.maxHp) {
        pixel(ctx,x+1,y-1.55,6,1,'#2f352c');
        pixel(ctx,x+1,y-1.55,Math.max(.5,6*unit.hp/unit.maxHp),1,'#d39a71');
      }
      if (unit.cargo || unit.task?.materials) {
        const bundles = ['#a87749','#ead46e','#a87749','#bbb9a6','#df8f6c'];
        pixel(ctx,x+6,y+4,2,3,bundles[unit.cargoKind]);
      }
      const working = ['gather','build','assistBuild','craft','forge'].includes(unit.task?.type) && unit.task.cursor===unit.task.path.length;
      if (!fight && working && (unit === watched || camera.scale >= 13)) {
        const raised = speed && !reducedMotion.matches && Math.floor(now/150+unit.id)%3 < 2;
        const side = faceX<0 ? -1 : 1, tool=x+4+side*2;
        pixel(ctx,tool,y+(raised?1:4),1,3,'#a97a50');
        pixel(ctx,tool+(side<0?-1:0),y+(raised?1:5),2,1,unit.task.kind===S.RESOURCE.food?'#d6bd6f':'#e7ddbb');
        if (!raised) pixel(ctx,tool+side*2,y+6,1,1,'#d0a56c');
      }
      if (['scout','reportSurvey'].includes(unit.task?.type)) pixel(ctx,x+6,y+2,2,3,'#f4d68f');
      if (unit.hungry >= 3) pixel(ctx,x+5,y-1,2,2,'#f29d79');
      const active = selected?.kind==='unit' && selected.id===unit.id;
      if (watched?.attackTarget===unit.id || (attackPicker!==null && attackPicker!==unit.id && hover===unit.p)) {
        ctx.lineWidth=1; circle(ctx,x+4,y+4,5,'#ffb173',true);
      }
      if (unit.card.tier >= 2 || active) highlights.push({x:x/P+.5,y:y/P+.5,tier:unit.card.tier,active});
      if (camp?.leader === unit.id) leaderPins.push({ x: xOffset+(x/P+.5)*camera.scale+4, y: yOffset+(y/P+.5)*camera.scale-Math.max(14,camera.scale*.64), id:unit.id, color });
    }
    worldBattleLayer(ctx,battleView,battleTime,alpha);
    if (hover >= 0 && selectedCard !== null) {
      const x=S.xOf(hover)*P,y=S.yOf(hover)*P;
      const valid = S.isWalkable(world.map,hover) && world.map.tiles[hover]!==S.T.ford && !S.treeContains(world,hover);
      ctx.globalAlpha=.33;pixel(ctx,x,y,P,P,valid?'#f9d78f':'#f87467');ctx.globalAlpha=1;
      ctx.lineWidth=1.25;ctx.strokeStyle=valid?'#ffdf90':'#f88a7c';ctx.strokeRect(x+.6,y+.6,P-1.2,P-1.2);
    }
    ctx.restore();
    if (starting) return;
    for(const unit of highlights) {
      const x=xOffset+unit.x*camera.scale,y=yOffset+unit.y*camera.scale;
      ctx.lineWidth=unit.active?1.7:1.1;circle(ctx,x,y,unit.active?Math.max(8,camera.scale*.61):Math.max(3.6,camera.scale*.4),rankColors[unit.tier],true);
    }
    const used=[];
    for (const label of labels) {
      const x=xOffset+label.x*camera.scale,y=yOffset+label.y*camera.scale;
      if (x<0 || y<8 || x>viewport.width || y>viewport.height || x>lastX || y>lastY) continue;
      const text=label.text+(label.level?` · ${label.level}级`:'')+(camera.scale>9 && label.seats!=null?` · ${label.seats}人`:'');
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
      const label=S.cardRank(card);
      const item=element(`<button class="card rank-${rank}${card.id===selectedCard?' selected':''}" type="button" aria-label="${esc(card.name)}，${label}，${card.sex}，选择投放" aria-pressed="${card.id===selectedCard}"><canvas class="face" aria-hidden="true"></canvas><div><span class="rank">${label}</span><strong>${esc(card.name)}</strong><small>${card.sex} · 18 岁</small></div><div class="card-skill">${esc(card.skills[0] ?? `擅长 ${S.stats[card.base.indexOf(Math.max(...card.base))]}`)}</div></button>`);
      item.addEventListener('click',()=>{following=false;attackPicker=null;selectedCard=selectedCard===card.id?null:card.id;renderHand();renderSide();updateHints();});
      hand.append(item);face(item.querySelector('canvas'),card);
    }
    hand.scrollLeft=scroll;
  }

  function showUnit(id, center = false) {
    const unit=S.personAt(world,Number(id));if(!unit)return;
    if(selected?.kind!=='unit' || selected.id!==unit.id)following=false;
    cancel(false);selected={kind:'unit',id:unit.id};setTab('observe');
    if(center)focus(unit.p);
  }

  function showCamp(id, center = false) {
    const camp=S.reportCamp(world,Number(id));if(!camp)return;
    following=false;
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
    return `<section class="side-section"><h2 class="overview-title">世界概况</h2><div class="hud-figure"><article><strong>${countAlive()}</strong><span>人口</span></article><article><strong>${camps.filter(c=>c.formed).length}</strong><span>聚落</span></article><article><strong>${world.milestones.births}</strong><span>自然出生</span></article></div></section>
    ${observeFord()}
    <section class="side-section"><h3>下一次升级</h3>${goals.length?`<ul class="goals">${goals.map(goal=>`<li class="${goal.passed?'done':''}"><i aria-hidden="true">${goal.passed?'✓':'○'}</i>${esc(goal.label)}</li>`).join('')}</ul>`:'<p class="quiet">世界已达 12 级。</p>'}</section>
    ${observeTree()}${observeDiplomacy()}${observeRoutes()}
    <section class="side-section"><h3>聚落与营地</h3>${camps.length?camps.map(campButton).join(''):'<p class="quiet">山河上还没有居民。</p>'}${camps.length?'<p class="quiet">安居看连续天数，至少八成居民有床、储粮够一天半。</p>':''}</section>
    <section class="side-section"><h3>人物观察 · SR 以上</h3>${watched.length?watched.map(unit=>`<button class="watch-row rank-${S.tiers[unit.card.tier]}" data-person="${unit.id}"><b style="color:var(--rank)">${S.cardRank(unit.card)}</b>${esc(unit.card.name)}<small>${esc(S.describe(unit))}</small></button>`).join(''):'<p class="quiet">地图上的人物可随时点选查看。</p>'}</section>`;
  }

  function observeFord() {
    const ford=S.fordReport(world);
    if (!ford) return '';
    return `<section class="side-section"><h3>两岸一渡口</h3><p class="action-line">${esc(ford.status)}${ford.days===null?'':` · 剩 ${ford.days} 日`}</p>
      ${ford.owner?`<p class="quiet">渡口近林采伐权 · ${esc(ford.owner)}</p>`:''}
      <p class="quiet">已完成 ${ford.trades} 次渡口易货</p>
      <button class="locate" data-focus="${ford.p}">定位渡口</button>
      <button class="locate" data-focus="${S.fordLandings[0]}">西岸粮地</button>
      <button class="locate" data-focus="${S.fordLandings[1]}">东岸林地</button>
    </section>`;
  }

  function observeTree() {
    const tree=S.treeReport(world);
    if(!tree)return '';
    const status=tree.open
      ? tree.owner ? esc(tree.owner)+' · '+number(tree.occupied)+' / '+tree.required+' 日' : '等待单方独占树圈'
      : '下轮熟果 · 游戏剩 '+tree.next+' 日 · 现实 '+tree.realNext;
    const presence=tree.open && tree.presence.length
      ? `<p class="quiet">${tree.presence.map(side=>esc(side.name)+' '+side.count+' 人').join(' · ')}</p>` : '';
    return `<section class="side-section"><h3>黄金之树 · 第 ${tree.round} 轮</h3>
      <button class="locate" data-focus="${tree.p}">定位黄金之树</button><p class="action-line">${status}</p>${presence}
      ${tree.fruits.map(fruit=>`<button class="watch-row" data-focus="${fruit.p}">第 ${fruit.round} 轮 · ${esc(fruit.winner)}<small>${esc(fruit.status)}</small></button>`).join('')}
    </section>`;
  }

  function observeDiplomacy() {
    const entries=S.diplomacyReport(world);
    const raids=(world.raids ?? []).map(raid=>`<button class="watch-row" data-focus="${raid.p}">流寇营地<small>${raid.people.filter(person=>person.hp>0).length} 人 · 目标 ${esc(S.reportCamp(world,raid.camp)?.name ?? '边境')}</small></button>`);
    return entries.length || raids.length ? `<section class="side-section"><h3>外交与威胁</h3>${entries.map(item=>`<button class="watch-row" ${item.p===null?'disabled':'data-focus="'+item.p+'"'}>${item.names.map(esc).join(' / ')}<small>${item.status} · ${item.stance} · 紧张度 ${item.tension}</small></button>`).join('')}${raids.join('')}</section>` : '';
  }

  function observeRoutes(camp = null) {
    const active = S.routeReport(world).filter(item => !camp || item.source === camp.id || item.destination === camp.id);
    const previous = camp?.lastRouteContact;
    if (!active.length && !previous) return '';
    const rows = active.map(item=>{
      const from = S.reportCamp(world,item.source), to = S.reportCamp(world,item.destination);
      return `<button class="watch-row" ${item.unit?'data-person="'+item.unit+'"':'disabled'}>
        ${esc(from.name)} → ${esc(to.name)}<small>${esc(item.label)} · ${item.phase}</small></button>`;
    }).join('');
    const labels={food:'粮食',wood:'木材',iron:'铁矿石'};
    const last = previous ? `<p class="quiet">最近往来 · ${esc(S.reportCamp(world,previous.camp)?.name ?? '')} · ${previous.kind} ${previous.amount} 份${labels[previous.resource]}</p>` : '';
    return `<section class="side-section"><h3>聚落行旅</h3>${rows}${last}</section>`;
  }

  function observeUnit(unit) {
    const card=unit.card,camp=S.reportCamp(world,unit.camp),advisor=S.support(world,unit);
    const work=S.personWork(unit);
    const partner=S.personAt(world,work.woodPartner ?? work.woodTraining?.mentor);
    const parent=unit.parents?.map(id=>S.personAt(world,id)).filter(Boolean)??[];
    const spouse=S.personAt(world,unit.spouse);
    const condition=card.skills.includes('孤军冒进')?`<p class="condition">${advisor?`参谋在附近 · ${esc(advisor.card.name)}`:'孤军冒进生效 · 回复速度减半'}</p>`:'';
    const title = S.leaderOf(world,camp)?.id === unit.id ? `<span class="leader-badge">${S.tribeOf(world,camp).seat === camp.id ? '部落首领' : '聚落首领'}</span>` : '';
    const legend = unit.legend ? `<span class="leader-badge">${esc(unit.legend)}</span>` : '';
    const lineage = unit.lineage && S.BLOODLINES[unit.lineage.trait];
    const battleSkills = unit.legend ? (card.abilities ?? []).map(id => arenaAbilities[id]).filter(Boolean) : [];
    const history=S.cardHistory(card);
    const rival=S.personAt(world,unit.quarrel ?? unit.attackTarget);
    const fight=unit.quarrel ? world.quarrels.find(item=>item.people.includes(unit.id)) : null;
    const action=fight?.actions?.[unit.id];
    const reaction=unit.fightReaction?.tick===world.tick ? unit.fightReaction.kind : null;
    const swing=unit.fightSwing?.tick===world.tick ? unit.fightSwing.kind : null;
    const fightText={dodge:'后撤躲开',block:'架住攻势',hit:'被击中'}[reaction] ??
      {miss:'挥击落空',block:'出手被架住',hit:'击中对手'}[swing] ??
      (action?.strikeAt>world.tick?'准备出手':action?.readyAt>world.tick?'收势中':fight?'接近对手':null);
    const awaiting=unit.attackTarget && (unit.trip || unit.guard || rival?.trip || rival?.guard);
    const orderText=fightText ?? (awaiting?'等行程或驻守结束':'正在接近目标');
    const recent = fight?.last;
    const lastStrike = recent ? {miss:'挥击落空',block:'这一击被架住',hit:'击中对手'}[recent.kind] : null;
    return `${backLink()}<div class="portrait-head rank-${S.tiers[card.tier]}"><canvas class="face" aria-hidden="true" data-face="${unit.id}"></canvas><div><h2>${esc(card.name)}${title}${legend}</h2><p><b style="color:var(--rank)">${S.cardRank(card)}</b> · ${card.sex} · ${S.ageOf(world,unit)} 岁</p></div></div>
    <div class="action-line">${esc(S.describe(unit))} · ${camp?esc(campLabel(camp)):'未定居'}${unit.hungry>=3?' · 饥饿':''}</div>
    <section class="side-section"><div class="person-track"><h3>行踪</h3>${unit.alive?`<button class="locate" data-action="follow" aria-pressed="${following}">${following?'停止跟随':'跟随人物'}</button>`:''}</div>
      ${unit.alive?`<div class="person-orders"><button class="locate" data-action="attack" aria-pressed="${attackPicker===unit.id}">${attackPicker===unit.id?'取消选目标':'下令攻击'}</button>
        ${unit.attackTarget?'<button class="locate" data-action="stop-attack">撤回指令</button>':''}</div>`:''}
      ${rival?`<p class="quiet">${orderText} · <button class="locate" data-person="${rival.id}">${esc(rival.card.name)}</button></p>`:''}
      ${lastStrike?`<p class="quiet">上一击 · ${esc(S.personAt(world,recent.from)?.card.name ?? '')} · ${lastStrike}</p>`:''}
      ${!rival&&work.wood?`<ol class="work-stages" aria-label="伐木流程">${['去林地','砍伐','运木','入仓'].map((label,i)=>`<li${i===work.wood.phase?' aria-current="step"':''}>${label}</li>`).join('')}</ol>`:''}
      ${work.wood?.cargo?`<p class="quiet">携带木材 ${number(work.wood.cargo)} 份</p>`:''}
      ${partner?`<p class="quiet">${unit.task?.helper?'带学':unit.task?.woodMentor?'木材来自':unit.task?.mentor?'跟随熟手':'伐木学自'}
        <button class="locate" data-person="${partner.id}">${esc(partner.card.name)}</button>
      </p>`:''}
      ${unit.alive&&work.woodTraining?`<p class="quiet">${work.woodTraining.complete?'已独立采木并入仓':'已跟学过一次，待独立采木'}</p>`:''}
      ${work.pausedWood?`<p class="quiet">伐木暂停 · 等余粮恢复</p>`:''}
      ${work.reason?`<p class="quiet">${esc(work.reason)}</p>`:''}
      ${work.specialty?`<p class="quiet">常做的工作 · ${esc(work.specialty)}</p>`:''}
      ${!rival&&work.destination!==null?`<button class="locate" data-focus="${work.destination}">定位目的地</button>`:''}
    </section>
    ${work.notes.length?`<section class="side-section"><h3>近期工作</h3>${work.notes.map(note=>`<button class="watch-row work-note" data-focus="${note.p}"><time>${dateFor(note.tick)}</time>${esc(note.message)}</button>`).join('')}</section>`:''}
    <section class="side-section"><dl class="statlist"><div><dt>生命</dt><dd>${number(Math.max(0,unit.hp),0)} / ${unit.maxHp}</dd></div><div><dt>声望</dt><dd>${number(unit.renown)}</dd></div>${S.stats.map((label,i)=>`<div><dt>${label}</dt><dd>${number(unit.attrs[i])} <small>/ ${card.caps[i]}</small></dd></div>`).join('')}</dl></section>
    <section class="side-section"><h3>能力天赋</h3>${card.skills.length?`<div class="chips">${card.skills.map(skill=>`<span class="ability" title="${esc(S.talentText[skill]??skill)}">${esc(skill)}</span>`).join('')}</div>`:'<p class="quiet">无</p>'}${condition}<h3 style="margin-top:9px">性格</h3><div class="chips">${card.temper.map(trait=>`<span>${esc(trait)}</span>`).join('')}</div></section>
    ${battleSkills.length?`<section class="side-section"><h3>战斗机制</h3>${battleSkills.map(ability=>`<p class="quiet"><b>${ability.name}</b> · ${ability.description}</p>`).join('')}</section>`:''}
    ${lineage?`<section class="side-section"><h3>先祖血脉</h3><p><b>${lineage.name}</b> · ${lineage.text}</p><p class="quiet">${esc(unit.lineage.relation)} · 源自 <button class="locate" data-person="${unit.lineage.founder}">${esc(unit.lineage.name)}</button> · 第 ${unit.lineage.generation} 代</p></section>`:''}
    ${history?`<section class="side-section"><h3>史料与改编</h3><p class="quiet">${esc(history.history)} 属性与技能为游戏设定。<a href="${esc(history.source)}" target="_blank" rel="noopener noreferrer">查阅来源</a></p></section>`:''}
    <section class="side-section"><h3>${parent.length?'自然出生':'玩家投放'}</h3>${parent.map(person=>`<button class="locate" data-person="${person.id}">${esc(person.card.name)}</button>`).join(' ')}${spouse?`<p class="quiet" style="margin-top:5px">伴侣 <button class="locate" data-person="${spouse.id}">${esc(spouse.card.name)}</button></p>`:''}</section>`;
  }

  function goalList(goals) {
    return `<ul class="goals">${goals.map(goal=>`<li class="${goal.passed?'done':''}"><i aria-hidden="true">${goal.passed?'✓':'○'}</i>${esc(goal.label)}</li>`).join('')}</ul>`;
  }

  function observeCamp(camp) {
    const people=S.members(world,camp),beds=S.beds(world,camp), leader=S.leaderOf(world,camp);
    const tribe=S.tribeOf(world,camp);
    const goals=S.upgradeChecks(world,camp,people);
    const worldGoals=S.campWorldChecks(world,camp,people.length);
    const needs=S.workNeeds(world,camp,people);
    const frontier=S.frontierReport(world,camp);
    const survey=S.surveyReport(world,camp);
    const insight=S.settlementHint(world,camp)||S.industryHint(world,camp);
    const limits=S.buildingLimits[tribe.level];
    const project=camp.project;
    const status=camp.low?'居民正在优先补粮':project?`正在建${S.structures[project.type].name} · ${Math.round(project.progress / S.structures[project.type].work * 100)}%`:!camp.formed?'居民正在寻找并运回资源':beds<=people.length?'床位已满':'居民照常采集与耕作';
    return `${backLink()}<h2 class="overview-title">${esc(campLabel(camp))}${camp.formed?`<span class="leader-badge">部落 ${tribe.level} 级</span>`:''}</h2>${leader?`<button class="locate leader-link" data-person="${leader.id}">首领 · ${esc(leader.card.name)}</button>`:''}<div class="action-line">${status}</div>
    <div class="hud-figure"><article><strong>${people.length}</strong><span>居民</span></article><article><strong>${beds}</strong><span>床位</span></article><article><strong>${number(camp.store.food)}</strong><span>余粮</span></article></div>
    <section class="side-section"><h3>仓库与派工</h3><dl class="camp-ledger"><dt>粮食库存 / 缺口</dt><dd>${number(camp.store.food)} / ${number(needs.food)}</dd><dt>木材库存 / 缺口</dt><dd>${number(camp.store.wood)} / ${number(needs.wood)}</dd><dt>石料库存 / 缺口</dt><dd>${number(camp.store.stone)} / ${number(needs.stone)}</dd><dt>空床 / 扩建缺口</dt><dd>${needs.freeBeds} / ${needs.beds}</dd><dt>常备士兵</dt><dd>${people.filter(unit=>unit.militia).length} 人</dd><dt>上一日带回粮食</dt><dd>+${number(camp.last.gain)}</dd><dt>连续安居</dt><dd>${camp.stableDays} 日</dd></dl>
    ${camp.formed && world.camps.some(other=>other.formed && other.tribe!==camp.tribe)?'<button class="locate" data-action="provoke">干预部落关系</button>':''}</section>
    ${goals.length?`<section class="side-section"><h3>升到部落 ${tribe.level+1} 级</h3>${goalList(goals)}</section>`:''}
    ${worldGoals.length?`<section class="side-section"><h3>计入世界 ${world.level+1} 级的条件</h3>${goalList(worldGoals)}</section>`:''}
    ${frontier?`<section class="side-section"><h3>边地自治</h3>${frontier.days===null?'':`<p class="action-line">筹备还需 ${frontier.days} 日</p>`}${goalList(frontier.goals)}</section>`:''}
    ${survey?`<section class="side-section"><h3>拓荒踏勘</h3><p class="quiet">${esc(survey.label)}</p>
      ${survey.unit?`<button class="locate" data-person="${survey.unit}">定位踏勘者</button>`:''}
      ${survey.p!=null?`<button class="locate" data-focus="${survey.p}">查看候选地</button>`:''}
    </section>`:''}
    ${observeRoutes(camp)}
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
    S.observeTime(world,gameNow());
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
    const attacker=attackPicker===null ? null : S.personAt(world,attackPicker);
    map.classList.toggle('placing',Boolean(card)||Boolean(attacker));
    $('map-hint').textContent=attacker?`${attacker.card.name} · 点击另一名人物下令攻击，Esc 取消`:
      card?`投放 ${card.name} · 点击可通行陆地，Esc 取消`:
      countAlive()?'滚轮缩放 · 点击金旗查看首领':world.cards.length?'选一张人物卡，再点击地图落点。':'抽取人物后，选一张卡落在可通行的陆地。';
    const kind = world.map.resource[hover];
    const feature = world.ford?.p === hover ? '河心渡口' : world.tree?.p === hover ? '黄金之树' : S.treeContains(world,hover) ? '黄金果争夺区' :
      kind === S.RESOURCE.stone && world.map.stock[hover] >= .65 ? '地表石头' :
      kind === S.RESOURCE.iron && world.ironRevealed && world.map.stock[hover] >= .65 ? '铁矿' : terrainLabels[world.map.tiles[hover]];
    $('map-coordinates').textContent=hover<0?`${Math.round(camera.scale/camera.fit*100)}%`:`${feature} · ${S.xOf(hover)},${S.yOf(hover)}`;
  }

  function cancel(render = true) {
    const wasAttacking=attackPicker!==null;
    if(selectedCard===null && !wasAttacking)return;
    attackPicker=null;
    selectedCard=null;
    renderHand();updateHints();
    if(wasAttacking && render)renderSide();
    if(render)map.focus({preventScroll:true});
  }

  async function sendAttack(targetId) {
    const attackerId=attackPicker;
    if(attackerId===null)return;
    const attackWorld=world;
    let message, issued=false;
    await updateRecord(record=>{
      if(world!==attackWorld || !sameWorld(record))return false;
      message=S.commandAttack(world,attackerId,targetId);
      issued=message===null;
      return issued && checkpoint(record);
    });
    if(!issued){ if(message)notification(message);return; }
    attackPicker=null;
    if(speed===0)changeSpeed(1);
    const target=S.personAt(world,targetId);
    notification('已下令攻击' + target.card.name + '。');
    updateHints();renderSide();
  }

  function chooseAttackTarget(p, point) {
    const pin=point && leaderPins.find(marker=>marker.id!==attackPicker && Math.abs(point.x-marker.x)<=8 && Math.abs(point.y-marker.y)<=8);
    if(pin){sendAttack(pin.id);return;}
    const candidates=world.units.filter(unit=>{
      if(!unit.alive || unit.id===attackPicker)return false;
      if(!point)return unit.p===p;
      const visible=visibleResidents.world===world && visibleResidents.poses.get(unit.id);
      return (visible ? S.index(Math.floor(visible.x),Math.floor(visible.y)) : unit.p)===p;
    });
    if(!candidates.length){notification('请点击另一名在世人物。');return;}
    if(candidates.length===1){sendAttack(candidates[0].id);return;}
    dialog('选择攻击目标',candidates.map(unit=>`<button type="button" class="dialog-action" data-attack-target="${unit.id}">${esc(unit.card.name)} · ${S.ageOf(world,unit)} 岁 · ${unit.id}号</button>`).join(''));
    $('dialog-body').querySelectorAll('[data-attack-target]').forEach(button=>button.addEventListener('click',()=>{
      $('dialog').close();
      sendAttack(Number(button.dataset.attackTarget));
    }));
  }

  async function drawCards(count) {
    let drawn = [];
    await updateRecord(record => {
      if (!sameWorld(record) || world.tickets + record.rewards.balance < count) return false;
      const welcome = world.tickets;
      drawn = S.draw(world, count, record.rewards.balance,gameNow());
      record.rewards.balance -= Math.max(0, drawn.length - welcome);
      return checkpoint(record);
    });
    if (!drawn.length) { renderTickets(); return; }
    const best=drawn.find(card=>card.historical)??drawn.reduce((a,b)=>a.tier>=b.tier?a:b);
    notification(drawn.length===1?`抽到 ${S.cardRank(best)} · ${best.name}`:`抽到 ${drawn.length} 张人物卡 · 最高 ${S.cardRank(best)}`);
    renderHand();$('hand').scrollLeft=$('hand').scrollWidth;renderHeader();updateHints();
  }

  async function mapAction(p, point = null) {
    if(attackPicker!==null){if(p>=0)chooseAttackTarget(p,point);return;}
    if (point && selectedCard === null) {
      const pin = leaderPins.find(marker => Math.abs(point.x-marker.x) <= 8 && Math.abs(point.y-marker.y) <= 8);
      if (pin) { showUnit(pin.id); return; }
    }
    if(p<0)return;
    following=false;
    if(selectedCard!==null) {
      if (S.treeContains(world,p)) { notification('黄金之树正在争夺，请在树圈外投放。'); return; }
      const first=world.units.length===0;
      const cardId = selectedCard;
      let unit, synced = true;
      await updateRecord(record => {
        synced = sameWorld(record);
        if (!synced) return false;
        unit = S.deploy(world,cardId,p,gameNow());
        return Boolean(unit) && checkpoint(record);
      });
      if(!unit){if(synced)notification('请选择可落脚的陆地。');return;}
      selectedCard=world.cards[0]?.id??null;
      selected={kind:'unit',id:unit.id};setTab('observe');
      if(first && speed===0)changeSpeed(1);
      notification(`${unit.card.name}已投放。`);renderHand();renderHeader();updateHints();return;
    }
    if(world.tree?.p===p) { selected=null; setTab('observe'); focus(p); return; }
    const nearCamp=world.camps.find(camp=>S.members(world,camp).length && S.distance(camp.p,p)<1.05);
    const unit=world.units.filter(other=>other.alive && S.distance(other.p,p)<1.34).sort((a,b)=>S.distance(a.p,p)-S.distance(b.p,p)||b.card.tier-a.card.tier)[0];
    if(unit && unit.p===p){showUnit(unit.id);return;}
    if(nearCamp){showCamp(nearCamp.id);return;}
    const buildingCamp=world.camps.find(camp=>camp.buildings.some(building=>building.p===p)||camp.project?.p===p);
    if(buildingCamp){showCamp(buildingCamp.id);return;}
    if(unit){showUnit(unit.id);return;}
    selected=null;setTab('observe');
  }

  function dialog(title, body, arena = false) {
    const modal=$('dialog');$('dialog-title').textContent=title;$('dialog-body').innerHTML=body;
    modal.classList.toggle('arena-dialog', arena);
    if(!modal.open)modal.showModal();
  }

  const pve = globalThis.ShanhePve;
  const combat = globalThis.ShanheCombat;
  const arenaRules = globalThis.ShanheArena;
  const arenaAbilities = globalThis.ShanheArenaAbilities.ABILITIES;
  const weaponNames = { sword: '剑', spear: '长矛', hammer: '战锤', bow: '弓' };
  const arenaScale = 9;
  const teamColors = ['#65d9cb', '#fc906d'];
  let pveMatch = null, arenaView = null, arenaFrame = 0, arenaLastFrame = null;

  function openPve() {
    try {
      if (pveMatch?.battle?.result && !$('dialog').open) {
        pveMatch = null;
        arenaView = null;
      }
      pveMatch ??= pve.create(S.cardCatalog());
      showPve();
    } catch (error) {
      dialog('演武 · PVE', '<p role="alert">' + esc(error.message) + '</p>');
    }
  }

  function showPve() {
    const { offer, player, computer, battle, map: pickedMap } = pveMatch;
    if (battle) { showArena(battle); return; }
    let body;
    if (offer.length) {
      const cards = offer.map((card,i) => `<button type="button" class="pve-pick rank-${pve.tiers[card.tier]}" data-pve-pick="${i}">
        <strong>${esc(card.name)}</strong><small>${card.rank ?? pve.tiers[card.tier]} · ${weaponNames[combat.combatProfile(card).weapon]}</small>
        ${card.abilities.map(id => `<span class="arena-draft-ability"><b>${arenaAbilities[id].name}</b><br>${arenaAbilities[id].description}</span>`).join('')}
        <span>力量 ${card.base[0]} · 体质 ${card.base[1]}</span><span>敏捷 ${card.base[2]} · 统御 ${card.base[5]}</span></button>`).join('');
      const lineup = (name,cards) => `<details><summary>${name} · ${cards.length} 人</summary><p class="quiet">${cards.map(card=>esc(card.name)).join('、') || '尚未选人'}</p></details>`;
      body = `<p class="quiet">双方各 15 名核心与 20 名杂兵。核心阵亡后永久退场。</p>
        <p>第 ${player.length + 1} / ${pve.size} 轮 · ${pve.tiers[offer[0].tier]} · 选一张，另一张归电脑</p>
        <div class="pve-columns">${cards}</div>${lineup('我方',player)}${lineup('电脑',computer)}`;
    } else {
      const names = cards => cards.map(card=>esc(card.name)).join('、');
      body = `<p>我方 · 15 人</p><p class="quiet">${names(player)}</p><p>电脑 · 15 人</p><p class="quiet">${names(computer)}</p>
        <button class="dialog-action primary" id="pve-battle" type="button">进入筹备布防</button>`;
    }
    dialog('演武 · 轮抽',`<section class="arena-map-brief"><h3>${esc(pickedMap.name)}</h3><p>${esc(pickedMap.description)}</p>
      <ul aria-label="环境标签">${pickedMap.tags.map(tag => `<li>${esc(tag)}</li>`).join('')}</ul></section>${body}
      <button class="arena-map-reroll" id="arena-draft-redo" type="button">重抽地图与阵容</button>`);
    $('dialog-body').querySelectorAll('[data-pve-pick]').forEach(button => button.addEventListener('click',() => {
      const card = offer[Number(button.dataset.pvePick)];
      if (pve.choose(pveMatch,card.key)) {
        showPve();
        $('dialog-body').querySelector('button')?.focus();
      }
    }));
    $('pve-battle')?.addEventListener('click',() => {
      if (pve.begin(pveMatch)) showPve();
    });
    $('arena-draft-redo')?.addEventListener('click',restartDraft);
  }

  function restartDraft() {
    stopArena();
    pveMatch = null;
    arenaView = null;
    openPve();
  }

  function showArena(battle) {
    stopArena();
    if (arenaView?.battle !== battle) {
      const terrain = arenaTerrain(battle.arena);
      arenaView = { battle, terrain, effects: [], kills: [], clock: 0, carry: 0, speed: 1, paused: false };
    }
    const view = arenaView;
    const sides = battle.teams.map((team, i) => {
      const ur = team.find(unit => unit.card.tier === 4);
      return `<section class="arena-side arena-side-${i}"><div class="arena-faction"><b>${i ? '电脑部落' : '我方部落'}</b> <small><span class="arena-ur-mark">◆</span> ${esc(ur.card.name)} <span id="arena-ur-${i}"></span></small></div>
        <div>主城 <strong id="arena-city-${i}"></strong></div><progress id="arena-citybar-${i}" max="${battle.bases[i].city.maxHp}" aria-label="${i ? '电脑' : '我方'}主城生命"></progress>
        <div class="arena-counts"><span>核心 <b id="arena-count-${i}"></b></span><span>杂兵 <b id="arena-regular-${i}"></b></span><span>精锐 <b id="arena-elites-${i}"></b></span></div>
        <small class="arena-stock" id="arena-stock-${i}"></small></section>`;
    });
    dialog('演武竞技场', `<div class="arena-top"><div class="arena-center"><strong>${esc(battle.arena.template.name)}</strong><span id="arena-status" role="status"></span><span id="arena-clock"></span></div>
      <div class="arena-controls"><div class="arena-speed" role="group" aria-label="演武倍速"><button type="button" id="arena-1x">1×</button><button type="button" id="arena-2x">2×</button></div>
        <button type="button" id="arena-pause"></button><button type="button" id="arena-replay">原阵容重开</button><button type="button" id="arena-redraft">重新轮抽</button></div>
      </div><div class="arena-score">${sides.join('')}</div>
      <canvas id="arena-canvas" width="${view.terrain.width}" height="${view.terrain.height}" aria-label="演武场，我方在左，电脑在右">实时演武场</canvas>
      <div class="arena-legend" aria-label="画面图例">◆ UR　■ SSR　○ SR　<span>锋 无双</span><span>旗 统帅</span><span>炮 炮塔</span><span>阵 结界</span></div>
      <div class="arena-report"><h3>战报</h3><ol id="arena-kills" aria-label="最近战报"></ol></div>`, true);
    view.canvas = $('arena-canvas');
    view.ctx = view.canvas.getContext('2d');
    view.shownKills = null;
    for (const speed of [1, 2]) {
      $('arena-' + speed + 'x').addEventListener('click', () => {
        view.speed = speed;
        arenaLastFrame = null;
        updateArenaHud(view);
      });
    }
    $('arena-pause').addEventListener('click', () => {
      view.paused = !view.paused;
      stopArena();
      updateArenaHud(view);
      if (!view.paused) arenaFrame = requestAnimationFrame(frameArena);
    });
    $('arena-replay').addEventListener('click', () => {
      if (pve.begin(pveMatch, { replay: true })) showPve();
    });
    $('arena-redraft').addEventListener('click',restartDraft);
    renderArena(view);
    updateArenaHud(view);
    if (!view.paused && (!battle.result || view.effects.length)) arenaFrame = requestAnimationFrame(frameArena);
  }

  function stopArena() {
    cancelAnimationFrame(arenaFrame);
    arenaFrame = 0;
    arenaLastFrame = null;
  }

  function frameArena(now) {
    arenaFrame = 0;
    const view = arenaView;
    if (!$('dialog').open || !view.canvas.isConnected || view.paused) { stopArena(); return; }
    const dt = arenaLastFrame === null ? 0 : Math.min(.12, (now - arenaLastFrame) / 1000) * view.speed;
    arenaLastFrame = now;
    if (view.battle.result) {
      view.clock += dt;
    } else {
      view.carry += dt;
      while (view.carry >= combat.STEP && !view.battle.result) {
        view.carry -= combat.STEP;
        const events = view.battle.step();
        for (const event of events) arenaEffect(view, event);
      }
      view.clock = view.battle.elapsed;
    }
    view.effects = view.effects.filter(effect => view.clock - effect.time < effect.life);
    renderArena(view);
    updateArenaHud(view);
    if (!view.battle.result || view.effects.length) arenaFrame = requestAnimationFrame(frameArena);
  }

  function updateArenaHud(view) {
    const { battle, speed, paused } = view;
    const set = (id, value) => {
      const element = $(id);
      if (element.textContent !== value) element.textContent = value;
    };
    battle.bases.forEach(({ city, regular, core, elites, camp }, i) => {
      const ur = battle.teams[i].find(unit => unit.card.tier === 4);
      const hp = Math.round(city.hp);
      const bar = $('arena-citybar-' + i);
      if (bar.value !== hp) bar.value = hp;
      set('arena-city-' + i, `${hp} / ${city.maxHp}`);
      set('arena-count-' + i, `${core}/${pve.size}`);
      set('arena-regular-' + i, `${regular}/${arenaRules.REGULAR_CAP}`);
      set('arena-elites-' + i, String(elites));
      const { food, wood, stone, iron } = camp.store;
      set('arena-stock-' + i, `粮 ${Math.floor(food)} · 木 ${Math.floor(wood)} · 石 ${Math.floor(stone)} · 铁 ${Math.floor(iron)}`);
      set('arena-ur-' + i, ur.hp ? Math.ceil(ur.hp / ur.maxHp * 100) + '%' : '阵亡');
    });
    const seconds = Math.floor(battle.elapsed);
    const clock = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
    set('arena-clock', battle.phase === 'prep' ? `${Math.ceil(Math.max(0,battle.prepTime - battle.tick * combat.STEP))} 秒` : clock);
    const victor = { player: '我方获胜', computer: '电脑获胜', draw: '平局' }[battle.result];
    const cause = battle.result === 'draw' ? '双方同刻失守' : battle.resultCause?.[battle.result === 'player' ? 1 : 0] === 'capital' ? '主城失守' : '核心全灭';
    const phase = battle.phase === 'prep' ? '筹备布防' : '全面开战';
    set('arena-status', victor ? `${victor} · ${cause}` : paused ? `${phase} · 已暂停` : phase);
    set('arena-pause', paused ? '继续' : '暂停');
    $('arena-pause').disabled = Boolean(battle.result);
    for (const rate of [1, 2]) $('arena-' + rate + 'x').setAttribute('aria-pressed', String(rate === speed));
    if (view.shownKills === view.kills[0]) return;
    view.shownKills = view.kills[0];
    const report = $('arena-kills');
    report.replaceChildren(...(view.kills.length ? view.kills : ['携带物资的工兵开始采运和布防。']).map(text => {
      const li = document.createElement('li');
      li.textContent = text;
      return li;
    }));
  }

  function arenaTerrain({ width, height, data, seed, id, routes }) {
    const canvas = document.createElement('canvas');
    canvas.width = width * arenaScale;
    canvas.height = height * arenaScale;
    const ctx = canvas.getContext('2d', { alpha: false });
    const palette = ['#265963','#4e8780','#657a4d','#395d40','#596557','#bdb081','#889153'];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const p = S.index(x,y), type = data.tiles[p], fleck = S.hash(seed + p * 293);
        const px = x * arenaScale, py = y * arenaScale;
        const shore = type === S.T.sea && ((x && data.tiles[p - 1] > 0) ||
          (x + 1 < width && data.tiles[p + 1] > 0) || (y && data.tiles[p - width] > 0) || data.tiles[p + width] > 0);
        pixel(ctx,px,py,arenaScale,arenaScale,shore ? '#397471' : palette[type]);
        if (type === S.T.rock) {
          pixel(ctx,px+1,py+5,8,3,'#424e44');
          pixel(ctx,px+2,py+2,5,5,'#828577');
          pixel(ctx,px+3,py+1,3,2,'#a8a68e');
        } else if (type <= S.T.ford && (fleck > .72 || type === S.T.ford)) {
          pixel(ctx,px+1,py+3,fleck > .65 ? 5 : 3,1,type === S.T.sea ? '#4a8180' : '#9ab89c');
        } else if (fleck < .35) pixel(ctx,px+3,py+6,2,1,'#cbd39b3c');
        arenaResource(ctx,data,p,id,fleck);
      }
    }
    for (const route of routes) {
      const x = (S.xOf(route.gate) + 1) * arenaScale, y = (S.yOf(route.gate) + .5) * arenaScale;
      for (const offset of [-1,1]) {
        pixel(ctx,x + offset * 16 - 1,y - 20,3,8,'#4a4a37');
        pixel(ctx,x + offset * 16 - 3,y - 20,7,3,'#cfbe89');
      }
    }
    return canvas;
  }

  function arenaResource(ctx, data, p, id, fleck, spent = false) {
    const x = S.xOf(p) * arenaScale, y = S.yOf(p) * arenaScale;
    const kind = data.resource[p];
    if (spent) {
      if (kind === S.RESOURCE.wood) {
        pixel(ctx,x,y,arenaScale,arenaScale,'#486448');
        pixel(ctx,x+3,y+4,4,3,'#9c7852');
        pixel(ctx,x+3,y+4,4,1,'#cba474');
      } else pixel(ctx,x+2,y+2,6,6,data.tiles[p] === S.T.meadow ? '#889153' : '#657a4d');
      return;
    }
    if (kind === S.RESOURCE.wood || !kind && data.tiles[p] === S.T.forest && id === 'rainforest' && fleck < .45) {
      tree(ctx,x,y,fleck > .48);
    } else if (kind >= S.RESOURCE.stone) {
      pixel(ctx,x+2,y+4,6,3,'#4b5347');
      pixel(ctx,x+3,y+2,4,4,kind === S.RESOURCE.iron ? '#bd8560' : '#aeac91');
      pixel(ctx,x+3,y+2,2,1,'#ded2a7');
    } else if (kind === S.RESOURCE.food) {
      pixel(ctx,x+2,y+4,6,3,'#425e3c');
      pixel(ctx,x+3,y+3,2,2,'#dc9e68');
      pixel(ctx,x+6,y+5,1,1,'#f6c980');
    }
  }

  function arenaEffect(view, event) {
    const { type, unit, source } = event;
    if (type === 'resourceSpent' || type === 'resourceRenewed') {
      const { data, id, seed } = view.battle.arena;
      arenaResource(view.terrain.getContext('2d'),data,event.p,id,S.hash(seed + event.p * 293),type === 'resourceSpent');
      return;
    }
    const side = ['我方', '电脑'];
    const text = type === 'war' ? '筹备结束，双方开始推进。' :
      type === 'death' && unit.role === 'core' ? `${side[source.team]} ${source.card.name} 击倒 ${side[unit.team]} ${unit.card.name}` :
      type === 'demolish' ? `${side[unit.team]}${unit.card.name}被摧毁${unit.type === 'depot' ? '，库存大幅损失' : ''}` :
      type === 'built' && ['cannon','frost'].includes(unit.type) ? `${side[unit.team]}建成${unit.card.name}` :
      type === 'summon' ? `${side[unit.team]} ${unit.card.name} 召集精锐` : null;
    if (text) {
      view.kills.unshift(text);
      view.kills.length = Math.min(4, view.kills.length);
    }
    const life = combatEffectLife[type];
    if (!life) return;
    view.effects.push({ x: unit?.x, y: unit?.y, ...event, life });
    if (view.effects.length > 240) view.effects.shift();
  }

  const combatEffectLife = { slash:.19, windup:.25, hit:.67, parry:.62, block:.62, dodge:.57, arrowEnd:1.65, death:.9, dash:.22, backstep:.22, shot:.12,
    sweep:.47, summon:.78, dismiss:.4, explosion:.52, cannonFire:.3, built:.55, demolish:1.2, reinforce:.54, foundation:.5 };

  function arenaArrow(ctx, x, y, angle, color = '#e7d4a7') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = '#382b24';
    ctx.fillRect(-8, -1, 12, 2);
    ctx.fillStyle = color;
    ctx.fillRect(-8, -1, 3, 2);
    ctx.fillRect(2, -2, 3, 4);
    ctx.restore();
  }

  function arenaUnit(ctx, unit, time) {
    const { hp, maxHp, card: { tier } } = unit;
    const fallen = time - unit.fallenAt;
    if (!hp && fallen >= .9) return;
    const x = Math.round(unit.x * arenaScale), y = Math.round(unit.y * arenaScale);
    const gait = unit.stride % 1;
    const hopping = hp && !unit.stun && Math.hypot(unit.vx, unit.vy) > 1;
    const lift = hopping ? Math.round(23 * gait * (1 - gait)) : 0;
    const color = unit.color ?? teamColors[unit.team];
    const core = unit.role === 'core';
    const elite = unit.role === 'elite';
    const rank = tier === 4 ? '#ffdc83' : tier === 3 ? '#d9aeff' : core ? '#ddedab' : elite ? '#b7e8ff' : color;
    const size = (tier === 4 ? 1.13 : core ? .98 : elite ? .8 : .63) * (unit.sizeScale ?? 1);
    const flash = time - unit.hitAt < .08;
    ctx.save();
    ctx.globalAlpha = hp ? 1 : 1 - fallen / .9;
    ctx.translate(x, y);
    ctx.scale(size,size);
    ctx.fillStyle = '#17261c7d';
    ctx.beginPath();
    ctx.ellipse(0, 2, tier === 4 ? 11 : 8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    if (hp && (core || elite)) {
      ctx.strokeStyle = rank;
      ctx.lineWidth = tier === 4 ? 1.8 : 1;
      ctx.beginPath();
      ctx.ellipse(0, 1, tier === 4 ? 11 + Math.sin(time * 4) : 8.5, tier === 4 ? 4.5 : 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(0, -lift);
    if (hp && unit.windupAt > time) ctx.translate(-unit.facing * 2,0);
    ctx.rotate(hp ? 0 : unit.facing * Math.min(1, fallen / .15) * 1.42);
    ctx.scale(unit.facing, 1);
    ctx.fillStyle = flash ? '#fff' : '#262a24';
    ctx.fillRect(-6, -19, 11, 8);
    ctx.fillRect(-7, -12, 13, 9);
    ctx.fillRect(-5, -5, 4, 5);
    ctx.fillRect(2, -5, 4, 5);
    if (tier === 4) {
      ctx.fillStyle = flash ? '#fff' : '#c09351';
      ctx.fillRect(-9, -12, 5, 10);
    }
    ctx.fillStyle = flash ? '#fff' : unit.role === 'worker' ? '#ba9a64' : color;
    ctx.fillRect(-5, -12, 9, 7);
    ctx.fillStyle = flash ? '#fff' : '#edd2a5';
    ctx.fillRect(-4, -18, 8, 5);
    ctx.fillStyle = flash ? '#fff' : rank;
    ctx.fillRect(-6, -20, 11, 3);
    ctx.fillRect(-6, -12, 3, 3);
    ctx.fillStyle = '#222b2a';
    if (!flash) ctx.fillRect(2, -16, 2, 1);
    ctx.fillStyle = '#40322a';
    if (unit.role === 'worker') {
      ctx.fillRect(7,-12,2,11);
      ctx.fillStyle = unit.resident.cargo > 0 ? '#e3b76c' : '#c0c3a5';
      ctx.fillRect(4,-15,unit.resident.cargo > 0 ? 10 : 7,4);
    } else if (unit.weapon === 'bow') {
      ctx.fillRect(7, -14, 2, 14);
      ctx.fillStyle = '#efba71';
      ctx.fillRect(8, -15, 3, 2);
      ctx.fillRect(11, -13, 2, 10);
      ctx.fillRect(8, -3, 3, 2);
    } else {
      ctx.fillRect(7, -11, 2, 10);
      ctx.fillStyle = '#e3e8d2';
      if (unit.weapon === 'hammer') ctx.fillRect(4, -16, 11, 5);
      else if (unit.weapon === 'spear') {
        ctx.fillRect(7, -21, 2, 11);
        ctx.fillRect(6, -20, 4, 4);
      } else {
        ctx.fillRect(7, -17, 3, 10);
        ctx.fillRect(5, -9, 7, 2);
      }
    }
    ctx.restore();
    const symbol = unit.abilities?.find(id => id !== 'brace');
    if (hp && symbol) {
      ctx.fillStyle = '#233029';
      ctx.fillRect(-7,-43-lift,14,13);
      ctx.strokeStyle = rank;
      ctx.lineWidth = 1;
      ctx.strokeRect(-7,-43-lift,14,13);
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = rank;
      ctx.fillText(arenaAbilities[symbol].symbol,0,-32-lift);
    } else if (hp && core) {
      ctx.fillStyle = rank;
      ctx.fillRect(-1.5,-30-lift,3,3);
    }
    if (hp && (unit.showHealth || hp < maxHp && (core || hp < maxHp * .55))) {
      ctx.fillStyle = '#252b20';
      ctx.fillRect(-7, -25 - lift, 14, 2);
      ctx.fillStyle = color;
      ctx.fillRect(-7, -25 - lift, Math.ceil(14 * hp / maxHp), 2);
    }
    if (hp && unit.stun) {
      ctx.fillStyle = '#ffe796';
      for (let i = 0; i < 3; i++) {
        const angle = time * 9 + i * Math.PI * 2 / 3;
        const px = Math.round(Math.cos(angle) * 9), py = (symbol ? -49 : -36) + Math.round(Math.sin(angle) * 3);
        ctx.fillRect(px - 2, py, 5, 1);
        ctx.fillRect(px, py - 2, 1, 5);
      }
    }
    ctx.restore();
  }

  function arenaRing(ctx, x, y, radius, color, line = 2) {
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.arc(x,y,Math.max(.1,radius),0,Math.PI * 2);
    ctx.stroke();
  }

  function arenaConstruction(ctx, site, total, team) {
    const x = (S.xOf(site.p) + .5) * arenaScale, y = (S.yOf(site.p) + .5) * arenaScale;
    pixel(ctx,x-9,y-7,18,14,'#ad966266');
    ctx.strokeStyle = teamColors[team];
    ctx.lineWidth = 1.25;
    ctx.strokeRect(x-9,y-7,18,14);
    pixel(ctx,x-9,y+8,18,2,'#2c362a');
    pixel(ctx,x-9,y+8,18 * Math.min(1,site.progress / total),2,'#efd184');
  }

  function arenaBuilding(ctx, building, time) {
    const { x, y, type, team, hp, maxHp, radius } = building;
    const px = Math.round(x * arenaScale), py = Math.round(y * arenaScale);
    const width = Math.round(radius * arenaScale);
    const color = building.color ?? teamColors[team];
    const fill = (left,top,w,h,ink) => pixel(ctx,px+left,py+top,w,h,ink);
    if (!hp) {
      fill(-width,-5,width*2,9,'#504c3a');
      fill(-width+2,-3,5,4,'#8d8064');
      fill(width-8,-4,6,4,'#716350');
      return;
    }
    if (type === 'palisade') {
      fill(-width-1,1,width*2+2,5,'#3f4532');
      for (let i=-width;i<width;i+=4) {
        fill(i,-10,3,14,'#826846');
        fill(i+1,-13,2,4,'#bf9865');
      }
      fill(-width,-4,width*2,2,color);
    } else if (['house','field'].includes(type)) {
      ctx.save();
      ctx.translate(px - 8,py - 12);
      ctx.scale(2,2);
      shapeBuilding(ctx,{ ...building,p:0 },color);
      ctx.restore();
    } else {
      const capital = type === 'capital', tower = type === 'cannon' || type === 'frost';
      const flash = time - building.hitAt < .08;
      fill(-width-3,0,width*2+6,7,'#263a2ab3');
      fill(-width,-13,width*2,18,flash ? '#e8e9d1' : '#70654c');
      fill(-width+2,-12,width*2-4,13,flash ? '#ffffff' : '#a48e69');
      fill(-width-1,-17,width*2+2,6,capital ? '#464f4c' : '#504e42');
      fill(-width+2,-16,width*2-4,2,color);
      fill(-3,-5,6,10,'#3a3e33');
      if (capital) {
        fill(-width,-26,10,14,'#777b69');
        fill(width-10,-26,10,14,'#777b69');
        fill(-width-2,-28,12,4,'#3d5147');
        fill(width-10,-28,12,4,'#3d5147');
        fill(-2,-36,2,17,'#dfc69a');
        fill(0,-36,13,8,color);
      } else if (tower) {
        fill(-6,-23,12,10,type === 'frost' ? '#a7e8ea' : '#495452');
        if (type === 'cannon') {
          fill(team ? -16 : 4,-23,12,5,'#283b40');
          fill(team ? -16 : 13,-24,3,7,'#c3ab84');
        } else {
          fill(-3,-26,6,11,'#defff9');
          fill(-1,-29,2,5,'#d7fffe');
        }
      } else {
        fill(-width + 1,-20,width * 2 - 2,4,type === 'depot' ? '#caac78' : color);
      }
    }
    if (hp < maxHp) {
      fill(-width,8,width*2,3,'#25362e');
      fill(-width,8,width*2*hp/maxHp,3,color);
    }
  }

  function renderArena(view) {
    const { ctx, terrain, battle, clock, effects } = view;
    ctx.drawImage(terrain, 0, 0);
    const frostRadius = arenaRules.BUILDINGS.frost.aura.range * arenaScale;
    for (const tower of battle.structures) if (tower.type === 'frost' && tower.hp) {
      const x = tower.x * arenaScale, y = tower.y * arenaScale;
      ctx.fillStyle = '#8ee6e928';
      ctx.beginPath();
      ctx.arc(x,y,frostRadius,0,Math.PI * 2);
      ctx.fill();
      arenaRing(ctx,x,y,frostRadius,'#b5ffffa8',2);
      arenaRing(ctx,x,y,frostRadius * (.26 + .71 * ((clock * .65) % 1)),'#c0ffff63',1);
    }
    for (const [team,base] of battle.bases.entries()) {
      if (base.camp.project) arenaConstruction(ctx,base.camp.project,S.structures[base.camp.project.type].work,team);
      for (const plan of base.plans) if (plan.phase === 'building') arenaConstruction(ctx,plan,arenaRules.BUILDINGS[plan.type].work,team);
    }
    drawGroundArrows(ctx,effects,clock);
    for (const unit of [...battle.units,...battle.structures].sort((a, b) => a.y - b.y)) {
      if (unit.structure) arenaBuilding(ctx,unit,clock);
      else arenaUnit(ctx,unit,clock);
    }
    drawBattleShots(ctx,battle.projectiles,battle.shells);
    drawBattleEffects(ctx,effects,clock);
  }

  function drawGroundArrows(ctx,effects,clock) {
    for (const effect of effects) {
      if (effect.type !== 'arrowEnd') continue;
      const age = clock - effect.time;
      ctx.globalAlpha = Math.min(1, (effect.life - age) / .8);
      const flight = effect.blocked ? Math.min(1, age / .22) : 0;
      const hop = 13 * Math.sin(flight * Math.PI);
      arenaArrow(ctx, effect.x * arenaScale + Math.cos(effect.angle) * 11 * flight,
        effect.y * arenaScale + Math.sin(effect.angle) * 11 * flight - hop, effect.angle);
    }
    ctx.globalAlpha = 1;
  }

  function drawBattleShots(ctx,arrows,shells) {
    for (const arrow of arrows) {
      const progress = arrow.traveled / arrow.length;
      const height = 13 + 57 * progress * (1 - progress) - 13 * progress;
      const slope = (44 - 114 * progress) / (arrow.length * arenaScale);
      arenaArrow(ctx, arrow.x * arenaScale, arrow.y * arenaScale - height, Math.atan2(arrow.dy - slope, arrow.dx), arrow.reflections ? '#fff0a2' : '#e7d4a7');
    }
    for (const shell of shells) {
      const t = shell.progress;
      const x = (shell.source.x + (shell.x - shell.source.x) * t) * arenaScale;
      const y = (shell.source.y + (shell.y - shell.source.y) * t) * arenaScale - 85 * t * (1 - t) - 17 * (1 - t);
      pixel(ctx,x-4,y-4,8,8,'#2c3432');
      pixel(ctx,x-2,y-3,5,4,'#fff0a1');
      pixel(ctx,x-1,y-2,3,2,'#db8a48');
    }
  }

  function drawBattleEffects(ctx,effects,clock) {
    for (const effect of effects) {
      const { type, unit, time, life } = effect;
      const age = clock - time, fade = 1 - age / life;
      const x = effect.x * arenaScale, y = effect.y * arenaScale;
      ctx.save();
      if (['sweep','explosion','summon','dismiss','reinforce','built','foundation','demolish','cannonFire'].includes(type)) {
        const color = type === 'sweep' ? '#ffe2a0' : ['explosion','demolish','cannonFire'].includes(type) ? '#ffb16f' : '#adf9f4';
        const reach = (effect.radius ?? (type === 'summon' ? 3.4 : 1.9)) * arenaScale;
        const radius = reach * (.24 + (1 - fade) * .76);
        ctx.globalAlpha = fade * .85;
        arenaRing(ctx,x,y,radius,color,type === 'sweep' ? 4 : 2);
        if (type === 'sweep' || type === 'explosion' || type === 'summon') {
          arenaRing(ctx,x,y,radius * .72,color,1.5);
          for (let i = 0; i < 9; i++) {
            const angle = (i / 9) * Math.PI * 2 + age;
            pixel(ctx,x + Math.cos(angle) * radius,y + Math.sin(angle) * radius,3,3,color);
          }
        }
      } else if (type === 'slash') {
        const reach = combat.WEAPONS[unit.weapon].range * arenaScale;
        const width = unit.weapon === 'hammer' ? 1.23 : .7;
        ctx.globalAlpha = fade;
        ctx.strokeStyle = unit.weapon === 'hammer' ? '#ffd682' : '#fff4cd';
        ctx.lineWidth = unit.weapon === 'hammer' ? 4 : 2;
        ctx.beginPath();
        ctx.arc(x, y - 9, reach * (.64 + .36 * (1 - fade)), effect.angle - width, effect.angle + width);
        ctx.stroke();
      } else if (['hit', 'parry', 'block', 'dodge'].includes(type)) {
        const guarded = type !== 'hit';
        const label = guarded ? { parry: '弹反', block: '格挡', dodge: '闪避' }[type] : String(effect.damage);
        ctx.globalAlpha = Math.min(1, fade * 2);
        ctx.fillStyle = guarded ? '#acf4e6' : effect.critical ? '#ffdd75' : '#fff4dd';
        ctx.strokeStyle = '#25251b';
        ctx.lineWidth = 3;
        ctx.font = `bold ${effect.critical ? 19 : 13}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        const textY = y - 24 - age * 31;
        if (unit.role === 'core' || effect.critical) {
          ctx.strokeText(label,x,textY);
          ctx.fillText(label,x,textY);
        }
        if (age < .27 && type !== 'dodge') {
          ctx.globalAlpha = 1 - age / .27;
          for (let i = 0; i < 6; i++) {
            const angle = i * 2.399 + unit.index;
            const reach = age * (37 + (i % 3) * 25);
            ctx.fillStyle = guarded ? '#e7fff3' : i % 2 ? '#a23e38' : '#ffb47b';
            ctx.fillRect(x + Math.cos(angle) * reach, y - 9 + Math.sin(angle) * reach, i % 2 ? 2 : 3, 2);
          }
        }
      } else if (type === 'windup') {
        ctx.globalAlpha = fade;
        arenaRing(ctx,x,y,4 + age*12,'#f0c389',1.2);
      } else if (type === 'dash' || type === 'backstep' || type === 'shot') {
        ctx.globalAlpha = fade * .58;
        ctx.fillStyle = type === 'shot' ? '#ffdd93' : '#dfd2a0';
        for (let i = 0; i < 4; i++) ctx.fillRect(x + (i - 2) * 4 * (1 + age * 3), y - i % 2 * 4, 2, 2);
      }
      ctx.restore();
    }
  }

  function odds() {
    S.observeTime(world,gameNow());
    const odds=S.cardOdds(world);
    const rows=[
      ['N',odds.n,''],['R',odds.r,''],['SR',odds.sr,'世界 3 级 · 首次投放满 24 小时（'+odds.srClock+'）'],
      ['SR+',odds.plus,odds.plusUnlocked?'本世界的 SR+ 名士已全部获得':'世界 4 级 · 首次投放满 48 小时（'+odds.plusClock+'）'],
      ['SSR',odds.ssr,'世界 5 级 · 达到世界 3 级后至少 24 小时'],
      ['UR',odds.ur,'世界 7 级 · 达到世界 3 级后至少 48 小时']
    ];
    const total = odds.sr + odds.plus + odds.ssr + odds.ur;
    dialog(`世界 ${world.level} 级 · 人物卡池`,`<table class="odds-table"><thead><tr><th scope="col">稀有度</th><th scope="col">单张概率</th></tr></thead><tbody>${rows.map(([label,weight,note])=>`<tr class="rank-${label==='SR+'?'SR':label}"><td><strong>${label}</strong></td><td>${weight?`${weight/100}%`:`0% · ${esc(note)}`}</td></tr>`).join('')}</tbody></table><p class="quiet">SR 及以上合计 ${number(total/100,3)}%，较世界 1 级增加 ${number(total/100,3)} 个百分点。SR+ 计入 SR 总概率。</p>`);
  }

  function diplomacyTool(source) {
    const targets = world.camps.filter(camp => camp.formed && camp.tribe !== source.tribe && S.distance(camp.p,source.p) <= 40 && S.members(world,camp).length);
    dialog('干预部落关系', targets.length ? `<p class="quiet">提高双方敌对度。若可步行抵达，双方将在三日内进入战前集结。</p>${targets.map(camp =>
      `<button type="button" class="dialog-action" data-provoke="${camp.id}">${esc(source.name)} ／ ${esc(camp.name)}</button>`).join('')}` : '<p>附近没有可干预的部落。</p>');
    $('dialog-body').querySelectorAll('[data-provoke]').forEach(button => button.addEventListener('click',async () => {
      let result = '当前世界已切换。';
      const currentWorld = world;
      await updateRecord(record => {
        if (world!==currentWorld || !sameWorld(record)) return false;
        result = S.provokeWar(world,source.id,Number(button.dataset.provoke));
        return !result && checkpoint(record);
      });
      if (!result) { $('dialog').close();renderSide(); }
      notification(result ?? '双方进入备战。');
    }));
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
        cards = S.openPack(world,gameNow());
        return Boolean(cards.length) && checkpoint(record);
      });
      if (!cards.length) return;
      $('dialog').close();renderHand();renderHeader();updateHints();
      notification(`世界发展卡包 · 获得 ${cards.length} 张人物卡。`);
    });
  }

  function refreshWorld() {
    selected=null;selectedCard=null;attackPicker=null;hover=-1;following=false;
    lastQuarrelSound=null;
    changeSpeed(0);paintTerrain();fit();renderHand();renderHeader();setTab('observe');updateHints();
    if(starting)menuDetails();
  }

  function confirmNewWorld(scenario = null) {
    const intro=scenario==='ford'?'<p class="quiet">西岸多粮，东岸多林矿，两岸共用一个渡口。可以先后投放，也可以两岸同时开荒。</p>':'';
    dialog(scenario==='ford'?'两岸一渡口':'新建自然世界', intro + '<p class="quiet">新世界有 30 次开荒抽卡机会。当前世界的手牌、居民和进度将被替换，每日签到和在线活动记录属于本机档案。</p><button class="dialog-action primary" id="confirm-world">确认新建</button>');
    $('confirm-world').addEventListener('click',async()=>{
      let created = false;
      await updateRecord(record => {
        if (!sameWorld(record)) return false;
        world=scenario==='ford'?S.create(S.DEFAULT_SEED,scenario):S.create(Math.floor(Math.random()*2000000000)+1);
        created = true;
        return checkpoint(record);
      });
      if (created) {
        playView=null;
        refreshWorld();$('dialog').close();
        if(starting)enterWorld();
        notification('新世界 · 30 次开荒抽卡机会。');
      }
    });
  }

  function settings() {
    dialog('存档与设置', '<p class="quiet">当前世界保存在本机浏览器。单击「保存世界」也可立即写入。</p><button class="dialog-action" id="save-now">保存世界</button><button class="dialog-action" id="settings-sound" aria-pressed="true">界面音效 · <span></span></button><button class="dialog-action" id="new-world">新建自然世界</button><button class="dialog-action" id="back-to-start">返回主菜单</button>');
    renderSound();
    $('save-now').addEventListener('click',async()=>notification(await save()?'世界已保存。':'浏览器存档不可用。'));
    $('settings-sound').addEventListener('click',toggleSound);
    $('new-world').addEventListener('click',()=>confirmNewWorld());
    $('back-to-start').addEventListener('click',returnToMenu);
  }

  function frame(now) {
    const elapsed=lastFrame?Math.min(72,now-lastFrame):0;lastFrame=now;
    if (starting) {
      menuCamera(now);
      if (!$('dialog').open || !arenaView?.canvas?.isConnected) drawWorld(reducedMotion.matches?startOpened:now);
      if ($('start-actions').hidden) {
        startScreen.setAttribute('aria-busy','false');
        $('start-loading').hidden=true;
        $('start-actions').hidden=false;
        $('start-atlas').hidden=false;
        $('start-enter').focus({preventScroll:true});
      }
      requestAnimationFrame(frame);
      return;
    }
    if(speed && world.units.length) {
      const step=TICK_INTERVAL/speed;
      accumulator+=elapsed;
      let steps=0;while(accumulator>=step && steps<5){S.advance(world,1,gameNow());accumulator-=step;steps++;}
    }
    if(now-lastStatus>490) {
      if (rewardWorld !== world) { rewardWorld=world;rewardTick=world.tick; }
      const reward = world.events.find(event=>event.type==='里程碑奖励' && event.tick>rewardTick);
      if (reward) notification(reward.message);
      rewardTick=world.tick;
      const minute=Math.floor(gameNow()/60_000);
      renderHeader();
      if(speed || minute!==lastClockMinute)renderSide();
      lastClockMinute=minute;lastStatus=now;
    }
    if(speed && now-lastSave>2800){save();lastSave=now;}
    drawWorld(now);requestAnimationFrame(frame);
  }

  function feedbackButton(target) {
    const button=target.closest?.('#start-screen button, #dialog button, #settings, .draw-buttons button');
    return button && !button.disabled && !button.hidden ? button : null;
  }

  $('start-enter').addEventListener('click',enterWorld);
  $('start-pve').addEventListener('click',openPve);
  $('dialog').addEventListener('close', () => { if (!$('dialog').open) stopArena(); });
  $('start-new').addEventListener('click',()=>confirmNewWorld());
  $('start-ford').addEventListener('click',()=>confirmNewWorld('ford'));
  $('start-sound').addEventListener('click',toggleSound);
  $('start-views').addEventListener('click',event=>{
    const button=event.target.closest('[data-scenery]');
    if(button)chooseScenery(Number(button.dataset.scenery));
  });
  document.addEventListener('pointerover',event=>{
    const button=feedbackButton(event.target);
    if(event.isTrusted && event.pointerType==='mouse' && button && !button.contains(event.relatedTarget)) playFeedback('tick');
  });
  document.addEventListener('focusin',event=>{
    if(event.isTrusted && feedbackButton(event.target)?.matches(':focus-visible')) playFeedback('tick');
  });
  document.addEventListener('click',event=>{
    const button=feedbackButton(event.target);
    if(event.isTrusted && button && !['start-sound','settings-sound'].includes(button.id)) playFeedback('confirm',true);
  },true);
  document.addEventListener('keydown',event=>{
    if(!starting || $('start-actions').hidden || $('dialog').open) return;
    const current = document.activeElement;
    if(['Enter',' '].includes(event.key) && current?.matches('#start-screen button:not([hidden])')) {
      event.preventDefault();
      current.dataset.pressed='';
      return;
    }
    const scenery=current?.closest('#start-views');
    const vertical=['ArrowUp','ArrowDown'].includes(event.key);
    const horizontal=['ArrowLeft','ArrowRight'].includes(event.key);
    if(!vertical && !horizontal)return;
    const useViews=scenery || horizontal;
    const group=useViews?$('start-views'):$('start-actions');
    const buttons=Array.from(group.querySelectorAll('button:not([hidden])'));
    const index=buttons.indexOf(current), change=['ArrowDown','ArrowRight'].includes(event.key)?1:-1;
    event.preventDefault();
    if(event.isTrusted)playFeedback('tick',true);
    const next=index<0?(change>0?0:buttons.length-1):(index+change+buttons.length)%buttons.length;
    buttons[next].focus({preventScroll:true});
  });
  startScreen.addEventListener('keyup',event=>{
    const button=event.target;
    if(!['Enter',' '].includes(event.key) || !button.matches('button[data-pressed]'))return;
    event.preventDefault();
    delete button.dataset.pressed;
    if(event.isTrusted && button.id!=='start-sound')playFeedback('confirm',true);
    button.click();
  });
  startScreen.addEventListener('focusout',event=>{delete event.target.dataset.pressed;});

  $('side-content').addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.action==='world'){cancel(false);selected=null;following=false;setTab('observe');}
    if(button.dataset.action==='provoke' && selected?.kind==='camp'){
      const source=S.reportCamp(world,selected.id);
      if(source?.formed)diplomacyTool(source);
    }
    if(button.dataset.action==='attack'){
      const unit=selected?.kind==='unit' ? S.personAt(world,selected.id) : null;
      if(!unit?.alive)return;
      if(attackPicker===unit.id){cancel();return;}
      cancel(false);
      following=false;
      attackPicker=unit.id;
      updateHints();renderSide();
    }
    if(button.dataset.action==='stop-attack' && selected?.kind==='unit'){
      const id=selected.id;
      cancel(false);
      updateRecord(record=>sameWorld(record) && S.stopAttack(world,id) && checkpoint(record)).then(()=>renderSide());
    }
    if(button.dataset.action==='follow'){
      const unit=selected?.kind==='unit' ? S.personAt(world,selected.id) : null;
      if(unit?.alive){following=!following;if(following)focus(unit.p);renderSide();}
    }
    if(button.dataset.focus!==undefined){following=false;focus(Number(button.dataset.focus));renderSide();}
    if(button.dataset.person){
      if(attackPicker!==null)sendAttack(Number(button.dataset.person));
      else showUnit(button.dataset.person,true);
    }
    if(button.dataset.camp)showCamp(button.dataset.camp,true);
    if(button.dataset.event!==undefined){const item=world.events[Number(button.dataset.event)];if(item?.at!==null){following=false;focus(item.at);if(item.unit)showUnit(item.unit);}}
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
  $('zoom-fit').addEventListener('click',()=>{following=false;fit();updateHints();renderSide();});
  $('terrain').addEventListener('click',event=>{showBounds=!showBounds;event.currentTarget.setAttribute('aria-pressed',String(showBounds));});
  document.addEventListener('visibilitychange',()=>{
    arenaLastFrame = null;
    if (document.hidden) { sampleOnline(true);save(); }
    else { visibleSince=performance.now();sampleOnline(); }
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('dialog').open)cancel();});
  map.addEventListener('wheel',event=>{event.preventDefault();const pos=local(event);zoomAt(event.deltaY<0?1.18:1/1.18,pos.x,pos.y);hover=tileAt(pos.x,pos.y);updateHints();},{passive:false});
  map.addEventListener('pointerdown',event=>{if(event.button!==0)return;const pos=local(event);pointer={...pos,centerX:camera.x,centerY:camera.y,active:false};map.setPointerCapture(event.pointerId);});
  map.addEventListener('pointermove',event=>{
    const pos=local(event);
    if(pointer){if(!pointer.active&&Math.hypot(pos.x-pointer.x,pos.y-pointer.y)>5){pointer.active=true;if(following){following=false;renderSide();}map.classList.add('dragging');}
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

  paintTerrain();resize();fit();menuDetails();renderSound();new ResizeObserver(resize).observe(map);
  changeSpeed(0);renderHand();renderHeader();setTab('observe');updateHints();sampleOnline();
  setInterval(sampleOnline,1000);requestAnimationFrame(frame);
})();
