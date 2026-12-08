(function (root) {
  'use strict';

  const S = root.Shanhe, W = S.settlementSim;
  const { STEP, WEAPONS, distance, gapTo, calculateDamage } = root.ShanheCombat;
  const { AbilityCombatSim, DEFENSES, eliteCard } = root.ShanheBattleAbilities;
  const PULSES = 12, INTERVAL = STEP * PULSES;
  const viewByWorld = new WeakMap(), routesByWorld = new WeakMap();
  const point = p => ({ x:S.xOf(p) + .5,y:S.yOf(p) + .5 });
  const tileOf = unit => S.index(Math.floor(unit.x),Math.floor(unit.y));
  const gridKey = unit => Math.floor(unit.y / 6) * S.WIDTH + Math.floor(unit.x / 6);
  const crowdKey = unit => Math.floor(unit.y / 2) * S.WIDTH + Math.floor(unit.x / 2);
  const transient = ['x','y','vx','vy','knockX','knockY','moveX','moveY','motion','stride','facing','stun',
    'attackCooldown','actionCooldown','windupAt','stamina','hitAt','abilityReady'];
  const raiderCard = (level,i) => {
    const step = Math.floor(level / 3);
    return { name:i === 0 ? '流寇头目' : '流寇', tier:i === 0 ? 2 : 1, base:[5+step,5+step,5+i%3,4,3,6+step], skills:[], temper:['好战'] };
  };

  function manualBattle(world, source, target) {
    return Boolean(source?.alive && target?.alive && !source.embarked && !target.embarked && !source.quarrel && !target.quarrel && !source.trip && !target.trip &&
      !source.guard && !target.guard && (source.legend || target.legend || (source.camp && target.camp &&
        S.reportCamp(world,source.camp)?.tribe !== S.reportCamp(world,target.camp)?.tribe)));
  }

  function marchFlow(world, to) {
    let flows = routesByWorld.get(world);
    if (!flows || flows.revision !== world.map.revision) routesByWorld.set(world,flows = { revision:world.map.revision,paths:new Map() });
    let flow = flows.paths.get(to);
    if (!flow) {
      flow = W.routes(world.map,to).previous;
      if (flows.paths.size >= 24) flows.paths.delete(flows.paths.keys().next().value);
      flows.paths.set(to,flow);
    }
    return flow;
  }

  function pressureDay(world) {
    const day = S.dayOf(world);
    world.raids = world.raids.filter(raid => {
      if (raid.ends > day && raid.people.some(person => person.hp > 0)) {
        if (!raid.camp || !S.members(world,{ id:raid.camp }).length) raid.camp = raidTarget(world,raid.p)?.id ?? null;
        return true;
      }
      W.log(world,'威胁',raid.people.some(person => person.hp > 0) ? '流寇撤离了这一带。' : '一支流寇已被击溃。',raid.p);
      return false;
    });
    if (!world.laws.disasters || world.level < 4) return;
    const interval = Math.max(27,66 - 3 * world.level);
    world.nextRaidDay ??= day + interval;
    if (day < world.nextRaidDay || world.raids.length >= 2) return;
    world.nextRaidDay = day + interval;
    const camps = world.camps.filter(camp => camp.formed && S.members(world,camp).length >= 5)
      .sort((a,b) => S.tribeOf(world,b).level - S.tribeOf(world,a).level || a.id - b.id);
    if (!camps.length) return;
    const target = camps[Math.floor(S.hash(world.seed + day * 219) * Math.min(3,camps.length))];
    const search = W.routes(world.map,target.p,22);
    const sites = Array.from(search.queue.subarray(0,search.size)).filter(p => search.steps[p] >= 12 &&
      world.camps.every(camp => S.distance(camp.p,p) > 8) && world.map.tiles[p] !== S.T.ford);
    if (!sites.length) return;
    const p = sites[Math.floor(S.hash(world.seed + day * 327) * sites.length)];
    spawnRaid(world,p,target,Math.min(10,2 + Math.floor(world.level / 1.7)),false);
  }

  function raidTarget(world,p) {
    const reachable = W.routes(world.map,p);
    return world.camps.filter(camp => camp.formed && reachable.steps[camp.p]>=0 && S.members(world,camp).length)
      .sort((a,b)=>reachable.steps[a.p]-reachable.steps[b.p])[0];
  }

  function spawnRaid(world,p,target=raidTarget(world,p),count=4,manual=true) {
    if (!S.isWalkable(world.map,p) || S.isWater(world.map.tiles[p]) || world.raids.length>=12) return null;
    const day = S.dayOf(world);
    const id = (world.nextRaidId ?? 0) + 1;
    world.nextRaidId = id;
    const people = Array.from({ length:count },(_,i) => {
      const card = raiderCard(world.level,i);
      const hp = 68 + card.base[1] * (i === 0 ? 9 : 4);
      return { key:`r:${id}:${i}`, p, card, hp, maxHp:hp };
    });
    const raid = { id,p,camp:target?.id ?? null,ends:day+16,breakthrough:day+(manual?0:2),people };
    world.raids.push(raid);
    W.log(world,'威胁',`出现 ${count} 名流寇${target ? `，正在向${target.name}推进` : '，在原地扎营'}。`,p);
    return raid;
  }

  function engagements(world) {
    const day = S.dayOf(world), enemies = new Map(), missions = new Map(), manuals = new Map();
    const byCamp = new Map();
    for (const unit of world.units) if (unit.alive && !unit.embarked) {
      if (!byCamp.has(unit.camp)) byCamp.set(unit.camp,[]);
      byCamp.get(unit.camp).push(unit);
    }
    const camps = new Map(world.camps.map(camp => [camp.id,camp]));
    const link = (a,b) => {
      if (!enemies.has(a)) enemies.set(a,new Set());
      if (!enemies.has(b)) enemies.set(b,new Set());
      enemies.get(a).add(b);
      enemies.get(b).add(a);
    };
    const K=root.ShanheKingdoms;
    for (const pair of Object.values(world.relations)) if(K.war(pair))link(...pair.tribes);
    K.armyOrders(world,missions,byCamp);
    const raids = world.raids.filter(raid => day >= raid.breakthrough && camps.has(raid.camp));
    for (const raid of raids) {
      const camp = camps.get(raid.camp);
      link(camp.tribe,-raid.id);
      for (const unit of byCamp.get(camp.id) ?? []) if (!missions.has(unit.id) && (unit.militia || unit.legend) && !unit.trip && !unit.guard && !unit.quarrel && unit.hp >= unit.maxHp * .38) {
        missions.set(unit.id,{ goal:camp.p,camp,assault:false });
      }
    }
    for (const unit of world.units) if (unit.alive && !unit.embarked && unit.attackTarget) {
      const target = S.personAt(world,unit.attackTarget);
      if (!manualBattle(world,unit,target)) continue;
      const a = `p:${unit.id}`, b = `p:${target.id}`;
      if (!manuals.has(a)) manuals.set(a,new Set());
      if (!manuals.has(b)) manuals.set(b,new Set());
      manuals.get(a).add(b); manuals.get(b).add(a);
      missions.set(unit.id,{ goal:target.p,camp:camps.get(unit.camp),assault:true });
      if (!missions.has(target.id)) missions.set(target.id,{ goal:unit.p,camp:camps.get(target.camp),assault:false });
    }
    return { enemies, missions, manuals, camps, raids };
  }

  class WorldBattle extends AbilityCombatSim {
    constructor(world,orders) {
      super([[]],{ arena:{ width:S.WIDTH,height:S.HEIGHT }, random:() => W.random(world) });
      this.world = world;
      this.orders = orders;
      this.elapsed = world.warClock;
      this.index = new Map();
      this.auras = [];
      this.tick = 0;
      this.result = null;
    }

    updateResult() { this.result = null; }

    actor(key,person,faction,move,role) {
      const start = point(person.p);
      const model = this.world.warState?.actors[key];
      const card = person.attrs ? { ...person.card, base:person.attrs } : person.card;
      const unit = this.addUnit(card,0,start.x,start.y);
      Object.assign(unit,model,{ key, person, faction, move, role, hp:person.hp,maxHp:person.maxHp,
        beforeX:model?.x ?? start.x,beforeY:model?.y ?? start.y, abilities:person.legend ? card.abilities : [],
        abilityReady:model?.abilityReady ?? person.abilityReady ?? {}, windupDuration:unit.weapon === 'hammer' ? .25 : .16 });
      if (tileOf(unit) !== person.p && role !== 'elite') {
        [unit.x,unit.y] = [start.x,start.y];
        [unit.beforeX,unit.beforeY] = [start.x,start.y];
      }
      const camp = move?.camp;
      const tier = camp ? S.tribeOf(this.world,camp)?.level ?? 1 : 1;
      const barracks = camp?.buildings.some(building => building.type === 'barracks');
      unit.attackSpeed *= (1 + Number(barracks) * .06)*(person.titles?.includes('regicide')?1.10:1);
      if(person.titles?.includes('veteran'))unit.maxDamage*=1.12;
      if(move?.captain && move.assault && move.tactic==='rush')unit.maxDamage*=1.12;
      if (person.blessedUntil > this.world.tick) { unit.attackSpeed *= 1.15; unit.armor += .06; }
      unit.maxDamage *= .67 * (1 + (tier - 1) * .025) * (person.lineage?.trait === 'conquest' && unit.weapon !== 'bow' ? 1.09 : 1);
      if (person.lineage?.trait === 'conquest') unit.meleeKnockbackFactor = 1.2;
      unit.armor = Math.min(.99,unit.armor + (tier - 1) * .014 + Number(Boolean(camp?.buildings.some(building => building.type === 'palisade'))) * .035);
      if (person.id && S.ageOf(this.world,person) < 18) { unit.speed *= .8; unit.maxDamage *= .55; }
      this.index.set(key,unit);
      return unit;
    }

    structure(camp,building,type) {
      const spec = DEFENSES[type] ?? S.structures[type] ?? { hp:420,armor:.13 };
      const key = `b:${camp.id}:${building?.p ?? camp.p}:${type}`;
      const at = point(building?.p ?? camp.p);
      const unit = { ...at, key, team:0, faction:camp.tribe, structure:true, type, camp, building,
        hp:building?.hp ?? (building ? spec.hp : camp.defenseHp ?? spec.hp), maxHp:spec.hp,
        radius:spec.radius ?? (type === 'capital' ? 1.5 : 1), armor:spec.armor,
        hitAt:building?.hitAt ?? -Infinity, ready:building?.shotAt ?? 0, card:{ name:spec.name ?? '营地主阵地' } };
      if (unit.hp <= 0) return;
      this.structures.push(unit);
      if (DEFENSES[type]?.aura) this.auras.push(unit);
      this.index.set(key,unit);
    }

    hostile(source,target) {
      if (source === target) return false;
      return Boolean(this.orders.enemies.get(source.faction)?.has(target.faction) ||
        this.orders.manuals.get(source.caster?.key ?? source.key)?.has(target.caster?.key ?? target.key));
    }

    neighborsOf(unit) { return this.crowds.get(crowdKey(unit)) ?? []; }
    opponentsOf(unit) {
      if (unit.enemySample !== this.tick) {
        unit.enemySample = this.tick;
        unit.visibleEnemies = (this.nearby.get(gridKey(unit)) ?? []).filter(other => other.hp && this.hostile(unit,other));
      }
      return unit.visibleEnemies;
    }
    arrowTargets(living) { return [...living,...this.structures]; }

    canMove(unit,x,y) {
      if (x < 0 || y < 0 || x >= S.WIDTH || y >= S.HEIGHT) return false;
      return S.isWalkable(this.world.map,S.index(Math.floor(x),Math.floor(y)));
    }

    landBetween(a,b) {
      const steps = Math.ceil(distance(a,b) * 2);
      for (let i = 1; i < steps; i++) if (!this.canMove(a,a.x + (b.x-a.x)*i/steps,a.y + (b.y-a.y)*i/steps)) return false;
      return true;
    }

    terrainPace(unit) {
      const tile = this.world.map.tiles[tileOf(unit)];
      return tile === S.T.ford ? .7 : tile === S.T.forest ? .93 : 1;
    }

    closestContact(unit,enemies) {
      const bow = unit.weapon === 'bow';
      let best = null, gap = bow ? 11 : 8;
      for (const candidate of [...enemies,...this.structures]) {
        if(unit.move?.hold && unit.move.leash===0)continue;
        if(unit.move?.army && unit.move.leash<9 && distance(candidate,point(unit.move.goal))>unit.move.leash)continue;
        if (!candidate.hp || candidate.structure && (!unit.move?.assault || !this.hostile(unit,candidate))) continue;
        const limit = gap + (candidate.radius ?? 0);
        const dx = candidate.x - unit.x, dy = candidate.y - unit.y;
        if (dx * dx + dy * dy >= limit * limit) continue;
        const next = gapTo(unit,candidate);
        if (next >= gap || (!bow || next > WEAPONS.bow.range) && !this.landBetween(unit,candidate)) continue;
        [best,gap] = [candidate,next];
      }
      return [best,gap];
    }

    attackTarget(unit) {
      if (unit.retreat) return [null,Infinity];
      const target = unit.contact;
      return target?.hp ? [target,gapTo(unit,target)] : [null,Infinity];
    }

    movement(unit) {
      const target = unit.contact;
      const captain=this.index.get('p:'+unit.move?.anchor);
      const outOfFormation=captain?.hp && distance(unit,captain)>4 && unit.move?.assault &&
        gapTo(unit,target ?? captain)>WEAPONS[unit.weapon].range;
      if (!unit.retreat && !outOfFormation && target?.hp && this.hostile(unit,target) && (unit.weapon !== 'bow' || gapTo(unit,target) <= WEAPONS.bow.range || this.landBetween(unit,target))) {
        return { target, goal:target, gap:gapTo(unit,target), reach:WEAPONS[unit.weapon].range * .92 };
      }
      const destination = unit.retreat ? unit.move?.camp?.p : unit.move?.goal;
      if (!Number.isInteger(destination)) return { goal:null };
      if(unit.move?.wait && !unit.retreat)return { goal:null };
      if(!unit.retreat && captain?.hp){
        const separation=distance(unit,captain);
        const spacing=unit.move?.tactic==='fortify' && unit.weapon==='bow'?2.7:1.35;
        if(separation<=spacing)return { goal:null };
        if(this.landBetween(unit,captain))return { goal:captain,reach:spacing-.2 };
        const step=marchFlow(this.world,tileOf(captain))[tileOf(unit)];
        if(step>=0)return { goal:point(step),reach:.17 };
      }
      const from = tileOf(unit);
      const next = from === destination ? from : marchFlow(this.world,destination)[from];
      return { goal:next >= 0 ? point(next) : null, reach:.17 };
    }

    beginTick() {
      this.tick++;
      const grid = new Map();
      const crowd = new Map();
      for (const unit of this.units) if (unit.hp) {
        const key = gridKey(unit);
        if (!grid.has(key)) grid.set(key,[]);
        grid.get(key).push(unit);
        const cell = crowdKey(unit);
        if (!crowd.has(cell)) crowd.set(cell,[]);
        crowd.get(cell).push(unit);
      }
      const nearby = (cells,radius) => {
        const result = new Map();
        for (const key of cells.keys()) {
          const people = [];
          for (let y = -radius; y <= radius; y++) for (let x = -radius; x <= radius; x++) {
            const cell = cells.get(key + y*S.WIDTH+x);
            if (cell) people.push(...cell);
          }
          result.set(key,people);
        }
        return result;
      };
      this.nearby = nearby(grid,2);
      this.crowds = nearby(crowd,1);
      const auras = this.auras.filter(tower => tower.hp);
      for (const unit of this.units) if (unit.hp) {
        unit.speedFactor = this.auraFactor(unit,auras)*(unit.move?.pace??1);
        if (unit.person.hungry >= 2) unit.speedFactor *= .9;
        unit.retreat = unit.role === 'resident' && unit.move?.camp && unit.hp < unit.maxHp * .34 &&
          unit.move.camp.store.food >= 1 && !this.orders.manuals.has(unit.key);
        if (this.tick === 1 || (unit.index + this.tick) % 7 === 0 || unit.contact?.hp === 0) {
          [unit.contact] = this.closestContact(unit,this.opponentsOf(unit));
        }
      }
    }

    canSummon(unit) { return Boolean(unit.contact?.hp); }
    summonRoster(unit) { return this.units.filter(other => other.hp && other.faction === unit.faction && other.role === 'elite'); }

    spawnElite(caster,slot) {
      const key = `e:${this.world.tick}:${caster.key}:${slot}`;
      const p = tileOf(caster);
      const hp = 70;
      const person = { key,p,card:eliteCard,hp,maxHp:hp, owner:caster.key, expires:this.elapsed + root.ShanheAbilities.ABILITIES.summon.lifetime };
      const unit = this.actor(key,person,caster.faction,caster.move,'elite');
      const x = caster.x + Math.cos(slot * Math.PI / 4) * 1.4, y = caster.y + Math.sin(slot * Math.PI / 4) * 1.4;
      if (this.canMove(unit,x,y)) Object.assign(unit,{ x,y });
      unit.caster = caster;
    }

    strike(source,target,dx,dy,arrow) {
      if (!target.structure) return super.strike(source,target,dx,dy,arrow);
      const amount = calculateDamage(arrow?.power ?? source.maxDamage,.65,target.armor,false,this.random());
      this.damageBuilding(source,target,amount);
      return 'hit';
    }

    damageBuilding(source,target,damage) {
      if (!target.hp) return;
      target.hp = Math.max(0,target.hp - damage);
      target.hitAt = this.elapsed;
      if (target.building) Object.assign(target.building,{ hp:target.hp,hitAt:this.elapsed });
      else target.camp.defenseHp = target.hp;
      if (target.hp) return;
      this.noteProgress(source.faction,target.faction);
      if (target.building) target.camp.buildings = target.camp.buildings.filter(building => building !== target.building);
      if (!target.building || target.type === 'capital') {
        target.camp.defenseHp = 0;
        target.camp.rebuildAfter = S.dayOf(this.world) + 10;
        for (const key of ['food','wood','stone']) target.camp.store[key] *= .7;
      }
      W.log(this.world,'破阵',`${target.camp.name}的${target.card.name}被摧毁。`,tileOf(target));
      this.emit('demolish',{ unit:target,source,x:target.x,y:target.y });
    }

    onDeath(unit,source) {
      const { person } = unit;
      if (!person.id) return;
      if(source)this.noteProgress(source.faction,unit.faction);
      W.killUnit(this.world,person,'阵亡','在交战中阵亡。',source?.person?.id?source.person:S.personAt(this.world,source?.killerId));
    }

    noteProgress(first,second){
      const K=root.ShanheKingdoms,pair=this.world.relations[K.keyFor(first,second)];
      if(K.war(pair))pair.lastProgress=S.dayOf(this.world);
    }

    endTick(living) {
      if (this.tick % 6 === 0) {
        this.tickAbilities('assembly',living);
        this.tickAbilities('war',living);
      }
      this.advanceArtillery(living);
    }
  }

  function saveCombat(battle) {
    const { world } = battle;
    const snapshot = { actors:{}, arrows:[], shells:[] };
    const paused = new Set();
    for (const unit of battle.units) {
      const { person } = unit;
      person.p = tileOf(unit);
      person.hp = unit.hp;
      if (unit.role === 'elite') continue;
      if (person.legend) person.abilityReady = unit.abilityReady;
      if (person.id && unit.hp) {
        if (unit.retreat && S.distance(person.p,unit.move.camp.p) <= 1) {
          if (person.task?.type !== 'withdraw') W.order(world,person,'withdraw',unit.move.camp.p);
        } else paused.add(person.id);
        person.marching = Boolean(unit.move?.assault && !unit.contact?.hp);
        person.inCombat = Boolean(unit.contact?.hp || unit.hitAt >= battle.elapsed - 1);
      }
      if (person.attackTarget && !battle.index.get(`p:${person.attackTarget}`)?.hp && battle.orders.manuals.has(unit.key)) person.attackTarget = null;
    }
    for (const unit of battle.units) if (unit.hp) {
      snapshot.actors[unit.key] = Object.fromEntries(transient.map(key => [key,unit[key]]).filter(([,value]) => value != null && value !== -Infinity));
    }
    world.recruits = battle.units.filter(unit => unit.role === 'elite' && unit.hp).map(unit => ({ ...unit.person,
      faction:unit.faction, goal:unit.move?.goal ?? unit.person.p, owner:unit.caster?.key ?? unit.person.owner }));
    const shotSource = source => {
      const killerId=source.person?.id ?? source.killerId;
      return { key:source.key,x:source.x,y:source.y,faction:source.faction,team:source.team,card:{ name:source.card.name },
        ...(killerId!=null?{ killerId }:{}),
        ...(source.structure?{ structure:true }:{ weapon:source.weapon,maxDamage:source.maxDamage,critChance:source.critChance }) };
    };
    snapshot.arrows = battle.projectiles.map(({ source,missed,...arrow }) => ({ ...arrow,source:shotSource(source),missed:[...missed].map(unit => unit.key) }));
    snapshot.shells = battle.shells.map(({ source,...shell }) => ({ ...shell,source:shotSource(source) }));
    for (const unit of battle.structures) if (unit.building) unit.building.shotAt = unit.ready;
    world.warState = snapshot;
    return paused;
  }

  function tick(world) {
    const oldView = viewByWorld.get(world);
    const oldEffects = oldView?.effects.filter(event => world.warClock - event.time < 1.25) ?? [];
    const day = S.dayOf(world);
    const contested = world.raids.some(raid => raid.breakthrough <= day) || Object.values(world.relations).some(root.ShanheKingdoms.war) || world.camps.some(camp=>camp.army && camp.army.stage!=='patrol') ||
      world.units.some(unit => unit.alive && unit.attackTarget && !unit.quarrel);
    const orders = contested ? engagements(world) : null;
    if (!orders || !orders.enemies.size && !orders.manuals.size && !orders.missions.size) {
      if (world.warState) world.warState = null;
      world.recruits = [];
      world.warClock += INTERVAL;
      viewByWorld.set(world,{ units:[], arrows:[], shells:[], effects:oldEffects, start:world.warClock - INTERVAL, end:world.warClock });
      return new Set();
    }
    const battle = new WorldBattle(world,orders);
    const newEffects = [];
    const threats = orders.raids.flatMap(raid => raid.people.filter(person => person.hp > 0).map(person => ({ person, faction:-raid.id, raid })));
    const frontline = world.units.filter(unit => unit.alive && orders.missions.get(unit.id)?.assault);
    for (const person of world.units) if (person.alive && !person.embarked && !person.expeditionBoat && !person.trip && !person.quarrel) {
      const camp = orders.camps.get(person.camp);
      const faction = camp?.tribe ?? 0;
      let move = orders.missions.get(person.id);
      if (!move && orders.enemies.has(faction)) {
        const danger = frontline.some(other => orders.enemies.get(faction).has(orders.camps.get(other.camp)?.tribe) && S.distance(other.p,person.p) < 9) ||
          threats.some(other => orders.enemies.get(faction).has(other.faction) && S.distance(other.person.p,person.p) < 9);
        if (danger && S.ageOf(world,person) >= 12 && !person.guard?.returning) move = { goal:camp.p,camp,assault:false };
      }
      if (move) battle.actor(`p:${person.id}`,person,faction,move,person.legend ? 'core' : 'resident');
    }
    for (const { person,faction,raid } of threats) {
      const camp = orders.camps.get(raid.camp);
      const goal = camp.buildings.find(building => building.type === 'capital')?.p ?? camp.p;
      battle.actor(person.key,person,faction,{ goal,assault:true },'raider');
    }
    for (const person of world.recruits) if (person.hp && person.expires > world.warClock && (orders.enemies.has(person.faction) || orders.manuals.has(person.owner))) {
      const caster = battle.index.get(person.owner);
      const unit = battle.actor(person.key,person,person.faction,caster?.move ?? { goal:person.goal,assault:true },'elite');
      unit.caster = caster ?? { key:person.owner };
    }
    for (const camp of world.camps) if (camp.formed && orders.enemies.has(camp.tribe)) {
      if (!camp.buildings.some(building => building.type === 'capital') && (camp.rebuildAfter ?? 0) <= S.dayOf(world)) {
        if (camp.defenseHp === 0) camp.defenseHp = 420;
        battle.structure(camp,null,'seat');
      }
      for (const building of camp.buildings) if (S.structures[building.type]?.hp) battle.structure(camp,building,building.type);
    }
    const saved = world.warState;
    if (saved) {
      battle.projectiles = saved.arrows.map(arrow => ({ ...arrow,source:battle.index.get(arrow.source.key) ?? arrow.source,
        missed:new Set(arrow.missed.map(key => battle.index.get(key)).filter(Boolean)) }));
      battle.shells = saved.shells.map(shell => ({ ...shell,source:battle.index.get(shell.source.key) ?? shell.source }));
    }
    for (let i = 0; i < PULSES; i++) newEffects.push(...battle.step());
    const start = world.warClock;
    world.warClock = battle.elapsed;
    const paused = saveCombat(battle);
    viewByWorld.set(world,{ units:battle.units, arrows:battle.projectiles,shells:battle.shells,
      effects:[...oldEffects,...newEffects].slice(-160),start,end:world.warClock });
    return paused;
  }

  root.ShanheWorldConflict = { tick, pressureDay, spawnRaid, manualBattle, visual:world => viewByWorld.get(world) };
})(globalThis);
