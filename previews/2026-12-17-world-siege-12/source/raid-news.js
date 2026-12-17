  const warningRaid=new WeakMap();
  function raidWarningTile(world,event){
    const linked=warningRaid.get(event);
    if(!linked || !world.raids.some(raid=>raid.id===linked.id && raid===linked)
      || linked.ends<=S.dayOf(world))return null;
    const leader=linked.people.find(person=>person.hp>0 && Number.isInteger(person.p)
      && person.p>=0 && person.p<S.WIDTH*S.HEIGHT);
    return leader && leader.p!==event.at?leader.p:null;
  }

