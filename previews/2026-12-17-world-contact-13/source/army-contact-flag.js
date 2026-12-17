  // A short on-map readout of a real, local military exchange; not an order or a buff.
  function localArmyContact(world, view, time) {
    const markers = new Map();
    for (const hit of view?.effects ?? []) {
      const age = time-hit.time, a=hit.source, b=hit.unit;
      if (hit.type!=='hit' || age<0 || age>=.85 || !(hit.damage>0) ||
          !a?.person?.id || !b?.person?.id || a.faction===b.faction ||
          !root.ShanheKingdoms.enemies(world,a.faction,b.faction)) continue;
      for (const actor of [a,b]) {
        const person=actor.person;
        if (actor.key!=='p:'+person.id || person.camp!==actor.homeCamp ||
            !person.alive || person.embarked || leavingFront(person)) continue;
        const camp=S.reportCamp(world,person.camp), army=camp?.army;
        if (camp?.tribe!==actor.faction || !army?.soldiers.includes(person.id)) continue;
        const captain=S.personAt(world,army.captain);
        if (!captain?.alive || captain.embarked || leavingFront(captain) ||
            S.distance(captain.p,person.p)>5) continue;
        markers.set(camp.id,true);
      }
    }
    return markers;
  }