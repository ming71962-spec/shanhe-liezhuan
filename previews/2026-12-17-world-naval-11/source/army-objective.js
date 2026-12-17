    // A selected force shows its strategic destination, not a promise of a direct path.
    function leavingFront(person) {
      return person?.insideBuilding!=null || person?.task?.type==='withdraw' || person?.task?.type==='flee'
        || Boolean(world.warState?.actors?.['p:'+person?.id]?.retreat);
    }

    function drawArmyObjective(ctx, poses, person, camp) {
      if (!camp?.formed || !camp.army?.soldiers?.length) return;
      const army=camp.army;
      if(person && !army.soldiers.includes(person.id))return;
      if(!['march','besiege'].includes(army.stage))return;
      const captain=S.personAt(world,army.captain),target=S.reportCamp(world,army.target);
      if(!captain?.alive || captain.embarked || !target?.formed || target.tribe===camp.tribe ||
          !root.ShanheKingdoms.enemies(world,camp.tribe,target.tribe))return;
      // Draw from a member still on the field. Selecting a wounded soldier shows no attack line.
      if(person && leavingFront(person))return;
      const anchor=leavingFront(captain) ? army.soldiers.map(id=>S.personAt(world,id))
        .find(u=>u?.alive && !u.embarked && !leavingFront(u) && poses.has(u.id)) : captain;
      if(!anchor)return;
      const pose=poses.get(anchor.id);
      const x=(pose?.x??(S.xOf(anchor.p)+.5))*P, y=(pose?.y??(S.yOf(anchor.p)+.5))*P;
      const tx=(S.xOf(target.p)+.5)*P, ty=(S.yOf(target.p)+.5)*P;
      const len=Math.hypot(tx-x,ty-y);
      if(len<1.9*P)return;
      const dx=(tx-x)/len,dy=(ty-y)/len,bx=tx-dx*P,by=ty-dy*P;
      const color=tribeColor(camp.tribe,world);
      // No overlay in the plain terrain view or while the player is aiming an action.
      ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
      ctx.setLineDash([4,3]);ctx.beginPath();ctx.moveTo(x+dx*5,y+dy*5);ctx.lineTo(bx,by);
      ctx.globalAlpha=.65;ctx.lineWidth=2.4;ctx.strokeStyle='#182720';ctx.stroke();
      ctx.globalAlpha=.88;ctx.lineWidth=1.2;ctx.strokeStyle=color;ctx.stroke();
      ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(bx-dx*5-dy*3,by-dy*5+dx*3);
      ctx.lineTo(bx,by);ctx.lineTo(bx-dx*5+dy*3,by-dy*5-dx*3);ctx.stroke();
      ctx.restore();
    }
