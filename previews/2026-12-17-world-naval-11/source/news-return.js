  let newsOrigin=null;
  const newsReturn=$('ticker-return');
  function rememberNewsOrigin(){
    if(newsOrigin)return;
    const {x,y,scale}=view.camera;
    newsOrigin={x,y,scale,selected:selected?{...selected}:null,following};
    newsReturn.hidden=false;
  }
  function resetNewsOrigin(){newsOrigin=null;newsReturn.hidden=true;}
  newsReturn.addEventListener('click',()=>{
    if(!newsOrigin)return;
    const origin=newsOrigin;
    resetNewsOrigin();clearTool();closeInspector();
    Object.assign(view.camera,{x:origin.x,y:origin.y,scale:Math.max(view.camera.fit,origin.scale)});
    view.clampCamera();
    if(origin.selected){
      openInspector(origin.selected.kind,origin.selected.id);
      following=Boolean(selected&&origin.following);
    }
    canvas.focus({preventScroll:true});
  });