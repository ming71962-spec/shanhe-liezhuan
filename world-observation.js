(function(root){
  'use strict';
  const S=root.Shanhe;
  const validTile=p=>Number.isInteger(p) && p>=0 && p<S.WIDTH*S.HEIGHT;
  const relicEvent=event=>['名器','氏族','继位','易姓'].includes(event.type);
  const milestones=new Set(['出生','投放','定居','建国','任职','领袖','登基','继位','易姓','家族','氏族','接旗','军旗失落','独立','占领',
    '灭国','战绩','战功','弑君','名器','突围','临阵脱逃','整军撤退','逝世','阵亡']);
  const clashCache=new WeakMap(), siegeProgress=new WeakMap();
  const byPosition=(a,b)=>a.p-b.p;
  const invalidateHotspots=world=>clashCache.delete(world);

  // A paused world may still hold a combat frame from before the treaty.
  function hotspotActors(world,conflict){
    const view=conflict.visual(world), K=root.ShanheKingdoms, active=new Set();
    const eligible=u=>u?.alive && !u.embarked && u.insideBuilding==null &&
      u.task?.type!=='withdraw' && u.task?.type!=='flee' && !K.militaryPanic(world,u) &&
      !world.warState?.actors?.['p:'+u.id]?.retreat;
    if(!view){
      const fighters=world.units.filter(u=>eligible(u)&&u.inCombat)
        .map(u=>({u,faction:S.reportCamp(world,u.camp)?.tribe}));
      for(const {u,faction} of fighters)if(fighters.some(({u:v,faction:other})=>v!==u &&
        (K.enemies(world,faction,other)||u.attackTarget===v.id||v.attackTarget===u.id) &&
        S.distance(u.p,v.p)<=16))active.add(u.id);
      return active;
    }
    const mark=(a,b)=>{
      const u=a?.person, v=b?.person;
      if(!u?.id || !eligible(u) || !u.inCombat || !b?.hp || !conflict.currentActor(world,a) || !conflict.currentActor(world,b)) return;
      const faction=S.reportCamp(world,u.camp)?.tribe;
      const other=v?.id?S.reportCamp(world,v.camp)?.tribe:b.faction;
      if(K.enemies(world,faction,other) ||
        (v?.alive && !v.embarked && (u.attackTarget===v.id || v.attackTarget===u.id)))active.add(u.id);
    };
    for(const actor of view.units)if(actor.hp && actor.contact?.hp)mark(actor,actor.contact);
    for(const event of view.effects)if(event.type==='hit' && world.warClock-event.time<=1){
      mark(event.unit,event.source);mark(event.source,event.unit);
    }
    return active;
  }

  function expeditionEnded(world,boat){
    return root.ShanheKingdoms.armyVoyageEnded(world,boat);
  }

  function landingParty(world,boat){
    if(boat.mode!=='army'||boat.stage!=='sailing'||boat.armyReturning||
       !validTile(boat.landing?.p)||boat.targetRealm==null||expeditionEnded(world,boat))return 0;
    return (boat.passengers??boat.people??[]).reduce((n,id)=>{
      const unit=S.personAt(world,id);
      return n+(unit?.alive&&unit.embarked===boat.id?1:0);
    },0);
  }

  function hotspots(world){
    const cached=clashCache.get(world);
    if(cached?.tick===world.tick && cached.zones===world.zoneRevision && cached.events===world.eventSequence)return cached.points;
    const conflict=root.ShanheWorldConflict;
    const pending=new Map();
    const add=(p,kind,details={})=>{
      if(validTile(p)&&kind>(pending.get(p)?.kind??0))pending.set(p,{p,kind,...details});
    };
    for(const camp of world.camps)if(camp.capture>0 || conflict.underSiege(world,camp.id))add(camp.p,3);
    for(const raid of world.raids)for(const person of raid.people)if(person.hp>0 &&
        S.dayOf(world)<raid.ends)add(person.p,2,{raidId:raid.id,raiderKey:person.key});
    for(const boat of world.boats){
      const crew=landingParty(world,boat);
      if(crew)add(boat.p,2,{boatId:boat.id,campId:boat.camp,crew});
    }
    const contact=hotspotActors(world,conflict);
    for(const unit of world.units)if(unit.alive && (contact.has(unit.id) || unit.fightSwing?.tick===world.tick ||
      unit.fightAction?.strikeAt>=world.tick))add(unit.p,1);
    for(const fight of world.quarrels){
      for(const id of fight.people){
        const unit=S.personAt(world,id);
        if(unit?.alive)add(unit.p,1);
      }
    }

    const points=[];
    const radius=6;
    for(const [p,entry] of pending){
      pending.delete(p);
      const cluster=[entry];
      let sx=0,sy=0;
      for(let i=0;i<cluster.length;i++){
        const cx=S.xOf(cluster[i].p),cy=S.yOf(cluster[i].p);
        sx+=cx;sy+=cy;
        for(let y=Math.max(0,cy-radius);y<=Math.min(S.HEIGHT-1,cy+radius);y++){
          for(let x=Math.max(0,cx-radius);x<=Math.min(S.WIDTH-1,cx+radius);x++){
            if((x-cx)**2+(y-cy)**2>radius**2)continue;
            const neighbor=S.index(x,y), next=pending.get(neighbor);
            if(!next)continue;
            pending.delete(neighbor);
            cluster.push(next);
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

  // View-only history. A new world, a skipped tick, or a new attacker has no prior estimate.
  function sampleSieges(world,now=performance.now()){
    const last=siegeProgress.get(world);
    if(last?.tick===world.tick)return;
    const prior=last?.tick===world.tick-1?last.byCamp:null;
    const byCamp=new Map(), resolved=new Map(), transfers=new Map(), K=root.ShanheKingdoms;
    for(const city of world.camps){
      if(!city.formed || !Number.isFinite(city.capture))continue;
      const before=prior?.get(city.id);
      if(city.capture===0 && !city.captureLocked && city.captureBy==null){
        const transfer=prior && last.transfers.get(city.id);
        if(before?.progress>0 && before.owner!==city.tribe && before.attacker===city.tribe &&
          world.events.some(e=>e.type==='占领'&&e.tick===world.tick&&e.at===city.p)){
          transfers.set(city.id,{owner:city.tribe,winner:K.name(world,city.tribe),loser:before.ownerName,until:now+3200});
        }else if(transfer?.owner===city.tribe && now<transfer.until)transfers.set(city.id,transfer);
        const former=prior && last.resolved.get(city.id);
        if(before?.owner===city.tribe && before.progress>0 && before.peak>=5 && K.enemies(world,before.attacker,before.owner)){
          resolved.set(city.id,{owner:before.owner,attacker:before.attacker,until:now+2400});
        }else if(former?.owner===city.tribe && now<former.until && K.enemies(world,former.attacker,former.owner)){
          resolved.set(city.id,former);
        }
      }
      if(!K.enemies(world,city.captureBy,city.tribe))continue;
      const same=before && before.attacker===city.captureBy && before.owner===city.tribe;
      const delta=same?city.capture-before.progress:0;
      byCamp.set(city.id,{attacker:city.captureBy,owner:city.tribe,ownerName:K.name(world,city.tribe),progress:city.capture,
        peak:Math.max(city.capture,same?before.peak:0),trend:delta>.08?1:delta<-.08?-1:0});
    }
    siegeProgress.set(world,{tick:world.tick,byCamp,resolved,transfers});
  }
  function siegeTrend(world,city){
    const sample=siegeProgress.get(world), s=sample?.byCamp.get(city.id);
    return sample?.tick===world.tick && s && s.progress===city.capture &&
      s.attacker===city.captureBy && s.owner===city.tribe &&
      root.ShanheKingdoms.enemies(world,s.attacker,s.owner)?s.trend:0;
  }

  function siegeTransfer(world,city,now){
    const row=siegeProgress.get(world)?.transfers.get(city.id);
    return row && now<row.until && city.formed && city.capture===0 && !city.captureLocked &&
      city.captureBy==null && city.tribe===row.owner?row:null;
  }

  function siegeResolved(world,city,now){
    const row=siegeProgress.get(world)?.resolved.get(city.id);
    return !!(row && now<row.until && city.formed && city.capture===0 && !city.captureLocked &&
      city.captureBy==null && city.tribe===row.owner && root.ShanheKingdoms.enemies(world,row.attacker,row.owner));
  }

  function mapMarkers(world){
    const towns=world.camps.filter(camp=>camp.formed && validTile(camp.p)).map(camp=>({
      p:camp.p,tribe:camp.tribe,capital:world.tribes[camp.tribe]?.seat===camp.id
    }));
    const favorites=world.units.filter(unit=>unit.alive && unit.favorite && validTile(unit.p));
    return {towns,favorites,hotspots:hotspots(world)};
  }

  // Map markers are living bodies; the chronicle directory also retains
  // actual deceased starred people already preserved by v13.
  function favoriteDirectory(world){
    const starred=world.units.filter(u=>u.favorite);
    return {living:starred.filter(u=>u.alive),deceased:starred.filter(u=>!u.alive)
      .sort((a,b)=>(b.diedDay??-1)-(a.diedDay??-1)||a.id-b.id)};
  }
  function historySite(world,sequence,unitId=null){
    if(!Number.isSafeInteger(sequence))return null;
    const match=e=>e.sequence===sequence&&(unitId==null||e.unit===unitId||
      e.type==='出生'&&S.personAt(world,e.unit)?.parents?.includes(unitId));
    const event=world.history.find(match)??world.events.find(match);
    return event&&validTile(event.at)?{p:event.at,sequence:event.sequence,type:event.type,tick:event.tick,unit:event.unit}:null;
  }
  function personChronicle(world,unit){
    const events=new Map(),children=new Set(world.units.filter(p=>p.parents?.includes(unit.id)).map(p=>p.id));
    for(const list of [world.history,world.events]){
      for(const event of list){
        const birth=event.type==='出生'&&event.unit!==unit.id&&children.has(event.unit);
        if(!birth&&(event.unit!==unit.id||!milestones.has(event.type)))continue;
        // Project one existing child birth into each actual parent's chronicle.
        // Keep the event identity/time/place; never store or fabricate a second event.
        events.set(event.sequence ?? [event.tick,event.type,event.message].join('|'),birth?{...event,relatedChild:event.unit}:event);
      }
    }
    const entries=[...events.values()];
    if(!entries.some(event=>!event.relatedChild&&(event.type==='出生'||event.type==='投放')) && Number.isFinite(unit.joinDay)){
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
    const parentIds=new Set((unit.parents??[]).filter(id=>Number.isSafeInteger(id)&&id>0));
    const siblings=parentIds.size?world.units.filter(p=>p.id!==unit.id&&Array.isArray(p.parents)&&p.parents.some(id=>parentIds.has(id)))
      .map(p=>{
        const ids=new Set(p.parents.filter(id=>Number.isSafeInteger(id)&&id>0)),shared=[...ids].filter(id=>parentIds.has(id)).length;
        return {person:p,relation:shared>=2?'同父母':parentIds.size>=2&&ids.size>=2?'共享一位父母':'共享已记载父母'};
      }):[];
    const pairRows=new Map();
    for(const pair of world.pairs??[]){
      const id=pair.mother===unit.id?pair.father:pair.father===unit.id?pair.mother:null;
      if(!Number.isSafeInteger(id)||id<=0||id===unit.id)continue;
      const bonded=Number.isFinite(pair.bonded)&&pair.bonded>=0&&pair.bonded<=S.dayOf(world)?pair.bonded:null;
      const old=pairRows.get(id);if(!old||bonded!=null&&(old.bonded==null||bonded>old.bonded))pairRows.set(id,{id,person:S.personAt(world,id),bonded});
    }
    const spouseId=Number.isSafeInteger(unit.spouse)&&unit.spouse>0&&unit.spouse!==unit.id?unit.spouse:null;
    let spouse=null;
    if(spouseId!=null){
      const person=S.personAt(world,spouseId),mutual=person?.spouse===unit.id;
      spouse={id:spouseId,person,bonded:pairRows.get(spouseId)?.bonded??null,
        relation:!person?'伴侣人物失载':mutual?(person.alive&&unit.alive?'现任伴侣':'最后记录的伴侣'):'单向伴侣记录（非互认现任）'};
      pairRows.delete(spouseId);
    }
    const pastPartners=[...pairRows.values()].sort((a,b)=>(b.bonded??-1)-(a.bonded??-1)||a.id-b.id);
    const clan=world.clans[unit.clan];
    const leaders=new Set(world.camps.map(camp=>camp.leader));
    const members=clan?world.units.filter(person=>person.id!==unit.id && person.clan===clan.id &&
      (person.id===clan.founderId || leaders.has(person.id) || person.legend || person.titles?.length)) : [];
    members.sort((a,b)=>Number(b.id===clan.founderId)-Number(a.id===clan.founderId) ||
      Number(b.alive)-Number(a.alive) || Number(leaders.has(b.id))-Number(leaders.has(a.id)) || b.level-a.level || a.id-b.id);
    return {parents,children,spouse,siblings,pastPartners,clan,members:members.slice(0,8)};
  }

  function eventDestination(world,event){
    const currentRaid=event?.type==='威胁'?root.ShanheWorldConflict.raidWarningTile(world,event):null;
    if(currentRaid!=null)return {p:currentRaid,liveRaid:true};
    const person=S.personAt(world,event.unit);
    if(person?.alive)return {kind:'unit',id:person.id,p:person.p};
    const at=validTile(event.at)?event.at:null;
    const camp=at==null?null:world.camps.find(camp=>camp.p===at || camp.buildings.some(building=>building.p===at));
    if(camp)return {kind:'camp',id:camp.id,p:at};
    if(person)return {kind:'unit',id:person.id,p:at ?? person.p};
    return at==null?null:{p:at};
  }

  const newsPriority=new Map([
    ['灭国',5],['占领',5],['独立',5],['弑君',5],['建国',4],['阵亡',4],
    ['继位',4],['登基',4],['迫退',3],['开战',3],['停战',3],['逝世',3],['黄金果',3],
    ['出生',2],['任职',2],['名器',2],['定居',2],['氏族',2]
  ]);

  function newsBatch(world, since){
    const bySequence=new Map();
    for(const events of [world.events,world.history]){
      for(const event of events){
        if(event.sequence>since)bySequence.set(event.sequence,event);
        else if(Number.isFinite(event.sequence))break;
      }
    }
    const fresh=[...bySequence.values()].sort((a,b)=>b.sequence-a.sequence);
    const rewards=fresh.filter(e=>e.type==='里程碑奖励');
    const rewarded=new Set(rewards.filter(e=>e.unit!=null).map(e=>e.unit));
    let story=null, priority=0;
    for(const e of fresh){
      if(e.type==='里程碑奖励')continue;
      // A named birth may live only in recent events, not the permanent chronicle.
      const rewardedBirth=e.type==='出生' && rewarded.has(e.unit);
      if(!e.kingdom && !e.favorite && !rewardedBirth &&
         !(e.type==='野狼' && validTile(e.at)) && !['阵亡','逝世','黄金果','任职'].includes(e.type))continue;
      const rank=newsPriority.get(e.type)??1;
      if(rank>priority){story=e;priority=rank;}
    }
    // A last-city defeat and its takeover are one headline, but two history entries.
    if(story?.type==='灭国' && story.warRecordId && validTile(story.at)){
      const takeover=bySequence.get(story.sequence-1);
      if(takeover?.type==='占领' && takeover.warRecordId===story.warRecordId &&
        takeover.tick===story.tick && takeover.at===story.at){
        story={...story,message:takeover.message+' '+story.message};
      }
    }
    return {story,rewards,hasHorn:fresh.some(e=>['建国','开战','占领','灭国'].includes(e.type))};
  }

  function newsDestinations(world,event){
    const person=event?.unit!=null?S.personAt(world,event.unit):null;
    return {
      site:validTile(event?.at)?event.at:null,
      raid:event?.type==='威胁'?root.ShanheWorldConflict.raidWarningTile(world,event):null,
      person:person?{id:person.id,alive:person.alive,p:person.p}:null
    };
  }

  const warRecordTypes=new Set(['开战','占领','停战','灭国','城防破口','迫退','接旗','军旗失落','临阵脱逃','整军撤退']);
  const unlinkedWarTypes=new Set(['开战','占领','停战','灭国','迫退']);
  const validRecord=e=>e && warRecordTypes.has(e.type) && Number.isSafeInteger(e.sequence)
    && Number.isFinite(e.tick) && typeof e.message==='string';
  function warArchives(world){
    const working=new Map();
    for(const pair of Object.values(world.relations??{})){
      if(!Number.isFinite(pair?.warSince)||!Array.isArray(pair.tribes)||pair.tribes.length!==2)continue;
      const ids=pair.tribes.slice().sort((a,b)=>a-b);
      working.set(pair.warRecordId??('old:'+ids.join(':')+':'+pair.warSince),pair);
    }
    const books=[];
    if(Array.isArray(world.warArchive))for(const b of world.warArchive){
      if(!b || typeof b.id!=='string' || !Array.isArray(b.sides) || b.sides.length!==2 ||
         !b.sides.every(s=>s&&Number.isSafeInteger(s.id)&&typeof s.name==='string') || !Array.isArray(b.rows))continue;
      const rows=b.rows.filter(validRecord);
      if(!rows.length)continue;
      books.push({...b,rows,active:working.has(b.id) && !b.ending});
      working.delete(b.id);
    }
    for(const [id,pair] of working){
      books.push({id,sides:pair.tribes.map(id=>({id,name:world.tribes[id]?.name??('王国 '+id)})),
        rows:[],opening:false,captures:0,active:true,last:0});
    }
    const legacy=(world.history??[]).filter(e=>unlinkedWarTypes.has(e.type)&&validRecord(e)&&!Object.hasOwn(e,'warRecordId')).slice(0,24);
    return {books:books.sort((a,b)=>Number(b.active)-Number(a.active)||(b.last??0)-(a.last??0)),legacy};
  }

  // A state and its city are separate identities after cultural naming.
  function warCampLabel(world,camp){
    const realm=root.ShanheKingdoms.name(world,camp.tribe);
    return realm===camp.name?camp.name+'国':realm+'国 · '+camp.name;
  }
  function warFront(world,book){
    if(!book?.active)return null;
    const [a,b]=book.sides.map(side=>side.id);
    const K=root.ShanheKingdoms;
    if(!K.enemies(world,a,b))return null;
    const matches=(first,second)=>(first===a&&second===b)||(first===b&&second===a);
    const city=world.camps.filter(c=>c.formed && validTile(c.p) && c.capture>0 && matches(c.tribe,c.captureBy))
      .sort((x,y)=>y.capture-x.capture || byPosition(x,y))[0];
    if(city)return {p:city.p,kind:3,label:'看'+warCampLabel(world,city)+'围城'};
    for(const camp of world.camps){
      if(!camp.formed || !validTile(camp.p) || camp.capture>0 || (camp.tribe!==a&&camp.tribe!==b))continue;
      const attackers=root.ShanheWorldConflict.siegeAttackers(world,camp);
      if(attackers.some(id=>matches(id,camp.tribe)))return {p:camp.p,kind:3,
        label:'看'+warCampLabel(world,camp)+(attackers.length>1?'多方围城':'围城')};
    }
    // A war book must also lead to a real clash in the open field, not just
    // an occupied town or a transport. Only the exact two sides qualify.
    const view=root.ShanheWorldConflict.visual(world),field=[];
    const eligible=actor=>{
      const u=actor?.person;
      return root.ShanheWorldConflict.currentActor(world,actor) && actor?.hp>0 && u?.id && u.alive && !u.embarked && u.insideBuilding==null &&
        S.reportCamp(world,u.camp)?.tribe===actor.faction && validTile(u.p);
    };
    const collect=(first,second)=>{
      if(!eligible(first)||!eligible(second)||!matches(first.faction,second.faction))return;
      const gap=S.distance(first.person.p,second.person.p);
      if(gap>16 || (!first.person.inCombat&&!second.person.inCombat))return;
      const x=Math.round((S.xOf(first.person.p)+S.xOf(second.person.p))/2),
        y=Math.round((S.yOf(first.person.p)+S.yOf(second.person.p))/2);
      field.push({p:S.index(x,y),gap,first:first.person,second:second.person});
    };
    for(const actor of view?.units??[])if(actor.contact?.hp)collect(actor,actor.contact);
    for(const event of view?.effects??[])if(event.type==='hit' && world.warClock-event.time<=1)
      collect(event.source,event.unit);
    if(field.length){
      const clash=field.sort((x,y)=>x.gap-y.gap||byPosition(x,y))[0];
      // The archive may locate a recent impact even when the participants
      // have already retargeted. Only an exact current contact becomes a
      // pinned pair; a historical impact remains a location, not a live actor.
      let pair=null;
      for(const [person,other] of [[clash.first,clash.second],[clash.second,clash.first]]){
        const target=battleContact(world,person);
        if(target?.kind==='unit'&&target.inspectId===other.id){
          pair={id:person.id,key:target.key,otherId:other.id,sides:[a,b]};break;
        }
      }
      return {p:clash.p,kind:1,field:true,label:'看野外交锋',...(pair?{pair}:{})};
    }
    for(const boat of world.boats){
      const camp=world.camps.find(c=>c.formed&&c.id===boat.camp);
      if(!camp || !matches(camp.tribe,boat.targetRealm) || !validTile(boat.p))continue;
      const crew=landingParty(world,boat);
      if(crew)return {p:boat.p,kind:2,boatId:boat.id,campId:camp.id,crew,label:'看'+warCampLabel(world,camp)+'出征军船'};
    }
    return null;
  }

  function archiveEvent(world, sequence){
    const {books,legacy}=warArchives(world);
    return books.flatMap(b=>b.rows).find(e=>e.sequence===sequence)??legacy.find(e=>e.sequence===sequence);
  }

  function relicTraces(world,item){
    const events=[...world.history,...world.events].filter(event=>event.type==='名器' &&
      event.message.includes('「'+item.name+'」'));
    return (item.owners ?? []).map(owner=>({owner,person:S.personAt(world,owner.unit),
      event:events.find(event=>event.unit===owner.unit && event.tick===owner.tick)}));
  }


  function royalBooks(world){
    const K=root.ShanheKingdoms, rows=new Map();
    for(const [key,book] of Object.entries(world.royalArchive??{})){
      const id=Number(key);
      if(!Number.isSafeInteger(id)||!book?.rows?.length)continue;
      rows.set(id,{id,name:book.name,rows:book.rows,omitted:book.omitted,active:!!world.tribes[id],current:null});
    }
    for(const [key,realm] of Object.entries(world.tribes)){
      const id=Number(key),seat=S.reportCamp(world,realm.seat);
      if(!seat?.formed||seat.tribe!==id)continue;
      const old=rows.get(id);
      rows.set(id,{id,name:K.name(world,id),rows:old?.rows??[],omitted:old?.omitted??0,active:true,current:S.leaderOf(world,seat)});
    }
    return [...rows.values()].sort((a,b)=>Number(b.active)-Number(a.active)||
      (b.rows.at(-1)?.tick??-1)-(a.rows.at(-1)?.tick??-1)||a.id-b.id);
  }
  function royalPersonArchive(world,realm,id){
    const book=royalBooks(world).find(row=>row.id===realm);
    if(!book)return null;
    const terms=book.rows.filter(row=>row.from?.id===id||row.to?.id===id);
    const person=terms.flatMap(row=>[row.to,row.from]).reverse().find(p=>p?.id===id);
    return person?{book,person,terms}:null;
  }

  // Observation follows the actual runtime contact. Never infer a target
  // from two nearby units, a stale war relation, or a restored pose alone.
  function battleContact(world,unit){
    if(!unit?.alive || !unit.inCombat || unit.embarked || unit.insideBuilding!=null ||
        unit.task?.type==='withdraw'||unit.task?.type==='flee')return null;
    const K=root.ShanheKingdoms,F=root.ShanheWorldConflict;
    const view=F.visual(world), actor=view?.units.find(a=>a.person===unit);
    const home=S.reportCamp(world,unit.camp), faction=home?.tribe;
    if(!actor?.hp||!F.currentActor(world,actor)||actor.retreat||actor.faction!==faction||!validTile(unit.p))return null;
    const targets=[actor.windupAt>world.warClock?actor.windupTarget:null,actor.contact];
    for(const target of targets){
      if(!target?.hp||target===actor||!F.currentActor(world,target))continue;
      let p,label,other,person=null,hp,kind=null,inspectId=null;
      if(target.structure){
        const camp=S.reportCamp(world,target.camp?.id);
        const b=target.building;
        if(!camp?.formed||camp.tribe!==target.faction||b&&!camp.buildings.some(v=>v.p===b.p&&v.type===b.type&&!v.ruin&&v.hp!==0))continue;
        p=b?.p??camp.p;other=camp.tribe;kind=b?'building':'camp';inspectId=b?p:camp.id;
        label=warCampLabel(world,camp)+' · '+(S.structures[target.type]?.name??target.card?.name??'阵地');
        hp=b?.hp??camp.defenseHp??target.hp;
      }else if(target.boat){
        const boat=world.boats.find(b=>b.id===target.boat.id);
        if(!boat||!(boat.hp>0))continue;
        const camp=S.reportCamp(world,boat.camp);
        p=boat.p;other=boat.ownerTribe??camp?.tribe;kind='boat';inspectId=boat.id;
        if(other!==target.faction)continue;
        label=(camp?.formed?warCampLabel(world,camp)+' · ':'')+({trade:'商船',fishing:'渔船',transport:'运输船'}[boat.kind]??'船只');
        hp=boat.hp;
      }else if(target.person?.id){
        person=S.personAt(world,target.person.id);
        if(!person?.alive||person.embarked||person.insideBuilding!=null||!(person.hp>0))continue;
        const camp=S.reportCamp(world,person.camp);
        other=camp?.tribe;if(other!==target.faction)continue;
        kind='unit';inspectId=person.id;p=person.p;label=(camp?.formed?warCampLabel(world,camp)+' · ':'')+person.card.name;hp=person.hp;
      }else if(target.faction<0){
        const raid=world.raids.find(r=>r.id===-target.faction&&S.dayOf(world)<r.ends&&S.dayOf(world)>=r.breakthrough);
        const member=raid?.people.find(m=>m.key===target.key&&m.hp>0);
        if(!member)continue;
        kind='raider';inspectId=member.key;p=member.p;label='流寇 · '+(member.card?.name??target.card?.name??'匪徒');hp=member.hp;other=target.faction;
      }else if(target.role==='elite'){
        const recruit=world.recruits?.find(r=>r.key===target.key&&r.hp>0&&r.expires>world.warClock);
        if(!recruit||recruit.faction!==target.faction)continue;
        kind='recruit';inspectId=recruit.key;p=recruit.p;label=K.name(world,recruit.faction)+'国 · '+(recruit.card?.name??'精兵');hp=recruit.hp;other=recruit.faction;
      }else continue;
      const hostile=other<0 || faction!=null&&other!=null&&K.enemies(world,faction,other) ||
        person&&(unit.attackTarget===person.id||person.attackTarget===unit.id);
      if(!hostile||!validTile(p)||!(hp>0))continue;
      const escort=F.escortIntent(world,actor,target);
      return {p,label,kind,inspectId,escort,retreating:Boolean(target.retreat&&person?.task?.type==='withdraw'),hp:Math.ceil(hp),maxHp:Math.ceil(target.boat?.maxHp??person?.maxHp??target.maxHp??hp),personId:person?.id??null,key:target.key,
        x:(S.xOf(unit.p)+S.xOf(p))/2+.5,y:(S.yOf(unit.p)+S.yOf(p))/2+.5};
    }
    return null;
  }
  // Reverse lookup for a single physical defense, never a city-wide alert.
  // A committed attack or an actual selected contact is evidence; proximity,
  // a restored actor pose or a projectile already in flight is not.
  function defenseContact(world,entity){
    if(entity?.kind!=='building'||!entity.camp?.formed||!entity.camp.buildings.includes(entity.building))return null;
    const F=root.ShanheWorldConflict,K=root.ShanheKingdoms,view=F.visual(world),b=entity.building;
    const target=view?.structures.find(a=>a.hp>0&&a.building===b&&a.camp===entity.camp&&a.faction===entity.camp.tribe);
    if(!target)return null;
    const attackers=[];
    for(const a of view.units){
      if(!(a.hp>0)||!F.currentActor(world,a)||a.retreat||a.panicLeaving||a===target||!a.person)continue;
      const chosen=a.windupAt>world.warClock&&a.windupTarget?.hp?a.windupTarget:a.contact;
      if(chosen!==target)continue;
      let kind,id;
      if(a.person.id){
        const p=S.personAt(world,a.person.id);
        if(p!==a.person||!p.alive||p.hp<=0||p.embarked||p.trip||p.insideBuilding!=null||['withdraw','flee'].includes(p.task?.type)||
           !p.inCombat||S.reportCamp(world,p.camp)?.tribe!==a.faction)continue;
        kind='unit';id=p.id;
      }else if(a.role==='raider'){
        if(!F.raiderReadout(world,a.key))continue;
        kind='raider';id=a.key;
      }else if(a.role==='elite'){
        if(!F.recruitReadout(world,a.key))continue;
        kind='recruit';id=a.key;
      }else continue;
      if(a.faction>=0&&!K.enemies(world,a.faction,target.faction))continue;
      if(a.faction===target.faction)continue;
      attackers.push({key:a.key,kind,id,name:a.person.card.name,p:a.person.p,weapon:a.weapon,hp:a.person.hp,maxHp:a.person.maxHp});
    }
    return {hp:target.hp,maxHp:target.maxHp,attackers};
  }
  const cargoNames={1:'食物',2:'木材',3:'石料',4:'铁矿石',5:'金矿石'};
  const foodNames={berries:'浆果',wheat:'小麦',bread:'面包',meat:'猎获鲜肉',fish:'鱼获'};
  const quantity=n=>Number(n.toFixed(2));
  // One read-only source of truth for the visible bundle and the inspector.
  // A pickup order has not collected supplies yet; a forge order has not finished its iron fitting.
  // Only enumerate actual expeditions relevant to the open city/person inspector.
  // A manifest is not stock in the destination warehouse until unloaded.
  function freightRoutes(world,campId,personId=null){
    const result=[];
    for(const trip of world.expeditions){
      if(!trip.dest||!['supply','exchange'].includes(trip.kind)||
         (personId==null&&trip.source!==campId&&trip.dest!==campId))continue;
      const source=S.reportCamp(world,trip.source),dest=S.reportCamp(world,trip.dest);
      if(!source)continue;
      const crew=trip.unitIds.map(id=>S.personAt(world,id)).filter(u=>S.settlementSim.freightMember(u,trip));
      if(!crew.length||personId!=null&&!crew.some(u=>u.id===personId))continue;
      const goal=trip.returning||trip.phase==='loading'?source.p:dest?.p;
      const cargo=trip.loaded?trip.cargo:trip.returning?trip.reply:trip.cargo;
      const stage=trip.returning?(trip.loaded||trip.reply?'携货返程':'空载返程'):
        trip.phase==='loading'?'集结 · 待装货':trip.loaded?'已装货 · 在途':'等待返程';
      result.push({id:trip.id,source,dest,crew,stage,cargo,
        actual:Boolean(trip.loaded||trip.returning&&trip.reply),returning:trip.returning,
        goal,atGoal:crew.filter(u=>S.settlementSim.freightArrived(u,trip,goal)).length,
        provisions:trip.provisioned?Math.max(0,trip.food):null,exchange:trip.kind==='exchange'});
    }
    return result;
  }
  function residentLoad(world,unit,camp){
    if(!unit?.alive)return null;
    const task=unit.task;
    if(unit.cargo>0 && cargoNames[unit.cargoKind]){
      const kind=unit.cargoKind,foodKind=kind===S.RESOURCE.food?unit.foodKind:null;
      const label=foodNames[foodKind]??cargoNames[kind];
      return {kind,foodKind,text:label+' × '+quantity(unit.cargo)};
    }
    // A freight manifest belongs to the party. Show it only on the first
    // actual surviving member, and only after goods really left the warehouse.
    if(unit.trip!=null){
      const trip=world.expeditions.find(t=>t.id===unit.trip&&t.dest&&['supply','exchange'].includes(t.kind));
      const cargo=trip?.loaded?trip.cargo:trip?.returning?trip.reply:null;
      if(cargo?.amount>0&&trip.unitIds.find(id=>{
        const member=S.personAt(world,id);return S.settlementSim.freightMember(member,trip);
      })===unit.id){
        const kind={food:S.RESOURCE.food,wood:S.RESOURCE.wood,iron:S.RESOURCE.iron}[cargo.key];
        if(kind)return {kind,text:'货队实装 · '+cargoNames[kind]+' × '+quantity(cargo.amount)};
      }
    }
    if(S.settlementSim.hasFittingCargo(unit))return {kind:'fitting',text:'铁制构件 × 1'+(task?.type==='forgeHaul'?'（运往仓库）':'（随身携带，尚未入仓）')};
    if(task?.type==='build' && task.carryMaterials){
      camp??=S.reportCamp(world,unit.camp);
      const project=camp?.project;
      if(!project||project.p!==task.target||project.worker!==unit.id||!project.materials)return null;
      const spec=S.settlementSim.recipe(project);
      if(!spec)return null;
      const goods=[['木材',spec.cost],['石料',spec.stone??0],['铁料',spec.iron??0]].filter(([,n])=>n>0);
      if(!goods.length)return null;
      return {kind:spec.iron?'constructionIron':spec.stone?'constructionStone':S.RESOURCE.wood,
        text:'建材 · '+goods.map(([label,n])=>label+' × '+quantity(n)).join('、')};
    }
    return null;
  }
  // Read the real task pair and training record; no future progress is
  // inferred from a route assignment or from a teacher's cooldown.
  function woodApprenticeship(world,unit){
    if(!unit?.alive)return null;
    const task=unit.task,training=unit.woodTraining,wood=S.RESOURCE.wood,camp=S.reportCamp(world,unit.camp);
    const practice=Math.min(10,Math.max(0,Number(unit.practice?.wood)||0));
    const available=person=>person?.alive&&!person.inCombat&&!person.marching&&!person.embarked&&!person.trip&&!person.guard&&!person.quarrel&&!person.attackTarget;
    const same=person=>available(unit)&&available(person)&&person.camp===unit.camp;
    const partner=id=>{
      const p=S.personAt(world,id);
      return p?{id:p.id,name:p.card.name,status:!p.alive?'已离世':p.camp!==unit.camp?'异城':'同城'}:{id:null,name:'未载',status:'失联'};
    };
    if(task?.type==='helpWood'){
      const mentor=S.personAt(world,task.mentor);
      if(same(mentor)&&mentor.task?.type==='gather'&&mentor.task.kind===wood&&
        mentor.task.helper===unit.id&&mentor.task.target===task.target){
        const meeting=mentor.p===unit.p&&task.cursor>=task.path.length;
        return {role:task.light?'helper':'student',phase:meeting?'meeting':'approach',step:0,practice,partner:partner(mentor.id),earned:false};
      }
      return {role:task.light?'helper':'student',phase:'interrupted',step:-1,practice,partner:partner(task.mentor),earned:false};
    }
    if(task?.type==='haul'&&unit.cargoKind===wood&&unit.cargo>0){
      if(unit.lightCargo)return {role:'helper',phase:'light-haul',step:-1,practice,partner:null,earned:false};
      if(task.woodMentor)return {role:'student',phase:'handoff',step:1,practice,partner:partner(task.woodMentor),earned:false,cargo:unit.cargo};
    }
    if(task?.type==='gather'&&task.kind===wood&&task.helper){
      const helper=S.personAt(world,task.helper);
      if(same(helper)&&helper.task?.type==='helpWood'&&helper.task.mentor===unit.id&&helper.task.target===task.target)
        return {role:'teacher',phase:helper.task.light?'light-teach':'teaching',step:-1,practice,partner:partner(helper.id),earned:false};
    }
    if(training?.mentor&&!training.complete){
      const phase=available(unit)&&task?.type==='haul'&&task.soloWood&&unit.cargoKind===wood&&unit.cargo>0?'solo-haul':
        available(unit)&&task?.type==='gather'&&task.kind===wood?'solo-work':'wait-solo';
      return {role:'student',phase,step:2,practice,partner:partner(training.mentor),earned:false,
        cargo:phase==='solo-haul'?unit.cargo:0};
    }
    // The inspector only enumerates this resident's current city, and lists
    // real existing apprentices rather than inventing a global graduate count.
    if(practice>=3&&camp?.formed){
      const apprentices=S.members(world,camp).filter(other=>other!==unit&&other.alive&&
        (other.task?.type==='haul'&&other.task.woodMentor===unit.id&&other.cargoKind===wood&&other.cargo>0||
          other.woodTraining?.mentor===unit.id&&!other.woodTraining.complete));
      if(apprentices.length)return {role:'teacher',phase:'await-graduation',step:-1,practice,partner:partner(apprentices[0].id),count:apprentices.length,earned:false};
    }
    if(training?.mentor&&training.complete)return {role:'student',phase:'complete',step:3,practice,partner:partner(training.mentor),earned:training.specialtyEarned===true};
    return null;
  }
  // Real co-moored vessels share a simulation tile; there is no fictitious
  // berth or offset. Only an intact home port and stationary idle hull qualify.
  function mooredBoat(world,boat){
    if(!boat||boat.hp<=0||boat.stage!=='idle'||boat.mode||!S.isWater(world.map.tiles[boat.p]))return false;
    const camp=S.reportCamp(world,boat.camp);
    return Boolean(camp?.buildings.some(d=>d.type==='dock'&&!d.ruin&&d.p===boat.dock&&d.sea===boat.p));
  }
  function mooredFleet(world,boat){
    if(!mooredBoat(world,boat))return [];
    return world.boats.filter(b=>b.p===boat.p&&mooredBoat(world,b));
  }
  function structureAt(world,p){
    if(!Number.isInteger(p)||p<0||p>=S.WIDTH*S.HEIGHT)return null;
    for(const camp of world.camps)if(camp.project?.p===p)return {kind:'project',camp,building:camp.project,p};
    for(const camp of world.camps){
      const building=camp.buildings.find(b=>b.p===p&&!b.ruin);
      if(building)return {kind:'building',camp,building,p};
    }
    const ruin=world.ruins.find(b=>b.p===p&&b.ruin);
    return ruin?{kind:'ruin',camp:S.reportCamp(world,ruin.formerCamp),building:ruin,p}:null;
  }
  // The crop picture describes the actual remaining stock relative to this
  // plot's capacity. It does not change the real harvest threshold or growth.
  function fieldStage(building){
    const ratio=Math.max(0,Number.isFinite(building.crop)?building.crop:0)/(building.mill!=null?16:22);
    return ratio<.10?0:ratio<.35?1:ratio<.68?2:3;
  }
  function fieldGrowth(building){
    const cap=building.mill!=null?16:22,crop=Math.max(0,Number.isFinite(building.crop)?building.crop:0);
    const ratio=Math.min(1,crop/cap),stage=fieldStage(building);
    return {crop,cap,ratio,stage,label:['湿土','嫩苗','青穗','金麦'][stage]};
  }
  // The gate state is a readout of actual faction passage rules, not a new
  // diplomatic rule. It is empty for projects, ruined or absent structures.
  function gatePassage(world,p){
    const W=S.settlementSim,item=W.fortificationAt(world.map,p);
    if(item?.building.type!=='citygate')return null;
    const blocked=Object.keys(world.tribes).map(Number).filter(id=>W.militaryWallBlocks(world,p,id));
    return {closed:blocked.length>0,blocked,raidersBlocked:W.militaryWallBlocks(world,p,-1)};
  }
  function gateWatchReadout(world,entity){
    if(entity?.kind!=='building'||!entity.camp?.formed||!['watchtower','citygate'].includes(entity.building?.type))return null;
    const {camp,building:b}=entity,W=S.settlementSim,F=root.ShanheWorldConflict;
    const live=x=>x&&!x.ruin&&((x.hp??S.structures[x.type]?.hp)>0)&&camp.buildings.includes(x);
    if(!live(b))return null;
    const tower=b.type==='watchtower';
    if(!tower&&!gatePassage(world,b.p))return null;
    const ring=W.fortificationRing(camp),plan=camp.fortification;
    const gates=plan?ring.filter(q=>plan.gates?.includes(q.p)&&!W.fortificationCorner(camp,q.p)).map(q=>{
      const item=W.fortificationAt(world.map,q.p);
      if(item?.camp!==camp||item.building.type!=='citygate'||!live(item.building))return null;
      const outward=q.axis==='h'?Math.sign(S.yOf(q.p)-S.yOf(camp.p))*S.WIDTH:Math.sign(S.xOf(q.p)-S.xOf(camp.p));
      if(!outward)return null;
      // Sample just the first two actual land centers outside the gate.
      // Do not count a distant isolated bank or water as a guarded land approach.
      const cells=[];
      for(let step=1;step<=2;step++){
        const p=q.p+step*outward;
        if(!validTile(p)||(q.axis==='v'&&S.yOf(p)!==S.yOf(q.p))||
           S.isWater(world.map.tiles[p])||!W.safeWalk(world.map,p))break;
        cells.push(p);
      }
      return {b:item.building,cells};
    }).filter(Boolean):[];
    const links=[];
    function link(t,g){
      if(!live(t)||!g)return;
      const cells=g.cells.filter(p=>F.watchtowerCanCover(world,camp,t,p));
      if(!cells.length)return;
      links.push({p:tower?g.b.p:t.p,type:tower?'citygate':'watchtower',tier:t.tier??1,range:F.watchtowerRange(t),cells,total:g.cells.length});
    }
    if(tower)for(const g of gates)link(b,g);
    else{
      const gate=gates.find(g=>g.b===b);
      if(gate)for(const t of camp.buildings)if(t.type==='watchtower')link(t,gate);
    }
    const recent=tower&&Boolean(F.visual(world)?.effects.some(e=>e.type==='shot'&&e.unit?.building===b&&
      e.unit.camp===camp&&e.unit.faction===camp.tribe&&e.time<=world.warClock&&world.warClock-e.time<1.7));
    return {tower,range:tower?F.watchtowerRange(b):null,links,observedShot:recent};
  }
  function repairReadout(world,unit){
    const W=S.settlementSim,camp=world.camps.find(c=>c.id===unit?.camp);
    const b=W.repairOrderTarget(world,unit,camp);
    if(!b)return null;
    const task=unit.task,site=structureAt(world,b.p);
    if(site?.kind!=='building'||site.camp!==camp||site.building!==b)return null;
    const arrived=unit.p===task.target&&task.cursor>=(task.path?.length??Infinity);
    const active=arrived&&W.repairWorkTarget(world,unit,camp)===b;
    const enRoute=!arrived&&task.cursor<task.path?.length&&task.path.at(-1)===task.target;
    return {p:b.p,type:b.type,camp:camp.id,name:S.structures[b.type]?.name??'城防',hp:b.hp,
      maxHp:S.structures[b.type].hp,arrived,active,stage:active?'现场修缮':arrived?'已到场 · 暂停修缮':enRoute?'在途':'未到场 · 路线待确认'};
  }
  function structureDetails(world,entity){
    const {kind,camp,building:b,p}=entity;
    const spec=S.settlementSim.recipe(b),special=b.type==='granary'&&b.design==='relief-granary',name=b.shipKind!=null?'造船 · '+spec.name:special?'义仓':S.structures[b.type]?.name??'建筑';
    if(kind==='ruin')return {kind,name,p,formerCamp:camp?.id??null,ruinSince:b.ruinSince,tier:b.tier??1};
    const people=S.members(world,camp).filter(u=>u.alive);
    if(kind==='project')return {kind,name,p,tier:b.tier??1,campId:camp.id,repair:!!b.repair,upgrade:!!b.upgradeFrom&&!b.shipKind,shipKind:b.shipKind??null,
      work:spec?.work??null,reliefDesign:special?{patron:S.personAt(world,b.designPatron)??null,cost:spec.cost,stone:spec.stone}:null,progress:b.progress??0,materials:!!b.materials,status:S.settlementSim.projectStatus(world,camp,people)};
    const assigned=people.filter(u=>u.home===p),inside=people.filter(u=>u.insideBuilding===p&&!u.embarked);
    const workerTask=u=>u.task?.target===p&&(
      b.type==='field'&&u.task.type==='gather'&&u.task.field||
      b.type==='workshop'&&u.task.type==='craft'||b.type==='forge'&&u.task.type==='forge'||
      b.type==='mine'&&u.task.type==='gather'&&u.task.kind===S.RESOURCE.iron||
      b.type==='quarry'&&u.task.type==='gather'&&u.task.kind===S.RESOURCE.stone);
    const workers=people.filter(u=>!u.inCombat&&!u.embarked&&!u.attackTarget&&workerTask(u)&&
      (!['craft','forge'].includes(u.task.type)||S.settlementSim.industrySiteAvailable(world,camp,p,u.task.type))).map(u=>({u,present:u.p===p&&u.task.cursor>=u.task.path.length||u.insideBuilding===p}));
    const maxHp=S.structures[b.type]?.hp,warehouse=(camp.storeAt??camp.p)===p;
    const repairers=maxHp?people.filter(u=>u.task?.type==='repair'&&(u.task.wallTarget??u.task.target)===p)
      .map(u=>({u,repair:repairReadout(world,u)})).filter(x=>x.repair?.p===p):[];
    const intactAt=(x,type)=>x?.kind==='building'&&x.camp===camp&&type.includes(x.building.type)&&!x.building.ruin;
    const millSite=b.type==='field'?structureAt(world,b.mill):null;
    const fields=['windmill','granary'].includes(b.type)?camp.buildings.filter(x=>x.type==='field'&&x.mill===p&&!x.ruin&&
      intactAt(structureAt(world,x.p),['field'])).map(x=>({p:x.p,...fieldGrowth(x)})):null;
    const field=b.type==='field'?{...fieldGrowth(b),ready:(b.crop??0)>=(b.mill!=null?5:1),
      mill:intactAt(millSite,['windmill','granary'])?millSite.p:null,
      millRecorded:b.mill!=null,fallowDays:b.fallowDays??0}:null;
    const relief=special?S.settlementSim.reliefGranary(world,camp):null;
    const reliefFlows=relief?.building===b?S.settlementSim.granaryFlows(world).filter(x=>x.camp===camp.id&&x.building===b&&x.p===p).slice(-3).reverse().map(x=>({
      sequence:x.sequence,at:x.at,kind:x.kind,amount:x.amount,before:x.before,after:x.after,actor:x.actor==null?null:S.personAt(world,x.actor)??null})):[];
    const well=b.type==='well'?S.settlementSim.wellFireStatus(world,camp,b):null;
    return {kind,name,p,campId:camp.id,tier:b.tier??1,type:b.type,well,relief:relief?.building===b?relief:null,reliefFlows,hp:Number.isFinite(b.hp)&&maxHp?b.hp:null,maxHp:maxHp??null,
      beds:spec?.beds?S.houseCapacity(world,camp,b):0,assigned,inside,workers,repairers,warehouse,field,
      linkedFields:fields?.length??null,linkedFieldDetails:fields,gate:b.type==='citygate'?gatePassage(world,p):null,
      boats:b.type==='dock'?world.boats.filter(boat=>boat.camp===camp.id&&boat.dock===p&&boat.hp>0):[]};
  }
  // Inventory is read directly from the world; never expose undiscovered
  // iron or decorative objects. Selected visible ore may become exhausted
  // while its panel is open, but empty ore cannot be newly picked.
  function resourceAt(world,p,allowDepleted=false){
    if(!validTile(p))return null;
    const m=world.map,k=m.resource[p],R=S.RESOURCE;
    const stock=m.stock[p],capacity=m.capacity[p];
    if(!Number.isFinite(stock)||!Number.isFinite(capacity))return null;
    if(k===R.stone||k===R.iron||k===R.gold){
      if(k===R.iron&&!world.ironRevealed||!m.deposits.includes(p)||(!allowDepleted&&stock<.65))return null;
      const type=k===R.stone?'stone':k===R.iron?'iron':'gold';
      const name={stone:'石矿',iron:'铁矿',gold:'金矿'}[type];
      return {p,type,name,stock,capacity,state:stock>=.65?'可开采':stock>0?'余量不足':'已采空'};
    }
    if(k===R.food)return {p,type:'food',name:'浆果灌木',stock,capacity,state:stock>=.65?'有浆果':'暂无可采浆果'};
    if(m.tiles[p]===S.T.forest&&!m.road[p]&&!m.burnt?.[p]&&!S.treeAltarContains(world,p)){
      const stage=m.treeStage?.[p]??0;
      if(stage===1||stage===2||k===R.wood){
        const state=stage===2?'嫩苗生长中':stage===1||stock<.65?'树桩再生中':'成树可伐';
        return {p,type:'wood',name:'林木',stock,capacity,state};
      }
    }
    return null;
  }
  root.ShanheObservation={mooredBoat,mooredFleet,gateWatchReadout,repairReadout,gatePassage,invalidateHotspots,resourceAt,structureAt,structureDetails,defenseContact,favoriteDirectory,historySite,fieldGrowth,fieldStage,woodApprenticeship,battleContact,freightRoutes,residentLoad,mapMarkers,hotspots,landingParty,expeditionEnded,sampleSieges,siegeTrend,siegeResolved,siegeTransfer,personChronicle,relatives,eventDestination,newsBatch,newsDestinations,warArchives,warFront,warCampLabel,archiveEvent,relicTraces,relicEvent,royalBooks,royalPersonArchive};
})(globalThis);
