  // Choose the first reachable firing band, then prefer the nearer target within that band.
  // Do not make an archer go round a ridge just to stand closer once a clean shot exists.
  function firingPosition(map,from,target,search) {
    let best=-1,bestSteps=Infinity,bestGap=Infinity,aim=null;
    for(let i=0;i<search.size;i++){
      const p=search.queue[i],steps=search.steps[p];
      if(steps>bestSteps)break; // routes() enqueues tiles in breadth-first order
      if(S.isWater(map.tiles[p]))continue;
      const center=point(p),d=distance(center,target);
      const shift=d>0?Math.min(.35,d)/d:0;
      const edge={x:center.x+(target.x-center.x)*shift,y:center.y+(target.y-center.y)*shift};
      const edgeGap=Math.max(0,d-Math.min(.35,d)-(target.radius??0));
      if(edgeGap>WEAPONS.bow.range || steps===bestSteps && edgeGap>=bestGap)continue;
      if(clearShotLine(map,edge,target)){
        aim=edge;bestGap=edgeGap;
      }else{
        const gap=gapTo(center,target);
        if(steps===bestSteps && gap>=bestGap || !canShoot(map,center,target))continue;
        aim=center;bestGap=gap;
      }
      best=p;bestSteps=steps;
    }
    if(best<0)return null;
    if(best===from || search.previous[best]===from)return aim;
    while(search.previous[best]!==from)best=search.previous[best];
    return point(best);
  }
