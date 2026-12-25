(function(root){
  'use strict';
  const S=root.Shanhe,B=root.ShanheSandbox,V=root.ShanheView,K=root.ShanheKingdoms,L=root.ShanheLiving;
  const O=root.ShanheObservation;
  const $=id=>document.getElementById(id), canvas=$('map'), minimap=$('minimap'), view=V.create(canvas,minimap), modal=$('dialog');
  const STORAGE='shanhe-liezhuan-v10', LEGACY=['shanhe-liezhuan-m2','shanhe-liezhuan-m1','shanhe-liezhuan-mvp-v2','shanhe-liezhuan-mvp-v1'];
  const scope=document.documentElement.dataset.progressScope;
  const scopedKey=key=>scope?STORAGE+'-'+scope+':'+key:key;
  const browserStorage={
    getItem:key=>localStorage.getItem(scopedKey(key)),
    setItem:(key,value)=>localStorage.setItem(scopedKey(key),value),
    removeItem:key=>localStorage.removeItem(scopedKey(key))
  };
  const progress=root.ShanheBackup.create(S,browserStorage,STORAGE);
  progress.loadLegacyAchievements();
  const SOUND_PREF=STORAGE+'-audio', sound=root.ShanheAudio.create();
  const STEP_MS=600;
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num=n=>Math.floor(Number(n)||0);
  const captureLabel=n=>n>0&&n<1?(n<.1?'<0.1':(Math.floor(n*10)/10).toFixed(1)):String(num(Math.min(100,n)));
  const shortDate=tick=>{
    const day=Math.floor(tick/S.DAY);
    return '第 '+(1+Math.floor(day/S.YEAR))+' 年 · '+(1+day%S.YEAR)+' 日';
  };
  const chronicleDate=tick=>{
    const day=Math.floor(tick/S.DAY);
    return '第 '+(1+Math.floor(day/S.YEAR))+' 年 '+(1+day%S.YEAR)+' 月';
  };
  const rarity=card=>S.cardRank(card)==='SR+'?'SR':S.cardRank(card);
  const terrainNames=['深海','浅滩','草地','森林','山岩','沙滩','草甸','浅海','丘陵'];
  const svgIcon=(path,fill=false)=>'<svg class="ic" viewBox="0 0 16 16" '+(fill?'fill="currentColor"':'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"')+' aria-hidden="true">'+path+'</svg>';
  const flagSvg=id=>{
    const rows=V.realmMark(world,id);
    if(!rows)return svgIcon('<path d="M3.5 2.5v11M3.5 3.5h8.5l-2 3 2 3H3.5"/>');
    const marks=rows.flatMap((row,y)=>[...row].map((v,x)=>v==='1'?'<rect x="'+(4+x)+'" y="'+(4+y)+'" width="1" height="1"/>':'')).join('');
    return '<svg class="ic" viewBox="0 0 14 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="#d5bd8e" d="M2 3h1v9H2z M3 3h7v1H3z"/><path fill="currentColor" d="M3 4h8v4H3z"/><g fill="'+V.markInk+'">'+marks+'</g></svg>';
  };
  const starSvg=filled=>svgIcon('<path d="M8 2.2l1.8 3.6 4 .6-2.9 2.8.7 4L8 11.3 4.4 13.2l.7-4-2.9-2.8 4-.6z"/>',filled);
  const toolGroups={
    land:[
      ['raise',svgIcon('<path d="M2 12.5 6.4 5.2l2.6 4.1 1.6-2.2 3.4 5.4z"/>'),'造陆／抬升','拖动铺画。重复笔触逐级抬升地形。'],
      ['dredge',svgIcon('<path d="M2 6.5c1.5-1.4 3-1.4 4.5 0s3 1.4 4.5 0 3-1.4 3 0M2 10.5c1.5-1.4 3-1.4 4.5 0s3 1.4 4.5 0 3-1.4 3 0"/>'),'挖海／开河','把陆地挖成浅海，再挖可加深。遇水立即熄火。'],
      ['forest',svgIcon('<path d="M8 2.2 4.2 7.2h2.2L3.5 11h9L9.6 7.2h2.2zM8 11v2.8"/>'),'播撒森林','在可通行陆地生成树木与木材。'],
      ['ore',svgIcon('<path d="M8 2.2 13 6.2 11 13H5L3 6.2zM5.6 6.8 8 4.6l2.4 2.2"/>'),'投放矿脉','在陆地增加石矿或铁矿。']
    ],
    civil:[
      ['magnet',svgIcon('<path d="M4.5 3.5v5a3.5 3.5 0 0 0 7 0v-5M3.5 3.5h2.4M10.1 3.5h2.4"/>'),'磁铁抓取','按住抓取范围内居民，拖动到新位置再松开。落到水上会转往适合登陆的岸边。'],
      ['war',svgIcon('<path d="M3 13 12.5 3.5M9.5 3.5h3v3M4.5 9.5 6.5 11.5M13 13 3.5 3.5M6.5 3.5h-3v3M11.5 9.5l-2 2"/>'),'挑拨宣战','依次点击两个不同王国，立即宣战。'],
      ['peace',svgIcon('<path d="M8 2.5c2.6 2 4.5 3.2 4.5 5.8a4.5 4.5 0 0 1-9 0C3.5 5.7 5.4 4.5 8 2.5zM8 6.5v6.5"/>'),'强制和平','点击王国，立即终止与它有关的交战和敌意。'],
      ['revolt',svgIcon('<path d="M3.5 2.5v11M3.5 3.5h9l-2.2 3 2.2 3h-9M9.5 11.5l3 2"/>'),'策反独立','点击任意非首都分城，立即独立并向母国宣战。']
    ],
    sky:[
      ['bless',svgIcon('<path d="M8 2v12M2 8h12M4.3 4.3l7.4 7.4M11.7 4.3l-7.4 7.4"/>'),'赐福疗伤','范围内居民回满生命，短时强化战斗与劳作。'],
      ['thunder',svgIcon('<path d="M9.2 1.8 4 8.6h4L6.8 14.2 12 7.4H8z"/>'),'天雷轰击','范围内高伤、击退并点火。'],
      ['raid',svgIcon('<circle cx="8" cy="6.8" r="3.6"/><path d="M6.6 6.6h.1M9.4 6.6h.1M5.5 12.8l5-2.6M10.5 12.8l-5-2.6"/>'),'投放流寇','在可通行陆地投放一队敌对流寇。'],
      ['rain',svgIcon('<path d="M4.5 9a2.8 2.8 0 0 1 .4-5.6 3.7 3.7 0 0 1 7 .9A2.3 2.3 0 0 1 11.7 9zM5.5 11.4l-.8 2.2M8.4 11.4l-.8 2.2M11.3 11.4l-.8 2.2"/>'),'降雨','按住拖动。熄灭火焰、复绿焦土，并滋润农田和森林。'],
      ['animal',svgIcon('<path d="M4 12.5V8.5l2.2-2.2h3.6L12 4.2v3l1.2 1.4-1.2 1.2v2.7M6.5 10.5v2M9.5 10.5v2"/>'),'投放野兽','在可通行陆地投放野鹿或野狼。']
    ]
  };
  const toolInfo=new Map(Object.values(toolGroups).flat().map(entry=>[entry[0],entry]));
  const lawInfo=[
    ['文明法则',[
      ['reproduction','自然繁衍','居民能成家并生育后代。'],
      ['oldAge','自然老死','居民达到寿命上限后自然逝世。'],
      ['hunger','饥饿','居民消耗粮食，长期缺粮会损失生命。'],
      ['diplomacy','外交与战争','王国自行摩擦、结盟、宣战与和谈。'],
      ['rebellion','城邦叛乱','低忠诚且有守军的分城可以筹备独立。'],
      ['angryVillagers','愤怒村民','城池遇袭时成年平民也会拿起武器参战。'],
      ['expansion','城邦扩张与殖民','允许踏勘、派遣拓荒队、建立分城以及扩张领地。'],
      ['borderStealing','战时边界抢占','允许对交战王国的接壤地块判定抢占资格。'],
      ['armies','常备军团','允许征兵和主动出征。关闭后在外部队返城并逐步解甲。']
    ]],
    ['自然与生态',[
      ['vegetationGrowth','植被与森林生长','树林蔓延，野果与木材恢复，冷却的焦土重新长草。'],
      ['mineralRegen','矿脉再生','石矿或铁矿存量偏低时，山岩旁会形成新矿脉。'],
      ['fireSpread','火焰蔓延','火可以传播并烧毁地块。关闭后明火只在原地衰减。'],
      ['erosion','海岸侵蚀','临海的空闲草地会缓慢变为沙滩。'],
      ['animalSpawn','野生动物繁衍','野鹿与狼可自然繁衍，数量太少时有新兽群迁入。'],
      ['peacefulMonsters','和平野兽','狼只漫游，村民和护卫也不会主动追杀狼。'],
      ['disasters','自然灾祸','荒野偶尔发生雷暴与天火，成熟世界也会出现流寇。']
    ]]
  ];

  let world=loadWorld(), speed=0, accumulator=0, displayPhaseBase=0, lastFrame=null, lastUpdate=0, lastSave=0, toastTimer;
  let dirty=false, tool=null, tab='land', brush=1, oreKind='ore', selectedCard=null, attackPicker=null, warFirst=null;
  let animalKind='deer', audioOn=true, heardBattle=world.warClock;
  const MAP_LAYERS=[['kingdom','王国'],['city','城邦'],['diplomacy','外交'],['terrain','山河']];
  let inspectorRendered=null;
  let selected=null, following=false, hover=-1, mapLayerIndex=0, bounds=true, space=false, drag=null, grab=null, skyEffects=[];
  let modalKind='', historyFilter='all', handRankFilter='ALL', preBookSpeed=0, seen=world.eventSequence??0, lastHotspot=null, lastHotspotBoat=null,lastHotspotRaid=null, watchedSiege=null;
  let watchedVoyage=null,watchedRaid=null,contactWatch=null,historyWatch=null;
  let creatorOpen=false, bookPickId=null, justArrived=null;
  let tickerEvent=null, pendingImport=null, loadNotice='';
  let royalFocus=null;

  function loadWorld(){
    try{
      const live=browserStorage.getItem(STORAGE);
      if(live)return progress.load(live);
      for(const key of LEGACY){
        const old=browserStorage.getItem(key);
        if(!old)continue;
        const data=JSON.parse(old), record=typeof data.world==='string'?data.world:old;
        return progress.load(record);
      }
    }catch{
      return S.create(S.DEFAULT_SEED);
    }
    return S.create(S.DEFAULT_SEED);
  }

  function checkLegacy(){
    try{
      const requested=browserStorage.getItem(STORAGE);
      if(requested){try{progress.decode(requested);}catch{loadNotice='存档结构不兼容，已打开新山河。';}}
      else if(LEGACY.some(key=>browserStorage.getItem(key)))loadNotice='旧版存档结构与本版不同，已打开新山河。旧存档仍保存在原处。';
    }catch{/* Storage may be unavailable in a private context. */}
    if(loadNotice)toast(loadNotice);
  }

  function toast(text){
    $('toast').textContent=text;$('toast').hidden=false;
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2850);
  }
  function save(manual=false){
    try{
      const old=browserStorage.getItem(STORAGE);
      if(loadNotice && old && !browserStorage.getItem(STORAGE+'-backup'))browserStorage.setItem(STORAGE+'-backup',old);
      progress.save(world);dirty=false;
      if(manual)toast('世界已保存在此浏览器。');
      return true;
    }catch{if(manual)toast('浏览器暂时无法写入存档。可用导出保留进度。');return false;}
  }
  // Rate changes may reset the simulation timer, but must not replay the last
  // displayed step. Hold its completed fraction until the next genuine step.
  function displayPhase(){
    if(!speed)return 1;
    const raw=Math.max(0,Math.min(1,accumulator/(STEP_MS/speed)));
    return displayPhaseBase+(1-displayPhaseBase)*raw;
  }
  function changeSpeed(rate,reset=false){
    if(reset || rate!==speed){
      displayPhaseBase=reset?0:displayPhase();
      speed=rate;accumulator=0;lastFrame=null;
    }
    for(const button of document.querySelectorAll('[data-speed]'))button.setAttribute('aria-pressed',String(Number(button.dataset.speed)===rate));
  }
  function clearTool(){
    tool=null;selectedCard=null;bookPickId=null;attackPicker=null;warFirst=null;grab=null;
    if(drag?.kind!=='pan')drag=null;
    setTools();updateHint();
  }
  function observe(){
    creatorOpen=false;clearTool();$('map').focus({preventScroll:true});
  }
  function chooseTab(next){
    creatorOpen=true;tab=next;clearTool();
    if(tab==='cards')renderHand();
  }
  function setTools(){
    $('creator-dock').dataset.open=String(creatorOpen);
    for(const button of document.querySelectorAll('[data-tab]')){
      const open=creatorOpen&&button.dataset.tab===tab;
      button.setAttribute('aria-pressed',String(open));
      button.setAttribute('aria-expanded',String(open));
      button.setAttribute('aria-controls',button.dataset.tab==='cards'?'card-panel':'tool-panel');
    }
    for(const button of document.querySelectorAll('[data-brush]'))button.setAttribute('aria-pressed',String(Number(button.dataset.brush)===brush));
    $('card-panel').hidden=tab!=='cards';
    $('tool-panel').hidden=tab==='cards';
    $('clear-tool').setAttribute('aria-pressed',String(!tool && selectedCard==null && attackPicker==null));
    canvas.classList.toggle('armed',Boolean(tool || selectedCard!=null || attackPicker!=null));
    if(tab!=='cards'){
      $('tool-panel').innerHTML=(toolGroups[tab]??[]).map(([id,icon,name,hint])=>
        '<button type="button" data-tool="'+id+'" aria-pressed="'+(tool===id)+'" title="'+esc(hint)+'"><span class="tool-icon" aria-hidden="true">'+icon+'</span>'+name+'</button>').join('')+
        (tool==='ore'?'<button type="button" id="ore-kind" title="切换石矿和铁矿">矿种 · '+(oreKind==='iron'?'铁矿':'石矿')+'</button>':'')+
        (tool==='animal'?'<button type="button" id="animal-kind" title="切换野鹿和野狼">种类 · '+(animalKind==='wolf'?'野狼':'野鹿')+'</button>':'');
    }
    if(tab==='cards')markHand();
  }
  function markHand(){
    for(const button of $('hand').querySelectorAll('[data-card]'))button.setAttribute('aria-pressed',String(Number(button.dataset.card)===selectedCard));
  }
  function updateHint(){
    const card=world.cards.find(card=>card.id===selectedCard);
    const subject=attackPicker!=null?S.personAt(world,attackPicker):null;
    const text=subject?subject.card.name+' · 选择攻击对象':
      card?card.name+' · 点击陆地投放'+(L.canStart(world)?'（首人落地后不能再双雄开局）':''):
      tool==='war' && warFirst!=null?(S.reportCamp(world,warFirst)?.name??'王国')+' · 选择第二个王国':
      tool?toolInfo.get(tool)[3]:'观察 · 拖动平移，滚轮缩放';
    $('map-hint').textContent=text;
    $('coordinates').textContent=hover<0?'':(S.xOf(hover)+1)+', '+(S.yOf(hover)+1)+' · '+(terrainNames[world.map.tiles[hover]]??'');
  }
  function selectTool(id){
    const next=tool===id?null:id;
    clearTool();
    tool=next;following=false;
    setTools();updateHint();
    if(tool)canvas.focus({preventScroll:true});
  }

  const RANK_ORDER={UR:5,SSR:4,'SR+':3,SR:2,R:1,N:0};
  function renderHand(){
    const hand=$('hand'), oldScroll=hand.scrollLeft;
    const sorted=[...world.cards].sort((a,b)=>(RANK_ORDER[S.cardRank(b)]??0)-(RANK_ORDER[S.cardRank(a)]??0) || b.id-a.id);
    const visible=handRankFilter==='ALL'?sorted:sorted.filter(card=>S.cardRank(card)===handRankFilter);
    hand.innerHTML=visible.map(card=>{
      const rank=S.cardRank(card);
      const reinc=card.reincarnation>=2?' · 第'+card.reincarnation+'轮回':'';
      return '<button type="button" class="rank-'+rarity(card)+'" data-card="'+card.id+'"><canvas width="18" height="18" aria-hidden="true"></canvas><span>'+
        esc(card.name)+'<small>'+rank+reinc+'</small></span></button>';
    }).join('') || '<span class="hand-empty">'+(world.cards.length?'该品阶暂无手牌':'暂无手牌，点击「进入山河史书」抽卡')+'</span>';
    for(const [i,face] of [...hand.querySelectorAll('canvas')].entries())view.face(face,visible[i]);
    hand.scrollLeft=oldScroll;
    $('hand-count').textContent=world.cards.length?'手牌 '+world.cards.length+(handRankFilter==='ALL'?'':'（当前 '+visible.length+'）'):'暂无手牌';
    for(const btn of $('hand-filters').querySelectorAll('[data-rank-filter]'))btn.setAttribute('aria-pressed',String(btn.dataset.rankFilter===handRankFilter));
    markHand();renderTotals();
  }

  function renderTotals(){
    const alive=world.units.filter(unit=>unit.alive);
    const econ=S.ensureEconomy(world);
    const readyPity=Object.values(econ.pityPacks).reduce((sum,n)=>sum+n,0);
    const readyAch=S.getAchievements?.().claimableCount ?? 0;
    const totalReady=readyPity+readyAch;
    $('date').textContent=shortDate(world.tick);
    $('population').textContent=alive.length;
    $('kingdoms').textContent=new Set(world.camps.filter(camp=>camp.formed && world.tribes[camp.tribe]).map(camp=>camp.tribe)).size;
    $('quick-start').hidden=!L.canStart(world);
    const battles=O.hotspots(world).length, battleJump=$('battle-jump');
    battleJump.hidden=battleJump.disabled=!battles;
    battleJump.title=battles?'查看战区（含出征军船，共 '+battles+' 处），重复点击切换':'暂无战区';
    $('coin-badge').textContent=econ.coins.toLocaleString('zh-CN');
    $('jade-badge').textContent=econ.jade.toLocaleString('zh-CN');
    $('ticket-badge').textContent=world.cards.length?world.cards.length+'张':world.tickets+'抽';
    for(const id of ['open-book-hud','open-history-book']){
      const el=$(id);if(!el)continue;
      el.classList.toggle('has-pity',totalReady>0);
      el.dataset.pityCount=totalReady>0?String(totalReady):'';
    }
  }
  function flushAchievements(rewardNote){
    const notices=S.drainAchievementNotices?.() ?? [];
    if(!notices.length){if(rewardNote)toast(rewardNote);return;}
    const sum=notices.reduce((total,n)=>total+n.reward,0);
    const text=notices.length===1
      ?'解锁功业「'+notices[0].name+'」· 史书内可领 +'+notices[0].reward+' 古玉'
      :'解锁 '+notices.length+' 项山河功业（含「'+notices[0].name+'」等），可领 +'+sum+' 古玉';
    toast(rewardNote?rewardNote+' '+text:text);
    renderTotals();
  }
  function flashNews(){
    const {story:update,rewards,hasHorn}=O.newsBatch(world,seen);
    if(update){
      tickerEvent=update;
      $('ticker').hidden=false;
      $('ticker-text').textContent=update.message;
      $('ticker-text').title=update.message;
    }
    if(tickerEvent){
      const target=O.newsDestinations(world,tickerEvent);
      $('ticker-site').hidden=target.site===null;
      $('ticker-person').hidden=!target.person && target.raid===null;
      if(target.raid!==null)$('ticker-person').textContent='看流寇位置';
      else if(target.person)$('ticker-person').textContent=target.person.alive?'追当事人':'看当事人列传';
    }
    const rewardNote=rewards.length>1?'获得 '+rewards.length+' 项里程碑奖励 · '+rewards[0].message:rewards[0]?.message;
    flushAchievements(rewardNote);
    if(hasHorn)sound.play('horn');
    seen=world.eventSequence??seen;
  }

  function openInspector(kind,id){
    watchedVoyage=null;watchedRaid=null;watchedSiege=null;contactWatch=null;historyWatch=null;
    if(selected?.kind!==kind || selected.id!==id){$('inspector').scrollTop=0;unitInsightSelection=null;}
    selected={ kind,id };following=false;renderInspector();
  }
  function closeInspector(){inspectorRendered=null;unitInsightSelection=null;watchedVoyage=null;watchedRaid=null;watchedSiege=null;contactWatch=null;historyWatch=null;selected=null;following=false;$('inspector').hidden=true;}
  const raiderAt=key=>root.ShanheWorldConflict.raiderReadout(world,key);
  const recruitAt=key=>root.ShanheWorldConflict.recruitReadout(world,key);
  const animalAt=id=>world.animals.find(a=>a.id===id);
  const boatAt=id=>world.boats.find(b=>b.id===id&&b.hp>0);
  const boatLabel=boat=>({trade:'商船',fishing:'渔船',transport:boat.mode==='army'?'军船':'运输船'})[boat.kind]??'船只';
  const UNIT_NAV=[['overview','概览','strength','unit-summary'],['battle','战法','sweep','unit-section-battle'],['talent','天赋','talent','unit-section-talent'],['equip','装备','armor','unit-section-equip'],['life','生平','book','unit-section-life']];
  function scrollInspectorTarget(target,align='nearest'){
    if(!target||target.hidden)return;
    const panel=$('inspector'),header=panel.querySelector('header');
    if(panel.hidden||!panel.contains(target))return;
    const rect=target.getBoundingClientRect(),bounds=panel.getBoundingClientRect(),top=header.getBoundingClientRect().bottom+6,bottom=bounds.bottom-6;
    const available=Math.max(1,bottom-top);
    if(align==='start'||rect.top<top||rect.height>available&&rect.bottom>bottom)
      panel.scrollTop+=rect.top-top;
    else if(rect.bottom>bottom)panel.scrollTop+=rect.bottom-bottom;
  }
  function jumpUnitSection(key){
    if(selected?.kind!=='unit')return;
    if(key==='overview'){$('inspector').scrollTop=0;return;}
    const row=UNIT_NAV.find(item=>item[0]===key);
    if(row)scrollInspectorTarget($(row[3]),'start');
  }
  function updateUnitNav(kind){
    const nav=$('unit-inspector-nav');
    nav.hidden=kind!=='unit';
    if(kind==='unit'&&!nav.childElementCount){
      nav.innerHTML=UNIT_NAV.map(([key,label,icon,target])=>'<button type="button" data-unit-section="'+key+'" aria-controls="'+target+'">'+insightIcon(icon)+'<span>'+label+'</span></button>').join('');
    }
  }
  function renderInspector(){
    if(!selected)return;
    const {kind,id}=selected;
    const entity=kind==='unit'?S.personAt(world,id):kind==='animal'?animalAt(id):
      kind==='boat'?boatAt(id):kind==='recruit'?recruitAt(id):kind==='raider'?raiderAt(id):kind==='building'?O.structureAt(world,id):kind==='tree'?S.treeReport(world,Infinity):kind==='ford'?S.fordReport(world):kind==='resource'?O.resourceAt(world,id,true):S.reportCamp(world,id);
    if(!entity){if(kind==='recruit')toast('该召唤部曲已离场');else if(kind==='raider')toast('该流寇已离场');closeInspector();return;}
    $('inspector').hidden=false;
    $('inspector').dataset.entity=kind;
    updateUnitNav(kind);
    $('inspector').toggleAttribute('data-tracking',following && ['unit','boat','recruit','raider'].includes(kind));
    $('inspector-kind').textContent=kind==='unit'?entity.card.name:kind==='animal'?'野生动物':kind==='boat'?boatLabel(entity):kind==='recruit'||kind==='raider'?entity.name:kind==='building'?(entity.building.type==='granary'&&entity.building.design==='relief-granary'?'义仓':S.structures[entity.building.type]?.name??'建筑'):kind==='tree'?'黄金之树':kind==='ford'?'河心渡口':kind==='resource'?entity.name:entity.formed?'王国':'聚落';
    const body=$('inspector-content');
    const next=kind==='unit'?unitDetails(entity):kind==='animal'?animalDetails(entity):
      kind==='boat'?boatDetails(entity):kind==='recruit'?recruitDetails(entity):kind==='raider'?raiderDetails(entity):kind==='building'?buildingDetails(entity):kind==='tree'?treeDetails(entity):kind==='ford'?fordDetails(entity):kind==='resource'?resourceDetails(entity):campDetails(entity);
    // Compare the generated markup, not the browser's normalized HTML.
    // Equivalent attributes can serialize differently; avoid destroying live
    // buttons and focus on every refresh while a paused panel is unchanged.
    const same=inspectorRendered?.world===world&&inspectorRendered.kind===kind&&inspectorRendered.id===id;
    if(same&&inspectorRendered.html===next)return;
    const active=same&&body.contains(document.activeElement)?document.activeElement:null;
    const focusKey=active?.dataset.unitDetail,personFocus=active?.dataset.person,watchFocus=active?.dataset.watchLink,textFocus=active?.textContent;
    inspectorRendered={world,kind,id,html:next};
    const scrollTop=$('inspector').scrollTop;
    body.innerHTML=next;
    $('inspector').scrollTop=scrollTop;
    const face=body.querySelector('canvas');if(face)view.face(face,entity.card);
    if(focusKey)[...body.querySelectorAll('[data-unit-detail]')].find(b=>b.dataset.unitDetail===focusKey)?.focus({preventScroll:true});
    else if(personFocus)[...body.querySelectorAll('button[data-person]')].find(b=>b.dataset.person===personFocus&&b.textContent===textFocus)?.focus({preventScroll:true});
    else if(watchFocus!=null)[...body.querySelectorAll('button[data-watch-link]')].find(b=>b.dataset.watchLink===watchFocus)?.focus({preventScroll:true});
  }
  function stats(values,columns=3){
    return '<div class="inspect-grid"'+(columns===2?' style="grid-template-columns:repeat(2,minmax(0,1fr))"':'')+'>'+values.map(([name,value])=>'<span>'+esc(name)+'<b>'+esc(value)+'</b></span>').join('')+'</div>';
  }
  function recruitDetails(u){
    const weaponNames={sword:'剑',spear:'枪',hammer:'锤',bow:'弓'};
    const icons={sword:'sword',spear:'spear',hammer:'hammer',bow:'archery'};
    const faction=world.tribes[u.faction],realm=faction?K.name(world,u.faction)+'国':'未记录';
    const seconds=v=>Number.isFinite(v)?(Math.ceil(Math.max(0,v)*10)/10)+' 战斗秒':'未记录';
    const fields=[['状态',u.state],['所属阵营',realm],
      ['召唤者',u.ownerName?(u.ownerName+(u.ownerAlive===false?'（已故）':'')):'未记录'],
      ['武器',weaponNames[u.weapon]??u.weapon],['攻击距离',insightNumber(u.range)+' 格']];
    if(u.stamina!=null)fields.push(['战斗体力',insightNumber(u.stamina)+' / '+insightNumber(u.maxStamina)]);
    if(u.damage!=null)fields.push(['当前伤害基值',insightNumber(u.damage)]);
    const target=u.target?'<p class="quiet">当前交战目标 · '+esc(u.target)+'</p>'+
      (u.targetId?'<button type="button" data-person="'+u.targetId+'">查看对手</button>':''):'';
    return '<div data-recruit-detail="'+esc(u.key)+'"><h2>'+insightIcon(u.spirit?'spiritGuard':'summon')+esc(u.name)+'</h2><p class="quiet">'+esc(u.rank)+' · 临时召唤战斗单位</p>'+
      '<div class="insight-vitals recruit-vitals"><div><span>生命</span><b>'+Math.ceil(u.hp)+' / '+u.maxHp+'</b></div><progress class="bar-hp" aria-label="生命" max="'+u.maxHp+'" value="'+Math.max(0,Math.min(u.maxHp,u.hp))+'"></progress>'+
      '<div><span>剩余存在时间</span><b>'+seconds(u.remaining)+'</b></div>'+
      (u.lifetime>0?'<progress class="bar-life" aria-label="剩余存在时间" max="'+u.lifetime+'" value="'+Math.min(u.lifetime,u.remaining)+'"></progress>':'')+'</div>'+stats(fields)+
      '<div class="inspect-actions"><button type="button" data-inspect="follow-recruit" aria-pressed="'+following+'">'+(following?'停止跟随':'跟随部曲')+'</button>'+
      (u.ownerId?'<button type="button" data-person="'+u.ownerId+'">看召唤者 · '+esc(u.ownerName)+'</button>':'')+'</div>'+
      '<section class="inspect-section"><h3>六维与兵种</h3><div class="recruit-attributes">'+S.stats.map((name,i)=>'<div>'+insightIcon(INSIGHT_ATTRS[i][0])+'<span>'+esc(name)+'</span><b>'+insightNumber(u.attrs[i])+'</b></div>').join('')+'</div>'+
      '<p>'+insightIcon(icons[u.weapon])+esc(weaponNames[u.weapon]??u.weapon)+' · '+esc(u.temper.join('、')||'无性格标签')+'</p>'+target+'</section>'+
      '<section class="inspect-section"><h3>召唤设定</h3><p>'+esc(u.spirit?'纸甲灵卫：限时护卫，真实受击，到期或主人不再符合召唤条件后消散。':'集结精锐：名将召来的临时部曲，提供实际作战兵力，存在 '+seconds(u.lifetime)+'，可被敌军击败。')+'</p>'+
      '<p class="quiet">临时战斗单位不计入居民人口，没有独立户籍、成长、婚育或人物列传。</p></section></div>';
  }
  function raiderDetails(u){
    const names={sword:'剑',spear:'枪',hammer:'锤',bow:'弓'},icons={sword:'sword',spear:'spear',hammer:'hammer',bow:'archery'};
    const fields=[['状态',u.state],['流寇队伍','第 '+u.raidId+' 队'],['队伍存活',u.roster.length+' / '+u.total],
      ['袭扰目标',u.campName??'暂无聚落目标'],['武器',names[u.weapon]??u.weapon],['攻击距离',insightNumber(u.range)+' 格']];
    if(u.stamina!=null)fields.push(['战斗体力',insightNumber(u.stamina)+' / '+insightNumber(u.maxStamina)]);
    return '<div data-raider-detail="'+esc(u.key)+'"><h2>'+insightIcon('sword')+esc(u.name)+'</h2><p class="quiet">独立流寇 · 非王国居民</p>'+
      '<div class="insight-vitals recruit-vitals"><div><span>生命</span><b>'+Math.ceil(u.hp)+' / '+u.maxHp+'</b></div><progress class="bar-hp" aria-label="生命" max="'+u.maxHp+'" value="'+Math.max(0,Math.min(u.maxHp,u.hp))+'"></progress></div>'+stats(fields)+
      '<div class="inspect-actions"><button type="button" data-inspect="follow-raider" aria-pressed="'+following+'">'+(following?'停止跟随':'跟随流寇')+'</button></div>'+
      '<section class="inspect-section"><h3>六维与兵种</h3><div class="recruit-attributes">'+S.stats.map((name,i)=>'<div>'+insightIcon(INSIGHT_ATTRS[i][0])+'<span>'+esc(name)+'</span><b>'+insightNumber(u.attrs[i])+'</b></div>').join('')+'</div>'+
      '<p>'+insightIcon(icons[u.weapon])+esc(names[u.weapon]??u.weapon)+' · '+esc(u.temper.join('、')||'无性格标签')+'</p>'+
      (u.target?'<p class="quiet">当前交战目标 · '+esc(u.target)+'</p>'+(u.targetId?'<button type="button" data-person="'+u.targetId+'">查看对手</button>':''):'')+'</section>'+
      '<section class="inspect-section"><h3>同队成员</h3><div class="recruit-roster">'+u.roster.map((v,i)=>'<button type="button" data-raider-key="'+esc(v.key)+'" '+(v.key===u.key?'disabled':'')+'><span>'+esc(v.name)+' '+(i+1)+'</span><small>'+Math.ceil(v.hp)+' / '+v.maxHp+' HP</small></button>').join('')+'</div></section></div>';
  }
  function animalDetails(a){
    const profile=L.animalProfile(world,a);
    const state={graze:'觅食',roam:'巡游',flee:'逃跑',hunt:'捕猎中',raid:'袭击部落'}[a.state];
    return '<h2>'+esc(profile.name)+'</h2>'+stats([
      ['状态',a.hp>0?state:'死亡'],['生命值',Math.ceil(a.hp)+' / '+a.maxHp],
      ['攻击力',a.attack],['移速',profile.speed]
    ])+(a.hp>0?'<button type="button" data-inspect="follow-animal" aria-pressed="'+following+'">跟随</button>':'');
  }
  function resourceDetails(d){
    const text={stone:'岩石聚集处，居民可采集石料。',iron:'岩层中的铁质矿脉，居民可采集铁矿。',gold:'含金矿脉，居民可采集金矿。',food:'浆果随真实资源存量变化，采空后保留灌木。',wood:'林木经过砍伐、树桩和萌发生长。'}[d.type];
    return '<div data-world-resource="'+d.type+'" data-resource-p="'+d.p+'"><h2>'+esc(d.name)+'</h2>'+
      '<p class="quiet">状态 · '+esc(d.state)+'</p>'+stats([['剩余',insightNumber(d.stock)],['容量',insightNumber(d.capacity)],['位置',S.xOf(d.p)+' , '+S.yOf(d.p)]])+
      (d.capacity>0?'<progress aria-label="资源存量" max="'+d.capacity+'" value="'+Math.max(0,Math.min(d.stock,d.capacity))+'"></progress>':'')+
      '<p class="quiet">'+esc(text)+'</p></div>';
  }
  function repairSiteLink(repair){
    if(!repair)return '';
    return '<div class="inspect-social" data-repair-site-summary><p>'+insightIcon('urgentRepair')+' '+esc(repair.name)+' · '+esc(repair.stage)+'</p>'+
      '<p class="quiet">耐久 '+insightNumber(repair.hp)+' / '+repair.maxHp+' · '+S.xOf(repair.p)+', '+S.yOf(repair.p)+'</p>'+
      '<div class="recruit-roster"><button type="button" style="grid-column:1/-1;min-height:48px" data-repair-site="'+repair.p+'" data-repair-camp="'+repair.camp+'" data-repair-type="'+esc(repair.type)+'">查看实际修缮建筑</button></div></div>';
  }
  function dockBoatLinks(boats,title='本码头所属船只'){
    return '<section class="inspect-section" data-dock-fleet><h3>'+esc(title)+'</h3>'+(boats.length?
      '<div class="inspect-actions">'+boats.map(boat=>'<button type="button" data-boat-id="'+boat.id+'">'+
        esc(boatLabel(boat))+' · '+esc(({idle:'在港',sailing:'航行',fishing:'捕鱼',returning:'返航',boarding:'登船',approaching:'接人'})[boat.stage]??'在途')+'</button>').join('')+'</div>':'<p class="quiet">暂无船只。</p>')+'</section>';
  }
  function buildingDetails(entity){
    const d=O.structureDetails(world,entity),camp=entity.camp,b=entity.building;
    const title=d.name+(d.kind==='ruin'?' · 废墟':d.kind==='project'?' · '+(d.repair?'重建中':d.upgrade?'升级中':'在建'):'');
    const campButton=camp?'<button type="button" data-camp="'+camp.id+'">'+(d.kind==='ruin'?'看原属城镇':'看所属城镇')+' · '+esc(camp.name)+'</button>':'';
    const personButtons=(people)=>people.slice(0,6).map(u=>'<button type="button" data-person="'+u.id+'">'+esc(u.card.name)+'</button>').join('')+(people.length>6?'<span class="quiet"> 等 '+people.length+' 人</span>':'');
    const buttonGroup=(people)=>'<div class="inspect-actions">'+personButtons(people)+'</div>';
    const heading='<h2>'+((d.relief||d.reliefDesign)?insightIcon('reliefGranary'):'')+esc(title)+'</h2><div class="inspect-actions">'+campButton+'</div>';
    const patronButton=patron=>patron?'<button type="button" data-person="'+patron.id+'">看设计者 · '+esc(patron.card.name)+'</button>':'';
    const specialProject=d.reliefDesign?'<section class="inspect-section relief-granary-info"><h3>专属建筑原型</h3><p>需木材 '+d.reliefDesign.cost+'、石料 '+d.reliefDesign.stone+' · 未完工不储粮</p>'+patronButton(d.reliefDesign.patron)+'</section>':'';
    const flows=d.reliefFlows??[];
    const flowRows=flows.map(f=>'<li data-granary-flow="'+f.sequence+'" data-flow-kind="'+esc(f.kind)+'" data-flow-amount="'+f.amount+'"><time>'+esc(chronicleDate(f.at))+'</time> · '+
      esc((f.kind==='deposit'?'实际入储 +':'实际开仓 −')+(f.amount<.1?'<0.1':insightNumber(f.amount))+' 份小麦')+
      '<p class="quiet">储备 '+insightNumber(f.before)+' → '+insightNumber(f.after)+' 份</p>'+
      (f.kind==='deposit'&&f.actor?'<button type="button" data-person="'+f.actor.id+'">送粮人 · '+esc(f.actor.card.name)+'</button>':'')+'</li>').join('');
    const reserve=d.relief?'<section class="inspect-section relief-granary-info"><h3>义仓独立储粮</h3><p>'+esc(d.relief.usable?'可用':'暂不可用')+' · '+insightNumber(d.relief.reserve)+' / '+d.relief.capacity+' 份小麦</p>'+
      '<progress aria-label="义仓储粮" max="'+d.relief.capacity+'" value="'+d.relief.reserve+'"></progress><p class="quiet">只有真正运至义仓的小麦，在公共粮充足时留存约三成；公共粮不足1.5日时实际拨出。本仓与本城公共粮分开；毁坏储粮失落。</p>'+patronButton(d.relief.patron)+
      '<h3>近期实际流转</h3>'+(flowRows?'<ol>'+flowRows+'</ol>':'<p class="quiet">近期观察暂无流转记录；现存储粮如实显示，读档不会重播历史。</p>')+'</section>':'';
    if(d.kind==='ruin')return heading+stats([['状态','坍塌残迹'],['原等级',d.tier+' 级'],['成为废墟',Number.isFinite(d.ruinSince)?S.dayOf(world)-d.ruinSince+' 日前':'未记载'],['原属',camp?.name??'未记载']])+'<p class="quiet">已不再提供床位、仓储或生产。</p>';
    if(d.kind==='project'){
      const state=d.status;if(!state)return heading;
      const percent=Math.floor(state.progress*100);
      const ship=d.shipKind&&K.shipRecipe(d.shipKind);
      return heading+stats([['工程状态',state.state],ship?['造船木材',ship.cost+' 份']:['目标等级',d.tier+' 级'],['进度',percent+'%'],['材料',state.delivered?'已到场':state.transport?'在运输':'未到场']])+
        (ship?'<p class="quiet">原有码头仍可使用 · 已下水 '+world.boats.filter(boat=>boat.camp===camp.id&&boat.dock===d.p).length+' 艘 · 本船完工才下水</p>':'')+
        '<progress aria-label="工程进度" max="100" value="'+percent+'"></progress>'+
        (state.shortages.length?'<p class="quiet">尚缺 '+esc(state.shortages.map(x=>x.label+' '+insightNumber(x.amount)).join(' · '))+'</p>':'')+
        specialProject+'<section class="inspect-section"><h3>真实工人</h3><p>现场 '+state.present.length+' 人 · 在途 '+(state.crew.length-state.present.length)+' 人</p>'+buttonGroup(state.crew)+'</section>'+
        (ship?dockBoatLinks(world.boats.filter(b=>b.camp===camp.id&&b.dock===d.p&&b.hp>0)):'');
    }
    const defenseContact=O.defenseContact(world,entity);
    const entries=[['等级',d.tier+' 级'],['状态','已建成']];
    if(defenseContact)entries.push(['建筑生命',Math.ceil(defenseContact.hp)+' / '+defenseContact.maxHp]);
    if(S.settlementSim.fortificationType(d.type)) {
      if(!defenseContact)entries.push(['建筑耐久',Math.ceil(b.hp)+' / '+S.structures[d.type].hp]);
      entries.push(['通行',d.type==='rampart'?'阻隔地面行走':d.gate?d.gate.closed?'对敌国关闭':'对各国开放':'未形成有效城门']);
    }
    else if(d.maxHp!=null)entries.push(['建筑生命',d.hp!=null?Math.ceil(d.hp)+' / '+d.maxHp:'未记录']);
    const gate=d.gate?'<section class="inspect-section" data-gate-passage="'+(d.gate.closed?'closed':'open')+'"><h3>当前城门通行</h3><p>'+
      esc(d.gate.closed?'战时封门 · '+d.gate.blocked.length+' 个敌对国家禁入':'各国居民可通过')+'</p><p class="quiet">'+
      esc('己方与非敌国通行不受门禁影响。'+(d.gate.raidersBlocked?'流寇始终禁入。':''))+'</p>'+
      (d.gate.blocked.length?'<div class="recruit-roster">'+d.gate.blocked.map(id=>'<button type="button" data-gate-realm="'+id+'"><span>'+esc(K.name(world,id))+'</span><small>禁止通行 · 查看其城池</small></button>').join('')+'</div>':'')+'</section>':'';
    const defense=defenseContact?'<section class="inspect-section" data-defense-contact><h3>实际城防接敌</h3><div class="insight-vitals"><div><span>城防耐久</span><b>'+Math.ceil(defenseContact.hp)+' / '+defenseContact.maxHp+'</b></div><progress class="bar-hp" aria-label="城防耐久" max="'+defenseContact.maxHp+'" value="'+defenseContact.hp+'"></progress></div>'+
      '<p>当前锁定本建筑 '+defenseContact.attackers.length+' 人</p><p class="quiet">仅显示实际选中本建筑的敌方战斗单位，靠近不等于命中。</p>'+
      (defenseContact.attackers.length?'<div class="recruit-roster">'+defenseContact.attackers.map(a=>'<button type="button" data-defense-actor="'+esc(a.key)+'"><span>'+esc(a.name)+'</span><small>'+esc(({sword:'剑',spear:'枪',bow:'弓',hammer:'锤'})[a.weapon]??a.weapon)+' · '+Math.ceil(a.hp)+' / '+a.maxHp+' HP</small></button>').join('')+'</div>':'')+'</section>':'';
    const watch=O.gateWatchReadout(world,entity);
    const watchPanel=watch?'<section class="inspect-section" data-gate-watch><h3>'+insightIcon('archery')+' '+(watch.tower?'望楼射界':'外侧警戒')+'</h3>'+
      (watch.tower?stats([['对战斗单位射程',watch.range+' 格'],['可警戒城门',watch.links.length+' 座']],2):stats([['可警戒望楼',watch.links.length+' 座']],2))+
      '<p class="quiet">仅检查现存城门外前两格陆地中心与实际射界，地形和城墙可能遮挡；进入射程不等于必然命中。</p>'+
      (watch.observedShot?'<p class="quiet">本次观察 · 近期真实发箭</p>':'')+
      (watch.links.length?'<div class="recruit-roster">'+watch.links.map(link=>'<button type="button" style="min-height:48px" data-watch-link="'+link.p+'" data-watch-source="'+d.p+'" data-watch-camp="'+camp.id+'"><span>'+esc(watch.tower?'看城门警戒':'看 '+link.tier+' 级望楼')+' · '+S.xOf(link.p)+','+S.yOf(link.p)+'</span><small>可射外侧陆地 '+link.cells.length+'/'+link.total+' 格'+(watch.tower?'':' · '+link.range+' 格射程')+'</small></button>').join('')+'</div>':'<p class="quiet">'+(watch.tower?'暂无可核实的城门外侧射界。':'暂无可核实的望楼警戒。')+'</p>')+'</section>':'';
    const indoors=d.inside.filter(u=>u.alive&&!u.embarked&&u.p===d.p&&u.insideBuilding===d.p);
    if(d.beds)entries.push(['床位',d.assigned.length+' / '+d.beds]);
    if(d.beds||indoors.length)entries.push(['屋内居民',indoors.length+' 人']);
    const indoorRoster=indoors.length?'<section class="inspect-section" data-indoor-roster><h3>当前实际屋内居民</h3><p class="quiet">此名单是当前在建筑内的人，不等于分配住户。</p><div class="inspect-actions">'+
      indoors.map(u=>'<button type="button" data-person="'+u.id+'">'+esc(u.card.name)+' · '+esc(u.task?.type==='withdraw'&&S.settlementSim.shelteringFromBattle(world,u,camp)?'休养':u.home===d.p?'在家':'暂居／工作')+'</button>').join('')+'</div></section>':'';
    if(d.field){
      entries.push(['作物存量',insightNumber(d.field.crop)+' / '+d.field.cap],['长势',d.field.label],['采收',d.field.ready?'可采收':'生长中']);
      if(d.field.fallowDays)entries.push(['休耕',d.field.fallowDays+' 日']);
    }
    if(d.linkedFields!=null)entries.push(['关联农田',d.linkedFields+' 块']);
    const fields=d.linkedFieldDetails?'<section class="inspect-section" data-linked-fields><h3>实际关联农田</h3>'+
      (d.linkedFieldDetails.length?'<p class="quiet">点选田块可定位并看清屋檐后的农田。</p><div class="recruit-roster">'+
        d.linkedFieldDetails.map(f=>'<button type="button" data-farm-link="'+f.p+'"><span>田块 · '+S.xOf(f.p)+', '+S.yOf(f.p)+'</span><small>'+esc(f.label)+' · '+insightNumber(f.crop)+' / '+f.cap+'</small></button>').join('')+'</div>':'<p class="quiet">暂无有效关联田块。</p>')+'</section>':'';
    const well=d.well?'<section class="inspect-section" data-well-fire-status><h3>水井 · 城镇救火</h3>'+
      stats([['火点范围',d.well.radius+' 格'],['居民扑救距离',d.well.normalReach+' → '+d.well.reach+' 格'],['覆盖内实际火点',d.well.fires.length],['实际救火任务',d.well.responders.length+' 人']])+
      '<p class="quiet">本城范围内距井不超过 '+d.well.radius+' 格的合格火点，居民可在实际可达、无岩石阻挡的位置从更远处扑救。水井不自动灭火。</p>'+
      (d.well.fires.length?'<div class="inspect-actions">'+d.well.fires.slice(0,6).map(p=>'<button type="button" data-well-fire="'+p+'">看火点 · '+S.xOf(p)+', '+S.yOf(p)+'</button>').join('')+'</div>':'<p class="quiet">暂无覆盖内火点。</p>')+
      (d.well.responders.length?'<h3>实际救火者</h3>'+buttonGroup(d.well.responders):'')+'</section>':'';
    const repairers=d.repairers?.length?'<section class="inspect-section" data-repair-roster><h3>实际修缮者</h3><p>现场修缮 '+d.repairers.filter(x=>x.repair.active).length+' 人 · 已领任务 '+d.repairers.length+' 人</p><div class="recruit-roster">'+
      d.repairers.map(({u,repair:r})=>'<button type="button" style="min-height:48px" data-repair-worker="'+u.id+'" data-repair-camp="'+r.camp+'" data-repair-type="'+esc(r.type)+'"><span>'+esc(u.card.name)+'</span><small>'+esc(r.stage)+'</small></button>').join('')+'</div></section>':'';
    return heading+stats(entries)+gate+watchPanel+indoorRoster+defense+repairers+reserve+well+fields+
      (d.type==='granary'&&!d.relief?'<section class="inspect-section"><h3>普通粮仓</h3><p class="quiet">普通粮仓的粮食计入本城公共库存，不另设独立储备。'+(d.warehouse?'这里是当前公共入库点。':'查看所属城镇可查公共粮食。')+'</p></section>':'')+
      (d.field?'<progress aria-label="作物存量" max="'+d.field.cap+'" value="'+d.field.crop+'"></progress>'+
        (d.field.mill!=null?'<div class="inspect-actions"><button type="button" data-farm-link="'+d.field.mill+'">看关联农田设施</button></div>':d.field.millRecorded?'<p class="quiet">原关联设施已失效</p>':''):'')+
      (d.beds?'<section class="inspect-section"><h3>实际分配住户</h3>'+ (d.assigned.length?buttonGroup(d.assigned):'<p class="quiet">尚无分配住户。</p>')+'</section>':'')+
      (d.workers.length?'<section class="inspect-section"><h3>真实工作者</h3><p>在岗 '+d.workers.filter(x=>x.present).length+' 人 · 在途 '+d.workers.filter(x=>!x.present).length+' 人</p>'+buttonGroup(d.workers.map(x=>x.u))+'</section>':'')+
      (d.warehouse?'<section class="inspect-section"><h3>本城公共仓</h3><p class="quiet">以下是全城库存，不是独立建筑存量。</p>'+stats([['粮食',insightNumber(camp.store.food)],['木材',insightNumber(camp.store.wood)],['石料',insightNumber(camp.store.stone)],['铁矿',insightNumber(camp.store.iron)]])+'</section>':'')+
      (d.type==='dock'?dockBoatLinks(d.boats):'');
  }
  function boatDetails(boat){
    const camp=S.reportCamp(world,boat.camp),partner=S.reportCamp(world,boat.partner);
    const army=boat.kind==='transport'&&boat.mode==='army';
    const returning=boat.stage==='returning'||army&&(boat.armyReturning||boat.stage==='sailing'&&O.expeditionEnded(world,boat));
    const stage=returning?'返航中':({idle:'港内待命',approaching:'前往登船点',boarding:'等待乘员',sailing:boat.kind==='trade'?'运货途中':boat.kind==='fishing'?'驶往渔场':'航行中',fishing:'正在捕鱼'})[boat.stage]??'航行状态未明';
    const home=camp?.buildings.find(b=>b.type==='dock'&&b.p===boat.dock);
    const destination=returning?home?.p:boat.kind==='trade'&&boat.stage==='sailing'?boat.partnerDock:
      boat.stage==='approaching'||boat.stage==='boarding'?boat.loading?.p:boat.kind==='transport'&&boat.stage==='sailing'?boat.landing?.p:boat.kind==='fishing'&&boat.stage!=='idle'?boat.target:null;
    const valid=p=>Number.isInteger(p)&&p>=0&&p<S.WIDTH*S.HEIGHT;
    const passengers=(boat.passengers??boat.people??[]).map(id=>S.personAt(world,id)).filter(u=>u?.alive&&u.embarked===boat.id);
    const waiting=boat.stage==='boarding'?(boat.passengers??boat.people??[]).filter(id=>S.personAt(world,id)?.alive).length:0;
    const resource={food:'粮食',wood:'木材',stone:'石料',iron:'铁矿',gold:'黄金'};
    const entries=[['状态',stage],['船体生命',Math.ceil(boat.hp)+' / '+boat.maxHp],['本港',camp?.name??'未记录'],['剩余航路',(boat.path?.length??0)+' 格']];
    if(boat.kind==='trade'){
      const cargo=boat.cargo;
      entries.push(['目的港',returning?(camp?.name??'未记录'):partner?.name??'未派航'],
        ['船上货物',cargo&&cargo.amount>0?num(cargo.amount)+' '+(resource[cargo.key]??cargo.key):'空载']);
      if(cargo?.amount>0)entries.push(['货物状态',returning?(boat.tradeSettled?'返程易货 · 尚未入库':'未卸原货 · 返还本港'):'已装船 · 尚未交付']);
    }else if(boat.kind==='fishing'){
      entries.push(['鱼获（未入库）',num(boat.catch??0)]);
    }else{
      entries.push(['任务',army?'军队出征':boat.mode==='colony'?'迁徙定居':'运输'],['实际在船',passengers.length+' 人']);
      if(boat.stage==='boarding')entries.push(['计划登船',waiting+' 人']);
    }
    const coMoored=O.mooredFleet(world,boat);
    return '<h2>'+esc(boatLabel(boat))+' · '+esc(camp?.name??'无记录')+'</h2>'+stats(entries)+
      '<div class="inspect-actions"><button type="button" data-inspect="follow-boat" aria-pressed="'+following+'">'+(following?'停止跟随':'跟随船只')+'</button>'+
      (valid(home?.p)?'<button type="button" data-boat-port="'+home.p+'">看本港</button>':'')+
      (valid(destination)&&destination!==home?.p&&destination!==boat.p?'<button type="button" data-boat-port="'+destination+'">看目的地</button>':'')+'</div>'+
      (coMoored.length>1?dockBoatLinks(coMoored.filter(b=>b!==boat),'同水格停泊 · '+coMoored.length+' 艘'):'')+
      (passengers.length?'<section class="inspect-section"><h3>在船人员</h3>'+passengers.map(u=>'<button type="button" data-person="'+u.id+'">'+esc(u.card.name)+'</button>').join('')+'</section>':'');
  }
  function fordDetails(ford){
    const guards=ford.people??[];
    return '<div data-ford-phase="'+esc(ford.phase)+'"><h2>河心渡口</h2>'+stats([
      ['状态',ford.label],['管辖',ford.owner||'未定'],['实际完成贸易',String(ford.trades??0)+' 次'],
      ...(ford.days!=null?[['剩余期限',ford.days+' 日']]:[])])+
      '<section class="inspect-section"><h3>渡口用途</h3><p>'+esc(ford.status)+'</p><p class="quiet">真实商队从两岸往返。守卫争夺只发生在渡口现场；友好通商与停战不是交战。</p></section>'+
      (ford.stage==='dispute'?'<section class="inspect-section"><h3>现场守卫</h3><p>'+esc(ford.fighting?'实际交锋 '+ford.fighting+' 人':ford.label+' · 当前无实际交锋')+'</p>'+
        (ford.sides.length?stats(ford.sides.map(s=>[s.name,s.arrived+' 人到渡 / '+s.near+' 人近域'])):'')+
        (guards.length?'<p>'+guards.map(u=>'<button type="button" data-person="'+u.id+'">'+esc(u.name+(u.fighting?' · 交锋':u.arrived?' · 到渡':' · 接近'))+'</button>').join(' ')+'</p>':'<p class="quiet">暂无到场守卫。</p>')+
        '<p class="quiet">期限届满时双方仍相持，不会按血量直接判胜。</p></section>':'')+'</div>';
  }
  function treeDetails(tree){
    const contested=tree.contested??tree.presence.length>1;
    const state=tree.open?(tree.paused?'法则暂停':contested?(tree.fighting>0?'实时交战 · 占领暂停':'多方对峙 · 占领暂停'):tree.owner?'单方独占 · 正在计时':'等待护卫抵达'):tree.fruits.some(f=>f.raid?.active)?'树休眠 · 金果争夺':tree.fruits.some(f=>f.carrier!=null)?'果实运输中':'休眠';
    const occupants=tree.presence.reduce((total,side)=>total+side.count,0);
    const claim=tree.open && tree.owner?Math.min(100,Math.floor(tree.occupied/tree.required*100)):0;
    const shares=tree.open?tree.presence.map(side=>[side.name,(side.count/occupants*100).toFixed(1)+'% · '+side.count+' 人']):[];
    const history=tree.fruits.map(f=>{
      const carrier=S.personAt(world,f.carrier),raid=f.raid;
      const report=raid?'<div class="quiet" data-fruit-raid="'+raid.round+'" data-fruit-phase="'+raid.phase+'"><p>'+esc(raid.label+
        (raid.fighting?' · '+raid.fighting+' 名实际交锋护卫':'')+
        (raid.phase==='preparing'?' · '+raid.days+'日后开始':raid.active?' · 余'+raid.days+'日':''))+'</p>'+
        (raid.active?'<p>'+raid.sides.map(side=>esc(side.name+'：'+side.arrived+'人到仓 / '+side.near+'人近域')).join(' · ')+'</p>':'')+
        '<button type="button" data-fruit-site="'+raid.round+'">定位争夺现场</button>'+
        (raid.people.length?'<p>'+raid.people.map(u=>'<button type="button" data-person="'+u.id+'">'+esc(u.name+(u.fighting?' · 交锋':u.arrived?' · 到仓':' · 接近'))+'</button>').join(' ')+'</p>':'')+'</div>':'';
      return '<li>'+esc('第 '+f.round+' 轮 · '+f.winner+' · '+f.status)+report+
        (carrier?.alive?' <button type="button" data-person="'+carrier.id+'">定位护果使者 · '+esc(carrier.card.name)+'</button>':'')+'</li>';
    });
    return '<h2>黄金之树</h2>'+stats([['轮次',tree.round],['状态',state],
      ['占领方',tree.open && tree.owner || '暂无'],['占领进度',claim+'%']])+
      (tree.open?'<section class="inspect-section" data-tree-contact><h3>真实交战</h3><p>'+esc(tree.fighting?'正在接战 '+tree.fighting+' 名护卫':contested?'双方已进圈，尚未形成可达接战':'当前没有敌对护卫实际相遇')+'</p>'+
        '<p class="quiet">只统计当前轮抵达陆地的有效护卫；多方争夺时占领进度冻结。游泳、路上居民、撤离者不计入。</p>'+
        (tree.traveling?.length?'<p>尚在途 · '+tree.traveling.map(item=>esc(item.name)+' '+item.count+' 人').join(' · ')+'</p>':'<p class="quiet">暂无在途护卫。</p>')+'</section>':'')+
      '<section class="inspect-section"><h3>圈内各势力占比</h3>'+
      (shares.length?stats(shares):'<p class="quiet">当前无争夺方。</p>')+'</section>'+
      '<section class="inspect-section"><h3>历届归属</h3>'+
      (history.length?'<ol>'+history.join('')+'</ol>':'<p class="quiet">尚无归属记录。</p>')+'</section>';
  }
  function personChip(person,name,role,kin=false){
    const label=(role?role+' · ':'')+(person?.card.name ?? name);
    if(!person)return '<span>'+esc(label)+' · 人物失载</span>';
    const death=person.alive?'':Number.isFinite(person.diedDay)?' · 卒于'+chronicleDate(person.diedDay*S.DAY):' · 已故';
    return '<button type="button" '+(kin?'data-family-person':'data-person')+'="'+person.id+'">'+esc(label+death)+'</button>';
  }
  function biography(unit){
    const entries=O.personChronicle(world,unit);
    const {parents,children,spouse,siblings,pastPartners,clan,members}=O.relatives(world,unit);
    const rows=entries.map(event=>{
      const text=esc(event.message);
      const site=O.historySite(world,event.sequence,unit.id),child=event.relatedChild?S.personAt(world,event.relatedChild):null;
      return '<li'+(event.sequence!=null?' data-chronicle-entry="'+event.sequence+'"':'')+'><time>'+chronicleDate(event.tick)+' · '+esc(child?'子女出生':event.type)+'</time>'+
        '<p>'+text+'</p>'+(child?'<div class="kin-links">'+personChip(child,null,'看子女',true)+'</div>':'')+(site?'<button type="button" class="chronicle-link" data-history-site="'+site.sequence+'">前往史迹 · '+S.xOf(site.p)+', '+S.yOf(site.p)+'</button>':'')+'</li>';
    });
    const family=(label,people)=>people.length?'<div class="family-row"><span class="family-role">'+esc(label)+'</span><div class="kin-links">'+people.join('')+'</div></div>':'';
    const kin=(person,name,role)=>personChip(person,name,role,true);
    const bond=row=>row.bonded!=null?'<small class="family-date">结亲记录 · '+chronicleDate(row.bonded*S.DAY)+'</small>':'';
    const familyTree=parents.length||spouse||children.length||siblings.length||pastPartners.length||clan?
      '<section class="inspect-section biography" data-family-tree><h3>亲缘与氏族</h3><div class="family-tree">'+
      family('父母',parents.map(({person,name})=>kin(person,name)))+
      '<div class="family-self"><span>本人</span><b>'+esc(unit.card.name)+'</b><small>'+(unit.alive?'在世':'已故')+'</small></div>'+
      (spouse?family(spouse.relation,[kin(spouse.person,'姓名失载')+bond(spouse)]):'')+
      family('子女 · '+children.length+'人',children.map(person=>kin(person)))+
      family('兄弟姐妹 · '+siblings.length+'人',siblings.map(({person,relation})=>kin(person,null,relation)))+
      family('其他结亲记录',pastPartners.map(row=>kin(row.person,'姓名失载')+bond(row)))+
      '</div>'+(clan?'<div class="family-clan"><p>'+esc(clan.name)+'</p>'+family('族中人物',members.map(person=>kin(person,null,person.id===clan.founderId?'立族始祖':'')))+'</div>':'')+'</section>':'';
    return '<section class="inspect-section biography" id="unit-section-life"><h3>生平纪事</h3>'+(rows.length?
      '<ol class="biography-timeline">'+rows.join('')+'</ol>':'<p class="quiet">尚无生平纪事。</p>')+'</section>'+
      familyTree;
  }
  function equipDetails(item){
    const trace=O.relicTraces(world,item);
    const origin=item.origin;
    return '<p>'+esc([item.name,K.materials[item.material],item.quality,'战力 '+item.power,'击杀 '+item.kills].join(' · '))+'</p>'+
      (origin?'<div class="kin-links">'+personChip(S.personAt(world,origin.unit),origin.name,'原主')+'</div>':'')+
      (trace.length?'<p class="quiet">历代持有者</p><ol class="relic-traces">'+trace.map(({owner,person,event})=>
        '<li><time>'+chronicleDate(owner.tick)+'</time><div class="kin-links">'+personChip(person,owner.name)+'</div>'+
        (event?'<button type="button" data-event="'+event.sequence+'" title="'+esc(event.message)+'">授器纪事</button>':'')+'</li>').join('')+'</ol>':'');
  }
  // World inspector uses its own presentation metadata. Card definitions are read-only.
  let unitInsightSelection=null,cityDirectory=null;
  const INSIGHT_ICONS=Object.freeze({
    strength:'M2 13h2v-2l2-2 1 1 1-1-1-1 5-5h2v2l-5 5 1 1-1 1-1-1-2 2v2H2z',
    vitality:'M8 1 14 4v6l-6 5-6-5V4z M8 4v8l3-3V5z',
    agility:'M4 2h5v6l2 2h3v4H2v-4h2z',
    intellect:'M2 3h5l1 1 1-1h5v10H9l-1 1-1-1H2z M4 5v6h3V5z M9 5v6h3V5z',
    gathering:'M2 5 8 2l6 2v3l-4-2-6 9-2-1 6-9-6 2z',
    command:'M3 2h2v13H3z M5 2h9v8H5z',
    brace:'M2 2h12v7l-6 6-6-6z M7 5h2v5H7z',
    sweep:'M1 11l12-9 2 2L5 14H1z M2 4h4v2H2z',
    summon:'M7 1h2v6h5v2H9v6H7V9H2V7h5z M2 11h3v3H2z M11 11h3v3h-3z',
    cannon:'M1 5h10V3h4v6h-4V7H1z M4 10h7v2H4z M3 13h3v2H3z M10 13h3v2h-3z',
    frost:'M8 0l3 5 5 3-5 3-3 5-3-5-5-3 5-3z M8 4v8l4-4z',
    armor:'M2 2h4l2 2 2-2h4l2 5-3 2v6H3V9L0 7z M5 6h6v3H5z',
    talent:'M8 0l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
    wood:'M1 3h8v5H6l-3 7H1l4-8H1z M11 3h3v10h-3z',
    fruit:'M7 1h2v3h4v2H9v2h4v5H8V8h-1v5H2V8h4V6H2V4h5z',
    labor:'M1 2h9v5H7l-3 7H1l4-9H1z M12 9h2v3h-2z',
    house:'M1 7 8 1l7 6h-2v8H3V7z M7 9h3v6H7z',
    irrigation:'M1 2h14v3H1z M3 6h2v7H3z M7 6h2v7H7z M11 6h2v7h-2z M1 14h14v1H1z',
    craft:'M2 2h2v3h3V2h2v3h3V2h2v4l-3 2v2l3 2v2h-2v-1H9v2H7v-2H4v1H2v-2l3-2V8L2 6z M7 7h2v3H7z',
    archery:'M4 1h2l5 5v4l-5 5H4l5-5V6z M2 7h11V5l3 3-3 3V9H2z',
    star:'M8 1l2 5h5l-4 3 2 6-5-4-5 4 2-6-4-3h5z',
    book:'M1 2h6l1 2 1-2h6v13H9l-1-2-1 2H1z M3 5h3v2H3z M10 5h3v2h-3z',
    mask:'M2 3h12v8l-6 4-6-4z M4 6h3v2H4z M9 6h3v2H9z'
  });
  // Original 16px, integer-grid glyphs; no third-party assets.
  const INSIGHT_PIXEL=Object.freeze({
  "lineBreaker":[
    "M1 2h8v4H6v2H4v4H2V7H0V3h1z M10 3h5v6h-1v3h-2v3h-2v-3H8v-2H7V7h2z",
    "M1 2h8v1H1z M4 7h1v4H4z M10 4h3v1h-3z M9 7h2v2h2v1h-3V8H9z"
  ],
  "spiritGuard":[
    "M7 0h2v2H7z M6 3h4v3H6z M5 7h6v5H5z M3 8h2v4H3z M11 8h2v4h-2z M5 13h2v3H5z M9 13h2v3H9z M1 3h3v3H1z M12 3h3v3h-3z",
    "M7 3h2v1H7z M6 7h4v1H6z M7 9h2v2H7z M2 4h1v1H2z M13 4h1v1H13z"
  ],
  "reliefGranary":[
    "M5 2h6v2h2v2h2v2H1V6h2V4h2z M2 8h12v6H2z M3 9v4h2V9z M6 9v5h4V9z M11 9v4h2V9z M3 14h10v1H3z",
    "M5 2h6v1H5z M1 7h14v1H1z M7 10h2v1H7z M7 12h2v1H7z"
  ],
  "freightCrate":[
    "M1 4h2V2h10v2h2v10H1z M3 6v2h4V6z M9 6v2h4V6z M3 10v2h4v-2z M9 10v2h4v-2z",
    "M3 3h10v1H3z M2 5h12v1H2z M7 6h2v7H7z M2 13h12v1H2z"
  ],
  "grainRelief":[
    "M6 1h4v3H8v2h3v2h2v4h1v3H2v-3h1V8h2V6h3V4H6z M6 8h4v1H6z M5 10h6v1H5z M6 12h4v1H6z",
    "M6 1h4v1H6z M5 7h6v1H5z M7 9h2v4H7z"
  ],
  "shelterMedic":[
    "M5 1h6v3h3v11H2V4h3z M6 2v2h4V2z M6 6h4v2h2v3h-2v2H6v-2H4V8h2z",
    "M3 4h10v1H3z M3 13h10v1H3z M7 7h2v5H7z M5 9h6v1H5z"
  ],
  "woodMentor":[
    "M2 2h5v1h2V2h5v11h-5v1H7v-1H2z M4 5h2v1H4z M10 5h2v1h-2z M4 8h2v1H4z M10 8h2v1h-2z",
    "M3 3h3v1H3z M10 3h3v1h-3z M7 4h2v8H7z"
  ],
  "wellRescue":[
    "M5 1h6v1H5z M3 2h10v1H3z M2 3h1v5H2z M13 3h1v5h-1z M3 5h10v1H3z M4 7h8v8H4z M6 8h4v4H6z",
    "M3 2h9v1H3z M5 7h6v1H5z M6 13h4v1H6z"
  ],
  "urgentRepair":[
    "M1 2h10v4H8v2H6v6H3V8H1z M10 8h5v2h-1v5H9v-5h1z",
    "M2 2h8v1H2z M4 9h1v5H4z M11 9h3v1h-3z"
  ],
  "bannerGuard":[
    "M2 1h2v14H2z M4 2h10v7h-2v1H4z M6 4h6v1H6z M8 5h2v3H8z",
    "M4 2h10v1H4z M6 4h6v1H6z M8 5h1v3H8z M2 14h2v1H2z"
  ],
  "loyal": [
    "M3 2h10v3h1v5h-2v2h-2v2H6v-2H4v-2H2V5h1z M5 5v3h2v3h2V8h2V5H9v2H7V5z",
    "M4 3h8v1H4z"
  ],
  "family": [
    "M9 1h3v1h-3z M9 2h3v1h-3z M2 3h3v1h-3z M9 3h3v1h-3z M2 4h3v1h-3z M10 4h1v1h-1z M2 5h3v1h-3z M8 5h5v1h-5z M3 6h1v1h-1z M8 6h5v1h-5z M1 7h5v1h-5z M8 7h5v1h-5z M1 8h5v1h-5z M8 8h5v1h-5z M1 9h5v1h-5z M8 9h5v1h-5z M1 10h5v1h-5z M8 10h5v1h-5z M2 11h2v1h-2z M9 11h3v1h-3z M2 12h2v1h-2z M9 12h1v1h-1z M11 12h1v1h-1z M2 13h2v1h-2z M9 13h1v1h-1z M11 13h1v1h-1z",
    "M9 1h2v1h-2z M2 3h2v1h-2z M8 5h2v1h-2z"
  ],
  "careful": [
    "M3 2h7v2h2v6h-2v2H4v-2H2V4h1z M4 4v6h6V4z M10 11h3v2h2v2h-3v-2h-2z",
    "M5 5h3v1H5z M5 6h1v2H5z"
  ],
  "warlike": [
    "M1 2h3v2h2v2h2v2h2v2h2v2h2v3h-3v-2H9v-2H7V9H5V7H3V5H1z M11 2h4v4h-2v2h-2V6H9V4h2z M2 11h3v2H3v2H1v-3z",
    "M2 3h1v2H2z M12 3h2v1h-2z"
  ],
  "amiable": [
    "M3 2h10v2h2v8h-3v2H4v-2H1V4h2z M4 6h2v2H4z M10 6h2v2h-2z M5 10h6v2H5z",
    "M4 3h8v1H4z"
  ],
  "diligent": [
    "M7 1h2v3h3v2h2v7h-3v2H5v-2H2V6h2V4h3z M7 6h2v4h2v2H7z",
    "M4 6h1v5H4z M6 5h2v1H6z"
  ],
  "curious": [
    "M2 2h12v2h1v7h-3v2H7l-4 2v-3H1V4h1z M5 4h6v2h1v2H9v2H7V7h3V6H5z M7 11h2v1H7z",
    "M3 3h9v1H3z"
  ],
  "endurance": [
    "M1 12h3V8h2V5h2V2h2v3h2v3h2v4h1v2H1z M7 7h2v2h2v2H6V9h1z",
    "M8 3h1v2H8z M5 9h1v2H5z"
  ],
  "optimism": [
    "M7 0h2v3H7z M1 2h2v2H1z M13 2h2v2h-2z M5 4h6v2h2v6h-2v2H5v-2H3V6h2z M0 7h2v2H0z M14 7h2v2h-2z M5 8h2v2H5z M9 8h2v2H9z",
    "M6 5h4v1H6z"
  ],
  "solitude": [
    "M8 1h3v3h2v4h-2v2H8v2H4v-2H2V6h2V3h2v5h2z M1 14h14v1H1z",
    "M9 2h1v2H9z"
  ],
  "frugal": [
    "M5 2h6v2H9v2h3v2h2v5h-2v2H4v-2H2V8h2V6h3V4H5z M6 8h4v5H6z",
    "M4 9h1v3H4z"
  ],
  "generous": [
    "M2 3h5v2h2V3h5v2h1v4h-2v2h-2v2H9v2H7v-2H5v-2H3V9H1V5h1z",
    "M3 5h3v1H3z M3 6h1v2H3z"
  ],
  "brave": [
    "M7 1h2v3h3v2h2v5h-2v2h-2v2H6v-2H4v-2H2V7h2V4h3z M8 6H6v5h4V8H8z",
    "M7 2h1v3H7z"
  ],
  "calm": [
    "M2 5h12v2h-2v3h-2v2H6v-2H4V7H2z M5 14h6v1H5z M5 1h2v2H5z M9 2h2v2H9z",
    "M4 6h8v1H4z"
  ],
  "adventure": [
    "M7 1h2v2h4v2h2v8h-2v2H3v-2H1V5h2V3h4z M11 5 9 9l-4 2 2-4z",
    "M3 5h2v1H3z M3 6h1v3H3z"
  ],
  "tigerSeal": ["M1 2h4v2h6V2h4v4h-1v4h-2v3h-2v2H6v-2H4v-3H2V6H1z M3 6h4v2H3z M9 6h4v2H9z M7 9h2v2H7z M5 12h6v1H5z","M2 3h2v1H2z M6 4h4v1H6z"],
  "hammer": ["M9 1h5v2h2v4h-2v2H9V7H7V3h2z M8 7h3v3H8v2H6v2H3v1H1v-3h2v-2h2V8h3z","M10 2h4v2h-4z"],
  "sword": [
    "M12 0h3v1h-3z M11 1h4v1h-4z M10 2h4v1h-4z M9 3h4v1h-4z M8 4h4v1h-4z M7 5h4v1h-4z M6 6h4v1h-4z M2 7h2v1h-2z M5 7h4v1h-4z M3 8h5v1h-5z M4 9h3v1h-3z M3 10h5v1h-5z M2 11h3v1h-3z M6 11h2v1h-2z M1 12h3v1h-3z M7 12h2v1h-2z M1 13h2v1h-2z",
    "M12 0h2v1h-2z M11 1h2v1h-2z M10 2h2v1h-2z M9 3h2v1h-2z M8 4h2v1h-2z M7 5h2v1h-2z"
  ],
  "sabre": [
    "M10 0h4v1h-4z M9 1h6v1h-6z M9 2h6v1h-6z M8 3h6v1h-6z M7 4h6v1h-6z M6 5h6v1h-6z M5 6h6v1h-6z M4 7h6v1h-6z M3 8h5v1h-5z M2 9h5v1h-5z M1 10h5v1h-5z M2 11h3v1h-3z M3 12h2v1h-2z M2 13h2v1h-2z M1 14h2v1h-2z",
    "M10 0h2v1h-2z M9 1h2v1h-2z M8 3h2v1h-2z M7 4h2v1h-2z M6 5h2v1h-2z"
  ],
  "spear": [
    "M14 0h1v1h-1z M12 1h3v1h-3z M11 2h4v1h-4z M10 3h5v1h-5z M11 4h3v1h-3z M10 5h2v1h-2z M9 6h2v1h-2z M8 7h2v1h-2z M7 8h2v1h-2z M6 9h2v1h-2z M5 10h2v1h-2z M4 11h2v1h-2z M3 12h2v1h-2z M2 13h2v1h-2z M1 14h2v1h-2z",
    "M12 1h2v1h-2z M11 2h2v1h-2z M10 3h2v1h-2z"
  ],
  "halberd": [
    "M7 0h5v1h-5z M14 0h1v1h-1z M7 1h4v1h-4z M13 1h2v1h-2z M7 2h4v1h-4z M12 2h3v1h-3z M8 3h6v1h-6z M9 4h3v1h-3z M8 5h2v1h-2z M7 6h2v1h-2z M6 7h2v1h-2z M5 8h2v1h-2z M4 9h2v1h-2z M3 10h2v1h-2z M2 11h2v1h-2z M1 12h2v1h-2z",
    "M7 0h2v1h-2z M12 2h2v1h-2z"
  ],
  "axe": [
    "M7 0h7v1h-7z M6 1h9v1h-9z M5 2h10v1h-10z M5 3h10v1h-10z M6 4h9v1h-9z M7 5h7v1h-7z M8 6h3v1h-3z M7 7h3v1h-3z M6 8h3v1h-3z M5 9h3v1h-3z M4 10h3v1h-3z M3 11h3v1h-3z M2 12h3v1h-3z M1 13h3v1h-3z M1 14h2v1h-2z",
    "M7 0h2v1h-2z M6 1h2v1h-2z M5 2h2v1h-2z"
  ],
  "emptyWeapon": [
    "M3 2h10v1H3z M2 3h1v10H2z M13 3h1v10h-1z M3 13h10v1H3z M5 7h6v2H5z",
    "M3 3h1v1H3z"
  ],
  "emptyArmor": [
    "M3 2h3l2 2 2-2h3l2 4-3 2v6H4V8L1 6z M4 4 3 6l3 1v5h4V7l3-1-1-2h-1L8 6 5 4z",
    "M6 10h4v1H6z"
  ],
  "orchard": [
    "M6 1h4v2h3v3h2v5h-3v2H9v2H7v-2H3v-2H1V6h2V3h3z M4 5h2v2H4z M10 8h2v2h-2z M6 10h2v2H6z",
    "M6 2h4v1H6z M3 4h2v1H3z"
  ],
  "mastercraft": [
    "M1 2h4v2h2v3H5v3H3v4H1z M9 1h5v2h1v5h-3v2h-2v5H8v-5H6V7h3z",
    "M10 2h3v1h-3z M2 3h2v1H2z"
  ],
  "loom": [
    "M1 1h14v2H1z M2 3h2v11h8V3h2v12H2z M5 4h6v2H5z M5 7h6v2H5z M5 10h6v2H5z",
    "M5 3h1v1H5z M5 6h1v1H5z M5 9h1v1H5z"
  ],
  "architecture": [
    "M1 6 8 1l7 5v2H1z M2 9h3v4H2z M7 9h2v4H7z M11 9h3v4h-3z M1 14h14v1H1z",
    "M5 4h6v1H5z"
  ],
  "canal": [
    "M1 1h5v3H4v3h4v3h5v-3h2v7H8v-2H3V8H1z",
    "M2 2h3v1H2z M5 8h2v1H5z M9 11h4v1H9z"
  ],
  "lone": [
    "M7 1h2v3h5v2h-2v5H9v4H7v-4H4V6H2V4h5z M6 6h4v2H6z",
    "M7 2h1v2H7z"
  ],
  "dodge": [
    "M1 4h6V2l4 4-4 4V8H1z M7 12h5v-2l4 3-4 3v-2H7z",
    "M2 5h4v1H2z"
  ],
  "block": [
    "M2 2h12v8l-6 5-6-5z M4 4v5l4 4 4-4V4z M7 5h2v6H7z",
    "M4 3h8v1H4z"
  ],
  "parry": [
    "M1 13h3v-2H2V9h4V7h2V5h2V3h2V1h3v3h-2v2h-2v2H9v2H7v2H5v3H1z M1 1h4v2h2v2H3V3H1z",
    "M13 2h1v1h-1z M10 5h2v1h-2z"
  ]
});
  const INSIGHT_TRAITS=Object.freeze({
  "忠诚": [
    "loyal",
    "担任君主时，成熟国家的外交紧张度增长少 1；也提高长枪战斗倾向。"
  ],
  "重亲情": [
    "family",
    "闲暇交流时优先探望同城可安全抵达的配偶、父母或子女（10岁以上）；亲属也须闲暇且无战事、饥饿或重伤。实际相聚后共享普通聊天的心情收益，不额外刷资源。"
  ],
  "谨慎": [
    "careful",
    "营造、采矿、制器岗位适性各 +0.8；君主遇非铁矿资源争议时可优先避让。世界战斗中，弓手在原后撤机会内优先选与其他近战敌人间隔更大的安全方向；不增加后撤概率、距离或体力。"
  ],
  "好战": [
    "warlike",
    "君主外交紧张度增长额外 +2；城主性情忠诚评分 -13；倾向冲锋战术。"
  ],
  "随和": [
    "amiable",
    "担任君主时，成熟国家的外交紧张度增长少 1；安全闲暇选择聊天时，优先主动结识可在12步内陆路抵达的非挚友、非家人同城闲暇者。真实相聚后才获得原有聊天收益；无合适人选时照常社交。"
  ],
  "勤勉": [
    "diligent",
    "采集进度乘以 1.07；声望收益乘以 1.08；耕作、伐木、营造、制器、锻造岗位适性各 +0.8。"
  ],
  "好奇": [
    "curious",
    "寻粮、踏勘岗位适性各 +0.8。"
  ],
  "坚忍": [
    "endurance",
    "伐木、采石、采矿岗位适性各 +0.8；提高重武器战斗倾向。"
  ],
  "乐观": [
    "optimism",
    "轻度低落至平和（心情-20～20）且安全闲暇时，原有聊天选择权重增加2；心情15～54时闲逛或交谈也可能哼曲。近期哀伤、饥荒、受伤或战事不触发额外倾向；不直接增加心情或免疫负面事件。"
  ],
  "独处": [
    "solitude",
    "寻粮岗位适性 +0.8；提高弓箭战斗倾向。选择树荫休息时，优先找附近人更少的真实成树；不改变休息时长、收益或工作优先级。"
  ],
  "节俭": [
    "frugal",
    "在城镇吃同样份量的粮食时优先选择浆果，缺少时正常吃其他粮；不优先耗磨面原粮，也不节食或刷出物资。优质餐的额外心情收益按实际食用量计算，安全闲暇且确实让出优质粮时可见心念。远征口粮不受影响。"
  ],
  "宽厚": [
    "generous",
    "担任君主时，成熟国家的外交紧张度增长少 1；普通成年居民在真实木石争议即将冲突时，只有找到本城无争议、可安全陆路抵达且未被占用的同类资源点才会主动改去采集。无替代地点时保留原冲突，不改变国界或战争。"
  ],
  "勇敢": [
    "brave",
    "踏勘岗位适性 +0.8；倾向冲锋战术，并提高剑术战斗倾向。已参战的健康成年近战者，没有贴身威胁、未蓄力且未受手动指令时，会优先接战7格内可直达、确实正在威胁附近本城撤退同伴的敌人；不增加伤害或免伤。"
  ],
  "沉着": [
    "calm",
    "耕作、采石、锻造岗位适性各 +0.8；倾向固守战术，并提高长枪战斗倾向。 已参战且生命不低于65%的成年固定阵位守卫，会克制追赶离阵位2格以上的真正撤退敌人；仍可在有效武器范围反击，不改变伤害和手动指令。"
  ],
  "冒险": [
    "adventure",
    "踏勘岗位适性 +0.8；君主外交紧张度增长额外 +1；城主性情忠诚评分 -10。"
  ]
});
  const INSIGHT_GEAR=Object.freeze({
  "长剑": "sword",
  "战刀": "sabre",
  "长枪": "spear",
  "长戈": "halberd",
  "重斧": "axe",
  "铠甲": "armor"
});
  const INSIGHT_ATTRS=[
    ['strength','力量影响基础攻击伤害、近战武器倾向及部分动作触发。'],
    ['vitality','体质影响生命、体力、护甲和抗击退重量。'],
    ['agility','敏捷影响移动速度、攻击频率、暴击和战斗动作。'],
    ['intellect','智力影响武器倾向、暴击、远射散布及君主治理。'],
    ['gathering','采集影响资源获取、伐木携货量及战斗体力。'],
    ['command','统御影响基础伤害、长矛倾向及君主管理城池的容量。']
  ];
  const INSIGHT_TALENTS=Object.freeze({
    '巧手':['wood','每次伐木携货量增加 0.25，最终上限 4.5。'],
    '识果':['fruit','采集食物时产出倍率额外增加 0.2。'],
    '耐劳':['labor','采集工作进度乘以 1.12。'],
    '巧居':['house','实际入住的木屋增加 1 张床，同屋不重复。'],
    '熟悉物产':['orchard','采集食物时产出倍率额外增加 0.5。'],
    '巧作':['craft','建造工作进度乘以 1.30（百工巧作优先）。'],
    '百工巧作':['mastercraft','建造工作进度乘以 1.65。'],
    '治水营田':['irrigation','在田地采集食物时产出倍率额外增加 0.75。'],
    '营造法度':['architecture','同部落每栋木屋增加 1 张床，最多计入三名携带者。'],
    '纺具改良':['loom','符合条件的本聚落成年人使最早三栋木屋各增加 1 张床。'],
    '渠田传习':['canal','符合条件的本聚落携带者使本地农田长势提升 25%，多人不叠加。'],
    '千古一帝':['star','声望获取乘以 1.5，上限 2000。'],
    '孤军冒进':['lone','缺少附近符合条件的参谋时，生命自然恢复减半。'],
    '善猎':['archery','有猎物且满足条件时，优先安排狩猎。'],
    '霸王之勇':['tigerSeal','大世界近身战斗伤害系数 ×1.20（含近身横扫及普通交手）；远射、反弹箭和狩猎不增加伤害。可能于出生时异禀觉醒。']
  });
  function insightIcon(key){
    const art=Object.hasOwn(INSIGHT_PIXEL,key)?INSIGHT_PIXEL[key]:null;
    const path=art?art[0]:Object.hasOwn(INSIGHT_ICONS,key)?INSIGHT_ICONS[key]:INSIGHT_ICONS.talent;
    return '<svg class="insight-icon" viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" fill-rule="evenodd" d="'+path+'"/>'+(art?'<path fill="#fff0ca" opacity=".52" d="'+art[1]+'"/>':'')+'</svg>';
  }
  const insightNumber=v=>Number.isFinite(v)?String(Math.round(v*10)/10):'—';
  function unitInsight(unit,defense,opponent){
    const card=unit.card,selectedKey=unitInsightSelection?.world===world && unitInsightSelection.id===unit.id?unitInsightSelection.key:null;
    const info=(name,value)=>'<p><span class="quiet">'+esc(name)+'</span> <strong>'+esc(value)+'</strong></p>';
    const group=(id,title,entries,empty,summary='')=>{
      const chosen=entries.find(row=>row.key===selectedKey);
      return '<section class="insight-group insight-'+id+'" id="unit-section-'+id+'"><h3>'+title+'</h3>'+summary+
        (entries.length?'<div class="insight-grid">'+entries.map(row=>{
          const expanded=chosen===row;
          return '<button type="button" class="insight-chip" data-unit-detail="'+esc(row.key)+'" aria-expanded="'+expanded+'" aria-controls="insight-'+id+'-detail">'+insightIcon(row.icon)+'<span class="insight-label">'+esc(row.name)+'</span>'+(row.value!=null?'<b>'+esc(row.value)+'</b>':'')+'</button>';
        }).join('')+'</div>':'<p class="quiet">'+esc(empty)+'</p>')+
        '<div class="insight-detail" id="insight-'+id+'-detail"'+(chosen?'':' hidden')+'>'+(chosen?'<div class="insight-detail-head"><h4>'+insightIcon(chosen.icon)+esc(chosen.name)+'</h4><button type="button" class="insight-detail-close" data-unit-detail-close="'+esc(chosen.key)+'" aria-label="收起'+esc(chosen.name)+'详情">收起</button></div>'+chosen.detail:'')+'</div></section>';
    };
    const attrs=S.stats.map((name,i)=>({key:'attr:'+i,name,icon:INSIGHT_ATTRS[i][0],value:insightNumber(unit.attrs[i]),
      detail:'<p>'+esc(INSIGHT_ATTRS[i][1])+'</p>'+info('当前',insightNumber(unit.attrs[i]))+info('原卡基础',insightNumber(card.base?.[i]))+info('原卡上限',insightNumber(card.caps?.[i]))}));
    const readout=root.ShanheWorldConflict.combatReadout(world,unit);
    const talentEntries=[],seen=new Set();
    for(const value of [...(card.skills??[]),...(Array.isArray(card.talents)?card.talents:[])]){
      const name=typeof value==='string'?value:value?.name;
      if(!name||seen.has(name))continue;
      seen.add(name);
      const mech=Object.hasOwn(INSIGHT_TALENTS,name)?INSIGHT_TALENTS[name]:null;
      const design=typeof value==='object'?[value?.description,value?.desc,value?.text].find(t=>typeof t==='string'&&t.trim()):null;
      const actual=mech && card.skills?.includes(name);
      const description=actual?mech[1]:design?'原卡设定：'+design:(S.talentText?.[name]?'既有档案说明：'+S.talentText[name]+'（当前机制未逐条核实）':'卡牌设定，暂无已核实的独立机制说明。');
      talentEntries.push({key:'talent:'+talentEntries.length,name,icon:mech?.[0]??'talent',
        detail:'<p>'+esc(description)+'</p>'+info('信息来源',actual?'已核实的大世界机制':'人物原卡 / 档案')+(actual&&name==='霸王之勇'?info('当前实战倾向',readout.weapon==='bow'?'弓术 · 远射不享受加成':'近战 · 伤害系数×1.20'):'')});
    }
    const battleEntries=[];
    const camp=S.reportCamp(world,unit.camp);
    const weapons={sword:'剑术',spear:'枪术',hammer:'重锤',bow:'弓术'};
    const weaponIcon={sword:'sword',spear:'spear',hammer:'hammer',bow:'archery'};
    const battleState=!unit.alive?'已离世':unit.embarked?'已登船':unit.insideBuilding!=null?'建筑内':readout.panic==='fleeing'?'临阵脱逃':readout.panic==='regroup'?'溃退待整军':readout.retreat?'撤退休养':readout.stun>0?'受击眩晕':readout.post?.label==='失旗归营'&&!unit.inCombat?'失旗归营':readout.directive==='regroup'?'整军撤离':readout.active?(readout.formationRally?'离队归阵':readout.bowBraced?'稳弓射击':readout.lineBraced?'稳阵交锋':readout.lineFilling?'补位接敌':unit.inCombat?'交战中':'战斗行动中'):'未进入实时战斗';
    const seconds=v=>Math.ceil(v*10)/10+' 秒';
    const meter=readout.active&&readout.stamina!=null?
      '<div class="insight-combat-stamina"><span>战斗体力</span><b>'+insightNumber(readout.stamina)+' / '+insightNumber(readout.maxStamina)+'</b><progress aria-label="战斗体力" max="'+readout.maxStamina+'" value="'+Math.max(0,readout.stamina)+'"></progress></div>':
      '<p class="quiet">未记录实时战斗体力</p>';
    const contactSummary=opponent?'<div class="inspect-social" data-tactical-contact><p class="quiet" data-combat-contact>'+esc(readout.formationRally?'警戒目标 · 正在归阵':opponent.escort?'接战目标 · 援护':opponent.retreating?'交战目标 · 对方撤退中':'交战目标')+' · '+esc(opponent.label)+' · 生命 '+opponent.hp+' / '+opponent.maxHp+'</p>'+
      (opponent.escort?'<p data-tactical-intent="escort">'+insightIcon('brave')+' 本次选敌：援护撤退同伴</p><button type="button" data-person="'+opponent.escort.allyId+'" data-escort-person>看同伴 · '+esc(opponent.escort.allyName)+'</button>':'')+
      '<div class="inspect-observe-actions"><button type="button" data-inspect="combat-contact">'+(readout.formationRally?'查看双方位置':opponent.escort?'看援护现场':'看交锋双方')+'</button>'+
      (opponent.kind?'<button type="button" data-inspect="contact-target" data-contact-key="'+esc(opponent.key)+'">'+esc(({unit:'看对手人物',building:'看被攻击城防',camp:'看敌方城镇',boat:'看敌舰',raider:'看流寇',recruit:'看召唤部曲'})[opponent.kind])+'</button>':'')+'</div></div>':'';
    const refuge=readout.retreatSite,refugeName=refuge?({house:'民居',tent:'帐篷',hall:'主殿',capital:'王城'}[refuge.type]??'建筑'):null;
    const retreatSummary=refuge?'<div class="inspect-social" data-retreat-site><p>'+insightIcon('house')+' '+(refuge.sheltered?'已进入休养地点':'正在撤往休养地点')+' · '+esc(refugeName)+'</p><p class="quiet">'+(refuge.sheltered?'已实际进入完好建筑，按休养规则恢复。':refuge.land?'当前登记的陆路剩 '+refuge.steps+' 步；不必游过河。':'当前路线需要重新确认。')+'</p><button type="button" style="min-height:46px;min-width:44px;width:100%;box-sizing:border-box" data-inspect="retreat-site">查看休养地点</button></div>':'';
    const post=readout.post,uncommanded=post?.label==='失旗归营',homeward=uncommanded||post?.label==='有序归营';
    const postSummary=post?'<div class="inspect-social" data-army-post><p>'+insightIcon('house')+' '+esc(post.label)+' · 距'+(post.open?'进军目标':homeward?'归营位置':'阵位')+' '+insightNumber(post.distance)+' 格</p><p class="quiet">'+(post.open?'保留实际进攻目标；遇敌照常接战。':homeward?(uncommanded?'暂无主将；按实际归营路线行进，途中仅即时自卫。':'按有序撤军军令回营，途中仅即时自卫，不主动追敌。'):post.leash===0?'等候登船，不主动接战':'主动追击范围 '+post.leash+' 格；有效范围内仍能反击')+'</p><button type="button" data-inspect="army-post">'+(post.open?'查看进军目标':homeward?'查看归营位置':'查看实际阵位')+'</button>'+(post.open&&post.captain?'<button type="button" data-person="'+post.captain.id+'">'+(post.captain.id===unit.id?'本军主将':'本军主将 · '+esc(post.captain.name))+'</button>':'')+'</div>':'';
    const directiveNames={advance:'稳步推进',press:'猛攻锋矢',flank:'奇袭绕后',hold:'固守阵地',lastStand:'死战不退',regroup:'有序撤军'};
    const doctrine=readout.directive?'<div class="inspect-social" data-regiment-directive><p>'+insightIcon('brave')+' 军令 · '+esc(directiveNames[readout.directive]??readout.directive)+'</p><p class="quiet">'+
      esc(readout.directive==='regroup'?'军令收拢部队回营整军，途中仅对已在射程的敌人自卫；非临阵脱逃。':readout.resolve==='lastStand'?'奉令坚守：仍可能负伤或战死，不因低生命自动撤退。':'临阵选择受军令、性格、心情及实际指挥官影响。')+'</p></div>':'';
    const morale=readout.panic?'<p class="quiet" data-tactical-morale>军心动摇：已实际脱离交战，暂不计入军阵和占领。</p>':
      readout.moraleShock?'<p class="quiet" data-tactical-morale>'+esc(readout.moraleShock.captain?'目睹主将阵亡，军心受创。':'目睹同袍阵亡，军心受创。')+'</p>':'';
    const activeRecruits=(world.recruits??[]).filter(u=>u.owner==='p:'+unit.id).map(u=>recruitAt(u.key)).filter(Boolean);
    const eliteRecruits=activeRecruits.filter(u=>!u.spirit);
    const sameFaction=(world.recruits??[]).filter(u=>!u.spiritDesign&&u.faction===camp?.tribe&&u.hp>0&&u.expires>world.warClock).length;
    const summonSpec=root.ShanheAbilities.ABILITIES.summon;
    const summonSlots=Math.max(0,Math.min(summonSpec.count-eliteRecruits.length,summonSpec.teamLimit-sameFaction));
    const recruitSummary=activeRecruits.length?'<div class="inspect-social" data-active-recruits><h4>'+insightIcon('summon')+' 在场召唤单位 · '+activeRecruits.length+' 人</h4><p class="quiet">实际在场与剩余战斗秒，点击查看独立详情。</p><div class="recruit-roster">'+activeRecruits.map((u,i)=>
      '<button type="button" data-recruit-key="'+esc(u.key)+'"><span>'+esc(u.name)+' '+(i+1)+'</span><small>'+Math.ceil(u.hp)+'/'+u.maxHp+' HP · '+seconds(u.remaining)+'</small></button>').join('')+'</div></div>':'';
    const battleSummary='<div class="insight-combat-status\" data-combat-state="'+esc(battleState)+'"><div class="insight-combat-top">'+insightIcon(weaponIcon[readout.weapon])+'<span>实战倾向 · '+esc(weapons[readout.weapon])+'</span><b>'+esc(battleState)+'</b></div>'+
      '<p class="quiet">攻击距离 '+insightNumber(readout.range)+' 格（至目标边缘）</p>'+(readout.lineBraced?'<p class="quiet" data-line-braced>军阵接敌：已停止主动追跑，仍会真实受击、闪避与补位。</p>':'')+(readout.bowBraced?'<p class="quiet" data-bow-braced>射界畅通，就地稳弓；近敌逼迫仍可后撤，受击位移照常。</p>':'')+(readout.formationRally?'<p class="quiet" data-formation-rally>远离主将且敌人尚未逼近，正在沿实际可达地面归阵；近敌仍会迎战。</p>':'')+(readout.lineFilling?'<p class="quiet" data-line-filling>正在补向实际未被同袍覆盖的近敌，仍需走到攻击范围。</p>':'')+(readout.weapon==='bow'?'<p class="quiet">近敌且射击冷却中可择安全后撤路线；无通路时不空耗体力。</p>':'')+(unit.alive?meter:'')+morale+'</div>'+doctrine+postSummary+retreatSummary+contactSummary+recruitSummary;
    const defenseStatus=cost=>{
      if(!unit.alive)return '已离世';
      if(!readout.active)return '未入战';
      if(readout.stun>0)return '眩晕中';
      if(readout.actionCooldown>0)return '动作冷却 '+seconds(readout.actionCooldown);
      if(readout.motion>0)return '动作未结束';
      if(readout.stamina==null)return '体力未记录';
      if(readout.stamina<cost)return '体力不足';
      return '等待来袭判定';
    };
    const abilities=root.ShanheAbilities?.ABILITIES??{};
    for(const id of card.abilities??[]){
      const spec=Object.hasOwn(abilities,id)?abilities[id]:null;
      let detail=spec?'<p>'+esc(spec.description)+'</p>':'<p>未登记此能力的机制说明。</p>';
      let state=!spec?'未接入':!unit.alive?'已离世':id==='brace'?'被动抗击退':!unit.legend?'仅名将可发动':'等待触发';
      if(spec){
        if(id==='brace')detail+=info('重量系数','× '+spec.weightFactor)+info('生效方式','战斗属性被动，不消耗体力');
        if(id==='sweep')detail+=info('作用半径',spec.radius+' 格')+info('冷却',spec.cooldown+' 战斗秒')+'<p>范围内须有陆地连通的活敌，且自身未眩晕。</p>';
        if(id==='summon')detail+=info('大世界发动条件','名将与活敌接触；配额及安全陆地落点至少可新增 6 人')+info('冷却',spec.cooldown+' 战斗秒')+info('持续',spec.lifetime+' 战斗秒')+info('本将在场',eliteRecruits.length+' / '+spec.count)+info('同阵营在场',sameFaction+' / '+spec.teamLimit)+info('当前可新增',summonSlots+' 人')+'<p>冷却结束并不意味着立即补兵：至少有6个空位且附近有足够安全陆地才发动，不会无限叠加。失去战斗后临时单位离场。</p>';
        const building=root.ShanheAbilities.DEFENSES[spec.blueprint];
        if(building){
          detail+=info('建筑需求',building.cost.wood+' 木 / '+building.cost.stone+' 石')+info('建筑生命',building.hp)+info('生效方式','名将提供城镇防御建筑蓝图，不是即时战斗动作');
          if(unit.alive&&unit.legend){
            const level=S.tribeOf(world,camp)?.level??0;
            state=!camp?.formed?'尚无城镇':level<3?'需3级势力':camp.project?.type===spec.blueprint?'同类工程在建':
              camp.buildings.some(b=>b.type===spec.blueprint)?'已有同类建筑':
              camp.store.wood<building.cost.wood||camp.store.stone<building.cost.stone?'仓储材料不足':'进入建造候选';
            detail+=info('当前势力等级',level)+info('当前仓储',camp?.formed?insightNumber(camp.store.wood)+' 木 / '+insightNumber(camp.store.stone)+' 石':'—');
          }
        }
        if(spec.cooldown&&unit.alive&&unit.legend){
          const remaining=readout.abilities[id]??0;
          if(remaining>0)state='冷却 '+seconds(remaining);
          else if(!readout.active)state='未入战';
          else if(readout.stun>0)state='眩晕中';
          else if(id==='summon'&&readout.contact===false)state='等待接触敌军';
          else if(id==='summon'&&summonSlots<6)state='当前配额不足';

        }
      }
      detail+=info('状态',state);
      battleEntries.push({key:'ability:'+battleEntries.length,name:spec?.name??id,icon:id,value:state,detail});
    }
    if(defense){
      const row=(key,name,icon,chance,cost,condition)=>({key:'defense:'+key,name,icon,value:defenseStatus(cost),
        detail:info('满足前置条件时概率',Math.round(chance*1000)/10+'%')+info('体力消耗',String(cost))+info('当前状态',defenseStatus(cost))+'<p>'+esc(condition)+'；须未眩晕、动作冷却结束且未处于位移动作。成功后共用0.65战斗秒动作冷却。</p>'});
      battleEntries.push(row('dodge','闪避','dodge',readout.dodge,13,'在弹箭或盾挡未成功时才判定闪避，非每次来袭必定触发'));
      if(defense.block)battleEntries.push(row('block','盾挡','block',defense.block,16,'仅对来袭箭矢判定，且弹箭未成功'));
      if(defense.parry)battleEntries.push(row('parry','弹箭绝技','parry',defense.parry,24,'仅对反弹次数少于2的来袭箭矢判定'));
    }
    if(readout.bannerSupport){
      const support=readout.bannerSupport;
      battleEntries.push({key:'status:banner-guard',name:'护旗援护',icon:'bannerGuard',value:'受援 '+seconds(support.remaining),
        detail:info('援护来源',support.name)+info('剩余窗口',seconds(support.remaining))+info('实际效果','普通近战击退降低45%；伤害与眩晕不变，同类效果不叠加。')});
    }
    // Future role-specific skills are separate from existing executable
    // abilities; a registered design never appears as a usable combat action.
    const kindLabel={single:'单体战斗',summon:'召唤',aura:'群体增益',building:'特殊建筑'};
    const kindIcon={single:'strength',summon:'summon',aura:'star',building:'house'};
    const reserved=(root.ShanheWorldAbilities?.resolve(card)??[]).map(spec=>{
      if(spec.implementation==='line-breaker'){
        const status=readout.lineBreaker;
        const value=!unit.alive?'已离世':!status?.legend?'仅名将可发动':!status.weaponCorrect?'需重锤兵种':
          status.remaining>0?'冷却 '+seconds(status.remaining):!status.active?'待真实接战':
          status.eligible?'待命中稳阵敌人':'条件未满足';
        let detail='<p>'+esc(spec.description)+'</p>'+info('技能类型','单体战斗 · 破阵重击')+
          info('当前状态',value)+info('发动条件','名将持重锤、生命≥35%、体力≥18且真实近战命中在稳阵的敌方士兵。')+
          info('真实效果','目标存活且未触发普通重锤眩晕时，打断其阵势并眩晕0.6战斗秒；不额外增伤。')+
          info('代价与反制','18体力、9战斗秒冷却；闪避、撤退、未接敌、非稳阵、原本眩晕或击杀均不消耗。');
        if(status?.lastTarget)detail+=info('最近真实命中',status.lastTarget.name)+
          (status.lastRemaining>0?info('实际剩余控制',seconds(status.lastRemaining)):'')+
          '<button type="button" data-person="'+status.lastTarget.id+'">查看实际对手</button>';
        return {key:'reserved:'+spec.id,name:spec.name,icon:'lineBreaker',value,detail};
      }
      if(spec.implementation==='spirit-guard'){
        const status=root.ShanheWorldConflict.combatReadout(world,unit).spirit;
        const active=status?.recruits??[];
        const value=!unit.alive?'已离世':active.length?'灵卫在场 '+active.length+'/2':status?.chanting?'正在召唤':
          status?.remaining>0?'冷却 '+seconds(status.remaining):'待真实接战';
        let detail='<p>'+esc(spec.description)+'</p>'+info('技能类型','召唤专长 · 纸甲灵卫')+
          info('当前状态',value)+info('发动条件','实际近敌3.5格、名将未撤退/眩晕、两处安全空位。与原精锐召唤互斥。')+
          info('代价与限制','起手0.35战斗秒；成功消耗24体力、18秒冷却。召来两名44生命的临时灵卫，最多8战斗秒；同阵营最多4名。')+
          info('消散','可以被敌军真实击败；到期、主人离场/死亡/换营或停战后消散，不增加居民人口。');
        if(status?.remaining>0)detail+=info('实际冷却',seconds(status.remaining));
        if(active.length)detail+='<div class="inspect-social" data-spirit-roster>'+active.map((u,i)=>
          '<p>'+esc('灵卫 '+(i+1)+' · '+Math.ceil(u.hp)+'/'+u.maxHp+' HP · 剩余 '+seconds(u.remaining))+'</p>'+
          '<button type="button" data-recruit-key="'+esc(u.key)+'">查看灵卫 '+(i+1)+'</button>').join('')+'</div>';
        return {key:'reserved:'+spec.id,name:spec.name,icon:'spiritGuard',value,detail};
      }
      if(spec.implementation==='relief-granary'){
        const camp=S.reportCamp(world,unit.camp),project=camp?.project,site=camp&&S.settlementSim.reliefGranary(world,camp);
        const ownProject=project?.design==='relief-granary'&&project.designPatron===unit.id;
        const ownSite=site?.building.designPatron===unit.id;
        const eligible=camp&&S.settlementSim.reliefGranaryPatron(world,camp)?.id===unit.id;
        const value=!unit.alive?'已离世':ownSite?'义仓已建成':ownProject?'已规划 · 待完工':eligible?'待合法建设时机':'条件未满足';
        let detail='<p>'+esc(spec.description)+'</p>'+info('技能类型','特殊建筑 · 义仓原型')+info('当前状态',value)+
          info('建造代价','木材12、石料4、真实施工26进度；不得挤占优先民生工程。')+
          info('效果','完工才有独立32份小麦储备；真实运粮且公共粮充足时存约三成，短缺时从实际储备拨粮，建筑毁坏则失落。');
        if(ownSite||ownProject)detail+='<div class="inspect-social relief-granary-info">'+
          (ownSite?info('现存储粮',insightNumber(site.reserve)+' / '+site.capacity):'')+
          '<button type="button" data-building="'+(ownSite?site.building.p:project.p)+'">查看实际义仓</button></div>';
        return {key:'reserved:'+spec.id,name:spec.name,icon:'reliefGranary',value,detail};
      }
      if(spec.implementation==='grain-relief'){
        const state=S.settlementSim.grainReliefStatus(world,unit),trip=state.trip;
        const dest=trip&&S.reportCamp(world,trip.dest),courier=trip&&S.personAt(world,trip.courier);
        const value=!unit.alive?'已离世':trip?.phase??(state.remaining?'冷却 '+state.remaining+' tick':state.eligible?'待合格救荒路线':'条件未满足');
        let detail='<p>'+esc(spec.description)+'</p>'+info('技能类型','治理专长 · 粮道统筹')+
          info('实现状态','大世界已接入 · 独立能力原型')+
          info('实际效果','健康安全城主仅在原有货队可派遣、有真实余粮时，在已有合法候选中优先派往不足一天口粮的低粮友好城镇；不改变迁户优先或新增货队。')+
          info('成本','原货物、行旅口粮和源城储备规则不变；去程须可走安全陆路（允许浅滩），真实装载才开始80世界tick冷却。')+
          info('当前状态',value);
        if(trip&&dest)detail+='<div class="inspect-social" data-relief-trip>'+info('粮队物资',trip.amount+' 份粮 · '+trip.phase)+
          '<button type="button" data-camp="'+dest.id+'">看目的地 · '+esc(dest.name)+'</button>'+
          (courier?'<button type="button" data-person="'+courier.id+'">看实际运粮者 · '+esc(courier.card.name)+'</button>':'')+'</div>';
        return {key:'reserved:'+spec.id,name:spec.name,icon:'grainRelief',value,detail};
      }
      if(spec.implementation==='shelter-medic'){
        const status=S.settlementSim.shelterCareStatus(world,unit),event=status.event;
        const patient=S.personAt(world,status.patient??event?.patient);
        let detail='<p>'+esc(spec.description)+'</p>'+info('技能类型','战后照护 · 单体专长')+
          info('实现状态','大世界已接入 · 独立能力原型')+
          info('实际效果','健康成年非首领名将在安全且粮食充足时，选择本城已在完好建筑内撤退休养的伤兵，步行抵达门前8步内的安全格，连续照护3次进度后额外恢复至多4.8生命，不超过65%生命。')+
          info('照护口粮','实际额外恢复每1.6生命消耗0.2粮，最多0.6；须留至少2天基础口粮储备。')+
          info('冷却','医生与伤员各24世界tick；不改变正常恢复、撤退条件或战斗伤害。');
        const state=!unit.alive?'已离世':event?'刚完成照护':status.stage??(status.remaining?'冷却 '+status.remaining+' tick':status.eligible?'待寻伤员':'条件未满足');
        detail+=info('当前状态',state);
        if(patient)detail+='<div class="inspect-social" data-care-patient><p>'+esc(event?'实际获照护者':'当前照护对象')+'</p><button type="button" data-person="'+patient.id+'">'+esc(patient.card.name)+'</button></div>';
        if(status.stage)detail+=info('实际进度',status.stage==='在途'?'正在步行':status.progress+'/3')+
          '<button data-inspect="care-site" type="button" class="insight-detail-close">查看照护地点</button>';
        if(event)detail+=info('本次额外恢复',insightNumber(event.delta)+' HP')+info('实际耗粮',insightNumber(event.cost));
        return {key:'reserved:'+spec.id,name:spec.name,icon:'shelterMedic',value:state,detail};
      }

      const timeUnit=spec.clock==='battle-seconds'?' 战斗秒':' 世界 tick';
      const banner=spec.implementation==='banner-guard',repair=spec.implementation==='urgent-repair',rescue=spec.implementation==='well-rescue',mentor=spec.implementation==='wood-mentor',implemented=banner||repair||rescue||mentor;
      const clock=repair||rescue||mentor?world.tick:world.warClock, ready=repair||rescue||mentor?unit.brainCooldowns??{}:unit.abilityReady??{};
      const repairState=repair?S.settlementSim.repairSpecialty(world,unit):null;
      const rescueState=rescue?S.settlementSim.rescueSpecialty(world,unit):null;
      const mentorState=mentor?S.settlementSim.woodMentorStatus(world,unit):null;
      const cooldown=Math.max(0,(ready[spec.id]??0)-clock);
      let detail='<p>'+esc(spec.description)+'</p>'+info('技能类型',mentor?'传艺专长':rescue?'救灾专长':repair?'营造专长':kindLabel[spec.kind])+info('实现状态',mentor?'大世界已接入 · 伐木传艺':rescue?'大世界已接入 · 水井连扑':repair?'大世界已接入 · 城防抢修':banner?'大世界已接入 · 名将战斗自动触发':'设计预留 · 尚未接入');
      if(banner)detail+=info('实际效果','交战中至少2名同阵营陆路友军在4格内，消耗20体力，3秒内最多4名近邻友军的普通近战击退降低45%，不减伤、不抵消眩晕、不叠加。退却、眩晕、低于35%生命、脱离交战或阵亡停止援护。')+info('冷却',cooldown>0?cooldown.toFixed(1)+' 战斗秒':'可等待触发');
      if(repair)detail+=info('实际效果','安全且无饥荒时，成年非首领名将优先前往低于55%生命的本城城防。真实到场且有料时，一次抢修效率与木石耗用均×1.5，冷却8世界tick；其余正常修缮，不影响施工。')+info('当前冷却',cooldown>0?cooldown+' 世界tick':'就绪')+info('材料','一次抢修木0.6、石0.3；不凭空修复');
      if(repair)detail+=repairSiteLink(O.repairReadout(world,unit));
      if(rescue)detail+=info('实际效果','名将正常扑灭城中一处真实火焰后，若自身安全、两处火点均在本城并有6格内安全水井，可额外扑灭2格内一处无遮挡真火。优先重要建筑附近，12世界tick冷却；没有水井或第二个合格火点时不消耗冷却。')+info('当前冷却',cooldown>0?cooldown+' 世界tick':'就绪')+info('本城水井',rescueState.well?'已建有水井':'无水井');
      if(mentor)detail+=info('实际效果','伐木实践≥3的名将可优先成为可及时抵达的成年学徒导师。真实砍树交接、首次入库、本人独立砍木并实际再入库后，导师仍安全且同城、8格内陆路可达，学徒额外获得1点伐木实践（上限10）。每位学徒一次，导师24世界tick冷却；不增加木材或替代正常毕业。')+info('当前冷却',cooldown>0?cooldown+' 世界tick':'就绪')+info('伐木实践',String(unit.practice?.wood??0)+' / 10');
      if(banner&&readout.banner)detail+=info('当前援护',readout.banner.count+' 人')+info('剩余窗口',seconds(readout.banner.remaining));
      else if(banner&&readout.active&&readout.contact===null&&cooldown>0)detail+=info('实时援护','读档后待战斗继续确认');
      if(spec.trigger)detail+=info('设计触发',spec.trigger);
      if(spec.target)detail+=info(implemented?'实际目标':'设计目标',mentor?'同城成年学徒':({self:'自身',enemy:'敌人',allies:'友军',area:'区域',tile:'地块',structure:'建筑',camp:'城镇',none:'无'})[spec.target]??spec.target);
      if(spec.cooldown!=null)detail+=info(implemented?'基础冷却':'设计冷却',spec.cooldown+timeUnit);
      if(spec.radius!=null)detail+=info(implemented?'作用半径':'设计半径',spec.radius+' 格');
      if(spec.duration!=null)detail+=info(implemented?'作用窗口':'设计持续',spec.duration+timeUnit);
      return {key:'reserved:'+spec.id,name:spec.name,icon:mentor?'woodMentor':rescue?'wellRescue':repair?'urgentRepair':banner?'bannerGuard':(Object.hasOwn(INSIGHT_ICONS,spec.icon)||Object.hasOwn(INSIGHT_PIXEL,spec.icon))?spec.icon:kindIcon[spec.kind],value:mentor?(!unit.alive?'已离世':!mentorState.eligible?'条件未满足':cooldown>0?'冷却 '+cooldown+' tick':mentorState.teaching?'正在带徒':'待带徒'):rescue?(!unit.alive?'已离世':rescueState.event?'刚完成连扑':!rescueState.eligible?'条件未满足':cooldown>0?'冷却 '+cooldown+' tick':!rescueState.well?'需水井':rescueState.onDuty?'救火中':'待出勤'):repair?(!unit.alive?'已离世':!repairState.eligible?'条件未满足':cooldown>0?'冷却 '+cooldown+' tick':repairState.ready?'现场就绪':repairState.working?'普通修缮':unit.task?.type==='repair'?'前往工地':'待修缮'):banner?(!unit.alive?'已离世':readout.banner?'援护 '+readout.banner.count+' 人':!unit.legend?'仅名将可发动':cooldown>0?'冷却 '+seconds(cooldown):!readout.active?'未入战':'待触发'):'未接入',detail};
    });
    const equipment=[['武器','weapon','strength'],['护甲','armor','armor']].map(([name,slot,icon])=>{
      const item=unit.gear?.[slot];
      const gearIcon=item?(Object.hasOwn(INSIGHT_GEAR,item.kind)?INSIGHT_GEAR[item.kind]:icon):slot==='weapon'?'emptyWeapon':'emptyArmor';
      const effect=item?slot==='weapon'?'大世界战斗：装备战力 '+item.power+'；基础伤害系数额外 +'+insightNumber(item.power*1.2)+'%。实际战斗武器类型也受属性与性格影响，并非只由装备名称决定。':'大世界战斗：护甲值额外 +'+insightNumber(item.power*.8)+' 个百分点（总护甲上限 85%）；减速 '+insightNumber(Math.min(.12,item.power*.018)*100)+'%（上限 12%）。':'';
      return {key:'equip:'+slot,name:item?.kind??name,icon:gearIcon,value:item?item.name:'空',detail:item?equipDetails(item)+'<p>'+esc(effect)+'</p>':'<p>当前未装备'+name+'。</p>'};
    });
    const traits=(card.temper??[]).map((name,i)=>{
      const entry=Object.hasOwn(INSIGHT_TRAITS,name)?INSIGHT_TRAITS[name]:null;
      return {key:'temper:'+i,name,icon:entry?.[0]??'mask',
        detail:'<p>'+esc(entry?.[1]??'原始性格标签。目前未核实独立的数值机制。')+'</p>'};
    });
    return '<div class="unit-insight"><div class="insight-vitals"><div><span>生命</span><b>'+num(unit.hp)+' / '+unit.maxHp+'</b></div><progress class="bar-hp" aria-label="生命" max="'+unit.maxHp+'" value="'+Math.max(0,unit.hp)+'"></progress>'+(unit.blessedUntil>world.tick?'<span class="insight-blessing">赐福中</span>':'')+'</div>'+
      apprenticeshipDetails(unit)+group('attrs','六维属性',attrs,'')+group('battle','战斗能力',battleEntries,'暂无可显示的战斗能力',battleSummary)+(reserved.length?group('reserved',reserved.some(entry=>entry.value!=='未接入')?'专属技能':'专属技能 · 设计预留',reserved,''):'')+
      group('talent','天赋与专长',talentEntries,'无特殊天赋')+group('equip','装备与名器',equipment,'')+group('temper','性格',traits,'未显现')+'</div>';
  }
  function apprenticeshipDetails(unit){
    const training=O.woodApprenticeship(world,unit);
    if(!training)return '';
    const {role,phase,step,practice,partner,earned}=training;
    const phases={approach:'前往师傅的采木地点',meeting:'已会合，等待真实木材交接',
      interrupted:'原协作已中断，等待重新领活',handoff:'已接过木材，尚未运回入仓',
      'light-haul':'轻活运木，尚未入仓','light-teach':'指导轻活搬木，不计成年传习',
      teaching:'正在与学徒协作采木','await-graduation':'学徒尚待独立完成采木与入库',
      'wait-solo':'协作木材已入仓，待独立采木','solo-work':'正在练习本人采木',
      'solo-haul':'本人采得木材，尚未入仓',complete:'独立采木并入库 · 已出师'};
    const labels=['会合交接','协作入仓','独采验收'];
    const timeline=role==='student'&&step>=0?'<div class="apprentice-steps">'+labels.map((label,i)=>
      '<span data-learning-step="'+(i<step?'done':i===step?'active':'pending')+'">'+(i<step?'✓ ':i===step?'● ':'○ ')+label+'</span>').join('')+'</div>':'';
    const who=partner?'<p class="apprentice-partner">'+(role==='teacher'?'学徒：':'导师：')+
      (partner.id!=null?'<button type="button" data-person="'+partner.id+'">'+esc(partner.name)+'</button>':esc(partner.name))+
      (partner.status!=='同城'?' <span class="quiet">（'+esc(partner.status)+'）</span>':'')+
      (training.count>1?' <span class="quiet">等 '+training.count+' 人</span>':'')+'</p>':'';
    const at=unit.task?.target,willing=phase==='approach'||phase==='meeting'||phase==='teaching'||phase==='solo-work';
    return '<section class="inspect-section inspect-apprentice" data-apprentice-phase="'+esc(phase)+'"><h3>'+ (role==='helper'?'轻活协作':'伐木传习')+'</h3>'+
      '<p class="apprentice-phase">'+esc(phases[phase]??'记录未载')+'</p>'+timeline+who+
      (training.cargo>0?'<p class="quiet">本次木材 '+esc(insightNumber(training.cargo))+'（尚未入库）</p>':'')+
      '<div class="apprentice-progress"><span>伐木实践</span><progress aria-label="伐木实践" max="10" value="'+practice+'"></progress><b>'+practice+'/10</b></div>'+
      (earned?'<p class="apprentice-earned">✓ 已获得导师额外 1 点传艺实践</p>':'')+
      (willing&&Number.isInteger(at)?'<button type="button" data-inspect="worksite">看采木地点</button>':'')+'</section>';
  }
  function unitDetails(unit){
    const card=unit.card, lineage=S.BLOODLINES[unit.lineage?.trait];
    const abilities=(card.abilities??[]).map(id=>root.ShanheAbilities.ABILITIES[id]).filter(Boolean);
    const story=S.cardHistory(card), age=S.ageOf(world,unit), camp=S.reportCamp(world,unit.camp);
    const kingdom=camp?.formed?S.reportCamp(world,world.tribes[camp.tribe]?.seat):null;
    const children=world.units.filter(person=>person.parents?.includes(unit.id)).length;
    const honors=(unit.titles??[]).map(id=>K.TITLES[id]).filter(Boolean);
    const talents=Array.isArray(card.talents)?card.talents.map(talent=>typeof talent==='string'?talent:talent?.name).filter(Boolean):[];
    const identity=[card.no,card.era,card.region,card.job,typeof card.score==='number'?'评分 '+card.score:''].filter(Boolean);
    const labels=Array.isArray(card.packTags)?card.packTags.filter(tag=>typeof tag==='string'):[];
    const friend=S.personAt(world,unit.bestFriend), mood=unit.mood ?? 20;
    const moodLabel=mood>=55?'欣喜':mood>=0?'平和':mood>-45?'低落':'悲伤';
    const thought=unit.insideBuilding==null && unit.thoughtUntil>=world.tick && unit.thought ? unit.thought : S.describe(unit);
    const work=S.personWork(unit),task=unit.task,load=O.residentLoad(world,unit,camp),opponent=O.battleContact(world,unit),repair=O.repairReadout(world,unit);
    const visit=S.settlementSim.socialVisitStatus(world,unit),visitPartner=visit&&S.personAt(world,visit.partner);
    const defense=unit.alive&&age>=18?root.ShanheWorldConflict.defenseProfile(world,unit):null;
    const defenseLabel=defense?['闪避',defense.block?'盾挡':'',defense.parry?'弹箭绝技':''].filter(Boolean).join(' · '):'';
    const site=unit.alive && !unit.inCombat && !unit.attackTarget && !unit.embarked &&
      ['gather','haul','hunt','fish','build','assistBuild','craft','forge','forgeHaul','returnTool','pickup','helpWood'].includes(task?.type) &&
      Number.isInteger(task.target) && task.target>=0 && task.target<S.WIDTH*S.HEIGHT ? task.target:null;
    const workLabel=site==null?'':task.type==='gather'?(task.field?'农田':({[S.RESOURCE.wood]:'林木',[S.RESOURCE.food]:'浆果',[S.RESOURCE.stone]:'石矿',[S.RESOURCE.iron]:'铁矿',[S.RESOURCE.gold]:'金矿'})[task.kind]??'采集点'):
      ({haul:'仓库',hunt:'猎场',fish:'捕鱼点',build:'工地',assistBuild:'工地',repair:'修缮点',craft:'工坊',forge:'铁匠铺',forgeHaul:'仓库',returnTool:'营地',pickup:'取料点',helpWood:'导师采木点'})[task.type];
    const lifespan=world.laws.oldAge?
      '<progress class="bar-life" aria-label="寿命" max="'+unit.ageLimit+'" value="'+Math.min(age,unit.ageLimit)+'"></progress><p class="quiet">寿命 '+age+' / '+unit.ageLimit+' 岁</p>':
      '<p class="quiet">寿命 '+age+' 岁 · ∞ 不老</p>';
    return '<div id="unit-summary" class="inspect-heading rank-'+rarity(card)+'"><canvas aria-hidden="true"></canvas><div><h2>'+esc(card.name)+(card.reincarnation>=2?' <small class="reinc-tag">第'+card.reincarnation+'轮回</small>':'')+'</h2><p><strong>'+S.cardRank(card)+
      '</strong> · '+esc(K.office(world,unit))+(unit.legend?' · '+esc(unit.legend):'')+'</p></div></div>'+
      '<div class="inspect-observe" aria-label="人物观察">'+
      (justArrived?.id===unit.id&&performance.now()<justArrived.until&&unit.alive?'<p class="inspect-arrival">刚入世 · 可跟随此人</p>':'')+
      '<div class="inspect-observe-actions">'+(unit.alive?'<button type="button" data-inspect="follow" aria-pressed="'+following+'">'+(following?'停止跟随':'跟随此人')+'</button>':'')+
      '<button type="button" data-inspect="biography">看生平</button></div></div>'+
      (kingdom?'<button type="button" data-camp="'+kingdom.id+'"><span style="color:'+V.tribeColor(camp.tribe,world)+'">'+flagSvg(camp.tribe)+'</span>'+esc(K.name(world,camp.tribe))+'国</button>':'')+
      '<div class="quiet" style="margin-top:.35rem">'+esc(S.describe(unit))+' · Lv.'+num(unit.level)+' · '+(unit.level===12?'满级':num(unit.xp)+' / '+K.xpToNext(unit.level)+' XP')+' · 击杀 '+num(unit.kills)+' · 子女 '+children+'</div>'+
      (honors.length?'<div class="title-badges">'+honors.map(title=>'<span>'+esc(title)+'</span>').join('')+'</div>':'')+
      unitInsight(unit,defense,opponent)+
      '<section class="inspect-section"><p>专职岗位 '+esc(K.office(world,unit)==='平民' ? S.jobs[unit.job] ?? '—' : '—')+
      ' · 心情 '+moodLabel+' '+(mood>0?'+':'')+num(mood)+'</p><p>心念 '+esc(thought)+'</p>'+
      repairSiteLink(repair)+
      (site!=null?'<p>工作去向 · '+esc(workLabel)+' <button type="button" data-inspect="worksite">看工作地点</button></p>':'')+
      (defenseLabel?'<p class="quiet" data-defense-skill>战斗防御 · '+esc(defenseLabel)+'</p>':'')+
      (load?'<p class="quiet" data-resident-load>随身物资 · '+esc(load.text)+'</p>':'')+
      ((site!=null||repair)&&work.reason?'<p class="quiet" data-work-reason>'+esc(work.reason)+'</p>':'')+
      (unit.alive&&task?.type==='treeNap'&&task.reason==='偏爱清静树荫'?'<p class="quiet" data-nap-reason>偏爱清静树荫 · '+(task.cursor<task.path.length?'在途':'树下休息')+'</p>':'')+
      (visitPartner?'<div class="inspect-social" data-social-visit><p>'+esc(visit.reason)+' · '+esc(visit.stage)+(visit.stage==='相聚中'?' '+visit.progress+'/3':'')+'</p><button type="button" data-person="'+visitPartner.id+'">看同伴 · '+esc(visitPartner.card.name)+'</button></div>':'')+
      '<p>挚友 '+(friend?.alive?'<button type="button" data-person="'+friend.id+'">'+esc(friend.card.name)+'</button>':'—')+'</p></section>'+
      freightDetails(camp,unit)+biography(unit)+
      '<section class="inspect-section">'+lifespan+'</section>'+
      '<section class="inspect-section"><h3>此时的愿望</h3><p>'+esc(card.wish)+'</p>'+
      (identity.length?'<p class="quiet">'+esc(identity.join(' · '))+'</p>':'')+(labels.length?'<p class="quiet">'+esc(labels.join(' · '))+'</p>':'')+'</section>'+
      (lineage?'<section class="inspect-section"><h3>'+esc(lineage.name)+'</h3><p>'+esc(lineage.text)+'</p><button type="button" data-person="'+unit.lineage.founder+'">'+esc(unit.lineage.name)+'</button> · 第 '+unit.lineage.generation+' 代</section>':'')+
      (story&&story.source?'<section class="inspect-section"><a href="'+esc(story.source)+'" target="_blank" rel="noopener noreferrer">历史名士资料</a></section>':'')+
      '<div class="inspect-actions"><button type="button" data-inspect="dossier">查阅史书原档</button><button type="button" data-inspect="favorite" aria-pressed="'+Boolean(unit.favorite)+'">'+starSvg(Boolean(unit.favorite))+(unit.favorite?'已星标':'星标')+'</button>'+
      (unit.alive?'<button type="button" data-inspect="attack" aria-pressed="'+(attackPicker===unit.id)+'">下令攻击</button>'+
      (unit.attackTarget?'<button type="button" data-inspect="retreat">撤回指令</button>':''):'')+'</div>';
  }
  function armyAssaultText(world,camp){
    const army=camp.army, stage=army?.stage;
    if(stage!=='march' && stage!=='besiege')return null;
    const target=S.reportCamp(world,army.target);
    if(!target?.formed || !K.enemies(world,camp.tribe,target.tribe))return '待命';
    if(K.armyContestingTarget(world,camp))return '攻城';
    const soldiers=army.soldiers.map(id=>S.personAt(world,id))
      .filter(unit=>unit?.alive && unit.camp===camp.id && !unit.embarked);
    const withdrawing=unit=>unit.task?.type==='withdraw' || unit.task?.type==='flee' ||
      world.warState?.actors?.['p:'+unit.id]?.retreat;
    if(soldiers.length && soldiers.every(withdrawing))return '撤离';
    return stage==='besiege'?'接近城防':null;
  }

  function armyStageText(world,camp){
    const stage=camp.army?.stage, assault=armyAssaultText(world,camp);
    if(assault)return assault;
    const field=root.ShanheWorldConflict.regimentReadout(world,camp,false);
    if(field?.strikeReady>0)return '进入交锋';
    if(field?.contacts>0)return '接近敌军';
    if(stage==='sailing' || stage==='boarding' || stage==='return'){
      const fleet=world.boats.find(boat=>boat.camp===camp.id && boat.mode==='army');
      if(fleet&&!fleet.armyReturning&&O.expeditionEnded(world,fleet)){
        if(fleet.stage==='sailing')return '待返航';
        if(fleet.stage==='approaching'||fleet.stage==='boarding')return '取消出征';
      }
      if(fleet?.armyReturning){
        if(fleet.stage==='sailing')return '返航';
        if(fleet.stage==='approaching' || fleet.stage==='boarding')return '接应归队';
      }
    }
    return ({patrol:'巡逻',muster:'集结',march:'行军',defend:'回防',escort:'护卫施工',boarding:'登船',sailing:'远征',return:'返营'}[stage]??'待命');
  }

  function armyFieldDetails(world,camp){
    const state=root.ShanheWorldConflict.regimentReadout(world,camp);
    if(!state?.registered)return '';
    const active=state.contacts>0, recovering=state.withdraw||state.panic||state.regroup||state.embarked||state.uncommanded;
    if(!state.active&&!recovering&&!['march','besiege','defend','muster'].includes(camp.army?.stage))return '';
    const values=[['编入军团',state.registered+' 人']];
    if(camp.army.stage==='muster'){
      const muster=K.musterStatus(world,camp);
      values.push(['实际集结',muster.ready+' / '+muster.required+' 人'],
        ['主将',muster.captainReady?'已就位':camp.army.captain==null?'暂无主将':'尚未就位']);
      if(muster.regrouping)values.push(['整军状态',muster.regroupRemaining>0?'最短整军期未满':'等待真实归队']);
      else if(muster.elapsed)values.push(['集结状态','已过等待期，可由在场主将带队']);
    }
    if(state.runtime){
      values.push(['锁定敌方目标',state.contacts+' 人'],['可交锋 / 蓄力',state.strikeReady+' 人']);
      if(active)values.push(['稳阵交锋',state.braced+' 人'],['弓兵有射界',state.ranged+' 人'],['正在接近',state.closing+' 人'],['旗下可交锋',state.localStrikeReady+' 人'],['正在蓄力',state.windup+' 人']);
    }
    if(state.withdraw)values.push(['伤退 / 养伤',state.withdraw+' 人']);
    if(state.panic)values.push(['溃退脱队',state.panic+' 人']);
    if(state.regroup)values.push(['整军撤离',state.regroup+' 人']);
    if(state.uncommanded&&state.runtime)values.push(['失旗归营任务',state.returningUncommanded+' 人']);
    if(state.embarked)values.push(['实际在船',state.embarked+' 人']);
    const front=state.bracedIds.find(id=>state.readyIds.includes(id))??state.readyIds[0];
    const approach=state.approachIds.find(id=>id!==front);
    const waiting=front==null&&approach==null?state.contactIds[0]:null;
    const links=[['看前线',front],['看接近敌军',approach],['看已锁敌者',waiting],['看弓兵',state.rangedIds.find(id=>state.readyIds.includes(id)&&id!==front)],['看伤员',state.withdrawIds[0]],['看归营者',state.returningIds[0]]]
      .filter(([,id])=>id!=null).map(([label,id])=>'<button type="button" data-person="'+id+'"'+(label==='看归营者'?' data-army-return-person':'')+'>'+label+' · '+esc(S.personAt(world,id)?.card.name??'')+'</button>').join(' ');
    return '<div data-army-field><h3>军团实际战况</h3>'+(state.commandLabel?'<p data-army-command>当前军令 · '+esc(state.commandLabel)+'</p>':'')+
      stats(values)+(state.runtime?'<p class="quiet">锁定目标不代表已命中；可交锋为实际攻击范围与射界成立或已经蓄力。面板显示本刻结束状态，旗按当前动画帧更新。'+(state.uncommanded?'暂无主将；归营任务按实际可达路线统计，伤退另计。':'旗旁数字只统计主将5格内可交锋或蓄力的士兵。')+'</p>':'<p class="quiet">尚无实时战斗记录，继续运行后更新接敌情况。</p>')+(links?'<div class="inspect-social">'+links+'</div>':'')+'</div>';
  }

  function armyRecoveryDetails(world,camp){
    const army=camp.army;
    if(army?.stage!=='muster' || world.boats.some(boat=>boat.camp===camp.id && boat.mode==='army'))return '';
    const enemy=S.reportCamp(world,army.target);
    if(!enemy?.formed || !K.enemies(world,camp.tribe,enemy.tribe))return '';
    const wounded=army.soldiers.map(id=>S.personAt(world,id)).filter(unit=>
      unit?.alive && unit.camp===camp.id && unit.militia && !unit.embarked && unit.task?.type==='withdraw');
    if(!wounded.length)return '';
    const sheltered=wounded.filter(unit=>unit.insideBuilding!=null).length;
    const summary=[sheltered?sheltered+' 人屋内养伤':'',
      wounded.length>sheltered?(wounded.length-sheltered)+' 人伤退返营':''].filter(Boolean).join(' · ');
    return '<p class="quiet" data-army-recovery>'+summary+'</p>'+wounded.slice(0,3).map(unit=>
      '<button type="button" data-person="'+unit.id+'">'+esc(unit.card.name)+'</button>').join('');
  }

  function constructionDetails(camp,residents){
    const p=camp.project,status=S.settlementSim.projectStatus(world,camp,residents);
    if(!status)return '';
    const percent=Math.floor(status.progress*100);
    const name=p.shipKind!=null?K.shipRecipe(p.shipKind).name:p.type==='granary'&&p.design==='relief-granary'?'义仓':S.structures[p.type]?.name??p.type;
    const title=(p.shipKind?'造船':p.repair?'重建':p.upgradeFrom?'升级':'建造')+' '+name+(p.tier>1?' · '+p.tier+'级':'');
    const shortage=status.shortages.map(({label,amount})=>label+' '+num(amount)).join(' · ');
    return '<div data-construction><h3>'+esc(title)+'</h3>'+
      '<progress aria-label="施工进度" max="100" value="'+percent+'"></progress>'+
      '<p data-construction-status>'+esc(status.state)+' · '+percent+'% · 在场 '+status.present.length+' 人'+
      (status.crew.length>status.present.length?' · 在途 '+(status.crew.length-status.present.length)+' 人':'')+'</p>'+
      (shortage?'<p class="quiet">尚缺 '+esc(shortage)+'</p>':'')+
      '<button type="button" data-project-site="'+p.p+'">看施工地点</button>'+
      status.crew.slice(0,3).map(u=>'<button type="button" data-person="'+u.id+'">'+esc(u.card.name)+'</button>').join('')+'</div>';
  }
  // Loyalty is a signed score, not a percentage. The capital's sentinel 1000
  // is an internal protection value and is never visible as public loyalty.
  function cityLoyalty(camp){
    const realm=S.tribeOf(world,camp),capital=S.reportCamp(world,realm?.seat);
    if(!camp.formed||!capital||capital===camp)return null;
    const {total,factors}=K.loyalty(world,camp);
    const plan=world.plots['city:'+camp.id];
    const pending=plan?.type==='rebellion'&&plan.tribe===camp.tribe&&plan.target===camp.id?plan:null;
    const allowed=world.laws.rebellion&&K.canRebel(world,camp);
    const label=pending?(allowed?'筹谋独立':'旧谋划待结算') : !world.laws.rebellion?'叛乱法则关闭':
      allowed?'已具备独立条件':total<0||camp.loyalty<0?'离心 · 尚待条件':'效忠';
    return {total,factors,pending,allowed,label};
  }
  function loyaltyDetails(camp,allegiance){
    if(!allegiance)return camp.formed?'<section class="inspect-section"><p class="quiet">首都不参与分城忠诚度与独立判定。</p></section>':'';
    const {total,factors,pending,allowed,label}=allegiance;
    const settled=Number.isFinite(camp.loyalty)&&camp.loyalty!==1000&&camp.loyalty!==total?
      '<p class="quiet">上次政务结算 '+num(camp.loyalty)+' 分；当前因素将在政务结算时更新。</p>':'';
    const remaining=pending?Math.max(0,pending.end-S.dayOf(world)):0;
    return '<section class="inspect-section" data-city-loyalty><h3>城邦忠诚</h3>'+
      '<p style="color:'+(total<0?'#efa18a':'#d4e4c6')+'">'+(total>0?'+':'')+num(total)+' 分 · '+label+'</p>'+
      '<p class="quiet">低于 0 分可能谋划独立，仍需满足王国年限、守军或人口等条件。</p>'+settled+
      (pending&&allowed?'<progress aria-label="独立谋划进度" max="'+(pending.end-pending.start)+'" value="'+Math.max(0,Math.min(pending.end-pending.start,S.dayOf(world)-pending.start))+'"></progress><p>计划尚余 '+remaining+' 日</p>':'')+
      '<p class="quiet">'+Object.entries(factors).filter(([,value])=>value).map(([key,value])=>esc(key)+' '+(value>0?'+':'')+value).join(' · ')+'</p></section>';
  }
  const SITE_GROUPS=[['all','全部'],['home','民居'],['production','生产'],['guard','防御'],['public','公共'],['project','工程'],['ruin','废墟']];
  const siteGroup=type=>['house','tent'].includes(type)?'home':['field','windmill','granary','workshop','forge','mine','quarry','dock'].includes(type)?'production':(['barracks','watchtower','palisade'].includes(type)||S.settlementSim.fortificationType(type))?'guard':'public';
  function citySites(camp){
    const sites=camp.buildings.filter(b=>!b.ruin&&b.p!==camp.project?.p).map(b=>({b,group:siteGroup(b.type)}));
    if(camp.project)sites.push({b:camp.project,group:'project'});
    const occupied=new Set(sites.map(site=>site.b.p));
    for(const b of world.ruins)if(b.ruin&&b.formerCamp===camp.id&&!occupied.has(b.p))sites.push({b,group:'ruin'});
    return sites.sort((a,b)=>SITE_GROUPS.findIndex(g=>g[0]===a.group)-SITE_GROUPS.findIndex(g=>g[0]===b.group)||a.b.p-b.b.p);
  }
  function cityDirectoryHtml(camp){
    const state=cityDirectory?.world===world&&cityDirectory.id===camp.id?cityDirectory:null;
    const toggle='<button type="button" data-city-directory="toggle" aria-expanded="'+!!state+'" aria-controls="city-site-list">'+(state?'收起建筑目录':'展开建筑目录')+'</button>';
    if(!state)return toggle;
    const sites=citySites(camp),counts=new Map();
    for(const site of sites)counts.set(site.group,(counts.get(site.group)??0)+1);
    const filtered=state.group==='all'?sites:sites.filter(site=>site.group===state.group);
    const pages=Math.max(1,Math.ceil(filtered.length/8)),page=Math.min(state.page,pages-1);
    const controls=SITE_GROUPS.map(([key,label])=>'<button type="button" data-city-directory="'+key+'" aria-pressed="'+(key===state.group)+'">'+label+' '+(key==='all'?sites.length:counts.get(key)??0)+'</button>').join('');
    return toggle+'<div id="city-site-list"><div class="city-site-filters">'+controls+'</div>'+
      (filtered.length?'<div class="city-site-rows">'+filtered.slice(page*8,page*8+8).map(({b,group})=>{
        const hp=S.structures[b.type]?.hp,damage=group!=='project'&&group!=='ruin'&&Number.isFinite(b.hp)&&hp&&b.hp<hp;
        const note=group==='project'?(b.shipKind?'造船中':b.repair?'重建中':b.upgradeFrom?'升级中':'建造中'):group==='ruin'?'废墟':damage?'受损 '+Math.ceil(b.hp)+'/'+hp:(b.tier??1)+' 级';
        return '<button type="button" class="city-site-row" data-city-site="'+b.p+'"><span><b>'+esc(b.shipKind?'造船 · '+K.shipRecipe(b.shipKind).name:b.type==='granary'&&b.design==='relief-granary'?'义仓':S.structures[b.type]?.name??'建筑')+'</b><small>地图 '+S.xOf(b.p)+'，'+S.yOf(b.p)+'</small></span><small class="'+(damage?'site-damage':'')+'">'+esc(note)+' ›</small></button>';
      }).join('')+'</div>':'<p class="quiet">没有此类建筑。</p>')+
      (pages>1?'<div class="city-site-pages"><button type="button" data-city-directory="prev" '+(page===0?'disabled':'')+'>上一页</button><span>'+ (page+1)+' / '+pages+'</span><button type="button" data-city-directory="next" '+(page+1===pages?'disabled':'')+'>下一页</button></div>':'')+'</div>';
  }

  function freightDetails(camp,person=null){
    const rows=O.freightRoutes(world,camp?.id,person?.id??null);
    if(!rows.length)return '';
    const labels={food:'粮食',wood:'木材',iron:'铁矿石'};
    return '<section class="inspect-section freight-panel" data-freight-panel><h3>'+insightIcon('freightCrate')+' 行旅货队</h3>'+
      rows.map(r=>{
        const direction=r.returning?'回程':r.source.id===camp?.id?'发出':'来访';
        const cargo=r.cargo?.amount>0?'<p class="freight-goods">'+(r.actual?'实装':'计划')+' · '+esc(labels[r.cargo.key]??'物资')+' × '+num(r.cargo.amount)+'</p>':'<p class="quiet">无在途货物</p>';
        return '<div class="freight-route" data-freight-id="'+r.id+'"><p><b>'+esc(r.source.name)+' ↔ '+esc(r.dest?.name??'原目的地')+'</b></p>'+
          '<p class="quiet">'+esc(direction+' · '+(r.exchange?'易货':'补给')+' · '+r.stage)+'</p>'+cargo+
          '<p class="quiet">真实队员 '+r.crew.length+' 名 · 已到本程目标 '+r.atGoal+'/'+r.crew.length+
          (r.provisions!=null?' · 余口粮 '+num(r.provisions):'')+'</p>'+
          '<div class="freight-actions">'+r.crew.map(u=>'<button type="button" data-person="'+u.id+'">看行旅者 · '+esc(u.card.name)+'</button>').join('')+
          (r.dest&&r.dest.id!==camp?.id?'<button type="button" data-camp="'+r.dest.id+'">看目的地 · '+esc(r.dest.name)+'</button>':'')+
          (r.source.id!==camp?.id?'<button type="button" data-camp="'+r.source.id+'">看源城 · '+esc(r.source.name)+'</button>':'')+'</div></div>';
      }).join('')+'</section>';
  }

  function cityFortificationReadout(camp){
    const W=S.settlementSim,plan=camp.fortification;
    const own=camp.buildings.filter(b=>W.fortificationType(b.type)&&W.fortificationAt(world.map,b.p)?.camp===camp);
    if(!plan)return own.length?{plan:null,own}:null;
    const ring=W.fortificationRing(camp).map(t=>t.p);
    const standing=new Map(own.map(b=>[b.p,b]));
    const built=ring.flatMap(p=>standing.has(p)?[standing.get(p)]:[]);
    const missing=ring.filter(p=>!standing.has(p));
    const gates=built.filter(b=>b.type==='citygate');
    const damage=built.filter(b=>b.hp<S.structures[b.type].hp)
      .sort((a,b)=>a.hp/S.structures[a.type].hp-b.hp/S.structures[b.type].hp||a.p-b.p);
    const hostile=Object.keys(world.tribes).some(id=>K.enemies(world,camp.tribe,Number(id)));
    const project=camp.project&&W.fortificationType(camp.project.type)&&ring.includes(camp.project.p)?camp.project:null;
    return {plan,own,ring,built,missing,gates,damage,hostile,project};
  }
  function cityFortificationDetails(camp){
    const f=cityFortificationReadout(camp);
    if(!f)return '';
    const button=(p,label)=>'<button type="button" data-wall-site="'+p+'">'+esc(label)+' · '+S.xOf(p)+'，'+S.yOf(p)+'</button>';
    if(!f.plan)return '<section class="inspect-section" data-fortification><h3>城防</h3><p>遗留墙段 '+f.own.length+' · 尚无环城核心保护</p>'+button(f.own[0].p,'查看墙段')+'</section>';
    const {plan,ring,built,missing,gates,damage,hostile,project}=f;
    const title=plan.established?(missing.length?'已成城防 · 存在缺口':'已成城防 · 围合完整'):'城墙筹建中';
    const line=plan.established?'核心占领须实际进入内圈；破口可以通行。':'尚未成环，不提供既成城防的核心边界保护。';
    return '<section class="inspect-section" data-fortification><h3>城防</h3><p><b>'+title+'</b></p>'+
      '<progress aria-label="城墙实体建成段数" max="'+Math.max(1,ring.length)+'" value="'+built.length+'"></progress>'+
      stats([['实存墙门',built.length+' / '+ring.length+' 段'],['实存城门',gates.length+' / '+(plan.gates?.length??0)],['受损墙门',damage.length+' 段'],[plan.established?'缺口':'尚未建成',missing.length+' 段']],2)+
      '<p class="quiet">'+line+'</p><p>'+esc(!gates.length?'尚无已建成城门。':hostile?'战时：敌对人员禁入城门，己方通行。':'和平：城门开放通行。')+'</p>'+
      (project?'<p>实际工程 · '+esc(project.shipKind?'造船 · '+K.shipRecipe(project.shipKind).name:S.structures[project.type].name)+'</p>'+button(project.p,'查看目前工程'):'')+
      (gates.length?button(gates[0].p,'查看城门'):'')+
      (damage.length?button(damage[0].p,'查看最严重受损墙门'):'')+
      (plan.established&&missing.length?button(missing[0],'定位首个缺口'):'')+'</section>';
  }
  function campDetails(camp){
    const residents=S.members(world,camp), leader=S.leaderOf(world,camp), tribe=S.tribeOf(world,camp);
    const capital=S.reportCamp(world,tribe?.seat)??camp;
    const count=world.zoneCamps.filter(owner=>owner===camp.id).length;
    const army=camp.army, captain=S.personAt(world,army?.captain), kingdom=K.name(world,camp.tribe);
    const relations=S.diplomacyReport(world).filter(item=>item.names.includes(kingdom));
    const buildings=new Map();
    for(const building of camp.buildings){
      const level=['hall','house','windmill','watchtower'].includes(building.type)?' '+(building.tier??1)+' 级':'';
      const label=(building.type==='granary'&&building.design==='relief-granary'?'义仓':S.structures[building.type]?.name??building.type)+level;
      buildings.set(label,1+(buildings.get(label)??0));
    }
    const food=Object.entries({berries:'浆果',wheat:'小麦',bread:'面包',meat:'鲜肉',fish:'鲜鱼'})
      .map(([key,label])=>[label,num(camp.foods?.[key]??0)]);
    const heading=camp.formed?kingdom+'国':camp.name+'营地';
    const allegiance=cityLoyalty(camp);
    const relics=camp.armory.filter(item=>item.relic);
    return '<div class="inspect-heading"><span class="king-flag" style="color:'+V.tribeColor(camp.tribe,world)+'" aria-hidden="true">'+flagSvg(camp.tribe)+'</span><div><h2>'+esc(heading)+'</h2><p>'+
      (camp.formed?(capital===camp?'首都 · ':'分城 · '):'新聚落 · ')+esc(camp.name)+' · '+(tribe?.level?'部落 '+tribe.level+' 级':'')+'</p>'+(tribe?.nameStyle?'<p class="quiet">命名传统 · '+esc(S.namingStyleLabel(tribe.nameStyle))+'</p>':'')+'</div></div>'+
      (leader?'<button type="button" data-person="'+leader.id+'">'+(camp.formed?(capital===camp?'国王':'城主'):'首领')+' · '+esc(leader.card.name)+'</button>':'')+
      (camp.formed?'<button type="button" data-royal-realm="'+camp.tribe+'">王位传承</button> <button type="button" data-realm-cities="'+camp.tribe+'">所属城池</button>':'')+
      stats([['居民',residents.length],['床位',S.beds(world,camp)],['军团',army?(army.soldiers.length+' / '+army.max):'0'],['领地 Zone',count],
        ['忠诚度',allegiance?num(allegiance.total)+' 分':'不适用'],['管辖上限',tribe?.maxCities??2],
        ['粮／木',num(camp.store.food)+' / '+num(camp.store.wood)],['石／铁',num(camp.store.stone)+' / '+num(camp.store.iron)]])+
      loyaltyDetails(camp,allegiance)+
      cityFortificationDetails(camp)+
      (army?.soldiers?.length?'<section class="inspect-section"><h3>军团将领</h3>'+
        (captain?'<button type="button" data-person="'+captain.id+'">'+esc(captain.card.name)+'</button>'+
          '<p class="quiet">'+esc(K.TACTICS[army.tactic]?.name??'整军列阵')+' · '+armyStageText(world,camp)+'</p>':
          '<p class="quiet"'+(army.stage==='muster'&&army.regroupUntil!=null?' data-army-leader-loss':'')+'>暂无主将'+(army.stage==='muster'&&army.regroupUntil!=null?' · 失旗归营整军':' · '+armyStageText(world,camp))+'</p>')+
        armyFieldDetails(world,camp)+armyRecoveryDetails(world,camp)+'</section>':'')+
      (camp.capture>0?'<section class="inspect-section"><h3>城池争夺</h3><progress class="bar-capture" aria-label="占领进度" max="100" value="'+Math.min(100,Math.max(0,camp.capture))+'"></progress><p class="quiet">'+esc(captureLabel(camp.capture))+'%'+(camp.captureLocked?' · 塔防锁定':'')+'</p></section>':'')+
      '<section class="inspect-section"><h3>工艺库存</h3>'+stats([['石器',num(camp.store.tools??0)],['铁制构件',num(camp.store.fittings??0)],['黄金',num(camp.store.gold??0)]])+
      '<p class="quiet">居民随身铁件 '+residents.filter(S.settlementSim.hasFittingCargo).length+' 件（尚未计入库存）</p></section>'+
      '<section class="inspect-section"><h3>口粮库存</h3>'+stats(food)+(S.settlementSim.reliefGranary(world,camp)?'<p class="quiet">义仓另储 '+insightNumber(S.settlementSim.reliefGranary(world,camp).reserve)+' 份小麦（不计入上方公共仓）</p>':'')+'</section>'+freightDetails(camp)+
      '<section class="inspect-section"><h3>建筑</h3><p>'+esc([...buildings].map(([label,n])=>label+' ×'+n).join(' · ')||'营地仍在建立')+'</p>'+
      constructionDetails(camp,residents)+cityDirectoryHtml(camp)+'</section>'+
      (relics.length?'<section class="inspect-section biography"><h3>库藏传世名器</h3>'+relics.map(equipDetails).join('')+'</section>':'')+
      '<section class="inspect-section"><h3>外交</h3>'+ (relations.length?relations.map(item=>'<p>'+esc(item.names.join('／'))+' · '+esc(item.status)+'</p>').join(''):'<p class="quiet">暂无外交往来</p>')+'</section>';
  }

  function dialog(kind,title,body){
    modalKind=kind;$('dialog-title').textContent=title;$('dialog-body').innerHTML=body;if(!modal.open)modal.showModal();
  }
  function showLaws(){
    const sections=lawInfo.map(([heading,items])=>'<fieldset class="law-group"><legend>'+heading+'</legend>'+
      items.map(([key,label,info])=>'<label class="law-row"><span><b>'+label+'</b><small>'+info+'</small></span>'+
        '<input type="checkbox" data-law="'+key+'" '+(world.laws[key]?'checked':'')+'></label>').join('')+'</fieldset>');
    dialog('laws','世界法则','<div class="law-groups">'+sections.join('')+'</div>'+
      '<div class="law-actions"><button type="button" data-law-reset>恢复默认法则</button></div>');
  }
  function warArchiveRow(event){
    const to=O.newsDestinations(world,event);
    return '<li><div><small>'+esc(shortDate(event.tick))+' · '+esc(event.type)+'</small><p>'+esc(event.message)+'</p></div>'+
      '<div class="war-entry-actions">'+
      (to.site==null?'':'<button type="button" data-war-site="'+event.sequence+'">去事发地</button>')+
      (!to.person?'':'<button type="button" data-war-person="'+event.sequence+'">'+(to.person.alive?'看当事人':'看列传')+'</button>')+
      '</div></li>';
  }
  function warArchiveHtml(){
    const {books,legacy}=O.warArchives(world);
    if(!books.length&&!legacy.length)return '<p class="quiet">尚无战事。宣战、易城和停战会在这里串成一卷。</p>';
    const labels={'peace':'已议和','forced':'已强制停战','last-city':'一方失去最后一城'};
    const groups=books.map((book,i)=>{
      const status=labels[book.ending]??(book.active?'交战中':'结局未记载');
      const captures=Number.isSafeInteger(book.captures)?book.captures:0;
      const front=O.warFront(world,book);
      const gap=(!book.opening?'<p class="quiet">开战经过未收入此卷。</p>':'')+
        (book.omitted>0?'<p class="quiet">更早的部分经过已略；保留了开战、近况和已记录的结局。</p>':'');
      return '<details class="war-book"'+(i===0?' open':'')+'><summary><strong>'+book.sides.map(s=>esc(s.name)).join(' × ')+'</strong>'+
        '<span data-war-status>'+status+' · 易城 '+captures+' 次</span></summary>'+gap+
        (book.active?'<div class="war-live"><button type="button" data-war-live="'+esc(book.id)+'"'+(!front?' disabled':'')+'>'+esc(front?.label??'暂无可定位战线')+'</button><span role="status"></span></div>':'')+
        '<ol class="war-entries">'+book.rows.map(warArchiveRow).join('')+'</ol></details>';
    }).join('');
    const fallback=legacy.length?'<details class="war-book"'+(!books.length?' open':'')+'><summary><strong>未分卷的旧档战事</strong>'+
      '<span>只显示原文</span></summary><p class="quiet">当时的日志没有战事编号，不猜测这些事件属于哪一仗。</p>'+
      '<ol class="war-entries">'+legacy.slice().reverse().map(warArchiveRow).join('')+'</ol></details>':'';
    return '<div class="war-archive">'+groups+fallback+'</div>';
  }
  let warLiveStamp='';
  function refreshWarFronts(){
    if(!modal.open || modalKind!=='history' || historyFilter!=='war-archive')return;
    const stamp=world.tick+':'+world.eventSequence;
    if(stamp===warLiveStamp)return;
    warLiveStamp=stamp;
    const buttons=$('dialog-body').querySelectorAll('[data-war-live]');
    if(!buttons.length)return;
    const books=new Map(O.warArchives(world).books.map(book=>[book.id,book]));
    for(const button of buttons){
      const book=books.get(button.dataset.warLive);
      const front=O.warFront(world,book);
      const label=front?.label??(book?.active?'暂无可定位战线':'此战已结束');
      if(button.textContent!==label)button.textContent=label;
      button.disabled=!front;
      const status=button.closest('details')?.querySelector('[data-war-status]');
      if(status&&book){
        const ending={'peace':'已议和','forced':'已强制停战','last-city':'一方失去最后一城'}[book.ending];
        const line=(ending??(book.active?'交战中':'结局未记载'))+' · 易城 '+(book.captures??0)+' 次';
        if(status.textContent!==line)status.textContent=line;
      }
      if(front&&button.nextElementSibling.textContent)button.nextElementSibling.textContent='';
    }
  }
  function jumpWarFront(button){
    const book=O.warArchives(world).books.find(b=>b.id===button.dataset.warLive);
    const front=O.warFront(world,book);
    if(!front){
      button.disabled=true;
      button.nextElementSibling.textContent='此战暂时没有可定位的交锋、围城或军船。';
      return;
    }
    if(modal.open)modal.close();
    focusBattle(front);
  }
  function jumpWarArchive(sequence,kind){
    const event=O.archiveEvent(world,sequence);
    if(!event)return;
    const to=O.newsDestinations(world,event);
    if(kind==='site' && to.site==null || kind==='person' && !to.person)return;
    rememberNewsOrigin(true);
    if(modal.open)modal.close();
    clearTool();
    if(kind==='site'){closeInspector();view.focus(to.site);return;}
    openInspector('unit',to.person.id);
    if(to.person.alive)view.focus(to.person.p);
    else jumpUnitSection('life');
  }

  const royalKindText={baseline:'自立档起',accession:'登基',vacant:'王位空缺',end:'国祚终止'};
  const royalLink=(book,person)=>person?'<button type="button" data-royal-person="'+person.id+'" data-royal-book="'+book.id+'">'+esc(person.name)+'</button>':'<span class="quiet">未载</span>';
  function royalRows(book){
    return book.rows.slice().reverse().map(row=>{
      const mark=royalKindText[row.kind];
      const date=row.kind==='baseline'?'自立档起 · 起任日未载':chronicleDate(row.tick)+' · '+mark;
      const kin=row.kin==='child'?'确认是前君子女':row.kin==='clan'?'同族接任 · 未确认是前君子女':'';
      let line;
      if(row.kind==='baseline')line=row.to?royalLink(book,row.to)+'<span>立档时已在位</span>':'<span>立档时王位空缺</span>';
      else if(row.kind==='end'||row.kind==='vacant')line=row.from?royalLink(book,row.from)+'<span>'+mark+'</span>':'<span>'+mark+'</span>';
      else line=royalLink(book,row.from)+'<span aria-label="交接">→</span>'+royalLink(book,row.to);
      return '<li><small>'+esc(date)+(row.seat?' · '+esc(row.seat):'')+'</small><div class="royal-people">'+line+'</div>'+
        (kin?'<p class="quiet">'+kin+'</p>':'')+'</li>';
    }).join('');
  }
  function royalArchiveHtml(){
    const books=O.royalBooks(world);
    const chosen=royalFocus==null?books:books.filter(b=>b.id===royalFocus);
    const back=royalFocus==null?'':'<button type="button" data-royal-realm="all">查看所有王统</button>';
    if(!chosen.length)return back+'<p class="quiet">尚无可考的王位档案。</p>';
    return '<div class="war-archive">'+back+chosen.map((b,i)=>{
      const current=b.current?.card.name;
      const status=current?'在位 · '+current:b.active?'王位空缺':'已亡国';
      return '<details class="war-book royal-book"'+(i===0?' open':'')+'><summary><strong>'+esc(b.name)+'国</strong><span>'+esc(status)+'</span></summary>'+
        (b.omitted?'<p class="quiet">更早的部分交接已略。这里显示仍留档的记录。</p>':'')+
        (b.rows.length?'<ol class="war-entries">'+royalRows(b)+'</ol>':'<p class="quiet">旧档未记载起任日和历任国君，新交接自立档起记录。</p>')+
        (!b.rows.length&&b.current?'<div class="royal-people">'+royalLink(b,{id:b.current.id,name:current})+'</div>':'')+'</details>';
    }).join('')+'</div>';
  }
  function showRoyal(realm=null){
    royalFocus=realm;
    showHistory('royal-archive');
  }
  function openRoyalPerson(realm,id){
    const unit=S.personAt(world,id);
    if(unit){
      if(modal.open)modal.close();
      clearTool();openInspector('unit',unit.id);
      const panel=$('inspector-content');
      scrollInspectorTarget(panel.querySelector('.biography'),'start');
      return;
    }
    const brief=O.royalPersonArchive(world,realm,id);
    if(!brief)return;
    const {person,book,terms}=brief;
    const rows=terms.map(row=>{
      const clause=row.kind==='baseline'?'立档时已在位，起任日未载':
        row.kind==='accession'?(row.to?.id===id?'登基'+(row.from?'，前君为'+row.from.name:'，前君未载'):
          '继任者为'+row.to.name):royalKindText[row.kind];
      return '<li><time>'+esc(row.kind==='baseline'?'自立档起':chronicleDate(row.tick))+'</time>'+esc(clause)+'</li>';
    }).join('');
    dialog('royal-brief',person.name+' · 王统简传','<div class="royal-people"><button type="button" data-royal-realm="'+book.id+'">返回'+esc(book.name)+'国王统</button></div>'+
      '<p class="quiet">'+esc(book.name)+'国 · 原人物记录不再保留，以下为交接档案中的简传。</p>'+
      '<p>'+esc([person.house||'',person.died!=null?'享年 '+(person.age??'未载'):''].filter(Boolean).join(' · '))+'</p>'+
      '<ol class="biography-timeline">'+rows+'</ol>');
  }

  function showHistory(filter=historyFilter){
    historyFilter=filter;warLiveStamp='';
    const events=world.history.filter(event=>filter==='all'||filter==='kingdom'&&event.kingdom||
      filter==='favorite'&&(event.favorite||S.personAt(world,event.unit)?.favorite)||filter==='relic'&&O.relicEvent(event));
    const tabs=[['all','全部'],['war-archive','战事档案'],['royal-archive','王位传承'],['kingdom','王国与战争'],['favorite','星标人物'],['relic','名器与氏族']];
    dialog('history','世界编年史','<div class="history-tabs" aria-label="编年史筛选">'+tabs.map(([id,label])=>
      '<button type="button" data-history-filter="'+id+'" aria-pressed="'+(id===filter)+'">'+label+'</button>').join('')+'</div>'+
      (filter==='war-archive'?warArchiveHtml():filter==='royal-archive'?royalArchiveHtml():'<div class="history-list">'+(events.length?events.slice(0,160).map(event=>{
        const destination=O.eventDestination(world,event);
        return '<button type="button" data-event="'+event.sequence+'" '+(!destination?'disabled':'')+
          ' class="'+(O.relicEvent(event)?'relic-event':event.favorite?'star-event':'')+'"><small>'+chronicleDate(event.tick)+' · '+esc(event.type)+
          (destination?.liveRaid?' · 当前流寇位置':'')+'</small>'+esc(event.message)+'</button>';
      }).join(''):'<p class="quiet">此类纪事尚未发生。</p>')+'</div>'));
  }
  function showFavorites(){
    const {living,deceased}=O.favoriteDirectory(world);
    const group=(title,people,dead)=>'<section class="inspect-section" data-favorite-group="'+(dead?'deceased':'living')+'"><h3>'+title+' · '+people.length+' 人</h3>'+
      (people.length?'<div class="history-list">'+people.map(unit=>{
        const camp=S.reportCamp(world,unit.camp);
        const summary=dead?['已故','享年 '+S.ageOf(world,unit)+' 岁',Number.isFinite(unit.diedDay)?chronicleDate(unit.diedDay*S.DAY):''].filter(Boolean):
          [camp?.name,K.office(world,unit),'在世 · 跟随'].filter(Boolean);
        return '<button type="button" data-track="'+unit.id+'"><strong>'+esc(unit.card.name)+(dead?' · 生平':'')+'</strong><small>'+esc(summary.join(' · '))+'</small></button>';
      }).join('')+'</div>':'<p class="quiet">'+(dead?'暂无已故星标人物。':'暂无在世星标人物。')+'</p>')+'</section>';
    dialog('favorites','星标人物',group('在世',living,false)+group('故人列传',deceased,true));
  }
  function jumpHistorySite(sequence,unitId){
    const site=O.historySite(world,sequence,unitId);
    if(!site){toast('这段纪事没有保留确切地点。');return;}
    rememberNewsOrigin(true);clearTool();closeInspector();view.focus(site.p);
    if(view.camera.scale<12)view.zoom(12/view.camera.scale);
    historyWatch={...site,until:performance.now()+7000};
    toast('历史地点 · '+site.type+' · '+chronicleDate(site.tick));
  }
  function jumpToEvent(sequence){
    const match=event=>event.sequence===sequence;
    const record=world.history.find(match) ?? world.events.find(match);
    const destination=record && O.eventDestination(world,record);
    if(!destination)return;
    if(modal.open)modal.close();
    clearTool();following=false;
    if(destination.kind)openInspector(destination.kind,destination.id);else closeInspector();
    view.focus(destination.p);
    scrollInspectorTarget($('inspector-content').querySelector('[data-chronicle-entry="'+sequence+'"]'));
  }
  let cityRealmFocus=null,cityRealmRendered='';
  function realmCitiesHtml(id){
    const realm=world.tribes[id];
    if(!realm)return '<p class="quiet">此王国已不存在。</p><button type="button" data-realm-list>诸侯总览</button>';
    const sites=world.camps.filter(c=>c.formed&&c.tribe===id).map(c=>({c,loyal:cityLoyalty(c)}));
    sites.sort((a,b)=>Number(b.c.id===realm.seat)-Number(a.c.id===realm.seat)||
      Number(Boolean(b.loyal?.pending))-Number(Boolean(a.loyal?.pending))||
      (a.loyal?.total??0)-(b.loyal?.total??0)||a.c.id-b.c.id);
    return '<p class="quiet">'+sites.length+' 座城池 · 管辖上限 '+(realm.maxCities??2)+' · '+esc(S.namingStyleLabel(realm.nameStyle??'local'))+'</p>'+
      sites.map(({c,loyal})=>{
        const lord=S.leaderOf(world,c),capture=c.capture>0?' · 争夺 '+esc(captureLabel(c.capture))+'%':'';
        return '<section class="inspect-section" data-owned-city="'+c.id+'"><h3>'+
          (c.id===realm.seat?'首都':'分城')+' · '+esc(c.name)+'</h3><p>'+esc(lord?.card.name??'城主空缺')+
          ' · '+S.members(world,c).length+' 人'+(c.army?.soldiers.length?' · 军 '+c.army.soldiers.length+' 人':'')+capture+'</p>'+
          (loyal?'<p style="color:'+(loyal.total<0?'#efa18a':'#d4e4c6')+'">忠诚 '+num(loyal.total)+' 分 · '+loyal.label+'</p>':'')+
          '<button type="button" data-city-jump="'+c.id+'" data-city-owner="'+id+'">查看城池</button></section>';
      }).join('')+'<button type="button" data-realm-list>诸侯总览</button>';
  }
  function showRealmCities(id){
    cityRealmFocus=id;cityRealmRendered=realmCitiesHtml(id);dialog('realm-cities',K.name(world,id)+'国 · 所属城池',cityRealmRendered);
  }
  function refreshRealmCities(){
    if(!modal.open||modalKind!=='realm-cities')return;
    const body=$('dialog-body'),next=realmCitiesHtml(cityRealmFocus);
    if(cityRealmRendered===next)return;
    cityRealmRendered=next;
    const scroll=body.scrollTop,focus=document.activeElement?.dataset.cityJump;
    body.innerHTML=next;body.scrollTop=scroll;
    if(focus)body.querySelector('[data-city-jump="'+focus+'"]')?.focus({preventScroll:true});
  }
  function showRealms(){
    const rows=K.overview(world);
    dialog('realms','诸侯总览',rows.length?'<div class="realm-table"><table><thead><tr><th>王国</th><th>国王</th><th>城池</th><th>人口</th><th>兵力</th><th>外交</th></tr></thead><tbody>'+
      rows.map(realm=>'<tr><td><button type="button" data-realm="'+realm.capital+'"><span style="color:'+V.tribeColor(realm.id,world)+'">'+flagSvg(realm.id)+'</span>'+esc(realm.name)+'国</button></td>'+
        '<td>'+esc(realm.king?.card.name??'王位空缺')+' <button type="button" data-royal-realm="'+realm.id+'">王统</button></td><td><button type="button" data-realm-cities="'+realm.id+'">'+realm.cities+' 城</button></td><td>'+realm.population+'</td><td>'+realm.soldiers+'</td><td>'+
        esc([realm.wars.length?'交战 '+realm.wars.join('、'):'',realm.allies.length?'结盟 '+realm.allies.join('、'):''].filter(Boolean).join(' · ')||'和平')+'</td></tr>').join('')+
        '</tbody></table></div>':'<p>山河尚未建立王国。</p>');
  }

  function showOdds(){
    const normal=S.gachaRates('normal'), jade=S.gachaRates('jade');
    const rows=[['N','N','n'],['R','R','r'],['SR','SR','sr'],['SR+','SR','plus'],['SSR','SSR','ssr'],['UR','UR','ur']];
    const pct=w=>(w/100).toLocaleString('zh-CN',{maximumFractionDigits:2})+'%';
    dialog('odds','抽卡概率与保底规则','<table class="odds-table"><thead><tr><th>品阶</th><th>金币卷（100 金币）</th><th>古玉秘卷（10 古玉）</th></tr></thead><tbody>'+
      rows.map(([label,cls,key])=>'<tr class="rank-'+cls+'"><td>'+label+'</td><td>'+pct(normal[key])+'</td><td>'+pct(jade[key])+'</td></tr>').join('')+
      '</tbody></table>'+
      '<section class="inspect-section"><h3>50 抽双轨保底礼卷</h3>'+
      '<p class="quiet">• <b>金币卷</b>（基础/断代/6 地域卷稀有度概率完全一致）：累计 <b>25 抽</b>送「保底 SR+ 包」（SR系 : SSR = 10:1），累计 <b>50 抽</b>送「随机 SSR 包」。</p>'+
      '<p class="quiet">• <b>古玉秘卷</b>（剔除 N 卡，高 SSR/UR 概率）：累计 <b>25 抽</b>送「保底 SSR+ 包」（SSR : UR = 10:1），累计 <b>50 抽</b>送「随机 UR 包」。</p></section>'+
      '<section class="inspect-section"><h3>重复名士与轮回</h3>'+
      '<p class="quiet">• 若抽中的历史名士<b>已在手牌未投放或仍在世</b>，不生成同名分身，自动返还 <b>50 古玉</b>（相当于 5 抽）。</p>'+
      '<p class="quiet">• 若该名士<b>已投放世界且已逝世</b>，再次抽中可重新获得，卡面标注「第 N 轮回」。</p></section>');
  }
  function showSettings(){
    dialog('settings','存档与世界','<div class="dialog-actions"><button type="button" data-settings="save">保存世界</button>'+
      '<button type="button" data-settings="export">导出存档</button><button type="button" data-settings="import">导入存档</button>'+
      '<button type="button" data-settings="export-full">导出完整备份</button>'+
      '<input type="file" id="import-file" accept=".json,application/json" hidden>'+
      (L.canStart(world)?'<button type="button" data-settings="founders">双雄开局</button>':'')+'</div><p class="quiet">当前种子 '+world.seed+
      ' · 160 × 112 地块</p><p class="quiet">普通存档只带世界与钱包；完整备份还包含功业及领取状态。两种文件都从「导入存档」恢复。</p><section class="inspect-section"><h3>新建世界</h3><label class="form-row">地形<select id="new-shape"><option value="continent">大陆</option><option value="islands">群岛</option></select></label>'+
      '<label class="form-row">种子<input id="seed-input" type="number" min="1" max="2147483646" value="'+world.seed+'"></label>'+
      '<div class="dialog-actions" style="margin-top:.55rem"><button type="button" data-settings="random">随机种子</button><button type="button" data-settings="new">生成新世界</button></div>'+
      '<p class="quiet">新建会替换本版的自动存档，可先导出留存。</p></section>'+
      '<section class="inspect-section"><p class="quiet">演武将在后续作为大世界的快进剧本开放。</p></section>');
    $('new-shape').value=world.scenario==='islands'?'islands':'continent';
  }
  function replaceWorld(next,rate=0,persist=true){
    historyBook?.clearJournal?.();
    world=next;grab=null;drag=null;hover=-1;skyEffects=[];seen=world.eventSequence??0;lastHotspot=null;lastHotspotBoat=null;lastHotspotRaid=null;watchedSiege=null;handRankFilter='ALL';tableReset();
    heardBattle=world.warClock;
    view.setWorld(world);S.syncAchievements?.(world);changeSpeed(rate,true);renderHand();renderTotals();updateHint();dirty=true;if(persist)save();modal.close();
  }
  function tableReset(){
    creatorOpen=false;justArrived=null;clearTool();closeInspector();resetNewsOrigin();tickerEvent=null;$('ticker').hidden=true;historyFilter='all';
  }
  function changeSetting(action){
    if(action==='save'){save(true);return;}
    if(action==='founders'){startFounders();return;}
    if(action==='random'){$('seed-input').value=1+Math.floor(Math.random()*2147483645);return;}
    if(action==='import'){$('import-file').click();return;}
    if(action==='import-cancel'){pendingImport=null;showSettings();return;}
    if(action==='import-apply'){
      if(!pendingImport)return;
      try{
        const record=pendingImport;
        progress.install(record);
        pendingImport=null;loadNotice='';
        replaceWorld(record.world,0,false);
        toast(record.complete?'已恢复世界、钱包与功业。':'已导入世界；当前浏览器的功业未改变。');
      }catch{toast('未能写入存档，当前世界未替换。');}
      return;
    }
    if(action==='export' || action==='export-full'){
      const full=action==='export-full';
      const contents=full?progress.exportFull(world):S.serialize(world);
      const url=URL.createObjectURL(new Blob([contents],{type:'application/json'}));
      const link=document.createElement('a');
      link.href=url;link.download='山河列传-'+world.seed+(full?'-完整备份':'')+'.json';link.hidden=true;
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      return;
    }
    if(action==='new'){
      const seed=Number($('seed-input').value), shape=$('new-shape').value;
      if(!Number.isSafeInteger(seed)||seed<1||seed>2147483646){toast('种子需为 1 到 2147483646 的整数。');return;}
      dialog('confirm','生成新世界','<p>将生成种子 '+seed+' 的'+(shape==='islands'?'群岛':'大陆')+'，并替换当前自动存档。</p>'+
        '<div class="dialog-actions" style="margin-top:.7rem"><button type="button" data-settings="back">返回</button><button type="button" data-confirm-seed="'+seed+'" data-shape="'+shape+'">确认生成</button></div>');
    }else if(action==='back')showSettings();
  }

  function startFounders(){
    const founded=L.quickStart(world);
    if(!founded){toast('双雄开局需要两处足以定居的无人陆地。');return;}
    if(modal.open)modal.close();
    clearTool();renderTotals();renderHand();dirty=true;
    if(!speed)changeSpeed(1);
    flashNews();save();
  }

  function campAt(tile){
    const actual=world.camps.find(camp=>camp.p===tile || camp.buildings.some(item=>item.p===tile));
    if(actual)return actual;
    const z=B.zoneAt(tile),owner=world.zones[z];
    return S.reportCamp(world,world.zoneCamps[z]||world.tribes[owner]?.seat);
  }
  function mapClick(p,local){
    if(p<0){closeInspector();return;}
    const unit=view.pick(local.x,local.y);
    if(attackPicker!=null){
      if(!unit||unit.id===attackPicker){toast('请选择另一名在世人物。');return;}
      const result=S.commandAttack(world,attackPicker,unit.id);
      if(result){toast(result);return;}
      clearTool();dirty=true;renderInspector();toast('攻击指令已下达。');if(!speed)changeSpeed(1);return;
    }
    if(selectedCard!=null){
      const leavingFounders=L.canStart(world);
      const placed=world.cards.findIndex(card=>card.id===selectedCard);
      const person=S.deploy(world,selectedCard,p);
      if(!person){toast('请选择可通行的陆地投放。');return;}
      sound.play('land');
      if(bookPickId===selectedCard){
        // A book reveal is a deliberate single placement. Never arm an unrelated card behind it.
        justArrived={id:person.id,until:performance.now()+9000};creatorOpen=false;clearTool();
        view.focus(person.p);
      }else selectedCard=world.cards[Math.min(placed,world.cards.length-1)]?.id??null;
      openInspector('unit',person.id);renderHand();setTools();updateHint();dirty=true;
      if(leavingFounders)renderTotals();
      if(!speed)changeSpeed(1);return;
    }
    if(['war','peace','revolt'].includes(tool)){
      const camp=campAt(p);
      if(!camp?.formed){toast('请选择王国领地或城池。');return;}
      if(tool==='revolt'){
        const problem=K.revolt(world,camp.id,true);
        if(problem)toast(problem);
        else{dirty=true;flashNews();openInspector('camp',camp.id);if(!speed)changeSpeed(1);}
        return;
      }
      if(tool==='peace'){
        const n=B.forcePeace(world,camp.id);
        toast(n?camp.name+'已立即停战。':'该王国暂无交战或敌意。');dirty||=Boolean(n);if(n){renderTotals();renderInspector();}flashNews();
      }else if(warFirst==null){warFirst=camp.id;updateHint();}
      else{
        const result=B.forceWar(world,warFirst,camp.id);
        if(result)toast(result);
        else{
          observe();dirty=true;flashNews();
          toast(speed?'已宣战。出现「战火」后可跳到现场。':'已宣战，时间仍暂停。继续后军队才会行动。');
        }
      }
      return;
    }
    if(tool==='raid'){
      const raid=root.ShanheWorldConflict.spawnRaid(world,p);
      if(!raid){toast('请选择陆地，或等待现有流寇撤离。');return;}
      dirty=true;flashNews();if(!speed)changeSpeed(1);return;
    }
    if(tool==='animal'){
      const spots=B.brush(p,brush).sort((a,b)=>S.distance(a,p)-S.distance(b,p));
      const at=spots.find(q=>S.isWalkable(world.map,q)&&!S.isWater(world.map.tiles[q])&&!world.map.fire?.[q]);
      const count=at==null?0:L.spawn(world,animalKind,at,brush===1?1:brush===3?2:3).length;
      if(!count){toast('请选择安全陆地，或等待同类种群腾出空间。');return;}
      dirty=true;sound.play('land');return;
    }
    if(tool==='bless'||tool==='thunder'){
      skyEffects.push({type:tool,p,size:brush,at:performance.now()});
      const cells=B.brush(p,brush);
      if(tool==='bless')toast('赐福 '+B.bless(world,cells)+' 名居民。');
      else{B.thunder(world,p,cells);sound.play('thunder');flashNews();}
      dirty=true;renderInspector();return;
    }
    const moored=view.pickMooredBadge(local.x,local.y);
    if(moored){openInspector('boat',moored.id);return;}
    const animal=view.pickAnimal(local.x,local.y),boat=view.pickBoat(local.x,local.y),recruit=view.pickRecruit(local.x,local.y),raider=view.pickRaider(local.x,local.y);
    if(view.pickTree(local.x,local.y)){openInspector('tree',world.tree.p);return;}
    const tree=view.pickFrontTree(local.x,local.y);
    const mountain=view.pickFrontMountain(local.x,local.y);
    const structure=view.pickStructure(local.x,local.y,unit,animal,boat,tree,mountain,recruit,raider);
    if(structure!=null){openInspector('building',structure);return;}
    const front=view.pickFrontEntity(unit,animal,boat,tree,mountain,recruit,raider);
    if(front?.kind==='mountain'){closeInspector();toast('山岩 · 不可通行');return;}
    if(front){openInspector(front.kind,front.id);return;}
    if(animal){openInspector('animal',animal.id);return;}
    if(boat&&(!unit||S.isWater(world.map.tiles[p]))){openInspector('boat',boat.id);return;}
    if(unit){openInspector('unit',unit.id);return;}
    if(recruit){openInspector('recruit',recruit.id);return;}
    if(raider){openInspector('raider',raider.id);return;}
    if(world.ford&&S.isWalkable(world.map,p)&&(p===world.ford.p||world.map.tiles[p]===S.T.ford&&S.distance(p,world.ford.p)<=1)){
      openInspector('ford',world.ford.p);return;
    }
    const directSite=world.camps.find(item=>item.p===p||item.buildings.some(building=>building.p===p));
    const resource=view.pickResource(local.x,local.y);
    // A real tree canopy can extend over a settlement tile. Actual selected
    // people, structures, boats, animals and the golden tree already won.
    if(resource!=null&&(!directSite||O.resourceAt(world,resource)?.type==='wood')){
      openInspector('resource',resource);return;
    }
    const site=directSite ?? (bounds&&!S.isWater(world.map.tiles[p])?campAt(p):null);
    if(site){openInspector('camp',site.id);return;}
    closeInspector();
  }
  const local=e=>{const rect=canvas.getBoundingClientRect();return {x:e.clientX-rect.left,y:e.clientY-rect.top};};
  function terrainTool(){return ['raise','dredge','forest','ore','rain'].includes(tool);}
  function applyBrush(p,cells){
    if(tool==='rain'){
      B.rain(world,cells);skyEffects.push({type:'rain',p,cells:cells.slice(-80),at:performance.now()});
      sound.play('rain');
    }else{
      B.terrain(world,tool==='ore'?oreKind:tool,cells);sound.play('brush');
    }
    dirty=true;
  }
  function paint(p){
    if(p<0)return;
    const from=drag.last??p, ax=S.xOf(from), ay=S.yOf(from), dx=S.xOf(p)-ax,dy=S.yOf(p)-ay;
    const steps=Math.max(1,Math.abs(dx),Math.abs(dy)), cells=[];
    for(let i=0;i<=steps;i++){
      const next=S.index(Math.round(ax+dx*i/steps),Math.round(ay+dy*i/steps));
      for(const at of B.brush(next,brush))if(!drag.seen.has(at)){drag.seen.add(at);cells.push(at);}
    }
    if(cells.length)applyBrush(p,cells);
    drag.last=p;
  }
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
    watchedVoyage=null;watchedRaid=null;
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
  canvas.addEventListener('pointerleave',()=>{if(!drag){hover=-1;updateHint();}});
  canvas.addEventListener('contextmenu',event=>event.preventDefault());
  canvas.addEventListener('wheel',event=>{
    event.preventDefault();following=false;watchedVoyage=null;watchedRaid=null;const point=local(event);view.zoom(event.deltaY<0?1.17:1/1.17,point);
    hover=view.tileAt(point.x,point.y);updateHint();
  },{passive:false});

  document.addEventListener('keydown',event=>{
    if(!event.repeat)sound.unlock();
    const key=event.key.toLowerCase();
    if(modal.open || $('history-book')?.open)return;
    if(key==='escape'){observe();closeInspector();return;}
    if(event.target.matches?.('input,select,textarea') || key===' '&&event.target.matches?.('button'))return;
    const deltas={w:[0,-1],arrowup:[0,-1],s:[0,1],arrowdown:[0,1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]};
    if(deltas[key]&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
      event.preventDefault();following=false;watchedVoyage=null;watchedRaid=null;const [x,y]=deltas[key];view.camera.x+=x*4;view.camera.y+=y*4;view.clampCamera();
    }else if(key===' '){event.preventDefault();space=true;}
    else if(key==='enter'&&event.target===canvas){
      const rect=canvas.getBoundingClientRect(),point={x:rect.width/2,y:rect.height/2},p=view.tileAt(point.x,point.y);
      if(terrainTool()){if(p>=0)applyBrush(p,B.brush(p,brush));}else mapClick(p,point);
    }
  });
  document.addEventListener('keyup',event=>{if(event.key===' ')space=false;});
  document.addEventListener('pointerdown',()=>sound.unlock(),true);
  document.addEventListener('click',event=>{
    const button=event.target.closest?.('button');
    if(button && !button.disabled && !button.dataset.draw && !['sound','quick-start'].includes(button.id) && !button.closest('#history-book'))sound.play('click');
  });
  window.addEventListener('blur',()=>{space=false;grab=null;drag=null;canvas.classList.remove('dragging');});
  for(const button of document.querySelectorAll('[data-speed]'))button.addEventListener('click',()=>changeSpeed(Number(button.dataset.speed)));
  for(const button of document.querySelectorAll('[data-tab]'))button.addEventListener('click',()=>creatorOpen&&tab===button.dataset.tab?observe():chooseTab(button.dataset.tab));
  for(const button of document.querySelectorAll('[data-brush]'))button.addEventListener('click',()=>{
    brush=Number(button.dataset.brush);setTools();
    if(tool)canvas.focus({preventScroll:true});
  });
  $('clear-tool').addEventListener('click',observe);
  $('tool-panel').addEventListener('click',event=>{
    const button=event.target.closest('button'); if(button?.dataset.tool)selectTool(button.dataset.tool);
    else if(button?.id==='ore-kind'){oreKind=oreKind==='ore'?'iron':'ore';setTools();}
    else if(button?.id==='animal-kind'){animalKind=animalKind==='deer'?'wolf':'deer';setTools();}
  });
  $('hand').addEventListener('click',event=>{
    const button=event.target.closest('[data-card]');if(!button)return;
    const key=Number(button.dataset.card), next=selectedCard===key?null:key;clearTool();selectedCard=next;setTools();updateHint();
  });
  const historyBook=root.ShanheHistoryBook?.mount($('history-book'),{
    world:()=>world, storage:browserStorage, claimAchievement:action=>{
      try{const result=progress.claim(world,action);if(result.ok || result.count>0)dirty=false;return result;}
      catch{toast('保存失败，古玉和领取状态都已恢复，请稍后重试。');return null;}
    }, save, renderHand, renderTotals, toast, flushAchievements, soundEnabled:()=>audioOn,
    drawFace:(el,card)=>view.face(el,card),
    drawFolioFigure:(el,card)=>view.folioFigure(el,card),
    toggleSound:()=>$('sound').click(),
    personChronicle:unit=>O.personChronicle(world,unit),
    chronicleDate,
    onOpen(){
      preBookSpeed=speed;
      if(speed>0)changeSpeed(0);
    },
    onClose(){
      $('book-start-choice').hidden=true;
      if(preBookSpeed>0)changeSpeed(preBookSpeed);
      preBookSpeed=0;
      renderTotals();
    },
    deploy(card) {
      if(!world.cards.some(item=>item.id===card.id))return;
      chooseTab('cards');
      clearTool();selectedCard=card.id;bookPickId=card.id;setTools();updateHint();
      canvas.focus({preventScroll:true});
      toast('已选中 '+S.cardRank(card)+' '+card.name+'，点击地图陆地即可投放。');
    },
    enterWorld() {
      if(world.cards.length)chooseTab('cards');
      if(speed===0 && world.units.length)changeSpeed(1);
    },
  });
  $('open-book-hud')?.addEventListener('click',()=>historyBook?.open(10));
  $('open-history-book')?.addEventListener('click',()=>historyBook?.open(10));
  $('hand-filters')?.addEventListener('click',event=>{
    const button=event.target.closest('[data-rank-filter]');if(!button)return;
    handRankFilter=button.dataset.rankFilter;renderHand();
  });
  function updateTerritoryButton(){
    const [layer,label]=MAP_LAYERS[mapLayerIndex];
    bounds=layer!=='terrain';
    $('territory').setAttribute('aria-pressed',String(bounds));
    $('territory-label').textContent=label;
  }
  $('territory').addEventListener('click',()=>{
    mapLayerIndex=(mapLayerIndex+1)%MAP_LAYERS.length;
    updateTerritoryButton();
  });
  $('laws').addEventListener('click',showLaws);$('history').addEventListener('click',()=>showHistory());
  $('realms').addEventListener('click',showRealms);
  $('quick-start').addEventListener('click',startFounders);
  $('book-founders').addEventListener('click',()=>{
    if(!L.canStart(world))return;
    $('history-book').querySelector('[data-book="close"]').click();
    startFounders();
  });
  let newsOrigin=null;
  const newsReturn=$('ticker-return'), battleReturn=$('battle-return');
  function rememberNewsOrigin(fromBattle=false){
    if(!newsOrigin){
      const {x,y,scale}=view.camera;
      newsOrigin={x,y,scale,selected:selected?{...selected}:null,following,scrollTop:$('inspector').scrollTop,unitDetail:unitInsightSelection?.world===world&&unitInsightSelection.id===selected?.id?unitInsightSelection.key:null};
    }
    (fromBattle?battleReturn:newsReturn).hidden=false;
  }
  function resetNewsOrigin(){newsOrigin=null;newsReturn.hidden=true;battleReturn.hidden=true;}
  function returnToObservation(){
    if(!newsOrigin)return;
    const origin=newsOrigin;
    resetNewsOrigin();clearTool();closeInspector();
    Object.assign(view.camera,{x:origin.x,y:origin.y,scale:Math.max(view.camera.fit,origin.scale)});
    view.clampCamera();
    if(origin.selected){
      openInspector(origin.selected.kind,origin.selected.id);
      following=Boolean(selected&&origin.following);
      if(selected){
        if(selected.kind==='unit'&&origin.unitDetail)unitInsightSelection={world,id:selected.id,key:origin.unitDetail};
        renderInspector();
        $('inspector').scrollTop=origin.scrollTop;
      }
    }
    canvas.focus({preventScroll:true});
  }
  newsReturn.addEventListener('click',returnToObservation);
  battleReturn.addEventListener('click',returnToObservation);
  $('ticker-site').addEventListener('click',()=>{
    const site=O.newsDestinations(world,tickerEvent).site;
    if(site===null)return;
    rememberNewsOrigin();clearTool();closeInspector();view.focus(site);
  });
  $('ticker-person').addEventListener('click',()=>{
    const {person:target,raid}=O.newsDestinations(world,tickerEvent);
    if(raid!==null){rememberNewsOrigin();clearTool();closeInspector();view.focus(raid);return;}
    if(!target)return;
    rememberNewsOrigin();clearTool();openInspector('unit',target.id);
    following=target.alive;
    if(target.alive)view.focus(target.p);
    else jumpUnitSection('life');
  });
  $('sound').addEventListener('click',()=>{
    audioOn=!audioOn;updateSound();
    try{browserStorage.setItem(SOUND_PREF,audioOn?'on':'off');}catch{}
    if(audioOn){sound.unlock();sound.play('click');}
  });
  $('settings').addEventListener('click',showSettings);$('odds').addEventListener('click',showOdds);
  $('zoom-in').addEventListener('click',()=>{watchedVoyage=null;watchedRaid=null;view.zoom(1.2);});$('zoom-out').addEventListener('click',()=>{watchedVoyage=null;watchedRaid=null;view.zoom(1/1.2);});
  $('zoom-fit').addEventListener('click',()=>{following=false;watchedVoyage=null;watchedRaid=null;view.fit();});
  $('minimap-toggle').addEventListener('click',event=>{
    minimap.hidden=!minimap.hidden;
    event.currentTarget.setAttribute('aria-expanded',String(!minimap.hidden));
    event.currentTarget.querySelector('span').textContent=minimap.hidden?'▸':'▾';
  });
  let minimapPointer=null;
  function focusFromMinimap(event,zoom){
    const rect=minimap.getBoundingClientRect();
    const tile=(value,edge,border,size,tiles)=>Math.max(0,Math.min(tiles-1,Math.floor((value-edge-border)*tiles/size)));
    const x=tile(event.clientX,rect.left,minimap.clientLeft,minimap.clientWidth,S.WIDTH);
    const y=tile(event.clientY,rect.top,minimap.clientTop,minimap.clientHeight,S.HEIGHT);
    following=false;watchedVoyage=null;watchedRaid=null;view.focus(S.index(x,y),zoom);
  }
  minimap.addEventListener('pointerdown',event=>{
    if(event.button!==0 || minimapPointer!=null)return;
    minimapPointer=event.pointerId;
    minimap.setPointerCapture(event.pointerId);
    focusFromMinimap(event,true);
  });
  minimap.addEventListener('pointermove',event=>{
    if(event.pointerId===minimapPointer)focusFromMinimap(event,false);
  });
  minimap.addEventListener('lostpointercapture',()=>{minimapPointer=null;});
  minimap.addEventListener('keydown',event=>{
    const delta={ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowUp:[0,-4],ArrowDown:[0,4]}[event.key];
    if(!delta)return;
    event.preventDefault();following=false;watchedVoyage=null;watchedRaid=null;
    view.camera.x+=delta[0];view.camera.y+=delta[1];view.clampCamera();
  });
  $('battle-jump').addEventListener('click',()=>{
    const points=O.hotspots(world);
    if(!points.length){toast('四海升平');return;}
    let previous=lastHotspotBoat==null?-1:points.findIndex(point=>point.boatId===lastHotspotBoat), nearest=12;
    if(previous<0&&lastHotspotRaid!=null){
      const raid=world.raids.find(r=>r.id===lastHotspotRaid);
      const member=raid?.people.find(u=>u.key===watchedRaid?.key && u.hp>0)??raid?.people.find(u=>u.hp>0);
      if(member)for(const [index,point] of points.entries())if(point.raidId===lastHotspotRaid){
        const d=S.distance(member.p,point.p);if(previous<0||d<nearest){previous=index;nearest=d;}
      }
    }
    if(previous<0&&lastHotspot!=null)for(const [index,{p}] of points.entries()){
      const distance=S.distance(lastHotspot,p);
      if(distance<nearest){previous=index;nearest=distance;}
    }
    const index=(previous+1)%points.length;
    const count=points.length>1?'战区 '+(index+1)+'／'+points.length:'';
    focusBattle(points[index],count);
  });
  function warContactMatches(person,opponent,sides){
    if(!person||opponent?.kind!=='unit'||!sides||!K.enemies(world,...sides))return false;
    const other=S.personAt(world,opponent.inspectId),a=S.reportCamp(world,person.camp)?.tribe,b=S.reportCamp(world,other?.camp)?.tribe;
    return a!==b&&sides.includes(a)&&sides.includes(b);
  }
  // Frame the real contact, shared by the resident's inspector and war archive.
  function focusContactView(person,opponent,warSides=null){
    const rect=canvas.getBoundingClientRect(),tiles=[person.p,opponent.p];
    if(opponent.escort)tiles.push(opponent.escort.allyP);
    const xs=tiles.map(S.xOf),ys=tiles.map(S.yOf),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
    view.camera.x=(minX+maxX)/2+.5;view.camera.y=(minY+maxY)/2+.5;
    view.camera.scale=Math.max(view.camera.fit,Math.min(22,rect.width/(maxX-minX+5),rect.height/(maxY-minY+7)));
    view.clampCamera();
    contactWatch={id:person.id,key:opponent.key,allyKey:opponent.escort?.allyKey??null,until:performance.now()+4200,warSides};
  }
  function focusBattle(destination,count=''){
    rememberNewsOrigin(true);
    lastHotspot=destination.p;lastHotspotBoat=destination.boatId??null;lastHotspotRaid=destination.raidId??null;
    clearTool();following=false;
    const city=destination.kind===3?world.camps.find(camp=>camp.formed&&camp.p===destination.p):null;
    const compactSiege=Boolean(city&&matchMedia('(max-width:650px)').matches);
    if(city&&!compactSiege)openInspector('camp',city.id);
    else closeInspector();
    watchedSiege=city?.id??null;
    view.focus(lastHotspot);
    if(destination.boatId!=null){
      if(view.camera.scale<10)view.zoom(10/view.camera.scale);
      const boat=world.boats.find(b=>b.id===destination.boatId);
      if(boat&&O.landingParty(world,boat)){
        watchedVoyage={id:boat.id,started:boat.started,at:boat.landing.p,sequence:world.eventSequence,
          crew:(boat.passengers??boat.people??[]).filter(id=>S.personAt(world,id)?.embarked===boat.id),p:boat.p};
      }
    }
    const fleet=destination.boatId!=null?world.camps.find(camp=>camp.id===destination.campId):null;
    if(fleet)toast((count?count+' · ':'')+O.warCampLabel(world,fleet)+'军船 · '+destination.crew+' 人出征');
    else if(destination.field){
      const pair=destination.pair,person=pair?S.personAt(world,pair.id):null;
      const opponent=person?O.battleContact(world,person):null;
      if(pair&&opponent?.key===pair.key&&opponent.inspectId===pair.otherId&&warContactMatches(person,opponent,pair.sides)){
        focusContactView(person,opponent,pair.sides);
        toast((count?count+' · ':'')+person.card.name+' · '+opponent.label);
      }else{
        if(view.camera.scale<12)view.zoom(12/view.camera.scale);
        toast((count?count+' · ':'')+'野外交锋');
      }
    }
    else if(destination.raidId!=null){
      const raid=world.raids.find(r=>r.id===destination.raidId && S.dayOf(world)<r.ends);
      const member=raid?.people.find(u=>u.key===destination.raiderKey&&u.hp>0)??raid?.people.find(u=>u.hp>0);
      if(member){
        watchedRaid={id:raid.id,key:member.key};
        if(view.camera.scale<12)view.zoom(12/view.camera.scale);
        toast((count?count+' · ':'')+'跟拍流寇 · '+raid.people.filter(u=>u.hp>0).length+' 人');
      }
    }else if(count)toast(count);
  }
  $('favorites-jump').addEventListener('click',showFavorites);
  $('inspector-close').addEventListener('click',closeInspector);
  $('unit-inspector-nav').addEventListener('click',event=>{
    const button=event.target.closest('button[data-unit-section]');
    if(button)jumpUnitSection(button.dataset.unitSection);
  });
  $('inspector-content').addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.raiderKey&&selected?.kind==='raider'){
      const info=raiderAt(button.dataset.raiderKey),current=raiderAt(selected.id);
      if(info&&current&&info.raidId===current.raidId){openInspector('raider',info.key);view.focus(info.p);}
      else renderInspector();
      return;
    }
    if(button.dataset.recruitKey&&selected?.kind==='unit'){
      const info=recruitAt(button.dataset.recruitKey);
      if(info&&info.ownerId===selected.id){
        openInspector('recruit',info.key);view.focus(info.p);if(view.camera.scale<12)view.zoom(12/view.camera.scale);
      }else{toast('该召唤部曲已离场');renderInspector();}
      return;
    }
    if(button.dataset.historySite!=null&&selected?.kind==='unit'){jumpHistorySite(Number(button.dataset.historySite),selected.id);return;}
    if(button.dataset.event){jumpToEvent(Number(button.dataset.event));return;}
    if(button.dataset.realmCities){showRealmCities(Number(button.dataset.realmCities));return;}
    if(button.dataset.royalRealm){showRoyal(Number(button.dataset.royalRealm));return;}
    if(button.dataset.cityDirectory!=null&&selected?.kind==='camp'){
      const camp=S.reportCamp(world,selected.id),key=button.dataset.cityDirectory;
      if(!camp)return;
      const state=cityDirectory?.world===world&&cityDirectory.id===camp.id?cityDirectory:null;
      if(key==='toggle')cityDirectory=state?null:{world,id:camp.id,group:'all',page:0};
      else if(state&&SITE_GROUPS.some(g=>g[0]===key)){state.group=key;state.page=0;}
      else if(state&&(key==='prev'||key==='next')){
        const n=citySites(camp).filter(site=>state.group==='all'||site.group===state.group).length;
        state.page=Math.max(0,Math.min(Math.max(0,Math.ceil(n/8)-1),Math.min(state.page,Math.max(0,Math.ceil(n/8)-1))+(key==='next'?1:-1)));
      }
      renderInspector();
      [...$('inspector-content').querySelectorAll('[data-city-directory]')].find(b=>b.dataset.cityDirectory===key&&!b.disabled)?.focus({preventScroll:true});return;
    }
    if(button.dataset.citySite!=null&&selected?.kind==='camp'){
      const p=Number(button.dataset.citySite),site=O.structureAt(world,p);
      if(site?.camp?.id===selected.id){
        rememberNewsOrigin(true);clearTool();openInspector('building',p);view.focus(p);if(view.camera.scale<12)view.zoom(12/view.camera.scale);
      }
      return;
    }
    if(button.dataset.projectSite){
      const camp=selected?.kind==='camp'?S.reportCamp(world,selected.id):null;
      const p=Number(button.dataset.projectSite);
      if(camp?.project?.p===p){
        rememberNewsOrigin(true);clearTool();openInspector('building',p);view.focus(p);if(view.camera.scale<12)view.zoom(12/view.camera.scale);
        toast(camp.name+' · 施工地点');
      }
      return;
    }
    if(button.dataset.defenseActor&&selected?.kind==='building'){
      const site=O.structureAt(world,selected.id);
      const target=O.defenseContact(world,site)?.attackers.find(a=>a.key===button.dataset.defenseActor);
      if(target){openInspector(target.kind,target.id);view.focus(target.p);}
      else{toast('该敌人已离开此城防。');renderInspector();}
      return;
    }
    if(button.dataset.wellFire!=null&&selected?.kind==='building'){
      const site=O.structureAt(world,selected.id),p=Number(button.dataset.wellFire);
      const current=site?.kind==='building'?S.settlementSim.wellFireStatus(world,site.camp,site.building):null;
      if(!current?.fires.includes(p)){toast('这处火点已改变。');renderInspector();return;}
      rememberNewsOrigin(true);clearTool();closeInspector();view.focus(p);if(view.camera.scale<12)view.zoom(12/view.camera.scale);
      toast('水井覆盖 · 实际火点');return;
    }
    if(button.dataset.wallSite!=null&&selected?.kind==='camp'){
      const camp=S.reportCamp(world,selected.id),p=Number(button.dataset.wallSite),f=camp&&cityFortificationReadout(camp);
      if(!f||!(f.own.some(b=>b.p===p)||f.project?.p===p||f.plan?.established&&f.missing.includes(p))){
        toast('该处城防已经改变。');renderInspector();return;
      }
      const entity=O.structureAt(world,p);
      rememberNewsOrigin(true);clearTool();
      if(entity?.building&&S.settlementSim.fortificationType(entity.building.type))openInspector('building',p);
      else closeInspector();
      if(view.camera.scale<12)view.zoom(12/view.camera.scale);
      view.focusVisible(p);toast(camp.name+' · 实际城防位置');return;
    }
    if(button.dataset.gateRealm!=null&&selected?.kind==='building'){
      const id=Number(button.dataset.gateRealm),entity=O.structureAt(world,selected.id);
      const passage=entity?.kind==='building'&&O.gatePassage(world,entity.p);
      const seat=S.reportCamp(world,world.tribes[id]?.seat);
      const destination=seat?.formed&&seat.tribe===id?seat:world.camps.find(c=>c.formed&&c.tribe===id);
      if(!passage?.blocked.includes(id)||!destination){toast('该城门的敌国关系已改变。');renderInspector();return;}
      openInspector('camp',destination.id);view.focusVisible(destination.p);return;
    }
    if(button.dataset.repairSite!=null&&selected?.kind==='unit'){
      const unit=S.personAt(world,selected.id),r=O.repairReadout(world,unit);
      if(!r||r.p!==Number(button.dataset.repairSite)||r.camp!==Number(button.dataset.repairCamp)||r.type!==button.dataset.repairType){
        toast('修缮对象已改变。');renderInspector();return;
      }
      rememberNewsOrigin(true);clearTool();openInspector('building',r.p);
      if(view.camera.scale<12)view.zoom(12/view.camera.scale);
      view.focusVisible(r.p);return;
    }
    if(button.dataset.repairWorker!=null&&selected?.kind==='building'){
      const unit=S.personAt(world,Number(button.dataset.repairWorker)),r=O.repairReadout(world,unit);
      if(!r||r.p!==selected.id||r.camp!==Number(button.dataset.repairCamp)||r.type!==button.dataset.repairType){
        toast('该修缮者已离开或任务已改变。');renderInspector();return;
      }
      rememberNewsOrigin(true);clearTool();openInspector('unit',unit.id);
      if(view.camera.scale<12)view.zoom(12/view.camera.scale);
      view.focusVisible(unit.p);return;
    }
    if(button.dataset.watchLink!=null&&selected?.kind==='building'){
      const p=Number(button.dataset.watchLink),from=O.structureAt(world,selected.id),to=O.structureAt(world,p);
      const watch=O.gateWatchReadout(world,from);
      if(selected.id!==Number(button.dataset.watchSource)||from?.camp?.id!==Number(button.dataset.watchCamp)||
         to?.kind!=='building'||to.camp!==from.camp||!watch?.links.some(link=>link.p===p&&link.type===to.building.type)){
        toast('该处警戒关联已改变。');renderInspector();return;
      }
      openInspector('building',p);
      if(view.camera.scale<12)view.zoom(12/view.camera.scale);
      view.focusVisible(p);scrollInspectorTarget($('inspector-content').querySelector('[data-gate-watch]'),'start');return;
    }
    if(button.dataset.farmLink!=null&&selected?.kind==='building'){
      const p=Number(button.dataset.farmLink),from=O.structureAt(world,selected.id),to=O.structureAt(world,p);
      if(from?.kind!=='building'||to?.kind!=='building'||from.camp!==to.camp||
        !(from.building.type==='field'&&from.building.mill===p&&['windmill','granary'].includes(to.building.type)||
          ['windmill','granary'].includes(from.building.type)&&to.building.type==='field'&&to.building.mill===from.p)){
        toast('该处农田关联已改变。');renderInspector();return;
      }
      openInspector('building',p);
      if(view.camera.scale<12)view.zoom(12/view.camera.scale);
      view.focusVisible(p);return;
    }
    if(button.dataset.building!=null){
      const p=Number(button.dataset.building);
      if(O.structureAt(world,p)){openInspector('building',p);view.focus(p);}
      return;
    }
    if(button.dataset.boatId!=null){
      const boat=boatAt(Number(button.dataset.boatId));
      if(boat){openInspector('boat',boat.id);view.focus(boat.p);}
      return;
    }
    if(button.dataset.camp){
      const camp=S.reportCamp(world,Number(button.dataset.camp));
      if(camp){openInspector('camp',camp.id);view.focus(camp.p);}
      return;
    }
    if(button.dataset.familyPerson){
      const person=S.personAt(world,Number(button.dataset.familyPerson));
      if(person){rememberNewsOrigin(true);clearTool();openInspector('unit',person.id);if(person.alive)view.focus(person.p);jumpUnitSection('life');}
      return;
    }
    if(button.dataset.person){
      const person=S.personAt(world,Number(button.dataset.person));if(person){openInspector('unit',person.id);if(person.alive){if(person.insideBuilding===person.p&&!person.embarked)view.focusVisible(person.p);else view.focus(person.p);}else jumpUnitSection('life');}
      return;
    }
    if(selected?.kind==='tree'&&button.dataset.fruitSite!=null){
      const fruit=world.fruits.find(f=>f.round===Number(button.dataset.fruitSite)&&f.raid&&!f.used&&f.recipient==null);
      if(fruit&&Number.isInteger(fruit.p)&&fruit.p>=0&&fruit.p<S.WIDTH*S.HEIGHT){following=false;view.focus(fruit.p);renderInspector();}
      return;
    }
    if(selected?.kind==='boat'){
      const boat=boatAt(selected.id);
      if(button.dataset.inspect==='follow-boat'&&boat){
        following=!following;if(following)view.focus(boat.p);renderInspector();return;
      }
      if(button.dataset.boatPort!=null){
        const p=Number(button.dataset.boatPort);
        if(Number.isInteger(p)&&p>=0&&p<S.WIDTH*S.HEIGHT){
          const site=O.structureAt(world,p),port=site?.camp?.buildings.some(d=>d.p===p&&d.type==='dock'&&!d.ruin);
          // A real port is navigable in both directions even during shipbuilding.
          if(port)rememberNewsOrigin(true);
          following=false;view.focus(p);
          if(port)openInspector('building',p);
          else renderInspector();
        }
        return;
      }
    }
    if(selected?.kind==='raider'&&button.dataset.inspect==='follow-raider'){
      const info=raiderAt(selected.id);
      if(info){following=!following;if(following){view.focus(info.p);if(view.camera.scale<12)view.zoom(12/view.camera.scale);}}
      renderInspector();return;
    }
    if(selected?.kind==='recruit'&&button.dataset.inspect==='follow-recruit'){
      const info=recruitAt(selected.id);
      if(info){following=!following;if(following){view.focus(info.p);if(view.camera.scale<12)view.zoom(12/view.camera.scale);}}
      renderInspector();return;
    }
    if(selected?.kind==='animal' && button.dataset.inspect==='follow-animal'){
      const animal=animalAt(selected.id);
      if(animal?.hp>0){following=!following;if(following){view.focus(animal.p);if(view.camera.scale<18)view.zoom(18/view.camera.scale);}}
      renderInspector();
      return;
    }
    if(selected?.kind!=='unit')return;
    const id=selected.id, person=S.personAt(world,id);
    if((button.dataset.unitDetail||button.dataset.unitDetailClose) && person){
      const key=button.dataset.unitDetail||button.dataset.unitDetailClose;
      unitInsightSelection=unitInsightSelection?.world===world && unitInsightSelection.id===id && unitInsightSelection.key===key?null:{world,id,key};
      renderInspector();
      const chip=[...$('inspector-content').querySelectorAll('[data-unit-detail]')].find(b=>b.dataset.unitDetail===key);
      if(unitInsightSelection&&chip)scrollInspectorTarget($(chip.getAttribute('aria-controls')));
      else if(chip){scrollInspectorTarget(chip);chip.focus({preventScroll:true});}
      return;
    }
    if(button.dataset.inspect==='dossier'){historyBook?.inspectCard(person.card,person);return;}
    if(button.dataset.inspect==='favorite'){B.favorite(world,id);dirty=true;flashNews();}
    else if(button.dataset.inspect==='follow'&&person.alive){
      if(!following && attackPicker==null)clearTool();
      following=!following;if(following)view.focus(person.p);
    }
    else if(button.dataset.inspect==='care-site'){
      const care=S.settlementSim.shelterCareStatus(world,person);
      if(!care.stage||!Number.isInteger(care.target)){toast('照护任务已改变。');renderInspector();return;}
      rememberNewsOrigin(true);clearTool();closeInspector();view.focus(care.target);
      if(view.camera.scale<12)view.zoom(12/view.camera.scale);
      toast(person.card.name+' · 实际照护地点');return;
    }
    else if(button.dataset.inspect==='retreat-site'){
      const site=root.ShanheWorldConflict.combatReadout(world,person).retreatSite;
      if(!site){toast('休养地点已改变。');renderInspector();return;}
      rememberNewsOrigin(true);clearTool();
      if(O.structureAt(world,site.p)?.kind==='building')openInspector('building',site.p);
      else closeInspector();
      if(view.camera.scale<12)view.zoom(12/view.camera.scale);
      view.focusVisible(site.p);
      toast(person.card.name+' · 实际休养地点');return;
    }
    else if(button.dataset.inspect==='army-post'){
      const post=root.ShanheWorldConflict.combatReadout(world,person).post;
      if(!post){toast('当前军令或阵位已改变。');renderInspector();return;}
      rememberNewsOrigin(true);clearTool();closeInspector();view.focus(post.p);
      if(view.camera.scale<12)view.zoom(12/view.camera.scale);
      toast(person.card.name+' · '+post.label);return;
    }
    else if(button.dataset.inspect==='contact-target'){
      const opponent=O.battleContact(world,person);
      if(!opponent||opponent.key!==button.dataset.contactKey||!opponent.kind){toast('交战对象已改变或撤离。');renderInspector();return;}
      rememberNewsOrigin(true);clearTool();openInspector(opponent.kind,opponent.inspectId);view.focus(opponent.p);
      if(view.camera.scale<12)view.zoom(12/view.camera.scale);
      return;
    }
    else if(button.dataset.inspect==='combat-contact'){
      const opponent=O.battleContact(world,person);
      if(!opponent){toast('交战对象已改变或撤离。');renderInspector();return;}
      rememberNewsOrigin(true);clearTool();closeInspector();
      focusContactView(person,opponent);
      toast(opponent.escort?'援护意图 · '+person.card.name+' → '+opponent.escort.allyName:person.card.name+' · '+opponent.label);
      return;
    }
    else if(button.dataset.inspect==='worksite'){
      const task=person?.task;
      if(person?.alive&&!person.inCombat&&!person.attackTarget&&!person.embarked&&
         ['gather','haul','hunt','fish','build','assistBuild','craft','forge','forgeHaul','returnTool','pickup','helpWood'].includes(task?.type)&&
         Number.isInteger(task.target)&&task.target>=0&&task.target<S.WIDTH*S.HEIGHT){
        rememberNewsOrigin(true);clearTool();closeInspector();view.focus(task.target);if(view.camera.scale<12)view.zoom(12/view.camera.scale);
        toast(person.card.name+' · 工作地点');
      }
    }
    else if(button.dataset.inspect==='biography'){
      jumpUnitSection('life');
      return;
    }
    else if(button.dataset.inspect==='attack'){clearTool();attackPicker=id;setTools();updateHint();}
    else if(button.dataset.inspect==='retreat'){if(S.stopAttack(world,id))dirty=true;}
    renderInspector();
  });
  $('dialog-body').addEventListener('change',async event=>{
    const input=event.target;
    if(input.dataset.law){B.setLaw(world,input.dataset.law,input.checked);dirty=true;save();renderTotals();}
    if(input.id==='import-file'&&input.files?.[0]){
      try{
        pendingImport=progress.decode(await input.files[0].text());
        const explanation=pendingImport.complete?
          '会替换当前世界、钱包与功业（包括已领取记录）。':
          '会替换当前世界和钱包，但保留当前浏览器的功业状态。';
        dialog('import-confirm','确认导入存档','<p>'+explanation+' 建议先导出当前的完整备份。</p>'+
          '<div class="dialog-actions"><button type="button" data-settings="import-cancel">返回</button>'+
          '<button type="button" data-settings="import-apply">确认导入</button></div>');
      }catch{pendingImport=null;toast('存档不兼容，当前世界已保留。');}
      finally{input.value='';}
    }
  });
  $('dialog-body').addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.track){
      const unit=S.personAt(world,Number(button.dataset.track));
      if(unit?.favorite){
        modal.close();rememberNewsOrigin(true);clearTool();openInspector('unit',unit.id);
        if(unit.alive){view.focus(unit.p);following=true;renderInspector();}
        else jumpUnitSection('life');
      }else showFavorites();
      return;
    }
    if(button.dataset.realmCities){showRealmCities(Number(button.dataset.realmCities));return;}
    if(Object.hasOwn(button.dataset,'realmList')){showRealms();return;}
    if(button.dataset.cityJump){
      const camp=S.reportCamp(world,Number(button.dataset.cityJump));
      if(camp?.formed&&camp.tribe===Number(button.dataset.cityOwner)){
        modal.close();rememberNewsOrigin(true);clearTool();view.focus(camp.p);
        if(view.camera.scale<12)view.zoom(12/view.camera.scale);
        openInspector('camp',camp.id);
      }else refreshRealmCities();
      return;
    }
    if(button.dataset.realm){
      const camp=S.reportCamp(world,Number(button.dataset.realm));
      if(camp){modal.close();clearTool();view.focus(camp.p);openInspector('camp',camp.id);}
      return;
    }
    if(Object.hasOwn(button.dataset,'lawReset')){
      for(const [key,value] of Object.entries(S.DEFAULT_LAWS))B.setLaw(world,key,value);
      dirty=true;save();showLaws();renderTotals();
      $('dialog-body').querySelector('[data-law-reset]')?.focus();
      return;
    }
    if(button.dataset.royalRealm){showRoyal(button.dataset.royalRealm==='all'?null:Number(button.dataset.royalRealm));return;}
    if(button.dataset.royalPerson){openRoyalPerson(Number(button.dataset.royalBook),Number(button.dataset.royalPerson));return;}
    if(button.dataset.historyFilter){if(button.dataset.historyFilter==='royal-archive')showRoyal();else showHistory(button.dataset.historyFilter);return;}
    if(button.dataset.warLive){jumpWarFront(button);return;}
    if(button.dataset.warSite){jumpWarArchive(Number(button.dataset.warSite),'site');return;}
    if(button.dataset.warPerson){jumpWarArchive(Number(button.dataset.warPerson),'person');return;}
    if(button.dataset.event){jumpToEvent(Number(button.dataset.event));return;}
    if(button.dataset.settings)changeSetting(button.dataset.settings);
    if(button.dataset.confirmSeed)replaceWorld(S.create(Number(button.dataset.confirmSeed),button.dataset.shape),1);
  });

  function followVoyage(){
    const watch=watchedVoyage;if(!watch)return;
    const boat=world.boats.find(b=>b.id===watch.id);
    if(boat?.started===watch.started&&boat.landing?.p===watch.at&&O.landingParty(world,boat)){
      watch.p=boat.p;
      watch.sequence=world.eventSequence;
      return;
    }
    watchedVoyage=null;
    // Soldiers can already be moving by the time the frame is drawn. Match the actual
    // disembarkation instead of estimating it from a person's interpolated coordinates.
    const landing=K.confirmedLanding(world,watch.id,watch.started,watch.sequence);
    if(landing){
      view.focus(landing.at,false);
      toast(landing.message);
    }
  }
  function followRaid(){
    if(!watchedRaid)return;
    const raid=world.raids.find(r=>r.id===watchedRaid.id && S.dayOf(world)<r.ends);
    const member=raid?.people.find(u=>u.key===watchedRaid.key && u.hp>0)??raid?.people.find(u=>u.hp>0);
    if(member){watchedRaid.key=member.key;return;}
    watchedRaid=null;
  }
  function activeContactFocus(now=performance.now()){
    if(historyWatch){
      if(now>=historyWatch.until)historyWatch=null;
      else return [{key:'history:'+historyWatch.sequence,p:historyWatch.p,ink:'#f6d783',caption:'史迹 · '+historyWatch.type,historical:true}];
    }
    if(!contactWatch)return null;
    if(now>=contactWatch.until||contactWatch.warSides&&!K.enemies(world,...contactWatch.warSides)){contactWatch=null;return null;}
    const person=S.personAt(world,contactWatch.id),target=O.battleContact(world,person);
    if(!target||target.key!==contactWatch.key||contactWatch.warSides&&!warContactMatches(person,target,contactWatch.warSides)){contactWatch=null;return null;}
    const escort=contactWatch.allyKey&&target.escort?.allyKey===contactWatch.allyKey?target.escort:null;
    if(!escort)contactWatch.allyKey=null;
    const pins=[{key:'p:'+person.id,p:person.p,ink:'#ffe9aa',caption:escort?'援护者':null},
      {key:target.key,p:target.p,ink:'#f7a085',caption:escort?'接战敌人':null}];
    if(escort)pins.push({key:escort.allyKey,p:escort.allyP,ink:'#9ee5d1',caption:'撤退同伴'});
    return pins;
  }
  function frame(now){
    const delta=lastFrame==null?0:Math.min(250,now-lastFrame);lastFrame=now;
    if(speed&&!grab){
      const step=STEP_MS/speed, frameLimit=speed>=12?10:3, begin=performance.now();
      accumulator=Math.min(step*(frameLimit+2),accumulator+delta);
      let worked=0;
      const sceneSounds=new Set();
      if(accumulator>=step)S.settlementSim.beginFrameBatch?.(world);
      while(accumulator>=step&&worked<frameLimit&&(worked===0||performance.now()-begin<13)){
        O.sampleSieges(world);S.advance(world);O.sampleSieges(world);followVoyage();accumulator-=step;displayPhaseBase=0;worked++;dirty=true;
        for(const cue of world.sceneSounds ?? [])sceneSounds.add(cue);
        if(world.tick%3===0 && world.camps.some(camp=>{
          const project=camp.project;
          return project?.progress>0 && S.members(world,camp).some(u=>u.p===project.p &&
            u.task?.target===project.p && ['build','assistBuild'].includes(u.task.type));
        }))sceneSounds.add('buildTap');
      }
      if(worked){
        const effects=root.ShanheWorldConflict.visual(world)?.effects??[];
        if(effects.some(e=>e.time>=heardBattle && e.type==='cannonFire'))sound.play('cannon');
        else if(effects.some(e=>e.time>=heardBattle && ['slash','block','sweep'].includes(e.type)))sound.play('blade');
        heardBattle=world.warClock;
        for(const cue of ['wolfBite','treeContest','buildDone','treeFall','huntKill','buildTap'])
          if(sceneSounds.has(cue) && sound.play(cue))break;
      }
    }
    if(now-lastUpdate>=350){renderTotals();renderInspector();flashNews();refreshWarFronts();refreshRealmCities();lastUpdate=now;}
    if(now-lastSave>=6000){if(dirty)save();lastSave=now;}
    skyEffects=skyEffects.filter(item=>now-item.at<(item.type==='rain'?780:540)).slice(-28);
    const activeBrush=hover>=0&&(tool&&!['war','peace','revolt','raid'].includes(tool)||selectedCard!=null) ?
      B.brush(hover,selectedCard!=null?1:brush):[];
    followRaid();
    const bookDialog=$('history-book');
    const cinematic=bookDialog?.open&&['cover','turn'].includes(bookDialog.querySelector('.history-room')?.dataset.bookStage);
    // The opaque book hides the map. Freeze its real visual clocks without painting it.
    if(cinematic)view.pauseRendering(now);
    else view.render({now,speed,accumulator:speed?displayPhase()*STEP_MS/speed:0,hover,selected,watchedSiege,watchedBoatId:watchedVoyage?.id,watchedRaid,contactFocus:activeContactFocus(now),following,showBounds:bounds,mapLayer:MAP_LAYERS[mapLayerIndex][0],selectedCard,attackPicker,activeBrush,grab,skyEffects});
    requestAnimationFrame(frame);
  }
  window.addEventListener('pagehide',()=>{if(dirty)save();});
  document.addEventListener('visibilitychange',()=>{lastFrame=null;if(document.hidden&&dirty)save();});
  new ResizeObserver(()=>view.resize()).observe(canvas);
  const hud=document.querySelector('.hud');
  function measureHud(){
    const height=Math.ceil(hud.getBoundingClientRect().bottom-canvas.getBoundingClientRect().top);
    if(height>0)document.querySelector('.sandbox').style.setProperty('--hud-clearance',(height+8)+'px');
  }
  new ResizeObserver(measureHud).observe(hud);
  measureHud();
  function updateSound(){
    sound.setEnabled(audioOn);$('sound').setAttribute('aria-pressed',String(audioOn));
  }
  try{audioOn=browserStorage.getItem(SOUND_PREF)!=='off';}catch{}
  updateSound();updateTerritoryButton();
  view.setWorld(world);S.syncAchievements?.(world);changeSpeed(world.tick===0?1:0,true);setTools();renderTotals();renderHand();updateHint();checkLegacy();
  const recoveredReveal=historyBook?.recover();
  if(!recoveredReveal && world.tick===0 && world.units.length===0 && world.cards.length===0){
    $('book-start-choice').hidden=!L.canStart(world);
    historyBook?.open(10,{welcome:true});
  }
  requestAnimationFrame(frame);
})(globalThis);
