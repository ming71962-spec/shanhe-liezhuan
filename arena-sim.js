(function (root) {
  'use strict';

  const S = root.Shanhe, maps = root.ShanheArenaMaps, W = S.settlementSim;
  const { STEP, WEAPONS, distance, gapTo, calculateDamage } = root.ShanheCombat;
  const { AbilityCombatSim, DEFENSES, eliteCard } = root.ShanheBattleAbilities;
  const { ABILITIES } = root.ShanheArenaAbilities;
  const { WIDTH, HEIGHT, T, RESOURCE: R, index, xOf, yOf } = S;
  const PREP_TIME = 22, WORK_RATE = 2.75, WORK_TICKS = Math.round(.6 / WORK_RATE / STEP);
  const REGULAR_CAP = 20, WORKERS = 8;
  const STOCK = { [R.food]: 'food', [R.wood]: 'wood', [R.stone]: 'stone', [R.iron]: 'iron' };
  const BUILDINGS = {
    capital: { name: '部落主城', hp: 2750, radius: 2.35, armor: .32 },
    depot: { name: '储备仓库', hp: 470, radius: 1.35, armor: .15 },
    barracks: { name: '兵营', hp: 580, radius: 1.5, armor: .17 },
    house: { name: '营房', hp: 270, radius: 1.1, armor: .10 },
    field: { name: '军粮田', hp: 150, radius: .9, armor: .02 },
    ...DEFENSES
  };
  const REGULAR_COST = { food: 10, wood: 6, stone: 2 };
  const REPAIR_COST = { wood: .28, stone: .18 };
  const workerCard = { name: '工兵', tier: 0, base: [3,6,6,4,8,3], caps: [9,10,10,10,12,9], skills: ['耐劳'], temper: ['勤勉'] };
  const soldierCard = { name: '常备步兵', tier: 0, base: [6,7,6,4,3,5], caps: [10,10,10,10,9,10], skills: [], temper: [] };
  const point = p => ({ x: xOf(p) + .5, y: yOf(p) + .5 });
  const tileOf = ({ x, y }) => index(Math.floor(x), Math.floor(y));
  const homeHalf = (p, team) => (xOf(p) < WIDTH / 2) === (team === 0);
  const bucketOf = unit => Math.floor(unit.y / 2) * WIDTH + Math.floor(unit.x / 2);

  function canPay(store, costs) {
    return Object.entries(costs).every(([key, value]) => store[key] >= value);
  }

  function pay(store, costs) {
    if (!canPay(store,costs)) return false;
    for (const [key, value] of Object.entries(costs)) store[key] -= value;
    return true;
  }

  class ArenaBattle extends AbilityCombatSim {
    constructor(rosters, mapId, seed, { random = Math.random } = {}) {
      const arena = maps.generate(mapId,seed);
      super([[],[]], { arena, random });
      this.world = S.create(seed,null,arena.data);
      this.world.level = 6;
      this.world.ironRevealed = true;
      this.phase = 'prep';
      this.prepTime = PREP_TIME;
      this.tick = 0;
      this.flows = new Map();
      this.homeRoute = [0,1].map(team => (map,p) => S.isWalkable(map,p) && homeHalf(p,team));
      this.bases = arena.capitals.map((p, team) => {
        const camp = W.makeCamp(this.world,p);
        camp.name = team ? '电脑部落' : '我方部落';
        camp.formed = true;
        camp.storeAt = maps.mirror(arena.sites.depot,team);
        Object.assign(camp.store,{ food: 87, wood: 91, stone: 65 });
        this.world.tribes[camp.tribe].level = 6;
        const city = this.addStructure('capital',team,p);
        const depot = this.addStructure('depot',team,camp.storeAt);
        const barracks = this.addStructure('barracks',team,maps.mirror(arena.sites.barracks,team));
        camp.buildings.push(city,depot,barracks);
        return { camp, city, depot, barracks, regular: 0, core: 0, elites: 0, workers: 0, reinforceAt: PREP_TIME + 2,
          blueprintTypes: new Set(), plans: [] };
      });

      for (const [team,cards] of rosters.entries()) {
        cards.forEach((card, i) => this.spawn(card,team,'core',i));
        for (let i = 0; i < REGULAR_CAP; i++) this.spawn(i < WORKERS ? workerCard : soldierCard,team,i < WORKERS ? 'worker' : 'soldier',i);
        const base = this.bases[team];
        base.camp.leader = this.teams[team][0]?.resident.id ?? null;
        this.teams[team].filter(unit => unit.role === 'core').forEach(unit => this.planBlueprints(unit));
      }
      this.updateResult();
    }

    spawn(card, team, role, slot, anchor = null) {
      const base = this.bases[team];
      const home = point(base.camp.p);
      const sign = team ? -1 : 1;
      const spread = anchor ? 1.65 : 1.35;
      const center = anchor ?? { x: home.x + sign * (role === 'core' ? 5 : role === 'worker' ? -3.5 : 1.3), y: home.y };
      const guess = { x: center.x + sign * ((slot % 3) - 1) * spread, y: center.y + (Math.floor(slot / 3) % 7 - 3) * spread };
      const spawnAt = this.canMove({ team },guess.x,guess.y) ? guess : center;
      const unit = this.addUnit(card,team,spawnAt.x,spawnAt.y);
      Object.assign(unit,{ role, slot, lane: slot % this.arena.routes.length, crossed: false, intent: null,
        windupDuration:unit.weapon==='hammer'?.19:unit.weapon==='bow'?0:.10,
        flanker: role === 'elite' && slot % 3 === 0 || role === 'soldier' && slot % 5 === 2,
        reserve: role === 'soldier' && slot % 4 === 3, abilityReady: {} });
      if (role === 'elite') {
        base.elites++;
        unit.caster = anchor;
        unit.expires = this.elapsed + ABILITIES.summon.lifetime;
        unit.lane = slot % 2 ? anchor.lane : (anchor.lane + 1) % this.arena.routes.length;
      } else {
        unit.resident = W.makeUnit(this.world,card,tileOf(unit),null,base.camp.id);
        if (role === 'core') {
          base.core++;
          unit.abilities = card.abilities ?? [];
          unit.abilityReady.summon = 6 + slot * .19;
          if (unit.abilities.includes('sweep')) {
            unit.hp = unit.maxHp = Math.round(unit.maxHp * 1.12);
            unit.maxDamage *= 1.09;
          }
        } else {
          base.regular++;
          if (role === 'worker') base.workers++;
        }
      }
      return unit;
    }

    addStructure(type, team, p, native = null) {
      const spec = BUILDINGS[type];
      const building = Object.assign(native ?? { p, type, crop: 0 }, point(p), {
        structure: true, card: { name: spec.name }, team, radius: spec.radius, armor: spec.armor,
        hp: spec.hp, maxHp: spec.hp, hitAt: -Infinity, ready: 0
      });
      this.structures.push(building);
      return building;
    }

    planBlueprints(owner) {
      const base = this.bases[owner.team];
      const occupied = new Set(base.plans.map(plan => plan.p));
      for (const name of owner.abilities) {
        const type = ABILITIES[name].blueprint;
        if (!type || base.blueprintTypes.has(type)) continue;
        const routes = this.arena.routes;
        const offset = type === 'cannon' ? 0 : routes.length - 1;
        const plots = Array.from({ length: routes.length },(_,i) => maps.mirror(routes[(offset + i) % routes.length].bastion,owner.team));
        const p = plots.find(plot => !occupied.has(plot));
        if (p === undefined) continue;
        base.blueprintTypes.add(type);
        occupied.add(p);
        const plan = { type, p, owner, progress: 0, assistedWork: 0, phase: 'planned', ...point(p) };
        base.plans.push(plan);
        (owner.blueprints ??= []).push(plan);
      }
    }

    warActive() { return this.phase === 'war'; }

    updateResult() {
      if (!this.bases) return;
      const causes = this.bases.map(base => !base.city.hp ? 'capital' : !base.core ? 'cores' : null);
      this.result = causes[0] && causes[1] ? 'draw' : causes[0] ? 'computer' : causes[1] ? 'player' : null;
      if (this.result) {
        this.phase = 'finished';
        this.resultCause = causes;
        this.shells.length = 0;
      }
    }

    canMove(unit, x, y) {
      if (x < 1 || y < 1 || x >= WIDTH - 1 || y >= HEIGHT - 1) return false;
      const p = index(Math.floor(x),Math.floor(y));
      return S.isWalkable(this.world.map,p) && (this.phase !== 'prep' || homeHalf(p,unit.team)) &&
        (unit.x === undefined || Math.max(Math.abs(unit.x - x),Math.abs(unit.y - y)) <= .6 || this.landBetween(unit,{ x,y }));
    }

    terrainPace(unit) {
      const type = this.world.map.tiles[tileOf(unit)];
      return type === T.ford ? .72 : type === T.forest && this.arena.id === 'rainforest' ? .77 : 1;
    }

    landBetween(from, to) {
      const dx = to.x - from.x, dy = to.y - from.y;
      const samples = Math.ceil(Math.max(Math.abs(dx),Math.abs(dy)) * 2);
      for (let i = 1; i < samples; i++) {
        const p = index(Math.floor(from.x + dx * i / samples),Math.floor(from.y + dy * i / samples));
        if (!S.isWalkable(this.world.map,p)) return false;
      }
      return true;
    }

    toward(unit, p, reach = .19) {
      const from = tileOf(unit);
      const dest = point(p);
      if (from === p || distance(unit,dest) < reach && this.landBetween(unit,dest)) return { goal: dest, reach };
      const home = this.phase === 'prep';
      const key = `${p}:${home ? unit.team : 'war'}`;
      let flow = this.flows.get(key);
      if (!flow) {
        flow = W.routes(this.world.map,p,Infinity,null,home ? this.homeRoute[unit.team] : undefined).previous;
        this.flows.set(key,flow);
      }
      return { goal: flow[from] >= 0 ? point(flow[from]) : null, reach: .09 };
    }

    tacticalTarget(unit, enemies) {
      let target = null, score = Infinity;
      const bow = unit.weapon === 'bow';
      const isWorker = unit.role === 'worker';
      const reach = WEAPONS[unit.weapon].range;
      const consider = other => {
        if (!other.hp || Math.abs(unit.x - other.x) > 14 || Math.abs(unit.y - other.y) > 14) return;
        const gap = gapTo(unit,other);
        const hidden = this.arena.id === 'rainforest' && this.world.map.tiles[tileOf(other)] === T.forest;
        if (gap > (isWorker ? reach : hidden ? 6.4 : bow ? 11 : 8)) return;
        let preference = other.role === 'worker' ? .65 : 0;
        if (other.type === 'depot' && unit.flanker) preference = -3;
        else if (other.type === 'cannon' || other.type === 'frost') preference = -.55;
        if (gap + preference >= score || !this.landBetween(unit,other) && (!bow || gap > reach)) return;
        [target,score] = [other,gap + preference];
      };
      for (const enemy of enemies) consider(enemy);
      if (!isWorker) for (const building of this.strongholds[1 - unit.team]) consider(building);
      return target;
    }

    attackTarget(unit, teams) {
      const worker = unit.role === 'worker';
      const target = unit.windupTarget ??
        (worker && this.tick % 6 === unit.index % 6 ? this.tacticalTarget(unit,teams[1-unit.team]) : unit.intent);
      if (!target?.hp) return [null,Infinity];
      if (unit.weapon !== 'bow' && !this.landBetween(unit,target)) return [null,Infinity];
      return [target,gapTo(unit,target)];
    }

    movement(unit, teams) {
      if (unit.role === 'worker') return this.workMovement(unit);
      const enemies = teams[1-unit.team];
      const project = unit.blueprints?.find(plan => plan.phase === 'planned' || plan.phase === 'building');
      if (project) {
        const priority = this.phase === 'prep' || distance(unit,project) < 2.5;
        if (priority) return this.toward(unit,project.p,.65);
      }

      const route = this.arena.routes[unit.lane];
      const stage = maps.mirror(route.staging,unit.team);
      if (this.phase === 'prep') {
        const line = point(stage);
        const offset = { x: line.x + (unit.team ? 1 : -1) * (unit.slot % 4) * 1.1, y:line.y + (unit.slot % 7 - 3) * 1.12 };
        if (this.canMove(unit,offset.x,offset.y) && distance(unit,offset) < 8 && this.landBetween(unit,offset)) return { goal:offset, reach:.5 };
        return this.toward(unit,stage,.5);
      }

      if (this.tick % 16 === unit.index % 16 || unit.intent && !unit.intent.hp) unit.intent = this.tacticalTarget(unit,enemies);
      const target = unit.windupTarget?.hp ? unit.windupTarget : unit.intent;
      if (target?.hp && distance(unit,target) < 14 && (unit.weapon === 'bow' || this.landBetween(unit,target))) {
        return { goal: target, target, gap: gapTo(unit,target), reach: WEAPONS[unit.weapon].range * .93 };
      }

      const own = this.bases[unit.team];
      const other = this.bases[1 - unit.team];
      if (unit.reserve && own.core >= 4 && other.city.hp / other.city.maxHp > .35) {
        const pressure = other.city.hp > 0 && enemies.some(enemy => enemy.role !== 'worker' && distance(enemy,own.city) < 14);
        return this.toward(unit,pressure ? own.city.p : maps.mirror(index(29,35 + unit.lane * 7),unit.team),1.2);
      }

      if (!unit.crossed) {
        const gate = maps.mirror(route.gate,unit.team);
        if (distance(unit,point(gate)) < 1.6 || !homeHalf(tileOf(unit),unit.team)) unit.crossed = true;
        else {
          if (unit.role === 'soldier') {
            const leader = this.teams[unit.team].find(ally => ally.role === 'core' && ally.hp && ally.lane === unit.lane && !ally.blueprints?.some(plan => plan.phase === 'building'));
            if (leader && distance(unit,leader) < 7 && this.landBetween(unit,leader) && !leader.crossed && !leader.intent) {
              const formation = { x: leader.x + (unit.team ? 1 : -1) * 1.9, y: leader.y + (unit.slot % 3 - 1) * 1.35 };
              if (this.canMove(unit,formation.x,formation.y)) return { goal: formation, reach: .55 };
            }
          }
          return this.toward(unit,gate);
        }
      }
      const objective = unit.flanker && other.depot.hp ? other.depot : other.city;
      return this.toward(unit,objective.p,1.1);
    }

    workMovement(unit) {
      const task = unit.resident.task;
      if (!task) return { goal: null };
      const p = task.path[task.cursor];
      const zone = p === undefined && (task.type === 'arena-repair' || task.type === 'arena-assist');
      return { goal: point(p ?? task.target), reach: zone ? .85 : .23 };
    }

    integrate(unit) {
      super.integrate(unit);
      if (!unit.resident) return;
      unit.resident.p = tileOf(unit);
      const task = unit.resident.task;
      if (task && task.path[task.cursor] !== undefined && distance(unit, point(task.path[task.cursor])) < .36) task.cursor++;
    }

    assignWork(unit, base) {
      const { camp, plans } = base;
      const worker = unit.resident;
      if (worker.cargo > 0) return W.order(this.world,worker,'haul',camp.storeAt ?? camp.p);
      const count = (type,target) => this.teams[unit.team].filter(other => other.hp && other.resident?.task?.type === type && other.resident.task.target === target).length;
      const available = plans.find(plan => (plan.phase === 'building' || plan.phase === 'planned' && canPay(camp.store,BUILDINGS[plan.type].cost)) &&
        count('arena-assist',plan.p) < 2);
      if (available && W.order(this.world,worker,'arena-assist',available.p)) return true;
      const repair = this.structures.find(building => building.team === unit.team && building.hp > 0 && building.hp < building.maxHp * .8 && count('arena-repair',building.p) < 2);
      if (repair && camp.store.wood >= 2 && camp.store.stone >= 1 && W.order(this.world,worker,'arena-repair',repair.p)) return true;
      const project = camp.project;
      if (project && !project.worker && (project.materials || camp.store.wood >= S.structures[project.type].cost)) {
        if (W.order(this.world,worker,project.materials ? 'build' : 'pickup',project.materials ? project.p : (camp.storeAt ?? camp.p))) {
          project.worker = worker.id;
          return true;
        }
      }

      const primary = [R.wood,R.food,R.stone,R.food,R.wood,R.stone,R.iron,R.food][unit.slot % WORKERS];
      const urgent = camp.store.food < 22 ? R.food : camp.store.stone < 10 ? R.stone : camp.store.wood < 11 ? R.wood : primary;
      for (const kind of new Set([urgent,primary,R.food,R.wood,R.stone,R.iron])) {
        if (camp.store[STOCK[kind]] > (kind === R.iron ? 20 : 150)) continue;
        if (W.gatherSpot(this.world,worker,camp,kind,this.homeRoute[unit.team])) return true;
      }
      return false;
    }

    workTick(unit) {
      const base = this.bases[unit.team];
      const worker = unit.resident;
      const task = worker.task;
      if (!task) {
        if (this.elapsed >= (unit.workRetry ?? 0) && !this.assignWork(unit,base)) unit.workRetry = this.elapsed + .7 + (unit.slot % 4) * .13;
        return;
      }
      if (task.cursor < task.path.length || distance(unit,point(task.target)) > 1.1) return;
      if (task.type === 'arena-assist') {
        const plan = base.plans.find(item => item.p === task.target);
        if (plan?.phase === 'building') {
          const effort = W.buildEffort(this.world,worker);
          plan.assistedWork += effort;
          this.buildBlueprint(plan,effort);
        } else if (plan?.phase !== 'planned' || !canPay(base.camp.store,BUILDINGS[plan.type].cost)) worker.task = null;
        return;
      }
      if (task.type === 'arena-repair') {
        const building = this.structures.find(item => item.p === task.target && item.team === unit.team && item.hp > 0);
        if (!building || building.hp >= building.maxHp || !pay(base.camp.store,REPAIR_COST)) worker.task = null;
        else building.hp = Math.min(building.maxHp,building.hp + 5 * W.buildEffort(this.world,worker));
        return;
      }
      const previous = base.camp.buildings.length;
      const oldStock = this.world.map.stock[task.target];
      // Shared harvesting reads the resident's tile, even when separation nudges the sprite off-center.
      worker.p = task.target;
      W.taskTick(this.world,worker);
      if (oldStock >= .65 && this.world.map.stock[task.target] < .65) this.emit('resourceSpent',{ p: task.target });
      if (base.camp.buildings.length !== previous) {
        const native = base.camp.buildings.at(-1);
        const built = this.addStructure(native.type,unit.team,native.p,native);
        if (native.type === 'field') native.crop = 8;
        this.emit('built',{ unit: built, x: built.x,y: built.y });
      }
    }

    buildBlueprint(plan, effort) {
      plan.progress += effort;
      if (plan.progress < BUILDINGS[plan.type].work) return;
      plan.phase = 'done';
      const building = this.addStructure(plan.type,plan.owner.team,plan.p);
      this.bases[plan.owner.team].camp.buildings.push(building);
      this.emit('built',{ unit: building, x: plan.x,y: plan.y });
    }

    economy() {
      this.world.tick++;
      for (const base of this.bases) {
        if (!base.city.hp) continue;
        const { camp } = base;
        if (!camp.project) {
          const houses = camp.buildings.filter(building => building.type === 'house').length;
          const target = houses < 2 ? 'house' : camp.buildings.some(building => building.type === 'field') ? null : 'field';
          if (target && camp.store.wood >= S.structures[target].cost) {
            const at = W.buildingPlot(this.world,camp,target);
            if (at >= 0) camp.project = { p: at, type: target, progress: 0, worker: null };
          }
        }
        for (const plan of base.plans) {
          if (plan.phase === 'done' || plan.phase === 'abandoned') continue;
          const owner = plan.owner;
          if (!owner.hp && plan.phase === 'planned') { plan.phase = 'abandoned'; continue; }
          if (!owner.hp || owner.stun || distance(owner,plan) > 1.7) continue;
          if (plan.phase === 'planned') {
            if (!pay(camp.store,BUILDINGS[plan.type].cost)) continue;
            plan.phase = 'building';
            this.emit('foundation',{ unit: owner, x:plan.x,y:plan.y });
          }
          this.buildBlueprint(plan,W.buildEffort(this.world,owner.resident));
        }
      }
      for (const unit of this.units) if (unit.hp && !unit.stun && unit.role === 'worker') this.workTick(unit);
    }

    replenish(team) {
      const base = this.bases[team];
      if (!base.city.hp || base.regular >= REGULAR_CAP || this.elapsed < base.reinforceAt) return;
      if (!pay(base.camp.store,REGULAR_COST)) { base.reinforceAt = this.elapsed + 1.4; return; }
      const worker = base.workers < WORKERS;
      const slots = new Set(this.teams[team].filter(unit => unit.hp && unit.role === (worker ? 'worker' : 'soldier')).map(unit => unit.slot));
      let slot = worker ? 0 : WORKERS;
      while (slots.has(slot)) slot++;
      const unit = this.spawn(worker ? workerCard : soldierCard,team,worker ? 'worker' : 'soldier',slot,
        base.barracks.hp ? base.barracks : base.city);
      base.reinforceAt = this.elapsed + (base.barracks.hp ? 5.2 : 7.5);
      this.emit('reinforce',{ unit, x:unit.x,y:unit.y });
    }

    beginTick() {
      this.tick++;
      if (this.phase === 'prep' && this.tick >= Math.round(PREP_TIME / STEP)) {
        this.phase = 'war';
        for (const key of this.flows.keys()) if (!key.endsWith(':war')) this.flows.delete(key);
        this.emit('war',{});
      }
      if (this.tick % WORK_TICKS === 1) this.economy();
      if (this.tick % 270 === 0) {
        W.renewStocks(this.world,p => this.emit('resourceRenewed',{ p }));
        for (const { camp, city } of this.bases) if (city.hp) {
          const residents = S.members(this.world,camp);
          W.growFields(this.world,camp,residents);
          W.feedCamp(this.world,camp,residents,.34);
        }
      }
      if (this.tick % 12 === 1) {
        this.expireElites();
        this.teams = this.teams.map(team => team.filter(unit => unit.hp || unit.role === 'core' || this.elapsed - unit.fallenAt < 1));
        this.units = this.teams.flat();
        this.world.units = this.world.units.filter(person => person.alive);
        if (this.warActive()) for (const team of [0,1]) this.replenish(team);
        this.tickAbilities('assembly',this.units);
      }
      this.strongholds = [[],[]];
      const auras = [];
      for (const building of this.structures) if (building.hp) {
        this.strongholds[building.team].push(building);
        if (BUILDINGS[building.type].aura) auras.push(building);
      }
      const buckets = new Map();
      for (const unit of this.units) if (unit.hp) {
        unit.speedFactor = this.auraFactor(unit,auras);
        if ((unit.resident?.hungry ?? 0) >= 2) unit.speedFactor *= .87;
        const key = bucketOf(unit);
        const cell = buckets.get(key);
        if (cell) cell.push(unit);
        else buckets.set(key,[unit]);
      }
      this.neighborhoods = new Map();
      for (const key of buckets.keys()) {
        const nearby = [];
        for (const row of [-WIDTH,0,WIDTH]) for (const col of [-1,0,1]) {
          const cell = buckets.get(key + row + col);
          if (cell) nearby.push(...cell);
        }
        this.neighborhoods.set(key,nearby);
      }
    }

    neighborsOf(unit) { return this.neighborhoods.get(bucketOf(unit)) ?? []; }

    canSummon(unit) { return Boolean(this.bases[unit.team].city.hp); }

    spawnElite(caster, slot) { this.spawn(eliteCard,caster.team,'elite',slot,caster); }

    expireElites() {
      for (const unit of this.units) if (unit.hp && unit.role === 'elite' && this.elapsed >= unit.expires) {
        unit.hp = 0;
        unit.fallenAt = this.elapsed;
        this.alive[unit.team]--;
        this.onDeath(unit,null);
        this.emit('dismiss',{ unit, x:unit.x,y:unit.y });
      }
    }

    onDeath(unit) {
      const base = this.bases[unit.team];
      if (unit.resident) {
        unit.resident.alive = false;
        if (base.camp.project?.worker === unit.resident.id) base.camp.project.worker = null;
      }
      if (unit.role === 'core') base.core--;
      else if (unit.role === 'elite') base.elites--;
      else {
        base.regular--;
        if (unit.role === 'worker') base.workers--;
      }
    }

    arrowTargets(living) { return [...living,...this.strongholds[0],...this.strongholds[1]]; }

    strike(source, target, dx, dy, arrow = null) {
      if (!target.structure) return super.strike(source,target,dx,dy,arrow);
      const weapon = WEAPONS[arrow ? 'bow' : source.weapon];
      const siege = source.weapon === 'hammer' && !arrow ? 1.22 : arrow ? .65 : .87;
      const damage = calculateDamage((arrow?.power ?? source.maxDamage) * siege,weapon.damageRange,target.armor,false,this.random());
      this.damageBuilding(source,target,damage);
      return 'hit';
    }

    damageBuilding(source, target, damage) {
      if (!target.hp) return;
      target.hp = Math.max(0,target.hp - damage);
      target.hitAt = this.elapsed;
      if (target.hp) return;
      target.fallenAt = this.elapsed;
      const { camp } = this.bases[target.team];
      camp.buildings = camp.buildings.filter(building => building !== target);
      if (target.type === 'depot') {
        for (const key of Object.values(STOCK)) camp.store[key] *= .35;
        camp.storeAt = camp.p;
        for (const unit of this.teams[target.team]) if (unit.hp && unit.resident?.task?.target === target.p) {
          if (camp.project?.worker === unit.resident.id) camp.project.worker = null;
          unit.resident.task = null;
        }
      }
      this.emit('demolish',{ unit: target, source, x:target.x,y:target.y });
    }

    endTick(living) {
      if (this.tick % 6 === 0) this.tickAbilities('war',living);
      this.advanceArtillery(living);
    }
  }

  root.ShanheArena = { ArenaBattle, BUILDINGS, PREP_TIME, WORK_RATE, REGULAR_CAP };
})(globalThis);
