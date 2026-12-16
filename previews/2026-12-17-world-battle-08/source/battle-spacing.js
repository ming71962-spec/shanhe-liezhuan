    // Open a little space beside a friendly already closing on the same opponent.
    // Keep the contact and weapon reach from the regular world combat.
    steer(unit, movement, living) {
      super.steer(unit,movement,living);
      const target=movement.target;
      if(!target?.hp || target.structure || target.boat || unit.weapon==='bow' ||
          unit.retreat || unit.stun || unit.motion || movement.gap>3.6 ||
          !this.fieldEncounter(unit,target,movement.gap))return;
      const dx=target.x-unit.x,dy=target.y-unit.y,len=Math.hypot(dx,dy);
      if(len<.05)return;
      const ax=dx/len,ay=dy/len,nx=-ay,ny=ax;
      let room=0;
      for(const ally of this.neighborsOf(unit)){
        if(ally===unit || !ally.hp || ally.faction!==unit.faction || ally.retreat ||
            ally.contact!==target || ally.weapon==='bow')continue;
        const x=ally.x-unit.x,y=ally.y-unit.y;
        const forward=x*ax+y*ay, side=x*nx+y*ny;
        if(forward<-.05 || forward>1.45 || Math.abs(side)>=.52 ||
            (Math.abs(forward)<.05 && ally.index>unit.index))continue;
        room=Math.max(room,1-Math.abs(side)/.52);
      }
      if(!room)return;
      const sign=((unit.person?.id ?? unit.index)&1)?-1:1;
      for(const direction of [sign,-sign]){
        const x=unit.x+nx*direction*.65,y=unit.y+ny*direction*.65;
        if(!this.canMove(unit,x,y) || !this.landBetween(unit,{x,y}))continue;
        const shove=1.3*room*direction*this.terrainPace(unit);
        unit.vx+=nx*shove;unit.vy+=ny*shove;
        break;
      }
    }
