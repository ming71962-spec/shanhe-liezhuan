(function(root){
  'use strict';
  const S=root.Shanhe,B=root.ShanheSandbox,combat=root.ShanheCombat;
  const arenaAbilities=root.ShanheAbilities.ABILITIES;
  const arenaRules={BUILDINGS:root.ShanheAbilities.DEFENSES};
  const { WIDTH,HEIGHT,T }=S, P=8, arenaScale=9, TICK_INTERVAL=600;
  const treeSpriteWidth=24, treeSpriteHeight=32, treeOriginX=12, treeOriginY=30;
  const ordinaryTreeMargin=Math.ceil(treeSpriteHeight/P);
  const wonderSpriteUrl='assets/golden-tree.webp';
  const wonderWidth=32, wonderHeight=46, wonderFoot=8;
  const wonderClaimOffset=wonderHeight-wonderFoot+8;
  const wonderMargin=Math.ceil((wonderClaimOffset+10)/P);
  const wonderGlowRadius=26;
  const wonderFruitLights=[[-10,-15],[-6,-13],[-1,-16],[4,-14],[9,-15]];
  const rankColors=['#d0dad4','#8edae8','#c5a5ff','#ffb956','#ff719e'];
  const ocean='#275873';
  const clouds=[
    {x:36,y:88,w:117,rate:9},{x:439,y:151,w:146,rate:11},{x:868,y:270,w:126,rate:10},
    {x:181,y:456,w:164,rate:8},{x:646,y:577,w:121,rate:13},{x:1085,y:735,w:150,rate:10}
  ];
  const weapons=new WeakMap();
  const teamColors=S.realmColors;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const tribeColor=(id,world)=>S.realmColors[S.realmColorIndex(world,id)];
  const campLabel=camp=>camp.formed ? camp.name+'国':camp.name+'营地';
  const combatEffectLife={slash:.24,windup:.25,hit:.28,parry:.32,block:.28,dodge:.32,arrowEnd:3.6,death:.9,dash:.20,backstep:.20,shot:.18,
    sweep:.47,summon:.78,dismiss:.4,explosion:.52,cannonFire:.3,built:.55,demolish:1.2,reinforce:.54,foundation:.5};

  function create(canvas,minimap){
    const context=canvas.getContext('2d',{ alpha:false });
    const viewport={width:0,height:0,ratio:1};
    const camera={ x:WIDTH/2,y:HEIGHT/2,scale:1,fit:1 };
    let world, terrain, borders, ownership, borderRevision='', kingdomLabels=[];
    let miniGround,miniTiles,miniBorders,miniOwners;
    let wonderSprite,dormantWonderSprite;
    const miniPalette=['#142c3b','#688c84','#5d7953','#334e3c','#89847d','#a4946c','#738459','#376172','#797963'];
    const shore=new Map(),wakes=new Map(),bubbles=new Map(),felling=new Map(),treeArt=new Map(),smoothPos=new Map();
    let shallowFish=[];
    let lastPoseTime=null;
    let visibleAnimals=new Map();
    let visibleResidents={ world:null,poses:new Map(),indoors:new Map() };
    let selected,following,showBounds,mapLayer='kingdom',hover,selectedCard,attackPicker,speed,accumulator,activeBrush,grab,skyEffects;
  function pixel(ctx, x, y, w, h, color) {
    ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
  }

  // The anchor is the trunk's contact point. Only the sprite rotates: the ground shadow stays put.
  const treeX=p=>(S.xOf(p)+.5)*P + (S.hash(p*373+17)-.5)*1.9;
  const treeY=p=>(S.yOf(p)+1)*P-.75+(S.hash(p*617+53)-.5)*.65;
  const treeVariant=p=>S.hash(world.seed+p*1193)>.5;
  const workOffset=id=>(id*137)%1000;
  const workPhaseAt=(now,id)=>((now+workOffset(id))/320)%1;
  function treeStage(p) {
    const map=world.map;
    if(map.tiles[p]!==T.forest || map.road[p] || map.burnt?.[p] || S.treeAltarContains(world,p))return -1;
    const stage=map.treeStage?.[p] ?? 0;
    if(stage===1 || stage===2)return stage;
    if(map.resource[p]===S.RESOURCE.wood)return map.stock[p]>=.65?0:1;
    return -1;
  }

  function treeSprite(variant,stage,size) {
    const key=stage*24+size*2+Number(variant);
    if(treeArt.has(key))return treeArt.get(key);
    const canvas=document.createElement('canvas');
    canvas.width=treeSpriteWidth;canvas.height=treeSpriteHeight;
    const g=canvas.getContext('2d');
    g.translate(treeOriginX,treeOriginY);
    const shape=size%3;
    const lift=stage===0?[1.32,1.33,1.34][shape]:1;
    const q=v=>Math.round(v*2)/2;
    const m=(x,y,w,h,c)=>{
      const x0=q(x),y0=q(y*lift),ww=q(x+w)-x0,hh=q((y+h)*lift)-y0;
      if(ww>0&&hh>0)pixel(g,x0,y0,ww,hh,c);
    };
    if(stage===1){
      m(-2,-2,4,2,'#6e482e');m(-1.5,-2,.5,2,'#a47247');
      m(-2,-3.5,4,2,'#d4a66e');m(-1.5,-3.5,3,1,'#efcf92');
      m(-.5,-3,1,.5,'#9e6e44');
      m(-3.5,-1,1,.5,'#cfa06a');m(2.5,-1,1,.5,'#b78655');
    }else if(stage===2){
      const height=7+(size%3);
      m(-.5,-height+1,1,height-1,'#7d5836');
      m(-2.5,-height+2.5,5,2,'#2c7840');m(-2,-height+1.5,4,2.5,'#4fa34d');
      m(-1,-height,2,2,'#7fc75e');m(-.5,-height+.5,1,1,'#b5e082');
    }else{
      const pal=variant
        ? {deep:'#144432',dark:'#1c593e',mid:'#2a7247',crown:'#3c8e4f',light:'#61b258',hi:'#90d16d'}
        : {deep:'#1d4b2d',dark:'#266137',mid:'#357b42',crown:'#499648',light:'#72b552',hi:'#a9d66f'};
      const bark='#5a3f28', barkHi='#88613c', root='#47311e';
      if(shape===0){
        // Low, broad crown.
        m(-1,-5,2,5,bark);m(-.5,-5,.5,4.5,barkHi);m(-1.5,-1,3,1,root);
        m(-5,-8.5,10,4.5,pal.deep);
        m(-4.5,-10,9,5,pal.dark);
        m(-3.5,-11,7,4.5,pal.mid);
        m(-2.5,-12,5,3.5,pal.crown);
        m(-2,-12.5,3.5,2,pal.light);
        m(-3.5,-9,2.5,2,pal.crown);m(1.5,-9.5,2,1.5,pal.mid);
        m(-1.5,-12.5,1.5,1,pal.hi);m(-3,-9.5,1,.5,pal.light);
        m(-3.5,-5,7,1,pal.deep);
      }else if(shape===1){
        // Round crown with overlapping lobes.
        const top=size>=3?-16.5:-15.5;
        m(-1.5,-8,3,8,bark);m(-1,-8,1,7.5,barkHi);
        m(-2.5,-8.5,2,1.5,barkHi);m(.5,-7.5,2,1,bark);
        m(-2,-1,1.5,1,root);m(.5,-1,1.5,1,root);
        m(-5,top+6,10,5.5,pal.deep);
        m(-4.5,top+4,9,6.5,pal.dark);
        m(-4,top+2.5,8,6,pal.mid);
        m(-3,top+1,6,4.5,pal.crown);
        m(-2,top,4,2.5,pal.light);
        m(-3.5,top+4,2.5,2,pal.light);
        m(-1.5,top+.5,2,1,pal.hi);m(-3,top+3.5,1,1,pal.hi);
        m(1.5,top+5.5,2.5,2,pal.dark);
        m(-4.5,top+6.5,2.5,1.5,pal.mid);m(2,top+3.5,2,2,pal.crown);
        m(-4,top+9.5,8,1.5,pal.deep);
      }else{
        // Tall timber with staggered tiers.
        const top=size>=3?-20:-18.5;
        m(-1.5,-10,3,10,bark);m(-1,-10,1,9.5,barkHi);
        m(-2.5,-10,1.5,2,barkHi);m(1,-9.5,2,1,bark);
        m(-2,-1,4,1,root);
        m(-4.5,top+9,9,4.5,pal.deep);
        m(-4,top+6.5,8,6,pal.dark);
        m(-3.5,top+4,7,5.5,pal.mid);
        m(-2.5,top+2,5,4.5,pal.crown);
        m(-1.5,top+.5,3,2.5,pal.light);
        m(-1,top,2,1,pal.hi);
        m(-3,top+4.5,2,1.5,pal.light);m(-2.5,top+4,1,.5,pal.hi);
        m(1,top+7,2.5,2,pal.dark);
        m(-4,top+12,8,1.5,pal.deep);
      }
    }
    treeArt.set(key,canvas);
    return canvas;
  }
  function tree(ctx,p,stage,phase=null,angle=0,shadow=true) {
    const bx=half(treeX(p)),by=half(treeY(p));
    const size=Math.floor(S.hash(p*919+89)*6);
    const sprite=treeSprite(treeVariant(p),stage,size);
    if(shadow){
      const w=stage===0?(size%3===0?7.5:size%3===2?8:8.5):4.5;
      pixel(ctx,half(bx-w*.5),half(by-.5),w,1.5,'#142d235c');
      pixel(ctx,half(bx-w*.3),half(by+.5),half(w*.6),1,'#17382848');
    }
    const struck=phase!=null && phase>=.57 && phase<.93;
    const age=struck?(phase-.57)/.36:0;
    const shift=struck?Math.sin(age*Math.PI*4)*(1-age):0;
    if(angle){
      ctx.save();ctx.translate(bx,by);ctx.rotate(angle);
      ctx.drawImage(sprite,-treeOriginX,-treeOriginY);ctx.restore();
    }else ctx.drawImage(sprite,bx+shift-treeOriginX,by-treeOriginY);
    if(struck)for(let i=0;i<1+(p%2);i++){
      const dir=i?1:-1;
      pixel(ctx,bx+dir*(1.2+3.4*age),by-2-3*Math.sin(age*Math.PI),.7,.65,i?'#e7bc80':'#ac794d');
    }
  }

  const treeZoneEdges=new WeakMap();
  function treeClaimColor(tree) {
    if(!tree.open || !tree.owner)return null;
    const id=tree.owner.startsWith('t')?Number(tree.owner.slice(1)):
      Object.keys(tree.sides).filter(id=>tree.sides[id]===tree.owner)
        .sort((a,b)=>(tree.contribution?.[b]??0)-(tree.contribution?.[a]??0) || Number(a)-Number(b))[0];
    return id==null?null:tribeColor(Number(id),world);
  }

  function drawTreeGround(ctx,tree,now,color) {
    let edges=treeZoneEdges.get(tree.zone);
    if(!edges){
      const zone=new Set(tree.zone);
      edges=[];
      for(const p of zone){
        const x=S.xOf(p)*P,y=S.yOf(p)*P;
        if(!zone.has(p-WIDTH))edges.push([x,y,x+P,y]);
        if(!zone.has(p+WIDTH))edges.push([x,y+P,x+P,y+P]);
        if(x===0 || !zone.has(p-1))edges.push([x,y,x,y+P]);
        if(x===(WIDTH-1)*P || !zone.has(p+1))edges.push([x+P,y,x+P,y+P]);
      }
      treeZoneEdges.set(tree.zone,edges);
    }
    const pulse=reducedMotion.matches?.5:(1+Math.sin(now/240))*.5;
    ctx.save();
    if(tree.open){
      ctx.globalAlpha=color?.16:.075+pulse*.04;
      for(const p of tree.zone)pixel(ctx,S.xOf(p)*P,S.yOf(p)*P,P,P,color??'#ffdb72');
    }
    ctx.beginPath();
    for(const [x,y,qx,qy] of edges){ctx.moveTo(x,y);ctx.lineTo(qx,qy);}
    if(!tree.open)ctx.setLineDash([2,2]);
    ctx.globalAlpha=tree.open?.78+pulse*.22:.82;
    ctx.lineWidth=tree.open?1.35+pulse*.4:1;
    ctx.strokeStyle=tree.open?color??'#ffd363':'#ae8943';ctx.stroke();
    ctx.restore();
  }

  function drawTreeAltar(ctx,p) {
    const x=(S.xOf(p)+.5)*P,y=(S.yOf(p)+.5)*P;
    ctx.save();
    ctx.translate(x,y);
    ctx.beginPath();ctx.ellipse(0,0,17,14,0,0,2*Math.PI);
    ctx.fillStyle='#504d3d';ctx.fill();
    ctx.beginPath();ctx.ellipse(0,-1,16,12,0,0,2*Math.PI);
    ctx.fillStyle='#888572';ctx.fill();
    ctx.strokeStyle='#ba9859';ctx.lineWidth=.85;ctx.stroke();
    for(let i=0;i<12;i++){
      const angle=i*Math.PI/6;
      const px=half(Math.cos(angle)*14),py=half(Math.sin(angle)*10.5-1);
      pixel(ctx,px-1.5,py-1,3,2,'#59574b');
      pixel(ctx,px-1,py-1,2,1,i%3===0?'#d3aa57':'#b8b19a');
    }
    pixel(ctx,-5,11,10,4,'#58584c');
    pixel(ctx,-5,11,10,1,'#d2c3a0');
    pixel(ctx,-4,13,8,1,'#a9a28e');
    ctx.restore();
  }

  function fruitIcon(ctx,x,y) {
    circle(ctx,x,y,5,'#ffcd5145');circle(ctx,x,y,3.6,'#ffdc5d70');
    pixel(ctx,x,y-3,1,1.5,'#fff0a1');
    pixel(ctx,x-2,y-1.5,4,3.5,'#754121');
    pixel(ctx,x-1.5,y-1.5,3,3,'#ffb72e');
    pixel(ctx,x-1,y-1.5,1.5,1.5,'#fff3a3');
  }

  function goldTree(ctx,p,now,open) {
    if(!wonderSprite){
      wonderSprite=document.createElement('img');
      wonderSprite.src=wonderSpriteUrl;
    }
    if(!wonderSprite.naturalWidth)return;
    if(!open && !dormantWonderSprite){
      dormantWonderSprite=document.createElement('canvas');
      dormantWonderSprite.width=wonderSprite.naturalWidth;
      dormantWonderSprite.height=wonderSprite.naturalHeight;
      const dormant=dormantWonderSprite.getContext('2d');
      dormant.filter='saturate(.61) brightness(.60)';
      dormant.drawImage(wonderSprite,0,0);
    }
    const x=(S.xOf(p)+.5)*P,y=(S.yOf(p)+.7)*P;
    const time=reducedMotion.matches?0:now;
    ctx.save();
    ctx.beginPath();ctx.ellipse(x,y+4,wonderWidth*.44,5,0,0,2*Math.PI);
    ctx.fillStyle='#30281f80';ctx.fill();
    if(open && ctx.createRadialGradient){
      const glowY=y-18;
      const glow=ctx.createRadialGradient(x,glowY,4,x,glowY,wonderGlowRadius);
      glow.addColorStop(0,'#ffdb7c80');
      glow.addColorStop(.65,'#ffc95e3d');
      glow.addColorStop(1,'#ffbb4700');
      ctx.globalAlpha=.84+.16*Math.sin(time/420);
      pixel(ctx,x-wonderGlowRadius,glowY-wonderGlowRadius,wonderGlowRadius*2,wonderGlowRadius*2,glow);
      ctx.globalAlpha=1;
    }
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';
    // The sprite includes the circular altar, front stairs and fruit.
    ctx.drawImage(open?wonderSprite:dormantWonderSprite,x-wonderWidth/2,y+wonderFoot-wonderHeight,wonderWidth,wonderHeight);
    if(open){
      for(const [i,[dx,dy]] of wonderFruitLights.entries()){
        ctx.globalAlpha=.47+.4*Math.sin(time/350+i*2.1)**2;
        circle(ctx,x+dx,y+dy,2,'#ffc74e72');
        pixel(ctx,x+dx-.5,y+dy-.5,1,1,'#fff1aa');
      }
      for(let i=0;i<18;i++){
        const age=((time+i*313)%2700)/2700;
        const angle=i*2.4+age*1.3;
        const dx=Math.cos(angle)*(13+age*11);
        const dy=-3-age*39+Math.sin(angle)*4;
        ctx.globalAlpha=Math.sin(age*Math.PI)*.88;
        if(i%5===0)circle(ctx,x+dx,y+dy,1.6,'#ffd59151');
        pixel(ctx,x+dx,y+dy,i%4===0?1.3:.65,.65,'#ffeda5');
      }
    }
    ctx.restore();
  }

  function drawTreeClaim(ctx,tree,color,xOffset,yOffset) {
    if(!tree?.open)return null;
    const {scale}=camera;
    const anchorX=xOffset+(S.xOf(tree.p)+.5)*scale;
    const anchorY=yOffset+(S.yOf(tree.p)+.7-(wonderHeight-wonderFoot)/P)*scale;
    if(anchorX<0 || anchorX>viewport.width || anchorY<0 || anchorY>viewport.height)return null;
    const {owner,occupied,required}=S.treeReport(world);
    const ratio=Math.min(1,Math.max(0,occupied/required));
    const contested=Object.keys(tree.present??{}).length>1;
    const phase=contested?'争夺中':owner?'占领中':'待占领';
    const caption=owner?`${phase} · ${owner} ${Math.floor(ratio*100)}%`:phase;
    const ink=color??'#ffcf62';
    ctx.save();
    ctx.font='600 12px "Microsoft YaHei UI", system-ui, sans-serif';
    const width=Math.min(220,viewport.width-12,Math.max(96,Math.ceil(ctx.measureText(caption).width)+32));
    const height=32;
    const x=Math.round(Math.max(6,Math.min(viewport.width-width-6,anchorX-width/2)));
    const top=anchorY-height-7;
    const y=Math.round(top>=8?top:Math.min(viewport.height-height-8,anchorY+scale*(wonderHeight/P)+6));
    pixel(ctx,x,y,width,height,'#171e21ee');
    ctx.lineWidth=1;ctx.strokeStyle=contested?'#f7ce77':'#bba06b';ctx.strokeRect(x+.5,y+.5,width-1,height-1);
    pixel(ctx,x+8,y+6,1,13,'#f0d4a0');
    pixel(ctx,x+9,y+6,9,6,ink);
    pixel(ctx,x+10,y+7,3,1,'#ffebb3');
    ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillStyle='#fff1c9';
    ctx.fillText(caption,x+24,y+12,width-31);
    pixel(ctx,x+8,y+22,width-16,4,'#574a38');
    if(ratio>0)pixel(ctx,x+8,y+22,(width-16)*ratio,4,ink);
    ctx.restore();
    return {x:x+width/2,y:y+height/2,w:width};
  }



  // Pixel cleanup pass over the Blender pavilion design. Projected volumes are kept,
  // but silhouette, eaves and masonry are redrawn on a symmetric integer grid.
  // Use one cached sprite per tier; the flag and entry light remain separate.
  const hallSprites=[];
  function hallSprite(tier){
    if(hallSprites[tier])return hallSprites[tier];
    const canvas=document.createElement('canvas');
    const w=canvas.width=28+tier*2;canvas.height=24;
    const ctx=canvas.getContext('2d'),cx=w/2;
    const m=(x,y,w,h,c)=>pixel(ctx,x,y,w,h,c);
    const center=(y,width,h,c)=>m(cx-width/2,y,width,h,c);
    const p=[
      ['#2c4550','#456978','#7296a6','#afc4ca'],
      ['#293e55','#4c6486','#778ea8','#bac9dc'],
      ['#314a46','#476d63','#719b8a','#b5caba']
    ][tier];
    const [outline,deep,face,light]=p;
    // Long plinth: continuous straight top, square end caps and centered stair.
    const pl=w-4;
    center(18,pl,4,'#554e48');
    center(18,pl-2,1,'#e0d3b5');center(19,pl-2,2,'#b4a48c');
    center(21,pl-2,1,'#8a7b6d');
    for(let x=4;x<w-4;x+=4)m(x,20,1,1,'#91826f');
    center(20,6,1,'#e2d5b8');center(21,8,1,'#c4b497');
    center(22,8,1,'#e2d1af');center(23,10,1,'#897967');
    // Flat facade and a single recessed doorway; columns are paired around the axis.
    center(13,w-8,6,'#4d3832');center(14,w-10,4,'#a2604e');
    center(14,8,4,'#714333');center(14,4,4,'#30282b');
    center(14,4,1,'#ae7950');
    for(const d of [5,(w-10)/2]){
      for(const x of [cx-d-1,cx+d]){
        m(x,14,1,4,'#d18466');m(x,18,1,1,'#e3c7a0');
      }
    }
    for(const x of [cx-9,cx+7]){
      m(x,15,2,2,'#513b35');m(x,15,1,1,'#d0a56e');
    }
    // A continuous lower eave, turned tips and even stepped slopes.
    const roof=(y,width)=>{
      const spans=[width-10,width-8,width-6,width-4,width-2,width];
      spans.forEach((s,i)=>{
        center(y+i,s,1,outline);
        if(i<5)center(y+i,s-2,1,i===0?light:i<=2?face:deep);
      });
      center(y+5,width-4,1,outline);
      m(cx-width/2,y+4,2,1,light);m(cx+width/2-2,y+4,2,1,light);
      center(y+4,width-4,1,deep);
      center(y+3,width-6,1,light);
    };
    roof(8,w);
    // A slim red clerestory divides the two roof silhouettes.
    center(6,12,3,'#4e3937');center(7,10,1,'#ab6851');
    m(cx-4,7,1,1,'#daab79');m(cx+3,7,1,1,'#daab79');
    roof(1,18+tier*2);
    center(1,8+tier*2,1,light);
    m(cx-6-tier,2,1,1,'#c8a575');m(cx+5+tier,2,1,1,'#c8a575');
    return (hallSprites[tier]=canvas);
  }
  function paintHall(ctx,b,color,now,occupied){
    const ix=Math.min(2,Math.max(0,(b.tier??1)-1)),sprite=hallSprite(ix);
    const px=S.xOf(b.p)*P+P/2,py=S.yOf(b.p)*P;
    const w=sprite.width,left=px-w/2,top=py-16;
    const m=(x,y,w,h,c)=>pixel(ctx,px+x,py+y,w,h,c);
    m(-w/2+2,5,w-4,2,'#1b282446');m(-w/2+4,7,w-8,1,'#18262232');
    ctx.drawImage(sprite,left,top);
    if(occupied){m(-1,0,2,1,'#9f693d');m(-1,1,2,1,'#d6a362');}
    const sway=!reducedMotion.matches&&Math.sin(now/220+b.p)>.25?1:0;
    m(-1,-20,1,6,'#d3ad78');
    m(0,-20,4,2,color);m(4,-20+sway,1,2,color);m(1,-20,2,1,'#fff1c17a');
    return true;
  }

  function shapeBuilding(ctx,building,color,now=0,fieldTiles=null,occupied=false) {
    const {type,p}=building,tier=building.tier??1;
    const bx=S.xOf(p),by=S.yOf(p),x=bx*P,y=by*P;
    const animated=!reducedMotion.matches,q=v=>Math.round(v*2)/2;
    const m=(dx,dy,w,h,ink)=>{
      const x0=q(dx),y0=q(dy),width=q(dx+w)-x0,height=q(dy+h)-y0;
      if(width>0&&height>0)pixel(ctx,x+x0,y+y0,width,height,ink);
    };
    const shadow=(left,w,row=6)=>{
      m(left+.5,row,w-1,2.5,'#172b2936');
      m(left+1.5,row+.5,w-3,1.5,'#172b294d');
      m(left+3,row+1,w-6,1,'#18282733');
    };
    const beam=(cx,top,height)=>{
      m(cx,top,1.5,height,'#634331');m(cx,top,.5,height-.5,'#b3885d');
    };
    const windows=(cx,top,w=2.5,height=2.5)=>{
      m(cx-.5,top-.5,w+1,height+1,'#7c5d49');
      m(cx,top,w,height,'#333f47');m(cx+.5,top+.5,.5,height-1,'#bda57e');
      m(cx+w*.5,top+.5,.5,height-1,'#7d6a50');
      m(cx+.5,top+.5,w-1,.5,'#e9cb90');
    };
    const doorway=(cx,top,w=3,h=4)=>{
      m(cx-.5,top-.5,w+1,h+.5,'#745441');
      m(cx,top,w,h,'#423531');
      m(cx+.5,top+.5,w-1,h-.5,occupied?'#bc834d':'#685143');
      if(occupied)m(cx+.5,top+h-1.5,w-1,.5,'#ffc779');
      m(cx+w-1,top+h-1.5,.5,.5,occupied?'#ffe0a2':'#cb9b63');
    };
    const roof=(left,top,w,palette,thatch=false)=>{
      const [dark,mid,light,ridge]=palette, right=left+w;
      m(left,top+4,w,1.5,dark);m(left+.5,top+3,w-1,1.5,mid);
      m(left+2,top+2,w-4,1.5,mid);m(left+3,top+1,w-6,1.5,light);
      m(left+4,top,w-8,1.5,light);m(left+4,top,w-8,.5,ridge);
      m(left,top+3.5,1.5,.5,light);m(right-1.5,top+3.5,1.5,.5,light);
      for(let xx=left+2.5;xx<right-2;xx+=2){
        m(xx,top+3,.5,1.5,dark);
        if(xx>=left+4&&xx<right-4)m(xx+.5,top+1.5,.5,1,thatch?ridge:mid);
      }
      m(left+1,top+5,w-2,.5,'#29282360');
    };
    const flag=(cx,top,h)=>{
      const wave=animated?q(Math.sin(now/195+p)*.7):0;
      m(cx,top,1,h,'#5a463a');m(cx,top,.5,h,'#d1ab72');
      m(cx+1,top+.5,4,2.5,color);m(cx+4.5,top+.5+wave,2,2,color);
      m(cx+1.5,top+1,2.5,.5,'#fff2c380');m(cx+1.5,top+2,1,1,'#f2db9c');
    };
    const straw=['#5f4333','#b1844b','#dbb66e','#f3da9a'];
    const gray=['#303c44','#4e6068','#778989','#b0b9ae'];
    const jade=['#213f41','#385c59','#62827b','#a4afa0'];
    const vermilion=['#55383a','#834c48','#b36c57','#e2a57c'];
    const indigo=['#363a54','#505673','#7e8291','#b4b5b1'];
    if(building.ruin){
      shadow(-3,14);m(-2,5,12,2.5,'#514840');m(-1,5.5,9,1.5,'#78665a');
      m(-1,1,2,5,'#635b54');m(-1,1,1,3,'#989185');m(0,0,1,1.5,'#85786b');
      m(5,2,3.5,4.5,'#5a5652');m(5,1,2,2,'#858079');m(7.5,3,1.5,3,'#9b8b78');
      m(2,3.5,1.5,3,'#3a3330');m(1,4.5,5.5,1,'#3d3630');m(3,5,3.5,.5,'#6c5748');
      m(.5,7,2.5,1,'#a18d77');m(5.5,6.5,2,1,'#82796b');m(8,6.5,2,1,'#aa9883');
      return;
    }
    const military=S.structures[type]?.hp;
    if(military && type!=='watchtower' && type!=='barracks' && type!=='capital'){
      ctx.save();
      ctx.scale(P/arenaScale,P/arenaScale);
      if(type==='frost'){
        const radius=arenaRules.BUILDINGS.frost.aura.range*arenaScale;
        ctx.fillStyle='#8ee6e919';ctx.beginPath();ctx.arc((bx+.5)*arenaScale,(by+.5)*arenaScale,radius,0,Math.PI*2);ctx.fill();
        arenaRing(ctx,(bx+.5)*arenaScale,(by+.5)*arenaScale,radius,'#a8efed80',1);
      }
      arenaBuilding(ctx,{...building,x:bx+.5,y:by+.5,color,hp:building.hp??military,maxHp:military,radius:1},world.warClock??0);
      ctx.restore();
      return;
    }
    const damage=(left,top,w)=>{
      if(!military || !(building.hp<military))return;
      m(left,top,w,1,'#2d3029');m(left,top,q(w*Math.max(0,building.hp/military)),1,'#eb956a');
    };
    if(type==='bonfire'){
      const beat=animated?(now+p*43)/92:0;
      const sway=animated?q(Math.sin(beat*.82)*.9):0;
      const lift=animated?q(Math.sin(beat)*.9):0;
      shadow(-3.5,15);
      circle(ctx,x+4,y+3.5,7+(animated?Math.sin(beat)*.4:0),'#f8983928');
      m(-3,4,14,3,'#474343');m(-2,3.5,12,4.5,'#514b48');
      m(-1,4.5,10,2.5,'#2f2f34');m(-.5,5,9,1,'#3c3334');
      for(const [sx,sy] of [[-2.5,4],[-1.5,6],[1,6.5],[3.5,6.5],[6,6.5],[8.5,6],[9.5,4.5]]){
        m(sx,sy,2,1.5,'#696567');m(sx+.5,sy,1,.5,'#8a7d72');
      }
      for(let t=0;t<6;t++){
        m(t-.5,5.5-q(t*.35),2,1.25,'#533730');
        m(7.5-t,5.5-q(t*.35),2,1.25,'#5f3a2b');
      }
      m(.5,5,1.5,1,'#845338');m(7.3,5.5,1.5,1,'#956044');
      m(0,2,8.5,3.5,'#b94334');m(.5,.5-sway*.5,7.5,4.25,'#e04832');
      m(1.25+sway,-2.5-lift,5,6.5+lift,'#e04832');
      m(3.25+sway,-6-lift,2.5,7+lift,'#e04832');
      m(1+sway,-3.25+lift,1.5,4,'#e04832');m(6+sway,-2.25-lift,1.5,4,'#e04832');
      m(1.5,1,5.5,3.5,'#f58c38');m(2.5+sway,-2.5-lift,3.5,5.5+lift,'#f58c38');
      m(3.5+sway,-4-lift,1.5,3+lift,'#f58c38');
      m(2.5,2,3.5,2.5,'#ffe169');m(3.5+sway,-.5-lift,1.5,4.5+lift,'#ffe169');
      m(3.5,2.5,.5,1.5,'#fff9da');m(4,2,1,2,'#fff9da');
      if(animated){
        for(let j=0;j<5;j++){
          const life=((now+p*79+j*131)%655)/655;
          m(3.5+q(Math.sin(j*2+life*4)*(1+life*4)),q(-3-life*9),.5+(j%2)*.5,.5,j%2?'#ffd286':'#f69766');
          ctx.save();ctx.globalAlpha=(1-life)*.3;
          m(3+q(life*4+Math.sin(j*2)),q(-5-life*10),1+q(life*1.5),1+q(life),'#a39a98');ctx.restore();
        }
      }
      return;
    }
    if(type==='field'){
      // Furrows are tile-periodic; only a plot's exposed perimeter gets an earth bank.
      const n=fieldTiles, left=bx>0&&n?.has(p-1), right=bx<WIDTH-1&&n?.has(p+1);
      const up=by>0&&n?.has(p-WIDTH),down=by<HEIGHT-1&&n?.has(p+WIDTH);
      const crop=building.crop??0;
      const stage=crop<1.3?0:crop<3.1?1:crop<5?2:3;
      m(0,0,8,8,'#805331');
      for(const row of [1,3,5,7]){
        m(0,row,8,1,'#66422b');m(0,row-.5,8,.5,stage===0?'#965e38':'#9d6b40');
      }
      if(stage===0){
        m(1.5,2.5,1.5,.5,'#ac754c');m(5,6.5,1,.5,'#a87351');
      }else{
        const plants=stage===1?3:stage===2?7:9;
        for(let k=0;k<plants;k++){
          const xx=1+(k%3)*2.5, yy=1.5+Math.floor(k/3)*2.25;
          const breeze=animated?Math.sin(now/570+bx*.75+by*.45+k*.23):0;
          const sway=stage>1&&breeze>.35 ? .5 : 0;
          const base=stage===1?'#527748':stage===2?'#73954e':'#bb8431';
          const tip=stage===1?'#83a858':stage===2?(breeze>.15?'#c1bb68':'#a4ae54'):(breeze>.15?'#f2d07a':'#d9aa53');
          m(xx,yy+.5,.5,1,base);m(xx+sway,yy-.5,stage===3?1.5:1,1,tip);
          if(stage>1)m(xx-1+sway,yy,.5,.5,base);
          if(stage===3)m(xx+.5+sway,yy-1,.5,.5,'#f9dc94');
        }
      }
      const bank='#a67a51',crest='#b98a5b';
      if(!up){m(0,0,8,1,bank);m(1,0,6,.5,crest);}
      if(!down){m(0,7,8,1,bank);m(1,7,6,.5,crest);}
      if(!left){m(0,0,1,8,bank);m(0,1,.5,6,crest);}
      if(!right){m(7,0,1,8,bank);m(7,1,.5,6,'#94704e');}
      return;
    }
    if(type==='tent'){
      shadow(-1.5,11);m(-1,5.5,10,2.5,'#66503d');
      m(-1,4,10,1.5,'#a37a51');m(0,2.5,8,2.5,'#c6a478');
      m(1,1,6,2,'#dfc49c');m(2.5,-.5,3,2,'#e7d0a7');m(3.5,-2,1,2,'#f3ddb6');
      m(5,2.5,2,3,'#ac8c6b');m(6.5,4.5,1.5,2,'#95704e');
      m(0,5,1.5,2,'#e4cfa8');m(1,6.5,2,.5,'#b49167');m(0,7,1,.5,'#725841');
      doorway(3,3.5,2,3.5);m(6.5,7,2,.5,'#d6b68d');
      return;
    }
    if(type==='hall'||type==='capital'){
      const w=tier===1?26:tier===2?28:30, l=4-w/2, r=l+w;
      const arch=tier>=3?jade:tier===2?vermilion:straw;
      shadow(l,w);
      m(l+.5,4.5,w-1,3.5,'#676969');m(l+1,4,w-2,2.5,'#a7a092');
      m(l+1.5,4,w-3,.5,'#d8cbbb');m(l+2,6.5,w-4,.5,'#858079');
      for(let stone=l+3;stone<r-2;stone+=3)m(stone,5,.5,1.5,'#80776d');
      m(.5,5,7,3,'#a99f91');m(1,5,6,.5,'#e1d3bf');m(1,6.5,6,.5,'#dbcbaf');m(.5,7.5,7,.5,'#d0bda6');
      m(l+2,-1,w-4,5.5,'#c5a78b');m(l+2.5,-.5,w-5,1,'#9f715d');
      for(const at of [l+2.5,l+7.5,-.5,7,r-9,r-3.5])beam(at,-.5,4.5);
      m(l+2.5,-.5,.5,4.5,'#bb6254');m(-.5,-.5,.5,4.5,'#bc6357');m(7,-.5,.5,4.5,'#bb6254');
      windows(l+5,1);windows(r-7.5,1);doorway(2,0,4,4.5);
      // Sloped wings flank the raised roof over the central hall.
      roof(l,-6.5,13,arch);roof(r-13,-6.5,13,arch);
      m(-3,-7,14,3.5,'#ad7a64');m(-1,-5,10,1,'#cdad8f');
      roof(-4.5,-11.5,17,arch);
      m(-.5,-12.5,9,1,'#c4a378');m(.5,-13.5,7,1,'#dec797');
      flag(3.5,-17.5,5);
      damage(l,-15,w);return;
    }
    if(type==='windmill'){
      shadow(-3.5,15);
      m(-3,5,14,3,'#786955');m(-2.5,5,13,1,'#bca88b');
      m(-.5,-5,9,11,'#9a7e62');m(.5,-5,7,10,tier>=2?'#d1c1a4':'#bb9369');
      m(.5,-4,1,9,'#e9c7a4');m(6,-4,1.5,9,'#a08668');
      m(0,-7,8,2,gray[0]);m(1,-8,6,1.5,gray[1]);m(2,-9,4,1.5,gray[2]);
      windows(2.5,-3,3,2);doorway(2.5,2,3,4);
      ctx.save();ctx.translate(x+4,y-6.5);ctx.rotate(animated?now/(tier>=2?595:760)+p:Math.PI/8);
      for(let i=0;i<4;i++){
        ctx.rotate(Math.PI*.5);
        pixel(ctx,-.5,-9,1,9,'#6e533d');
        pixel(ctx,.5,-8.5,3,7,'#c6ad86');pixel(ctx,.5,-8.5,1,7,'#e7d3a8');
        for(let at=-7.5;at<-2;at+=1.5)pixel(ctx,.5,at,3,.5,'#b09a78');
      }
      ctx.restore();
      m(2.5,-7.5,3,2.5,'#8d6e51');m(3,-7,2,1,'#d7bc85');
      return;
    }
    if(type==='watchtower'){
      shadow(-2.5,13);
      m(-1,5.5,10,2.5,'#66615a');m(-.5,5.5,9,1.5,'#a09586');
      beam(0,-6,12);beam(6.5,-6,12);
      if(tier>=2){m(0,-6,1,12,'#a28e79');m(7,-6,1,12,'#80776d');}
      m(2,4.5,4,1,'#ab815e');m(2,2,4,1,'#ab815e');m(2,-.5,4,1,'#ab815e');m(2,-3,4,1,'#ab815e');
      m(-2,-8,12,3,'#694d3d');m(-1.5,-8,11,1,'#b28e69');
      m(-1,-10.5,10,3,'#a28767');m(-1.5,-11.5,11,1.5,'#4c595d');
      m(-.5,-12.5,9,1.5,'#738483');m(1,-13,6,1,'#a0a89a');
      m(0,-10,2,2,'#433936');m(3,-10,2,2,'#433936');m(6,-10,2,2,'#433936');
      flag(7,-15,5);damage(-1,-16,10);return;
    }
    if(type==='barracks'){
      shadow(-9,26);
      m(-9,-1.5,26,9.5,'#856646');m(-8.5,-1,25,8.5,'#b29268');
      m(-7.5,2.5,23.5,2.5,'#c1a277');
      for(let at=-8.5;at<17;at+=2.5)beam(at,-2.5,3.5);
      m(-9,-1.5,26,.5,'#906c4d');m(-9,1,1,6,'#6c503a');m(16,1,1,6,'#6c503a');
      m(-9,6,9.5,1.5,'#79583f');m(7.5,6,9.5,1.5,'#79583f');
      for(let a=-8.5;a<1;a+=2.5){beam(a,5,2.5);beam(a+16,5,2.5);}
      m(-5.5,-5,16,5.5,'#986e53');m(-5,-4,15,4,'#bd9570');
      roof(-6.5,-10,18,gray);windows(-4,-3,2.5,2);windows(6,-3,2.5,2);
      doorway(1,-3,3,3.5);
      m(-5,1.5,5.5,3.5,'#6f513a');m(-4.5,1.5,4.5,1.5,'#c5a577');m(-4,4,3.5,.5,'#977453');
      m(10,2.5,5,.5,'#765239');m(10,5,5,.5,'#765239');
      for(const lance of [10.5,12.5,14.5]){m(lance,0,.5,5,'#7a593f');m(lance-.5,-1,1.5,1.5,'#c5cecb');}
      flag(10.5,-13.5,11);damage(-3,-12.5,12);return;
    }
    if(type==='dock'){
      let dx=0,dy=0;
      if(building.sea!=null&&building.sea>=0){
        const hx=S.xOf(building.sea)-bx,hy=S.yOf(building.sea)-by;
        if(Math.abs(hx)>Math.abs(hy))dx=Math.sign(hx);else dy=Math.sign(hy);
      }
      if(!dx&&!dy)for(const [ox,oy] of [[0,1],[1,0],[-1,0],[0,-1]]){
        const nx=bx+ox,ny=by+oy;
        if(nx>=0&&nx<WIDTH&&ny>=0&&ny<HEIGHT&&S.isWater(world.map.tiles[ny*WIDTH+nx])){
          dx=ox;dy=oy;break;
        }
      }
      if(dx||dy){
        const cx=4+dx*2.5,cy=4+dy*2.5;
        const plank=(cross,along,w,h,ink)=>m(
          dx>0?cx+along:dx<0?cx-along-h:cx+cross,
          dy>0?cy+along:dy<0?cy-along-h:cy+cross,dx?h:w,dx?w:h,ink);
        plank(-3.5,0,8,20.5,'#19354956');
        plank(-3,0,6,20,'#76523a');plank(-2.5,0,5,19.5,'#b78a5f');
        plank(-2.5,0,1,19.5,'#c9a175');
        for(let at=1.5;at<20;at+=2)plank(-2.5,at,5,.5,'#895f42');
        for(const at of [2.5,9.5,18]){
          plank(-3.5,at,1.5,1.5,'#705340');plank(2,at,1.5,1.5,'#705340');
          plank(-3.5,at,1,.5,'#d1a77e');plank(2,at,1,.5,'#d1a77e');
        }
      }
      shadow(-3,14);
      m(-3,4.5,14,3,'#614b3b');m(-2.5,4.5,13,2,'#be9162');
      m(-2.5,5.5,13,.5,'#7b5a44');
      m(-1.5,-.5,8,5.5,'#a77a55');m(-1,-.5,7,1,'#c7a078');
      roof(-3,-5.5,11,gray);doorway(1.5,1,2.5,4);
      m(6.5,2.5,3.5,3.5,'#82583e');m(7,3,2.5,2.5,'#c99563');
      m(7.5,3,.5,3,'#9e6c49');m(7,3.5,2.5,.5,'#deaa72');
      return;
    }
    if(type==='well'){
      shadow(-1,10);
      m(-1,4,10,3.5,'#696860');m(-.5,3.5,9,2,'#aaa08a');
      m(.5,4,7,1,'#435e68');m(1,4,5.5,.5,'#6f9caa');
      m(-.5,5,9,1,'#b8a78c');m(0,6.5,8,.5,'#8b8172');
      for(const at of [1,3.5,6.5])m(at,5.5,.5,1.5,'#77705f');
      beam(0,.5,4);beam(6.5,.5,4);m(-.5,0,9,1,'#896349');
      m(0,0,8,.5,'#c29670');m(3.5,1,.5,2.5,'#d7ba95');m(3,3,1.5,1,'#815943');
      return;
    }
    if(type==='quarry'||type==='mine'){
      const mine=type==='mine';
      shadow(-3,14);
      m(-2,3,12,4.5,'#535653');m(-1,1.5,10,5.5,'#76786e');
      m(0,.5,8,5.5,'#a6a18f');m(1,-.5,6,3,'#c8bea7');
      m(-1.5,5,3,1.5,'#918775');m(7,4,2.5,2.5,'#8f8c7c');
      m(0,6.5,2,1,'#bbb29d');m(8.5,7,1.5,.5,'#c4bca5');
      if(mine){
        m(1.5,1.5,5,5.5,'#413b37');beam(1,1.5,5.5);beam(6,1.5,5.5);
        m(.5,1,7.5,1.5,'#865c3e');m(1,1,6.5,.5,'#c49465');
        m(3,5.5,.5,2.5,'#bbb6a0');m(5,5.5,.5,2.5,'#bbb6a0');m(3,6.5,2.5,.5,'#7f695a');
      }else{
        for(const [sx,sy] of [[-.5,3],[2,4.5],[4.5,2],[6.5,5.5]]){
          m(sx,sy,2.5,1.5,'#b1a28c');m(sx+.5,sy-.5,1.5,.5,'#d4c9ad');
        }
      }
      return;
    }
    // Civilian structures have a shared light direction but distinct silhouettes and details.
    const home=type==='house', forge=type==='forge', store=type==='granary', workshop=type==='workshop';
    const w=home?Math.max(15,Math.min(19,14+tier)):store?18:16;
    const h=home?Math.max(14,Math.min(18,13+tier)):16;
    const l=4-w*.5,r=l+w,top=8-h;
    const tiles=home?([null,straw,gray,jade,vermilion,indigo][tier]??indigo):forge?gray:store?straw:vermilion;
    shadow(l,w);
    m(l+1.5,5.5,w-3,2,'#767165');m(l+2,5.5,w-4,.5,'#b3a68c');
    m(l+1,top+5,w-2,8-top-5,'#936c52');m(l+1.5,top+5,w-3,6.5-top-5,'#c1a084');
    m(l+2,top+5.5,w-4,1,'#a37b65');
    m(l+2,top+6.5,1,5-top-5.5,'#d1b598');m(r-3,top+6.5,1,5-top-5.5,'#917761');
    if(home&&tier>=3){
      for(const at of [l-.5,r-4.5]){
        m(at,1.5,5,5,'#a58b77');m(at,1.5,5,1.5,tiles[0]);m(at+.5,1,4,1,tiles[1]);
        m(at+1,5.5,3,.5,'#c1a590');
      }
    }
    roof(l,top,w,tiles,home&&tier===1);
    if(home){
      // Roof ridgeline, warm front sill and a small threshold separate homes from the forest.
      m(l+4.5,top,w-9,.5,tiles[3]);
      m(l+2,6.5,w-4,.5,'#bba181');
      m(1.5,7,5,1,'#645645');
      m(2,7,4,.5,'#c8b18b');
    }
    for(const at of [l+1.5,r-3])beam(at,top+6,7-top-6);
    if(store){
      m(.5,3,7,3.5,'#725139');m(1,3.5,6,3,'#a6754d');
      for(let ix=1.5;ix<7;ix+=1.5)m(ix,3.5,.5,3,'#795441');
      m(.5,6.5,7,.75,'#d6b187');m(l+2.5,6,1,1.5,'#614f40');m(r-3.5,6,1,1.5,'#614f40');
      m(1,top+6,6,1.5,'#543e36');m(2,top+6.5,4,.5,'#c3a17b');
    }else{
      windows(l+3,2.5);windows(r-5.5,2.5);
      doorway(2.5,2.5,3,4.5);
      if(home){
        m(l+3.5,3.5,1,.5,'#ffd185');
        m(2.5,2.5,3,.5,'#dfb67f');
        m(3,5.5,.5,1,occupied?'#ffdc92':'#bb8a5d');
      }
    }
    if(workshop){
      m(l+1.5,5.5,4,1,'#79543a');m(l+2,6,.5,1,'#563f33');
      m(l+2.5,5,1.5,.5,'#d0a77a');m(r-4.5,5.5,3,1.5,'#9c764f');
      m(r-4,5.5,2,.5,'#d9b485');
    }
    if(forge||home){
      const chim=r-4;
      m(chim,top+.5,2,3.5,'#6a625b');m(chim-.5,top+.5,3,1,'#94877b');
      if(forge){
        const flick=animated?q(Math.sin(now/82+p)*.5):0;
        m(.5,3.5,7,3.5,'#423537');m(1,4,6,2.5,'#ab5844');
        m(2,4-flick,4,2.5+flick,'#e9814d');m(3,4.5-flick,2.5,2+flick,'#ffc16c');m(3.5,5,1,1,'#fff09d');
        if(animated)drawWorkParticles(ctx,x+4,y+5,'hammer',workPhaseAt(now,p),1);
      }
      buildingSmoke(ctx,x+chim+1,y+top+.5,now,p,forge ? .62 : .28);
    }
  }

  function buildingSmoke(ctx,x,y,now,seed,opacity) {
    if(reducedMotion.matches)return;
    ctx.save();
    for(let i=0;i<3;i++){
      const life=((now+seed*17+i*318)%954)/954;
      const dx=Math.round((2*life+Math.sin(seed+i+life*2)*life)*2)/2,dy=Math.round(life*13*2)/2;
      const w=1+Math.round(life*2)*.5;
      ctx.globalAlpha=(1-life)*opacity;
      pixel(ctx,x+dx,y-1-dy,w,Math.round(w*1.5)/2,'#9d9b93');
      pixel(ctx,x+dx+.5,y-1.5-dy,Math.round(w)/2,.5,'#d0c6b8');
    }
    ctx.restore();
  }

  function residentTool(task) {
    switch(task?.type){
      case 'gather':
        if(task.field)return 'sickle';
        if(task.kind===S.RESOURCE.wood)return 'axe';
        if(task.kind===S.RESOURCE.stone || task.kind===S.RESOURCE.iron)return 'pick';
        break;
      case 'build':
      case 'assistBuild':
      case 'repair':
      case 'craft':
      case 'forge': return 'hammer';
      case 'fish': return 'rod';
      case 'extinguish': return 'bucket';
      case 'hunt': return 'bow';
    }
    return null;
  }

  const half=value=>Math.round(value*2)/2;
  function workPose(tool,phase,animate){
    if(phase<0)return null;
    // Anticipate, strike quickly, briefly hold contact, then reset.
    const t=animate?phase:.28;
    const sweep=t<.28?.38*(1-t/.28):t<.49?((t-.28)/.21)**2:t<.64?1:1-.62*(t-.64)/.36;
    const cutting=tool==='sickle', angling=tool==='rod', bucket=tool==='bucket';
    const press=angling||bucket?0:cutting?(t>.35&&t<.68?1:.5):sweep>.67?.5:0;
    const reach=angling?1:bucket?.5:cutting?(sweep>.55?1.5:.5):sweep>.65?1:0;
    return {sweep,press,reach,hand:angling?-.5:cutting?.5:sweep>.65?.5:-.5};
  }
  function drawTool(ctx,x,y,facing,tool,swing) {
    x=half(x);y=half(y);
    const mark=(dx,dy,w,h,ink)=>pixel(ctx,x+(facing>0?dx:-dx-w),y+dy,w,h,ink);
    const wood='#815439', silver='#c9dcdf', edge='#eef4eb';
    if(tool==='bucket'){
      mark(0,0,1.5,.5,'#bce9ee');mark(0,.5,.5,1,silver);mark(1,.5,.5,1,silver);
      mark(-.5,1,2.5,1.5,'#377da0');mark(-.5,1,2.5,.5,'#a8edec');mark(0,2,1.5,.5,'#60b6cf');
      return;
    }
    if(tool==='bow'){
      mark(0,-.5,1,.5,'#f1c78d');mark(1,0,.5,2,wood);mark(0,2,1,.5,'#e0a970');
      mark(0,0,.5,2,'#f9e8be');return;
    }
    if(tool==='rod'){
      for(let i=0;i<5;i++)mark(i*.5,1-i*.5,.5,.5,'#b38455');
      mark(2,-.5,.5,swing>.5?3:2.5,silver);
      mark(2,swing>.5?2.5:2,.5,.5,'#ed9a7b');return;
    }
    const lowCut=tool==='sickle';
    const headX=half(lowCut?1+swing*2:.5+swing*1.5),headY=half(lowCut?.5+swing*.5:-2+swing*3);
    for(let i=0;i<5;i++){
      const f=i/4;
      mark(half(headX*f),half(1+(headY-1)*f),.5,.5,wood);
    }
    if(tool==='axe'){
      mark(headX-.5,headY,1.5,.5,'#4c5e60');mark(headX+.5,headY-.5,1,1.5,silver);
      mark(headX+1,headY-.5,.5,1.5,edge);
    }else if(tool==='pick'){
      mark(headX-1,headY-.5,2.5,.5,edge);
      mark(headX-1,headY,.5,.5,'#8eafb6');mark(headX+1,headY,.5,.5,'#a6bcc4');
    }else if(tool==='sickle'){
      mark(headX-.5,headY-.5,2,.5,edge);
      mark(headX+1,headY,.5,1,silver);mark(headX+.5,headY+.5,.5,.5,'#91aaa6');
    }else{
      mark(headX-1,headY-.5,2.5,1,'#7b858a');mark(headX-1,headY-.5,2.5,.5,edge);
    }
  }

  function drawBundle(ctx,x,y,kind,foodKind) {
    x=half(x);y=half(y);
    const mark=(dx,dy,w,h,ink)=>pixel(ctx,x+dx,y+dy,w,h,ink);
    if(kind===S.RESOURCE.food){
      if(foodKind==='wheat' || foodKind==='bread'){
        mark(-2,-1.5,4,1,'#aa7438');mark(-1.5,-2.5,3,1.5,'#efb94f');
        mark(-1,-3,2,1,'#ffdf77');mark(0,-2.5,.5,2,'#a27438');
        mark(-1.5,-2,.5,1,'#fff0a2');mark(1,-2,.5,1,'#f8d775');
      }else if(foodKind==='fish'){
        mark(-2.5,-2.5,1,1.5,'#68a4bc');mark(-1.5,-2,3.5,1.5,'#85bbcc');
        mark(-1,-2.5,2.5,.5,'#dbf1eb');mark(-1,-1,2.5,.5,'#5a92a9');
        mark(1,-2,.5,.5,'#2d4b59');
      }else{
        mark(-2,-2,4,1.5,'#8c5c3c');mark(-2,-2,4,.5,'#e0a670');
        mark(-1.5,-2.5,1,1,'#d77a66');mark(0,-2.5,1.5,1,'#d77a66');
      }
    }else if(kind===S.RESOURCE.wood){
      mark(-2.5,-2.5,4.5,2,'#725032');mark(-2.5,-2.5,4.5,.5,'#c18a56');
      mark(-2.5,-1.5,4.5,.5,'#b37743');mark(1,-2.5,1,1,'#efc382');
      mark(1,-1.5,1,1,'#f6cd90');mark(-.5,-2.5,.5,2,'#3f3228');
      mark(1.5,-2,.5,.5,'#93603c');
    }else if(kind===S.RESOURCE.stone){
      mark(-2,-1.5,4,1,'#586663');mark(-1.5,-2.5,2,1.5,'#a0b1a6');
      mark(-1,-3,1.5,.5,'#d6e3d6');mark(.5,-2,1.5,1.5,'#9dacaa');
      mark(1,-2,1,.5,'#d2dfd5');
    }else{
      const gold=kind===S.RESOURCE.gold;
      mark(-2,-2,4,1.5,gold?'#9d7139':'#455563');
      mark(-1.5,-2.5,2.5,1,gold?'#e5bf65':'#98b3c2');
      mark(-1.5,-2.5,2,.5,gold?'#ffe195':'#d5ecee');
      mark(0,-1.5,1.5,1,gold?'#d59d48':'#aebfc8');
    }
  }

  function drawWorkParticles(ctx,x,y,tool,phase,facing) {
    if(phase<.47 || phase>=.81)return;
    const travel=(phase-.47)/.34;
    const colors=tool==='axe'?['#eec48a','#b98552']:
      tool==='sickle'?['#f7d073','#dba340']:
      tool==='hammer'?['#ffd29b','#f6905a']:
      tool==='rod'?['#d8f1f5','#78cfdf']:['#e5ece3','#a2b8b6'];
    for(let i=0;i<6;i++){
      const dx=facing*(1+(i%3)*.5+(i+1)*travel)-(i%2)*facing*.5;
      const dy=-Math.sin(travel*Math.PI)*(i+2)*(tool==='sickle'?.35:.68);
      const px=half(x+dx),py=half(y+dy),size=travel<.40?1:.5;
      pixel(ctx,px,py,size,size,colors[i%2]);
      if((i===2 || i===4) && (tool==='pick'||tool==='hammer'))
        pixel(ctx,px+.5,py-.5,.5,travel<.45?1.5:1,colors[0]);
    }
  }

  function drawResident(ctx,x,y,color,options) {
    const px=half(x),py=half(y);
    ctx.save();ctx.translate(x-px,y-py);
    drawResidentSprite(ctx,px,py,color,options);
    ctx.restore();
  }

  function drawResidentSprite(ctx,x,y,color,{
    moving=false,step=0,time=0,facing=1,child=false,flash=false,weapon=null,
    swimming=false,tool=null,workPhase=-1,cargo=null,foodKind=null,animate=true,playPhase=-1,napping=false,
    weaponSwing=0,weaponWindup=0,weaponAim=0,bodyLean=0,bodyLift=0,gait=1,shadow=true
  }={}) {
    const ground=y+7.5, mid=x+4;
    const white=flash==='white', red=flash==='red';
    const skin=white?'#ffffff':red?'#e67162':'#efc598';
    const hair=white?'#ffffff':red?'#81362f':'#49352c', eye=white?'#ffffff':'#30241e';
    const coat=white?'#ffffff':red?'#ac443e':color;
    const legAInk=white?'#ffffff':red?'#753632':'#43382e', legBInk=white?'#ffffff':red?'#632b29':'#352e2a';
    const beltInk=white?'#ffffff':red?'#cb5850':'#594832';
    const head=(cx,top,closed=false)=>{
      pixel(ctx,cx-1,top,2,.5,hair);
      pixel(ctx,cx-1.5,top+.5,3,1.5,skin);
      pixel(ctx,cx-1.5,top+.5,.5,1,hair);
      pixel(ctx,cx+1,top+.5,.5,.5,hair);
      pixel(ctx,cx+(facing>0?.5:-1),top+1,.5,.5,eye);
      if(closed)pixel(ctx,cx+(facing>0?.5:-1.5),top+1,1,.5,eye);
    };
    if(swimming){
      const wave=animate && Math.sin(time/95)>0?.5:0;
      const top=ground-4+wave;
      pixel(ctx,mid-2,ground-2,4,1,coat);
      head(mid,top);
      pixel(ctx,mid-3,ground-1.5,1.5,.5,'#a2dcea');
      pixel(ctx,mid+1.5,ground-1,1.5,.5,'#b9eaf2');
      if(cargo!=null)drawBundle(ctx,mid,top,cargo,foodKind);
      if(animate){
        const part=time%400;
        pixel(ctx,mid-facing*(part<200?3:4),ground-1.5-(part<200?0:.5),.5,.5,'#e4faff');
      }
      return;
    }
    if(shadow){
      ctx.fillStyle='rgba(16,32,24,.38)';
      ctx.beginPath();ctx.ellipse(mid,ground,child?1.5:2.5,.5,0,0,Math.PI*2);ctx.fill();
    }
    if(napping){
      const breath=animate && Math.sin(time/460)>0?.5:0;
      const top=ground-(child?3:3.5)+breath;
      pixel(ctx,mid-1.5,ground-1,3,1,'#473b2f');
      pixel(ctx,mid-1.5,top+1.5,3,1.5,coat);
      head(mid,top,true);
      if(animate){
        const t=(time%1800)/1800,zx=mid+2,zy=half(top-.5-t*2.5);
        ctx.save();ctx.globalAlpha=Math.sin(t*Math.PI)*.8;
        pixel(ctx,zx,zy,1,.5,'#edf8ff');pixel(ctx,zx+.5,zy+.5,.5,.5,'#edf8ff');
        pixel(ctx,zx,zy+1,1,.5,'#edf8ff');ctx.restore();
      }
      return;
    }
    const work=tool && cargo==null ? workPose(tool,workPhase,animate) : null;
    const loaded=cargo!=null;
    const walking=moving && animate && !work, stride=walking?(child?2*step:step)%1:0;
    const leg=stride<.5?1:-1;
    const strideReach=walking ? half(Math.min(gait,1.2)*(loaded?.5:.85)*Math.sin(stride*Math.PI)) : 0;
    const leap=animate && playPhase>=0 && playPhase<1?half(Math.sin(playPhase*2*Math.PI)**2*3):0;
    const lift=leap+(walking?half((loaded?.34:.58)*gait*Math.sin(stride*Math.PI)):0);
    const feet=half(ground-lift-bodyLift);
    const top=feet-(child?4.5:6)+(work?.press??0);
    const cx=half(mid+(work?facing*work.reach*.5:walking && !loaded && stride>=.5?facing*.5:loaded?facing*.5:0));
    const body=child?3:4;
    if(bodyLean){ctx.save();ctx.translate(mid,feet);ctx.rotate(bodyLean);ctx.translate(-mid,-feet);}
    const legLeft=half(cx-1.5+leg*strideReach*facing);
    const legRight=half(cx+.5-leg*strideReach*facing);
    const front=walking?.5:0;
    pixel(ctx,legRight,feet-(leg<0?1+front:1),1,1,legBInk);
    pixel(ctx,legLeft,feet-(leg>0?1+front:1),1,1,legAInk);
    if(walking && !loaded && !work && !weapon)
      pixel(ctx,half(cx-facing*(1.5+strideReach)-.5),top+3.5,1,.5,beltInk);
    pixel(ctx,cx-body/2,top+2,body,child?1.5:3,coat);
    if(!flash)pixel(ctx,cx-body/2+.5,top+2,1.5,.5,'rgba(255,255,255,.22)');
    if(!child)pixel(ctx,cx-1.5,top+4,3,.5,beltInk);
    head(cx,top);
    const handX=half(cx+(facing>0?body/2-.5:-body/2-.5)+facing*(work?.reach??0));
    const handY=half(top+2.5+(work?.hand??0)+(walking&&!loaded&&!weapon?leg*.5:0));
    if(work)pixel(ctx,half(handX-facing*(work.reach+.5)),top+2.5,work.reach+.5,.5,coat);
    if(!loaded)pixel(ctx,handX,handY,1,.5,skin);

    if(weapon){
      const side=(dx,dy,w,h,ink)=>pixel(ctx,half(cx+(facing>0?dx:-dx-w)),half(top+dy),w,h,ink);
      // Small buckler shield for melee, compact quiver on back for archers
      if(weapon==='bow'){
        side(-2.5,2,1,2,'#6e4a2e');
        side(-2.5,1.5,1,.5,'#ece5d0');
      }else{
        side(-2,2,1.5,2,white?'#ffffff':red?'#983f38':'#374952');
        side(-1.5,2,.5,1.5,white?'#ffffff':red?'#db7369':'#c4d0cb');
      }
      const sw=weaponSwing, wu=weaponWindup;
      const aim=Math.atan2(Math.sin(weaponAim),Math.abs(Math.cos(weaponAim)));
      ctx.save();
      ctx.translate(cx+facing*1.75,top+2.75);
      ctx.scale(facing,1);
      let tipX;
      if(weapon==='bow'){
        ctx.rotate(aim);
        const bend=1.25-.35*wu+.25*sw*Math.cos((1-sw)*Math.PI*4);
        const nock=.15-1.65*wu+.4*sw*Math.cos((1-sw)*Math.PI*4);
        ctx.strokeStyle='#b98450';ctx.lineWidth=.75;
        ctx.beginPath();ctx.moveTo(0,-1.75);ctx.quadraticCurveTo(bend*2,0,0,1.75);ctx.stroke();
        ctx.strokeStyle='#fff2d0';ctx.lineWidth=.45;
        ctx.beginPath();ctx.moveTo(0,-1.75);ctx.lineTo(nock,0);ctx.lineTo(0,1.75);ctx.stroke();
        if(wu>0){
          pixel(ctx,nock,-.25,3.25,.5,'#775039');
          pixel(ctx,nock+2.75,-.4,1,.8,'#ecf2ec');
          tipX=nock+3.25;
        }
      }else{
        const t=1-sw;
        const ease=t=>t*t*(3-2*t);
        const returnToGuard=ease(Math.max(0,(t-.48)/.52));
        const guard=-Math.PI*.46;
        const raise=weapon==='hammer'?-1.98:weapon==='spear'?-.05:-2.22;
        const down=weapon==='hammer'?1.02:weapon==='spear'?0:.98;
        const strike=weapon==='hammer'?Math.min(1,t/.27)**2:ease(Math.min(1,t/.42));
        const rest=guard+(raise+aim-guard)*ease(wu);
        const sweep=raise+(down-raise)*strike+aim;
        const rotation=sw>0?sweep+(guard-sweep)*returnToGuard:rest;
        if(weapon==='spear'){
          const thrust=sw>0?3*Math.sin(Math.PI*.5*Math.min(1,t/.18))*(1-returnToGuard):-1.35*wu;
          ctx.translate(Math.cos(aim)*thrust,Math.sin(aim)*thrust);
        }
        ctx.rotate(rotation);
        if(weapon==='hammer'){
          pixel(ctx,-.75,-.3,4,.6,'#875b3f');
          pixel(ctx,2.65,-1.35,1.75,2.7,'#657178');
          pixel(ctx,3.9,-1.2,.55,2.4,'#e7eff0');
          tipX=4.15;
        }else if(weapon==='spear'){
          pixel(ctx,-1.5,-.25,5,.5,'#936742');
          ctx.fillStyle='#c3edff';ctx.beginPath();
          ctx.moveTo(3,-.65);ctx.lineTo(5.35,0);ctx.lineTo(3,.65);ctx.closePath();ctx.fill();
          pixel(ctx,3.2,-.2,1.6,.4,'#ffffff');
          tipX=4.85;
        }else{
          pixel(ctx,-.7,-.35,1.35,.7,'#865d3c');
          pixel(ctx,.35,-.95,.55,1.9,'#dfb86c');
          ctx.fillStyle='#daeae6';ctx.beginPath();
          ctx.moveTo(.85,-.48);ctx.lineTo(3.7,-.48);ctx.lineTo(4.35,0);
          ctx.lineTo(3.7,.48);ctx.lineTo(.85,.48);ctx.closePath();ctx.fill();
          pixel(ctx,.95,-.28,2.95,.35,'#ffffff');
          tipX=4.1;
        }
      }
      if(wu>.55 && tipX!=null){
        ctx.globalAlpha*=.55+.45*wu;
        pixel(ctx,tipX-.4,-.35,.9,.7,'#ffffff');
        if(weapon!=='bow'||!animate||Math.sin(time/36)>0)pixel(ctx,tipX,-.7,.5,.5,'#ffebae');
      }
      ctx.restore();
    }
    if(bodyLean)ctx.restore();
    if(loaded){
      // Low shoulder carry: the bundle is anchored to the back, not floating above the head.
      const bx=half(cx-facing*2), by=half(top+3+(walking&&leg<0?.5:0));
      drawBundle(ctx,bx,by,cargo,foodKind);
      pixel(ctx,half(cx-facing*.5),top+2,.5,2,'#382f27');
      pixel(ctx,half(cx-facing*1.5),top+3.5,1,.5,skin);
    }else if(tool){
      const swing=work?.sweep??.57;
      drawTool(ctx,handX+(facing>0?1:0),handY-.5,facing,tool,swing);
      if(animate && work && ['axe','pick','sickle','hammer','rod'].includes(tool))
        drawWorkParticles(ctx,half(handX+facing*1.5),tool==='sickle'?ground-1:handY+1,tool,workPhase,facing);
    }
  }

  function crown(ctx,x,y,king){
    x=Math.round(x);y=Math.round(y);
    const outline='#182731', metal=king?'#dca43b':'#aac9d8', glint=king?'#ffe991':'#eef8ff';
    pixel(ctx,x-4.5,y-1,9,4,outline);
    pixel(ctx,x-3.5,y,7,2,metal);
    for(const n of [-3,0,3]){
      pixel(ctx,x+n-1,y-3,2,3,outline);
      pixel(ctx,x+n-.5,y-2,1,3,glint);
    }
    pixel(ctx,x-3.5,y+1,7,1,glint);
    pixel(ctx,x-.5,y,1,1,king?'#c34d43':'#4587ac');
  }

  const lifeMarks={
    heart:['11011','11111','01110','00100'],
    song:['00111','00100','00100','11100','11000'],
    chat:['00000','10101','00000'],
    fire:['00100','01110','01110','11111','01110'],
    fear:['00100','00100','00100','00000','00100'],
    happy:['01010','00000','10001','01110'],
    sad:['01010','00000','01110','10001'],
    complain:['01010','01010','00000','01010'],
    wound:['00100','00100','11111','00100','00100'],
    hungry:['00100','01010','00100','01010','00100'],
    wood:['10001','01110','00100','01110','10001'],
    harvest:['10101','01110','10101','01110','00100'],
    nap:['11111','00010','00100','01000','11111']
  };
  function lifeGlyph(ctx,rows,left,top,ink){
    for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++)
      if(rows[y][x]==='1')pixel(ctx,left+x,top+y,1,1,ink);
  }
  function markLife(ctx,x,y,kind){
    const rows=lifeMarks[kind]??lifeMarks.wound;
    const ink={heart:'#f39ab8',song:'#fff0a7',chat:'#b9e1ec',fire:'#ffb677',
      fear:'#ffe3a6',happy:'#fff1a9',sad:'#c0c7ed',complain:'#ffb4a1',wound:'#f09878'}[kind]??'#fff1a9';
    const left=Math.round(x)-2,top=Math.round(y-rows.length/2);
    pixel(ctx,left-1,top-1,7,rows.length+2,'#29343dcc');
    lifeGlyph(ctx,rows,left,top,ink);
  }

  function drawProject(ctx,project,worker,now){
    const x=S.xOf(project.p)*P,y=S.yOf(project.p)*P;
    const ratio=Math.max(0,Math.min(1,project.progress/S.settlementSim.recipe(project).work));
    pixel(ctx,x,y+3,8,5,'#6f503a');
    pixel(ctx,x+.5,y+3.5,7,4,'#a27a54');
    if(ratio>=.35){
      pixel(ctx,x+1,y+2,6,4.5,'#bf9366');
      pixel(ctx,x+1,y+4,6,.5,'#765237');
      pixel(ctx,x,y+1,8,1,'#deb985');
      pixel(ctx,x,y+5,8,.7,'#deb985');
    }
    const top=ratio>=.35?0:3;
    for(const dx of [.5,6.5])for(const dy of [0,2]){
      pixel(ctx,x+dx,y+top+dy,1,3,'#614830');
      pixel(ctx,x+dx,y+top+dy,1,.5,'#efc695');
    }
    if(ratio>=.75){
      ctx.beginPath();ctx.moveTo(x-.5,y+2);ctx.lineTo(x+4,y-3.5);ctx.lineTo(x+8.5,y+2);
      ctx.lineTo(x-.5,y+2);ctx.strokeStyle='#e7c69a';ctx.lineWidth=.85;ctx.stroke();
      pixel(ctx,x+3.65,y-2.3,.7,4.3,'#af8358');
    }
    pixel(ctx,x,y+8,8,1.25,'#292c2c');
    if(ratio>0)pixel(ctx,x,y+8,8*ratio,1.25,'#f1c46b');
    if(worker && speed && !reducedMotion.matches)
      drawWorkParticles(ctx,x+4,y+4,'hammer',workPhaseAt(now,worker.id),1);
  }

  function drawWildlifeEffect(ctx,effect,age){
    if(age<0 || age>=1)return;
    const {type,from,to}=effect;
    const x=(S.xOf(from)+.5)*P,y=(S.yOf(from)+.38)*P;
    const tx=(S.xOf(to)+.5)*P,ty=(S.yOf(to)+.38)*P;
    const dx=tx-x,dy=ty-y;
    const bite=type==='bite'||type==='biteHuman';
    const impact=type==='arrow'?.54:bite?.27:.10;
    ctx.save();
    if(type==='arrow' && age<impact){
      const part=age/impact,px=x+dx*part,py=y+dy*part-Math.sin(Math.PI*part)*4;
      ctx.translate(px,py);ctx.rotate(Math.atan2(dy-11*Math.cos(Math.PI*part),dx));
      pixel(ctx,-5,-.32,5,.65,'#f2d5a4');pixel(ctx,-.5,-.7,1.2,1.4,'#fff9d7');
    }else if(age>=impact){
      const t=(age-impact)/(1-impact);
      ctx.globalAlpha=1-t;
      if(type!=='arrow'){
        ctx.save();ctx.translate(tx,ty);ctx.rotate(Math.atan2(dy,dx));
        ctx.strokeStyle=bite?'#db4150':'#fff7e7';ctx.lineWidth=.8;
        for(const offset of bite?[-1.3,0,1.3]:[0]){
          ctx.beginPath();ctx.moveTo(-2+offset,-2.6);ctx.quadraticCurveTo(3+offset,0,-2+offset,2.6);ctx.stroke();
        }
        ctx.restore();
      }
      for(let i=0;i<4;i++)
        pixel(ctx,tx+(i-1.5)*(1+t*3),ty-1-Math.sin(t*Math.PI)*(i+1),.7,.7,i%2?'#ffefe0':'#d14d54');
    }
    ctx.restore();
  }

  function drawAnimal(ctx,a,x,y,now,facing,gait,moving,flash,down){
    const cx=half(x), cy=half(y);
    const animated=!reducedMotion.matches;
    const t=animated?(now+a.id*293):0;
    const stepFrame=moving && animated && gait<.5;
    const idleCycle=animated && !moving ? Math.sin(t/520) : 0;
    const graze=!moving && idleCycle>.52 ? .5 : 0;
    const breath=!moving && Math.sin(t/410)>.6 ? -.5 : 0;
    const m=(dx,dy,w,h,ink)=>{
      const rx=facing>0?cx+dx:cx-dx-w;
      pixel(ctx,half(rx),half(cy+dy),half(w),half(h),flash && ink.length===7?'#fff6df':ink);
    };
    const kind=a.kind;
    if(down){
      const coat=kind==='sheep'?'#dcd8cc':kind==='rabbit'?'#b5b2aa':kind==='wolf'?'#5c656e':'#9a6a42';
      m(-2,.5,4,1.5,coat);
      m(-1.5,.5,2,.5,'#2f3338');
      return;
    }
    if(kind==='rabbit'){
      const hop=moving && stepFrame?-.5:0;
      const earBob=!moving && Math.sin(t/340)>.7?-.5:0;
      // Tiny ~3.5x3px hare/rabbit
      m(-1.5,1,3,1,'#182d2240');
      m(-1.5,-1+hop,2.5,2,'#9c9890');
      m(-1,-1.5+hop,2,1.5,'#d4d0c7');
      m(-2,-.5+hop,1,1,'#f6f4ee'); // cotton tail
      m(.5,-1.5+hop+graze,1.5,1.5,'#c7c3ba');
      m(1.5,-1+hop+graze,.5,.5,'#232629');
      m(.5,-3+hop+earBob,.5,1.5,'#b9b3aa');
      m(1,-2.5+hop+earBob,.5,1,'#e2c8c4');
      m(-1,.5+hop,1,.5,'#757068');
      m(.5,.5+hop,1,.5,'#757068');
      return;
    }
    if(kind==='sheep'){
      // Fluffy ~5x4.5px wool sheep
      const legA=moving?(stepFrame?.5:-.5):0;
      m(-2.5,1.5,5,1,'#182d2248');
      m(-1.5,.5,1,1.5+legA,'#36383d');
      m(.5,.5,1,1.5-legA,'#2b2d31');
      m(-2.5,-2+breath,4.5,3,'#cbc7bb'); // wool underside
      m(-2.5,-2.5+breath,4.5,2.5,'#eeebe1'); // fluffy wool body
      m(-2,-3+breath,3.5,1.5,'#fbfaf4'); // bright wool crown
      m(-3,-1.5+breath,1,1,'#e4e0d5'); // tail puff
      // Dark sheep head + grazing bob
      m(1.5,-2+graze,1.5,2,'#383b42');
      m(1.5,-2.5+graze,1,.5,'#f4f2ea'); // wool tuft on forehead
      m(1,-1.5+graze,.5,1,'#292b30'); // ear
      m(2.5,-1.5+graze,.5,.5,'#dfe4e8'); // tiny eye highlight
      return;
    }
    if(kind==='wolf'){
      // Crouched ~5.5x4px ash-grey predator
      const stride=moving?(stepFrame?.5:-.5):0;
      m(-3,1.5,6,1,'#1628244a');
      m(-2,.5,.5,1.5+stride,'#2f353b');
      m(-1,.5,.5,1.5-stride,'#3e464e');
      m(1,.5,.5,1.5-stride,'#2f353b');
      m(1.5,.5,.5,1.5+stride,'#3e464e');
      m(-3.5,-1.5+breath,1.5,1,'#535c65'); // fluffy tail
      m(-4,-2+breath,1,.5,'#879199'); // tail tip
      m(-2.5,-1.5+breath,4.5,2,'#505962'); // body
      m(-2,-2+breath,4,1,'#7a848c'); // back fur
      m(-1,-1.5+breath,2,.5,'#98a1a8');
      m(1.5,-2+breath,2,1.5,'#646e77'); // head
      m(3,-1.5+breath,1,1,'#3a4249'); // muzzle
      m(2.5,-1.5+breath,.5,.5,'#e5c97a'); // eye
      m(1.5,-3+breath,.5,1,'#3b444c'); // pointed ears
      m(2.5,-2.5+breath,.5,.5,'#4c5660');
      return;
    }
    // Deer (~5.5x5px): warm chestnut coat, cream tail/spots, slender antlers
    const stride=moving?(stepFrame?.5:-.5):0;
    m(-2.5,1.5,5,1,'#182d2248');
    m(-2,0,.5,2+stride,'#4d3726');
    m(-1,0,.5,2-stride,'#634731');
    m(.5,0,.5,2-stride,'#4d3726');
    m(1.5,0,.5,2+stride,'#634731');
    m(-3,-1.5+breath,1,1,'#f2e5cb'); // white tail tuft
    m(-2.5,-2+breath,4.5,2.5,'#a6693b'); // main body
    m(-2,-2.5+breath,4,1,'#cb8d57'); // sunlit back
    m(-1.5,-1.5+breath,.5,.5,'#f7e2be'); // fawn spots
    m(-.5,-2+breath,.5,.5,'#f7e2be');
    m(1,-3.5+graze,1,2,'#b37444'); // slender neck
    m(1.5,-4+graze,2,1.5,'#c98c57'); // head
    m(3,-3.5+graze,.5,.5,'#2a221b'); // nose/eye
    m(1,-4.5+graze,.5,1,'#965d34'); // ear
    // Delicate small antlers
    m(1.5,-5.5+graze,.5,1.5,'#5c4632');
    m(2.5,-5.5+graze,.5,1.5,'#5c4632');
    m(1,-5.5+graze,2,.5,'#7a5f45');
  }

  function circle(ctx,x,y,r,color,stroke = false) {
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);
    if (stroke) { ctx.strokeStyle = color;ctx.stroke(); } else { ctx.fillStyle = color;ctx.fill(); }
  }

  const residentPoint=p=>({x:S.xOf(p)+.5,y:S.yOf(p)+.5});
  const adjacentTiles=(a,b)=>a!=null && b!=null && a!==b && Math.abs(S.xOf(a)-S.xOf(b))<=1 &&
    Math.abs(S.yOf(a)-S.yOf(b))<=1;

  function visualRoute(unit,trail,previousRoute) {
    const from=unit.previous, to=unit.p;
    const tiles=trail ? trail.tiles.slice() : adjacentTiles(from,to) ? [from,to] : [to];
    if(!trail && adjacentTiles(from,unit.moveVia) && adjacentTiles(unit.moveVia,to)){
      tiles.splice(0,tiles.length,from,unit.moveVia,to);
    }
    const reached=tiles.length-1;
    const next=trail?.next ?? (reached>0?unit.task?.path?.[unit.task.cursor]:null);
    if(adjacentTiles(to,next))tiles.push(next);
    const previousIndex=previousRoute?.tiles.lastIndexOf(tiles[0]) ?? -1;
    const before=previousIndex>0 ? previousRoute.tiles[previousIndex-1] : unit.priorTile;
    const hasBefore=tiles.length>1 && before!==tiles[1] && adjacentTiles(before,tiles[0]);
    if(hasBefore)tiles.unshift(before);
    const points=tiles.map(residentPoint), lengths=[0];
    for(let i=1;i<points.length;i++)lengths.push(lengths.at(-1)+combat.distance(points[i-1],points[i]));
    const first=Number(hasBefore);
    const start=lengths[first]+(trail?.start ?? 0);
    const end=lengths[first+reached]+(trail?.end ?? 0);
    return {tiles,points,lengths,start:Math.min(start,end),end};
  }

  function routePoint(route,alpha) {
    const {points,lengths,start,end}=route;
    if(points.length===1)return points[0];
    const distance=start+(end-start)*alpha;
    let i=1;
    while(i<points.length-1 && distance>lengths[i])i++;
    // Round the next corner while both cut points are still within its tile.
    for(const joint of [i-1,i]){
      if(joint<1 || joint>=points.length-1)continue;
      const delta=distance-lengths[joint];
      const radius=.45;
      if(Math.abs(delta)>=radius)continue;
      const a=points[joint-1],b=points[joint],c=points[joint+1];
      const incoming=radius/(lengths[joint]-lengths[joint-1]);
      const outgoing=radius/(lengths[joint+1]-lengths[joint]);
      const u=(delta+radius)/(2*radius),v=1-u;
      return {x:b.x+(a.x-b.x)*incoming*v*v+(c.x-b.x)*outgoing*u*u,
        y:b.y+(a.y-b.y)*incoming*v*v+(c.y-b.y)*outgoing*u*u};
    }
    const a=points[i-1],b=points[i],u=(distance-lengths[i-1])/(lengths[i]-lengths[i-1]);
    return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u};
  }

  function residentPositions(units,alpha,actors,now) {
    const poses=new Map(),bins=new Map(),indoors=new Map(),tracked=[],seen=new Set();
    const relaxed=reducedMotion.matches,playing=Boolean(speed) && !relaxed;
    const dt=lastPoseTime==null ? 1/60 : Math.min(.07,Math.max(0,(now-lastPoseTime)/1000));
    lastPoseTime=now;
    const tileAtPose=(x,y)=>S.index(Math.floor(x),Math.floor(y));
    const settle=15,decay=Math.exp(-settle*dt),handoff=Math.exp(-13*dt),gaitEase=1-Math.exp(-12*dt);
    const maxStep=Math.max(.26,(speed || 1)*.18)*(dt*60);
    const walkingGround=(x,y,ferry)=>x>=0 && x<WIDTH && y>=0 && y<HEIGHT &&
      (ferry ? world.map.tiles[tileAtPose(x,y)]!==T.rock : S.settlementSim.residentTerrain(world.map,tileAtPose(x,y)));
    for(const unit of units){
      const id=unit.id;
      if(!unit.alive || unit.embarked){
        smoothPos.delete(id);
        continue;
      }
      seen.add(id);
      const actor=actors.get(id);
      if(unit.insideBuilding!=null && !actor){
        if(!indoors.has(unit.insideBuilding))indoors.set(unit.insideBuilding,[]);
        indoors.get(unit.insideBuilding).push(unit);
        const door=residentPoint(unit.insideBuilding);
        let state=smoothPos.get(id);
        if(!state){
          const angle=S.hash(id*397+19)*Math.PI*2;
          state={wx:door.x,wy:door.y,vx:0,vy:0,walkDist:0,gait:0,facing:unit.facing || 1,tile:unit.insideBuilding,
            biasX:Math.cos(angle)*.16,biasY:Math.sin(angle)*.16,shiftX:0,shiftY:0,ready:true,hiddenInside:true,lastSeen:now};
          smoothPos.set(id,state);
          continue;
        }
        state.lastSeen=now;
        state.tile=unit.insideBuilding;
        const distToDoor=Math.hypot(state.wx-door.x,state.wy-door.y);
        if(playing && !state.hiddenInside && distToDoor>.08 && distToDoor<=3.5){
          const prevX=state.wx,prevY=state.wy;
          const ox=state.wx-door.x,oy=state.wy-door.y;
          const sx=state.vx+settle*ox,sy=state.vy+settle*oy;
          let nx=door.x+(ox+sx*dt)*decay,ny=door.y+(oy+sy*dt)*decay;
          const d=Math.hypot(nx-prevX,ny-prevY);
          if(d>maxStep){
            const s=maxStep/d;
            nx=prevX+(nx-prevX)*s;ny=prevY+(ny-prevY)*s;
          }
          state.vx=(state.vx-settle*sx*dt)*decay;
          state.vy=(state.vy-settle*sy*dt)*decay;
          state.wx=nx;state.wy=ny;
          const step=Math.hypot(state.wx-prevX,state.wy-prevY);
          state.walkDist+=step;
          state.gait+=(Math.min(1,step/Math.max(.001,dt)/1.1)-state.gait)*gaitEase;
          if(Math.abs(state.vx)>.13)state.facing=Math.sign(state.vx);
          if(Math.hypot(state.wx-door.x,state.wy-door.y)<=.08){
            state.wx=door.x;state.wy=door.y;state.vx=state.vy=state.gait=0;state.hiddenInside=true;
          }else{
            poses.set(id,{x:state.wx,y:state.wy,index:id,tile:tileAtPose(state.wx,state.wy),facing:state.facing,
              stride:(state.walkDist*1.45)%1,gait:state.gait,moving:state.gait>.055});
          }
          continue;
        }
        state.wx=door.x;state.wy=door.y;state.vx=state.vy=state.gait=0;
        state.hiddenInside=true;state.route=null;state.tick=world.tick;state.from=unit.previous;state.trail=null;
        continue;
      }
      let state=smoothPos.get(id);
      if(state?.hiddenInside)state.hiddenInside=false;
      const trail=S.settlementSim.residentTrail(world,unit);
      const trailStart=trail?.tiles[0] ?? unit.previous;
      const multiTile=Boolean(trail && trail.tiles.length>1 && state && S.distance(state.tile,trailStart)<=3.5);
      const teleport=state && !multiTile && S.distance(state.tile,unit.p)>3.5;
      if(!state || teleport){
        const center=residentPoint(unit.p),angle=S.hash(id*397+19)*Math.PI*2;
        state={wx:center.x,wy:center.y,vx:0,vy:0,walkDist:0,gait:0,facing:unit.facing || 1,tile:unit.p,
          biasX:Math.cos(angle)*.16,biasY:Math.sin(angle)*.16,shiftX:0,shiftY:0,hiddenInside:false,lastSeen:now};
        smoothPos.set(id,state);
      }
      state.lastSeen=now;
      if(state.tick!==world.tick || state.tile!==unit.p || state.from!==unit.previous || state.trail!==trail || !state.route){
        state.route=teleport ? visualRoute({...unit,previous:unit.p,moveVia:null},null,null) : visualRoute(unit,trail,state.route);
        state.tick=world.tick;state.trail=trail;state.from=unit.previous;
      }
      state.tile=unit.p;
      const aim=actor ? { x:actor.beforeX+(actor.x-actor.beforeX)*alpha,y:actor.beforeY+(actor.y-actor.beforeY)*alpha } :
        routePoint(state.route,alpha);
      const resetLimit=multiTile ? Math.max(3.5,trail.tiles.length+2) : 3.5;
      const reset=teleport || Math.hypot(state.wx-aim.x,state.wy-aim.y)>resetLimit;
      if(reset || !state.ready){
        state.wx=aim.x;state.wy=aim.y;state.vx=state.vy=state.walkDist=state.gait=0;
        state.ready=true;
      }
      const current={x:state.wx,y:state.wy,index:id};
      const cell=tileAtPose(current.x,current.y);
      if(!bins.has(cell))bins.set(cell,[]);
      bins.get(cell).push(current);
      tracked.push({unit,state,actor,aim,current,reset});
    }
    for(const [id,state] of smoothPos){
      if(!seen.has(id) && (state.lastSeen==null || now-state.lastSeen>15000))smoothPos.delete(id);
    }
    for(const {unit,state,actor,aim,current,reset} of tracked){
      let {x,y}=aim;
      if(actor){
        if(!state.wasActor && playing && !reset){
          state.shiftX=state.wx-x;state.shiftY=state.wy-y;
        }
        state.shiftX=playing?state.shiftX*handoff:0;
        state.shiftY=playing?state.shiftY*handoff:0;
        state.wx=x+state.shiftX;state.wy=y+state.shiftY;
        state.vx=actor.vx ?? 0;state.vy=actor.vy ?? 0;
        state.facing=actor.facing<0?-1:1;
      }else{
        let dx=0,dy=0;
        const cell=tileAtPose(current.x,current.y),force=[0,0];
        for(let row=-1;row<=1;row++)for(let col=-1;col<=1;col++){
          if(S.xOf(cell)+col<0 || S.xOf(cell)+col>=WIDTH)continue;
          for(const other of bins.get(cell+row*WIDTH+col) ?? []){
            if(other===current || !combat.separation(current,other,.62,force))continue;
            dx+=force[0];dy+=force[1];
          }
        }
        const ferry=unit.task?.ferry;
        const tx=x+state.biasX+Math.max(-.15,Math.min(.15,dx*.19));
        const ty=y+state.biasY+Math.max(-.15,Math.min(.15,dy*.19));
        if(walkingGround(tx,ty,ferry)){x=tx;y=ty;}
        if(playing && !reset){
          const ox=state.wx-x,oy=state.wy-y;
          const sx=state.vx+settle*ox,sy=state.vy+settle*oy;
          let nx=x+(ox+sx*dt)*decay,ny=y+(oy+sy*dt)*decay;
          const rawStep=Math.hypot(nx-state.wx,ny-state.wy);
          if(rawStep>maxStep){
            const scale=maxStep/rawStep;
            nx=state.wx+(nx-state.wx)*scale;
            ny=state.wy+(ny-state.wy)*scale;
            state.vx=(nx-state.wx)/Math.max(.001,dt);
            state.vy=(ny-state.wy)/Math.max(.001,dt);
          }else{
            state.vx=(state.vx-settle*sx*dt)*decay;
            state.vy=(state.vy-settle*sy*dt)*decay;
          }
          if(walkingGround(nx,ny,ferry)){state.wx=nx;state.wy=ny;}
          else{
            if(walkingGround(nx,state.wy,ferry))state.wx=nx;else state.vx=0;
            if(walkingGround(state.wx,ny,ferry))state.wy=ny;else state.vy=0;
          }
          const step=Math.hypot(state.wx-current.x,state.wy-current.y);
          state.walkDist+=step;
          state.gait+=(Math.min(1,step/Math.max(.001,dt)/1.1)-state.gait)*gaitEase;
          if(Math.abs(state.vx)>.13)state.facing=Math.sign(state.vx);
        }else{
          state.wx=x;state.wy=y;state.vx=state.vy=state.gait=0;
          state.facing=unit.facing || 1;
        }
      }
      state.wasActor=Boolean(actor);
      poses.set(unit.id,{x:state.wx,y:state.wy,index:unit.id,tile:tileAtPose(state.wx,state.wy),facing:state.facing,
        stride:actor ? ((actor.stride ?? 0)*.65)%1 : (state.walkDist*1.45)%1,
        gait:actor?1:state.gait,
        moving:actor ? Math.hypot(state.vx,state.vy)>.35 || combat.distance(actor,{x:actor.beforeX,y:actor.beforeY})>.04 :
          state.gait>.055});
    }
    return {poses,indoors};
  }

  // Observation captures each event once. A private clock keeps playback independent of sim speed;
  // felling entries themselves stay on the model's existing save-compatible format.
  function observeFelling(events,now,bounds,paint) {
    for(const item of events??[]){
      const key=item.p+':'+item.at;
      if(!felling.has(key))felling.set(key,{item,start:now});
    }
    const oldest=(events?.[0]?.at ?? Infinity);
    for(const [key,entry] of felling){
      if(now-entry.start<1020){
        if(bounds(S.xOf(entry.item.p),S.yOf(entry.item.p)))
          paint.push({kind:'fell',entry,y:treeY(entry.item.p)+.04,p:entry.item.p});
      }else if(entry.item.at<oldest)felling.delete(key);
    }
  }
  function drawFelledTrees(ctx,entry,now) {
    const {item,start}=entry, elapsed=Math.max(0,now-start), dir=item.dir<0?-1:1;
    const angle=Math.PI*.5*dir*Math.pow(Math.min(1,elapsed/715),1.72);
    const dissolve=Math.max(0,(elapsed-760)/260), bx=treeX(item.p), by=treeY(item.p);
    ctx.save();ctx.globalAlpha=1-dissolve;
    tree(ctx,item.p,0,null,angle,false);
    ctx.restore();
    if(elapsed>550){
      const age=Math.min(1,(elapsed-550)/470);
      ctx.save();ctx.globalAlpha=(1-age)*.95;
      for(let i=0;i<12;i++){
        const spread=(i%2?-1:1)*(1+i*.33)*age;
        const pos=bx+dir*(2.7+i*.95+age*(2.5+i*.19))+spread;
        const y=by-(1.4+(i%5)*1.05)*Math.sin(age*Math.PI)-((i*5)%7)*age;
        pixel(ctx,pos,y,1.14+(i%3)*.28,.85+(i%2)*.36,
          ['#d9ae70','#b38351','#8ac75f','#649c4c'][i%4]);
      }
      ctx.restore();
    }
  }

  const bubbleInk={
    hungry:'#ffd38a',wood:'#d8c096',harvest:'#ffe48c',fear:'#ffca99',
    nap:'#dfedfb',song:'#fff0a4',chat:'#d7f0f5'
  };
  function drawMicroBubble(ctx,x,y,kind,alphaFade) {
    const rows=lifeMarks[kind],ink=bubbleInk[kind];
    if(!rows || !ink || alphaFade<=0)return;
    const lx=Math.round(x)-5,ly=Math.round(y)-9;
    ctx.save();ctx.globalAlpha=alphaFade;
    pixel(ctx,lx+1,ly,9,8,'#6b7c76');
    pixel(ctx,lx,ly+1,11,6,'#6b7c76');
    pixel(ctx,lx+1,ly+1,9,6,'#1a2830');
    pixel(ctx,lx+4,ly+7,2,2,'#6b7c76');
    pixel(ctx,lx+4,ly+7,1,1,'#1a2830');
    lifeGlyph(ctx,rows,lx+3,ly+Math.floor((8-rows.length)/2),ink);
    ctx.restore();
  }

  function drawThrownItems(ctx,items,tick,alpha) {
    for (const {from,to,kind,at} of items) {
      const age=tick-at+alpha;
      const part=Math.min(1,age/1.9), x=(S.xOf(from)+(S.xOf(to)-S.xOf(from))*part+.5)*P;
      const y=(S.yOf(from)+(S.yOf(to)-S.yOf(from))*part+.5)*P;
      if (part<1) drawBundle(ctx,x,y-3-Math.sin(part*Math.PI)*(9+S.distance(from,to)*2),kind);
      else {
        const glow=Math.max(0,1-(age-1.9)/(S.throwLife-1.9));
        ctx.globalAlpha=glow*.72;
        pixel(ctx,x-2,y-2,4,.75,'#fff3bd');pixel(ctx,x-.4,y-3.5,.8,3.6,'#fff8d9');
        ctx.globalAlpha=1;
      }
    }
  }

  function drawWorldHpBar(ctx, x, y, hp, maxHp) {
    const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
    const bx = half(x + 1.5), by = half(y - 1);
    pixel(ctx, bx, by, 5, 1.5, '#19221dd8');
    const ink = ratio > .55 ? '#7bd66b' : ratio > .3 ? '#f0be59' : '#e65c53';
    pixel(ctx, bx, by + .5, Math.max(.5, half(5 * ratio)), .5, ink);
  }

  function combatPose(actor, fx, time, facing) {
    const hitAge=time-(fx?.hit?.time ?? (actor.hitAt<=time?actor.hitAt:-Infinity));
    const flash=hitAge<.06?'white':hitAge<.16?'red':false;
    const windupEnd=fx?.windup?.until ?? actor.windupAt;
    const windupStart=windupEnd-actor.windupDuration;
    const windup=windupEnd!=null && time>=windupStart && time<windupEnd
      ? Math.max(0,Math.min(1,(time-windupStart)/actor.windupDuration)) : 0;
    const release=actor.weapon==='bow'?fx?.shot:fx?.slash;
    const releaseLife=actor.weapon==='bow'?combatEffectLife.shot:combatEffectLife.slash;
    const swing=Math.max(0,1-(time-(release?.time ?? -Infinity))/releaseLife);
    const aim=(windup>0?fx?.windup?.angle:release?.angle)
      ?? (actor.contact?Math.atan2(actor.contact.y-actor.y,actor.contact.x-actor.x):facing<0?Math.PI:0);
    facing=windup>0 || swing>0 ? (Math.abs(Math.cos(aim))>.06?Math.sign(Math.cos(aim)):facing) : facing;
    const options={flash,facing,weaponAim:aim,weaponWindup:0,weaponSwing:0,bodyLift:0,bodyLean:0};
    if(reducedMotion.matches)return {dx:0,dy:0,options};

    const recoil=actor.weapon==='bow';
    const lunge=Math.max(0,1-(time-(release?.time ?? -Infinity))/.22);
    const reach=actor.weapon==='spear'?3.5:actor.weapon==='hammer'?2.8:3.1;
    const pose=windup>0 ? -1.1*Math.sin(windup*Math.PI*.5)
      : recoil ? -1.2*swing**2 : reach*lunge*lunge*(3-2*lunge);
    const hit=fx?.hit;
    const impact=Boolean(hit?.critical || hit?.source?.weapon==='hammer');
    const hitFade=Math.max(0,1-hitAge/.18);
    const knock=hitFade**1.6*(impact?4:3.2);
    options.weaponWindup=windup;
    options.weaponSwing=swing;
    options.bodyLift=hitFade*(1-hitFade)*4*(impact?1.8:1.45);
    options.bodyLean=Math.cos(aim)*pose*.035+(hit?.dx ?? 0)*hitFade*.16;
    return {dx:Math.cos(aim)*pose+(hit?.dx ?? 0)*knock,dy:Math.sin(aim)*pose+(hit?.dy ?? 0)*knock,options};
  }

  function worldBattleLayer(ctx,view,effects,time) {
    if(!view)return;
    for(const event of effects){
      if(event.type!=='death' || !event.unit)continue;
      const {unit,dx=0,dy=0}=event;
      const age=time-event.time, travel=Math.min(1,age/.23);
      const eased=1-(1-travel)**2;
      const reach=5.5;
      const ax=event.x*P+dx*reach*eased, ay=event.y*P+3.5+dy*reach*eased;
      const height=2.7*4*travel*(1-travel);
      const tilt=(Math.abs(dx)>.08?Math.sign(dx):unit.facing<0?-1:1)*travel*Math.PI*.47;
      const color=unit.faction<0?'#e29a7b':tribeColor(unit.faction,world);
      ctx.save();
      ctx.globalAlpha=1-Math.max(0,(age-.55)/(.9-.55));
      pixel(ctx,half(ax-1.5),half(ay),3,.5,'#18251b55');
      ctx.translate(half(ax),half(ay-height));
      ctx.rotate(tilt);
      drawResident(ctx,-4,-7.5,color,{facing:unit.facing<0?-1:1,animate:false,shadow:false});
      ctx.restore();
    }
    const frame=Math.max(0,(time-view.start)/combat.STEP);
    const index=Math.floor(frame+1e-7);
    const arrows=view.arrowFrames?.[Math.min(index,view.arrowFrames.length-1)] ?? view.arrows;
    const frameAge=Math.max(0,frame-index)*combat.STEP;
    drawBattleShots(ctx,arrows,view.shells,frameAge);
    drawBattleEffects(ctx,effects,time);
  }

  function drawWorld(now) {
    if (!terrain || !viewport.width) return;
    terrainUpdates();
    const alpha = speed === 0 ? 1 : Math.min(1,accumulator / (TICK_INTERVAL / speed));
    const watched = selected?.kind === 'unit' ? S.personAt(world,selected.id) : null;
    const battleView = root.ShanheWorldConflict.visual(world);
    const battleTime = battleView ? battleView.start + (battleView.end-battleView.start)*alpha : world.warClock;
    const battleActors = new Map((battleView?.units ?? []).filter(unit => unit.person.id && unit.hp).map(unit => [unit.person.id,unit]));
    const activeNonResidentActors = (battleView?.units ?? []).filter(unit => !unit.person.id && unit.hp);
    const activeActorKeys = new Set(activeNonResidentActors.map(unit => unit.key));
    const effects=[];
    const actorFx=new Map();
    for(const event of battleView?.effects ?? []){
      const age=battleTime-event.time, life=combatEffectLife[event.type] ?? 0;
      if(age<0 || age>=life)continue;
      effects.push({...event,life,x:event.x ?? event.unit?.x,y:event.y ?? event.unit?.y});
      const key=event.unit?.key;
      if(!key || !['slash','shot','hit','windup'].includes(event.type))continue;
      let record=actorFx.get(key);
      if(!record)actorFx.set(key,record={});
      record[event.type]=event;
    }
    const {poses,indoors}=residentPositions(world.units,reducedMotion.matches ? 1 : alpha,battleActors,now);
    if(grab)for(const id of grab.ids){
      const pose=poses.get(id), unit=S.personAt(world,id);
      if(pose && unit){pose.x=grab.x+S.xOf(unit.p)-S.xOf(grab.origin);pose.y=grab.y+S.yOf(unit.p)-S.yOf(grab.origin);}
    }
    visibleResidents={world,poses,indoors};
    const wildlife=world.wildlifeEffects ?? [];
    const effectsAt=(event)=>reducedMotion.matches || !speed ? .6 : world.tick-event.at+alpha;
    const wildlifeBy=new Map(),wildlifeHits=new Map();
    for(const effect of wildlife){
      if(effectsAt(effect)>=1)continue;
      const bite=effect.type==='bite'||effect.type==='biteHuman';
      wildlifeBy.set((bite?'a':'u')+effect.source,effect);
      wildlifeHits.set((effect.type==='biteHuman'?'u':'a')+effect.target,effect);
    }
    visibleAnimals=new Map();
    for(const a of world.animals){
      const fromX=S.xOf(a.previous),fromY=S.yOf(a.previous);
      const swing=wildlifeBy.get('a'+a.id),hit=wildlifeHits.get('a'+a.id);
      const hitAge=hit?effectsAt(hit)-(hit.type==='arrow'?.54:hit.type==='bite'?.28:0):-1;
      const travel=reducedMotion.matches?1:alpha*alpha*(3-2*alpha);
      const x=fromX+(S.xOf(a.p)-fromX)*travel+.5, y=fromY+(S.yOf(a.p)-fromY)*travel+.5;
      const facing=swing?Math.sign(S.xOf(swing.to)-S.xOf(swing.from))||a.facing:a.facing;
      const moving=a.p!==a.previous || Boolean(swing);
      const gait=((now+a.id*173)/(a.state==='roam'?270:185))%1;
      const lunge=swing&&!reducedMotion.matches?Math.sin(effectsAt(swing)*Math.PI)*.28:0;
      const recoil=hitAge>=0 && hitAge<.4&&!reducedMotion.matches?(.4-hitAge)*.42:0;
      const toward=(event,axis)=>event?Math.sign(axis(event.to)-axis(event.from)):0;
      visibleAnimals.set(a.id,{a,x:x+toward(swing,S.xOf)*lunge+toward(hit,S.xOf)*recoil,
        y:y+toward(swing,S.yOf)*lunge+toward(hit,S.yOf)*recoil,
        facing,moving,gait,flash:hitAge>=0 && hitAge<.25,down:!a.hp && (!hit || hitAge>=0)});
    }
    if(following && selected?.kind==='animal'){
      const pose=visibleAnimals.get(selected.id);
      if(pose?.a.hp>0)({x:camera.x,y:camera.y}=pose);
    }
    if (following && watched?.alive) {
      const pose=poses.get(watched.id);
      if(pose)({ x:camera.x,y:camera.y }=pose);
      else { camera.x=S.xOf(watched.p)+.5;camera.y=S.yOf(watched.p)+.5; }
    }
    drawMinimap(now);
    const ctx = context, ratio = viewport.ratio;
    const xOffset = viewport.width / 2 - camera.x * camera.scale, yOffset = viewport.height / 2 - camera.y * camera.scale;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    pixel(ctx,0,0,viewport.width,viewport.height,ocean);
    ctx.save(); ctx.translate(xOffset,yOffset); ctx.scale(camera.scale / P,camera.scale / P);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(terrain,0,0);
    cloudLayer(ctx,now,true);
    const activeLayer=mapLayer ?? (showBounds===false?'terrain':'kingdom');
    const showOverlay=activeLayer!=='terrain';
    if(showOverlay){territory(activeLayer);ctx.drawImage(borders,0,0);}
    foam(ctx,now);
    fishLayer(ctx,now);
    const observed = selected?.kind === 'unit' ? S.personAt(world,selected.id) : null;
    for (const raid of world.raids ?? []) {
      const x=(S.xOf(raid.p)+.5)*P,y=(S.yOf(raid.p)+.5)*P;
      circle(ctx,x,y,14,'#a35c4880');ctx.lineWidth=1.3;circle(ctx,x,y,14,'#eead7f',true);
      pixel(ctx,x-2,y-11,2,14,'#543a30');pixel(ctx,x,y-11,8,5,'#ed916f');
    }
    if (observed?.task?.mission) {
      const route = observed.task.path.slice(observed.task.cursor);
      ctx.beginPath(); ctx.moveTo((S.xOf(observed.p)+.5)*P,(S.yOf(observed.p)+.5)*P);
      for (const p of route) ctx.lineTo((S.xOf(p)+.5)*P,(S.yOf(p)+.5)*P);
      ctx.strokeStyle='#ead78fb0'; ctx.lineWidth=1.4; ctx.stroke();
    }
    const wonder=world.tree,claimColor=wonder?treeClaimColor(wonder):null;
    if(wonder){
      drawTreeGround(ctx,wonder,now,claimColor);
      drawTreeAltar(ctx,wonder.p);
    }
    for (const p of world.map.deposits) {
      const kind = world.map.resource[p];
      const iron = kind === S.RESOURCE.iron;
      const gold = kind === S.RESOURCE.gold;
      if (world.map.stock[p] < .65 || iron && !world.ironRevealed) continue;
      const jx = half((S.hash(world.seed + p * 733 + 11) - .5) * 2);
      const jy = half((S.hash(world.seed + p * 1091 + 29) - .5) * 2);
      const x = S.xOf(p)*P + jx, y = S.yOf(p)*P + jy, flip = (p & 1) ? 1 : 0;
      const ox = flip ? .5 : 0;
      // Ground shadow
      pixel(ctx,half(x+1),half(y+5.5),6,1.5,'#192b2540');
      if (gold) {
        // Dark basalt host rock embedded with bright amber/gold crystals & 1px glint
        pixel(ctx,half(x+1+ox),half(y+3.5),6,2.5,'#353230');
        pixel(ctx,half(x+1.5+ox),half(y+2.5),5,2.5,'#4e4842');
        pixel(ctx,half(x+2),half(y+1.5),3.5,2,'#625b52');
        pixel(ctx,half(x+1.5),half(y+3),2,2,'#cf8c20');
        pixel(ctx,half(x+2),half(y+2),2.5,2,'#f6c13a');
        pixel(ctx,half(x+4.5),half(y+3.5),1.5,1.5,'#e5a92a');
        pixel(ctx,half(x+2.5),half(y+2),1,1,'#ffec88');
        pixel(ctx,half(x+5),half(y+3.5),1,1,'#fff9cc');
      } else if (iron) {
        // Dark oxide-brown jagged ore block with high-contrast cool steel-blue metallic veins
        pixel(ctx,half(x+.5),half(y+4),6.5,2.5,'#2f2826');
        pixel(ctx,half(x+1),half(y+2.5),5.5,3,'#4a3f3b');
        pixel(ctx,half(x+2+ox),half(y+1.5),3.5,2,'#5e514b');
        pixel(ctx,half(x+1.5),half(y+3),2.5,1.5,'#7da0b5');
        pixel(ctx,half(x+4),half(y+2.5),2,2,'#9bc0d6');
        pixel(ctx,half(x+2),half(y+2.5),1,1,'#d4ecfa');
        pixel(ctx,half(x+4.5),half(y+2.5),1,1,'#f0faff');
        pixel(ctx,half(x+3.5),half(y+4),1,.5,'#a9c8dc');
      } else {
        // Stone: warm-grey rounded cobble/boulder cluster (distinct from cool iron)
        pixel(ctx,half(x+1),half(y+4),6,2,'#6e685d');
        pixel(ctx,half(x+1.5),half(y+2.5),5,2.5,'#978f82');
        pixel(ctx,half(x+2.5+ox),half(y+2),3,2,'#b8b0a1');
        pixel(ctx,half(x+1+ox),half(y+3.5),2,1.5,'#a8a092');
        pixel(ctx,half(x+4.5-ox),half(y+3.5),2,1.5,'#7e776c');
        pixel(ctx,half(x+2.5+ox),half(y+2),2,1,'#d9d2c4');
        pixel(ctx,half(x+1.5+ox),half(y+3.5),1,.5,'#e6e0d2');
      }
    }
    const liveRealmPops=new Map(), liveRealmCities=new Map();
    for(const camp of world.camps)if(camp.formed){
      liveRealmPops.set(camp.tribe,(liveRealmPops.get(camp.tribe)??0)+S.members(world,camp).length);
      liveRealmCities.set(camp.tribe,(liveRealmCities.get(camp.tribe)??0)+1);
    }
    const labels=(activeLayer==='kingdom' || activeLayer==='diplomacy')
      ? kingdomLabels.filter(kl=>(liveRealmPops.get(kl.tribeId)??0)>0).map(kl=>({...kl,pop:liveRealmPops.get(kl.tribeId)??0}))
      : [], highlights=[], banners=[], occupations=[], plans=[],crowns=[],expressions=[];
    const kingdoms=root.ShanheKingdoms;
    for(const plan of Object.values(world.plots)){
      const person=kingdoms.plotLeader(world,plan), pose=poses.get(person?.id);
      const p=person?.p??plan.p;
      const progress=Math.max(0,Math.min(1,(world.tick/S.DAY-plan.start)/(plan.end-plan.start)));
      plans.push({ x:pose?.x??S.xOf(p)+.5,y:pose?.y??S.yOf(p)+.5,symbol:kingdoms.PLOTS[plan.type][1],progress });
    }
    if (showOverlay && world.ford) {
      const { p, stage, owner, path } = world.ford;
      const point = tile => [S.xOf(tile)*P+P/2,S.yOf(tile)*P+P/2];
      if (stage === 'market' && path?.length) {
        ctx.beginPath(); ctx.moveTo(...point(path[0]));
        for (const tile of path.slice(1)) ctx.lineTo(...point(tile));
        ctx.setLineDash([2.5,2.5]); ctx.lineWidth=1.45; ctx.strokeStyle='#ffe6a4'; ctx.stroke(); ctx.setLineDash([]);
      }
      const [x,y] = point(p);
      const color = stage === 'dispute' ? '#ed8065' : owner ? tribeColor(owner,world) : '#f0cb83';
      circle(ctx,x,y,7,'#142722'); ctx.lineWidth=1.4; circle(ctx,x,y,6,color,true);
      pixel(ctx,x-2,y-2,4,4,color);
      labels.push({x:x/P,y:y/P-1,text:stage==='market'?'两岸商渡':stage==='dispute'?'渡口争夺':'河心渡口',color,active:true});
      for (const tile of S.fordLandings) {
        const [px,py] = point(tile);
        ctx.lineWidth=.9; circle(ctx,px,py,3.5,'#e2c393',true);
      }
    }
    const paint=[],liveChops=new Map(),fieldTiles=new Set();
    for(const camp of world.camps)for(const building of camp.buildings){
      if(building.type==='field')fieldTiles.add(building.p);
    }
    const left=Math.max(0,Math.floor(-xOffset/camera.scale)-3);
    const right=Math.min(WIDTH-1,Math.floor((viewport.width-xOffset)/camera.scale)+3);
    const topEdge=Math.max(0,Math.floor(-yOffset/camera.scale)-3);
    const bottom=Math.min(HEIGHT-1,Math.floor((viewport.height-yOffset)/camera.scale)+3);
    const within=(x,y)=>x>=left && x<=right && y>=topEdge && y<=bottom;
    const treeBottom=Math.min(HEIGHT-1,bottom+ordinaryTreeMargin);
    const treeWithin=(x,y)=>x>=left-ordinaryTreeMargin && x<=right+ordinaryTreeMargin && y>=topEdge-ordinaryTreeMargin && y<=treeBottom;
    const wonderSideMargin=Math.ceil(wonderGlowRadius/P);
    const wonderVisible=wonder && S.xOf(wonder.p)>=left-wonderSideMargin && S.xOf(wonder.p)<=right+wonderSideMargin &&
      S.yOf(wonder.p)>=topEdge-2 && S.yOf(wonder.p)<=bottom+wonderMargin;
    const addBuilding=(building,color)=>{
      const p=building.p;
      if(within(S.xOf(p),S.yOf(p)))paint.push({kind:'building',building,color,y:(S.yOf(p)+1)*P,p});
    };
    for(const ruin of world.ruins)addBuilding(ruin,'#77766f');
    if(wonderVisible)paint.push({kind:'goldTree',p:wonder.p,y:(S.yOf(wonder.p)+.7)*P});
    for(const raid of world.raids??[])if(!raid.camp || S.dayOf(world)<raid.breakthrough){
      for(const [i,unit] of raid.people.entries())if(unit.hp && !activeActorKeys.has(unit.key)){
        const x=S.xOf(raid.p)*P+i%3*3-3,y=S.yOf(raid.p)*P+Math.floor(i/3)*4-3;
        if(within(Math.floor((x+4)/P),Math.floor((y+4)/P)))
          paint.push({kind:'raider',x,py:y,y:y+7.25,p:raid.p});
      }
    }
    for(const actor of activeNonResidentActors){
      const ax=actor.beforeX+(actor.x-actor.beforeX)*alpha;
      const ay=actor.beforeY+(actor.y-actor.beforeY)*alpha;
      if(!within(Math.floor(ax),Math.floor(ay)))continue;
      const x=(ax-.5)*P, y=(ay-.5)*P;
      const tile=S.index(Math.max(0,Math.min(WIDTH-1,Math.floor(ax))),Math.max(0,Math.min(HEIGHT-1,Math.floor(ay))));
      paint.push({kind:'actorResident',actor,x,py:y,y:y+7.25,p:tile});
    }
    for (const camp of world.camps) {
      const residents = S.members(world,camp);
      if (!camp.formed && !residents.length) continue;
      const x = S.xOf(camp.p) * P + P/2, y = S.yOf(camp.p) * P + P/2, color = tribeColor(camp.tribe,world);
      for(const building of camp.buildings)addBuilding(building,color);
      if (camp.project && within(S.xOf(camp.project.p),S.yOf(camp.project.p))) {
        const project=camp.project;
        const worker=residents.find(u=>u.p===project.p && u.task?.target===project.p &&
          ['build','assistBuild'].includes(u.task.type) && u.task.cursor>=u.task.path.length);
        drawProject(ctx,project,worker,now);
      }
      if (!camp.buildings.some(b=>b.type==='bonfire')) {
        pixel(ctx,x-3,y+2,6,2,'#4a4732');pixel(ctx,x-2,y,4,3,'#b17447');
      }
      const top = Math.min(S.yOf(camp.p),...camp.buildings.map(building=>S.yOf(building.p)),
        camp.project ? S.yOf(camp.project.p) : Infinity);
      const showCityLabel=activeLayer==='city' || (activeLayer==='kingdom' && (!camp.formed || camera.scale>=10 || selected?.id===camp.id)) ||
        (activeLayer==='diplomacy' && selected?.kind==='camp' && selected.id===camp.id);
      if(showOverlay && showCityLabel){
        const isCapital=camp.formed && world.tribes[camp.tribe]?.seat===camp.id;
        const singleRealm=isCapital && liveRealmCities.get(camp.tribe)===1
          ? labels.find(label=>label.flag && label.tribeId===camp.tribe) : null;
        const cityLabel={
          x:x/P, y:top-1,
          text:camp.formed ? camp.name : camp.name+'营地',
          pop:residents.length,
          capital:isCapital,
          keepPair:Boolean(singleRealm),
          color,
          active:selected?.kind==='camp' && selected.id===camp.id
        };
        // A one-city realm with the same name and population needs only one sign.
        if(singleRealm?.text===cityLabel.text+'国' && singleRealm.pop===cityLabel.pop){
          Object.assign(singleRealm,{x:cityLabel.x,y:cityLabel.y,active:cityLabel.active});
        }else{
          if(singleRealm)singleRealm.keepPair=true;
          labels.push(cityLabel);
        }
      }
      if(camp.capture>0 || camp.captureLocked)
        occupations.push({x:x/P,y:y/P,color,attacker:tribeColor(camp.captureBy,world),progress:camp.capture??0,locked:camp.captureLocked});
    }
    function paintBuilding(building,color) {
      const inside=indoors.has(building.p);
      if(building.type==='hall'&&!building.ruin&&paintHall(ctx,building,color,now,inside))return;
      shapeBuilding(ctx,building,color,now,fieldTiles,inside);
    }
    for(const boat of world.boats){
      const origin=boat.previous??boat.p;
      const x=S.xOf(origin)+(S.xOf(boat.p)-S.xOf(origin))*alpha+.5;
      const y=S.yOf(origin)+(S.yOf(boat.p)-S.yOf(origin))*alpha+.5;
      if(within(Math.floor(x),Math.floor(y)))paint.push({kind:'boat',boat,x,y:y*P+3,sy:y,p:boat.p,origin});
    }
    function paintBoat({boat,x,sy:y,origin}){
      const px=x*P,py=y*P;
      const camp=S.reportCamp(world,boat.camp),color=tribeColor(camp?.tribe,world);
      wake(ctx,boat,origin,px,py,now);
      if(boat.kind==='fishing' && boat.stage==='fishing'){
        const age=reducedMotion.matches ? .36 : ((now+boat.id*137)%740)/740;
        ctx.save();ctx.globalAlpha=(1-age)*.84;ctx.strokeStyle='#d6f5f2';ctx.lineWidth=.75;
        ctx.beginPath();ctx.ellipse(px+5.6,py+3.3,2.2+5.5*age,1.2+1.8*age,0,0,2*Math.PI);ctx.stroke();
        pixel(ctx,px+6.1,py+2.55-Math.sin(age*Math.PI)*2.6,.9,.7,'#fff');ctx.restore();
      }
      const newMerchant=boat.kind==='trade' && paintMerchant(ctx,px,py,boat,origin,color,now);
      if(!newMerchant)drawBoat(ctx,px,py,color);
      if(boat.kind==='fishing'){
        pixel(ctx,px-5.4,py-1.25,1.45,1.75,'#8fd1db');
        if(boat.catch>0){
          drawBundle(ctx,px+4.3,py+.15,S.RESOURCE.food,'fish');
          pixel(ctx,px+3.0,py-.4,1.8,.5,'#e9f4de');
        }
      }
      if(!newMerchant && boat.kind==='trade' && boat.cargo?.amount>0){
        pixel(ctx,px+1.05,py-3.12,5.35,3.53,'#674628');
        pixel(ctx,px+1.38,py-3.1,4.67,2.71,'#d9a36b');
        pixel(ctx,px+2.0,py-3.1,.52,3.4,'#97633d');
        pixel(ctx,px+4.79,py-3.1,.55,3.4,'#9f6a42');
        pixel(ctx,px+1.6,py-2.92,4.12,.51,'#f1c98e');
      }
      const count=boat.stage==='sailing'?(boat.passengers??[]).filter(id=>S.personAt(world,id)?.alive).length:0;
      if(count>0)banners.push({x,y,dx:0,dy:-14,text:String(count),color,kind:'boat'});
    }
    for(const pose of visibleAnimals.values()){
      const {a}=pose,x=pose.x*P,y=pose.y*P;
      if(!within(Math.floor(pose.x),Math.floor(pose.y)))continue;
      paint.push({kind:'animal',pose,x,py:y,y:y+4,p:a.p});
    }
    const lastX = (xOffset + WIDTH*camera.scale), lastY = (yOffset + HEIGHT*camera.scale);
    const route = watched?.alive && !watched.attackTarget ? watched.task : null;
    if (!watched?.quarrel && watched?.insideBuilding==null && route && route.cursor < route.path.length) {
      const mid = p => [S.xOf(p)*P+P/2,S.yOf(p)*P+P/2];
      ctx.beginPath(); ctx.moveTo(...mid(watched.p));
      for (let i=route.cursor;i<route.path.length;i++) ctx.lineTo(...mid(route.path[i]));
      ctx.setLineDash([3,2]); ctx.lineWidth=1.25; ctx.strokeStyle='#f5d889'; ctx.stroke(); ctx.setLineDash([]);
      const [endX,endY]=mid(route.target);
      circle(ctx,endX,endY,3,'#ffe7ab',true);
    }
    const quarrels = new Map((world.quarrels ?? []).flatMap(fight=>fight.people.map(id=>[id,fight])));
    const zoomRatio = camera.scale / Math.max(1, camera.fit);
    const showMicroBubbles = zoomRatio >= 1.5;
    const microBubbles = [];
    for(const unit of world.units){
      const visual=poses.get(unit.id);
      if(!visual || !within(Math.floor(visual.x),Math.floor(visual.y)))continue;
      const task=unit.task, actor=battleActors.get(unit.id);
      const chopping=!actor && !unit.quarrel && task?.type==='gather' && task.kind===S.RESOURCE.wood
        && task.progress>0 && task.cursor>=task.path.length && unit.p===(task.stand??task.target) && treeStage(task.target)===0;
      if(chopping && speed && !reducedMotion.matches && !liveChops.has(task.target))
        liveChops.set(task.target,workPhaseAt(now,unit.id));
      const sameTree=chopping && unit.p===task.target;
      const side=sameTree?(unit.id%2===0?-1:1):0;
      const x=(visual.x-.5)*P+side*3.35,y=(visual.y-.5)*P+(sameTree ? .8 : 0);
      if(side)visual.workSide=side;
      paint.push({kind:'resident',unit,visual,actor,side,x,py:y,y:y+7.25,p:unit.p});
    }
    for(let yy=Math.max(0,topEdge-1);yy<=treeBottom;yy++)for(let xx=Math.max(0,left-1);xx<=Math.min(WIDTH-1,right+1);xx++){
      const p=yy*WIDTH+xx,stage=treeStage(p);
      if(stage>=0)paint.push({kind:'tree',p,stage,y:treeY(p)});
    }
    observeFelling(world.felledTrees,now,treeWithin,paint);
    function paintActorResident({actor,x,py:y,p}) {
      const color = actor.faction < 0 ? '#e29a7b' : tribeColor(actor.faction, world);
      const animate = Boolean(speed) && !reducedMotion.matches;
      const {dx,dy,options}=combatPose(actor,actorFx.get(actor.key),battleTime,actor.facing<0?-1:1);
      const moving = Math.hypot(actor.vx ?? 0, actor.vy ?? 0) > .35 || Math.hypot(actor.x - actor.beforeX, actor.y - actor.beforeY) > .04;
      const swimming = S.isWater(world.map.tiles[p]);
      if (actor.role === 'elite') {
        ctx.lineWidth = .75;
        circle(ctx, half(x + 4 + dx), half(y + 7 + dy), 3.2, '#9cecf5b8', true);
      }
      drawResident(ctx, x + dx, y + dy, color, {
        ...options, weapon: actor.weapon,
        step: ((actor.stride ?? 0) * .65) % 1, time: now + (actor.index * 137) % 1000,
        moving, swimming, animate
      });
      const engaged = Boolean(actor.contact?.hp || battleTime - actor.hitAt < 2.2);
      if (engaged || actor.hp < actor.maxHp) {
        drawWorldHpBar(ctx, x + dx, y + dy, actor.hp, actor.maxHp);
      }
    }
    function paintResident({unit,visual,actor,side,x,py:y}) {
      const camp = S.reportCamp(world,unit.camp), color = camp ? tribeColor(camp.tribe,world) : '#f2e2b1';
      const officer=camp?.formed && camp.leader===unit.id, captain=camp?.army?.captain===unit.id;
      const wildlifeAttack=wildlifeBy.get('u'+unit.id),wildlifeHit=wildlifeHits.get('u'+unit.id);
      let weapon=null;
      if(wildlifeAttack || unit.task?.type==='hunt')
        weapon=root.ShanheLiving?.huntWeapon(unit);
      if(actor){
        weapon=actor.weapon;
      }else if(unit.militia||captain){
        weapon=weapons.get(unit.card);
        if(!weapon){weapon=combat.combatProfile(unit.card).weapon;weapons.set(unit.card,weapon);}
      }
      const child = S.ageOf(world,unit)<10;
      const rival = S.personAt(world,unit.quarrel ?? unit.attackTarget);
      const fight = quarrels.get(unit.id);
      const action=fight?.actions?.[unit.id];
      const swing=unit.fightSwing?.tick===world.tick ? unit.fightSwing : null;
      const reaction=unit.fightReaction?.tick===world.tick ? unit.fightReaction : null;
      const preparing=action?.strikeAt>world.tick;
      const focusTile=wildlifeAttack?.to ?? wildlifeHit?.from ?? swing?.aim ?? (preparing ? action.aim : rival?.p) ?? unit.task?.path[unit.task.cursor] ?? unit.previous;
      const faceX=S.xOf(unit.p)-S.xOf(unit.previous) || S.xOf(focusTile)-S.xOf(unit.p);
      const horizontal = Math.sign(S.xOf(focusTile)-S.xOf(unit.p));
      const vertical = Math.sign(S.yOf(focusTile)-S.yOf(unit.p));
      const pressed = !actor && rival && unit.p===rival.p ? unit.id<rival.id ? -1 : 1 : 0;
      const wildlifeRecoil=wildlifeHit && effectsAt(wildlifeHit)>=.24 && effectsAt(wildlifeHit)<.67;
      const shotAge=wildlifeAttack?.type==='arrow'?effectsAt(wildlifeAttack):1;
      const bowRelease=Math.max(0,1-shotAge/.54);
      const wildlifeLunge=wildlifeAttack?.type==='slash'?1.6*Math.sin(effectsAt(wildlifeAttack)*Math.PI):0;
      const impact = wildlifeRecoil || reaction?.kind==='hit' && alpha<.57;
      const block = reaction?.kind==='block' && alpha<.72;
      const evade = reaction?.kind==='dodge' && alpha<.75;
      const posed = reducedMotion.matches ? 0 : 1;
      const task=unit.task, animate=Boolean(speed) && !reducedMotion.matches;
      const swimming=S.isWater(world.map.tiles[visual.tile ?? unit.p]);
      const battlePose=actor?combatPose(actor,actorFx.get(actor.key),battleTime,visual.facing):null;
      const pose=posed*(impact?-(1-alpha)*1.4:preparing?-.35-alpha*.4:swing?(1-alpha)*1.2:wildlifeLunge-bowRelease*.9);
      const playPhase=!actor && animate && child && !fight?(world.tick-unit.playLeapAt+alpha)/1.6:-1;
      const detailed=!actor && !fight;
      const tool=detailed?residentTool(task):null;
      const carrying=unit.carryMaterials || task?.carryMaterials || task?.materials && task.cursor<task.path.length;
      const cargo=detailed?(unit.cargo>0?unit.cargoKind:carrying?S.RESOURCE.wood:task?.type==='forgeHaul'?S.RESOURCE.iron:null):null;
      const working=tool && task.cursor>=task.path.length && unit.p===(task.stand??task.target);
      const napping=detailed && !swimming && task?.type==='treeNap' && task.cursor>=task.path.length && unit.p===task.target;
      const facing=actor ? visual.facing : side ? -side : fight || wildlifeAttack || wildlifeHit ? Math.sign(horizontal || faceX) || visual.facing : visual.facing;
      const phaseOffset=workOffset(unit.id);
      const staggeredStep = (visual.stride + (unit.id * 0.29)) % 1;
      const rx=x+(battlePose?.dx ?? horizontal*pose+pressed*1.2);
      const ry=y+(battlePose?.dy ?? vertical*pose);
      drawResident(ctx,rx,ry,color,{
        child,weapon,facing,step:staggeredStep,time:now+phaseOffset,playPhase,napping,
        flash:impact?'white':false,moving:visual.moving,gait:visual.gait,
        swimming,animate,tool,cargo,foodKind:unit.foodKind,
        weaponSwing:posed*(swing && alpha<.75?1-alpha:Math.max(bowRelease,wildlifeLunge/1.6)),
        weaponAim:wildlifeAttack?Math.atan2(S.yOf(focusTile)-S.yOf(unit.p),S.xOf(focusTile)-S.xOf(unit.p)):0,
        weaponWindup:posed*(preparing ? .75 : 0),
        workPhase:working?(animate?workPhaseAt(now,unit.id):.28):-1,
        ...battlePose?.options
      });
      const splash=unit.lifeEmote;
      if(detailed && splash?.kind==='fire' && splash.target!=null && world.tick-splash.at<2){
        const age=animate?(world.tick-splash.at+alpha)/2:.4;
        const fxP=S.xOf(splash.target)*P+4,fyP=S.yOf(splash.target)*P+5;
        for(let i=0;i<5;i++){
          const spread=(i-2)*(1+age);
          pixel(ctx,fxP+spread,fyP-Math.sin(age*Math.PI)*(2+i%3),1.1,.8,i%2?'#e1fbff':'#69d8f0');
        }
      }
      if (!actor && (impact || block)) {
        const source=(block ? reaction?.from : wildlifeRecoil ? wildlifeHit?.from : reaction?.from) ?? unit.p;
        const dx=Math.sign(S.xOf(source)-S.xOf(unit.p)), dy=Math.sign(S.yOf(source)-S.yOf(unit.p));
        const glint=block?'#a8f7ff':'#ffad5c', sx=rx+3.5+dx*3, sy=ry+3.2+dy*3;
        pixel(ctx,sx-1.5,sy,3.5,1,glint);
        pixel(ctx,sx,sy-1.5,1,3.5,glint);
        pixel(ctx,sx-.5,sy-.5,1.2,1.2,'#ffffff');
        if(block)pixel(ctx,rx+2+dx*2,ry+2+dy*2,1.5,3.5,'#c8fbff');
      }
      if (!actor && evade) {
        const dustX=S.xOf(unit.previous)*P, dustY=S.yOf(unit.previous)*P;
        pixel(ctx,dustX+2,dustY+6,.95,.95,'#ae9f73');
        pixel(ctx,dustX+5,dustY+7,1.2,.75,'#c2af7d');
      }
      const inActiveCombat = Boolean(actor && (actor.contact?.hp || battleTime - actor.hitAt < 2.2));
      const hpNow = actor ? actor.hp : unit.hp, hpMax = actor ? actor.maxHp : unit.maxHp;
      if (inActiveCombat || ((actor || fight || reaction || unit.task?.type==='withdraw') && hpNow < hpMax)) {
        drawWorldHpBar(ctx, rx, ry, hpNow, hpMax);
      }
      if (['scout','reportSurvey'].includes(unit.task?.type)) pixel(ctx,x+6,y+2,2,3,'#f4d68f');
      if (unit.hungry >= 3) pixel(ctx,x+5,y-1,2,2,'#f29d79');
      const active = selected?.kind==='unit' && selected.id===unit.id;
      if (watched?.attackTarget===unit.id || (attackPicker!==null && attackPicker!==unit.id && hover===unit.p)) {
        ctx.lineWidth=1; circle(ctx,x+4,y+4,5,'#ffb173',true);
      }
      if(unit.blessedUntil>world.tick){ctx.lineWidth=1;circle(ctx,x+4,y+6,5,'#ffe679',true);}
      if (unit.favorite || active) highlights.push({x:x/P+.5,y:y/P+.5,tier:unit.card.tier,active,favorite:unit.favorite,officer});
      if(officer)crowns.push({x:x/P+.5,y:y/P+.5,king:world.tribes[camp.tribe]?.seat===camp.id});
      if(captain && camp.army.soldiers.length)
        banners.push({x:visual.x,y:visual.y,dx:officer||unit.favorite?26:0,dy:-Math.max(17,camera.scale*.95),text:String(camp.army.soldiers.length),color,kind:'army'});
      if(unit.lifeEmote && world.tick-unit.lifeEmote.at<3 && (speed || unit.lifeEmote.kind==='heart') &&
          !['nap','wood','harvest'].includes(unit.lifeEmote.kind))
        expressions.push({x:visual.x,y:visual.y,kind:unit.lifeEmote.kind,officer,age:world.tick-unit.lifeEmote.at+alpha});
      if(showMicroBubbles && microBubbles.length < 12){
        let bState = bubbles.get(unit.id);
        const recentEmote = unit.lifeEmote && world.tick - unit.lifeEmote.at < 3 ? unit.lifeEmote.kind : null;
        let trigger = null;
        if (unit.task?.type === 'flee' || recentEmote === 'fear') trigger = 'fear';
        else if (unit.task?.type === 'treeNap' && unit.task.cursor >= unit.task.path.length && unit.p === unit.task.target) trigger = 'nap';
        else if (unit.hungry >= 1) trigger = 'hungry';
        else if (recentEmote === 'wood') trigger = 'wood';
        else if (recentEmote === 'harvest') trigger = 'harvest';
        else if (recentEmote === 'song') trigger = 'song';
        else if (recentEmote === 'chat' || recentEmote === 'happy') trigger = 'chat';
        if (bState && now - bState.startMs < 2000) {
          microBubbles.push({ x: visual.x, y: visual.y, kind: bState.kind, age: (now - bState.startMs) / 2000, officer });
        } else if (trigger && (!bState || now >= bState.cooldownUntilMs)) {
          bState = { kind: trigger, startMs: now, cooldownUntilMs: now + 12000 };
          bubbles.set(unit.id, bState);
          microBubbles.push({ x: visual.x, y: visual.y, kind: trigger, age: 0, officer });
        }
      }
    }
    // The only terrain bitmap contains ground. Draw all silhouettes back-to-front from their roots.
    drawGroundArrows(ctx,effects,battleTime);
    drawBattleAfterimages(ctx,battleView,effects,battleTime,alpha);
    paint.sort((a,b)=>a.y-b.y || a.p-b.p);
    for(const entry of paint){
      if(entry.kind==='tree')tree(ctx,entry.p,entry.stage,liveChops.get(entry.p));
      else if(entry.kind==='fell')drawFelledTrees(ctx,entry.entry,now);
      else if(entry.kind==='building')paintBuilding(entry.building,entry.color);
      else if(entry.kind==='boat')paintBoat(entry);
      else if(entry.kind==='resident')paintResident(entry);
      else if(entry.kind==='actorResident')paintActorResident(entry);
      else if(entry.kind==='raider')drawResident(ctx,entry.x,entry.py,'#e29a7b',{weapon:'sword'});
      else if(entry.kind==='animal'){
        const {a,gait,facing,moving,flash,down}=entry.pose;
        const y=entry.py-(moving&&!reducedMotion.matches?Math.sin(gait*Math.PI)*.72:0);
        if(selected?.kind==='animal' && selected.id===a.id)circle(ctx,entry.x,y+1,4.8,'#ffe4a6',true);
        drawAnimal(ctx,a,entry.x,y,now,facing,gait,moving,flash,down);
        if(a.hp>0 && a.hp<a.maxHp)drawWorldHpBar(ctx,entry.x-4,y-4,a.hp,a.maxHp);
      }
      else if(entry.kind==='goldTree')goldTree(ctx,entry.p,now,wonder.open);
    }
    for(const effect of wildlife)drawWildlifeEffect(ctx,effect,effectsAt(effect));
    drawThrownItems(ctx,world.thrownItems,world.tick,reducedMotion.matches?1:alpha);
    worldBattleLayer(ctx,battleView,effects,battleTime);
    hazards(ctx,now);
    birdLayer(ctx,now);
    cloudLayer(ctx,now,false);
    for(const fruit of world.fruits)if(fruit.carrier!=null && fruit.loaded && !fruit.used){
      const pose=poses.get(fruit.carrier);
      if(pose && within(Math.floor(pose.x),Math.floor(pose.y)))
        fruitIcon(ctx,pose.x*P+(pose.workSide??0),pose.y*P-8);
    }
    if(hover>=0 && activeBrush?.length)for(const p of activeBrush){
      const x=S.xOf(p)*P,y=S.yOf(p)*P;
      ctx.globalAlpha=.15;pixel(ctx,x,y,P,P,'#ffe7a0');ctx.globalAlpha=1;
      ctx.lineWidth=.8;ctx.strokeStyle='#fff1c3';ctx.strokeRect(x+.45,y+.45,P-.9,P-.9);
    }
    ctx.restore();
    const claim=drawTreeClaim(ctx,wonder,claimColor,xOffset,yOffset);
    for(const unit of highlights){
      const x=xOffset+unit.x*camera.scale,y=yOffset+unit.y*camera.scale;
      const wave=unit.tier>=3&&!reducedMotion.matches?Math.sin(now/280)*1.4:0;
      ctx.lineWidth=unit.active?2:1.45;
      circle(ctx,x,y+2,Math.max(4.5,Math.max(camera.scale*.49,5.9)+wave),rankColors[unit.tier],true);
      if(!unit.favorite)continue;
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 15px system-ui,sans-serif';
      const top=y-Math.max(unit.officer?28:12,camera.scale*.5+(unit.officer?16:0));
      ctx.strokeStyle='#31261a';ctx.lineWidth=3;ctx.strokeText('★',x,top);
      ctx.fillStyle='#ffdf6b';ctx.fillText('★',x,top);
    }
    for(const pin of crowns)crown(ctx,Math.round(xOffset+pin.x*camera.scale),Math.round(yOffset+pin.y*camera.scale-Math.max(7,camera.scale*.57)),pin.king);
    const used=claim?[claim]:[], labelGap=24;
    // Reserve space for selected/focal labels first, then nations and settlements.
    const priority=label=>label.active?3:label.flag?2:label.keepPair?1:0;
    for (const label of labels.sort((a,b)=>priority(b)-priority(a))) {
      const x=xOffset+label.x*camera.scale,anchorY=yOffset+label.y*camera.scale;
      if (x<0 || anchorY<8 || x>viewport.width || anchorY>viewport.height || x>lastX || anchorY>lastY) continue;
      const text=label.text+(label.level?` · ${label.level}级`:'')+(label.pop!=null?` · ${label.pop}人`:camera.scale>9 && label.seats!=null?` · ${label.seats}人`:'');
      ctx.font=`600 ${camera.scale>9?13:11}px "Microsoft YaHei UI", sans-serif`;ctx.textBaseline='middle';
      const padLeft=label.flag?13:label.capital?15:7;
      const width=ctx.measureText(text).width+padLeft+8;
      // Collision is measured in screen pixels, independent of map zoom.
      const offsets=label.active || label.keepPair ? [0,-labelGap,labelGap,-labelGap*2,labelGap*2] : [0];
      const y=offsets.map(dy=>Math.max(18,Math.round(anchorY+dy))).find(at=>
        at<=viewport.height-1 && !used.some(other=>
          Math.abs(x-other.x)<(width+other.w)/2+2 && Math.abs(at-other.y)<labelGap));
      if (y===undefined) continue;
      used.push({x,y,w:width});
      const lx=Math.round(x-width/2), ly=y-17;
      pixel(ctx,lx,ly,width,18,label.active?'#493820':'#262c22');
      ctx.strokeStyle=label.active?'#f3ce84':'#d8b47480';ctx.lineWidth=1;
      ctx.strokeRect(lx+.5,ly+.5,width-1,17);
      pixel(ctx,lx+1,ly+1,2.5,16,label.color);
      if(label.flag){
        pixel(ctx,lx+6,ly+4,1,10,'#d7c598');
        pixel(ctx,lx+7,ly+4,4,4,label.color);
      }else if(label.capital){
        pixel(ctx,lx+6,ly+11,7,2,'#d99b32');
        pixel(ctx,lx+6,ly+8,7,3,'#ffdf6b');
        pixel(ctx,lx+6,ly+6,1.5,2,'#ffdf6b');
        pixel(ctx,lx+8.75,ly+5,1.5,3,'#fff0a8');
        pixel(ctx,lx+11.5,ly+6,1.5,2,'#ffdf6b');
      }
      ctx.fillStyle='#f6edd4';ctx.textAlign='left';ctx.fillText(text,lx+padLeft,y-8);
    }
    for(const emote of expressions){
      ctx.globalAlpha=1-emote.age*.2;
      markLife(ctx,xOffset+emote.x*camera.scale-(emote.officer?10:0),
        yOffset+emote.y*camera.scale-Math.max(14,camera.scale*.75)-(reducedMotion.matches?0:emote.age*4),emote.kind);
      ctx.globalAlpha=1;
    }
    if (showMicroBubbles && microBubbles.length) {
      for (const b of microBubbles) {
        const fade = b.age < 0.15 ? b.age / 0.15 : b.age > 0.78 ? (1 - b.age) / 0.22 : 1;
        drawMicroBubble(
          ctx,
          xOffset + b.x * camera.scale + (b.officer ? 9 : 0),
          yOffset + b.y * camera.scale - Math.max(12, camera.scale * .68) - (reducedMotion.matches ? 0 : b.age * 5),
          b.kind,
          Math.max(0, Math.min(1, fade))
        );
      }
      if (bubbles.size > 400) {
        for (const [id, st] of bubbles) if (now > st.cooldownUntilMs) bubbles.delete(id);
      }
    }
    ctx.font='bold 11px system-ui,sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';
    for(const banner of banners){
      const x=xOffset+banner.x*camera.scale+banner.dx,y=yOffset+banner.y*camera.scale+banner.dy;
      if(x<-20||x>viewport.width+20||y<-20||y>viewport.height+20)continue;
      const textW=ctx.measureText(banner.text).width, width=Math.max(30,textW+20), bx=Math.round(x-width/2), by=Math.round(y-9);
      pixel(ctx,bx,by,width,17,'#111e26ed');
      ctx.strokeStyle='rgba(216,184,116,.38)';ctx.lineWidth=1;ctx.strokeRect(bx+.5,by+.5,width-1,16);
      pixel(ctx,bx+1,by+1,2.5,15,banner.color);
      if(banner.kind==='boat'){
        pixel(ctx,bx+6,by+11,7,2,'#c2925e');pixel(ctx,bx+9,by+4,1,7,'#e7cca0');pixel(ctx,bx+10,by+4,4,5,banner.color);
      }else{
        const sway=reducedMotion.matches?0:Math.round(Math.sin(now/180+banner.x)*1.2);
        pixel(ctx,bx+6,by+3,1.2,11,'#e4cfa1');
        pixel(ctx,bx+7,by+3,4,5,banner.color);
        pixel(ctx,bx+10,by+3+sway,3,4,banner.color);
      }
      ctx.fillStyle='#f6edd4';ctx.fillText(banner.text,bx+16,y);
    }
    ctx.textAlign='center';
    for(const bar of occupations){
      const x=xOffset+bar.x*camera.scale,y=yOffset+bar.y*camera.scale-Math.max(30,camera.scale*1.9), r=14;
      circle(ctx,x,y,r+2,'#101d25eb');
      ctx.lineWidth=3.2;circle(ctx,x,y,r-1.5,bar.color,true);
      ctx.beginPath();ctx.arc(x,y,r-1.5,-Math.PI/2,-Math.PI/2+Math.PI*2*(bar.progress/100));
      ctx.strokeStyle=bar.attacker;ctx.lineWidth=3.4;ctx.stroke();
      ctx.lineWidth=1;circle(ctx,x,y,r+2,'rgba(240,202,114,.55)',true);
      ctx.fillStyle='#fff0ba';ctx.font='bold 10px system-ui,sans-serif';
      ctx.fillText(Math.floor(bar.progress)+'%',x,y+(bar.locked?-2:1));
      if(bar.locked){ctx.fillStyle='#a8ecff';ctx.font='bold 8px system-ui,sans-serif';ctx.fillText('塔锁',x,y+7);}
    }
    ctx.font='bold 12px system-ui,sans-serif';
    for(const plan of plans){
      const x=xOffset+plan.x*camera.scale-17,y=yOffset+plan.y*camera.scale-Math.max(33,camera.scale*1.55);
      circle(ctx,x,y,12,'#122029f2');ctx.lineWidth=1.5;circle(ctx,x,y,12,'rgba(216,184,116,.55)',true);
      ctx.beginPath();ctx.arc(x,y,12,-Math.PI/2,-Math.PI/2+Math.PI*2*plan.progress);
      ctx.lineWidth=2.4;ctx.strokeStyle='#ffd46e';ctx.stroke();
      ctx.fillStyle='#f7dfb1';ctx.fillText(plan.symbol,x,y);
    }
  }


  // 20 x 18 orthographic Blender hulls, with hand-pixelled readable rig and cargo.
  // Embedded so the local single-file edition needs no image requests.
  const merchantHulls=["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAASCAYAAABb0P4QAAAANmVYSWZNTQAqAAAAGAAAAEgAAAABAAAASAAAAAEAAgEaAAUAAAABAAAACAEbAAUAAAABAAAAEAAAAACQeO+8AAAACW9GRnMAAAAAAAAAAADaKrbOAAAACXBIWXMAAAsSAAALEgHS3X78AAAAD3RFWHRGaWxlADx1bnRpdGxlZD6Vs9eWAAAAGHRFWHREYXRlADIwMjYvMTIvMTQgMjA6MTA6MjnfFRCUAAAAEHRFWHRUaW1lADAwOjAwOjAwOjAx7MMmwgAAAAl0RVh0RnJhbWUAMDAxwVEVIgAAAA10RVh0Q2FtZXJhAENhbWVyYWj/7+kAAAALdEVYdFNjZW5lAFNjZW5l5SFdlgAAABN0RVh0UmVuZGVyVGltZQAwMDowMS41NGKRCXgAAAFXSURBVDgRY2CAAkZGRhgThYaJw2hkSWxiyPI42TCNMBqnQlIkYIbBaFL0kq0Wp2U4JYiwCmtMPLm++j9M78VPf8BMb/NIrGph6mA0C4wBokEu23Ji2X+YIeyXNjGwIysgwAbpRzHw6uzY//cY/jOwX9zE8Evfn0HTNpjh379/YIsYGJYTMI6B4f///wxwb1ybE/e/d9EphshYQ4afen5gzTfuvkMxpDgqG64eRQLKgbsQxACbDqSXLz4PlD4PdlVEjAFY6QUuazA/2U4DHrYlcWYMWqmLGUH6YADuwutz44Hs/wwgFxIDYA4AqS0GGZyyCO5yOAMkCfI2iAYZjKwJJIYLgBxSEm/OoA11LYqBME3TE6zBBtvbKMOEcLoe5EIQgLkSq4FwU5AYIEtAtjggWXLwyF2GzAVHwWYQ9BFIAQjAaDBn0BIgVxLrUrj/Yb4BxRq5AGQpAPcwbKiM6CTSAAAAAElFTkSuQmCC","data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAASCAYAAABb0P4QAAAANmVYSWZNTQAqAAAAGAAAAEgAAAABAAAASAAAAAEAAgEaAAUAAAABAAAACAEbAAUAAAABAAAAEAAAAACQeO+8AAAACW9GRnMAAAAAAAAAAADaKrbOAAAACXBIWXMAAAsSAAALEgHS3X78AAAAD3RFWHRGaWxlADx1bnRpdGxlZD6Vs9eWAAAAGHRFWHREYXRlADIwMjYvMTIvMTQgMjA6MTA6MjnfFRCUAAAAEHRFWHRUaW1lADAwOjAwOjAwOjAx7MMmwgAAAAl0RVh0RnJhbWUAMDAxwVEVIgAAAA10RVh0Q2FtZXJhAENhbWVyYWj/7+kAAAALdEVYdFNjZW5lAFNjZW5l5SFdlgAAABN0RVh0UmVuZGVyVGltZQAwMDowMC4wMKA3XkEAAAE2SURBVDgRY2CAAkZGRhgThYaJw2hkSWxiyPI42TCNMBqnQlIkYIbBaFL0kq0Wp2U4Jci2CovGrSeX/1/ibPEfixSKEErUglz2/z92PXtmR8IlNGyCGGQ0Q1H0gkwF6ccQRLYO2YIn11eDDQRZeOnzXwa2S5sYXFOXY+gHC1ybE/e/d9EpZLNQ2FoZuWA+yDCQJRrKQmC+t3kkioFwF4IYV2bF/O9fcgbuZWTXwQwCmRIZawg27Ke+H8RQMzRDQaIwzYRcCjYBST3I8OWLzzMUx5kxaKUsAruWCaQIFhEgQZAkCIAswQVg6kGGwdgw9SzommA2BZpq/G9NhxgOUoMrjGEGwQ1GNxAXH2xBminI6RhKQI4AGQwzFEMBSABmM4zGqmjQCIJcSaxLwQGCrBhvOBDwIsgcAImwZsqs7p1jAAAAAElFTkSuQmCC","data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAASCAYAAABb0P4QAAAANmVYSWZNTQAqAAAAGAAAAEgAAAABAAAASAAAAAEAAgEaAAUAAAABAAAACAEbAAUAAAABAAAAEAAAAACQeO+8AAAACW9GRnMAAAAAAAAAAADaKrbOAAAACXBIWXMAAAsSAAALEgHS3X78AAAAD3RFWHRGaWxlADx1bnRpdGxlZD6Vs9eWAAAAGHRFWHREYXRlADIwMjYvMTIvMTQgMjA6MTA6MjnfFRCUAAAAEHRFWHRUaW1lADAwOjAwOjAwOjAx7MMmwgAAAAl0RVh0RnJhbWUAMDAxwVEVIgAAAA10RVh0Q2FtZXJhAENhbWVyYWj/7+kAAAALdEVYdFNjZW5lAFNjZW5l5SFdlgAAABN0RVh0UmVuZGVyVGltZQAwMDowMC4wMKA3XkEAAAFLSURBVDgRnVOxTkJBELyHIf6DXwAkJDZqZ+8fSCJQgF8A9voBfAFaAIWdhbWVpY2JicTOjtpSY3E6C/Oyt9mDwCvYvZ3Zudl9jxBWT1EUTJPIOqMGvZrGszkbGbPEbQCKMW7Tu5b7NG7FHAGXuYsDEGPaN7/txEX8Fa2Dohoa/anfm7tN1yH22TyT0v7bY7ifvYZB51jOVriiG3P7GU1fhPZwdSNiOLBm+xNBOyYueB+3ZXaI4bEcLQjM3QNJGFU7kQb1vd49fyT9MCAOOSojBJFT7PziUO7Q+PB/h/oMQukQgB2ld1pLX7NILn+G3ZNQ700Sd4TFoRXDqPZ2NiB6YuTvaSLz76+fa+Y22r1ZPHnLFrTnQfvIlsozHbqC+GhJQMRKUGtczty9QZVrcwnYYcArWaH231Da2jWBSzrepCEeNJnWNzV6OHT+AIERYt5zvDMTAAAAAElFTkSuQmCC","data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAASCAYAAABb0P4QAAAANmVYSWZNTQAqAAAAGAAAAEgAAAABAAAASAAAAAEAAgEaAAUAAAABAAAACAEbAAUAAAABAAAAEAAAAACQeO+8AAAACW9GRnMAAAAAAAAAAADaKrbOAAAACXBIWXMAAAsSAAALEgHS3X78AAAAD3RFWHRGaWxlADx1bnRpdGxlZD6Vs9eWAAAAGHRFWHREYXRlADIwMjYvMTIvMTQgMjA6MTA6MjnfFRCUAAAAEHRFWHRUaW1lADAwOjAwOjAwOjAx7MMmwgAAAAl0RVh0RnJhbWUAMDAxwVEVIgAAAA10RVh0Q2FtZXJhAENhbWVyYWj/7+kAAAALdEVYdFNjZW5lAFNjZW5l5SFdlgAAABN0RVh0UmVuZGVyVGltZQAwMDowMC4wMKA3XkEAAAFeSURBVDgRnVO9SgNBEN6TgGUeQ3MWVmoTfQQL+0QwCjZW0VpCSskDiFqYK+wsfASxshEFJc8h2AnrfeN9y2x2FozbzDDfz8zO3TrXnKIomEaRdUYNWjWNZ3MKGbPERQCaMS6i/TcXzczFAfDeJ8Yf1/2oWB5OE30rUdWFnNlk+hzow/5myHUSdchNNthZjSajwc3jLNEvEUScnwwN3q96fu/iPNDmOQFo9JGhBpHDrN3dlXJ5fCIN0QTHujIwMSSJEQLk3BmmWv96khowHNhqPmrgRR9FX+dge8WPLsfu9fNbhHfVCzRyTve3XGdwG+2PmEyojQDg90B3mC2/PZAbomXGaZMdwgxX1U3uz0bBzNodQPITw6CsE0ynrzrsbTjrZ4YmOyENQYAZIrpjsvKoMvcGDSc0CfLE6l95Uv2+DDEznhmb62gaksC3u9ZMximIW1EMeX8Q/iKyjFCDzw9n3n7dBplJUgAAAABJRU5ErkJggg=="].map(src=>{const img=new Image();img.src=src;return img;});
  const merchantAngles=new WeakMap();
  function paintMerchant(ctx,x,y,boat,origin,color,now){
    let from=origin,to=boat.p;
    if(from===to && boat.path?.length){from=boat.p;to=boat.path[0];}
    const dx=S.xOf(to)-S.xOf(from),dy=S.yOf(to)-S.yOf(from);
    let pose=merchantAngles.get(boat)??0;
    if(dx||dy){
      pose=Math.abs(dx)>=Math.abs(dy)?(dx>0?0:1):(dy<0?2:3);
      merchantAngles.set(boat,pose);
    }
    const hull=merchantHulls[pose], loaded=boat.cargo?.amount>0;
    if(!hull.complete||!hull.naturalWidth)return false;
    const side=pose<2, far=pose===2;
    const furl=boat.stage==='idle';
    const flutter=!furl&&!reducedMotion.matches&&Math.floor(now/390+boat.id)%2===1;
    x=Math.round(x);y=Math.round(y);
    ctx.save();ctx.translate(x,y);
    const m=(a,b,w,h,c)=>pixel(ctx,a,b,w,h,c);
    m(side?-8:-5,side?3:4,side?16:10,1,'#245c6b91');
    // Keep only the geometry-rendered hull; sails and goods have a deliberately stronger silhouette.
    if(side)ctx.drawImage(hull,0,10,20,8,-10,-1,20,8);
    else {const cut=far?10:11;ctx.drawImage(hull,0,cut,20,18-cut,-10,-2,20,18-cut);}
    if(pose===1)ctx.scale(-1,1);
    if(side){
      m(-2,-10,1,10,'#68452f');m(-1,-10,2,1,color);
      m(1,-10+(flutter?1:0),1,1,color);
      if(furl){m(-4,-8,2,5,'#ddd4ad');m(-5,-7,1,2,'#aba889');}
      else{
        m(-5,-8,4,1,'#4b5e50');m(-6,-7,5,4,'#4b5e50');m(-5,-3,4,1,'#65795c');
        m(-5,-7,4,4,'#d6dec1');m(-4,-7,3,1,'#fff0c8');
        m(-6,-5,5,1,'#8d9c7c');m(-5,-4,4,1,'#c7cfaa');
        m(-5,-6,1,1,'#eff0c9');
      }
      m(-7,0,2,1,'#b07b4b');m(4,0,3,1,'#c38b53');m(7,-1,1,1,'#e1b07b');
      m(-5,2,8,1,'#623e2d');m(4,1,2,1,'#97633c');
      if(loaded){m(1,-3,5,4,'#573323');m(2,-4,4,4,'#e1a043');m(2,-4,4,1,'#ffcf74');m(4,-3,1,3,'#9a581f');m(2,-1,4,1,'#bb762c');}
      else m(1,-1,4,1,'#825a3d');
    }else{
      const rib=far?1:-2;
      m(far?-1:1,-11,1,10,'#68452f');
      m(far?0:-1,-11,2,1,color);
      if(furl)m(rib,-9,2,5,'#d7cfa7');
      else{
        m(rib-2,-8,6,5,'#536858');m(rib-1,-9,4,5,'#d6dec1');
        m(rib-2,-7,5,1,'#e9e9ba');m(rib-2,-5,6,1,'#839779');m(rib-1,-4,4,1,'#bdcba9');
      }
      if(far){m(-1,-3,2,1,'#dfa66f');m(-1,-2,1,1,'#73462d');}
      else{m(-3,2,6,1,'#925e38');m(-2,3,4,1,'#dfa66f');m(-1,4,2,1,'#75462e');}
      if(loaded){const ax=far?1:-4;m(ax,-2,4,4,'#573323');m(ax+1,-2,3,3,'#e2a145');m(ax+1,-2,3,1,'#ffcf74');m(ax+2,-1,1,2,'#9a581f');}
    }
    ctx.restore();
    return true;
  }
  function drawBoat(ctx,x,y,color){
    const mark=(dx,dy,w,h,ink)=>pixel(ctx,x+dx,y+dy,w,h,ink);
    mark(-9,2,18,2,'#366f82');mark(-7,5,13,1,'#77bdc0');
    mark(-7,0,14,3,'#423126');mark(-5,3,10,1.5,'#59402c');
    mark(-6,.5,12,1.5,'#bd8b59');mark(-4,2,8,1,'#9a673f');
    mark(0,-9,1,9,'#e4b67f');mark(-5,-7,5,7,color);mark(-3,-9,3,2,color);
    mark(-4,-3,4,.7,'#f2e0ac');mark(1,-9,3,2,color);
  }


    function cloudLayer(ctx,now,shadow){
      const loop=WIDTH*P+240,time=reducedMotion.matches?0:now/1000;
      const bands=[[.29,-.22,.32],[.18,-.08,.65],[.06,.05,.84],[0,.18,1],[.1,.30,.88],[.24,.42,.56]];
      for(const cloud of clouds){
        const x=(cloud.x+time*cloud.rate)%loop-100+(shadow?30:0),y=cloud.y+(shadow?25:0);
        ctx.globalAlpha=shadow ? .095 : camera.scale>10?.21:.48;
        for(const [shift,height,width] of bands){
          const left=Math.round((x+cloud.w*shift)/3)*3,top=Math.round((y+height*48)/3)*3;
          pixel(ctx,left,top,Math.round(cloud.w*width/3)*3,8,shadow?'#284862':height>.18?'#def0f8':'#fffefa');
        }
        if(!shadow){
          ctx.globalAlpha=camera.scale>10?.065:.13;
          pixel(ctx,Math.round((x+cloud.w*.21)/3)*3,y-3,Math.round(cloud.w*.43),3,'#ffffff');
        }
      }
      ctx.globalAlpha=1;
    }

    function fishLayer(ctx,now){
      if(!shallowFish.length)return;
      const time=reducedMotion.matches?0:now/1000;
      const tiles=world.map.tiles;
      for(const f of shallowFish){
        const a=time*f.speed+f.phase;
        const fx=f.x+Math.cos(a)*f.rx, fy=f.y+Math.sin(a*1.4)*f.ry;
        const tx=Math.floor(fx/P), ty=Math.floor(fy/P);
        if(tx<0||tx>=WIDTH||ty<0||ty>=HEIGHT||!S.isWater(tiles[ty*WIDTH+tx]))continue;
        const dir=Math.sin(a)>0?-1:1;
        const wag=Math.sin(time*5.5+f.phase)>0?.5:0;
        const px=half(fx), py=half(fy);
        pixel(ctx,px-1,py,2,1,'#13486182');
        pixel(ctx,px+(dir>0?-2:1),py+wag,1,.5,'#0e374b68');
      }
    }

    function birdLayer(ctx,now){
      const loopW=WIDTH*P+180, loopH=HEIGHT*P+120;
      const time=reducedMotion.matches?12:now/1000;
      for(let i=0;i<6;i++){
        const h1=S.hash((world?.seed??1)+i*1723+41), h2=S.hash((world?.seed??1)+i*3571+97);
        const speed=12+h1*9;
        const bx=((h1*loopW+time*speed)%loopW)-80;
        const by=((h2*loopH+Math.sin(time*.35+i*2.1)*18+time*2.2)%loopH)-40;
        const flap=Math.sin(time*6.5+i*1.9)>0?-.5:.5;
        const x=half(bx), y=half(by);
        // Subtle ground shadow
        pixel(ctx,half(x+10),half(y+12),2.5,1,'#0f241f34');
        // 3px gliding V-bird silhouette
        pixel(ctx,x,y,1,.5,'#263440ba');
        pixel(ctx,x-1,y+flap,1,.5,'#324352a6');
        pixel(ctx,x+1,y+flap,1,.5,'#324352a6');
        if(i%2===0){
          const x2=half(x-4.5), y2=half(y-2.5);
          pixel(ctx,half(x2+10),half(y2+12),2,1,'#0f241f2c');
          pixel(ctx,x2,y2,1,.5,'#2b3a47a8');
          pixel(ctx,x2-1,y2-flap,1,.5,'#384a5996');
          pixel(ctx,x2+1,y2-flap,1,.5,'#384a5996');
        }
      }
    }

    function foam(ctx,now){
      const time=reducedMotion.matches?0:now/1250;
      for(const [p,edges] of shore){
        const x=S.xOf(p)*P,y=S.yOf(p)*P,phase=S.hash(world.seed+p*811);
        const crest=(Math.sin(time*2.2+phase*9)+1)/2;
        ctx.globalAlpha=.24+crest*.55;
        for(const edge of edges){
          const lead=1+Math.floor(phase*3),width=2+Math.floor(crest*3);
          if(edge<2)pixel(ctx,x+(edge===0?0:7),y+lead,1,width,'#ecffff');
          else pixel(ctx,x+lead,y+(edge===2?0:7),width,1,'#ecffff');
        }
      }
      ctx.globalAlpha=1;
    }

    function smoke(ctx,x,y,now,seed,opacity=1){
      const time=reducedMotion.matches?210:now;
      for(let i=0;i<5;i++){
        const life=((time+seed*7+i*210)%1050)/1050,spread=Math.floor(life*3)+1;
        ctx.globalAlpha=(1-life)*.64*opacity;
        const dx=Math.floor(life*9+Math.sin(i+life*3)*2),dy=Math.floor(life*21);
        pixel(ctx,x+dx,y-2-dy,spread+1,spread,'#dce2df');
        pixel(ctx,x+dx+1,y-3-dy,spread,1,'#f4efdf');
      }
      ctx.globalAlpha=1;
    }

    function wake(ctx,boat,origin,x,y,now){
      if(reducedMotion.matches)return;
      let trail=wakes.get(boat.id);
      if(trail?.tick!==world.tick && boat.p!==origin){
        trail={tick:world.tick,at:now,dx:Math.sign(S.xOf(boat.p)-S.xOf(origin)),dy:Math.sign(S.yOf(boat.p)-S.yOf(origin))};
        wakes.set(boat.id,trail);
      }
      if(!trail)return;
      if(now-trail.at>1050){wakes.delete(boat.id);return;}
      const time=(now-trail.at)/1050;
      for(let i=1;i<=13;i++){
        const age=i/15+time*.55,d=7+i*1.65,width=(i%2?-1:1)*(1.5+i*.45);
        ctx.globalAlpha=Math.max(0,(1-time)*(1-age)*.84);
        pixel(ctx,x-d*trail.dx+width*trail.dy,y-d*trail.dy+width*trail.dx+1,i%3===0?3:2,1,'#f1ffff');
      }
      ctx.globalAlpha=1;
    }

    const palette={
      [T.sea]:['#18578e','#1b6099','#1f66a1','#1b5d96'],
      [T.shallow]:['#3994c7','#41a0d2','#47a4d4','#3d99cb'],
      [T.ford]:['#72c7cf','#78cbd3','#84d4d5','#79cdd0'],
      [T.sand]:['#ead093','#ecd295','#eed497','#f0d69a'],
      [T.grass]:['#729858','#749b5a','#769d5c','#78a05f'],
      [T.meadow]:['#91a761','#93aa63','#96ac65','#99af67'],
      [T.forest]:['#477751','#497953','#4b7c55','#4d7e57'],
      [T.rock]:['#58626b','#5d6770','#525c65','#626c75'],
      [T.hill]:['#8d9a65','#8f9c67','#919e69','#93a06b']
    };
    const softLand = new Set([T.grass,T.meadow,T.forest,T.hill,T.sand]);
    const landEdge = [[0,0,1,P],[P-1,0,1,P],[0,0,P,1],[0,P-1,P,1]];
    const echoEdge = [[1,0,1,P],[P-2,0,1,P],[0,1,P,1],[0,P-2,P,1]];

    // Interpolated seeded color regions, not independently bright/dark tiles.
    function landTone(x,y){
      const ix=Math.floor(x/5),iy=Math.floor(y/5),u=x/5-ix,v=y/5-iy;
      const sx=u*u*(3-2*u),sy=v*v*(3-2*v);
      const key=world.seed+ix*8309+iy*15997;
      const n=S.hash(key)*(1-sx)+S.hash(key+8309)*sx;
      const m=S.hash(key+15997)*(1-sx)+S.hash(key+24306)*sx;
      return Math.min(3,Math.floor(4*(n*(1-sy)+m*sy)));
    }

    function roadTile(ctx,p,x,y){
      const kind=world.map.road[p];
      if(!kind)return;
      const [edge,ink,light]=kind===2?['#59686b','#a9b7b0','#d9e0d3']:['#9b7243','#cca86e','#e8ca92'];
      const block=(a,b,w,h)=>{pixel(ctx,x+a,y+b,w,h,edge);pixel(ctx,x+a+.5,y+b+.5,w-1,h-1,ink);};
      block(1.5,1.5,5,5);
      const arms=[[0,1.5,4,5],[4,1.5,4,5],[1.5,0,5,4],[1.5,4,5,4]];
      for(const [i,next] of S.settlementSim.neighbors(p).entries())if(world.map.road[next])block(...arms[i]);
      if(kind===2){
        pixel(ctx,x+2,y+3.35,4,0.55,edge);pixel(ctx,x+4,y+2,.55,1.4,edge);
        pixel(ctx,x+2.2,y+1.9,2.1,.72,light);pixel(ctx,x+3.5,y+4.4,1.9,.68,light);
      }else{
        if(p%2===0)pixel(ctx,x+2.8,y+2.8,1.3,.65,light);
        if(p%3===0)pixel(ctx,x+4.8,y+4.8,1,.6,edge);
      }
    }

    function tile(ctx,p){
      const x=S.xOf(p),y=S.yOf(p),px=x*P,py=y*P, type=world.map.tiles[p];
      const roll=S.hash(world.seed+p*1193);
      const soft=softLand.has(type),tone=soft?landTone(x,y):Math.floor(roll*4);
      const wet=S.isWater(type), burnt=world.map.burnt?.[p];
      pixel(ctx,px,py,P,P,burnt?'#624b3c':palette[type][tone]);
      shore.delete(p);
      if (burnt) { pixel(ctx,px+2,py+4,3,1,'#3d342d');pixel(ctx,px+6,py+1,1,2,'#9a6e4d');roadTile(ctx,p,px,py);return; }
      const adjacent=[x?world.map.tiles[p-1]:T.sea,x<WIDTH-1?world.map.tiles[p+1]:T.sea,y?world.map.tiles[p-WIDTH]:T.sea,
        y<HEIGHT-1?world.map.tiles[p+WIDTH]:T.sea];
      if(wet){
        if(type===T.sea){
          for(const [i,other] of adjacent.entries())if(other===T.shallow||other===T.ford){
            const edge=[[0,0,1.2,8],[6.8,0,1.2,8],[0,0,8,1.2],[0,6.8,8,1.2]][i];
            pixel(ctx,px+edge[0],py+edge[1],edge[2],edge[3],'#2473ad99');
          }
          if(roll>.89)pixel(ctx,px+2,py+5,4,1,'#74b4dc50');
          return;
        }
        if(type===T.ford){
          // Submerged pebbles and soft water glints
          if(roll<.72)pixel(ctx,half(px+1+(roll*4)),half(py+2+(roll*3)),1.5,1,'#8eb2ac88');
          if(roll>.28)pixel(ctx,half(px+5-(roll*2)),half(py+5.5),1,1,'#d5cea882');
          if(roll>.52)pixel(ctx,half(px+2),half(py+5),2,.5,'#ddf9fc78');
          if(roll<.45)pixel(ctx,half(px+4.5),half(py+2),2,.5,'#e3fbff70');
          // Staggered pixel feathering where ford meets shallow water
          for(const [i,other] of adjacent.entries())if(other===T.shallow){
            const s1=S.hash(world.seed+p*419+i*97), s2=S.hash(world.seed+p*613+i*131);
            const a=Math.floor(s1*3), b=4+Math.floor(s2*3);
            if(i===0){pixel(ctx,px,py+a,1.5,2,'#4aa7d39e');pixel(ctx,px,py+b,1,2,'#5ab6d48a');pixel(ctx,px+1.5,py+((a+2)%6),1,1.5,'#64c0d072');}
            else if(i===1){pixel(ctx,px+6.5,py+a,1.5,2,'#4aa7d39e');pixel(ctx,px+7,py+b,1,2,'#5ab6d48a');pixel(ctx,px+5.5,py+((a+2)%6),1,1.5,'#64c0d072');}
            else if(i===2){pixel(ctx,px+a,py,2,1.5,'#4aa7d39e');pixel(ctx,px+b,py,2,1,'#5ab6d48a');pixel(ctx,px+((a+2)%6),py+1.5,1.5,1,'#64c0d072');}
            else{pixel(ctx,px+a,py+6.5,2,1.5,'#4aa7d39e');pixel(ctx,px+b,py+7,2,1,'#5ab6d48a');pixel(ctx,px+((a+2)%6),py+5.5,1.5,1,'#64c0d072');}
          }
        }else{
          if(roll<.64)pixel(ctx,px+1,py+3,Math.floor(2+roll*6),1,'#b8eef562');
          for(const [i,other] of adjacent.entries())if(other===T.ford){
            const s1=S.hash(world.seed+p*419+i*97), s2=S.hash(world.seed+p*613+i*131);
            const a=1+Math.floor(s1*3), b=5+Math.floor(s2*2);
            if(i===0){pixel(ctx,px,py+a,1.5,2,'#70c6ce96');pixel(ctx,px,py+b,1,1.5,'#84d2d67a');}
            else if(i===1){pixel(ctx,px+6.5,py+a,1.5,2,'#70c6ce96');pixel(ctx,px+7,py+b,1,1.5,'#84d2d67a');}
            else if(i===2){pixel(ctx,px+a,py,2,1.5,'#70c6ce96');pixel(ctx,px+b,py,1.5,1,'#84d2d67a');}
            else{pixel(ctx,px+a,py+6.5,2,1.5,'#70c6ce96');pixel(ctx,px+b,py+7,1.5,1,'#84d2d67a');}
          }
        }
        const edges=[];
        for(const [i,other] of adjacent.entries())if(!S.isWater(other)){
          const edge=[[0,0,1,8],[7,0,1,8],[0,0,8,1],[0,7,8,1]][i];
          const shelf=[[1,0,1,8],[6,0,1,8],[0,1,8,1],[0,6,8,1]][i];
          pixel(ctx,px+shelf[0],py+shelf[1],shelf[2],shelf[3],'#82d5e452');
          pixel(ctx,px+edge[0],py+edge[1],edge[2],edge[3],'#cef3f6a8');
          if(roll>.18)edges.push(i);
        }
        if(edges.length)shore.set(p,edges);
        return;
      }
      if(type===T.rock){
        // WorldBox-style soft multi-tiered mountain massif (no hard 1px black box outline)
        const tiles=world.map.tiles;
        const isRock=(xx,yy)=>xx>=0&&xx<WIDTH&&yy>=0&&yy<HEIGHT&&tiles[yy*WIDTH+xx]===T.rock;
        const nL=adjacent[0]===T.rock, nR=adjacent[1]===T.rock, nU=adjacent[2]===T.rock, nD=adjacent[3]===T.rock;
        const nUL=isRock(x-1,y-1), nUR=isRock(x+1,y-1), nDL=isRock(x-1,y+1), nDR=isRock(x+1,y+1);
        const deepCore=nL&&nR&&nU&&nD;
        const peakCore=deepCore&&nUL&&nUR&&nDL&&nDR;
        const r2=S.hash(world.seed+p*2503+19), r3=S.hash(world.seed+p*3571+41);
        // Base tier: outer grey slope -> mid charcoal-slate ridge -> inner elevated ridge
        const baseColor=peakCore?'#7e8992':deepCore?'#67727b':'#555f68';
        pixel(ctx,px,py,P,P,baseColor);
        // Soft natural slope feathering along non-rock perimeter (blends into surrounding hills)
        if(!nL){
          pixel(ctx,px,py,1,P,'#6a746c70');
          if(r2>.4)pixel(ctx,px,py+Math.floor(roll*4),1.5,2.5,'#7c876e55');
        }
        if(!nR){
          pixel(ctx,px+P-1,py,1,P,'#48515988');
          if(r3>.4)pixel(ctx,px+P-1.5,py+Math.floor(r2*4),1.5,2.5,'#5e686760');
        }
        if(!nU){
          pixel(ctx,px,py,P,1,'#747f8266');
          pixel(ctx,px+(nL?0:1),py+1,P-(nL?0:1)-(nR?0:1),1,'#7d8790');
        }
        if(!nD){
          // Grounded soft shadow slope on southern foot, never a solid black bar
          pixel(ctx,px,py+P-1.5,P,1.5,'#3f474fb0');
          pixel(ctx,px+Math.floor(roll*3),py+P-1,3,1,'#363d45a0');
        }
        // Mid-elevation stepped rock strata inside the massif
        if(deepCore){
          pixel(ctx,px+1,py+1,P-2,P-2,'#747f89');
          if(peakCore){
            // High mountain crest & subtle light-grey / faint snow-cap highlights
            pixel(ctx,px+1,py+1,P-2,P-2,'#8d98a1');
            pixel(ctx,half(px+1+r2*1.5),half(py+1+roll),4.5,3,'#b4bfc8');
            if(roll>.35){
              pixel(ctx,half(px+1.5+r3*2),half(py+1.5+r2),3,2,'#d4dde4');
              pixel(ctx,half(px+2+r3*2),half(py+1.5+r2),1.5,1,'#e8eff4');
            }
          }else{
            // Ridge bevel transitioning up toward core
            pixel(ctx,half(px+1+r2*2),half(py+1.5+roll*2),4,2.5,'#86919a');
            if(r3>.55)pixel(ctx,half(px+2+roll*2),half(py+2),2.5,1.5,'#a1acb5');
          }
        }else{
          // Subtle sunlit upper-left slope facets on foothill tiles
          if(nR||nD)pixel(ctx,half(px+2+r2*2),half(py+2+roll*2),3,2,'#6a747e');
          if(roll>.48)pixel(ctx,half(px+1.5+r3*3),half(py+3+r2*2),2.5,1.5,'#475058');
        }
        // Irregular organic rock grain & subtle fissure streaks
        if(r2>.32)pixel(ctx,half(px+1.5+roll*3.5),half(py+2+r2*3),1.5,1,'#424a5299');
        if(r3>.52)pixel(ctx,half(px+4-r2*2.5),half(py+4.5-roll*1.5),2,.5,'#98a3ac88');
        return;
      }
      if(soft){
        const nearby=[p-1,p+1,p-WIDTH,p+WIDTH];
        for(let side=0;side<4;side++){
          const other=adjacent[side];
          if(other===type || !softLand.has(other) || world.map.burnt?.[nearby[side]])continue;
          // Both sides feather toward the opposite terrain; the outermost pixel is the soft join.
          const q=nearby[side],ink=palette[other][landTone(S.xOf(q),S.yOf(q))];
          const [ex,ey,ew,eh]=echoEdge[side], [ax,ay,aw,ah]=landEdge[side];
          pixel(ctx,px+ex,py+ey,ew,eh,ink+'20');
          pixel(ctx,px+ax,py+ay,aw,ah,ink+'6b');
        }
      }
      const resource=world.map.resource[p], stocked=world.map.stock[p]>=.65;
      const decoRoll=S.hash(world.seed+p*2791+17), decoSub=S.hash(world.seed+p*4127+83);
      if(type===T.forest) {
        pixel(ctx,px+.5,py+5.5,2.5,1,'#8eb76258');
        pixel(ctx,px+5,py+4,1.5,.5,'#245f4558');
        pixel(ctx,px+3.5,py+1.5,1.5,.5,roll>.48?'#659d5d':'#4d9257');
        if(!resource && !world.map.road[p]){
          if(decoRoll<.075){
            // Forest floor fern tuft
            const fx=half(px+1.5+decoSub*3.5), fy=half(py+3+roll*2.5);
            pixel(ctx,fx,fy+1,2.5,1,'#28633d');
            pixel(ctx,fx+.5,fy,1.5,1,'#499152');
            pixel(ctx,fx-.5,fy+.5,1,.5,'#5da55c');
          }else if(decoRoll>.945){
            // Tiny forest mushroom
            const mx=half(px+2+decoSub*3), my=half(py+4+roll*1.5);
            pixel(ctx,mx+.5,my+1,.5,1,'#e6dbc3');
            pixel(ctx,mx,my,1.5,1,decoSub>.45?'#d84e43':'#cca469');
            pixel(ctx,mx+.5,my,.5,.5,'#f7efe2');
          }
        }
      }else if(type===T.sand){
        pixel(ctx,px+2,py+4,roll>.55?4:2,1,'#ebce8a');
      }else if(roll>.82){
        // Sparse, low-contrast grass blades at randomized tile-internal offsets (no pegboard grid)
        const gx=half(px+1+decoSub*5), gy=half(py+1+decoRoll*5);
        pixel(ctx,gx,gy,1.5,1,'#4d823b44');
        if(decoSub>.45)pixel(ctx,half(px+1+decoRoll*4.5),half(py+1.5+decoSub*4.5),2,.5,'#bfe07b3a');
      }
      if(!resource && !world.map.road[p]){
        const nearWater=adjacent.some(other=>S.isWater(other));
        if(nearWater && (type===T.grass||type===T.meadow||type===T.sand||type===T.forest) && decoRoll<.24){
          // Coastal/riverbank reeds & water grass
          const rx=half(px+1.5+decoSub*3.5), ry=half(py+2+roll*2);
          pixel(ctx,rx,ry+1.5,1,2.5,'#2e6a3e');
          pixel(ctx,rx+1.5,ry+1,1,3,'#46884b');
          pixel(ctx,rx+2.5,ry+2,.5,2,'#6ea858');
          if(decoSub>.55)pixel(ctx,rx+1.5,ry+.5,1,1,'#7d5837');
        }else if((type===T.meadow && decoRoll<.15) || (type===T.grass && decoRoll<.065)){
          // Wildflower clusters (red / warm yellow / white)
          const fx=half(px+1+decoSub*3.5), fy=half(py+1.5+roll*3.5);
          const petal=decoSub<.34?'#ea5b67':decoSub<.68?'#f7df6d':'#f7f9f2';
          pixel(ctx,fx,fy+1,1,1,'#3c7d41');pixel(ctx,fx+2,fy+1.5,1,1,'#498c47');
          pixel(ctx,fx,fy,1,1,petal);pixel(ctx,fx+2,fy+.5,1,1,petal);
          if(decoRoll<.06)pixel(ctx,fx+1,fy+2,1,1,decoSub<.5?'#f7f9f2':'#f7df6d');
        }
      }
      if(resource===S.RESOURCE.food){
        // Organic rounded irregular berry shrub with ±1px tile hash jitter (no rectangular box)
        const jx=half((decoSub-.5)*2), jy=half((decoRoll-.5)*2);
        const bx=px+jx, by=py+jy, flip=(p&1)?1:0;
        pixel(ctx,half(bx+1.5),half(by+5.5),4.5,1.5,'#19332342');
        pixel(ctx,half(bx+1),half(by+3.5+flip*.5),2.5,2,'#215630');
        pixel(ctx,half(bx+4),half(by+4-flip*.5),2.5,2,'#245d34');
        pixel(ctx,half(bx+2),half(by+2.5),3.5,3,'#2f723b');
        pixel(ctx,half(bx+1.5+flip*.5),half(by+3),4,2,'#3f8c45');
        pixel(ctx,half(bx+2.5),half(by+2),2.5,1.5,'#64b050');
        if(stocked){
          const ratio=world.map.stock[p]/Math.max(1,world.map.capacity[p]||16);
          const berries=ratio>.55?4:3;
          const spots=flip
            ? [[2,3.5,'#e03647'],[4.5,3,'#ff5b6c'],[3,4.5,'#c2274c'],[5,4.5,'#eb4258']]
            : [[2.5,3,'#ff5b6c'],[4.5,3.5,'#e03647'],[2,4.5,'#c2274c'],[4,4.5,'#eb4258']];
          for(let i=0;i<berries;i++){
            const [ox,oy,col]=spots[i];
            pixel(ctx,half(bx+ox),half(by+oy),1,1,col);
            if(i===0)pixel(ctx,half(bx+ox),half(by+oy),.5,.5,'#ffa8b4');
          }
        }
      }
      roadTile(ctx,p,px,py);
    }

    function paintMinimapTerrain(cells){
      if(!minimap)return;
      if(!cells){
        miniGround=document.createElement('canvas');miniGround.width=WIDTH;miniGround.height=HEIGHT;
        miniTiles=new Uint8Array(WIDTH*HEIGHT).fill(255);
        cells=miniTiles.keys();
      }
      const ctx=miniGround.getContext('2d',{alpha:false}), tiles=world.map.tiles;
      for(const p of cells){
        if(miniTiles[p]===tiles[p])continue;
        miniTiles[p]=tiles[p];
        pixel(ctx,S.xOf(p),S.yOf(p),1,1,miniPalette[tiles[p]]);
      }
    }

    function drawMinimap(now){
      if(!minimap?.getClientRects().length)return;
      const {ownerRealm}=territoryOwners();
      if(miniOwners!==ownerRealm){
        miniOwners=ownerRealm;
        miniBorders=document.createElement('canvas');miniBorders.width=WIDTH;miniBorders.height=HEIGHT;
        const border=miniBorders.getContext('2d'), colors=new Map();
        border.globalAlpha=.52;
        for(let p=0;p<ownerRealm.length;p++){
          const id=ownerRealm[p];
          if(!id)continue;
          if(!colors.has(id))colors.set(id,tribeColor(id,world));
          pixel(border,S.xOf(p),S.yOf(p),1,1,colors.get(id));
        }
      }
      const ctx=minimap.getContext('2d',{alpha:false});
      ctx.drawImage(miniGround,0,0);ctx.drawImage(miniBorders,0,0);
      const {towns,favorites,hotspots}=root.ShanheObservation.mapMarkers(world);
      for(const {p,tribe,capital} of towns){
        const x=S.xOf(p)+.5,y=S.yOf(p)+.5;
        circle(ctx,x,y,capital?2.7:1.8,'#192525');
        circle(ctx,x,y,capital?1.85:1.1,capital?'#f4dfae':tribeColor(tribe,world));
      }
      for(const {p} of favorites){
        const x=S.xOf(p)+.5,y=S.yOf(p)+.5;
        circle(ctx,x,y,2.4,'#453410a6');
        circle(ctx,x,y,1.2,'#ffdb79');
      }
      const pulse=reducedMotion.matches ? .5 : (1+Math.sin(now/220))*.5;
      for(const {p} of hotspots){
        const x=S.xOf(p)+.5,y=S.yOf(p)+.5;
        ctx.lineWidth=.7;
        circle(ctx,x,y,2.25+pulse*1.65,'#ff8b67a6',true);
        circle(ctx,x,y,1.35,'#ff554e');
      }
      const left=Math.max(.5,camera.x-viewport.width/(2*camera.scale));
      const top=Math.max(.5,camera.y-viewport.height/(2*camera.scale));
      const right=Math.min(WIDTH-.5,camera.x+viewport.width/(2*camera.scale));
      const bottom=Math.min(HEIGHT-.5,camera.y+viewport.height/(2*camera.scale));
      ctx.lineWidth=1;ctx.strokeStyle='#f3e5be';ctx.strokeRect(left,top,right-left,bottom-top);
      if(world.tree){
        const x=S.xOf(world.tree.p)+.5,y=S.yOf(world.tree.p)+.5;
        circle(ctx,x,y,3.2,'#392b19');
        ctx.fillStyle='#ffcc54';ctx.beginPath();
        ctx.moveTo(x,y-3);ctx.lineTo(x+.85,y-.85);ctx.lineTo(x+3,y);ctx.lineTo(x+.85,y+.85);
        ctx.lineTo(x,y+3);ctx.lineTo(x-.85,y+.85);ctx.lineTo(x-3,y);ctx.lineTo(x-.85,y-.85);
        ctx.closePath();ctx.fill();
        pixel(ctx,x-1,y-1,2,2,'#fff0a0');
      }
    }

    function paintTerrain(){
      terrain=document.createElement('canvas');terrain.width=WIDTH*P;terrain.height=HEIGHT*P;
      shore.clear();
      const ctx=terrain.getContext('2d',{ alpha:false });
      const tiles=world.map.tiles;
      for(let p=0;p<WIDTH*HEIGHT;p++)tile(ctx,p);
      paintMinimapTerrain();
      world.map.dirty?.clear();
      shallowFish=[];
      for(let y=2;y<HEIGHT-2 && shallowFish.length<24;y+=3){
        for(let x=2;x<WIDTH-2 && shallowFish.length<24;x+=3){
          const p=y*WIDTH+x;
          if(tiles[p]!==T.shallow)continue;
          const h=S.hash(world.seed+p*1609+53);
          if(h>.14)continue;
          let waterN=0;
          if(S.isWater(tiles[p-1]))waterN++;
          if(S.isWater(tiles[p+1]))waterN++;
          if(S.isWater(tiles[p-WIDTH]))waterN++;
          if(S.isWater(tiles[p+WIDTH]))waterN++;
          if(waterN<3)continue;
          shallowFish.push({
            x:(x+.5)*P, y:(y+.5)*P,
            rx:3+h*24, ry:2+(S.hash(world.seed+p*2113)*4),
            speed:.45+S.hash(world.seed+p*3187)*.45,
            phase:S.hash(world.seed+p*4159)*Math.PI*2
          });
        }
      }
    }

    function terrainUpdates(){
      if(!world.map.dirty?.size)return;
      const ctx=terrain.getContext('2d');
      const repaint=new Set(world.map.dirty);
      for(const p of world.map.dirty){
        const x=S.xOf(p),y=S.yOf(p);
        if(x>0)repaint.add(p-1);
        if(x+1<WIDTH)repaint.add(p+1);
        if(y>0)repaint.add(p-WIDTH);
        if(y+1<HEIGHT)repaint.add(p+WIDTH);
      }
      for(const p of repaint)tile(ctx,p);
      paintMinimapTerrain(world.map.dirty);
      world.map.dirty.clear();
    }

    function resize(){
      const rect=canvas.getBoundingClientRect();
      if(!rect.width || !rect.height)return;
      const relative=camera.scale/camera.fit;
      Object.assign(viewport,{width:rect.width,height:rect.height,ratio:Math.min(devicePixelRatio||1,2)});
      canvas.width=Math.round(viewport.width*viewport.ratio);canvas.height=Math.round(viewport.height*viewport.ratio);
      camera.fit=Math.min(viewport.width/WIDTH,(viewport.height-Math.min(144,viewport.height*.18))/HEIGHT);
      camera.scale=Math.max(camera.fit*.82,Math.min(38,camera.fit*relative));
    }
    function fit(){camera.x=WIDTH/2;camera.y=HEIGHT/2;camera.scale=camera.fit;}
    function clampCamera(){camera.x=Math.max(0,Math.min(WIDTH,camera.x));camera.y=Math.max(0,Math.min(HEIGHT,camera.y));}
    function atScreen(x,y){return {x:camera.x+(x-viewport.width/2)/camera.scale,y:camera.y+(y-viewport.height/2)/camera.scale};}
    function tileAt(x,y){
      const p=atScreen(x,y);
      return p.x>=0 && p.y>=0 && p.x<WIDTH && p.y<HEIGHT ? S.index(Math.floor(p.x),Math.floor(p.y)):-1;
    }
    function zoom(factor,point={x:viewport.width/2,y:viewport.height/2}){
      const before=atScreen(point.x,point.y);
      camera.scale=Math.min(38,Math.max(camera.fit*.82,camera.scale*factor));
      const after=atScreen(point.x,point.y);
      camera.x+=before.x-after.x;camera.y+=before.y-after.y;clampCamera();
    }
    function focus(p,zoomIn=true){if(p<0)return;camera.x=S.xOf(p)+.5;camera.y=S.yOf(p)+.5;if(zoomIn)camera.scale=Math.max(camera.scale,Math.min(15,camera.fit*2.8));}
    function setWorld(next){
      world=next;B.updateZones(world);paintTerrain();borders=null;ownership=null;borderRevision='';visibleResidents={world:null,poses:new Map(),indoors:new Map()};
      wakes.clear();felling.clear();bubbles.clear();smoothPos.clear();visibleAnimals.clear();
      lastPoseTime=null;
      resize();fit();
    }

    function focusRealm(){
      if(selected?.kind==='camp'){
        const camp=S.reportCamp(world,selected.id);
        if(camp?.formed) return camp.tribe;
      }else if(selected?.kind==='unit'){
        const unit=S.personAt(world,selected.id);
        const camp=unit && S.reportCamp(world,unit.camp);
        if(camp?.formed) return camp.tribe;
      }
      const list=root.ShanheKingdoms?.overview?.(world) ?? [];
      return list[0]?.id ?? null;
    }

    function diploColor(id,focus){
      if(!focus) return '#8d9aa6';
      if(id===focus) return '#f6f8fa';
      if(root.ShanheKingdoms?.enemies?.(world,focus,id)) return '#e84855';
      const a=world.tribes[focus]?.alliance, b=world.tribes[id]?.alliance;
      if(a && a===b) return '#3ed486';
      return '#8d9aa6';
    }

    function dashedEdge(ctx,x,y,w,h,horizontal,ink,shadow){
      const step=4, dash=2;
      if(horizontal){
        for(let dx=0;dx<w;dx+=step){
          const seg=Math.min(dash,w-dx);
          if(shadow) pixel(ctx,x+dx,y+1,seg,1,shadow);
          pixel(ctx,x+dx,y,seg,1,ink);
        }
      }else{
        for(let dy=0;dy<h;dy+=step){
          const seg=Math.min(dash,h-dy);
          if(shadow) pixel(ctx,x+1,y+dy,1,seg,shadow);
          pixel(ctx,x,y+dy,1,seg,ink);
        }
      }
    }

    function territoryOwners(){
      const revision=(world.zoneRevision??0)+':'+(world.map.revision??0)+':'+world.camps.length;
      if(ownership?.revision===revision)return ownership;
      const {zones,zoneCamps}=world;
      const size=WIDTH*HEIGHT, tiles=world.map.tiles;
      const ownerRealm=new Uint16Array(size), ownerCamp=new Uint16Array(size);
      for(let y=0;y<HEIGHT;y++){
        const zy=Math.floor(y/B.ZONE)*B.COLS, row=y*WIDTH;
        for(let x=0;x<WIDTH;x++){
          const p=row+x;
          if(S.isWater(tiles[p]))continue;
          const z=zy+Math.floor(x/B.ZONE), id=zones[z]||0;
          if(!id)continue;
          ownerRealm[p]=id;
          ownerCamp[p]=zoneCamps[z]||0;
        }
      }
      // Prune disconnected cross-river territory fragments via land+ford BFS from each camp core / dock.
      const keepCamp=new Uint16Array(size), queue=new Int32Array(size);
      const zoneOf=p=>Math.floor(Math.floor(p/WIDTH)/B.ZONE)*B.COLS+Math.floor((p%WIDTH)/B.ZONE);
      for(const camp of world.camps){
        const cid=camp.id;
        let head=0, tail=0;
        const seed=pos=>{
          if(pos==null || pos<0 || pos>=size || keepCamp[pos]===cid)return;
          const t=tiles[pos];
          if(t===T.sea || t===T.shallow)return;
          keepCamp[pos]=cid;
          queue[tail++]=pos;
        };
        seed(camp.p);
        for(const b of camp.buildings){
          if(b.type==='dock' || b.type==='capital') seed(b.p);
        }
        while(head<tail){
          const cur=queue[head++], cx=cur%WIDTH, cy=(cur-cx)/WIDTH;
          if(cx>0){
            const q=cur-1;
            if(keepCamp[q]!==cid && tiles[q]!==T.sea && tiles[q]!==T.shallow &&
              (ownerCamp[q]===cid || tiles[q]===T.ford && (zoneCamps[zoneOf(q)]===cid || zones[zoneOf(q)]===camp.tribe))){
              keepCamp[q]=cid;queue[tail++]=q;
            }
          }
          if(cx+1<WIDTH){
            const q=cur+1;
            if(keepCamp[q]!==cid && tiles[q]!==T.sea && tiles[q]!==T.shallow &&
              (ownerCamp[q]===cid || tiles[q]===T.ford && (zoneCamps[zoneOf(q)]===cid || zones[zoneOf(q)]===camp.tribe))){
              keepCamp[q]=cid;queue[tail++]=q;
            }
          }
          if(cy>0){
            const q=cur-WIDTH;
            if(keepCamp[q]!==cid && tiles[q]!==T.sea && tiles[q]!==T.shallow &&
              (ownerCamp[q]===cid || tiles[q]===T.ford && (zoneCamps[zoneOf(q)]===cid || zones[zoneOf(q)]===camp.tribe))){
              keepCamp[q]=cid;queue[tail++]=q;
            }
          }
          if(cy+1<HEIGHT){
            const q=cur+WIDTH;
            if(keepCamp[q]!==cid && tiles[q]!==T.sea && tiles[q]!==T.shallow &&
              (ownerCamp[q]===cid || tiles[q]===T.ford && (zoneCamps[zoneOf(q)]===cid || zones[zoneOf(q)]===camp.tribe))){
              keepCamp[q]=cid;queue[tail++]=q;
            }
          }
        }
      }
      for(let p=0;p<size;p++){
        const cid=ownerCamp[p];
        if(cid && keepCamp[p]!==cid){
          ownerRealm[p]=0;
          ownerCamp[p]=0;
          continue;
        }
      }
      ownership={revision,ownerRealm,ownerCamp};
      return ownership;
    }

    function territory(layer='kingdom'){
      const focus=layer==='diplomacy'?focusRealm():0;
      const diploSig=layer==='diplomacy'
        ? focus+':'+Object.values(world.relations??{}).filter(p=>p.warSince!=null).map(p=>p.tribes.join('-')).join(',')
          +':'+Object.entries(world.tribes??{}).map(([k,v])=>k+'='+(v?.alliance??'')).join(',')
        : '';
      const revision=(world.zoneRevision??0)+':'+(world.map.revision??0)+':'+world.camps.length+':'+layer+':'+diploSig;
      if(borders && borderRevision===revision)return;
      borderRevision=revision;
      borders=document.createElement('canvas');borders.width=WIDTH*P;borders.height=HEIGHT*P;
      const ctx=borders.getContext('2d'), sums=new Map();
      const cityLayer=layer==='city';
      const innerInk=cityLayer?'rgba(255,248,220,.78)':'rgba(248,242,216,.52)';
      const innerShadow=cityLayer?'rgba(8,22,32,.48)':'rgba(8,22,32,.25)';
      const {ownerRealm,ownerCamp}=territoryOwners();
      for(let p=0;p<ownerRealm.length;p++){
        const id=ownerRealm[p];
        if(!id)continue;
        let group=sums.get(id);
        if(!group){group={x:0,y:0,count:0};sums.set(id,group);}
        group.x+=(p%WIDTH)+.5;group.y+=Math.floor(p/WIDTH)+.5;group.count++;
      }
      const colorOf=new Map();
      for(const id of sums.keys())colorOf.set(id,layer==='diplomacy'?diploColor(id,focus):tribeColor(id,world));
      // 1. Land tint fill
      for(let y=0;y<HEIGHT;y++){
        const row=y*WIDTH, py=y*P;
        for(let x=0;x<WIDTH;x++){
          const id=ownerRealm[row+x];
          if(!id)continue;
          ctx.globalAlpha=layer==='diplomacy'?(id===focus?.24:.2):cityLayer?.17:.14;
          pixel(ctx,x*P,py,P,P,colorOf.get(id));
        }
      }
      // 2. Inner city borders (dashed along land tile edges between two cities of same kingdom)
      if(layer!=='diplomacy'){
        ctx.globalAlpha=1;
        for(let y=0;y<HEIGHT;y++){
          const row=y*WIDTH, py=y*P;
          for(let x=0;x<WIDTH;x++){
            const p=row+x, id=ownerRealm[p], campId=ownerCamp[p];
            if(!id || !campId)continue;
            const px=x*P;
            if(x+1<WIDTH && ownerRealm[p+1]===id && ownerCamp[p+1] && ownerCamp[p+1]!==campId && (y&1)===0){
              pixel(ctx,px+P-1,py,1,P,innerShadow);
              pixel(ctx,px+P-2,py,1,P,innerInk);
            }
            if(y+1<HEIGHT && ownerRealm[p+WIDTH]===id && ownerCamp[p+WIDTH] && ownerCamp[p+WIDTH]!==campId && (x&1)===0){
              pixel(ctx,px,py+P-1,P,1,innerShadow);
              pixel(ctx,px,py+P-2,P,1,innerInk);
            }
          }
        }
      }
      // 3. Outer kingdom borders hugging exact land/coastline tile edges
      // 3a. Dark outer contour
      ctx.globalAlpha=.96;
      for(let y=0;y<HEIGHT;y++){
        const row=y*WIDTH, py=y*P;
        for(let x=0;x<WIDTH;x++){
          const p=row+x, id=ownerRealm[p];
          if(!id)continue;
          const px=x*P;
          if(x===0 || ownerRealm[p-1]!==id) pixel(ctx,px-1,py-1,3.5,P+2,'#081620e0');
          if(x===WIDTH-1 || ownerRealm[p+1]!==id) pixel(ctx,px+P-2.5,py-1,3.5,P+2,'#081620e0');
          if(y===0 || ownerRealm[p-WIDTH]!==id) pixel(ctx,px-1,py-1,P+2,3.5,'#081620e0');
          if(y===HEIGHT-1 || ownerRealm[p+WIDTH]!==id) pixel(ctx,px-1,py+P-2.5,P+2,3.5,'#081620e0');
        }
      }
      // 3b. Vivid kingdom color solid line + inner highlight
      for(let y=0;y<HEIGHT;y++){
        const row=y*WIDTH, py=y*P;
        for(let x=0;x<WIDTH;x++){
          const p=row+x, id=ownerRealm[p];
          if(!id)continue;
          const px=x*P, color=colorOf.get(id);
          if(x===0 || ownerRealm[p-1]!==id){
            pixel(ctx,px,py,2,P,color);
            pixel(ctx,px+2,py,1,P,'rgba(255,255,255,.34)');
          }
          if(x===WIDTH-1 || ownerRealm[p+1]!==id){
            pixel(ctx,px+P-2,py,2,P,color);
            pixel(ctx,px+P-3,py,1,P,'rgba(255,255,255,.34)');
          }
          if(y===0 || ownerRealm[p-WIDTH]!==id){
            pixel(ctx,px,py,P,2,color);
            pixel(ctx,px,py+2,P,1,'rgba(255,255,255,.34)');
          }
          if(y===HEIGHT-1 || ownerRealm[p+WIDTH]!==id){
            pixel(ctx,px,py+P-2,P,2,color);
            pixel(ctx,px,py+P-3,P,1,'rgba(255,255,255,.34)');
          }
        }
      }
      ctx.globalAlpha=1;
      const realmPops=new Map();
      for(const camp of world.camps)if(camp.formed){
        realmPops.set(camp.tribe,(realmPops.get(camp.tribe)??0)+S.members(world,camp).length);
      }
      kingdomLabels=[];
      for(const [id,group] of sums){
        if((realmPops.get(id)??0)<=0) continue;
        const camp=S.reportCamp(world,world.tribes[id]?.seat)??world.camps.find(item=>item.tribe===id);
        const color=colorOf.get(id);
        kingdomLabels.push({ tribeId:id,x:group.x/group.count,y:group.y/group.count,text:camp ? root.ShanheKingdoms.name(world,id)+'国':'王国',pop:realmPops.get(id)??0,flag:true,color,camp });
      }
    }

    function hazards(ctx,now){
      const { fire }=world.map;
      if(fire)for(let p=0;p<fire.length;p++)if(fire[p]){
        const x=S.xOf(p)*P,y=S.yOf(p)*P,t=(Math.floor((reducedMotion.matches?0:now)/85)+p)%4;
        pixel(ctx,x-1,y+2,10,6,'rgba(255,126,38,.22)');
        pixel(ctx,x+1,y+5,6,2,'#c9492a');pixel(ctx,x+1.5,y+2+t%2,5,4,'#f7962e');
        pixel(ctx,x+2.5,y+1+t%3,3,4.5,'#fff196');pixel(ctx,x+3.5,y-1-t%3,1.2,1.2,'#ffdf78');
        if(p%3!==1)smoke(ctx,x+4,y+1,now,p);
      }
      for(const effect of skyEffects??[]){
        if(effect.type==='rain'){
          const age=(now-effect.at)/760;
          if(age<0||age>=1)continue;
          ctx.globalAlpha=(1-age)*.82;
          for(const p of effect.cells)for(let i=0;i<3;i++){
            const phase=S.hash(p*733+i*217),fall=reducedMotion.matches?phase:(phase+age*3.1)%1;
            const rx=S.xOf(p)*P+1+i*2+phase*2-fall*2.2, ry=S.yOf(p)*P-12+fall*20;
            pixel(ctx,rx,ry,1,2.2,'#dffeff');
            pixel(ctx,rx-.6,ry+1.8,1,1.6,'#9ee6f5');
            if(fall>.84){
              pixel(ctx,rx-1.5,ry+2.5,4,1,'#e6ffff99');
            }
          }
          ctx.globalAlpha=1;continue;
        }
        const age=(now-effect.at)/520,r=effect.size*P*.55, x=(S.xOf(effect.p)+.5)*P,y=(S.yOf(effect.p)+.5)*P;
        if(age<0||age>=1)continue;
        ctx.globalAlpha=1-age;
        if(effect.type==='thunder'){
          if(age<.28){
            ctx.globalAlpha=(.28-age)*1.4;
            circle(ctx,x,y,r*(.6+age*2),'#fff7cc');
            ctx.globalAlpha=1-age;
          }
          ctx.lineWidth=2.6;circle(ctx,x,y,r*(.45+age),'#ffdf78',true);
          if(age<.75){
            const bolt=()=>{ctx.beginPath();ctx.moveTo(x+15,y-77);ctx.lineTo(x+2,y-47);ctx.lineTo(x+8,y-39);ctx.lineTo(x-7,y-19);ctx.lineTo(x-2,y-17);ctx.lineTo(x,y);ctx.stroke();};
            ctx.lineWidth=4.2;ctx.strokeStyle='#9beeff88';bolt();
            ctx.lineWidth=1.8;ctx.strokeStyle='#ffffff';bolt();
          }
        }else{
          ctx.lineWidth=1.5;circle(ctx,x,y,r*(.45+age),'#ffe484',true);
          ctx.lineWidth=1;circle(ctx,x,y,r*(.28+age*.72),'#fff8cf',true);
        }
        ctx.globalAlpha=1;
      }
    }

    function pickTree(px,py){
      if(!world.tree)return false;
      if(S.treeAltarContains(world,tileAt(px,py)))return true;
      const point=atScreen(px,py),p=world.tree.p;
      const x=(point.x-S.xOf(p)-.5)*P,y=(point.y-S.yOf(p)-.7)*P;
      return y<=0 && y>=wonderFoot-wonderHeight && Math.abs(x)<=wonderWidth*.42;
    }

    function pickAnimal(px,py){
      const point=atScreen(px,py);
      let best=Math.max(.55,7/camera.scale),animal=null;
      for(const {a,x,y} of visibleAnimals.values()){
        const gap=Math.hypot(point.x-x,point.y-y+.16);
        if(a.hp>0 && gap<best){best=gap;animal=a;}
      }
      return animal;
    }

    function pick(px,py){
      const point=atScreen(px,py),threshold=Math.max(.57,8/camera.scale);let target=null,best=threshold;
      const home=tileAt(px,py);
      if(home>=0){
        const residents=visibleResidents.indoors.get(home)?.filter(unit=>unit.alive && unit.insideBuilding===home);
        if(residents?.length)return residents.find(unit=>selected?.kind==='unit' && selected.id===unit.id) ?? residents[0];
      }
      for(const [id,pose] of visibleResidents.poses){
        const gap=Math.hypot(pose.x+(pose.workSide??0)*3.35/P-point.x,
          pose.y+(pose.workSide ? .8/P : 0)-point.y);
        if(gap<best){target=S.personAt(world,id);best=gap;}
      }
      return target;
    }
  function face(canvas, card) {
    const ctx=canvas.getContext('2d');canvas.width=18;canvas.height=18;
    const skin=['#eac2a0','#dba985','#ca986e','#deb792','#f0c9a7'][card.portrait%5];
    const dark=['#392e28','#3d352b','#4d3829','#332d2b'][card.portrait%4];
    const cloth=['#786b54','#557a66','#4c696f','#7e674a','#8a6464'][card.portrait%5];
    pixel(ctx,0,0,18,18,'#38483c');pixel(ctx,13,2,5,1,'#898461');pixel(ctx,1,14,4,1,'#68745b');
    pixel(ctx,2,15,14,3,cloth);pixel(ctx,4,13,10,4,cloth);pixel(ctx,7,12,4,4,skin);
    pixel(ctx,4,4,10,9,dark);pixel(ctx,5,6,8,7,skin);pixel(ctx,6,11,6,3,skin);
    pixel(ctx,5,4,8,3,dark);pixel(ctx,6,3,5,2,dark);
    pixel(ctx,6,8,2,1,'#49382f');pixel(ctx,10,8,2,1,'#49382f');pixel(ctx,8,11,2,1,'#a66d56');
    if(card.sex==='女'){pixel(ctx,4,7,1,7,dark);pixel(ctx,13,7,1,7,dark);}
    if(card.tier>=2){pixel(ctx,7,3,4,1,rankColors[card.tier]);pixel(ctx,9,2,1,1,rankColors[card.tier]);}
    pixel(ctx,3,16,3,1,'#b59a6b');pixel(ctx,12,16,3,1,'#b59a6b');
  }

  function arenaArrow(ctx, x, y, angle, color = '#e7d4a7') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = '#382b24';
    ctx.fillRect(-8, -1, 12, 2);
    ctx.fillStyle = color;
    ctx.fillRect(-8, -1, 3, 2);
    ctx.fillRect(2, -2, 3, 4);
    ctx.restore();
  }

  function arenaUnit(ctx, unit, time) {
    const { hp, maxHp, card: { tier } } = unit;
    const fallen = time - unit.fallenAt;
    if (!hp && fallen >= .9) return;
    const x = Math.round(unit.x * arenaScale), y = Math.round(unit.y * arenaScale);
    const gait = unit.stride % 1;
    const hopping = hp && !unit.stun && Math.hypot(unit.vx, unit.vy) > 1;
    const lift = hopping ? Math.round(23 * gait * (1 - gait)) : 0;
    const color = unit.color ?? teamColors[unit.team];
    const core = unit.role === 'core';
    const elite = unit.role === 'elite';
    const rank = tier === 4 ? '#ffdc83' : tier === 3 ? '#d9aeff' : core ? '#ddedab' : elite ? '#b7e8ff' : color;
    const size = (tier === 4 ? 1.13 : core ? .98 : elite ? .8 : .63) * (unit.sizeScale ?? 1);
    const flash = time - unit.hitAt < .08;
    ctx.save();
    ctx.globalAlpha = hp ? 1 : 1 - fallen / .9;
    ctx.translate(x, y);
    ctx.scale(size,size);
    ctx.fillStyle = '#17261c7d';
    ctx.beginPath();
    ctx.ellipse(0, 2, tier === 4 ? 11 : 8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    if (hp && (core || elite)) {
      ctx.strokeStyle = rank;
      ctx.lineWidth = tier === 4 ? 1.8 : 1;
      ctx.beginPath();
      ctx.ellipse(0, 1, tier === 4 ? 11 + Math.sin(time * 4) : 8.5, tier === 4 ? 4.5 : 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(0, -lift);
    if (hp && unit.windupAt > time) ctx.translate(-unit.facing * 2,0);
    ctx.rotate(hp ? 0 : unit.facing * Math.min(1, fallen / .15) * 1.42);
    ctx.scale(unit.facing, 1);
    ctx.fillStyle = flash ? '#fff' : '#262a24';
    ctx.fillRect(-6, -19, 11, 8);
    ctx.fillRect(-7, -12, 13, 9);
    ctx.fillRect(-5, -5, 4, 5);
    ctx.fillRect(2, -5, 4, 5);
    if (tier === 4) {
      ctx.fillStyle = flash ? '#fff' : '#c09351';
      ctx.fillRect(-9, -12, 5, 10);
    }
    ctx.fillStyle = flash ? '#fff' : unit.role === 'worker' ? '#ba9a64' : color;
    ctx.fillRect(-5, -12, 9, 7);
    ctx.fillStyle = flash ? '#fff' : '#edd2a5';
    ctx.fillRect(-4, -18, 8, 5);
    ctx.fillStyle = flash ? '#fff' : rank;
    ctx.fillRect(-6, -20, 11, 3);
    ctx.fillRect(-6, -12, 3, 3);
    ctx.fillStyle = '#222b2a';
    if (!flash) ctx.fillRect(2, -16, 2, 1);
    ctx.fillStyle = '#40322a';
    if (unit.role === 'worker') {
      ctx.fillRect(7,-12,2,11);
      ctx.fillStyle = unit.resident.cargo > 0 ? '#e3b76c' : '#c0c3a5';
      ctx.fillRect(4,-15,unit.resident.cargo > 0 ? 10 : 7,4);
    } else if (unit.weapon === 'bow') {
      ctx.fillRect(7, -14, 2, 14);
      ctx.fillStyle = '#efba71';
      ctx.fillRect(8, -15, 3, 2);
      ctx.fillRect(11, -13, 2, 10);
      ctx.fillRect(8, -3, 3, 2);
    } else {
      ctx.fillRect(7, -11, 2, 10);
      ctx.fillStyle = '#e3e8d2';
      if (unit.weapon === 'hammer') ctx.fillRect(4, -16, 11, 5);
      else if (unit.weapon === 'spear') {
        ctx.fillRect(7, -21, 2, 11);
        ctx.fillRect(6, -20, 4, 4);
      } else {
        ctx.fillRect(7, -17, 3, 10);
        ctx.fillRect(5, -9, 7, 2);
      }
    }
    ctx.restore();
    const symbol = unit.abilities?.find(id => id !== 'brace');
    if (hp && symbol) {
      ctx.fillStyle = '#233029';
      ctx.fillRect(-7,-43-lift,14,13);
      ctx.strokeStyle = rank;
      ctx.lineWidth = 1;
      ctx.strokeRect(-7,-43-lift,14,13);
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = rank;
      ctx.fillText(arenaAbilities[symbol].symbol,0,-32-lift);
    } else if (hp && core) {
      ctx.fillStyle = rank;
      ctx.fillRect(-1.5,-30-lift,3,3);
    }
    if (hp && (unit.showHealth || hp < maxHp && (core || hp < maxHp * .55))) {
      ctx.fillStyle = '#252b20';
      ctx.fillRect(-7, -25 - lift, 14, 2);
      ctx.fillStyle = color;
      ctx.fillRect(-7, -25 - lift, Math.ceil(14 * hp / maxHp), 2);
    }
    if (hp && unit.stun) {
      ctx.fillStyle = '#ffe796';
      for (let i = 0; i < 3; i++) {
        const angle = time * 9 + i * Math.PI * 2 / 3;
        const px = Math.round(Math.cos(angle) * 9), py = (symbol ? -49 : -36) + Math.round(Math.sin(angle) * 3);
        ctx.fillRect(px - 2, py, 5, 1);
        ctx.fillRect(px, py - 2, 1, 5);
      }
    }
    ctx.restore();
  }

  function arenaRing(ctx, x, y, radius, color, line = 2) {
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.arc(x,y,Math.max(.1,radius),0,Math.PI * 2);
    ctx.stroke();
  }

  function arenaBuilding(ctx, building, time) {
    const { x, y, type, team, hp, maxHp, radius } = building;
    const px = Math.round(x * arenaScale), py = Math.round(y * arenaScale);
    const width = Math.round(radius * arenaScale);
    const color = building.color ?? teamColors[team];
    const fill = (left,top,w,h,ink) => pixel(ctx,px+left,py+top,w,h,ink);
    if (!hp) {
      fill(-width,-5,width*2,9,'#504c3a');
      fill(-width+2,-3,5,4,'#8d8064');
      fill(width-8,-4,6,4,'#716350');
      return;
    }
    if (type === 'palisade') {
      fill(-width-1,1,width*2+2,5,'#3f4532');
      for (let i=-width;i<width;i+=4) {
        fill(i,-10,3,14,'#826846');
        fill(i+1,-13,2,4,'#bf9865');
      }
      fill(-width,-4,width*2,2,color);
    } else if (['house','field'].includes(type)) {
      ctx.save();
      ctx.translate(px - 8,py - 12);
      ctx.scale(2,2);
      shapeBuilding(ctx,{ ...building,p:0 },color);
      ctx.restore();
    } else {
      const capital = type === 'capital', tower = type === 'cannon' || type === 'frost';
      const flash = time - building.hitAt < .08;
      fill(-width-3,0,width*2+6,7,'#263a2ab3');
      fill(-width,-13,width*2,18,flash ? '#e8e9d1' : '#70654c');
      fill(-width+2,-12,width*2-4,13,flash ? '#ffffff' : '#a48e69');
      fill(-width-1,-17,width*2+2,6,capital ? '#464f4c' : '#504e42');
      fill(-width+2,-16,width*2-4,2,color);
      fill(-3,-5,6,10,'#3a3e33');
      if (capital) {
        const wave = reducedMotion.matches ? 0 : Math.round(Math.sin(time * 5 + x) * 1.5);
        fill(-width,-26,10,14,'#777b69');
        fill(width-10,-26,10,14,'#777b69');
        fill(-width-2,-28,12,4,'#3d5147');
        fill(width-10,-28,12,4,'#3d5147');
        fill(-width-1,-30,3,2,'#5d7367');fill(-width+5,-30,3,2,'#5d7367');
        fill(width-9,-30,3,2,'#5d7367');fill(width-3,-30,3,2,'#5d7367');
        fill(-2,-36,2,17,'#e5cb9d');
        fill(0,-36,8,8,color);
        fill(7,-36+wave,6,7,color);
        fill(0,-36,8,2,'rgba(255,255,255,.28)');
      } else if (tower) {
        fill(-6,-23,12,10,type === 'frost' ? '#a7e8ea' : '#495452');
        if (type === 'cannon') {
          fill(team ? -16 : 4,-23,12,5,'#283b40');
          fill(team ? -16 : 13,-24,3,7,'#c3ab84');
        } else {
          fill(-3,-26,6,11,'#defff9');
          fill(-1,-29,2,5,'#d7fffe');
        }
      } else {
        fill(-width + 1,-20,width * 2 - 2,4,type === 'depot' ? '#caac78' : color);
      }
    }
    if (hp < maxHp) {
      fill(-width,8,width*2,3,'#25362e');
      fill(-width,8,width*2*hp/maxHp,3,color);
    }
  }

  function worldArrow(ctx,x,y,angle,critical=false) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    pixel(ctx,-3.35,-.25,4.65,.5,'#573b29');
    pixel(ctx,-3.6,-.7,.85,1.4,'#f1f2e7');
    pixel(ctx,-2.75,-.45,.5,.9,'#d2dedb');
    ctx.fillStyle=critical?'#ffe69a':'#d2e6ee';
    ctx.beginPath();ctx.moveTo(.65,-.75);ctx.lineTo(2.4,0);ctx.lineTo(.65,.75);ctx.closePath();ctx.fill();
    pixel(ctx,.9,-.25,.9,.5,'#ffffff');
    ctx.restore();
  }

  function drawGroundArrows(ctx,effects,clock) {
    for(const effect of effects){
      if(effect.type!=='arrowEnd')continue;
      const age=clock-effect.time;
      const flight=effect.blocked?Math.min(1,age/.18):0;
      const hop=effect.blocked?3.5*4*flight*(1-flight):0;
      const dx=Math.cos(effect.angle),dy=Math.sin(effect.angle);
      const x=effect.x*P+dx*3.5*flight, y=effect.y*P+2+dy*3.5*flight;
      const settle=Math.atan2(Math.max(.35,.72+dy*.35),dx);
      const wobble=age<.18 ? .33*Math.exp(-age*25)*Math.sin(age*84) : 0;
      const angle=effect.blocked?effect.angle+flight*Math.PI*2:settle+wobble;
      ctx.save();
      ctx.globalAlpha=.94*(1-Math.max(0,(age-2.8)/(effect.life-2.8)));
      const pivot=effect.blocked?0:2.2;
      worldArrow(ctx,x-Math.cos(angle)*pivot,y-hop-Math.sin(angle)*pivot,angle,effect.critical);
      const dustAge=age-(effect.blocked ? .18 : 0);
      if(dustAge>=0 && dustAge<.18){
        const part=dustAge/.18;
        ctx.globalAlpha=.75*(1-part);
        for(let i=0;i<3;i++){
          const sx=x+(i-1)*(1+part*3);
          const sy=y-(2.6+i%2)*part+2.4*part*part;
          pixel(ctx,half(sx),half(sy),.65,.5,i===1?'#ebd3a5':'#ad9872');
        }
      }
      ctx.restore();
    }
  }

  function drawBattleShots(ctx,arrows,shells,frameAge) {
    for(const arrow of arrows){
      const len=Math.max(.3,arrow.length);
      const distance=Math.min(arrow.length,arrow.traveled+arrow.speed*frameAge);
      const arcH=Math.max(3.5,Math.min(14,len*1.45));
      const height=t=>2.5*(1-t)+4*arcH*t*(1-t);
      const t=distance/len;
      const dhdt=-2.5+4*arcH*(1-2*t);
      const vx=arrow.dx*len*P,vy=arrow.dy*len*P-dhdt;
      const gx=(arrow.x+arrow.dx*(distance-arrow.traveled))*P;
      const gy=(arrow.y+arrow.dy*(distance-arrow.traveled))*P;
      pixel(ctx,half(gx-1.25),half(gy+2),2.5,.65,'#14261c64');
      const tipY=gy+1.5-height(t);
      const trail=Math.min(distance,.9);
      if(trail>.05){
        ctx.save();
        const tailX=gx-arrow.dx*trail*P;
        const tailY=gy-arrow.dy*trail*P+1.5-height((distance-trail)/len);
        const ink=ctx.createLinearGradient(tailX,tailY,gx,tipY);
        ink.addColorStop(0,'#fff1be00');
        ink.addColorStop(.55,'#fff1be78');
        ink.addColorStop(1,'#ffffffeb');
        ctx.strokeStyle=ink;
        ctx.lineWidth=.65;
        ctx.beginPath();
        ctx.moveTo(tailX,tailY);
        for(let i=1;i<5;i++){
          const back=trail*(1-i/5);
          ctx.lineTo(gx-arrow.dx*back*P,gy-arrow.dy*back*P+1.5-height((distance-back)/len));
        }
        ctx.lineTo(gx,tipY);
        ctx.stroke();
        ctx.restore();
      }
      worldArrow(ctx,gx,tipY,Math.atan2(vy,vx));
    }
    for (const shell of shells) {
      const t = shell.progress;
      const gx = (shell.source.x + (shell.x - shell.source.x) * t) * P;
      const gy = (shell.source.y + (shell.y - shell.source.y) * t) * P;
      const height = 30 * t * (1 - t) + 4 * (1 - t);
      pixel(ctx, half(gx - 1.5), half(gy + 1.5), 3, 1, '#14261c46');
      pixel(ctx, half(gx - 1.5), half(gy - height - 1.5), 3, 3, '#2b3130');
      pixel(ctx, half(gx - .5), half(gy - height - 1), 1.5, 1, '#ffea94');
      pixel(ctx, half(gx), half(gy - height - .5), 1, 1, '#e87d3e');
    }
  }

  function drawBattleAfterimages(ctx,view,effects,time,alpha) {
    if(reducedMotion.matches)return;
    const moves=effects.filter(event=>['dodge','dash','backstep'].includes(event.type));
    if(!moves.length)return;
    const actors=new Map(view.units.map(unit=>[unit.key,unit]));
    for(const event of moves){
      const {unit,x,y}=event;
      const part=(time-event.time)/event.life;
      const actor=actors.get(unit.key) ?? unit;
      const endX=actor.beforeX+(actor.x-actor.beforeX)*alpha;
      const endY=actor.beforeY+(actor.y-actor.beforeY)*alpha;
      const color=unit.faction<0?'#e29a7b':tribeColor(unit.faction,world);
      const facing=unit.facing<0?-1:1;
      ctx.save();
      for(let i=0;i<2;i++){
        const blend=i*.43;
        const ghostX=(x+(endX-x)*blend)*P, ghostY=(y+(endY-y)*blend)*P;
        if(Math.hypot(endX*P-ghostX,endY*P-ghostY)<1.5)continue;
        ctx.globalAlpha=(1-part)*(i===0 ? .27 : .18);
        drawResident(ctx,ghostX-4,ghostY-4,color,{facing,animate:false,shadow:false});
      }
      ctx.globalAlpha=.7*(1-part);
      for(let i=0;i<4;i++){
        const spread=(i-1.5)*(1+part*2.5);
        pixel(ctx,half(x*P+spread),half(y*P+3-part*(1.5+i%2)),.75,.5,'#ddc59b');
      }
      ctx.restore();
    }
  }

  function drawSlashCrescent(ctx,x,y,angle,progress) {
    const sign=Math.cos(angle)<0?-1:1;
    const sweep=Math.min(1,progress/.46);
    const lead=angle+sign*(-1.35+2.55*sweep);
    const span=.4+1.35*sweep;
    const radius=4.7+progress*2.1;
    const at=(r,t)=>{
      const theta=lead-sign*span*t;
      ctx.lineTo(x+Math.cos(theta)*r,y+Math.sin(theta)*r);
    };
    for(let layer=0;layer<2;layer++){
      ctx.globalAlpha=(1-progress)*(layer ? .95 : .74);
      ctx.fillStyle=layer?'#ffffff':'#ffe4a0';
      const outer=radius-(layer ? .28 : 0);
      const width=layer?1:2.15;
      ctx.beginPath();
      for(let i=0;i<=12;i++)at(outer,i/12);
      for(let i=12;i>=0;i--){
        const t=i/12;
        at(outer-width*Math.sin(t*Math.PI)*(1.22-t*.44),t);
      }
      ctx.closePath();ctx.fill();
    }
  }

  function drawBattleEffects(ctx,effects,clock) {
    for (const effect of effects) {
      const { type, unit, time, life } = effect;
      const age = clock - time, progress = Math.max(0, Math.min(1, age / Math.max(.01, life))), fade = 1 - progress;
      const x = effect.x * P, y = effect.y * P;
      ctx.save();
      if (['sweep','explosion','summon','dismiss','reinforce','built','foundation','demolish','cannonFire'].includes(type)) {
        const color = type === 'sweep' ? '#ffe29c' : ['explosion','demolish','cannonFire'].includes(type) ? '#ffab66' : '#9cf4ef';
        const reach = (effect.radius ?? (type === 'summon' ? 2.6 : 1.6)) * P;
        const radius = reach * (.28 + progress * .72);
        ctx.globalAlpha = fade * .82;
        arenaRing(ctx, x, y, radius, color, type === 'sweep' ? 2 : 1.2);
        if (type === 'sweep' || type === 'explosion' || type === 'summon') {
          arenaRing(ctx, x, y, radius * .7, '#ffffff', .8);
          for (let i = 0; i < 6; i++) {
            const ang = (i / 6) * Math.PI * 2 + age * 2;
            pixel(ctx, half(x + Math.cos(ang) * radius), half(y + Math.sin(ang) * radius), 1, 1, color);
          }
        }
      } else if(type==='slash'){
        const angle=effect.angle;
        if(unit?.weapon==='spear'){
          ctx.globalAlpha=fade;
          ctx.translate(x,y+.5);ctx.rotate(angle);
          const tip=5+progress*6;
          ctx.fillStyle='#bbebfa';
          ctx.beginPath();ctx.moveTo(tip-6,-.3);ctx.lineTo(tip-2.1,-1.15);
          ctx.lineTo(tip,0);ctx.lineTo(tip-2.1,1.15);ctx.lineTo(tip-6,.3);
          ctx.closePath();ctx.fill();
          ctx.fillStyle='#ffffff';
          ctx.beginPath();ctx.moveTo(tip-4.4,0);ctx.lineTo(tip-1.8,-.42);
          ctx.lineTo(tip-.2,0);ctx.lineTo(tip-1.8,.42);ctx.closePath();ctx.fill();
          for(let i=0;i<3;i++){
            const side=i-1;
            pixel(ctx,tip-4+i*.9+progress*(2+i),side*(1.2+2*progress),1,.5,i===1?'#ffffff':'#b8e9ff');
          }
        }else if(unit?.weapon==='hammer'){
          const impactAge=age-.06;
          if(impactAge>=0){
            const part=impactAge/(life-.06), r=1.7+part*5;
            const hx=effect.targetX*P, hy=effect.targetY*P+2.8;
            ctx.globalAlpha=(1-part)*.9;
            ctx.strokeStyle='#ffdc91';ctx.lineWidth=.8;
            ctx.beginPath();ctx.ellipse(hx,hy,r,r*.55,0,0,Math.PI*2);ctx.stroke();
            if(impactAge<1/60){
              pixel(ctx,hx-2,hy-.5,4,1,'#ffe59f');
              pixel(ctx,hx-.5,hy-1.5,1,2.5,'#ffffff');
            }
            for(let i=0;i<6;i++){
              const a=i*Math.PI/3+.38, dist=1.1+part*(3+i%3);
              const sx=hx+Math.cos(a)*dist, sy=hy+Math.sin(a)*dist*.5-4*part*(1-part)*(2+i%3*.5);
              pixel(ctx,half(sx),half(sy),i%2 ? .75 : 1,.75,i%2?'#e9c484':'#9a7954');
            }
          }
        }else{
          drawSlashCrescent(ctx,x,y+.5,angle,progress);
        }
      }else if(type==='hit'){
        const angle=Math.atan2(effect.dy ?? 0,effect.dx ?? 1);
        const cy=y+.2, outer=effect.critical?'#ffdc62':'#ff9856';
        if(age<.09){
          ctx.save();
          ctx.globalAlpha=1-age/.09;
          ctx.translate(x,cy);ctx.rotate(angle+Math.PI*.25);
          const length=effect.critical?3.35:2.65;
          pixel(ctx,-length,-.52,length*2,1.04,outer);
          pixel(ctx,-.52,-length,1.04,length*2,outer);
          pixel(ctx,-length*.72,-.24,length*1.44,.48,'#ffffff');
          pixel(ctx,-.24,-length*.72,.48,length*1.44,'#ffffff');
          ctx.restore();
        }
        ctx.globalAlpha=fade;
        const count=effect.critical?10:8;
        for(let i=0;i<count;i++){
          const spread=angle+(i/(count-1)-.5)*2.8;
          const speed=14+i%4*4;
          const sx=x+Math.cos(spread)*speed*age;
          const sy=cy+(Math.sin(spread)*speed*.65-(10+i%3*4))*age+82*age*age;
          const ink=i%3===0?outer:i%2?'#d74b42':'#932d2a';
          pixel(ctx,half(sx),half(sy),i%3===0 ? .65 : .9,.65,ink);
        }
      }else if(type==='block'||type==='parry'){
        const a=Math.atan2(-(effect.dy ?? 0),-(effect.dx ?? 1));
        const sx=x+Math.cos(a)*2.2, sy=y+Math.sin(a)*2.2+.5;
        ctx.globalAlpha=fade;
        ctx.strokeStyle='#99eef7';ctx.lineWidth=1.35;
        ctx.beginPath();ctx.arc(x,y+.5,3.35+progress*1.7,a-1,a+1);ctx.stroke();
        ctx.strokeStyle='#ffffff';ctx.lineWidth=.65;
        ctx.beginPath();ctx.arc(x,y+.5,3.5+progress*1.7,a-.65,a+.65);ctx.stroke();
        for(let i=0;i<4;i++){
          const spread=a+(i-1.5)*.61, dist=1.2+progress*(4+i%2);
          pixel(ctx,half(sx+Math.cos(spread)*dist),half(sy+Math.sin(spread)*dist),.75,.65,i%2?'#ffffff':'#a7eced');
        }
        if(type==='parry')arenaRing(ctx,sx,sy,1.65+progress*4.5,'#d4ffff',.7);
      }else if(type==='shot'){
        ctx.translate(x,y-.65);ctx.rotate(effect.angle);
        ctx.globalAlpha=fade;
        ctx.strokeStyle='#fff9e3';ctx.lineWidth=.67;
        const cx=2.3+progress*3;
        ctx.beginPath();ctx.moveTo(cx-1,-1.8);ctx.quadraticCurveTo(cx+1.7,0,cx-1,1.8);ctx.stroke();
        pixel(ctx,cx+.6+progress,-1.1-progress,.7,.5,'#ffffff');
        pixel(ctx,cx+1+2*progress,.6+progress,.65,.55,'#ffedbe');
      }
      ctx.restore();
    }
  }


    function render(options){
      ({ selected,following,showBounds,mapLayer,hover,selectedCard,attackPicker,speed,accumulator,activeBrush,grab,skyEffects }=options);
      drawWorld(options.now);
    }
    return { setWorld,resize,fit,focus,zoom,atScreen,tileAt,clampCamera,camera,render,pick,pickAnimal,pickTree,face };
  }
  root.ShanheView={ create,tribeColor,rankColors };
})(globalThis);
