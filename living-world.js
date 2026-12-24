(function(root){
  'use strict';

  const {Math,Number,Object,Array,Map,Set}=root;

  const S=root.Shanhe,W=S.settlementSim,B=root.ShanheSandbox,K=root.ShanheKingdoms;
  const {T,RESOURCE:R,WIDTH,HEIGHT}=S;
  const habitats=[T.grass,T.meadow,T.forest];
  const openHabitats=[T.grass,T.meadow];
  const ground=(map,p)=>S.isWalkable(map,p)&&!S.isWater(map.tiles[p]);
  const roadGround=(map,p)=>ground(map,p) && map.tiles[p]!==T.sand && W.fortificationAt(map,p)?.building.type!=='rampart';
  const roadBuildings=new Set(['hall','capital','windmill','granary','mine','quarry','workshop','forge','barracks','well']);
  const EDGE=W.neighbors;
  const size=WIDTH*HEIGHT;
  const preyKinds=new Set(['deer','sheep','rabbit']);
  const prey=a=>preyKinds.has(a.kind);
  const caps={ deer:24,sheep:22,rabbit:24,wolf:14 };
  const species={
    deer:{name:'鹿',maxHp:32,attack:0,speed:'快',pace:3},
    sheep:{name:'羊',maxHp:26,attack:0,speed:'一般',pace:4},
    rabbit:{name:'兔',maxHp:14,attack:0,speed:'很快',pace:2},
    wolf:{name:'野狼',maxHp:68,attack:11,speed:'很快',pace:3}
  };
  const animalProfile=(world,a)=>a.kind!=='wolf'?species[a.kind]:{
    ...species.wolf, maxHp:58+Math.floor(S.hash(world.seed+a.id*1979)*11),
    attack:8+Math.floor(S.hash(world.seed+a.id*3911)*4),
    sight:8+Math.floor(S.hash(world.seed+a.id*6389)*3)
  };
  const states=['graze','roam','flee','hunt','raid'];
  function normalizeAnimal(world,a){
    const profile=animalProfile(world,a);
    if(a.maxHp==null){
      if(a.kind==='wolf')a.hp=Math.min(profile.maxHp,a.hp*profile.maxHp/58);
      a.maxHp=profile.maxHp;
    }
    a.attack ??= profile.attack;
    a.state ??= a.kind==='wolf'?'roam':'graze';
    a.hitAt ??= Number.isInteger(a.hit)&&a.hit>=0&&a.hit<=world.tick?a.hit:null;
    a.facing ??= a.id%2?1:-1;
    a.fedUntil ??= 0;
  }
  const speciesSalt={ deer:0,sheep:14107,rabbit:22811,wolf:31799 };
  const kingPeaceTasks=new Set(['gather','haul','farm','build','assistBuild','pickup','repair','craft','forge','forgeHaul','equip','returnTool','helpWood','hunt','fish']);
  const roll=(world,a,salt)=>S.hash(world.seed+a.id*1979+world.tick*379+salt*1031);

  function drawRoad(world,p,surface){
    if(!roadGround(world.map,p) || S.treeAltarContains(world,p))return;
    W.clearForestTile(world,p);
    if(world.map.road[p]>=surface)return;
    world.map.road[p]=surface;
    world.map.roadRevision=(world.map.roadRevision ?? 0)+1;
    const dirty=world.map.dirty??=new Set();
    dirty.add(p);
    for(const next of EDGE(p))if(next>=0)dirty.add(next);
  }

  const roadRoutes=new WeakMap();
  function roadTree(world,p){
    const {map}=world,altar=world.tree?.p;
    let cache=roadRoutes.get(map);
    if(!cache || cache.revision!==map.revision || cache.fieldRevision!==map.fieldRevision || cache.altar!==altar){
      const fields=new Uint8Array(size);
      for(const at of S.treeAltarTiles(world))fields[at]=1;
      for (const ruin of world.ruins) fields[ruin.p]=1;
      for(const camp of world.camps){
        for(const b of [...camp.buildings,camp.project].filter(Boolean)){
          if(b.type==='field' && b.mill!=null)fields[b.p]=1;
          if(b.type==='dock') fields[b.p]=1;
        }
      }
      roadRoutes.set(map,cache={revision:map.revision,fieldRevision:map.fieldRevision,altar,fields,trees:new Map()});
    }
    if(!cache.trees.has(p)){
      if(cache.trees.size>=20)cache.trees.delete(cache.trees.keys().next().value);
      cache.trees.set(p,W.routes(map,p,22,null,(terrain,at)=>roadGround(terrain,at) && !cache.fields[at]));
    }
    return cache.trees.get(p);
  }

  function connect(world,camp,building,tree){
    if(!roadBuildings.has(building.type) || building.ruin ||
        !roadGround(world.map,camp.p) || !roadGround(world.map,building.p) || S.treeAltarContains(world,camp.p))return false;
    const search=tree??roadTree(world,camp.p);
    if(search.steps[building.p]<0)return false;
    const civic=W.hallTier(camp);
    const stone=civic>=3 || !civic && world.tribes[camp.tribe]?.level>=3;
    for(let p=building.p;p!==camp.p;p=search.previous[p])drawRoad(world,p,stone || civic===2 && search.steps[p]<=9?2:1);
    drawRoad(world,camp.p,stone || civic===2?2:1);
    return true;
  }

  function connectTown(world,camp){
    if(!camp.buildings.length || !roadGround(world.map,camp.p))return;
    const search=roadTree(world,camp.p);
    for(const building of camp.buildings)connect(world,camp,building,search);
  }

  function repairRoads(world,changed){
    const {map}=world;
    const docks=new Set(world.ruins.map(ruin=>ruin.p));
    const activeDocks=new Set();
    for (const camp of world.camps) for (const building of camp.buildings)
      if (building.type==='dock'){docks.add(building.p);activeDocks.add(building.p);}
    for(const p of changed)if(activeDocks.has(p))W.clearForestTile(world,p);
    const allowed=(terrain,p)=>roadGround(terrain,p) && !docks.has(p) && !S.treeAltarContains(world,p);
    const dirty=map.dirty??=new Set(), cuts=[];
    for (const p of changed) if (map.road[p] && !allowed(map,p)) {
      cuts.push([p,map.road[p]]);
      map.road[p]=0;
      map.roadRevision=(map.roadRevision ?? 0)+1;
      dirty.add(p);
      for(const q of EDGE(p))if(q>=0)dirty.add(q);
    }
    for (const [p,surface] of cuts) {
      const [start,...ends]=EDGE(p).filter(q=>map.road[q] && allowed(map,q));
      if (!ends.length || docks.has(p)) continue;
      const route=W.routes(map,start,5,null,allowed);
      for (const end of ends) if (route.steps[end]>=0) {
        for (let q=end;q!==start;q=route.previous[q]) if (!map.road[q]) drawRoad(world,q,surface);
      }
    }
  }

  function trimRoadEnd(world,p) {
    const {map}=world;
    if (!map.road[p] || EDGE(p).filter(q=>map.road[q]).length>1) return;
    map.road[p]=0;
    map.roadRevision=(map.roadRevision ?? 0)+1;
    B.dirty(world,p);
    for (const q of EDGE(p)) if (q>=0) B.dirty(world,q);
  }

  function spawn(world,kind,p,count=1,herd=null){
    if(!Object.hasOwn(caps,kind) || !dryHunt(world.map,p))return [];
    const available=caps[kind]-world.animals.filter(a=>a.kind===kind&&a.hp>0).length, animals=[];
    const ring=[p,...EDGE(p).filter(q=>dryHunt(world.map,q))];
    herd??=world.nextAnimal;
    for(let i=0;i<Math.min(count,available);i++){
      const tile=ring[i%ring.length],id=world.nextAnimal++;
      const {maxHp}=animalProfile(world,{id,kind});
      const animal={id,kind,p:tile,previous:tile,herd,hp:maxHp,maxHp,
        food:kind==='wolf'?24:0,ready:0,born:world.tick};
      normalizeAnimal(world,animal);
      world.animals.push(animal);animals.push(animal);
    }
    return animals;
  }

  function populate(world){
    const packs={ deer:5,sheep:5,rabbit:6,wolf:3 }, spacing=[];
    for(const [kind,quantity] of Object.entries(packs)){
      const allowed=kind==='sheep'?openHabitats:habitats;
      const salt=speciesSalt[kind] ?? 0;
      const minGap=kind==='rabbit'?9:12;
      for(let n=0;n<quantity;n++){
        let best=-1,weight=-Infinity;
        for(let i=0;i<250;i++){
          const p=Math.floor(S.hash(world.seed+990317+n*17491+i*27449+salt)*size);
          if(!allowed.includes(world.map.tiles[p]) || spacing.some(q=>S.distance(q,p)<minGap))continue;
          // Sample across the whole map while preferring matching open/woodland habitat.
          const density=EDGE(p).filter(q=>allowed.includes(world.map.tiles[q])).length;
          const score=density+S.hash(world.seed+p*947+n*331+salt);
          if(score>weight){best=p;weight=score;}
        }
        const count=kind==='wolf'?2:kind==='rabbit'?2+n%2:3+n%2;
        if(best>=0){spacing.push(best);spawn(world,kind,best,count);}
      }
    }
  }

  function nearest(items,at,radius,predicate){
    const x=S.xOf(at),y=S.yOf(at);
    let found=null,best=radius*radius;
    for(const item of items){
      const dx=S.xOf(item.p)-x,dy=S.yOf(item.p)-y,gap=dx*dx+dy*dy;
      if(gap<=best && predicate(item)){best=gap;found=item;}
    }
    return found;
  }

  function stepToward(world,from,goal){
    if(from===goal)return from;
    const options=EDGE(from).filter(p=>dryHunt(world.map,p));
    options.sort((a,b)=>S.distance(a,goal)-S.distance(b,goal));
    return options[0]??from;
  }

  const wildlifeWeapons={长剑:'sword',战刀:'sword',长枪:'spear',长戈:'spear',重斧:'hammer'};
  const huntWeapon=unit=>{
    const kind=unit.gear?.weapon?.kind;
    return wildlifeWeapons[kind] ?? kind ?? root.ShanheCombat?.combatProfile(unit.card).weapon;
  };
  const huntLine=(world,from,to)=>root.ShanheWorldConflict.clearWildlifeShot(world,from,to);
  function huntBand(world,from,target){
    const gap=S.distance(from,target);
    return gap>=3&&gap<=5&&huntLine(world,from,target);
  }
  // Search only a local land route when a wildlife archer cannot fire.
  // Among equally reachable positions prefer the middle of the real
  // three-to-five tile hunting band, avoiding a needless approach to melee.
  function huntFiringPath(world,from,target){
    const route=W.routes(world.map,from,10,null,dryHunt);
    let best=-1,bestSteps=Infinity,bestGap=Infinity;
    for(let i=0;i<route.size;i++){
      const p=route.queue[i],steps=route.steps[p];
      if(steps>bestSteps)break;
      if(!steps||!dryHunt(world.map,p)||!huntBand(world,p,target))continue;
      const gap=Math.abs(S.distance(p,target)-4);
      if(steps<bestSteps||gap<bestGap||gap===bestGap&&p<best){best=p;bestSteps=steps;bestGap=gap;}
    }
    if(best<0)return null;
    const path=[];for(let at=best;at!==from;at=route.previous[at])path.push(at);
    path.reverse();return path;
  }
  const alarmAt=new WeakMap();
  function wildlifeEffect(world,type,from,to,source=null,target=null){
    (world.wildlifeEffects ??= []).push({type,from,to,at:world.tick,source,target});
  }

  function hitAnimal(world,a,damage,from){
    a.hp=Math.max(0,a.hp-damage);
    a.hit=a.hitAt=world.tick;
    a.threat=from;
    if(!a.hp)a.fell=world.tick;
  }

  function huntStrike(world,unit,a,home){
    const bow=huntWeapon(unit)==='bow' && S.distance(unit.p,a.p)>=3;
    if(bow&&!huntLine(world,unit.p,a.p))return;
    wildlifeEffect(world,bow?'arrow':'slash',unit.p,a.p,unit.id,a.id);
    hitAnimal(world,a,10+unit.attrs[0]*2,unit.p);
    unit.huntReady=world.tick+(bow?5:4);
    if(a.hp)return;
    (world.sceneSounds ??= new Set()).add('huntKill');
    if(a.kind==='wolf'){
      W.gainRenown(unit,2);
      K.gainXP(world,unit,5);
    }
    if(unit.cargo || !home)return;
    const store=home.storeAt ?? home.p;
    if(!W.order(world,unit,'haul',store))return;
    unit.cargo=a.kind==='wolf'?10:a.kind==='rabbit'?4:a.kind==='sheep'?6:7;
    unit.cargoKind=R.food;
    unit.foodKind='meat';
  }

  function fleeAnimal(world,a,from){
    const steps=EDGE(a.p).filter(p=>dryHunt(world.map,p));
    const away=steps.sort((x,y)=>S.distance(y,from)-S.distance(x,from))[0];
    if(away!=null)a.p=away;
  }

  function pursueAnimal(world,a,target){
    const from=a.p, next=stepToward(world,from,target.p);
    if(S.distance(next,target.p)<S.distance(from,target.p)){a.p=next;return;}
    const route=W.routes(world.map,from,11,target.p,dryHunt);
    if(route.steps[target.p]<1)return;
    let at=target.p;
    while(route.previous[at]!==from)at=route.previous[at];
    a.p=at;
  }

  function wolfTick(world,a,deer,wolves,eligible,available,handled,town){
    a.state='roam';
    if(world.laws.peacefulMonsters || world.tick<a.fedUntil){
      if((world.tick+a.id)%3===0)wander(world,a,town);
      return;
    }
    const profile=animalProfile(world,a);
    const meal=nearest(deer,a.p,profile.sight,d=>d.hp>0);
    const pack=wolves.filter(w=>w!==a&&w.hp>0&&w.herd===a.herd&&S.distance(a.p,w.p)<=5).length+1;
    const nearby=eligible.filter(u=>u.alive&&S.distance(u.p,a.p)<=profile.sight);
    const armed=u=>Boolean(u.militia || u.guard);
    const soldiers=nearby.filter(armed);
    const night=world.tick%S.DAY>=6;
    const intruder=nearest(nearby,a.p,profile.sight,u=>{
      if(!available(u)||u.insideBuilding!=null)return false;
      const neighbors=nearby.filter(other=>other!==u&&other.camp===u.camp&&S.distance(other.p,u.p)<=2.5).length;
      const protection=soldiers.filter(other=>other!==u&&S.distance(other.p,u.p)<=4).length;
      return neighbors===0 && protection===0 ||
        pack>=2 && !armed(u) && neighbors<pack && protection<2 && (night || a.food<18 || !meal);
    });
    const intruderDistance=intruder ? S.distance(a.p,intruder.p) : Infinity;
    const opportunity=meal && intruder && intruderDistance<S.distance(a.p,meal.p) &&
      intruderDistance<=2 && (night || a.food<12);
    let target=opportunity ? intruder : meal ?? intruder;
    const raid=target && target!==meal;
    if(raid){
      const camp=S.reportCamp(world,target.camp);
      const alert=camp && alarmAt.get(camp);
      if((alert!=null && world.tick-alert<12) || S.distance(a.p,target.p)<=3){
        if(camp && (alert==null || world.tick-alert>=12)){
          alarmAt.set(camp,world.tick);
          W.log(world,'野狼','附近有野狼袭击，'+camp.name+'的居民正在避险。',a.p,target.id);
        }
        const guard=nearest(soldiers,a.p,7,u=>u.camp===target.camp&&available(u)&&u.hp>=u.maxHp*.35&&
          !['fruit','flee'].includes(u.task?.type));
        if(guard){
          if(guard.insideBuilding!=null)W.interrupt(world,guard);
          const distance=S.distance(guard.p,a.p),bow=huntWeapon(guard)==='bow';
          const inRange=distance<=1 || bow && huntBand(world,guard.p,a.p);
          if(inRange && !(guard.huntReady>world.tick))huntStrike(world,guard,a,camp);
          else if(!inRange){
            const from=guard.p;
            const route=bow&&distance>=3&&distance<=7?huntFiringPath(world,from,a.p):null;
            guard.p=route?.[0]??stepToward(world,from,a.p);
            if(guard.p!==from)W.resumeTaskAfterFight(world,guard,from);
          }
          handled.add(guard.id);
          if(!a.hp)return;
          target=guard;
        }
        for(const resident of nearby)if(resident!==target&&!armed(resident)&&resident.camp===camp?.id&&
          S.distance(resident.p,a.p)<=4&&available(resident))W.flee(world,resident,a.p);
      }
    }
    if(target){
      a.state=raid?'raid':'hunt';
      if(S.distance(a.p,target.p)>1)pursueAnimal(world,a,target);
      if(S.distance(a.p,target.p)>1 && (world.tick+a.id)%3===0)pursueAnimal(world,a,target);
      if(S.distance(a.p,target.p)<=1 && a.ready<=world.tick){
        a.ready=world.tick+4;
        a.threat=target.p;
        wildlifeEffect(world,raid?'biteHuman':'bite',a.p,target.p,a.id,target.id);
        (world.sceneSounds ??= new Set()).add('wolfBite');
        if(!raid){
          hitAnimal(world,target,a.attack,a.p);
          if(!target.hp){
            a.hp=Math.min(a.maxHp,a.hp+12);
            a.food=Math.min(80,a.food+36);
            a.fedUntil=world.tick+S.DAY*2;
          }
        }else{
          target.hp=Math.max(0,target.hp-a.attack);
          target.lifeEmote={kind:'wound',at:world.tick};
          if(!target.hp)W.killUnit(world,target,'阵亡','遭野狼袭击身亡。');
          else if(!armed(target))W.flee(world,target,a.p);
        }
      }
    }else if((world.tick+a.id)%3===0)wander(world,a,town);
    if(world.tick%S.DAY===0){
      a.food=Math.max(0,a.food-1);
      if(!a.food)a.hp=Math.max(0,a.hp-3);
      if(!a.hp)a.fell=world.tick;
    }
  }

  const onRampart=(world,a)=>W.fortificationAt(world.map,a.p)?.building.type==='rampart';
  function displaceWallAnimals(world,p=null){
    for(const a of world.animals)if(a.hp>0&&(p==null||a.p===p)&&onRampart(world,a)){
      const exits=EDGE(a.p).filter(q=>dryHunt(world.map,q));
      // Prefer the same side the animal approached from, when available.
      const exit=exits.includes(a.previous)?a.previous:exits[0];
      if(exit!=null){
        a.p=a.previous=exit;a.state='roam';
      }
    }
  }

  function livingTick(world, fighters){
    const conflict=root.ShanheWorldConflict;
    for(const camp of world.camps){
      if(!camp.formed || camp.leader==null)continue;
      if((camp.capture ?? 0)>0 || conflict?.underSiege?.(world,camp.id)){
        const ruler=S.personAt(world,camp.leader);
        if(ruler?.alive && ruler.task && kingPeaceTasks.has(ruler.task.type)) W.interrupt(world,ruler);
      }
    }
    if(world.wildlifeEffects?.length)world.wildlifeEffects=world.wildlifeEffects.filter(e=>world.tick-e.at<2);
    if(W.fortificationHas(world.map))displaceWallAnimals(world);
    const animals=world.animals.filter(a=>a.hp>0),deer=animals.filter(a=>prey(a)&&!onRampart(world,a)),wolves=animals.filter(a=>!prey(a)&&!onRampart(world,a));
    const alive=S.aliveUnits ? S.aliveUnits(world) : world.units.filter(u=>u.alive);
    const eligible=alive.filter(u=>!u.embarked&&ground(world.map,u.p));
    const handled=new Set();
    const available=u=>u.alive && !fighters.has(u.id) && !handled.has(u.id) && !u.trip && !u.quarrel && !u.attackTarget;
    for(const a of animals){
      a.previous=a.p;
      if(!ground(world.map,a.p)){
        const dry=B.nearestLand(world,a.p);
        if(dry<0){a.hp=0;a.fell=world.tick;continue;}
        a.p=a.previous=dry;
      }
      if(world.map.fire?.[a.p])a.hp=Math.max(0,a.hp-5);
      if(!a.hp)a.fell=world.tick;
    }
    const hunting=eligible.filter(u=>!u.militia && !u.guard && !u.cargo && u.insideBuilding==null &&
      S.ageOf(world,u)>=18 && (u.task?.type==='hunt' || world.laws.hunger && S.reportCamp(world,u.camp)?.low));
    for(const a of deer){
      if(!a.hp||onRampart(world,a))continue;
      const hunter=nearest(hunting,a.p,5,u=>{
        if(!available(u) || u.huntReady>world.tick)return false;
        const home=S.reportCamp(world,u.camp),dist=S.distance(u.p,a.p);
        return home?.formed && home.leader!==u.id && home.project?.worker!==u.id && S.distance(home.p,u.p)<=25 &&
          (huntWeapon(u)==='bow'?dist>=3&&huntLine(world,u.p,a.p):dist<=1) &&
          (u.task?.type==='hunt' ? u.task.animal===a.id : u.task?.type!=='flee' && home.low && world.laws.hunger);
      });
      if(hunter){
        huntStrike(world,hunter,a,S.reportCamp(world,hunter.camp));
        handled.add(hunter.id);
      }
      if(!a.hp)continue;
      const wolf=!world.laws.peacefulMonsters && nearest(wolves,a.p,4,w=>w.hp>0&&w.fedUntil<=world.tick);
      const threat=wolf?.p ?? (world.tick-a.hitAt<6?a.threat:null);
      a.state=threat!=null?'flee':'graze';
      if(threat!=null){
        if(wolf || (world.tick+a.id)%2===0)fleeAnimal(world,a,threat);
      }else if((world.tick+a.id)%species[a.kind].pace===0){
        const kin=nearest(deer,a.p,16,u=>u!==a&&u.hp>0&&u.kind===a.kind&&u.herd===a.herd);
        const keep=a.kind==='sheep'?3:4;
        if(kin && S.distance(a.p,kin.p)>keep)a.p=stepToward(world,a.p,kin.p);
        else wander(world,a,S.reportCamp(world,world.zoneCamps[B.zoneAt(a.p)]));
        if(a.p!==a.previous)a.state='roam';
      }
    }
    for(const a of wolves)if(a.hp&&!onRampart(world,a))
      wolfTick(world,a,deer,wolves,eligible,available,handled,S.reportCamp(world,world.zoneCamps[B.zoneAt(a.p)]));
    for(const a of animals)a.facing=Math.sign(S.xOf(a.p)-S.xOf(a.previous))||a.facing;
    for(const u of eligible)if(u.task?.type==='hunt' && available(u) && !u.inCombat){
      const task=u.task, quarry=animals.find(a=>a.id===task.animal && a.hp>0&&!onRampart(world,a));
      const home=S.reportCamp(world,u.camp);
      if(!quarry || !home || S.distance(home.p,quarry.p)>27 || S.distance(u.p,quarry.p)>20 || world.tick>=task.ends){
        W.setTask(world,u,null);
        continue;
      }
      handled.add(u.id);
      const dist=S.distance(u.p,quarry.p), bow=huntWeapon(u)==='bow';
      if(bow&&huntBand(world,u.p,quarry.p))continue;
      if(bow&&dist<=7){
        // Retain a still valid route to a firing site while the quarry
        // remains in its band; replan only when the actual endpoint fails.
        const end=task.path.at(-1),next=task.path[task.cursor];
        let usable=Number.isInteger(end)&&Number.isInteger(next)&&
          S.distance(u.p,next)<=1&&dryHunt(world.map,next)&&dryHunt(world.map,end)&&huntBand(world,end,quarry.p);
        if(!usable){
          const path=huntFiringPath(world,u.p,quarry.p);
          if(path?.length){task.target=quarry.p;task.path=path;task.cursor=0;usable=true;}
        }
        if(usable){u.p=task.path[task.cursor++];continue;}
      }
      if(bow && dist<3){
        const back=EDGE(u.p).filter(p=>dryHunt(world.map,p)).sort((a,b)=>S.distance(b,quarry.p)-S.distance(a,quarry.p))[0];
        if(back!=null && S.distance(back,quarry.p)>dist)u.p=back;
        continue;
      }
      if(!bow&&dist<=1)continue;
      if(task.cursor>=task.path.length || task.target!==quarry.p && (world.tick+u.id)%3===0){
        const route=W.routes(world.map,u.p,24,quarry.p,dryHunt);
        task.target=quarry.p;task.cursor=0;task.path=[];
        if(route.steps[quarry.p]>=0){
          for(let at=quarry.p;at!==u.p;at=route.previous[at])task.path.push(at);
          task.path.reverse();
        }
      }
      const next=task.path[task.cursor];
      if(dryHunt(world.map,next)){u.p=next;task.cursor++;}
      else task.cursor=task.path.length;
    }
    if(world.laws.animalSpawn && world.tick%(S.DAY*8)===0)breed(world);
    if(world.animals.some(a=>a.hp===0 && world.tick-a.fell>=4))
      world.animals=world.animals.filter(a=>a.hp>0||world.tick-a.fell<4);
    return handled;
  }

  function wander(world,animal,town){
    const steps=EDGE(animal.p).filter(p=>dryHunt(world.map,p) &&
      (town || !world.zones[B.zoneAt(p)] || !prey(animal)));
    if(!steps.length)return;
    if(animal.kind==='sheep'){
      const grassy=steps.filter(p=>openHabitats.includes(world.map.tiles[p]));
      const pool=grassy.length?grassy:steps;
      animal.p=pool[Math.floor(roll(world,animal,5)*pool.length)];
      return;
    }
    animal.p=steps[Math.floor(roll(world,animal,5)*steps.length)];
  }

  function breed(world){
    const spawned=new Set();
    for(const a of world.animals.slice())if(a.hp>0 && !world.zones[B.zoneAt(a.p)] && habitats.includes(world.map.tiles[a.p]) &&
       world.tick-a.born>=S.DAY*16 && !spawned.has(a.herd)){
      const herd=world.animals.filter(b=>b.hp>0 && b.herd===a.herd && b.kind===a.kind && S.distance(a.p,b.p)<=8);
      if(herd.length<2 || herd.length>(prey(a)?4:2) || !prey(a)&&a.food<15 || roll(world,a,8)>.65)continue;
      if(spawn(world,a.kind,a.p,1,a.herd).length){spawned.add(a.herd);a.born=world.tick;}
    }
    const living=world.animals.filter(a=>a.hp>0);
    const counts={deer:0,sheep:0,rabbit:0,wolf:0};
    for(const a of living) if(Object.hasOwn(counts,a.kind)) counts[a.kind]++;
    const totalPrey=counts.deer+counts.sheep+counts.rabbit;
    const immigrant=counts.deer<5?'deer':counts.sheep<5?'sheep':counts.rabbit<6?'rabbit':totalPrey>=12&&counts.wolf<2?'wolf':null;
    if(immigrant){
      const allowed=immigrant==='sheep'?openHabitats:habitats;
      for(let i=0;i<155;i++){
        const p=Math.floor(S.hash(world.seed+world.tick*7349+i*863)*size);
        if(!world.zones[B.zoneAt(p)] && allowed.includes(world.map.tiles[p]) &&
          !world.camps.some(camp=>S.distance(camp.p,p)<15) && !world.map.fire?.[p]){
          spawn(world,immigrant,p,immigrant==='wolf'?2:3);break;
        }
      }
    }
    const season=Math.floor(world.tick/(S.DAY*8));
    const camps=world.camps.filter(camp=>camp.formed && S.members(world,camp).length>=4);
    for(const camp of camps){
      const preyList=world.animals.filter(a=>a.hp>0 && prey(a));
      if(preyList.length>caps.deer+caps.sheep-4 || preyList.filter(a=>S.distance(a.p,camp.p)<=23).length>=3)continue;
      const reach=W.routes(world.map,camp.p,27,null,dryHunt);
      let habitat=-1,best=0;
      for(let i=1;i<reach.size;i++){
        const at=reach.queue[i],gap=S.distance(at,camp.p);
        if(gap<12 || gap>21 || !habitats.includes(world.map.tiles[at]) ||
          camps.some(site=>S.distance(site.p,at)<9) || preyList.some(a=>S.distance(a.p,at)<5))continue;
        const score=S.hash(world.seed+at*947+season*2371+camp.id)+(world.map.tiles[at]===T.forest?.4:0);
        if(score>best){habitat=at;best=score;}
      }
      if(habitat>=0){
        const kind=openHabitats.includes(world.map.tiles[habitat]) && (camp.id+season)%2===0?'sheep':'deer';
        spawn(world,kind,habitat,2);
      }
    }
  }

  const dryHunt=(map,p)=>ground(map,p)&&W.safeWalk(map,p);
  function assignHunt(world,unit,camp){
    if(unit.militia || S.ageOf(world,unit)<18 || unit.huntReady>world.tick || !world.laws.hunger || !ground(world.map,unit.p))return false;
    const quarry=nearest(world.animals,unit.p,16,a=>a.hp>0&&prey(a)&&!onRampart(world,a)&&S.distance(a.p,camp.p)<=24);
    if(!quarry)return false;
    const path=W.routes(world.map,unit.p,24,quarry.p,dryHunt);
    if(path.steps[quarry.p]<0)return false;
    unit.insideBuilding=null;
    W.setTask(world,unit,{type:'hunt',target:quarry.p,path:[],cursor:0,animal:quarry.id,ends:world.tick+42});
    return true;
  }

  function canStart(world){return world.laws.expansion && !world.units.some(u=>u.alive) && !world.camps.some(c=>c.formed);}

  function startingSite(world,east,other){
    let best=-1,bestScore=-Infinity;
    const map=world.map;
    const open=type=>type===T.grass || type===T.meadow;
    const continent=world.scenario==='continent';
    const landRoute=continent && other>=0 ? W.routes(world.map,other) : null;
    const left=east ? Math.floor(WIDTH*.59) : continent ? Math.floor(WIDTH*.20) : 9;
    for(let y=7;y<HEIGHT-7;y+=2)for(let x=left;x<(east?WIDTH-8:WIDTH*.39);x+=2){
      const p=S.index(x,y),type=world.map.tiles[p];
      if(landRoute && landRoute.steps[p]<0)continue;
      if(!habitats.includes(type) || world.map.fire?.[p] || other!=null && S.distance(other,p)<45)continue;
      let area=0,food=0,wood=0,stone=0,clearing=0;
      for(let yy=Math.max(0,y-8);yy<=Math.min(HEIGHT-1,y+8);yy++)for(let xx=Math.max(0,x-8);xx<=Math.min(WIDTH-1,x+8);xx++){
        const q=S.index(xx,yy), gap=Math.max(Math.abs(xx-x),Math.abs(yy-y));
        if(!ground(map,q))continue;
        if(gap<=5){
          area++;
          if(map.resource[q]===R.food)food++;
          if(map.resource[q]===R.stone)stone++;
        }
        if(gap<=3){if(open(map.tiles[q]))clearing++;}
        else if(map.resource[q]===R.wood && map.stock[q]>=1 && !map.fire?.[q] && !map.burnt?.[q])wood++;
      }
      if(area<82)continue;
      // Prefer ground clear before settlement, with timber remaining beyond the village plaza.
      const score=Math.min(10,food)*1.5+Math.min(9,wood)*1.55+Math.min(5,stone)*.8+area*.08+
        clearing*.4+(east?x:WIDTH-x)*.14+(open(type)?60:-30)+(wood?12:0);
      if(score>bestScore){best=p;bestScore=score;}
    }
    return best;
  }

  function quickStart(world){
    if(!canStart(world))return null;
    const west=startingSite(world,false),east=startingSite(world,true,west);
    if(west<0 || east<0)return null;
    const cards=S.cardCatalog(), leaders=cards.filter(card=>card.tier>=3);
    const founders=[west,east].map((p,side)=>{
      const camp=W.makeCamp(world,p,null,leaders[side%leaders.length]??null);camp.formed=true;camp.deposits=2;
      Object.assign(camp.store,{food:52,wood:54,stone:20});
      const at=W.routes(world.map,p,3,null,ground);
      for(let i=0;i<6;i++){
        const candidate=(i===0?leaders[side%leaders.length]:null)??cards.find(card=>card.tier<2&&card.sex===(i%2?'女':'男') &&
          cards.indexOf(card)>24+i+side*7);
        const card={...candidate,id:world.nextCard++,name:W.uniqueName(world,candidate.name)};
        world.cards.push(card);
        const unit=S.deploy(world,card.id,at.queue[Math.min(i,at.size-1)]);
        W.moveMember(world,unit,camp.id);unit.joinedDay=S.dayOf(world);unit.home=p;
        if(i===0){camp.leader=camp.founder=unit.id;W.moodEvent(world,unit,45,'登基称王','happy');}
      }
      world.milestones.camps++;
      B.updateZones(world);
      for(const type of ['windmill','field','field','house','house']){
        const plot=W.buildingPlot(world,camp,type);
        if(plot<0)continue;
        const mill=camp.buildings.find(b=>b.type==='windmill');
        const building={p:plot,type,tier:1,...(type==='field'?{crop:7,...(mill?{mill:mill.p}:{})}:{})};
        if(type==='windmill') world.map.fieldRevision=(world.map.fieldRevision ?? 0)+1;
        if(type!=='field')W.clearForestTile(world,plot);
        camp.buildings.push(building);connect(world,camp,building);
      }
      K.recruit(world,camp);
      return camp;
    });
    W.updateWorldDevelopment(world);
    if(world.laws.diplomacy){
      const [a,b]=founders;
      world.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],tension:60,highDays:0,peaceful:0,target:b.p};
      K.plot(world,'war',a.tribe,b.tribe,b.p,14,true);
      world.plots[K.keyFor(a.tribe,b.tribe)].opening=true;
    }
    return founders;
  }

  function validAnimals(state,position){
    return Number.isSafeInteger(state.nextAnimal)&&state.nextAnimal>0&&Array.isArray(state.animals)&&state.animals.length<=120&&
      new Set(state.animals.map(a=>a?.id)).size===state.animals.length&&state.animals.every(a=>
        a&&Object.hasOwn(caps,a.kind)&&Number.isSafeInteger(a.id)&&a.id>0&&a.id<state.nextAnimal&&
        position(a.p)&&position(a.previous)&&Number.isFinite(a.hp)&&a.hp>=0&&a.hp<=(a.maxHp ?? species[a.kind].maxHp)&&
        (a.maxHp==null || Number.isInteger(a.maxHp) && (a.kind==='wolf'?a.maxHp>=58&&a.maxHp<=68:a.maxHp===species[a.kind].maxHp))&&
        (a.attack==null || Number.isInteger(a.attack) && (a.kind==='wolf'?a.attack>=8&&a.attack<=11:a.attack===species[a.kind].attack))&&
        (a.hitAt==null || Number.isInteger(a.hitAt)&&a.hitAt>=0&&a.hitAt<=state.tick)&&
        (a.state==null || states.includes(a.state))&&(a.facing==null || [-1,1].includes(a.facing))&&
        (a.fedUntil==null || Number.isSafeInteger(a.fedUntil)&&a.fedUntil>=0)&&
        (a.threat==null || position(a.threat))&&
        ['food','born','herd','ready'].every(key=>Number.isFinite(a[key])));
  }

  root.ShanheLiving={connect,connectTown,repairRoads,trimRoadEnd,populate,spawn,livingTick,assignHunt,quickStart,canStart,validAnimals,normalizeAnimal,animalProfile,huntWeapon,displaceWallAnimals};
})(globalThis);
