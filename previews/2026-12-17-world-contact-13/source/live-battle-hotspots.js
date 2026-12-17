  // A paused world may still hold a combat frame from before the treaty.
  function hotspotActors(world,conflict){
    const view=conflict.visual(world), K=root.ShanheKingdoms, active=new Set();
    const eligible=u=>u?.alive && !u.embarked && u.insideBuilding==null &&
      u.task?.type!=='withdraw' && u.task?.type!=='flee' &&
      !world.warState?.actors?.['p:'+u.id]?.retreat;
    if(!view){
      const fighters=world.units.filter(u=>eligible(u)&&u.inCombat)
        .map(u=>({u,faction:S.reportCamp(world,u.camp)?.tribe}));
      for(const {u,faction} of fighters)if(fighters.some(({u:v,faction:other})=>v!==u &&
        (K.enemies(world,faction,other)||u.attackTarget===v.id||v.attackTarget===u.id) &&
        S.distance(u.p,v.p)<=16))active.add(u.id);
      return active;
    }
    const mark=(a,b)=>{
      const u=a?.person, v=b?.person;
      if(!u?.id || !eligible(u) || !u.inCombat || !b) return;
      const faction=S.reportCamp(world,u.camp)?.tribe;
      const other=v?.id?S.reportCamp(world,v.camp)?.tribe:b.faction;
      if(K.enemies(world,faction,other) ||
        (v?.alive && !v.embarked && (u.attackTarget===v.id || v.attackTarget===u.id)))active.add(u.id);
    };
    for(const actor of view.units)if(actor.hp && actor.contact?.hp)mark(actor,actor.contact);
    for(const event of view.effects)if(event.type==='hit' && world.warClock-event.time<=1){
      mark(event.unit,event.source);mark(event.source,event.unit);
    }
    return active;
  }