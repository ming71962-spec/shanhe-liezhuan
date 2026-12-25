(function (root) {
  'use strict';

  const {Math,Number,Object,Array,Map,Set}=root;

  const S = root.Shanhe, W = S.settlementSim, { WIDTH,HEIGHT,T,RESOURCE:R } = S;
  const ZONE = 8, COLS = WIDTH / ZONE, ROWS = HEIGHT / ZONE, SIZE = WIDTH * HEIGHT;
  const valid = p => Number.isInteger(p) && p >= 0 && p < SIZE;
  const dry = (world,p) => valid(p) && S.isWalkable(world.map,p) && !S.isWater(world.map.tiles[p]);
  const zoneAt = p => Math.floor(S.yOf(p)/ZONE)*COLS + Math.floor(S.xOf(p)/ZONE);
  const zoneCenter = z => S.index((z%COLS)*ZONE+4,Math.floor(z/COLS)*ZONE+4);
  const geometry = new WeakMap();
  const woodBuildings = new Set(['tent','house','hall','windmill','watchtower','barracks','granary','workshop','palisade','dock']);
  const woodStructure = item => woodBuildings.has(item.type) &&
    !(item.type==='hall' && item.tier>=2 || item.type==='house' && item.tier>=4 || item.type==='watchtower' && item.tier>=2);

  function mapGeometry(world) {
    let data = geometry.get(world);
    if (data && data.revision === W.traversalRevision(world.map)) return data;
    const land = new Uint8Array(COLS*ROWS), fertile = new Uint8Array(COLS*ROWS);
    const edges = Array.from(land,()=>new Set());
    const comp = new Int32Array(SIZE);
    const queue = new Int32Array(SIZE);
    let nextComp = 0;
    const tiles = world.map.tiles, res = world.map.resource;
    for (let p=0;p<SIZE;p++) if (S.isWalkable(world.map,p)) {
      const z = zoneAt(p);
      if (dry(world,p)) {
        land[z]++;
        const t = tiles[p];
        if (t===T.grass || t===T.meadow || t===T.forest || res[p]===R.food) fertile[z]++;
      }
      for (const q of [S.xOf(p)<WIDTH-1?p+1:-1,p+WIDTH]) if (S.isWalkable(world.map,q)) {
        const to=zoneAt(q);
        if(z!==to) {edges[z].add(to);edges[to].add(z);}
      }
      if (!comp[p]) {
        const cid = ++nextComp;
        comp[p] = cid;
        let head = 0, tail = 1;
        queue[0] = p;
        while (head < tail) {
          const cur = queue[head++];
          const cx = cur % WIDTH;
          let nb = cur - 1;
          if (cx > 0 && !comp[nb] && S.isWalkable(world.map, nb)) { comp[nb] = cid; queue[tail++] = nb; }
          nb = cur + 1;
          if (cx < WIDTH - 1 && !comp[nb] && S.isWalkable(world.map, nb)) { comp[nb] = cid; queue[tail++] = nb; }
          nb = cur - WIDTH;
          if (nb >= 0 && !comp[nb] && S.isWalkable(world.map, nb)) { comp[nb] = cid; queue[tail++] = nb; }
          nb = cur + WIDTH;
          if (nb < SIZE && !comp[nb] && S.isWalkable(world.map, nb)) { comp[nb] = cid; queue[tail++] = nb; }
        }
      }
    }
    data={ revision:W.traversalRevision(world.map),land,fertile,edges,comp };
    geometry.set(world,data);
    return data;
  }

  // Reuse the territory connectivity map; walkable fords connect shores, open water does not.
  function landConnected(world,a,b) {
    const {comp}=mapGeometry(world);
    return Boolean(comp[a] && comp[a]===comp[b]);
  }

  function neighboringRealms(world,campId) {
    const {edges} = mapGeometry(world), neighbors = new Set();
    for (const [zone,owner] of world.zoneCamps.entries()) if (owner === campId) {
      for (const next of edges[zone]) {
        if (world.zones[next] && world.zoneCamps[next] !== campId) neighbors.add(world.zones[next]);
      }
    }
    return neighbors;
  }

  function realmBorders(world) {
    const borders = new Set(), {edges} = mapGeometry(world);
    for (const [zone,owner] of world.zones.entries()) if (owner) {
      for (const next of edges[zone]) {
        const other = world.zones[next];
        if (other > owner) borders.add(owner + ':' + other);
      }
    }
    return borders;
  }

  function campZoneCap(world,camp) {
    if(!camp?.formed) return 0;
    const pop=S.members(world,camp).length;
    const hallTier=camp.buildings.find(b=>b.type==='hall')?.tier ?? 1;
    return Math.min(28, 5 + (hallTier - 1) * 4 + Math.floor(pop / 3));
  }

  const zoneTally=new WeakMap();
  function campZoneCount(world,campId) {
    let cache=zoneTally.get(world);
    if(!cache || cache.tick!==world.tick || cache.revision!==world.zoneRevision || cache.zones!==world.zoneCamps){
      cache={tick:world.tick,revision:world.zoneRevision,zones:world.zoneCamps,counts:new Map()};
      world.zoneCamps.forEach((id,z)=>{
        if(id && world.zones[z])cache.counts.set(id,(cache.counts.get(id)??0)+1);
      });
      zoneTally.set(world,cache);
    }
    return cache.counts.get(campId)??0;
  }

  function hasCoreBuildingInZone(world,campId,zone) {
    const camp=world.camps.find(item=>item.id===campId);
    if(!camp) return false;
    if(zoneAt(camp.p)===zone) return true;
    return camp.buildings.some(b=>(b.type==='bonfire'||b.type==='hall'||b.type==='watchtower') && zoneAt(b.p)===zone);
  }

  function zoneLandingTile(world,zone,fromP,compId=0) {
    const cx=(zone%COLS)*ZONE, cy=Math.floor(zone/COLS)*ZONE;
    const { comp } = mapGeometry(world);
    let best=-1, bestDist=Infinity;
    for(let dy=0;dy<ZONE;dy++) for(let dx=0;dx<ZONE;dx++) {
      const p=S.index(cx+dx,cy+dy);
      if(!dry(world,p)) continue;
      if(compId && comp[p]!==compId) continue;
      const d=S.distance(fromP,p);
      if(d<bestDist){bestDist=d;best=p;}
    }
    return best;
  }

  function claimCandidate(world,camp) {
    if(!world.laws.expansion || !camp?.formed) return null;
    const {zones,zoneCamps}=world;
    const {land,fertile,edges,comp}=mapGeometry(world);
    const ownComp=comp[camp.p];
    if(!ownComp) return null;
    const owned=[];
    for(let z=0;z<zones.length;z++) if(zones[z]===camp.tribe && zoneCamps[z]===camp.id) owned.push(z);
    if(!owned.length || owned.length>=campZoneCap(world,camp)) return null;
    const builtZones=new Set(camp.buildings.map(b=>zoneAt(b.p)));
    const options=[...new Set(owned.flatMap(z=>[...edges[z]]))].filter(z=>!zones[z] && (builtZones.has(z) ? land[z]>=1 : land[z]>=8));
    if(!options.length) return null;
    options.sort((a,b)=>{
      const ba=builtZones.has(a)?1:0, bb=builtZones.has(b)?1:0;
      if(bb!==ba) return bb-ba;
      const sa=fertile[a]*.18 + land[a]*.14 - S.distance(camp.p,zoneCenter(a))*.32;
      const sb=fertile[b]*.18 + land[b]*.14 - S.distance(camp.p,zoneCenter(b))*.32;
      return sb-sa || a-b;
    });
    for(const z of options) {
      const p=zoneLandingTile(world,z,camp.p,ownComp);
      if(p>=0) return { zone:z, p, built:builtZones.has(z) };
    }
    return null;
  }

  function freeLandZonesAround(world,p) {
    const {zones}=world, {land}=mapGeometry(world);
    const own=zoneAt(p), x=own%COLS, y=Math.floor(own/COLS);
    let count=0;
    for(let oy=-1;oy<=1;oy++) for(let ox=-1;ox<=1;ox++) {
      if(x+ox<0 || x+ox>=COLS || y+oy<0 || y+oy>=ROWS) continue;
      const z=own+oy*COLS+ox;
      if(!zones[z] && land[z]>=8) count++;
    }
    return count;
  }

  function claimZone(world,camp,zone,unit=null) {
    if(!world.laws.expansion || !camp?.formed || !Number.isInteger(zone) || zone<0 || zone>=world.zones.length) return false;
    const {zones,zoneCamps}=world, {land,edges,comp}=mapGeometry(world);
    const hasBuilt=camp.buildings.some(b=>zoneAt(b.p)===zone);
    if(zones[zone] || (!hasBuilt && land[zone]<8) || !land[zone]) return false;
    if(campZoneCount(world,camp.id)>=campZoneCap(world,camp)) return false;
    const ownComp=comp[camp.p];
    if(!ownComp || zoneLandingTile(world,zone,camp.p,ownComp)<0) return false;
    const adjacent=[...edges[zone]].some(n=>zones[n]===camp.tribe && zoneCamps[n]===camp.id);
    if(!adjacent) return false;
    zones[zone]=camp.tribe;zoneCamps[zone]=camp.id;
    camp.lastClaimDay=S.dayOf(world);
    world.zoneRevision=(world.zoneRevision??0)+1;
    world.milestones.claimedZones=(world.milestones.claimedZones??0)+1;
    if(unit) unit.lifeEmote={ kind:'spark', at:world.tick };
    return true;
  }

  function adj4Zones(z) {
    const cx=z%COLS, cy=Math.floor(z/COLS), out=[];
    if(cx>0) out.push(z-1);
    if(cx<COLS-1) out.push(z+1);
    if(cy>0) out.push(z-COLS);
    if(cy<ROWS-1) out.push(z+COLS);
    return out;
  }

  function pruneDisconnectedZones(world) {
    const {zones,zoneCamps}=world;
    const camps=world.camps.filter(camp=>camp.formed && dry(world,camp.p));
    const connected=new Set();
    for(const camp of camps){
      const start=zoneAt(camp.p);
      if(zones[start]!==camp.tribe || zoneCamps[start]!==camp.id) continue;
      const queue=[start];
      connected.add(start);
      for(let i=0;i<queue.length;i++){
        for(const nb of adj4Zones(queue[i])){
          if(!connected.has(nb) && zones[nb]===camp.tribe && zoneCamps[nb]===camp.id){
            connected.add(nb);
            queue.push(nb);
          }
        }
      }
    }
    const detached=[];
    for(let z=0;z<zones.length;z++){
      if(zones[z] && !connected.has(z) && !hasCoreBuildingInZone(world,zoneCamps[z],z)) detached.push(z);
    }
    if(!detached.length) return false;
    let changed=false, merged=true;
    while(merged){
      merged=false;
      for(const z of detached){
        if(connected.has(z)) continue;
        const tribe=zones[z];
        let neighborCamp=0;
        for(const nb of adj4Zones(z)){
          if(connected.has(nb) && zones[nb]===tribe && zoneCamps[nb] && zoneCamps[nb]!==zoneCamps[z]){
            neighborCamp=zoneCamps[nb];
            break;
          }
        }
        if(neighborCamp){
          zoneCamps[z]=neighborCamp;
          connected.add(z);
          merged=true;
          changed=true;
        }
      }
    }
    for(const z of detached){
      if(!connected.has(z)){
        zones[z]=0;
        zoneCamps[z]=0;
        changed=true;
      }
    }
    return changed;
  }

  function updateZones(world,expand=false) {
    const {zones,zoneCamps}=world;
    const camps=world.camps.filter(camp=>camp.formed && dry(world,camp.p));
    const sitesById=new Map(camps.map(camp=>[camp.id,camp]));
    const active=new Set(camps.map(camp=>camp.tribe));
    const { land }=mapGeometry(world);
    let changed=false;
    function owner(z,id,campId=0) {
      if(zones[z]!==id || zoneCamps[z]!==campId){zones[z]=id;zoneCamps[z]=campId;changed=true;}
    }
    for(let z=0;z<zones.length;z++) if(zones[z]){
      if(!land[z] || !active.has(zones[z]))owner(z,0);
      else if(sitesById.get(zoneCamps[z])?.tribe!==zones[z]){
        const [district]=camps.filter(camp=>camp.tribe===zones[z]).sort((a,b)=>S.distance(a.p,zoneCenter(z))-S.distance(b.p,zoneCenter(z)));
        owner(z,zones[z],district.id);
      }
    }
    const day=S.dayOf(world);
    for (const camp of camps) {
      const own=zoneAt(camp.p);
      if(land[own] && (zoneCamps[own]!==camp.id || zones[own]!==camp.tribe) &&
        (!zoneCamps[own] || !hasCoreBuildingInZone(world,zoneCamps[own],own))) {
        owner(own,camp.tribe,camp.id);
      }
      if(camp.zoneFounded!==camp.tribe){
        camp.zoneFounded=camp.tribe;
        camp.zoneDay=day;
      }
    }
    if(expand && world.laws.expansion) {
      for(const camp of camps) {
        if(campZoneCount(world,camp.id)>=campZoneCap(world,camp)) continue;
        const cand=claimCandidate(world,camp);
        if(!cand) continue;
        const people=S.members(world,camp);
        const canOrganic=cand.built || (people.length>=2 && day-(camp.lastClaimDay??camp.zoneDay??0)>=3);
        if(!canOrganic) continue;
        owner(cand.zone,camp.tribe,camp.id);
        camp.lastClaimDay=day;
      }
    }
    if(pruneDisconnectedZones(world)) changed=true;
    if(changed) world.zoneRevision=(world.zoneRevision??0)+1;
    return zones;
  }

  function canStealBorder(world,camp,zone) {
    const enemy=world.zones[zone], enemyCamp=world.zoneCamps[zone], {land,edges,comp}=mapGeometry(world);
    const ownComp=comp[camp?.p ?? -1];
    return Boolean(world.laws.borderStealing && camp?.formed && enemy && land[zone] && ownComp &&
      zoneLandingTile(world,zone,camp.p,ownComp)>=0 &&
      root.ShanheKingdoms.enemies(world,camp.tribe,enemy) &&
      !hasCoreBuildingInZone(world,enemyCamp,zone) &&
      [...edges[zone]].some(neighbor=>world.zoneCamps[neighbor]===camp.id && world.zones[neighbor]===camp.tribe));
  }

  function stealBorderZone(world,camp,zone,unit=null) {
    if(!canStealBorder(world,camp,zone)) return false;
    world.zones[zone]=camp.tribe;
    world.zoneCamps[zone]=camp.id;
    pruneDisconnectedZones(world);
    world.zoneRevision=(world.zoneRevision??0)+1;
    world.milestones.stolenZones=(world.milestones.stolenZones??0)+1;
    if(unit) unit.lifeEmote={ kind:'spark', at:world.tick };
    return true;
  }

  function transferZones(world,camp,former) {
    const own=zoneAt(camp.p);
    for(let z=0;z<world.zones.length;z++)if(world.zoneCamps[z]===camp.id && world.zones[z]===former)world.zones[z]=camp.tribe;
    if(!world.zoneCamps[own] || !hasCoreBuildingInZone(world,world.zoneCamps[own],own)){
      world.zones[own]=camp.tribe;world.zoneCamps[own]=camp.id;
    }
    world.zoneRevision=(world.zoneRevision??0)+1;
    updateZones(world);
  }

  function brush(p,size=1) {
    if(!valid(p))return [];
    const cells=[],r=[1,3,5].includes(size)?(size-1)/2:0, cx=S.xOf(p),cy=S.yOf(p);
    for(let y=Math.max(0,cy-r);y<=Math.min(HEIGHT-1,cy+r);y++) for(let x=Math.max(0,cx-r);x<=Math.min(WIDTH-1,cx+r);x++)cells.push(S.index(x,y));
    return cells;
  }

  function nearestLand(world,p) {
    if(dry(world,p)&&!W.fortificationAt(world.map,p))return p;
    if(!valid(p))return -1;
    const x=S.xOf(p),y=S.yOf(p);
    for(let r=1;r<Math.max(WIDTH,HEIGHT);r++) {
      let best=-1, score=Infinity;
      for(let vy=Math.max(0,y-r);vy<=Math.min(HEIGHT-1,y+r);vy++) for(let vx=Math.max(0,x-r);vx<=Math.min(WIDTH-1,x+r);vx++){
        if(Math.max(Math.abs(vx-x),Math.abs(vy-y))!==r)continue;
        const at=S.index(vx,vy),d=(vx-x)**2+(vy-y)**2;
        if(d<score && dry(world,at)&&!W.fortificationAt(world.map,at)){best=at;score=d;}
      }
      if(best>=0)return best;
    }
    return -1;
  }

  function dirty(world,p) { (world.map.dirty??=new Set()).add(p); }

  function hazardLayers(world) {
    world.map.fire ??= new Uint8Array(SIZE);
    world.map.burnt ??= new Uint8Array(SIZE);
    return world.map;
  }

  function relocate(world,unit,p) {
    if(unit.embarked || !dry(world,p))return false;
    const from=unit.p;
    unit.priorTile=unit.previous=unit.p=p;
    if(from!==p){
      root.ShanheObservation?.invalidateHotspots(world);
      // A creator move detaches only this person's pose from already
      // resolved wildlife events. The original event coordinates and damage
      // remain valid; animal IDs are in a separate namespace.
      for(const event of world.wildlifeEffects??[]){
        if(event.type==='biteHuman'&&event.target===unit.id)event.targetDetached=true;
        if((event.type==='arrow'||event.type==='slash')&&event.source===unit.id)event.sourceDetached=true;
      }
    }
    unit.moveBudget=0;
    unit.moveVia=null;
    unit.insideBuilding=null;
    if(world.warState)delete world.warState.actors[`p:${unit.id}`];
    const task=unit.task;
    if(task && from!==p) {
      if(unit.trip || unit.guard && S.isWater(world.map.tiles[task.target])) {
        unit.trip=null;unit.guard=null;
      }
      if(!unit.trip && !unit.guard) {
        const camp=S.reportCamp(world,unit.camp);
        if(camp?.project?.worker===unit.id)W.releaseBuilder(camp,unit);
        W.setTask(world,unit,null);
      } else W.resumeTaskAfterFight(world,unit,from);
    }
    return true;
  }

  function drop(world,ids,origin,target) {
    if(!valid(target) || !valid(origin)) return { moved:0, redirected:false };
    const landing=nearestLand(world,target);
    if(landing<0)return { moved:0,redirected:false };
    const offsets=ids.map(id=>({ unit:S.personAt(world,id) })).filter(item=>item.unit?.alive);
    for(const { unit } of offsets) {
      const x=Math.max(0,Math.min(WIDTH-1,S.xOf(landing)+S.xOf(unit.p)-S.xOf(origin)));
      const y=Math.max(0,Math.min(HEIGHT-1,S.yOf(landing)+S.yOf(unit.p)-S.yOf(origin)));
      const p=S.index(x,y);
      relocate(world,unit,dry(world,p)?p:landing);
    }
    return { moved:offsets.length,redirected:landing!==target };
  }

  function removeBuilding(world,camp,building) {
    world.map.fieldRevision=(world.map.fieldRevision ?? 0)+1;
    if(camp.project===building){
      const worker=S.personAt(world,building.worker);
      if(worker){W.releaseBuilder(camp,worker);W.setTask(world,worker,null);}
      camp.project=null;
    } else if (camp.buildings.includes(building)) {
      camp.buildings=camp.buildings.filter(item=>item!==building);
      if(W.fortificationType(building.type))W.refreshFortifications(world);
      if (building.p!==camp.p) root.ShanheLiving.trimRoadEnd(world,building.p);
      if (camp.storeAt===building.p) camp.storeAt=null;
      if (camp.project?.p===building.p && camp.project.upgradeFrom) removeBuilding(world,camp,camp.project);
      if (dry(world,building.p)) {
        Object.assign(building,{ruin:true,ruinSince:S.dayOf(world),formerCamp:camp.id,formerTribe:camp.tribe});
        world.ruins.push(building);
        world.milestones.ruinsCreated=(world.milestones.ruinsCreated ?? 0)+1;
        W.log(world,'废墟',camp.name+'的'+S.structures[building.type].name+'成为废墟。',building.p);
      }
    }
    for(const unit of S.members(world,camp)) {
      if(unit.insideBuilding===building.p){W.exitBuilding(world,unit);W.interrupt(world,unit);}
      if(unit.home===building.p)unit.home=null;
    }
  }

  function fixGround(world,cells) {
    world.ruins=world.ruins.filter(ruin=>!cells.has(ruin.p) || dry(world,ruin.p));
    for(const camp of world.camps){
      if(cells.has(camp.p) && !dry(world,camp.p)){
        W.cancelFortificationPlan(world,camp);
        const p=nearestLand(world,camp.p);
        if(p>=0){camp.p=p;camp.zoneFounded=null;}else camp.formed=false;
      }
      for(const building of [...camp.buildings,camp.project].filter(Boolean)) if(cells.has(building.p) && !dry(world,building.p)) removeBuilding(world,camp,building);
      if(camp.fortification&&[...cells].some(p=>W.reservedWall(camp,p)))W.validateFortificationPlan(world,camp);
    }
    for(const unit of world.units) if(unit.alive && !unit.embarked){
      if(cells.has(unit.p) && !W.residentTerrain(world.map,unit.p)){
        const p=nearestLand(world,unit.p);
        if(p>=0)relocate(world,unit,p);
        continue;
      }
      if(unit.trip || !unit.task?.path.slice(unit.task.cursor).some(p=>cells.has(p) && !W.residentTerrain(world.map,p)))continue;
      const camp=S.reportCamp(world,unit.camp),task=unit.task;
      if(unit.guard){W.returnGuard(world,unit);continue;}
      const replanned=W.order(world,unit,task.type,task.target);
      if(replanned)W.setTask(world,unit,{ ...task,path:unit.task.path,cursor:0 });
      else {
        if(camp?.project?.worker===unit.id)W.releaseBuilder(camp,unit);
        W.setTask(world,unit,null);
      }
    }
  }

  const rise={ [T.sea]:T.shallow,[T.shallow]:T.ford,[T.ford]:T.sand,[T.sand]:T.grass,[T.grass]:T.hill,
    [T.hill]:T.rock,[T.meadow]:T.grass,[T.forest]:T.grass };
  function terrain(world,tool,cells) {
    const map=hazardLayers(world);
    const changes=new Set(), deposits=new Set(map.deposits);
    const forestFootprints=tool==='forest'?new Set([
      ...world.ruins.map(item=>item.p),world.tree?.p,
      ...world.camps.flatMap(camp=>[camp.p,camp.project?.p,...camp.buildings.map(item=>item.p)]),
      ...(world.ford?S.fordLandings:[])
    ]):null;
    for(const p of cells) if(valid(p)){
      const before=map.tiles[p];
      let target=before, kind=0, capacity=0;
      if(tool==='raise')target=rise[before]??before;
      else if(tool==='dredge')target=before===T.sea || before===T.shallow ? T.sea:T.shallow;
      else if(tool==='forest' && dry(world,p)){
        if(map.road[p] || map.fire[p] || map.burnt[p] || forestFootprints.has(p) || S.treeAltarContains(world,p) || W.inCampClearing(world,p))continue;
        // The brush lays forest ground, not a tree on every tile. Existing resources
        // and the stump-to-sapling countdown are never overwritten.
        if(before!==T.forest && changeTile(world,p,T.forest))changes.add(p);
        if(W.plantForestWood(map,p,4+Math.floor(S.hash(world.seed+p*491)*2)))dirty(world,p);
        continue;
      }
      else if((tool==='ore' || tool==='iron') && dry(world,p)){kind=tool==='iron'?R.iron:R.stone;capacity=kind===R.iron?24:32;if(kind===R.iron)world.ironRevealed=true;}
      else continue;
      if(before===target && !kind)continue;
      map.tiles[p]=target;map.resource[p]=kind;map.capacity[p]=capacity;map.stock[p]=capacity;
      W.clearTreeStage?.(world,p);
      if(kind>=R.stone)deposits.add(p);else deposits.delete(p);
      if(S.isWater(target) || target===T.rock){map.fire[p]=0;map.burnt[p]=0;}
      if(before!==target)changes.add(p);
      dirty(world,p);
      for(const q of W.neighbors(p))if(valid(q))dirty(world,q);
    }
    map.deposits=[...deposits];
    if(changes.size){
      map.revision=(map.revision??0)+1;
      for(const pair of Object.values(world.relations))if(pair.unreachable)delete pair.unreachable;
      fixGround(world,changes);
      root.ShanheLiving.repairRoads(world,changes);
      updateZones(world);
    }
    return cells.length;
  }

  const canBurn=(map,p)=>valid(p) && !map.burnt[p] && [T.grass,T.forest,T.meadow].includes(map.tiles[p]);
  function ignite(world,p,wood=false) {
    const map=hazardLayers(world);
    if(!canBurn(map,p) && !(wood && dry(world,p) && !map.burnt[p]))return false;
    if (!map.fire[p]) map.fireRevision=(map.fireRevision ?? 0)+1;
    map.fire[p]=map.tiles[p]===T.forest || wood ? 26 : 18;
    for(const unit of world.units)if(unit.alive && unit.insideBuilding===p)W.escapeFire(world,unit);
    dirty(world,p);
    return true;
  }

  function changeTile(world,p,type) {
    const {tiles}=world.map;
    if(tiles[p]===type)return false;
    tiles[p]=type;
    dirty(world,p);
    for(const neighbor of W.neighbors(p))if(valid(neighbor))dirty(world,neighbor);
    return true;
  }

  function natureDay(world) {
    const {map,laws}=world, day=S.dayOf(world);
    W.renewStocks(world);
    const vegetation=laws.vegetationGrowth, minerals=laws.mineralRegen && day%4===0;
    const erosion=laws.erosion && day%5===0, storm=laws.disasters && day%36===0;
    if(!vegetation && !minerals && !erosion && !storm)return;
    const occupied=new Set(world.ruins.map(ruin=>ruin.p));
    for (const camp of world.camps) {
      occupied.add(camp.p);
      occupied.add(camp.project?.p);
      for (const building of camp.buildings) occupied.add(building.p);
    }
    const unavailable=new Set([...occupied,...world.units.filter(unit=>unit.alive).map(unit=>unit.p),
      ...world.animals.filter(animal=>animal.hp>0).map(animal=>animal.p),world.tree?.p]);
    if(world.ford)for(const p of S.fordLandings)unavailable.add(p);
    const vacant=p=>!unavailable.has(p) && !S.treeAltarContains(world,p) && !map.road[p] && !map.fire?.[p] && !map.burnt?.[p];
    const choose=(salt,p=0)=>S.hash(world.seed+day*9781+salt*17881+p*31337);
    const openGround=type=>type===T.grass || type===T.meadow;
    const near=(p,check)=>W.neighbors(p).some(q=>valid(q) && check(map.tiles[q]));
    let revised=false, land=0, forests=0, beaches=0, berries=0, stone=0, iron=0,gold=0;
    for(let p=0;p<SIZE;p++){
      if(vegetation && map.burnt?.[p]===1 && !map.fire?.[p] && choose(21,p)<.34){
        map.burnt[p]=0;
        if(dry(world,p) && map.tiles[p]!==T.hill)revised=changeTile(world,p,T.grass) || revised;
        dirty(world,p);
      }
      if(!dry(world,p))continue;
      land++;
      if(map.tiles[p]===T.forest)forests++;
      if(map.tiles[p]===T.sand)beaches++;
      if(map.resource[p]===R.food && !map.burnt?.[p])berries++;
      if(minerals && !map.fire?.[p]){
        if(map.resource[p]===R.stone)stone+=map.stock[p];
        if(map.resource[p]===R.iron)iron+=map.stock[p];
        if(map.resource[p]===R.gold)gold+=map.stock[p];
      }
    }
    if(vegetation && land){
      let newTrees=0, forestSpread=0, newBerries=0;
      const start=Math.floor(choose(22)*SIZE);
      for(let i=0;i<Math.min(SIZE,480);i++){
        const p=(start+i*137)%SIZE, type=map.tiles[p];
        if((!openGround(type) && type!==T.forest) || map.resource[p] || !vacant(p))continue;
        const spread=type===T.grass && forestSpread<8 && forests<Math.floor(land*.38) && near(p,tile=>tile===T.forest);
        if((type===T.forest || spread) && !map.treeStage?.[p] &&
            !W.inCampClearing(world,p) && choose(23,p)<.14){
          // The forest floor can spread beneath a canopy that already occupies the adjacent tiles.
          if(spread && changeTile(world,p,T.forest)){revised=true;forests++;forestSpread++;}
          if(newTrees<8 && W.plantForestWood(map,p,4+Math.floor(S.hash(world.seed+p*491)*2))){
            dirty(world,p);
            newTrees++;
          }
        }else if(openGround(type) && berries<Math.ceil(land*.065) && newBerries<5 && choose(24,p)<.038 &&
            !world.camps.some(camp=>S.distance(camp.p,p)<6 || camp.buildings.some(building=>S.distance(building.p,p)<3))){
          map.resource[p]=R.food;map.capacity[p]=7;map.stock[p]=3;
          dirty(world,p);berries++;newBerries++;
        }
      }
    }
    if(minerals && land){
      const missingStone=stone<Math.max(56,land*.09), missingIron=iron<Math.max(38,land*.045);
      const missingGold=gold<Math.max(12,land*.012);
      if(missingStone || missingIron || missingGold){
        const plots=[];
        const start=Math.floor(choose(25)*SIZE);
        for(let i=0;i<SIZE;i++){
          const p=(start+i*137)%SIZE, type=map.tiles[p];
          if(!(type===T.hill || openGround(type) && near(p,tile=>tile===T.rock)) ||
            !vacant(p) || map.resource[p] && map.resource[p]<R.stone || map.stock[p]>=.65)continue;
          plots.push(p);
          if(plots.length>=12)break;
        }
        const kinds=[...(missingStone?[R.stone]:[]),...(missingIron?[R.iron]:[]),...(missingGold?[R.gold]:[])];
        for(const kind of kinds){
          const empty=plots.findIndex(p=>!map.resource[p]);
          const i=empty>=0?empty:plots.findIndex(p=>map.resource[p]===kind);
          if(i<0)continue;
          const [p]=plots.splice(i,1), amount=kind===R.stone?26:kind===R.iron?18:12;
          if(!map.resource[p])map.deposits.push(p);
          map.resource[p]=kind;
          map.stock[p]=map.capacity[p]=amount;
          dirty(world,p);
        }
      }
    }
    if(erosion && beaches<Math.floor(land*.18) && choose(26)<.42){
      const start=Math.floor(choose(27)*SIZE);
      for(let i=0;i<600;i++){
        const p=(start+i*137)%SIZE;
        if(map.tiles[p]!==T.grass || map.resource[p] || !vacant(p) ||
          near(p,tile=>tile===T.ford) || !near(p,tile=>tile===T.shallow || tile===T.sea))continue;
        revised=changeTile(world,p,T.sand) || revised;
        break;
      }
    }
    if(revised){
      map.revision=(map.revision??0)+1;
      map.dryRevision=(map.dryRevision??0)+1;
    }
    if(storm && choose(28)<.45){
      const start=Math.floor(choose(29)*SIZE);
      for(let i=0;i<300;i++){
        const p=(start+i*137)%SIZE;
        if(map.tiles[p]===T.forest && vacant(p) && world.camps.every(camp=>S.distance(camp.p,p)>15)){
          thunder(world,p,[p]);
          break;
        }
      }
    }
  }

  const fireWords = new WeakMap();
  function bytesAsWords(bytes) {
    let words=fireWords.get(bytes);
    if (!words) {
      words=new Uint32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4);
      fireWords.set(bytes,words);
    }
    return words;
  }

  const fireTiles=new WeakMap();
  function activeFires(map) {
    const fire=map.fire, cached=fireTiles.get(map);
    if (cached && cached.fire===fire && cached.revision===map.fireRevision && cached.terrain===map.revision) return cached.tiles;
    const words=bytesAsWords(fire), tiles=[];
    for(let i=0;i<words.length;i++)if(words[i]){
      const end=(i+1)*4;
      for(let p=i*4;p<end;p++)if(fire[p])tiles.push(p);
    }
    if (map.fireRevision!=null) fireTiles.set(map,{fire,revision:map.fireRevision,terrain:map.revision,tiles});
    return tiles;
  }

  function tickFire(world) {
    const { map }=world;
    if(!map.fire)return;
    const burning=activeFires(map).filter(p=>{
      if(!S.isWater(map.tiles[p]))return true;
      map.fire[p]=0;
      map.fireRevision=(map.fireRevision ?? 0)+1;
      return false;
    });
    const burnt=map.burnt, words=bytesAsWords(burnt);
    for(let i=0;i<words.length;i++)if(words[i]&0xfefefefe){
      const end=(i+1)*4;
      for(let p=i*4;p<end;p++)if(burnt[p]>1)burnt[p]--;
    }
    if(!burning.length)return;
    if (world.boats.length) {
      const flames=new Set(burning);
      for (const boat of world.boats.slice()) if (W.neighbors(boat.p).some(p=>flames.has(p)))
        S.damageBoat(world,boat,4,'岸火');
    }
    const wooden=new Map();
    for(const camp of world.camps)for(const building of camp.buildings)if(woodStructure(building))wooden.set(building.p,{ camp,building });
    for(const unit of world.units)if(unit.alive && map.fire[unit.p]){
      if(unit.insideBuilding!=null && W.escapeFire(world,unit))continue;
      unit.hp=Math.max(0,unit.hp-3);
      if(!unit.hp)W.killUnit(world,unit,'阵亡','葬身于火灾。');
    }
    const newFires=new Set(), spread=world.laws.fireSpread;
    let revised=false;
    for(const p of burning){
      if(spread && world.tick%4===0)for(const q of W.neighbors(p)){
        if(!valid(q) || map.fire[q] || map.burnt[q] || S.isWater(map.tiles[q]))continue;
        const timber=wooden.has(q), chance=map.tiles[q]===T.forest || timber ? .32:.14;
        if((canBurn(map,q) || timber) && S.hash(world.seed+p*701+q*341+world.tick*1303)<chance)newFires.add(q);
      }
      if(--map.fire[p]>0)continue;
      map.fireRevision=(map.fireRevision ?? 0)+1;
      if(!spread){dirty(world,p);continue;}
      map.burnt[p]=115;
      if(map.tiles[p]===T.forest)revised=changeTile(world,p,T.grass) || revised;
      if(map.resource[p]<R.stone){map.resource[p]=0;map.capacity[p]=0;map.stock[p]=0;}
      W.clearTreeStage?.(world,p);
      const item=wooden.get(p);
      if(item){
        removeBuilding(world,item.camp,item.building);
        if(['hall','capital'].includes(item.building.type))root.ShanheKingdoms.evacuate(world,item.camp);
        W.log(world,'天命',item.camp.name+'的'+S.structures[item.building.type].name+'在火中烧毁。',p);}
      dirty(world,p);
    }
    for(const p of newFires)ignite(world,p,wooden.has(p));
    if(revised){
      map.revision=(map.revision??0)+1;
      map.dryRevision=(map.dryRevision??0)+1;
    }
  }

  function bless(world,cells) {
    const area=new Set(cells);
    let count=0;
    for(const unit of world.units)if(unit.alive && area.has(unit.p)){
      unit.hp=unit.maxHp;unit.blessedUntil=world.tick+40;count++;
    }
    return count;
  }

  function rain(world,cells) {
    const map=hazardLayers(world),area=new Set(cells.filter(valid));
    let revised=false;
    for(const p of area){
      if(map.fire[p]){map.fire[p]=0;map.fireRevision=(map.fireRevision ?? 0)+1;dirty(world,p);}
      if(map.burnt[p] && dry(world,p)){
        map.burnt[p]=0;
        if (map.tiles[p]!==T.hill) revised=changeTile(world,p,T.meadow) || revised;
        dirty(world,p);
      }
    }
    if(revised){
      map.revision=(map.revision??0)+1;
      map.dryRevision=(map.dryRevision??0)+1;
    }
    for(const camp of world.camps)for(const building of camp.buildings)
      if(building.type==='field' && !building.fallowDays && area.has(building.p))building.crop=Math.min(13,(building.crop??0)+3.6);
    return area.size;
  }

  function thunder(world,p,cells) {
    const area=new Set(cells);
    const wooden=new Set(world.camps.flatMap(camp=>camp.buildings.filter(woodStructure).map(item=>item.p)));
    for(const at of area)ignite(world,at,wooden.has(at));
    for (const boat of world.boats.slice()) if (area.has(boat.p)) S.damageBoat(world,boat,65,'天雷');
    const actors=[...world.units.filter(unit=>unit.alive),...world.recruits,...world.raids.flatMap(raid=>raid.people)];
    for(const unit of actors)if(unit.hp && area.has(unit.p)){
      unit.hp=Math.max(0,unit.hp-65);
      if(!unit.hp){if(unit.id)W.killUnit(world,unit,'阵亡','被天雷击中而亡。');continue;}
      const dx=Math.sign(S.xOf(unit.p)-S.xOf(p)) || (unit.id%2===0?1:-1),dy=Math.sign(S.yOf(unit.p)-S.yOf(p));
      let x=S.xOf(unit.p),y=S.yOf(unit.p);
      for(let i=0;i<2;i++){
        if(x+dx<0 || x+dx>=WIDTH || y+dy<0 || y+dy>=HEIGHT || !dry(world,S.index(x+dx,y+dy)))break;
        x+=dx;y+=dy;
      }
      const from=unit.p,to=S.index(x,y);
      if(unit.id){relocate(world,unit,to);unit.previous=from;}
      else if(dry(world,to)){unit.p=to;if(world.warState)delete world.warState.actors[unit.key];}
    }
    W.log(world,'天命','天雷击中山河。',p);
  }

  function forceWar(world,firstId,secondId) {
    const a=S.reportCamp(world,firstId),b=S.reportCamp(world,secondId);
    if(!a?.formed || !b?.formed || a.tribe===b.tribe)return '请选择两个不同的王国。';
    if(!root.ShanheKingdoms.startWar(world,a.tribe,b.tribe,b.p,true))return '双方已在交战。';
    return null;
  }

  function forcePeace(world,id) {
    const camp=S.reportCamp(world,id);
    if(!camp)return 0;
    const K=root.ShanheKingdoms;
    let count=0;
    for(const [key,pair] of Object.entries(world.relations))if(pair.tribes.includes(camp.tribe) && (K.war(pair) || world.plots[key] || pair.tension)){
      count++;
      K.peace(world,pair,true);
      for(const unit of world.units)if(unit.alive && unit.guard?.conflict===key && !unit.guard.returning){
        W.returnGuard(world,unit);
        if(!unit.guard.returning){unit.guard=null;W.setTask(world,unit,null);}
      }
    }
    return count;
  }

  function setLaw(world,key,value) {
    if(!Object.hasOwn(S.DEFAULT_LAWS,key) || typeof value!=='boolean')return false;
    world.laws[key]=value;
    if(!value && key==='expansion'){
      W.cancelExpansion(world);
      root.ShanheKingdoms.cancelColonization(world);
    }
    if(!value && key==='armies')for(const camp of world.camps)root.ShanheKingdoms.demobilize(world,camp);
    if(!value && key==='borderStealing')world.borderSteal=null;
    if(!value && key==='hunger')for(const unit of world.units)unit.hungry=0;
    if(!value && (key==='diplomacy'||key==='rebellion'))for(const [id,plot] of Object.entries(world.plots))
      if((key==='rebellion')===(plot.type==='rebellion') && (!plot.forced || plot.opening))delete world.plots[id];
    return true;
  }

  function favorite(world,id) {
    const unit=S.personAt(world,id);
    if(!unit)return false;
    unit.favorite=!unit.favorite;
    if(unit.favorite)W.log(world,'星标',unit.card.name+'成为星标人物。',unit.p,unit.id);
    return unit.favorite;
  }

  root.ShanheSandbox={ ZONE,COLS,ROWS,realmBorders,neighboringRealms,landConnected,zoneLand:(world,p)=>mapGeometry(world).land[zoneAt(p)],zoneAt,zoneCenter,campZoneCap,campZoneCount,freeLandZonesAround,claimCandidate,claimZone,updateZones,canStealBorder,stealBorderZone,transferZones,dirty,natureDay,brush,nearestLand,terrain,drop,removeBuilding,ignite,tickFire,activeFires,bless,rain,thunder,forceWar,forcePeace,setLaw,favorite };
})(globalThis);
