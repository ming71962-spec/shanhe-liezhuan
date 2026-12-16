    // Let two allied muster slots pass, rather than pushing head-on forever.
    yieldMuster(unit, movement) {
      const ready=u=>u?.hp && !u.retreat && !u.stun && !u.motion && !u.contact?.hp &&
        u.move?.slot && u.move.camp?.army?.stage==='muster' && Number.isInteger(u.move.goal);
      const goal=movement.goal;
      if(!ready(unit) || movement.target || !goal)return;
      const ux=goal.x-unit.x,uy=goal.y-unit.y,len=Math.hypot(ux,uy);
      if(len<.24)return;
      const dx=ux/len,dy=uy/len,nx=-dy,ny=dx;
      for(const ally of this.neighborsOf(unit)){
        if(ally===unit || !ready(ally) || ally.faction!==unit.faction ||
            ally.move.camp!==unit.move.camp || ally.move.goal===unit.move.goal)continue;
        const bx=ally.x-unit.x,by=ally.y-unit.y,forward=bx*dx+by*dy;
        if(forward<-.08 || forward>.85 || Math.abs(bx*nx+by*ny)>.42)continue;
        const cell=tileOf(ally),next=cell===ally.move.goal?cell:this.flow(ally.move.goal)[cell];
        if(next<0 || !W.safeWalk(this.world.map,next))continue;
        const path=point(next),ax=path.x-ally.x,ay=path.y-ally.y,al=Math.hypot(ax,ay);
        if(al<.24 || (ax*dx+ay*dy)/al>-.85)continue;
        const lane={x:unit.x+nx*.42+dx*.18,y:unit.y+ny*.42+dy*.18};
        if(!this.canMove(unit,lane.x,lane.y) || !this.landBetween(unit,lane))continue;
        const nudge=this.terrainPace(unit)*2.15;
        unit.vx+=nx*nudge;unit.vy+=ny*nudge;
        break;
      }
    }

    // Open a little space beside a friendly already closing on the same opponent.
    // Keep the contact and weapon reach from the regular world combat.
    steer(unit, movement, living) {
      super.steer(unit,movement,living);
      this.yieldMuster(unit,movement);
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
