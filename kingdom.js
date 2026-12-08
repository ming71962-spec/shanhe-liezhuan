(function (root) {
  'use strict';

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
  const land = (world,p) => S.isWalkable(world.map,p) && !water(world.map,p) && world.map.tiles[p] !== S.T.ford;
  const siegeTowers = camp => camp.buildings.filter(building =>
    ['cannon','frost'].includes(building.type) && (building.hp ?? S.structures[building.type].hp)>0);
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

  function recruit(world,camp,people=S.members(world,camp)) {
    if(!camp.formed)return;
    const army = camp.army ??= { soldiers:[],captain:null,max:0,stage:'patrol',target:null };
    const adults = people.filter(unit=>adult(world,unit));
    const open = adults.filter(unit=>!unit.trip && !unit.expeditionBoat && !unit.embarked && !unit.guard && !unit.quarrel && unit.hp>unit.maxHp*.35);
    const limit = adults.length<4?0:Math.min(18,Math.max(2,Math.floor(adults.length*.32))+Number(camp.buildings.some(building=>building.type==='barracks'))*2);
    const mobilized = Object.values(world.relations).some(pair=>war(pair)&&pair.tribes.includes(camp.tribe));
    const serving = new Set(army.soldiers);
    const retained = mobilized ? adults.filter(unit=>serving.has(unit.id)) : [];
    army.max=Math.max(limit,retained.length);
    const eligible = open.filter(unit=>!retained.includes(unit));
    const captain = retained.find(unit=>unit.id===army.captain) ?? open.slice().sort((a,b)=>
      Number(b.card.tier>=2)-Number(a.card.tier>=2) || (a.card.tier>=2?b.card.tier-a.card.tier:0) ||
      score(b)-score(a) || a.id-b.id)[0];
    if(captain && limit && !retained.includes(captain))retained.unshift(captain);
    eligible.sort((a,b)=>enlistScore(b)-enlistScore(a) || Number(serving.has(b.id))-Number(serving.has(a.id)) || a.id-b.id);
    for(const unit of eligible)if(retained.length<limit && unit!==captain && (!mobilized || nearby(world,unit,camp.p,8) || !army.captain))retained.push(unit);
    army.soldiers = retained.map(unit=>unit.id);
    army.captain = captain && army.soldiers.includes(captain.id)?captain.id:null;
    army.tactic = tacticsOf(army.captain?captain:null);
    const soldiers = new Set(army.soldiers);
    for(const unit of people)if(Boolean(unit.militia)!==soldiers.has(unit.id)){
      unit.militia = soldiers.has(unit.id);
      if(!unit.militia && unit.task?.type==='patrol')unit.task=null;
    }
  }

  function onDeath(world,unit,killer) {
    const camp = city(world,unit.camp), army = camp?.army;
    if(army?.soldiers.includes(unit.id)){
      army.soldiers = army.soldiers.filter(id=>id!==unit.id);
      if(army.captain===unit.id){
        const successor = army.soldiers.map(id=>S.personAt(world,id)).filter(person=>person?.alive).sort((a,b)=>
          S.distance(a.p,unit.p)-S.distance(b.p,unit.p) || a.id-b.id)[0];
        army.captain = successor?.id ?? null;
        army.tactic = tacticsOf(successor);
        if(successor)W.log(world,'接旗',successor.card.name+'接过'+camp.name+'军旗。',successor.p,successor.id);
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
    const old = world.tribes[loser], seat = old?.seat===camp.id, king = seat?S.leaderOf(world,camp):null;
    if(old)old.name ??= name(world,loser);
    const remaining = world.camps.filter(other=>other!==camp && other.formed && other.tribe===loser)
      .sort((a,b)=>S.members(world,b).length-S.members(world,a).length || a.id-b.id);
    const retreat = remaining[0], former = S.members(world,camp);
    abortBoat(world,world.boats.find(boat=>boat.camp===camp.id));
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
      if(unit===king && retreat)continue;
      if(retreat && previousSoldiers.has(unit.id))resettle(world,unit,retreat,unit.p);
      else { resetOrders(world,unit);unit.militia=false; }
    }
    camp.tribe=winner;camp.zoneFounded=winner;camp.capture=0;camp.captureBy=null;camp.captureLocked=false;camp.army=null;camp.loyalty=0;
    delete world.plots['city:'+camp.id];
    camp.leader=former.filter(unit=>unit.camp===camp.id && unit!==king && adult(world,unit)).sort((a,b)=>score(b)-score(a))[0]?.id ?? null;
    if(camp.leader==null){
      const candidate = world.units.find(unit=>unit.alive && city(world,unit.camp)?.tribe===winner && unit.camp!==camp.id &&
        city(world,unit.camp)?.leader!==unit.id && adult(world,unit) && nearby(world,unit,camp.p,10));
      if(candidate){ resettle(world,candidate,camp,camp.p);camp.leader=candidate.id; }
    }
    B.transferZones(world,camp,loser);
    W.log(world,'占领',name(world,winner)+'夺取了'+camp.name+'，城内建筑归胜方接管。',camp.p,camp.leader);
    if(!retreat){
      delete world.tribes[loser];
      for(const [key,pair] of Object.entries(world.relations))if(pair.tribes.includes(loser))delete world.relations[key];
      for(const [key,plot] of Object.entries(world.plots))if(plot.tribe===loser || plot.target===loser)delete world.plots[key];
      W.log(world,'灭国',(old?.name ?? camp.name)+'失去最后一座城池。',camp.p);
    }
    return true;
  }

  function capture(world) {
    if(!Object.values(world.relations).some(war))return;
    const camps = world.camps.filter(camp=>camp.formed), powers=new Map(), byId=new Map(camps.map(camp=>[camp.id,camp]));
    for(const camp of camps)powers.set(camp.id,new Map());
    for(const unit of world.units)if(unit.alive && !unit.embarked && (unit.militia||unit.legend) && adult(world,unit)){
      const home=byId.get(unit.camp);
      if(!home)continue;
      const district=byId.get(world.zoneCamps[B.zoneAt(unit.p)]);
      const center=camps.find(camp=>S.distance(camp.p,unit.p)<=4);
      const local=center ?? district;
      if(!local || local.tribe!==home.tribe && !enemies(world,local.tribe,home.tribe))continue;
      const sides=powers.get(local.id);
      sides.set(home.tribe,(sides.get(home.tribe)??0)+(home.army?.captain===unit.id || unit.legend?3:1));
    }
    for(const camp of camps){
      const power=powers.get(camp.id), towers=siegeTowers(camp);
      const [attack] = [...power].filter(([id])=>id!==camp.tribe).sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
      camp.captureLocked=Boolean(towers.length && (attack || camp.capture));
      const current=camp.capture??0;
      if(attack && camp.captureBy==null)camp.captureBy=attack[0];
      if(attack && camp.captureBy!==attack[0]){
        camp.capture=Math.max(0,current-.9);
        if(!camp.capture)camp.captureBy=attack[0];
        continue;
      }
      const defense=(power.get(camp.tribe)??0)+10*towers.length;
      const difference=(attack?.[1]??0)-defense;
      const move=attack?Math.max(-1.25,Math.min(4,difference*.24)):-1;
      camp.capture=Math.max(0,Math.min(towers.length?95:100,current+move));
      if(!camp.capture && !attack)camp.captureBy=null;
      if(camp.capture>current && attack)world.relations[keyFor(attack[0],camp.tribe)].lastProgress=S.dayOf(world);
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
    Object.assign(unit,{ task:null,guard:null,trip:null,home:null,quarrel:null,attackTarget:null,rejoinTask:null,cargo:0,cargoKind:0,pausedWood:null });
    if(world.warState)delete world.warState.actors['p:'+unit.id];
  }

  function resettle(world,unit,camp,p) {
    resetOrders(world,unit);
    Object.assign(unit,{ camp:camp.id,p,previous:p,joinedDay:S.dayOf(world),militia:false });
  }

  function startWar(world,a,b,p,forced=false) {
    if(!world.tribes[a] || !world.tribes[b] || a===b)return false;
    const key=keyFor(a,b), pair=world.relations[key]??={ tribes:[a,b].sort((x,y)=>x-y) };
    if(war(pair))return false;
    const day=S.dayOf(world);
    if(world.tribes[a].alliance && world.tribes[a].alliance===world.tribes[b].alliance)world.tribes[a].alliance=null;
    Object.assign(pair,{ warSince:day,lastProgress:day,target:p,truceUntil:null,tension:100,highDays:0,peaceful:0,forced,unreachable:false });
    delete world.plots[key];
    W.log(world,'开战',name(world,a)+'向'+name(world,b)+'宣战，军团开始集结。',p,ruler(world,a)?.id);
    return true;
  }

  function peace(world,pair,forced=false) {
    const [a,b]=pair.tribes;
    Object.assign(pair,{ warSince:null,tension:0,highDays:0,peaceful:0,truceUntil:S.dayOf(world)+24,forced:false,
      disputed:false,yielding:null,provokedUntil:null });
    delete world.plots[keyFor(a,b)];
    for(const camp of world.camps)if(pair.tribes.includes(camp.tribe)&&pair.tribes.includes(camp.captureBy)){
      camp.capture=0;camp.captureBy=null;camp.captureLocked=false;
    }
    W.log(world,'停战',name(world,a)+'与'+name(world,b)+(forced?'接受强制和平，敌意已清除。':'完成议和，双方撤军。'),pair.target);
  }

  const capacity = king => 2+Math.floor(((king?.attrs[5]??3)*2+(king?.attrs[3]??3))/9);

  function loyalty(world,camp,count) {
    const realm=world.tribes[camp.tribe], capital=city(world,realm?.seat);
    if(!capital || capital===camp)return 1000;
    const king=S.leaderOf(world,capital), lord=S.leaderOf(world,camp);
    const temper=lord?.card.temper ?? [];
    return Math.round(39+(king?.attrs[5]??3)*3+(king?.attrs[3]??3)*1.3-S.distance(capital.p,camp.p)*1.65-
      Math.max(0,count-realm.maxCities)*22-Number(temper.includes('好战'))*13-Number(temper.includes('冒险'))*10);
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
    return plan.type==='rebellion'?S.leaderOf(world,city(world,plan.target)):ruler(world,plan.tribe);
  }

  function revolt(world,id,forced=false) {
    const camp=city(world,id), parent=camp?.tribe, realm=world.tribes[parent];
    if(!camp?.formed || !realm || realm.seat===id)return '请选择一座非首都分城。';
    let leader=S.leaderOf(world,camp);
    if(!leader){
      leader=S.members(world,camp).filter(unit=>adult(world,unit)).sort((a,b)=>score(b)-score(a))[0];
      if(!leader)return '这座城池没有成年城主可领导独立。';
      camp.leader=leader.id;
    }
    let faction=id;
    while(world.tribes[faction])faction=world.nextCamp++;
    world.tribes[faction]={ seat:id,level:Math.max(1,realm.level-1),name:camp.name,maxCities:2 };
    Object.assign(camp,{ tribe:faction,zoneFounded:faction,loyalty:1000,capture:0,captureBy:null,captureLocked:false });
    B.transferZones(world,camp,parent);
    delete world.plots['city:'+id];
    W.log(world,'独立',leader.card.name+'率'+camp.name+'脱离'+name(world,parent)+'，加冕称王。',camp.p,leader.id);
    startWar(world,faction,parent,camp.p,forced);
    return null;
  }

  function politicsDay(world) {
    const day=S.dayOf(world);
    const counts=new Map();
    for(const camp of world.camps)if(camp.formed)counts.set(camp.tribe,(counts.get(camp.tribe)??0)+1);
    for(const id of counts.keys())if(world.tribes[id])world.tribes[id].maxCities=capacity(ruler(world,id));
    for(const camp of world.camps)if(camp.formed){
      camp.loyalty=loyalty(world,camp,counts.get(camp.tribe));
      if(world.laws.rebellion && camp.loyalty<0 && camp.army?.soldiers.length>=2 && S.leaderOf(world,camp))
        plot(world,'rebellion',camp.tribe,camp.id,camp.p);
    }
    for(const [key,plan] of Object.entries(world.plots)){
      const target=plan.type==='rebellion'?city(world,plan.target):world.tribes[plan.target], realm=world.tribes[plan.tribe];
      const pair=world.relations[key];
      const permitted=plan.type==='rebellion'?world.laws.rebellion && target?.tribe===plan.tribe && target.loyalty<0 && target.army?.soldiers.length>=2:
        (world.laws.diplomacy || plan.forced) && (plan.type==='war'? !war(pair) && (plan.forced || pair?.tension>=55):
          plan.type==='alliance'?!war(pair)&&!realm?.alliance&&!target?.alliance&&(pair?.tension??100)<25:war(pair));
      if(!target || !realm || !permitted){delete world.plots[key];continue;}
      if(day<plan.end)continue;
      delete world.plots[key];
      if(plan.type==='rebellion')revolt(world,plan.target);
      else if(plan.type==='war')startWar(world,plan.tribe,plan.target,plan.p,plan.forced);
      else if(plan.type==='peace')peace(world,pair);
      else {
        realm.alliance=target.alliance=Math.min(plan.tribe,plan.target);
        W.log(world,'结盟',name(world,plan.tribe)+'与'+name(world,plan.target)+'缔结盟约。',plan.p,ruler(world,plan.tribe)?.id);
      }
    }
    if(world.laws.diplomacy)for(const pair of Object.values(world.relations))if(war(pair) && !pair.forced &&
      day-(pair.lastProgress??pair.warSince)>=18){
      const [a,b]=pair.tribes;
      // An offensive still advancing or sailing keeps the war active.
      if(world.camps.some(camp=>pair.tribes.includes(camp.tribe)&&
        ['boarding','sailing','march'].includes(camp.army?.stage) && day-(camp.army.departed??day)<12))continue;
      if(world.tribes[a] && world.tribes[b])plot(world,'peace',a,b,pair.target);
    }
  }


  const paths = new WeakMap();
  function search(world,p,navigable=false) {
    let cache=paths.get(world);
    if(!cache || cache.revision!==world.map.revision)paths.set(world,cache={ revision:world.map.revision,routes:new Map() });
    const key=(navigable?'water:':'land:')+p;
    if(cache.routes.has(key))return cache.routes.get(key);
    const result=W.routes(world.map,p,Infinity,null,navigable?water:S.isWalkable);
    if(cache.routes.size>=24)cache.routes.delete(cache.routes.keys().next().value);
    cache.routes.set(key,result);
    return result;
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
    return shoreline(world,search(world,camp.p),35)
      .filter(site=>world.zones[B.zoneAt(site.p)]===camp.tribe || site.distance<=10)
      .filter(site=>!camp.buildings.some(building=>building.p===site.p) && camp.project?.p!==site.p)
      .sort((a,b)=>a.distance-b.distance || Number(world.map.tiles[b.sea]===S.T.shallow)-Number(world.map.tiles[a.sea]===S.T.shallow))[0];
  }

  function bestPort(world,destination,result,coastLimit=32) {
    return shoreline(world,search(world,destination),coastLimit).filter(site=>result.steps[site.sea]>=0)
      .sort((a,b)=>a.distance*2+result.steps[a.sea]*.18-b.distance*2-result.steps[b.sea]*.18 || a.p-b.p)[0];
  }

  function abortBoat(world,boat) {
    if(!boat)return;
    const camp=city(world,boat.camp), shore=B.nearestLand(world,boat.p), safe=shore<0?camp?.p:shore;
    for(const id of boat.people){
      const unit=S.personAt(world,id);
      if(!unit)continue;
      if(unit.embarked===boat.id && unit.alive && land(world,safe))Object.assign(unit,{ p:safe,previous:safe });
      if(unit.embarked===boat.id)unit.embarked=null;
      if(unit.expeditionBoat===boat.id)unit.expeditionBoat=null;
    }
    Object.assign(boat,{ people:[],mode:null,path:[],stage:'idle',loading:null,landing:null,settlement:null,target:null });
  }

  function buildFleet(world,camp) {
    const dock=camp.buildings.find(building=>building.type==='dock');
    let boat=world.boats.find(item=>item.camp===camp.id);
    if(!dock)return;
    const sea=water(world.map,dock.sea)?dock.sea:W.neighbors(dock.p).find(p=>water(world.map,p));
    if(sea==null || !land(world,dock.p)){
      if(boat){abortBoat(world,boat);world.boats=world.boats.filter(item=>item!==boat);}
      camp.buildings=camp.buildings.filter(building=>building!==dock);
      return;
    }
    dock.sea=sea;
    if(!boat){
      if(camp.store.wood<5)return;
      camp.store.wood-=5;
      boat={ id:world.nextBoat++,camp:camp.id,p:sea,previous:sea,people:[],stage:'idle',path:[],mode:null };
      world.boats.push(boat);
      W.log(world,'造船',camp.name+'的运兵船下水。',dock.p);
    }
  }

  function maritimeDay(world,camp) {
    let dock=camp.buildings.find(building=>building.type==='dock');
    const people=S.members(world,camp), day=S.dayOf(world);
    if(!dock && camp.store.wood>=31 && people.length>=4 && (camp.dockSurveyDay??-12)<=day-6){
      camp.dockSurveyDay=day;
      const site=dockSite(world,camp);
      if(site){
        dock={ p:site.p,sea:site.sea,type:'dock' };
        camp.store.wood-=8;camp.buildings.push(dock);
        root.ShanheLiving.connect(world,camp,dock);
        W.log(world,'码头',camp.name+'在海岸建成了码头。',dock.p);
      }
    }
    buildFleet(world,camp);
    const boat=world.boats.find(item=>item.camp===camp.id);
    if(!boat || boat.stage!=='idle' || !dock || people.length<10 || camp.store.food<people.length*3+20 ||
      day-(camp.lastTrip??0)<24 || world.expeditions.some(trip=>trip.source===camp.id) ||
      Object.values(world.relations).some(pair=>war(pair)&&pair.tribes.includes(camp.tribe)))return;
    if(camp.survey || camp.lastSurvey?.outcome!=='noSite' && W.frontierSite(world,W.routes(world.map,camp.p,31))>=0)return;
    const party=people.filter(unit=>unit.id!==camp.leader && !unit.militia && !unit.legend && adult(world,unit) &&
      W.canTravel(unit) && !unit.attackTarget && !unit.expeditionBoat && !unit.embarked && unit.hungry<2)
      .sort((a,b)=>b.attrs[2]-a.attrs[2]||a.id-b.id).slice(0,Math.min(6,Math.floor(people.length/2)));
    if(party.length<4)return;
    const map=world.map, nav=search(world,dock.sea,true), island=search(world,camp.p);
    let destination=null, best=Infinity;
    for(let i=0;i<nav.size;i++){
      const sea=nav.queue[i];
      if(nav.steps[sea]<5 || nav.steps[sea]>100)continue;
      for(const p of W.neighbors(sea)){
        if(!land(world,p) || island.steps[p]>=0 || world.zones[B.zoneAt(p)] || world.camps.some(other=>S.distance(other.p,p)<14) ||
          world.boats.some(other=>other.settlement!=null && S.distance(other.settlement,p)<14))continue;
        const inland=W.routes(map,p,6);
        const site=inland.queue.slice(0,inland.size).find(tile=>W.viableFrontier(world,tile) && inland.steps[tile]>=2 && !world.zones[B.zoneAt(tile)]);
        if(site==null)continue;
        const value=nav.steps[sea]+inland.steps[site]*2;
        if(value<best){best=value;destination={ p,sea,site };}
      }
      if(nav.steps[sea]>best)break;
    }
    if(!destination)return;
    camp.lastTrip=day;camp.store.food-=party.length*3;camp.store.wood-=Math.min(4,camp.store.wood);
    if(launch(world,boat,dock,destination,party.map(unit=>unit.id),'colony',destination.site)){
      for(const unit of party){unit.expeditionBoat=boat.id;W.order(world,unit,'travel',dock.p);}
      W.log(world,'远航',camp.name+'派 '+party.length+' 名拓荒者前往无人岛。',dock.p,party[0].id);
    }
  }

  function launch(world,boat,loading,landing,people,mode,settlement=null) {
    if(!['idle','returning'].includes(boat.stage) || !people.length || !water(world.map,loading.sea) || !water(world.map,landing.sea))return false;
    const approach=search(world,boat.p,true), route=search(world,loading.sea,true);
    if(approach.steps[loading.sea]<0 || route.steps[landing.sea]<0)return false;
    Object.assign(boat,{ loading,landing,people:[...people],mode,settlement,path:stepsTo(approach,loading.sea),
      stage:boat.p===loading.sea?'boarding':'approaching',target:landing.p,started:world.tick,revision:world.map.revision });
    return true;
  }

  function armyVoyage(world,camp,destination,army,returning=false) {
    const captain=S.personAt(world,army.captain);
    const boat=world.boats.find(item=>item.camp===camp.id);
    const dock=camp.buildings.find(building=>building.type==='dock');
    if(!captain || !boat || !dock)return null;
    if(boat.mode==='army' && ['approaching','boarding','sailing'].includes(boat.stage))return boat;
    if(boat.mode==='colony')return null;
    const source=search(world,captain.p);
    const where=returning?bestPort(world,captain.p,search(world,boat.p,true),12):source.steps[dock.p]>=0?dock:null;
    if(!where)return null;
    const nav=search(world,where.sea,true);
    const shore=returning && nav.steps[dock.sea]>=0?dock:bestPort(world,destination.p,nav);
    if(!shore || !launch(world,boat,where,shore,army.soldiers.filter(id=>{
      const unit=S.personAt(world,id);
      return unit?.alive && source.steps[unit.p]>=0;
    }),'army'))return null;
    return boat;
  }

  function finishVoyage(world,boat) {
    const camp=city(world,boat.camp), { landing,mode,settlement }=boat;
    const party=boat.people.map(id=>S.personAt(world,id)).filter(unit=>unit?.alive&&unit.embarked===boat.id);
    let colony=null;
    if(mode==='colony' && camp?.formed && party.length>=4 && W.viableFrontier(world,settlement) &&
      land(world,settlement) && !world.zones[B.zoneAt(settlement)] && search(world,landing.p).steps[settlement]>=0){
      colony=W.makeCamp(world,settlement,camp.tribe);
      colony.formed=true;colony.store.food=party.length*3;colony.store.wood=4;
      colony.leader=party[0].id;colony.founder=party[0].id;
    }
    for(const unit of party){
      unit.embarked=null;unit.expeditionBoat=null;unit.p=unit.previous=landing.p;
      if(colony){resettle(world,unit,colony,landing.p);W.order(world,unit,'travel',settlement);}
    }
    if(colony){
      B.updateZones(world);
      W.log(world,'拓荒',party.length+' 名拓荒者跨海登陆，建立分城'+colony.name+'。',settlement,colony.leader);
    }else if(mode==='army'){
      if(camp?.army){camp.army.stage='march';camp.army.landedDay=S.dayOf(world);}
      W.log(world,'登陆',camp.name+'的军团在海岸登陆，兵力 '+party.length+'。',landing.p,camp.army?.captain);
    }else if(party.length){
      for(const unit of party){
        resetOrders(world,unit);
        // A lost colony berth leaves settlers ashore to establish or join a settlement normally.
        if(search(world,landing.p).steps[camp?.p]<0)unit.camp=null;
      }
    }
    abortBoat(world,boat);
  }

  function boatsTick(world) {
    const busy=new Set();
    for(const boat of [...world.boats]){
      boat.previous=boat.p;
      const camp=city(world,boat.camp), dock=camp?.buildings.find(building=>building.type==='dock');
      if(!dock || !water(world.map,boat.p)){
        abortBoat(world,boat);
        world.boats=world.boats.filter(item=>item!==boat);
        continue;
      }
      if(boat.stage==='idle' && boat.p!==dock.sea && water(world.map,dock.sea)){
        const home=search(world,boat.p,true);
        if(home.steps[dock.sea]>=0){
          boat.path=stepsTo(home,dock.sea);boat.stage='returning';boat.revision=world.map.revision;
        }
      }
      if(boat.revision!==world.map.revision && boat.stage!=='idle'){
        const sea=boat.stage==='returning'?dock.sea:boat.stage==='sailing'?boat.landing.sea:boat.loading.sea;
        const nav=search(world,boat.p,true);
        if(nav.steps[sea]<0 || boat.landing && !land(world,boat.landing.p) || boat.loading && !land(world,boat.loading.p)){
          abortBoat(world,boat);continue;
        }
        boat.path=stepsTo(nav,sea);boat.revision=world.map.revision;
      }
      if(boat.stage==='approaching' || boat.stage==='sailing' || boat.stage==='returning'){
        if(boat.path.length)boat.p=boat.path.shift();
        if(!boat.path.length){
          if(boat.stage==='sailing'){finishVoyage(world,boat);continue;}
          boat.stage=boat.stage==='approaching'?'boarding':'idle';
        }
      }
      if(boat.stage==='boarding'){
        boat.people=boat.people.filter(id=>S.personAt(world,id)?.alive);
        const ready=boat.people.map(id=>S.personAt(world,id)).filter(unit=>nearby(world,unit,boat.loading.p,2));
        const captain=camp.army?.captain;
        if(ready.length && ready.length===boat.people.length && (boat.mode!=='army'||ready.some(unit=>unit.id===captain))){
          const nav=search(world,boat.p,true);
          if(nav.steps[boat.landing.sea]<0){abortBoat(world,boat);continue;}
          for(const unit of ready){resetOrders(world,unit);unit.embarked=boat.id;if(boat.mode==='colony')unit.expeditionBoat=boat.id;}
          boat.path=stepsTo(nav,boat.landing.sea);boat.stage='sailing';
        }else if(!boat.people.length || world.tick-boat.started>S.DAY*18){abortBoat(world,boat);continue;}
      }
      if(boat.stage==='sailing')for(const id of boat.people){
        const unit=S.personAt(world,id);
        if(unit?.alive){unit.p=boat.p;busy.add(id);}
      }
    }
    return busy;
  }

  function chooseTarget(world,camp,army,hostiles) {
    const current=city(world,army.target);
    if(current?.formed && hostiles.includes(current.tribe))return current;
    const targets=world.camps.filter(other=>other.formed && hostiles.includes(other.tribe));
    const reachable=search(world,camp.p), boat=world.boats.find(item=>item.camp===camp.id),
      dock=camp.buildings.find(building=>building.type==='dock');
    const naval=boat && dock && water(world.map,dock.sea)?search(world,dock.sea,true):null;
    const ranked=[];
    for(const target of targets){
      const steps=reachable.steps[target.p], sea=steps<0 && naval?bestPort(world,target.p,naval):null;
      if(steps<0 && !sea)continue;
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

  function armyOrders(world,missions,byCamp) {
    const camps=world.camps.filter(camp=>camp.formed && camp.army?.captain);
    const troopByTribe=new Map();
    for(const camp of camps){
      const troops=camp.army.soldiers.map(id=>S.personAt(world,id)).filter(unit=>unit?.alive && !unit.embarked);
      if(!troopByTribe.has(camp.tribe))troopByTribe.set(camp.tribe,[]);
      troopByTribe.get(camp.tribe).push(...troops);
    }
    for(const camp of camps){
      const army=camp.army, captain=S.personAt(world,army.captain);
      if(!captain?.alive)continue;
      const soldiers=(byCamp.get(camp.id)??[]).filter(unit=>army.soldiers.includes(unit.id) && !unit.trip && !unit.quarrel);
      const hostiles=Object.values(world.relations).filter(pair=>war(pair)&&pair.tribes.includes(camp.tribe))
        .map(pair=>pair.tribes.find(id=>id!==camp.tribe));
      const fleet=world.boats.find(boat=>boat.camp===camp.id && boat.mode==='army');
      const target=hostiles.length?chooseTarget(world,camp,army,hostiles):null;
      const defending=hostiles.some(id=>troopByTribe.get(id)?.some(unit=>nearby(world,unit,camp.p,8)));
      const tactic=TACTICS[army.tactic]??TACTICS.standard;
      army.target=target?.id??null;
      let goal=camp.p, assault=false, follow=false, leash=9, anchored=false, activeBoat=fleet;
      if(fleet?.stage==='sailing'){
        army.stage='sailing';continue;
      }
      if(defending){
        if(activeBoat)abortBoat(world,activeBoat);
        army.stage='defend';
      }else if(!target){
        if(activeBoat && army.stage!=='return')abortBoat(world,activeBoat);
        if(search(world,camp.p).steps[captain.p]<0)activeBoat=armyVoyage(world,camp,camp,army,true);
        army.stage=soldiers.some(unit=>!nearby(world,unit,camp.p,6))?'return':'patrol';
      }else{
        const gathered=soldiers.filter(unit=>unit.hp>unit.maxHp*.35 && nearby(world,unit,camp.p,6)).length;
        if(!['march','boarding','sailing','besiege','escort'].includes(army.stage)){
          army.stage='muster';
          if(gathered>=Math.max(1,Math.ceil(army.max*tactic.muster)) && nearby(world,captain,camp.p,6)){
            army.stage='march';army.departed=S.dayOf(world);army.flankPoint=null;
          }
        }
        if(army.stage!=='muster'){
          if(search(world,target.p).steps[captain.p]<0){
            activeBoat=armyVoyage(world,camp,target,army);
            army.stage=activeBoat?'boarding':'muster';
          }else{
            army.stage='march';assault=true;follow=true;
            const tower=siegeTowers(target)[0];
            goal=tower?.p??target.p;
            if(army.tactic==='fortify'){
              const engineer=byCamp.get(camp.id)?.find(unit=>unit.card.abilities?.some(id=>id==='cannon'||id==='frost') && !unit.embarked);
              const construction=camp.project && ['cannon','frost'].includes(camp.project.type)?camp.project:null;
              if(engineer && construction && S.dayOf(world)-(army.departed??0)<8){
                army.stage='escort';goal=construction.p;leash=4;anchored=true;
              }
            }else if(army.tactic==='flank'){
              army.flankPoint??=sideRoute(world,camp,target);
              if(army.flankPoint>=0 && S.distance(captain.p,army.flankPoint)>2 && S.distance(captain.p,target.p)>4){
                goal=army.flankPoint;leash=3;anchored=true;
              }else army.flankPoint=-1;
            }
            if(!anchored && S.distance(captain.p,goal)<=7)army.stage='besiege';
          }
        }
      }
      if(activeBoat && ['approaching','boarding'].includes(activeBoat.stage)){
        goal=activeBoat.loading.p;follow=false;assault=false;leash=0;anchored=true;
      }
      if(army.stage==='patrol')continue;
      for(const unit of soldiers){
        if(unit.attackTarget || unit.embarked || unit.guard || army.stage==='escort' && camp.project?.worker===unit.id)continue;
        if(army.stage==='return' && nearby(world,unit,camp.p,6) && !activeBoat)continue;
        const leader=unit.id===army.captain;
        const lag=follow && leader && soldiers.some(other=>other!==unit && other.hp>other.maxHp*.45 &&
          !other.embarked && !other.guard && !other.attackTarget && S.distance(unit.p,other.p)>5 && S.distance(unit.p,goal)>6 &&
          search(world,goal).steps[other.p]>=0);
        missions.set(unit.id,{ goal,camp,assault,army:true,captain:leader,anchor:follow && !leader?captain.id:null,
          pace:leader && follow?tactic.pace:1, wait:lag, hold:anchored, leash:army.stage==='muster'?3:leash, tactic:army.tactic });
      }
    }
  }

  function daily(world) {
    for(const camp of world.camps)if(camp.formed)maritimeDay(world,camp);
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

  function validState(state,position){
    const integer=id=>Number.isSafeInteger(id)&&id>0;
    const roster=ids=>Array.isArray(ids)&&ids.every(integer)&&new Set(ids).size===ids.length;
    const boatStages=['idle','approaching','boarding','sailing','returning'];
    const port=value=>value && position(value.p) && position(value.sea);
    return state.plots && typeof state.plots==='object' && !Array.isArray(state.plots) &&
      Object.values(state.plots).every(plan=>plan && Object.hasOwn(PLOTS,plan.type) && integer(plan.tribe) &&
        integer(plan.target) && position(plan.p) && Number.isInteger(plan.start) && plan.end>plan.start) &&
      state.camps.every(camp=>Number.isFinite(camp.capture)&&camp.capture>=0&&camp.capture<=100&&
        (camp.captureBy==null||integer(camp.captureBy)) && Number.isFinite(camp.loyalty) && (!camp.army ||
          roster(camp.army.soldiers)&&Number.isInteger(camp.army.max)&&camp.army.max>=0&&
          (camp.army.captain==null||camp.army.soldiers.includes(camp.army.captain)))) &&
      state.boats.every(boat=>boat && integer(boat.id)&&integer(boat.camp)&&position(boat.p)&&position(boat.previous)&&
        roster(boat.people)&&boatStages.includes(boat.stage)&&Array.isArray(boat.path)&&boat.path.every(position)&&
        (['idle','returning'].includes(boat.stage)||port(boat.loading)&&port(boat.landing)));
  }

  root.ShanheKingdoms = { TACTICS,TITLES,PLOTS,war,enemies,keyFor,name,office,overview,cardFields,tacticsOf,
    recruit,onDeath,capture,transfer,loyalty,plot,plotLeader,politicsDay,startWar,peace,revolt,daily,
    armyOrders,boatsTick,maritimeDay,validState };
})(globalThis);
