  function reachableSiegeTower(camp,steps){
    return siegeTowers(camp).find(tower=>steps[tower.p]>=0)?.p ?? null;
  }

