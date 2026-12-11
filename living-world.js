(function(root){
  'use strict';

  const {Math,Number,Object,Array,Map,Set}=root;

  const S=root.Shanhe,W=S.settlementSim,B=root.ShanheSandbox,K=root.ShanheKingdoms;
  const {T,RESOURCE:R,WIDTH,HEIGHT}=S;
  const habitats=[T.grass,T.meadow,T.forest];
  const openHabitats=[T.grass,T.meadow];
  const ground=(map,p)=>S.isWalkable(map,p)&&!S.isWater(map.tiles[p]);
  const roadGround=(map,p)=>ground(map,p) && map.tiles[p]!==T.sand;
  const roadBuildings=new Set(['hall','capital','windmill','granary','mine','quarry','workshop','forge','barracks','well']);
  const EDGE=W.neighbors;
  const size=WIDTH*HEIGHT;
  const preyKinds=new Set(['deer','sheep','rabbit']);
  const prey=a=>preyKinds.has(a.kind);
  const caps={ deer:24,sheep:22,rabbit:24,wolf:14 };
  const life={ deer:32,sheep:26,rabbit:14,wolf:58 };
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
    if(!Object.hasOwn(caps,kind) || !ground(world.map,p) || world.map.fire?.[p])return [];
    const available=caps[kind]-world.animals.filter(a=>a.kind===kind&&a.hp>0).length, animals=[];
    const ring=[p,...EDGE(p).filter(q=>ground(world.map,q) && !world.map.fire?.[q])];
    herd??=world.nextAnimal;
    for(let i=0;i<Math.min(count,available);i++){
      const tile=ring[i%ring.length],id=world.nextAnimal++;
      const animal={id,kind,p:tile,previous:tile,herd,hp:life[kind],food:kind==='wolf'?24:0,ready:0,born:world.tick};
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
    const options=EDGE(from).filter(p=>ground(world.map,p)&&!world.map.fire?.[p]);
    options.sort((a,b)=>S.distance(a,goal)-S.distance(b,goal));
    return options[0]??from;
  }

  function preyKilled(world,deer,hunter){
    deer.hp=0;deer.fell=world.tick;
    hunter.food=Math.min(80,hunter.food+36);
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
    if(!world.animals.length){
      if(world.laws.animalSpawn && world.tick%(S.DAY*8)===0)breed(world);
      return;
    }
    const animals=world.animals.filter(a=>a.hp>0),deer=animals.filter(prey),wolves=animals.filter(a=>!prey(a));
    const alive=S.aliveUnits ? S.aliveUnits(world) : world.units.filter(u=>u.alive);
    const eligible=alive.filter(u=>!u.embarked&&ground(world.map,u.p));
    const hunting=eligible.filter(unit=>!unit.militia &&
      (unit.task?.type==='hunt' || world.laws.hunger && S.reportCamp(world,unit.camp)?.low) && S.ageOf(world,unit)>=18);
    const handled=new Set();
    for(const a of animals){
      if(!a.hp)continue;
      a.previous=a.p;
      if(!ground(world.map,a.p)){
        const dry=B.nearestLand(world,a.p);
        if(dry<0){a.hp=0;a.fell=world.tick;continue;}
        a.p=a.previous=dry;
      }
      if(world.map.fire?.[a.p])a.hp=Math.max(0,a.hp-5);
      if(!a.hp){a.fell=world.tick;continue;}
      const town=S.reportCamp(world,world.zoneCamps[B.zoneAt(a.p)]);
      if(prey(a)){
        const threat=!world.laws.peacefulMonsters && nearest(wolves,a.p,a.kind==='rabbit'?6:5,w=>w.hp>0);
        const hunter=nearest(hunting,a.p,2,u=>{
          if(fighters.has(u.id) || handled.has(u.id) || u.trip || u.guard || u.quarrel || u.attackTarget || u.cargo || u.militia || u.insideBuilding!=null ||
              u.huntReady>world.tick || S.ageOf(world,u)<18)return false;
          const home=S.reportCamp(world,u.camp);
          return home?.formed && home.leader!==u.id && home.project?.worker!==u.id && S.distance(home.p,u.p)<=25 &&
            (u.task?.type==='hunt' && u.task.animal===a.id || home.low && world.laws.hunger);
        });
        if(hunter){
          a.hp=Math.max(0,a.hp-(10+hunter.attrs[0]*2));a.hit=world.tick;hunter.huntReady=world.tick+4;
          hunter.lifeEmote={kind:'spark',at:world.tick};
          if(!a.hp){
            a.fell=world.tick;
            const home=S.reportCamp(world,hunter.camp);
            hunter.cargo=a.kind==='rabbit'?4:a.kind==='sheep'?6:7;hunter.cargoKind=R.food;hunter.foodKind='meat';
            W.setTask(world,hunter,null);
            W.order(world,hunter,'haul',home.storeAt ?? home.p);
          }
        }
        if(!a.hp)continue;
        if(threat || hunter){
          const avoid=threat??hunter;
          const steps=EDGE(a.p).filter(p=>ground(world.map,p)&&!world.map.fire?.[p]).sort((x,y)=>S.distance(y,avoid.p)-S.distance(x,avoid.p));
          a.p=steps[0]??a.p;
        }else if((world.tick+a.id)%(a.kind==='rabbit'?2:3)===0){
          const kin=nearest(deer,a.p,16,u=>u!==a&&u.hp>0&&u.kind===a.kind&&u.herd===a.herd);
          const keep=a.kind==='sheep'?3:4;
          if(kin && S.distance(a.p,kin.p)>keep)a.p=stepToward(world,a.p,kin.p);
          else wander(world,a,town);
        }
      }else{
        if(world.laws.peacefulMonsters){
          if((world.tick+a.id)%4===0)wander(world,a,town);
          continue;
        }
        const home=town ?? world.camps.find(camp=>camp.formed && S.distance(camp.p,a.p)<=14);
        const defenders=home ? S.members(world,home).filter(u=>!u.embarked && ground(world.map,u.p) &&
          S.ageOf(world,u)>=18 && u.hp>=u.maxHp*.35 &&
          !fighters.has(u.id) && !handled.has(u.id) && !u.guard && !u.trip && !u.quarrel && !u.attackTarget &&
          (u.militia && S.distance(home.p,u.p)<=18 || u.id===home.leader && S.distance(u.p,a.p)<=12 ||
           S.distance(u.p,a.p)<=10)) : [];
        let defender=null;
        for(const guard of defenders){
          if(guard.insideBuilding!=null)W.interrupt(world,guard);
          if(S.distance(guard.p,a.p)<=1.5){
            a.hp=Math.max(0,a.hp-9-guard.attrs[0]*2);a.hit=world.tick;
            guard.lifeEmote={kind:'spark',at:world.tick};
          }else{
            const from=guard.p;
            guard.p=stepToward(world,from,a.p);
            if(guard.p!==from)W.resumeTaskAfterFight(world,guard,from);
          }
          handled.add(guard.id);
          if(!defender || S.distance(guard.p,a.p)<S.distance(defender.p,a.p))defender=guard;
          if(!a.hp)break;
        }
        if(!a.hp){a.fell=world.tick;continue;}
        const civilians=eligible.filter(u=>!fighters.has(u.id) && !handled.has(u.id) && !u.militia &&
          !u.quarrel && !u.attackTarget && !u.trip && S.distance(u.p,a.p)<=5);
        for(const resident of civilians){
          if(S.ageOf(world,resident)<18 || resident.hp<resident.maxHp*.35 || !home) W.flee(world,resident,a.p);
        }
        const meal=nearest(deer,a.p,7,d=>d.hp>0), loner=!defender && nearest(civilians,a.p,4,u=>
          home || eligible.every(other=>other===u || S.distance(other.p,u.p)>=2.3));
        const target=defender??meal??loner;
        if(target && S.distance(a.p,target.p)<=1.45 && a.ready<=world.tick){
          a.ready=world.tick+4;
          if(target===meal){
            meal.hp=Math.max(0,meal.hp-15);meal.hit=world.tick;
            if(!meal.hp)preyKilled(world,meal,a);
          }else{
            if(target!==defender && S.ageOf(world,target)>=18 && target.hp>=target.maxHp*.35){
              a.hp=Math.max(0,a.hp-5-target.attrs[0]);a.hit=world.tick;
              if(!a.hp){a.fell=world.tick;continue;}
            }
            target.hp=Math.max(0,target.hp-(target===defender?5:9));
            target.lifeEmote={kind:'wound',at:world.tick};
            if(!target.hp)W.killUnit(world,target,'阵亡','遭野狼袭击身亡。');
          }
        }else if(target && !defender && S.distance(a.p,target.p)>1.45)a.p=stepToward(world,a.p,target.p);
        else if(!target && (world.tick+a.id)%4===0)wander(world,a,town);
        if(world.tick%S.DAY===0){
          a.food=Math.max(0,a.food-1);
          if(!a.food)a.hp=Math.max(0,a.hp-3);
          if(!a.hp)a.fell=world.tick;
        }
      }
    }
    for(const u of eligible)if(u.task?.type==='hunt' && !u.militia && S.ageOf(world,u)>=18 && S.reportCamp(world,u.camp)?.leader!==u.id &&
      !handled.has(u.id) && !fighters.has(u.id) && !u.inCombat){
      const quarry=world.animals.find(a=>a.id===u.task.animal && a.hp>0);
      const home=S.reportCamp(world,u.camp);
      if(!quarry || !home || S.distance(home.p,quarry.p)>27 || S.distance(u.p,quarry.p)>20 || world.tick>=u.task.ends){W.setTask(world,u,null);continue;}
      handled.add(u.id);
      if(S.distance(u.p,quarry.p)>1.4){
        const task=u.task;
        if (task.cursor>=task.path.length || task.target!==quarry.p && (world.tick+u.id)%4===0) {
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
    }
    if(world.laws.animalSpawn && world.tick%(S.DAY*8)===0)breed(world);
    if(world.animals.some(a=>a.hp===0 && world.tick-a.fell>=4))
      world.animals=world.animals.filter(a=>a.hp>0||world.tick-a.fell<4);
    return handled;
  }

  function wander(world,animal,town){
    const steps=EDGE(animal.p).filter(p=>ground(world.map,p)&&!world.map.fire?.[p] &&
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

  const dryHunt=(map,p)=>ground(map,p)&&!map.fire?.[p];
  function assignHunt(world,unit,camp){
    if(unit.militia || S.ageOf(world,unit)<18 || unit.huntReady>world.tick || !world.laws.hunger || !ground(world.map,unit.p))return false;
    const quarry=nearest(world.animals,unit.p,16,a=>a.hp>0&&prey(a)&&S.distance(a.p,camp.p)<=24);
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
      const camp=W.makeCamp(world,p);camp.formed=true;camp.deposits=2;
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
        position(a.p)&&position(a.previous)&&Number.isFinite(a.hp)&&a.hp>=0&&a.hp<=life[a.kind]&&
        ['food','born','herd','ready'].every(key=>Number.isFinite(a[key])));
  }

  root.ShanheLiving={connect,connectTown,repairRoads,trimRoadEnd,populate,spawn,livingTick,assignHunt,quickStart,canStart,validAnimals};
})(globalThis);
