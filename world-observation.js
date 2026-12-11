(function(root){
  'use strict';
  const S=root.Shanhe;
  const validTile=p=>Number.isInteger(p) && p>=0 && p<S.WIDTH*S.HEIGHT;
  const relicEvent=event=>['名器','氏族','继位','易姓'].includes(event.type);
  const milestones=new Set(['出生','投放','定居','建国','任职','领袖','登基','继位','易姓','氏族','接旗','独立','占领',
    '灭国','战绩','战功','弑君','名器','突围','逝世','阵亡']);
  const clashCache=new WeakMap();
  const byPosition=(a,b)=>a.p-b.p;

  function hotspots(world){
    const cached=clashCache.get(world);
    if(cached?.tick===world.tick && cached.zones===world.zoneRevision && cached.events===world.eventSequence)return cached.points;
    const conflict=root.ShanheWorldConflict;
    const pending=new Map();
    const add=(p,kind)=>{
      if(validTile(p))pending.set(p,Math.max(kind,pending.get(p) ?? 0));
    };
    for(const camp of world.camps)if(camp.capture>0 || conflict.underSiege(world,camp.id))add(camp.p,3);
    for(const raid of world.raids)for(const person of raid.people)if(person.hp>0)add(person.p,2);
    for(const unit of world.units)if(unit.alive && (unit.inCombat || unit.fightSwing?.tick===world.tick ||
      unit.fightAction?.strikeAt>=world.tick))add(unit.p,1);
    for(const fight of world.quarrels){
      for(const id of fight.people){
        const unit=S.personAt(world,id);
        if(unit?.alive)add(unit.p,1);
      }
    }

    const points=[];
    const radius=6;
    for(const [p,kind] of pending){
      pending.delete(p);
      const cluster=[{p,kind}];
      let sx=0,sy=0;
      for(let i=0;i<cluster.length;i++){
        const cx=S.xOf(cluster[i].p),cy=S.yOf(cluster[i].p);
        sx+=cx;sy+=cy;
        for(let y=Math.max(0,cy-radius);y<=Math.min(S.HEIGHT-1,cy+radius);y++){
          for(let x=Math.max(0,cx-radius);x<=Math.min(S.WIDTH-1,cx+radius);x++){
            if((x-cx)**2+(y-cy)**2>radius**2)continue;
            const neighbor=S.index(x,y), priority=pending.get(neighbor);
            if(!priority)continue;
            pending.delete(neighbor);
            cluster.push({p:neighbor,kind:priority});
          }
        }
      }
      const mx=sx/cluster.length,my=sy/cluster.length;
      const distance=tile=>(S.xOf(tile)-mx)**2+(S.yOf(tile)-my)**2;
      cluster.sort((a,b)=>b.kind-a.kind || distance(a.p)-distance(b.p) || byPosition(a,b));
      points.push(cluster[0]);
    }
    points.sort(byPosition);
    clashCache.set(world,{tick:world.tick,zones:world.zoneRevision,events:world.eventSequence,points});
    return points;
  }

  function mapMarkers(world){
    const towns=world.camps.filter(camp=>camp.formed && validTile(camp.p)).map(camp=>({
      p:camp.p,tribe:camp.tribe,capital:world.tribes[camp.tribe]?.seat===camp.id
    }));
    const favorites=world.units.filter(unit=>unit.alive && unit.favorite && validTile(unit.p));
    return {towns,favorites,hotspots:hotspots(world)};
  }

  function personChronicle(world,unit){
    const events=new Map();
    for(const list of [world.history,world.events]){
      for(const event of list){
        if(event.unit!==unit.id || !milestones.has(event.type))continue;
        events.set(event.sequence ?? [event.tick,event.type,event.message].join('|'),event);
      }
    }
    const entries=[...events.values()];
    if(!entries.some(event=>event.type==='出生' || event.type==='投放') && Number.isFinite(unit.joinDay)){
      const born=Boolean(unit.parents?.length);
      entries.push({tick:unit.joinDay*S.DAY,type:born?'出生':'入世',message:unit.card.name+(born?'出生。':'来到山河。')});
    }
    if(!unit.alive && Number.isFinite(unit.diedDay) && !entries.some(event=>['逝世','阵亡'].includes(event.type))){
      entries.push({tick:unit.diedDay*S.DAY,type:'逝世',message:unit.card.name+'辞世，享年 '+S.ageOf(world,unit)+' 岁。'});
    }
    return entries.sort((a,b)=>a.tick-b.tick || (a.sequence ?? 0)-(b.sequence ?? 0));
  }

  function relatives(world,unit){
    const isBirth=event=>event.unit===unit.id && event.type==='出生';
    const birth=world.history.find(isBirth) ?? world.events.find(isBirth);
    const parentNames=birth?.message.match(/，父母是(.+?)和(.+?)。/)?.slice(1) ?? [];
    const parents=(unit.parents ?? []).map((id,i)=>({person:S.personAt(world,id),name:parentNames[i] ?? '姓名失载'}));
    const children=world.units.filter(person=>person.parents?.includes(unit.id));
    const clan=world.clans[unit.clan];
    const leaders=new Set(world.camps.map(camp=>camp.leader));
    const members=clan?world.units.filter(person=>person.id!==unit.id && person.clan===clan.id &&
      (person.id===clan.founderId || leaders.has(person.id) || person.legend || person.titles?.length)) : [];
    members.sort((a,b)=>Number(b.id===clan.founderId)-Number(a.id===clan.founderId) ||
      Number(b.alive)-Number(a.alive) || Number(leaders.has(b.id))-Number(leaders.has(a.id)) || b.level-a.level || a.id-b.id);
    return {parents,children,clan,members:members.slice(0,8)};
  }

  function eventDestination(world,event){
    const person=S.personAt(world,event.unit);
    if(person?.alive)return {kind:'unit',id:person.id,p:person.p};
    const at=validTile(event.at)?event.at:null;
    const camp=at==null?null:world.camps.find(camp=>camp.p===at || camp.buildings.some(building=>building.p===at));
    if(camp)return {kind:'camp',id:camp.id,p:at};
    if(person)return {kind:'unit',id:person.id,p:at ?? person.p};
    return at==null?null:{p:at};
  }

  function relicTraces(world,item){
    const events=[...world.history,...world.events].filter(event=>event.type==='名器' &&
      event.message.includes('「'+item.name+'」'));
    return (item.owners ?? []).map(owner=>({owner,person:S.personAt(world,owner.unit),
      event:events.find(event=>event.unit===owner.unit && event.tick===owner.tick)}));
  }

  root.ShanheObservation={mapMarkers,hotspots,personChronicle,relatives,eventDestination,relicTraces,relicEvent};
})(globalThis);
