  // A roster member still counts for recruitment, but not for control while leaving a fight.
  function canContestCity(world,unit) {
    if(unit.embarked || unit.insideBuilding!=null || (!unit.militia && !unit.inCombat) || !adult(world,unit))return false;
    if(unit.task?.type==='withdraw' || unit.task?.type==='flee')return false;
    return !world.warState?.actors?.['p:'+unit.id]?.retreat;
  }