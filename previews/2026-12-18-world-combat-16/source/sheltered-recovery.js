  // An enlisted soldier may recover longer inside an intact friendly shelter.
  // The fallback on open ground keeps its old cap; food and fire can still interrupt.
  function recoveryPlan(world,unit,task,camp){
    const sheltered=unit.militia && task?.type==='withdraw' &&
      unit.insideBuilding===unit.p && task.target===unit.p &&
      retreatShelterAt(world,camp,unit.p) &&
      (!world.laws.hunger || (unit.hungry<1 && camp.store.food>=.2));
    return sheltered ? {cap:72, hp:.65} : {cap:24, hp:.62};
  }
