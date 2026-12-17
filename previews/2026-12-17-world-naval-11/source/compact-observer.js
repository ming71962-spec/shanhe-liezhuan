(() => {
  'use strict';
  const root=document.querySelector('.sandbox');
  if(!root)return;
  const hud=root.querySelector('.hud'),ticker=root.querySelector('.ticker'),toast=root.querySelector('#toast');
  const menu=root.querySelector('#compact-menu'),news=root.querySelector('#compact-news');
  if(!menu||!news)return;
  const small=matchMedia('(max-width:650px)');
  function set(panel,button,open){
    panel.dataset.open=String(open);
    button.setAttribute('aria-expanded',String(open));
    if(panel===hud)menu.textContent=open?'收起':'更多';
  }
  menu.addEventListener('click',()=>{
    set(hud,menu,hud.dataset.open!=='true');
    set(ticker,news,false);
  });
  news.addEventListener('click',()=>{
    set(ticker,news,ticker.dataset.open!=='true');
    set(hud,menu,false);
  });
  root.querySelectorAll('.quick button,.ticker-actions button').forEach(b=>
    b.addEventListener('click',()=>{
      set(hud,menu,false);set(ticker,news,false);
    }));
  document.addEventListener('pointerdown',(ev)=>{
    if(!small.matches)return;
    const target=ev.target;
    if(!hud.contains(target))set(hud,menu,false);
    if(!ticker.contains(target))set(ticker,news,false);
  });
  document.addEventListener('keydown',(ev)=>{
    if(small.matches&&ev.key==='Escape'){
      const restore=hud.dataset.open==='true'?menu:ticker.dataset.open==='true'?news:null;
      set(hud,menu,false);set(ticker,news,false);restore?.focus({preventScroll:true});
    }
  });
  const updateToast=()=>{
    toast.dataset.expanded='false';
    toast.title=toast.textContent;
    toast.tabIndex=small.matches&&!toast.hidden?0:-1;
  };
  const toggleToast=()=>{if(small.matches&&!toast.hidden)toast.dataset.expanded=String(toast.dataset.expanded!=='true');};
  new MutationObserver(updateToast).observe(toast,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  toast.addEventListener('click',toggleToast);
  toast.addEventListener('keydown',(ev)=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();toggleToast();}});
  small.addEventListener('change',()=>{set(hud,menu,false);set(ticker,news,false);updateToast();});
  updateToast();
})();
