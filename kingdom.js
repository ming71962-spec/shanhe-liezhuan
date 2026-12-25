(function (root) {
  'use strict';

  const {Math,Number,Object,Array,Map,Set}=root;

  const S = root.Shanhe, W = S.settlementSim, B = root.ShanheSandbox;
  const TACTICS = {
    rush: { name:'猛攻锋矢', muster:.50, pace:.93 },
    fortify: { name:'阵地稳推', muster:.80, pace:.82 },
    flank: { name:'奇袭绕后', muster:.70, pace:.85 },
    standard: { name:'整军列阵', muster:.70, pace:.85 }
  };
  const TITLES = { veteran:'百战老兵', regicide:'弑君者' };
  const PLOTS = { war:['宣战','⚔',5], alliance:['结盟','🤝',6], peace:['议和','⚐',6], rebellion:['叛乱','⚑',8] };
  const water = (map,p) => p >= 0 && (map.tiles[p] === S.T.sea || map.tiles[p] === S.T.shallow);
  const boatSpecs={transport:{hp:180,wood:5,label:'运输船'},fishing:{hp:100,wood:4,label:'渔船'},
    trade:{hp:140,wood:6,label:'商船'}};
  const transports=(world,camp)=>world.boats.find(boat=>boat.camp===camp && (!boat.kind || boat.kind==='transport'));
  const cityDocks=new WeakMap();
  function dockFor(camp,boat) {
    if (!camp) return undefined;
    const {buildings}=camp;
    let cached=cityDocks.get(camp);
    if (!cached || cached.buildings!==buildings || cached.count!==buildings.length) {
      const docks=buildings.filter(b=>b.type==='dock');
      cached={buildings,count:buildings.length,first:docks[0],byTile:new Map(docks.map(dock=>[dock.p,dock]))};
      cityDocks.set(camp,cached);
    }
    return boat.dock==null ? cached.first : cached.byTile.get(boat.dock);
  }

  function normalizeBoat(boat,camp) {
    boat.kind ??= 'transport';
    boat.maxHp ??= boatSpecs[boat.kind].hp;
    boat.hp ??= boat.maxHp;
    boat.ownerTribe ??= camp?.tribe ?? 0;
    boat.passengers ??= boat.people ?? [];
    boat.dock ??= dockFor(camp,boat)?.p ?? null;
    delete boat.people;
    Object.defineProperty(boat,'people',{configurable:true,
      get(){return this.passengers;},set(ids){this.passengers=ids;}});
    return boat;
  }
  const land = (world,p) => S.isWalkable(world.map,p) && !water(world.map,p) && world.map.tiles[p] !== S.T.ford && !W.fortificationAt(world.map,p);
  const siegeTowers = camp => camp.buildings.filter(building =>
    ['watchtower','cannon','frost'].includes(building.type) && (building.hp ?? S.structures[building.type].hp)>0);
  const city = (world,id) => S.reportCamp(world,id);
  const ruler = (world,id) => S.leaderOf(world,city(world,world.tribes[id]?.seat));
  const name = (world,id) => world.tribes[id]?.name ?? city(world,world.tribes[id]?.seat)?.name ?? '王国 '+id;
  const keyFor = (a,b) => a<b ? a+':'+b : b+':'+a;
  const war = pair => pair?.warSince != null;
  const enemies = (world,a,b) => a !== b && war(world.relations[keyFor(a,b)]);
  const adult = (world,unit) => S.ageOf(world,unit) >= 18;
  const score = unit => unit.attrs[0] + unit.attrs[5]*.8 + (unit.lineage?.trait==='command'?6:0);
  const enlistScore=unit=>score(unit)+(unit.card.tier>=2?4:0)+(unit.card.abilities?.includes('summon')?9:0);
  const nearby = (world,unit,p,radius) => unit && !unit.embarked && S.distance(unit.p,p)<=radius;
  const tacticsOf = unit => {
    if(!unit)return 'standard';
    const { card,attrs } = unit;
    if(Object.hasOwn(TACTICS,card.tactic) && card.tactic!=='standard')return card.tactic;
    if(card.abilities?.includes('sweep') || card.temper.some(t=>t==='好战'||t==='勇敢'))return 'rush';
    if(card.abilities?.some(id=>id==='cannon'||id==='frost') || attrs[3]>=10 || card.temper.includes('沉着'))return 'fortify';
    if(attrs[2]>=9 || card.temper.includes('冒险'))return 'flank';
    return 'standard';
  };

  function cardFields(card) {
    const { no,score:rating,era,region,job,wish,tactic,talents,packTags } = card;
    const number = no ?? (card.key?.startsWith('prototype-') ? 'SH-'+card.key.slice(10).padStart(4,'0') : card.key ?? 'SH-U'+String(card.id).padStart(4,'0'));
    return { no:number, score:rating, era,region,job,
      wish:typeof wish==='string' && wish.trim() ? wish : card.temper.includes('冒险')?'去往海图之外。':'在山河间寻一处安身之地。',
      tactic:Object.hasOwn(TACTICS,tactic)&&tactic!=='standard'?tactic:undefined,
      talents:Array.isArray(talents)?structuredClone(talents):undefined,
      packTags:Array.isArray(packTags)?structuredClone(packTags):undefined };
  }

  function demobilize(world,camp,people=S.members(world,camp)) {
    const army=camp.army;
    const boat=world.boats.find(item=>item.camp===camp.id && item.mode==='army');
    if(boat && !boat.armyReturning){
      if(boat.stage==='sailing'){
        const dock=dockFor(camp,boat);
        if(turnBoatHome(world,boat,dock))boat.armyReturning=true;
      }else abortBoat(world,boat);
    }
    const retained=[], returning=army && army.stage!=='patrol' && army.stage!=='muster';
    for(const unit of people)if(unit.militia){
      if(unit.inCombat || unit.embarked || returning && S.distance(unit.p,camp.p)>7 &&
        (boat?.mode==='army' || search(world,camp.p).steps[unit.p]>=0)){
        retained.push(unit.id);
      }else{
        unit.militia=false;
        if(unit.task?.type==='patrol')W.interrupt(world,unit);
      }
    }
    if(army){
      army.soldiers=retained;
      if(!retained.includes(army.captain))army.captain=retained[0] ?? null;
      army.max=retained.length;
      army.stage=retained.length?'return':'patrol';
      army.target=null;
    }
  }

  function recruit(world,camp,people=S.members(world,camp)) {
    if(!camp.formed)return;
    if(!world.laws.armies){demobilize(world,camp,people);return;}
    if(besieged(world,camp))return;
    const army = camp.army ??= { soldiers:[],captain:null,max:0,stage:'patrol',target:null };
    const adults = people.filter(unit=>adult(world,unit));
    const common = adults.filter(unit=>unit.id!==camp.leader);
    const pool = common.length ? common : adults;
    const open = pool.filter(unit=>unit.task?.type!=='forgeHaul' && !unit.trip && !unit.expeditionBoat && !unit.embarked && !unit.guard && !unit.quarrel && unit.hp>unit.maxHp*.35 && unit.hungry<2);
    // A new recruit must have finished a real recovery or escape task.
    // Otherwise changing militia status below interrupts the task mid-recovery.
    // Keep the existing roster's retention rules (including wartime casualties).
    const newEligible=unit=>open.includes(unit)&&!['withdraw','flee'].includes(unit.task?.type)&&
      !militaryPanic(world,unit)&&!world.warState?.actors?.['p:'+unit.id]?.retreat;
    const barracks=camp.buildings.some(building=>building.type==='barracks');
    const reserve=adults.length<4?0:Math.min(18,Math.max(2,Math.floor(adults.length*.32))+Number(barracks && adults.length>=9)*2);
    const limit = common.length ? Math.min(reserve,Math.max(0,common.length-2)) : 0;
    const mobilized = Object.values(world.relations).some(pair=>war(pair)&&pair.tribes.includes(camp.tribe));
    // Preserve the dispatched return party until the fleet reaches its own dock.
    // Peacetime enlistment can otherwise replace a waiting or already embarked soldier.
    const returningBoat= !mobilized && world.boats.find(boat=>boat.camp===camp.id &&
      boat.mode==='army' && boat.armyReturning &&
      ['approaching','boarding','sailing'].includes(boat.stage));
    if(returningBoat){
      const passengers=new Set(returningBoat.people);
      const returning=people.filter(unit=>unit.alive && unit.camp===camp.id &&
        passengers.has(unit.id) && (unit.militia || unit.embarked===returningBoat.id));
      if(returning.length){
        army.soldiers=returning.map(unit=>unit.id);
        if(!army.soldiers.includes(army.captain))army.captain=army.soldiers[0];
        army.max=Math.max(limit,returning.length);
        return;
      }
    }
    // A regiment that genuinely lost its flag cannot appoint an absent
    // civilian or a fleeing survivor as if they had reached its muster.
    // Ordinary new enlistment and peacetime recruitment are unchanged.
    const reforming=mobilized&&army.captain==null&&army.stage==='muster'&&army.regroupUntil!=null;
    const readyAtHome=unit=>nearby(world,unit,camp.p,6)&&B.landConnected(world,unit.p,camp.p)&&
      !unit.attackTarget&&!unit.inCombat&&!militaryPanic(world,unit)&&
      !['withdraw','flee'].includes(unit.task?.type)&&!world.warState?.actors?.['p:'+unit.id]?.retreat;
    const serving = new Set(army.soldiers);
    const retained = mobilized ? pool.filter(unit=>serving.has(unit.id)) :
      pool.filter(unit=>serving.has(unit.id) && open.includes(unit)).slice(0,limit);
    army.max=Math.max(limit,retained.length);
    let captain = pool.find(unit=>unit.id===army.captain && (retained.includes(unit) || newEligible(unit)));
    if (!captain) for (const unit of open.filter(newEligible)) {
      if(reforming&&!readyAtHome(unit))continue;
      if (!captain || (Number(captain.card.tier>=2)-Number(unit.card.tier>=2) ||
          (unit.card.tier>=2?captain.card.tier-unit.card.tier:0) || score(captain)-score(unit) || unit.id-captain.id)<0) captain=unit;
    }
    if(captain && limit && !retained.includes(captain))retained.unshift(captain);
    if (retained.length<limit) {
      const eligible=open.filter(unit=>newEligible(unit) && unit!==captain && !retained.includes(unit) &&
        (reforming?readyAtHome(unit):!mobilized || nearby(world,unit,camp.p,8) || !army.captain));
      eligible.sort((a,b)=>enlistScore(b)-enlistScore(a) || Number(serving.has(b.id))-Number(serving.has(a.id)) || a.id-b.id);
      for (const unit of eligible) {
        retained.push(unit);
        if (retained.length>=limit) break;
      }
    }
    army.soldiers = retained.map(unit=>unit.id);
    army.captain = captain && army.soldiers.includes(captain.id)?captain.id:null;
    army.tactic = tacticsOf(army.captain?captain:null);
    if(reforming&&army.captain!=null){
      army.max=Math.max(army.max,army.soldiers.length);
      const foe=city(world,army.target);
      const enemy=foe?.formed&&enemies(world,camp.tribe,foe.tribe)?foe.tribe:null;
      W.log(world,'接旗',captain.card.name+'在'+camp.name+'营地接旗，整顿失去主将的军团。',captain.p,captain.id,false,
        enemy!=null?defenseWarRecord(world,camp.tribe,enemy):null);
    }
    const soldiers = new Set(army.soldiers);
    for(const unit of people)if(Boolean(unit.militia)!==soldiers.has(unit.id)){
      unit.militia = soldiers.has(unit.id);
      if(!unit.militia && unit.task?.type==='patrol' || unit.militia && (!unit.inCombat || unit.task?.type==='gather' || unit.task?.type==='hunt')) W.interrupt(world,unit);
    }
  }

  function pickCapital(world,tribeId,excludeCampId=null) {
    let best=null,pop=0;
    for (const camp of world.camps) {
      if (!camp.formed || camp.tribe!==tribeId || camp.id===excludeCampId) continue;
      const living=S.members(world,camp).length;
      if (living && (living>pop || living===pop &&
          (camp.opened<best.opened || camp.opened===best.opened && camp.id<best.id))) {
        best=camp;pop=living;
      }
    }
    return best;
  }

  function replaceCapital(world,tribeId) {
    const next=pickCapital(world,tribeId);
    if (next) world.tribes[tribeId].seat=next.id;
    return next;
  }

  const materials = Object.freeze({wood:'木',stone:'石',copper:'铜',iron:'铁',steel:'精钢',darkiron:'玄铁',mythril:'秘银',starfall:'星陨'});
  const weaponKinds = ['长剑','战刀','长枪','长戈','重斧'];
  const qualities = ['凡','良','珍','绝','传世'];
  const slots = ['weapon','armor'];
  const materialKeys = Object.keys(materials);
  const xpToNext = level => 100+(level-1)*40;
  const limit = 12;
  const guardScore = unit => (unit.kills??0)*8+(unit.renown??0)+(unit.level??1);
  const strength = item => item?.power ?? 0;

  function maxForgingTier(world, camp) {
    const level = world.tribes[camp?.tribe]?.level ?? 1;
    const civic = camp ? W.hallTier(camp) : 1;
    const hasForge = Boolean(camp?.buildings.some(b => b.type === 'forge'));
    if (!hasForge || level < 3) return level <= 1 && (camp?.store.stone ?? 0) < 1 ? 0 : 1;
    if (level === 3) return 2;
    if (level === 4) return civic >= 3 ? 4 : 3;
    if (level === 5) return civic >= 3 ? 5 : 4;
    return civic >= 3 ? 6 : 5;
  }

  function gainXP(world,unit,amount) {
    if (!unit?.alive || !unit.id) return;
    if(unit.level<limit)unit.xp+=amount;
    while (unit.level<limit && unit.xp>=xpToNext(unit.level)) {
      unit.xp-=xpToNext(unit.level++);
      unit.maxHp+=8;
      unit.hp=Math.min(unit.maxHp,unit.hp+8);
      W.log(world,'升级',unit.card.name+'升至 Lv.'+unit.level+'。',unit.p,unit.id);
    }
    if (unit.level===limit) unit.xp=0;
    if (unit.level>=8 && unit.kills>=8) foundRelic(world,unit);
  }

  function makeGear(world,slot,tier,quality,unit=null,kindOverride=null) {
    const material=materialKeys[tier];
    const kind=slot==='armor'?'铠甲':(kindOverride && weaponKinds.includes(kindOverride) ? kindOverride : weaponKinds[(unit ? unit.id : world.nextGear) % weaponKinds.length]);
    const relic=Boolean(unit);
    return {id:world.nextGear++,slot,kind,material,quality:qualities[quality],power:tier*2+quality+1,
      name:relic?unit.card.name+'·'+materials[material]+kind:materials[material]+kind,
      relic,origin:unit?{unit:unit.id,name:unit.card.name,tick:world.tick}:null,kills:0,owners:[]};
  }

  function storeGear(camp,item) {
    if (!camp || !item) return;
    const armory=camp.armory??=[];
    armory.push(item);
    if (armory.length>12) {
      let weakest=0;
      for(let i=1;i<armory.length;i++) {
        const priority=gear=>strength(gear)+(gear.relic?100:0);
        if(priority(armory[i])<priority(armory[weakest]))weakest=i;
      }
      armory.splice(weakest,1);
    }
  }

  function equipGear(world,unit,item) {
    const previous=unit.gear[item.slot];
    if (strength(previous)>=item.power) return false;
    unit.gear[item.slot]=item;
    if (item.relic) {
      item.owners.push({unit:unit.id,name:unit.card.name,tick:world.tick});
      if (item.owners.length>32) item.owners.shift();
      W.log(world,'名器',unit.card.name+'执掌传世名器「'+item.name+'」。',unit.p,unit.id);
    }
    storeGear(city(world,unit.camp),previous);
    return true;
  }

  function foundRelic(world,unit) {
    if (unit.relicForged || (unit.level ?? 1) < 8 || (unit.kills ?? 0) < 8) return;
    unit.relicForged=true;
    const camp=city(world,unit.camp);
    const heldTier=unit.gear?.weapon ? materialKeys.indexOf(unit.gear.weapon.material) : -1;
    const eraTier=maxForgingTier(world,camp);
    const tier=Math.min(materialKeys.length-1, Math.max(0, Math.max(heldTier, eraTier) + 1));
    const kind=unit.gear?.weapon?.kind && weaponKinds.includes(unit.gear.weapon.kind) ? unit.gear.weapon.kind : weaponKinds[unit.id % weaponKinds.length];
    const item=makeGear(world,'weapon',tier,4,unit,kind);
    if (!equipGear(world,unit,item)) storeGear(camp,item);
  }

  function inheritEquipment(world,unit,killer,inBattle) {
    for (const slot of slots) {
      const item=unit.gear[slot];
      if (!item) continue;
      unit.gear[slot]=null;
      if (inBattle && killer?.alive && killer!==unit && equipGear(world,killer,item)) {
        if (item.relic) W.log(world,'名器',killer.card.name+'从'+unit.card.name+'手中缴获「'+item.name+'」。',unit.p,killer.id);
      } else storeGear(city(world,unit.camp),item);
    }
  }

  function armoryDay(world,camp,people) {
    const level=world.tribes[camp.tribe]?.level??1;
    const civic=W.hallTier(camp);
    const hasForge=camp.buildings.some(b => b.type==='forge');
    const cityArsenal=hasForge && level>=3;
    const military=u=>u.militia || u.id===camp.leader;
    const roster=people.filter(u=>adult(world,u) && !u.embarked && (cityArsenal || military(u)));
    if (!roster.length) return;
    const armory=camp.armory??=[];
    for(let i=armory.length-1;i>=0;i--) {
      const item=armory[i], candidates=roster.filter(u=>strength(u.gear[item.slot])<item.power);
      const receiver=candidates.sort((a,b)=>Number(military(b))-Number(military(a)) ||
        (item.relic?guardScore(b)-guardScore(a):strength(a.gear[item.slot])-strength(b.gear[item.slot]))||a.id-b.id)[0];
      if (receiver) {armory.splice(i,1);equipGear(world,receiver,item);}
    }
    const hasWorkshop=hasForge || camp.buildings.some(b=>b.type==='workshop');
    if (!hasWorkshop) return;
    const ironAvailable=civic>=3 || W.reachableIron(world,camp).deposits.length>0;
    const reserve=ironAvailable?0:level<3?3:4;
    const fittings=camp.store.fittings??0;
    let tier=-1, cost=null;
    if (hasForge && level>=6 && civic>=3 && camp.store.iron>=8 && camp.store.wood>=3 && fittings>=10) {
      tier=7; cost={ iron:3, wood:3, fittings:2 };
    } else if (hasForge && level>=6 && civic>=3 && camp.store.iron>=reserve+1.5 && camp.store.wood>=1.5 && fittings>=4) {
      tier=6; cost={ iron:1.5, wood:1.5, fittings:1 };
    } else if (hasForge && level>=5 && civic>=3 && camp.store.iron>=reserve+1.2 && camp.store.wood>=1.2) {
      tier=5; cost={ iron:1.2, wood:1.2 };
    } else if (hasForge && (level>=5 || level>=4 && civic>=3) && camp.store.iron>=reserve+.9 && camp.store.wood>=1) {
      tier=4; cost={ iron:.9, wood:1 };
    } else if (hasForge && level>=4 && camp.store.iron>=reserve+.65 && camp.store.wood>=1) {
      tier=3; cost={ iron:.65, wood:1 };
    } else if (hasForge && level>=3 && camp.store.iron>=reserve+.65 && camp.store.wood>=1) {
      tier=2; cost={ iron:.65, wood:1 };
    } else if (camp.store.stone>=1 && camp.store.wood>=1) {
      tier=1; cost={ stone:1, wood:1 };
    } else if (camp.store.wood>=1.5) {
      tier=0; cost={ wood:1.5 };
    }
    if (tier<0) return;
    const quality=Math.min(3,Math.floor(level/2));
    const slot=(S.dayOf(world)+camp.id)%2?slots[0]:slots[1];
    const power=tier*2+quality+1;
    const receiver=roster.filter(unit=>strength(unit.gear[slot])<power).sort((a,b)=>
      Number(military(b))-Number(military(a))||strength(a.gear[slot])-strength(b.gear[slot])||a.id-b.id)[0];
    if (!receiver) return;
    // Civilian upgrades keep the basic construction and smithing reserve available.
    if (!military(receiver) && (camp.store.wood-(cost.wood??0)<8 ||
        cost.stone && camp.store.stone-cost.stone<5 || cost.iron && camp.store.iron-cost.iron<2)) return;
    if (cost.iron) camp.store.iron-=cost.iron;
    if (cost.stone) camp.store.stone-=cost.stone;
    if (cost.wood) camp.store.wood-=cost.wood;
    if (cost.fittings) camp.store.fittings=(camp.store.fittings??0)-cost.fittings;
    const item=makeGear(world,slot,tier,quality);
    equipGear(world,receiver,item);
    W.log(world,'配装',camp.name+'将新锻造的'+item.name+'配发给'+receiver.card.name+'。',camp.p,receiver.id);
  }

  function clanFound(world,unit,camp) {
    if (unit.clan!=null && world.clans[unit.clan]) return unit.clan;
    const id=world.nextClan++;
    const place=Array.from(camp.name)[0]??'石';
    world.clans[id]={id,name:place+'氏',founderId:unit.id,founded:S.dayOf(world),
      color:S.realmColorIndex(world,camp.tribe),originTribe:camp.tribe};
    unit.clan=id;
    W.log(world,'氏族',unit.card.name+'建立'+world.clans[id].name+'。',camp.p,unit.id);
    return id;
  }

  const clanCounts=new WeakMap();
  function inheritClan(world,camp,child,parents) {
    if(child.clan!=null)return;
    let cache=clanCounts.get(world);
    if (!cache || cache.tick!==world.tick) {
      cache={tick:world.tick,counts:new Map()};
      for(const unit of world.units)if(unit.alive && unit.clan!=null)
        cache.counts.set(unit.clan,(cache.counts.get(unit.clan)??0)+1);
      clanCounts.set(world,cache);
    }
    const royal=world.tribes[camp.tribe]?.royalClan;
    const eligible=parents.filter(u=>world.clans[u.clan] && (cache.counts.get(u.clan)??0)<24)
      .sort((a,b)=>Number(b.clan===royal)-Number(a.clan===royal)||b.level-a.level||b.card.tier-a.card.tier||a.id-b.id);
    if (eligible.length) {
      child.clan=eligible[0].clan;
      cache.counts.set(child.clan,(cache.counts.get(child.clan)??0)+1);
    }
  }


  const royalObserved=new WeakSet(), royalLimit=40, royalBooksLimit=160;
  const royalKinds=new Set(['baseline','accession','vacant','end']);
  const royalRelations=new Set(['child','clan','unknown']);
  const validRoyalId=id=>Number.isSafeInteger(id)&&id>0;
  const shortRoyal=(str,max=48)=>typeof str==='string'?str.slice(0,max):'';
  function royalPerson(world,u){
    if(!u||!validRoyalId(u.id))return null;
    return {id:u.id,name:shortRoyal(u.card?.name)||'未载姓名',clan:validRoyalId(u.clan)?u.clan:null,
      house:shortRoyal(world.clans[u.clan]?.name),age:Math.floor(u.deathAge??S.ageOf(world,u)),
      died:!u.alive&&Number.isSafeInteger(u.diedDay)?u.diedDay:null};
  }
  function royalKin(previous,next){
    if(!previous||!next)return 'unknown';
    if(next.parents?.includes(previous.id))return 'child';
    return previous.clan!=null&&previous.clan===next.clan?'clan':'unknown';
  }
  function royalBook(world,id){
    const books=world.royalArchive??=Object.create(null);
    if(books[id])return books[id];
    const lost=Object.keys(books).filter(key=>!world.tribes[key]);
    if(Object.keys(books).length>=royalBooksLimit&&lost.length){
      lost.sort((a,b)=>books[a].rows.at(-1).tick-books[b].rows.at(-1).tick);
      delete books[lost[0]];
    }
    return books[id]={name:shortRoyal(name(world,id)),rows:[],omitted:0};
  }
  function pushRoyal(world,id,row){
    const book=royalBook(world,id);
    const seat=city(world,world.tribes[id]?.seat);
    book.name=shortRoyal(name(world,id))||book.name;
    book.rows.push({tick:world.tick,seat:shortRoyal(seat?.name),...row});
    if(book.rows.length>royalLimit){book.rows.splice(1,1);book.omitted++;}
  }
  function royalChange(world,id,former,next,first=false){
    if(!validRoyalId(id))return;
    let last=world.royalArchive?.[id]?.rows.at(-1);
    const incoming=royalPerson(world,next), outgoing=royalPerson(world,former);
    if(!last){
      if(first||outgoing)pushRoyal(world,id,{kind:'baseline',from:null,to:outgoing??incoming,kin:'unknown'});
      last=world.royalArchive?.[id]?.rows.at(-1);
      if(first&&!outgoing)return;
    }
    if((last?.to?.id??null)===(incoming?.id??null))return;
    const previous=outgoing??last?.to??(last?.kind==='vacant'?last.from:null);
    const formerUnit=previous?S.personAt(world,previous.id):null;
    // Refresh an observed predecessor if still present, but never guess missing relatives.
    const before=outgoing??royalPerson(world,formerUnit)??previous??null;
    pushRoyal(world,id,{kind:incoming?'accession':'vacant',from:before,to:incoming,kin:royalKin(previous,next)});
  }
  function observeRoyalSeats(world){
    const first=!royalObserved.has(world);
    royalObserved.add(world);
    for(const [key,realm] of Object.entries(world.tribes)){
      const id=Number(key),seat=city(world,realm.seat);
      if(seat?.formed&&seat.tribe===id)royalChange(world,id,null,S.leaderOf(world,seat),first);
    }
  }
  function closeRoyalBook(world,id,former){
    const book=world.royalArchive?.[id],last=book?.rows.at(-1);
    if(last?.kind==='end'||!last&&!former)return;
    if(!last)pushRoyal(world,id,{kind:'baseline',from:null,to:royalPerson(world,former),kin:'unknown'});
    const from=royalPerson(world,former)??last?.to??last?.from??null;
    pushRoyal(world,id,{kind:'end',from,to:null,kin:'unknown'});
  }
  function restoreRoyalArchive(input,tick,tribes){
    const data=Object.create(null);
    function person(p){
      if(!validRoyalId(p?.id)||!shortRoyal(p.name))return null;
      return {id:p.id,name:shortRoyal(p.name),clan:validRoyalId(p.clan)?p.clan:null,
        house:shortRoyal(p.house),age:Number.isSafeInteger(p.age)&&p.age>=0?p.age:null,
        died:Number.isSafeInteger(p.died)&&p.died>=0&&p.died<=S.dayOf({tick})?p.died:null};
    }
    if(!input||typeof input!=='object'||Array.isArray(input))return data;
    const entries=Object.entries(input).filter(([id,b])=>validRoyalId(Number(id))&&String(Number(id))===id&&
      Array.isArray(b?.rows));
    entries.sort(([a,x],[b,y])=>Number(!!tribes[b])-Number(!!tribes[a])||
      (Number(y.rows.at(-1)?.tick)||0)-(Number(x.rows.at(-1)?.tick)||0));
    for(const [id,b] of entries.slice(0,Math.max(royalBooksLimit,Object.keys(tribes).length))){
      const rows=[];
      let previous=-1;
      for(const r of b.rows.slice(-royalLimit)){
        if(!royalKinds.has(r?.kind)||!Number.isSafeInteger(r.tick)||r.tick<0||r.tick>tick||r.tick<previous)continue;
        const from=person(r.from),to=person(r.to);
        if(r.kind==='accession'&&!to||from&&from.id===to?.id)continue;
        rows.push({kind:r.kind,tick:r.tick,seat:shortRoyal(r.seat),from,to,
          kin:from&&to&&royalRelations.has(r.kin)?r.kin:'unknown'});
        previous=r.tick;
      }
      if(rows.length)data[id]={name:shortRoyal(b.name)||'未载国名',rows,
        omitted:(Number.isSafeInteger(b.omitted)&&b.omitted>=0?b.omitted:0)+Math.max(0,b.rows.length-royalLimit)};
    }
    return data;
  }

  function succession(world,camp,former) {
    if (world.tribes[camp.tribe]?.seat!==camp.id) return;
    const clan=former.clan, candidates=[];
    for (const site of world.camps) if(site.formed && site.tribe===camp.tribe) {
      for(const unit of S.members(world,site))if(adult(world,unit) && !unit.embarked)
        candidates.push({unit,site,kin:clan!=null && unit.clan===clan,office:unit.id===site.leader});
    }
    const merit=u=>u.level*2+u.attrs[3]+u.attrs[5]+u.renown;
    candidates.sort((a,b)=>Number(b.kin)-Number(a.kin)||(!a.kin?Number(b.office)-Number(a.office):0)||
      merit(b.unit)-merit(a.unit)||a.unit.id-b.unit.id);
    const next=candidates[0];
    if (!next){royalChange(world,camp.tribe,former,null);return;}
    if (!S.members(world,camp).length) camp=replaceCapital(world,camp.tribe)??camp;
    if (next.site!==camp) {
      if(next.site.leader===next.unit.id)next.site.leader=null;
      resettle(world,next.unit,camp,camp.p);
    }
    camp.leader=next.unit.id;
    W.interrupt(world,next.unit);
    const royal=clanFound(world,next.unit,camp);
    world.tribes[camp.tribe].royalClan=royal;
    royalChange(world,camp.tribe,former,next.unit);
    W.log(world,clan!=null && royal!==clan?'易姓':'继位',
      next.unit.card.name+'继承'+name(world,camp.tribe)+'王位，王室为'+world.clans[royal].name+'。',camp.p,next.unit.id);
  }

  function developmentDay(world) {
    const living=new Set();
    for (const camp of world.camps) if(camp.formed) {
      const people=S.members(world,camp), leader=S.leaderOf(world,camp), realm=world.tribes[camp.tribe];
      if (leader) {
        gainXP(world,leader,realm?.seat===camp.id?5:3);
        if (realm?.seat===camp.id) realm.royalClan=clanFound(world,leader,camp);
        else if(people.length>=12)clanFound(world,leader,camp);
      }
      const cadence=camp.buildings.some(b=>b.type==='forge')?1:3;
      if((S.dayOf(world)+camp.id)%cadence===0)armoryDay(world,camp,people);
    }
    for(const unit of world.units)if(unit.alive && unit.clan!=null)living.add(unit.clan);
    const retired=new Set(Object.keys(world.clans).map(Number).filter(id=>!living.has(id)));
    if(retired.size){
      for(const id of retired)delete world.clans[id];
      for(const realm of Object.values(world.tribes))if(retired.has(realm.royalClan))delete realm.royalClan;
      for(const unit of world.units)if(retired.has(unit.clan))unit.clan=null;
    }
  }

  function resetEmptyArmy(army) {
    army.soldiers=[];
    army.captain=null;
    army.stage='patrol';
    army.target=null;
    army.flankPoint=null;
    delete army.musterSince;
    delete army.departed;
    delete army.battleCommand;
    delete army.regroupUntil;
    delete army.sortieStrength;
  }

  function postwarArmyStage(world,camp,army,soldiers) {
    // A settled patrol may legitimately circle the actual military center, not the town center.
    if(army.stage==='patrol')return 'patrol';
    const returning=soldiers.some(unit=>!nearby(world,unit,camp.p,6));
    if(!returning && army.stage==='return'){
      for(const unit of soldiers){
        if(unit.task?.type==='patrol' && !unit.inCombat && !unit.attackTarget)
          W.interrupt(world,unit);
      }
    }
    return returning?'return':'patrol';
  }

  // A battlefield handover uses actual surviving, reachable soldiers, not
  // the nearest roster ID even if that person is wounded, fleeing or at sea.
  // Leadership and judgement distinguish viable local candidates. This is
  // runtime-only and does not add a succession field to v13.
  function fieldCaptain(world,camp,army,context){
    const candidates=[];
    for(const id of army.soldiers){
      const person=S.personAt(world,id),actor=context.members.get(id);
      if(!person?.alive||person.camp!==camp.id||!person.militia||!actor?.field||
         !actor.hp||actor.retreat||person.embarked||
         person.insideBuilding!=null||person.trip||person.guard||person.quarrel||
         person.expeditionBoat||person.attackTarget||militaryPanic(world,person)||
         ['withdraw','flee'].includes(person.task?.type)||!adult(world,person))continue;
      const d=Math.hypot(actor.x-context.x,actor.y-context.y);
      if(d>12||!B.landConnected(world,context.p,actor.p))continue;
      const traits=person.card.temper??[];
      const leadership=person.attrs[5]*1.6+person.attrs[3]*.9+(person.level??1)*.2+
        (person.lineage?.trait==='command'?2:0)+Number(traits.includes('忠诚'))+
        Number(traits.includes('沉着'))-.45*d;
      candidates.push({person,actor,d,leadership,healthy:actor.hp>=actor.maxHp*.35});
    }
    candidates.sort((a,b)=>Number(b.d<=8)-Number(a.d<=8)||Number(b.healthy)-Number(a.healthy)||b.leadership-a.leadership||a.d-b.d||a.person.id-b.person.id);
    return candidates[0]??null;
  }

  function onDeath(world,unit,killer,commandContext=null) {
    const camp = city(world,unit.camp), army = camp?.army;
    if(army?.soldiers.includes(unit.id)){
      army.soldiers = army.soldiers.filter(id=>id!==unit.id);
      if(!army.soldiers.some(id=>S.personAt(world,id)?.alive))resetEmptyArmy(army);
      if(army.captain===unit.id){
        const field=commandContext?fieldCaptain(world,camp,army,commandContext):null;
        const successor = commandContext?field?.person:army.soldiers.map(id=>S.personAt(world,id)).filter(person=>person?.alive&&!militaryPanic(world,person)).sort((a,b)=>
          S.distance(a.p,unit.p)-S.distance(b.p,unit.p) || a.id-b.id)[0];
        army.captain = successor?.id ?? null;
        army.tactic = tacticsOf(successor);
        if(commandContext){
          // A new order must come from the actual next commander at the next
          // world pulse; a dead officer cannot keep issuing the old one.
          delete army.battleCommand;
          if(!successor&&army.soldiers.length){
            army.stage='muster';army.musterSince=S.dayOf(world);army.flankPoint=null;
            army.regroupUntil=world.tick+S.DAY*2;
            const foe=killer?.id!=null&&killer!==unit?city(world,killer.camp):null;
            const record=foe?.formed&&camp.formed&&foe.tribe!==camp.tribe?defenseWarRecord(world,camp.tribe,foe.tribe):null;
            W.log(world,'军旗失落',camp.name+'军团主将阵亡，附近无人可接旗，暂待整军。',commandContext.p,null,false,record);
          }
        }
        if(successor){
          const foe=killer?.id!=null && killer!==unit ? city(world,killer.camp) : null;
          const activeWar=foe?.formed && camp.formed && foe.tribe!==camp.tribe ?
            defenseWarRecord(world,camp.tribe,foe.tribe) : null;
          W.log(world,'接旗',successor.card.name+'接过'+camp.name+'军旗。',field?.actor.p??successor.p,successor.id,false,activeWar);
        }
      }
    }
    if(!killer?.id || killer===unit)return;
    const titles = killer.titles ??= [];
    if(killer.kills>=5 && !titles.includes('veteran')){
      titles.push('veteran');
      const delta = Math.round(killer.maxHp*.15);
      killer.maxHp+=delta;
      if(killer.alive)killer.hp+=delta;
      W.log(world,'战功',killer.card.name+'获称「百战老兵」。',unit.p,killer.id);
    }
    const slayer = city(world,killer.camp);
    if(camp?.formed && slayer?.formed && enemies(world,camp.tribe,slayer.tribe) &&
        world.tribes[camp.tribe]?.seat===camp.id && camp.leader===unit.id && !titles.includes('regicide')){
      titles.push('regicide');killer.favorite=true;
      W.log(world,'弑君',killer.card.name+'斩杀'+name(world,camp.tribe)+'国王'+unit.card.name+'，获称「弑君者」。',unit.p,killer.id);
    }
  }

  function transfer(world,camp,winner) {
    const loser = camp.tribe;
    if(loser===winner || !world.tribes[winner])return false;
    const activeWar=world.relations[keyFor(loser,winner)];
    const record=warMark(world,activeWar);
    const old = world.tribes[loser], seat = old?.seat===camp.id, king = seat?S.leaderOf(world,camp):null;
    if(old)old.name ??= name(world,loser);
    const retreat = pickCapital(world,loser,camp.id), former = S.members(world,camp);
    for (const boat of world.boats) if (boat.camp===camp.id) {
      if (boat.kind==='trade') stopTrade(world,boat,camp);
      else if (!boat.kind || boat.kind==='transport') abortBoat(world,boat);
      boat.ownerTribe=winner;
    }
    if(retreat && seat){
      old.seat=retreat.id;
      retreat.loyalty=1000;
      if(king && king.alive){
        resettle(world,king,retreat,retreat.p);
        retreat.leader=king.id;
        W.log(world,'突围',old.name+'国王'+king.card.name+'自陷落的都城突围，迁都'+retreat.name+'。',camp.p,king.id);
      }
    }
    const previousSoldiers = new Set(camp.army?.soldiers);
    for(const unit of former){
      W.moodEvent(world,unit,-25,'城池失守了','sad');
      if(unit===king && retreat)continue;
      if(retreat && previousSoldiers.has(unit.id))resettle(world,unit,retreat,unit.p);
      else { resetOrders(world,unit);unit.militia=false; }
    }
    for(const unit of world.units) if(unit.alive && (unit.militia || unit.inCombat) &&
      city(world,unit.camp)?.tribe===winner && nearby(world,unit,camp.p,12)) W.moodEvent(world,unit,15,'打赢了攻城战','happy');
    camp.tribe=winner;camp.zoneFounded=winner;camp.capture=0;camp.captureBy=null;camp.captureLocked=false;camp.army=null;camp.loyalty=0;
    delete world.plots['city:'+camp.id];
    camp.rebellionAfter=Math.max(camp.rebellionAfter ?? 0,S.dayOf(world)+60);
    camp.leader=former.filter(unit=>unit.camp===camp.id && unit!==king && adult(world,unit)).sort((a,b)=>score(b)-score(a))[0]?.id ?? null;
    if(camp.leader==null){
      const candidate = world.units.find(unit=>unit.alive && city(world,unit.camp)?.tribe===winner && unit.camp!==camp.id &&
        city(world,unit.camp)?.leader!==unit.id && adult(world,unit) && nearby(world,unit,camp.p,10));
      if(candidate){ resettle(world,candidate,camp,camp.p);camp.leader=candidate.id; }
    }
    B.transferZones(world,camp,loser);
    if(retreat)evacuate(world,camp,loser);
    W.log(world,'占领',name(world,winner)+'夺取了'+camp.name+'，城内建筑归胜方接管。',camp.p,camp.leader,false,record);
    if(!retreat){
      for(const outpost of world.camps)if(outpost.tribe===loser)outpost.tribe=winner;
      closeRoyalBook(world,loser,king);
      delete world.tribes[loser];
      for(const [key,pair] of Object.entries(world.relations))if(pair.tribes.includes(loser))delete world.relations[key];
      for(const [key,plot] of Object.entries(world.plots))if(plot.tribe===loser || plot.target===loser)delete world.plots[key];
      for(const other of world.camps)if(other.captureBy===loser || other.tribe===loser){
        other.capture=0;other.captureBy=null;other.captureLocked=false;
      }
      W.log(world,'灭国',(old?.name ?? camp.name)+'失去最后一座城池。',camp.p,null,false,record?{...record,ending:'last-city'}:null);
    }
    return true;
  }

  const captureCenters=new WeakMap();
  function captureCenterTiles(world,camps) {
    let cache=captureCenters.get(world);
    const terrain=W.traversalRevision(world.map);
    if (!cache || cache.terrain!==terrain || cache.camps.length!==camps.length ||
        camps.some((camp,i)=>camp!==cache.camps[i] || camp.p!==cache.positions[i])) {
      const tiles=new Int32Array(S.WIDTH*S.HEIGHT);
      for (const camp of camps) {
        const x=S.xOf(camp.p),y=S.yOf(camp.p);
        for (let dy=-4;dy<=4;dy++) for (let dx=-4;dx<=4;dx++) {
          if (dx*dx+dy*dy>16 || x+dx<0 || y+dy<0 || x+dx>=S.WIDTH || y+dy>=S.HEIGHT) continue;
          const p=S.index(x+dx,y+dy);
          if(B.landConnected(world,camp.p,p))tiles[p] ||= camp.id;
        }
      }
      cache={terrain,camps,positions:camps.map(camp=>camp.p),tiles};
      captureCenters.set(world,cache);
    }
    return cache.tiles;
  }

  // An actual deserter keeps their military identity but is temporarily
  // unavailable for command and occupation until the retreat has ended.
  function militaryPanic(world,unit) {
    return Boolean(unit?.militia && !unit.attackTarget &&
      unit.brainCooldowns?.regimentPanicCamp===unit.camp &&
      (unit.brainCooldowns?.regimentPanic>world.tick ||
        unit.task?.type==='flee' && unit.task.reason==='regimentPanic'));
  }

  // Both an actual ordered withdrawal and a leaderless fall-back have
  // abandoned the assault. A player-issued manual attack stays independent.
  function regimentDisengaging(world,unit){
    if(!unit?.militia||unit.attackTarget)return false;
    const army=city(world,unit.camp)?.army;
    return Boolean(army?.stage==='muster'&&army.regroupUntil!=null&&
      army.soldiers.includes(unit.id)&&(army.captain==null||army.battleCommand==='regroup'));
  }

  // A roster member still counts for recruitment, but not for control while leaving a fight.
  function canContestCity(world,unit) {
    if(unit.embarked || unit.insideBuilding!=null || (!unit.militia && !unit.inCombat) || !adult(world,unit))return false;
    if(unit.task?.type==='withdraw' || unit.task?.type==='flee'||militaryPanic(world,unit))return false;
    if(regimentDisengaging(world,unit))return false;
    return !world.warState?.actors?.['p:'+unit.id]?.retreat;
  }

  function rivalOccupationPower(world,power,cityTribe,attacker){
    if(!attacker)return 0;
    let strength=0;
    for(const [id,present] of power){
      if(id!==cityTribe && id!==attacker[0] && enemies(world,id,cityTribe)
          && enemies(world,id,attacker[0]))strength+=present;
    }
    return strength;
  }

  // The inspector uses the same occupation eligibility and tile precedence as capture().
  const occupationCampId=(world,p,centers)=>centers[p]||world.zoneCamps[B.zoneAt(p)];

  function armyContestingTarget(world,camp){
    const army=camp.army, target=S.reportCamp(world,army?.target);
    if(!target?.formed || !(target.capture>0) || target.captureBy!==camp.tribe ||
       !enemies(world,camp.tribe,target.tribe))return false;
    const centers=captureCenterTiles(world,world.camps.filter(site=>site.formed));
    return army.soldiers.some(id=>{
      const unit=S.personAt(world,id);
      return unit?.alive && unit.camp===camp.id && canContestCity(world,unit) &&
        occupationCampId(world,unit.p,centers)===target.id && W.insideFortification(target,unit.p) && B.landConnected(world,target.p,unit.p);
    });
  }

  function capture(world) {
    if(!Object.values(world.relations).some(war)){
      for(const camp of world.camps)if(camp.capture || camp.captureBy!=null || camp.captureLocked){
        camp.capture=0;camp.captureBy=null;camp.captureLocked=false;
      }
      world.borderSteal=null;
      return;
    }
    const camps = world.camps.filter(camp=>camp.formed), powers=new Map(), byId=new Map(camps.map(camp=>[camp.id,camp]));
    const centers=captureCenterTiles(world,camps);
    const zonePowers=world.laws.borderStealing?new Map():null;
    for(const camp of camps)powers.set(camp.id,new Map());
    const alive = S.aliveUnits ? S.aliveUnits(world) : world.units.filter(u => u.alive);
    for(const unit of alive)if(canContestCity(world,unit)){
      const home=byId.get(unit.camp);
      if(!home)continue;
      const z=B.zoneAt(unit.p);
      const strength=home.army?.captain===unit.id || unit.legend?3:1;
      if(zonePowers){
        let zp=zonePowers.get(z);
        if(!zp){zp=new Map();zonePowers.set(z,zp);}
        const prev=zp.get(home.tribe);
        if(prev)prev.power+=strength;
        else zp.set(home.tribe,{ power:strength,unit });
      }
      const local=byId.get(occupationCampId(world,unit.p,centers));
      if(!local || local.tribe!==home.tribe && !enemies(world,local.tribe,home.tribe) ||
          !B.landConnected(world,local.p,unit.p))continue;
      if(local.tribe!==home.tribe&&!W.insideFortification(local,unit.p))continue;
      const sides=powers.get(local.id);
      sides.set(home.tribe,(sides.get(home.tribe)??0)+strength);
    }
    if(zonePowers){
      const activeSteals=new Set();
      world.borderSteal ??= {};
      for(const [z,zp] of zonePowers){
        const ownerTribe=world.zones[z];
        if(!ownerTribe)continue;
        if((zp.get(ownerTribe)?.power??0)>0){delete world.borderSteal[z];continue;}
        const [attack]=[...zp].filter(([id])=>id!==ownerTribe && enemies(world,id,ownerTribe))
          .sort((a,b)=>b[1].power-a[1].power||a[0]-b[0]);
        if(!attack)continue;
        const [attackerTribe,info]=attack;
        const candidates=camps.filter(c=>c.tribe===attackerTribe && B.canStealBorder(world,c,z))
          .sort((a,b)=>S.distance(a.p,B.zoneCenter(z))-S.distance(b.p,B.zoneCenter(z))||a.id-b.id);
        const attackerCamp=candidates[0];
        if(!attackerCamp)continue;
        activeSteals.add(String(z));
        const rec=world.borderSteal[z];
        if(!rec || rec.tribe!==attackerTribe || rec.camp!==attackerCamp.id){
          world.borderSteal[z]={ tribe:attackerTribe, camp:attackerCamp.id, ticks:1 };
        }else{
          rec.ticks++;
          if(rec.ticks>=2 && B.stealBorderZone(world,attackerCamp,z,info.unit)){
            delete world.borderSteal[z];
            const rel=world.relations[keyFor(attackerTribe,ownerTribe)];
            const day=S.dayOf(world);
            if(rel)rel.lastProgress=day;
            if(day-(attackerCamp.lastStealLog??-20)>=10){
              attackerCamp.lastStealLog=day;
              W.log(world,'拓疆',attackerCamp.name+'军团抢占了'+name(world,ownerTribe)+'的一处边境领地。',B.zoneCenter(z),info.unit?.id);
            }
          }
        }
      }
      for(const key of Object.keys(world.borderSteal)) if(!activeSteals.has(key)) delete world.borderSteal[key];
    }else if(world.borderSteal){
      world.borderSteal=null;
    }
    for(const camp of camps){
      const power=powers.get(camp.id), towers=siegeTowers(camp);
      const [attack] = [...power].filter(([id])=>id!==camp.tribe && enemies(world,id,camp.tribe)).sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
      if(camp.captureBy!=null && !enemies(world,camp.captureBy,camp.tribe)){
        camp.capture=0;camp.captureBy=null;camp.captureLocked=false;
      }
      camp.captureLocked=Boolean(towers.length && (attack || camp.capture));
      const current=camp.capture??0;
      if(attack && camp.captureBy==null)camp.captureBy=attack[0];
      if(attack && camp.captureBy!==attack[0]){
        camp.capture=Math.max(0,current-.9);
        if(!camp.capture)camp.captureBy=attack[0];
        continue;
      }
      const defense=(power.get(camp.tribe)??0)+2*towers.length;
      const difference=(attack?.[1]??0)-defense-rivalOccupationPower(world,power,camp.tribe,attack);
      const move=attack?Math.max(-1.25,Math.min(4,difference*.24)):-1;
      camp.capture=Math.max(0,Math.min(towers.length?95:100,current+move));
      if(!camp.capture && !attack){camp.captureBy=null;camp.captureLocked=false;}
      if(camp.capture>current && attack){
        const rel=world.relations[keyFor(attack[0],camp.tribe)];
        if(rel)rel.lastProgress=S.dayOf(world);
      }
      if(camp.capture===100 && attack)transfer(world,camp,attack[0]);
    }
  }

  function resetOrders(world,unit) {
    const home=city(world,unit.camp);
    if(home?.project?.worker===unit.id)W.releaseBuilder(home,unit);
    if(unit.cargo && home){
      const resource=['','food','wood','stone','iron'][unit.cargoKind];
      if(resource)home.store[resource]+=unit.cargo;
    }
    W.setTask(world,unit,null);
    Object.assign(unit,{ guard:null,trip:null,home:null,insideBuilding:null,quarrel:null,attackTarget:null,rejoinTask:null,cargo:0,cargoKind:0,pausedWood:null });
    if(world.warState)delete world.warState.actors['p:'+unit.id];
  }

  function resettle(world,unit,camp,p) {
    resetOrders(world,unit);
    W.moveMember(world,unit,camp.id);
    Object.assign(unit,{ p,previous:p,joinedDay:S.dayOf(world),militia:false });
  }

  function defenseWarRecord(world,a,b){return warMark(world,world.relations[keyFor(a,b)] ?? {});}

  function warMark(world,pair,ending=null){
    if(!war(pair))return null;
    const ids=pair.tribes.slice().sort((a,b)=>a-b);
    const id=pair.warRecordId??('old:'+ids.join(':')+':'+pair.warSince);
    return {id,sides:ids.map(id=>({id,name:name(world,id)})),ending};
  }

  function startWar(world,a,b,p,forced=false) {
    if(!world.tribes[a] || !world.tribes[b] || a===b)return false;
    const key=keyFor(a,b), pair=world.relations[key]??={ tribes:[a,b].sort((x,y)=>x-y) };
    if(war(pair))return false;
    const day=S.dayOf(world);
    if(!forced && pair.truceUntil>day)return false;
    if(world.tribes[a].alliance && world.tribes[a].alliance===world.tribes[b].alliance)world.tribes[a].alliance=null;
    Object.assign(pair,{ warSince:day,lastProgress:day,target:p,truceUntil:null,tension:100,highDays:0,peaceful:0,forced,unreachable:false });
    for (const boat of world.boats.slice()) if (boat.kind==='trade' && boat.stage==='sailing') {
      const merchant=city(world,boat.camp), partner=city(world,boat.partner);
      if (merchant && partner && enemies(world,merchant.tribe,partner.tribe)) stopTrade(world,boat,merchant);
    }
    delete world.plots[key];
    pair.warRecordId='war:'+((world.eventSequence??0)+1);
    W.log(world,'开战',name(world,a)+'向'+name(world,b)+'宣战，军团开始集结。',p,ruler(world,a)?.id,false,warMark(world,pair));
    return true;
  }

  function peace(world,pair,forced=false) {
    const [a,b]=pair.tribes;
    const record=warMark(world,pair,forced?'forced':'peace');
    delete pair.warRecordId;
    if (!forced) pair.settledWars = (pair.settledWars ?? 0) + 1;
    Object.assign(pair,{ warSince:null,tension:0,highDays:0,peaceful:0,truceUntil:S.dayOf(world)+36,forced:false,
      disputed:false,yielding:null,provokedUntil:null });
    delete world.plots[keyFor(a,b)];
    for(const camp of world.camps)if(pair.tribes.includes(camp.tribe)&&pair.tribes.includes(camp.captureBy)){
      camp.capture=0;camp.captureBy=null;camp.captureLocked=false;
    }
    W.log(world,'停战',name(world,a)+'与'+name(world,b)+(forced?'接受强制和平，敌意已清除。':'完成议和，双方撤军。'),pair.target,null,false,record??{skip:true});
  }

  const capacity = king => 2+Math.floor(((king?.attrs[5]??3)*2+(king?.attrs[3]??3))/9);

  const siegeCache=new WeakMap();
  function besieged(world,camp) {
    if (camp.capture>0) return true;
    let cache=siegeCache.get(world);
    if(cache?.tick!==world.tick) {
      const fighters=[];
      for(const unit of world.units)if(unit.alive && !unit.embarked && unit.inCombat)
        fighters.push({p:unit.p,tribe:city(world,unit.camp)?.tribe});
      cache={tick:world.tick,fighters,camps:new Map()};
      siegeCache.set(world,cache);
    }
    if(!cache.camps.has(camp.id)){
      const hostile=cache.fighters.some(f=>enemies(world,camp.tribe,f.tribe) && S.distance(f.p,camp.p)<=8 &&
        B.landConnected(world,camp.p,f.p)) ||
        world.raids.some(r=>r.camp===camp.id && S.dayOf(world)>=r.breakthrough && r.people.some(u=>u.hp>0 && S.distance(u.p,camp.p)<=8));
      cache.camps.set(camp.id,hostile);
    }
    return cache.camps.get(camp.id);
  }

  function loyalty(world,camp,count) {
    const realm=world.tribes[camp.tribe], capital=city(world,realm?.seat);
    if(!capital || capital===camp)return {total:1000,factors:{}};
    const king=S.leaderOf(world,capital), lord=S.leaderOf(world,camp);
    const temper=lord?.card.temper??[];
    const size=S.members(world,camp).length, center=S.members(world,capital).length;
    const factors={
      '基础与君主魅力':Math.round(39+(king?.attrs[5]??3)*3+(king?.attrs[3]??3)*1.3),
      '氏族':lord?.clan!=null && king?.clan!=null ? (lord.clan===king.clan?20:-5) : 0,
      '距首都':-Math.round(S.distance(capital.p,camp.p)*1.65),
      '超额城池':-Math.max(0,(count??world.camps.filter(c=>c.formed&&c.tribe===camp.tribe).length)-(realm.maxCities??2))*28,
      '相对实力':-Math.min(25,Math.round(Math.max(0,size/Math.max(1,center)-1)*25)),
      '建城保护':S.dayOf(world)-camp.opened<15?15:0,
      '城主性情':-Number(temper.includes('好战'))*13-Number(temper.includes('冒险'))*10,
      '城主心情':-Math.round(Math.max(0,-(lord?.mood??20))*.2),
      '缺粮与战事':-(camp.low?12:0)-(besieged(world,camp)?12:0)
    };
    return {total:Object.values(factors).reduce((sum,value)=>sum+value,0),factors};
  }

  function plot(world,type,tribe,target,p,duration=PLOTS[type][2],forced=false) {
    const key=type==='rebellion'?'city:'+target:keyFor(tribe,target);
    if(world.plots[key])return false;
    const day=S.dayOf(world);
    world.plots[key]={ type,tribe,target,p,start:day,end:day+duration,forced };
    W.log(world,'谋划',name(world,tribe)+'开始谋划'+PLOTS[type][0]+'。',p,plotLeader(world,world.plots[key])?.id);
    return true;
  }

  function plotLeader(world,plan){
    if(!plan)return null;
    return plan.type==='rebellion'?S.leaderOf(world,city(world,plan.target)):ruler(world,plan.tribe);
  }

  function canRebel(world,camp) {
    const realm=world.tribes[camp?.tribe], day=S.dayOf(world);
    return Boolean(camp?.formed && realm && realm.seat!==camp.id && day-(realm.founded ?? city(world,realm.seat)?.opened ?? day)>=24 &&
      day>=(camp.rebellionAfter ?? 0) && camp.loyalty<0 &&
      ((camp.army?.soldiers ?? []).filter(id=>{const unit=S.personAt(world,id);return unit?.alive && adult(world,unit) && unit.camp===camp.id && !unit.embarked && nearby(world,unit,camp.p,12);}).length>=2 || S.members(world,camp).length>=8) &&
      S.leaderOf(world,camp));
  }

  function revolt(world,id,forced=false) {
    const camp=city(world,id), parent=camp?.tribe, realm=world.tribes[parent];
    if(!camp?.formed || !realm || realm.seat===id)return '请选择一座非首都分城。';
    if(!forced && (!world.laws.rebellion || !canRebel(world,camp)))return '这座城还不具备自然叛乱的条件。';
    let leader=S.leaderOf(world,camp);
    if(!leader){
      leader=S.members(world,camp).filter(unit=>adult(world,unit)).sort((a,b)=>score(b)-score(a))[0];
      if(!leader)return '这座城池没有成年城主可领导独立。';
      camp.leader=leader.id;
    }
    let faction=id;
    while(world.tribes[faction]||world.royalArchive?.[faction]||world.discoveries.kingdoms.includes(faction))faction=world.nextCamp++;
    const style=S.royalNamingStyle(world,camp,leader,false);
    world.tribes[faction]={ seat:id,level:Math.max(1,realm.level-1),name:S.newRealmName(world,faction,camp.p,camp.name,style),nameStyle:style,maxCities:2,founded:S.dayOf(world),colorIndex:S.newRealmColor(world,faction,camp.p,camp.id) };
    Object.assign(camp,{ tribe:faction,zoneFounded:faction,loyalty:1000,capture:0,captureBy:null,captureLocked:false });
    camp.rebellionAfter=S.dayOf(world)+36;
    W.moodEvent(world,leader,45,'登基称王','happy');
    B.transferZones(world,camp,parent);
    delete world.plots['city:'+id];
    W.log(world,'独立',leader.card.name+'率'+camp.name+'脱离'+name(world,parent)+'国，建立'+name(world,faction)+'国。',camp.p,leader.id);
    if(forced || world.laws.diplomacy)startWar(world,faction,parent,camp.p,forced);
    return null;
  }

  function pruneExtinctRealms(world) {
    let zoneChanged = false;
    const removedCamps = [];
    const lastPosByTribe = new Map();
    const hasLivingAtSea = campId => world.boats.some(boat =>
      boat.camp === campId && boat.people.some(id => S.personAt(world, id)?.alive));

    const joinTargets = new Set(world.units.filter(unit => unit.alive && unit.task?.type === 'join').map(unit => unit.task.site));
    for (const camp of [...world.camps]) {
      if (!camp.formed && (S.dayOf(world) <= camp.opened || joinTargets.has(camp.id))) continue;
      const aliveMembers = S.members(world, camp).length;
      if (aliveMembers > 0 || hasLivingAtSea(camp.id)) continue;
      lastPosByTribe.set(camp.tribe, camp.p);
      removedCamps.push(camp);
      for (let z = 0; z < world.zones.length; z++) {
        if (world.zoneCamps[z] === camp.id) {
          world.zones[z] = 0;
          world.zoneCamps[z] = 0;
          zoneChanged = true;
        }
      }
      world.boats = world.boats.filter(boat => boat.camp !== camp.id);
      delete world.plots['city:' + camp.id];
      for (const building of camp.buildings.slice()) B.removeBuilding(world,camp,building);
      if (camp.project) B.removeBuilding(world,camp,camp.project);
      camp.army = null;
      world.camps = world.camps.filter(item => item.id !== camp.id);
      if (camp.formed) W.log(world, '毁灭', camp.name + '无人存续，城池荒废。', camp.p);
    }

    for (const rawId of Object.keys(world.tribes)) {
      const id = Number(rawId);
      const realm = world.tribes[id];
      if (!realm) continue;
      const realmCamps = world.camps.filter(c => c.tribe === id);
      const formedCamps = realmCamps.filter(c => c.formed);
      const realmAlive = realmCamps.some(c=>S.members(world,c).length) || world.boats.some(b=>
        realmCamps.some(c=>c.id===b.camp) && (b.passengers ?? b.people).some(uid=>S.personAt(world,uid)?.alive));

      if (formedCamps.length > 0 && realmAlive) {
        if (!formedCamps.some(c => c.id === realm.seat)) {
          // The polity survives a capital transfer; retain its historical title.
          replaceCapital(world,id);
        }
        continue;
      }
      // Keep newly initialized unformed camp while it still has living founders.
      if (formedCamps.length === 0 && realmCamps.length > 0) continue;

      const oldName = name(world, id);
      const lastPos = lastPosByTribe.get(id) ?? realmCamps[0]?.p ?? 0;
      closeRoyalBook(world,id,null);
      delete world.tribes[id];
      for (const [key, pair] of Object.entries(world.relations)) {
        if (pair.tribes.includes(id)) delete world.relations[key];
      }
      for (const [key, plan] of Object.entries(world.plots)) {
        if (plan.tribe === id || (plan.type !== 'rebellion' && plan.target === id)) delete world.plots[key];
      }
      for (let z = 0; z < world.zones.length; z++) {
        if (world.zones[z] === id) {
          world.zones[z] = 0;
          world.zoneCamps[z] = 0;
          zoneChanged = true;
        }
      }
      if (realm.founded != null || removedCamps.some(camp => camp.formed && camp.tribe === id)) W.log(world, '灭国', oldName + '国祚断绝，宣告覆灭。', lastPos);
    }

    if (removedCamps.length) W.membersChanged(world);
    if (zoneChanged) world.zoneRevision = (world.zoneRevision ?? 0) + 1;
    return removedCamps.length;
  }

  function politicsDay(world) {
    const day=S.dayOf(world);
    const counts=new Map();
    for(const camp of world.camps)if(camp.formed)counts.set(camp.tribe,(counts.get(camp.tribe)??0)+1);
    for(const id of counts.keys())if(world.tribes[id])world.tribes[id].maxCities=capacity(ruler(world,id));
    for(const camp of world.camps)if(camp.formed){
      camp.loyalty=loyalty(world,camp,counts.get(camp.tribe)).total;
      if(world.laws.rebellion && canRebel(world,camp))
        plot(world,'rebellion',camp.tribe,camp.id,camp.p);
    }
    for(const [key,plan] of Object.entries(world.plots)){
      const target=plan.type==='rebellion'?city(world,plan.target):world.tribes[plan.target], realm=world.tribes[plan.tribe];
      const pair=world.relations[key];
      const permitted=plan.type==='rebellion'?world.laws.rebellion && target?.tribe===plan.tribe && canRebel(world,target):
        (world.laws.diplomacy || plan.forced && !plan.opening) && (plan.type==='war'? !war(pair) && (plan.forced || pair?.tension>=55):
          plan.type==='alliance'?!war(pair)&&!realm?.alliance&&!target?.alliance&&(pair?.tension??100)<25:war(pair));
      if(!target || !realm || !permitted){delete world.plots[key];continue;}
      if(day<plan.end)continue;
      delete world.plots[key];
      if(plan.type==='rebellion')revolt(world,plan.target);
      else if(plan.type==='war')startWar(world,plan.tribe,plan.target,plan.p,plan.forced && !plan.opening);
      else if(plan.type==='peace')peace(world,pair);
      else {
        realm.alliance=target.alliance=Math.min(plan.tribe,plan.target);
        W.log(world,'结盟',name(world,plan.tribe)+'与'+name(world,plan.target)+'缔结盟约。',plan.p,ruler(world,plan.tribe)?.id);
      }
    }
    if(world.laws.diplomacy)for(const pair of Object.values(world.relations)){
      if(!war(pair) || pair.forced)continue;
      const [a,b]=pair.tribes;
      const involved=world.camps.filter(camp=>pair.tribes.includes(camp.tribe));
      const mood=((ruler(world,a)?.mood ?? 20)+(ruler(world,b)?.mood ?? 20))/2;
      const patience=Math.max(9,18-Math.floor(Math.max(0,mood-30)/8));
      const days=day-pair.warSince;
      const siege=involved.some(camp=>camp.capture>0 || camp.army?.stage==='besiege' ||
        camp.army?.landedDay>=pair.warSince);
      const exhausted=days>=20 && siege && involved.some(camp=>camp.low);
      if(!exhausted && day-(pair.lastProgress??pair.warSince)<patience)continue;
      if(!exhausted && involved.some(camp=>{
        const army=camp.army;
        return ['boarding','sailing','march'].includes(army?.stage) &&
          day-(army.departed??pair.warSince)<(army.stage==='sailing'?25:12);
      }))continue;
      if(world.tribes[a] && world.tribes[b])plot(world,'peace',a,b,pair.target,exhausted?3:PLOTS.peace[2]);
    }
  }


  const paths = new WeakMap();
  function search(world,p,navigable=false) {
    if (!navigable) return W.landRoute(world,p);
    let cache=paths.get(world);
    if(!cache || cache.revision!==W.traversalRevision(world.map))paths.set(world,cache={ revision:W.traversalRevision(world.map),routes:new Map() });
    const key=p;
    if(cache.routes.has(key))return cache.routes.get(key);
    const result=W.routes(world.map,p,Infinity,null,water);
    if(cache.routes.size>=24)cache.routes.delete(cache.routes.keys().next().value);
    cache.routes.set(key,result);
    return result;
  }

  function landContact(world,first,second) {
    return first.some(camp => {
      const steps = search(world,camp.p).steps;
      return second.some(other => steps[other.p] >= 0);
    });
  }

  function seaContact(world,first,second) {
    const ports = cities => cities.flatMap(camp => transports(world,camp.id)
      ? camp.buildings.filter(dock => dock.type === 'dock' && water(world.map,dock.sea)).map(dock=>({camp,dock})) : []);
    const targets = ports(second);
    return targets.length > 0 && ports(first).some(({camp,dock}) => {
      const sea = search(world,dock.sea,true).steps;
      const land = search(world,camp.p).steps;
      return targets.some(other => land[other.camp.p] < 0 && sea[other.dock.sea] >= 0);
    });
  }

  function stepsTo(result,target){
    const path=[];
    for(let p=target;result.steps[p]>0;p=result.previous[p])path.push(p);
    return path.reverse();
  }

  function shoreline(world,result,limit=32) {
    const points=[];
    for(let i=0;i<result.size;i++){
      const p=result.queue[i];
      if(result.steps[p]>limit)break;
      if(!land(world,p))continue;
      for(const sea of W.neighbors(p))if(water(world.map,sea))points.push({ p,sea,distance:result.steps[p] });
    }
    return points;
  }

  function dockSite(world,camp) {
    const occupied=new Set(world.ruins.map(b=>b.p)), solid=new Set();
    for (const other of world.camps) {
      occupied.add(other.p);
      solid.add(other.p);
      for (const b of [...other.buildings,other.project].filter(Boolean)) {
        occupied.add(b.p);
        if (!['field','ruin'].includes(b.type)) solid.add(b.p);
      }
    }
    const clearance=p=>{
      const x=S.xOf(p),y=S.yOf(p);
      let score=4;
      for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
        const steps=Math.max(Math.abs(dx),Math.abs(dy));
        if(steps>=score || x+dx<0 || y+dy<0 || x+dx>=S.WIDTH || y+dy>=S.HEIGHT) continue;
        if(solid.has(S.index(x+dx,y+dy))) score=steps;
      }
      return score;
    };
    return shoreline(world,search(world,camp.p),35)
      .filter(site=>{
        const owner=world.zones[B.zoneAt(site.p)];
        return (owner===camp.tribe || !owner&&site.distance<=10)&&W.safeWalk(world.map,site.p)&&
          !occupied.has(site.p)&&!world.camps.some(c=>W.reservedWall(c,site.p,world))&&!S.treeAltarContains(world,site.p);
      })
      .map(site=>({...site,space:clearance(site.p)}))
      .filter(site=>site.space>=2)
      .sort((a,b)=>Number(b.space>=3)-Number(a.space>=3) || a.distance-b.distance || b.space-a.space ||
        Number(world.map.tiles[b.sea]===S.T.shallow)-Number(world.map.tiles[a.sea]===S.T.shallow))[0];
  }

  function bestPort(world,destination,result,coastLimit=32) {
    return shoreline(world,search(world,destination),coastLimit).filter(site=>result.steps[site.sea]>=0)
      .sort((a,b)=>a.distance*2+result.steps[a.sea]*.18-b.distance*2-result.steps[b.sea]*.18 || a.p-b.p)[0];
  }

  function abortBoat(world,boat) {
    if(!boat)return;
    const camp=city(world,boat.camp);
    let safe;
    for(const id of boat.passengers ?? boat.people){
      const unit=S.personAt(world,id);
      if(!unit)continue;
      if(unit.embarked===boat.id && unit.alive) {
        if (safe===undefined) {
          safe=B.nearestLand(world,boat.p);
          if (safe<0) safe=W.neighbors(boat.p).find(p=>world.map.tiles[p]===S.T.shallow) ?? camp?.p ?? boat.p;
        }
        W.interrupt(world,unit);
        Object.assign(unit,{p:safe,previous:safe,priorTile:safe,moveVia:null,moveBudget:0});
      }
      if(unit.embarked===boat.id)unit.embarked=null;
      if(unit.expeditionBoat===boat.id)unit.expeditionBoat=null;
    }
    Object.assign(boat,{ people:[],mode:null,path:[],stage:'idle',loading:null,landing:null,settlement:null,target:null });
    delete boat.armyReturning;
    delete boat.targetRealm;
    delete boat.targetCamp;
    delete boat.colonyReturning;
    delete boat.colonyFood;
    delete boat.colonyWood;
  }

  function damageBoat(world,boat,amount,source=null) {
    if (!world.boats.includes(boat) || !Number.isFinite(amount) || amount<=0) return false;
    if (!boat.kind) normalizeBoat(boat,city(world,boat.camp));
    boat.hp=Math.max(0,boat.hp-amount);
    if (boat.hp>0) return false;
    const at=boat.p, camp=city(world,boat.camp);
    if (boat.mode==='army' && camp?.army) camp.army.stage='return';
    abortBoat(world,boat);
    world.boats.splice(world.boats.indexOf(boat),1);
    const cause=typeof source==='string'?source:source?.card?.name;
    W.log(world,'沉船',(camp?.name ?? '')+'的'+boatSpecs[boat.kind].label+'沉没'+(cause?'（'+cause+'）':'')+'。',at);
    return true;
  }

  function turnBoatHome(world,boat,dock) {
    if(!dock || !land(world,dock.p) || !water(world.map,dock.sea))return false;
    const route=search(world,boat.p,true);
    if(route.steps[dock.sea]<0)return false;
    Object.assign(boat,{landing:dock,target:dock.p,path:stepsTo(route,dock.sea),revision:W.traversalRevision(world.map)});
    return true;
  }

  function refundColony(camp,boat) {
    if(!camp)return;
    camp.store.food+=boat.colonyFood ?? boat.people.length*3;
    camp.store.wood+=boat.colonyWood ?? 0;
  }

  function cancelColonization(world) {
    for(const boat of world.boats)if(boat.mode==='colony' && !boat.colonyReturning){
      const camp=city(world,boat.camp);
      if(boat.stage==='sailing'){
        const dock=dockFor(camp,boat);
        if(turnBoatHome(world,boat,dock))boat.colonyReturning=true;
        boat.settlement=null;
      }else{
        refundColony(camp,boat);
        for(const id of boat.people){
          const unit=S.personAt(world,id);
          if(unit?.expeditionBoat===boat.id && unit.task?.type==='travel')W.interrupt(world,unit);
        }
        abortBoat(world,boat);
      }
    }
  }

  function buildFleet(world,camp) {
    for (const dock of camp.buildings.filter(b=>b.type==='dock')) {
      const sea=water(world.map,dock.sea)?dock.sea:W.neighbors(dock.p).find(p=>water(world.map,p));
      if(sea==null || !S.isWalkable(world.map,dock.p) || S.isWater(world.map.tiles[dock.p])){
        B.removeBuilding(world,camp,dock);
        continue;
      }
      dock.sea=sea;
      // A completed port remains operational while its next vessel is built.
      // Actual launch is committed by the ordinary builder, not the daily clock.
    }
  }

  const shipRecipe=kind=>Object.hasOwn(boatSpecs,kind)?{name:boatSpecs[kind].label,cost:boatSpecs[kind].wood,
    work:{transport:8,fishing:7,trade:10}[kind],beds:0}:null;
  function shipProjectPlan(world,camp,people){
    if(!camp.formed||camp.project||people.length<4||camp.low)return null;
    for(const dock of camp.buildings){
      if(dock.type!=='dock'||dock.ruin||!B.landConnected(world,camp.p,dock.p))continue;
      for(const kind of Object.keys(boatSpecs)){
        const spec=shipRecipe(kind);
        if(camp.store.wood<spec.cost)continue;
        const plan={p:dock.p,sea:dock.sea,type:'dock',tier:1,upgradeFrom:'dock',shipKind:kind,progress:0,materials:false,worker:null};
        if(dockProjectValid(world,camp,plan))return plan;
      }
    }
    return null;
  }
  function launchShip(world,camp,project,unit){
    if(!project.materials||!dockProjectValid(world,camp,project))return false;
    const kind=project.shipKind,sea=project.sea;
    const boat=normalizeBoat({id:world.nextBoat++,camp:camp.id,dock:project.p,p:sea,previous:sea,
      kind,passengers:[],stage:'idle',path:[],mode:null},camp);
    world.boats.push(boat);
    W.log(world,'造船',camp.name+'的'+boatSpecs[kind].label+'下水。',project.p,unit.id);
    return true;
  }
  const commercialReady = new WeakMap();
  const recentPort = new WeakMap();

  function tradeAllowed(world,camp,partner) {
    if (!partner?.formed || !camp.formed || partner===camp) return false;
    if (camp.tribe===partner.tribe) return true;
    const a=world.tribes[camp.tribe],b=world.tribes[partner.tribe];
    const key=keyFor(camp.tribe,partner.tribe), pair=world.relations[key];
    if (!a || !b || war(pair) || world.plots[key]?.type==='war') return false;
    return Boolean(a.alliance && a.alliance===b.alliance ||
      (pair?.tension ?? 0)<=25 && ((pair?.peaceful ?? 0)>=4 || a.level>=3 && b.level>=3));
  }

  function tradeOffer(world,from,to,skip=null) {
    const source=S.members(world,from).length, receiving=S.members(world,to).length;
    const stock=[['food',Math.max(14,source*4),Math.max(24,receiving*7),10],
      ['wood',from.project?20:14,32,6],['stone',from.project?8:5,16,5],['iron',4,9,4],['gold',3,7,2]];
    let best=null;
    for (const [key,reserve,goal,limit] of stock) {
      if (key===skip) continue;
      const held=from.store[key] ?? 0, destination=to.store[key] ?? 0;
      const demand=Math.max(0,goal-destination);
      const amount=Math.floor(Math.min(held-reserve,demand,limit));
      if (amount<1) continue;
      const score=amount/limit + demand/goal + (key==='food' && to.low ? 2 : 0);
      if (!best || score>best.score) best={key,amount,score};
    }
    return best;
  }

  function moveCargo(camp,cargo,sign) {
    camp.store[cargo.key]=(camp.store[cargo.key] ?? 0)+sign*cargo.amount;
  }

  function landImports(camp,cargo) {
    moveCargo(camp,cargo,1);
    const receipts=camp.seaImports??={};
    receipts[cargo.key]=(receipts[cargo.key] ?? 0)+cargo.amount;
  }

  function commercialCourse(world,boat,target,stage) {
    if (!water(world.map,target)) return false;
    const nav=search(world,boat.p,true);
    if (nav.steps[target]<0) return false;
    Object.assign(boat,{target,path:stepsTo(nav,target),stage,revision:W.traversalRevision(world.map)});
    return true;
  }

  function stopTrade(world,boat,camp) {
    const dock=dockFor(camp,boat);
    if (!dock || !commercialCourse(world,boat,dock.sea,'returning')) {
      damageBoat(world,boat,boat.hp,'返航水道中断');
      return;
    }
    boat.partner=null;
    W.log(world,'停航',camp.name+'的商船取消卸货并返港。',boat.p);
  }

  function commercialDepart(world,boat,camp,dock) {
    if (boat.p!==dock.sea || world.tick<(commercialReady.get(boat)??0) ||
        (world.tick+boat.id)%S.DAY!==0) return;
    const nav=search(world,boat.p,true);
    commercialReady.set(boat,world.tick+S.DAY);
    if (boat.kind==='fishing') {
      const near=[], offshore=[], bay=[];
      for (let i=1;i<nav.size;i++) {
        const p=nav.queue[i], span=nav.steps[p];
        if (span>12) break;
        if (span>=3) offshore.push(p);
        else bay.push(p);
        if (span>=4 && world.map.tiles[p]===S.T.shallow) near.push(p);
      }
      const spots=near.length ? near : offshore.length ? offshore : bay;
      if (spots.length) {
        const spot=spots[Math.floor(S.hash(world.seed+boat.id*61+world.tick*1949)*spots.length)];
        commercialCourse(world,boat,spot,'sailing');
      }
      return;
    }
    let route=null;
    for (const partner of world.camps) {
      if (!tradeAllowed(world,camp,partner)) continue;
      const cargo=tradeOffer(world,camp,partner);
      if (!cargo) continue;
      const payment=tradeOffer(world,partner,camp,cargo.key);
      for (const berth of partner.buildings) {
        if (berth.type!=='dock' || !water(world.map,berth.sea) || nav.steps[berth.sea]<1) continue;
        const score=cargo.score+(payment?0.65:0)-nav.steps[berth.sea]*.009-
          (recentPort.get(boat)===partner.id ? .24 : 0);
        if (!route || score>route.score) route={partner,berth,cargo,score};
      }
    }
    if (!route) return;
    const {partner,berth,cargo}=route;
    if (!commercialCourse(world,boat,berth.sea,'sailing')) return;
    const freight={key:cargo.key,amount:cargo.amount};
    moveCargo(camp,freight,-1);
    Object.assign(boat,{cargo:freight,partner:partner.id,partnerDock:berth.p});
    recentPort.set(boat,partner.id);
  }

  function commercialTick(world,boat,camp,dock) {
    const partner=boat.kind==='trade' ? city(world,boat.partner) : null;
    if (boat.kind==='trade' && boat.stage==='sailing' &&
        (!tradeAllowed(world,camp,partner) || !partner.buildings.some(b=>b.type==='dock' && b.p===boat.partnerDock && b.sea===boat.target))) {
      stopTrade(world,boat,camp);
      return;
    }
    if (boat.stage==='idle') {
      if (boat.p!==dock.sea) {
        if (!commercialCourse(world,boat,dock.sea,'returning')) damageBoat(world,boat,boat.hp,'失去航道');
        return;
      }
      commercialDepart(world,boat,camp,dock);
      return;
    }
    const revision=W.traversalRevision(world.map);
    const destination=boat.stage==='returning'?dock.sea:boat.target;
    if (boat.revision!==revision || destination!==boat.target) {
      if (!commercialCourse(world,boat,destination,boat.stage)) {
        if (!commercialCourse(world,boat,dock.sea,'returning')) damageBoat(world,boat,boat.hp,'失去航道');
        return;
      }
    }
    if (boat.path.length) boat.p=boat.path.shift();
    if (boat.path.length) return;
    if (boat.stage==='returning') {
      if (boat.kind==='fishing' && boat.catch) {
        camp.foods.fish+=boat.catch;
        camp.today.gain+=boat.catch;
        world.milestones.fishLandings=(world.milestones.fishLandings ?? 0)+1;
        boat.catch=0;
      }
      if (boat.cargo) {
        if (boat.tradeSettled) landImports(camp,boat.cargo);
        else moveCargo(camp,boat.cargo,1);
      }
      boat.cargo=null;boat.partner=null;boat.partnerDock=null;
      delete boat.tradeSettled;
      boat.stage='idle';
      if (boat.hp<boat.maxHp && camp.store.wood>=9) {
        const timber=Math.min(2,Math.ceil((boat.maxHp-boat.hp)/20));
        camp.store.wood-=timber;
        boat.hp=Math.min(boat.maxHp,boat.hp+20*timber);
      }
      const wellFed=camp.store.food>=Math.max(42,S.members(world,camp).length*10);
      commercialReady.set(boat,world.tick+(boat.kind==='fishing' && wellFed?S.DAY*2:2));
    } else if (boat.kind==='fishing') {
      boat.catch=(boat.catch ?? 0)+(world.map.tiles[boat.p]===S.T.shallow?4:3);
      boat.stage='fishing';
      if (boat.catch>=18 && !commercialCourse(world,boat,dock.sea,'returning')) damageBoat(world,boat,boat.hp,'失去航道');
    } else {
      const shipped=boat.cargo;
      if (shipped) {
        const payment=tradeOffer(world,partner,camp,shipped.key);
        landImports(partner,shipped);
        boat.cargo=null;
        if (payment) {
          boat.cargo={key:payment.key,amount:payment.amount};
          moveCargo(partner,boat.cargo,-1);
          boat.tradeSettled=true;
        }
        world.milestones.seaTrades=(world.milestones.seaTrades ?? 0)+1;
        const names={food:'粮',wood:'木',stone:'石',iron:'铁',gold:'金'};
        W.log(world,'海贸',camp.name+'向'+partner.name+'送达 '+shipped.amount+' '+names[shipped.key]+
          (payment?'，返航装载 '+payment.amount+' '+names[payment.key]:'')+'。',boat.p);
      }
      if (!commercialCourse(world,boat,dock.sea,'returning')) damageBoat(world,boat,boat.hp,'失去航道');
    }
  }

  function fragileOutpost(world,tribe) {
    const seat=world.tribes[tribe]?.seat;
    return world.camps.some(camp => camp.formed && camp.tribe===tribe && camp.id!==seat && S.members(world,camp).length<=4);
  }

  // A survey reserves an ordinary construction project, not a completed
  // building or pre-paid stock. The existing builders transport its recipe.
  function dockProjectPlan(world,camp,people=S.members(world,camp)){
    if(!camp.formed||camp.project||people.length<4||camp.store.wood<20||
       camp.buildings.some(b=>b.type==='dock'&&!b.ruin))return null;
    const day=S.dayOf(world);
    if((camp.dockSurveyDay??-12)>day-4)return null;
    const urgentHousing=W.hallTier(camp)>=2&&people.length>=12&&
      camp.buildings.filter(b=>b.type==='house').length>=4&&S.beds(world,camp)<=people.length+2;
    if(urgentHousing)return null;
    const island=search(world,camp.p),dockWood=island.size<1200?20:31;
    if(camp.store.wood<dockWood)return null;
    camp.dockSurveyDay=day;
    const site=dockSite(world,camp);
    return site?{p:site.p,sea:site.sea,type:'dock',tier:1,progress:0,materials:false,worker:null}:null;
  }
  // Terrain tools or conquest may invalidate an in-flight port project.
  // An alternate adjacent water cell is legal; no water means no dock.
  function dockProjectValid(world,camp,project){
    if(project?.type!=='dock')return true;
    const p=project.p;
    if(!land(world,p))return false;
    if(project.shipKind!=null&&(!shipRecipe(project.shipKind)||project.upgradeFrom!=='dock'||project.repair||
      !camp.buildings.some(b=>b.type==='dock'&&b.p===p&&!b.ruin)||
      world.boats.some(b=>b.camp===camp.id&&b.dock===p&&b.kind===project.shipKind)))return false;
    if(!project.repair){
      const owner=world.zones[B.zoneAt(p)];
      if(owner&&owner!==camp.tribe)return false;
    }
    const sea=W.neighbors(p).find(q=>q===project.sea&&water(world.map,q))??W.neighbors(p).find(q=>water(world.map,q));
    if(sea==null)return false;
    project.sea=sea;
    return true;
  }
  function maritimeDay(world,camp) {
    const people=S.members(world,camp), day=S.dayOf(world);
    const island=search(world,camp.p);
    if(camp.project?.type==='dock'&&!dockProjectValid(world,camp,camp.project))B.removeBuilding(world,camp,camp.project);
    W.planDockProject(world,camp,people);
    buildFleet(world,camp);
    const boat=transports(world,camp.id);
    const dock=boat && dockFor(camp,boat);
    const realm=world.tribes[camp.tribe];
    const realmCities=world.camps.filter(c=>c.formed && c.tribe===camp.tribe).length;
    const maxCities=realm?.maxCities ?? 2;
    const minPop=island.size<1200 ? (realmCities>=3 ? 18 : realmCities>=2 ? 14 : 10) : realm?.seat===camp.id ? (realmCities>=3 ? 22 : realmCities>=2 ? 16 : 12) : 12;
    if(!world.laws.expansion || !boat || boat.stage!=='idle' || !dock || people.length<minPop || camp.store.food<people.length*3+18 ||
      realmCities>=maxCities+2 || world.scenario==='islands' && fragileOutpost(world,camp.tribe) || day-(camp.lastTrip??0)<10 || world.expeditions.some(trip=>trip.source===camp.id) ||
      Object.values(world.relations).some(pair=>war(pair)&&pair.tribes.includes(camp.tribe)))return;
    if(camp.survey && day-camp.survey.day<10)return;
    if(island.size>=1200 && camp.lastSurvey?.outcome!=='noSite' && W.frontierSite(world,island)>=0)return;
    const youngAdult=unit=>{
      const age=S.ageOf(world,unit);
      return age>=18 && age<=38 && ((unit.ageLimit??70)-age)>=20;
    };
    const candidates=people.filter(unit=>unit.id!==camp.leader && !unit.militia && youngAdult(unit) &&
      W.canTravel(unit) && !unit.attackTarget && !unit.expeditionBoat && !unit.embarked && unit.hungry<2)
      .sort((a,b)=>Number(Boolean(a.legend))-Number(Boolean(b.legend))||Number(!S.personAt(world,b.spouse)?.alive)-Number(!S.personAt(world,a.spouse)?.alive)||b.attrs[2]-a.attrs[2]||a.id-b.id);
    const size=realm?.seat===camp.id && realmCities>=2 ? 2 : Math.max(2,Math.min(4,Math.floor((people.length-4)/2)));
    const sameParents=(a,b)=>Boolean(a.parents?.length && b.parents?.length && a.parents.some(id=>b.parents.includes(id)));
    const singles=candidates.filter(u=>!S.personAt(world,u.spouse)?.alive);
    let party=null;
    for(const a of singles){
      const b=singles.find(other=>other!==a && other.card.sex!==a.card.sex && !sameParents(a,other));
      if(b){party=[a,b,...singles.filter(u=>u!==a && u!==b)].slice(0,size);break;}
    }
    if(!party){
      for(const a of candidates){
        const sp=S.personAt(world,a.spouse);
        if(sp && candidates.includes(sp) && sp.spouse===a.id){party=[a,sp,...singles].slice(0,size);break;}
      }
    }
    if(!party || party.length<2)return;
    const map=world.map, nav=search(world,dock.sea,true);
    let destination=null, best=Infinity;
    for(let i=0;i<nav.size;i++){
      const sea=nav.queue[i];
      if(nav.steps[sea]<5 || nav.steps[sea]>100)continue;
      for(const p of W.neighbors(sea)){
        if(!land(world,p) || island.steps[p]>=0 || world.zones[B.zoneAt(p)] || world.camps.some(other=>S.distance(other.p,p)<14) ||
          world.boats.some(other=>other.settlement!=null && S.distance(other.settlement,p)<14))continue;
        const inland=W.routes(map,p,6);
        const site=inland.queue.slice(0,inland.size).find(tile=>W.viableFrontier(world,tile) && inland.steps[tile]>=1 && !world.zones[B.zoneAt(tile)] && B.freeLandZonesAround(world,tile)>=3)
          ?? inland.queue.slice(0,inland.size).find(tile=>W.viableFrontier(world,tile) && inland.steps[tile]>=1 && !world.zones[B.zoneAt(tile)] && B.freeLandZonesAround(world,tile)>=2);
        if(site==null)continue;
        const freeZones=B.freeLandZonesAround(world,site);
        const value=nav.steps[sea]+inland.steps[site]*2+(freeZones>=3?0:24);
        if(value<best){best=value;destination={ p,sea,site };}
      }
      if(nav.steps[sea]>best)break;
    }
    if(!destination)return;
    if(launch(world,boat,dock,destination,party.map(unit=>unit.id),'colony',destination.site)){
      const food=party.length*3, wood=Math.min(4,camp.store.wood);
      boat.colonyFood=food;boat.colonyWood=wood;
      camp.lastTrip=day;camp.store.food-=food;camp.store.wood-=wood;
      for(const unit of party){unit.expeditionBoat=boat.id;W.order(world,unit,'travel',dock.p);}
      W.log(world,'远航',camp.name+'派 '+party.length+' 名拓荒者前往无人岛。',dock.p,party[0].id);
    }
  }

  function launch(world,boat,loading,landing,people,mode,settlement=null) {
    if(!['idle','returning'].includes(boat.stage) || !people.length || !water(world.map,loading.sea) || !water(world.map,landing.sea))return false;
    const approach=search(world,boat.p,true), route=search(world,loading.sea,true);
    if(approach.steps[loading.sea]<0 || route.steps[landing.sea]<0)return false;
    Object.assign(boat,{ loading,landing,people:[...people],mode,settlement,path:stepsTo(approach,loading.sea),
      stage:boat.p===loading.sea?'boarding':'approaching',target:landing.p,started:world.tick,revision:W.traversalRevision(world.map) });
    return true;
  }

  function armyVoyage(world,camp,destination,army,returning=false) {
    const captain=S.personAt(world,army.captain);
    const boat=transports(world,camp.id);
    const dock=boat && dockFor(camp,boat);
    if((!returning && !world.laws.armies) || !captain || !boat || !dock)return null;
    if(boat.mode==='army' && ['approaching','boarding','sailing'].includes(boat.stage))return boat;
    if(boat.mode==='colony')return null;
    const source=search(world,captain.p);
    const where=returning?bestPort(world,captain.p,search(world,boat.p,true),32):source.steps[dock.p]>=0?dock:null;
    if(!where)return null;
    const nav=search(world,where.sea,true);
    const shore=returning && nav.steps[dock.sea]>=0?dock:bestPort(world,destination.p,nav);
    if(!shore || !launch(world,boat,where,shore,army.soldiers.filter(id=>{
      const unit=S.personAt(world,id);
      return unit?.alive && !militaryPanic(world,unit) && source.steps[unit.p]>=0;
    }),'army'))return null;
    boat.armyReturning=returning;
    if (!returning){boat.targetRealm=destination.tribe;boat.targetCamp=destination.id;}
    return boat;
  }

  const visualLandings=new WeakMap();
  function confirmedLanding(world,id,started,sequence) {
    const batch=visualLandings.get(world);
    if(batch?.tick!==world.tick)return null;
    const landing=batch.byBoat.get(id);
    return landing && landing.started===started && landing.event.sequence>sequence?landing.event:null;
  }

  function redirectFortifiedLanding(world,boat,dock){
    const nav=search(world,boat.p,true),old=boat.landing?.p;
    const shore=Number.isInteger(old)?bestPort(world,old,nav,32):null;
    if(shore&&land(world,shore.p)){
      Object.assign(boat,{landing:{p:shore.p,sea:shore.sea},target:shore.p,path:stepsTo(nav,shore.sea),revision:W.traversalRevision(world.map)});
      return true;
    }
    if(turnBoatHome(world,boat,dock)){
      if(boat.mode==='army')boat.armyReturning=true;
      else if(boat.mode==='colony'){boat.colonyReturning=true;boat.settlement=null;}
      return true;
    }
    return false;
  }
  function finishVoyage(world,boat) {
    const camp=city(world,boat.camp), { landing,mode,settlement }=boat;
    if(W.fortificationHas(world.map)&&(!landing||!land(world,landing.p)||!W.neighbors(boat.p).includes(landing.p))){
      if(!redirectFortifiedLanding(world,boat,dockFor(camp,boat)))abortBoat(world,boat);
      return;
    }
    const party=boat.people.map(id=>S.personAt(world,id)).filter(unit=>unit?.alive&&unit.embarked===boat.id);
    let colony=null;
    if(mode==='colony' && world.laws.expansion && !boat.colonyReturning && settlement!=null && camp?.formed && party.length>=2 && W.viableFrontier(world,settlement) &&
      land(world,settlement) && !world.zones[B.zoneAt(settlement)] && search(world,landing.p).steps[settlement]>=0){
      colony=W.makeCamp(world,settlement,camp.tribe);
      colony.formed=true;colony.store.food=Math.max(party.length*4,boat.colonyFood??party.length*3);colony.store.wood=Math.max(10,boat.colonyWood??4);
      colony.leader=party[0].id;colony.founder=party[0].id;
    }
    const partyIds=new Set(party.map(unit=>unit.id));
    for(const unit of party){
      unit.embarked=null;unit.expeditionBoat=null;unit.p=unit.previous=landing.p;
      if(colony){
        if(unit.spouse && !partyIds.has(unit.spouse)){
          const former=S.personAt(world,unit.spouse);
          if(former && former.spouse===unit.id) former.spouse=null;
          unit.spouse=null;
        }
        resettle(world,unit,colony,landing.p);W.order(world,unit,'travel',settlement);
      }
    }
    if(colony){
      B.updateZones(world);
      W.log(world,'拓荒',party.length+' 名拓荒者跨海登陆，建立分城'+colony.name+'。',settlement,colony.leader);
    }else if(mode==='army' && party.length){
      if(camp?.army){camp.army.stage=boat.armyReturning?'return':'march';camp.army.landedDay=S.dayOf(world);}
      if(boat.armyReturning){
        W.log(world,'归港',camp.name+'的军团返回本港，'+party.length+' 人上岸。',landing.p,camp.army?.captain);
      }else{
        W.log(world,'登陆',camp.name+'的军团在海岸登陆，兵力 '+party.length+'。',landing.p,camp.army?.captain);
        let batch=visualLandings.get(world);
        if(batch?.tick!==world.tick)visualLandings.set(world,batch={tick:world.tick,byBoat:new Map()});
        batch.byBoat.set(boat.id,{started:boat.started,event:world.events[0]});
      }
    }else if(party.length){
      if(boat.colonyReturning)refundColony(camp,boat);
      for(const unit of party){
        resetOrders(world,unit);
        // A lost colony berth leaves settlers ashore to establish or join a settlement normally.
        if(search(world,landing.p).steps[camp?.p]<0)W.moveMember(world,unit,null);
      }
    }
    abortBoat(world,boat);
  }

  function armyVoyageEnded(world,boat) {
    const camp=city(world,boat.camp);
    if(!world.laws.armies || !camp?.formed)return true;
    if(boat.targetRealm==null)return false;
    if(!enemies(world,camp.tribe,boat.targetRealm))return true;
    // Existing v13 files stored the order on the regiment, not on the ship.
    const siteId=boat.targetCamp ?? camp.army?.target;
    if(siteId==null)return false;
    const site=city(world,siteId);
    return !site?.formed || site.tribe!==boat.targetRealm;
  }

  // Boarding is a local land approach, not an arbitrary shortcut within
  // a continent. A radius-two candidate can reach the quay within four
  // orthogonal walkable steps (small detours allowed).
  function boardingReach(world,at,faction) {
    const seen=new Set();
    const allowed=p=>S.isWalkable(world.map,p)&&!W.militaryWallBlocks(world,p,faction);
    if(!allowed(at))return seen;
    seen.add(at);let edge=[at];
    for(let depth=0;depth<4&&edge.length;depth++){
      const next=[];
      for(const p of edge)for(const q of W.neighbors(p)){
        if(seen.has(q)||!allowed(q))continue;
        seen.add(q);next.push(q);
      }
      edge=next;
    }
    return seen;
  }

  function boatsTick(world) {
    if(!world.laws.expansion && world.boats.some(boat=>boat.mode==='colony'))cancelColonization(world);
    const busy=new Set();
    for(const boat of [...world.boats]){
      boat.previous=boat.p;
      const camp=city(world,boat.camp);
      if (!boat.kind) normalizeBoat(boat,camp);
      const dock=dockFor(camp,boat);
      if(!dock || !water(world.map,boat.p) || !water(world.map,dock.sea)){
        damageBoat(world,boat,boat.hp,'码头或航道失效');
        continue;
      }
      boat.ownerTribe=camp.tribe;
      if (boat.kind!=='transport') {
        commercialTick(world,boat,camp,dock);
        continue;
      }
      // Without embarked survivors this is an empty hull, not an active expedition.
      if(boat.mode==='army' && boat.stage==='sailing' && !boat.people.some(id=>{
        const unit=S.personAt(world,id);
        return unit?.alive && unit.embarked===boat.id;
      }))abortBoat(world,boat);
      if (boat.mode==='army' && !boat.armyReturning && armyVoyageEnded(world,boat)) {
        if (boat.stage==='sailing' && turnBoatHome(world,boat,dock)) boat.armyReturning=true;
        else abortBoat(world,boat);
      }
      if(boat.stage==='idle' && boat.p!==dock.sea && water(world.map,dock.sea)){
        const home=search(world,boat.p,true);
        if(home.steps[dock.sea]>=0){
          boat.path=stepsTo(home,dock.sea);boat.stage='returning';boat.revision=W.traversalRevision(world.map);
        }
      }
      if(boat.stage==='sailing'&&W.fortificationHas(world.map)&&boat.landing&&!land(world,boat.landing.p)){
        if(!redirectFortifiedLanding(world,boat,dock))abortBoat(world,boat);
        continue;
      }
      if(boat.revision!==W.traversalRevision(world.map) && boat.stage!=='idle'){
        const sea=boat.stage==='returning'?dock.sea:boat.stage==='sailing'?boat.landing.sea:boat.loading.sea;
        const nav=search(world,boat.p,true);
        if(nav.steps[sea]<0 || boat.landing && !land(world,boat.landing.p) || boat.loading && !land(world,boat.loading.p)){
          abortBoat(world,boat);continue;
        }
        boat.path=stepsTo(nav,sea);boat.revision=W.traversalRevision(world.map);
      }
      if(boat.stage==='approaching' || boat.stage==='sailing' || boat.stage==='returning'){
        if(boat.path.length)boat.p=boat.path.shift();
        if(!boat.path.length){
          if(boat.stage==='sailing'){finishVoyage(world,boat);continue;}
          boat.stage=boat.stage==='approaching'?'boarding':'idle';
        }
      }
      if(boat.stage==='boarding'){
        // A nearby silhouette across a water channel is not on the boarding
        // shore. Keep same-city soldiers on the roster; require actual land
        // connection at the time of boarding (after terrain/ownership edits).
        boat.people=boat.people.filter(id=>{
          const unit=S.personAt(world,id);
          return unit?.alive && (boat.mode!=='army' || unit.camp===camp.id &&
            (boat.armyReturning || unit.militia && camp.army?.soldiers.includes(id)) && !militaryPanic(world,unit));
        });
        const reach=boardingReach(world,boat.loading.p,camp.tribe);
        const ready=boat.people.map(id=>S.personAt(world,id)).filter(unit=>
          nearby(world,unit,boat.loading.p,2) && reach.has(unit.p) &&
          (boat.mode!=='army' || !unit.attackTarget && !unit.guard && !unit.trip && !unit.quarrel && !militaryPanic(world,unit)));
        const captain=camp.army?.captain;
        const wait=world.tick-boat.started;
        const enough=boat.mode==='army'
          ? ready.some(unit=>unit.id===captain) && (ready.length>=Math.ceil(boat.people.length*.70) || wait>=S.DAY*12)
          : ready.length>0 && ready.length===boat.people.length;
        if(enough){
          boat.people=ready.map(unit=>unit.id);
          const nav=search(world,boat.p,true);
          if(nav.steps[boat.landing.sea]<0){abortBoat(world,boat);continue;}
          for(const unit of ready){resetOrders(world,unit);unit.embarked=boat.id;if(boat.mode==='colony')unit.expeditionBoat=boat.id;}
          boat.path=stepsTo(nav,boat.landing.sea);boat.stage='sailing';
        }else if(!boat.people.length || world.tick-boat.started>S.DAY*18){abortBoat(world,boat);continue;}
      }
      if(boat.stage==='sailing')for(const id of boat.people){
        const unit=S.personAt(world,id);
        if(unit?.alive && unit.embarked===boat.id){unit.p=boat.p;busy.add(id);}
      }
    }
    return busy;
  }

  function chooseTarget(world,camp,army,hostiles) {
    const current=city(world,army.target);
    const retaining=current?.formed && hostiles.includes(current.tribe);
    const boat=transports(world,camp.id);
    // Active crossings are validated by the fleet; never cancel passengers here.
    if(retaining && boat?.mode==='army' && !boat.armyReturning
      && ['approaching','boarding','sailing'].includes(boat.stage))return current;
    const targets=world.camps.filter(other=>other.formed && hostiles.includes(other.tribe));
    const reachable=search(world,camp.p), dock=boat && dockFor(camp,boat);
    if(retaining && reachable.steps[current.p]>=0)return current;
    const naval=dock && reachable.steps[dock.p]>=0 && water(world.map,dock.sea)
      ?search(world,dock.sea,true):null;
    const ranked=[];
    for(const target of targets){
      const steps=reachable.steps[target.p], sea=steps<0 && naval?bestPort(world,target.p,naval):null;
      if(steps<0 && !sea)continue;
      if(retaining && current===target)return current;
      let value=steps>=0?steps:naval.steps[sea.sea]*.72+sea.distance+14;
      if(army.tactic==='flank'){
        value+=(target.army?.soldiers.length??0)*3+siegeTowers(target).length*13;
        if(world.tribes[target.tribe].seat!==target.id)value-=12;
        if(sea)value-=10;
      }else if(army.tactic==='rush' && world.tribes[target.tribe].seat===target.id)value-=9;
      ranked.push([target,value]);
    }
    ranked.sort((a,b)=>a[1]-b[1]||a[0].id-b[0].id);
    army.flankPoint=null;
    return ranked[0]?.[0]??null;
  }

  function sideRoute(world,home,target) {
    const origin=search(world,home.p), enemy=search(world,target.p);
    const dx=S.xOf(target.p)-S.xOf(home.p),dy=S.yOf(target.p)-S.yOf(home.p), norm=Math.max(1,Math.hypot(dx,dy));
    const waypoints=[];
    for(const direction of [1,-1])for(const width of [8,13]){
      const x=Math.round(S.xOf(target.p)-dy/norm*width*direction), y=Math.round(S.yOf(target.p)+dx/norm*width*direction);
      if(x<0||y<0||x>=S.WIDTH||y>=S.HEIGHT)continue;
      const tile=B.nearestLand(world,S.index(x,y));
      if(land(world,tile) && origin.steps[tile]>=0 && enemy.steps[tile]>=0)
        waypoints.push([tile,origin.steps[tile]*.65+enemy.steps[tile]]);
    }
    return waypoints.sort((a,b)=>a[1]-b[1])[0]?.[0] ?? -1;
  }

  function reachableSiegeTower(camp,steps){
    // Select the first actual reachable obstacle on the army's route, not the
    // first tower in the town's construction history. Stable tile tie-break.
    let best=null, cost=Infinity;
    for(const tower of siegeTowers(camp)){
      const d=steps[tower.p];
      if(d>=0 && (d<cost || d===cost && tower.p<best)){
        best=tower.p;cost=d;
      }
    }
    return best;
  }

  // A wounded captain stays on the roster. Use the front-line member's
  // position to finish a land flanking order while the captain withdraws.
  function flankReference(world,captain,soldiers,point,target,route){
    if(canContestCity(world,captain))return captain;
    const withdrawing=captain.task?.type==='withdraw'||world.warState?.actors?.['p:'+captain.id]?.retreat;
    if(!withdrawing)return captain;
    let front=null, best=Infinity;
    for(const unit of soldiers){
      if(unit===captain || !unit.alive || unit.attackTarget || unit.guard || unit.expeditionBoat ||
         !canContestCity(world,unit) || route.steps[unit.p]<0)continue;
      const distance=Math.min(S.distance(unit.p,point)-2,S.distance(unit.p,target.p)-4);
      if(distance<best || distance===best && unit.id<front?.id){front=unit;best=distance;}
    }
    return front??captain;
  }

  // The last resolved actual battle snapshot is sufficient to identify
  // nearby fighting soldiers when the living commander has begun withdrawing.
  // HP alone is not withdrawal: a loyal low-HP defender who stays is untouched.
  function retreatHandoverContext(world,camp,army,captain){
    const saved=world.warState?.actors;
    if(!saved)return null;
    const members=new Map();
    const pos=p=>({x:S.xOf(p)+.5,y:S.yOf(p)+.5});
    const actual=(person,model)=>model&&Number.isFinite(model.x)&&Number.isFinite(model.y)&&
      model.x>=0&&model.y>=0&&model.x<S.WIDTH&&model.y<S.HEIGHT&&
      S.index(Math.floor(model.x),Math.floor(model.y))===person.p;
    for(const id of army.soldiers){
      const u=S.personAt(world,id),a=saved['p:'+id];
      if(!u?.alive||!actual(u,a)||a.treeFight||!(u.inCombat||a.wasEngaged))continue;
      members.set(id,{p:u.p,x:a.x,y:a.y,hp:u.hp,maxHp:u.maxHp,retreat:Boolean(a.retreat),field:true});
    }
    if(!members.size)return null;
    const model=saved['p:'+captain.id],at=actual(captain,model)?model:pos(captain.p);
    return {p:captain.p,x:at.x,y:at.y,members};
  }

  // Without a field commander, surviving land troops can physically fall
  // back to their own muster. This is a fallback route, not a new command
  // issued by the dead or wounded captain; manual/shelter/sea tasks keep
  // their existing priorities and disconnected troops are not teleported.
  function returnUncommanded(world,camp,army,people,missions){
    const home=search(world,camp.p),troops=new Set(army.soldiers);
    for(const unit of people){
      if(!troops.has(unit.id)||!unit.alive||!unit.militia||!adult(world,unit)||
         unit.embarked||unit.expeditionBoat||unit.trip||unit.guard||unit.quarrel||unit.attackTarget||
         militaryPanic(world,unit)||world.map.tiles[unit.p]===S.T.shallow||home.steps[unit.p]<0)continue;
      missions.set(unit.id,{goal:camp.p,camp,assault:false,army:true,leash:3,tactic:'standard',uncommanded:true});
    }
  }

  // The roster is not the muster. A person cannot count toward departure
  // merely because their tile is near the city: guard/manual tasks, indoor
  // recovery, open water, disconnected banks and an absent commander do not
  // provide a ready formation. Use the same predicate for the city panel.
  function musterStatus(world,camp,homeland=search(world,camp.p)){
    const army=camp?.army;
    if(!army)return null;
    const ready=unit=>Boolean(unit?.alive&&unit.hp>unit.maxHp*.35&&unit.camp===camp.id&&unit.militia&&
      adult(world,unit)&&!unit.embarked&&!unit.expeditionBoat&&!unit.trip&&!unit.guard&&!unit.quarrel&&
      !unit.attackTarget&&unit.insideBuilding==null&&!militaryPanic(world,unit)&&
      !['withdraw','flee'].includes(unit.task?.type)&&!world.warState?.actors?.['p:'+unit.id]?.retreat&&
      W.safeWalk(world.map,unit.p)&&homeland.steps[unit.p]>=0&&nearby(world,unit,camp.p,6));
    const ids=[...new Set(army.soldiers)].filter(id=>ready(S.personAt(world,id)));
    const required=Math.max(1,Math.ceil(army.max*.70));
    const captainReady=ids.includes(army.captain);
    const elapsed=army.musterSince!=null&&S.dayOf(world)-army.musterSince>=12;
    const regrouping=army.regroupUntil!=null;
    return {ids,ready:ids.length,required,captainReady,elapsed,regrouping,
      regroupRemaining:regrouping?Math.max(0,army.regroupUntil-world.tick):0,
      canDepart:captainReady&&(regrouping?army.regroupUntil<=world.tick&&ids.length>=required:
        ids.length>=required||elapsed&&ids.length>0)};
  }

  function armyOrders(world,missions,byCamp,warSides) {
    const camps=world.camps.filter(camp=>{
      if(!camp.formed || !camp.army)return false;
      const army=camp.army;
      if(!army.soldiers.some(id=>S.personAt(world,id)?.alive)){
        if(army.soldiers.length || army.captain!=null || army.target!=null || army.stage!=='patrol')resetEmptyArmy(army);
        return false;
      }
      return Boolean(army.captain)||army.stage==='muster'&&army.regroupUntil!=null;
    });
    const troopByTribe=new Map();
    for(const camp of camps){
      const troops=camp.army.soldiers.map(id=>S.personAt(world,id)).filter(unit=>unit?.alive && !unit.embarked);
      if(!troopByTribe.has(camp.tribe))troopByTribe.set(camp.tribe,[]);
      troopByTribe.get(camp.tribe).push(...troops);
    }
    for(const camp of camps){
      const army=camp.army;let captain=S.personAt(world,army.captain);
      if(!captain?.alive&&army.captain==null&&army.stage==='muster'&&army.regroupUntil!=null){
        delete army.battleCommand;
        returnUncommanded(world,camp,army,byCamp.get(camp.id)??[],missions);
        continue;
      }
      if(!captain?.alive||militaryPanic(world,captain)){delete army.battleCommand;delete army.regroupUntil;delete army.sortieStrength;continue;}
      const soldiers=(byCamp.get(camp.id)??[]).filter(unit=>army.soldiers.includes(unit.id) && !unit.trip && !unit.quarrel && !militaryPanic(world,unit));
      const hostiles=warSides ? [...(warSides.get(camp.tribe) ?? [])] :
        Object.values(world.relations).filter(pair=>war(pair)&&pair.tribes.includes(camp.tribe))
          .map(pair=>pair.tribes.find(id=>id!==camp.tribe));
      const fleet=world.boats.find(boat=>boat.camp===camp.id && boat.mode==='army');
      let commandUnavailable=false;
      if(!fleet&&world.laws.armies&&hostiles.length&&['march','besiege','defend'].includes(army.stage)&&
         !captain.embarked&&!captain.attackTarget&&(captain.task?.type==='withdraw'||captain.task?.type==='flee'||
         world.warState?.actors?.['p:'+captain.id]?.retreat)){
        const context=retreatHandoverContext(world,camp,army,captain);
        commandUnavailable=true;
        if(context){
          const next=fieldCaptain(world,camp,army,context);
          if(next&&next.person!==captain){
            const previous=captain;captain=next.person;army.captain=captain.id;army.tactic=tacticsOf(captain);
            delete army.battleCommand;commandUnavailable=false;
            const target=city(world,army.target),enemy=target?.formed&&hostiles.includes(target.tribe)?target.tribe:hostiles.length===1?hostiles[0]:null;
            W.log(world,'接旗',previous.card.name+'撤离前线，'+captain.card.name+'接过'+camp.name+'军旗。',next.actor.p,captain.id,false,
              enemy!=null?defenseWarRecord(world,camp.tribe,enemy):null);
          }
        }
        if(commandUnavailable){
          delete army.battleCommand;
          if(B.landConnected(world,captain.p,camp.p)){
            const target=city(world,army.target),enemy=target?.formed&&hostiles.includes(target.tribe)?target.tribe:hostiles.length===1?hostiles[0]:null;
            army.captain=null;army.tactic='standard';army.stage='muster';
            army.regroupUntil=world.tick+S.DAY*2;army.musterSince=S.dayOf(world);army.flankPoint=null;
            const departure=captain.hp<captain.maxHp*.45?'伤退':'脱离前线';
            W.log(world,'军旗失落',captain.card.name+departure+'，附近无人能接旗，'+camp.name+'军团暂归营整军。',captain.p,null,false,
              enemy!=null?defenseWarRecord(world,camp.tribe,enemy):null);
            returnUncommanded(world,camp,army,byCamp.get(camp.id)??[],missions);
            continue;
          }
        }
      }
      const target=world.laws.armies && hostiles.length?chooseTarget(world,camp,army,hostiles):null;
      const defending=hostiles.some(id=>troopByTribe.get(id)?.some(unit=>canContestCity(world,unit) &&
        nearby(world,unit,camp.p,8) && B.landConnected(world,camp.p,unit.p)));
      // Finish the encounter already at the enemy seat instead of making two armies swap homes again.
      const pressing=target && ['march','besiege'].includes(army.stage) && nearby(world,captain,target.p,10);
      const tactic=TACTICS[army.tactic]??TACTICS.standard;
      army.target=target?.id??null;
      let goal=camp.p, assault=false, follow=false, leash=9, anchored=false, activeBoat=fleet, siege=null;
      if(fleet?.stage==='sailing'){
        delete army.battleCommand;delete army.regroupUntil;delete army.sortieStrength;
        army.stage='sailing';
        for(const unit of soldiers){
          if(unit.embarked) continue;
          const step=W.neighbors(unit.p).find(p=>land(world,p));
          if(step!=null && unit.p===unit.previous && (!unit.task || unit.task.target===unit.p)) W.order(world,unit,'patrol',step);
        }
        continue;
      }
      const homeland=search(world,camp.p);
      const overseas=homeland.steps[captain.p]<0;
      if(overseas){
        delete army.regroupUntil;delete army.sortieStrength;
        const shore=search(world,captain.p);
        const local=world.laws.armies && (target && shore.steps[target.p]>=0 ? target : world.camps
          .filter(site=>site.formed && hostiles.includes(site.tribe) && shore.steps[site.p]>=0)
          .sort((a,b)=>shore.steps[a.p]-shore.steps[b.p] || a.id-b.id)[0]);
        if(local){
          if(activeBoat)abortBoat(world,activeBoat);
          activeBoat=null;
          army.target=local.id;
          siege=reachableSiegeTower(local,shore.steps);
          goal=siege ?? local.p;
          army.stage=S.distance(captain.p,goal)<=7?'besiege':'march';
          assault=follow=true;
        }else{
          activeBoat=armyVoyage(world,camp,camp,army,true);
          army.stage='return';
          if(!activeBoat){
            goal=shore.queue[Math.min(shore.size-1,1+Math.floor(world.tick/8)%Math.min(shore.size,12))];
            follow=true;
          }
        }
      }else if(defending && !pressing){
        delete army.regroupUntil;delete army.sortieStrength;
        if(activeBoat)abortBoat(world,activeBoat);
        activeBoat=null;
        army.stage='defend';
      }else if(!target){
        delete army.regroupUntil;delete army.sortieStrength;
        if(activeBoat)abortBoat(world,activeBoat);
        activeBoat=null;
        army.stage=postwarArmyStage(world,camp,army,soldiers);
      }else{
        // A commander can deliberately pull a genuinely disrupted land
        // regiment back to the existing muster positions. Count actual
        // withdrawals/desertion or missing sortie personnel, not simply HP.
        const withdrawing=unit=>unit.task?.type==='withdraw';
        const landAssault=!fleet && homeland.steps[target.p]>=0;
        if(!landAssault){delete army.regroupUntil;delete army.sortieStrength;}
        const enrolled=army.soldiers.map(id=>S.personAt(world,id)).filter(u=>u?.alive&&u.camp===camp.id&&u.militia);
        if(army.regroupUntil!=null&&army.regroupUntil<=world.tick){
          // The deadline is a minimum regrouping period, not a command to
          // turn around mid-route. Only physically returned ready troops
          // satisfy the existing muster quorum.
          const returned=musterStatus(world,camp,homeland);
          if(returned.captainReady&&returned.ready>=returned.required)delete army.regroupUntil;
        }
        const marching=['march','besiege'].includes(army.stage);
        if(landAssault&&marching&&(!Number.isInteger(army.sortieStrength)||army.sortieStrength<enrolled.length))army.sortieStrength=enrolled.length;
        const missing=Math.max(0,(army.sortieStrength??enrolled.length)-enrolled.length);
        const withdrawn=enrolled.filter(u=>withdrawing(u)||militaryPanic(world,u)||
          world.warState?.actors?.['p:'+u.id]?.retreat).length;
        const unavailable=missing+withdrawn;
        const traits=captain.card.temper;
        const patience=(army.tactic==='rush'?.65:army.tactic==='fortify'?.45:.50)+
          (traits.includes('好战')?.05:0)-(traits.includes('谨慎')||traits.includes('沉着')||captain.attrs[3]>=10?.05:0);
        const starting=Math.max(army.sortieStrength??0,enrolled.length);
        let threat=null;
        if(landAssault&&marching&&!defending&&!army.regroupUntil&&starting>=3&&unavailable>=2&&unavailable/starting>=patience&&
          !captain.attackTarget&&!captain.embarked&&!['withdraw','flee'].includes(captain.task?.type)&&
          !world.warState?.actors?.['p:'+captain.id]?.retreat&&S.distance(captain.p,camp.p)>6&&
          soldiers.some(u=>u!==captain&&canContestCity(world,u)&&!u.guard&&!u.attackTarget&&!u.expeditionBoat&&nearby(world,u,captain.p,8)&&B.landConnected(world,u.p,captain.p))){
          threat=hostiles.find(id=>troopByTribe.get(id)?.some(u=>canContestCity(world,u)&&
            nearby(world,u,captain.p,8)&&B.landConnected(world,u.p,captain.p)))??null;
        }
        if(threat!=null){
          army.regroupUntil=world.tick+S.DAY*2;
          army.stage='muster';army.musterSince=S.dayOf(world);army.flankPoint=null;
          W.log(world,'整军撤退',captain.card.name+'见部队 '+unavailable+'/'+starting+' 人已撤或离散，下令有序撤回'+camp.name+'整军。',captain.p,captain.id,false,defenseWarRecord(world,camp.tribe,threat));
        }
        const regrouping=landAssault&&army.regroupUntil!=null;
        if(landAssault && ['march','besiege'].includes(army.stage) &&
            soldiers.length>0 && soldiers.length===army.soldiers.filter(id=>!militaryPanic(world,S.personAt(world,id))).length &&
            soldiers.every(unit=>unit.alive && unit.militia && !unit.embarked &&
              !unit.attackTarget && homeland.steps[unit.p]>=0 && withdrawing(unit))){
          army.stage='muster';
          army.musterSince=S.dayOf(world);
        }
        if(!['march','boarding','sailing','besiege','escort'].includes(army.stage)){
          const day=S.dayOf(world);
          if(army.stage!=='muster')army.musterSince=day;
          army.stage='muster';
          army.musterSince??=day;
          const gathered=musterStatus(world,camp,homeland);
          if(!regrouping && gathered.canDepart){
            army.stage='march';army.departed=day;army.flankPoint=null;army.sortieStrength=enrolled.length;
          }
        }
        if(army.stage!=='muster'){
          if(search(world,target.p).steps[captain.p]<0){
            activeBoat=armyVoyage(world,camp,target,army);
            army.stage=activeBoat?'boarding':'muster';
          }else{
            army.stage='march';assault=true;follow=true;
            siege=reachableSiegeTower(target,search(world,captain.p).steps);
            goal=siege??target.p;
            if(army.tactic==='fortify'){
              const engineer=byCamp.get(camp.id)?.find(unit=>unit.card.abilities?.some(id=>id==='cannon'||id==='frost') && !unit.embarked);
              const construction=camp.project && ['cannon','frost'].includes(camp.project.type)?camp.project:null;
              if(engineer && construction && S.dayOf(world)-(army.departed??0)<8){
                army.stage='escort';goal=construction.p;leash=4;anchored=true;
              }
            }else if(army.tactic==='flank'){
              army.flankPoint??=sideRoute(world,camp,target);
              const front=army.flankPoint>=0?flankReference(world,captain,soldiers,army.flankPoint,target,search(world,target.p)):captain;
              if(army.flankPoint>=0 && S.distance(front.p,army.flankPoint)>2 && S.distance(front.p,target.p)>4){
                goal=army.flankPoint;leash=3;anchored=true;
              }else army.flankPoint=-1;
            }
            if(!anchored && S.distance(captain.p,goal)<=7)army.stage='besiege';
          }
        }
      }
      if(activeBoat && ['approaching','boarding'].includes(activeBoat.stage)){
        goal=activeBoat.loading.p;follow=false;assault=false;
        leash=activeBoat.stage==='approaching'?2:0;
        anchored=activeBoat.stage!=='approaching';
      }
      if(army.stage==='patrol'){delete army.battleCommand;continue;}
      const boarding=activeBoat && ['approaching','boarding'].includes(activeBoat.stage);
      // A real commander decides an order for this regiment, not every
      // individual independently. A last stand is exceptional: an actual
      // hostile regiment must be occupying the capital, with its commander
      // present, alive and still defending. No save or card-pool changes.
      let command=null;
      if(!boarding && hostiles.length&&!commandUnavailable){
        if(army.stage==='muster'&&army.regroupUntil!=null)command='regroup';
        else if(army.stage==='defend'){
          const traits=captain.card.temper;
          const holdCapital=defending && world.tribes[camp.tribe]?.seat===camp.id &&
            camp.capture>0 && hostiles.includes(camp.captureBy) && captain.hp>0 &&
            captain.attrs[5]>=8 && traits.some(t=>['忠诚','勇敢','坚忍'].includes(t)) &&
            !captain.embarked && !['withdraw','flee'].includes(captain.task?.type) &&
            !world.warState?.actors?.['p:'+captain.id]?.retreat &&
            nearby(world,captain,camp.p,8) && B.landConnected(world,captain.p,camp.p);
          command=holdCapital?'lastStand':'hold';
        }else if(['march','besiege'].includes(army.stage)){
          command=army.tactic==='rush'?'press':army.tactic==='flank'?'flank':'advance';
        }
      }
      if(command)army.battleCommand=command;else delete army.battleCommand;
      const flow=search(world,goal);
      const rosterTotal = Math.max(1, soldiers.length);
      for(let idx = 0; idx < soldiers.length; idx++){
        const unit = soldiers[idx];
        if(world.map.tiles[unit.p]===S.T.shallow)continue;
        if(unit.attackTarget || unit.embarked || unit.guard || army.stage==='escort' && camp.project?.worker===unit.id)continue;
        if(army.stage==='return' && nearby(world,unit,camp.p,6) && !activeBoat)continue;
        const leader=unit.id===army.captain;
        if(defending && (overseas || pressing && nearby(world,unit,camp.p,8)) && homeland.steps[unit.p]>=0) {
          const defSlot = leader ? camp.p : W.ringSlot(world, camp.p, idx, rosterTotal, 1, 3);
          const defGoal = homeland.steps[defSlot] >= 0 ? defSlot : camp.p;
          missions.set(unit.id,{goal:defGoal,camp,assault:false,army:true,leash:9,tactic:army.tactic,battleCommand:command});
          continue;
        }
        if(boarding && !activeBoat.people.includes(unit.id) || flow.steps[unit.p]<0) continue;
        let unitGoal = goal;
        if (!boarding && !leader && !assault) {
          const slot = W.ringSlot(world, goal, idx, rosterTotal, 1, 3);
          if (flow.steps[slot] >= 0) unitGoal = slot;
        }
        missions.set(unit.id,{ goal:unitGoal,camp,assault,siege:assault && goal===siege?siege:null,army:true,captain:leader,anchor:follow && !leader?captain.id:null,
          pace:leader && follow?tactic.pace:1, hold:anchored, boarding:Boolean(boarding),
          leash:army.stage==='muster'?3:leash, tactic:army.tactic,battleCommand:command });
      }
    }
  }

  function daily(world) {
    const day=S.dayOf(world);
    for(const camp of world.camps)if(camp.formed && ((day+camp.id)%3===0 || !camp.maritimeInit)){
      camp.maritimeInit=true;
      maritimeDay(world,camp);
    }
    politicsDay(world);
  }

  function overview(world) {
    const countries = new Map();
    for(const camp of world.camps)if(camp.formed){
      const realm=world.tribes[camp.tribe];
      if(!realm)continue;
      const row=countries.get(camp.tribe)??{ id:camp.tribe,name:name(world,camp.tribe),capital:realm.seat,
        king:ruler(world,camp.tribe),cities:0,population:0,soldiers:0,wars:[],allies:[],strength:0 };
      row.cities++;row.population+=S.members(world,camp).length;row.soldiers+=camp.army?.soldiers.length??0;
      row.strength+=8+S.members(world,camp).length+(camp.army?.soldiers.length??0)*3+siegeTowers(camp).length*5+realm.level;
      countries.set(camp.tribe,row);
    }
    for(const [id,row] of [...countries.entries()]) if(row.population<=0) countries.delete(id);
    for(const row of countries.values()){
      row.wars=[...countries.values()].filter(other=>enemies(world,row.id,other.id)).map(other=>other.name);
      row.allies=[...countries.values()].filter(other=>other.id!==row.id && world.tribes[row.id].alliance &&
        world.tribes[row.id].alliance===world.tribes[other.id].alliance).map(other=>other.name);
    }
    return [...countries.values()].sort((a,b)=>b.strength-a.strength||a.id-b.id);
  }

  function office(world,unit){
    const camp=city(world,unit.camp);
    if(!unit.alive)return '已逝';
    if(camp?.leader===unit.id)return world.tribes[camp.tribe]?.seat===camp.id?'国王':'城主';
    if(camp?.army?.captain===unit.id)return '将军';
    return unit.militia?'士兵':'平民';
  }

  function evacuate(world,camp,formerTribe=camp.tribe) {
    const own=world.tribes[formerTribe], eligible=world.camps.filter(site=>{
      const realm=world.tribes[site.tribe];
      const relation=world.relations[keyFor(formerTribe,site.tribe)];
      return site!==camp && site.formed && S.members(world,site).length>=2 && !besieged(world,site) &&
        (site.tribe===formerTribe || own?.alliance && own.alliance===realm?.alliance ||
          relation?.peaceful>=10 && !war(relation));
    });
    if(!eligible.length)return 0;
    const route=search(world,camp.p).steps;
    const dest=eligible.filter(site=>route[site.p]>=0 && route[site.p]<=52)
      .sort((a,b)=>route[a.p]-route[b.p]||a.id-b.id)[0];
    if(!dest)return 0;
    const home=S.members(world,camp), refugees=home.filter(u=>adult(world,u)&&!u.militia&&!u.embarked&&!u.trip&&!u.expeditionBoat&&
      !u.guard&&!u.attackTarget&&!u.inCombat&&u.id!==camp.leader&&camp.project?.worker!==u.id&&u.task?.type!=='join');
    let moved=0;
    for(const unit of refugees.slice(0,Math.min(4,Math.max(0,home.length-2)))){
      if(W.order(world,unit,'join',dest.p,{site:dest.id})){
        moved++;
      }
    }
    if(moved)W.log(world,'迁居',camp.name+'的'+moved+'名幸存者开始撤往'+dest.name+'。',camp.p);
    return moved;
  }

  function validDevelopment(state) {
    const id=n=>Number.isSafeInteger(n)&&n>0;
    const time=n=>Number.isSafeInteger(n)&&n>=0;
    const record=value=>value && typeof value==='object' && !Array.isArray(value);
    const trace=value=>record(value)&&id(value.unit)&&typeof value.name==='string'&&time(value.tick)&&value.tick<=state.tick;
    if(!record(state.clans) || !id(state.nextClan) || !id(state.nextGear))return false;
    if(!Object.entries(state.clans).every(([key,c])=>record(c)&&String(c.id)===key&&id(c.id)&&c.id<state.nextClan&&
      id(c.founderId)&&id(c.originTribe)&&time(c.founded)&&c.founded<=S.dayOf(state)&&Number.isInteger(c.color)&&
      c.color>=0&&c.color<S.realmColors.length&&typeof c.name==='string'))return false;
    const itemIds=new Set();
    const item=(value,bySlot)=> {
      if(!record(value)||!id(value.id)||value.id>=state.nextGear||itemIds.has(value.id)||
        !slots.includes(value.slot)||bySlot&&value.slot!==bySlot||!Object.hasOwn(materials,value.material)||
        !qualities.includes(value.quality)||!Number.isInteger(value.power)||value.power<1||value.power>19||
        typeof value.name!=='string'||typeof value.kind!=='string'||typeof value.relic!=='boolean'||
        !time(value.kills)||!(value.relic?trace(value.origin):value.origin===null)||
        !Array.isArray(value.owners)||value.owners.length>32||!value.owners.every(trace))return false;
      itemIds.add(value.id);
      return true;
    };
    return state.units.every(u=>Number.isInteger(u.level)&&u.level>=1&&u.level<=limit&&time(u.xp)&&
      (u.level===limit?u.xp===0:u.xp<xpToNext(u.level))&&record(u.gear)&&
      slots.every(slot=>u.gear[slot]===null||item(u.gear[slot],slot))&&
      (u.clan===null||id(u.clan)&&Object.hasOwn(state.clans,u.clan))) &&
      state.camps.every(c=>Array.isArray(c.armory)&&c.armory.length<=12&&c.armory.every(value=>item(value))) &&
      Object.values(state.tribes).every(t=>t.royalClan==null||id(t.royalClan)&&Object.hasOwn(state.clans,t.royalClan));
  }

  function validState(state,position,version=11){
    const integer=id=>Number.isSafeInteger(id)&&id>0;
    const roster=ids=>Array.isArray(ids)&&ids.every(integer)&&new Set(ids).size===ids.length;
    const boatStages=['idle','approaching','boarding','sailing','returning','fishing'];
    const port=value=>value && position(value.p) && position(value.sea);
    return state.plots && typeof state.plots==='object' && !Array.isArray(state.plots) &&
      Object.values(state.tribes).every(realm=>realm && (!Object.hasOwn(realm,'colorIndex') ||
        Number.isInteger(realm.colorIndex) && realm.colorIndex>=0 && realm.colorIndex<S.realmColors.length)) &&
      Object.values(state.plots).every(plan=>plan && Object.hasOwn(PLOTS,plan.type) && integer(plan.tribe) &&
        integer(plan.target) && position(plan.p) && Number.isInteger(plan.start) && plan.end>plan.start) &&
      state.camps.every(camp=>Number.isFinite(camp.capture)&&camp.capture>=0&&camp.capture<=100&&
        (camp.captureBy==null||integer(camp.captureBy)) && Number.isFinite(camp.loyalty) && (!camp.army ||
          roster(camp.army.soldiers)&&Number.isInteger(camp.army.max)&&camp.army.max>=0&&
          (camp.army.captain==null||camp.army.soldiers.includes(camp.army.captain)))) &&
      state.boats.every(boat=>boat && integer(boat.id)&&integer(boat.camp)&&position(boat.p)&&position(boat.previous)&&
        (boat.targetCamp==null || Number.isSafeInteger(boat.targetCamp) && boat.targetCamp>0)&&
          roster(boat.passengers ?? boat.people)&&boatStages.includes(boat.stage)&&Array.isArray(boat.path)&&boat.path.every(position)&&
        (version<12 || Object.hasOwn(boatSpecs,boat.kind) && Number.isFinite(boat.hp) && boat.hp>0 &&
          Number.isFinite(boat.maxHp) && boat.hp<=boat.maxHp && Number.isInteger(boat.ownerTribe) && boat.ownerTribe>=0 &&
          (boat.dock==null || position(boat.dock))) &&
        (boat.kind && boat.kind!=='transport' || ['idle','returning'].includes(boat.stage)||port(boat.loading)&&port(boat.landing)));
  }

  root.ShanheKingdoms = { militaryPanic,regimentDisengaging,dockProjectPlan,dockProjectValid,shipRecipe,shipProjectPlan,launchShip,TACTICS,TITLES,PLOTS,war,enemies,keyFor,name,office,overview,cardFields,tacticsOf,
    recruit,onDeath,pickCapital,replaceCapital,gainXP,xpToNext,materials,foundRelic,inheritEquipment,inheritClan,succession,developmentDay,evacuate,capture,transfer,loyalty,canRebel,besieged,plot,plotLeader,pruneExtinctRealms,politicsDay,startWar,peace,revolt,daily,
    defenseWarRecord,armyContestingTarget,musterStatus,armyOrders,armyVoyageEnded,confirmedLanding,boatsTick,landContact,seaContact,maritimeDay,fragileOutpost,cancelColonization,demobilize,
    damageBoat,normalizeBoat,validState,validDevelopment,observeRoyalSeats,restoreRoyalArchive };
})(globalThis);
