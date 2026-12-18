  function noteDefenseRetreat(battle,unit,cause){
    const {world}=battle, source=cause?.person, target=unit.person, K=root.ShanheKingdoms;
    if(!source?.alive || target.task?.type!=='withdraw')return;
    const camp=S.reportCamp(world,source.camp), attacker=S.reportCamp(world,target.camp);
    if(!camp?.formed || camp.leader!==source.id || !attacker?.formed ||
       !K.enemies(world,camp.tribe,attacker.tribe))return;
    const record=K.defenseWarRecord(world,camp.tribe,attacker.tribe);
    if(!record)return;
    const message=source.card.name+'守卫'+camp.name+'，迫使'+target.card.name+'负伤撤离。';
    const previous=world.history.find(e=>e.type==='迫退' && e.warRecordId===record.id && e.unit===source.id && e.message===message);
    if(!previous || world.tick-previous.tick>=3*S.DAY)W.log(world,'迫退',message,cause.at,source.id,false,record);
  }
