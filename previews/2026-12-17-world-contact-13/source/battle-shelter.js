  // A refuge is a real friendly building, not a residential bed assignment.
  function retreatShelterAt(world,camp,p) {
    if(p==null || !camp || !dryLand(world.map,p) || world.map.fire?.[p])return false;
    const b=buildingIndex(camp).homes.get(p);
    return Boolean(b && ['house','tent','hall','capital'].includes(b.type) && !b.ruin && (b.hp??1)>0);
  }

  function orderRetreat(world,unit,camp,preferred=unit.home) {
    if(!camp)return false;
    if(retreatShelterAt(world,camp,preferred) && order(world,unit,'withdraw',preferred))return true;
    const options=camp.buildings.filter(b=>b.p!==preferred && retreatShelterAt(world,camp,b.p))
      .sort((a,b)=>distance(unit.p,a.p)-distance(unit.p,b.p)||a.p-b.p);
    for(const b of options.slice(0,4))if(order(world,unit,'withdraw',b.p))return true;
    return orderAtCamp(world,unit,'withdraw',camp);
  }

  function insideTaskAt(world,unit,camp,task,p) {
    if(task.type==='withdraw')return task.target===p && retreatShelterAt(world,camp,p);
    return unit.home===p && task.target===p && hasHome(world,unit,camp);
  }


  function shelteringFromBattle(world,unit,camp) {
    const p=unit.insideBuilding;
    return p!=null && unit.p===p && unit.task?.type==='withdraw' &&
      unit.task.target===p && retreatShelterAt(world,camp,p);
  }
