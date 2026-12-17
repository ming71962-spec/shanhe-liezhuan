  // A wounded captain stays on the roster. Use the front-line member's
  // position to finish a land flanking order while the captain withdraws.
  function flankReference(world,captain,soldiers,point,target,route){
    if(canContestCity(world,captain))return captain;
    const withdrawing=captain.task?.type==='withdraw'||world.warState?.actors?.['p:'+captain.id]?.retreat;
    if(!withdrawing)return captain;
    let front=null, best=Infinity;
    for(const unit of soldiers){
      if(unit===captain || !unit.alive || unit.attackTarget || unit.guard || unit.expeditionBoat ||
         !canContestCity(world,unit) || route.steps[unit.p]<0)continue;
      const distance=Math.min(S.distance(unit.p,point)-2,S.distance(unit.p,target.p)-4);
      if(distance<best || distance===best && unit.id<front?.id){front=unit;best=distance;}
    }
    return front??captain;
  }