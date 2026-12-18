    // Preserve the dispatched return party until the fleet reaches its own dock.
    // Peacetime enlistment can otherwise replace a waiting or already embarked soldier.
    const returningBoat= !mobilized && world.boats.find(boat=>boat.camp===camp.id &&
      boat.mode==='army' && boat.armyReturning &&
      ['approaching','boarding','sailing'].includes(boat.stage));
    if(returningBoat){
      const passengers=new Set(returningBoat.people);
      const returning=people.filter(unit=>unit.alive && unit.camp===camp.id &&
        passengers.has(unit.id) && (unit.militia || unit.embarked===returningBoat.id));
      if(returning.length){
        army.soldiers=returning.map(unit=>unit.id);
        if(!army.soldiers.includes(army.captain))army.captain=army.soldiers[0];
        army.max=Math.max(limit,returning.length);
        return;
      }
    }
