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
        occupationCampId(world,unit.p,centers)===target.id;
    });
  }