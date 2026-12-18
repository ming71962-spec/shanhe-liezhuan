  function armyAssaultText(world,camp){
    const army=camp.army, stage=army?.stage;
    if(stage!=='march' && stage!=='besiege')return null;
    const target=S.reportCamp(world,army.target);
    if(!target?.formed || !K.enemies(world,camp.tribe,target.tribe))return '待命';
    if(K.armyContestingTarget(world,camp))return '攻城';
    const soldiers=army.soldiers.map(id=>S.personAt(world,id))
      .filter(unit=>unit?.alive && unit.camp===camp.id && !unit.embarked);
    const withdrawing=unit=>unit.task?.type==='withdraw' || unit.task?.type==='flee' ||
      world.warState?.actors?.['p:'+unit.id]?.retreat;
    if(soldiers.length && soldiers.every(withdrawing))return '撤离';
    return stage==='besiege'?'接近城防':null;
  }
