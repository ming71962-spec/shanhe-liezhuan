
(function(root){
  'use strict';
  const S=root.Shanhe,B=root.ShanheSandbox,combat=root.ShanheCombat;
  const arenaAbilities=root.ShanheAbilities.ABILITIES;
  const arenaRules={BUILDINGS:root.ShanheAbilities.DEFENSES};
  const { WIDTH,HEIGHT,T }=S, P=8, arenaScale=9, TICK_INTERVAL=600;
  const colors=['#ffd16b','#58e1eb','#ff8e97','#c7a2ff','#bcdf59','#ffa276','#70b4ff','#f183d3','#70e1ab','#eed39f'];
  const rankColors=['#d0dad4','#8edae8','#c5a5ff','#ffb956','#ff719e'];
  const ocean='#1b5d96';
  const clouds=[
    {x:36,y:88,w:117,rate:9},{x:439,y:151,w:146,rate:11},{x:868,y:270,w:126,rate:10},
    {x:181,y:456,w:164,rate:8},{x:646,y:577,w:121,rate:13},{x:1085,y:735,w:150,rate:10}
  ];
  const weapons=new WeakMap();
  const teamColors=colors;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const tribeColor=id=>colors[(Math.max(1,id??1)-1)%colors.length];
  const campLabel=camp=>camp.formed ? camp.name+'国':camp.name+'营地';
  const combatEffectLife={slash:.19,windup:.25,hit:.67,parry:.62,block:.62,dodge:.57,arrowEnd:1.65,death:.9,dash:.22,backstep:.22,shot:.12,
    sweep:.47,summon:.78,dismiss:.4,explosion:.52,cannonFire:.3,built:.55,demolish:1.2,reinforce:.54,foundation:.5};

  function create(canvas){
    const context=canvas.getContext('2d',{ alpha:false });
    const viewport={width:0,height:0,ratio:1};
    const camera={ x:WIDTH/2,y:HEIGHT/2,scale:1,fit:1 };
    let world, terrain, borders, borderRevision='', kingdomLabels=[];
    const shore=new Map(),wakes=new Map();
    let visibleResidents={ world:null,poses:new Map() };
    let selected,following,showBounds,hover,selectedCard,attackPicker,speed,accumulator,activeBrush,grab,skyEffects;
  function pixel(ctx, x, y, w, h, color) {
    ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
  }

  function tree(ctx, x, y, variant) {
    pixel(ctx,x+2,y+7,6,1,'#2b7446');
    pixel(ctx,x+4,y+4,2,3,'#836641');
    pixel(ctx,x+2,y+2,6,4,'#26714b');
    pixel(ctx,x+3,y+1,4,5,variant ? '#329b53' : '#42a95a');
    pixel(ctx,x+4,y,3,4,variant ? '#69bf59' : '#7cc868');
    pixel(ctx,x+3,y+2,2,2,variant ? '#65b655' : '#92d16e');
    pixel(ctx,x+6,y+3,2,2,'#32834e');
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
    if(building.type==='dock'){
      mark(.1,1,7.8,7,'#53382b');mark(.65,1.6,6.7,5.7,'#be8b56');
      for(let i=2;i<7;i+=1.4)mark(.7,i,6.6,.38,'#76523e');
      mark(.55,.6,1.4,8,'#d1a36d');mark(6.2,.6,1.4,8,'#d1a36d');mark(2.8,1.8,2.8,2,color);
      return;
    }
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

  function drawResident(ctx,x,y,color,{ moving=false, phase=0, facing=1, child=false, flash=false,weapon=null } = {}) {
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
    if(weapon){
      const side=(dx,dy,w,h,ink)=>pixel(ctx,x+4+(facing>0?dx:-dx-w),headY+dy,w,h,ink);
      side(-4,2.6,2,3.5,'#263b44');side(-3.7,2.9,1.4,2.2,'#c0c7ba');side(-3.6,3.4,.75,1.15,color);
      if(weapon==='bow'){
        side(2.8,.3,1.25,1,'#edc48b');side(3.7,1.2,.8,3,'#cca076');side(2.8,4.2,1.1,1,'#edc48b');
        side(3,1.3,.35,2.9,'#f8ecbf');
      }else{
        side(2.4,1.35,.85,4.2,'#634930');
        if(weapon==='hammer')side(1.75,0,2.5,1.55,'#d2ddde');
        else if(weapon==='spear'){side(2.45,-1.1,.75,2.65,'#e3eef8');side(2.04,.02,1.55,.7,'#f6fdff');}
        else {side(2.4,.25,.85,3,'#f1f8ef');side(1.7,3.1,2.15,.6,'#e8be75');}
      }
    }
  }

  function crown(ctx,x,y,king){
    const outline='#23343e', body=king?'#ecae44':'#b9d0df', light=king?'#fff092':'#f0f9ff';
    pixel(ctx,x-7,y-4,14,10,outline);pixel(ctx,x-6,y-3,12,7,body);
    for(const i of [-5,0,5]){pixel(ctx,x+i-1,y-7,3,5,outline);pixel(ctx,x+i-1,y-6,2,4,light);}
    pixel(ctx,x-5,y+1,10,1,light);pixel(ctx,x-1,y-1,2,2,king?'#b34e34':'#4c93ad');
  }

  function markLife(ctx,x,y,kind){
    if(kind==='heart'){
      pixel(ctx,x-4,y-1,3,3,'#ffacc0');pixel(ctx,x+1,y-1,3,3,'#ffacc0');
      pixel(ctx,x-3,y+1,6,2,'#ef759e');pixel(ctx,x-2,y+3,4,1,'#ef759e');pixel(ctx,x-1,y+4,2,1,'#ffacc0');
    }else{
      const ink=kind==='wound'?'#f09878':'#fff1a9';
      pixel(ctx,x-.65,y-3,1.3,6,ink);pixel(ctx,x-3,y-.65,6,1.3,ink);
    }
  }

  function drawAnimal(ctx,a,x,y){
    const wax=a.kind==='deer';
    const facing=S.xOf(a.p)<S.xOf(a.previous)?-1:1;
    const mark=(dx,dy,w,h,ink)=>pixel(ctx,x+(facing>0?dx:-dx-w),y+dy,w,h,ink);
    if(a.hp===0){mark(-4,1,8,2,wax?'#9b7552':'#646c75');return;}
    mark(-5,2,10,1.5,'#344c4662');
    mark(-4,-1.5,7.1,3.6,wax?'#b57542':'#55616a');
    mark(-4,-2,6.7,1.35,wax?'#deac72':'#7e8b91');
    mark(-2.1,1.2,1.1,wax?3:2,'#393b3d');mark(1,1.1,1.2,wax?3:2,'#393b3d');
    mark(2,wax?-3.7:-2.1,4,3.25,wax?'#cd9b62':'#828e94');
    mark(4.85,wax?-3.45:-1.7,1,.65,'#222f31');
    if(wax){
      mark(2.7,-6,1,2.8,'#67563a');mark(4.4,-6,1,2.8,'#67563a');mark(2.3,-5.8,3,1,'#b38761');
      mark(-3.4,-1,1,1,'#ffdfb0');mark(-1.5,-.45,.7,.7,'#ffdfb0');
    }else{
      mark(2,-4,1.1,1.8,'#3c4a53');mark(4,-3.7,1,1.3,'#465862');mark(-6,-2.5,2,1.4,'#565f66');
    }
  }

  function circle(ctx,x,y,r,color,stroke = false) {
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);
    if (stroke) { ctx.strokeStyle = color;ctx.stroke(); } else { ctx.fillStyle = color;ctx.fill(); }
  }

  function residentPositions(units,alpha,actors) {
    const poses = new Map(), bins = new Map();
    for (const unit of units) if (unit.alive && !unit.embarked) {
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
    for (const unit of units) if (unit.alive && !unit.embarked && !actors.has(unit.id)) {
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
    terrainUpdates();
    const alpha = speed === 0 ? 1 : Math.min(1,accumulator / (TICK_INTERVAL / speed));
    const watched = selected?.kind === 'unit' ? S.personAt(world,selected.id) : null;
    const battleView = root.ShanheWorldConflict.visual(world);
    const battleTime = battleView ? battleView.start + (battleView.end-battleView.start)*alpha : world.warClock;
    const battleActors = new Map((battleView?.units ?? []).filter(unit => unit.person.id && unit.hp).map(unit => [unit.person.id,unit]));
    const poses = residentPositions(world.units,reducedMotion.matches ? 1 : alpha,battleActors);
    if(grab)for(const id of grab.ids){
      const pose=poses.get(id), unit=S.personAt(world,id);
      if(pose && unit){pose.x=grab.x+S.xOf(unit.p)-S.xOf(grab.origin);pose.y=grab.y+S.yOf(unit.p)-S.yOf(grab.origin);}
    }
     visibleResidents = { world,poses };
    if (following && watched?.alive) {
      const pose=poses.get(watched.id);
      if(pose)({ x:camera.x,y:camera.y }=pose);
      else { camera.x=S.xOf(watched.p)+.5;camera.y=S.yOf(watched.p)+.5; }
    }
    const ctx = context, ratio = viewport.ratio;
    const xOffset = viewport.width / 2 - camera.x * camera.scale, yOffset = viewport.height / 2 - camera.y * camera.scale;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    pixel(ctx,0,0,viewport.width,viewport.height,ocean);
    ctx.save(); ctx.translate(xOffset,yOffset); ctx.scale(camera.scale / P,camera.scale / P);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(terrain,0,0);
    cloudLayer(ctx,now,true);
    if(showBounds){territory();ctx.drawImage(borders,0,0);}
    foam(ctx,now);
    const observed = selected?.kind === 'unit' ? S.personAt(world,selected.id) : null;
    for (const raid of world.raids ?? []) {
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
      if (tree.open) {
        ctx.globalAlpha=.22;
        for (const p of tree.zone) pixel(ctx,S.xOf(p)*P,S.yOf(p)*P,P,P,'#f9c756');
        ctx.globalAlpha=1;
      }
      const x=S.xOf(tree.p)*P+P/2, y=S.yOf(tree.p)*P+P/2;
      pixel(ctx,x-1,y-1,2,5,'#765030');
      circle(ctx,x,y-4,5,tree.open?'#f4c759':'#a69a63');
      if(tree.open)circle(ctx,x+3,y-3,1.8,'#fff3bb');
    }
    for(const raid of world.raids??[])if(!raid.camp || S.dayOf(world)<raid.breakthrough){
      for(const [i,unit] of raid.people.entries())if(unit.hp)drawResident(ctx,S.xOf(raid.p)*P+i%3*3-3,S.yOf(raid.p)*P+Math.floor(i/3)*4-3,'#e29a7b');
    }
    for (const p of world.map.deposits) {
      const iron = world.map.resource[p] === S.RESOURCE.iron;
      if (world.map.stock[p] < .65 || iron && !world.ironRevealed) continue;
      const x = S.xOf(p)*P, y = S.yOf(p)*P;
      pixel(ctx,x+1,y+5,6,2,'#444c3d');
      pixel(ctx,x+2,y+3,4,3,iron?'#9b6857':'#a5a590');
      pixel(ctx,x+3,y+2,2,2,iron?'#e69c78':'#c4c3a4');
    }
    const labels=showBounds?[...kingdomLabels]:[], highlights=[], banners=[], occupations=[], plans=[],crowns=[],expressions=[];
    const kingdoms=root.ShanheKingdoms;
    for(const plan of Object.values(world.plots)){
      const person=kingdoms.plotLeader(world,plan), pose=poses.get(person?.id);
      const p=person?.p??plan.p;
      const progress=Math.max(0,Math.min(1,(world.tick/S.DAY-plan.start)/(plan.end-plan.start)));
      plans.push({ x:pose?.x??S.xOf(p)+.5,y:pose?.y??S.yOf(p)+.5,symbol:kingdoms.PLOTS[plan.type][1],progress });
    }
    if (showBounds && world.ford) {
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
    for (const camp of world.camps) {
      const residents = S.members(world,camp);
      if (!camp.formed && !residents.length) continue;
      const x = S.xOf(camp.p) * P + P/2, y = S.yOf(camp.p) * P + P/2, color = tribeColor(camp.tribe);
      for(const building of camp.buildings){
        shapeBuilding(ctx,building,color);
        if(building.type==='forge')smoke(ctx,S.xOf(building.p)*P+6,S.yOf(building.p)*P+1,now,building.p);
      }
      if (camp.project) {
        const bx = S.xOf(camp.project.p)*P, by = S.yOf(camp.project.p)*P;
        pixel(ctx,bx,by+3,8,1,'#ddc78a'); pixel(ctx,bx,by+6,8,1,'#ddc78a');
        pixel(ctx,bx+1,by+1,1,7,'#7e5d3f');pixel(ctx,bx+6,by+1,1,7,'#7e5d3f');
      }
      pixel(ctx,x-3,y+2,6,2,'#4a4732'); pixel(ctx,x-2,y,4,3,'#b17447');
      pixel(ctx,x-1,y-2,2,3,reducedMotion.matches||Math.floor(now/150)%3 ? '#e8b558' : '#f5d178');
      smoke(ctx,x,y-3,now,camp.p);
      const top = Math.min(S.yOf(camp.p),...camp.buildings.map(building=>S.yOf(building.p)),
        camp.project ? S.yOf(camp.project.p) : Infinity);
      if(showBounds && (!camp.formed || camera.scale>=12 || selected?.id===camp.id))
        labels.push({x:x/P, y:top-1, text:camp.formed && world.tribes[camp.tribe]?.seat!==camp.id?camp.name:campLabel(camp), color, active:selected?.kind==='camp' && selected.id===camp.id});
      if(camp.capture>0 || camp.captureLocked)
        occupations.push({x:x/P,y:y/P,color,attacker:tribeColor(camp.captureBy),progress:camp.capture??0,locked:camp.captureLocked});
    }
    for(const boat of world.boats){
      const origin=boat.previous??boat.p, x=S.xOf(origin)+(S.xOf(boat.p)-S.xOf(origin))*alpha+.5,
        y=S.yOf(origin)+(S.yOf(boat.p)-S.yOf(origin))*alpha+.5;
      const camp=S.reportCamp(world,boat.camp), color=tribeColor(camp?.tribe);
      wake(ctx,boat,origin,x*P,y*P,now);
      drawBoat(ctx,x*P,y*P,color);
      const count=boat.stage==='sailing'?boat.people.filter(id=>S.personAt(world,id)?.alive).length:0;
      banners.push({x,y,dx:0,dy:-14,text:'⛵ '+count,color});
    }
    for(const a of world.animals){
      const px=S.xOf(a.previous),py=S.yOf(a.previous),part=reducedMotion.matches?1:alpha;
      const x=(px+(S.xOf(a.p)-px)*part+.5)*P,y=(py+(S.yOf(a.p)-py)*part+.5)*P;
      if(x*camera.scale/P+xOffset<-12 || x*camera.scale/P+xOffset>viewport.width+12 ||
        y*camera.scale/P+yOffset<-12 || y*camera.scale/P+yOffset>viewport.height+12)continue;
      drawAnimal(ctx,a,x,y);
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
    for(const unit of world.units) {
      if (!unit.alive || unit.embarked) continue;
      const visual = poses.get(unit.id), actor = battleActors.get(unit.id);
      const x = (visual.x-.5)*P, y = (visual.y-.5)*P;
      if (x*camera.scale/P+xOffset < -40 || x*camera.scale/P+xOffset > viewport.width+40 ||
          y*camera.scale/P+yOffset < -40 || y*camera.scale/P+yOffset > viewport.height+40) continue;
      const camp = S.reportCamp(world,unit.camp), color = camp ? tribeColor(camp.tribe) : '#f2e2b1';
      const officer=camp?.formed && camp.leader===unit.id, captain=camp?.army?.captain===unit.id;
      let weapon=null;
      if(!actor && (unit.militia||captain)){
        weapon=weapons.get(unit.card);
        if(!weapon){weapon=combat.combatProfile(unit.card).weapon;weapons.set(unit.card,weapon);}
      }
      if (S.isWater(world.map.tiles[unit.p]) && world.map.tiles[unit.p]!==S.T.ford) {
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
          child,weapon,facing:(horizontal||faceX)<0?-1:1, phase:world.tick*2+Math.floor(alpha*4), flash:impact,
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
      if(unit.blessedUntil>world.tick){ctx.lineWidth=1;circle(ctx,x+4,y+6,5,'#ffe679',true);}
      if (unit.favorite || active) highlights.push({x:x/P+.5,y:y/P+.5,tier:unit.card.tier,active,favorite:unit.favorite,officer});
      if(officer)crowns.push({x:visual.x,y:visual.y,king:world.tribes[camp.tribe]?.seat===camp.id});
      if(captain && camp.army.soldiers.length)
        banners.push({x:visual.x,y:visual.y,dx:officer||unit.favorite?26:0,dy:-Math.max(17,camera.scale*.95),text:'⚑ '+camp.army.soldiers.length,color});
      if(unit.lifeEmote && world.tick-unit.lifeEmote.at<3 && (speed || unit.lifeEmote.kind==='heart'))
        expressions.push({x:visual.x,y:visual.y,kind:unit.lifeEmote.kind,officer,age:world.tick-unit.lifeEmote.at});
    }
    worldBattleLayer(ctx,battleView,battleTime,alpha);
    hazards(ctx,now);
    cloudLayer(ctx,now,false);
    if(hover>=0 && activeBrush?.length)for(const p of activeBrush){
      const x=S.xOf(p)*P,y=S.yOf(p)*P;
      ctx.globalAlpha=.15;pixel(ctx,x,y,P,P,'#ffe7a0');ctx.globalAlpha=1;
      ctx.lineWidth=.8;ctx.strokeStyle='#fff1c3';ctx.strokeRect(x+.45,y+.45,P-.9,P-.9);
    }
    ctx.restore();
    for(const unit of highlights){
      const x=xOffset+unit.x*camera.scale,y=yOffset+unit.y*camera.scale;
      const wave=unit.tier>=3&&!reducedMotion.matches?Math.sin(now/280)*1.4:0;
      ctx.lineWidth=unit.active?2:1.45;
      circle(ctx,x,y+2,Math.max(4.5,Math.max(camera.scale*.49,5.9)+wave),rankColors[unit.tier],true);
      if(!unit.favorite)continue;
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 15px system-ui,sans-serif';
      const top=y-Math.max(unit.officer?28:12,camera.scale*.5+(unit.officer?16:0));
      ctx.strokeStyle='#31261a';ctx.lineWidth=3;ctx.strokeText('★',x,top);
      ctx.fillStyle='#ffdf6b';ctx.fillText('★',x,top);
    }
    const used=[];
    for (const label of labels) {
      const x=xOffset+label.x*camera.scale,y=yOffset+label.y*camera.scale;
      if (x<0 || y<8 || x>viewport.width || y>viewport.height || x>lastX || y>lastY) continue;
      const text=(label.flag?'⚑  ':'')+label.text+(label.level?` · ${label.level}级`:'')+(camera.scale>9 && label.seats!=null?` · ${label.seats}人`:'');
      ctx.font=`600 ${camera.scale>9?13:11}px "Microsoft YaHei UI", sans-serif`;ctx.textBaseline='middle';
      const width=ctx.measureText(text).width+13;
      if (!label.active && used.some(other=>Math.abs(x-other.x)<(width+other.w)/2 && Math.abs(y-other.y)<20)) continue;
      used.push({x,y,w:width});
      pixel(ctx,Math.round(x-width/2),Math.round(y-17),width,18,label.active?'#4b4935':'#20352ae9');
      pixel(ctx,Math.round(x-width/2),Math.round(y-17),2,18,label.color);
      ctx.fillStyle='#f0e3b8';ctx.textAlign='center';ctx.fillText(text,x,y-8);
    }
    for(const pin of crowns)crown(ctx,Math.round(xOffset+pin.x*camera.scale),Math.round(yOffset+pin.y*camera.scale-Math.max(9,camera.scale*.6)),pin.king);
    for(const emote of expressions){
      ctx.globalAlpha=1-emote.age*.2;
      markLife(ctx,xOffset+emote.x*camera.scale-(emote.officer?13:0),
        yOffset+emote.y*camera.scale-Math.max(14,camera.scale*.75)-(reducedMotion.matches?0:emote.age*4),emote.kind);
      ctx.globalAlpha=1;
    }
    ctx.font='bold 12px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    for(const banner of banners){
      const x=xOffset+banner.x*camera.scale+banner.dx,y=yOffset+banner.y*camera.scale+banner.dy;
      if(x<-20||x>viewport.width+20||y<-20||y>viewport.height+20)continue;
      const width=Math.max(32,ctx.measureText(banner.text).width+10);
      pixel(ctx,x-width/2,y-8,width,16,'#17252deF');pixel(ctx,x-width/2,y-8,3,16,banner.color);
      ctx.fillStyle=banner.color;ctx.fillText(banner.text,x+1,y);
    }
    for(const bar of occupations){
      const x=xOffset+bar.x*camera.scale,y=yOffset+bar.y*camera.scale-Math.max(32,camera.scale*2), w=53;
      pixel(ctx,x-w/2-2,y-10,w+4,23,'#17232cec');pixel(ctx,x-w/2,y+5,w,5,bar.color);
      pixel(ctx,x-w/2,y+5,w*bar.progress/100,5,bar.attacker);
      ctx.fillStyle='#ffebaa';ctx.fillText(Math.floor(bar.progress)+'%'+(bar.locked?' · 塔':'') ,x,y-2);
    }
    for(const plan of plans){
      const x=xOffset+plan.x*camera.scale-17,y=yOffset+plan.y*camera.scale-Math.max(33,camera.scale*1.55);
      circle(ctx,x,y,12,'#15232eF2');ctx.lineWidth=1.5;circle(ctx,x,y,12,'#b9a586',true);
      ctx.beginPath();ctx.arc(x,y,12,-Math.PI/2,-Math.PI/2+Math.PI*2*plan.progress);
      ctx.lineWidth=2.4;ctx.strokeStyle='#ffcf6b';ctx.stroke();
      ctx.fillStyle='#f7dfb1';ctx.fillText(plan.symbol,x,y);
    }
  }

  function drawBoat(ctx,x,y,color){
    const mark=(dx,dy,w,h,ink)=>pixel(ctx,x+dx,y+dy,w,h,ink);
    mark(-9,2,18,2,'#366f82');mark(-7,5,13,1,'#77bdc0');
    mark(-7,0,14,3,'#423126');mark(-5,3,10,1.5,'#59402c');
    mark(-6,.5,12,1.5,'#bd8b59');mark(-4,2,8,1,'#9a673f');
    mark(0,-9,1,9,'#e4b67f');mark(-5,-7,5,7,color);mark(-3,-9,3,2,color);
    mark(-4,-3,4,.7,'#f2e0ac');mark(1,-9,3,2,color);
  }


    function cloudLayer(ctx,now,shadow){
      const loop=WIDTH*P+240,time=reducedMotion.matches?0:now/1000;
      const bands=[[.29,-.22,.32],[.18,-.08,.65],[.06,.05,.84],[0,.18,1],[.1,.30,.88],[.24,.42,.56]];
      for(const cloud of clouds){
        const x=(cloud.x+time*cloud.rate)%loop-100+(shadow?30:0),y=cloud.y+(shadow?25:0);
        ctx.globalAlpha=shadow ? .15 : .72;
        for(const [shift,height,width] of bands){
          const left=Math.round((x+cloud.w*shift)/3)*3,top=Math.round((y+height*48)/3)*3;
          pixel(ctx,left,top,Math.round(cloud.w*width/3)*3,8,shadow?'#284862':height>.18?'#def0f8':'#fffefa');
        }
        if(!shadow){
          ctx.globalAlpha=.30;
          pixel(ctx,Math.round((x+cloud.w*.21)/3)*3,y-3,Math.round(cloud.w*.43),3,'#ffffff');
        }
      }
      ctx.globalAlpha=1;
    }

    function foam(ctx,now){
      const time=reducedMotion.matches?0:now/1250;
      for(const [p,edges] of shore){
        const x=S.xOf(p)*P,y=S.yOf(p)*P,phase=S.hash(world.seed+p*811);
        const crest=(Math.sin(time*2.2+phase*9)+1)/2;
        ctx.globalAlpha=.24+crest*.55;
        for(const edge of edges){
          const lead=1+Math.floor(phase*3),width=2+Math.floor(crest*3);
          if(edge<2)pixel(ctx,x+(edge===0?0:7),y+lead,1,width,'#ecffff');
          else pixel(ctx,x+lead,y+(edge===2?0:7),width,1,'#ecffff');
        }
      }
      ctx.globalAlpha=1;
    }

    function smoke(ctx,x,y,now,seed){
      const time=reducedMotion.matches?210:now;
      for(let i=0;i<5;i++){
        const life=((time+seed*7+i*210)%1050)/1050,spread=Math.floor(life*3)+1;
        ctx.globalAlpha=(1-life)*.64;
        const dx=Math.floor(life*9+Math.sin(i+life*3)*2),dy=Math.floor(life*21);
        pixel(ctx,x+dx,y-2-dy,spread+1,spread,'#dce2df');
        pixel(ctx,x+dx+1,y-3-dy,spread,1,'#f4efdf');
      }
      ctx.globalAlpha=1;
    }

    function wake(ctx,boat,origin,x,y,now){
      if(reducedMotion.matches)return;
      let trail=wakes.get(boat.id);
      if(trail?.tick!==world.tick && boat.p!==origin){
        trail={tick:world.tick,at:now,dx:S.xOf(boat.p)-S.xOf(origin),dy:S.yOf(boat.p)-S.yOf(origin)};
        wakes.set(boat.id,trail);
      }
      if(!trail)return;
      if(now-trail.at>1050){wakes.delete(boat.id);return;}
      const time=(now-trail.at)/1050;
      for(let i=1;i<=13;i++){
        const age=i/15+time*.55,d=7+i*1.65,width=(i%2?-1:1)*(1.5+i*.45);
        ctx.globalAlpha=Math.max(0,(1-time)*(1-age)*.84);
        pixel(ctx,x-d*trail.dx+width*trail.dy,y-d*trail.dy+width*trail.dx+1,i%3===0?3:2,1,'#f1ffff');
      }
      ctx.globalAlpha=1;
    }

    const palette={
      [T.sea]:['#18578e','#1b6099','#1f66a1','#1b5d96'],
      [T.shallow]:['#3994c7','#41a0d2','#47a4d4','#3d99cb'],
      [T.ford]:['#72c7cf','#78cbd3','#84d4d5','#79cdd0'],
      [T.sand]:['#ecd088','#f0d793','#f3db98','#efd490'],
      [T.grass]:['#6cbb4e','#71bf51','#78c556','#73bf54'],
      [T.meadow]:['#90d15a','#96d65e','#9ed965','#95d560'],
      [T.forest]:['#378d50','#3b9456','#419956','#429652'],
      [T.rock]:['#7b9399','#819b9e','#8da5a9','#859b9f']
    };

    function roadTile(ctx,p,x,y){
      const kind=world.map.road[p];
      if(!kind)return;
      const [edge,ink,light]=kind===2?['#697779','#abb9b0','#d3d9c7']:['#aa804f','#cbab73','#e6c48b'];
      const block=(a,b,w,h)=>{pixel(ctx,x+a,y+b,w,h,edge);pixel(ctx,x+a+.5,y+b+.5,w-1,h-1,ink);};
      block(1.5,1.5,5,5);
      const arms=[[0,1.5,4,5],[4,1.5,4,5],[1.5,0,5,4],[1.5,4,5,4]];
      for(const [i,next] of S.settlementSim.neighbors(p).entries())if(world.map.road[next])block(...arms[i]);
      if(kind===2){
        pixel(ctx,x+2,y+3.35,4,0.6,edge);pixel(ctx,x+4,y+2,.55,1.4,edge);
        pixel(ctx,x+2.3,y+1.85,2.1,.72,light);pixel(ctx,x+3.5,y+4.4,1.85,.65,light);
      }else if(p%3===0){
        pixel(ctx,x+3,y+3,1.25,.65,light);pixel(ctx,x+5,y+5,1,.6,edge);
      }
    }

    function tile(ctx,p){
      const x=S.xOf(p),y=S.yOf(p),px=x*P,py=y*P, type=world.map.tiles[p];
      const roll=S.hash(world.seed+p*1193), tone=Math.floor(roll*4);
      const wet=S.isWater(type), burnt=world.map.burnt?.[p];
      pixel(ctx,px,py,P,P,burnt?'#624b3c':palette[type][tone]);
      shore.delete(p);
      if (burnt) { pixel(ctx,px+2,py+4,3,1,'#3d342d');pixel(ctx,px+6,py+1,1,2,'#9a6e4d');roadTile(ctx,p,px,py);return; }
      const adjacent=[x?world.map.tiles[p-1]:T.sea,x<WIDTH-1?world.map.tiles[p+1]:T.sea,y?world.map.tiles[p-WIDTH]:T.sea,
        y<HEIGHT-1?world.map.tiles[p+WIDTH]:T.sea];
      if(wet){
        if(type!==T.sea && roll<.62)pixel(ctx,px+1,py+3,Math.floor(2+roll*6),1,'#afe8f058');
        const edges=[];
        if(type!==T.sea) for(const [i,other] of adjacent.entries())if(!S.isWater(other)){
          const edge=[[0,0,1,8],[7,0,1,8],[0,0,8,1],[0,7,8,1]][i];
          pixel(ctx,px+edge[0],py+edge[1],edge[2],edge[3],'#bde8ec8c');
          if(roll>.18)edges.push(i);
        }
        if(edges.length)shore.set(p,edges);
        if(type===T.sea && roll>.91)pixel(ctx,px+2,py+5,4,1,'#6eadd447');
        return;
      }
      if(type===T.rock){
        const h=roll>.6 ? 0:2;
        pixel(ctx,px+1,py+6,7,2,'#52777d');pixel(ctx,px+2,py+3,5,4,'#708d93');
        pixel(ctx,px+3,py+h,4,5-h,'#a7bec3');pixel(ctx,px+4,py+h,3,2,roll>.37?'#f4fcf6':'#c9dddd');
        pixel(ctx,px+6,py+5,2,2,'#8daeb4');return;
      }
      if(type===T.forest && (world.map.resource[p]===S.RESOURCE.wood || roll<.42))tree(ctx,px,py,roll>.5);
      else if(type===T.sand)pixel(ctx,px+2,py+4,roll>.55?4:2,1,'#ebce8a');
      else if(roll>.48){
        pixel(ctx,px+1,py+6,3,1,'#bbce7960');pixel(ctx,px+3,py+4,1,1,'#527b47');
        if(type===T.meadow && roll>.7)pixel(ctx,px+5,py+2,1,1,roll>.88?'#f0de81':'#e2ad7f');
      }
      if(world.map.resource[p]===S.RESOURCE.food){pixel(ctx,px+3,py+5,3,2,'#4e763f');pixel(ctx,px+3,py+4,1,1,'#e8b56c');pixel(ctx,px+5,py+5,1,1,'#edbe68');}
      roadTile(ctx,p,px,py);
    }

    function paintTerrain(){
      terrain=document.createElement('canvas');terrain.width=WIDTH*P;terrain.height=HEIGHT*P;
      shore.clear();
      const ctx=terrain.getContext('2d',{ alpha:false });
      for(let p=0;p<WIDTH*HEIGHT;p++)tile(ctx,p);
      world.map.dirty?.clear();
    }

    function terrainUpdates(){
      if(!world.map.dirty?.size)return;
      const ctx=terrain.getContext('2d');
      for(const p of world.map.dirty)tile(ctx,p);
      world.map.dirty.clear();
    }

    function resize(){
      const rect=canvas.getBoundingClientRect();
      if(!rect.width || !rect.height)return;
      const relative=camera.scale/camera.fit;
      Object.assign(viewport,{width:rect.width,height:rect.height,ratio:Math.min(devicePixelRatio||1,2)});
      canvas.width=Math.round(viewport.width*viewport.ratio);canvas.height=Math.round(viewport.height*viewport.ratio);
      camera.fit=Math.min(viewport.width/WIDTH,(viewport.height-Math.min(144,viewport.height*.18))/HEIGHT);
      camera.scale=Math.max(camera.fit*.82,Math.min(38,camera.fit*relative));
    }
    function fit(){camera.x=WIDTH/2;camera.y=HEIGHT/2;camera.scale=camera.fit;}
    function clampCamera(){camera.x=Math.max(0,Math.min(WIDTH,camera.x));camera.y=Math.max(0,Math.min(HEIGHT,camera.y));}
    function atScreen(x,y){return {x:camera.x+(x-viewport.width/2)/camera.scale,y:camera.y+(y-viewport.height/2)/camera.scale};}
    function tileAt(x,y){
      const p=atScreen(x,y);
      return p.x>=0 && p.y>=0 && p.x<WIDTH && p.y<HEIGHT ? S.index(Math.floor(p.x),Math.floor(p.y)):-1;
    }
    function zoom(factor,point={x:viewport.width/2,y:viewport.height/2}){
      const before=atScreen(point.x,point.y);
      camera.scale=Math.min(38,Math.max(camera.fit*.82,camera.scale*factor));
      const after=atScreen(point.x,point.y);
      camera.x+=before.x-after.x;camera.y+=before.y-after.y;clampCamera();
    }
    function focus(p,zoomIn=true){if(p<0)return;camera.x=S.xOf(p)+.5;camera.y=S.yOf(p)+.5;if(zoomIn)camera.scale=Math.max(camera.scale,Math.min(15,camera.fit*2.8));}
    function setWorld(next){
      world=next;B.updateZones(world);paintTerrain();borders=null;borderRevision='';visibleResidents={world:null,poses:new Map()};
      wakes.clear();
      resize();fit();
    }

    function territory(){
      const revision=(world.zoneRevision??0)+':'+(world.map.revision??0)+':'+world.camps.length;
      if(borders && borderRevision===revision)return;
      borderRevision=revision;
      borders=document.createElement('canvas');borders.width=WIDTH*P;borders.height=HEIGHT*P;
      const ctx=borders.getContext('2d'), sums=new Map(), width=B.ZONE*P, zones=world.zones??[];
      for(const [z,id] of zones.entries())if(id){
        const cx=z%B.COLS, cy=Math.floor(z/B.COLS), x=cx*width,y=cy*width,color=tribeColor(id);
        const group=sums.get(id)??{x:0,y:0,count:0};
        group.x+=(cx+.5)*B.ZONE;group.y+=(cy+.5)*B.ZONE;group.count++;sums.set(id,group);
        ctx.globalAlpha=.23;
        for(let ty=0;ty<B.ZONE;ty++)for(let tx=0;tx<B.ZONE;tx++){
          const p=S.index(cx*B.ZONE+tx,cy*B.ZONE+ty);
          if(!S.isWater(world.map.tiles[p]))pixel(ctx,x+tx*P,y+ty*P,P,P,color);
        }
        ctx.globalAlpha=.90;
        const lines=[
          [cx>0 && zones[z-1]===id,x,y,2,width],
          [cx<B.COLS-1 && zones[z+1]===id,x+width-2,y,2,width],
          [cy>0 && zones[z-B.COLS]===id,x,y,width,2],
          [cy<B.ROWS-1 && zones[z+B.COLS]===id,x,y+width-2,width,2]
        ];
        for(const [inland,lx,ly,w,h] of lines)if(!inland) {
          pixel(ctx,lx-1,ly-1,w+2,h+2,'#0b2130');
          pixel(ctx,lx,ly,w,h,color);
        }
      }
      kingdomLabels=[...sums].map(([id,group])=>{
        const camp=S.reportCamp(world,world.tribes[id]?.seat)??world.camps.find(item=>item.tribe===id);
        return { x:group.x/group.count,y:group.y/group.count,text:camp ? root.ShanheKingdoms.name(world,id)+'国':'王国',flag:true,color:tribeColor(id),camp };
      });
    }

    function hazards(ctx,now){
      const { fire }=world.map;
      if(fire)for(let p=0;p<fire.length;p++)if(fire[p]){
        const x=S.xOf(p)*P,y=S.yOf(p)*P,t=(Math.floor((reducedMotion.matches?0:now)/90)+p)%4;
        pixel(ctx,x+1,y+5,6,2,'#d35936');pixel(ctx,x+2,y+2+t%2,4,4,'#f49d36');
        pixel(ctx,x+3,y+1+t%3,2,5,'#fff297');pixel(ctx,x+4,y-t%3,1,1,'#ffb450');
        if(p%3!==1)smoke(ctx,x+4,y+1,now,p);
      }
      for(const effect of skyEffects??[]){
        if(effect.type==='rain'){
          const age=(now-effect.at)/760;
          if(age<0||age>=1)continue;
          ctx.globalAlpha=(1-age)*.77;
          for(const p of effect.cells)for(let i=0;i<3;i++){
            const phase=S.hash(p*733+i*217),fall=reducedMotion.matches?phase:(phase+age*3.1)%1;
            pixel(ctx,S.xOf(p)*P+1+i*2+phase*2,S.yOf(p)*P-12+fall*20,1,3,'#d8ffff');
          }
          ctx.globalAlpha=1;continue;
        }
        const age=(now-effect.at)/520,r=effect.size*P*.55, x=(S.xOf(effect.p)+.5)*P,y=(S.yOf(effect.p)+.5)*P;
        if(age<0||age>=1)continue;
        ctx.globalAlpha=1-age;ctx.lineWidth=effect.type==='thunder'?2.5:1.3;
        circle(ctx,x,y,r*(.45+age),'#ffdc81',true);
        if(effect.type==='thunder' && age<.75){
          ctx.beginPath();ctx.moveTo(x+15,y-77);ctx.lineTo(x+2,y-47);ctx.lineTo(x+8,y-39);ctx.lineTo(x-7,y-19);ctx.lineTo(x-2,y-17);ctx.lineTo(x,y);
          ctx.strokeStyle='#fff9dc';ctx.stroke();
        }
        ctx.globalAlpha=1;
      }
    }

    function pick(px,py){
      const point=atScreen(px,py),threshold=Math.max(.57,8/camera.scale);let target=null,best=threshold;
      for(const [id,pose] of visibleResidents.poses){
        const gap=Math.hypot(pose.x-point.x,pose.y-point.y);
        if(gap<best){target=S.personAt(world,id);best=gap;}
      }
      return target;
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


    function render(options){
      ({ selected,following,showBounds,hover,selectedCard,attackPicker,speed,accumulator,activeBrush,grab,skyEffects }=options);
      drawWorld(options.now);
    }
    return { setWorld,resize,fit,focus,zoom,atScreen,tileAt,clampCamera,camera,render,pick,face };
  }
  root.ShanheView={ create,tribeColor,rankColors };
})(globalThis);
