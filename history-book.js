(function (root) {
  'use strict';
  const journalKey='shanhe-liezhuan-v10-book-reveal';
  const axes=[['might','武力'],['vitality','体质'],['intellect','智力'],['command','统御'],
    ['happiness','幸福'],['luck','气运'],['appearance','相貌'],['fame','名气']];
  const all=()=>true;
  const volumes=[
    ['基础卷','通卷',all],['黄金卷','通卷',r=>r.tier==='SSR'||r.tier==='UR'],
    ['进阶卷','通卷',r=>r.tier!=='UR'],['世界列传','通卷',all],['特别列传','通卷',r=>r.tier==='SR+'],
    ...[['远古',-Infinity,-1000],['古代',-1000,500],['中世纪',500,1500],['近代',1500,1900],['现代',1900,Infinity]]
      .map(([name,min,max])=>[name+'卷','断代',r=>r.birth>=min&&r.birth<max]),
    ...[['东亚与太平洋','东亚','东南亚','大洋洲'],['南亚','南亚'],['西亚','西亚'],['非洲','北非','东非','西非'],
      ['欧洲','欧洲'],['美洲','美洲']].map(([name,...regions])=>[name+'卷','地方志',r=>regions.includes(r.region)])
  ];

  function settle(world, count, prefer, storage, save, volume=0) {
    if (![1,5,10].includes(count) || world.tickets<count) return [];
    const {tickets,nextCard,drawCount,randomCounter}=world;
    const handLength=world.cards.length;
    try {
      const cards=root.Shanhe.draw(world,count,0,prefer);
      if(cards.length!==count) throw Error('主游戏未能完成本次抽卡。');
      storage.setItem(journalKey,JSON.stringify({seed:world.seed,drawCount:world.drawCount,ids:cards.map(card=>card.id),volume}));
      if(!save()) throw Error('存档暂不可写，请稍后再翻阅。');
      return cards;
    } catch(error) {
      Object.assign(world,{tickets,nextCard,drawCount,randomCounter});
      world.cards.length=handLength;
      throw error;
    }
  }

  function recovered(world,storage) {
    try {
      const data=JSON.parse(storage.getItem(journalKey));
      if(data?.seed!==world.seed || data.drawCount!==world.drawCount ||
          !Array.isArray(data.ids) || ![1,5,10].includes(data.ids.length) || new Set(data.ids).size!==data.ids.length) return null;
      const cards=data.ids.map(id=>world.cards.find(card=>card.id===id));
      const volume=Number.isInteger(data.volume) && volumes[data.volume] ? data.volume : 0;
      return cards.every(Boolean) ? {cards,volume} : null;
    } catch { return null; }
  }

  const node=(tag,text)=>{const item=document.createElement(tag);if(text!=null)item.textContent=text;return item;};
  const value=text=>text ?? '—';
  const year=n=>Number.isInteger(n) ? n<=0 ? '公元前 '+(1-n) : '公元 '+n : '—';
  function radar(attributes) {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const mark=(tag,properties,text)=>{
      const element=document.createElementNS(svg.namespaceURI,tag);
      for(const [key,v] of Object.entries(properties)) element.setAttribute(key,v);
      if(text!=null) element.textContent=text;
      svg.append(element);
    };
    svg.setAttribute('viewBox','0 0 280 222');
    svg.setAttribute('role','img');
    svg.setAttribute('aria-label','八维雷达图');
    const scale=Math.max(180,...Object.values(attributes).filter(Number.isFinite));
    const polar=(i,r)=>[140+Math.cos(i*Math.PI/4-Math.PI/2)*r,104+Math.sin(i*Math.PI/4-Math.PI/2)*r];
    for(const radius of [14,28,42,56]) mark('polygon',{class:'history-grid',points:axes.map((_,i)=>polar(i,radius).join(',')).join(' ')});
    for(let i=0;i<axes.length;i++) {
      const [x,y]=polar(i,56);
      mark('line',{class:'history-grid',x1:140,y1:104,x2:x,y2:y});
    }
    const points=axes.map(([key],i)=>Number.isFinite(attributes[key]) ? polar(i,56*Math.max(0,attributes[key])/scale) : null);
    if(points.every(Boolean)) mark('polygon',{class:'history-value',points:points.map(point=>point.join(',')).join(' ')});
    else points.forEach((point,i)=>{
      const next=points[(i+1)%points.length];
      if(point&&next) mark('line',{class:'history-gap',x1:point[0],y1:point[1],x2:next[0],y2:next[1]});
    });
    axes.forEach(([key,label],i)=>{
      const [x,y]=polar(i,80);
      mark('text',{x,y},label);
      mark('text',{x,y:y+15,'data-score':key},Number.isFinite(attributes[key]) ? attributes[key] : '—');
    });
    return svg;
  }

  function mount(dialog,host) {
    const provider=root.ShanheCardProvider;
    const S=root.Shanhe;
    const button=key=>dialog.querySelector('button[data-book="'+key+'"]');
    const panel=key=>dialog.querySelector('section[data-book="'+key+'"]');
    const q=selector=>dialog.querySelector(selector);
    let stage='cover', count=1, cards=[], selected=0, volume=0, timer, focusFrom;
    const shelf=q('.history-volumes'), tabs=q('.history-tabs'), content=q('.history-details');
    const toPhase=phase=>{
      stage=phase;
      for(const name of ['cover','turn','result']) panel(name).hidden=name!==phase;
    };
    const buildButton=(label,click)=>{
      const result=node('button',label);
      result.type='button';
      result.addEventListener('click',click);
      return result;
    };
    function updateCover() {
      const selectedVolume=volumes[volume];
      const matches=provider.records().filter(selectedVolume[2]).length;
      q('.history-rules').textContent=selectedVolume[1]+' · '+selectedVolume[0]+'有 '+matches+' 位历史人物。各档权重沿用主游戏，卷内无匹配时从该档主卡池抽取。';
      for(const entry of shelf.querySelectorAll('button')) entry.setAttribute('aria-pressed',String(Number(entry.dataset.volume)===volume));
      const tickets=host.world().tickets;
      button('open').textContent='翻阅 '+count+' 张 · 余 '+tickets+' 抽';
      button('open').disabled=tickets<count;
      q('.history-message').textContent=tickets<count ? '当前抽数不足，可返回地图继续经营。' : '';
    }
    for(const category of ['通卷','断代','地方志']) {
      const group=node('div');
      group.append(node('strong',category));
      for(const [index,[label,kind]] of volumes.entries()) {
        if(kind!==category) continue;
        const entry=buildButton(label,()=>{volume=index;updateCover();});
        entry.dataset.volume=index;
        group.append(entry);
      }
      shelf.append(group);
    }
    function displayTab(index) {
      const card=cards[selected], record=provider.record(card.key);
      tabs.querySelectorAll('button').forEach((item,i)=>item.setAttribute('aria-pressed',String(i===index)));
      const attrs=record?.attributes??{might:card.base[0]*10,vitality:card.base[1]*10,intellect:card.base[3]*10,command:card.base[5]*10};
      const talents=record ? record.talents.map(talent=>talent.tier+' '+talent.name) : card.skills;
      content.replaceChildren();
      if(index===0) {
        content.append(node('p',[year(record?.birth),year(record?.death),value(record?.place)].join(' · ')),radar(attrs));
        if(record?.appearanceEstimated) content.append(node('p','相貌为游戏估算。'));
        if(record?.wish) content.append(node('p','模拟愿望 · '+record.wish));
        content.append(node('p',talents.length ? talents.slice(0,4).join(' · ') : '暂无特殊属性'));
        if(talents.length>4) content.append(buildButton('+更多('+(talents.length-4)+')',()=>{displayTab(2);tabs.children[2].focus();}));
      }
      if(index===1) {
        content.append(node('p',record?.biography ?? card.history ?? (card.historical?'完整生平待补。':'人物与经历由山河模拟生成。')));
        if(record?.controversy) content.append(node('h4','史家争议／评议'),node('p',record.controversy));
        if(record?.lifeMonths!=null) content.append(node('p','寿数 · '+Math.floor(record.lifeMonths/12)+' 岁'));
      }
      if(index===2) {
        const list=node('ul');
        for(const talent of talents) list.append(node('li',talent));
        content.append(talents.length?list:node('p','暂无特殊属性'));
        for(const [key,label] of axes) content.append(node('p',label+' · '+value(attrs[key])));
      }
      if(index===3) {
        const verified=record?.source??card.source, lead=record?.sourceLead;
        content.append(node('p',record||card.historical?'史料与传记线索':'虚构档案 · 主游戏生成'));
        for(const [url,label] of [[verified,'查阅事件出处'],[lead,'查阅传记线索（待核）']]) {
          if(typeof url!=='string'||!/^https?:\/\//i.test(url)) continue;
          const a=node('a',label);
          a.href=url;a.target='_blank';a.rel='noopener noreferrer';
          const paragraph=node('p');paragraph.append(a);content.append(paragraph);
        }
        if((record||card.historical)&&!verified&&!lead) content.append(node('p','已核验出处暂未载。'));
        if(record?.appearanceEstimateNote) content.append(node('p',record.appearanceEstimateNote));
        if(record?.controversy) content.append(node('p','史评有议 · '+record.controversy));
      }
    }
    for(const [i,label] of ['档案','生平','天赋','来源'].entries()) tabs.append(buildButton(label,()=>displayTab(i)));
    function showCard() {
      clearTimeout(timer);toPhase('result');
      const card=cards[selected], record=provider.record(card.key), tier=S.cardRank(card);
      q('.history-volume').textContent=volumes[volume][0]+' · '+(selected+1)+' / '+cards.length;
      q('.history-name').textContent=tier+' · '+card.name+(tier==='SR+'?' · 史评有议':'');
      q('.history-identity').textContent=[card.historical?'历史人物':'普通人',record?.era,record?.occupation,record?.place].filter(Boolean).join(' · ');
      button('previous').hidden=cards.length===1;
      button('next').hidden=cards.length===1;
      button('previous').disabled=selected===0;
      button('next').disabled=selected===cards.length-1;
      q('.history-delivery').textContent='已入手牌 · 余 '+host.world().tickets+' 抽';
      displayTab(0);q('.history-name').focus({preventScroll:true});
    }
    function start() {
      if(stage!=='cover' || button('open').disabled) return;
      toPhase('turn');
      try {
        const filter=volumes[volume][2];
        cards=settle(host.world(),count,card=>{
          const record=provider.record(card.key);
          return record && filter(record);
        },localStorage,host.save,volume);
      } catch(error) {
        toPhase('cover');q('.history-message').textContent=error.message;return;
      }
      if(!cards.length) {toPhase('cover');updateCover();return;}
      selected=0;host.renderHand();
      if(host.soundEnabled() && dialog.dataset.sound) {
        const audio=new Audio(dialog.dataset.sound);
        void audio.play().catch(()=>{});
      }
      button('skip').focus();
      timer=setTimeout(showCard,matchMedia('(prefers-reduced-motion: reduce)').matches?1:650);
    }
    function open(amount) {
      if(dialog.open) return;
      focusFrom=document.activeElement;
      count=amount;volume=0;toPhase('cover');updateCover();dialog.showModal();
    }
    function close() {
      clearTimeout(timer);
      try{localStorage.removeItem(journalKey);}catch{}
      dialog.close();
      if(focusFrom?.isConnected) focusFrom.focus();
    }
    dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
    button('open').addEventListener('click',start);
    button('skip').addEventListener('click',showCard);
    button('close').addEventListener('click',close);
    button('previous').addEventListener('click',()=>{if(selected>0){selected--;showCard();}});
    button('next').addEventListener('click',()=>{if(selected<cards.length-1){selected++;showCard();}});
    button('continue').addEventListener('click',()=>{toPhase('cover');updateCover();button('open').focus();});
    button('deploy').addEventListener('click',()=>{const card=cards[selected];close();host.deploy(card);});
    return {open,recover(){
      const reveal=recovered(host.world(),localStorage);
      if(!reveal) return;
      ({cards,volume}=reveal);
      count=cards.length;selected=0;dialog.showModal();showCard();
    }};
  }
  root.ShanheHistoryBook={mount,settle,recovered,journalKey};
})(globalThis);
