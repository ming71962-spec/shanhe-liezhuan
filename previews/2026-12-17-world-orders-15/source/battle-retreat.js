        // Keep a wounded defender's routed withdrawal instead of overwriting it with flee.
        // A route that is unavailable (or blocked by hunger) still falls through to local evasion.
        if(retreatingNow && !healthyAdult && !unit.attackTarget && !W.withdrawBlocked?.(world,unit,camp)){
          if(unit.task?.type!=='withdraw'){
            const shelter=ruler?sanctuary:W.hasHome(world,unit,camp)?unit.home:null;
            W.orderRetreat(world,unit,camp,shelter);
          }
          if(unit.task?.type==='withdraw'){
            // While still in contact the same battle pursues this actor; afterwards the normal
            // resident task can continue the route, including entering at its actual destination.
            if(savedActor?.wasEngaged && unit.insideBuilding==null)
              missions.set(unit.id,{goal:unit.task.target,camp,assault:false,intercept:true});
            else missions.delete(unit.id);
            continue;
          }
        }