(function (root) {
  'use strict';

  const { Math } = root;
  const { RealtimeBattleSim, STEP, distance, gapTo, direction, calculateDamage } = root.ShanheCombat;
  const { ABILITIES, DEFENSES } = root.ShanheAbilities;
  const eliteCard = { name: '精锐部曲', tier: 1, base: [8,8,8,4,3,8], caps: [13,13,13,10,9,12], skills: [], temper: ['忠诚'] };
  const actions = {
    sweep: (battle, unit, living) => battle.trySweep(unit,living),
    summon: (battle, unit) => battle.trySummon(unit)
  };

  class AbilityCombatSim extends RealtimeBattleSim {
    constructor(rosters, options) {
      super(rosters,options);
      this.shells = [];
      this.structures = [];
    }

    tickAbilities(trigger, living) {
      for (const unit of living) if (unit.hp && !unit.stun && unit.abilities) {
        for (const id of unit.abilities) if (ABILITIES[id].trigger === trigger) actions[id](this,unit,living);
      }
    }

    summonRoster(unit) { return this.units.filter(other => other.hp && other.team === unit.team && other.role === 'elite'); }
    canSummon(unit) { return true; }
    spawnElite(caster, ordinal) {}

    trySummon(unit) {
      if (this.elapsed < (unit.abilityReady.summon ?? 0) || !this.canSummon(unit)) return;
      const spec = ABILITIES.summon;
      const present = this.summonRoster(unit);
      const existing = present.filter(other => other.caster === unit).length;
      const count = Math.min(spec.count - existing,spec.teamLimit - present.length);
      if (count < 6) return;
      for (let i = 0; i < count; i++) this.spawnElite(unit,i);
      unit.abilityReady.summon = this.elapsed + spec.cooldown;
      this.emit('summon',{ unit, x:unit.x,y:unit.y });
    }

    trySweep(unit, living) {
      const spec = ABILITIES.sweep;
      if (this.elapsed < (unit.abilityReady.sweep ?? 0)) return;
      const enemies = living.filter(target => target.hp && this.hostile(unit,target) && distance(unit,target) <= spec.radius && this.landBetween(unit,target));
      if (!enemies.length) return;
      unit.abilityReady.sweep = this.elapsed + spec.cooldown;
      this.emit('sweep',{ unit, x:unit.x,y:unit.y,radius:spec.radius });
      for (const target of enemies) {
        const [dx,dy] = direction(target.x - unit.x,target.y - unit.y);
        const power = unit.maxDamage * (target.role === 'core' ? 1.28 : 1.95);
        const damage = calculateDamage(power,1,target.armor,false,0);
        this.applyDamage(unit,target,damage,dx,dy,25 / target.weight,true);
        if (target.hp) target.stun = Math.max(target.stun,.32);
      }
    }

    auraFactor(unit, auras) {
      let multiplier = 1;
      for (const tower of auras) {
        const { range, factor } = DEFENSES[tower.type].aura;
        if (this.hostile(tower,unit) && distance(tower,unit) <= range) multiplier = Math.min(multiplier,factor);
      }
      return multiplier;
    }

    advanceArtillery(living,rangedTargets=[]) {
      const spec = DEFENSES.cannon;
      for (const tower of this.structures) if (tower.hp && this.elapsed>=tower.ready) {
        if (tower.type==='cannon') this.fireCannon(tower,living);
        if (tower.type==='watchtower') {
          const range=tower.building?.tier>=2?6.5:5.5;
          let target=null,best=range;
          for (let i=0;i<living.length+rangedTargets.length;i++) {
            const unit=i<living.length?living[i]:rangedTargets[i-living.length];
            if(!unit.hp || !this.hostile(tower,unit))continue;
            const gap=distance(tower,unit);
            if(gap<=best && (!unit.structure || this.waterBetween?.(tower,unit)) &&
                (this.clearShotLine?.(tower,unit) ?? true)) { target=unit;best=gap; }
          }
          tower.ready=this.elapsed+(target?1.45:.25);
          if (target) this.launch(tower,target);
        }
      }
      this.shells = this.shells.filter(shell => {
        shell.progress = Math.min(1,shell.progress + STEP / shell.flight);
        if (shell.progress < 1) return true;
        this.emit('explosion',{ x:shell.x,y:shell.y,radius:spec.blast });
        for (const target of living) {
          const gap = distance(shell,target);
          if (!target.hp || !this.hostile(shell.source,target) || gap > spec.blast) continue;
          const [x,y] = direction(target.x - shell.x,target.y - shell.y);
          this.applyDamage(shell.source,target,Math.max(1,Math.floor((66 - gap * 8) * (1 - target.armor))),x,y,11 / target.weight);
        }
        for (const building of this.structures) {
          if (building.hp && this.hostile(shell.source,building) && gapTo(shell,building) <= spec.blast * .7) this.damageBuilding(shell.source,building,45);
        }
        return false;
      });
    }

    fireCannon(tower, living) {
      const spec = DEFENSES.cannon;
      const options = living.filter(unit => unit.hp && this.hostile(tower,unit) && distance(tower,unit) <= spec.range);
      if (!options.length) { tower.ready = this.elapsed + .23; return; }
      const target = options.reduce((best,unit) => distance(tower,unit) < distance(tower,best) ? unit : best);
      const flight = .34 + distance(tower,target) * .036;
      const x = Math.max(1,Math.min(this.arena.width - 1,target.x + target.vx * flight * .55));
      const y = Math.max(1,Math.min(this.arena.height - 1,target.y + target.vy * flight * .55));
      this.shells.push({ source:tower, x,y,flight,progress:0 });
      tower.ready = this.elapsed + spec.cooldown;
      this.emit('cannonFire',{ unit:tower, x:tower.x,y:tower.y });
    }
  }

  root.ShanheBattleAbilities = { AbilityCombatSim, DEFENSES, eliteCard };
})(globalThis);
