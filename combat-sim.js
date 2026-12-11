(function (root) {
  'use strict';

  const { Math } = root;
  const STEP = 1 / 60;
  const ARENA = Object.freeze({ width: 64, height: 36, riverHalfWidth: 2, fordHalfHeight: 10 });
  const WEAPONS = Object.freeze({
    sword: Object.freeze({ damageRange: .8, range: 1.4, targets: 1 }),
    spear: Object.freeze({ damageRange: .7, range: 2.2, targets: 1 }),
    hammer: Object.freeze({ damageRange: .1, range: 1.5, targets: 3 }),
    bow: Object.freeze({ damageRange: .6, range: 9, targets: 1 })
  });
  const RANK = { 0: [.62, .66, .94, .72], 1: [.78, .83, 1.02, .88], 2: [1, 1, 1, 1], 3: [1.26, 1.23, 1.14, 1.22], 4: [1.68, 1.53, 1.30, 1.47] };
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  const gapTo = (a, b) => Math.max(0, distance(a, b) - (b.radius ?? 0));
  const direction = (dx, dy, fallback = [1, 0]) => {
    const length = Math.hypot(dx, dy);
    return length > 1e-8 ? [dx / length, dy / length] : fallback;
  };

  function separation(a,b,radius,force) {
    const dx = a.x - b.x, dy = a.y - b.y;
    if (Math.abs(dx) >= radius || Math.abs(dy) >= radius) return null;
    if (dx*dx+dy*dy >= radius*radius) return null;
    const gap = Math.hypot(dx,dy);
    if (gap >= radius) return null;
    const x = gap > 1e-8 ? dx / gap : 0;
    const y = gap > 1e-8 ? dy / gap : a.index < b.index ? -1 : 1;
    force ??= [];
    force[0] = x * (radius - gap);
    force[1] = y * (radius - gap);
    return force;
  }

  function combatProfile(card) {
    const [strength, vitality, agility, intellect, gathering, command] = card.base;
    const hasSkill = (...names) => names.some(name => card.skills.includes(name));
    const hasTemper = (...names) => names.some(name => card.temper.includes(name));
    const roles = [
      ['sword', .65 * strength + .35 * agility + .25 * intellect + .25 * command + 2 + Number(hasTemper('勇敢', '冒险'))],
      ['spear', .35 * strength + .85 * command + .3 * agility + 2 * Number(hasTemper('忠诚', '沉着'))],
      ['hammer', .55 * strength + .68 * vitality + .2 * gathering + 1.5 * Number(hasSkill('耐劳', '巧居')) + Number(hasTemper('好战', '坚忍'))],
      ['bow', .62 * agility + .49 * intellect + .22 * gathering + 1.5 * Number(hasSkill('巧手', '识果')) + Number(hasTemper('谨慎', '独处'))]
    ];
    const [preferredWeapon] = roles.reduce((best, role) => role[1] > best[1] ? role : best);
    const weapon = preferredWeapon === 'bow' && card.abilities?.includes('sweep') ? 'sword' : preferredWeapon;
    const [health, power, cadence, stamina] = RANK[card.tier] ?? RANK[2];
    return {
      weapon,
      maxHp: Math.round((65 + 7 * vitality) * health),
      maxDamage: (13 + 1.75 * strength + .4 * command) * power,
      attackSpeed: (.83 + .034 * agility) * cadence * { sword: 1.09, spear: .97, hammer: .79, bow: .88 }[weapon],
      maxStamina: (44 + 2 * vitality + 1.4 * agility + .6 * gathering) * stamina,
      speed: Math.max(3.8,4.25 + .30 * agility - (weapon === 'hammer' ? .8 : weapon === 'spear' ? .15 : 0) -
        .045 * Math.max(0,vitality-6)),
      armor: clamp(.04 + .016 * vitality + (weapon === 'hammer' ? .08 : 0), 0, .99),
      weight: (.8 + .087 * vitality + (weapon === 'hammer' ? .26 : 0)) *
        (card.abilities?.reduce((factor,id) => factor * (root.ShanheAbilities?.ABILITIES[id]?.weightFactor ?? 1),1) ?? 1),
      critChance: clamp(.05 + .007 * agility + .003 * intellect, 0, .3),
      actionChance: clamp(.2 + .007 * agility + .004 * strength, .2, .6),
      spread: Math.max(.035, .14 - .006 * intellect - .003 * agility)
    };
  }

  function calculateDamage(maxDamage, damageRange, armor, critical, roll) {
    const raw = critical ? maxDamage * 2 : maxDamage * (damageRange + (1 - damageRange) * roll);
    return Math.max(1, Math.floor(raw * (1 - clamp(armor, 0, .99))));
  }

  // Earliest arrow contact along a segment, including a shot starting inside the hit circle.
  function contact(arrow, dx, dy, target) {
    const x = arrow.x - target.x, y = arrow.y - target.y;
    const c = x * x + y * y - (target.radius ?? .68) ** 2;
    if (c <= 0) return 0;
    const a = dx * dx + dy * dy, b = x * dx + y * dy;
    const discriminant = b * b - a * c;
    if (!a || b >= 0 || discriminant < 0) return Infinity;
    const t = (-b - Math.sqrt(discriminant)) / a;
    return t <= 1 ? t : Infinity;
  }

  class RealtimeBattleSim {
    constructor(rosters, { random = Math.random, arena = ARENA } = {}) {
      this.random = random;
      this.arena = arena;
      this.elapsed = 0;
      this.events = [];
      this.projectiles = [];
      this.teams = rosters.map(() => []);
      this.units = [];
      this.alive = rosters.map(() => 0);
      this.nextUnit = 0;
      for (const [team, cards] of rosters.entries()) for (const [index, card] of cards.entries()) {
        const depth = Math.floor(index / 5);
        const x = 16 - depth * 2.45 - (combatProfile(card).weapon === 'bow' ? 1 : 0);
        this.addUnit(card, team, team === 0 ? x : arena.width - x, 5 + (index % 5) * 6.5 + (depth - 1) * 1.65);
      }
      this.updateResult();
    }

    addUnit(card, team, x, y, profile = combatProfile(card)) {
      const index = this.nextUnit++;
      const unit = {
        ...profile, id: `${team}:${index}`, card, team, index, x, y,
        vx: 0, vy: 0, driveX: 0, driveY: 0, knockX: 0, knockY: 0, moveX: 0, moveY: 0, facing: team ? -1 : 1,
        hp: profile.maxHp, stamina: profile.maxStamina, attackCooldown: 0,
        actionCooldown: 0, motion: 0, stun: 0, hitAt: -Infinity, fallenAt: -Infinity, stride: 0
      };
      this.teams[team].push(unit);
      this.units.push(unit);
      this.alive[team]++;
      return unit;
    }

    updateResult() {
      const [player, computer] = this.alive;
      this.result = player && computer ? null : player ? 'player' : computer ? 'computer' : 'draw';
    }

    emit(type, data) {
      this.events.push({ type, time: this.elapsed, ...data });
    }

    act(unit, cost) {
      if (unit.stun || unit.actionCooldown || unit.stamina < cost) return false;
      const success = this.random() < unit.actionChance;
      unit.actionCooldown = success ? .7 : .25;
      if (success) unit.stamina -= cost;
      return success;
    }

    nearest(unit, enemies) {
      let closest = null, best = Infinity;
      for (const enemy of enemies) {
        const gap = gapTo(unit, enemy);
        if (gap < best) [closest, best] = [enemy, gap];
      }
      return [closest, best];
    }

    movement(unit, teams) {
      const [target, gap] = this.nearest(unit, this.opponentsOf(unit,teams));
      return { goal: target, target, gap, reach: WEAPONS[unit.weapon].range * .94 };
    }

    attackTarget(unit, teams) {
      const target=unit.windupTarget;
      return target ? target.hp && this.hostile(unit,target) && (this.canMeleeHit?.(unit,target) ?? true)
        ? [target,gapTo(unit,target)] : [null,Infinity] : this.nearest(unit,this.opponentsOf(unit,teams));
    }
    opponentsOf(unit, teams) { return teams[1 - unit.team]; }
    hostile(source, target) { return source.team !== target.team; }
    neighborsOf(unit, living) { return living; }
    canMove(unit, x, y) { return true; }
    warActive() { return true; }
    beginTick() {}
    endTick(living) {}
    arrowTargets(living) { return living; }
    onDeath(unit, source) {}

    terrainPace(unit) {
      const { width, height, riverHalfWidth, fordHalfHeight } = this.arena;
      return Math.abs(unit.x - width / 2) < riverHalfWidth && Math.abs(unit.y - height / 2) > fordHalfHeight ? .67 : 1;
    }

    steer(unit, { goal, target, gap, reach }, living) {
      let vx = 0, vy = 0;
      if (!unit.stun && goal) {
        let dx=goal.x-unit.x, dy=goal.y-unit.y;
        const length=Math.hypot(dx,dy);
        const bow = unit.weapon === 'bow';
        const chasing=!bow && target && goal===target;
        const tvx=chasing?(target.observedVx ?? 0):0,tvy=chasing?(target.observedVy ?? 0):0;
        const movingTarget=chasing && tvx*tvx+tvy*tvy>.36;
        if(movingTarget){
          const intercept={x:target.x+tvx*.25,y:target.y+tvy*.25};
          if(this.canMove(unit,intercept.x,intercept.y) && (this.landBetween?.(unit,intercept) ?? true)){
            dx=intercept.x-unit.x;dy=intercept.y-unit.y;
          }
        }
        const [x,y]=direction(dx,dy,[0,0]);
        if (Math.abs(x) > .05) unit.facing = Math.sign(x);
        if (target && unit.motion === 0 && !bow && unit.windupAt==null && gap > 3 && this.act(unit, 19)) {
          this.moveAction(unit, 'dash', x, y, 12, .19);
        } else if (target && unit.motion === 0 && bow && unit.attackCooldown > 0 && gap < 2.8 && this.act(unit, 16)) {
          this.moveAction(unit, 'backstep', -x, -y, 8.5, .21);
        }
        const stop=reach+(goal===target?(target.radius ?? 0):0);
        const closing=movingTarget && (length>stop*.48 || tvx*x+tvy*y>.6);
        const pace=closing && (unit.windupAt!=null || length<=stop) ? .62 : length>stop ? 1 : 0;
        vx=x*unit.speed*pace;vy=y*unit.speed*pace;
      }

      const terrain=this.terrainPace(unit)*(unit.speedFactor ?? 1);
      const pace=terrain*(unit.retreat?.85:1);
      unit.driveX+=(vx*pace-unit.driveX)*.28;
      unit.driveY+=(vy*pace-unit.driveY)*.28;
      const burst=!unit.stun && unit.motion>0;
      vx=burst?unit.moveX*terrain:unit.stun?0:unit.driveX;
      vy=burst?unit.moveY*terrain:unit.stun?0:unit.driveY;
      for (const other of this.neighborsOf(unit, living)) {
        if (other === unit) continue;
        const force = separation(unit,other,1.12,this.separationForce);
        if (!force) continue;
        vx += force[0] * 4.5 * terrain;
        vy += force[1] * 4.5 * terrain;
      }
      unit.vx = vx + unit.knockX;
      unit.vy = vy + unit.knockY;
    }

    moveAction(unit, type, x, y, speed, time) {
      Object.assign(unit, { moveX: x * speed, moveY: y * speed, motion: time });
      this.emit(type, { unit, x: unit.x, y: unit.y });
    }

    integrate(unit) {
      let x = clamp(unit.x + unit.vx * STEP, 1, this.arena.width - 1);
      let y = clamp(unit.y + unit.vy * STEP, 1, this.arena.height - 1);
      if (!this.canMove(unit,x,y)) {
        if (this.canMove(unit,x,unit.y)) y = unit.y;
        else if (this.canMove(unit,unit.x,y)) x = unit.x;
        else [x,y] = [unit.x,unit.y];
      }
      if(x===unit.x){unit.vx=0;unit.driveX=0;}
      if(y===unit.y){unit.vy=0;unit.driveY=0;}
      unit.stride += Math.hypot(x - unit.x, y - unit.y) * 1.6;
      [unit.x, unit.y] = [x, y];
      unit.knockX *= .87;
      unit.knockY *= .87;
    }

    launch(unit, target) {
      const angle = Math.atan2(target.y - unit.y, target.x - unit.x) + (this.random() * 2 - 1) * unit.spread;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const length = distance(unit, target) + .45;
      this.projectiles.push({ source: unit, x: unit.x, y: unit.y, dx, dy, traveled: 0, length, speed: 24, reflections: 0, missed: new Set() });
      unit.knockX -= dx * 2.2;
      unit.knockY -= dy * 2.2;
      this.emit('shot', { unit, x: unit.x, y: unit.y, dx, dy, angle });
    }

    strike(source, target, dx, dy, arrow = null) {
      if (!target.hp) return 'spent';
      // Give each eligible response its own roll, with a shared cost/cooldown on success.
      if (!target.stun && !target.actionCooldown && !target.motion) {
        let defense;
        if (arrow && arrow.reflections < 2 && target.weapon !== 'bow' && target.stamina >= 24 && this.random() < target.actionChance) {
          defense = 'parry';
          target.stamina -= 24;
        } else if (arrow && target.stamina >= 16 && this.random() < target.actionChance) {
          defense = 'block';
          target.stamina -= 16;
        } else if (target.stamina >= 13 && this.random() < target.actionChance) {
          defense = 'dodge';
          target.stamina -= 13;
          const side = this.random() < .5 ? -1 : 1;
          this.moveAction(target, 'dodge', -dy * side, dx * side, 9, .17);
        }
        if (defense) {
          target.actionCooldown = .65;
          if (defense !== 'dodge') this.emit(defense, { unit: target, x: target.x, y: target.y, dx, dy });
          return defense;
        }
      }

      const critical = this.random() < source.critChance;
      const weapon = WEAPONS[arrow ? 'bow' : source.weapon];
      const damage = calculateDamage(arrow?.power ?? source.maxDamage, weapon.damageRange, target.armor, critical, critical ? 0 : this.random());
      const force = (arrow ? 5 : (source.weapon === 'hammer' ? 15 : 9) * (source.meleeKnockbackFactor ?? 1)) * (critical ? 1.3 : 1) / target.weight;
      this.applyDamage(source, target, damage, dx, dy, force, critical);
      if (target.hp && !arrow && source.weapon === 'hammer' && this.random() < .2) {
        target.stun = 1.2;
        target.motion = 0;
      }
      return 'hit';
    }

    applyDamage(source, target, damage, dx, dy, force, critical = false) {
      if (!target.hp) return;
      target.hp = Math.max(0, target.hp - damage);
      target.hitAt = this.elapsed;
      target.knockX += dx * force;
      target.knockY += dy * force;
      this.emit('hit', { unit: target, source, x: target.x, y: target.y, dx, dy, damage, critical });
      if (!target.hp) {
        target.fallenAt = this.elapsed;
        this.alive[target.team]--;
        this.onDeath(target, source);
        this.emit('death', { unit: target, source, x: target.x, y: target.y, dx, dy });
      }
    }

    advanceArrows(living) {
      this.projectiles = this.projectiles.filter(arrow => {
        const step = Math.min(arrow.speed * STEP, arrow.length - arrow.traveled);
        const dx = arrow.dx * step, dy = arrow.dy * step;
        const wall = this.arrowObstacle?.(arrow,dx,dy) ?? Infinity;
        let hit = null, first = wall;
        for (const target of living) {
          const radius=target.radius ?? .68;
          if (!target.hp || Math.abs(target.x-arrow.x)>radius+Math.abs(dx) ||
              Math.abs(target.y-arrow.y)>radius+Math.abs(dy) ||
              !this.hostile(arrow.source,target) || arrow.missed.has(target)) continue;
          const t = contact(arrow, dx, dy, target);
          if (t < first) [hit, first] = [target, t];
        }
        const fraction = Math.min(first,1);
        arrow.x += dx * fraction;
        arrow.y += dy * fraction;
        arrow.traveled += step * fraction;
        if (hit) {
          const firstEvent = this.events.length;
          const outcome = this.strike(arrow.source, hit, arrow.dx, arrow.dy, arrow);
          if (outcome === 'parry') {
            const [dx, dy] = direction(arrow.source.x - hit.x, arrow.source.y - hit.y, [-arrow.dx, -arrow.dy]);
            arrow.power ??= arrow.source.maxDamage;
            Object.assign(arrow, { source: hit, dx, dy, traveled: 0, length: WEAPONS.bow.range, reflections: arrow.reflections + 1 });
            arrow.missed.clear();
            return true;
          }
          if (outcome !== 'dodge') {
            const angle = Math.atan2(arrow.dy, arrow.dx) + (outcome === 'block' ? 1.45 : 0);
            const critical = outcome === 'hit' && this.events[firstEvent]?.critical;
            this.emit('arrowEnd', { x: arrow.x, y: arrow.y, angle, critical, blocked: outcome === 'block' });
            return false;
          }
          // Let the missed shot travel through the dodger's previous position.
          arrow.missed.add(hit);
        }
        if (wall>1 && arrow.traveled + 1e-8 < arrow.length && arrow.x >= 1 && arrow.x <= this.arena.width - 1 && arrow.y >= 1 && arrow.y <= this.arena.height - 1) return true;
        this.emit('arrowEnd', { x: arrow.x, y: arrow.y, angle: Math.atan2(arrow.dy, arrow.dx) });
        return false;
      });
    }

    step() {
      this.events = [];
      if (this.result) return this.events;
      this.elapsed += STEP;
      this.beginTick();
      const { teams, living } = this.livingRoster();
      for (const unit of living) {
        unit.observedVx=unit.vx;unit.observedVy=unit.vy;
      }
      for (const unit of living) {
        unit.attackCooldown = Math.max(0, unit.attackCooldown - STEP * (unit.speedFactor ?? 1));
        unit.actionCooldown = Math.max(0, unit.actionCooldown - STEP);
        unit.motion = Math.max(0, unit.motion - STEP);
        unit.stun = Math.max(0, unit.stun - STEP);
        unit.stamina = Math.min(unit.maxStamina, unit.stamina + STEP * (6 + unit.maxStamina * .06));
        this.steer(unit, this.movement(unit,teams), living);
      }
      for (const unit of living) this.integrate(unit);
      if (!this.warActive()) return this.events;

      // Collect actions before resolving any hits so both sides can strike on the same tick.
      const melee = [];
      for (const unit of living) {
        if (unit.attackCooldown || unit.stun || unit.motion) continue;
        const [target, gap] = this.attackTarget(unit,teams);
        const weapon = WEAPONS[unit.weapon];
        const winding=unit.windupAt!=null;
        const reach=winding && unit.windupTarget===target && unit.weapon!=='bow' ? weapon.range*1.4 : weapon.range;
        if (!target || gap > reach) {
          if (winding && unit.windupAt <= this.elapsed) {
            unit.windupAt=null;
            unit.windupTarget=null;
          }
          continue;
        }
        if (unit.windupDuration) {
          if (unit.windupAt == null) {
            unit.windupAt = this.elapsed + unit.windupDuration;
            unit.windupTarget = target;
            const [dx, dy] = direction(target.x - unit.x, target.y - unit.y, [unit.facing, 0]);
            this.emit('windup', { unit, x: unit.x, y: unit.y, angle: Math.atan2(dy, dx), until: unit.windupAt });
            continue;
          }
          if (this.elapsed < unit.windupAt) continue;
          unit.windupAt = null;
          unit.windupTarget = null;
        }
        unit.attackCooldown = 1 / clamp(unit.attackSpeed, .5, 10);
        const [dx, dy] = direction(target.x - unit.x, target.y - unit.y, [unit.facing, 0]);
        if (unit.weapon === 'bow') {
          this.launch(unit, target);
          continue;
        }
        this.emit('slash', { unit, x: unit.x, y: unit.y, angle: Math.atan2(dy, dx), targetX: target.x, targetY: target.y });
        const inSweep = weapon.targets > 1 ? this.opponentsOf(unit,teams).filter(enemy => enemy !== target && distance(unit, enemy) <= weapon.range &&
          (enemy.x - unit.x) * dx + (enemy.y - unit.y) * dy >= -.15 && (this.canMeleeHit?.(unit,enemy) ?? true)) : [];
        inSweep.sort((a, b) => distance(unit, a) - distance(unit, b));
        for (const victim of [target, ...inSweep.slice(0, weapon.targets - 1)]) {
          const [x, y] = direction(victim.x - unit.x, victim.y - unit.y, [dx, dy]);
          melee.push([unit, victim, x, y]);
        }
      }
      for (const hit of melee) this.strike(...hit);
      this.advanceArrows(this.arrowTargets(living));
      this.endTick(living);
      this.updateResult();
      if (this.result) {
        for (const arrow of this.projectiles) this.emit('arrowEnd', { x: arrow.x, y: arrow.y, angle: Math.atan2(arrow.dy, arrow.dx) });
        this.projectiles = [];
      }
      return this.events;
    }

    livingRoster() {
      const teams = this.teams.map(team => team.filter(unit => unit.hp));
      return { teams, living:teams.flat() };
    }
  }

  root.ShanheCombat = { RealtimeBattleSim, STEP, WEAPONS, combatProfile, calculateDamage, distance, gapTo, direction, separation };
})(globalThis);
