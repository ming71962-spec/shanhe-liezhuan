    function armyObjectiveActor(camp, person, actors) {
      const army=camp.army;
      const eligible=id=>{
        const actor=actors.get(id), unit=actor?.person, move=actor?.move;
        if(actor?.hp>0 && unit?.alive && unit.camp===camp.id && !unit.embarked &&
           !actor.retreat && !leavingFront(unit) && move?.army && move.assault &&
           move.camp===camp && Number.isInteger(move.goal) && move.goal>=0 &&
           move.goal<S.WIDTH*S.HEIGHT)return actor;
        return null;
      };
      if(person)return eligible(person.id);
      return eligible(army.captain) || army.soldiers.map(eligible).find(Boolean);
    }