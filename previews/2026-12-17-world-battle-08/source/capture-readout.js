  function drawSelectedOccupation(ctx, bar, px, py, scale, place, nearby, leader) {
    if(!bar.active || !bar.attackerName || !bar.defenderName)return false;
    const percent=Math.floor(Math.max(0,Math.min(100,bar.progress)))+'%';
    ctx.font='bold 11px system-ui,sans-serif';
    const headline=bar.attackerName+' → '+bar.defenderName;
    const w=Math.min(170,Math.max(110,Math.ceil(ctx.measureText(headline).width)+20));
    const box=place(px,py-Math.max(34,scale*2),w,35,nearby,true);
    if(!box)return false;
    const left=Math.round(box.x-w/2),top=Math.round(box.y-17);
    leader(box,px,py-8,'#d5b88772');
    pixel(ctx,left,top,w,35,'#182421eb');
    pixel(ctx,left,top,3,35,bar.attacker);
    pixel(ctx,left+w-3,top,3,35,bar.color);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#f4ebd1';ctx.fillText(headline,box.x,top+9,w-13);
    ctx.font='10px system-ui,sans-serif';
    ctx.fillStyle=bar.locked?'#b7e0ea':'#eddbab';
    ctx.fillText(bar.locked?percent+' · 守塔未破':'占城 '+percent,box.x,top+22,w-12);
    pixel(ctx,left+7,top+29,w-14,2,bar.color);
    if(bar.progress>0)pixel(ctx,left+7,top+29,Math.min(w-14,Math.round((w-14)*bar.progress/100)),2,bar.attacker);
    return true;
  }
