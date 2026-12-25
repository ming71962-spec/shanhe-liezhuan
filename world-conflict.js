(function (root) {
  'use strict';

  const {Math,Number,Object,Array,Map,Set}=root;

  const S = root.Shanhe, W = S.settlementSim;
  const { STEP, WEAPONS, distance, gapTo, calculateDamage, combatProfile } = root.ShanheCombat;
  const { AbilityCombatSim, DEFENSES, eliteCard } = root.ShanheBattleAbilities;
  const PULSES = 12, INTERVAL = STEP * PULSES;
  const viewByWorld = new WeakMap(), routesByWorld = new WeakMap(), fortifiedFlowsByWorld=new WeakMap();
  const actorProfiles = new WeakMap();
  const ordersByWorld=new WeakMap(), spatialByWorld=new WeakMap(), siegeByWorld=new WeakMap(), alertByWorld=new WeakMap();
  const KING_PEACE_TASKS=new Set(['gather','haul','farm','build','assistBuild','pickup','repair','craft','forge','forgeHaul','equip','returnTool','helpWood','hunt','fish','scout','reportSurvey','claim_land']);
  const ENGAGE_RANGE = 12, DISENGAGE_RANGE = 16;
  const ENCOUNTER_RANGE = 14, SELF_DEFENSE_RANGE = 7, DETOUR_STEPS = 22;
  const RETREAT_TRIGGER = .35, RETREAT_RECOVER = .65;
  const SPIRIT_DESIGN='spirit-guard', SPIRIT_COST=24, SPIRIT_CHANT=.35;
  const spiritCard=Object.freeze({...eliteCard,name:'纸甲灵卫',base:Object.freeze([7,6,7,4,3,7]),caps:Object.freeze([13,13,13,10,9,12])});
  const isSpirit=person=>person?.spiritDesign===SPIRIT_DESIGN;
  // An actual active fire assignment is urgent, but is not immunity to a
  // genuine nearby enemy. Mere city alarm or a distant regiment is not contact.
  const fireDuty=(world,unit)=>unit.task?.type==='extinguish' && Boolean(world.map.fire?.[unit.task.fire]);
  // A real withdrawal or indoor shelter is not a new assault. Keep retreating
  // actors available to an ongoing exchange; do not summon fresh city defense
  // solely because their still-enrolled roster member passes through the city.
  function activeWarIntruder(world,person){
    if(!person.alive||person.embarked||person.insideBuilding!=null||
       person.trip||person.guard||person.quarrel||person.expeditionBoat||root.ShanheKingdoms.militaryPanic(world,person))return false;
    if(person.attackTarget)return true;
    // A registered regrouping soldier can still defend against an actual
    // local opponent, but merely passing through must not open a new siege.
    if(root.ShanheKingdoms.regimentDisengaging(world,person))return false;
    return !['withdraw','flee'].includes(person.task?.type)&&
      !world.warState?.actors?.['p:'+person.id]?.retreat;
  }
  // A live cross-water raid exchange remains a reason to pause construction.
  // Match the actual current tile and live target, never a stale rendered pose.
  function activeRaidContact(world,person,camp){
    const actor=viewByWorld.get(world)?.units.find(u=>u.person===person&&u.role==='raider'&&u.hp>0&&tileOf(u)===person.p);
    const target=actor?.contact;
    return Boolean(target?.hp>0&&(target.person?.camp===camp.id&&currentActor(world,target)||
      target.structure&&target.camp===camp&&(!target.building||camp.buildings.includes(target.building)&&target.building.hp>0)));
  }
  // The current regiment's actual homeward order is authoritative. A local
  // alert can expose an enemy for immediate self-defence, but must not replace
  // the home destination with the enemy tile. Once the commander genuinely
  // changes the order to defend/attack, this protection no longer applies.
  function returningRegimentOrder(person,move){
    const army=move?.camp?.army;
    return Boolean(person?.id&&move?.army&&!move.boarding&&!move.assault&&
      !person.attackTarget&&person.camp===move.camp.id&&army?.soldiers.includes(person.id)&&
      army.stage==='muster'&&army.regroupUntil!=null&&
      (move.uncommanded&&army.captain==null||
       move.battleCommand==='regroup'&&army.battleCommand==='regroup'));
  }
  // A real current defensive command owns a reachable formation post.
  // Local alarms supply possible enemies, not replacement march orders.
  function defendingRegimentOrder(person,move){
    const army=move?.camp?.army;
    return Boolean(person?.id&&move?.army&&move.hold&&move.slot&&
      !move.boarding&&!move.assault&&!person.attackTarget&&person.camp===move.camp.id&&
      army?.stage==='defend'&&army.soldiers.includes(person.id)&&
      ['hold','lastStand'].includes(army.battleCommand)&&move.battleCommand===army.battleCommand);
  }
  // An actual flank route is a bounded military order, not a generic
  // advance. An outer alarm must not erase its waypoint or march leash.
  function flankingRegimentOrder(world,person,move){
    const army=move?.camp?.army;
    return Boolean(person?.id&&move?.army&&move.assault&&move.hold&&move.leash===3&&
      !move.boarding&&!person.attackTarget&&person.camp===move.camp.id&&
      army?.stage==='march'&&army.tactic==='flank'&&army.battleCommand==='flank'&&
      move.battleCommand==='flank'&&army.soldiers.includes(person.id)&&
      Number.isInteger(move.goal)&&move.goal===army.flankPoint&&
      W.safeWalk(world.map,move.goal)&&root.ShanheSandbox.landConnected(world,person.p,move.goal));
  }
  // A genuine advancing regiment may fight a local enemy without losing
  // its captain, formation, or original attack objective. The open-order
  // sentinel is intentional: immediate contact still has normal priority.
  function marchingRegimentOrder(world,person,move){
    const army=move?.camp?.army;
    return Boolean(person?.id&&move?.army&&move.assault&&!move.hold&&move.leash===9&&
      !move.boarding&&!person.attackTarget&&person.camp===move.camp.id&&
      army?.stage==='march'&&army.soldiers.includes(person.id)&&
      ['advance','press','flank'].includes(army.battleCommand)&&move.battleCommand===army.battleCommand&&
      Number.isInteger(move.goal)&&W.safeWalk(world.map,move.goal)&&
      root.ShanheSandbox.landConnected(world,person.p,move.goal));
  }
  // Simulation frames may outlive a paused creator's relocation.
  // Only a resident's current tile may own an old combat pose/contact.
  function currentActor(world,actor){
    const person=actor?.person;
    if(!person?.id)return Boolean(actor);
    return person.alive&&!person.embarked&&person.insideBuilding==null&&
      Number.isFinite(actor.x)&&Number.isFinite(actor.y)&&tileOf(actor)===person.p;
  }
  function currentSiegeIntruder(world,camp,person){
    return activeWarIntruder(world,person)&&S.distance(person.p,camp.p)<=10&&
      W.insideFortification(camp,person.p)&&root.ShanheSandbox.landConnected(world,camp.p,person.p);
  }
  function underSiege(world, campId) {
    const entry = siegeByWorld.get(world);
    if(entry?.tick!==world.tick)return false;
    const camp=S.reportCamp(world,campId);
    return Boolean(camp && entry.camps.get(campId)?.some(({person})=>currentSiegeIntruder(world,camp,person) &&
      root.ShanheKingdoms.enemies(world,camp.tribe,S.reportCamp(world,person.camp)?.tribe)));
  }
  function siegeAttackers(world,camp) {
    const entry=siegeByWorld.get(world);
    if(entry?.tick!==world.tick)return [];
    const factions=new Set(),K=root.ShanheKingdoms;
    for(const {person} of entry.camps.get(camp.id)??[]){
      if(!currentSiegeIntruder(world,camp,person))continue;
      const id=S.reportCamp(world,person.camp)?.tribe;
      if(K.enemies(world,camp.tribe,id))factions.add(id);
    }
    return [...factions];
  }
  const noUnits = [];
  const tileCenters = Array.from({length:S.WIDTH*S.HEIGHT},(_,p) => ({ x:S.xOf(p) + .5,y:S.yOf(p) + .5 }));
  const point = p => tileCenters[p];
  const tileOf = unit => S.index(Math.floor(unit.x),Math.floor(unit.y));
  const rock = (map,p) => map.tiles[p]===S.T.rock;
  const water = (map,p) => S.isWater(map.tiles[p]);
  const blockedLand = (map,p) => !W.safeWalk(map,p);
  const shoreLand = (map,p) => !water(map,p) && W.safeWalk(map,p);

  // Traverse tile boundaries in shot order, including a closed diagonal corner.
  function firstBlock(map,a,dx,dy,blocks) {
    let x=Math.floor(a.x),y=Math.floor(a.y);
    const sx=Math.sign(dx),sy=Math.sign(dy);
    const dxStep=sx?1/Math.abs(dx):Infinity,dyStep=sy?1/Math.abs(dy):Infinity;
    let tx=sx?Math.abs(x+(sx>0?1:0)-a.x)*dxStep:Infinity;
    let ty=sy?Math.abs(y+(sy>0?1:0)-a.y)*dyStep:Infinity;
    if(blocks(map,S.index(x,y)))return 0;
    while(Math.min(tx,ty)<=1){
      const t=Math.min(tx,ty);
      if(Math.abs(tx-ty)<1e-9){
        if(blocks(map,S.index(x+sx,y)) && blocks(map,S.index(x,y+sy)))return t;
        x+=sx;y+=sy;tx+=dxStep;ty+=dyStep;
      }else if(tx<ty){x+=sx;tx+=dxStep;}
      else{y+=sy;ty+=dyStep;}
      if(x<0 || x>=S.WIDTH || y<0 || y>=S.HEIGHT || blocks(map,S.index(x,y)))return t;
    }
    return Infinity;
  }

  // World watchtowers have a real raised gallery. A shot may clear
  // the single immediately adjacent parapet of its own city, never a
  // second wall, another city's enclosure, or a rock tile. The saved
  // v13 shot source already carries this structure identity and position.
  function watchtowerOrigin(source){
    if(!source?.structure||!Number.isFinite(source.x)||!Number.isFinite(source.y))return null;
    const key=/^b:([^:]+):(\d+):watchtower$/.exec(source.key);
    return key&&Number(key[2])===tileOf(source)?{camp:key[1],p:Number(key[2]),faction:source.faction}:null;
  }
  function ownAdjacentParapet(map,p,origin){
    if(!origin||Math.abs(S.xOf(p)-S.xOf(origin.p))+Math.abs(S.yOf(p)-S.yOf(origin.p))!==1)return false;
    const wall=W.fortificationAt(map,p);
    return Boolean(wall&&String(wall.camp.id)===origin.camp&&wall.camp.tribe===origin.faction);
  }
  const arrowLaunchHeight=(source,reflections=0)=>!reflections&&watchtowerOrigin(source)?14:2.5;
  function fortifiedLine(map,a,b,base,world=null,tower=null){
    const from=tileOf(a),to=tileOf(b),wallTarget=b.structure&&W.fortificationType(b.type);
    return firstBlock(map,a,b.x-a.x,b.y-a.y,(m,p)=>{
      if(base(m,p)&&!((p===from||p===to&&wallTarget)&&W.fortificationAt(m,p)))return true;
      if(p===from||p===to&&wallTarget||ownAdjacentParapet(m,p,tower))return false;
      return world?W.militaryWallBlocks(world,p,a.faction):W.fortificationAt(m,p)?.building.type==='rampart';
    })>1;
  }
  // Inspect a real standing tower through the exact same terrain/parapet
  // predicate as the battle engine. This is a geometric firing opportunity
  // at a vacant tile center, never a fabricated opponent or guaranteed hit.
  const watchtowerRange=building=>(building?.tier>=2?6.5:5.5);
  function watchtowerCanCover(world,camp,building,p){
    if(!camp?.formed||!world.camps.includes(camp)||building?.type!=='watchtower'||building.ruin||
       !camp.buildings.includes(building)||!((building.hp??S.structures.watchtower.hp)>0)||!point(building.p)||!point(p))return false;
    const source={...point(building.p),key:'b:'+camp.id+':'+building.p+':watchtower',structure:true,faction:camp.tribe};
    const target=point(p);
    return distance(source,target)<=watchtowerRange(building)&&fortifiedLine(world.map,source,target,rock,world,watchtowerOrigin(source));
  }
  const clearShotLine=(map,a,b,world=null)=>fortifiedLine(map,a,b,rock,world);
  // The wildlife simulation uses the same rock and closed-corner test as world combat.
  const clearWildlifeShot=(world,from,to)=>Boolean(point(from)&&point(to)&&clearShotLine(world.map,point(from),point(to)));
  const landBetween=(map,a,b,world=null)=>fortifiedLine(map,a,b,blockedLand,world);
  const waterBetween=(map,a,b)=>firstBlock(map,a,b.x-a.x,b.y-a.y,water)<=1;
  const canShoot=(map,a,b,world=null)=>gapTo(a,b)<=WEAPONS.bow.range && clearShotLine(map,a,b,world);

  // Choose the first reachable firing band, then prefer the nearer target within that band.
  // Do not make an archer go round a ridge just to stand closer once a clean shot exists.
  function firingPosition(world,from,target,search,faction) {
    const map=world.map;
    let best=-1,bestSteps=Infinity,bestGap=Infinity,aim=null;
    for(let i=0;i<search.size;i++){
      const p=search.queue[i],steps=search.steps[p];
      if(steps>bestSteps)break; // routes() enqueues tiles in breadth-first order
      if(S.isWater(map.tiles[p]))continue;
      const center={...point(p),faction},d=distance(center,target);
      const shift=d>0?Math.min(.35,d)/d:0;
      const edge={x:center.x+(target.x-center.x)*shift,y:center.y+(target.y-center.y)*shift,faction};
      const edgeGap=Math.max(0,d-Math.min(.35,d)-(target.radius??0));
      if(edgeGap>WEAPONS.bow.range || steps===bestSteps && edgeGap>=bestGap)continue;
      if(clearShotLine(map,edge,target,world)){
        aim=edge;bestGap=edgeGap;
      }else{
        const gap=gapTo(center,target);
        if(steps===bestSteps && gap>=bestGap || !canShoot(map,center,target,world))continue;
        aim=center;bestGap=gap;
      }
      best=p;bestSteps=steps;
    }
    if(best<0)return null;
    if(best===from || search.previous[best]===from)return {x:aim.x,y:aim.y};
    while(search.previous[best]!==from)best=search.previous[best];
    return point(best);
  }

  function profileFor(person) {
    const base=person.attrs??person.card.base;
    let cached=actorProfiles.get(person);
    if(!cached || cached.source!==person.card || base.some((value,i)=>value!==cached.base[i])){
      const card=person.attrs?{...person.card,base}:person.card;
      cached={source:person.card,card,base:base.slice(),profile:combatProfile(card)};
      actorProfiles.set(person,cached);
    }
    return cached;
  }

  // The free world has its own defense doctrine. Arena retains the original
  // shared combat implementation and no card data is changed.
  function defenseProfile(world,person,role=person?.legend?'core':'resident',weapon=profileFor(person).profile.weapon){
    const [strength,vitality,agility,,,command]=person.attrs??person.card.base;
    const camp=person.id?S.reportCamp(world,person.camp):null;
    const veteran=person.titles?.includes('veteran');
    const melee=weapon!=='bow';
    const trained=melee && (role==='elite' || (person.militia &&
      (veteran || person.gear?.armor || camp?.buildings.some(b=>b.type==='barracks'&&!b.ruin))) ||
      (person.legend && vitality>=10 && command>=8));
    const weaponMaster=(weapon==='sword'||weapon==='spear') &&
      ((person.legend||veteran) && strength>=12 && agility>=12 ||
       person.gear?.weapon?.relic && (person.level??1)>=4 && strength>=8 && agility>=8);
    return {
      block:trained?Math.min(.34,.16+.006*vitality+.005*command):0,
      parry:weaponMaster?Math.min(.18,.045+.004*agility+.003*strength):0
    };
  }

  // Orders are live, not stored in v13 actor poses. Validate the actual
  // mission against the current army/project/ship before offering a map jump.
  function armyPostReadout(world,actor) {
    const person=actor?.person,move=actor?.move, camp=move?.camp;
    if(!person?.alive||!actor.hp||actor.retreat||person.attackTarget||person.embarked||
       person.trip||person.insideBuilding!=null||['withdraw','flee'].includes(person.task?.type)||
       !move?.army||camp!==S.reportCamp(world,person.camp)||
       !camp?.formed||camp.tribe!==actor.faction||!camp.army?.soldiers.includes(person.id)||
       !Number.isInteger(move.goal)||!S.isWalkable(world.map,move.goal)||
       !root.ShanheSandbox.landConnected(world,person.p,move.goal)||
       !Number.isFinite(move.leash)||move.leash<0||move.leash>9)return null;
    const army=camp.army;
    let label;
    if(move.boarding){
      const boat=world.boats.find(b=>b.camp===camp.id&&b.mode==='army'&&b.ownerTribe===camp.tribe&&b.hp>0&&
        ['approaching','boarding'].includes(b.stage)&&b.loading?.p===move.goal&&
        (b.passengers??b.people)?.includes(person.id));
      if(!boat||!(world.map.tiles[boat.loading.sea]===S.T.sea||world.map.tiles[boat.loading.sea]===S.T.shallow)||
         !camp.buildings.some(b=>b.type==='dock'&&b.p===boat.dock&&
           (world.map.tiles[b.sea]===S.T.sea||world.map.tiles[b.sea]===S.T.shallow))||
         !boat.armyReturning&&root.ShanheKingdoms.armyVoyageEnded(world,boat))return null;
      if(boat.stage==='approaching'&&move.leash===2&&!move.hold)label='候船集结';
      else if(boat.stage==='boarding'&&move.leash===0&&move.hold)label='登船等候';
    }else if(move.uncommanded&&army.captain==null&&army.stage==='muster'&&army.regroupUntil!=null&&move.slot&&move.leash===3)label='失旗归营';
    else if(!world.laws.armies||!root.ShanheKingdoms.enemies(world,camp.tribe,S.reportCamp(world,army.target)?.tribe))return null;
    else if(defendingRegimentOrder(person,move))label=Number.isInteger(move.wallFront)?(W.fortificationAt(world.map,move.wallFront)?'城防迎敌阵位':'缺口接防阵位'):camp.fortification?.established&&W.insideFortification(camp,move.goal)?'城内守阵':'守城阵位';
    else if(army.stage==='escort'&&move.hold&&camp.project?.p===move.goal&&
        ['cannon','frost'].includes(camp.project.type))label='工程护卫';
    else if(army.stage==='muster'&&move.slot&&move.leash===3)label=returningRegimentOrder(person,move)?'有序归营':'军团集结';
    else if(army.stage==='march'&&army.tactic==='flank'&&move.hold&&army.flankPoint===move.goal)label='侧翼阵位';
    else if(marchingRegimentOrder(world,person,move)){
      const leader=S.personAt(world,army.captain);
      const captain=leader?.alive&&leader.camp===camp.id&&army.soldiers.includes(leader.id)&&
        (move.captain&&leader===person||move.anchor===leader.id)?leader:null;
      return {p:move.goal,label:'进军目标',leash:9,open:true,distance:distance(actor,point(move.goal)),
        captain:captain?{id:captain.id,name:captain.card.name}:null};
    }
    if(!label||move.leash>=9)return null;
    return {p:move.goal,label,leash:move.leash,distance:distance(actor,point(move.goal))};
  }

  // Read-only inspector snapshot. Use the same profile as actor(), and only
  // show current stamina/action timers when a real saved actor exists.
  function retreatSiteReadout(world,person){
    const task=person?.task,camp=person?.alive&&S.reportCamp(world,person.camp);
    if(!person?.alive||person.embarked||person.trip||task?.type!=='withdraw'||
       !camp||(!person.militia&&camp.leader!==person.id)||!W.retreatShelterAt(world,camp,task.target))return null;
    const building=camp.buildings.find(b=>b.p===task.target);
    if(!building)return null;
    const sheltered=W.shelteringFromBattle(world,person,camp);
    const path=task.path?.slice(task.cursor??0)??[];
    return {p:building.p,type:building.type,sheltered,
      land:W.safeWalk(world.map,person.p)&&path.every(q=>W.safeWalk(world.map,q))&&
        W.retreatPathValid(world,person,task.target,path),steps:path.length};
  }

  function combatReadout(world,person) {
    const profile=profileFor(person).profile, key='p:'+person.id;
    const saved=world.warState?.actors?.[key];
    const actor=person.alive&&!person.embarked&&!person.trip&&person.insideBuilding==null&&saved&&
      Number.isFinite(saved.x)&&Number.isFinite(saved.y)&&tileOf(saved)===person.p?saved:null;
    const live=actor?viewByWorld.get(world)?.units.find(unit=>unit.key===key&&unit.hp&&unit.person===person):null;
    const hasContact=Boolean(live?.contact?.hp&&currentActor(world,live.contact));
    const weapon=profile.weapon, ready=actor?.abilityReady??person.abilityReady??{};
    const abilities=Object.fromEntries((person.card.abilities??[]).map(id=>[id,Math.max(0,(ready[id]??0)-world.warClock)]));
    return {
      weapon, range:WEAPONS[weapon].range, maxStamina:profile.maxStamina,
      dodge:profile.actionChance, active:Boolean(actor), stamina:Number.isFinite(actor?.stamina)?actor.stamina:null,
      stun:actor?.stun??0, motion:actor?.motion??0, actionCooldown:actor?.actionCooldown??0,
      retreat:Boolean(actor?.retreat||person.task?.type==='withdraw'),
      retreatSite:retreatSiteReadout(world,person),
      contact:live?hasContact:null,
      bowBraced:live?Boolean(live.bowBraced&&hasContact&&!live.retreat&&!live.stun&&!live.motion&&canShoot(world.map,live,live.contact,world)):null,
      lineBraced:live?Boolean(live.lineBraced && hasContact && !live.retreat && !live.stun && !live.motion):null,
      formationRally:live?Boolean(live.formationRally&&!live.retreat&&!live.stun&&!live.motion):null,
      lineFilling:live?Boolean(!live.formationRally&&live.lineFillChoice&&hasContact&&live.contact.key===live.lineFillChoice&&
        !live.retreat&&gapTo(live,live.contact)>WEAPONS[live.weapon].range):null,
      directive:live?.move?.battleCommand??null,
      moraleShock:live?.moraleShock?.until>world.warClock?{captain:Boolean(live.moraleShock.captain),cause:live.moraleShock.cause}:null,
      panic:root.ShanheKingdoms.militaryPanic(world,person)?(person.task?.type==='flee'?'fleeing':'regroup'):null,
      resolve:live?.battleWill?.lastStand&&!live.retreat?'lastStand':live?.battleWill?'ordinary':null,
      post:live?armyPostReadout(world,live):null,
      abilities,
      spirit:person.alive?spiritReadout(world,person):null,
      lineBreaker:lineBreakerReadout(world,person,weapon,actor,live,ready),
      banner:live?viewByWorld.get(world)?.bannerFrames?.at(-1)?.casters.get(person.id)??null:null,
      bannerSupport:live?viewByWorld.get(world)?.bannerFrames?.at(-1)?.recipients.get(person.id)??null:null
    };
  }

  // A read-only regiment snapshot: count the actual enrolled, surviving people,
  // not a roster ceiling or distant enemies guessed from their positions.
  // Only live runtime contacts are evidence of a current fight.
  const regimentActorIndex=new WeakMap();
  function regimentReadout(world,camp,detail=true){
    const army=camp?.army;
    if(!army?.soldiers?.length)return null;
    const K=root.ShanheKingdoms,view=viewByWorld.get(world);
    const warNow=Object.values(world.relations).some(pair=>pair.tribes?.includes(camp.tribe)&&K.war(pair));
    let index=view&&regimentActorIndex.get(view);
    if(view&&!index){index=new Map(view.units.filter(a=>a.person?.id&&a.key==='p:'+a.person.id).map(a=>[a.person.id,a]));regimentActorIndex.set(view,index);}
    const actual=id=>{
      const p=S.personAt(world,id);
      return p?.alive&&p.hp>0&&p.camp===camp.id&&p.militia?p:null;
    };
    const captain=actual(army.captain),leader=index?.get(army.captain);
    const commandNames={advance:'稳步推进',press:'猛攻锋矢',flank:'奇袭绕后',hold:'固守阵地',lastStand:'死战不退',regroup:'有序撤军'};
    const state={registered:0,active:0,contacts:0,localContacts:0,braced:0,ranged:0,closing:0,withdraw:0,panic:0,regroup:0,embarked:0,sheltered:0,command:null,strikeReady:0,localStrikeReady:0,windup:0,readyIds:[],approachIds:[],bracedIds:[],rangedIds:[],contactIds:[],withdrawIds:[],runtime:Boolean(view),
      uncommanded:army.captain==null&&army.stage==='muster'&&army.regroupUntil!=null,returningUncommanded:0,returningIds:[]};
    const readyLeader=captain&&!captain.embarked&&captain.insideBuilding==null&&
      !['withdraw','flee'].includes(captain.task?.type)&&!leader?.retreat&&!K.militaryPanic(world,captain);
    const leaderPos=readyLeader?(leader?.person===captain&&leader.hp?leader:point(captain.p)):null;
    for(const id of new Set(army.soldiers)){
      const p=actual(id);if(!p)continue;
      state.registered++;
      const a=index?.get(id),live=a?.person===p&&a.hp&&a.homeCamp===camp.id&&a.faction===camp.tribe&&
        a.move?.camp===camp&&(a.move.army||a.move.intercept)&&!a.move.boarding&&!a.move.treeFight&&!p.attackTarget&&currentActor(world,a);
      if(p.embarked){state.embarked++;continue;}
      if(K.militaryPanic(world,p)||a?.panicLeaving){state.panic++;continue;}
      if(p.task?.type==='withdraw'||a?.retreat||world.warState?.actors?.['p:'+id]?.retreat){
        state.withdraw++;if(detail)state.withdrawIds.push(id);
        if(W.shelteringFromBattle(world,p,camp))state.sheltered++;
        continue;
      }
      if(p.insideBuilding!=null||p.trip||p.guard||p.task?.type==='flee')continue;
      if(!live||!warNow)continue;
      state.active++;
      if(state.uncommanded&&a.move.uncommanded){
        state.returningUncommanded++;if(detail)state.returningIds.push(id);
      }
      if(a.move.battleCommand===army.battleCommand&&Object.hasOwn(commandNames,army.battleCommand))state.command=army.battleCommand;
      if(a.move.battleCommand==='regroup'&&army.battleCommand==='regroup'&&army.stage==='muster'){state.regroup++;continue;}
      const target=a.windupTarget?.hp?a.windupTarget:a.contact;
      if(!p.inCombat||!target?.hp||target===a||!K.enemies(world,a.faction,target.faction))continue;
      if(target.person?.id){const enemy=S.personAt(world,target.person.id);
        if(enemy!==target.person||!enemy.alive||enemy.hp<=0||enemy.embarked||enemy.insideBuilding!=null||!currentActor(world,target)||S.reportCamp(world,enemy.camp)?.tribe!==target.faction)continue;}
      else if(target.structure&&(!world.camps.includes(target.camp)||target.camp.tribe!==target.faction||
        target.building&&(!target.camp.buildings.includes(target.building)||target.building.ruin||target.building.hp<=0)))continue;
      else if(target.boat&&(!world.boats.includes(target.boat)||target.boat.ownerTribe!==target.faction||target.boat.p!==tileOf(target)))continue;
      // Real contact means the target has been selected by the battle engine;
      // the three detail counts are subsets, not invented attack events.
      state.contacts++;
      if(leaderPos&&distance(a,leaderPos)<=5)state.localContacts++;
      const strike=view?.regimentReady?.get(id);
      const ready=Boolean(strike?.source===a&&strike.target===target&&!a.formationRally&&
        (strike.windup||view.regimentRevision===world.map.revision||
          gapTo(a,target)<=WEAPONS[a.weapon].range&&
          (a.weapon==='bow'?fortifiedLine(world.map,a,target,rock,world,watchtowerOrigin(a)):landBetween(world.map,a,target,world))));
      if(ready){state.strikeReady++;if(strike.windup)state.windup++;
        if(leaderPos&&distance(a,leaderPos)<=5)state.localStrikeReady++;
        if(detail)state.readyIds.push(id);
      }
      if(!detail)continue;
      state.contactIds.push(id);
      if(a.lineBraced&&!a.stun&&!a.motion&&a.weapon!=='bow'&&gapTo(a,target)<=WEAPONS[a.weapon].range&&landBetween(world.map,a,target,world)){
        state.braced++;state.bracedIds.push(id);
      }else if(a.weapon==='bow'&&!a.stun&&!a.motion&&canShoot(world.map,a,target,world)){
        state.ranged++;state.rangedIds.push(id);
      }else if(!a.stun&&!a.motion&&Math.hypot(a.driveX??0,a.driveY??0)>.25&&
          (gapTo(a,target)>WEAPONS[a.weapon].range||!(a.weapon==='bow'?clearShotLine(world.map,a,target,world):landBetween(world.map,a,target,world)))){
        state.closing++;
        if(!ready)state.approachIds.push(id);
      }
    }
    state.commandLabel=state.command?commandNames[state.command]:null;
    return state;
  }

  function lineBreakerReadout(world,person,weapon,actor,live,ready){
    const spec=root.ShanheWorldAbilities?.resolve(person.card).find(s=>s.implementation==='line-breaker');
    if(!spec)return null;
    const remaining=Math.max(0,(ready?.[spec.id]??0)-world.warClock);
    const visual=viewByWorld.get(world);
    let latest=null;
    for(const event of visual?.effects??[])if(event.type==='lineBreak'&&event.unit?.person?.id===person.id&&
      event.time<=world.warClock&&(!latest||event.time>latest.time))latest=event;
    const target=latest?.target?.person?.id?S.personAt(world,latest.target.person.id):null;
    return {remaining,weaponCorrect:weapon==='hammer',legend:Boolean(person.legend),active:Boolean(actor),
      stamina:actor?.stamina??null,eligible:Boolean(person.alive&&person.legend&&weapon==='hammer'&&live&&!live.retreat&&!live.stun&&
        person.militia&&!person.attackTarget&&(live.move?.army||live.move?.intercept)&&!live.move.boarding&&!live.move.treeFight&&
        live.move.camp?.army?.soldiers.includes(person.id)&&['march','besiege','defend'].includes(live.move.camp?.army?.stage)&&
        live.hp>=live.maxHp*.35&&live.stamina>=18&&!remaining),
      lastTarget:target?{id:target.id,name:target.card.name}:null,
      lastRemaining:latest&&target?.alive?Math.max(0,Math.min(latest.until-world.warClock,visual.units.find(u=>u.person.id===target.id)?.stun??0)):0};
  }

  function spiritOwnerRecordValid(world,owner,spirit=null){
    if(!owner?.alive||!owner.legend||owner.embarked||owner.expeditionBoat||owner.trip||owner.insideBuilding!=null||
       owner.task?.type==='withdraw'||owner.task?.type==='flee')return false;
    const camp=S.reportCamp(world,owner.camp),actor=world.warState?.actors?.['p:'+owner.id];
    if(!camp||!actor||actor.retreat||!Number.isFinite(actor.x)||!Number.isFinite(actor.y)||tileOf(actor)!==owner.p||
       camp.army?.soldiers?.includes(owner.id)&&['boarding','sailing'].includes(camp.army.stage)||
       !root.ShanheWorldAbilities?.resolve(owner.card).some(spec=>spec.implementation===SPIRIT_DESIGN))return false;
    const faction=camp.tribe,target=S.personAt(world,owner.attackTarget);
    const fighting=manualBattle(world,owner,target)||world.units.some(u=>u.attackTarget===owner.id&&manualBattle(world,u,owner))||Object.values(world.relations).some(pair=>pair.tribes?.includes(faction)&&root.ShanheKingdoms.war(pair))||
      world.raids.some(raid=>raid.breakthrough<=S.dayOf(world)&&raid.people.some(u=>u.hp>0)&&
        (raid.camp===camp.id||S.distance(raid.p,camp.p)<=24));
    const treeRival=W.localContestPresent(world,owner);
    if(!fighting&&!treeRival)return false;
    return !spirit||spirit.ownerCamp===owner.camp&&spirit.faction===faction&&spirit.hp>0&&spirit.expires>world.warClock&&
      Number.isInteger(spirit.p)&&spirit.p>=0&&spirit.p<S.WIDTH*S.HEIGHT&&!S.isWater(world.map.tiles[spirit.p])&&
      world.map.tiles[spirit.p]!==S.T.rock&&!world.map.fire?.[spirit.p];
  }

  function spiritReadout(world,person){
    const spec=root.ShanheWorldAbilities?.resolve(person.card).find(x=>x.implementation===SPIRIT_DESIGN);
    if(!spec)return null;
    const saved=world.warState?.actors?.['p:'+person.id],ready=saved?.abilityReady??person.abilityReady??{};
    const faction=S.reportCamp(world,person.camp)?.tribe;
    const valid=spiritOwnerRecordValid(world,person);
    const recruits=valid?(world.recruits??[]).filter(u=>isSpirit(u)&&u.owner==='p:'+person.id&&spiritOwnerRecordValid(world,person,u)):[];
    return {remaining:Math.max(0,(ready[spec.id]??0)-world.warClock),
      chanting:valid&&Number.isFinite(ready[spec.id+':chant'])&&ready[spec.id+':chant']>world.warClock,
      recruits:recruits.map(u=>({key:u.key,p:u.p,hp:u.hp,maxHp:u.maxHp,remaining:Math.max(0,u.expires-world.warClock)}))};
  }

  // Called only for a real resolved contact by the observer. A chosen
  // priority is not a buff, nor a claim that the ally has been rescued.
  function escortIntent(world,actor,target) {
    const choice=actor?.escortChoice, ally=choice?.ally;
    if(!choice || choice.target!==target || actor.contact!==target ||
       !actor.hp || actor.retreat || actor.stun || actor.move?.boarding ||
       actor.hp<actor.maxHp*RETREAT_RECOVER || actor.person.attackTarget ||
       !(target?.hp>0) || target.retreat || target.stun || target.move?.boarding ||
       (target.windupTarget?.hp?target.windupTarget:target.contact)!==ally ||
       !(ally?.hp>0) || !ally.retreat || ally.faction!==actor.faction ||
       ally.homeCamp!==actor.homeCamp || distance(actor,ally)>6 ||
       gapTo(actor,target)>SELF_DEFENSE_RANGE || !landBetween(world.map,actor,target,world) ||
       gapTo(target,ally)>WEAPONS[target.weapon]?.range ||
       !(target.weapon==='bow'?clearShotLine(world.map,target,ally,world):landBetween(world.map,target,ally,world)))return null;
    const person=S.personAt(world,ally.person?.id), source=actor.person;
    if(!person?.alive || !(person.hp>0) || person!==ally.person || person.embarked || person.trip ||
       person.insideBuilding!=null || person.camp!==source.camp || source.camp!==actor.homeCamp ||
       (source.task?.type==='withdraw'||source.task?.type==='flee') ||
       person.task?.type!=='withdraw' || S.reportCamp(world,person.camp)?.tribe!==actor.faction)return null;
    return {allyId:person.id,allyKey:ally.key,allyName:person.card.name,allyP:person.p};
  }

  function canEngageRanged(world,unit,p,radius,structure=false) {
    const map=world.map,faction=S.reportCamp(world,unit.camp)?.tribe,
      from={...point(unit.p),faction},target={...point(p),radius,structure,
        type:structure?W.fortificationAt(map,p)?.building.type:undefined};
    if(gapTo(from,target)>ENGAGE_RANGE || profileFor(unit).profile.weapon!=='bow')return false;
    const walk=W.fortificationHas(map)?(m,q)=>shoreLand(m,q)&&!W.militaryWallBlocks(world,q,faction):shoreLand;
    return canShoot(map,from,target,world) ||
      Boolean(firingPosition(world,unit.p,target,W.routes(map,unit.p,DETOUR_STEPS,null,walk),faction));
  }
  const battleCellSize = 8; // Two cells on either side cover the full disengagement range.
  const gridStride=Math.ceil(S.WIDTH/battleCellSize)+4, crowdStride=Math.ceil(S.WIDTH/2)+2;
  const gridKey = unit => (Math.floor(unit.y / battleCellSize)+2)*gridStride+Math.floor(unit.x / battleCellSize)+2;
  const crowdKey = unit => (Math.floor(unit.y / 2)+1)*crowdStride+Math.floor(unit.x / 2)+1;
  const raiderCard = (level,i) => {
    const step = Math.min(2, Math.floor(level / 5));
    if (i === 0) return { name:'流寇头目', tier:1, base:[5+step,5+step,5,4,3,5+step], skills:[], temper:['好战'] };
    return { name:'流寇', tier:0, base:[4+(i%2),4+(i%2),4+(i%3),3,3,4+(i%2)], skills:[], temper:['好战'] };
  };

  function manualBattle(world, source, target) {
    return Boolean(source?.alive && target?.alive && S.ageOf(world,source)>=18 && S.ageOf(world,target)>=18 && !source.embarked && !target.embarked && !source.quarrel && !target.quarrel && !source.trip && !target.trip &&
      !source.guard && !target.guard && (source.legend || target.legend || (source.camp && target.camp &&
        S.reportCamp(world,source.camp)?.tribe !== S.reportCamp(world,target.camp)?.tribe)));
  }

  function marchFlow(world, to) {
    let flows = routesByWorld.get(world);
    if (!flows || flows.revision !== W.traversalRevision(world.map)) routesByWorld.set(world,flows = { revision:W.traversalRevision(world.map),paths:new Map() });
    let flow = flows.paths.get(to);
    if (!flow) {
      flow = W.landRoute(world,to).previous;
      if (flows.paths.size >= 24) flows.paths.delete(flows.paths.keys().next().value);
      flows.paths.set(to,flow);
    }
    return flow;
  }

  function fortificationGateSignature(world){
    // Only closed-gate decisions, terrain revision and ownership matter.
    // Gate states change immediately on real treaties; no stale march flow.
    return Object.entries(world.relations).filter(([,pair])=>root.ShanheKingdoms.war(pair))
      .map(([key])=>key).sort().join(',')+'|'+world.camps.map(c=>c.id+':'+c.tribe).join(',');
  }
  function fortifiedFlow(world,signature,key,make){
    const revision=W.traversalRevision(world.map),fire=world.map.fireRevision;
    let entry=fortifiedFlowsByWorld.get(world);
    if(!entry||entry.revision!==revision||entry.fire!==fire||entry.signature!==signature){
      entry={revision,fire,signature,paths:new Map()};fortifiedFlowsByWorld.set(world,entry);
    }
    let flow=entry.paths.get(key);
    if(flow){entry.paths.delete(key);entry.paths.set(key,flow);return flow;}
    flow=make();
    if(entry.paths.size>=32)entry.paths.delete(entry.paths.keys().next().value);
    entry.paths.set(key,flow);return flow;
  }
  function fortifiedApproachFlow(world,camp,faction,signature){
    return fortifiedFlow(world,signature,'approach:'+camp.id+':'+faction,()=>{
      const map=world.map,length=map.tiles.length,previous=new Int16Array(length).fill(-1),queue=new Int16Array(length);
      let tail=0;const allowed=p=>W.safeWalk(map,p)&&!W.militaryWallBlocks(world,p,faction);
      // One multi-source search gives every assault soldier a route to the
      // nearest reachable exterior wall face, not eight full searches each.
      for(const b of camp.buildings)if(W.fortificationType(b.type)&&b.hp>0){
        for(const p of W.neighbors(b.p))if(p>=0&&previous[p]<0&&allowed(p)&&!W.insideFortification(camp,p)){
          previous[p]=p;queue[tail++]=p;
        }
      }
      for(let i=0;i<tail;i++){
        const p=queue[i];for(const q of W.neighbors(p))if(q>=0&&previous[q]<0&&allowed(q)){
          previous[q]=p;queue[tail++]=q;
        }
      }
      return previous;
    });
  }

  function pressureDay(world) {
    const day = S.dayOf(world);
    world.raids = world.raids.filter(raid => {
      if (raid.ends > day && raid.people.some(person => person.hp > 0)) {
        if (!raid.camp || !S.members(world,{ id:raid.camp }).length) raid.camp = raidTarget(world,raid.p)?.id ?? null;
        return true;
      }
      const survivors=raid.people.some(person=>person.hp>0);
      if(!survivors){
        const where=raid.people.find(person=>person.hp===0)?.p ?? raid.p;
        for(const unit of world.units)if(unit.alive && unit.camp===raid.camp && unit.militia && S.distance(unit.p,where)<=12)
          W.moodEvent(world,unit,15,'击退了流寇','happy');
      }
      W.log(world,'威胁',survivors?'流寇撤离了这一带。':'一支流寇已被击溃。',raid.p);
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
    const pop = S.members(world, target).length;
    const guards = S.members(world, target).filter(u => u.militia).length;
    const count = Math.max(2, Math.min(5, 1 + Math.floor(pop / 8) + (guards >= 3 ? 1 : 0)));
    spawnRaid(world,p,target,count,false);
  }

  function raidTarget(world,p) {
    const reachable = W.routes(world.map,p);
    return world.camps.filter(camp => camp.formed && reachable.steps[camp.p]>=0 && S.members(world,camp).length)
      .sort((a,b)=>reachable.steps[a.p]-reachable.steps[b.p])[0];
  }

  const warningRaid=new WeakMap();
  function raidWarningTile(world,event){
    const linked=warningRaid.get(event) ?? (Number.isSafeInteger(event?.sequence) &&
      world.raids.find(raid=>raid.warningSequence===event.sequence && raid.p===event.at));
    if(!linked || !world.raids.some(raid=>raid.id===linked.id && raid===linked)
      || linked.ends<=S.dayOf(world))return null;
    const leader=linked.people.find(person=>person.hp>0 && Number.isInteger(person.p)
      && person.p>=0 && person.p<S.WIDTH*S.HEIGHT);
    return leader && leader.p!==event.at?leader.p:null;
  }

  function spawnRaid(world,p,target=raidTarget(world,p),count=4,manual=true) {
    if (!S.isWalkable(world.map,p) || S.isWater(world.map.tiles[p]) || world.raids.length>=12) return null;
    const day = S.dayOf(world);
    const id = (world.nextRaidId ?? 0) + 1;
    world.nextRaidId = id;
    const people = Array.from({ length:count },(_,i) => {
      const card = raiderCard(world.level,i);
      const hp = i === 0 ? 110 + Math.min(15, Math.floor(world.level / 2) * 3) : 85 + (i % 4) * 5;
      return { key:`r:${id}:${i}`, p, card, hp, maxHp:hp };
    });
    const raid = { id,p,camp:target?.id ?? null,ends:day+16,breakthrough:day+(manual?0:2),people };
    world.raids.push(raid);
    W.log(world,'威胁',`出现 ${count} 名流寇${target ? `，正在向${target.name}推进` : '，在原地扎营'}。`,p);
    // Optional v13 linkage; old archives without it remain historical locations.
    raid.warningSequence=world.events[0].sequence;
    warningRaid.set(world.events[0],raid);
    return raid;
  }

  function placeArmy(world,missions) {
    for (const camp of world.camps) {
      const army=camp.army, stage=army?.stage;
      if (stage!=='muster' && stage!=='defend' && stage!=='return') continue;
      if (!army.soldiers.some(id=>missions.get(id)?.army)) continue;
      // The muster quorum and return completion are measured from the camp itself.
      const enclosed=stage==='defend'&&camp.fortification?.established&&
        ['hold','lastStand'].includes(army.battleCommand);
      const militaryCenter=stage==='muster'?camp.p:W.militaryCenter(world,camp);
      // An outer barracks/watchtower may still serve as a rally point in
      // peace, but a defensive order in an enclosed town posts soldiers inside.
      const center=enclosed&&!W.insideFortification(camp,militaryCenter)?camp.p:militaryCenter;
      const land=W.landRoute(world,camp.p).steps;
      const formation=new Set(), total=army.soldiers.length;
      for (let i=0;i<total;i++) {
        const id=army.soldiers[i], move=missions.get(id);
        const slot=W.ringSlot(world,center,i,total,stage==='muster'?2:3,
          stage==='muster'?5:stage==='return'?6:7,{formation,filter:p=>land[p]>=0 &&
            (!enclosed||W.insideFortification(camp,p))&&
            (stage!=='return' || S.distance(camp.p,p)<=6)});
        if (!move?.army || move.boarding || move.anchor!=null || land[S.personAt(world,id)?.p]<0) continue;
        const goal=slot>=0?slot:stage==='return' && center!==camp.p
          ?W.ringSlot(world,camp.p,i,total,3,6,{formation,filter:p=>land[p]>=0}):-1;
        const homeFallback=returningRegimentOrder(S.personAt(world,id),move)&&land[camp.p]>=0&&W.safeWalk(world.map,camp.p)?camp.p:null;
        move.goal=goal>=0?goal:homeFallback;
        move.slot=Number.isInteger(move.goal);
        if(stage==='defend'&&['hold','lastStand'].includes(move.battleCommand)){
          // No fabricated post if terrain has no viable slot. Camp center
          // remains a legitimate fallback only on safe reachable ground.
          if(!move.slot&&land[camp.p]>=0&&W.safeWalk(world.map,camp.p)){move.goal=camp.p;move.slot=true;}
          if(move.slot){move.hold=true;move.leash=5;}
        }
      }
    }
  }

  // Assign a bounded portion of the actual holding regiment to the threatened
  // wall faces. No external pursuers, new militia, fabricated attacks or save
  // state: the existing real defence command, local threat list and slots own
  // every move. Unthreatened directions retain their original reserve posts.
  function postWallDefenders(world,camp,missions,warIntruders){
    if(!camp.fortification?.established||camp.army?.stage!=='defend'||!warIntruders.length)return;
    const ring=W.fortificationRing(camp),groups=new Map();
    // An established ring may have real traversable gaps. Continue the
    // response while actual invaders are on the inside near a breach, rather
    // than dissolving the local line the instant they cross the wall.
    const gaps=ring.filter(({p})=>!W.fortificationAt(world.map,p)&&W.safeWalk(world.map,p));
    for(const {person} of warIntruders){
      const inside=W.insideFortification(camp,person.p);
      const faces=inside?gaps:ring;
      let face=null,best=inside?4.51:2.51;
      for(const segment of faces){
        const gap=S.distance(segment.p,person.p);
        if(gap<best){face=segment;best=gap;}
      }
      if(!face)continue;
      const side=face.axis==='h'?(S.yOf(face.p)<S.yOf(camp.p)?'north':'south'):
        (S.xOf(face.p)<S.xOf(camp.p)?'west':'east');
      if(!groups.has(side))groups.set(side,{faces:[],breaches:[],count:0,assigned:0});
      const group=groups.get(side);
      group.faces.push(face.p);if(inside)group.breaches.push(face.p);group.count++;
    }
    if(!groups.size)return;
    const candidates=camp.army.soldiers.map(id=>({person:S.personAt(world,id),move:missions.get(id)}))
      .filter(({person,move})=>defendingRegimentOrder(person,move)&&person.task?.type!=='withdraw'&&person.task?.type!=='flee'&&
        !person.trip&&!person.guard&&!person.quarrel&&!person.expeditionBoat&&!person.embarked&&
        !root.ShanheKingdoms.militaryPanic(world,person));
    if(!candidates.length)return;
    const interior=p=>W.insideFortification(camp,p)&&W.safeWalk(world.map,p);
    if(!interior(camp.p))return;
    const land=W.routes(world.map,camp.p,34,null,(map,p)=>interior(p)).steps;
    const formation=new Set(camp.army.soldiers.map(id=>missions.get(id)?.goal).filter(Number.isInteger));
    const fronts=[...groups.values()];
    for(const g of fronts){
      const faces=g.breaches.length?g.breaches:g.faces;
      faces.sort((a,b)=>a-b);g.anchor=faces[Math.floor(faces.length/2)];
    }
    // At least one post per threatened front when numbers allow, then
    // distribute by relative pressure. Keep a reserve for sparse attackers.
    const limit=Math.min(candidates.length,fronts.reduce((n,g)=>n+g.count*2,0));
    for(let i=0;i<limit&&candidates.length;i++){
      const group=fronts.filter(g=>g.assigned<g.count*2).sort((a,b)=>
        (a.assigned>0)-(b.assigned>0)||b.count/(b.assigned+1)-a.count/(a.assigned+1)||a.anchor-b.anchor)[0];
      if(!group)break;
      // Rank by the stable original formation posts, not the moving bodies.
      // Otherwise two guards can swap their near-side destinations each tick.
      candidates.sort((a,b)=>S.distance(a.move.goal,group.anchor)-S.distance(b.move.goal,group.anchor)||a.person.id-b.person.id);
      const {person,move}=candidates.shift(),old=move.goal;
      formation.delete(old);
      const bow=profileFor(person).profile.weapon==='bow';
      const slot=W.ringSlot(world,group.anchor,group.assigned,Math.max(1,group.count*2),bow?2:1,bow?4:3,
        {formation,filter:p=>land[p]>=0});
      if(slot>=0){move.goal=slot;move.wallFront=group.anchor;group.assigned++;}
      else{formation.add(old);group.assigned=group.count*2;}
    }
  }

  function engagements(world,escaping,alive,relations,treeParticipants=[]) {
    const day=S.dayOf(world);
    let frame=ordersByWorld.get(world);
    if (!frame) {
      frame={enemies:new Map(),missions:new Map(),manuals:new Map(),treeContacts:new Map(),byCamp:new Map(),camps:new Map(),
        warTribes:new Set(),activeTribes:new Set(),threats:new Map()};
      ordersByWorld.set(world,frame);
    }
    const {enemies,missions,manuals,treeContacts,byCamp,camps,warTribes,activeTribes,threats}=frame;
    for (const buffer of Object.values(frame)) buffer.clear();
    for (const [id,people] of S.membersByCamp(world)) {
      byCamp.set(id,people.some(unit=>unit.embarked) ? people.filter(unit=>!unit.embarked) : people);
    }
    for (const camp of world.camps) camps.set(camp.id,camp);
    const link = (a,b) => {
      if (!enemies.has(a)) enemies.set(a,new Set());
      if (!enemies.has(b)) enemies.set(b,new Set());
      enemies.get(a).add(b);
      enemies.get(b).add(a);
    };
    const K=root.ShanheKingdoms;
    for (const pair of relations) if(K.war(pair)) {
      link(...pair.tribes);
      warTribes.add(pair.tribes[0]);
      warTribes.add(pair.tribes[1]);
    }
    K.armyOrders(world,missions,byCamp,enemies);
    placeArmy(world,missions);
    const raids = world.raids.filter(raid => day >= raid.breakthrough && raid.people.some(person => person.hp > 0));
    for (const camp of camps.values()) if (camp.formed) activeTribes.add(camp.tribe);
    for (const raid of raids) {
      for (const tribe of activeTribes) link(tribe,-raid.id);
    }
    for (const raid of raids) for (const person of raid.people) if(person.hp>0) {
      if(!threats.has(-raid.id)) threats.set(-raid.id,[]);
      threats.get(-raid.id).push({person,raid});
    }
    for(const person of alive) if(!person.embarked && person.militia && !K.militaryPanic(world,person)){
      const camp=camps.get(person.camp);
      if(!camp || escaping.has(person.id) || S.ageOf(world,person)<18)continue;
      if(!threats.has(camp.tribe))threats.set(camp.tribe,[]);
      threats.get(camp.tribe).push({person});
    }
    const {zoneAt,landConnected} = root.ShanheSandbox;
    const prevActors = world.warState?.actors ?? null;
    const prevAlert = alertByWorld.get(world);
    const nextAlert = new Set();
    let siegeEntry = siegeByWorld.get(world);
    if (!siegeEntry) { siegeEntry = { tick: world.tick, camps: new Map() }; siegeByWorld.set(world, siegeEntry); }
    siegeEntry.tick = world.tick;
    siegeEntry.camps.clear();
    for(const camp of camps.values()){
      if(!camp.formed)continue;
      const underCapture=(camp.capture ?? 0)>0;
      const rivals=enemies.get(camp.tribe);
      if(!rivals && !underCapture)continue;
      const wasAlert = Boolean(prevAlert?.has(camp.id) || underCapture);
      const alertRadius = underCapture ? 18 : wasAlert ? DISENGAGE_RANGE : ENGAGE_RANGE;
      const raidIntruders=[], warIntruders=[];
      if(rivals) for(const faction of rivals){
        const list=threats.get(faction);
        if(!list)continue;
        for(const entry of list){
          const inZone=world.zoneCamps[zoneAt(entry.person.p)]===camp.id;
          const dist=S.distance(camp.p,entry.person.p);
          if(entry.raid){
            // A land raid cannot enter a settlement across a disconnected bank.
            // A real ford or land route still permits an ordinary defense alert.
            if((inZone || dist<=alertRadius || entry.raid.camp===camp.id && dist<=18) &&
                landConnected(world,camp.p,entry.person.p)) raidIntruders.push(entry);
          }else if(activeWarIntruder(world,entry.person) && (inZone || dist<=alertRadius) && landConnected(world,camp.p,entry.person.p)){
            warIntruders.push(entry);
          }
        }
      }
      if(!raidIntruders.length && !warIntruders.length && !underCapture)continue;
      nextAlert.add(camp.id);
      postWallDefenders(world,camp,missions,warIntruders);
      const locals=byCamp.get(camp.id) ?? [];
      const closeWar=warIntruders.filter(({person})=>S.distance(person.p,camp.p)<=(wasAlert?10:8)&&W.insideFortification(camp,person.p));
      const warInside=closeWar.length>0;
      const kingCrisis=warInside || underCapture;
      if(kingCrisis) siegeEntry.camps.set(camp.id,closeWar);
      const raidInside=raidIntruders.some(({person})=>S.distance(person.p,camp.p)<=(wasAlert?10:8));
      const raidUrgent=raidIntruders.some(({person})=>world.zoneCamps[zoneAt(person.p)]===camp.id || S.distance(person.p,camp.p)<=14);
      const sanctuary=camp.buildings.find(b=>(b.type==='capital'||b.type==='hall')&&W.retreatShelterAt(world,camp,b.p))?.p;
      const rallyPoint=W.militaryCenter(world,camp);
      for(const unit of locals){
        if(escaping.has(unit.id) || unit.trip || unit.guard || unit.quarrel || unit.expeditionBoat || K.militaryPanic(world,unit))continue;
        const age=S.ageOf(world,unit), ruler=camp.leader===unit.id;
        const savedActor = prevActors?.['p:' + unit.id];
        const retreatingNow = unit.task?.type === 'withdraw' || Boolean(savedActor?.retreat);
        const healthyAdult = age >= 18 && (retreatingNow ? unit.hp >= unit.maxHp * RETREAT_RECOVER : unit.hp >= unit.maxHp * RETREAT_TRIGGER);
        // Keep a wounded defender's routed withdrawal instead of overwriting it with flee.
        // A route that is unavailable (or blocked by hunger) still falls through to local evasion.
        let royalOrderAttempted=false;
        if(retreatingNow && !healthyAdult && !unit.attackTarget && !W.withdrawBlocked?.(world,unit,camp)){
          if(ruler&&kingCrisis){
            W.ensureRoyalRetreat(world,unit,camp);royalOrderAttempted=true;
          }else if(unit.task?.type!=='withdraw'){
            const shelter=ruler?sanctuary:W.hasHome(world,unit,camp)?unit.home:null;
            W.orderRetreat(world,unit,camp,shelter);
          }
          if(unit.task?.type==='withdraw'){
            // While still in contact the same battle pursues this actor; afterwards the normal
            // resident task can continue the route, including entering at its actual destination.
            if(savedActor?.wasEngaged && unit.insideBuilding==null)
              missions.set(unit.id,{goal:unit.task.target,camp,assault:false,intercept:true});
            else missions.delete(unit.id);
            continue;
          }
        }
        if(ruler && kingCrisis){
          if(unit.task && KING_PEACE_TASKS.has(unit.task.type)) W.interrupt(world,unit);
          if(healthyAdult){
            let targetEnemy=null, bestDist=Infinity;
            const kingRange = savedActor ? DISENGAGE_RANGE : 14;
            for(const entry of [...warIntruders,...raidIntruders]){
              const d=Math.min(S.distance(entry.person.p,unit.p),S.distance(entry.person.p,camp.p));
              if(d<=kingRange && d<bestDist){bestDist=d;targetEnemy=entry;}
            }
            missions.set(unit.id,{goal:targetEnemy?targetEnemy.person.p:rallyPoint,camp,assault:false,intercept:true});
          }else if(!royalOrderAttempted){
            W.ensureRoyalRetreat(world,unit,camp);
          }
          continue;
        }
        if(fireDuty(world,unit) && !unit.attackTarget){
          // Keep the existing fire route unless a real reachable hostile is close.
          // This applies to the individual, not the city's broad alarm radius.
          const radius=savedActor?.wasEngaged?SELF_DEFENSE_RANGE+2:SELF_DEFENSE_RANGE;
          let near=null,best=radius+.001;
          for(const entry of [...raidIntruders,...warIntruders]){
            const d=S.distance(entry.person.p,unit.p);
            if(d<best && landConnected(world,unit.p,entry.person.p)){near=entry;best=d;}
          }
          if(!near)continue;
          if(healthyAdult && (near.raid || unit.militia || world.laws.angryVillagers)){
            missions.set(unit.id,{goal:near.person.p,camp,assault:false,intercept:true});
          }else{
            W.flee(world,unit,near.person.p);
          }
          continue;
        }
        if(raidIntruders.length){
          let nearestRaid=null, bestDist=Infinity;
          for(const entry of raidIntruders){
            const d=S.distance(entry.person.p,unit.p);
            if(d<bestDist){bestDist=d;nearestRaid=entry;}
          }
          if(healthyAdult && (raidUrgent || unit.militia || ruler)){
            const posted=missions.get(unit.id);
            if(returningRegimentOrder(unit,posted)||defendingRegimentOrder(unit,posted))continue;
            if(!kingCrisis&&!raidInside&&(flankingRegimentOrder(world,unit,posted)||marchingRegimentOrder(world,unit,posted)))continue;
            missions.set(unit.id,{goal:nearestRaid.person.p,camp,assault:false,intercept:true});
            continue;
          }
          if(!healthyAdult && nearestRaid && bestDist<=8 && !unit.attackTarget){
            W.flee(world,unit,nearestRaid.person.p);
            continue;
          }
        }
        if(warIntruders.length){
          const unitRange = savedActor ? DISENGAGE_RANGE : ENGAGE_RANGE;
          let nearestWar = null, bestWarDist = Infinity;
          for (const entry of warIntruders) {
            const d = S.distance(entry.person.p, unit.p);
            if (d < bestWarDist) { bestWarDist = d; nearestWar = entry; }
          }
          const nearWar=closeWar.find(({person})=>S.distance(person.p,unit.p)<=8);
          if(healthyAdult && !ruler && ((unit.militia && (S.distance(unit.p,camp.p)<=15 || bestWarDist<=unitRange)) || world.laws.angryVillagers && !unit.militia && bestWarDist<=unitRange)){
            const posted=missions.get(unit.id);
            if(returningRegimentOrder(unit,posted)||defendingRegimentOrder(unit,posted))continue;
            if(!kingCrisis&&(flankingRegimentOrder(world,unit,posted)||marchingRegimentOrder(world,unit,posted)))continue;
            // A broad town alert outside the inner defence zone should not
            // dissolve a real fortification escort or an actual boarding order.
            // Inner crisis, direct fire
            // and manual orders retain their existing higher priorities.
            if(!kingCrisis && !unit.attackTarget && posted?.army &&
               (posted.boarding && posted.leash>=0 && posted.leash<=2 ||
                posted.hold && camp.army?.stage==='escort' && camp.project?.p===posted.goal &&
                ['cannon','frost'].includes(camp.project?.type)))continue;
            const enemy=nearWar ?? nearestWar ?? warIntruders[0];
            missions.set(unit.id,{goal:enemy.person.p,camp,assault:false,intercept:true,battleCommand:posted?.battleCommand});
          }else if(nearWar && !unit.militia && !ruler && !unit.attackTarget){
            W.flee(world,unit,nearWar.person.p);
          }
        }
      }
      // A patrol can cross into hostile territory without a regiment order
      // (e.g. while armies are disabled or orders are being reorganized).
      // If actual local defenders are responding, represent the exposed
      // soldier in the same battle rather than making defenders chase a ghost.
      // Do not invent a new assault order, interrupt a protected task, or
      // enlist an entire distant enemy camp.
      if(warIntruders.length){
        const responders=locals.filter(unit=>(missions.get(unit.id)?.intercept || defendingRegimentOrder(unit,missions.get(unit.id)) ||
          missions.get(unit.id)?.boarding && missions.get(unit.id)?.leash===2) &&
          !unit.attackTarget && unit.hp>=unit.maxHp*RETREAT_TRIGGER &&
          !['withdraw','flee'].includes(unit.task?.type) &&
          !W.shelteringFromBattle(world,unit,camp));
        if(responders.length)for(const {person} of warIntruders){
          if(missions.has(person.id)||person.attackTarget||person.task?.type==='extinguish'||
             world.map.tiles[person.p]===S.T.shallow||!activeWarIntruder(world,person))continue;
          const home=camps.get(person.camp);
          if(!home?.formed || home.leader===person.id)continue;
          if(responders.some(unit=>S.distance(unit.p,person.p)<=ENGAGE_RANGE &&
              landConnected(world,unit.p,person.p))){
            missions.set(person.id,{goal:person.p,camp:home,assault:false,intercept:true});
          }
        }
      }
    }
    alertByWorld.set(world, nextAlert);
    // A worker outside the city alert radius can still meet a roaming band.
    // Only a real nearby, reachable threat interrupts that individual; this
    // is not a new siege alert and never conscripts the distant whole town.
    if(raids.length){
      const nearbyRaids=new Map();
      for(const raid of raids)for(const raider of raid.people)if(raider.hp>0){
        const cell=gridKey(point(raider.p));
        if(!nearbyRaids.has(cell))nearbyRaids.set(cell,[]);
        nearbyRaids.get(cell).push({raider,raid});
      }
      for(const unit of alive){
        if(missions.has(unit.id)||escaping.has(unit.id)||unit.embarked||unit.trip||unit.guard||
           unit.quarrel||unit.expeditionBoat||unit.insideBuilding!=null||unit.attackTarget||
           unit.task?.type==='withdraw')continue;
        const camp=camps.get(unit.camp);
        if(!camp?.formed)continue;
        const cell=gridKey(point(unit.p)),saved=prevActors?.['p:'+unit.id];
        const radius=saved?.wasEngaged?SELF_DEFENSE_RANGE+2:SELF_DEFENSE_RANGE;
        let nearest=null,best=radius+.001;
        for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){
          for(const {raider,raid} of nearbyRaids.get(cell+y*gridStride+x)??[]){
            const d=S.distance(unit.p,raider.p);
            if(d>=best||!enemies.get(camp.tribe)?.has(-raid.id)||!landConnected(world,unit.p,raider.p))continue;
            nearest=raider;best=d;
          }
        }
        if(!nearest)continue;
        if(S.ageOf(world,unit)>=18 && unit.hp>=unit.maxHp*RETREAT_TRIGGER && unit.task?.type!=='flee')
          missions.set(unit.id,{goal:nearest.p,camp,assault:false,intercept:true});
        else W.flee(world,unit,nearest.p);
      }
    }
    // A patrol away from its home camp still needs an arena actor when a marching army reaches it.
    const fieldArmies=new Map();
    for(const [id,move] of missions)if(move.army && !move.boarding && !escaping.has(id)){
      const unit=S.personAt(world,id);
      const key=gridKey(point(unit.p));
      if(!fieldArmies.has(key))fieldArmies.set(key,[]);
      fieldArmies.get(key).push({unit,tribe:move.camp.tribe});
    }
    if(fieldArmies.size)for(const [tribe,entries] of threats){
      const rivals=enemies.get(tribe);
      if(tribe<0 || !rivals)continue;
      for(const {person} of entries){
        if(missions.has(person.id) || person.trip || person.guard || person.quarrel || person.expeditionBoat ||
            person.hp<person.maxHp*RETREAT_TRIGGER || camps.get(person.camp)?.leader===person.id)continue;
        const key=gridKey(point(person.p));
        let nearArmy=false;
        for(let y=-2;y<=2 && !nearArmy;y++)for(let x=-2;x<=2 && !nearArmy;x++){
          nearArmy=Boolean(fieldArmies.get(key+y*gridStride+x)?.some(({unit,tribe})=>
            rivals.has(tribe) && S.distance(person.p,unit.p)<=(fireDuty(world,person)?SELF_DEFENSE_RANGE:ENCOUNTER_RANGE) && landConnected(world,person.p,unit.p)));
        }
        if(nearArmy)missions.set(person.id,{goal:person.p,camp:camps.get(person.camp),assault:false,intercept:true});
      }
    }
    // A travelling civilian should notice a real hostile marching regiment
    // even outside the home city's alert radius. Respect the civilian-defense law,
    // and do not turn a distant encounter into a settlement-wide siege.
    if(fieldArmies.size && warTribes.size) for(const unit of alive){
      if(unit.militia || missions.has(unit.id) || escaping.has(unit.id) || unit.embarked ||
         unit.trip || unit.guard || unit.quarrel || unit.expeditionBoat || unit.insideBuilding!=null ||
         unit.attackTarget || unit.task?.type==='withdraw')continue;
      const camp=camps.get(unit.camp), rivals=enemies.get(camp?.tribe);
      if(!camp?.formed || !rivals || camp.leader===unit.id)continue;
      const cell=gridKey(point(unit.p)), saved=prevActors?.['p:'+unit.id];
      let nearest=null,best=(saved?.wasEngaged?SELF_DEFENSE_RANGE+2:SELF_DEFENSE_RANGE)+.001;
      for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){
        for(const {unit:foe,tribe} of fieldArmies.get(cell+y*gridStride+x)??[]){
          if(!rivals.has(tribe) || !missions.get(foe.id)?.assault ||
             foe.task?.type==='withdraw' || foe.hp<foe.maxHp*RETREAT_TRIGGER)continue;
          const d=S.distance(unit.p,foe.p);
          if(d>=best || !landConnected(world,unit.p,foe.p))continue;
          nearest=foe;best=d;
        }
      }
      if(!nearest)continue;
      if(world.laws.angryVillagers && S.ageOf(world,unit)>=18 &&
         unit.hp>=unit.maxHp*RETREAT_TRIGGER && unit.task?.type!=='flee')
        missions.set(unit.id,{goal:nearest.p,camp,assault:false,intercept:true});
      else W.flee(world,unit,nearest.p);
    }
    if(warTribes.size){
      const shoreTargets=[], exposed=new Map();
      for(const camp of camps.values())if(camp.formed && warTribes.has(camp.tribe)){
        shoreTargets.push({p:camp.p,faction:camp.tribe,radius:1,structure:true});
        for(const b of camp.buildings)if(S.structures[b.type]?.hp)
          shoreTargets.push({p:b.p,faction:camp.tribe,radius:1,structure:true});
      }
      for(const boat of world.boats)shoreTargets.push({p:boat.p,faction:boat.ownerTribe,radius:.9});
      for(const [faction,entries] of threats)if(warTribes.has(faction))
        for(const {person} of entries)shoreTargets.push({p:person.p,faction,radius:0,person});
      for(const unit of alive){
        const order=missions.get(unit.id);
        if(!unit.militia || unit.embarked || unit.expeditionBoat || unit.trip || unit.guard || unit.quarrel ||
            order?.boarding || order?.hold && order.leash===0 || unit.task?.type==='withdraw' ||
            escaping.has(unit.id) || S.ageOf(world,unit)<18)continue;
        const camp=camps.get(unit.camp),rivals=enemies.get(camp?.tribe);
        if(!rivals || camp.leader===unit.id || profileFor(unit).profile.weapon!=='bow')continue;
        const from={...point(unit.p),faction:camp.tribe};
        const crossesBarrier=t=>rivals.has(t.faction) && S.distance(unit.p,t.p)<=ENGAGE_RANGE+t.radius &&
          (waterBetween(world.map,from,point(t.p)) || !t.structure && !landBetween(world.map,from,point(t.p),world));
        const isExposed=t=>{
          const foe=t.person;
          return foe && foe.insideBuilding==null && !foe.trip && !foe.expeditionBoat && !foe.guard && !foe.quarrel &&
            !foe.attackTarget && foe.task?.type!=='withdraw' && foe.task?.type!=='flee' && S.isWalkable(world.map,t.p) &&
            crossesBarrier(t) && canShoot(world.map,from,point(t.p),world);
        };
        const direct=shoreTargets.find(t=>isExposed(t) && canEngageRanged(world,unit,t.p,t.radius,t.structure));
        const target=direct ?? (!order && shoreTargets.find(t=>crossesBarrier(t) && canEngageRanged(world,unit,t.p,t.radius,t.structure)));
        if(!target)continue;
        if(!order)missions.set(unit.id,{goal:unit.p,camp,assault:false,intercept:true});
        // Keep the archer's army order. Only make the actually exposed soldier visible to combat.
        const foe=direct?.person, home=camps.get(foe?.camp);
        if(home)exposed.set(foe.id,{foe,home});
      }
      // Give an exposed soldier a hitbox without making them path into the water or replacing a real order.
      for(const [id,{foe,home}] of exposed){
        const move=missions.get(id);
        if(!move)missions.set(id,{goal:foe.p,camp:home,assault:false,hold:true,leash:0,fireExposure:fireDuty(world,foe)});
        else if(fireDuty(world,foe)&&!move.boarding)move.fireExposure=true;
      }
    }
    // Local tree or stored-fruit rivalry is scoped to dispatched guards,
    // not an implicit declaration of war between their entire kingdoms.
    for(let i=0;i<treeParticipants.length;i++)for(let j=i+1;j<treeParticipants.length;j++){
      const first=treeParticipants[i],second=treeParticipants[j],u=first.unit,v=second.unit;
      if(!W.localContestRivals(world,first,second)||escaping.has(u.id)||escaping.has(v.id)||
         (missions.has(u.id)&&!missions.get(u.id).treeFight)||(missions.has(v.id)&&!missions.get(v.id).treeFight))continue;
      const keyU='p:'+u.id,keyV='p:'+v.id;
      if(!treeContacts.has(keyU))treeContacts.set(keyU,new Set());
      if(!treeContacts.has(keyV))treeContacts.set(keyV,new Set());
      treeContacts.get(keyU).add(keyV);treeContacts.get(keyV).add(keyU);
      missions.set(u.id,{goal:v.p,camp:camps.get(u.camp),treeFight:true,assault:false,intercept:true});
      missions.set(v.id,{goal:u.p,camp:camps.get(v.camp),treeFight:true,assault:false,intercept:true});
    }
    for (const unit of alive) if (!unit.embarked && unit.attackTarget) {
      const target = S.personAt(world,unit.attackTarget);
      if (escaping.has(unit.id) || escaping.has(target?.id) || !manualBattle(world,unit,target)) continue;
      const a = `p:${unit.id}`, b = `p:${target.id}`;
      if (!manuals.has(a)) manuals.set(a,new Set());
      if (!manuals.has(b)) manuals.set(b,new Set());
      manuals.get(a).add(b); manuals.get(b).add(a);
      missions.set(unit.id,{ goal:target.p,camp:camps.get(unit.camp),assault:true });
      if (!missions.has(target.id)) missions.set(target.id,{ goal:unit.p,camp:camps.get(target.camp),assault:false });
    }
    for(const id of escaping) missions.delete(id);
    return { enemies, missions, manuals, treeContacts, camps, raids, warTribes };
  }

  function clearCells(cells,nearby,active) {
    for (const key of active) {
      cells[key].length=0;
      nearby[key].length=0;
    }
    active.length=0;
  }

  function battleSpace(world) {
    let space=spatialByWorld.get(world);
    if (!space) {
      space={grid:[],crowd:[],nearby:[],crowds:[],activeCells:[],activeCrowds:[]};
      spatialByWorld.set(world,space);
    }
    clearCells(space.grid,space.nearby,space.activeCells);
    clearCells(space.crowd,space.crowds,space.activeCrowds);
    return space;
  }

  class WorldBattle extends AbilityCombatSim {
    constructor(world,orders) {
      super([[]],{ arena:{ width:S.WIDTH,height:S.HEIGHT }, random:() => W.random(world) });
      this.world = world;
      this.orders = orders;
      this.elapsed = world.warClock;
      this.index = new Map();
      this.auras = [];
      this.liveAuras = [];
      this.bannerCasters = [];
      this.spiritCasters=[];this.spiritUnits=[];
      this.bannerGuards = new Map();
      this.roster = {teams:this.teams,living:[]};
      this.separationForce = [0,0];
      Object.assign(this,battleSpace(world));
      this.campModifiers = new Map();
      this.marchOffsets = new Map();
      this.arrowRoster = [];
      this.boats = [];
      this.rangedTargets = [];
      this.localRoutes = new Map();
      this.localRefuges = new Map();
      this.shorePlans = new Map();
      this.flows = new Map();
      this.gateSignature=W.fortificationHas(world.map)?fortificationGateSignature(world):'';
      this.tick = 0;
      this.result = null;
    }

    updateResult() { this.result = null; }

    flow(destination,unit) {
      if(!W.fortificationHas(this.world.map)){let flow=this.flows.get(destination);if(!flow){flow=marchFlow(this.world,destination);this.flows.set(destination,flow);}return flow;}
      const faction=unit?.faction,key=destination+':'+faction;
      let flow=this.flows.get(key);
      if(!flow){
        flow=fortifiedFlow(this.world,this.gateSignature,'flow:'+key,()=>
          W.routes(this.world.map,destination,Infinity,null,(m,p)=>W.safeWalk(m,p)&&!W.militaryWallBlocks(this.world,p,faction)).previous);
        this.flows.set(key,flow);
      }
      return flow;
    }

    // A real same-city dwelling may be reachable on this bank, or much
    // closer than the city center. One reverse multi-source search
    // per camp/faction/layout serves every wounded fighter, not one BFS per
    // fighter or candidate per combat pulse. No new saved fields.
    localRefuge(unit){
      const camp=unit.move?.camp,from=tileOf(unit),world=this.world,map=world.map;
      if(!camp||!unit.person?.militia||unit.homeCamp!==camp.id||
         unit.person.camp!==camp.id||!W.safeWalk(map,from)||W.militaryWallBlocks(world,from,unit.faction))return null;
      const key=camp.id+':'+unit.faction,revision=W.traversalRevision(map),fire=map.fireRevision;
      let entry=this.localRefuges.get(key);
      if(!entry||entry.revision!==revision||entry.fire!==fire||entry.buildings!==camp.buildings||entry.count!==camp.buildings.length){
        const allowed=q=>W.safeWalk(map,q)&&!W.militaryWallBlocks(world,q,unit.faction);
        const sources=[...new Set(camp.buildings.filter(b=>W.retreatShelterAt(world,camp,b.p)&&allowed(b.p)).map(b=>b.p))].sort((a,b)=>a-b);
        const flow=sources.length?fortifiedFlow(world,this.gateSignature,'refuge:'+key+':'+sources.join(','),()=>{
          const n=map.tiles.length,goal=new Int16Array(n).fill(-1),step=new Int16Array(n).fill(-1),
            distance=new Int16Array(n).fill(-1),queue=new Int16Array(n);
          let tail=0;for(const q of sources){goal[q]=q;step[q]=q;distance[q]=0;queue[tail++]=q;}
          for(let head=0;head<tail;head++){
            const q=queue[head];
            for(const next of W.neighbors(q))if(next>=0&&goal[next]<0&&allowed(next)){
              goal[next]=goal[q];step[next]=q;distance[next]=distance[q]+1;queue[tail++]=next;
            }
          }
          return {goal,step,distance};
        }):null;
        entry={revision,fire,buildings:camp.buildings,count:camp.buildings.length,flow};this.localRefuges.set(key,entry);
      }
      const flow=entry.flow,target=flow?.goal[from];
      if(!(target>=0)||!W.retreatShelterAt(world,camp,target))return null;
      const step=flow.step[from];
      if(step<0||!W.safeWalk(map,step)||W.militaryWallBlocks(world,step,unit.faction))return null;
      return {target,step,steps:flow.distance[from]};
    }

    fortificationApproach(unit,destination){
      const world=this.world,from=tileOf(unit);
      const camp=world.camps.find(c=>c.fortification&&this.orders.enemies.get(unit.faction)?.has(c.tribe)&&
        W.insideFortification(c,destination)&&!W.insideFortification(c,from));
      if(!camp)return -1;
      return fortifiedApproachFlow(world,camp,unit.faction,this.gateSignature)[from];
    }

    actor(key,person,faction,move,role) {
      const start = point(person.p);
      const model = this.world.warState?.actors[key];
      const {card,profile}=profileFor(person);
      const unit = this.addUnit(card,0,start.x,start.y,profile);
      Object.assign(unit,model,{ key, person, faction, move, role, homeCamp:person.camp, hp:person.hp,maxHp:person.maxHp,
        facing:model?.facing ?? (person.facing === -1 ? -1 : 1),
        retreat:Boolean(model?.retreat || person.task?.type==='withdraw'),
        wasEngaged:Boolean(model?.wasEngaged),
        beforeX:model?.x ?? start.x,beforeY:model?.y ?? start.y, abilities:person.legend ? card.abilities : [],
        abilityReady:model?.abilityReady ?? person.abilityReady ?? {}, windupDuration:unit.weapon === 'hammer' ? .25 : .16 });
      unit.driveX=Number.isFinite(model?.driveX)?model.driveX:model?.motion>0?0:(model?.vx ?? 0)-(model?.knockX ?? 0);
      unit.driveY=Number.isFinite(model?.driveY)?model.driveY:model?.motion>0?0:(model?.vy ?? 0)-(model?.knockY ?? 0);
      if (tileOf(unit) !== person.p && role !== 'elite') {
        [unit.x,unit.y] = [start.x,start.y];
        [unit.beforeX,unit.beforeY] = [start.x,start.y];
      }
      unit.defenseSkill=defenseProfile(this.world,person,role,unit.weapon);
      const camp = move?.camp;
      let modifiers=this.campModifiers.get(camp);
      if (!modifiers) {
        modifiers={
          tier:camp ? S.tribeOf(this.world,camp)?.level ?? 1 : 1,
          barracks:camp?.buildings.some(building => building.type === 'barracks'),
          palisade:camp?.buildings.some(building => building.type === 'palisade')
        };
        this.campModifiers.set(camp,modifiers);
      }
      const {tier,barracks,palisade}=modifiers;
      unit.attackSpeed *= (1 + Number(Boolean(barracks)) * .06)*(person.titles?.includes('regicide')?1.10:1);
      if(person.titles?.includes('veteran'))unit.maxDamage*=1.12;
      if(move?.captain && move.assault && move.tactic==='rush')unit.maxDamage*=1.12;
      if (person.blessedUntil > this.world.tick) { unit.attackSpeed *= 1.15; unit.armor += .06; }
      unit.maxDamage *= .67 * (1 + (tier - 1) * .025) * (person.lineage?.trait === 'conquest' && unit.weapon !== 'bow' ? 1.09 : 1) * W.meleeDamageFactor(person,unit.weapon);
      if (person.lineage?.trait === 'conquest') unit.meleeKnockbackFactor = 1.2;
      unit.armor = Math.min(.99,unit.armor + (tier - 1) * .014 + Number(Boolean(palisade)) * .035);
      if(person.id){
        unit.maxDamage*=1+((person.level??1)-1)*.04+(person.gear?.weapon?.power??0)*.012;
        unit.armor=Math.min(.85,unit.armor+((person.level??1)-1)*.02+(person.gear?.armor?.power??0)*.008);
        unit.speed*=1-Math.min(.12,(person.gear?.armor?.power??0)*.018);
      }
      if (person.id && S.ageOf(this.world,person) < 18) { unit.speed *= .8; unit.maxDamage *= .55; }
      if(person.legend && faction>0){
        const guard=root.ShanheWorldAbilities?.resolve(person.card).find(spec=>spec.implementation==='banner-guard');
        if(guard){unit.bannerSpec=guard;this.bannerCasters.push(unit);}
        const spirit=root.ShanheWorldAbilities?.resolve(person.card).find(spec=>spec.implementation===SPIRIT_DESIGN);
        if(spirit&&!unit.abilities?.includes('summon')){unit.spiritSpec=spirit;this.spiritCasters.push(unit);}
        const breaker=root.ShanheWorldAbilities?.resolve(person.card).find(spec=>spec.implementation==='line-breaker');
        if(breaker)unit.lineBreakerSpec=breaker;
      }
      if(isSpirit(person))this.spiritUnits.push(unit);
      this.index.set(key,unit);
      return unit;
    }

    structure(camp,building,type) {
      const spec = DEFENSES[type] ?? S.structures[type] ?? { hp:420,armor:.13 };
      const key = `b:${camp.id}:${building?.p ?? camp.p}:${type}`;
      const at = point(building?.p ?? camp.p);
      const unit = { ...at, key, team:0, faction:camp.tribe, structure:true, type, camp, building,
        hp:building?.hp ?? (building ? spec.hp : camp.defenseHp ?? spec.hp), maxHp:spec.hp,
        radius:spec.radius ?? (W.fortificationType(type)?.72:type === 'capital' ? 1.5 : 1), armor:spec.armor,
        hitAt:building?.hitAt ?? -Infinity, ready:building?.shotAt ?? 0, card:{ name:spec.name ?? '营地主阵地' } };
      if(type==='watchtower') Object.assign(unit,{weapon:'bow',spread:.06,maxDamage:building?.tier>=2?23:16,critChance:0,knockX:0,knockY:0});
      if (unit.hp <= 0) return;
      this.structures.push(unit);
      this.rangedTargets.push(unit);
      if (DEFENSES[type]?.aura) this.auras.push(unit);
      this.index.set(key,unit);
    }

    boatTarget(boat) {
      if(boat.hp==null)root.ShanheKingdoms.normalizeBoat(boat,S.reportCamp(this.world,boat.camp));
      const unit={...point(boat.p),key:'boat:'+boat.id,boat,faction:boat.ownerTribe,hp:boat.hp,radius:.9};
      this.boats.push(unit);
      this.rangedTargets.push(unit);
      this.index.set(unit.key,unit);
    }

    hostile(source,target) {
      if (source === target) return false;
      return Boolean(this.orders.enemies.get(source.faction)?.has(target.faction) ||
        this.orders.manuals.get(source.caster?.key ?? source.key)?.has(target.caster?.key ?? target.key)||
        this.orders.treeContacts?.get(source.caster?.key??source.key)?.has(target.caster?.key??target.key));
    }

    neighborsOf(unit) { return this.crowds[crowdKey(unit)] ?? noUnits; }
    opponentsOf(unit) {
      if (unit.enemySample !== this.tick) {
        unit.enemySample = this.tick;
        const enemies = unit.visibleEnemies ??= [];
        enemies.length = 0;
        const factions = this.orders.enemies.get(unit.faction);
        const targets = this.orders.manuals.get(unit.caster?.key ?? unit.key);
        const rivals=this.orders.treeContacts?.get(unit.caster?.key??unit.key);
        for (const other of factions || targets || rivals ? this.nearby[gridKey(unit)] ?? noUnits : noUnits) {
          if (other !== unit && other.hp && (factions?.has(other.faction) || targets?.has(other.caster?.key ?? other.key)||rivals?.has(other.caster?.key??other.key))) enemies.push(other);
        }
      }
      return unit.visibleEnemies;
    }
    arrowTargets(living) {
      const targets=this.arrowRoster;
      targets.length=0;
      targets.push(...living,...this.structures,...this.boats);
      return targets;
    }

    canMove(unit,x,y) {
      if (x < 0 || y < 0 || x >= S.WIDTH || y >= S.HEIGHT) return false;
      const map=this.world.map, p=Math.floor(y)*S.WIDTH+Math.floor(x);
      const tile=map.tiles[p];
      if(tile===undefined||tile===S.T.rock||tile===S.T.sea||tile===S.T.shallow||map.fire?.[p]||
          W.militaryWallBlocks(this.world,p,unit.faction))return false;
      if(!W.fortificationHas(map))return true;
      const from=tileOf(unit);
      return firstBlock(map,unit,x-unit.x,y-unit.y,(m,q)=>q!==from&&W.militaryWallBlocks(this.world,q,unit.faction))>1;
    }

    landBetween(a,b) {
      return fortifiedLine(this.world.map,a,b,blockedLand,this.world);
    }

    clearShotLine(a,b) { return fortifiedLine(this.world.map,a,b,rock,this.world,watchtowerOrigin(a)); }
    canShoot(a,b){return gapTo(a,b)<=WEAPONS.bow.range&&this.clearShotLine(a,b);}

    waterBetween(a,b) { return waterBetween(this.world.map,a,b); }

    arrowObstacle(arrow,dx,dy) {
      // Hostile wall cells use their real structure collision radius (covers
      // the square) so actual arrows strike a wall rather than vanish on it.
      const faction=arrow.source.faction,tower=arrow.reflections?null:watchtowerOrigin(arrow.source);
      return firstBlock(this.world.map,arrow,dx,dy,(map,p)=>{
        if(rock(map,p))return true;
        if(ownAdjacentParapet(map,p,tower))return false;
        const wall=W.fortificationAt(map,p);
        return Boolean(wall&&W.militaryWallBlocks(this.world,p,faction)&&!this.orders.enemies.get(faction)?.has(wall.camp.tribe));
      });
    }

    canMeleeHit(unit,target) { return this.landBetween(unit,target); }

    localRoute(from,shore=false,unit=null) {
      const faction=unit?.faction,key=(shore?~from:from)+':'+faction;
      let search=this.localRoutes.get(key);
      if(!search){
        const terrain=shore?shoreLand:W.safeWalk;
        search=W.routes(this.world.map,from,DETOUR_STEPS,null,W.fortificationHas(this.world.map)?(m,p)=>terrain(m,p)&&!W.militaryWallBlocks(this.world,p,faction):terrain);
        if(this.localRoutes.size>=48)this.localRoutes.delete(this.localRoutes.keys().next().value);
        this.localRoutes.set(key,search);
      }
      return search;
    }

    shoreStep(unit,target) {
      const from=tileOf(unit);
      const key=from+':'+unit.faction+':'+Math.round(target.x*4)+':'+Math.round(target.y*4)+':'+(target.radius??0)+':'+(target.structure?target.type:'unit');
      if(!this.shorePlans.has(key)){
        this.shorePlans.set(key,firingPosition(this.world,from,target,this.localRoute(from,true,unit),unit.faction));
      }
      return this.shorePlans.get(key);
    }

    canContact(unit,target,encounter=false) {
      if(unit.weapon==='bow' && this.canShoot(unit,target))return true;
      if(!target.boat && this.landBetween(unit,target))return true;
      if(unit.weapon==='bow' && this.shoreStep(unit,target))return true;
      return encounter && this.detourStep(unit,target)!=null;
    }

    detourStep(unit,target) {
      const from=tileOf(unit);
      let next=tileOf(target);
      const steps=this.localRoute(from,false,unit);
      if(steps.steps[next]<1)return null;
      while(steps.previous[next]!==from)next=steps.previous[next];
      return point(next);
    }

    followStep(unit,step) {
      // Recenter before turning if separation or knockback pushed the actor into a corner.
      const center=point(tileOf(unit));
      return this.landBetween(unit,step) ? {goal:step,reach:.02} : {goal:center,reach:.08};
    }

    fieldEncounter(unit,target,gap) {
      return !target.structure && !target.boat && gap<=ENCOUNTER_RANGE &&
        (unit.move?.treeFight&&target.move?.treeFight||unit.move?.army && !unit.move.boarding || unit.move?.intercept && target.move?.army && !target.move.boarding);
    }

    terrainPace(unit) {
      const at=tileOf(unit), {tiles,road}=this.world.map, tile=tiles[at];
      if (tile===S.T.ford) return .7;
      const surface=road[at]===2?1.35:road[at]===1?1.18:1;
      return surface*(tile===S.T.forest?.93:1);
    }

    // A finite army leash is an assigned rally/engineering/flank objective,
    // not a ban on defending oneself. Nine is the existing open-order sentinel.
    orderBoundary(unit) {
      const move=unit.move;
      return move?.army && move.leash>0 && move.leash<9 &&
        Number.isInteger(move.goal) && !this.orders.manuals.has(unit.key)?point(move.goal):null;
    }
    outsideOrder(unit,target) {
      const post=this.orderBoundary(unit);
      if(!post)return false;
      // Defenders ordered to hold an established inner city can strike a
      // genuinely reachable enemy at the edge, but may not pursue a contact
      // through their own gate or a breach into the open field.
      if(defendingRegimentOrder(unit.person,unit.move)&&unit.move.camp.fortification?.established&&
          !W.insideFortification(unit.move.camp,tileOf(target)))return true;
      // Calm adult guards stay closer to a fixed defensive objective when
      // a wounded foe is already withdrawing. Real immediate hits stay legal.
      const calm=unit.move.hold && target.retreat && !unit.retreat &&
        unit.person.id && unit.hp>=unit.maxHp*RETREAT_RECOVER &&
        unit.person.card.temper?.includes('沉着') && S.ageOf(this.world,unit.person)>=18;
      return distance(target,post)>(calm?Math.min(2,unit.move.leash):unit.move.leash);
    }
    orderStrike(unit,target) {
      return gapTo(unit,target)<=WEAPONS[unit.weapon].range &&
        (unit.weapon==='bow'?this.clearShotLine(unit,target):this.canMeleeHit(unit,target));
    }

    // World army engagements only: a living soldier with an actual field
    // order can brace against an opposing regiment. No Arena/shared AI edits.
    lineFighter(unit) {
      return Boolean(unit?.hp && unit.person?.id && unit.person.militia &&
        (unit.move?.army || unit.move?.intercept) && !unit.move.boarding && !unit.move.treeFight &&
        unit.move.camp?.army?.soldiers.includes(unit.person.id) && unit.person.camp===unit.move.camp.id &&
        !unit.retreat && !this.orders.manuals.has(unit.key) &&
        ['march','besiege','defend'].includes(unit.move.camp?.army?.stage));
    }

    lineStrike(unit,target) {
      return this.lineFighter(unit) && this.lineFighter(target) &&
        unit.weapon!=='bow' && !target.structure && !target.boat &&
        root.ShanheKingdoms.enemies(this.world,unit.faction,target.faction) &&
        !this.outsideOrder(unit,target) && this.canMeleeHit(unit,target) &&
        gapTo(unit,target)<=WEAPONS[unit.weapon].range;
    }

    // Real close formations only. The target and actor are both registered
    // soldiers; a flank must have traversable lateral ground, rather than an
    // invented slot through a wall, water, fire, or a one-tile pass.
    linePair(unit,target,gap=gapTo(unit,target)){
      return this.lineFighter(unit)&&this.lineFighter(target)&&unit.weapon!=='bow'&&
        target.weapon!=='bow'&&gap<=SELF_DEFENSE_RANGE&&
        root.ShanheKingdoms.enemies(this.world,unit.faction,target.faction)&&
        !this.outsideOrder(unit,target)&&this.landBetween(unit,target);
    }
    lineOpenLane(unit,target){
      const dx=target.x-unit.x,dy=target.y-unit.y,len=Math.hypot(dx,dy);
      if(len<.15)return false;
      const mx=(unit.x+target.x)/2,my=(unit.y+target.y)/2,nx=-dy/len*.82,ny=dx/len*.82;
      const left={x:mx+nx,y:my+ny},right={x:mx-nx,y:my-ny};
      return this.canMove(unit,left.x,left.y)&&this.canMove(unit,right.x,right.y)&&
        this.landBetween(unit,left)&&this.landBetween(unit,right)&&
        this.landBetween(left,target)&&this.landBetween(right,target);
    }
    lineApproachLegal(unit,target){
      if(!target?.hp||gapTo(unit,target)>6.5)return false;
      return this.linePair(unit,target)&&this.lineOpenLane(unit,target);
    }
    lineCoverKey(unit,target){return unit.homeCamp+':'+target.key;}
    refreshLineCoverage(){
      const records=this.lineCoverage??=new Map();
      records.clear();
      for(const ally of this.units){
        ally.lineCoverageOwn=null;
        const target=ally.contactBeforeSelection;
        if(!target?.hp||ally.stun||!this.linePair(ally,target)||gapTo(ally,target)>4.5)continue;
        const key=this.lineCoverKey(ally,target),close=Number(!ally.motion&&this.lineStrike(ally,target));
        let count=records.get(key);
        if(!count){count={close:0,inbound:0};records.set(key,count);}
        if(close)count.close++;else count.inbound++;
        ally.lineCoverageOwn={key,close};
      }
    }
    lineLoad(unit,target){
      const key=this.lineCoverKey(unit,target),count=this.lineCoverage?.get(key);
      const self=unit.lineCoverageOwn?.key===key?unit.lineCoverageOwn:null;
      const close=Math.max(0,(count?.close??0)-(self?.close??0)),
        inbound=Math.max(0,(count?.inbound??0)-(self&&!self.close?1:0));
      const score=close>=2?Math.min(4,3.45+.25*(close-2)+.15*inbound):
        close===1&&inbound>=1?Math.min(3.6,2.9+.2*(inbound-1)):
        close===1?1.05:inbound>=2?Math.min(3,2+.25*(inbound-2)):inbound?.60:0;
      return {key,score,close,inbound};
    }
    recordLineClaim(unit,target){
      // Count only actual new short approaches made in this selection pass.
      // Earlier old contacts remain the stable, conservative snapshot.
      if(target===unit.contactBeforeSelection||unit.windupTarget?.hp&&unit.windupTarget!==target||
        !this.lineApproachLegal(unit,target)||gapTo(unit,target)>4.5||this.lineStrike(unit,target))return;
      const key=this.lineCoverKey(unit,target);
      let count=this.lineCoverage.get(key);
      if(!count){count={close:0,inbound:0};this.lineCoverage.set(key,count);}
      count.inbound++;
    }

    regroupOrder(unit){
      return returningRegimentOrder(unit.person,unit.move)&&!this.orders.manuals.has(unit.key);
    }
    closestContact(unit,enemies) {
      unit.escortChoice=null;unit.lineFillChoice=null;
      if(this.regroupOrder(unit)){
        if(unit.retreat)return [null,Infinity];
        // Cover a real nearby blow but never switch the return route to a
        // pursuit or falsely count this regrouping force as an assault.
        let best=null,gap=Infinity;
        for(const candidate of enemies){
          if(!candidate.hp||candidate.structure||candidate.boat||!this.hostile(unit,candidate)||
             !this.orderStrike(unit,candidate))continue;
          const d=gapTo(unit,candidate);
          if(d<gap){best=candidate;gap=d;}
        }
        return [best,gap];
      }
      if (unit.move?.hold && unit.move.leash===0 && unit.move.siege==null) return [null,Infinity];
      // Preserve a valid immediate opponent across contact refreshes. A
      // killed, withdrawing, unreachable or distant opponent releases the line.
      if(unit.contact && this.lineStrike(unit,unit.contact))
        return [unit.contact,gapTo(unit,unit.contact)];
      const bow = unit.weapon === 'bow';
      const engaged = Boolean(unit.contact?.hp || unit.wasEngaged);
      const maxGap = engaged ? DISENGAGE_RANGE : ENGAGE_RANGE;
      const searchRange=unit.move?.army || unit.move?.intercept ? Math.max(maxGap,ENCOUNTER_RANGE) : maxGap;
      const siege=unit.move?.siege;
      const leashed=unit.move?.army && unit.move.leash<9 && Number.isInteger(unit.move.goal);
      let best = null, gap = Infinity, priority = 0, bestLoad = null, bestLine=null;
      const lineOptions=[];
      const stableApproach=!unit.windupTarget?.hp&&unit.contact?.hp&&this.lineApproachLegal(unit,unit.contact);
      let nearbyThreat, immediateThreat, bestEscort=null;
      const defendLine=!bow && !unit.retreat && !this.orders.manuals.has(unit.key) && (unit.move?.army || unit.move?.intercept);
      const protectAlly=defendLine && !unit.move?.boarding && !unit.windupTarget?.hp &&
        unit.person.id && unit.faction>0 && unit.homeCamp!=null && unit.hp>=unit.maxHp*RETREAT_RECOVER &&
        unit.person.card.temper?.includes('勇敢') && S.ageOf(this.world,unit.person)>=18;
      const buildings = unit.move?.assault || bow && this.orders.warTribes.has(unit.faction) ? this.structures : noUnits;
      const boats = bow ? this.boats : noUnits;
      // Give the existing contact first refusal, then check closer or more urgent contacts.
      for (let i=-1;i<enemies.length+buildings.length+boats.length;i++) {
        const candidate=i<0?unit.contact:i<enemies.length?enemies[i]:i<enemies.length+buildings.length?
          buildings[i-enemies.length]:boats[i-enemies.length-buildings.length];
        if (!candidate?.hp || i!==-1 && candidate===unit.contact ||
            (i===-1 || candidate.structure || candidate.boat) && !this.hostile(unit,candidate)) continue;
        const limit=searchRange+(candidate.radius??0);
        const dx=candidate.x-unit.x,dy=candidate.y-unit.y;
        if(dx*dx+dy*dy>limit*limit)continue;
        const next = gapTo(unit,candidate);
        const regular=this.linePair(unit,candidate,next);
        const encounter=this.fieldEncounter(unit,candidate,next)||regular;
        const shoreContact=bow && !unit.move?.boarding && (candidate.structure || candidate.boat) && next<=ENGAGE_RANGE;
        const siegeTarget=siege!=null && candidate.building?.p===siege;
        const wallTarget=candidate.structure&&W.fortificationType(candidate.type)&&unit.move?.assault;
        // A genuine reachable breach releases the assault: remaining wall
        // pieces are not a mandatory demolition checklist.
        if(wallTarget&&!siegeTarget&&candidate.camp?.fortification?.established&&
           (tileOf(unit)===candidate.camp.p||this.flow(candidate.camp.p,unit)[tileOf(unit)]>=0))continue;
        const outside=this.outsideOrder(unit,candidate);
        if(outside && !wallTarget && !this.orderStrike(unit,candidate))continue;
        if(!encounter && !siegeTarget && !shoreContact && !wallTarget && (leashed && distance(candidate,point(unit.move.goal))>unit.move.leash && !outside ||
            next>maxGap || unit.move?.hold && unit.move.leash===0))continue;
        if(siegeTarget && next>maxGap)continue;
        let urgency=encounter && next<=SELF_DEFENSE_RANGE?3:encounter?2:siegeTarget||wallTarget?1:0;
        // An archer in a field engagement should use a real open shot before
        // moving towards another enemy hidden behind a ridge or out of range.
        // Preserve close-threat priority among enemies that can actually be shot.
        if(bow && encounter)urgency=this.canShoot(unit,candidate)?urgency+2:2;
        // A wounded enemy is still a legal target. Do not chase one out of
        // striking reach while a nearby, directly reachable enemy can fight.
        // Preserve manual orders, immediate hits, archers and distant pursuit.
        if(defendLine && encounter && urgency===3 && candidate.retreat &&
           (next>WEAPONS[unit.weapon].range || !this.canMeleeHit(unit,candidate))){
          if(nearbyThreat===undefined)nearbyThreat=enemies.some(other=>other.hp>0 &&
            !other.retreat && !other.structure && !other.boat &&
            gapTo(unit,other)<=SELF_DEFENSE_RANGE && this.fieldEncounter(unit,other,gapTo(unit,other)) &&
            this.landBetween(unit,other));
          if(nearbyThreat)urgency=2;
        }
        // A brave fighter may intercept a real attacker of a withdrawing
        // fellow citizen, but never abandon an enemy already in strike reach.
        // The contact snapshot is from before this pulse's target choices.
        const endangered=protectAlly && encounter && urgency===3 && !candidate.retreat && !candidate.stun && !candidate.move?.boarding &&
          candidate.contactBeforeSelection;
        if(endangered?.hp && endangered.person?.id && endangered.retreat && endangered!==unit &&
           endangered.homeCamp===unit.homeCamp && endangered.faction===unit.faction &&
           this.hostile(candidate,endangered) && distance(unit,endangered)<=6 &&
           gapTo(candidate,endangered)<=WEAPONS[candidate.weapon]?.range &&
           this.landBetween(unit,candidate) &&
           (candidate.weapon==='bow'?this.clearShotLine(candidate,endangered):this.canMeleeHit(candidate,endangered))){
          if(immediateThreat===undefined)immediateThreat=enemies.some(other=>other.hp>0 &&
            gapTo(unit,other)<=WEAPONS[unit.weapon].range && this.canMeleeHit(unit,other));
          if(!immediateThreat)urgency=4;
        }
        // A new genuine melee contact already in striking range should not
        // walk past its opponent to fill a more distant slot.
        if(regular && next<=WEAPONS[unit.weapon].range)urgency=5;
        if(urgency<priority)continue;
        // A nearby melee line need not send its third and fourth fighter at
        // the same enemy when another directly reachable enemy is beside it.
        // Keep focus fire by the first two, and do not spread across obstacles,
        // change siege priorities or intervene in a committed attack.
        let load=null;
        if(!bow && unit.move?.army && encounter && urgency===3 && this.landBetween(unit,candidate)){
          let allies=0;
          for(const ally of this.neighborsOf(candidate)){
            if(ally!==unit && ally.hp && !ally.retreat && ally.weapon!=='bow' &&
               ally.homeCamp===unit.homeCamp && ally.faction===unit.faction &&
               ally.contact===candidate && distance(ally,candidate)<=4.5)allies++;
          }
          load=Math.min(3.6,Math.max(0,allies-1)*1.8);
        }
        let line=null;
        if(regular&&urgency===3&&!unit.windupTarget?.hp&&this.lineOpenLane(unit,candidate)){
          line=this.lineLoad(unit,candidate);
          lineOptions.push({candidate,gap:next,...line});
        }
        const spread=load!=null && bestLoad!=null;
        if(urgency===priority){
          // In a real siege, concentrate on an already weakened reachable
          // segment rather than chip two adjacent intact walls indefinitely.
          // Only choose among wall targets already within actual weapon reach;
          // never overwrite an explicit siege target or a committed strike.
          const breachFocus=wallTarget&&best?.structure&&W.fortificationType(best.type)&&
            candidate.camp===best.camp&&siege==null&&!unit.windupTarget?.hp&&
            next<=WEAPONS[unit.weapon].range&&gap<=WEAPONS[unit.weapon].range&&
            this.orderStrike(unit,candidate)&&this.orderStrike(unit,best)&&
            (candidate.hp<candidate.maxHp||best.hp<best.maxHp)&&
            (candidate.hp<best.hp-15||best.hp<candidate.hp-15);
          if(breachFocus){
            if(candidate.hp>best.hp)continue;
          }else{
          // Preserve a real short approach unless the current contact is
          // already crowded and a genuinely uncovered flank is close.
          // A legal immediate strike or an urgent rescue still wins separately.
          if(stableApproach&&best===unit.contact&&regular&&urgency===3&&
              !(line&&bestLine&&bestLine.score>=2.5&&line.score<=.95&&Math.abs(next-gap)<=2.5))continue;
          if(line&&bestLine&&Math.abs(next-gap)<=2.5){
            if(next+line.score>=gap+bestLine.score-1.25)continue;
          }else if(spread?next+load>=gap+bestLoad-1.25:next>=gap-1.25)continue;
          }
        }
        if(candidate.structure && !unit.move?.assault && !siegeTarget && !this.waterBetween(unit,candidate) ||
            !this.canContact(unit,candidate,encounter))continue;
        [best,gap,priority,bestLoad,bestLine] = [candidate,next,urgency,load,line];
        bestEscort=urgency===4&&endangered?.hp?{target:candidate,ally:endangered}:null;
      }
      unit.escortChoice=bestEscort;
      if(bestLine&&bestLine.score<=.95&&lineOptions.some(o=>o.candidate!==best&&
          o.close+o.inbound>=2&&o.score>=2.5&&o.gap<gap+1.25&&Math.abs(o.gap-gap)<=2.5))
        unit.lineFillChoice=best.key;
      return [best,gap];
    }

    attackTarget(unit) {
      if (unit.retreat) return [null,Infinity];
      const target = unit.windupTarget ?? unit.contact;
      if(!target?.hp)return [null,Infinity];
      const gap=gapTo(unit,target);
      const clear=unit.weapon==='bow'?this.clearShotLine(unit,target):this.canMeleeHit(unit,target);
      return clear ? [target,gap] : [null,Infinity];
    }

    standbySpot(unit, destination) {
      const dest = point(destination);
      const uid = unit.person?.id ?? (unit.index + 1);
      const angle = S.hash(uid * 397 + 19) * Math.PI * 2;
      const radius = .28 + S.hash(uid * 613 + 7) * .56;
      const sx = dest.x + Math.cos(angle) * radius;
      const sy = dest.y + Math.sin(angle) * radius;
      if (this.canMove(unit, sx, sy)) return { x: sx, y: sy };
      const spots = W.neighbors(destination).filter(p => W.safeWalk(this.world.map, p));
      if (spots.length) return point(spots[uid % spots.length]);
      return dest;
    }

    // Let two allied muster slots pass, rather than pushing head-on forever.
    yieldMuster(unit, movement) {
      const ready=u=>u?.hp && !u.retreat && !u.stun && !u.motion && !u.contact?.hp &&
        u.move?.slot && u.move.camp?.army?.stage==='muster' && Number.isInteger(u.move.goal);
      const goal=movement.goal;
      if(!ready(unit) || movement.target || !goal)return;
      const ux=goal.x-unit.x,uy=goal.y-unit.y,len=Math.hypot(ux,uy);
      if(len<.24)return;
      const dx=ux/len,dy=uy/len,nx=-dy,ny=dx;
      for(const ally of this.neighborsOf(unit)){
        if(ally===unit || !ready(ally) || ally.faction!==unit.faction ||
            ally.move.camp!==unit.move.camp || ally.move.goal===unit.move.goal)continue;
        const bx=ally.x-unit.x,by=ally.y-unit.y,forward=bx*dx+by*dy;
        if(forward<-.08 || forward>.85 || Math.abs(bx*nx+by*ny)>.42)continue;
        const cell=tileOf(ally),next=cell===ally.move.goal?cell:this.flow(ally.move.goal,ally)[cell];
        if(next<0 || !W.safeWalk(this.world.map,next))continue;
        const path=point(next),ax=path.x-ally.x,ay=path.y-ally.y,al=Math.hypot(ax,ay);
        if(al<.24 || (ax*dx+ay*dy)/al>-.85)continue;
        const lane={x:unit.x+nx*.42+dx*.18,y:unit.y+ny*.42+dy*.18};
        if(!this.canMove(unit,lane.x,lane.y) || !this.landBetween(unit,lane))continue;
        const nudge=this.terrainPace(unit)*2.15;
        unit.vx+=nx*nudge;unit.vy+=ny*nudge;
        break;
      }
    }

    // Backsteps are real movement, not particles through a cliff or into water.
    // Prefer the original straight retreat; if blocked, try two side angles.
    // This check is bounded and only runs for a ready archer under close pressure.
    backstepLane(unit,target) {
      const dx=unit.x-target.x,dy=unit.y-target.y,len=Math.hypot(dx,dy);
      if(len<.05)return null;
      const ax=dx/len,ay=dy/len;
      const bias=((unit.person?.id??unit.index)&1)?1:-1;
      const travel=8.5*.21*this.terrainPace(unit)*(unit.speedFactor??1);
      // Reuse the current local enemy sample. Do not dodge away from one
      // opponent straight into the strike reach of another real melee actor.
      const otherMelee=this.opponentsOf(unit).filter(other=>other!==target && other.hp>0 &&
        !other.retreat && other.weapon!=='bow' && WEAPONS[other.weapon] &&
        gapTo(unit,other)<=Math.max(5.5,travel+WEAPONS[other.weapon].range+.25));
      const flank=otherMelee.filter(other=>gapTo(unit,other)<=travel+WEAPONS[other.weapon].range+.25);
      const cautious=unit.person.card.temper?.includes('谨慎') && otherMelee.length>0;
      let best=null,firstScore=-Infinity,bestScore=-Infinity;
      const entersReach=(end,other)=>{
        const dx=end.x-unit.x,dy=end.y-unit.y;
        const t=Math.max(0,Math.min(1,((other.x-unit.x)*dx+(other.y-unit.y)*dy)/(dx*dx+dy*dy)));
        const near={x:unit.x+t*dx,y:unit.y+t*dy,faction:unit.faction};
        return gapTo(near,other)<gapTo(unit,other)-.1 &&
          gapTo(near,other)<=WEAPONS[other.weapon].range+.15 && this.landBetween(near,other);
      };
      for(const angle of [0,bias*Math.PI/4,-bias*Math.PI/4,bias*Math.PI/3,-bias*Math.PI/3]){
        const c=Math.cos(angle),s=Math.sin(angle),x=ax*c-ay*s,y=ax*s+ay*c;
        const end={x:unit.x+x*travel,y:unit.y+y*travel,faction:unit.faction};
        const post=this.orderBoundary(unit);
        if(post && distance(end,post)>Math.max(unit.move.leash,distance(unit,post))+.001)continue;
        if(end.x<1||end.y<1||end.x>S.WIDTH-1||end.y>S.HEIGHT-1||
           !this.canMove(unit,end.x,end.y)||!this.landBetween(unit,end)||
           distance(end,target)<len+.35||!this.clearShotLine(end,target)||
           flank.some(other=>entersReach(end,other)))continue;
        if(!cautious)return [x,y];
        // A cautious archer preserves a larger margin from a second reachable
        // melee opponent, without changing the cost, chance or travel distance.
        const score=otherMelee.reduce((min,other)=>
          this.landBetween(end,other)?Math.min(min,gapTo(end,other)-WEAPONS[other.weapon].range):min,6);
        if(!best){best=[x,y];firstScore=bestScore=score;}
        else if(score>=firstScore+.35 && score>bestScore+.0001){best=[x,y];bestScore=score;}
      }
      return best;
    }

    // Open a little space beside a friendly already closing on the same opponent.
    // Keep the contact and weapon reach from the regular world combat.
    steer(unit, movement, living) {
      const close=movement.target;
      unit.lineBraced=false;unit.bowBraced=false;
      // A regular archer with a genuinely clear shot can stop active drive
      // at the edge of its range instead of drifting forward during windup.
      // Keep physical recoil, separation and all close-pressure backsteps.
      if(movement.bowBrace&&close?.hp&&!unit.retreat&&!unit.stun&&!unit.motion){
        unit.bowBraced=true;
        if(Math.abs(close.x-unit.x)>.05)unit.facing=Math.sign(close.x-unit.x);
        unit.driveX=unit.driveY=0;
        super.steer(unit,{goal:null},living);
        return;
      }
      // The shared engine stores burst velocity, not an action name, in
      // v13. Of its three bursts only a charge has speed 12 (dodge 9,
      // backstep 8.5). End an approaching charge at real regular-line
      // contact, instead of running deep into the target's strike range.
      const charging=unit.motion>0&&Math.abs(Math.hypot(unit.moveX,unit.moveY)-12)<.001;
      if(close?.hp && !unit.stun && (!unit.motion||charging) && this.lineStrike(unit,close)){
        // Record the real approach-to-brace transition for both a charge
        // and ordinary active walking. Passive recoil/separation and an
        // already stationary fighter must not create a walking keyframe.
        const part=Math.max(0,Math.min(1,(this.elapsed-STEP-this.world.warClock)/INTERVAL));
        const walked=part>0&&!unit.motion&&Math.hypot(unit.driveX,unit.driveY)>.35&&
          Math.hypot(unit.x-unit.beforeX,unit.y-unit.beforeY)>.035;
        if(!unit.approachStop&&(charging||walked))
          unit.approachStop={part,x:unit.x,y:unit.y,stride:unit.stride,kind:charging?'charge':'walk'};
        if(charging){unit.motion=0;unit.moveX=unit.moveY=0;}
        // A braced fighter stops active drive, not actual knockback, body
        // collision, dodge or other committed physical displacement.
        unit.lineBraced=true;
        if(Math.abs(close.x-unit.x)>.05)unit.facing=Math.sign(close.x-unit.x);
        unit.driveX=unit.driveY=0;
        super.steer(unit,{goal:null},living);
        // The regular overlap separation remains; the extra closing-side
        // steering below is only for a soldier still approaching.
        return;
      }
      if(unit.weapon==='bow'&&!unit.retreat&&!unit.stun&&!unit.motion&&unit.attackCooldown>0&&
          close?.hp&&movement.goal===close&&movement.gap<2.8){
        // Consume stamina only if a viable lane exists. Preserve the original
        // chance, 16 stamina cost, burst speed/time and shared cooldown.
        if(Math.abs(close.x-unit.x)>.05)unit.facing=Math.sign(close.x-unit.x);
        if(!unit.actionCooldown&&unit.stamina>=16){
          const lane=this.backstepLane(unit,close);
          if(lane&&this.act(unit,16))this.moveAction(unit,'backstep',lane[0],lane[1],8.5,.21);
        }
        // Within the bow's stopping range: stay facing the enemy. Suppressing
        // the shared engine's unchecked backstep does not suppress actual shots.
        super.steer(unit,{goal:null},living);
      }else super.steer(unit,movement,living);
      this.yieldMuster(unit,movement);
      const target=movement.target;
      if(!target?.hp || target.structure || target.boat || unit.weapon==='bow' ||
          unit.retreat || unit.stun || unit.motion || movement.gap>3.6 ||
          !this.fieldEncounter(unit,target,movement.gap))return;
      const dx=target.x-unit.x,dy=target.y-unit.y,len=Math.hypot(dx,dy);
      if(len<.05)return;
      const ax=dx/len,ay=dy/len,nx=-ay,ny=ax;
      let room=0;
      for(const ally of this.neighborsOf(unit)){
        if(ally===unit || !ally.hp || ally.faction!==unit.faction || ally.retreat ||
            ally.contact!==target || ally.weapon==='bow')continue;
        const x=ally.x-unit.x,y=ally.y-unit.y;
        const forward=x*ax+y*ay, side=x*nx+y*ny;
        if(forward<-.05 || forward>1.45 || Math.abs(side)>=.52 ||
            (Math.abs(forward)<.05 && ally.index>unit.index))continue;
        room=Math.max(room,1-Math.abs(side)/.52);
      }
      if(!room)return;
      const sign=((unit.person?.id ?? unit.index)&1)?-1:1;
      for(const direction of [sign,-sign]){
        const x=unit.x+nx*direction*.65,y=unit.y+ny*direction*.65;
        if(!this.canMove(unit,x,y) || !this.landBetween(unit,{x,y}))continue;
        const shove=1.3*room*direction*this.terrainPace(unit);
        unit.vx+=nx*shove;unit.vy+=ny*shove;
        break;
      }
    }

    // A marching force follows its actual route, not a screen-space band.
    // Keep a loose front line and a rear bow line only while there is room.
    // Contact, retreat, boarding, hold orders and narrow terrain still use normal AI.
    marchSlot(unit,captain,destination){
      const move=unit.move, camp=move?.camp;
      if(!move?.army || !move.assault || move.boarding || move.hold || !captain.move?.army ||
         captain.homeCamp!==unit.homeCamp || !camp?.army || distance(unit,captain)>7 ||
         S.distance(tileOf(captain),destination)<4)return null;
      let offsets=this.marchOffsets.get(camp.id);
      if(!offsets){
        offsets=new Map();
        const lanes={front:0,rear:0};
        for(const id of camp.army.soldiers){
          if(id===camp.army.captain)continue;
          const ally=this.index.get('p:'+id);
          if(!ally?.hp||ally.retreat||!ally.move?.army||ally.move.boarding)continue;
          const rear=ally.weapon==='bow', rank=lanes[rear?'rear':'front']++, row=Math.floor(rank/4);
          const side=(rank%2===0?-1:1)*(rank%4<2?1:2.15);
          const depth=rear?-(move.tactic==='fortify'?3.1:2.55)-row*.75:(captain.weapon==='bow'?1.35:.55)-row*.72;
          offsets.set(ally.key,{side,depth});
        }
        this.marchOffsets.set(camp.id,offsets);
      }
      const offset=offsets.get(unit.key);
      if(!offset)return null;
      const flow=this.flow(destination,captain),here=tileOf(captain),next=flow[here];
      if(next<0||next===here)return null;
      const look=flow[next]>=0?flow[next]:next, ahead=point(look);
      const dx=ahead.x-captain.x,dy=ahead.y-captain.y,len=Math.hypot(dx,dy);
      if(len<.12)return null;
      const x=dx/len,y=dy/len;
      const slot={x:captain.x+x*offset.depth-y*offset.side,y:captain.y+y*offset.depth+x*offset.side};
      // Never force a slot across water, rock or fire. On a bridge the original
      // captain-following route naturally forms a column instead.
      if(!this.canMove(unit,slot.x,slot.y)||!this.landBetween(captain,slot)||!this.landBetween(unit,slot))return null;
      return slot;
    }

    movement(unit) {
      const target = unit.windupTarget?.hp ? unit.windupTarget : unit.contact;
      const leader=unit.move?.anchor==null?null:this.index.get('p:'+unit.move.anchor);
      const captain=leader?.retreat?null:leader;
      const encounter=target?.hp && this.fieldEncounter(unit,target,gapTo(unit,target));
      // An isolated infantry follower on an ordinary advance must not let
      // a distant field contact drag it further from its actual commander.
      // Close self-defense, committed attacks, archers and aggressive/special
      // orders retain their original behavior. Only a clear real route counts.
      const separation=captain?.hp?distance(unit,captain):0;
      // Existing saved drive is enough to sustain the return until the
      // soldier really rejoins; avoid switching directions every pulse.
      const returning=separation>3&&Math.hypot(unit.driveX,unit.driveY)>.35&&
        (unit.driveX*(captain.x-unit.x)+unit.driveY*(captain.y-unit.y))>
          Math.hypot(unit.driveX,unit.driveY)*separation*.65;
      unit.formationRally=Boolean(!unit.retreat&&!unit.stun&&!unit.motion&&!unit.windupTarget?.hp&&
        target?.hp&&!target.structure&&!target.boat&&encounter&&unit.weapon!=='bow'&&
        unit.move?.battleCommand==='advance'&&marchingRegimentOrder(this.world,unit.person,unit.move)&&
        captain?.hp&&captain.person?.id===unit.move.camp.army.captain&&captain.homeCamp===unit.homeCamp&&
        !captain.retreat&&(separation>6||returning)&&gapTo(unit,target)>3.5&&this.landBetween(unit,captain));
      if(unit.formationRally)return {goal:captain,reach:1.15};
      const outOfFormation=!encounter && captain?.hp && distance(unit,captain)>4 && unit.move?.assault &&
        gapTo(unit,target ?? captain)>WEAPONS[unit.weapon].range;
      const outside=target?.hp && this.outsideOrder(unit,target),regrouping=this.regroupOrder(unit);
      // The target may cross the limit between the existing seven-pulse
      // contact refreshes. A committed strike still resolves; no chase route.
      if(!unit.retreat && !regrouping && outside && this.orderStrike(unit,target))return {goal:null};
      if (!unit.retreat && !regrouping && target?.hp && (!outside||target.structure&&W.fortificationType(target.type)&&unit.move?.assault)) {
        const gap=gapTo(unit,target);
        const direct=!target.boat && this.landBetween(unit,target);
        if(unit.weapon==='bow'&&this.lineFighter(unit)&&!target.structure&&!target.boat&&
            !unit.motion&&!unit.stun&&gap>=2.8&&this.canShoot(unit,target))
          return {target,goal:null,gap,bowBrace:true};
        if(unit.weapon==='bow' && (!direct || this.waterBetween(unit,target))){
          if(this.canShoot(unit,target))return {goal:null};
          const shore=this.shoreStep(unit,target);
          if(shore)return this.followStep(unit,shore);
        }
        if(encounter && !direct){
          const step=this.detourStep(unit,target);
          if(step)return this.followStep(unit,step);
        }
        if(direct && !outOfFormation){
          return { target, goal:target, gap, reach:WEAPONS[unit.weapon].range * .92 };
        }
      }
      if(unit.retreat&&Number.isInteger(unit.withdrawGoal)){
        const refuge=this.localRefuge(unit);
        return refuge?{goal:point(refuge.step),reach:.17}:{goal:null};
      }
      const destination = unit.retreat && unit.person.task?.type==='withdraw'
        ? unit.person.task.target : unit.retreat ? unit.move?.camp?.p : unit.move?.goal;
      if (!Number.isInteger(destination)) return { goal:null };
      if (unit.move?.slot && !unit.retreat && tileOf(unit)===destination) {
        const stand=point(destination);
        return distance(unit,stand)<=.28 ? {goal:null} : {goal:stand,reach:.23};
      }
      if (!unit.move?.slot && !unit.retreat && !target && distance(unit,point(destination))<=1.2) {
        const stand = this.standbySpot(unit, destination);
        if (distance(unit, stand) <= .35) return { goal:null };
        return { goal:stand, reach:.3 };
      }
      if(!unit.retreat && captain?.hp && !unit.move?.hold){
        if(!target){
          const slot=this.marchSlot(unit,captain,destination);
          if(slot)return distance(unit,slot)<=.38?{goal:null}:{goal:slot,reach:.3};
        }
        const separation=distance(unit,captain);
        const spacing=unit.move?.tactic==='fortify' && unit.weapon==='bow'?2.7:1.35;
        if(separation<=spacing)return { goal:null };
        if(this.landBetween(unit,captain))return { goal:captain,reach:spacing-.2 };
        const step=this.flow(tileOf(captain),unit)[tileOf(unit)];
        if(step>=0)return { goal:point(step),reach:.17 };
      }
      const from = tileOf(unit);
      let next = from === destination ? from : this.flow(destination,unit)[from];
      if(next<0&&W.fortificationHas(this.world.map))next=this.fortificationApproach(unit,destination);
      if(next>=0 && (!W.safeWalk(this.world.map,next)||W.militaryWallBlocks(this.world,next,unit.faction))){
        const safe=W.routes(this.world.map,from,40,destination,(m,p)=>W.safeWalk(m,p)&&!W.militaryWallBlocks(this.world,p,unit.faction));
        let step=destination;
        if(safe.steps[step]>=0) while(safe.previous[step]>=0 && safe.previous[step]!==from) step=safe.previous[step];
        next=safe.steps[destination]>=0?step:-1;
      }
      return { goal:next >= 0 ? point(next) : null, reach:.17 };
    }

    refreshGrid(cells,active,radius,result,stride,field) {
      clearCells(cells,result,active);
      for (const unit of this.units) if (unit.hp) {
        const key=unit[field], cell=cells[key] ??= [];
        if (!cell.length) active.push(key);
        cell.push(unit);
      }
      for (const key of active) {
        const people=result[key] ??= [];
        for (let y=-radius;y<=radius;y++) for (let x=-radius;x<=radius;x++) {
          const cell=cells[key+y*stride+x];
          if (cell?.length) people.push(...cell);
        }
      }
    }

    // Only an actual adult army member with a genuine nearby enemy and
    // an assigned order uses personal willingness. No political city loyalty
    // or arbitrary new card stat; the existing temper and mood are read-only.
    regimentWill(unit) {
      const {person,move}=unit,camp=move?.camp,army=camp?.army,command=move?.battleCommand;
      if(!person?.id || unit.retreatBeforeDecision || !person.militia || !army?.soldiers?.includes(person.id) ||
          person.camp!==camp.id || !command || command!==army.battleCommand ||
          !(move.army||move.intercept) || move.boarding || move.treeFight ||
          this.orders.manuals.has(unit.key) || person.guard || person.embarked ||
          person.task?.type==='withdraw' || person.task?.type==='flee' ||
          !['march','besiege','defend'].includes(army.stage))return null;
      const threat=this.opponentsOf(unit).some(other=>other.hp>0&&other.person?.id&&
        !other.retreatBeforeDecision&&root.ShanheKingdoms.enemies(this.world,unit.faction,other.faction)&&
        distance(unit,other)<=SELF_DEFENSE_RANGE&&this.landBetween(unit,other));
      if(!threat && !(command==='lastStand' && distance(unit,point(camp.p))<=12))return null;
      const leader=this.index.get('p:'+army.captain);
      const supported=Boolean(leader?.hp&&leader.homeCamp===unit.homeCamp&&
        leader.faction===unit.faction&&!leader.retreatBeforeDecision&&
        distance(leader,unit)<=8&&this.landBetween(unit,leader));
      const traits=person.card.temper;
      const loyal=traits.includes('忠诚'),brave=traits.includes('勇敢'),resolute=traits.includes('坚忍');
      const mood=Number.isFinite(person.mood)?person.mood:0;
      const lastStand=command==='lastStand'&&supported&&loyal&&(brave||resolute||mood>=-15);
      let threshold=RETREAT_TRIGGER;
      if(!lastStand){
        threshold+=(supported?-.04:.03)+(loyal?-.06:0)+(brave?-.05:0)+(resolute?-.04:0)+
          (traits.includes('谨慎')?.06:0)+(mood<-25?.06:mood>25?-.03:0);
        if(supported&&command==='hold')threshold-=.03;
        if(supported&&command==='lastStand')threshold-=.05;
        if(unit.moraleShock?.until>this.elapsed)threshold+=Math.min(.12,unit.moraleShock.pressure/400);
      }
      return {command,supported,lastStand,threshold:lastStand?0:Math.max(.13,Math.min(.50,threshold))};
    }

    beginTick() {
      this.tick++;
      this.dismissExpiredElites();
      this.dismissInvalidSpirits();
      let moved=false,bunched=false;
      for (const unit of this.units) {
        const grid=unit.hp ? gridKey(unit) : -1;
        const crowd=unit.hp ? crowdKey(unit) : -1;
        if (unit.gridCell!==grid) { unit.gridCell=grid;moved=true; }
        if (unit.crowdCell!==crowd) { unit.crowdCell=crowd;bunched=true; }
      }
      if (moved) this.refreshGrid(this.grid,this.activeCells,2,this.nearby,gridStride,'gridCell');
      if (bunched) this.refreshGrid(this.crowd,this.activeCrowds,1,this.crowds,crowdStride,'crowdCell');
      const auras = this.liveAuras;
      auras.length = 0;
      for (const tower of this.auras) if (tower.hp) auras.push(tower);
      // All resolve checks see the same prior withdrawal state regardless of
      // order in the roster; later target choice uses the new states.
      for(const unit of this.units)unit.retreatBeforeDecision=Boolean(unit.retreat);
      for (const unit of this.units) if (unit.hp) {
        unit.battleWill=this.regimentWill(unit);
        unit.contactBeforeSelection=unit.windupTarget?.hp?unit.windupTarget:unit.contact;
        unit.speedFactor = this.auraFactor(unit,auras)*(unit.move?.pace??1);
        if (unit.person.hungry >= 2) unit.speedFactor *= .9;
        const mayRetreat=Boolean(unit.person.id&&unit.move?.camp&&!this.orders.manuals.has(unit.key));
        const centerReachable=mayRetreat&&Boolean(unit.battleWill&&tileOf(unit)===unit.move.camp.p||
          this.flow(unit.move.camp.p,unit)[tileOf(unit)]>=0);
        // Preserve real orders and thresholds. When the center is reachable,
        // make a new choice only before a withdrawal has been registered.
        // Actual cardinal refuge steps must beat even the Manhattan lower
        // bound to the center by >=2; a close center keeps its old behavior.
        // Keep a chosen refuge during its subframes, rather than zigzagging
        // as its distance changes. Manual/contest/boarding orders are exempt.
        const previousRefuge=unit.withdrawGoal;
        unit.withdrawGoal=null;
        if(mayRetreat&&!unit.move?.treeFight&&!unit.move?.boarding&&!unit.person.guard&&
           (unit.retreat||unit.hp<unit.maxHp*(unit.battleWill?.threshold??RETREAT_TRIGGER))){
          const here=tileOf(unit),center=unit.move.camp.p;
          const minCenter=Math.abs(S.xOf(here)-S.xOf(center))+Math.abs(S.yOf(here)-S.yOf(center));
          if(!centerReachable||(unit.person.task?.type!=='withdraw'&&(minCenter>=2||previousRefuge!=null))){
            const refuge=this.localRefuge(unit);
            if(refuge&&(!centerReachable||refuge.steps+2<=minCenter||
               (unit.retreat&&previousRefuge===refuge.target)))unit.withdrawGoal=refuge.target;
          }
        }
        const canRetreat=centerReachable||unit.withdrawGoal!=null;
        if(unit.move?.treeFight&&unit.person.id){unit.retreat=unit.hp<unit.maxHp*.55;}
        else if (!canRetreat) {
          unit.retreat = false;
        } else if (unit.hp < unit.maxHp * (unit.battleWill?.threshold??RETREAT_TRIGGER)) {
          unit.retreat = true;
        } else if (unit.retreat) {
          const home=unit.withdrawGoal??(unit.person.task?.type==='withdraw'?unit.person.task.target:unit.move.camp.p);
          const safeHome = S.distance(tileOf(unit),home)<=2 && !unit.contact?.hp;
          if (unit.hp >= unit.maxHp * RETREAT_RECOVER || safeHome) unit.retreat = false;
        }
        if(unit.retreat && unit.person.task?.type!=='withdraw' && !(unit.person.brainCooldowns?.withdraw>this.world.tick)){
          (unit.person.brainCooldowns ??= {}).withdraw=this.world.tick+S.DAY;
          W.moodEvent(this.world,unit.person,-15,'负伤回城休养','wound');
        }
      }
      // Finish every actor's retreat decision before selecting contacts.
      // Otherwise a fighter registered earlier sees stale enemy retreat state.
      this.refreshLineCoverage();
      for (const unit of this.units) if (unit.hp) {
        if (this.tick === 1 || (unit.index + this.tick) % 7 === 0 || unit.contact?.hp === 0) {
          [unit.contact] = this.closestContact(unit,this.opponentsOf(unit));
          if(unit.contact)this.recordLineClaim(unit,unit.contact);
        }
        unit.wasEngaged = Boolean(unit.contact?.hp);
      }
      if(this.bannerCasters.length)this.refreshBannerGuards();
    }

    // Independent world-only aura. Use the existing local battle grid, not
    // the whole population. Re-evaluate actual recipients; effects never stack.
    bannerEligible(caster,target) {
      return caster!==target && caster.hp>0 && target.hp>0 && !caster.retreat && !target.retreat &&
        caster.person.alive && target.person?.alive && target.person.id && caster.faction>0 &&
        caster.faction===target.faction && !this.hostile(caster,target) && !this.hostile(target,caster) &&
        distance(caster,target)<=4 && this.landBetween(caster,target) && !this.waterBetween(caster,target);
    }
    refreshBannerGuards() {
      this.bannerGuards.clear();
      for(const caster of this.bannerCasters){
        if(!caster.hp || !caster.person.alive || caster.retreat || caster.stun ||
           caster.hp<caster.maxHp*.35 || !caster.contact?.hp)continue;
        const spec=caster.bannerSpec,key=spec.id,until=key+':until';
        const allies=(this.nearby[gridKey(caster)]??noUnits).filter(other=>this.bannerEligible(caster,other))
          .sort((a,b)=>distance(caster,a)-distance(caster,b)||a.index-b.index).slice(0,4);
        if(!(caster.abilityReady[until]>this.elapsed)){
          if(allies.length<2 || caster.stamina<20 || (caster.abilityReady[key]??0)>this.elapsed)continue;
          caster.stamina-=20;
          caster.abilityReady[key]=this.elapsed+8;
          caster.abilityReady[until]=this.elapsed+3;
          this.emit('bannerCast',{unit:caster,x:caster.x,y:caster.y});
        }
        for(const ally of allies){
          const list=this.bannerGuards.get(ally)??[];
          list.push(caster);this.bannerGuards.set(ally,list);
        }
      }
    }
    bannerProtector(target){
      return this.bannerGuards.get(target)?.find(caster=>!caster.stun && caster.contact?.hp &&
        caster.hp>=caster.maxHp*.35 && caster.abilityReady[caster.bannerSpec.id+':until']>this.elapsed &&
        this.bannerEligible(caster,target));
    }

    bannerFrame() {
      const casters=new Map(),recipients=new Map();
      for(const target of this.bannerGuards.keys()){
        const caster=this.bannerProtector(target);
        if(!caster)continue;
        const remaining=Math.max(0,caster.abilityReady[caster.bannerSpec.id+':until']-this.elapsed);
        const casterId=caster.person.id;
        recipients.set(target.person.id,{casterId,name:caster.person.card.name,remaining});
        const record=casters.get(casterId)??{count:0,remaining};
        record.count++;casters.set(casterId,record);
      }
      return {time:this.elapsed,casters,recipients};
    }

    livingRoster() {
      const { living } = this.roster;
      living.length = 0;
      for (const unit of this.units) if (unit.hp) living.push(unit);
      return this.roster;
    }

    canSummon(unit) { return Boolean(unit.contact?.hp); }
    summonRoster(unit) { return this.units.filter(other => other.hp && other.faction === unit.faction && other.role === 'elite'&&!isSpirit(other.person)); }

    spiritOwnerValid(caster,person=null){
      return Boolean(caster?.hp&&caster.person?.alive&&caster.person.id&&!caster.retreat&&
        caster.person.camp===caster.homeCamp&&S.reportCamp(this.world,caster.person.camp)?.tribe===caster.faction&&!caster.move?.boarding&&
        !caster.person.embarked&&!caster.person.expeditionBoat&&!caster.person.trip&&caster.person.insideBuilding==null&&
        caster.spiritSpec&&(!person||person.owner===caster.key&&person.ownerCamp===caster.homeCamp&&person.faction===caster.faction));
    }
    spiritDismiss(unit){
      if(!unit.hp)return;
      const before={hp:unit.hp,maxHp:unit.maxHp,hitAt:unit.hitAt};
      unit.hp=0;this.alive[unit.team]--;this.recordHealth(unit,before);
      this.emit('spiritDismiss',{unit,x:unit.x,y:unit.y,sourceKey:unit.person.owner});
    }
    dismissInvalidSpirits(){
      for(const unit of this.spiritUnits)if(unit.hp&&
        (unit.person.expires<=this.elapsed||!this.spiritOwnerValid(this.index.get(unit.person.owner),unit.person)))
        this.spiritDismiss(unit);
    }
    spiritEligible(caster){
      const target=caster.contact, map=this.world.map;
      const live=this.spiritUnits.filter(u=>u.hp&&u.faction===caster.faction);
      return this.spiritOwnerValid(caster)&&!caster.stun&&!caster.motion&&
        caster.hp>=caster.maxHp*.35&&caster.stamina>=SPIRIT_COST&&target?.hp&&target.person&&!target.structure&&!target.boat&&
        this.hostile(caster,target)&&distance(caster,target)<=caster.spiritSpec.radius&&
        this.canMove(caster,caster.x,caster.y)&&!S.isWater(map.tiles[tileOf(caster)])&&
        this.landBetween(caster,target)&&!this.waterBetween(caster,target)&&
        live.length<=2&&!live.some(u=>u.person.owner===caster.key);
    }
    spiritSlots(caster){
      const map=this.world.map, cx=Math.floor(caster.x),cy=Math.floor(caster.y);
      const chosen=[];
      for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[-1,1],[1,-1],[-2,0],[2,0],[0,-2],[0,2]]){
        const x=cx+dx+.5,y=cy+dy+.5,pos={x,y};
        if(!this.canMove(caster,x,y)||S.isWater(map.tiles[tileOf(pos)])||
           !this.landBetween(caster,pos)||this.waterBetween(caster,pos)||distance(caster,pos)<.75||
           this.units.some(unit=>unit.hp&&distance(unit,pos)<.65)||this.structures.some(b=>b.hp&&distance(b,pos)<(b.radius??1)+.2)||
           this.world.camps.some(c=>c.buildings.some(b=>b.p===tileOf(pos)&&b.type!=='field'))||chosen.some(other=>distance(other,pos)<.8))continue;
        chosen.push(pos);if(chosen.length===2)break;
      }
      return chosen;
    }
    spawnSpirit(caster,slot,position){
      const key='spirit:'+this.world.tick+':'+caster.key+':'+slot;
      const hp=44,person={key,p:tileOf(position),card:spiritCard,hp,maxHp:hp,
        spiritDesign:SPIRIT_DESIGN,owner:caster.key,ownerCamp:caster.homeCamp,faction:caster.faction,bornAt:this.elapsed,
        expires:this.elapsed+caster.spiritSpec.duration};
      const unit=this.actor(key,person,caster.faction,caster.move,'elite');
      Object.assign(unit,{x:position.x,y:position.y,beforeX:position.x,beforeY:position.y,caster});
      this.emit('spiritBirth',{unit,x:position.x,y:position.y,sourceKey:caster.key,sourceX:caster.x,sourceY:caster.y});
      return unit;
    }
    advanceSpiritCasts(){
      for(const caster of this.spiritCasters){
        const spec=caster.spiritSpec,key=spec.id,chant=key+':chant',ready=caster.abilityReady;
        const pending=Number.isFinite(ready[chant]);
        if(!this.spiritEligible(caster)||(ready[key]??0)>this.elapsed){
          if(pending){delete ready[chant];this.emit('spiritFizzle',{unit:caster,x:caster.x,y:caster.y});}
          continue;
        }
        if(pending&&this.elapsed+1e-8<ready[chant])continue;
        const slots=this.spiritSlots(caster);
        if(slots.length<2){
          if(pending){delete ready[chant];this.emit('spiritFizzle',{unit:caster,x:caster.x,y:caster.y});}
          continue;
        }
        if(!pending){
          ready[chant]=this.elapsed+SPIRIT_CHANT;
          this.emit('spiritChant',{unit:caster,x:caster.x,y:caster.y});
          continue;
        }
        delete ready[chant];caster.stamina-=SPIRIT_COST;ready[key]=this.elapsed+spec.cooldown;
        this.emit('spiritCast',{unit:caster,x:caster.x,y:caster.y});
        for(let i=0;i<slots.length;i++)this.spawnSpirit(caster,i,slots[i]);
      }
    }

    // Keep the shared Arena ability unchanged. In the terrain world,
    // reserve genuine distinct places before paying the ordinary cooldown.
    eliteSlots(caster,count) {
      if(!this.canMove(caster,caster.x,caster.y))return [];
      const map=this.world.map,origin=tileOf(caster),cx=S.xOf(origin),cy=S.yOf(origin);
      const occupied=this.units.filter(u=>u.hp&&distance(u,caster)<=5);
      const structures=this.structures.filter(u=>u.hp&&distance(u,caster)<=5);
      // Cache fixed building footprints for this battle update; an invalid
      // cramped cast retry must not rescan every settlement every pulse.
      const buildingTiles=this.eliteBuildingTiles??=new Set(this.world.camps.flatMap(c=>c.buildings
        .filter(b=>b.type!=='field'&&!b.ruin).map(b=>b.p)));
      const chosen=[],used=new Set();
      const add=(x,y)=>{
        if(chosen.length>=count||!this.canMove(caster,x,y))return;
        const pos={x,y},p=tileOf(pos);
        if(used.has(p)||p===origin||S.isWater(map.tiles[p])||buildingTiles.has(p)||
           !this.landBetween(caster,pos)||occupied.some(u=>distance(u,pos)<.8)||
           structures.some(u=>distance(u,pos)<(u.radius??1)+.2)||
           chosen.some(other=>distance(other,pos)<.8))return;
        chosen.push(pos);used.add(p);
      };
      // Prefer the existing 1.4-cell ring in open country. A blocked
      // direction is replaced by a nearby legal land cell, not the
      // caster's centre or a cell across a closed rock corner.
      for(let i=0;i<8&&chosen.length<count;i++)
        add(caster.x+Math.cos(i*Math.PI/4)*1.4,caster.y+Math.sin(i*Math.PI/4)*1.4);
      for(let radius=1;radius<=3&&chosen.length<count;radius++){
        for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++)
          if(Math.max(Math.abs(dx),Math.abs(dy))===radius)add(cx+dx+.5,cy+dy+.5);
      }
      return chosen;
    }

    trySummon(caster) {
      if(this.elapsed<(caster.abilityReady.summon??0)||!this.canSummon(caster))return;
      const spec=root.ShanheAbilities.ABILITIES.summon,present=this.summonRoster(caster);
      const existing=present.filter(u=>u.caster===caster).length;
      const count=Math.min(spec.count-existing,spec.teamLimit-present.length);
      if(count<6)return;
      const slots=this.eliteSlots(caster,count);
      if(slots.length<6)return;
      for(let i=0;i<slots.length;i++)this.spawnElite(caster,i,slots[i]);
      caster.abilityReady.summon=this.elapsed+spec.cooldown;
      this.emit('summon',{unit:caster,x:caster.x,y:caster.y});
    }

    spawnElite(caster,slot,position) {
      const key = `e:${this.world.tick}:${caster.key}:${slot}`;
      const p=tileOf(position),hp=70;
      const person = { key,p,card:eliteCard,hp,maxHp:hp, owner:caster.key, expires:this.elapsed + root.ShanheAbilities.ABILITIES.summon.lifetime };
      const unit = this.actor(key,person,caster.faction,caster.move,'elite');
      Object.assign(unit,{x:position.x,y:position.y,beforeX:position.x,beforeY:position.y,caster,recruitBornAt:this.elapsed});
    }

    dismissExpiredElites(){
      // A temporary ordinary recruit stops participating at its true
      // lifetime boundary, before motion, strikes, or a new quota check.
      // Do not award a kill or fabricate a citizen death.
      for(const unit of this.units)if(unit.role==='elite'&&!isSpirit(unit.person)&&unit.hp&&unit.person.expires<=this.elapsed+1e-8){
        const before={hp:unit.hp,maxHp:unit.maxHp,hitAt:unit.hitAt};
        unit.hp=0;this.alive[unit.team]--;this.recordHealth(unit,before);
        this.emit('recruitDismiss',{unit,x:unit.x,y:unit.y,sourceKey:unit.person.owner});
      }
    }

    // The shared projectile engine emits its terminal event immediately
    // after strike(). Carry the actual material hit only in this world's
    // presentation event; it must not become a spurious arrow in the soil.
    emit(type,data){
      if(type==='arrowEnd'){
        const impact=this.terminalArrowImpact;
        this.terminalArrowImpact=null;
        if(impact&&impact.time===this.elapsed&&Math.abs(impact.x-data.x)<1e-8&&Math.abs(impact.y-data.y)<1e-8)
          data={...data,impact:impact.kind,impactKey:impact.key};
      }
      super.emit(type,data);
    }

    strike(source,target,dx,dy,arrow) {
      const before=target.hp,outcome=this.resolveWorldStrike(source,target,dx,dy,arrow);
      if(arrow){
        this.terminalArrowImpact=outcome==='hit'&&target.hp<before?
          {time:this.elapsed,x:arrow.x,y:arrow.y,kind:target.boat?'vessel':target.structure?'structure':'resident',key:target.key}:null;
      }
      return outcome;
    }

    resolveWorldStrike(source,target,dx,dy,arrow) {
      if(target.boat){
        const amount=calculateDamage(arrow?.power ?? source.maxDamage,.6,.12,false,this.random());
        const boat=target.boat,hpBefore=boat.hp;
        // Take only a presentation snapshot of an actually threatened hull.
        // damageBoat still owns damage, passenger rescue, and removal.
        const beforeBoat=amount>=hpBefore&&hpBefore>0?{...boat,
          passengers:[...(boat.passengers??boat.people??[])],people:[...(boat.people??[])],
          cargo:boat.cargo?{...boat.cargo}:null}:null;
        const embarked=beforeBoat?beforeBoat.passengers.filter(id=>S.personAt(this.world,id)?.embarked===boat.id):[];
        S.damageBoat(this.world,target.boat,amount,source.person??source.card?.name);
        target.hp=target.boat.hp;
        if(target.hp<hpBefore)this.emit(target.hp?'vesselHit':'vesselSink',{unit:target,source,
          boatId:boat.id,x:target.x,y:target.y,dx,dy,damage:hpBefore-target.hp,hpBefore,hpAfter:target.hp,
          maxHp:boat.maxHp,beforeBoat:target.hp?null:beforeBoat,embarked:target.hp?[]:embarked});
        if(!target.hp)this.noteProgress(source.faction,target.faction);
        return 'hit';
      }
      if (!target.structure) return this.residentStrike(source,target,dx,dy,arrow);
      const amount = calculateDamage(arrow?.power ?? source.maxDamage,.65,target.armor,false,this.random());
      this.damageBuilding(source,target,amount,dx,dy);
      return 'hit';
    }

    residentStrike(source,target,dx,dy,arrow){
      if(!target.hp)return 'spent';
      if(!target.stun && !target.actionCooldown && !target.motion){
        const skill=target.defenseSkill??{parry:0,block:0};
        let defense;
        if(arrow && arrow.reflections<2 && skill.parry>0 && target.stamina>=24 && this.random()<skill.parry){
          defense='parry';target.stamina-=24;
        }else if(arrow && skill.block>0 && target.stamina>=16 && this.random()<skill.block){
          defense='block';target.stamina-=16;
        }else if(target.stamina>=13 && this.random()<target.actionChance){
          const side=this.random()<.5?-1:1;
          // World combat has actual walls, shores and fire. A dodge must
          // have room to displace; never spend stamina and cancel a hit
          // merely because the arena-style roll succeeded beside a cliff.
          const travel=9*.17*this.terrainPace(target)*(target.speedFactor??1);
          for(const sign of [side,-side]){
            const vx=-dy*sign,vy=dx*sign;
            const end={x:target.x+vx*travel,y:target.y+vy*travel};
            if(!this.canMove(target,end.x,end.y)||!this.landBetween(target,end))continue;
            defense='dodge';target.stamina-=13;
            this.moveAction(target,'dodge',vx,vy,9,.17);
            break;
          }
        }
        if(defense){
          target.actionCooldown=.65;
          if(defense!=='dodge')this.emit(defense,{unit:target,x:target.x,y:target.y,dx,dy});
          return defense;
        }
      }
      // Preserve the shared engine's ordinary hit formula and the arena implementation.
      // A dedicated single-target formation breaker is reserved for explicit
      // world-only designs: a genuine hammer hit on an active hostile line.
      // Check the pre-impact line, never a fake or already-broken formation.
      const breaker=source.lineBreakerSpec;
      const breakable=Boolean(breaker&&!arrow&&source.weapon==='hammer'&&!source.retreat&&!source.stun&&
        source.hp>=source.maxHp*.35&&source.stamina>=18&&(source.abilityReady[breaker.id]??0)<=this.elapsed&&
        target.lineBraced&&target.contact?.hp&&!target.retreat&&!target.stun&&!target.motion&&
        this.lineStrike(source,target));
      const critical=this.random()<source.critChance;
      const weapon=WEAPONS[arrow?'bow':source.weapon];
      const damage=calculateDamage(arrow?.power??source.maxDamage,weapon.damageRange,target.armor,critical,critical?0:this.random());
      const force=(arrow?5:(source.weapon==='hammer'?15:9)*(source.meleeKnockbackFactor??1))*(critical?1.3:1)/target.weight;
      const protector=!arrow&&this.hostile(source,target)&&this.bannerProtector(target);
      if(protector)this.emit('bannerGuard',{unit:target,x:target.x,y:target.y,dx,dy});
      this.applyDamage(source,target,damage,dx,dy,protector?force*.55:force,critical);
      if(target.hp&&!arrow&&source.weapon==='hammer'&&this.random()<.2){target.stun=1.2;target.motion=0;}
      // Do not spend the special on a lethal hit or on ordinary hammer stun.
      // Base hit damage, knockback, RNG and XP remain exactly the normal hit.
      if(breakable&&target.hp>0&&!target.stun){
        source.stamina-=18;
        source.abilityReady[breaker.id]=this.elapsed+breaker.cooldown;
        target.stun=breaker.duration;target.motion=0;target.lineBraced=false;
        this.emit('lineBreak',{unit:source,target,x:target.x,y:target.y,sourceX:source.x,sourceY:source.y,dx,dy,until:this.elapsed+breaker.duration});
      }
      return 'hit';
    }

    // Presentation-only frames: preserve exact HP on both sides of real impacts.
    // Allocate only for changed actors; never include these in saveCombat.
    recordHealth(unit,before) {
      (unit.healthFrames??=[{time:-Infinity,...before}]).push({
        time:this.elapsed,hp:unit.hp,maxHp:unit.maxHp,hitAt:unit.hitAt
      });
    }

    applyDamage(source,target,damage,dx,dy,force,critical) {
      const wasAlive=target.hp>0, person=source?.person?.id?source.person:S.personAt(this.world,source?.killerId);
      const max=person?.maxHp;
      const before=target.hp;
      const beforeHealth={hp:target.hp,maxHp:target.maxHp,hitAt:target.hitAt};
      super.applyDamage(source,target,damage,dx,dy,force,critical);
      if(wasAlive)this.recordHealth(target,beforeHealth);
      const limit=target.maxHp*(target.battleWill?.threshold??RETREAT_TRIGGER);
      const defending=source?.move?.intercept && !person?.attackTarget &&
        target.move?.army && target.move?.assault && target.move.camp?.army?.target===source.homeCamp;
      if(defending && before>=limit && target.hp>0 && target.hp<limit && target.person?.militia &&
         !target.retreat && target.person.task?.type!=='withdraw' && person?.id && source?.key==='p:'+person.id){
        (this.defenseCauses??=new Map()).set(target.key,{person,at:tileOf(target)});
      }
      if (wasAlive && damage>0 && person?.alive) {
        root.ShanheKingdoms.gainXP(this.world,person,4);
        const actor=this.index.get('p:'+person.id), growth=person.maxHp-max;
        if(actor && actor.hp>0 && growth>0){
          const beforeGrowth={hp:actor.hp,maxHp:actor.maxHp,hitAt:actor.hitAt};
          actor.maxHp+=growth;actor.hp+=growth;
          this.recordHealth(actor,beforeGrowth);
        }
      }
    }

    damageBuilding(source,target,damage,dx=0,dy=0) {
      if (!target.hp) return;
      // Frame-only visual snapshot: the ruined building is mutated in place
      // by removeBuilding, before the displayed subframe reaches impact.
      const beforeBuilding=target.building && damage>=target.hp?{...target.building,hp:target.hp}:null;
      const beforeHealth={hp:target.hp,maxHp:target.maxHp,hitAt:target.hitAt};
      target.hp = Math.max(0,target.hp - damage);
      target.hitAt = this.elapsed;
      if(target.building)this.recordHealth(target,beforeHealth);
      if (target.building) Object.assign(target.building,{ hp:target.hp,hitAt:this.elapsed });
      else target.camp.defenseHp = target.hp;
      if (target.hp) {
        // Only an actual positive nonlethal HP loss on a physical building
        // emits material feedback. Fatal strikes keep the existing collapse.
        if(target.building&&target.hp<beforeHealth.hp)
          this.emit('structureHit',{unit:target,source,x:target.x,y:target.y,dx,dy,
            damage:beforeHealth.hp-target.hp,hpBefore:beforeHealth.hp,hpAfter:target.hp,
            material:target.type==='watchtower'?(target.building.tier>=2?'stone':'wood'):target.type==='palisade'||target.type==='citygate'?'wood':target.type==='rampart'?'stone':'mixed'});
        return;
      }
      this.noteProgress(source.faction,target.faction);
      const wallBreach=target.building&&W.fortificationType(target.type)&&target.camp.fortification?.established&&
        target.camp.buildings.includes(target.building);
      if (target.building) root.ShanheSandbox.removeBuilding(this.world,target.camp,target.building);
      if(W.fortificationType(target.type)){this.flows.clear();this.localRoutes.clear();this.shorePlans.clear();}
      if (!target.building || target.type === 'capital') {
        target.camp.defenseHp = 0;
        target.camp.rebuildAfter = S.dayOf(this.world) + 10;
        root.ShanheKingdoms.evacuate(this.world,target.camp);
        for (const key of ['food','wood','stone']) target.camp.store[key] *= .7;
      }
      const K=root.ShanheKingdoms;
      const record=wallBreach&&!W.fortificationAt(this.world.map,tileOf(target))
        ? K.defenseWarRecord(this.world,source.faction,target.faction):null;
      const book=record&&this.world.warArchive?.find(b=>b.id===record.id);
      const known=book&&(book.breachCities?.includes(target.camp.id)||book.rows?.some(r=>r.breachCamp===target.camp.id));
      if(record&&!known){
        const person=source.person?.id!=null&&S.personAt(this.world,source.person.id)===source.person?source.person:null;
        W.log(this.world,'城防破口',`${K.name(this.world,source.faction)}军攻毁${target.camp.name}的${target.card.name}，城防出现可通行缺口。`,
          tileOf(target),person?.id??null,false,{...record,breachCamp:target.camp.id});
      }else W.log(this.world,'破阵',`${target.camp.name}的${target.card.name}被摧毁。`,tileOf(target));
      this.emit('demolish',{ unit:target,source,x:target.x,y:target.y,beforeBuilding });
    }

    // An actual hostile battle death, not a periodically rolled random
    // event. Nearby real regiment members can witness a fallen comrade.
    recordRegimentShock(unit,source){
      const army=unit.move?.camp?.army;
      if(!unit.person?.id || !unit.person.militia || !army?.soldiers?.includes(unit.person.id) ||
         !unit.move?.battleCommand || !source || !root.ShanheKingdoms.enemies(this.world,unit.faction,source.faction))return;
      const captain=army.captain===unit.person.id;
      for(const ally of this.nearby[gridKey(unit)]??noUnits){
        if(ally===unit || !ally.hp || !ally.person?.id || !ally.person.militia || ally.retreat ||
          ally.homeCamp!==unit.homeCamp || ally.faction!==unit.faction || !army.soldiers.includes(ally.person.id) ||
          !ally.move?.battleCommand || ally.move.boarding || ally.move.treeFight ||
          this.orders.manuals.has(ally.key) || distance(ally,unit)>6 || !this.landBetween(ally,unit))continue;
        const previous=ally.moraleShock?.until>this.elapsed?ally.moraleShock:null;
        ally.moraleShock={cause:unit.person.id,captain:captain||Boolean(previous?.captain),
          pressure:Math.min(65,(previous?.pressure??0)+(captain?42:20)),
          at:this.elapsed,until:this.elapsed+6,tested:false};
      }
    }

    tryRegimentPanic(unit){
      const s=unit.moraleShock,person=unit.person,will=unit.battleWill,K=root.ShanheKingdoms;
      if(!s||s.tested||s.until<=this.elapsed||!will||unit.retreat||!unit.hp||!person.alive||
         person.attackTarget||person.task?.type==='withdraw'||
         K.militaryPanic(this.world,person))return false;
      const traits=person.card.temper,mood=person.mood??0;
      // One deterministic judgement per actual witnessed casualty. Loyal
      // soldiers and steady people are not labelled deserters merely for
      // having no special trait. The player still sees actual events.
      s.tested=true;
      if(person.id===unit.move.camp.army.captain||will.lastStand||traits.includes('忠诚')||mood>=-20)return false;
      const threat=this.opponentsOf(unit).filter(other=>other.hp&&other.person?.id&&
        K.enemies(this.world,unit.faction,other.faction)&&distance(unit,other)<=SELF_DEFENSE_RANGE&&
        this.landBetween(unit,other)).sort((a,b)=>distance(unit,a)-distance(unit,b)||a.index-b.index)[0];
      if(!threat)return false;
      const chance=Math.max(.04,Math.min(.8,.12+s.pressure/150+Math.max(0,-mood-20)/180+
        (traits.includes('谨慎')?.09:0)-(traits.includes('勇敢')?.19:0)-
        (traits.includes('坚忍')?.12:0)-(will.supported?.08:0)));
      const roll=S.hash(this.world.seed+person.id*7919+s.cause*104729+Math.round(s.at*60)*1877);
      if(roll>=chance || !W.flee(this.world,person,tileOf(threat)))return false;
      // The original flee task supplies an actual dry-land route. A soldier
      // without one does not get an imaginary escape or history entry.
      if(person.task?.type!=='flee'||person.task.target===person.p||!person.task.path?.length)return false;
      person.task.reason='regimentPanic';
      (person.brainCooldowns??={}).regimentPanic=this.world.tick+2*S.DAY;
      person.brainCooldowns.regimentPanicCamp=person.camp;
      const fallen=S.personAt(this.world,s.cause);
      const message=person.card.name+'目睹'+(fallen?.card.name??'同袍')+'阵亡后临阵脱逃。';
      W.moodEvent(this.world,person,-8,'军心动摇，临阵脱逃','fear');
      W.log(this.world,'临阵脱逃',message,person.p,person.id,false,K.defenseWarRecord(this.world,unit.faction,threat.faction));
      unit.panicLeaving=true;unit.retreat=true;unit.lineBraced=false;
      person.inCombat=false;person.marching=false;
      return true;
    }

    onDeath(unit,source) {
      const { person } = unit;
      this.recordRegimentShock(unit,source);
      if (!person.id) return;
      if(source)this.noteProgress(source.faction,unit.faction);
      // Only a real field commander casualty needs the exact current
      // subframe roster. Person positions/HP are synchronized at pulse end.
      const army=unit.move?.camp?.army;
      const handover=army?.captain===person.id&&unit.move?.battleCommand&&
        !unit.move.boarding&&!unit.move.treeFight&&!person.embarked&&source&&
        root.ShanheKingdoms.enemies(this.world,unit.faction,source.faction);
      const context=handover?{p:tileOf(unit),x:unit.x,y:unit.y,members:new Map(this.units.filter(a=>
        a.person?.id&&a.homeCamp===unit.homeCamp&&a.faction===unit.faction&&a.hp).map(a=>[a.person.id,
        {p:tileOf(a),x:a.x,y:a.y,hp:a.hp,maxHp:a.maxHp,retreat:Boolean(a.retreat||a.panicLeaving),
         field:Boolean(a.move?.army||a.move?.intercept)&&!a.move?.boarding&&!a.move?.treeFight}]))}:null;
      W.killUnit(this.world,person,'阵亡','在交战中阵亡。',source?.person?.id?source.person:S.personAt(this.world,source?.killerId),context);
    }

    noteProgress(first,second){
      const K=root.ShanheKingdoms,pair=this.world.relations[K.keyFor(first,second)];
      if(K.war(pair))pair.lastProgress=S.dayOf(this.world);
    }

    endTick(living) {
      this.dismissInvalidSpirits();
      if(this.spiritCasters.length)this.advanceSpiritCasts();
      if (this.tick % 6 === 0) {
        this.tickAbilities('assembly',living);
        this.tickAbilities('war',living);
      }
      this.advanceArtillery(living,this.rangedTargets);
    }
  }

  function noteDefenseRetreat(battle,unit,cause){
    const {world}=battle, source=cause?.person, target=unit.person, K=root.ShanheKingdoms;
    if(!source?.alive || target.task?.type!=='withdraw')return;
    const camp=S.reportCamp(world,source.camp), attacker=S.reportCamp(world,target.camp);
    if(!camp?.formed || camp.leader!==source.id || !attacker?.formed ||
       !K.enemies(world,camp.tribe,attacker.tribe))return;
    const record=K.defenseWarRecord(world,camp.tribe,attacker.tribe);
    if(!record)return;
    const message=source.card.name+'守卫'+camp.name+'，迫使'+target.card.name+'负伤撤离。';
    const previous=world.history.find(e=>e.type==='迫退' && e.warRecordId===record.id && e.unit===source.id && e.message===message);
    if(!previous || world.tick-previous.tick>=3*S.DAY)W.log(world,'迫退',message,cause.at,source.id,false,record);
  }

  function saveCombat(battle) {
    const { world } = battle;
    const snapshot = { actors:{}, arrows:[], shells:[] };
    const paused = new Set();
    for (const unit of battle.units) {
      const { person } = unit;
      if (person.id && person.camp!==unit.homeCamp) continue;
      const nextTile = tileOf(unit);
      if (person.id && S.distance(person.previous, nextTile) > 2) person.previous = nextTile;
      person.p = nextTile;
      person.hp = unit.hp;
      if (person.id && unit.facing) person.facing = unit.facing < 0 ? -1 : 1;
      if (unit.role === 'elite') continue;
      if (person.legend) person.abilityReady = unit.abilityReady;
      if (person.id && unit.hp) {
        if(battle.tryRegimentPanic(unit))continue;
        if(unit.move?.treeFight&&(unit.retreat||unit.hp<unit.maxHp*.55)){
          if(person.guard&&!person.guard.returning){
            W.returnGuard(world,person);
            if(person.guard?.returning&&person.guard.conflict?.startsWith('fruit:'))
              W.log(world,'撤退',person.card.name+'因伤撤离黄金果争夺。',person.p,person.id);
            else if(person.guard?.returning&&person.guard.conflict==='ford:main')
              W.log(world,'撤退',person.card.name+'因伤撤离渡口争夺。',person.p,person.id);
          }
          unit.retreat=true;person.inCombat=false;person.marching=false;
          continue;
        }else if (unit.retreat) {
          const camp=unit.move.camp,refuge=unit.withdrawGoal,task=person.task;
          const validRefuge=Number.isInteger(refuge)&&W.retreatShelterAt(world,camp,refuge);
          const needLocal=validRefuge&&(task?.type!=='withdraw'||task.target!==refuge||
            !W.retreatPathValid(world,person,refuge,task.path?.slice(task.cursor??0)));
          if ((needLocal||task?.type!=='withdraw') && !W.withdrawBlocked?.(world,person,camp)) {
            W.interrupt(world,person);
            const ordered=(validRefuge&&W.order(world,person,'withdraw',refuge))||W.orderRetreat(world,person,camp);
            if(ordered)noteDefenseRetreat(battle,unit,battle.defenseCauses?.get(unit.key));
          }
          if (S.distance(person.p,person.task?.type==='withdraw'?person.task.target:validRefuge?refuge:camp.p) > 2) paused.add(person.id);
        } else paused.add(person.id);
        person.marching = Boolean((unit.move?.assault || unit.move?.intercept) && (!unit.contact?.hp||unit.formationRally));
        person.inCombat = Boolean(unit.contact?.hp&&!unit.formationRally || unit.hitAt >= battle.elapsed - 1);
      }
      if (person.attackTarget && !battle.index.get(`p:${person.attackTarget}`)?.hp && battle.orders.manuals.has(unit.key)) person.attackTarget = null;
    }
    for (const unit of battle.units) if (unit.hp && !unit.panicLeaving && (!unit.person.id || unit.person.camp===unit.homeCamp)) {
      const {x,y,vx,vy,driveX,driveY,knockX,knockY,moveX,moveY,motion,stride,facing,stun,
        attackCooldown,actionCooldown,windupAt,stamina,hitAt,abilityReady,retreat,wasEngaged}=unit;
      const actor={x,y,vx,vy,driveX,driveY,knockX,knockY,moveX,moveY,motion,stride,facing,stun,attackCooldown,actionCooldown};
      if (windupAt!=null) {
        actor.windupAt=windupAt;
        if(unit.windupTarget?.key)actor.windupTargetKey=unit.windupTarget.key;
      }
      actor.stamina=stamina;
      if (hitAt!==-Infinity && hitAt!=null) actor.hitAt=hitAt;
      if (retreat) actor.retreat=true;
      if(unit.move?.treeFight)actor.treeFight=true;
      if (wasEngaged) actor.wasEngaged=true;
      if(unit.contact?.hp && (battle.lineStrike(unit,unit.contact)||(!unit.windupTarget?.hp||unit.windupTarget===unit.contact)&&battle.lineApproachLegal(unit,unit.contact)))actor.lineContactKey=unit.contact.key;
      if(unit.moraleShock?.until>battle.elapsed)actor.moraleShock={...unit.moraleShock};
      actor.abilityReady=abilityReady;
      snapshot.actors[unit.key]=actor;
    }
    world.recruits = battle.units.filter(unit => unit.role === 'elite' && unit.hp).map(unit => ({ ...unit.person,
      faction:unit.faction, goal:unit.move?.goal ?? unit.person.p, owner:unit.caster?.key ?? unit.person.owner }));
    const shotSource = source => {
      const killerId=source.person?.id ?? source.killerId;
      return { key:source.key,x:source.x,y:source.y,faction:source.faction,team:source.team,card:{ name:source.card.name },
        ...(killerId!=null?{ killerId }:{}),
        ...(source.structure?{structure:true}:{}),
        ...(source.weapon?{weapon:source.weapon,maxDamage:source.maxDamage,critChance:source.critChance}:{}) };
    };
    snapshot.arrows = battle.projectiles.map(({ source,missed,...arrow }) => ({ ...arrow,source:shotSource(source),missed:[...missed].map(unit => unit.key) }));
    snapshot.shells = battle.shells.map(({ source,...shell }) => ({ ...shell,source:shotSource(source) }));
    for (const unit of battle.structures) if (unit.building) unit.building.shotAt = unit.ready;
    world.warState = snapshot;
    return paused;
  }

  // Runtime-only local contacts for the on-map flag. The city inspector
  // continues to report the resolved tick's regiment state. Merely choosing
  // a distant opponent or marching toward it is not a local strike.
  function regimentContactFrame(battle,allReady=null){
    const {world,orders}=battle,K=root.ShanheKingdoms,rows=new Map();
    const available=u=>u?.hp&&u.person?.alive&&u.person.militia&&!u.person.embarked&&
      u.person.insideBuilding==null&&!u.person.trip&&!u.person.guard&&!u.retreat&&!u.panicLeaving&&
      !['withdraw','flee'].includes(u.person.task?.type)&&!K.militaryPanic(world,u.person);
    // Iterate only the battle's actual actor list, never all map residents.
    for(const u of battle.units){
      const p=u.person,camp=u.move?.camp,army=camp?.army;
      if(!available(u)||p.attackTarget||!army?.soldiers.includes(p.id)||u.key!=='p:'+p.id||
        u.homeCamp!==camp.id||p.camp!==camp.id||u.faction!==camp.tribe||!orders.warTribes.has(u.faction)||
        !(u.move.army||u.move.intercept)||u.move.boarding||u.move.treeFight||u.formationRally||
        u.move.battleCommand==='regroup'&&army.stage==='muster')continue;
      const captain=battle.index.get('p:'+army.captain);
      const local=available(captain)&&captain.homeCamp===camp.id&&captain.faction===camp.tribe&&
        captain.person.camp===camp.id&&distance(u,captain)<=5;
      if(!local&&!allReady)continue;
      const target=u.windupTarget?.hp?u.windupTarget:u.contact;
      if(!target?.hp||target===u||!K.enemies(world,u.faction,target.faction))continue;
      if(target.person?.id&&(!target.person.alive||target.person.embarked||
        target.person.insideBuilding!=null||S.reportCamp(world,target.person.camp)?.tribe!==target.faction))continue;
      // Committed windup or a genuinely reachable strike. orderStrike first
      // checks range, so distant marching actors never need a line scan.
      const windup=u.windupAt!=null&&u.windupTarget===target;
      if(!windup&&!battle.orderStrike(u,target))continue;
      if(allReady)allReady.set(p.id,{source:u,target,windup});
      if(!local)continue;
      let row=rows.get(camp.id);
      if(!row)rows.set(camp.id,row={captain:captain.person.id,faction:camp.tribe,members:[]});
      row.members.push({source:u,target});
    }
    return rows;
  }

  function tick(world,escaping=new Set()) {
    const oldView = viewByWorld.get(world);
    const oldEffects = oldView?.effects.filter(event => world.warClock - event.time <
      (event.type?.startsWith('spirit') ? 6 : event.type === 'arrowEnd' ? 3.6 : 1.7)) ?? [];
    const day = S.dayOf(world);
    const alive = S.aliveUnits ? S.aliveUnits(world) : world.units.filter(u => u.alive);
    const relations = Object.values(world.relations);
    const treeParticipants=W.localBattleParticipants(world,alive).filter(({unit})=>!escaping.has(unit.id));
    const contestSides=new Map();
    for(const x of treeParticipants){if(!contestSides.has(x.contest))contestSides.set(x.contest,new Set());contestSides.get(x.contest).add(x.side);}
    const treeContested=[...contestSides.values()].some(sides=>sides.size>1);
    const contested = treeContested || world.raids.some(raid => raid.breakthrough <= day) || relations.some(root.ShanheKingdoms.war) || world.camps.some(camp=>camp.army && camp.army.stage!=='patrol' || (camp.capture ?? 0)>0) ||
      alive.some(unit => unit.attackTarget && !unit.quarrel);
    if (!contested) { siegeByWorld.delete(world); alertByWorld.delete(world); }
    const orders = contested ? engagements(world,escaping,alive,relations,treeParticipants) : null;
    if (!orders || !orders.enemies.size && !orders.manuals.size && !orders.missions.size && !orders.treeContacts?.size) {
      if (world.warState) world.warState = null;
      if (spatialByWorld.has(world)) battleSpace(world);
      for(const person of world.recruits)if(isSpirit(person)&&person.hp&&person.expires>world.warClock)
        oldEffects.push({type:'spiritDismiss',time:world.warClock,x:point(person.p).x,y:point(person.p).y,sourceKey:person.owner,unit:{key:person.key}});
      // Clear an unfinished invocation when the actual battle ends.
      for(const person of alive)for(const key of Object.keys(person.abilityReady??{}))if(key.endsWith(':chant'))delete person.abilityReady[key];
      world.recruits = [];
      world.warClock += INTERVAL;
      viewByWorld.set(world,{ units:[], arrows:[], shells:[], effects:oldEffects, start:world.warClock - INTERVAL, end:world.warClock });
      return new Set();
    }
    const battle = new WorldBattle(world,orders);
    const newEffects = [];
    const threats = orders.raids.flatMap(raid => raid.people.filter(person => person.hp > 0).map(person => ({ person, faction:-raid.id, raid })));
    const prevActors = world.warState?.actors ?? null;
    for (const person of alive) {
      const move = orders.missions.get(person.id);
      if (!move || person.embarked || person.expeditionBoat || person.trip || person.quarrel || S.ageOf(world,person)<18 || root.ShanheKingdoms.militaryPanic(world,person)) continue;
      const prevActor=prevActors?.['p:' + person.id];
      const wasActor=Boolean(prevActor);
      if (person.militia && world.map.tiles[person.p]===S.T.shallow && !person.attackTarget && !wasActor) continue;
      if (person.task?.type==='withdraw' && person.hp<person.maxHp*RETREAT_RECOVER && !person.attackTarget &&
          !move.intercept && !prevActor?.wasEngaged) continue;
      const directFireContact=move.intercept || orders.manuals.has('p:'+person.id) || move.fireExposure;
      if (person.task?.type==='extinguish' && !directFireContact) continue;
      const camp = orders.camps.get(person.camp);
      if(camp?.leader===person.id && move.army && !person.attackTarget) continue;
      const faction = camp?.tribe ?? 0;
      if(!person.attackTarget && !orders.manuals.has('p:' + person.id) && W.shelteringFromBattle(world,person,camp))continue;
      if(person.insideBuilding!=null || fireDuty(world,person)&&directFireContact)W.interrupt(world,person);
      battle.actor('p:'+person.id,person,faction,move,person.legend ? 'core' : 'resident');
    }
    // Terrain edits and city loss can invalidate a raid's original destination.
    for(const person of alive)if(!battle.index.get('p:'+person.id)?.spiritSpec)
      for(const key of Object.keys(person.abilityReady??{}))if(key.startsWith('world:')&&key.endsWith(':chant'))delete person.abilityReady[key];
    // Resolve one target for the band from its current position, not its spawn tile.
    const raidGoals=new Map();
    for (const { person,faction,raid } of threats) {
      if(!raidGoals.has(raid.id)){
        let camp=orders.camps.get(raid.camp);
        if(!camp?.formed || !S.members(world,camp).length || !root.ShanheSandbox.landConnected(world,person.p,camp.p)){
          camp=raidTarget(world,person.p);
          raid.camp=camp?.id??null;
        }
        raidGoals.set(raid.id,camp);
      }
      const camp=raidGoals.get(raid.id);
      const reachable=camp && root.ShanheSandbox.landConnected(world,person.p,camp.p);
      const goal = reachable?(camp.buildings.find(b=>b.type==='capital' || b.type==='hall' && b.tier===3)?.p ?? camp.p):person.p;
      battle.actor(person.key,person,faction,{ goal,assault:true },'raider');
    }
    for (const person of world.recruits) {
      const caster=battle.index.get(person.owner);
      if(isSpirit(person)&&person.hp&&(!battle.spiritOwnerValid(caster,person)||person.expires<=world.warClock||
         !battle.canMove(caster,point(person.p).x,point(person.p).y)||S.isWater(world.map.tiles[person.p])||
         !(orders.enemies.has(person.faction)||orders.manuals.has(person.owner)||orders.treeContacts?.has(person.owner)))){
        const pos=point(person.p);
        newEffects.push({type:'spiritDismiss',time:world.warClock,unit:{key:person.key},x:pos.x,y:pos.y,sourceKey:person.owner});
        continue;
      }
      if(person.hp&&person.expires>world.warClock&&(orders.enemies.has(person.faction)||orders.manuals.has(person.owner)||orders.treeContacts?.has(person.owner))){
        const unit=battle.actor(person.key,person,person.faction,caster?.move??{goal:person.goal,assault:true},'elite');
        unit.caster=caster??{key:person.owner};
      }
    }
    const zoneAt = root.ShanheSandbox.zoneAt;
    for (const camp of world.camps) if (camp.formed && orders.enemies.has(camp.tribe) &&
        (orders.warTribes.has(camp.tribe) || threats.some(({person})=>world.zoneCamps[zoneAt(person.p)]===camp.id || S.distance(camp.p,person.p)<=24))) {
      if (W.hallTier(camp)<3 && (camp.rebuildAfter ?? 0) <= S.dayOf(world)) {
        if (camp.defenseHp === 0) camp.defenseHp = 420;
        battle.structure(camp,null,'seat');
      }
      for (const building of camp.buildings) {
        if (building.type==='hall' && building.tier===3) battle.structure(camp,building,'capital');
        else if (S.structures[building.type]?.hp) battle.structure(camp,building,building.type);
      }
    }
    for(const boat of world.boats)if(orders.warTribes.has(boat.ownerTribe))battle.boatTarget(boat);
    const saved = world.warState;
    if (saved) {
      // Rehydrate only a still legal local opponent, never a stale target
      // from a previous war, boarding order or changed terrain.
      for(const unit of battle.units)if(unit.lineContactKey){
        const target=battle.index.get(unit.lineContactKey);
        if(target && (battle.lineStrike(unit,target)||battle.lineApproachLegal(unit,target)))unit.contact=target;
        delete unit.lineContactKey;
      }
      for(const unit of battle.units)if(unit.windupAt!=null && unit.windupTargetKey){
        const target=battle.index.get(unit.windupTargetKey);
        if(target?.hp && battle.hostile(unit,target))unit.windupTarget=target;
        else unit.windupAt=null;
      }
      battle.projectiles = saved.arrows.map(arrow => ({ ...arrow,source:battle.index.get(arrow.source.key) ?? arrow.source,
        missed:new Set(arrow.missed.map(key => battle.index.get(key)).filter(Boolean)) }));
      battle.shells = saved.shells.map(shell => ({ ...shell,source:battle.index.get(shell.source.key) ?? shell.source }));
    }
    const start = world.warClock;
    const arrowFrames = [],shellFrames = [],regimentFrames=[],regimentReady=new Map();
    // Presentation only. Do not infer an active buff from saved timer alone.
    const bannerFrames=battle.bannerCasters.length?[oldView?.bannerFrames?.at(-1)??{time:start,casters:new Map(),recipients:new Map()}]:null;
    const recordArrows = () => {
      regimentFrames.push(regimentContactFrame(battle,regimentFrames.length===PULSES?regimentReady:null));
      arrowFrames.push(battle.projectiles.map(({x,y,dx,dy,traveled,length,speed,reflections,source}) =>
        ({x,y,dx,dy,traveled,length,speed,reflections,launchHeight:arrowLaunchHeight(source,reflections)})));
      // Snapshots for presentation only: preserve the actual visible game
      // sprite at this subframe rather than reading the final mutable array.
      shellFrames.push(battle.shells.map(({x,y,progress,source}) =>
        ({x,y,progress,source:{x:source.x,y:source.y}})));
    };
    // Frame-only gait origin; the saved actor snapshot is unchanged.
    for(const unit of battle.units)unit.beforeStride=unit.stride;
    recordArrows();
    for (let i = 0; i < PULSES; i++) {
      newEffects.push(...battle.step());
      if(bannerFrames)bannerFrames.push(battle.bannerFrame());
      recordArrows();
    }
    world.warClock = battle.elapsed;
    const paused = saveCombat(battle);
    viewByWorld.set(world,{ units:battle.units, structures:battle.structures, arrows:battle.projectiles, arrowFrames,bannerFrames,shellFrames,regimentFrames,regimentReady,regimentRevision:world.map.revision, shells:battle.shells,
      effects:[...oldEffects,...newEffects],start,end:world.warClock });
    return paused;
  }

  // Temporary recruits are not citizens. Inspect only a real, currently
  // present combat entity (including a valid paused v13 actor snapshot).
  function recruitReadout(world,key){
    if(typeof key!=='string')return null;
    const person=(world.recruits??[]).find(u=>u.key===key);
    if(!person?.card||!(person.hp>0)||!(person.expires>world.warClock)||
       !Number.isInteger(person.p)||person.p<0||person.p>=S.WIDTH*S.HEIGHT)return null;
    const ownerId=/^p:\d+$/.test(person.owner??'')?Number(person.owner.slice(2)):null;
    const owner=S.personAt(world,ownerId);
    if(isSpirit(person)&&!spiritOwnerRecordValid(world,owner,person))return null;
    const visual=viewByWorld.get(world),live=visual?.units.find(u=>u.key===key&&u.role==='elite'&&u.hp>0);
    if(visual&&!live)return null;
    const saved=world.warState?.actors?.[key];
    if(!live&&(!saved||!Number.isFinite(saved.x)||!Number.isFinite(saved.y)||tileOf(saved)!==person.p))return null;
    const profile=profileFor(person).profile,actor=live??saved;
    const weapon=live?.weapon??profile.weapon,target=live?.contact?.hp>0?live.contact:null;
    return {key,p:person.p,name:person.card.name,rank:S.cardRank(person.card),spirit:isSpirit(person),
      hp:person.hp,maxHp:person.maxHp,faction:person.faction,ownerId:owner?.id??null,ownerName:owner?.card.name??null,ownerAlive:owner?.alive??null,
      attrs:(person.attrs??person.card.base).slice(),temper:(person.card.temper??[]).slice(),
      weapon,range:WEAPONS[weapon].range,stamina:Number.isFinite(actor.stamina)?actor.stamina:null,maxStamina:live?.maxStamina??profile.maxStamina,
      damage:Number.isFinite(live?.maxDamage)?live.maxDamage:null,
      remaining:Math.max(0,person.expires-world.warClock),
      lifetime:isSpirit(person)?(Number.isFinite(person.bornAt)?person.expires-person.bornAt:null):root.ShanheAbilities.ABILITIES.summon.lifetime,
      state:!live?'战斗快照 · 继续后更新':live.stun>0?'受击眩晕':live.retreat?'撤退中':target?'交战中':'随军行动',
      target:target?.person?.card?.name??target?.card?.name??null,targetId:target?.person?.id??null};
  }

  function raiderReadout(world,key){
    if(typeof key!=='string')return null;
    const raid=(world.raids??[]).find(r=>r.ends>S.dayOf(world)&&r.people.some(u=>u.key===key));
    const person=raid?.people.find(u=>u.key===key);
    if(!person?.card||!(person.hp>0)||!Number.isInteger(person.p)||person.p<0||person.p>=S.WIDTH*S.HEIGHT)return null;
    const live=viewByWorld.get(world)?.units.find(u=>u.key===key&&u.role==='raider'&&u.hp>0);
    const saved=!viewByWorld.has(world)?world.warState?.actors?.[key]:null;
    const snapshot=saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)&&tileOf(saved)===person.p?saved:null;
    const profile=profileFor(person).profile,weapon=live?.weapon??profile.weapon,target=live?.contact?.hp>0?live.contact:null;
    const camp=world.camps.find(c=>c.id===raid.camp);
    return {key,p:person.p,name:person.card.name,raidId:raid.id,hp:person.hp,maxHp:person.maxHp,
      attrs:(person.attrs??person.card.base).slice(),temper:(person.card.temper??[]).slice(),
      weapon,range:WEAPONS[weapon].range,stamina:Number.isFinite((live??snapshot)?.stamina)?(live??snapshot).stamina:null,maxStamina:live?.maxStamina??profile.maxStamina,
      state:live?(live.stun>0?'受击眩晕':live.retreat?'撤退中':target?'交战中':'行动中'):snapshot?'战斗快照 · 继续后更新':S.dayOf(world)<raid.breakthrough?'集结待发':camp?'尚未接敌':'在野活动',
      campId:camp?.id??null,campName:camp?.name??null,target:target?.person?.card?.name??target?.card?.name??null,targetId:target?.person?.id??null,
      roster:raid.people.filter(u=>u.hp>0).map(u=>({key:u.key,name:u.card.name,hp:u.hp,maxHp:u.maxHp})),total:raid.people.length};
  }

  // Restoring a paused battle does not replay old impacts. The v13 actor snapshot
  // still contains the last real positions and facing of its surviving fighters.
  function restoredActors(world){
    const saved=world.warState?.actors;
    if(!saved || viewByWorld.has(world))return [];
    const actors=[];
    function add(person,key,faction,role){
      if(!person?.hp || !person.card)return;
      const model=saved[key];
      if(model?.treeFight&&!W.localContestPresent(world,person))return;
      if(!model || !Number.isFinite(model.x) || !Number.isFinite(model.y) ||
        model.x<0 || model.y<0 || model.x>=S.WIDTH || model.y>=S.HEIGHT ||
        (role!=='elite' && S.index(Math.floor(model.x),Math.floor(model.y))!==person.p))return;
      actors.push({key,index:actors.length,person,faction,role,homeCamp:person.camp,
        x:model.x,y:model.y,beforeX:model.x,beforeY:model.y,
        hp:person.hp,maxHp:person.maxHp,weapon:profileFor(person).profile.weapon,
        defenseSkill:defenseProfile(world,person,role),
        facing:model.facing??person.facing??1,stride:model.stride??0,vx:0,vy:0,
        retreat:Boolean(model.retreat),hitAt:-Infinity});
    }
    for(const person of world.units)if(person.alive&&!person.embarked&&!person.trip&&person.insideBuilding==null){
      add(person,'p:'+person.id,S.reportCamp(world,person.camp)?.tribe??0,person.legend?'core':'resident');
    }
    for(const raid of world.raids??[])for(const person of raid.people)add(person,person.key,-raid.id,'raider');
    for(const person of world.recruits??[])if(person.expires>world.warClock){
      if(isSpirit(person)){
        const owner=S.personAt(world,Number(String(person.owner).slice(2)));
        if(!spiritOwnerRecordValid(world,owner,person))continue;
      }
      add(person,person.key,person.faction,'elite');
    }
    return actors;
  }

  root.ShanheWorldConflict = { watchtowerRange,watchtowerCanCover,arrowLaunchHeight,activeWarIntruder,activeRaidContact,currentActor,weaponFor:person=>profileFor(person).profile.weapon, defenseProfile, combatReadout, regimentReadout, escortIntent, recruitReadout, raiderReadout, restoredActors, tick, pressureDay, spawnRaid, raidWarningTile, manualBattle, canEngageRanged, clearWildlifeShot, underSiege, siegeAttackers, visual:world => viewByWorld.get(world) };
})(globalThis);
