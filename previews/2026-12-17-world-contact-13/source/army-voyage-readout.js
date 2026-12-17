  function armyStageText(world,camp){
    const stage=camp.army?.stage;
    if(stage==='sailing' || stage==='boarding' || stage==='return'){
      const fleet=world.boats.find(boat=>boat.camp===camp.id && boat.mode==='army');
      if(fleet?.armyReturning){
        if(fleet.stage==='sailing')return '返航';
        if(fleet.stage==='approaching' || fleet.stage==='boarding')return '接应归队';
      }
    }
    return ({patrol:'巡逻',muster:'集结',march:'行军',defend:'回防',escort:'护卫施工',besiege:'攻城',boarding:'登船',sailing:'远征',return:'返营'}[stage]??'待命');
  }

