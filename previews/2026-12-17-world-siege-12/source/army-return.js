  function resetEmptyArmy(army) {
    army.soldiers=[];
    army.captain=null;
    army.stage='patrol';
    army.target=null;
    army.flankPoint=null;
    delete army.musterSince;
    delete army.departed;
  }

  function postwarArmyStage(world,camp,army,soldiers) {
    // A settled patrol may legitimately circle the actual military center, not the town center.
    if(army.stage==='patrol')return 'patrol';
    const returning=soldiers.some(unit=>!nearby(world,unit,camp.p,6));
    if(!returning && army.stage==='return'){
      for(const unit of soldiers){
        if(unit.task?.type==='patrol' && !unit.inCombat && !unit.attackTarget)
          W.interrupt(world,unit);
      }
    }
    return returning?'return':'patrol';
  }
