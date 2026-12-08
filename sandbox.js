(function (root) {
  'use strict';

  const S = root.Shanhe, W = S.settlementSim, { WIDTH,HEIGHT,T,RESOURCE:R } = S;
  const ZONE = 8, COLS = WIDTH / ZONE, ROWS = HEIGHT / ZONE, SIZE = WIDTH * HEIGHT;
  const valid = p => Number.isInteger(p) && p >= 0 && p < SIZE;
  const dry = (world,p) => valid(p) && S.isWalkable(world.map,p) && !S.isWater(world.map.tiles[p]);
  const zoneAt = p => Math.floor(S.yOf(p)/ZONE)*COLS + Math.floor(S.xOf(p)/ZONE);
  const zoneCenter = z => S.index((z%COLS)*ZONE+4,Math.floor(z/COLS)*ZONE+4);
  const geometry = new WeakMap();
  const woodBuildings = new Set(['tent','house','barracks','granary','workshop','palisade','dock']);

  function mapGeometry(world) {
    let data = geometry.get(world);
    if (data && data.revision === world.map.revision) return data;
    const land = new Uint8Array(COLS*ROWS), edges = Array.from(land,()=>new Set());
    for (let p=0;p<SIZE;p++) if (S.isWalkable(world.map,p)) {
      const z = zoneAt(p);
      if (dry(world,p)) land[z]++;
      for (const q of [S.xOf(p)<WIDTH-1?p+1:-1,p+WIDTH]) if (S.isWalkable(world.map,q)) {
        const to=zoneAt(q);
        if(z!==to) {edges[z].add(to);edges[to].add(z);}
      }
    }
    data={ revision:world.map.revision,land,edges };
    geometry.set(world,data);
    return data;
  }

  function updateZones(world,expand=false) {
    const {zones,zoneCamps}=world;
    const camps=world.camps.filter(camp=>camp.formed && dry(world,camp.p));
    const sitesById=new Map(camps.map(camp=>[camp.id,camp]));
    const active=new Set(camps.map(camp=>camp.tribe));
    const { land,edges }=mapGeometry(world);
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
    for (const camp of camps) {
      if(camp.zoneFounded===camp.tribe) continue;
      camp.zoneFounded=camp.tribe;camp.zoneDay=S.dayOf(world);
      const own=zoneAt(camp.p), x=own%COLS,y=Math.floor(own/COLS);
      const range=W.routes(world.map,camp.p,28);
      const reachable=new Set();
      for(let i=0;i<range.size;i++) if(dry(world,range.queue[i])) reachable.add(zoneAt(range.queue[i]));
      for(let oy=-1;oy<=1;oy++) for(let ox=-1;ox<=1;ox++) {
        if(x+ox<0 || x+ox>=COLS || y+oy<0 || y+oy>=ROWS) continue;
        const z=own+oy*COLS+ox;
        if(land[z] && reachable.has(z) && (!zones[z] || zones[z]===camp.tribe &&
          (z===own || S.distance(camp.p,zoneCenter(z))<S.distance(sitesById.get(zoneCamps[z])?.p??camp.p,zoneCenter(z)))))
          owner(z,camp.tribe,camp.id);
      }
    }
    const day=S.dayOf(world);
    if(expand && day%3===0) for(const id of active) {
      const sites=camps.filter(camp=>camp.tribe===id);
      const pop=sites.reduce((sum,camp)=>sum+S.members(world,camp).length,0);
      if(pop<4) continue;
      const owned=zones.flatMap((value,z)=>value===id?[z]:[]);
      const budget=sites.length*9+Math.floor(pop/4)+Math.floor((day-Math.min(...sites.map(camp=>camp.zoneDay)))/12);
      if(owned.length>=budget) continue;
      const options=[...new Set(owned.flatMap(z=>[...edges[z]]))].filter(z=>!zones[z] && land[z]>=6);
      options.sort((a,b)=>score(b)-score(a) || a-b);
      if(options.length){
        const z=options[0];
        const [district]=sites.slice().sort((a,b)=>S.distance(a.p,zoneCenter(z))-S.distance(b.p,zoneCenter(z)));
        owner(z,id,district.id);
      }
      function score(z) { return land[z]*.14 - Math.min(...sites.map(camp=>S.distance(camp.p,zoneCenter(z))))*.25; }
    }
    if(changed) world.zoneRevision=(world.zoneRevision??0)+1;
    return zones;
  }

  function transferZones(world,camp,former) {
    for(let z=0;z<world.zones.length;z++)if(world.zoneCamps[z]===camp.id && world.zones[z]===former)world.zones[z]=camp.tribe;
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
    if(dry(world,p))return p;
    if(!valid(p))return -1;
    const x=S.xOf(p),y=S.yOf(p);
    for(let r=1;r<Math.max(WIDTH,HEIGHT);r++) {
      let best=-1, score=Infinity;
      for(let vy=Math.max(0,y-r);vy<=Math.min(HEIGHT-1,y+r);vy++) for(let vx=Math.max(0,x-r);vx<=Math.min(WIDTH-1,x+r);vx++){
        if(Math.max(Math.abs(vx-x),Math.abs(vy-y))!==r)continue;
        const at=S.index(vx,vy),d=(vx-x)**2+(vy-y)**2;
        if(d<score && dry(world,at)){best=at;score=d;}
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
    unit.previous=unit.p=p;
    if(world.warState)delete world.warState.actors[`p:${unit.id}`];
    const task=unit.task;
    if(task && from!==p) {
      if(unit.trip || unit.guard && S.isWater(world.map.tiles[task.target])) {
        unit.trip=null;unit.guard=null;
      }
      if(!unit.trip && !unit.guard) {
        const camp=S.reportCamp(world,unit.camp);
        if(camp?.project?.worker===unit.id)W.releaseBuilder(camp,unit);
        unit.task=null;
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
    if(camp.project===building){
      const worker=S.personAt(world,building.worker);
      if(worker){W.releaseBuilder(camp,worker);worker.task=null;}
      camp.project=null;
    } else camp.buildings=camp.buildings.filter(item=>item!==building);
    for(const unit of S.members(world,camp)) if(unit.home===building.p)unit.home=null;
  }

  function fixGround(world,cells) {
    for(const camp of world.camps){
      if(cells.has(camp.p) && !dry(world,camp.p)){
        const p=nearestLand(world,camp.p);
        if(p>=0){camp.p=p;camp.zoneFounded=null;}else camp.formed=false;
      }
      for(const building of [...camp.buildings,camp.project].filter(Boolean)) if(cells.has(building.p) && !dry(world,building.p)) removeBuilding(world,camp,building);
    }
    for(const unit of world.units) if(unit.alive && !unit.embarked){
      if(cells.has(unit.p) && !S.isWalkable(world.map,unit.p)){
        const p=nearestLand(world,unit.p);
        if(p>=0)relocate(world,unit,p);
        continue;
      }
      if(unit.trip || !unit.task?.path.slice(unit.task.cursor).some(p=>cells.has(p) && !S.isWalkable(world.map,p)))continue;
      const camp=S.reportCamp(world,unit.camp),task=unit.task;
      if(unit.guard){W.returnGuard(world,unit);continue;}
      const replanned=W.order(world,unit,task.type,task.target);
      if(replanned)unit.task={ ...task,path:unit.task.path,cursor:0 };
      else {
        if(camp?.project?.worker===unit.id)W.releaseBuilder(camp,unit);
        unit.task=null;
      }
    }
  }

  const rise={ [T.sea]:T.shallow,[T.shallow]:T.ford,[T.ford]:T.sand,[T.sand]:T.grass,[T.grass]:T.rock,[T.meadow]:T.grass,[T.forest]:T.grass };
  function terrain(world,tool,cells) {
    const map=hazardLayers(world);
    const changes=new Set(), deposits=new Set(map.deposits);
    for(const p of cells) if(valid(p)){
      const before=map.tiles[p];
      let target=before, kind=0, capacity=0;
      if(tool==='raise')target=rise[before]??before;
      else if(tool==='dredge')target=before===T.sea || before===T.shallow ? T.sea:T.shallow;
      else if(tool==='forest' && dry(world,p)){target=T.forest;kind=R.wood;capacity=25;}
      else if((tool==='ore' || tool==='iron') && dry(world,p)){kind=tool==='iron'?R.iron:R.stone;capacity=kind===R.iron?24:32;if(kind===R.iron)world.ironRevealed=true;}
      else continue;
      if(before===target && !kind)continue;
      map.tiles[p]=target;map.resource[p]=kind;map.capacity[p]=capacity;map.stock[p]=capacity;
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
    map.fire[p]=map.tiles[p]===T.forest || wood ? 26 : 18;
    return true;
  }

  function tickFire(world) {
    const { map }=world;
    if(!map.fire)return;
    const burning=[];
    const wooden=new Map();
    for(const camp of world.camps)for(const building of camp.buildings)if(woodBuildings.has(building.type))wooden.set(building.p,{ camp,building });
    for(let p=0;p<SIZE;p++){
      if(map.burnt[p] && --map.burnt[p]===0){if(!S.isWater(map.tiles[p]) && map.tiles[p]!==T.rock)map.tiles[p]=T.grass;dirty(world,p);}
      if(map.fire[p]){
        if(S.isWater(map.tiles[p]))map.fire[p]=0;
        else burning.push(p);
      }
    }
    if(!burning.length)return;
    for(const unit of world.units)if(unit.alive && map.fire[unit.p]){
      unit.hp=Math.max(0,unit.hp-3);
      if(!unit.hp)W.killUnit(world,unit,'阵亡','葬身于火灾。');
    }
    const newFires=new Set();
    for(const p of burning){
      if(world.tick%4===0)for(const q of W.neighbors(p)){
        if(!valid(q) || map.fire[q] || map.burnt[q] || S.isWater(map.tiles[q]))continue;
        const timber=wooden.has(q), chance=map.tiles[q]===T.forest || timber ? .32:.14;
        if((canBurn(map,q) || timber) && S.hash(world.seed+p*701+q*341+world.tick*1303)<chance)newFires.add(q);
      }
      if(--map.fire[p]>0)continue;
      map.burnt[p]=115;
      if(map.resource[p]<R.stone){map.resource[p]=0;map.capacity[p]=0;map.stock[p]=0;}
      const item=wooden.get(p);
      if(item){removeBuilding(world,item.camp,item.building);W.log(world,'天命',item.camp.name+'的'+S.structures[item.building.type].name+'在火中烧毁。',p);}
      dirty(world,p);
    }
    for(const p of newFires)ignite(world,p,wooden.has(p));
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
    for(const p of area){
      map.fire[p]=0;
      if(map.burnt[p] && dry(world,p)){
        map.burnt[p]=0;map.tiles[p]=T.meadow;dirty(world,p);
      }
      if(map.tiles[p]===T.forest && map.resource[p]===R.wood)map.stock[p]=Math.min(map.capacity[p],map.stock[p]+2.4);
    }
    for(const camp of world.camps)for(const building of camp.buildings)
      if(building.type==='field' && area.has(building.p))building.crop=Math.min(13,(building.crop??0)+3.6);
    return area.size;
  }

  function thunder(world,p,cells) {
    const area=new Set(cells);
    const wooden=new Set(world.camps.flatMap(camp=>camp.buildings.filter(item=>woodBuildings.has(item.type)).map(item=>item.p)));
    for(const at of area)ignite(world,at,wooden.has(at));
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
        if(!unit.guard.returning){unit.guard=null;unit.task=null;}
      }
    }
    return count;
  }

  function setLaw(world,key,value) {
    if(!Object.hasOwn(S.DEFAULT_LAWS,key) || typeof value!=='boolean')return false;
    world.laws[key]=value;
    if(!value && key==='hunger')for(const unit of world.units)unit.hungry=0;
    if(!value && (key==='diplomacy'||key==='rebellion'))for(const [id,plot] of Object.entries(world.plots))
      if((key==='rebellion')===(plot.type==='rebellion') && !plot.forced)delete world.plots[id];
    return true;
  }

  function favorite(world,id) {
    const unit=S.personAt(world,id);
    if(!unit)return false;
    unit.favorite=!unit.favorite;
    if(unit.favorite)W.log(world,'星标',unit.card.name+'成为星标人物。',unit.p,unit.id);
    return unit.favorite;
  }

  root.ShanheSandbox={ ZONE,COLS,ROWS,zoneAt,zoneCenter,updateZones,transferZones,brush,nearestLand,terrain,drop,ignite,tickFire,bless,rain,thunder,forceWar,forcePeace,setLaw,favorite };
})(globalThis);
