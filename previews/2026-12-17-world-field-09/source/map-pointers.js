  // A multi-touch gesture owns its touches until every finger is released.
  const observationTouches=new Map();
  let touchGesture=false;
  const canPinch=()=>!tool&&selectedCard==null&&attackPicker==null;
  function touchGeometry(){
    const [a,b]=observationTouches.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,dist:Math.hypot(a.x-b.x,a.y-b.y)};
  }
  function endMapTouch(event){
    if(event.pointerType!=='touch'||!observationTouches.delete(event.pointerId))return false;
    if(!touchGesture)return false;
    if(!observationTouches.size){touchGesture=false;hover=-1;updateHint();}
    return true;
  }
  canvas.addEventListener('pointerdown',event=>{
    if(event.pointerType==='touch'&&(touchGesture||canPinch()&&(!drag||observationTouches.has(drag.pointer)))){
      observationTouches.set(event.pointerId,local(event));
      if(touchGesture||observationTouches.size>1){
        touchGesture=true;drag=null;following=false;hover=-1;
        canvas.setPointerCapture(event.pointerId);canvas.classList.remove('dragging');updateHint();
        return;
      }
    }
    if(drag||![0,2].includes(event.button))return;
    const point=local(event), p=view.tileAt(point.x,point.y);
    canvas.setPointerCapture(event.pointerId);
    if(event.button===2||space||!tool && selectedCard==null && attackPicker==null){
      drag={ kind:'pan',pointer:event.pointerId,point, moved:false, right:event.button===2||space };
    }else if(terrainTool()){
      drag={ kind:'paint',pointer:event.pointerId,seen:new Set() };paint(p);
    }else if(tool==='magnet'&&p>=0){
      const cells=new Set(B.brush(p,brush)), ids=world.units.filter(unit=>unit.alive&&!unit.embarked&&cells.has(unit.p)).map(unit=>unit.id);
      if(ids.length){
        for(const id of ids){
          const unit=S.personAt(world,id);
          if(unit.insideBuilding!=null)S.settlementSim.interrupt(world,unit);
        }
        grab={ origin:p,ids,...view.atScreen(point.x,point.y) };drag={kind:'magnet',pointer:event.pointerId};
      }
      else toast('画笔内没有居民。');
    }else drag={kind:'click',pointer:event.pointerId};
  });
  canvas.addEventListener('pointermove',event=>{
    const point=local(event);
    if(event.pointerType==='touch'&&observationTouches.has(event.pointerId)){
      const before=touchGesture&&observationTouches.size===2?touchGeometry():null;
      observationTouches.set(event.pointerId,point);
      if(touchGesture){
        if(before&&canPinch()){
          const after=touchGeometry();
          if(before.dist>=4&&after.dist>=4)view.zoom(after.dist/before.dist,after,before);
        }
        return;
      }
    }
    hover=view.tileAt(point.x,point.y);
    if(drag?.pointer===event.pointerId){
      if(drag.kind==='pan'){
        const dx=point.x-drag.point.x,dy=point.y-drag.point.y;
        if(drag.moved||Math.hypot(dx,dy)>3){
          following=false;drag.moved=true;view.camera.x-=dx/view.camera.scale;view.camera.y-=dy/view.camera.scale;view.clampCamera();
          drag.point=point;canvas.classList.add('dragging');
        }
      }else if(drag.kind==='paint')paint(hover);
      else if(drag.kind==='magnet'&&grab)Object.assign(grab,view.atScreen(point.x,point.y));
    }
    updateHint();
  });
  canvas.addEventListener('pointerup',event=>{
    if(endMapTouch(event)||drag?.pointer!==event.pointerId)return;
    const point=local(event),p=view.tileAt(point.x,point.y), active=drag;
    drag=null;canvas.classList.remove('dragging');
    if(active.kind==='pan'&&!active.moved&&!active.right||active.kind==='click')mapClick(p,point);
    else if(active.kind==='magnet'&&grab){
      const result=B.drop(world,grab.ids,grab.origin,p);
      grab=null;if(result.moved){dirty=true;toast('已空投 '+result.moved+' 人'+(result.redirected?'至附近陆地':'')+'。');}
      else toast('未找到安全空投点，居民留在原处。');
    }
  });
  function cancelMapPointer(event){
    if(endMapTouch(event)||drag?.pointer!==event.pointerId)return;
    drag=null;grab=null;canvas.classList.remove('dragging');
  }
  canvas.addEventListener('pointercancel',cancelMapPointer);
  canvas.addEventListener('lostpointercapture',cancelMapPointer);
