  function chooseTarget(world,camp,army,hostiles) {
    const current=city(world,army.target);
    const retaining=current?.formed && hostiles.includes(current.tribe);
    const boat=transports(world,camp.id);
    // Active crossings are validated by the fleet; never cancel passengers here.
    if(retaining && boat?.mode==='army' && !boat.armyReturning
      && ['approaching','boarding','sailing'].includes(boat.stage))return current;
    const targets=world.camps.filter(other=>other.formed && hostiles.includes(other.tribe));
    const reachable=search(world,camp.p), dock=boat && dockFor(camp,boat);
    if(retaining && reachable.steps[current.p]>=0)return current;
    const naval=dock && reachable.steps[dock.p]>=0 && water(world.map,dock.sea)
      ?search(world,dock.sea,true):null;
    const ranked=[];
    for(const target of targets){
      const steps=reachable.steps[target.p], sea=steps<0 && naval?bestPort(world,target.p,naval):null;
      if(steps<0 && !sea)continue;
      if(retaining && current===target)return current;
      let value=steps>=0?steps:naval.steps[sea.sea]*.72+sea.distance+14;
      if(army.tactic==='flank'){
        value+=(target.army?.soldiers.length??0)*3+siegeTowers(target).length*13;
        if(world.tribes[target.tribe].seat!==target.id)value-=12;
        if(sea)value-=10;
      }else if(army.tactic==='rush' && world.tribes[target.tribe].seat===target.id)value-=9;
      ranked.push([target,value]);
    }
    ranked.sort((a,b)=>a[1]-b[1]||a[0].id-b[0].id);
    army.flankPoint=null;
    return ranked[0]?.[0]??null;
  }
