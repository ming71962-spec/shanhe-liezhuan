  function rivalOccupationPower(world,power,cityTribe,attacker){
    if(!attacker)return 0;
    let strength=0;
    for(const [id,present] of power){
      if(id!==cityTribe && id!==attacker[0] && enemies(world,id,cityTribe)
          && enemies(world,id,attacker[0]))strength+=present;
    }
    return strength;
  }

