(function(root){
  'use strict';

  const S=root.Shanhe,W=S.settlementSim,B=root.ShanheSandbox,K=root.ShanheKingdoms;
  const {T,RESOURCE:R,WIDTH,HEIGHT}=S;
  const habitats=[T.grass,T.meadow,T.forest];
  const ground=(map,p)=>S.isWalkable(map,p)&&!S.isWater(map.tiles[p]);
  const EDGE=W.neighbors;
  const size=WIDTH*HEIGHT;
  const prey=a=>a.kind==='deer';
  const caps={ deer:32,wolf:16 };
  const life={ deer:32,wolf:58 };
  const roll=(world,a,salt)=>S.hash(world.seed+a.id*1979+world.tick*379+salt*1031);

  function drawRoad(world,p,surface){
    if(world.map.road[p]>=surface)return;
    world.map.road[p]=surface;
    const dirty=world.map.dirty??=new Set();
    dirty.add(p);
    for(const next of EDGE(p))if(next>=0)dirty.add(next);
  }

  function connect(world,camp,building,tree){
    if(!ground(world.map,camp.p) || !ground(world.map,building.p))return false;
    const search=tree??W.routes(world.map,camp.p,Infinity,building.p,ground);
    if(search.steps[building.p]<0)return false;
    const surface=world.tribes[camp.tribe]?.level>=3?2:1;
    for(let p=building.p;p!==camp.p;p=search.previous[p])drawRoad(world,p,surface);
    drawRoad(world,camp.p,surface);
    return true;
  }

  function connectTown(world,camp){
    if(!camp.buildings.length || !ground(world.map,camp.p))return;
    const search=W.routes(world.map,camp.p,Infinity,null,ground);
    for(const building of camp.buildings)connect(world,camp,building,search);
  }

  function repairRoads(world,changed){
    const dirty=world.map.dirty??=new Set();
    let severed=false;
    for(const p of changed)if(world.map.road[p] && !ground(world.map,p)){
      world.map.road[p]=0;severed=true;dirty.add(p);
      for(const q of EDGE(p))if(q>=0)dirty.add(q);
    }
    // Find alternative shortest paths after a cut. Existing walkable streets remain in place.
    if(severed)for(const camp of world.camps)connectTown(world,camp);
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
    const packs={ deer:6,wolf:3 }, spacing=[];
    for(const [kind,quantity] of Object.entries(packs)){
      for(let n=0;n<quantity;n++){
        let best=-1,weight=-Infinity;
        for(let i=0;i<250;i++){
          const p=Math.floor(S.hash(world.seed+990317+n*17491+i*27449+(kind==='wolf'?31799:0))*size);
          if(!habitats.includes(world.map.tiles[p]) || spacing.some(q=>S.distance(q,p)<12))continue;
          // Sample across the whole map while preferring open inland habitat.
          const density=EDGE(p).filter(q=>habitats.includes(world.map.tiles[q])).length;
          const score=density+S.hash(world.seed+p*947+n*331);
          if(score>weight){best=p;weight=score;}
        }
        if(best>=0){spacing.push(best);spawn(world,kind,best,kind==='deer'?3+n%2:2);}
      }
    }
  }

  function nearest(items,at,radius,predicate){
    let found=null;
    for(const item of items)if(predicate(item)){
      const gap=S.distance(at,item.p);
      if(gap<=radius){radius=gap;found=item;}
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
    if(!world.animals.length){
      if(world.tick%(S.DAY*8)===0)breed(world);
      return;
    }
    const animals=world.animals.filter(a=>a.hp>0),deer=animals.filter(prey),wolves=animals.filter(a=>!prey(a));
    const eligible=world.units.filter(u=>u.alive&&!u.embarked&&ground(world.map,u.p));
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
        const threat=nearest(wolves,a.p,5,w=>w.hp>0);
        const hunter=nearest(eligible,a.p,2,u=>{
          if(fighters.has(u.id) || handled.has(u.id) || u.trip || u.guard || u.quarrel || u.attackTarget || u.cargo ||
              u.huntReady>world.tick || S.ageOf(world,u)<16)return false;
          const home=S.reportCamp(world,u.camp);
          return home?.formed && home.project?.worker!==u.id && S.distance(home.p,u.p)<16 &&
            (u.task?.type==='hunt' || home.low || world.laws.hunger && home.store.food<S.members(world,home).length*.9 ||
              u.card.skills.includes('善猎'));
        });
        if(hunter){
          a.hp=Math.max(0,a.hp-(10+hunter.attrs[0]*2));a.hit=world.tick;hunter.huntReady=world.tick+4;
          hunter.lifeEmote={kind:'spark',at:world.tick};
          if(!a.hp){
            a.fell=world.tick;
            const home=S.reportCamp(world,hunter.camp);
            home.store.food+=7;
            if(hunter.task?.type==='hunt')hunter.task=null;
          }
        }
        if(!a.hp)continue;
        if(threat || hunter){
          const avoid=threat??hunter;
          const steps=EDGE(a.p).filter(p=>ground(world.map,p)&&!world.map.fire?.[p]).sort((x,y)=>S.distance(y,avoid.p)-S.distance(x,avoid.p));
          a.p=steps[0]??a.p;
        }else if((world.tick+a.id)%3===0){
          const kin=nearest(deer,a.p,16,u=>u!==a&&u.hp>0&&u.herd===a.herd);
          if(kin && S.distance(a.p,kin.p)>4)a.p=stepToward(world,a.p,kin.p);
          else wander(world,a,town);
        }
      }else{
        const defender=town && nearest(eligible,a.p,7,u=>(u.militia || u.id===town.army?.captain) &&
          S.reportCamp(world,u.camp)?.tribe===town.tribe && !fighters.has(u.id) && !handled.has(u.id) &&
          !u.guard && !u.trip && !u.quarrel && !u.attackTarget && u.hp>u.maxHp*.35);
        if(defender){
          handled.add(defender.id);
          defender.lifeEmote={kind:'spark',at:world.tick};
          if(S.distance(defender.p,a.p)<=1.5){a.hp=Math.max(0,a.hp-9-defender.attrs[0]*2);a.hit=world.tick;}
          else {
            const from=defender.p;
            defender.p=stepToward(world,from,a.p);
            if(defender.p!==from)W.resumeTaskAfterFight(world,defender,from);
          }
          if(!a.hp){a.fell=world.tick;continue;}
        }
        const meal=nearest(deer,a.p,7,d=>d.hp>0), loner=!defender && nearest(eligible,a.p,4,u=>
          !fighters.has(u.id) && !u.quarrel && !u.attackTarget && !u.militia && !u.trip &&
          eligible.filter(other=>other!==u && S.distance(other.p,u.p)<2.3).length===0);
        const target=defender??meal??loner;
        if(target && S.distance(a.p,target.p)<=1.45 && a.ready<=world.tick){
          a.ready=world.tick+4;
          if(target===meal){
            meal.hp=Math.max(0,meal.hp-15);meal.hit=world.tick;
            if(!meal.hp)preyKilled(world,meal,a);
          }else{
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
    for(const u of eligible)if(u.task?.type==='hunt'&&!handled.has(u.id)&&!fighters.has(u.id)&&!u.inCombat){
      const quarry=world.animals.find(a=>a.id===u.task.animal && a.hp>0);
      if(!quarry || S.distance(u.p,quarry.p)>12 || world.tick>=u.task.ends){u.task=null;continue;}
      handled.add(u.id);
      if(S.distance(u.p,quarry.p)>1.4)u.p=stepToward(world,u.p,quarry.p);
    }
    if(world.tick%(S.DAY*8)===0)breed(world);
    if(world.animals.some(a=>a.hp===0 && world.tick-a.fell>=4))
      world.animals=world.animals.filter(a=>a.hp>0||world.tick-a.fell<4);
    return handled;
  }

  function wander(world,animal,town){
    const steps=EDGE(animal.p).filter(p=>ground(world.map,p)&&!world.map.fire?.[p] &&
      (town || !world.zones[B.zoneAt(p)] || !prey(animal)));
    if(steps.length)animal.p=steps[Math.floor(roll(world,animal,5)*steps.length)];
  }

  function breed(world){
    const spawned=new Set();
    for(const a of world.animals.slice())if(a.hp>0 && !world.zones[B.zoneAt(a.p)] && habitats.includes(world.map.tiles[a.p]) &&
       world.tick-a.born>=S.DAY*16 && !spawned.has(a.herd)){
      const herd=world.animals.filter(b=>b.hp>0 && b.herd===a.herd && b.kind===a.kind && S.distance(a.p,b.p)<=8);
      if(herd.length<2 || herd.length>(prey(a)?4:2) || !prey(a)&&a.food<15 || roll(world,a,8)>.65)continue;
      if(spawn(world,a.kind,a.p,1,a.herd).length){spawned.add(a.herd);a.born=world.tick;}
    }
    const deer=world.animals.filter(a=>a.hp>0&&prey(a)).length;
    const wolves=world.animals.filter(a=>a.hp>0&&!prey(a)).length;
    const immigrant=deer<6?'deer':deer>=12&&wolves<2?'wolf':null;
    if(immigrant)for(let i=0;i<155;i++){
      const p=Math.floor(S.hash(world.seed+world.tick*7349+i*863)*size);
      if(!world.zones[B.zoneAt(p)] && habitats.includes(world.map.tiles[p]) &&
        !world.camps.some(camp=>S.distance(camp.p,p)<15) && !world.map.fire?.[p]){
        spawn(world,immigrant,p,immigrant==='deer'?3:2);break;
      }
    }
  }

  function assignHunt(world,unit,camp){
    if(S.ageOf(world,unit)<16 || unit.huntReady>world.tick || !world.laws.hunger)return false;
    const quarry=nearest(world.animals,unit.p,7,a=>a.hp>0&&prey(a)&&S.distance(a.p,camp.p)<17);
    if(!quarry)return false;
    const path=W.routes(world.map,unit.p,11,quarry.p,ground);
    if(path.steps[quarry.p]<0)return false;
    unit.task={type:'hunt',target:quarry.p,path:[],cursor:0,animal:quarry.id,ends:world.tick+20};
    return true;
  }

  function canStart(world){return !world.units.some(u=>u.alive) && !world.camps.some(c=>c.formed);}

  function startingSite(world,east,other){
    let best=-1,bestScore=-Infinity;
    for(let y=7;y<HEIGHT-7;y+=2)for(let x=east?Math.floor(WIDTH*.61):9;x<(east?WIDTH-8:WIDTH*.39);x+=2){
      const p=S.index(x,y),type=world.map.tiles[p];
      if(!habitats.includes(type) || world.map.fire?.[p] || other!=null && S.distance(other,p)<45)continue;
      let area=0,food=0,wood=0,stone=0;
      for(let yy=y-5;yy<=y+5;yy++)for(let xx=x-5;xx<=x+5;xx++){
        const q=S.index(xx,yy);
        if(!ground(world.map,q))continue;
        area++;
        if(world.map.resource[q]===R.food)food++;
        if(world.map.resource[q]===R.wood)wood++;
        if(world.map.resource[q]===R.stone)stone++;
      }
      if(area<82)continue;
      const score=Math.min(10,food)*1.5+Math.min(9,wood)*1.35+Math.min(5,stone)*.8+area*.08+
        (east?x:WIDTH-x)*.14+(type===T.forest?-2:0);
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
      Object.assign(camp.store,{food:35,wood:38,stone:12});
      const at=W.routes(world.map,p,3,null,ground);
      for(let i=0;i<6;i++){
        const candidate=(i===0?leaders[side%leaders.length]:null)??cards.find(card=>card.tier<2&&card.sex===(i%2?'女':'男') &&
          cards.indexOf(card)>24+i+side*7);
        const card={...candidate,id:world.nextCard++};
        world.cards.push(card);
        const unit=S.deploy(world,card.id,at.queue[Math.min(i,at.size-1)]);
        unit.camp=camp.id;unit.joinedDay=S.dayOf(world);unit.home=p;
        if(i===0){camp.leader=camp.founder=unit.id;}
      }
      world.milestones.camps++;
      B.updateZones(world);
      for(const type of ['house','field']){
        const plot=W.buildingPlot(world,camp,type);
        if(plot<0)continue;
        const building={p:plot,type,...(type==='field'?{crop:7}:{})};
        camp.buildings.push(building);connect(world,camp,building);
      }
      K.recruit(world,camp);
      return camp;
    });
    W.updateWorldDevelopment(world);
    if(world.laws.diplomacy){
      const [a,b]=founders;
      world.relations[K.keyFor(a.tribe,b.tribe)]={tribes:[a.tribe,b.tribe],tension:83,highDays:0,peaceful:0,target:b.p};
      K.plot(world,'war',a.tribe,b.tribe,b.p,2,true);
    }
    return founders;
  }

  function validAnimals(state,position){
    return Number.isSafeInteger(state.nextAnimal)&&state.nextAnimal>0&&Array.isArray(state.animals)&&state.animals.length<=96&&
      new Set(state.animals.map(a=>a?.id)).size===state.animals.length&&state.animals.every(a=>
        a&&Object.hasOwn(caps,a.kind)&&Number.isSafeInteger(a.id)&&a.id>0&&a.id<state.nextAnimal&&
        position(a.p)&&position(a.previous)&&Number.isFinite(a.hp)&&a.hp>=0&&a.hp<=life[a.kind]&&
        ['food','born','herd','ready'].every(key=>Number.isFinite(a[key])));
  }

  root.ShanheLiving={connect,connectTown,repairRoads,populate,spawn,livingTick,assignHunt,quickStart,canStart,validAnimals};
})(globalThis);
