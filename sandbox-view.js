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
  const ocean='#25546e';
  const clouds=[
    {x:36,y:88,w:117,rate:9},{x:439,y:151,w:146,rate:11},{x:868,y:270,w:126,rate:10},
    {x:181,y:456,w:164,rate:8},{x:646,y:577,w:121,rate:13},{x:1085,y:735,w:150,rate:10}
  ];
  const teamColors=S.realmColors;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const tribeColor=(id,world)=>S.realmColors[S.realmColorIndex(world,id)];
  // Fictional heraldry: stable realm identity, never ethnicity, dynasty or faction strength.
  const realmMarks=[
    ['001100','011110','011110','001100'], // lozenge
    ['001100','001100','111111','001100'], // pillar
    ['010010','011110','001100','011110'], // crown
    ['100001','010010','001100','011110'], // wings
    ['001000','011100','111110','001000'], // summit
    ['000000','110011','011110','000000'], // river
    ['011110','110011','110011','011110'], // ring
    ['100001','011110','011110','100001']  // four corners
  ];
  function realmMark(world,id){
    if(!Number.isInteger(id)||!world?.tribes?.[id])return null;
    return realmMarks[((id+(world.seed|0))%realmMarks.length+realmMarks.length)%realmMarks.length];
  }
  const markInk='#34454b';
  function paintRealmMark(draw,rows,x,y){
    if(!rows)return;
    for(let j=0;j<rows.length;j++){
      for(let i=0;i<rows[j].length;){
        if(rows[j][i]!=='1'){i++;continue;}
        let end=i+1;while(rows[j][end]==='1')end++;
        draw(x+i,y+j,end-i,1,markInk);i=end;
      }
    }
  }
  const campLabel=camp=>camp.formed ? camp.name+'国':camp.name+'营地';
  const combatEffectLife={slash:.24,windup:.25,hit:.28,structureHit:.36,vesselHit:.36,vesselSink:.78,parry:.32,block:.28,dodge:.32,arrowEnd:3.6,death:.9,dash:.20,backstep:.20,shot:.18,
    sweep:.47,summon:.78,dismiss:.4,explosion:.52,cannonFire:.3,built:.55,demolish:1.2,reinforce:.54,foundation:.5,bannerCast:.65,bannerGuard:.36,lineBreak:.58,spiritChant:.42,spiritCast:.62,spiritBirth:.82,spiritFizzle:.35,spiritDismiss:.72,recruitDismiss:.36};

  function create(canvas,minimap){
    const context=canvas.getContext('2d',{ alpha:false });
    const viewport={width:0,height:0,ratio:1};
    const camera={ x:WIDTH/2,y:HEIGHT/2,scale:1,fit:1 };
    let world, terrain, terrainDetails, borders, ownership, borderRevision='', kingdomLabels=[];
    let spiritVisualClock=0,spiritVisualLast=null;const spiritSeen=new WeakMap();
    let lineBreakSeen=new WeakSet();const lineBreakFx=new Map();
    let impactSeen=new WeakSet();const impactFx=new Map();
    let contactImpactSeen=new WeakSet(),contactImpactCaptured=new WeakSet();const contactImpactFx=new Map(); let footworkSeen=new WeakSet();const footworkFx=new Map();
    let granaryClock=0,granaryLast=null,granarySeen=new WeakMap();
    let miniGround,miniTiles,miniBorders,miniOwners;
    let wonderSprite,dormantWonderSprite,foregroundSprite,dockApertureSprite,sinkingSprite;
    const miniPalette=['#142c3b','#688c84','#5d7953','#334e3c','#89847d','#a4946c','#738459','#376172','#797963'];
    const shore=new Map(),shoreBuckets=new Map(),felling=new Map(),treeArt=new Map(),smoothPos=new Map();
    let wakes=new WeakMap(),wakeSeen=new WeakMap();
    let bubbles=new WeakMap(),sceneVisualMs=0,sceneVisualLast=null,sceneVisualRunning=false;
    let fireActionSeen=new WeakSet();const fireActionFx=new Map();
    let careActionSeen=new WeakSet();const careActionFx=new Map();
    let regimentFlagSeen=0;const regimentFlags=new Map();
    let shallowFish=[],fishTerrainRevision=null;
    let lastPoseTime=null;
    let visibleAnimals=new Map();
    const visibleBoats=new Map(),visibleRecruits=new Map(),visibleRaiders=new Map(),visibleMooredBadges=[];
    let deliverySeen=new WeakSet(),deliveryClock=0,deliveryLast=null;
    const deliveryVisuals=new Map();
    let visibleStructures=[],visiblePaintOrder={unit:new Map(),animal:new Map(),boat:new Map(),recruit:new Map(),raider:new Map()};
    const visibleTrees=[],visibleMountains=[],treeHitAlpha=new WeakMap();
    let structureMask=null,boatMask=null,residentMask=null;
    let visibleResidents={ world:null,poses:new Map(),indoors:new Map() };
    // Snapshot on first visible gate of each nation per rendered frame.
    const gateVisualStates=new Map();
    let selected,watchedSiege,watchedBoatId,watchedRaid,contactFocus,following,showBounds,mapLayer='kingdom',hover,selectedCard,attackPicker,speed,accumulator,activeBrush,grab,skyEffects;
  function pixel(ctx, x, y, w, h, color) {
    ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
  }

  // The anchor is the trunk's contact point. Only the sprite rotates: the ground shadow stays put.
  const treeX=p=>(S.xOf(p)+.5)*P + (S.hash(p*373+17)-.5)*1.9;
  const treeY=p=>(S.yOf(p)+1)*P-.75+(S.hash(p*617+53)-.5)*.65;
  const treeVariant=p=>{
    const x=S.xOf(p),y=S.yOf(p);
    return Math.min(2,Math.floor((.63*S.hash(world.seed+Math.floor(x/5)*1619+Math.floor(y/5)*7237)+.37*S.hash(p*1193+world.seed))*3));
  };
  // Three broadleaf silhouettes and a pine, drawn as distinct canopy masses.
  const crowns=[
    {
      trunk:17, rows:[
      '.....5665.....','...4566545....','..455443454...','.45554433455..',
      '.454443344454.','34653335554442','35543255544332','25433345433223',
      '2443323443322.','.33322333322..','..223.22322...','...2...22.....'], drift:-1
    },
    {
      trunk:22, rows:[
      '......565......','.....56554.....','....4564544....','...455344544...',
      '..44554443444..','..455443334443.','.4554434654433.','345443456444332',
      '344332454443322','344332444333222','.3332333332222.','..222..232222..',
      '...2....222....','....2....2.....'], drift:1
    },
    {
      trunk:13, rows:[
      '....566....555....','..456655..45544...','.455443444554443..',
      '34444334455443332.','344333454443333322','243334444333332222',
      '.3332333323332222.','..222222..222222..','...22......222....'], drift:0
    },
    {
      trunk:23, rows:[
      '......6......','......54.....','.....554.....','.....5443....','....55443....',
      '...5554432...','..555443332..','.....543.....','....55443....','...5554433...',
      '..555443322..','.55544433322.','.....5432....','...5544432...','..555444332..',
      '.55544433322.','4554443333222','....2222.....'], drift:0
    }
  ];
  const foliage=[
    ['#213d39','#2c4c40','#3a674e','#558557','#7da46a','#a7bb80'],
    ['#283e32','#3a563d','#526d46','#70864b','#96a85f','#bec17d'],
    ['#233d39','#355348','#437463','#629279','#84ad87','#b1c390']
  ];
  const workOffset=id=>(id*137)%1000;
  const workPhaseAt=(now,id,tool='axe')=>((now+workOffset(id))/(tool==='rod'?1540:tool==='hammer'?475:tool==='sickle'?515:tool==='pick'?540:555))%1;
  function treeStage(p) {
    const map=world.map;
    if(map.tiles[p]!==T.forest || map.road[p] || map.burnt?.[p] || S.treeAltarContains(world,p))return -1;
    const stage=map.treeStage?.[p] ?? 0;
    if(stage===1 || stage===2)return stage;
    if(map.resource[p]===S.RESOURCE.wood)return map.stock[p]>=.65?0:1;
    return -1;
  }

  function treeSprite(variant,stage,size) {
    const key=stage*64+size*4+variant;
    if(treeArt.has(key))return treeArt.get(key);
    const canvas=document.createElement('canvas');
    canvas.width=treeSpriteWidth;canvas.height=treeSpriteHeight;
    const g=canvas.getContext('2d');
    g.translate(treeOriginX,treeOriginY);
    const shape=size%3;
    const lift=1;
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
      const spec=crowns[size%4], color=foliage[variant];
      const h=spec.trunk+(size>=4?1:0),wid=spec.rows[0].length;
      const ox=-Math.floor(wid/2)+spec.drift;
      // Forks remain visible through canopy gaps; outer edges use colored shade.
      m(-1,-h*.65,2.5,h*.65,'#51463b');
      m(-1,-h*.59,1,h*.56,'#95774f');
      m(-2,-2,4.5,1,'#6c583e');m(-2.5,-1,6,1,'#4d4c39');
      if(size%4!==3){
        m(-3,-9,2,1.5,'#8a6d4b');m(-4,-10.5,1.5,1.5,'#65533e');
        m(1,-10,2,2,'#4c4538');m(2,-11.5,2.5,1.5,'#695139');
      }
      spec.rows.forEach((row,i)=>{
        let start=0;
        for(let col=1;col<=row.length;col++)if(row[col]!==row[start]){
          if(row[start]!=='.')m(ox+start,-h+i,col-start,1,color[Number(row[start])-1]);
          start=col;
        }
      });
    }
    treeArt.set(key,canvas);
    return canvas;
  }
  // A pixel stepped aperture, cut only into an actual foreground tree sprite.
  function treeAperture(ctx,focus,r,bands){
    const radius=r+(focus.extraX??0);
    for(const [start,end,offset] of bands)
      ctx.rect(focus.x-radius+offset,focus.y+start,2*(radius-offset),end-start);
  }
  const apertureOutside=[[-2,-.5,2],[-.5,1,1],[1,7.5,0],[7.5,9,1],[9,10,2]];
  const apertureInside=[[-.5,1,1],[1,7.5,0],[7.5,8.5,1]];
  function foregroundAperture(ctx,sprite,x,y,focus){
    ctx.save();
    ctx.beginPath();ctx.rect(x,y,sprite.width,sprite.height);treeAperture(ctx,focus,5,apertureOutside);
    ctx.clip('evenodd');ctx.drawImage(sprite,x,y);ctx.restore();
    ctx.save();
    ctx.beginPath();treeAperture(ctx,focus,5,apertureOutside);treeAperture(ctx,focus,4,apertureInside);
    ctx.clip('evenodd');ctx.globalAlpha*=.63;ctx.drawImage(sprite,x,y);ctx.restore();
    ctx.save();
    ctx.beginPath();treeAperture(ctx,focus,4,apertureInside);
    ctx.clip();ctx.globalAlpha*=.27;ctx.drawImage(sprite,x,y);ctx.restore();
  }

  function tree(ctx,p,stage,phase=null,angle=0,shadow=true,focus=null,recordHit=false) {
    const bx=half(treeX(p)),by=half(treeY(p));
    const size=Math.floor(S.hash(p*919+89)*8);
    const sprite=treeSprite(treeVariant(p),stage,size);
    if(shadow){
      const w=stage===0?[8.5,10,11.5,7][size%4]:4.5;
      if(stage===0){
        pixel(ctx,half(bx-2+w*.02),half(by-.5),half(w*1.06),2,'#243c3447');
        pixel(ctx,half(bx+.5),half(by+1.5),half(w*.76),1,'#263f353c');
        pixel(ctx,half(bx+1.5),half(by+2.5),half(w*.49),1,'#2f46342a');
      }
      pixel(ctx,half(bx-w*.34),half(by-1),w,2,'#263b3162');
      pixel(ctx,half(bx-w*.17),half(by+1),half(w*.64),1,'#2d403548');
    }
    const struck=phase!=null && phase>=.57 && phase<.93;
    const age=struck?(phase-.57)/.36:0;
    const shift=struck?Math.sin(age*Math.PI*4)*(1-age):0;
    let hit=null;
    if(angle){
      ctx.save();ctx.translate(bx,by);ctx.rotate(angle);
      ctx.drawImage(sprite,-treeOriginX,-treeOriginY);ctx.restore();
    }else{
      const x=bx+shift-treeOriginX,y=by-treeOriginY;
      const crownReach=stage===0?crowns[size%4].rows[0].length/2+3:3;
      const height=stage===0?crowns[size%4].trunk+1:stage===2?9:3.5;
      const aperture=focus&&Math.abs(focus.x-bx-shift)<crownReach+5+(focus.extraX??0)&&
         focus.y+10>by-height&&focus.y-2<by+.5;
      if(aperture)foregroundAperture(ctx,sprite,x,y,focus);
      else ctx.drawImage(sprite,x,y);
      // Only the living/static tree draw records hit geometry; shadows,
      // falling sprites, axe chips and other effects cannot become a target.
      if(recordHit)hit={p,stage,sprite,x,y,focus:aperture?{...focus}:null};
    }
    if(struck)for(let i=0;i<1+(p%2);i++){
      const dir=i?1:-1;
      pixel(ctx,bx+dir*(1.2+3.4*age),by-2-3*Math.sin(age*Math.PI),.7,.65,i?'#e7bc80':'#ac794d');
    }
    return hit;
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
    const {owner,occupied,required,fighting,paused,contested}=S.treeReport(world,0);
    const ratio=Math.min(1,Math.max(0,occupied/required));
    const phase=paused?'争夺暂停':contested?(fighting>0?'交战·冻结':'对峙·冻结'):owner?'独占中':'待占领';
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
    return {x:x+width/2,y:y+height/2,w:width,h:height};
  }



  // Pixel cleanup pass over the Blender pavilion design. Projected volumes are kept,
  // but silhouette, eaves and masonry are redrawn on a symmetric integer grid.
  // Use one cached sprite per tier; the flag and entry light remain separate.
  const hallSprites=new Map();
  function hallSprite(tier,capital){
    const key=(capital?'seat':'hall')+tier;
    if(hallSprites.has(key))return hallSprites.get(key);
    const canvas=document.createElement('canvas');
    const w=canvas.width=(capital?36:28)+tier*2;
    const h=canvas.height=capital?34:29, g=canvas.getContext('2d'),cx=w/2;
    const m=(x,y,w,h,c)=>pixel(g,x,y,w,h,c);
    const center=(y,w,h,c)=>m(cx-w/2,y,w,h,c);
    const roofInk=capital?['#314745','#486b62','#64887b','#94ae93','#d1ba83']:
      tier===0?['#344b55','#4d6776','#658595','#9ab1b6','#b6c4bb']:
      tier===1?['#423c52','#63566b','#7b6c82','#a798a6','#ceae8a']:
               ['#314745','#456b62','#62867c','#8cae9d','#c1c6a1'];
    const dark='#62473d', pillar='#aa694e', light='#d19672';
    function roof(mid,y,width,depth){
      const [eave,shade,face,rim,top]=roofInk;
      const left=mid-width/2,right=mid+width/2;
      for(let row=0;row<depth;row++){
        const inset=row===depth-1?0:Math.max(0,Math.ceil((depth-1-row)*.74));
        const a=left+inset,z=right-inset;
        if(z<a+1)continue;
        m(a,y+row,z-a,1,row===depth-1?eave:row<2?rim:face);
        if(row>1&&row<depth-1){
          m(z-Math.min(3,z-a),y+row,Math.min(3,z-a),1,shade);
          for(let xx=a+1+(row%2);xx<z-1;xx+=3)m(xx,y+row,1,1,row%3===0?rim:shade);
        }
      }
      const ridge=width-2*Math.ceil((depth-1)*.74);
      m(mid-ridge/2,y-1,ridge,1,top);m(left,y+depth-2,2,1,rim);
      m(right-2,y+depth-2,2,1,face);
      m(left+1,y+depth,width-2,1,eave);
    }
    // Plinth, masonry seam, centered stair; silhouettes share a common ground contact.
    const baseY=h-8,plane=w-4;
    center(baseY,plane,5,'#6b665b');center(baseY,plane-2,1,'#e1d2b1');
    center(baseY+1,plane-2,2,'#b3a791');center(baseY+3,plane-2,1,'#958b78');
    for(let q=3;q<w-2;q+=4)m(q,baseY+1,1,2,'#989077');
    for(let i=0;i<4;i++)center(baseY+3+i,7+i*2,1,i%2===0?'#d4c6a8':'#a4957d');
    const facade=capital?13:12;
    center(facade,w-8,baseY-facade,dark);
    center(facade+1,w-12,baseY-facade-2,'#805e52');
    const post=(x,y,span)=>{m(x,y,2,span,pillar);m(x,y,1,span-1,light);m(x-1,y+span-1,4,1,'#9d9078');};
    for(const off of [4, Math.floor(w*.29)])for(const side of [-1,1])post(cx+side*off-1,facade+3,baseY-facade-3);
    center(baseY-6,6,6,'#352c2d');center(baseY-7,8,1,'#d5ab71');
    for(const off of [7,capital?12:10])for(const side of [-1,1]){
      const at=cx+side*off-1;
      m(at,baseY-5,2,3,'#3d3432');m(at,baseY-5,1,2,'#ca9b67');
    }
    if(capital){
      for(const side of [-1,1]){
        const at=cx+side*13;
        m(at-3,8,6,7,'#86534a');m(at-2,9,4,2,'#b97e60');m(at-1,9,2,2,'#675050');
        roof(at,3,11,5);
      }
    }
    roof(cx,capital?10:8,w,7);
    center(capital?8:6,14,3,'#634a3e');center(capital?8:6,12,1,'#ad7454');
    roof(cx,2,capital?24+tier*2:18+tier*2,6);
    for(const d of [-6,6])m(cx+d,1,1,1,'#d7b585');
    hallSprites.set(key,canvas);return canvas;
  }
  function paintHall(ctx,b,color,now,occupied,drawDamage,mark=null){
    const capital=b.type==='capital';
    const tier=Math.min(2,Math.max(0,(b.tier??1)-1)),sprite=hallSprite(tier,capital);
    const px=S.xOf(b.p)*P+P/2,py=S.yOf(b.p)*P;
    const w=sprite.width, top=py+8-sprite.height;
    const m=(x,y,w,h,c)=>pixel(ctx,px+x,py+y,w,h,c);
    m(-w/2+2,5,w-4,3,'#1c2c2a45');m(-w/2+4,8,w-8,1,'#18262430');
    ctx.drawImage(sprite,px-w/2,top);
    if(occupied){m(-1,1,2,1,'#ad6d43');m(-1,2,2,1,'#e2b478');}
    const sway=!reducedMotion.matches&&Math.sin(now/222+b.p)>.15?.5:0;
    const at=capital?12:7,y=top-py-2;
    m(at,y,1,7,'#9e825f');m(at,y,.5,7,'#d8c18d');
    if(mark){
      m(at+1,y,6,4,color);m(at+7,y+.5+sway,1.5,3,color);
      paintRealmMark(m,mark,at+1,y);
      m(at+1,y-.5,6,.5,'#f8e0ab');m(at+1,y+4,6,.5,'#433d39');
    }else{m(at+1,y+.5,4,2.5,color);m(at+4,y+.5+sway,2,2,color);m(at+1.5,y,3,.5,'#f8e0ab');}
    if(drawDamage)drawDamage(4-w*.5,top-py,w);
    return true;
  }

  // Projection of roofs and structures onto the same down-right light plane as tree shadows.
  // Ground pass only: never paint over a resident, a wall, or the water beyond a quay.
  const CAST_PROFILE={
    house:[12,7,4],hall:[24,11,6],capital:[30,13,7],watchtower:[9,13,6],
    workshop:[12,7,4],forge:[12,7,4],granary:[13,8,4],windmill:[9,11,6],
    barracks:[21,8,4],frost:[14,13,5],mine:[9,6,3],quarry:[11,5,3],dock:[13,6,3],tent:[8,4,3],ruin:[9,3,3]
  };
  let castKey='',castRuns=[],castMap=null,castRevision=null;
  const castTerrain=new Map();
  // A changed berry, ore stock or dry ground tint does not change a roof's
  // projection. Only the actual water/dry classification inside the
  // current projection footprint affects the cached raster.
  function castTerrainChanged(map,dirty=null){
    if(map!==castMap)return true;
    if(dirty){
      for(const p of dirty)if(castTerrain.has(p)&&castTerrain.get(p)!==S.isWater(map.tiles[p]))return true;
    }else{
      for(const [p,wet] of castTerrain)if(wet!==S.isWater(map.tiles[p]))return true;
    }
    return false;
  }
  function settlementShadows(ctx,paint){
    const z=camera.scale,tiles=world.map.tiles;
    if(z<4)return;
    const buildings=paint.filter(e=>e.kind==='building'&&Object.hasOwn(CAST_PROFILE,e.building.ruin?'ruin':e.building.type));
    const key=buildings.map(e=>e.p+'-'+e.building.type+'-'+(e.building.tier??1)+'-'+(e.building.ruin?1:0)).join(';');
    if(castMap!==world.map||
        castRevision!==world.map.revision&&castTerrainChanged(world.map))castKey=null;
    castRevision=world.map.revision;
    if(key!==castKey){
    castMap=world.map;castTerrain.clear();
    const wetAt=p=>{
      let wet=castTerrain.get(p);
      if(wet===undefined){wet=S.isWater(tiles[p]);castTerrain.set(p,wet);}
      return wet;
    };
    const layer=new Map(),cols=WIDTH*P;
    // Quantized outlines merge before painting so adjacent buildings cannot make a black seam.
    for(const {building,p} of buildings){
      const type=building.ruin?'ruin':building.type;
      if(!Object.hasOwn(CAST_PROFILE,type))continue;
      const [width,reach,deep]=CAST_PROFILE[type];
      const tier=building.tier??1, dx=reach+(tier>=3?2:0);
      const x=S.xOf(p)*P+4,y=S.yOf(p)*P+5;
      if(wetAt(p))continue;
      const first=Math.floor(x-width/2),last=first+width+dx+2;
      for(let sy=0;sy<=deep+1;sy++){
        const py=y+sy;if(py<0||py>=HEIGHT*P)continue;
        const t=sy/(deep+1);
        const from=Math.round(first+sy*.9),to=Math.round(last-(sy<2?(2-sy)*2:Math.max(0,sy-2)*1.5));
        for(let px=Math.max(0,from);px<Math.min(cols,to);px++){
          const at=Math.floor(py/P)*WIDTH+Math.floor(px/P);
          // Remember even submerged candidate cells: a later raise must
          // restore the true portion of the shadow as soon as it is land.
          if(wetAt(at))continue;
          const edge=Math.min(px-from,to-px-1);
          const strength=edge===0||sy===deep+1?0:px>to-4||t>.72?1:2;
          const key=py*cols+px;
          if(!layer.has(key)||layer.get(key)<strength)layer.set(key,strength);
        }
      }
    }
    castKey=key;castRuns=[];
    const cells=[...layer.keys()].sort((a,b)=>a-b);
    let prev=-2,last=null;
    for(const k of cells){
      const col=k%cols,row=Math.floor(k/cols),tone=layer.get(k);
      if(last&&k===prev+1&&col!==0&&last[3]===tone)last[2]++;
      else{last=[col,row,1,tone];castRuns.push(last);}
      prev=k;
    }
    }
    const colors=['#2843381a','#233e3432','#23382d49'];
    ctx.save();ctx.globalAlpha=Math.min(1,Math.max(0,(z-4)/4));
    for(const [x,y,w,r] of castRuns)pixel(ctx,x,y,w,1,colors[r]);
    ctx.restore();
  }

  function pierDirection(b,map){
    const bx=S.xOf(b.p),by=S.yOf(b.p);
    const wet=(dx,dy)=>{
      const x=bx+dx,y=by+dy;
      return x>=0&&x<WIDTH&&y>=0&&y<HEIGHT&&S.isWater(map.tiles[y*WIDTH+x]);
    };
    if(b.sea!=null&&b.sea>=0){
      const dx=S.xOf(b.sea)-bx,dy=S.yOf(b.sea)-by;
      if(dx||dy){
        const [ax,ay]=Math.abs(dx)>Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)];
        if(wet(ax,ay))return [ax,ay];
      }
    }
    for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1]])
      if(wet(dx,dy))return [dx,dy];
    return [0,0];
  }

  // Both finished docks and their work sites obey the same real water
  // clearance. A narrow river berth must never become a fake bridge.
  function pierLayout(b,map){
    const [dx,dy]=pierDirection(b,map),bx=S.xOf(b.p),by=S.yOf(b.p);
    const cx=4+dx*2.5,cy=4+dy*2.5;
    const wet=(cross,along)=>{
      const tx=bx+Math.floor((cx+dx*along+Math.abs(dy)*cross)/P);
      const ty=by+Math.floor((cy+dy*along+Math.abs(dx)*cross)/P);
      return tx>=0&&tx<WIDTH&&ty>=0&&ty<HEIGHT&&S.isWater(map.tiles[ty*WIDTH+tx]);
    };
    let firstWater=-1,opposite=-1;
    if(dx||dy)for(let n=0;n<40;n++){
      const water=wet(0,n+.5);
      if(water&&firstWater<0)firstWater=n;
      if(!water&&firstWater>=0){opposite=n;break;}
    }
    const afloat=firstWater>=0&&firstWater<P;
    const clearance=opposite<0?0:Math.min(P,Math.max(3,Math.round((opposite-firstWater)*.5)));
    const span=afloat?Math.min(25,opposite<0?25:Math.max(firstWater+1,opposite-clearance)):0;
    return {dx,dy,cx,cy,wet,firstWater,afloat,span};
  }

  // Region is derived from the actual terrain, not from a village name or a save field.
  const houseRegions=new Map();
  function houseRegion(p){
    if(houseRegions.has(p))return houseRegions.get(p);
    const tx=S.xOf(p),ty=S.yOf(p),tiles=world.map.tiles;
    let wet=0,slope=0,nearSlope=false,side=0;
    for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
      const x=tx+dx,y=ty+dy;if(x<0||y<0||x>=WIDTH||y>=HEIGHT)continue;
      const kind=tiles[y*WIDTH+x],d=Math.max(Math.abs(dx),Math.abs(dy));
      if(S.isWater(kind)){wet++;side+=dx;}
      if(kind===T.rock||kind===T.hill){slope++;if(d<=1||d<=2&&kind===T.rock)nearSlope=true;}
    }
    const place=nearSlope&&slope>=13?'hill':wet>=3?(side<0?'shore-left':'shore-right'):null;
    houseRegions.set(p,place);return place;
  }
  const regionHouseSprites=new Map();
  function regionHouseSprite(region,level){
    const elevated=region!=='hill',advanced=level===2,key=region+':'+level;
    if(regionHouseSprites.has(key))return regionHouseSprites.get(key);
    const art=document.createElement('canvas');art.width=22;art.height=22;
    const g=art.getContext('2d');g.imageSmoothingEnabled=false;
    // Integer sprite coordinates at native resolution. Keep upper-left
    // lighting fixed even when the veranda changes river-facing side.
    const m=(x,y,w,h,c)=>pixel(g,x,y,w,h,c);
    const post=(x,y,h)=>{m(x,y,2,h,'#644738');m(x,y,1,h-1,'#b68b5e');};
    const window=(x,y,w=3,h=3)=>{
      m(x-1,y-1,w+2,h+2,'#79604a');
      m(x,y,w,h,'#344b4b');m(x,y,w,1,'#c8c6a0');m(x,y,1,h,'#d8bd8d');
      if(w>3)m(x+2,y+1,1,h-1,'#9f926f');
    };
    const roof=(left,top,width,depth,pal,thatch=false)=>{
      const [dark,back,main,light,crest]=pal,right=left+width;
      for(let row=0;row<depth;row++){
        const inset=Math.max(0,Math.ceil((depth-row-1)*.78));
        const a=left+inset,b=right-inset;
        m(a,top+row,b-a,1,row===depth-1?dark:row<2?light:main);
        if(row<depth-1){
          m(b-2,top+row,2,1,back);
          if(row===0)m(a,top+row,b-a-2,1,crest);
          else if(row%2===0){
            for(let xx=a+1+(row%4);xx<b-2;xx+=3)m(xx,top+row,1,1,thatch?light:back);
          }else if(!thatch)m(a+1,top+row,b-a-3,1,back);
          m(a,top+row,1,1,light);
        }
      }
      m(left,top+depth-1,width,1,dark);
      m(left-1,top+depth-2,2,1,light);m(right-1,top+depth-2,2,1,back);
    };
    const roofColors=elevated?(advanced?['#304142','#3b5957','#557570','#85a295','#bec6ac']:
      ['#59432d','#966a3e','#bc9457','#ddba76','#f0d49a']):
      advanced?['#343d40','#4d5654','#6d7771','#9ca99c','#c7c5b4']:
        ['#484c46','#62675b','#85897a','#a7ac96','#cbc7af'];
    if(elevated){
      // Floodplain architecture: raised floor, visible supporting posts,
      // open veranda on the actual shore side and the same front stair.
      const left=advanced?2:4,w=advanced?18:14,bodyLeft=advanced?5:6,bodyW=advanced?12:10;
      m(left+1,18,w-2,2,'#4d4738');
      for(const sx of [left+1,left+w-3]){post(sx,15,5);m(sx,19,2,1,'#9b825d');}
      m(left,16,w,2,'#765136');m(left,16,w,1,'#c6a16b');
      m(left+1,17,w-2,1,'#9a714b');
      m(bodyLeft,10,bodyW,6,'#9b7954');
      m(bodyLeft+1,10,bodyW-3,6,advanced?'#dfc6a1':'#c9aa77');
      m(bodyLeft+bodyW-2,10,2,6,'#886345');
      post(bodyLeft,10,6);post(bodyLeft+bodyW-2,10,6);
      const porch=region==='shore-left'?left:left+w-3;
      m(porch,11,3,5,'#665847');m(porch+1,11,2,4,'#ad8d61');post(porch,11,5);
      m(porch,15,3,1,'#d0ae78');
      window(bodyLeft+2,12,advanced?4:3,3);
      if(advanced)window(bodyLeft+7,12,3,3);
      // Deep recessed entry and cross header, no disconnected front door.
      m(9,12,4,5,'#483c30');m(10,13,2,4,'#806044');m(9,12,4,1,'#b68a5e');
      m(9,17,4,1,'#d8b887');m(8,18,6,1,'#ba9369');m(8,19,6,1,'#8d6e4d');m(7,20,8,1,'#b89972');
      roof(left-1,advanced?3:5,w+2,advanced?9:7,roofColors,!advanced);
      if(advanced){
        // Tier two is recognisably an enlarged tiled dwelling: ridge cap,
        // raised end tiles and a lower veranda eave.
        m(8,2,6,1,roofColors[4]);m(7,3,8,1,roofColors[3]);
        m(porch-1,11,5,1,roofColors[0]);m(porch,10,4,1,roofColors[2]);
        m(porch,10,2,1,roofColors[3]);
      }
    }else{
      // Hillside dwellings: thick fieldstone base, deeply inset timber
      // apertures and a slate gable with stepped, irregular masonry courses.
      const left=advanced?2:4,w=advanced?18:14,body=advanced?3:5,bw=advanced?16:12;
      m(left,17,w,3,'#6b675d');m(left+1,17,w-2,1,'#c0b69b');
      m(left+2,18,w-4,1,'#9f9079');
      m(body,10,bw,7,'#776b57');m(body+1,10,bw-3,7,advanced?'#c1b198':'#b3a084');
      m(body+bw-3,10,3,7,'#8e7e68');
      for(let row=11;row<17;row+=2){
        for(let x=body+1+(row%4);x<body+bw-2;x+=4){m(x,row,3,1,'#9b8d75');if(x+2<body+bw-2)m(x,row,2,1,'#d3c2a3');}
      }
      window(body+2,12,advanced?4:3,3);
      if(advanced)window(body+bw-5,12,3,3);
      m(9,12,4,5,'#554637');m(10,13,2,4,'#82664b');m(9,12,4,1,'#cbb79b');
      m(8,17,6,1,'#d4c3a7');m(7,18,8,1,'#b5a58b');m(6,19,10,1,'#8e8372');m(6,20,10,1,'#c1b29a');
      roof(left-1,advanced?2:5,w+2,advanced?10:7,roofColors);
      // Actual different silhouette for tier two: stone chimney and
      // an enlarged gable, both drawn within the existing house envelope.
      if(advanced){m(15,1,3,4,'#71685b');m(15,1,1,3,'#b5a28b');m(14,0,5,1,'#c1b29a');m(16,0,2,1,'#6c6659');}
      else m(12,5,2,1,roofColors[1]);
    }
    regionHouseSprites.set(key,art);return art;
  }

  // Native-size cached courtyard architecture. The same sprite is used by
  // rendering and structure picking; smoke is excluded from the hit mask.
  const estateSprites=new Map();
  function estateSprite(tier,wingLeft){
    const key=tier+':'+(tier===4&&wingLeft?1:0);
    if(estateSprites.has(key))return estateSprites.get(key);
    const art=document.createElement('canvas');art.width=22;art.height=22;
    const g=art.getContext('2d');g.imageSmoothingEnabled=false;
    const m=(x,y,w,h,c)=>{if(w>0&&h>0)pixel(g,x,y,w,h,c);};
    const pal=tier===3?['#304342','#3e5854','#607b6d','#899c88','#c3c8a6']:
      tier===4?['#543934','#794943','#aa6751','#ca8966','#e9bd91']:
      ['#333a4a','#474f64','#646d83','#8996a0','#c6c8bb'];
    const [edge,shade,main,lit,crest]=pal;
    const column=(x,y,h)=>{m(x,y,2,h,'#64483a');m(x,y,1,h-1,'#bd9169');m(x,y+h-1,2,1,'#797168');};
    const stone=(l,y,w,h)=>{m(l,y,w,h,'#786f63');m(l+1,y,w-2,1,'#d0c0a2');m(l+1,y+1,w-2,h-2,'#a5977f');};
    const window=(x,y)=>{m(x,y,3,4,'#7c604e');m(x+1,y+1,2,2,'#34484b');m(x+1,y+1,1,1,'#d1c09e');};
    const wall=(l,y,w,bottom,open=false)=>{
      m(l,y,w,bottom-y,'#a78f72');m(l+1,y,w-3,bottom-y,'#d6bfa0');
      m(l+w-2,y,2,bottom-y,'#9a8069');m(l+1,y,w-2,1,'#7b6251');
      column(l,y,bottom-y);column(l+w-2,y,bottom-y);
      if(open){m(l+3,y+1,w-6,bottom-y-1,'#54463b');}
      else if(w>=9){window(l+3,y+1);window(l+w-6,y+1);}
    };
    const roof=(l,t,w,h)=>{
      // Broad tiled planes, upturned end tiles, dark undersides and
      // staggered courses; one light direction across all wing orientations.
      for(let r=0;r<h;r++){
        const inset=Math.max(0,h-r-2),a=l+inset,b=l+w-inset;
        m(a,t+r,b-a,1,r===h-1?edge:r<2?lit:main);
        if(r===h-1)continue;
        m(b-2,t+r,2,1,shade);m(a,t+r,1,1,lit);
        if(r===0)m(a+1,t+r,b-a-3,1,crest);
        else if(r%2===0){m(a+1,t+r,b-a-3,1,shade);}
        else for(let x=a+2+(r%3);x<b-2;x+=3)m(x,t+r,1,1,lit);
      }
      m(l,t+h-2,2,1,lit);m(l+w-2,t+h-2,2,1,shade);
      m(l+1,t+h, w-2,1,edge);
    };
    const boundary=(l,w)=>{
      m(l,16,w,4,'#8c7965');m(l+1,17,w-2,2,'#ccba9e');
      m(l,16,w,1,edge);m(l+1,15,w-2,1,main);
      m(l,19,w,1,'#6e665b');
    };
    const side=tier===3?2:1,width=tier===3?18:tier===4?19:20;
    // A visible paved courtyard and central approach, within the previous
    // building envelope. No modification of actual terrain or doors.
    stone(side,15,width,5);
    m(side+2,15,width-4,3,'#b2a183');
    for(let x=side+3;x<side+width-2;x+=4)m(x,16,2,1,'#cdbb98');
    m(9,15,4,6,'#c9ba9b');m(9,17,4,1,'#a8977e');
    if(tier===3){
      wall(5,10,12,15);m(9,11,4,4,'#57463a');m(10,12,2,3,'#8d6a4a');
      roof(4,5,14,5);
      boundary(2,6);boundary(14,6);
    }else if(tier===4){
      const wing=wingLeft?1:12,mainLeft=wingLeft?7:1;
      wall(wing+1,12,8,16,true);roof(wing,8,9,4);
      wall(mainLeft+1,8,11,15);
      m(mainLeft+5,10,3,5,'#61473a');m(mainLeft+5,11,2,4,'#98734f');
      roof(mainLeft,2,13,6);
      m(mainLeft+5,1,3,1,crest);
      boundary(side,7);boundary(side+width-6,6);
    }else{
      // Broader raised main block, lower side galleries, not an official hall.
      stone(3,13,16,3);
      wall(4,8,14,13);m(9,9,4,4,'#534339');m(10,10,2,3,'#866649');
      column(7,9,4);column(13,9,4);
      roof(2,2,18,6);m(8,1,6,1,crest);
      m(6,2,2,1,lit);m(14,2,2,1,shade);
      for(const l of [1,15]){wall(l+1,13,5,18,true);roof(l,10,6,3);}
      boundary(1,7);boundary(14,7);
      m(7,15,8,1,'#ded1b6');m(8,16,6,1,'#a89d87');
    }
    // Lower gate sits directly above the central front approach. Its open
    // middle keeps the courtyard legible instead of drawing a solid wall.
    m(8,16,6,4,'#544336');
    m(9,17,4,3,'#9e886b');column(8,17,3);column(12,17,3);
    m(7,15,8,2,edge);m(8,15,6,1,main);m(9,14,4,1,lit);
    m(9,20,4,1,'#d0bd9a');
    estateSprites.set(key,art);return art;
  }

  function shapeBuilding(ctx,building,color,now=0,fieldTiles=null,occupied=false,operation=null,mark=null,pickMask=false) {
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
      if(mark){
        m(cx+1,top+.5,6,4,color);m(cx+7,top+1+wave,1,2.5,color);
        paintRealmMark(m,mark,cx+1,top+.5);
        m(cx+1,top,6,.5,'#f8e0ab');
      }else{
        m(cx+1,top+.5,4,2.5,color);m(cx+4.5,top+.5+wave,2,2,color);
        m(cx+1.5,top+1,2.5,.5,'#fff2c380');m(cx+1.5,top+2,1,1,'#f2db9c');
      }
    };
    const straw=['#5f4333','#b1844b','#dbb66e','#f3da9a'];
    const gray=['#303c44','#4e6068','#778989','#b0b9ae'];
    const jade=['#213f41','#385c59','#62827b','#a4afa0'];
    const vermilion=['#55383a','#834c48','#b36c57','#e2a57c'];
    const indigo=['#363a54','#505673','#7e8291','#b4b5b1'];
    if(S.settlementSim.fortificationType(type)){
      const wall=S.settlementSim.fortificationAt(world.map,p),camp=wall?.camp;
      let closed=false;
      if(type==='citygate'&&camp){
        if(!gateVisualStates.has(camp.tribe))gateVisualStates.set(camp.tribe,root.ShanheObservation.gatePassage(world,p)?.closed===true);
        closed=gateVisualStates.get(camp.tribe);
      }
      const axis=building.wallAxis??'h',gate=type==='citygate';
      const dark='#424348',mid='#77746b',light='#a9a58e',top='#ccc2a3';
      if(building.ruin){
        // A real breach leaves sparse, low debris on the former wall line.
        // Keep the traversable centre readable; the ruined gate retains its
        // two side piers and timber, while a collapsed rampart is masonry.
        const rubble=(xx,yy,w,h)=>{
          m(xx,yy,w,h,dark);m(xx,yy-.5,w-.5,.5,light);
          m(xx+.5,yy+.5,Math.max(.5,w-1),Math.max(.5,h-.5),mid);
        };
        if(gate){
          if(axis==='h'){
            m(0,4,2,3,dark);m(0,3,1.5,1.5,mid);m(6,4.5,2,2.5,dark);
            rubble(.5,6,2,1);rubble(6,5.5,1.5,1.5);
            m(2.5,5,1.5,.5,'#825d40');m(3,5.5,1,.5,'#aa8256');
          }else{
            rubble(1,.5,4,1.5);rubble(3,6,3,1.5);
            m(1,2,1,2,'#6f5340');m(1.5,2,1,.5,'#b28c61');
          }
        }else if(axis==='v'){
          rubble(1,0,2,2);rubble(4.5,5,2,2);rubble(1.5,6,1.5,1);
          m(4,2,1,.5,top);
        }else{
          rubble(0,3,2.5,2);rubble(5.5,4,2.5,2);rubble(1,6,1.5,1);
          m(4,6,1,.5,light);
        }
        return;
      }
      const corner=camp&&S.settlementSim.fortificationCorner(camp,p);
      const joints='#575953',cap='#c9bea0',lit='#b4ad96',shade='#656860',face='#888879';
      const horizontal=(draw=m)=>{
        draw(0,5,8,2,'#25332a55');
        draw(0,-1,8,6.5,dark);draw(0,-.5,8,5.5,face);draw(0,-1,8,1.5,lit);
        draw(0,1,8,.5,joints);draw(0,3,8,.5,joints);draw(0,5,8,.5,shade);
        for(const [xx,yy] of [[2,1.5],[6,1.5],[4,3.5]])draw(xx,yy,.5,1.5,joints);
        for(let xx=0;xx<8;xx+=4){draw(xx,-3,2.5,2.5,shade);draw(xx,-3,2.5,.5,cap);draw(xx,-2.5,.5,1.5,lit);}
      };
      const vertical=(draw=m)=>{
        draw(2,0,5,8,'#23352c55');draw(1.5,-3,5,11,dark);draw(1.5,-3,4,11,face);
        draw(1.5,-3,1,11,lit);draw(4.5,-3,1,11,shade);
        for(let yy=-3;yy<7;yy+=4){draw(1,yy,3.5,1.5,face);draw(1,yy,3.5,.5,cap);draw(1.5,yy+2.5,4,.5,joints);}
      };
      const gateRoof=(left,top,w)=>{
        // Small tiled gatehouse silhouette: readable against a long stone wall.
        m(left,top+3,w,1,'#293a3c');m(left+.5,top+2,w-1,1.5,'#4b6262');
        m(left+1.5,top+1,w-3,1.5,'#637c77');m(left+2.5,top,w-5,1,'#87968a');
        m(left+2.5,top,w-5,.5,'#c4bc9d');
        for(let q=left+1.5;q<left+w-1;q+=2)m(q,top+2,.5,1,'#3e5556');
        m(left,top+3,1,.5,'#a4a891');m(left+w-1,top+3,1,.5,'#a4a891');
      };
      if(!gate&&corner){
        // A corner is a real masonry junction, not the intersection of two
        // complete straight sprites. Only connect to existing friendly walls
        // along the ring. Missing segments leave a visible, clickable short end.
        const W=S.settlementSim,hdir=Math.sign(S.xOf(camp.p)-bx),vdir=Math.sign(S.yOf(camp.p)-by);
        const linked=at=>W.fortificationAt(world.map,at)?.camp===camp;
        const clipX=(lo,hi)=>(dx,dy,w,h,ink)=>{
          const left=Math.max(lo,dx),right=Math.min(hi,dx+w);
          if(right>left)m(left,dy,right-left,h,ink);
        };
        const clipY=(lo,hi)=>(dx,dy,w,h,ink)=>{
          const upper=Math.max(lo,dy),lower=Math.min(hi,dy+h);
          if(lower>upper)m(dx,upper,w,lower-upper,ink);
        };
        if(linked(p+hdir))horizontal(hdir>0?clipX(4,8):clipX(0,4));
        if(linked(p+vdir*WIDTH))vertical(vdir>0?clipY(2,8):clipY(-3,3));
        // Shared corner pier (same stone height as the straight parapets).
        // A thicker square footing is readable even before either neighbor
        // has been built. Keep its outside edge within this exact tile.
        m(1.5,5,5.5,2,'#25332a55');
        m(1,-1,6,7,dark);m(1.5,-.5,5,6,face);
        m(1.5,-.5,1,6,lit);m(6,-.5,.5,6,shade);
        m(1.5,1.5,5,.5,joints);m(1.5,3.5,5,.5,joints);
        m(3,.5,.5,1,joints);m(4.5,2,.5,1.5,joints);m(3,4,.5,1.5,joints);
        m(1.5,5,5,.5,shade);m(1,-1,6,1,lit);
        m(1.5,-2.5,5,1.5,shade);m(1.5,-2.5,5,.5,cap);
        m(1.5,-3,1.5,1.5,shade);m(1.5,-3,1.5,.5,cap);
        m(5,-3,1.5,1.5,shade);m(5,-3,1.5,.5,cap);
        m(1.5,-2.5,.5,1,lit);
      }
      else if(!gate){if(axis==='h')horizontal();else vertical();}
      else if(axis==='h'){
        // Raised compact stone portal, open road visible between the jambs.
        m(-.5,5,9,2,'#25332a55');
        m(-.5,-1,2.5,6.5,dark);m(6,-1,2.5,6.5,dark);
        m(0,-.5,1.5,5.5,face);m(6.5,-.5,1.5,5.5,shade);
        m(0,-.5,1,1,lit);m(6,-.5,1,1,lit);
        m(-.5,-4,9,3.5,face);m(0,-4,8,.5,lit);
        m(1,-2,6,1.5,'#564a3e');m(2,-1,4,1,'#64513e');
        gateRoof(-1,-7.5,10);
        m(2.5,-3.5,3,1,color);m(3,-3.5,2,.5,'#ebd4a0');
        if(closed){
          // Shut: two thick, dark red-brown timber leaves, bright horizontal
          // bar, dark seam and paired metal fittings. Leave the real piers.
          m(2,0,4,5.5,'#402e29');m(2.5,.5,1.5,4.5,'#8e593d');m(4,.5,1.5,4.5,'#70472f');
          m(2.5,.5,.5,4.5,'#bf8450');m(5,.5,.5,4.5,'#a36e46');m(3.5,.5,.5,4.5,'#45332b');
          m(2.5,3.5,3,.5,'#dcbd83');m(3,2,1,1,'#503a2d');m(3,2,.5,.5,'#e9d4a0');m(4.5,2,.5,.5,'#d9c293');
        }else{
          // Open: dark overhead lintel, pale inner jambs and folded leaves.
          // The middle remains the actual transparent terrain, not a door.
          m(2,0,4,1,'#26352a55');m(2,0,.5,4.5,'#c0ad8a');m(5.5,0,.5,4.5,'#a8916e');
          m(1.5,1,1,4,'#936744');m(2,1,.5,3.5,'#c29160');m(2,4.5,.5,.5,'#5e4333');
          m(5.5,1,1,4,'#795337');m(5.5,1,.5,3.5,'#ae8053');m(5.5,4.5,.5,.5,'#513b2d');
        }
      }else{
        // End-facing gatehouse keeps the north/south piers on the real wall line.
        m(1,-3,6,3,dark);m(1,6,6,2,dark);m(1,-3,5.5,2,face);m(1,6,5.5,1.5,face);
        m(1,-3.5,6,.5,lit);m(1,5.5,6,.5,lit);
        m(1,-5.5,6,2.5,face);gateRoof(.5,-8.5,7);
        m(2.5,-4.5,3,1,color);
        if(closed){
          m(2,0,4,5.5,'#402e29');m(2.5,.5,3,2,'#8a593b');m(2.5,3,3,2,'#70472f');
          m(2.5,.5,3,.5,'#b98350');m(2.5,2.5,3,.5,'#49362b');m(2.5,4.5,3,.5,'#9f6d43');
          m(3.5,1,1,3.5,'#c4a06b');m(3.5,1,.5,3.5,'#e0c491');m(2.5,1.5,.5,.5,'#e0c491');m(5,3.5,.5,.5,'#cbb17e');
        }else{
          // End-on gateway: leaves fold towards the north/south piers.
          m(1,0,6,.5,'#ad9a75');m(2,.5,4,1,'#8f6240');m(2,.5,4,.5,'#c29568');
          m(1,5,6,.5,'#a28e6d');m(2,4,4,1,'#785135');m(2,4,4,.5,'#b08254');
        }
      }
      // Read actual displayed HP (including subframe combat health) rather
      // than triggering cosmetic damage from an unrelated attack animation.
      const integrity=(building.hp??S.structures[type].hp)/S.structures[type].hp;
      if(integrity<.8){
        const fracture='#494741',edge='#a49880';
        if(gate){
          // Damage timber only when it is visibly shut; open gates retain
          // their clear road and show chipped piers instead.
          if(axis==='h'){m(.5,1,1,.5,fracture);m(1,1.5,.5,1,fracture);}
          else{m(2,-2,1,.5,fracture);m(2.5,-1.5,.5,1,fracture);}
          if(closed){m(3,1,.5,1.5,'#493328');m(3.5,2,1,.5,'#493328');}
          if(integrity<.5){
            if(axis==='h'){m(6,2,1,.5,fracture);m(6,2.5,.5,1.5,fracture);}
            else{m(5,6,1,.5,fracture);m(5.5,6.5,.5,1,fracture);}
            if(closed){m(4.5,3,.5,2,'#493328');m(3.5,4.5,1.5,.5,'#bd9059');}
            m(1,-1,1,.5,edge);
          }
          if(integrity<.25){
            if(axis==='h'){m(1,4,1.5,1,fracture);m(6,4,1,1,fracture);}
            else{m(1.5,6,1.5,1,fracture);m(4,-2.5,1,1,fracture);}
            if(closed){m(2.5,3,1.5,.5,'#3e3028');m(4,3.5,.5,1.5,'#3e3028');}
            m(2,-2,1,.5,fracture);
          }
        }else{
          const crackX=axis==='v'?2.5:1.5;
          m(crackX,.5,.5,1.5,fracture);m(crackX+.5,1.5,1,.5,fracture);
          if(integrity<.5){
            m(crackX+1,2,.5,1.5,fracture);m(crackX+.5,3,1,.5,fracture);
            m(axis==='v'?2:5,4,1.5,.5,edge);
          }
          if(integrity<.25){
            m(axis==='v'?4:5,-1,.5,2,fracture);m(axis==='v'?3.5:4.5,1,1,.5,fracture);
            m(axis==='v'?3:4,3.5,1.5,1,fracture);m(axis==='v'?2:2.5,4.5,1,.5,edge);
          }
        }
      }
      return;
    }
    if(building.ruin){
      const days=Number.isFinite(building.ruinSince)?Math.max(0,S.dayOf(world)-building.ruinSince):0;
      const weathered=days>=19, burnt=Boolean(world.map.burnt?.[p]);
      const stone=burnt?'#65645d':'#858278', light=burnt?'#8c8579':'#b1a995', face=burnt?'#504c46':'#666759';
      const wood=burnt?'#473b35':'#705744', woodTop=burnt?'#68594d':'#977558';
      const large=['hall','capital','barracks','watchtower'].includes(type);
      if(type==='frost'){
        // Same stepped foundation and broken jade ornament; no intact aura.
        shadow(-5,18,6);
        m(-4.5,5,17,2.5,face);m(-3.5,4,15,1.5,stone);
        m(-2.5,3,13,1.5,light);m(-1.5,2,5,2,stone);
        m(-1.5,weathered?1:-2,3,weathered?2:5,face);
        m(-1,weathered?1:-2,1.5,.5,light);m(7,1.5,3,3,stone);
        m(7,1.5,2,.5,light);m(2.5,5,3,1,face);
        m(2.5,4.5,3,.5,light);m(2,6,4,1,stone);
        if(!weathered){m(.5,0,2.5,1,'#356b69');m(1,0,1.5,.5,'#7eaaa0');
          m(6,3,2,1.5,'#3d6660');m(6.5,3,1.5,.5,'#87a99a');}
        m(-3,6.5,2,1,stone);m(9,5.5,2,1,stone);
        if(weathered){m(1,6,1,.5,'#78836b');m(8,6.5,1.5,.5,'#929478');}
        return;
      }
      if(type==='field'){
        m(0,1,8,6,'#8a735b');m(.5,2,7,.5,'#65513e');m(.5,4,7,.5,'#65513e');m(1,6,6,.5,'#765d46');
        m(1,1,.5,2,'#969277');m(4,5,.5,2,'#888b6c');m(6.5,2,.5,1.5,'#a6a179');
        return;
      }
      if(type==='dock'){
        m(-4,3.5,14,4,'#514e44');m(-3.5,3,13,1.5,wood);m(-3.5,3,13,.5,woodTop);
        for(const [a,h] of [[-2,4.5],[2,3],[7,4]]){
          if(weathered&&a===2)continue;
          m(a,6.5-h,1.5,h+1,wood);m(a,6.5-h,1.5,.5,woodTop);
        }
        m(-3,5.5,5,1,woodTop);m(4,6,5,1,wood);
        m(1.5,5,3,.5,'#534536');m(6.5,4.5,2,.5,'#bc9870');
        return;
      }
      // Keep the original site's recognisable silhouette after collapse.
      // These are inert ruins: no turning sails, fire, working well or stock.
      if(['windmill','well','forge','mine','quarry','granary'].includes(type)){
        const debris=(a,b,w=2)=>{m(a,b,w,1,stone);m(a+.5,b,Math.max(.5,w-.5),.5,light);};
        const masonry=(a,top,w,h)=>{
          m(a,top,w,h,face);m(a+.5,top+.5,w-1,h-1,stone);m(a,top,w-.5,.5,light);
          for(let row=top+2;row<top+h-1;row+=2){m(a+.5,row,w-1,.5,face);m(a+((row-top)%4===0?1:w-2),row-.5,.5,1.5,face);}
        };
        const timber=(a,b,w,h)=>{m(a,b,w,h,wood);m(a,b,w,.5,woodTop);};
        shadow(type==='granary'?-5.5:-3.5,type==='granary'?19:15);
        if(type==='windmill'){
          // Truncated masonry tower, a torn sail and a detached blade.
          masonry(-2,4.5,12,3);masonry(-.5,weathered?1:-4,8,weathered?4:9);
          m(-.5,weathered?0:-5,3,1.5,stone);m(0,weathered?0:-5,2.5,.5,light);
          m(2.5,2,3,3.5,face);m(3,2,2.5,.5,woodTop);
          if(!weathered){
            timber(3,-4.5,6.5,1);m(6.5,-5.5,4,2.5,woodTop);m(8.5,-5.5,1,.5,light);
            m(3,-4.5,2,2,wood);m(3.5,-4.5,1,.5,light);
          }
          for(let i=0;i<5;i++)timber(-3+i*1.5,5-i*.5,2,1);
          debris(8,6.5,2);debris(-2,7,2.5);
        }else if(type==='well'){
          // A broken octagonal lip around a dark shaft. No working windlass.
          m(-1,3.5,10,4,face);m(-2,2.5,12,2.5,stone);m(-1,2,10,1,light);
          m(0,2.5,8,1.5,'#383c39');m(.5,3.5,7,1,'#474b43');
          m(-1,4.5,4,1,light);m(6,4.5,3,1,light);m(8,3,1,1.5,face);
          m(0,5.5,3,1.5,stone);m(5,5.5,3,1.5,stone);
          if(!weathered){timber(-.5,-1.5,1.5,4);timber(5,1,5,1);m(7,1,1,.5,woodTop);}
          debris(3.5,6,2);debris(9,6.5,1.5);
        }else if(type==='forge'){
          // Dark, damaged furnace arch and broken chimney, never glowing.
          masonry(-2,4.5,13,3);masonry(6,weathered?0:-5,3.5,weathered?4:9);
          m(6,weathered?-.5:-5.5,2,1,stone);m(6,weathered?-.5:-5.5,1.5,.5,light);
          masonry(3.5,0,6,5);m(5,1.5,3,3.5,'#352e2a');m(5.5,1,2.5,.5,'#352e2a');
          m(3.5,0,4,.5,light);m(8.5,1,1,.5,face);
          if(!weathered){timber(-2,3,4.5,1);m(-1,2.5,2.5,.5,'#656d68');}
          debris(1,6,3);debris(9,6.5,2);
        }else if(type==='mine'){
          // Caved-in dark headworks with slumped stone and snapped lintel.
          masonry(-3,4,14,3);masonry(-2,0,4,5);masonry(6,weathered?2:-1,4,weathered?3:6);
          m(1,1,6,3,'#333432');m(2,.5,4,1,'#333432');
          if(!weathered){timber(0,-2,5,1.5);timber(1,-1,1.5,5);timber(6,1,1.5,3);}
          debris(2,3,3);debris(4,4,3);debris(-2,6.5,4);debris(8,6,2.5);
        }else if(type==='quarry'){
          // Low cut-stone shelf and a snapped wooden lifting frame.
          masonry(-3.5,4.5,15,3);masonry(-2,1.5,7,4);masonry(-.5,0,5,1.5);
          m(.5,0,3,.5,light);debris(5,3,4);debris(7,6,3);
          if(!weathered){timber(5,-3,1.5,7);timber(5,-3,5,1);timber(8,-2,1,2);}
          else timber(6,3,4,1);
        }else{
          // Empty raised floor and broken stilts distinguish a ruined store.
          for(const a of [-3,1,7,11]){timber(a,3,1.5,3.5);debris(a-.5,6.5,2.5);}
          timber(-4,2.5,16,1.5);m(-3.5,4,15,.5,face);
          if(!weathered){
            timber(-3.5,-1,4,3.5);timber(7,.5,4,2);
            for(const a of [-2.5,-.5,8.5,10])m(a,0,.5,2,woodTop);
            timber(-4,-1.5,6,1);timber(7,0,5,1);
          }
          debris(2,5.5,3);debris(4,7,4);
        }
        if(weathered){m(-2,6,1,1.5,'#78836b');m(8,6,1.5,1,'#929478');}
        return;
      }
      const left=large?-6.5:-3.5,width=large?21:15,right=left+width;
      shadow(left,width);
      m(left+.5,4,width-1,3.5,face);
      m(left+1.5,4,width-3,1.5,stone);
      m(left+1.5,5.5,width-3,.5,light);
      const remnant=(l,top,w)=>{
        m(l,top,w,5-top,face);
        m(l+.5,top+.5,w-1,4.5-top,stone);
        m(l,top,w-1,.75,light);
        for(let y=top+1.5;y<4.5;y+=2)m(l+.5,y,w-1,.5,face);
      };
      if(large){
        const h=weathered?.5:-2;
        remnant(left+1,h,4);remnant(right-5,h+1,4);
        m(left+3,h-1,2,2,stone);m(right-4,h+.5,2,.5,light);
        m(1,4,6,1,light);m(.5,5.5,7,1,stone);m(-.5,7,9,1,light);
        m(4.5,3,5,1,wood);m(7.5,2,2,1,woodTop);
      }else{
        const h=weathered?2:(tier>1?-2:-.5);
        remnant(left+1,h,3);remnant(right-4,weathered?3:.5,3);
        if(!weathered){
          m(left+.5,h-.5,5,1,wood);m(left+1,h-1,3,.5,woodTop);
          m(left+3,h+1,2.5,1,wood);m(left+4,h+2,2.5,1,wood);
        }
        m(1,5,5,.5,wood);m(2,4,3.5,1,woodTop);m(4,3.5,2.5,.5,wood);
      }
      for(const [i,a,b] of [[0,left+1,6.5],[1,right-3,6],[2,left+4,3],[3,right-5,5]]){
        if(i===2&&weathered)continue;
        m(a,b,2,1,stone);m(a+.5,b,1.5,.5,light);
      }
      if(weathered){
        m(left+1,5,1,2,'#78836b');m(right-3,4.5,1.5,1,'#929478');m(left+2,6.5,2,.5,'#889276');
      }
      return;
    }
    const military=S.structures[type]?.hp;
    if(type==='frost'){
      // World-only architectural sprite. Jade is a solid inlaid ornament,
      // not a claim that the tower is actively applying a combat effect.
      const dark='#303e40',stone='#777f76',stoneLit='#b4b9a3',stoneShade='#586866';
      const deep='#233e46',jadeMid='#446f70',tileLit='#71a3a0',tileHi='#a5c9bc';
      const brass='#c4a276',woodDark='#563f39';
      shadow(-5.5,19);
      m(-5,5.5,18,2.5,dark);m(-4.5,5,17,1,stoneLit);
      m(-4,3.5,16,2,stoneShade);m(-3.5,3,15,1,stoneLit);
      m(-2.5,1.5,13,2,stone);m(-2,1,12,1,stoneLit);
      // Raised lower pavilion: plaster inset between dark cedar pillars.
      m(-1.5,-6,11,8,dark);m(-1,-5.5,10,7,'#b3aa89');
      m(-.5,-5,2.5,6.5,'#ddd0ad');m(6.5,-5,2,6.5,'#918c78');
      for(const xx of [-1,2,7.5]){m(xx,-5.5,1,7,woodDark);m(xx,-5.5,.5,6.5,brass);}
      m(2.5,-3.5,3.5,5.5,deep);m(3,-3,2.5,4.5,'#42605e');
      m(3,-3,.5,4.5,'#8eab96');m(4,-2.5,.5,3,brass);m(4.5,-1.5,.5,.5,'#dfc49a');
      m(-.5,-2,2,2.5,deep);m(0,-1.5,.5,1.5,brass);m(1,-1.5,.5,1.5,brass);
      m(6,-2,1.5,2.5,deep);m(6.5,-1.5,.5,1.5,brass);
      // Lower swept tiled eaves and a narrower upper, open-sided shrine.
      const eaves=(top,width)=>{
        const l=4-width/2;
        m(l,top+4,width,1.5,deep);m(l+.5,top+3,width-1,1,jadeMid);
        m(l+2,top+2,width-4,1.5,jadeMid);m(l+3.5,top+1,width-7,1.5,tileLit);
        m(l+5,top,width-10,1.5,tileLit);m(l+5,top,width-10,.5,tileHi);
        m(l,top+3.5,1.5,.5,tileHi);m(l+width-1.5,top+3.5,1.5,.5,tileHi);
        for(let xx=l+2.5;xx<l+width-2;xx+=2)m(xx,top+3,.5,1,deep);
        m(l+1,top+5,width-2,.5,woodDark);
      };
      eaves(-11,18);
      m(.5,-14,7,4,woodDark);m(1,-13.5,6,3.5,deep);
      for(const xx of [1,6.5]){m(xx,-14,.75,4,brass);m(xx,-14,.5,3,'#ead0a0');}
      m(2.5,-13,3,3,'#5e9e99');m(3,-13.5,2,1.5,tileHi);m(3.5,-12.5,1,2,'#cce4cc');
      eaves(-18,13);
      // Cut crystal finial in a bronze cap: stepped, half-pixel facets.
      m(2.5,-18,3,1.5,woodDark);m(3,-18.5,2,.5,brass);
      m(3.5,-23,1,.5,tileHi);m(3,-22.5,2,1.5,'#91c8bd');
      m(2.5,-21,3,1.5,'#3d777d');m(3,-21.5,1.5,2,'#d7ded0');
      m(3.5,-19.5,1.5,1,'#578c88');
      // Actual faction paint on the lintel, not the crystal's effect color.
      m(2,-6,4,1,brass);m(2.5,-5.5,3,.5,color);
      // Real step edges and individual stone joints.
      m(1.5,3,5,1,stoneShade);m(1,4,6,.5,stoneLit);
      m(.5,5,7,.5,stoneLit);m(0,6,8,.5,stoneLit);m(-.5,7,9,.5,stoneLit);
      for(const xx of [-3.5,10, -2,8])m(xx,5,.5,1,stoneShade);
      const integrity=(building.hp??military)/military;
      if(integrity<.8){m(6.5,-3.5,.5,1.5,dark);m(6,-2,1,.5,dark);m(6,-1.5,.5,1.5,dark);}
      if(integrity<.45){m(-1,-5.5,1.5,1,dark);m(-.5,-4.5,.5,2,dark);
        m(8,-7,2,.5,woodDark);m(8.5,-6.5,.5,1,woodDark);
        m(8,6,2,1,stoneShade);m(8,5.5,1.5,.5,stoneLit);}
      if(integrity<1&&!pickMask){m(-1,-25,10,1,'#293a39');
        m(-1,-25,10*Math.max(0,integrity),1,'#de9a78');}
      return;
    }
    if(military && type!=='watchtower' && type!=='barracks' && type!=='capital'){
      ctx.save();
      ctx.scale(P/arenaScale,P/arenaScale);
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
      const lift=animated?q(Math.sin(beat)*.5):0;
      shadow(-3.5,15);
      if(!pickMask)circle(ctx,x+4,y+3.5,7+(animated?Math.sin(beat)*.4:0),'#f8983930');
      // Broad, individually cut stones around a recessed charcoal bed;
      // the back stones sit behind the flames and the foreground logs.
      m(-3.5,4,15,3,'#3f3a38');m(-2.5,3,13,4.5,'#595049');
      m(-1.5,4,11,3,'#2c292b');
      for(const [sx,sy,w] of [[-2.5,4,2],[-1,3,2.5],[1.5,2.5,2.5],[4.5,2.5,2.5],[7.5,3,2.5],[9.5,4,2]]){
        m(sx,sy,w,1.5,'#5b5754');m(sx+.5,sy,w-1,.5,'#a49780');
      }
      // Crossed timber on the fire bed. Ends remain visible under the
      // flame; the lower logs are drawn afterwards to preserve depth.
      for(let n=0;n<5;n++){
        m(-1+n,5-n*.5,2,1.5,'#623b28');m(-.5+n,5-n*.5,1.5,.5,'#8c562f');
        m(7.5-n,5-n*.5,2,1.5,'#5c3626');m(8-n,5-n*.5,1.0,.5,'#a4673c');
      }
      m(-1.5,4.5,1.5,1.5,'#c79459');m(-1,5,.5,.5,'#7c4f31');
      m(8.5,4.5,1.5,1.5,'#c79459');m(9,5,.5,.5,'#7c4f31');
      // Pixel-row tongues taper irregularly, with a real flickering silhouette
      // rather than tall rectangular strips. Layered colour stays readable
      // at normal world zoom, and only the ambient presentation moves.
      const tongue=(rows,start,ink,bend=1)=>{
        for(let n=0;n<rows.length;n++){
          const [l,w]=rows[n],weight=1-n/rows.length;
          m(l+q(sway*weight*bend),start+n+q(-lift*weight),w,1.5,ink);
        }
      };
      tongue([[4,1],[3.5,1.5],[3,2],[3,3],[2,4.5],[1.5,5.5],[1,6.5],[.5,7.5],[0,8.5],[-.5,9],[0,8.5],[.5,7.5]],-7,'#d74631');
      tongue([[6.5,.5],[6,1],[5.5,2],[5,3],[4.5,3.5]],-3.5,'#e65c37',-1);
      tongue([[3.5,.5],[3,1.5],[2.5,2.5],[2,3.5],[1.5,4.5],[1,6],[1.5,5.5],[1.5,5]],-4,'#f18a37');
      tongue([[4,.5],[3.5,1.5],[3,2.5],[2.5,3.5],[2,4]],-1,'#ffda61');
      m(3.5,2,.5,1.5,'#fff5ce');m(4,1.5,1,2,'#fff6d5');
      // Foreground charred beams and pale end grain read as a wood fire,
      // not a torch in a metal pan. Stepped profiles stay on half pixels.
      for(let n=0;n<5;n++){
        m(-1+n,5+n*.25,2,1.5,'#5c3626');m(-.5+n,5+n*.25,1.5,.5,'#a4673c');
        m(7.5-n,5+n*.25,2,1.5,'#623b28');m(8-n,5+n*.25,1,.5,'#c79459');
      }
      m(-1.5,5,1.5,1.5,'#e9b371');m(-1,5.5,.5,.5,'#79482a');
      m(8.5,5,1.5,1.5,'#e9b371');m(9,5.5,.5,.5,'#79482a');
      for(const [sx,sy,w] of [[-3,5,2],[-1.5,6.5,2.5],[1,7,2.5],[4,7,2.5],[7,6.5,2.5],[10,5,1.5]]){
        m(sx,sy,w,1.5,'#625d56');m(sx+.5,sy,w-1,.5,'#a69a83');
      }
      // Detached ambient embers/smoke remain visible, but they are not a
      // physical building hit target and never enter the on-demand mask.
      if(animated&&!pickMask){
        for(let j=0;j<5;j++){
          const life=((now+p*79+j*131)%655)/655;
          m(3.5+q(Math.sin(j*2+life*4)*(1+life*4)),q(-3-life*9),.5+(j%2)*.5,.5,j%2?'#ffd286':'#f69766');
          ctx.save();ctx.globalAlpha=(1-life)*.25;
          m(3+q(life*4+Math.sin(j*2)),q(-5-life*10),1+q(life*1.5),1+q(life),'#a39a98');ctx.restore();
        }
      }
      return;
    }
    if(type==='field'){
      const n=fieldTiles, left=bx>0&&n?.has(p-1), right=bx<WIDTH-1&&n?.has(p+1);
      const up=by>0&&n?.has(p-WIDTH),down=by<HEIGHT-1&&n?.has(p+WIDTH);
      const {stage,ratio}=root.ShanheObservation.fieldGrowth(building);
      const soil=stage===0?'#806046':'#916d48';
      m(0,0,8,8,soil);
      // Continuous ploughed ridges, with exposed soil where the stored crop
      // quantity is lower. The crop stage and amount remain simulation data.
      for(const row of [1.5,4,6.5]){
        m(0,row,8,1,stage===0?'#674d3a':'#795838');
        m(0,row-1,8,.5,stage===0?'#9a754f':'#a57a4d');
        m(0,row+.5,8,.5,stage===0?'#72563e':'#8a6342');
      }
      if(stage){
        // Stable permutation of 12 stems, not a flickering random sample.
        // More grain reveals more stems; harvesting removes the highest
        // ranked stems without shifting the remaining plants to new slots.
        const count=Math.min(12,Math.max(1,Math.round(ratio*12)));
        const offset=Math.floor(S.hash(world.seed+p*3253+117)*12);
        const stalk=stage===1?'#477140':stage===2?'#58723c':'#917144';
        const leaf=stage===1?'#8cba64':stage===2?'#829850':'#bb975a';
        for(let j=0;j<3;j++){
          const row=1.5+j*2.5;
          for(let k=0;k<4;k++){
            if((5*(j*4+k)+offset)%12>=count)continue;
            const seed=S.hash(p*6337+j*1291+k*719+world.seed);
            const x0=.5+2*k+(seed>.58?.5:0);
            // A slender stem, paired leaves and a distinct upright ear.
            // The whole plant stays within its row and its field tile.
            const wave=stage===3&&animated&&speed?Math.sin(now/580+bx*.51+by*.74+j*.35+k*.28):0;
            const shift=stage===3&&wave>.60&&x0<7?.5:0;
            const tip=Math.max(.5,Math.min(7,x0+shift));
            m(x0-.5,row+.5,1.5,.5,'#624b36');
            m(x0,row-.5,.5,1.5,stalk);
            m(x0-.5,row,1,.5,leaf);
            if(seed>.40)m(x0+.5,row-.5,.5,.5,leaf);
            if(stage===1){
              m(x0,row-1,.5,.5,'#a1c47e');
              if(seed>.56)m(x0-.5,row-.5,.5,.5,'#78a55e');
              continue;
            }
            m(tip,row-1,.5,1,stage===2?'#738c47':'#a9864c');
            if(stage===3){
              // Amber sides and a short pale grain ridge give the ear
              // an upright silhouette, rather than a row of yellow blocks.
              m(tip-.5,row-1,1.5,.5,'#bf8f4d');
              m(tip,row-1.5,.5,1.5,'#e4bc69');
              m(tip+.5,row-1.5,.5,.5,seed>.5||wave>.25?'#f7d88b':'#d3a259');
              m(tip-.5,row-1.5,.5,.5,'#d9ac60');
              m(tip,row-.5,.5,.5,'#f3cb7d');
            }else{
              m(tip-.5,row-1,.5,.5,'#9cae5e');
              m(tip,row-1.5,.5,1,'#bdc875');
              m(tip+.5,row-1.5,.5,.5,'#a1b267');
            }
          }
        }
      }else{
        for(let j=0;j<3;j++){
          const step=.5+Math.floor(S.hash(p*173+j*319)*5);
          m(step,j*2.5+.5,1.5,.5,'#b08255');
        }
      }
      const bank='#a27d52',crest='#b28a58';
      if(!up){m(0,0,8,.5,bank);m(.5,0,2.5,.5,crest);m(4,0,3.5,.5,crest);}
      if(!down){m(0,7.5,8,.5,bank);m(1,7.5,3,.5,crest);}
      if(!left)m(0,0,.5,8,bank);
      if(!right)m(7.5,0,.5,8,'#8f6d47');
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
      paintHall(ctx,building,color,now,occupied,damage,mark);return;
    }
    if(type==='windmill'){
      shadow(-3.5,15);
      m(-3,5,14,3,'#786955');m(-2.5,5,13,1,'#bca88b');
      m(-.5,-5,9,11,'#8f7256');m(.5,-5,7,10,tier>=2?'#d0bb91':'#ceb08a');
      m(.5,-4,1,9,'#e9c7a4');m(6,-4,1.5,9,'#a08668');
      m(0,-7,8,2,gray[0]);m(1,-8,6,1.5,gray[1]);m(2,-9,4,1.5,gray[2]);
      for(const row of [-1.5,.5,2.5,4.5]){m(1,row,6,.5,'#a78d6b');m(row%2<0?2:5,row-.5,.5,.5,'#e1c8a0');}
      windows(2.5,-3,3,2);doorway(2.5,2,3,4);
      ctx.save();ctx.translate(x+4,y-6.5);ctx.rotate(animated?now/(tier>=2?595:760)+p:Math.PI/8);
      for(let i=0;i<4;i++){
        ctx.rotate(Math.PI*.5);
        pixel(ctx,-.5,-9,1,9,'#6e533d');
        pixel(ctx,.5,-8.5,3,7,'#d4bd91');pixel(ctx,.5,-8.5,1,7,'#f0dcb1');
        for(let at=-7.5;at<-2;at+=1.5)pixel(ctx,.5,at,3,.5,'#b09a78');
      }
      ctx.restore();
      m(2.5,-7.5,3,2.5,'#8d6e51');m(3,-7,2,1,'#d7bc85');
      return;
    }
    if(type==='watchtower'){
      // Tier one is a timber lookout. An upgraded tower reads as a stone
      // drum with a timber gallery, rather than a second low house roof.
      const stone=tier>=2, left=stone?-3.5:-2, width=stone?15:12;
      shadow(left-.5,width+1);
      m(left+.5,5.5,width-1,2.5,'#545347');
      m(left+1,5.5,width-2,1,'#b8ac91');
      if(stone){
        m(-.5,-8,9,14,'#53534c');m(0,-8,7.5,13,'#8e8270');
        m(0,-7,2.5,12,'#b0a38b');m(5.5,-7,2,12,'#716b60');
        for(const [i,row] of [-6,-3.5,-1,1.5,4].entries()){
          m(0,row,7.5,.5,'#665f52');m(0,row+.5,3,.5,'#c5b69e');
          m(i%2?2:4,row+.5,.5,1.5,'#776d5e');
        }
        m(3,-5,2,3.5,'#383936');m(3,-5,1.5,.5,'#c1b49f');
        doorway(2.5,2.5,3,3);
      }else{
        beam(.5,-6.5,12);beam(6,-6.5,12);
        for(const row of [-3,-.5,2,4.5])m(2,row,4,1,'#ab815e');
      }
      const base=stone?-10:-8;
      m(left,base,width,4,'#49362f');m(left+.5,base,width-1,2.5,'#a97a51');
      m(left+1,base+.5,width-2,1.5,'#413e3b');
      for(const xx of [left+.5,2,5.5,left+width-2])beam(xx,base-1.5,4);
      m(left,base+2,width,1,'#c49a68');m(left+.5,base+3,width-1,1,'#765340');
      const e=-3+base,h=stone?5:4;
      for(let row=0;row<h;row++){
        const inset=(h-1-row)*1.5;
        m(left+inset,e-h+row,width-2*inset,1,
          row===0?'#a9aaa0':row===h-1?'#303b40':row===1?'#768782':'#526764');
        if(row>0&&row<h-1)m(left+width-inset-2,e-h+row,2,1,'#3f5251');
      }
      m(left-1,e-1,3,.5,'#99a798');m(left+width-2,e-1,3,.5,'#99a798');
      m(1,6,6,.5,'#d2bfa0');
      const remaining=(building.hp??military)/military;
      // Two restrained material-specific damage stages, without a fake fire
      // or collapsed collision footprint. Restored/repaired HP selects them.
      if(remaining<.80){
        if(stone){
          m(4,-4,.5,1.5,'#4c4944');m(3.5,-2.5,1,.5,'#4c4944');m(3, -2,.5,1.5,'#4c4944');
          m(4.5,-4,.5,1.5,'#b5aa94');
        }else{
          m(6.5,-2,1,.5,'#44322b');m(7,-1.5,.5,1.5,'#44322b');m(6.5,-1,.5,.5,'#d3a879');
          m(2,2,2.5,.5,'#79513a');
        }
      }
      if(remaining<.45){
        if(stone){
          m(1,2,1.5,.5,'#4c4944');m(2,2.5,.5,2,'#4c4944');
          m(7.5,6,2,1,'#726a5f');m(8,6,1.5,.5,'#b1a58c');
        }else{
          m(.5,1,1.5,1,'#49332c');m(1,1,.5,.5,'#bb8a5f');
          m(5,4,2,.5,'#6e4937');m(6,6.5,3,.5,'#81583e');m(7.5,5.5,1.5,.5,'#c49b68');
        }
        m(left+1,base+2,2,.5,'#583e33');m(left+2,base+1,.5,1.5,'#583e33');
      }
      flag(stone?8:7,e-h-2,6);damage(-1,e-h-3,10);return;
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
      roof(-6.5,-10,18,['#45383e','#765050','#97695f','#c49176']);windows(-4,-3,2.5,2);windows(6,-3,2.5,2);
      doorway(1,-3,3,3.5);
      m(-5,1.5,5.5,3.5,'#6f513a');m(-4.5,1.5,4.5,1.5,'#c5a577');m(-4,4,3.5,.5,'#977453');
      m(10,2.5,5,.5,'#765239');m(10,5,5,.5,'#765239');
      for(const lance of [10.5,12.5,14.5]){m(lance,0,.5,5,'#7a593f');m(lance-.5,-1,1.5,1.5,'#c5cecb');}
      m(-1,1,6,4,'#b6a183');m(0,2,4,2,'#c4aa85');m(0,4,4,.5,'#a88c69');
      m(-9,1,1,6,'#8d6749');m(16,1,1,6,'#8d6749');
      flag(10.5,-13.5,11);damage(-3,-12.5,12);return;
    }
    if(type==='dock'){
      const {dx,dy,cx,cy,wet,firstWater,afloat,span}=pierLayout(building,world.map);
      if(dx||dy){
        const plank=(cross,along,w,h,ink)=>m(
          dx>0?cx+along:dx<0?cx-along-h:cx+cross,
          dy>0?cy+along:dy<0?cy-along-h:cy+cross,dx?h:w,dx?w:h,ink);
        for(const at of [3,10,17])if(at+2<span&&wet(0,at)){
          plank(-5,at+1,10,.5,'#bed7d438');plank(-4.5,at+2,9,.5,'#79bfd74e');
        }
        if(afloat){
          plank(-4,0,8.5,span,'#19354956');
          plank(-3.5,0,7.5,span,'#624631');plank(-3,0,6.5,span-.5,'#b78a5f');
          plank(-2.5,0,1,span-.5,'#c9a175');
          for(let at=0;at<span;at+=2){
            const r=S.hash(p*883+at*499),len=Math.min(1.5,span-at);
            plank(-3,at,6.5,len,r<.3?'#aa805b':r<.7?'#b9956a':'#c49e74');
            plank(-2.5,at,.5,len,'#d0a87b');
          }
        }
        // Crosspiece only over fully wet berths, never over a second shoreline.
        if(afloat&&span>=16&&[-6,0,6].every(c=>[span-6,span-3,span-.5].every(a=>wet(c,a)))){
          const head=span-6;
          plank(-6.5,head,13.5,6,'#19354972');plank(-6,head,12,6,'#624631');
          plank(-5.5,head+.5,11,5,'#bc966b');
          for(const at of [1,3,5])plank(-5.5,head+at,11,.5,'#e0ba88');
          for(const a of [-6,4.5]){
            plank(a,head+4,1.5,2,'#674a37');plank(a,head+4,1.5,.5,'#e2b583');
            plank(a-.5,head+3.5,2.5,.5,'#d1b78b');
          }
        }
        if(afloat&&span>=firstWater+3){
          // End-grain, two pile caps and dark bumpers make the end readable
          // against water. Nothing projects across the newly open channel.
          plank(-3,span-1,6.5,.5,'#d3b181');
          plank(-3.5,span-.5,7.5,.5,'#624631');
          for(const cap of [-3.5,2.5]){
            plank(cap,span-2,1.5,1.5,'#624631');
            plank(cap+.25,span-2,1,.5,'#f1cc91');
            plank(cap,span-.5,1.5,.5,'#4d4034');
          }
        }
        plank(-3.5,-2,7,3,'#886448');plank(-3,-2,6,1,'#c09a6b');
        for(const at of [2.5,9.5,18,23])if(afloat&&at+1.5<=span-1){
          plank(-3.5,at,1.5,1.5,'#705340');plank(2,at,1.5,1.5,'#705340');
          plank(-3.5,at,1,.5,'#d1a77e');plank(2,at,1,.5,'#d1a77e');
        }
      }
      // Raised open boathouse: roof, dark through-bays, light apron.
      // The water-running portion still ends at the actual opposite bank.
      shadow(-5,17);
      m(-5,4.5,17,3,'#554337');m(-4.5,4.5,16,2,'#b48c61');
      m(-4,4.5,15,.5,'#dbc39a');m(-4.5,6.5,16,.5,'#7c5b44');
      for(const a of [-3.5,.5,4.5,8.5])m(a,5.5,2.5,.5,'#8b6a4e');
      m(-3.5,-2,12,6.5,'#473b36');
      m(-2.5,-1.5,10,5.5,'#59615b');m(-2,2,9.5,2.5,'#786047');
      for(const a of [-3.5,1.5,6.5])beam(a,-1,5.5);
      m(-5,-2,15,1.5,'#563f33');
      m(-5,-3,15,1.5,'#315453');m(-4,-4,13,1.5,'#476f68');
      m(-2.5,-5,10,1.5,'#658c7d');m(-1,-6,7,1.5,'#85a492');
      m(-.5,-6,6,.5,'#b6c4a1');m(-4,-3.5,3,.5,'#8aab96');m(6,-3,3.5,.5,'#2e4f4d');
      for(const a of [-4,0,4,8])m(a,-2.5,.5,1.5,'#223d3d');
      for(const [a,row] of [[-4,3.5],[8,2.5],[9.5,4.5]]){
        m(a,row,2.5,2.5,'#755038');m(a,row,2,.5,'#e0b57e');
        m(a+.5,row+.5,1,1.5,'#bc8f60');
      }
      if(dx||dy){
        // Shore signal sits by the shed, not on unverified water.
        m(10,-6,.5,9,'#5a4539');m(10,-6,.5,3,'#a78964');
        m(9.5,-4,1.5,1.5,'#673f35');m(10,-3.5,.5,.5,'#f7c47d');
        m(10.5,-5.5,2.5,1.5,color);m(11,-5,1.5,.5,'#f5d99e');
      }
      return;
    }
    if(type==='well'){
      // Open timber windlass above an octagonal stone shaft. The still
      // water and bucket are fixed construction details, not fictitious
      // water collection. Keep the opening visible from the same viewpoint.
      shadow(-2.5,13);
      beam(-.5,-4.5,8.5);beam(7.5,-4.5,8.5);
      m(-1.5,-5.5,11.5,1.5,'#634331');m(-1,-5.5,10.5,.5,'#d1ad75');
      m(-.5,-4,1,1.5,'#a77a4f');m(7.5,-4,1,1.5,'#a77a4f');
      m(.5,-2.5,7.5,1,'#594335');m(1,-2.5,6.5,.5,'#ba905e');
      // Windlass axle and external hand crank.
      m(7.5,-3,1.5,2,'#614b39');m(8,-3,1,.5,'#d0af7a');
      m(9,-2.5,1,2,'#4d4037');m(9,-.5,1.5,.5,'#a98560');
      // Elevated masonry body: alternating joints under the stone rim.
      m(-1,3.5,10,4,'#504c48');m(-2,3.5,12,2.5,'#6f6b60');
      m(-1.5,4.5,11,2,'#8f8671');m(-.5,6.5,9,1,'#6b6659');
      m(0,6.5,8,.5,'#9e9580');
      for(const at of [-.5,2.5,5.5,8])m(at,5,.5,1.5,'#5d574d');
      m(1,6.5,.5,1,'#4d4b44');m(4.5,6.5,.5,1,'#4d4b44');
      // The low polygonal lip and recessed dark-blue water are recognisable
      // even at a 2x logical pixel view; no square water trough silhouette.
      m(.5,1.5,7,1,'#c7b795');m(-1,2,10,1,'#b6a58b');
      m(-2,2.5,12,2,'#b49f81');m(-1,4.5,10,1,'#c8b79b');
      m(.5,5.0,7,.5,'#d8c8a5');
      m(1,2,6,1,'#464d4a');m(-.5,2.5,9,1.5,'#344b54');
      m(.5,4,7,.5,'#496c76');m(.5,3,6.5,.5,'#58838a');
      m(1.5,3,2,.5,'#a0b9a9');
      m(-1.5,2.5,.5,1.5,'#e1caa4');m(8.5,2.5,1,1.5,'#837563');
      // The rope descends to the small resting bucket above the opening.
      m(3.5,-2.5,.5,4.5,'#c9b793');m(3,0,1.5,.5,'#e0c89c');
      m(2.5,.5,2.5,1.5,'#5d493a');m(3,.5,1.5,.5,'#d1ab77');
      m(3,1.5,1.5,.5,'#87674b');
      return;
    }
    if(type==='mine'||type==='quarry'){
      const mine=type==='mine',resources=S.RESOURCE;
      // A facility is not a resource deposit. Its silhouette must not erase
      // nearby stone, iron or gold, even when the deposit touches its plot.
      let screen=false;
      const valid=[];
      for(let dy=-2;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const xx=bx+dx,yy=by+dy;
        if(xx<0||yy<0||xx>=WIDTH||yy>=HEIGHT){screen=true;continue;}
        const at=yy*WIDTH+xx,kind=world.map.resource[at];
        const ore=kind===resources.stone||kind===resources.iron&&world.ironRevealed||kind===resources.gold;
        if(S.isWater(world.map.tiles[at]) || (ore && world.map.stock[at]>=.65)){
          screen=true;continue;
        }
        valid.push([xx,yy]);
      }
      if(screen){
        ctx.save();ctx.beginPath();
        for(const [xx,yy] of valid)ctx.rect(xx*P,yy*P,P,P);
        ctx.clip();
      }
      shadow(-3.5,15);
      if(mine){
        // Headworks: an excavated, timber-framed dark entrance and low
        // stepped retaining rock, not a roofed house or a fake ore vein.
        m(-2.5,4,13,3.5,'#474b47');m(-2,4,12,1,'#939082');m(-1.5,6.5,12,.5,'#6a6558');
        m(-2.5,-.5,3,5,'#686d68');m(-2,-2.5,3.5,2.5,'#8e9182');
        m(-1,-4,3,2.5,'#929489');m(.5,-5.5,3.5,2,'#acaa98');
        m(3,-6.5,3,1.5,'#bdbbab');m(6,-5,2.5,3,'#7a8078');
        m(7.5,-2.5,3,6.5,'#555d58');m(9,0,1.5,4,'#414b45');
        m(-2,1.5,2.5,.5,'#a7aa98');m(8,-1,1.5,.5,'#94978a');
        // Dark stepped shaft and layered timber lintel.
        m(1,-3,6.5,7.5,'#352f29');m(2,-3.5,4.5,.5,'#352f29');
        m(2,-2,4.5,6.5,'#211e1e');
        beam(.5,-3.5,8);beam(7,-3.5,8);
        m(-.5,-4.5,9.5,1.5,'#674a35');m(0,-4.5,8.5,.5,'#c5a075');
        m(1,-3.5,7,.5,'#3c3328');
        m(1.5,-3,1,1,'#a78a65');m(6,-3,1,1,'#a78a65');
        // A fixed timber loading apron, no animated cart or pretend stock.
        m(1,4.5,7,2,'#8a7458');m(1.5,4.5,6,.5,'#bea27d');
        m(2,5,1,1.5,'#665640');m(5.5,5,1,1.5,'#665640');
        m(.5,6.5,8,.5,'#c3ad88');
      }else{
        // Open cutting terrace plus a small fixed wooden lifting frame:
        // it has no roof and is visually distinct from a natural rock pile.
        m(-3,3,14,4.5,'#6a685d');m(-2.5,3,13,1.5,'#b3a993');
        m(-2,-1,12,4,'#8f8d80');m(-1.5,-2,11,2,'#beb49c');
        m(-1,-3,9.5,1.5,'#d1c5aa');m(-.5,-3.5,7.5,.5,'#e0d4b9');
        m(-2,1,5,3,'#aeab99');m(-1.5,.5,4.5,1,'#d2c9ae');
        m(5.5,1,4.5,2.5,'#727a70');m(6,.5,3.5,1,'#aaa58e');
        m(3,0,.5,5,'#59594f');m(5,.5,.5,3,'#716956');
        m(-2,5,5,1.5,'#928b79');m(-1.5,4.5,4.5,.5,'#c2b89c');m(5,4,5,1.5,'#b3aa93');
        m(5.5,3.5,4,.5,'#d3c7ad');m(5,5,5,.5,'#7b7c6d');
        m(7,6,2.5,1,'#9e9988');m(7.5,5.5,1.5,.5,'#c9c0a9');m(-1,7,2,.5,'#b6ad95');
        beam(-2,-5.5,9.5);beam(8.5,-5.5,9.5);
        m(-2.5,-6.5,12.5,1.5,'#72523b');m(-2,-6.5,11.5,.5,'#c09a70');
        m(-1,-5,1,1,'#9d7956');m(0,-5.5,1,.5,'#9d7956');
        m(7.5,-5,1,1,'#9d7956');m(6.5,-5.5,1,.5,'#9d7956');
        m(3,-5,1.5,1,'#52493b');m(3.5,-4,.5,4.5,'#967d5d');
        m(3.5,.5,1,.5,'#5d594d');m(4,0,.5,.5,'#b0a48b');
      }
      if(screen)ctx.restore();
      return;
    }
    if(type==='house'){
      const regional=tier<=2?houseRegion(p):null;
      if(regional){
        shadow(-5,18);
        ctx.drawImage(regionHouseSprite(regional,tier),x-7,y-13);
        const hill=regional==='hill';
        // The warm entry is part of the same house silhouette, and lights
        // only for real indoor occupancy. Smoke remains ornamental.
        if(occupied){m(3,0,2,3,'#be8a51');m(3,2,2,1,'#f1c27e');}
        if(!pickMask&&(occupied||tier===2))buildingSmoke(ctx,x+(hill?9:regional==='shore-right'?6:1),y-(hill&&tier===2?12:8),now,p,occupied?.22:.13);
        return;
      }
      if(tier>=3){
        const plan=Math.min(5,tier),wingLeft=S.hash(p*419+54)<.5;
        const w=15+plan;shadow(4-w/2,w);
        ctx.drawImage(estateSprite(plan,wingLeft),x-7,y-13);
        if(occupied){
          m(3,5,2,1,'#eec287');
          if(!pickMask)buildingSmoke(ctx,x+7,y+(plan===3?-7:-10),now,p,.20);
        }
        return;
      }
      // House families share a single front projection and central walkable door.
      const form=Math.floor(S.hash(p*619+71)*3);
      const style=tier===1?(form===0?'straw':form===1?'timber':'clay'):
        (form===1?'clay':'slate');
      const materials={
        straw:['#624632','#936337','#b38245','#cf9c56','#e2b66b','#f1cc85'],
        timber:['#473932','#634839','#82604a','#9c7457','#b68d69','#d0a980'],
        clay:['#513735','#79453a','#9a5745','#ad6850','#cf8964','#e7ab7e'],
        slate:['#303c46','#465665','#536778','#637b8b','#8099a4','#aabbb9']
      };
      const [rim,shade,coat,lit,shine,ridge]=materials[style];
      const w=tier===1?(form===1?12.5:form===2?16:15):16;
      const l=4-w/2,r=l+w,top=tier===1?(form===0?-8.5:form===1?-7.5:-7):-9;
      const roofDepth=tier===1?(form===2?5:form===1?8:6):7;
      const eave=top+roofDepth;
      shadow(l-.5,w+1);
      if(tier===1&&form===2){
        // Low side bay on the clay cottage, no change in its collision tile.
        m(l-1,1,3.5,4.5,'#957358');m(l-1.5,.5,4.5,1.5,rim);m(l-1,.5,3,.5,coat);
        m(l-.5,4,1.5,1.5,'#5d4940');
      }
      m(l+1,5.5,w-2,1.5,'#6c675a');m(l+1.5,5.5,w-3,.5,'#b6a68a');
      m(l+1.5,eave,w-3,5.5-eave,'#a28565');
      m(l+2,eave+1,w-4,4.5-eave,'#cfb998');
      m(l+2,eave+1,w-4,1,'#a28e73');
      m(r-4,eave+1,2,4.5-eave,'#a29278');
      for(const xx of [l+2,r-3]){m(xx,eave+.5,.75,5-eave,'#6e5444');m(xx+.5,eave+1,.5,4.5-eave,'#a4815f');}
      if(tier===1&&style==='timber')for(let yy=eave+2;yy<5.5;yy+=1)m(l+2,yy,w-4,.5,'#ae8b67');
      if(tier>=2||form!==1){windows(l+3,2,2.5,2);if(tier>=2)windows(r-5.5,2,2.5,2);}
      doorway(2.5,1.5,3,4.5);m(2,6,4,1,'#bfaa81');m(2.5,7,3,.5,'#a08d70');
      // Roof plane slopes from ridge to eave; short staggered strokes denote the material.
      for(let row=0;row<roofDepth;row++){
        const corner=row===roofDepth-1?0:Math.max(.5,half((roofDepth-1-row)*(tier===1?(form===1?.8:form===2?.65:.95):.75)));
        const a=l+corner,ww=w-corner*2,yy=top+row;
        m(a,yy,ww,1,row===0?shine:row<3?lit:row===roofDepth-1?rim:coat);
        if(row>0&&row<roofDepth-1){
          m(r-corner-2,yy,2,1,shade);
          m(a+.5,yy,.5,.5,row<=3?ridge:shine);
          if(style==='straw'){
            for(let xx=a+1.5;xx<a+ww-2;xx+=2.5)m(xx+row%2*.5,yy,(xx+row)%2<1?1:.5,.5,row<3?ridge:shade);
          }else if(row%2===0){
            m(a,yy+.5,ww,.5,shade);
            for(let xx=a+2+(row%4)*.5;xx<a+ww-1;xx+=2.5)m(xx,yy,.5,.5,shine);
          }
        }
      }
      const ridgeGap=half((roofDepth-1)*(tier===1?(form===1?.8:form===2?.65:.95):.75));
      m(l+ridgeGap,top-.5,w-ridgeGap*2,.5,ridge);
      if(tier>1){
        m(l, eave-1,2,.5,shine);m(r-2,eave-1,2,.5,shine);
        m(l+ridgeGap-1,top-1,.75,1.5,shine);m(r-ridgeGap,top-1,.75,1.5,shine);
      }else if(form===1){
        m(r-3.5,top+3,1.5,3,'#6b5d4e');m(r-4,top+3,2.5,.5,'#a7957c');
      }
      if(occupied)m(3,3.5,1,.5,'#f4c278');
      if(form!==2||occupied)buildingSmoke(ctx,x+r-5,y+top+1,now,p,occupied?.22:.13);
      return;
    }
    if(type==='granary'&&building.design==='relief-granary'){
      const w=21,l=4-w/2;shadow(l,w);
      m(l+1,4,w-2,2.5,'#746454');m(l+1.5,4.5,w-3,.5,'#b3a48c');
      m(l+2,-5,w-4,9.5,'#806952');m(l+2.5,-4.5,w-5,8.5,'#bca17d');
      m(l+3,-4,1.5,8.5,'#72483a');m(l+3,-4,.5,8,'#b46c4b');
      m(l+w-4.5,-4,1.5,8.5,'#72483a');m(l+w-4.5,-4,.5,8,'#b46c4b');
      windows(l+5,-1.5,3,2.5);windows(l+w-8,-1.5,3,2.5);
      m(1,-2,6,6.5,'#524236');
      const flow=operation?.type==='granary-flow'?operation:null;
      if(flow){
        const phase=Math.max(0,Math.min(1,flow.phase)),open=Math.max(.5,q(Math.sin(phase*Math.PI)*2.5));
        m(1.5,-1.5,5,5.5,'#332c27');
        m(1.5,-1.5,2.5-open,5.5,'#947553');m(4+open,-1.5,2.5-open,5.5,'#947553');
        m(2,3,4,.5,flow.kind==='deposit'?'#d8b367':'#f1d18b');
        // Small symbolic grain glints at the actual door, never a fake
        // worker or another thrown delivery. Only real positive transfers.
        for(let i=0;i<3;i++){
          const step=(phase+i*.17)%1;
          const dy=flow.kind==='deposit'?3-step*3:1+step*3;
          m(3+((i%2)*2-.5),q(dy),.5,.5,i===1?'#fff0bc':'#d8a95c');
        }
      }else{m(1.5,-1.5,5,5.5,'#71604b');m(3.5,-1.5,1,5.5,'#514438');}
      m(1.5,3,4.5,.5,'#9e7c55');m(1,4.5,6,1,'#b3a18a');m(.5,5.5,7,1,'#d1b997');
      roof(l,-10,w,['#293a3c','#425b59','#768c82','#bec5ab'],false);
      m(l+1,-5,w-2,.5,'#2e3e3b');m(.5,-5,7,2.5,'#5b4532');m(1,-4.5,6,.5,'#d0b577');
      m(2,-4,1,1,'#e4c887');m(3.5,-4,1,1,'#e4c887');m(5,-4,1,1,'#e4c887');
      // Grain sacks reflect actual reserve tiers, not fantasy full storage.
      const reserve=Number.isFinite(building.reliefWheat)?building.reliefWheat:0;
      const sack=a=>{m(a+.5,2.5,1.5,1,'#bca176');m(a,3.5,2.5,2,'#826647');m(a+.5,3.5,1.5,1.5,'#d2b88b');m(a+1,2.5,.5,.5,'#f0d6a5');};
      if(reserve>0)sack(l+3);
      if(reserve>=16)sack(l+w-5.5);
      return;
    }
    if(type==='granary'){
      // Elevated, ventilated public store, not an ordinary house. The
      // lower open stilt space and fixed stair are structural, not stock.
      const w=tier>1?21:19,l=4-w/2;
      shadow(l,w);
      m(l+1,4,w-2,3,'#4d493b');
      for(const a of [l+2,l+5,w+l-6,w+l-3]){
        m(a,3,1.5,4.5,'#57483e');m(a,3.5,.5,3.5,'#b09570');
        m(a-.5,6.5,2.5,1,'#a5a08a');m(a-.5,6.5,2.5,.5,'#c6bda3');
      }
      m(l+1,3,w-2,1.5,'#785a40');m(l+1.5,3,w-3,.5,'#d7b281');
      m(l+1.5,-3,w-3,6,'#79634b');m(l+2,-2.5,w-4,5.5,'#c2a178');
      for(let i=l+2;i<w+l-1;i+=2)m(i,-2,.5,5,'#a08969');
      // Broad upper ventilation shutter on each side of the double door.
      for(const a of [l+2.5,l+w-6]){
        m(a,-1.5,3.5,2.5,'#534838');m(a+.5,-1,2.5,.5,'#a88b61');
        m(a+.5,0,2.5,.5,'#a88b61');m(a,-1.5,3.5,.5,'#d9b98a');
      }
      m(1,-1.5,6,4.5,'#5e4734');m(1.5,-1,5,4,'#9b754c');
      m(3.5,-1,1,4,'#71583d');m(1.5,0,5,.5,'#626055');m(1.5,2,5,.5,'#626055');
      m(3,1,.5,.5,'#d6b47a');m(4.5,1,.5,.5,'#d6b47a');
      // Entrance steps and grain emblem are permanent fixtures, not sacks.
      m(1,3.5,6,1,'#9d7d56');m(.5,4.5,7,1,'#b79a70');m(0,5.5,8,1,'#c7ad82');
      roof(l,-8,w,['#574c3c','#92764b','#b09159','#d4b476'],true);
      m(l+4,-8,w-8,.5,'#e2c48f');m(l+2,-5,w-4,.5,'#a88a58');
      m(2.5,-4.5,3,2,'#6e5239');m(3.5,-4,.5,1,'#efcd85');m(3,-4,.5,.5,'#efcd85');m(4.5,-4,.5,.5,'#efcd85');
      return;
    }
    if(type==='forge'){
      // Read as a smithy even when cold: low masonry, tall chimney,
      // arched stone furnace and an actual fixed anvil on the forecourt.
      shadow(-4,16);
      m(-3,4.5,14,2.5,'#55594f');m(-2.5,4.5,13,1,'#a9a18b');m(-2,6.5,12,.5,'#868171');
      m(-2,-3,12,7.5,'#827565');m(-1.5,-2.5,11,6.5,'#a6a08a');
      for(let z=-2;z<3;z+=2){m(-1.5,z,5,.5,'#736f61');m(1,z+.5,.5,1.5,'#80786a');}
      roof(-3,-7,13,['#353d42','#4d5558','#6e7675','#a0a39a']);
      m(6,-8.5,3.5,9.5,'#514946');m(6,-8.5,1,9,'#99907d');
      m(5.5,-9,4.5,1,'#c0b49b');m(6.5,-8,2.5,.5,'#514d44');
      for(let z=-6.5;z<0;z+=2)m(6,z,3,.5,'#9a8673');
      // The stepped pale masonry arch makes the fire opening readable.
      m(4,-.5,6.5,5.5,'#625a4f');m(4.5,-.5,5.5,.5,'#cfb99a');
      m(4,0,1,4.5,'#b8a58d');m(9.5,0,1,4.5,'#8f7b66');
      m(5,0,4.5,1,'#b9a68d');m(5.5,1,3.5,3.5,'#322b29');m(6,.5,2.5,.5,'#322b29');
      m(4.5,5,5.5,.5,'#d0b89a');m(4,4.5,6.5,.5,'#77675a');
      // Anvil, horn, neck and foot; never colour it as a magical active fire.
      m(-2.5,1,6,.5,'#343e41');m(-2,1.5,5,1,'#79888a');m(-2,1.5,3,.5,'#c2d0c8');
      m(-1,2.5,3,1,'#536164');m(-.5,3.5,2,1,'#404d50');
      m(-1.5,4.5,4,1,'#646f6c');m(-1.5,4.5,4,.5,'#87948c');
      const operating=operation?.type==='forge';
      const heat=operating?Math.min(1,.30+operation.progress*.27):0;
      if(operating){
        const flick=animated&&operation.running?q(Math.sin(now/83+p)*.5):0;
        m(5.5,3.5,3.5,1,'#8c4935');m(5.5,3,3.5,1,'#b5613f');
        m(6,2.5+flick,2.5,1.5,heat>.65?'#ec874c':'#bc6748');
        m(6.5,3,1.5,.5,heat>.65?'#ffcc79':'#eaa36a');
        if(heat>.65){m(5,2,.5,2,'#d18950');m(9,2,.5,2,'#ae6845');}
        const beat=operation.phase;
        if(beat>.57&&beat<.69)m(0,1,1,.5,heat>.65?'#ffc475':'#d8996b');
        if(operation.running)buildingSmoke(ctx,x+8.5,y-9,now,p,.18+heat*.25);
      }
      return;
    }
    if(type==='workshop'){
      // A permanent open woodworking bay, visible bench and fixed rack mean
      // the idle craft shop is not mistaken for a closed house.
      shadow(-5,18);
      m(-4,4.5,16,2.5,'#736352');m(-3.5,4.5,15,.5,'#bea987');
      m(-3,-3,13,8,'#a88868');m(-2.5,-2.5,12,7,'#c19d79');
      roof(-4,-8,16,['#563b3d','#855554','#a16b58','#c78f70']);
      m(-2.5,-2,12,6.5,'#5c4540');m(-2,-1.5,11,5.5,'#493c34');
      m(-2.5,-2,12,.5,'#321f20');
      beam(-3,-2.5,7.5);beam(9,-2.5,7.5);
      m(-3,-2.5,13,1,'#815646');m(-2.5,-2.5,12,.5,'#c08a68');
      // Fixed timber bench and vice; the shelf is furniture, not inventory.
      m(-1.5,1.5,6.5,1.5,'#8c6440');m(-1.5,1.5,6.5,.5,'#e0b47b');
      m(-1,3,1,2,'#b78a5e');m(3.5,3,1,2,'#75533c');
      m(-.5,4,4,.5,'#986b46');
      m(2.5,1,2,1,'#65716c');m(3,1,1,.5,'#c7c8ac');
      // Readable short tool board and hanging hammer/saw in the darker bay.
      m(6,-1,2.5,3.5,'#795d46');m(6,-1,2.5,.5,'#b48e66');
      m(6.5,-.5,.5,2,'#bd9567');m(6,-.5,1.5,.5,'#adb6a8');
      m(7.5,.5,.5,1.5,'#b5c5b6');m(7.5,.5,1,.5,'#ebdcc0');
      m(5.5,3,3.5,.5,'#aa835d');m(5.5,3.5,1,1,'#705139');
      if(operation?.type==='craft'){
        // Actual arrived crafter only: tool movement within the real bay.
        const strike=operation.phase>=.56 && operation.phase<=.71;
        m(strike?2.5:1.5,strike?.5:-.5,strike?1.5:.5,strike?.5:1.5,'#d6b080');
        m(strike?3.5:1,strike?.5:-.5,strike?.5:1.5,.5,'#c6b6a1');
        if(strike){m(4,1,.5,.5,'#ded4b8');m(4.5,1.5,.5,.5,'#c1baa8');}
      }
      return;
    }
    const l=-3;
    shadow(l,14);m(-1.5,0,11,6.5,'#ab9377');roof(l,-5,14,gray);
    windows(-.5,2.5);doorway(3.5,2,3,4.5);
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

  function residentTool(task,camp,unit) {
    switch(task?.type){
      case 'gather':
        if(task.field)return 'sickle';
        if(task.kind===S.RESOURCE.wood)return 'axe';
        if(task.kind===S.RESOURCE.stone || task.kind===S.RESOURCE.iron || task.kind===S.RESOURCE.gold)return 'pick';
        if(task.kind===S.RESOURCE.food)return 'basket';
        break;
      case 'build':
      case 'assistBuild':
        if(camp?.project?.p===task.target&&camp.project.type==='field'&&
          (task.type==='assistBuild'||camp.project.worker===unit?.id))return 'hoe';
        return 'hammer';
      case 'repair': return 'hammer';
      case 'craft':
      case 'forge': return S.settlementSim.industrySiteAvailable(world,camp,task.target,task.type)&&
        S.settlementSim.industryInputAvailable(camp,task.type)?'hammer':null;
      case 'fish': return 'rod';
      case 'extinguish': return 'bucket';
      case 'aidWounded': return 'careKit';
      case 'hunt': return 'bow';
    }
    return null;
  }

  const half=value=>Math.round(value*2)/2;
  function workPose(tool,phase,animate){
    if(phase<0)return null;
    const t=animate?phase:.28;
    if(tool==='rod'){
      const tug=t>.52&&t<.78?.5:0;
      return {sweep:t,press:0,reach:.5+tug,hand:tug-.5};
    }
    if(tool==='basket')return {sweep:t,press:t>.30&&t<.74?.75:0,reach:t>.32&&t<.75?1.5:.5,hand:t>.40&&t<.68?.5:0};
    if(tool==='careKit')return {sweep:t,press:.5,reach:.5,hand:.5};
    if(tool==='bucket'||tool==='bow')return {sweep:t,press:0,reach:.5,hand:0};
    const swing=t<.3?.43*(1-t/.30):t<.49?((t-.30)/.19)**2:t<.63?1:1-.61*(t-.63)/.37;
    const cut=tool==='sickle', pick=tool==='pick', hoe=tool==='hoe', press=hoe&&swing>.48?1:cut&&swing>.38?1:(pick&&swing>.68?.75:swing>.65?.5:0);
    return {sweep:swing,press,reach:hoe?.5+swing*.5:cut?.5+1.15*swing:swing>.62?1:0,hand:hoe&&swing>.48?1:cut?.5:swing>.63?.5:-.5};
  }
  // The chosen tile must be real fishable water beside the actual work
  // station. No invented catch, no extra simulation or saved state.
  function fishingAnchor(p,facing){
    const wet=q=>q>=0&&(world.map.tiles[q]===T.sea||world.map.tiles[q]===T.shallow)&&!world.map.fire?.[q];
    const x=S.xOf(p),y=S.yOf(p);
    const banks=S.settlementSim.neighbors(p).filter(wet).sort((a,b)=>{
      const score=q=>(world.map.tiles[q]===T.sea?3:2)+.35*(Math.sign(S.xOf(q)-x)===facing);
      return score(b)-score(a)||a-b;
    });
    const q=banks[0]??(world.map.tiles[p]===T.shallow&&wet(p)?p:-1);
    if(q<0)return null;
    const dx=S.xOf(q)-x,dy=S.yOf(q)-y;
    // Keep the float and its little ripple well inside one real water tile;
    // same-cell fishing casts away from the torso instead of at its feet.
    return {p:q,x:S.xOf(q)*P+(q===p?4+facing*1.5:4-dx*.5),
      y:S.yOf(q)*P+(q===p?5:4-dy*.5),facing:Math.sign(dx)||facing};
  }
  function drawFishingRig(ctx,x,y,anchor,phase,pickMask=false){
    const fx=half(anchor.x),fy=half(anchor.y),dx=fx-x,dy=fy-y,len=Math.max(1,Math.hypot(dx,dy));
    const bend=phase>.52&&phase<.78?.5:0;
    const tx=half(x+dx/len*3.5),ty=half(y+dy/len*1.5-2.5-bend);
    // Bamboo rod alone participates in resident picking; the long line and
    // the water float are visual accessories rather than a remote hitbox.
    for(let i=0;i<=8;i++){
      const u=i/8,px=half(x+(tx-x)*u),py=half(y+(ty-y)*u);
      pixel(ctx,px,py,.5,.5,i%3===0?'#e0bf82':'#966d40');
    }
    if(pickMask)return;
    const steps=Math.max(1,Math.ceil(Math.hypot(fx-tx,fy-ty)*2));
    for(let i=1;i<steps;i++){
      const t=i/steps;
      pixel(ctx,half(tx+(fx-tx)*t),half(ty+(fy-ty)*t),.5,.5,'#c3d9cdad');
    }
    // Float rests at the actual water surface. Animation is only a small
    // ripple, not an assertion of a catch before the haul really begins.
    const ripple=phase>.48&&phase<.82?1.5:1;
    pixel(ctx,fx-ripple,fy+.5,1,.5,'#a9d6cf9c');
    pixel(ctx,fx+ripple-1,fy+.5,1,.5,'#a9d6cf9c');
    pixel(ctx,fx-.5,fy-.5,1,1,'#b96142');
    pixel(ctx,fx-.5,fy-1,1,.5,'#f3e1b2');
  }
  function drawTool(ctx,x,y,facing,tool,swing,working=true,fireThrow=false) {
    x=half(x);y=half(y);
    const mark=(dx,dy,w,h,ink)=>pixel(ctx,x+(facing>0?dx:-dx-w),y+dy,w,h,ink);
    const wood='#815439', silver='#c9dcdf', edge='#eef4eb';
    if(tool==='careKit'){
      // Wrapped linen and a small wooden food/medicine case, not inventory.
      mark(0,0,2,.5,'#ffebc4');mark(-.5,.5,3,2,'#4d4b36');
      mark(0,.5,2,1.5,'#b69970');mark(0,.5,2,.5,'#e7d6ab');
      mark(.5,1,.5,1.5,'#f2e9d0');mark(0,1.5,1.5,.5,'#e9e0c6');
      mark(2,1,.5,1,'#729e87');return;
    }
    if(tool==='basket'){
      mark(-.5,.5,2.5,1.5,'#7b5335');mark(0,.5,2,1,'#ba8753');mark(0,1,2,.5,'#e1ac6d');
      // Empty until the actual residentLoad branch draws carried berries.
      mark(.5,.5,1,.5,'#65472d');
      return;
    }
    if(tool==='bucket'){
      if(fireThrow){
        // A half-grid tilted bucket only during a confirmed real throw.
        mark(-.5,.5,2.5,.5,'#c4d9d5');mark(-.5,1,2.5,1,'#356d88');
        mark(0,1.5,1.5,.5,'#275268');mark(1.5,.5,1,.5,'#eff9e9');
        mark(-.5,.5,.5,1,'#8bacbc');mark(2,1,.5,.5,'#79cedb');return;
      }
      mark(0,0,1.5,.5,'#bce9ee');mark(0,.5,.5,1,silver);mark(1,.5,.5,1,silver);
      mark(-.5,1,2.5,1.5,'#377da0');mark(-.5,1,2.5,.5,'#a8edec');mark(0,2,1.5,.5,'#60b6cf');
      return;
    }
    if(tool==='bow'){
      mark(0,-.5,1,.5,'#f1c78d');mark(1,0,.5,2,wood);mark(0,2,1,.5,'#e0a970');
      mark(0,0,.5,2,'#f9e8be');return;
    }
    if(tool==='rod'){
      if(!working){
        // Stowed upright during travel. No fishing line or bobber until
        // the worker is actually at a valid fishing task destination.
        for(let i=0;i<7;i++)mark(half(i*.25),1-i*.5,.5,.5,i%2?'#d7af72':'#8e663f');
        mark(0,.5,1,.5,'#5a5140');
        return;
      }
      for(let i=0;i<6;i++)mark(i*.5,1-i*.5,.5,.5,i%2?'#d7af72':'#8e663f');
      mark(3,-1,.5,swing>.58?3:2.5,'#a8c6c2');
      mark(2.5,swing>.58?2:1.5,1,.5,'#b96855');
      return;
    }
    const lowCut=tool==='sickle', vertical=tool==='pick'||tool==='hammer';
    const angle=!working?-1.30:tool==='hoe'?(-.95+1.65*swing):lowCut?(.82-1.17*swing):(-2.05+2.31*swing);
    const length=tool==='hoe'?3.3:tool==='pick'?3.4:tool==='axe'?3.0:tool==='hammer'?2.2:2.55;
    const headX=half(.34+Math.cos(angle)*length),headY=half(.62+Math.sin(angle)*length+(lowCut?1.1:tool==='hoe'?.5:0));
    for(let i=0;i<9;i++){
      const f=i/8;
      mark(half(headX*f),half(.7+(headY-.7)*f),.5,.5,i===0?'#e1b683':wood);
    }
    if(tool==='axe'){
      mark(headX-.5,headY,1.5,.5,'#4c5e60');mark(headX+.5,headY-.5,1,1.5,swing>.65?edge:silver);
      mark(headX+1,headY-.5,.5,1.5,edge);
    }else if(tool==='pick'){
      mark(headX-1,headY-.5,2.5,.5,edge);
      mark(headX-1,headY,.5,.5,'#8eafb6');mark(headX+1,headY,.5,.5,'#a6bcc4');
    }else if(tool==='hoe'){
      // Long wooden shaft and the offset L-shaped flat blade of a hoe.
      mark(headX-.5,headY-.5,1.5,.5,'#637775');
      mark(headX+.5,headY,1,1,'#8c9b98');mark(headX+.5,headY,.5,1,edge);
      mark(headX+.5,headY+.5,1.5,.5,'#5d706c');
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
      if(foodKind==='unknown'){
        // A legacy or restored delivery records food but not its substance.
        // Use a neutral tied sack, not a fictional berry/fish payload.
        mark(-1.5,-2.5,3,2,'#76563d');mark(-1,-2,2,1.5,'#c4a275');
        mark(-.5,-3,1,.5,'#805e3b');mark(-.5,-2.5,1,.5,'#e5ce9c');
        mark(-1,-1,2,.5,'#a28154');
      }else if(foodKind==='wheat'){
        // A tied sheaf: individual golden ears, narrowing stalks and
        // the dark string across the base, rather than a gold brick.
        mark(-1.5,-1.5,3,1,'#a7793b');
        mark(-2,-2.5,1,1.5,'#b17e35');mark(-1.5,-3,.5,1,'#f6df87');
        mark(-1,-3,1,2,'#dca54a');mark(-.5,-3,.5,1,'#fff0a1');
        mark(0,-2.5,1.5,1.5,'#dca64a');mark(.5,-3,.5,1,'#ffe287');
        mark(1.5,-2.5,.5,1.5,'#aa7937');mark(1,-2,.5,1,'#f6cf6d');
        mark(-1,-1.5,2,.5,'#775332');mark(-.5,-1,1,.5,'#e9bc66');
      }else if(foodKind==='bread'){
        mark(-2,-2,4,1.5,'#8e5939');mark(-1.5,-2.5,3,1.5,'#d9a35e');
        mark(-1,-2.5,2,.5,'#ffe1a0');mark(-.5,-2,.5,.5,'#9e623e');mark(.5,-1.5,.5,.5,'#a66c43');
      }else if(foodKind==='meat'){
        mark(-2,-2,3.5,1.5,'#a34449');mark(-1.5,-2.5,2.5,1.5,'#d4776a');
        mark(-1.5,-2.5,1,.5,'#f0a69a');mark(.5,-1.5,1,.5,'#f0bc9a');
        mark(1,-1.5,1,.5,'#fff0cf');mark(1.5,-2,.5,1,'#e4d8ba');
      }else if(foodKind==='fish'){
        // Tapered head and a forked tail; a real fish cargo should not
        // resemble a blue rectangular crate.
        mark(-2.5,-2.5,1,.5,'#527f95');mark(-2.5,-1,1,.5,'#527f95');
        mark(-2,-2,1,1,'#689ab1');mark(-1,-2.5,2.5,.5,'#5d8d9e');
        mark(-1.5,-2,3.5,1,'#91c1cd');mark(-1,-1,2.5,.5,'#507b91');
        mark(-1,-2,2,.5,'#d8ebe7');mark(1,-2,.5,.5,'#2d4b59');
      }else{
        mark(-2,-2,4,1.5,'#8c5c3c');mark(-2,-2,4,.5,'#e0a670');
        mark(-1.5,-2.5,1,1,'#d77a66');mark(0,-2.5,1.5,1,'#d77a66');
      }
    }else if(kind==='fitting'){
      // Finished iron brackets: distinct from unrefined metal carried from a mine.
      mark(-2,-2.5,4,2,'#43505b');mark(-1.5,-2.5,1,2,'#a8c3c9');
      mark(-1,-2.5,2.5,.5,'#e4eeec');mark(1,-2.5,.5,1.5,'#849fa8');
      mark(-1,-1.5,2.5,.5,'#b8cfd3');mark(-.5,-2,1,.5,'#536b72');
    }else if(kind==='constructionStone'||kind==='constructionIron'){
      // Strap mixed, actually reserved building supplies together, not another timber-only bundle.
      mark(-2.5,-2.5,4.5,2,'#694b33');mark(-2.5,-2.5,4.5,.5,'#bc8754');
      mark(-2,-3,2.5,1.5,'#646e68');mark(-1.5,-3,1.5,.5,'#c0c9bd');
      if(kind==='constructionIron'){
        mark(.5,-2.5,1.5,1.5,'#506777');mark(.5,-2.5,1.5,.5,'#d4e6e3');
      }else{
        mark(.5,-2.5,1.5,1.5,'#9ca49b');mark(.5,-2.5,1.5,.5,'#d0d8ca');
      }
      mark(-.5,-2,.5,1.5,'#4e3828');mark(-2.5,-1,4.5,.5,'#94673f');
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

  function drawMasonryHammer(ctx,x,y,tx,ty,swing){
    const angle=Math.atan2(ty-y,tx-x)+(1-swing)*1.25;
    const reach=Math.min(3,Math.max(1.5,Math.hypot(tx-x,ty-y)));
    const hx=half(x+Math.cos(angle)*reach),hy=half(y+Math.sin(angle)*reach);
    for(let i=0;i<=6;i++)pixel(ctx,half(x+(hx-x)*i/6),half(y+(hy-y)*i/6),.5,.5,i===0?'#e1b683':'#815439');
    for(let i=-2;i<=2;i++){
      const px=half(hx-Math.sin(angle)*i*.5),py=half(hy+Math.cos(angle)*i*.5);
      pixel(ctx,px,py,1,.5,i<0?'#ecede3':'#7b858a');
    }
  }
  function drawMasonryChips(ctx,x,y,phase,dx,dy){
    if(phase<.47||phase>=.81)return;
    const t=(phase-.47)/.34;
    for(let i=0;i<5;i++){
      const travel=.5+t*(1.5+i*.43),spread=(i-2)*(.25+t*.45);
      const px=half(x+dx*travel-dy*spread),py=half(y+dy*travel+dx*spread-Math.sin(t*Math.PI)*1.5);
      pixel(ctx,px,py,t<.4?1:.5,.5,i%2?'#89958b':'#d9d9c4');
    }
  }
  function drawWorkParticles(ctx,x,y,tool,phase,facing,mineral=null) {
    if(phase<.47 || phase>=.81)return;
    const travel=(phase-.47)/.34;
    const colors=mineral==='stone'?['#d9d9c4','#89958b']:mineral==='iron'?['#e3ece2','#a6babe']:mineral==='gold'?['#fff0a3','#e4b953']:
      tool==='hoe'?['#caa170','#896445']:tool==='axe'?['#eec48a','#b98552']:
      tool==='sickle'?['#f7d073','#dba340']:
      tool==='hammer'?['#ffd29b','#f6905a']:
      tool==='rod'?['#d8f1f5','#78cfdf']:['#e5ece3','#a2b8b6'];
    for(let i=0;i<6;i++){
      const dx=facing*(1+(i%3)*.5+(i+1)*travel)-(i%2)*facing*.5;
      const dy=-Math.sin(travel*Math.PI)*(i+2)*(tool==='sickle'||tool==='hoe'?.35:.68);
      const px=half(x+dx),py=half(y+dy),size=travel<.40?1:.5;
      pixel(ctx,px,py,size,size,colors[i%2]);
      if((i===2 || i===4) && (tool==='pick'||tool==='hammer'))
        pixel(ctx,px+.5,py-.5,.5,travel<.45?1.5:1,colors[0]);
    }
  }

  // Derive a compact cloth ramp from the real realm color. Cache it by
  // palette entry rather than allocating or parsing a color each frame.
  const residentCloth=new Map();
  function residentClothFor(color){
    let ramp=residentCloth.get(color);
    if(ramp)return ramp;
    const n=parseInt(color.slice(1),16),rgb=[n>>16&255,n>>8&255,n&255];
    const mix=(target,t)=>'#'+rgb.map((v,i)=>Math.round(v+(target[i]-v)*t).toString(16).padStart(2,'0')).join('');
    ramp={edge:mix([45,48,42],.58),shade:mix([50,56,49],.31),light:mix([255,240,204],.30),
      hit:{coat:mix([255,217,174],.32),edge:mix([52,51,47],.48),shade:mix([88,79,68],.22),light:mix([255,236,201],.62)}};
    residentCloth.set(color,ramp);return ramp;
  }

  const FIRE_ACTION_LIFE=650;
  function drawFireAction(ctx,event,age){
    const fx=S.xOf(event.from)*P+4,fy=S.yOf(event.from)*P+4.5;
    const tx=S.xOf(event.target)*P+4,ty=S.yOf(event.target)*P+5;
    const facing=Math.sign(tx-fx),sx=fx+facing*2.5,sy=fy;
    const t=Math.max(0,Math.min(1,age/FIRE_ACTION_LIFE)),travel=.56;
    const span=Math.hypot(tx-sx,ty-sy),arc=Math.min(5,1.8+span*.12);
    ctx.save();
    // An advancing short chain of water pixels, grounded in the actual
    // source and target. It never stretches to a moving resident.
    for(let i=0;i<7;i++){
      const u=t/travel-i*.09;
      if(u<0||u>1)continue;
      const x=half(sx+(tx-sx)*u),y=half(sy+(ty-sy)*u-arc*4*u*(1-u)+(i%3-1)*.5);
      ctx.globalAlpha=Math.max(.3,1-i*.085);
      pixel(ctx,x,y,i===0?1.5:1,.5,i%2?'#c9fbef':'#60c7df');
      if(i===0)pixel(ctx,x+.5,y-.5,.5,.5,'#f8fff4');
    }
    if(t>=travel){
      const u=(t-travel)/(1-travel),spread=.5+2.8*u;
      ctx.globalAlpha=1-u;
      for(let i=0;i<6;i++){
        const x=half(tx+(i-2.5)*spread*.65),y=half(ty-3.5*Math.sin(Math.PI*u)*(1-(i%3)*.2));
        pixel(ctx,x,y,1,.5,i%2?'#d9f6ef':'#72cddd');
      }
      // Steam is short-lived evidence of a real extinguished tile.
      ctx.globalAlpha=.46*(1-u);
      for(let i=0;i<3;i++)pixel(ctx,half(tx-1+i+u),half(ty-1-u*5-i*.5),1,.5,'#d6d6c5');
    }
    ctx.restore();
  }
  function drawResident(ctx,x,y,color,options) {
    const px=half(x),py=half(y);
    ctx.save();ctx.translate(x-px,y-py);
    drawResidentSprite(ctx,px,py,color,options);
    ctx.restore();
  }

  function drawResidentSprite(ctx,x,y,color,{
    moving=false,step=0,time=0,facing=1,child=false,flash=false,weapon=null,armor=null,weaponGear=null,
    swimming=false,wading=false,shoreExit=false,tool=null,workPhase=-1,mineAnchor=null,wallAnchor=null,fishAnchor=null,cargo=null,foodKind=null,animate=true,playPhase=-1,napping=false,
    weaponSwing=0,weaponWindup=0,weaponAim=0,fireThrow=false,bodyLean=0,bodyLift=0,gait=1,shadow=true,weaponLowered=false,defense=null,fleeing=false,withdrawing=false,shield=true,planted=false,braced=false,pickMask=false
  }={}) {
    const ground=y+7.5, mid=x+4;
    const white=flash==='white', red=flash==='red';
    // A real impact catches the light on cloth, without erasing the face,
    // faction colour, armor or weapon. Contact sparks convey the actual hit.
    const skin=white?'#ffd49f':red?'#e67162':'#efc598';
    const hair=red?'#81362f':'#49352c', eye='#30241e';
    const cloth=residentClothFor(color),ramp=white?cloth.hit:cloth;
    const coat=white?ramp.coat:red?'#ac443e':color;
    const edge=red?coat:ramp.edge,shade=red?coat:ramp.shade,light=red?coat:ramp.light;
    function clothTorso(cx,top,width,height){
      if(height<=0)return;
      const l=cx-width/2;
      // Taper shoulders and hem; retain the same maximum width and foot anchor.
      pixel(ctx,l+.5,top,width-1,.5,edge);
      if(height>.5)pixel(ctx,l,top+.5,width,Math.max(.5,height-1),edge);
      if(height>=1.5){
        pixel(ctx,l+.5,top+.5,width-1,height-1,coat);
        pixel(ctx,l+.5,top+.5,.5,height-1,shade);
        pixel(ctx,l+width-1,top+.5,.5,height-1,shade);
        pixel(ctx,l+1,top+.5,width-2,.5,light);
      }
      if(height>=1)pixel(ctx,l+.5,top+height-.5,width-1,.5,shade);
      if(!red&&height>=2.5){
        // A short cloth collar and sash, not a fictional equipment slot.
        pixel(ctx,cx-.5,top+.5,1,.5,edge);
        pixel(ctx,cx+(facing>0?0:-.5),top+1,.5,1,shade);
        pixel(ctx,cx-1,top+height-1,2,.5,beltInk);
      }
    }
    const legAInk=red?'#753632':'#43382e', legBInk=red?'#632b29':'#352e2a';
    const beltInk=red?'#cb5850':'#594832';
    const head=(cx,top,closed=false)=>{
      const side=(dx,dy,w,h,ink)=>pixel(ctx,cx+(facing>0?dx:-dx-w),top+dy,w,h,ink);
      const skinShadow=white?'#d2a17c':red?skin:'#c79570',skinLight=white?'#ffe7bd':red?skin:'#ffe0af';
      // Hairline, cheek and chin are separated; the back of the head
      // mirrors with actual facing instead of remaining on the left.
      side(-1,0,2,.5,hair);
      side(-1.5,.5,2.5,.5,hair);
      side(-1.5,1,3,.5,skin);
      side(-1,.5,2,.5,skin);
      side(-1.5,1,.5,.5,hair);
      side(-1,1,.5,.5,skinShadow);
      side(-1,1.5,2.5,.5,skinShadow);
      side(-.5,1.5,1.5,.5,skin);
      side(0,.5,.5,.5,skinLight);
      side(closed?0:.5,1,closed?1:.5,.5,eye);
    };
    function paintArmor(cx,top,visible=3){
      // Read the actual equipped armor slot, never infer equipment from
      // militia status, character rarity, a shield, or base vitality.
      if(child||red||!armor||armor.slot!=='armor'||visible<1.5)return;
      const colors={
        wood:['#4d3b2d','#a27b54','#d2ac73'],
        stone:['#4b5754','#949a8e','#c4c8af'],
        copper:['#6a4430','#b68148','#e6be79'],
        iron:['#3e4f56','#889fa8','#c6d8da'],
        steel:['#475964','#adbdc0','#e7e5d4'],
        darkiron:['#313646','#586571','#a8bbc9'],
        mythril:['#476778','#91c5cb','#e2f2e8'],
        starfall:['#494662','#8b91b3','#d1d3eb']
      }[armor.material];
      if(!colors)return;
      const [edge,plate,light]=colors;
      // A small cuirass on the torso; the colored sleeves and hem remain
      // the kingdom uniform. Do not fabricate a helmet or extra weapon.
      pixel(ctx,cx-1.5,top+2.5,3,1.5,edge);
      pixel(ctx,cx-1,top+2.5,2,1,plate);
      pixel(ctx,cx-1,top+2.5,2,.5,light);
      if(visible>=2.5){
        pixel(ctx,cx-1,top+3.5,2,.5,plate);
        pixel(ctx,cx-.5,top+3.5,1,.5,light);
      }
    }
    function paintWeapon(cx,top){
      if(!weapon)return;
      // The actual fighting role chooses shape. Only a real equipped
      // weapon supplies a material palette; never derive shape from its name.
      const material=weaponGear?.slot==='weapon'?weaponGear.material:null;
      const metal={
        wood:['#694b31','#ac8555','#e0b977'],
        stone:['#515b58','#9ca7a0','#d0d8c8'],
        copper:['#83512e','#bc854a','#f1c780'],
        iron:['#526973','#9eb9c2','#e2eef0'],
        steel:['#71818b','#bdced0','#f5f2e1'],
        darkiron:['#35414f','#63758a','#b5c4d0'],
        mythril:['#50828b','#9ccdd3','#e0f4ed'],
        starfall:['#51476d','#9f9ec9','#e0dff6']
      }[material]??['#657178','#daeae6','#ffffff'];
      const [darkBlade,blade,bladeLight]=metal;
      const side=(dx,dy,w,h,ink)=>pixel(ctx,half(cx+(facing>0?dx:-dx-w)),half(top+dy),w,h,ink);
      const guardStance=braced&&!flash&&!weaponLowered&&!defense&&weaponWindup<=0&&weaponSwing<=0;
      // Small buckler shield for melee, compact quiver on back for archers.
      // Only a real braced contact and an actual shield allow the neutral
      // front guard. A successful block still has its separate larger pose.
      if(weapon==='bow'){
        side(-2.5,2,1,2,'#6e4a2e');
        side(-2.5,1.5,1,.5,'#ece5d0');
      }else if(shield && defense?.type!=='block'){
        if(guardStance){
          side(1,2.5,1.5,2,'#334651');
          side(1,2.5,1.5,.5,'#a9bcbf');
          side(1.5,3,.5,1,'#829ca0');
        }else{
          side(-2,2,1.5,2,red?'#983f38':'#374952');
          side(-1.5,2,.5,1.5,red?'#db7369':'#c4d0cb');
        }
      }
      const sw=weaponSwing, wu=weaponWindup;
      const aim=Math.atan2(Math.sin(weaponAim),Math.abs(Math.cos(weaponAim)));
      ctx.save();
      ctx.translate(cx+facing*1.75,top+2.75);
      ctx.scale(facing,1);
      let tipX;
      if(weapon==='bow'){
        ctx.rotate(defense?.type==='block' ? aim+Math.PI*.45*defense.phase : weaponLowered ? .55 : aim);
        const bend=1.25-.35*wu+.25*sw*Math.cos((1-sw)*Math.PI*4);
        const nock=.15-1.65*wu+.4*sw*Math.cos((1-sw)*Math.PI*4);
        ctx.strokeStyle=material?blade:'#b98450';ctx.lineWidth=.75;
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
        const ready=guardStance?(weapon==='spear'?aim*.9:weapon==='hammer'?-1.10+aim*.3:-.63+aim*.45):guard;
        const rest=weaponLowered ? (weapon==='spear'?.42:.55) : ready+(raise+aim-ready)*ease(wu);
        const sweep=raise+(down-raise)*strike+aim;
                const parry=defense?.type==='parry';
        const rotation=parry?(aim-.95+(1-defense.phase)*.55):
          defense?.type==='block'?(aim-1.05):sw>0?sweep+(guard-sweep)*returnToGuard:rest;
        if(weapon==='spear'){
          const thrust=sw>0?3*Math.sin(Math.PI*.5*Math.min(1,t/.18))*(1-returnToGuard):-1.35*wu;
          ctx.translate(Math.cos(aim)*thrust,Math.sin(aim)*thrust);
        }
        ctx.rotate(rotation);
        if(weapon==='hammer'){
          pixel(ctx,-.75,-.3,4,.6,'#875b3f');
          pixel(ctx,2.5,-1.5,2,3,darkBlade);
          pixel(ctx,2.75,-1,1.5,2,blade);
          pixel(ctx,4,-1,.5,2,bladeLight);
          tipX=4.15;
        }else if(weapon==='spear'){
          pixel(ctx,-1.5,-.25,5,.5,'#936742');
          ctx.fillStyle=material?blade:'#c3edff';ctx.beginPath();
          ctx.moveTo(3,-.65);ctx.lineTo(5.35,0);ctx.lineTo(3,.65);ctx.closePath();ctx.fill();
          pixel(ctx,3.2,-.2,1.6,.4,bladeLight);
          tipX=4.85;
        }else{
          pixel(ctx,-.7,-.35,1.35,.7,'#865d3c');
          pixel(ctx,.35,-.95,.55,1.9,'#dfb86c');
          ctx.fillStyle=blade;ctx.beginPath();
          ctx.moveTo(.85,-.48);ctx.lineTo(3.7,-.48);ctx.lineTo(4.35,0);
          ctx.lineTo(3.7,.48);ctx.lineTo(.85,.48);ctx.closePath();ctx.fill();
          pixel(ctx,.95,-.28,2.95,.35,bladeLight);
          tipX=4.1;
        }
      }
      if(!pickMask && wu>.55 && tipX!=null){
        ctx.globalAlpha*=.55+.45*wu;
        pixel(ctx,tipX-.4,-.35,.9,.7,'#ffffff');
        if(weapon!=='bow'||!animate||Math.sin(time/36)>0)pixel(ctx,tipX,-.7,.5,.5,'#ffebae');
      }
      ctx.restore();
      if(defense?.type==='block' && weapon!=='bow'){
        // The existing buckler moves to the incoming edge only on a real block.
        // It is painted after the held weapon so the silhouette reads at sprite scale.
        side(1,2.5,.5,2,'#594a36');
        side(1.5,1.5,2,3,'#283c47');
        side(1,2,3,2,'#4c6974');
        side(1.5,1.5,2,.5,'#d8e0ce');
        side(1.5,2,.5,2,'#9ebdc2');
        side(2,2.5,1,1,'#c0d6d5');
        side(2,4,1,.5,'#c4a66b');
      }
    }
    if(swimming || wading){
      const wave=animate && Math.sin(time/115)>0?.5:0;
      const stride=animate && moving ? (step<.5?-1:1)*facing : 0;
      const shoreFishing=!weapon&&cargo==null&&tool==='rod'&&workPhase>=0;
      const line=ground-(wading?1.5:shoreFishing?2:2.5);
      const top=wading ? ground-(child?4.5:5.5) : line-(shoreFishing?2.5:2)+wave;
      // Water hides the feet at the ford, but covers the torso when swimming.
      if(wading){
        pixel(ctx,mid-1.5,line-.5,3,1.5,'#426e68');
        pixel(ctx,mid-1.5+stride*.5,line+.5,1,.5,'#628d82');
      }
      const shoulder=wading?mid:mid+facing*.5;
      const chest=top+1.5;
      clothTorso(shoulder,chest,3,line-chest+.5);
      if(!wading&&cargo==null)pixel(ctx,mid-1.5-facing*1.5,line-(stride?.5:0),1.5,.5,skin);
      if(wading)paintArmor(shoulder,top,line-chest);
      head(shoulder,top);
      if(!pickMask)pixel(ctx,mid-1.5,line+.5,3,.5,wading?'#70a8a2':'#5595a5');
      // At a walkable ford, only the feet are submerged. Draw the actual
      // combat weapon/shield and its existing swing or defense above water.
      // Deep-water swimming retains the former hand/torso-only sprite.
      if(wading&&weapon){pixel(ctx,half(shoulder+facing*1.5),top+2.5,1,.5,skin);paintWeapon(shoulder,top);}
      // Real shore fishing often takes place standing in shallow water.
      // The normal swim early return must not swallow that actual rod.
      if(!weapon&&cargo==null&&tool==='rod'&&workPhase>=0&&fishAnchor){
        const handX=half(shoulder+facing*1.5),handY=half(top+2.5);
        pixel(ctx,handX,handY,1,.5,skin);
        drawFishingRig(ctx,handX+(facing>0?.5:0),handY,fishAnchor,workPhase,pickMask);
      }
      if(cargo!=null){
        // Hold the real payload clear of the water on the trailing side.
        // The lifted hand actually meets the bundle; no detached halo above
        // the resident's head. Keep the normal land carry untouched.
        const bx=half(shoulder-facing*(wading?3:3.5)),by=half(top+(wading?2.5:2));
        const sy=half(top+(wading?2:1.5));
        const elbow=half(shoulder-facing*1);
        pixel(ctx,Math.min(elbow,bx),sy,Math.abs(elbow-bx)+.5,.5,shade);
        drawBundle(ctx,bx,by,cargo,foodKind);
        pixel(ctx,bx-.5,sy-.5,1,.5,skin);
        pixel(ctx,Math.min(elbow,bx),sy,.5,.5,skin);
      }
      return;
    }
    if(!pickMask && shoreExit && animate){
      const rise=step<.5?.5:0;
      pixel(ctx,mid-facing*2,ground-2-rise,.5,1,'#a4d8d6');
      pixel(ctx,mid-facing*2.5,ground-.5,.5,.5,'#6caea9');
    }
    if(shadow){
      ctx.fillStyle='rgba(16,32,24,.38)';
      ctx.beginPath();ctx.ellipse(mid,ground,child?1.5:2.5,.5,0,0,Math.PI*2);ctx.fill();
    }
    if(napping){
      const breath=animate && Math.sin(time/460)>0?.5:0;
      const top=ground-(child?3:3.5)+breath;
      pixel(ctx,mid-1.5,ground-1,3,1,'#473b2f');
      clothTorso(mid,top+1.5,3,1.5);
      head(mid,top,true);
      if(animate&&!pickMask){
        const t=(time%1800)/1800,zx=mid+2,zy=half(top-.5-t*2.5);
        ctx.save();ctx.globalAlpha=Math.sin(t*Math.PI)*.8;
        pixel(ctx,zx,zy,1,.5,'#edf8ff');pixel(ctx,zx+.5,zy+.5,.5,.5,'#edf8ff');
        pixel(ctx,zx,zy+1,1,.5,'#edf8ff');ctx.restore();
      }
      return;
    }
    const work=tool && cargo==null ? workPose(tool,workPhase,animate||Boolean(fishAnchor&&!reducedMotion.matches)) : null;
    const loaded=cargo!=null;
    const walking=moving && animate && !work && !defense && !planted, stride=walking?(child?2*step:step)%1:0;
    const leg=stride<.5?1:-1;
    const running=fleeing && walking,fallingBack=withdrawing&&walking&&!running;
    const strideReach=walking ? half(Math.min(gait,1.2)*(loaded?.5:running?1.4:fallingBack?1.05:.85)*Math.sin(stride*Math.PI)) : 0;
    const leap=animate && playPhase>=0 && playPhase<1?half(Math.sin(playPhase*2*Math.PI)**2*3):0;
    const lift=leap+(walking?half((loaded?.34:running?1:.58)*gait*Math.sin(stride*Math.PI)):0);
    const feet=half(ground-lift-bodyLift);
    const top=feet-(child?4.5:6)+(work?.press??0);
    const cx=half(mid+(work?facing*work.reach*.5:running||fallingBack?facing*.5:walking && !loaded && stride>=.5?facing*.5:loaded?facing*.5:0));
    const body=child?3:4;
    if(bodyLean){ctx.save();ctx.translate(mid,feet);ctx.rotate(bodyLean);ctx.translate(-mid,-feet);}
    const braceFeet=braced&&!walking&&!fleeing&&!withdrawing?.5:0;
    const legLeft=half(cx-1.5-braceFeet+leg*strideReach*facing);
    const legRight=half(cx+.5+braceFeet-leg*strideReach*facing);
    const front=running?1:walking?.5:0;
    const backLift=walking&&leg>0?front:0, nearLift=walking&&leg<0?front:0;
    pixel(ctx,legRight,feet-1-backLift,1,1,legBInk);
    pixel(ctx,legLeft,feet-1-nearLift,1,1,legAInk);
    pixel(ctx,legLeft+facing*.5,feet-.5-nearLift,1,.5,'#3e3328');
    if(walking && !loaded && !work && !weapon)
      pixel(ctx,half(cx-facing*(1.5+strideReach)-.5),top+3.5,1,.5,beltInk);
    clothTorso(cx,top+2,body,child?1.5:3);
    paintArmor(cx,top);
    head(cx,top);
    const handX=half(cx+(facing>0?body/2-.5:-body/2-.5)+facing*(work?.reach??0));
    const handY=half(top+2.5+(work?.hand??0)+(running&&!loaded&&!weapon?leg*.5-.5:walking&&!loaded&&!weapon?leg*.5:0));
    if(running && !loaded && !weapon)pixel(ctx,half(cx-facing*(body/2+.5)-.5),top+3-leg*.5,1,.5,skin);
    if(work)pixel(ctx,half(handX-facing*(work.reach+.5)),top+2.5,work.reach+.5,.5,coat);
    if(!loaded){
      if(!work&&!tool&&!weapon&&!walking&&!defense){
        // A resting arm hangs beside the body; it does not point outward
        // when a resident stands still. Active tools/strikes retain their
        // original hand anchor and the real work motion.
        const armX=half(cx+(facing>0?body/2-.5:-body/2));
        pixel(ctx,armX,top+2.5,.5,child?1:1.5,shade);
        pixel(ctx,armX,top+(child?3.5:4),.5,.5,skin);
      }else pixel(ctx,handX,handY,1,.5,skin);
    }

    paintWeapon(cx,top);
    if(bodyLean)ctx.restore();
    if(loaded){
      // Low shoulder carry: the bundle is anchored to the back, not floating above the head.
      const bx=half(cx-facing*2.5),by=half(top+2.5+(walking&&leg<0?.5:0));
      // One dark silhouette directly under the load, not around the resident.
      // The band's gap on the near side leaves the face separate at mid zoom.
      if(cargo!==S.RESOURCE.food||!['fish','wheat'].includes(foodKind))
        pixel(ctx,bx-2.5,by-2.5,4.5,2,'#3a352bcc');
      drawBundle(ctx,bx,by,cargo,foodKind);
      pixel(ctx,half(cx-facing*.5),top+2,.5,2,'#382f27');
      pixel(ctx,half(cx-facing*1.5),top+3.5,1,.5,skin);
    }else if(tool&&!(weapon&&tool==='bow')){
      const swing=work?.sweep??.57;
      if(tool==='rod'&&work&&fishAnchor)
        drawFishingRig(ctx,handX+(facing>0?.5:0),handY,fishAnchor,workPhase,pickMask);
      else if(wallAnchor&&work&&tool==='hammer')
        drawMasonryHammer(ctx,handX,handY,x+wallAnchor.dx,y+wallAnchor.dy,swing);
      else drawTool(ctx,handX+(facing>0?1:0),handY-.5,facing,tool,swing,Boolean(work),fireThrow);
      if(animate && !pickMask && work && !wallAnchor && ['axe','pick','sickle','hoe','hammer'].includes(tool)){
        if(tool==='pick'&&mineAnchor)
          drawWorkParticles(ctx,half(x+mineAnchor.dx),half(y+mineAnchor.dy),'pick',workPhase,facing,mineAnchor.mineral);
        else drawWorkParticles(ctx,half(handX+facing*1.5),tool==='sickle'||tool==='hoe'?ground-1:handY+1,tool,workPhase,facing);
      }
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
    shelterCare:['00100','01110','11111','01110','00100'],
    apprentice:['11011','10001','10101','10101','11111'],
    repairBurst:['11110','11110','00100','00101','01110'],
    heart:['11011','11111','01110','00100'],
    song:['00111','00100','00100','11100','11000'],
    chat:['00000','10101','00000'],
    fire:['00100','01110','01110','11111','01110'],
    fear:['00100','00100','00100','00000','00100'],
    happy:['01010','00000','10001','01110'],
    sad:['01010','00000','01110','10001'],
    complain:['01010','01010','00000','01010'],
    wound:['00100','00100','11111','00100','00100'],
    hungry:['01010','00000','11111','01110','00100'],
    wood:['00110','01110','01110','01000','10000'],
    harvest:['10101','01110','10101','00100','00100'],
    nap:['11111','00010','00100','01000','11111']
  };
  function lifeGlyph(ctx,rows,left,top,ink){
    for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++)
      if(rows[y][x]==='1')pixel(ctx,left+x,top+y,1,1,ink);
  }
  function markLife(ctx,x,y,kind){
    const rows=lifeMarks[kind]??lifeMarks.wound;
    const ink={heart:'#f39ab8',song:'#fff0a7',chat:'#b9e1ec',fire:'#ffb677',
      shelterCare:'#a5e5c4',fear:'#ffe3a6',happy:'#fff1a9',sad:'#c0c7ed',complain:'#ffb4a1',wound:'#f09878',repairBurst:'#e6cb91',apprentice:'#e4cf9a'}[kind]??'#fff1a9';
    const left=Math.round(x)-2,top=Math.round(y-rows.length/2);
    pixel(ctx,left-1,top-1,7,rows.length+2,'#29343dcc');
    lifeGlyph(ctx,rows,left,top,ink);
  }

  const projectShapes={
    house:[13,10,5],hall:[22,16,6],capital:[25,18,7],windmill:[9,16,4],
    watchtower:[8,15,4],dock:[13,8,3],forge:[14,10,4],granary:[14,10,5],
    workshop:[14,10,4],barracks:[19,11,4],tent:[10,8,4],well:[12,8,2],
    bonfire:[8,3,0],mine:[10,9,3],quarry:[10,6,2],palisade:[14,7,0],rampart:[8,8,0],citygate:[8,11,2]
  };
  function drawProject(ctx,project,worker,now,deliveredOnSite){
    const {p,type}=project,x=S.xOf(p)*P+4,y=(S.yOf(p)+1)*P;
    const spec=S.settlementSim.recipe(project);
    const ratio=Math.max(0,Math.min(1,(project.progress||0)/Math.max(1,spec?.work||1)));
    const delivered=deliveredOnSite??(Boolean(project.materials)||ratio>0);
    const ht=projectShapes[type]??[11,9,3];
    const [w,h,roof]=ht,l=-w/2,r=l+w;
    const m=(dx,dy,a,b,ink)=>pixel(ctx,half(x+dx),half(y+dy),half(a),half(b),ink);
    if(project.shipKind!=null){
      // Build on timber skids at the real port, never a selectable floating boat.
      const w=project.shipKind==='trade'?12:project.shipKind==='transport'?11:9;
      const l=half(-w/2),r=l+w,wood='#63432d',sun='#e3bc83',plank='#ac7644';
      // Put the cradle on a free dry flank when one exists, so the unfinished
      // hull is readable beside (not fused into) the existing dock roof.
      const px=S.xOf(p),py=S.yOf(p),sdx=S.xOf(project.sea)-px,sdy=S.yOf(project.sea)-py;
      const dir=[[0,1],[-sdx,-sdy],[sdy,-sdx],[-sdy,sdx],[0,-1]].find(([dx,dy])=>{
        if(!dx&&!dy||px+dx<0||px+dx>=S.WIDTH||py+dy<0||py+dy>=S.HEIGHT)return false;
        const q=S.index(px+dx,py+dy);
        return S.settlementSim.safeWalk(world.map,q)&&!S.isWater(world.map.tiles[q])&&world.map.tiles[q]!==S.T.ford&&
          !world.camps.some(c=>c.buildings.some(b=>b.p===q)||c.project?.p===q);
      });
      const ox=(dir?.[0]??0)*6,oy=(dir?.[1]??0)*6;
      const h=(a,b,c,d,ink)=>m(a+ox,b+oy,c,d,ink);
      h(l-.5,-1,w+1,1,'#55483b');h(l+1,-2,w-2,1,wood);
      for(const a of [l+1,r-2]){h(a,-3,1.5,2,wood);h(a,-3,1.5,.5,sun);}
      if(delivered){
        h(l+1,-3.5,w-2,1,wood);h(l+1,-3.5,w-2,.5,sun);
        if(ratio<.58){
          for(let i=1;i<w-1;i+=2){h(l+i,-6,1,2.5,plank);h(l+i,-6,.5,.5,sun);}
        }
        if(ratio>=.22){
          const len=half(Math.max(1,(w-1)*Math.min(1,ratio/.72)));
          h(l+.5,-5.5,len,1.5,plank);h(l+.5,-5.5,len,.5,sun);
        }
        if(ratio>=.65){
          h(l,-6.5,w,1,wood);h(l+.5,-6.5,w-1,.5,sun);
          h(l+1,-5.5,w-2,1.5,plank);h(l+2,-4,w-4,1,wood);
          h(l,-7.5,1,1.5,wood);h(r-1,-7.5,1,1.5,wood);
          h(-.5,-9,1,3,wood);
          if(ratio>=.85)h(.5,-8,2.5,.5,sun);
        }
      }
    }else if(S.settlementSim.fortificationType(type)){
      const vertical=project.wallAxis==='v',gate=type==='citygate';
      // A real worksite, not an already impassable wall. Stakes precede the
      // materials; delivered stone reveals successively higher masonry courses.
      const stone='#8f8a7b',sun='#c2b59a',edge='#585951',wood='#78573c';
      if(vertical){
        m(-2,-8,4,8,'#8b7450');m(-2,-8,.5,8,'#c0a475');
        for(const yy of [-7.5,-1.5]){m(-2.5,yy,.5,2,wood);m(2,yy,.5,2,wood);m(-2.5,yy,.5,.5,sun);}
      }else{
        m(-4,-3,8,3,'#8b7450');m(-4,-3,8,.5,'#c0a475');
        for(const xx of [-3.5,3]){m(xx,-4.5,.5,2.5,wood);m(xx,-4.5,.5,.5,sun);}
      }
      if(delivered){
        if(ratio<.7){
          m(vertical?2.5:-4,-5,2,1.5,edge);m(vertical?2.5:-4,-5,1.5,.5,sun);
          m(vertical?2:-2.5,-6.5,2,1.5,stone);m(vertical?2:-2.5,-6.5,1.5,.5,sun);
        }
        const rise=half(Math.max(.5,Math.min(4.5,ratio*5)));
        const masonry=(xx,yy,ww,hh)=>{
          m(xx,yy,ww,hh,edge);m(xx+.5,yy,ww-1,Math.max(.5,hh-.5),stone);m(xx,yy,ww-.5,.5,sun);
          for(let zz=yy+1.5;zz<yy+hh;zz+=1.5)m(xx+.5,zz,ww-1,.5,edge);
        };
        if(gate){
          // Keep a visible unfilled opening even near completion. The real
          // gate can only block enemies after the simulation commits it.
          if(vertical){masonry(-2,-8-rise,4,rise+1);masonry(-2,-1-rise,4,rise+1);}
          else {masonry(-4,-3-rise,2.5,rise);masonry(1.5,-3-rise,2.5,rise);}
          if(ratio>=.45){m(-3.5,-3-rise,1,rise,wood);m(2.5,-3-rise,1,rise,wood);}
          if(ratio>=.75){m(-3.5,-4-rise,7,1,wood);m(-3.5,-4-rise,7,.5,sun);}
        }else if(vertical){
          masonry(-2,-8-rise,4,8+rise);
          // Interrupted upper course and timber lifting scaffold.
          m(-2,-8-rise,2,.5,sun);m(1,-8-rise+1,.5,2,edge);
        }else{
          masonry(-4,-3-rise,8,rise+2);
          m(-4,-3-rise,Math.max(1,half(8*ratio)),.5,sun);
          m(-1,-3-rise+.5,.5,1.5,edge);
        }
      }
    }else if(type==='dock'&&!project.upgradeFrom){
      const {dx,dy,cx,cy,wet,firstWater,afloat,span}=pierLayout(project,world.map);
      const wood='#775337',beam='#624631',sun='#d3ae79',deck='#b9956a';
      // Shore survey and delivered timber are distinct from the pier itself.
      for(const a of [-5.5,4.5]){
        m(a,-3,.5,2.5,wood);m(a,-3,.5,.5,sun);
      }
      m(-5,-1.5,10,.5,'#ac895c');
      if(delivered){
        if(ratio<.8){
          m(-5.5,-3,3,1.5,beam);m(-5,-3,2.5,.5,sun);
          m(-4.5,-4.5,2.5,1.5,wood);m(-4,-4.5,2,.5,sun);
        }
        const plank=(cross,along,w,h,ink)=>m(
          (dx>0?cx+along:dx<0?cx-along-h:cx+cross)-4,
          (dy>0?cy+along:dy<0?cy-along-h:cy+cross)-8,dx?h:w,dx?w:h,ink);
        if(afloat&&span>0){
          // First drive real piles, then add successive deck boards up to
          // the very same span and water clearance as the completed pier.
          const laid=half(span*Math.max(0,Math.min(1,(ratio-.16)/.76)));
          const pilings=half(span*Math.max(0,Math.min(1,(ratio-.04)/.74)));
          const pile=(cross,along)=>{
            if(!wet(cross,along))return;
            const xx=cx+dx*along+Math.abs(dy)*cross-4,yy=cy+dy*along+Math.abs(dx)*cross-8;
            m(xx-.5,yy-1.5,1,2.5,beam);m(xx-.5,yy-1.5,1,.5,sun);
          };
          for(let at=Math.max(firstWater+.5,2.5);at<=pilings&&at<span-1;at+=4){
            for(const cross of [-2.5,2.5])pile(cross,at);
            if(at+.5>laid)plank(-2.5,at,5,.5,wood);
          }
          if(laid>.5){
            plank(-3.5,0,7.5,laid,beam);
            plank(-3,0,6.5,Math.max(.5,laid-.5),deck);
            for(let at=0;at<laid-.25;at+=2){
              const len=Math.min(1.5,laid-at);
              if(len>0){plank(-3,at,6.5,len,at%4===0?'#c49e74':'#a98059');plank(-2.5,at,.5,len,sun);}
            }
          }
          if(ratio>=.87&&laid>=span-2&&span>=16&&[-6,0,6].every(c=>[span-6,span-3,span-.5].every(a=>wet(c,a)))){
            // Cross-berth foundation and a few transverse boards, not yet a complete berth.
            plank(-6,span-6,12,1,beam);
            plank(-6,span-3,12,1,wood);
            plank(-5.5,span-6,5,3,deck);plank(-5.5,span-5,5,.5,sun);
          }
        }
        // The future boathouse has a broad raised apron, four timber
        // columns and only a partially tiled roof before completion.
        const rise=half(Math.max(1,Math.min(6,ratio*8)));
        m(-8,-3,16,2,beam);m(-7.5,-3,15,.5,sun);
        if(ratio>.26){
          for(const a of [-6.5,-2,2.5,6]){
            m(a,-3-rise,1,rise,wood);m(a,-3-rise,.5,rise,sun);
          }
          if(ratio>.5){m(-7.5,-4-rise,15,1,beam);m(-7.5,-4-rise,15,.5,sun);}
          if(ratio>.72){
            const roofWidth=half(13*Math.min(1,(ratio-.66)/.4));
            m(-6.5,-5-rise,13,1,wood);
            m(-5.5,-6.5-rise,11,1,wood);
            m(-6.5,-5-rise,roofWidth,1,'#527875');
            m(-5.5,-6.5-rise,Math.max(.5,roofWidth-2),1,'#769b8c');
          }
        }
      }
    }else if(type==='windmill'&&!project.upgradeFrom){
      const stone='#8f7256',wall='#ceb08a',light='#e9c7a4',edge='#a08668',wood='#725039';
      m(-6,-3,12,2,'#786955');m(-5.5,-3,11,.5,'#bca88b');
      for(const a of [-5.5,5]){m(a,-4,.5,2,wood);m(a,-4,.5,.5,light);}
      if(delivered){
        if(ratio<.8){m(-6,-4,3,1.5,stone);m(-5.5,-4,2,.5,light);m(3,-3.5,2.5,1,wood);}
        const rise=half(Math.max(1,Math.min(11,11*Math.min(1,ratio/.66))));
        const top=-2-rise;
        m(-4.5,top,9,rise,stone);m(-3.5,top+.5,7,Math.max(.5,rise-.5),wall);
        m(-3.5,top+.5,1,Math.max(.5,rise-.5),light);m(2.5,top+.5,1.5,Math.max(.5,rise-.5),edge);
        m(-4.5,top,8.5,.5,light);
        for(let row=-4;row>top+.5;row-=2)m(-3.5,row,6.5,.5,'#a78d6b');
        if(rise>=4){m(-1.5,-6,3,4,'#4c3b31');m(-1,-5.5,.5,3.5,edge);}
        if(rise>=8){m(-1.5,-10.5,3,2,'#334044');m(-1,-10.5,.5,2,light);}
        // Scaffolding alongside the masonry, gradually removed as it rises.
        if(ratio<.82){
          for(const a of [-5.5,4.5]){m(a,top-1,.5,rise+1,wood);m(a,top-1,.5,.5,light);}
          m(-5.5,top-1,10.5,.5,wood);
        }
        if(ratio>=.64){
          m(-4,-15,8,2,'#716f66');m(-3,-16,6,1.5,'#99958a');m(-2,-17,4,1.5,'#b7ad96');
          // Hub and stationary, individually assembled timber spars.
          // No sail spins before the actual built windmill exists.
          m(-1.5,-15.5,3,2.5,wood);m(-1,-15,2,.5,light);
          const arm=half(9*Math.min(1,Math.max(0,(ratio-.68)/.24)));
          if(arm>0){
            m(-arm,-15,arm,1,wood);m(-arm,-15,arm,.5,light);
            m(-.5,-15-arm,1,arm,wood);m(-.5,-15-arm,.5,arm,light);
            if(ratio>.82){m(1,-15,arm,1,wood);m(1,-15,arm,.5,light);}
            if(ratio>.88){
              m(-.5,-13.5,1,arm,wood);
              const cloth=half(Math.max(0,arm-2));
              if(cloth>.5){
                m(-arm,-18,cloth,2.5,'#d4bd91');m(-arm,-18,cloth,.5,'#f0dcb1');
                for(let a=-arm+1;a<-2;a+=1.5)m(a,-18,.5,2.5,'#b09a78');
                m(.5,-15-arm,2.5,cloth,'#d4bd91');m(.5,-15-arm,.5,cloth,'#f0dcb1');
              }
            }
          }
        }
      }
    }else if(type==='field'){
      // Unworked ground remains ground. The actual work progress exposes
      // successive strips of freshly tilled soil, never a completed plot early.
      const rows=4*ratio;
      for(let j=0;j<4;j++){
        const amount=Math.max(0,Math.min(1,rows-j)),width=half(8*amount);
        if(width<=0)continue;
        const at=-8+j*2;
        m(-4,at,width,2,'#896746');
        m(-4,at+.5,width,.5,'#75543a');m(-4,at,width,.5,'#b58b59');
        if(width<8)m(-4+width-.5,at+.5,.5,1,'#ad8153');
      }
      // Boundary stakes are site markers, not imaginary finished structures.
      for(const [a,b] of [[-3.5,-7.5],[3,-7.5],[-3.5,-1.5],[3,-1.5]]){
        m(a,b,.5,1.5,'#765139');m(a,b,.5,.5,'#e6c18a');
      }
    }else{
      const stone=(spec?.stone??0)>0 || ['hall','capital','watchtower','well'].includes(type);
      const floor=stone?'#948573':'#aa8255',edge=stone?'#6b6657':'#70503b';
      const rim=stone?'#c9b799':'#ceaa70',beams='#724d35',sun='#d6ae75',accent='#edce92';
      if(!project.upgradeFrom){
        m(l,-3,w,3,'#796244');m(l+.5,-3,w-1,.5,'#bca275');
        if(delivered){
          m(l+.5,-2.5,w-1,2.5,edge);m(l+1,-2.5,w-2,1.5,floor);m(l+1,-2.5,w-2,.5,rim);
          for(let a=l+2;a<r-2;a+=3)m(a,-1.5,.5,1,edge);
        }else{
          for(const a of [l+.5,r-1.5]){m(a,-4,1,2.5,beams);m(a,-4,1,.5,accent);}
          m(l+1.5,-3.5,w-3,.5,'#e0bc75');
        }
      }
      if(delivered){
        // Real delivered supplies only; diminishing visible piles as the frame rises.
        if(ratio<.84){
          m(l+.5,-4,Math.min(4,w-1),1.5,edge);m(l+.5,-4,Math.min(4,w-1),.5,rim);
          m(l+1,-5.5,2.5,1.5,floor);m(l+1,-5.5,2,.5,rim);
          if(ratio<.46)m(r-3.5,-3.5,2.5,1.5,'#8c6347');
        }
        const rise=ratio<.24?2:Math.max(4,Math.round((h-roof)*Math.min(1,(ratio-.10)/.48))+1);
        const postY=-2.5-rise,columns=w>=17?[l+1,-2,2,r-2]:[l+1,r-2];
        for(const a of columns){
          m(a,postY,1.5,rise,beams);m(a,postY,.5,rise,sun);
          if(ratio>.35)m(a-.5,postY-1,2.5,1,'#b48b5b');
        }
        if(ratio>=.24){
          m(l+.5,postY,w-1,1,beams);m(l+.5,postY,w-1,.5,sun);
          if(ratio<.7){
            for(let i=1;i<rise-1;i++){
              m(l+2+i*.65,-2-i,1,1,'#a67b56');m(r-3-i*.65,-2-i,1,1,'#a67b56');
            }
          }else{
            // Enclose the sides but leave an unfinished entrance and a visible uncovered roof bay.
            m(l+1.5,postY+1,w/2-3,Math.max(1,rise-2),floor);m(1.5,postY+1,w/2-3,Math.max(1,rise-2),floor);
            m(l+2,postY+1,w/2-3,.5,rim);m(1.5,postY+1,w/2-3,.5,rim);
            if(roof){
              for(let row=0;row<roof;row++){
                const f=roof-row-1,left=l+f*.8,right=r-f*.8;
                m(left,postY-roof+row,right-left,1,row===roof-1?beams:'#997254');
                m(left,postY-roof+row,Math.max(.5,(right-left)*ratio*.68),1,row<2?'#bda481':'#8f826b');
                m(left,postY-roof+row,1,.5,sun);m(right-1,postY-roof+row,1,.5,sun);
              }
            }
          }
        }
      }
    }
    if(camera.scale>=10){
      // Keep the old progress information at the ground contact; avoid a floating tag over the worker.
      const span=type==='field'?7:Math.min(10,w-1);
      m(-span/2,0,span,1,'#35382d');if(ratio>0)m(-span/2,0,Math.max(.5,span*ratio),1,'#e7b96d');
    }
    if(worker && type!=='field' && speed && !reducedMotion.matches)
      drawWorkParticles(ctx,x,y-3,'hammer',workPhaseAt(now,worker.id,'hammer'),1);
  }

  function drawWildlifeEffect(ctx,effect,age,sourcePose,targetPose){
    if(age<0 || age>=1)return;
    const {type,from,to}=effect;
    // The arrow keeps its actual launch cell; melee orientation and hit
    // feedback follow the actual rendered bodies during this same tick.
    const x=type==='arrow'||!sourcePose?(S.xOf(from)+.5)*P:sourcePose.x;
    const y=type==='arrow'||!sourcePose?(S.yOf(from)+.38)*P:sourcePose.y;
    const tx=targetPose?.x??(S.xOf(to)+.5)*P,ty=targetPose?.y??(S.yOf(to)+.38)*P;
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

  function drawAnimal(ctx,a,x,y,now,facing,gait,moving,flash,down,pose){
    const cx=half(x),cy=half(y),animated=Boolean(speed)&&!reducedMotion.matches;
    const t=animated?now+a.id*293:0,walk=moving&&animated;
    const flee=a.state==='flee', pursuing=a.kind==='wolf'&&(a.state==='hunt'||a.state==='raid');
    const idle=animated&&!moving?t%3200/3200:0;
    const forage=!moving&&a.state==='graze'&&(!animated||idle>.37&&idle<.93);
    const bound=flee&&walk ? half(.75+1.25*Math.sin(gait*Math.PI)) : 0;
    const b=(walk?half(Math.sin(gait*2*Math.PI)*.38):(!moving&&animated&&Math.sin(t/330)>.63?-.5:0))-bound;
    const m=(dx,dy,w,h,ink)=>{
      // Quantize both rectangle edges so coat markings and limbs stay crisp at close zoom.
      const left=half(facing>0?cx+dx:cx-dx-w),right=half(facing>0?cx+dx+w:cx-dx);
      const top=half(cy+dy),bottom=half(cy+dy+h);
      const width=Math.max(.5,right-left),height=Math.max(.5,bottom-top);
      pixel(ctx,left,top,width,height,flash&&ink.length===7?'#fff2d6':ink);
      // Shadows are translucent and do not count as clickable animal pixels.
      if(ink.length===7){
        pose.top=Math.min(pose.top,top);
        if(pose.hitRects)pose.hitRects.push([left,top,left+width,top+height]);
      }
    };
    const dot=(dx,dy,ink)=>m(dx,dy,.5,.5,ink);
    const kind=a.kind;
    if(down){
      const color=kind==='sheep'?'#d6d2be':kind==='rabbit'?'#aca294':kind==='wolf'?'#65767a':'#9d6e49';
      m(-2,1,4,1,'#263a3355');m(-2,.5,4,1.5,color);m(.5,0,1.5,.5,color);
      return;
    }
    const legs=(spread,fur,far)=>{
      for(const [i,at] of [-spread,-spread+.85,spread-.85,spread].entries()){
        const f=walk?Math.sin((gait+(i===0||i===3?.5:0))*Math.PI*2):0;
        const stretch=flee?(i<2?-.5:.5):0;
        const swing=half((flee?1.3:pursuing?1:.8)*f+stretch);
        const len=f>.26?1:1.5,heel=.55-bound+(pursuing?.5:0);
        m(at,.2-bound,.5,1,i%2?fur:far);m(at+swing,heel,.5,len,i%2?fur:far);
        m(at+swing,heel+len,.5,.5,'#434339');
      }
    };
    if(kind==='rabbit'){
      const kick=walk?Math.sin(gait*Math.PI):0,hop=half(kick*(flee?2.75:1.5));
      m(-2,1.5,4,1,'#263b2f49');
      // Compact crouched rump, rounded white tail and a long distinct
      // rear foot. Keep the actual small body and hopping phase.
      m(-1.75-(flee?.5:0),-.5-hop,2.75+(flee?1:kick>.7?.5:0),1.5,'#948b7d');
      m(-1.5,-1-hop,2.5,1,'#d4cbb8');m(-1.75,-.5-hop,1.5,1,'#a99d88');
      m(-2.5,-.75-hop,1,1,'#f4ecda');m(-2.25,-.75-hop,.5,.5,'#fff6e5');
      const lower=forage?.5:0;
      m(.5,-1.5-hop+lower,1.5,1.5,'#cfc3ac');
      m(1.5,-.75-hop+lower,.75,.75,'#eee2c9');dot(1.5,-1-hop+lower,'#39322e');
      // Both ears have a dark edge and a pale inner stripe; they trail
      // backward only in actual fleeing/moving states.
      const ears=flee?1:walk&&kick>.6?.5:0;
      m(.5-ears,-3.25-hop+(flee?.75:0),.75,1.75,'#9b8b76');
      m(.75-ears,-3-hop+(flee?.75:0),.5,1.25,'#dcae9b');
      m(1.5-ears,-2.75-hop+(flee?.5:0),.5,1.5,'#b8a991');
      m(1.5-ears,-2.5-hop+(flee?.5:0),.5,.75,'#e0bea8');
      m(-1.5-(kick>.6?.5:0),1-hop,1.5,.5,'#796e5d');m(.75,1-hop,1,.5,'#ae9e83');
      return;
    }
    if(kind==='sheep'){
      m(-3,1.7,6,1,'#25393250');legs(1.75,'#574d43','#524c43');
      // Scalloped, layered wool clumps rather than one white rectangle.
      m(-2.75,-1.5+b,5.25,2.5,'#aaa394');
      m(-2.75,-2+b,1.5,2.5,'#dbd2b9');
      m(-2.5,-2.5+b,1,.5,'#dbd2b9');
      m(-1.75,-3+b,1.5,3,'#f2e8d1');
      m(-1.25,-3.5+b,1,.5,'#f2e8d1');
      m(-.25,-3+b,1.5,3.5,'#e4dcc4');
      m(.25,-3.5+b,.5,.5,'#e4dcc4');
      m(1.25,-2.5+b,1.5,2.75,'#f0e6cf');
      m(-2.25,-2+b,1,.5,'#fff2da');m(-1.25,-3+b,1,.5,'#fff1d8');m(1.25,-2.5+b,1,.5,'#fff0d5');
      m(-2.25,.25+b,1,.5,'#c4b99d');m(-.75,.5+b,1.5,.5,'#c0b59b');m(1,.25+b,1,.5,'#cbc1a8');
      const lower=forage?2:flee?-.5:0;
      m(1.5,-1.75+lower,1.25,1.5,'#665f4e');
      m(2.25,-1.5+lower,1.25,1.5,'#514d42');m(2.75,-.65+lower,.75,.75,'#6e6958');
      m(1.5,-2.25+lower,1.25,.75,'#ede1c7');m(2.5,-2+lower,.75,.5,'#685d50');
      m(2.75,-1.75+lower,.5,.5,'#927e69');
      dot(2.75,-1+lower,'#deceb0');
      return;
    }
    if(kind==='wolf'){
      // Low, muscular shoulder and forward muzzle distinguish this wolf
      // from a horse or the upright antlered deer at the same sprite scale.
      const crouch=pursuing?.75:0,reach=pursuing?.75:0;
      const apex=b+crouch*.5,headY=-2+b+crouch;
      m(-3.5,1.75,7,1,'#21363158');legs(2,'#55584e','#414942');
      m(-3,-1.5+apex,5.5,2.5,'#50564f');
      m(-2.5,-2+apex,3.5,2,'#777c71');m(.5,-2.5+apex,2,2.5,'#6e786c');
      m(-2,-2+apex,2.5,.5,'#a1a08b');
      m(-2,.5+apex,3.5,.5,'#aba893');
      // Thick stepped tail with a tapered end, drawn close to the body.
      const tail=animated&&Math.sin(t/250)>0?.5:0;
      m(-3.75,-1+apex,1.25,1.5,'#646b60');
      m(-4.5,-.5+apex+(pursuing?0:tail),1.25,1,'#767a6e');
      m(-5,apex+(pursuing?-.5:tail),.75,.5,'#4c584f');
      // Broad shoulder, low neck, two triangular pixel ears and long snout.
      m(1.5,headY+.5,1.5,1.5,'#606c60');
      m(2+reach,headY,2,1.5,'#899082');
      m(3.5+reach,headY+.5,1.25,1,'#5b665b');
      m(3.25+reach,headY+1,1.5,.5,'#a6a68f');
      m(4.5+reach,headY+.5,.5,.5,'#313833');
      m(2+reach,headY-.75,.5,1,'#535f55');
      m(2.5+reach,headY-.5,.5,.5,'#ad9d82');
      m(3+reach,headY-.75,.5,1,'#737c6c');
      if(!pursuing)dot(3,headY-.75,'#9d9983');
      dot(3+reach,headY+.5,'#f0cf83');dot(3.5+reach,headY+.5,'#373b32');
      return;
    }
    // Deer: warm coat with a clear white rump, slender neck and forked
    // antlers whose actual opaque pixels remain selectable.
    m(-3,1.7,6,1,'#26392d50');legs(2,'#765537','#594836');
    m(-2.75,-1.75+b,4.75,2.5,'#956544');m(-2.25,-2.25+b,4,1.25,'#c38a59');
    m(-2,-.25+b,2.5,.75,'#dfb987');m(-2.75,-1+b,1,1,'#f1dbb8');
    m(-3.25,-1.5+b,.75,.5,'#f5e4c7');m(-3,-1,b<-.5?.5:1,.5,'#e7d6b8');
    dot(-1.75,-1.5+b,'#f0d1a6');dot(-.75,-1.75+b,'#eed4ad');dot(.25,-1.25+b,'#e3bf93');
    const lower=forage?2.5:flee?1.25-bound:0,extend=flee?1:forage?.5:0,hy=-4+lower;
    m(.75,-2.75+lower*.60,1.5,2.25,'#a16c43');
    m(1.25,-3.75+lower*.65,.75,2,'#ba8559');m(1.75,-3+lower*.68,.5,1.75,'#e6c99c');
    m(1.5+extend,hy,1.75,1.5,'#ba8559');
    m(2.75+extend,hy+.75,1,.75,'#e4c9a2');
    dot(2.5+extend,hy+.5,'#3d382b');dot(3.5+extend,hy+1,'#3e3428');
    // Ears and two stepped forks. Their offset follows the real grazing/
    // fleeing head pose instead of floating above an unrelated body.
    m(.75+extend,hy-.5,1,.5,'#a36d48');m(.75+extend,hy-1,.5,.5,'#a36d48');
    m(1.5+extend,hy-1.75,.5,1.75,'#655544');
    m(1+extend,hy-1.75,.5,.5,'#a48c69');m(.5+extend,hy-2,.5,.5,'#8c795d');
    m(2.25+extend,hy-1.5,.5,1.5,'#75634f');
    m(2.75+extend,hy-1.5,.5,.5,'#b09a76');m(3+extend,hy-2,.5,.5,'#8c795d');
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

  // An ordinary approach or charge may reach weapon range partway through a world
  // update. Interpolate through the actual stop position, not a straight
  // glide until the end of the update. This frame-only key is not saved.
  function combatTravel(actor,alpha) {
    const startX=actor.beforeX??actor.x,startY=actor.beforeY??actor.y;
    const endStride=actor.stride??0,startStride=actor.beforeStride??endStride;
    const stop=actor.approachStop;
    if(stop&&alpha<stop.part){
      const t=alpha/Math.max(1e-6,stop.part);
      return {x:startX+(stop.x-startX)*t,y:startY+(stop.y-startY)*t,stride:startStride+(stop.stride-startStride)*t};
    }
    if(stop){
      const t=Math.max(0,Math.min(1,(alpha-stop.part)/Math.max(1e-6,1-stop.part)));
      return {x:stop.x+(actor.x-stop.x)*t,y:stop.y+(actor.y-stop.y)*t,stride:stop.stride+(endStride-stop.stride)*t};
    }
    return {x:startX+(actor.x-startX)*alpha,y:startY+(actor.y-startY)*alpha,stride:startStride+(endStride-startStride)*alpha};
  }
  function combatStride(actor,alpha) {
    if(actor.approachStop)return (combatTravel(actor,alpha).stride*.65)%1;
    const end=actor.stride??0,start=actor.beforeStride??end;
    return ((start+(end-start)*alpha)*.65)%1;
  }

  // Recoil, crowd separation and interpolation are real movement, but
  // do not by themselves indicate an active marching gait.
  function actorWalking(actor,alpha=1) {
    if(actor.approachStop&&alpha<actor.approachStop.part)
      return Math.hypot(actor.approachStop.x-(actor.beforeX??actor.x),actor.approachStop.y-(actor.beforeY??actor.y))>.035;
    const moved=Math.hypot(actor.x-(actor.beforeX??actor.x),actor.y-(actor.beforeY??actor.y));
    const drive=Math.hypot(actor.driveX??0,actor.driveY??0);
    const burst=actor.motion>0 && Math.hypot(actor.moveX??0,actor.moveY??0)>.35;
    return moved>.035 && !actor.stun && (burst || !actor.lineBraced && drive>.35);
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
      const aim=actor ? combatTravel(actor,alpha) :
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
        stride:actor ? combatStride(actor,alpha) : (state.walkDist*1.45)%1,
        gait:actor?1:state.gait,
        moving:actor ? actorWalking(actor,alpha) : state.gait>.055});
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
      const stage=treeStage(entry.item.p);
      // A later real terrain edit or a replaced mature tree invalidates the
      // transient. Retain the seen entry until the original event expires,
      // so a subsequent edit cannot play the same felled tree a second time.
      if(stage!==1&&stage!==2)entry.cancelled=true;
      if(!entry.cancelled&&now-entry.start<1020){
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
        const seed=S.hash(item.p*1277+i*211);
        const leaf=i%3!==0;
        const spread=(i%2?-1:1)*(1+i*.33)*age;
        const x=half(bx+dir*(2.7+i*.95+age*(2.5+i*.19))+spread);
        const y=half(by-(1.4+(i%5)*1.05)*Math.sin(age*Math.PI)-((i*5)%7)*age);
        // Distinguish curled leaves from pale cut chips; both are transient
        // fragments of this real fell event, not collectible or extra wood.
        if(leaf){
          pixel(ctx,x,y,1,.5,seed>.5?'#74994e':'#527740');
          pixel(ctx,x+.5,y-.5,.5,1,'#9db56d');
        }else{
          pixel(ctx,x,y,1.5,.5,'#b38351');
          pixel(ctx,x+.5,y-.5,1,.5,'#e8c28a');
        }
      }
      ctx.restore();
    }
  }

  const bubbleInk={
    hungry:'#ffd38a',wood:'#d8c096',harvest:'#ffe48c',fear:'#ffca99',
    nap:'#dfedfb',song:'#fff0a4',chat:'#d7f0f5',happy:'#fff1a9'
  };
  function drawMicroBubble(ctx,x,y,kind,alphaFade,scale=1) {
    const rows=lifeMarks[kind],ink=bubbleInk[kind];
    if(!rows || !ink || alphaFade<=0)return;
    const lx=-5,ly=-9;
    ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(scale,scale);ctx.globalAlpha=alphaFade;
    pixel(ctx,lx+1,ly,9,8,'#6b7c76');
    pixel(ctx,lx,ly+1,11,6,'#6b7c76');
    pixel(ctx,lx+1,ly+1,9,6,'#1a2830');
    pixel(ctx,lx+4,ly+7,2,2,'#6b7c76');
    pixel(ctx,lx+4,ly+7,1,1,'#1a2830');
    lifeGlyph(ctx,rows,lx+3,ly+Math.floor((8-rows.length)/2),ink);
    ctx.restore();
  }

  function paintDelivery(ctx,item,part,glow=1) {
    const {from,to,kind}=item;
    const foodKind=kind===S.RESOURCE.food?(S.settlementSim.deliveryFoodKind(item)??'unknown'):null;
    const x=(S.xOf(from)+(S.xOf(to)-S.xOf(from))*part+.5)*P;
    const y=(S.yOf(from)+(S.yOf(to)-S.yOf(from))*part+.5)*P;
    if(part<1)drawBundle(ctx,x,y-3-Math.sin(part*Math.PI)*Math.min(7,2+S.distance(from,to)*1.1),kind,foodKind);
    else if(glow>0){
      ctx.save();ctx.globalAlpha*=glow*.72;
      pixel(ctx,x-2,y-2,4,.75,'#fff3bd');pixel(ctx,x-.4,y-3.5,.8,3.6,'#fff8d9');
      ctx.restore();
    }
  }
  function drawThrownItems(ctx,now,alpha,within) {
    // Actual deposits have already credited the store. This short visual
    // acknowledgment uses wall-clock time, not a second economic action.
    if(deliveryLast!=null&&speed)deliveryClock+=Math.max(0,Math.min(1,(now-deliveryLast)/1000));
    deliveryLast=now;
    for(const item of S.settlementSim.recentDeliveryItems(world)){
      if(deliverySeen.has(item))continue;
      deliverySeen.add(item);
      if(world.tick-item.at>12)continue;
      deliveryVisuals.set(item,deliveryClock);
    }
    while(deliveryVisuals.size>96)deliveryVisuals.delete(deliveryVisuals.keys().next().value);
    const visible=item=>within(S.xOf(item.from),S.yOf(item.from))||
      within(S.xOf(item.to),S.yOf(item.to))||
      within((S.xOf(item.from)+S.xOf(item.to))/2,(S.yOf(item.from)+S.yOf(item.to))/2);
    for(const [item,start] of deliveryVisuals){
      const age=deliveryClock-start;
      if(age>=.68){deliveryVisuals.delete(item);continue;}
      if(!visible(item))continue;
      const part=reducedMotion.matches?1:Math.min(1,age/.46);
      const glow=Math.max(0,1-Math.max(0,age-.46)/.22);
      paintDelivery(ctx,item,part,glow);
    }
    // An unexpired legacy v13 item has no transient event or food metadata.
    // Preserve its old saved phase rather than replaying the full animation.
    for(const item of world.thrownItems){
      if(deliverySeen.has(item)||!visible(item))continue;
      const age=world.tick-item.at+alpha;
      const part=reducedMotion.matches?1:Math.min(1,age/1.9);
      paintDelivery(ctx,item,part,Math.max(0,1-(age-1.9)/(S.throwLife-1.9)));
    }
  }

  function drawWorldHpBar(ctx, x, y, hp, maxHp) {
    const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
    const bx = half(x + 1.5), by = half(y - 1);
    pixel(ctx, bx, by, 5, 1.5, '#19221dd8');
    const ink = ratio > .55 ? '#7bd66b' : ratio > .3 ? '#f0be59' : '#e65c53';
    pixel(ctx, bx, by + .5, Math.max(.5, half(5 * ratio)), .5, ink);
  }

  function combatPose(actor, fx, time, facing, speed,alpha=1) {
    const hitAge=time-(fx?.hit?.time ?? (actor.hitAt<=time?actor.hitAt:-Infinity));
    // At 5x the real hit's flash is easy to miss. Extend only color feedback,
    // not recoil, projectiles, simulation timing, or the hit event itself.
    const flashAge=hitAge*(fx?.hit && speed>3 ? 3/speed : 1);
    const flash=flashAge<.06?'white':flashAge<.16?'red':false;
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
    const approaching=actor.approachStop&&alpha<actor.approachStop.part;
    const braced=Boolean(!approaching&&actor.lineBraced&&actor.contact?.hp&&!actor.retreat&&!actor.stun&&!actor.motion);
    if(braced&&Math.abs(Math.cos(aim))>.06)facing=Math.sign(Math.cos(aim));
    const options={flash,facing,weaponAim:aim,weaponWindup:0,weaponSwing:0,bodyLift:0,bodyLean:0,braced,
      planted:!approaching&&!actor.motion && (braced||windup>0||swing>.08||hitAge>=0&&hitAge<.10)};
    const guardEvent=(fx?.block?.time??-Infinity)>(fx?.parry?.time??-Infinity)?fx.block:fx?.parry;
    const guardAge=time-(guardEvent?.time??-Infinity);
    if(guardEvent && guardAge>=0 && guardAge<.22 &&
        guardEvent.time>=Math.max(fx?.hit?.time??-Infinity,release?.time??-Infinity,fx?.windup?.time??-Infinity)){
      const angle=Math.atan2(-(guardEvent.dy??0),-(guardEvent.dx??1));
      const phase=1-guardAge/.22;
      options.facing=Math.abs(Math.cos(angle))>.06?Math.sign(Math.cos(angle)):facing;
      options.weaponAim=angle;
      options.defense={type:guardEvent.type,phase};
      // A second arrow may really hit during the same subframe as a successful
      // defense. Retain that independent flash and recoil rather than hiding it.
      if(reducedMotion.matches)return {dx:0,dy:0,options};
      const hit=fx?.hit,impact=Boolean(hit?.critical || hit?.source?.weapon==='hammer');
      const fade=Math.max(0,1-hitAge/.18),knock=fade**1.6*(impact?4:3.2);
      options.bodyLean=-Math.cos(angle)*phase*.14+(hit?.dx??0)*fade*.16;
      options.bodyLift=fade*(1-fade)*4*(impact?1.8:1.45);
      return {dx:(hit?.dx??0)*knock,dy:(hit?.dy??0)*knock,options};
    }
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
    // Only actual directed retreat or the healthy army's regroup movement
    // gets the lowered weapon / orderly withdrawal gait. HP alone is not
    // a withdrawal signal; last-stand soldiers can still strike normally.
    const fallbackArmy=actor.move?.camp?.army;
    const fallback=actor.move?.uncommanded&&fallbackArmy?.captain==null&&fallbackArmy?.stage==='muster'&&
      fallbackArmy.regroupUntil!=null&&!actor.person.attackTarget;
    if(!actor.panicLeaving&&(actor.retreat||actor.move?.battleCommand==='regroup'||fallback)&&actorWalking(actor)&&
       !windup&&!swing&&hitFade<=0&&!actor.lineBraced){
      const dx=actor.driveX??0;
      if(Math.abs(dx)>.12)options.facing=Math.sign(dx);
      options.withdrawing=true;
      options.weaponLowered=true;
      if(speed)options.bodyLean=options.facing*.08;
    }
    return {dx:Math.cos(aim)*pose+(hit?.dx ?? 0)*knock,dy:Math.sin(aim)*pose+(hit?.dy ?? 0)*knock,options};
  }

  // A fallen resident is a grounded world sprite, not a HUD effect.
  // Use its moving footpoint for the same back-to-front order as living
  // residents, trees and houses. Airborne projectiles remain a later layer.
  function fallingPose(event,time){
    const age=time-event.time,travel=Math.min(1,Math.max(0,age/.23));
    const eased=1-(1-travel)**2,{dx=0,dy=0}=event;
    return {ax:event.x*P+dx*5.5*eased,ay:event.y*P+3.5+dy*5.5*eased,
      height:2.7*4*travel*(1-travel),travel,age};
  }
  function paintFallen(ctx,entry){
    const {event,pose}=entry,{unit,dx=0}=event,{ax,ay,height,travel,age}=pose;
    const tilt=(Math.abs(dx)>.08?Math.sign(dx):unit.facing<0?-1:1)*travel*Math.PI*.47;
    const color=unit.faction<0?'#e29a7b':tribeColor(unit.faction,world);
    ctx.save();
    ctx.globalAlpha=Math.max(0,1-Math.max(0,(age-.55)/(.9-.55)));
    pixel(ctx,half(ax-1.5),half(ay),3,.5,'#18251b55');
    ctx.translate(half(ax),half(ay-height));
    ctx.rotate(tilt);
    drawResident(ctx,-4,-7.5,color,{facing:unit.facing<0?-1:1,animate:false,shadow:false});
    ctx.restore();
  }

  function worldBattleLayer(ctx,view,effects,time) {
    if(!view){
      // A paused restored world has no runtime frames, but its in-flight
      // projectiles were serialized. Paint the last real instant, not a replay.
      const state=world.warState;
      if(state){
        const finite=(o,keys)=>o&&keys.every(k=>Number.isFinite(o[k]));
        const arrows=(Array.isArray(state.arrows)?state.arrows:[]).filter(a=>
          finite(a,['x','y','dx','dy','traveled','length','speed'])&&a.length>0&&a.traveled>=0&&a.traveled<=a.length);
        const shells=(Array.isArray(state.shells)?state.shells:[]).filter(s=>
          finite(s,['x','y','progress'])&&finite(s.source,['x','y'])&&s.progress>=0&&s.progress<=1);
        if(arrows.length||shells.length)drawBattleShots(ctx,arrows,shells,0);
      }
      return;
    }
    const frame=Math.max(0,(time-view.start)/combat.STEP);
    const index=Math.floor(frame+1e-7);
    const arrows=view.arrowFrames?.[Math.min(index,view.arrowFrames.length-1)] ?? view.arrows;
    const frameAge=Math.max(0,frame-index)*combat.STEP;
    const shells=view.shellFrames?.[Math.min(index,view.shellFrames.length-1)] ?? view.shells;
    drawBattleShots(ctx,arrows,shells,frameAge);
    drawBattleEffects(ctx,effects,time);
  }

  // Distinct materials even at identical zoom: broken rounded stone,
  // low charcoal iron slabs with silver seams, and raised amber gold crystals.
  // Every silhouette corresponds to the original deposit, not decorative ore.
  // Authored 0.5px mineral masks: talus piles, dark iron seams, and
  // amber inclusions embedded in host rock. The depleted forms lose actual
  // pieces of the lode instead of shrinking an identical full silhouette.
  const oreArt={
    stone:{skin:['#424c49','#64706a','#89958b','#b3b9a3','#d9d9c4']},
    iron:{skin:['#292e31','#4a4540','#795d48','#a6babe','#e3ece2']},
    gold:{skin:['#423c30','#68563e','#af7e2d','#e4b953','#fff0a3']}
  };
  const oreVariants={
    stone:[
      ['.....44.......','....4554......','...443334.....','...433332.44..','..433322.4543.','..33222243332.','.443221243322.','4533221343221.','4332211332211.','332211232211..','111.....111...'],
      ['.........44...','..44....4544..','.4534..443332.','43332..433322.','4332224333221.','3322213332221.','3322113322111.','.211113221111.','..11..1111....'],
      ['...44.........','..4544........','.443332..44...','4333332.45443.','4332221443332.','3322214333322.','3211114333221.','.11..13322111.','.....11111....']
    ],
    iron:[
      ['............','.....22.....','...233322...','..23345332..','.2334553322.','233453232322','234534223421','235332234321','243223343211','22111322111.','.1111..111..'],
      ['..............','.....222......','...2333322....','..233344332...','.233345453322.','23334553223321','23345323234321','23453222343211','2332212332211.','1111..11111...'],
      ['..............','..222.........','.233322.222...','233453233332..','2345432334532.','23543223455321','24332223453221','23322124322111','.1111.11111...']
    ],
    gold:[
      ['..............','......22......','....22342.....','...234542.22..','..23544323432.','..23432234542.','.233222354432.','2332432344321.','2323543223221.','221243222211..','.11111111.....'],
      ['..............','.....22.......','...22342.22...','..2345422342..','.233443234543.','2334422234432.','23234223443221','23454322332211','2334322322111.','.111111111....'],
      ['..............','..22....22....','.2342..2342...','234542234542..','233443234432..','232222344322..','.233423223432.','.2345432334542','.2334432234321','..1111111111..']
    ]
  };
  const oreRemains={
    stone:{mid:['...44.......','..4543.44...','.443332453..','4333224332..','33221133221.','.111..1111..'],low:['..44....','.4534...','433322..','332211..','.111....']},
    iron:{mid:['...222......','..233432....','.233455322..','233453234321','232332232211','.111..111...'],low:['..222...','.23342..','234532..','243221..','.1111...']},
    gold:{mid:['....22......','...2342.....','..2345432...','.2334432432.','233223454321','22112243211.','.1111111....'],low:['..22....','.2342...','234542..','233432..','.1111...']}
  };
  const berryMasks=[["....22......","...2332.....","..2334322...",".2334432322.","234332343432","233243332332",".2333322332.","..22222222..","...111111..."],["..22..22....",".23322332...","2334323442..","23433234332.","233323233432",".23343233432","..233332332.","...2222222..","....11111..."],[".....22.....","....2332....","...234432...","..23344332..",".2333434332.","234332333432","233432334332",".2333322332.","..22222222..","...111111..."]];
  const oreFar={
    stone:['#4d5d58','#718076','#95a08c','#b5bba4','#c9cdb7'],
    iron:['#303634','#54524b','#876e55','#a8b7b3','#cbd3c2'],
    gold:['#4d4433','#796444','#b58b42','#dcb351','#f0d58a']
  };
  const surfaceFade=z=>{
    const t=Math.max(0,Math.min(1,(z-5)/13));
    return t*t*(3-2*t);
  };
  const oreSpriteCache=new Map();
  function oreGeometry(p,mineral){
    const seed=world.seed+p*733,flip=S.hash(seed)>.5,variant=Math.floor(S.hash(seed+367)*3);
    const ratio=world.map.stock[p]/Math.max(1,world.map.capacity[p]||1);
    const stage=ratio>.48?'full':ratio<=.18?'low':'mid';
    const rows=stage==='full'?oreVariants[mineral][variant]:oreRemains[mineral][stage];
    const width=Math.max(...rows.map(r=>r.length)),height=rows.length;
    // Keep every painted mineral pixel inside its owning tile even when
    // adjacent deposits meet; the same mask handles drawing and selection.
    const x=S.xOf(p)*P+half(Math.max(0,Math.min(P-width/2,(P-width/2)/2+(S.hash(seed+59)-.5)*1.1)));
    const y=S.yOf(p)*P+half(Math.max(0,Math.min(P-height/2,7-height/2+(S.hash(seed+123)-.5)*.7)));
    return {rows,width,height,x,y,flip,stage,variant,mineral};
  }
  function oreSprite(g,far){
    const key=[g.mineral,g.stage,g.stage==='full'?g.variant:0,+g.flip,+far].join(':');
    let art=oreSpriteCache.get(key);
    if(art)return art;
    art=document.createElement('canvas');art.width=g.width;art.height=g.height;
    const ctx=art.getContext('2d'),palette=far?oreFar[g.mineral]:oreArt[g.mineral].skin;
    for(let row=0;row<g.height;row++)for(let col=0;col<g.rows[row].length;col++){
      const slot=Number(g.rows[row][col])-1;
      if(slot<0||!Number.isInteger(slot))continue;
      ctx.fillStyle=palette[slot];ctx.fillRect(g.flip?g.width-1-col:col,row,1,1);
    }
    oreSpriteCache.set(key,art);return art;
  }
  function drawDeposit(ctx,p,kind,detail){
    const mineral=kind===S.RESOURCE.iron?'iron':kind===S.RESOURCE.gold?'gold':kind===S.RESOURCE.stone?'stone':null;
    if(!mineral)return;
    const g=oreGeometry(p,mineral),{x,y,width,height}=g,w=width/2,h=height/2;
    pixel(ctx,x+.5,y+h-.5,Math.max(.5,w-1),1,'#29372965');
    if(detail<1){
      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(oreSprite(g,true),x,y,w,h);
      ctx.globalAlpha*=detail;
      if(detail>0)ctx.drawImage(oreSprite(g,false),x,y,w,h);
      ctx.restore();
    }else ctx.drawImage(oreSprite(g,false),x,y,w,h);
  }
    // Courtyard ground is a cached rendering layer, not a road, holding,
    // event or buildable object. The source is the living settlement layout.
    const courtCache=new Map();
    let courtTick=-1;
    function courtPixels(camp,fields){
      if(courtTick!==world.tick){courtCache.clear();courtTick=world.tick;}
      if(courtCache.has(camp.id))return courtCache.get(camp.id);
      const out=new Map(),yards=new Set(),map=world.map,w=WIDTH*P/2;
      const profile={
        bonfire:[23,16,0,2], hall:[19,12,0,6],capital:[22,14,0,6],
        house:[11,8,0,4],tent:[8,6,0,3],granary:[12,8,0,3],
        workshop:[11,8,0,3],forge:[11,8,0,3],well:[7,6,0,3]
      };
      const coastal=camp.buildings.some(b=>b.type==='dock'&&!b.ruin);
      for(const b of camp.buildings){
        if(b.ruin||!Object.hasOwn(profile,b.type))continue;
        const [rx,ry,ax,ay]=profile[b.type];
        const x=S.xOf(b.p)*P+4+ax,y=S.yOf(b.p)*P+4+ay;
        if(S.isWater(map.tiles[b.p])||map.tiles[b.p]===T.rock)continue;
        for(let gy=Math.max(0,y-ry-2)&~1;gy<=Math.min(HEIGHT*P-2,y+ry+2);gy+=2)
        for(let gx=Math.max(0,x-rx-2)&~1;gx<=Math.min(WIDTH*P-2,x+rx+2);gx+=2){
          const p=Math.floor(gy/P)*WIDTH+Math.floor(gx/P);
          const t=map.tiles[p];
          if(!softLand.has(t)||map.road[p]||map.burnt?.[p]||map.resource[p]||fields.has(p))continue;
          const dx=(gx+1-x)/rx,dy=(gy+1-y)/ry;
          const wobble=.13*Math.sin(gx*.243+gy*.167)+.09*Math.cos(gy*.31-gx*.28);
          const d=dx*dx+dy*dy+wobble;
          if(d>1.06||t===T.sand&&d>.89)continue;
          const k=(gy/2)*w+gx/2;
          const strength=d>.79?1:d>.43?2:3;
          if((out.get(k)??0)<strength)out.set(k,strength);
          if(b.type==='bonfire'&&d<.48&&dx*dx+dy*dy>.13&&Math.abs(dx)+Math.abs(dy)>.27)yards.add(k);
        }
      }
      const tones=coastal?['','#ab8e5b53','#bd9a628e','#c6a171b0']:
        ['','#a0865458','#b2915c97','#bb9965b2'];
      const strokes=[];
      for(const [k,v] of out){
        const px=k%w*2,py=Math.floor(k/w)*2;
        strokes.push([px,py,2,2,tones[v]]);
        if(yards.has(k)&&S.hash(world.seed+k*149)>.84){
          // In the worn village core, a few flat stones give the tamped
          // earth scale while leaving an uninterrupted, walkable clearing.
          strokes.push([px,py,2,1.5,'#8a7a5d78'],[px+.5,py,1.5,.5,'#cbb88b9b']);
        }else if(v===3&&S.hash(world.seed+k*113)>.93){
          strokes.push([px,py+1,2,.5,coastal?'#e2c39464':'#ddc28c5c']);
        }
      }
      courtCache.set(camp.id,strokes);
      return strokes;
    }

  function occupationPercent(progress) {
    const amount=Math.max(0,Math.min(100,progress));
    return (amount>0&&amount<1?(amount<.1?'<0.1':(Math.floor(amount*10)/10).toFixed(1)):String(Math.floor(amount)))+'%';
  }

  function drawSelectedOccupation(ctx, bar, px, py, scale, place, nearby, leader) {
    if(!bar.active || !bar.cityName)return false;
    const percent=occupationPercent(bar.progress);
    ctx.font='bold 11px system-ui,sans-serif';
    const headline=bar.transfer?bar.cityName+' · 已易主':bar.resolved?bar.cityName+' · 占领归零':bar.attackerName?bar.attackerName+' → '+bar.cityName:bar.cityName+(bar.contested?' · 多方围城':' · 城防告急');
    const w=Math.min(170,Math.max(bar.trend&&bar.locked?124:110,Math.ceil(ctx.measureText(headline).width)+20,bar.transfer?148:0));
    const box=place(px,py-Math.max(34,scale*2),w,35,nearby,true);
    if(!box)return false;
    const left=Math.round(box.x-w/2),top=Math.round(box.y-17);
    leader(box,px,py-8,'#d5b88772');
    pixel(ctx,left,top,w,35,'#182421eb');
    pixel(ctx,left,top,3,35,bar.attackerName?bar.attacker:'#c6a66b');
    pixel(ctx,left+w-3,top,3,35,bar.color);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#f4ebd1';ctx.fillText(headline,box.x,top+9,w-13);
    ctx.font='10px system-ui,sans-serif';
    ctx.fillStyle=bar.transfer?'#f6d893':bar.resolved?'#b7e0ea':bar.trend<0?'#b7e0ea':bar.trend>0?'#ffd99a':bar.locked?'#b7e0ea':'#eddbab';
    const stage=bar.trend>0?'占领上升':bar.trend<0?'占领回落':'占领';
    const detail=bar.transfer?bar.transfer.winner+'夺城 · '+bar.transfer.loser+'失守':bar.resolved?'城池未易主':bar.progress>0?stage+' '+percent+(bar.locked?' · 塔锁':''):
      bar.locked?'守塔未破':'尚未形成占领';
    ctx.fillText(detail,box.x,top+22,w-12);
    pixel(ctx,left+7,top+29,w-14,2,bar.color);
    if(bar.progress>0)pixel(ctx,left+7,top+29,Math.min(w-14,Math.round((w-14)*bar.progress/100)),2,bar.attacker);
    return true;
  }

    // A selected force shows its strategic destination, not a promise of a direct path.
    function leavingFront(person) {
      return person?.insideBuilding!=null || person?.task?.type==='withdraw' || person?.task?.type==='flee'
        || Boolean(world.warState?.actors?.['p:'+person?.id]?.retreat);
    }

    function armyObjectiveActor(camp, person, actors) {
      const army=camp.army;
      const eligible=id=>{
        const actor=actors.get(id), unit=actor?.person, move=actor?.move;
        if(actor?.hp>0 && unit?.alive && unit.camp===camp.id && !unit.embarked &&
           !actor.retreat && !leavingFront(unit) && move?.army && move.assault &&
           move.camp===camp && Number.isInteger(move.goal) && move.goal>=0 &&
           move.goal<S.WIDTH*S.HEIGHT)return actor;
        return null;
      };
      if(person)return eligible(person.id);
      return eligible(army.captain) || army.soldiers.map(eligible).find(Boolean);
    }

    function drawArmyObjective(ctx, poses, person, camp, actors) {
      if (!camp?.formed || !camp.army?.soldiers?.length) return;
      const army=camp.army;
      if(person && !army.soldiers.includes(person.id))return;
      if(!['march','besiege'].includes(army.stage))return;
      const target=S.reportCamp(world,army.target);
      if(!target?.formed || !root.ShanheKingdoms.enemies(world,camp.tribe,target.tribe))return;
      const actor=armyObjectiveActor(camp,person,actors);
      if(!actor)return;
      const anchor=actor.person, goal=actor.move.goal;
      if(actor.move.siege!=null && !target.buildings.some(b=>b.p===goal &&
         ['watchtower','cannon','frost'].includes(b.type) && (b.hp??S.structures[b.type].hp)>0))return;
      const pose=poses.get(anchor.id);
      const x=(pose?.x??(S.xOf(anchor.p)+.5))*P, y=(pose?.y??(S.yOf(anchor.p)+.5))*P;
      const tx=(S.xOf(goal)+.5)*P, ty=(S.yOf(goal)+.5)*P;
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

  // A short on-map readout of a real, local military exchange; not an order or a buff.
  function localArmyContact(world, view, time) {
    const markers = new Map();
    for (const hit of view?.effects ?? []) {
      const age = time-hit.time, a=hit.source, b=hit.unit;
      if (hit.type!=='hit' || age<0 || age>=.85 || !(hit.damage>0) ||
          !a?.person?.id || !b?.person?.id || a.faction===b.faction ||
          !root.ShanheKingdoms.enemies(world,a.faction,b.faction)) continue;
      for (const actor of [a,b]) {
        const person=actor.person;
        if (actor.key!=='p:'+person.id || person.camp!==actor.homeCamp ||
            !person.alive || person.embarked || leavingFront(person)) continue;
        const camp=S.reportCamp(world,person.camp), army=camp?.army;
        if (camp?.tribe!==actor.faction || !army?.soldiers.includes(person.id)) continue;
        const captain=S.personAt(world,army.captain);
        if (!captain?.alive || captain.embarked || leavingFront(captain) ||
            S.distance(captain.p,person.p)>5) continue;
        markers.set(camp.id,true);
      }
    }
    return markers;
  }

  function boatPose(boat,alpha) {
    const origin=boat.previous??boat.p;
    const x=S.xOf(origin)+(S.xOf(boat.p)-S.xOf(origin))*alpha+.5;
    const y=S.yOf(origin)+(S.yOf(boat.p)-S.yOf(origin))*alpha+.5;
    return {origin,x,y};
  }

  function updateRegimentFlags(){
    const seq=world.eventSequence??0;
    if(seq!==regimentFlagSeen){
      for(const event of world.events??[]){
        if(!Number.isInteger(event.sequence)||event.sequence<=regimentFlagSeen)break;
        if(event.type!=='接旗'||!Number.isInteger(event.unit))continue;
        const p=S.personAt(world,event.unit),camp=p&&S.reportCamp(world,p.camp);
        if(p?.alive&&camp?.army?.captain===p.id&&!regimentFlags.has(p.id))
          regimentFlags.set(p.id,sceneVisualMs);
      }
      regimentFlagSeen=seq;
    }
    for(const [id,at] of regimentFlags)if(sceneVisualMs-at>=1400)regimentFlags.delete(id);
    while(regimentFlags.size>12)regimentFlags.delete(regimentFlags.keys().next().value);
  }

  function drawWorld(now) {
    if (!terrain || !viewport.width) return;
    gateVisualStates.clear();
    terrainUpdates();
    refreshMountainPeaks();
    if(sceneVisualLast!=null&&sceneVisualRunning&&speed)sceneVisualMs+=Math.min(1000,Math.max(0,now-sceneVisualLast));
    sceneVisualLast=now;sceneVisualRunning=Boolean(speed);
    updateRegimentFlags();
    const alpha = speed === 0 ? 1 : Math.min(1,accumulator / (TICK_INTERVAL / speed));
    const boatAlpha=reducedMotion.matches?1:alpha;
    const watched = selected?.kind === 'unit' ? S.personAt(world,selected.id) : null;
    const battleView = root.ShanheWorldConflict.visual(world);
    const battleTime = battleView ? battleView.start + (battleView.end-battleView.start)*alpha : world.warClock;
    // Short real-time display envelope for actual spirit events. Fast simulation
    // cannot compress it to one frame; pause freezes rather than replays.
    if(spiritVisualLast!=null&&speed)spiritVisualClock+=Math.min(.1,Math.max(0,(now-spiritVisualLast)/1000));
    spiritVisualLast=now;
    if(granaryLast!=null&&speed)granaryClock+=Math.min(.125,Math.max(0,(now-granaryLast)/1000));
    granaryLast=now;
    const guardFrames=battleView?.bannerFrames;
    let guards=null;
    if(guardFrames)for(let i=guardFrames.length-1;i>=0;i--)if(guardFrames[i].time<=battleTime+1e-8){guards=guardFrames[i].recipients;break;}
    const armyContact=localArmyContact(world,battleView,battleTime);
    const displayActors=battleView?.units ?? root.ShanheWorldConflict.restoredActors(world);
    const battleActors = new Map(displayActors.filter(unit => unit.person.id && unit.hp && root.ShanheWorldConflict.currentActor(world,unit)).map(unit => [unit.person.id,unit]));
    // Simulation already resolved the tick, but a fatal hit in a later subframe
    // must not make its victim wink out before the actual impact animation.
    const preDeath=new Map();
    if(battleView && !reducedMotion.matches)for(const event of battleView.effects){
      if((event.type==='death'||event.type==='spiritDismiss'||event.type==='recruitDismiss') && event.unit && event.time>battleTime && event.time>=battleView.start && event.time<=battleView.end)
        preDeath.set(event.unit.key,event);
    }
    // Select the same pulse used by the projectiles and health frames. The
    // frame retains the actual actor identities; do not reuse a flag for an
    // edited-away, re-assigned or now friendly unit.
    const regimentFrames=battleView?.regimentFrames;
    const regimentFrame=regimentFrames?.[reducedMotion.matches?regimentFrames.length-1:
      Math.min(regimentFrames.length-1,Math.max(0,Math.floor((battleTime-battleView.start)/combat.STEP+1e-7)))];
    const currentBattleActor=root.ShanheWorldConflict.currentActor;
    function localRegimentStrikes(camp,captain){
      const row=regimentFrame?.get(camp.id),K=root.ShanheKingdoms;
      if(!row||row.captain!==captain.id||row.faction!==camp.tribe)return 0;
      let count=0;
      for(const {source,target} of row.members){
        const person=source.person,priorDeath=!source.hp&&preDeath.has(source.key);
        if(!priorDeath&&(!person.militia||person.camp!==camp.id||!camp.army.soldiers.includes(person.id)||
          person.attackTarget||!currentBattleActor(world,source)))continue;
        if(!K.enemies(world,camp.tribe,target.faction))continue;
        if(target.person?.id){
          if(!(!target.hp&&preDeath.has(target.key))&&
             (!currentBattleActor(world,target)||S.reportCamp(world,target.person.camp)?.tribe!==target.faction))continue;
        }else if(target.structure){
          if(target.camp.tribe!==target.faction)continue;
          if(target.building&&(!target.camp.buildings.includes(target.building)||target.building.ruin)&&
            !battleView.effects.some(e=>e.type==='demolish'&&e.unit===target&&e.time>battleTime))continue;
        }else if(target.boat&&(!world.boats.includes(target.boat)||target.boat.ownerTribe!==target.faction)&&
          !battleView.effects.some(e=>e.type==='vesselSink'&&e.boatId===target.boat.id&&e.time>battleTime))continue;
        count++;
      }
      return count;
    }
    const activeNonResidentActors = displayActors.filter(unit =>
      ((unit.person.spiritDesign==='spirit-guard'?unit.person.bornAt:unit.recruitBornAt)??-Infinity)<=battleTime+1e-8&&
      (!unit.person.id&&unit.hp||!unit.hp&&preDeath.has(unit.key)&&(!unit.person.id||!unit.person.alive)));
    const activeActorKeys = new Set(activeNonResidentActors.map(unit => unit.key));
    const activeRaidActors=new Map(activeNonResidentActors.filter(unit=>unit.role==='raider'&&unit.hp).map(unit=>[unit.key,unit]));
    const raidTile=(raid,unit)=>Number.isInteger(unit.p)&&unit.p>=0&&unit.p<WIDTH*HEIGHT?unit.p:raid.p;
    const effects=[];
    const actorFx=new Map();
    for(const event of battleView?.effects ?? []){
      const age=battleTime-event.time, life=combatEffectLife[event.type] ?? 0;
      if(age<0)continue;
      if(['hit','block','parry'].includes(event.type)){
        // High-speed playback can skip an entire impact in a pair of
        // world updates. Preserve only the true contact's fixed visual
        // coordinates. The actor pose below still uses simulation time.
        if(!contactImpactSeen.has(event)){
          contactImpactSeen.add(event);
          const near=Number.isFinite(event.x)&&Number.isFinite(event.y)&&
            Math.abs(event.x-camera.x)<=viewport.width/(2*camera.scale)+4&&
            Math.abs(event.y-camera.y)<=viewport.height/(2*camera.scale)+4;
          if(speed>3&&age<.4&&near){
            contactImpactCaptured.add(event);contactImpactFx.set(event,sceneVisualMs/1000);
            if(contactImpactFx.size>64)contactImpactFx.delete(contactImpactFx.keys().next().value);
          }
        }
        if(age<life){
          if(!contactImpactCaptured.has(event))effects.push({...event,life,x:event.x??event.unit?.x,y:event.y??event.unit?.y});
          const key=event.unit?.key;
          if(key){let record=actorFx.get(key);if(!record)actorFx.set(key,record={});record[event.type]=event;}
        }
        continue;
      }
      if(['dodge','dash','backstep'].includes(event.type)){
        if(!footworkSeen.has(event)){
          footworkSeen.add(event);
          // Only fresh actual movements. A paused load must not replay
          // earlier retained events or synthesize a new action.
          if((speed&&age<.4)||(!speed&&age<life)){
            footworkFx.set(event,sceneVisualMs/1000-(!speed?Math.min(.32,age):0));
            if(footworkFx.size>64)footworkFx.delete(footworkFx.keys().next().value);
          }
        }
        continue;
      }
      if(['structureHit','vesselHit','vesselSink','recruitDismiss'].includes(event.type)){
        if(!impactSeen.has(event)){
          impactSeen.add(event);
          if(speed||age<life){
            impactFx.set(event,sceneVisualMs/1000-(!speed?Math.min(life,age):0));
            if(impactFx.size>48)impactFx.delete(impactFx.keys().next().value);
          }
        }
        continue;
      }
      if(event.type==='lineBreak'){
        if(!lineBreakSeen.has(event)){
          lineBreakSeen.add(event);
          lineBreakFx.set(event,spiritVisualClock-(!speed?Math.min(life,age):0));
          if(lineBreakFx.size>48)lineBreakFx.delete(lineBreakFx.keys().next().value);
        }
        continue;
      }
      if(event.type?.startsWith('spirit')){
        if(!spiritSeen.has(event))spiritSeen.set(event,spiritVisualClock-(!speed?Math.min(life,age):0));
        const visualAge=spiritVisualClock-spiritSeen.get(event);
        if(visualAge>=life)continue;
        effects.push({...event,life,visualAge:reducedMotion.matches?Math.min(life*.35,visualAge):visualAge,x:event.x??event.unit?.x,y:event.y??event.unit?.y});
      }else{
        if(age>=life)continue;
        effects.push({...event,life,x:event.x ?? event.unit?.x,y:event.y ?? event.unit?.y});
      }
      const key=event.unit?.key;
      if(!key || !['slash','shot','hit','windup','block','parry'].includes(event.type))continue;
      let record=actorFx.get(key);
      if(!record)actorFx.set(key,record={});
      record[event.type]=event;
    }
    // Keep the material impact readable in fast-forward using the actual
    // event, not a repeated HP threshold or a fabricated extra strike.
    for(const [event,start] of footworkFx){
      const visualAge=sceneVisualMs/1000-start,life=.32;
      if(visualAge>=life){footworkFx.delete(event);continue;}
      effects.push({...event,life,visualAge});
    }
    for(const [event,start] of contactImpactFx){
      const life=event.type==='parry'?.30:.26,visualAge=sceneVisualMs/1000-start;
      if(visualAge>=life){contactImpactFx.delete(event);continue;}
      effects.push({...event,life,visualAge:reducedMotion.matches?Math.min(life*.35,visualAge):visualAge,
        contactResidue:battleTime-event.time>=(combatEffectLife[event.type]??0)});
    }
    for(const [event,start] of impactFx){
      const visualAge=sceneVisualMs/1000-start,life=combatEffectLife[event.type]??0;
      if(visualAge>=life){impactFx.delete(event);continue;}
      effects.push({...event,life,visualAge:reducedMotion.matches?Math.min(life*.35,visualAge):visualAge});
    }
    for(const [event,start] of lineBreakFx){
      const visualAge=spiritVisualClock-start,life=combatEffectLife.lineBreak;
      if(visualAge>=life){lineBreakFx.delete(event);continue;}
      effects.push({...event,life,visualAge:reducedMotion.matches?Math.min(life*.35,visualAge):visualAge});
    }
    for(const event of S.settlementSim.recentFireActions?.(world)??[]){
      if(fireActionSeen.has(event))continue;
      fireActionSeen.add(event);
      if(world.tick-event.at<0||world.tick-event.at>10)continue;
      const near=(p)=>Math.abs(S.xOf(p)+.5-camera.x)<=viewport.width/(2*camera.scale)+3&&
        Math.abs(S.yOf(p)+.5-camera.y)<=viewport.height/(2*camera.scale)+3;
      if(!near(event.from)&&!near(event.target)&&!(following&&watched?.id===event.unitId))continue;
      fireActionFx.set(event,sceneVisualMs-(speed?0:230)+(event.secondary&&speed?70:0));
      if(fireActionFx.size>48)fireActionFx.delete(fireActionFx.keys().next().value);
    }
    const fireVisuals=[],firePoseByUnit=new Map();
    for(const [event,start] of fireActionFx){
      const age=sceneVisualMs-start;
      if(age>=FIRE_ACTION_LIFE){fireActionFx.delete(event);continue;}
      if(age<0)continue;
      fireVisuals.push({event,age});
      if(age<270&&!event.secondary)firePoseByUnit.set(event.unitId,event);
    }
    // A successful recovery is a world event, not a sprite attached to the
    // moving medic. Keep it readable even if fast simulation skips two ticks.
    for(const event of S.settlementSim.recentCareActions?.(world)??[]){
      if(careActionSeen.has(event))continue;
      careActionSeen.add(event);
      if(world.tick-event.at<0||world.tick-event.at>10)continue;
      const near=p=>Math.abs(S.xOf(p)+.5-camera.x)<=viewport.width/(2*camera.scale)+3&&
        Math.abs(S.yOf(p)+.5-camera.y)<=viewport.height/(2*camera.scale)+3;
      if(!near(event.from)&&!near(event.target))continue;
      careActionFx.set(event,sceneVisualMs-(speed?0:250));
      if(careActionFx.size>24)careActionFx.delete(careActionFx.keys().next().value);
    }
    const careVisuals=[],carePoseByUnit=new Map();
    for(const [event,start] of careActionFx){
      const age=sceneVisualMs-start;
      if(age>=1550){careActionFx.delete(event);continue;}
      // Do not mark a demolished/burning shelter or a patient who left it.
      const camp=world.camps.find(c=>c.id===event.campId),patient=S.personAt(world,event.patient);
      if(!patient?.alive||patient.insideBuilding!==event.target||patient.p!==event.target||
        !S.settlementSim.retreatShelterAt(world,camp,event.target)){careActionFx.delete(event);continue;}
      careVisuals.push({event,age});
      if(age<650)carePoseByUnit.set(event.unitId,event);
    }
    const {poses,indoors}=residentPositions(world.units,reducedMotion.matches ? 1 : alpha,battleActors,now);
    if(grab)for(const id of grab.ids){
      const pose=poses.get(id), unit=S.personAt(world,id);
      if(pose && unit){pose.x=grab.x+S.xOf(unit.p)-S.xOf(grab.origin);pose.y=grab.y+S.yOf(unit.p)-S.yOf(grab.origin);}
    }
    visibleResidents={world,poses,indoors};
    const wildlife=world.wildlifeEffects ?? [];
    const effectsAt=(event)=>{
      const age=world.tick-event.at;
      // A paused or reduced-motion snapshot may show the current hit,
      // but must never resurrect a retained event from a previous tick.
      return age+(reducedMotion.matches || !speed ? .6 : alpha);
    };
    const wildlifeBy=new Map(),wildlifeHits=new Map();
    for(const effect of wildlife){
      const age=effectsAt(effect);if(!Number.isFinite(age)||age<0||age>=1)continue;
      const bite=effect.type==='bite'||effect.type==='biteHuman';
      if(!effect.sourceDetached)wildlifeBy.set((bite?'a':'u')+effect.source,effect);
      if(!effect.targetDetached)wildlifeHits.set((effect.type==='biteHuman'?'u':'a')+effect.target,effect);
    }
    visibleAnimals=new Map();
    for(const a of world.animals){
      const fromX=S.xOf(a.previous),fromY=S.yOf(a.previous);
      const swing=wildlifeBy.get('a'+a.id),hit=wildlifeHits.get('a'+a.id);
      const hitAge=hit?effectsAt(hit)-(hit.type==='arrow'?.54:hit.type==='bite'?.28:0):-1;
      const travel=reducedMotion.matches?1:alpha*alpha*(3-2*alpha);
      const x=fromX+(S.xOf(a.p)-fromX)*travel+.5, y=fromY+(S.yOf(a.p)-fromY)*travel+.5;
      const facing=swing?Math.sign(S.xOf(swing.to)-S.xOf(swing.from))||a.facing:a.facing;
      const moving=Boolean(speed)&&(a.p!==a.previous || Boolean(swing));
      const strideMs=a.state==='flee'?(a.kind==='rabbit'?185:220):
        a.kind==='wolf'?(a.state==='hunt'||a.state==='raid'?210:315):a.kind==='sheep'?410:a.kind==='rabbit'?310:360;
      const gait=((now+a.id*173)/strideMs)%1;
      const lunge=swing&&!reducedMotion.matches?Math.sin(effectsAt(swing)*Math.PI)*.28:0;
      const recoil=hitAge>=0 && hitAge<.4&&!reducedMotion.matches?(.4-hitAge)*.42:0;
      const toward=(event,axis)=>event?Math.sign(axis(event.to)-axis(event.from)):0;
      visibleAnimals.set(a.id,{a,x:x+toward(swing,S.xOf)*lunge+toward(hit,S.xOf)*recoil,
        y:y+toward(swing,S.yOf)*lunge+toward(hit,S.yOf)*recoil,
        facing,moving,gait,flash:hitAge>=0 && hitAge<.25,down:!a.hp && (!hit || hitAge>=0),top:Infinity,hitRects:camera.scale>=8?[]:null});
    }
    if(following && selected?.kind==='animal'){
      const pose=visibleAnimals.get(selected.id);
      if(pose?.a.hp>0&&!grab){
        ({x:camera.x,y:camera.y}=pose);
        clearInspectorAtCenter();
      }
    }
    if (following && watched?.alive) {
      const pose=poses.get(watched.id);
      if(pose)({ x:camera.x,y:camera.y }=pose);
      else { camera.x=S.xOf(watched.p)+.5;camera.y=S.yOf(watched.p)+.5; }
      if(!pose&&watched.insideBuilding===watched.p&&!watched.embarked&&!grab)clearInspectorAtCenter();
    }
    if(following&&['recruit','raider'].includes(selected?.kind)&&!grab){
      const actor=activeNonResidentActors.find(u=>u.key===selected.id&&u.role===(selected.kind==='raider'?'raider':'elite')&&u.hp>0);
      const raider=selected.kind==='raider'?root.ShanheWorldConflict.raiderReadout(world,selected.id):null;
      if(actor||raider){
        const point=actor?combatTravel(actor,reducedMotion.matches?1:alpha):{x:S.xOf(raider.p)+.5,y:S.yOf(raider.p)+.5};camera.x=point.x;camera.y=point.y;
        // At compact widths the inspector covers the centre of the map.
        // Keep the actual followed body in the remaining visible area.
        const panel=document.getElementById('inspector'),rect=canvas.getBoundingClientRect();
        if(panel&&!panel.hidden){
          const free=panel.getBoundingClientRect().left-rect.left;
          if(free>60&&free<rect.width/2+24)
            camera.x+=(rect.width/2-free/2)/camera.scale;
        }
      }
    }
    if(following&&selected?.kind==='boat'&&!grab){
      const boat=world.boats.find(v=>v.id===selected.id&&v.hp>0);
      if(boat)({x:camera.x,y:camera.y}=boatPose(boat,boatAlpha));
    }
    if(watchedBoatId!=null && !grab){
      const boat=world.boats.find(v=>v.id===watchedBoatId);
      if(boat && root.ShanheObservation.landingParty(world,boat))
        ({x:camera.x,y:camera.y}=boatPose(boat,boatAlpha));
    }
    if(watchedRaid && !grab){
      const raid=world.raids.find(r=>r.id===watchedRaid.id && S.dayOf(world)<r.ends);
      const member=raid?.people.find(u=>u.key===watchedRaid.key && u.hp>0)??raid?.people.find(u=>u.hp>0);
      if(member){
        const actor=activeRaidActors.get(member.key),p=raidTile(raid,member);
        camera.x=actor?actor.beforeX+(actor.x-actor.beforeX)*alpha:S.xOf(p)+.5;
        camera.y=actor?actor.beforeY+(actor.y-actor.beforeY)*alpha:S.yOf(p)+.5;
      }
    }
    drawMinimap(now);
    const ctx = context, ratio = viewport.ratio;
    const xOffset = viewport.width / 2 - camera.x * camera.scale, yOffset = viewport.height / 2 - camera.y * camera.scale;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    pixel(ctx,0,0,viewport.width,viewport.height,ocean);
    ctx.save(); ctx.translate(xOffset,yOffset); ctx.scale(camera.scale / P,camera.scale / P);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(terrain,0,0);
    const surface=surfaceFade(camera.scale);
    if(terrainDetails){
      ctx.globalAlpha=.12+.88*surface;
      ctx.drawImage(terrainDetails,0,0);
      ctx.globalAlpha=1;
    }
    cloudLayer(ctx,now,true);
    const activeLayer=mapLayer ?? (showBounds===false?'terrain':'kingdom');
    const showOverlay=activeLayer!=='terrain';
    if(showOverlay){territory(activeLayer);ctx.drawImage(borders,0,0);}
    waterSurface(ctx,sceneVisualMs);
    foam(ctx,sceneVisualMs);
    fishLayer(ctx,sceneVisualMs);
    const observed = selected?.kind === 'unit' ? S.personAt(world,selected.id) : null;
    if(showOverlay && !attackPicker && (selected?.kind==='camp' || observed?.alive))
      drawArmyObjective(ctx,poses,observed,S.reportCamp(world,observed?.camp ?? selected.id),battleActors);
    for (const raid of world.raids ?? []) {
      const leader=raid.people.find(unit=>unit.hp>0);
      if(!leader)continue;
      const actor=activeRaidActors.get(leader.key),p=raidTile(raid,leader);
      const waiting=S.dayOf(world)<raid.breakthrough;
      // A raid marker follows its actual living leader, even after a paused save is restored.
      const x=(actor?actor.beforeX+(actor.x-actor.beforeX)*alpha:S.xOf(p)+.5)*P;
      const y=(actor?actor.beforeY+(actor.y-actor.beforeY)*alpha:S.yOf(p)+.5)*P;
      const radius=waiting?14:10.5;
      circle(ctx,x,y,radius,waiting?'#a35c4880':'#a35c4834');
      ctx.lineWidth=waiting?1.3:.85;circle(ctx,x,y,radius,waiting?'#eead7f':'#eead7fc0',true);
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
      const kind=world.map.resource[p],iron=kind===S.RESOURCE.iron,gold=kind===S.RESOURCE.gold;
      if(world.map.stock[p]<.65 || iron&&!world.ironRevealed)continue;
      const bx=S.xOf(p),by=S.yOf(p),sx=bx*P,sy=by*P;
      if(sx+8 < -xOffset*P/camera.scale || sy+8 < -yOffset*P/camera.scale ||
        sx-2 > (viewport.width-xOffset)*P/camera.scale || sy-2 > (viewport.height-yOffset)*P/camera.scale)continue;
      drawDeposit(ctx,p,kind,surface);
    }
    if(selected?.kind==='resource' && root.ShanheObservation.resourceAt(world,selected.id,true)){
      const x=S.xOf(selected.id)*P,y=S.yOf(selected.id)*P;
      ctx.lineWidth=.5;ctx.strokeStyle='#f3dfa2';ctx.strokeRect(x+.25,y+.25,7.5,7.5);
    }
    const liveRealmPops=new Map(), liveRealmCities=new Map();
    for(const camp of world.camps)if(camp.formed){
      liveRealmPops.set(camp.tribe,(liveRealmPops.get(camp.tribe)??0)+S.members(world,camp).length);
      liveRealmCities.set(camp.tribe,(liveRealmCities.get(camp.tribe)??0)+1);
    }
    const labels=(activeLayer==='kingdom' || activeLayer==='diplomacy')
      ? kingdomLabels.filter(kl=>(liveRealmPops.get(kl.tribeId)??0)>0).map(kl=>({...kl,pop:liveRealmPops.get(kl.tribeId)??0}))
      : [], highlights=[], banners=[], occupations=[], plans=[],crowns=[],expressions=[];
    const uncommandedMarks=new Map();
    const kingdoms=root.ShanheKingdoms;
    if(labels.length){
      // A distant capital must not make an inspected overseas town look stateless.
      // Keep at most one realm flag; only move it when its normal anchor is offscreen.
      const onScreen=(x,y)=>{
        const sx=xOffset+x*camera.scale,sy=yOffset+y*camera.scale;
        return sx>=0&&sy>=0&&sx<=viewport.width&&sy<=viewport.height;
      };
      const missing=new Map(labels.filter(l=>liveRealmCities.get(l.tribeId)>1&&!onScreen(l.x,l.y)).map(l=>[l.tribeId,l]));
      if(missing.size){
        const closest=new Map();
        for(const c of world.camps){
          if(!c.formed||!missing.has(c.tribe))continue;
          const x=S.xOf(c.p)+.5,y=S.yOf(c.p)+.5;
          if(!onScreen(x,y))continue;
          const pop=S.members(world,c).length;if(!pop)continue;
          const d=(x-camera.x)**2+(y-camera.y)**2,old=closest.get(c.tribe);
          if(!old||d<old.d||d===old.d&&c.id<old.c.id)closest.set(c.tribe,{c,x,y,d,pop});
        }
        for(const [id,{c,x,y,pop}] of closest){
          const l=missing.get(id),top=Math.min(S.yOf(c.p),...c.buildings.map(b=>S.yOf(b.p)));
          const text=kingdoms.name(world,id)+'国';
          Object.assign(l,{x,y:top-1,placeY:y,text:text===c.name+'国'?text:text+' · '+c.name,
            fallbackCamp:c.id,pop,active:selected?.kind==='camp'&&selected.id===c.id});
        }
      }
    }
    const selectedCamp=selected?.kind==='camp'?S.reportCamp(world,selected.id):null;
    for(const plan of Object.values(world.plots)){
      const person=kingdoms.plotLeader(world,plan), pose=poses.get(person?.id);
      const p=person?.p??plan.p;
      const progress=Math.max(0,Math.min(1,(world.tick/S.DAY-plan.start)/(plan.end-plan.start)));
      const detail=kingdoms.PLOTS[plan.type];if(!detail)continue;
      plans.push({x:pose?.x??S.xOf(p)+.5,y:pose?.y??S.yOf(p)+.5,type:plan.type,title:plan.type==='war'?'备战':detail[0],progress,
        active:(observed&&person?.id===observed.id)||selectedCamp?.tribe===plan.tribe&&Boolean(selectedCamp)});
    }
    if(world.ford&&(showOverlay||world.ford.stage==='dispute'||selected?.kind==='ford')){
      const {p,stage,owner,path}=world.ford;
      const point = tile => [S.xOf(tile)*P+P/2,S.yOf(tile)*P+P/2];
      if (showOverlay && stage === 'market' && path?.length) {
        ctx.beginPath(); ctx.moveTo(...point(path[0]));
        for (const tile of path.slice(1)) ctx.lineTo(...point(tile));
        ctx.setLineDash([2.5,2.5]); ctx.lineWidth=1.45; ctx.strokeStyle='#ffe6a4'; ctx.stroke(); ctx.setLineDash([]);
      }
      const [x,y] = point(p);
      const report=S.fordReport(world),color=report.fighting?'#ed8065':stage==='dispute'?'#e6c78a':owner?tribeColor(owner,world):'#f0cb83';
      // Bank marker posts, not an opaque disk over the three walkable
      // shallows. Actual units and attack effects remain in front.
      for(const side of [-1,1]){
        const xx=x+side*12;
        pixel(ctx,xx-1.5,y-4,3,7,'#33382f');
        pixel(ctx,xx-.5,y-3,1,5,color);
        pixel(ctx,xx-1.5,y-4,3,1,'#e4c58b');
      }
      const phase=report.fighting?'交战 '+report.fighting+'人':report.label;
      labels.push({x:x/P,y:y/P-1.2,text:stage==='market'?'两岸商渡':stage==='dispute'?'渡口 · '+phase:stage==='truce'?'渡口 · 停战':'河心渡口',color,active:true});
      if(showOverlay)for (const tile of S.fordLandings) {
        const [px,py] = point(tile);
        ctx.lineWidth=.9; circle(ctx,px,py,3.5,'#e2c393',true);
      }
    }
    const paint=[],groundFields=[],liveChops=new Map(),fieldTiles=new Set(),villageSolids=new Set();
    for(const camp of world.camps)for(const building of camp.buildings){
      if(building.type==='field')fieldTiles.add(building.p);
      else if(!building.ruin)villageSolids.add(building.p);
    }
    const left=Math.max(0,Math.floor(-xOffset/camera.scale)-3);
    const right=Math.min(WIDTH-1,Math.floor((viewport.width-xOffset)/camera.scale)+3);
    const topEdge=Math.max(0,Math.floor(-yOffset/camera.scale)-3);
    const bottom=Math.min(HEIGHT-1,Math.floor((viewport.height-yOffset)/camera.scale)+3);
    const within=(x,y)=>x>=left && x<=right && y>=topEdge && y<=bottom;
    function dockYard(b){
      const p=b.p,bx=S.xOf(p),by=S.yOf(p),[dx,dy]=pierDirection(b,world.map);
      if(!dx&&!dy)return;
      const road=world.map.road,tiles=world.map.tiles;
      // A short unload pad attached to the actual dock, not a route network.
      for(let depth=0;depth<9;depth++){
        const width=depth<=4?7:depth<=6?5:3;
        for(let lateral=-width;lateral<=width;lateral++){
          const x=bx*P+4-dx*depth+Math.abs(dy)*lateral;
          const y=by*P+4-dy*depth+Math.abs(dx)*lateral;
          const tx=Math.floor(x/P),ty=Math.floor(y/P),k=ty*WIDTH+tx;
          if(tx<0||tx>=WIDTH||ty<0||ty>=HEIGHT||road[k]||fieldTiles.has(k)||
            (k!==p&&villageSolids.has(k))||world.map.burnt?.[k]||S.isWater(tiles[k])||tiles[k]===T.rock||
            world.map.resource[k]===S.RESOURCE.wood)continue;
          const edge=Math.abs(lateral)===width||depth===8;
          const color=edge?'#a6926940':(depth%3===0&&Math.abs(lateral)<5?'#c5a6788e':'#b6906879');
          pixel(ctx,x,y,1,1,color);
        }
      }
    }
    function farmEdge(b){
      const p=b.p,x=S.xOf(p)*P,y=S.yOf(p)*P;
      const around=S.settlementSim.neighbors(p);
      for(let side=0;side<4;side++){
        const q=around[side];
        if(q==null||q<0||fieldTiles.has(q)||villageSolids.has(q)||world.map.road[q]||
          world.map.burnt?.[q]||S.isWater(world.map.tiles[q])||world.map.tiles[q]===T.rock||
          world.map.resource[q]===S.RESOURCE.wood)continue;
        const m=(u,v,w,h,c)=>pixel(ctx,x+u,y+v,w,h,c);
        if(side===0){m(-.5,1,.5,6,'#ad8a5f9c');m(-1,2.5,.5,3,'#b294654c');}
        if(side===1){m(8,1,.5,6,'#8f704e9c');m(8.5,2.5,.5,3,'#b294654c');}
        if(side===2){m(1,-.5,6,.5,'#b193659c');m(2.5,-1,3,.5,'#b294654c');}
        if(side===3){m(1,8,6,.5,'#8f704e9c');m(2.5,8.5,3,.5,'#b294654c');}
      }
    }
    function settlementGround(b){
      if(b.ruin || !within(S.xOf(b.p),S.yOf(b.p)))return;
      const p=b.p,x=S.xOf(p)*P,y=S.yOf(p)*P,t=world.map.tiles[p], road=world.map.road;
      if(S.isWater(t)||t===T.rock||world.map.burnt?.[p])return;
      if(b.type==='field'){farmEdge(b);return;}
      const m=(a,b,w,h,c)=>pixel(ctx,x+a,y+b,w,h,c);
      const [left,right,above,below]=S.settlementSim.neighbors(p);
      if(b.type==='bonfire'){
        // A small worn apron below the embers. Never paint over water, crops, or paving.
        const tint=t===T.sand?'#ad8c6460':'#ad936958';
        const tileAtOffset=(a,b)=>{const xx=S.xOf(p)+Math.floor(a/P),yy=S.yOf(p)+Math.floor(b/P);
          return xx>=0&&xx<WIDTH&&yy>=0&&yy<HEIGHT?yy*WIDTH+xx:-1;};
        for(const [a,b,w] of [[-3,3,14],[-4,4,16],[-4,5,16],[-3,6,15],[-3,7,14],[-2,8,13],[-1,9,12],[1,10,8],[2,11,5]])
          for(let i=a;i<a+w;i++){
            const q=tileAtOffset(i,b), land=world.map.tiles[q];
            if(q<0||land===T.rock||S.isWater(land)||fieldTiles.has(q)||road[q]||world.map.burnt?.[q])continue;
            m(i,b,1,1,(i===a||i===a+w-1)?'#a88d5441':tint);
          }
        if(road[below]===1)m(2,7,4,2,'#b29d70');
        for(const [a,b] of [[-2,6],[0,8],[7,9],[9,7]]){
          const q=tileAtOffset(a,b);if(q===p||q>=0&&!road[q]&&!S.isWater(world.map.tiles[q])&&!fieldTiles.has(q))
            m(a,b,1,1,'#d1b5818a');
        }
        return;
      }
      if(b.type==='house'||b.type==='hall'||b.type==='capital'){
        if(below<0||!road[below]||S.isWater(world.map.tiles[below])||fieldTiles.has(below))return;
        const threshold=b.type==='house'&&b.tier===1?2.5:2;
        m(threshold,7,4,1,'#a18c66');
        if(b.type==='hall'||b.type==='capital'){
          for(const [dy,a,w] of [[7,1,6],[8,0,8],[9,.5,7],[10,1,6]]){
            m(a,dy,w,1,dy%2?'#c9b99a':'#a99b80');
            for(let xx=a+1;xx<a+w-1;xx+=2)m(xx,dy,.5,.5,'#d7c8a9');
          }
        }else{m(2,8,4,1,'#b39d73');m(3,9,3,1,'#b29b6d');}
        return;
      }
      if(b.type==='dock'){
        dockYard(b);
        // The shore-facing dirt throat ends at timber instead of under a square plank cap.
        if(road[right]&&S.isWater(world.map.tiles[left]))m(5,3,3,3,'#ae9569');
        if(road[left]&&S.isWater(world.map.tiles[right]))m(0,3,3,3,'#ae9569');
        if(road[above]&&S.isWater(world.map.tiles[below]))m(2,0,4,3,'#b6a075');
        if(road[below]&&S.isWater(world.map.tiles[above]))m(2,6,4,4,'#b6a075');
      }
    }
    const treeBottom=Math.min(HEIGHT-1,bottom+ordinaryTreeMargin);
    const treeWithin=(x,y)=>x>=left-ordinaryTreeMargin && x<=right+ordinaryTreeMargin && y>=topEdge-ordinaryTreeMargin && y<=treeBottom;
    const wonderSideMargin=Math.ceil(wonderGlowRadius/P);
    const wonderVisible=wonder && S.xOf(wonder.p)>=left-wonderSideMargin && S.xOf(wonder.p)<=right+wonderSideMargin &&
      S.yOf(wonder.p)>=topEdge-2 && S.yOf(wonder.p)<=bottom+wonderMargin;
    // Buildings use the same real strike timeline as residents. Do not
    // reveal a damaged wall or a falling health bar before the hit lands.
    const structureHealth=new Map();
    for(const actor of battleView?.structures??[])if(actor.building && actor.healthFrames)
      structureHealth.set(actor.building,shownHealth(actor));
    const addBuilding=(building,color,mark=null,original=building)=>{
      const p=building.p;
      if(!within(S.xOf(p),S.yOf(p)))return;
      const health=structureHealth.get(original);
      if(health)building={...building,hp:health.hp,hitAt:health.hitAt};
      const entry={kind:'building',building,original,color,mark,y:(S.yOf(p)+1)*P,p};
      // Crops occupy the ground, not the same occluding depth as a solid house.
      if(building.type==='field'&&!building.ruin)groundFields.push(entry);else paint.push(entry);
    };
    const preCollapse=new Map();
    if(battleView && !reducedMotion.matches)for(const event of battleView.effects){
      if(event.type==='demolish' && event.beforeBuilding && event.unit?.building &&
          event.time>battleTime && event.time>=battleView.start && event.time<=battleView.end)
        preCollapse.set(event.unit.building,event);
    }
    for(const ruin of world.ruins){
      const upcoming=preCollapse.get(ruin);
      if(upcoming){
        const faction=upcoming.unit.faction;
        addBuilding(upcoming.beforeBuilding,tribeColor(faction,world),realmMark(world,faction),upcoming.unit.building);
      }else addBuilding(ruin,'#77766f');
    }
    if(wonderVisible)paint.push({kind:'goldTree',p:wonder.p,y:(S.yOf(wonder.p)+.7)*P});
    for(const raid of world.raids??[]){
      if(raid.ends<=S.dayOf(world))continue;
      const overlaps=new Map(),counts=new Map();
      for(const unit of raid.people)if(unit.hp && !activeActorKeys.has(unit.key)){
        const p=raidTile(raid,unit);counts.set(p,(counts.get(p)??0)+1);
      }
      for(const unit of raid.people)if(unit.hp && !activeActorKeys.has(unit.key)){
        const p=raidTile(raid,unit),i=overlaps.get(p)??0;overlaps.set(p,i+1);
        const crowded=counts.get(p)>1;
        const x=S.xOf(p)*P+(crowded?i%3*3-3:0),y=S.yOf(p)*P+(crowded?Math.floor(i/3)*4-3:0);
        if(within(Math.floor((x+4)/P),Math.floor((y+4)/P)))
          paint.push({kind:'raider',unit,x,py:y,y:y+7.25,p});
      }
    }
    for(const actor of activeNonResidentActors){
      const fatal=preDeath.get(actor.key);
      const birth=(actor.person.spiritDesign==='spirit-guard'?actor.person.bornAt:actor.recruitBornAt)??-Infinity;
      const phase=battleView&&birth>battleView.start?Math.max(0,Math.min(1,(battleTime-birth)/Math.max(1e-7,(fatal?.time??battleView.end)-birth))):
        fatal?Math.max(0,Math.min(1,(battleTime-battleView.start)/Math.max(1e-7,fatal.time-battleView.start))):alpha;
      const ax=actor.beforeX+((fatal?.x??actor.x)-actor.beforeX)*phase;
      const ay=actor.beforeY+((fatal?.y??actor.y)-actor.beforeY)*phase;
      if(!within(Math.floor(ax),Math.floor(ay)))continue;
      const x=(ax-.5)*P, y=(ay-.5)*P;
      const tile=S.index(Math.max(0,Math.min(WIDTH-1,Math.floor(ax))),Math.max(0,Math.min(HEIGHT-1,Math.floor(ay))));
      paint.push({kind:'actorResident',actor,x,py:y,y:y+7.25,p:tile,phase});
    }
    for (const camp of world.camps) {
      const residents = S.members(world,camp);
      if (!camp.formed && !residents.length) continue;
      const x = S.xOf(camp.p) * P + P/2, y = S.yOf(camp.p) * P + P/2, color = tribeColor(camp.tribe,world);
      if(camera.scale>=6&&camp.buildings.some(b=>within(S.xOf(b.p),S.yOf(b.p))))
        for(const [gx,gy,w,h,ink] of courtPixels(camp,fieldTiles))pixel(ctx,gx,gy,w,h,ink);
      const mark=camp.formed?realmMark(world,camp.tribe):null;
      for(const building of camp.buildings){if(camera.scale>=12)settlementGround(building);addBuilding(building,color,mark);}
      if (camp.project && within(S.xOf(camp.project.p),S.yOf(camp.project.p))) {
        const project=camp.project;
        const status=S.settlementSim.projectStatus(world,camp,residents);
        const entry={kind:'project',project,worker:status?.delivered?status.present[0]:null,delivered:status?.delivered,p:project.p,y:(S.yOf(project.p)+1)*P-.9};
        if(project.type==='field')groundFields.push(entry);else paint.push(entry);
      }
      if (!camp.buildings.some(b=>b.type==='bonfire')) {
        pixel(ctx,x-3,y+2,6,2,'#4a4732');pixel(ctx,x-2,y,4,3,'#b17447');
      }
      const top = Math.min(S.yOf(camp.p),...camp.buildings.map(building=>S.yOf(building.p)),
        camp.project ? S.yOf(camp.project.p) : Infinity);
      const showCityLabel=activeLayer==='city' || (activeLayer==='kingdom' && (!camp.formed || camera.scale>=10 || (selected?.kind==='camp' && selected.id===camp.id))) ||
        (activeLayer==='diplomacy' && selected?.kind==='camp' && selected.id===camp.id);
      if(showOverlay && showCityLabel && !labels.some(l=>l.fallbackCamp===camp.id)){
        const isCapital=camp.formed && world.tribes[camp.tribe]?.seat===camp.id;
        const singleRealm=isCapital && liveRealmCities.get(camp.tribe)===1
          ? labels.find(label=>label.flag && label.tribeId===camp.tribe) : null;
        const cityLabel={
          x:x/P, y:top-1,
          text:camp.formed ? camp.name : camp.name+'营地',
          pop:residents.length,
          placeY:y/P,
          capital:isCapital,
          keepPair:Boolean(singleRealm),
          color,
          active:selected?.kind==='camp' && selected.id===camp.id
        };
        // A one-city realm can express country and location on one sign.
        if(singleRealm && singleRealm.pop===cityLabel.pop){
          const text=singleRealm.text===cityLabel.text+'国'?singleRealm.text:singleRealm.text+' · '+cityLabel.text;
          Object.assign(singleRealm,{x:cityLabel.x,y:cityLabel.y,active:cityLabel.active,text});
        }else{
          if(singleRealm)singleRealm.keepPair=true;
          labels.push(cityLabel);
        }
      }
      const warSpot=watchedSiege===camp.id || selectedCamp?.id===camp.id;
      const transfer=warSpot && root.ShanheObservation.siegeTransfer(world,camp,now);
      const resolved=warSpot && root.ShanheObservation.siegeResolved(world,camp,now);
      const siege=transfer || resolved || camp.capture>0 || camp.captureLocked ||
        (warSpot && camp.formed && root.ShanheWorldConflict.underSiege(world,camp.id));
      if(siege){
        const K=root.ShanheKingdoms;
        let attackerId=camp.capture>0&&K.enemies(world,camp.captureBy,camp.tribe)?camp.captureBy:null;
        let contested=false;
        if(attackerId==null&&warSpot&&!transfer&&!resolved){
          const attackers=root.ShanheWorldConflict.siegeAttackers(world,camp);
          if(attackers.length===1)attackerId=attackers[0];
          contested=attackers.length>1;
        }
        const attacker=world.tribes[attackerId];
        occupations.push({x:x/P,y:y/P,color,attacker:tribeColor(attackerId,world),
          progress:camp.capture??0,locked:camp.captureLocked,active:warSpot,resolved,transfer,
          trend:warSpot?root.ShanheObservation.siegeTrend(world,camp):0,
          attackerName:attacker?.name,cityName:camp.name,contested});
      }
    }
    // Read only real positive stock transfers; display the latest event at
    // each actual surviving warehouse. This clock advances in wall time,
    // independent of the model's 1x..20x tick rate, and freezes on pause.
    const industry=new Map(),granaryEffects=new Map();
    const siteStatus=new Map();
    for(const event of S.settlementSim.granaryFlows(world)){
      if(!granarySeen.has(event))granarySeen.set(event,granaryClock-.18);
      const elapsed=granaryClock-granarySeen.get(event);
      if(elapsed<0||elapsed>=1.35||!within(S.xOf(event.p),S.yOf(event.p)))continue;
      if(!siteStatus.has(event.camp))siteStatus.set(event.camp,S.settlementSim.reliefGranary(world,S.reportCamp(world,event.camp)));
      const state=siteStatus.get(event.camp);
      if(!state?.usable||state.building!==event.building||state.building.p!==event.p)continue;
      const phase=reducedMotion.matches?.35:elapsed/1.35;
      granaryEffects.set(event.p,{type:'granary-flow',kind:event.kind,amount:event.amount,phase,sequence:event.sequence});
    }
    for(const [p,operation] of granaryEffects){
      industry.set(p,operation);
      if(camera.scale>=9){
        const amount=operation.amount<.1?'<0.1':Number(operation.amount.toFixed(1));
        labels.push({x:S.xOf(p)+.5,y:S.yOf(p)-1.65,text:operation.kind==='deposit'?'义仓入储 +'+amount:'义仓开仓 −'+amount,
          color:operation.kind==='deposit'?'#d9c080':'#f1d9a1',active:true});
      }
    }
    const productionRunning=Boolean(speed) && !reducedMotion.matches;
    for(const unit of world.units){
      const task=unit.task;
      if(!unit.alive || unit.inCombat || unit.embarked || unit.attackTarget ||
        (task?.type!=='forge' && task?.type!=='craft') || task.target!==unit.p ||
        task.cursor<task.path.length || task.type==='craft' && unit.insideBuilding!==unit.p ||
        !(task.progress>0) || task.ponderUntil>=world.tick ||
        !S.settlementSim.industrySiteAvailable(world,S.reportCamp(world,unit.camp),task.target,task.type) ||
        !S.settlementSim.industryInputAvailable(S.reportCamp(world,unit.camp),task.type))continue;
      if(!within(S.xOf(unit.p),S.yOf(unit.p)))continue;
      const progress=Number.isFinite(task.progress)?task.progress:0;
      if(granaryEffects.has(unit.p)||(industry.get(unit.p)?.progress??-1)>progress)continue;
      industry.set(unit.p,{type:task.type,progress,running:productionRunning,
        phase:productionRunning?workPhaseAt(now,unit.id,'hammer'):.60});
    }
    const foregroundBounds={
      house:[12,-18,8],hall:[20,-23,9],capital:[21,-26,10],
      watchtower:[10,-25,9],frost:[10,-25,9],barracks:[17,-21,9],workshop:[12,-18,8],granary:[12,-18,8],forge:[12,-18,8],windmill:[12,-18,8],
      dock:[34,-26,32]
    };
    function paintBuilding(building,color,mark,followWindow) {
      const inside=indoors.has(building.p), operation=industry.get(building.p);
      const bounds=followWindow && !building.ruin && foregroundBounds[building.type];
      const bx=S.xOf(building.p)*P,by=S.yOf(building.p)*P;
      if(!bounds || Math.abs(followWindow.x-(bx+4))>=bounds[0]+5+(followWindow.extraX??0) ||
          followWindow.y+10<=by+bounds[1] || followWindow.y-2>=by+bounds[2]){
        shapeBuilding(ctx,building,color,now,fieldTiles,inside,operation,mark);
        return null;
      }
      if(building.type==='dock'){
        // A pier can extend much farther than a roof, in all four directions.
        // Render its normal silhouette directly outside the tiny follow window,
        // so neither the pier end nor half-pixel planks are lost to a sprite crop.
        // Only the overlapping patch needs compositing at reduced opacity.
        const focus=followWindow,extra=focus.extraX??0,x=focus.x-6-extra,y=focus.y-3,w=12+2*extra,h=14;
        if(!dockApertureSprite)dockApertureSprite=document.createElement('canvas');
        if(dockApertureSprite.width!==w*2||dockApertureSprite.height!==h*2){
          dockApertureSprite.width=w*2;dockApertureSprite.height=h*2;
        }
        const patch=dockApertureSprite.getContext('2d');
        patch.setTransform(1,0,0,1,0,0);
        patch.clearRect(0,0,w*2,h*2);
        patch.setTransform(2,0,0,2,-x*2,-y*2);
        shapeBuilding(patch,building,color,now,fieldTiles,inside,operation,mark);
        ctx.save();ctx.beginPath();
        ctx.rect(bx-34,by-34,76,76);
        treeAperture(ctx,focus,5,apertureOutside);
        ctx.clip('evenodd');
        shapeBuilding(ctx,building,color,now,fieldTiles,inside,operation,mark);
        ctx.restore();
        ctx.save();ctx.beginPath();
        treeAperture(ctx,focus,5,apertureOutside);treeAperture(ctx,focus,4,apertureInside);
        ctx.clip('evenodd');ctx.globalAlpha*=.63;
        ctx.drawImage(dockApertureSprite,x,y,w,h);ctx.restore();
        ctx.save();ctx.beginPath();treeAperture(ctx,focus,4,apertureInside);
        ctx.clip();ctx.globalAlpha*=.27;
        ctx.drawImage(dockApertureSprite,x,y,w,h);ctx.restore();
        return {...focus};
      }
      // Only the surface already in front of the tracked unit is composited. Weaken
      // a few pixels of that surface, keeping walls, roof outline and all simulation intact.
      if(!foregroundSprite){
        foregroundSprite=document.createElement('canvas');
        foregroundSprite.width=64;foregroundSprite.height=64;
      }
      const layer=foregroundSprite.getContext('2d');
      const x=bx-28,y=by-39;
      layer.setTransform(1,0,0,1,0,0);
      layer.clearRect(0,0,foregroundSprite.width,foregroundSprite.height);
      layer.setTransform(1,0,0,1,-x,-y);
      shapeBuilding(layer,building,color,now,fieldTiles,inside,operation,mark);
      foregroundAperture(ctx,foregroundSprite,x,y,followWindow);
      return {...followWindow};
    }
    visibleBoats.clear();visibleMooredBadges.length=0;
    const vesselHealth=new Map();
    for(const event of battleView?.effects??[]){
      if(!['vesselHit','vesselSink'].includes(event.type)||event.time<battleView.start||event.time>battleView.end)continue;
      let health=vesselHealth.get(event.boatId);
      if(!health)vesselHealth.set(event.boatId,health={hp:event.hpBefore,maxHp:event.maxHp,hitAt:-Infinity});
      if(event.time<=battleTime){health.hp=event.hpAfter;health.hitAt=event.time;}
      // The simulation has resolved the tick; keep the last actual hull
      // visible only until its real fatal impact. It is not a selectable boat.
      if(event.type==='vesselSink'&&event.time>battleTime&&event.beforeBoat&&!reducedMotion.matches){
        const boat=event.beforeBoat,{origin,x,y}=boatPose(boat,boatAlpha);
        for(const id of event.embarked??[])poses.delete(id);
        if(within(Math.floor(x),Math.floor(y)))paint.push({kind:'boatBeforeSink',boat,origin,x,sy:y,y:y*P+3,p:boat.p,count:event.embarked?.length??0});
      }
    }
    // At the same narrow berth, show the explicitly selected actual hull on
    // top of its co-moored peers; movement/combat/depth across tiles is intact.
    const chosenMoored=selected?.kind==='boat'&&world.boats.find(b=>b.id===selected.id&&root.ShanheObservation.mooredFleet(world,b).length>1);
    const boatPaintList=chosenMoored?world.boats.filter(b=>b!==chosenMoored).concat(chosenMoored):world.boats;
    const mooredGroups=new Map();
    for(const boat of boatPaintList){
      // Observe actual movement even before visibility culling; scrolling a
      // paused camera does not create another voyage stroke.
      observeBoatWake(boat);
      const {origin,x,y}=boatPose(boat,boatAlpha);
      if(within(Math.floor(x),Math.floor(y))){
        paint.push({kind:'boat',boat,x,y:y*P+3,sy:y,p:boat.p,origin});
        if((origin===boat.p||boatAlpha>=.999)&&root.ShanheObservation.mooredBoat(world,boat)){
          const group=mooredGroups.get(boat.p);
          if(group)group.count++;
          else mooredGroups.set(boat.p,{x,y,p:boat.p,count:1});
        }
      }
    }
    for(const group of mooredGroups.values())if(group.count>1)banners.push({x:group.x,y:group.y,dx:0,dy:-14,
      text:'泊·'+group.count,color:'#83c6bf',kind:'boat',moored:group.p,mooredCount:group.count});
    function paintBoat({boat,x,sy:y,origin}){
      const px=x*P,py=y*P;
      const camp=S.reportCamp(world,boat.camp),owner=boat.ownerTribe??camp?.tribe,
        color=tribeColor(boat.kind==='transport'&&boat.mode==='army'?owner:camp?.tribe,world);
      wake(ctx,boat,origin,px,py,sceneVisualMs);
      const army=boat.kind==='transport' && boat.mode==='army';
      const returning=army && (boat.armyReturning || root.ShanheObservation.expeditionEnded(world,boat));
      let count=0;
      if(boat.stage==='sailing')for(const id of boat.passengers??boat.people??[]){
        const unit=S.personAt(world,id);
        if(unit?.alive && unit.embarked===boat.id)count++;
      }
      const newMerchant=paintBoatBody(ctx,px,py,boat,origin,color,now,army,returning,count);
      // Register only the actual drawn boat pose, not its next simulation tile.
      // Hull/sail bounds follow the same known sprite orientation (no wake hit).
      const heading=boatHeadings.get(boat)??'east',vertical=heading==='north'||heading==='south';
      const merchantVertical=newMerchant&&(merchantAngles.get(boat)??0)>=2;
      const hull=boat.kind==='fishing'?(vertical&&boat.stage!=='fishing'&&boat.stage!=='idle'?[-3.5,-4.5,3.5,5]:[-5.5,-.5,5.5,3]):
        newMerchant?(merchantVertical?[-5.5,-2,5.5,5]:[-8.5,-1,8.5,5]):
        army&&vertical?[-5.5,-5.5,5.5,7]:[-9.5,-2.5,9.5,3.5];
      const rects=[hull];
      if(boat.kind!=='fishing')rects.push(army?[-7,-15.5,5,-2]:[-6,-11,5,-1]);
      if(boat.kind==='fishing'&&!vertical)rects.push([-4.5,-4.5,3,-.5]);
      if(boat.hp>0)visibleBoats.set(boat.id,{boat,x,y,rects,origin,color,now,army,returning,count,newMerchant,stage:boat.stage,at:boat.p,previous:boat.previous,catch:boat.catch,cargo:boat.cargo?.amount,renderSpeed:speed});
      const health=vesselHealth.get(boat.id);
      if(camera.scale>=8&&Number.isFinite(health?.hitAt)&&health.hitAt<=battleTime&&health.hp>0)
        drawWorldHpBar(ctx,px-4,py+6,health.hp,health.maxHp);
      if(selected?.kind==='boat'&&selected.id===boat.id){
        const [l,t,r,b]=hull;
        for(const side of [-1,1]){
          const edge=side<0?l-1:r+.5;
          pixel(ctx,half(px+edge),half(py+t),.5,Math.max(2,b-t),'#f9dc91');
          pixel(ctx,half(px+edge-(side<0?0:1.5)),half(py+b),2,.5,'#f9dc91');
        }
      }
      if(count>0)banners.push({x,y,dx:0,dy:army?(boatHeadings.get(boat)==='south'?-21:-18):-14,
        text:army?(returning?'返·':'军·')+count:String(count),color,kind:'boat',mark:army?realmMark(world,owner):null});
    }
    for(const pose of visibleAnimals.values()){
      const {a}=pose,x=pose.x*P,y=pose.y*P;
      if(!within(Math.floor(pose.x),Math.floor(pose.y)))continue;
      paint.push({kind:'animal',pose,x,py:y,y:y+4,p:a.p});
    }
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
      // A working miner stands at the edge of the actual lode, not on top
      // of its visible crystals. The simulated tile, path and yields stay
      // unchanged. No side pose for a worker still walking or carrying ore.
      const mineral=!actor&&!unit.quarrel&&!unit.militia&&!unit.cargo&&task?.type==='gather'&&!task.field&&
        task.progress>0&&task.cursor>=task.path.length&&unit.p===task.target&&world.map.resource[unit.p]===task.kind&&
        world.map.stock[unit.p]>=.65?
        task.kind===S.RESOURCE.stone?'stone':task.kind===S.RESOURCE.gold?'gold':task.kind===S.RESOURCE.iron&&world.ironRevealed?'iron':null:null;
      let side=sameTree||mineral?(unit.id%2===0?-1:1):0;
      if(mineral){
        const clear=sign=>{
          const nx=S.xOf(unit.p)+sign;if(nx<0||nx>=WIDTH)return false;
          const q=S.index(nx,S.yOf(unit.p));
          return !S.isWater(world.map.tiles[q])&&S.isWalkable(world.map,q)&&!world.map.fire?.[q];
        };
        if(!clear(side)&&clear(-side))side=-side;
      }
      const x=(visual.x-.5)*P+side*3.35,y=(visual.y-.5)*P+(side ? .8 : 0);
      if(side)visual.workSide=side;
      paint.push({kind:'resident',unit,visual,actor,side,mineral,x,py:y,y:y+7.25,p:unit.p});
    }
    for(const peak of mountainPeaks){
      // Cull the actual raised silhouette, including a summit which enters
      // the viewport above its foot. No larger world-space search is needed.
      if(peak.right/P>=left&&peak.left/P<=right+1&&peak.y/P>=topEdge&&
        (peak.y-peak.h)/P<=bottom+1)
        paint.push({kind:'mountain',peak,p:peak.p,y:peak.y});
    }
    for(let yy=Math.max(0,topEdge-1);yy<=treeBottom;yy++)for(let xx=Math.max(0,left-1);xx<=Math.min(WIDTH-1,right+1);xx++){
      const p=yy*WIDTH+xx,stage=treeStage(p);
      if(stage>=0)paint.push({kind:'tree',p,stage,y:treeY(p)});
    }
    observeFelling(world.felledTrees,sceneVisualMs,treeWithin,paint);
    function residentWaterline(x,y,cell,ford,moving,step,facing) {
      // A wake at an interpolated bank position must never paint over dry tiles.
      const tx=S.xOf(cell),ty=S.yOf(cell),mx=half(x+4),my=half(y+(ford?6.5:5.5));
      ctx.save();ctx.beginPath();
      for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){
        const nx=tx+ox,ny=ty+oy;
        if(nx<0||ny<0||nx>=WIDTH||ny>=HEIGHT||!S.isWater(world.map.tiles[ny*WIDTH+nx]))continue;
        ctx.rect(nx*P,ny*P,P,P);
      }
      ctx.clip();
      const phase=moving?step:0, reach=half(phase*1.5);
      pixel(ctx,mx-3-reach,my,1.5,.5,ford?'#afd3c1':'#a2ddea');
      pixel(ctx,mx+1.5+reach,my+.5,1.5,.5,ford?'#90c7be':'#8cc9d9');
      if(moving){
        const tail=mx-facing*(3.5+reach);
        pixel(ctx,tail-.5,my+(phase<.5?1:1.5),1,.5,'#6eafb8');
        if(phase<.52)pixel(ctx,mx+facing*(ford?2.5:3),my-1.5,.5,1,'#d5eee5');
      }
      ctx.restore();
    }
    // Read the same instant as the displayed strike, not the resolved tick's HP.
    function shownHealth(actor) {
      if(reducedMotion.matches || !actor.healthFrames)return actor;
      const frames=actor.healthFrames;
      for(let i=frames.length-1;i>=0;i--)if(frames[i].time<=battleTime)return frames[i];
      return actor;
    }
    // Reserve health bars for useful signals instead of carpeting the front line.
    const combatHealth=[],paintedCombat=new Map();
    // Only the explicitly observed living pair may reveal foreground art.
    // Record windows after their actual interpolated bodies have been painted.
    const liveContactKeys=contactFocus?.length&&camera.scale>=11&&!grab
      ?new Set((contactFocus??[]).filter(pin=>!pin.historical).slice(0,2).map(pin=>pin.key)):null;
    const contactWindows=[];
    function contactAperture(x,y,w,top,bottom){
      if(followWindow||!contactWindows.length)return followWindow;
      const nearby=contactWindows.filter(f=>Math.abs(f.x-x)<w+5&&f.y+10>top&&f.y-2<bottom);
      if(nearby.length<2)return nearby[0]??null;
      const [a,b]=nearby;
      // Adjacent fighters share one small window. Distant or vertically
      // separated fighters do not cut a long translucent corridor.
      if(Math.abs(a.y-b.y)<=2&&Math.abs(a.x-b.x)<=10)
        return {x:half((a.x+b.x)/2),y:half((a.y+b.y)/2),extraX:half(Math.abs(a.x-b.x)/2)};
      return nearby.sort((a,b)=>Math.hypot(a.x-x,a.y+4-y)-Math.hypot(b.x-x,b.y+4-y))[0];
    }
    // Record where the sprite is actually painted (including weapon lunge/recoil).
    function recordCombatBody(actor,x,y){
      if(camera.scale<8 || !actor?.hp)return;
      paintedCombat.set(actor.key,{actor,x:(x+4)/P,y:(y+4.5)/P});
      if(liveContactKeys?.has(actor.key)&&shownHealth(actor).hp>0&&root.ShanheWorldConflict.currentActor(world,actor))
        contactWindows.push({x:half(x+4),y:half(y)});
    }
    function queueCombatHealth(x,y,hp,max,focus,hitAge){
      const ratio=hp/Math.max(1,max),recent=hitAge>=0&&hitAge<.80;
      if(!focus&&(ratio>=1||(!recent&&ratio>.32)||camera.scale<8))return;
      combatHealth.push({x,y,hp,max,priority:(focus?4:0)+(ratio<=.32?2:0)+(recent?1:0)});
    }
    function paintCombatHealth(){
      const spacing=Math.max(6,64/Math.max(1,camera.scale)),placed=[];
      combatHealth.sort((a,b)=>b.priority-a.priority || a.hp/a.max-b.hp/b.max);
      for(const bar of combatHealth){
        if(placed.length>=(camera.scale<14?16:40))break;
        if(placed.some(o=>Math.abs(o.x-bar.x)<spacing&&Math.abs(o.y-bar.y)<spacing*.45))continue;
        drawWorldHpBar(ctx,bar.x,bar.y,bar.hp,bar.max);placed.push(bar);
      }
    }
    function paintActorResident({actor,x,py:y,p,phase=alpha},order) {
      const color = actor.faction < 0 ? '#e29a7b' : tribeColor(actor.faction, world);
      const animate = Boolean(speed) && !reducedMotion.matches;
      const {dx,dy,options}=combatPose(actor,actorFx.get(actor.key),battleTime,actor.facing<0?-1:1,speed);
      const moving = actorWalking(actor);
      const water=world.map.tiles[p], wading=water===T.ford, swimming=S.isWater(water) && !wading;
      const facing=options.facing,step=combatStride(actor,phase);
      if(wading || swimming)residentWaterline(x+dx,y+dy,p,wading,moving&&animate,step,facing);
      const spirit=actor.person.spiritDesign==='spirit-guard';
      if(spirit){
        const sx=half(x+4+dx),sy=half(y+7+dy);
        for(const side of [-1,1]){
          pixel(ctx,sx+side*2.5-.5,sy,1.5,.5,'#75c3b7');
          pixel(ctx,sx+side*3,sy-1,.5,1,'#d8dfab');
        }
      }else if (actor.role === 'elite') {
        ctx.lineWidth = .75;
        circle(ctx, half(x + 4 + dx), half(y + 7 + dy), 3.2, '#9cecf5b8', true);
      }
      recordCombatBody(actor,x+dx,y+dy);
      const spiritBirth=spirit?effects.find(e=>e.type==='spiritBirth'&&e.unit?.key===actor.key):null;
      ctx.save();if(spiritBirth)ctx.globalAlpha=Math.max(.3,Math.min(1,(spiritBirth.visualAge??.2)/.22));
      else if(Number.isFinite(actor.recruitBornAt))ctx.globalAlpha=Math.max(.55,Math.min(1,.55+(battleTime-actor.recruitBornAt)/.10));
      const drawColor=spirit?'#7bb7aa':color,drawOptions={
        ...options, weapon: actor.weapon,armor:actor.person.gear?.armor,weaponGear:actor.person.gear?.weapon,shield:Boolean(actor.defenseSkill?.block),
        step, time: now + (actor.index * 137) % 1000,
        moving, swimming, wading, animate, facing
      };
      drawResident(ctx,x+dx,y+dy,drawColor,drawOptions);
      ctx.restore();
      const focus=actor.hp>0&&selected?.id===actor.key&&((actor.role==='elite'&&selected.kind==='recruit')||(actor.role==='raider'&&selected.kind==='raider'));
      if(actor.role==='elite'&&actor.hp>0){
        visibleRecruits.set(actor.key,{id:actor.key,at:actor.person.p,owner:actor.person.owner,px:x+dx,py:y+dy,color:drawColor,options:drawOptions});
        visiblePaintOrder.recruit.set(actor.key,order);
        if(focus){ctx.lineWidth=.65;circle(ctx,half(x+4+dx),half(y+5+dy),5,'#f4d68f',true);}
      }
      if(actor.role==='raider'&&actor.hp>0){
        visibleRaiders.set(actor.key,{id:actor.key,at:actor.person.p,px:x+dx,py:y+dy,color:drawColor,options:drawOptions});
        visiblePaintOrder.raider.set(actor.key,order);
        if(focus){ctx.lineWidth=.65;circle(ctx,half(x+4+dx),half(y+5+dy),5,'#f4d68f',true);}
      }
      if(spirit&&camera.scale>=8){
        const sx=half(x+4+dx),sy=half(y+3+dy);
        pixel(ctx,sx-2,sy,.5,1.5,'#a9d6c6');pixel(ctx,sx+1.5,sy,.5,1.5,'#e3db9c');
        pixel(ctx,sx-.5,sy-3,1,.5,color);pixel(ctx,sx,sy-3.5,.5,.5,'#e4efcf');
      }
      const health=shownHealth(actor);
      if(health.hp>0)queueCombatHealth(x+dx,y+dy,health.hp,health.maxHp,focus,battleTime-health.hitAt);
    }
    let followWindow=null;
    const masonryChips=[];
    function paintResident({unit,visual,actor,side,mineral,x,py:y}) {
      const camp = S.reportCamp(world,unit.camp), color = camp ? tribeColor(camp.tribe,world) : '#f2e2b1';
      const officer=camp?.formed && camp.leader===unit.id, captain=camp?.army?.captain===unit.id;
      const wildlifeAttack=wildlifeBy.get('u'+unit.id),wildlifeHit=wildlifeHits.get('u'+unit.id);
      let weapon=null;
      if(wildlifeAttack || unit.task?.type==='hunt')
        weapon=root.ShanheLiving?.huntWeapon(unit);
      if(actor){
        weapon=actor.weapon;
      }else if(unit.militia||captain){
        weapon=root.ShanheWorldConflict.weaponFor(unit);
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
      const waterCell=visual.tile ?? unit.p, terrain=world.map.tiles[waterCell];
      const inWater=S.isWater(terrain), wading=terrain===T.ford, swimming=inWater && !wading;
      const shoreExit=!inWater && unit.previous!==unit.p && S.isWater(world.map.tiles[unit.previous])
        && S.distance(unit.previous,waterCell)<=1.5 && alpha<.8;
      const battlePose=actor?combatPose(actor,actorFx.get(actor.key),battleTime,visual.facing,speed,reducedMotion.matches?1:alpha):null;
      const pose=posed*(impact?-(1-alpha)*1.4:preparing?-.35-alpha*.4:swing?(1-alpha)*1.2:wildlifeLunge-bowRelease*.9);
      const playPhase=!actor && animate && child && !fight?(world.tick-unit.playLeapAt+alpha)/1.6:-1;
      const detailed=!actor && !fight;
      const urgentFlee=detailed && task?.type==='flee' && task.fleeSeenAt>=world.tick-2 &&
        !inWater && !wading && !wildlifeAttack && !wildlifeHit;
      const panicRoute=(!actor||actor.panicLeaving)&&!fight&&task?.type==='flee'&&task.reason==='regimentPanic'&&
        task.cursor<task.path.length&&!inWater&&!wildlifeAttack&&!wildlifeHit;
      const actualWithdrawal=detailed&&task?.type==='withdraw'&&task.cursor<task.path.length&&
        !inWater&&!wildlifeAttack&&!wildlifeHit;
      const load=detailed?root.ShanheObservation.residentLoad(world,unit,camp):null;
      const cargo=load?.kind??null,suppression=firePoseByUnit.get(unit.id);
      const fireThrow=Boolean(suppression&&detailed&&!weapon&&cargo==null&&!inWater&&unit.p===suppression.from&&visual.tile===suppression.from);
      const careAction=carePoseByUnit.get(unit.id);
      const careActive=detailed&&!weapon&&cargo==null&&!inWater&&task?.type==='aidWounded'&&
        S.settlementSim.shelterCareStatus(world,unit).stage!=null;
      const careDone=Boolean(careAction&&detailed&&!weapon&&cargo==null&&!inWater&&unit.p===careAction.from&&visual.tile===careAction.from);
      const carePatient=careActive?S.personAt(world,task.patient):null;
      const careTarget=careDone?careAction.target:carePatient?.insideBuilding;
      const tool=detailed?(fireThrow?'bucket':careDone||careActive?'careKit':task?.type==='aidWounded'?null:residentTool(task,camp,unit)):null;
      const awaitingSupplies=task?.type==='assistBuild' && camp?.project?.p===task.target &&
        !S.settlementSim.projectMaterialsOnSite(world,camp);
      const adjacentRepair=task?.type==='repair'&&task.wallTarget!=null;
      const repairWall=adjacentRepair&&detailed&&!inWater&&visual.tile===unit.p&&
        task.cursor>=task.path.length&&unit.p===(task.stand??task.target)
        ? S.settlementSim.repairWorkTarget(world,unit,camp):null;
      const industryTask=task?.type==='forge'||task?.type==='craft';
      let working=fireThrow||careDone||tool && !awaitingSupplies && task?.cursor>=task.path.length &&
        unit.p===(task.stand??task.target)&&(!adjacentRepair||repairWall)&&
        (!industryTask||task.progress>0&&!(task.ponderUntil>=world.tick));
      const napping=detailed && !inWater && task?.type==='treeNap' && task.cursor>=task.path.length && unit.p===task.target && treeStage(unit.p)===0 && !world.map.fire?.[unit.p];
      let facing=actor?visual.facing:side?-side:(working&&task?.target!=null&&Math.sign(S.xOf(task.target)-S.xOf(unit.p)))||((fight||wildlifeAttack||wildlifeHit)?Math.sign(horizontal||faceX):0)||visual.facing;
      if(repairWall)facing=Math.sign(S.xOf(repairWall.p)-S.xOf(unit.p))||facing;
      if(fireThrow)facing=Math.sign(S.xOf(suppression.target)-S.xOf(unit.p))||facing;
      if(careTarget!=null)facing=Math.sign(S.xOf(careTarget)-S.xOf(unit.p))||facing;
      const fishAnchor=working&&tool==='rod'&&!weapon&&cargo==null&&visual.tile===unit.p
        ?fishingAnchor(unit.p,facing):null;
      if(tool==='rod'){
        working=Boolean(fishAnchor);
        if(fishAnchor)facing=fishAnchor.facing;
      }
      const phaseOffset=workOffset(unit.id);
      const staggeredStep = (visual.stride + (unit.id * 0.29)) % 1;
      const rx=x+(battlePose?.dx ?? horizontal*pose+pressed*1.2);
      const ry=y+(battlePose?.dy ?? vertical*pose);
      // Use the painted body center for clicks during a lunge or recoil.
      // Keep the ground anchor for sorting and following the resident.
      if(battlePose){visual.combatPickX=(rx+4)/P;visual.combatPickY=(ry+4)/P;}
      recordCombatBody(actor,rx,ry);
      if(following && watched?.id===unit.id && camera.scale>=11 && unit.insideBuilding==null && !grab)
        followWindow={x:half(rx+4),y:half(ry)};
      if(inWater)residentWaterline(rx,ry,waterCell,wading,visual.moving&&animate,staggeredStep,facing);
      const mine=working&&mineral?oreGeometry(unit.p,mineral):null;
      // Find the first actual opaque cell on the worker-facing edge of the
      // lode at mid height. Chips originate there, never in the air.
      let mineAnchor=null;
      if(mine){
        let best=Infinity;
        for(let row=0;row<mine.height;row++)for(let col=0;col<mine.rows[row].length;col++){
          if(mine.rows[row][col]==='.')continue;
          const q=mine.flip?mine.width-1-col:col;
          const edge=side<0?q:mine.width-1-q,score=edge+Math.abs(row-mine.height*.55)*.8;
          if(score<best){best=score;mineAnchor={dx:mine.x+q*.5+.25-rx,dy:mine.y+row*.5+.25-ry,mineral};}
        }
      }
      let wallAnchor=null;
      if(working&&repairWall&&cargo==null&&tool==='hammer'){
        const q=repairWall.p,dx=Math.sign(S.xOf(unit.p)-S.xOf(q)),dy=Math.sign(S.yOf(unit.p)-S.yOf(q));
        const corner=S.settlementSim.fortificationCorner(camp,q),vertical=repairWall.wallAxis==='v'&&!corner;
        // The near edge belongs to this exact wall sprite, not the worker's standing tile.
        const wx=S.xOf(q)*P+(dx<0?(vertical?1.5:.5):dx>0?(vertical?6:7.5):4);
        const wy=S.yOf(q)*P+(dy<0?(vertical?-2.5:-.5):dy>0?(vertical?7.5:5):2.5);
        wallAnchor={dx:half(wx-rx),dy:half(wy-ry),target:q};
        if(animate)masonryChips.push({x:wx,y:wy,phase:workPhaseAt(now,unit.id,'hammer'),dx,dy});
      }
      const drawOptions={
        child,weapon,armor:unit.gear?.armor,weaponGear:unit.gear?.weapon,facing,step:staggeredStep,time:now+phaseOffset,playPhase,napping,mineAnchor,wallAnchor,fishAnchor,
        shield:Boolean(weapon && weapon!=='bow' && (actor?.defenseSkill??root.ShanheWorldConflict.defenseProfile(world,unit)).block),
        flash:impact?'white':false,moving:visual.moving,gait:visual.gait,
        swimming,wading,shoreExit,animate,tool,cargo,foodKind:load?.foodKind,fleeing:urgentFlee||panicRoute,
        weaponSwing:posed*(swing && alpha<.75?1-alpha:Math.max(bowRelease,wildlifeLunge/1.6)),
        weaponAim:wildlifeAttack?Math.atan2(S.yOf(focusTile)-S.yOf(unit.p),S.xOf(focusTile)-S.xOf(unit.p)):0,
        weaponWindup:posed*(preparing ? .75 : 0),
        fireThrow,workPhase:fireThrow||careDone?.42:fishAnchor?(reducedMotion.matches?.28:workPhaseAt(sceneVisualMs,unit.id,'rod')):working?(animate?workPhaseAt(now,unit.id,tool):.28):-1,
        ...battlePose?.options,
        // Read the actual withdrawal, not low HP or a stale enemy contact.
        // Real windup, strikes and impact still play in full.
        withdrawing:!inWater&&!panicRoute&&Boolean(battlePose?.options.withdrawing||actualWithdrawal),
        weaponLowered:!inWater&&Boolean(battlePose?.options.weaponLowered||
          ((unit.task?.type==='withdraw' || urgentFlee||panicRoute) && (!actor || actor.retreat) && visual.moving))
          && !(battlePose?.options.weaponWindup || battlePose?.options.weaponSwing || battlePose?.options.defense || preparing || swing || wildlifeAttack)
      };
      drawResident(ctx,rx,ry,color,drawOptions);
      // Store actual painted body and attachments, not the next simulation
      // position, for high-zoom click picking. No mask read during rendering.
      visual.sprite={unit,px:rx,py:ry,color,options:drawOptions,at:unit.p,previous:unit.previous,inside:unit.insideBuilding};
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
      const health=actor?shownHealth(actor):unit;
      const inActiveCombat = Boolean(actor && (actor.contact?.hp || battleTime - health.hitAt < 2.2));
      const hpNow=health.hp,hpMax=health.maxHp;
      if(actor){
        if(guards?.has(unit.id)&&hpNow>0&&camera.scale>=8){
          // A tiny jade/gold foot-bracket, aligned to real interpolated feet.
          // Never paint it on a restored timer without confirmed recipients.
          for(const side of [-1,1]){
            const gx=half(rx+4+side*3.5),gy=half(ry+6.5);
            pixel(ctx,gx,gy,1,.5,'#dfc17e');
            pixel(ctx,gx,gy-1,.5,1,'#91c8ac');
          }
        }
        const focus=selected?.kind==='unit'&&selected.id===unit.id;
        if(inActiveCombat||hpNow<hpMax||focus)
          queueCombatHealth(rx,ry,hpNow,hpMax,focus,battleTime-health.hitAt);
      }else if((fight||reaction||unit.task?.type==='withdraw'||urgentFlee)&&hpNow<hpMax){
        drawWorldHpBar(ctx,rx,ry,hpNow,hpMax);
      }
      if (['scout','reportSurvey'].includes(unit.task?.type)) pixel(ctx,x+6,y+2,2,3,'#f4d68f');
      if (unit.hungry >= 3) pixel(ctx,x+5,y-1,2,2,'#f29d79');
      const active = selected?.kind==='unit' && selected.id===unit.id;
      const hitAge=battleTime-actor?.hitAt;
      const woundRetreat=camp?.formed && unit.militia && unit.task?.type==='withdraw' &&
        unit.insideBuilding==null && !unit.embarked && actor?.retreat && hpNow>0 && hpNow<hpMax*.65 &&
        hitAge>=0 && hitAge<=3;
      if (watched?.attackTarget===unit.id || (attackPicker!==null && attackPicker!==unit.id && hover===unit.p)) {
        ctx.lineWidth=1; circle(ctx,x+4,y+4,5,'#ffb173',true);
      }
      if(unit.blessedUntil>world.tick){ctx.lineWidth=1;circle(ctx,x+4,y+6,5,'#ffe679',true);}
      if (unit.favorite || active) highlights.push({x:x/P+.5,y:y/P+.5,tier:unit.card.tier,active,favorite:unit.favorite,officer});
      if(officer)crowns.push({x:x/P+.5,y:y/P+.5,king:world.tribes[camp.tribe]?.seat===camp.id});
      if(woundRetreat && camera.scale>=8)
        banners.push({x:visual.x,y:visual.y,text:'伤退',color,kind:'wound-retreat',campId:camp.id,hitAge});
      else if(captain && camp.army.soldiers.length){
        // A local flag describes actual contact near the real captain. Do not
        // replace a fight with the roster total simply because the last hit faded.
        const field=camera.scale>=17?root.ShanheWorldConflict.regimentReadout(world,camp,false):null;
        const retreating=leavingFront(unit)||field?.command==='regroup';
        const near=camera.scale>=17&&!retreating?localRegimentStrikes(camp,unit):0,
          engaged=!retreating&&(near>0||armyContact.has(camp.id));
        const handover=!leavingFront(unit)&&camera.scale>=17&&regimentFlags.has(unit.id);
        const text=handover?'接旗':retreating?'撤':near>0?'战'+near:engaged?'战':String(field?.registered??camp.army.soldiers.length);
        banners.push({x:visual.x,y:visual.y,dx:officer||unit.favorite?26:0,dy:-Math.max(17,camera.scale*.95),text,color,kind:'army',engaged,handover,localCount:retreating?0:near});
      }
      // Read only the current real fallback mission. A broken flag is a
      // regiment-status marker beside a returning soldier, not a new officer.
      // One per visible regiment, never on a wounded, hidden or absent unit.
      if(camera.scale>=17&&camp?.army?.captain==null&&camp?.army?.stage==='muster'&&
         camp.army.regroupUntil!=null&&actor?.move?.uncommanded&&actor.move.camp===camp&&
         actor.hp>0&&unit.alive&&unit.militia&&!unit.embarked&&unit.insideBuilding==null&&!leavingFront(unit)){
        const sx=xOffset+visual.x*camera.scale,sy=yOffset+visual.y*camera.scale;
        if(sx>=0&&sx<=viewport.width&&sy>=0&&sy<=viewport.height){
          const rank=Math.hypot(sx-viewport.width/2,sy-viewport.height/2),old=uncommandedMarks.get(camp.id);
          if(!old||rank<old.rank||rank===old.rank&&unit.id<old.personId)
            uncommandedMarks.set(camp.id,{x:visual.x,y:visual.y,text:'失旗',color,kind:'uncommanded',
              campId:camp.id,personId:unit.id,rank});
        }
      }
      // Only a real completed treatment produces this brief pixel sign.
      // The patient remains inside their actual shelter.
      // Completion feedback is anchored to the real shelter below, not to
      // the healer's later position. The hidden patient stays indoors.
      if(unit.lifeEmote && world.tick-unit.lifeEmote.at<3 && (speed || ['heart','repairBurst','apprentice'].includes(unit.lifeEmote.kind)) &&
          !['nap','wood','harvest'].includes(unit.lifeEmote.kind))
        expressions.push({x:visual.x,y:visual.y,kind:unit.lifeEmote.kind,officer,age:world.tick-unit.lifeEmote.at+alpha});
      if(showMicroBubbles && microBubbles.length < 12){
        const emote=unit.lifeEmote;
        const recent=emote&&world.tick-emote.at<3?emote.kind:null;
        // Long-lived conditions are true only while the actual condition holds.
        const state=unit.task?.type==='flee'?'fear':napping?'nap':unit.hungry>=1?'hungry':null;
        const event=recent==='fear'?'fear':recent==='wood'?'wood':recent==='harvest'?'harvest':
          recent==='song'?'song':recent==='chat'?'chat':recent==='happy'?'happy':null;
        const eventKey=event?emote.at+':'+recent:null;
        let b=bubbles.get(unit);
        if(!b){b={kind:null,mode:null,start:0,next:0,lastEvent:null,previousState:null};bubbles.set(unit,b);}
        if(b.mode==='state'&&b.kind!==state){b.kind=null;b.mode=null;b.next=0;}
        if(b.kind&&sceneVisualMs-b.start>=2000){b.kind=null;b.mode=null;}
        if(speed){
          const changed=state!==b.previousState;
          const urgent=state==='fear'&&changed || event==='fear'&&eventKey!==b.lastEvent;
          // A real change of condition replaces an outdated or lower-priority sign.
          if(state && (b.kind!==state||b.mode!=='state')&&(changed||!b.kind&&sceneVisualMs>=b.next)){
            b.kind=state;b.mode='state';b.start=sceneVisualMs;b.next=sceneVisualMs+12000;
          }else if(!state&&event&&eventKey!==b.lastEvent&&(urgent||!b.kind&&sceneVisualMs>=b.next)){
            b.kind=event;b.mode='event';b.start=sceneVisualMs;b.next=sceneVisualMs+12000;
          }
          if(eventKey)b.lastEvent=eventKey;
          b.previousState=state;
        }
        if(b.kind)microBubbles.push({x:visual.x,y:visual.y,kind:b.kind,age:(sceneVisualMs-b.start)/2000,officer});
      }
    }
    for(const event of effects){
      if(event.type!=='death'||!event.unit)continue;
      const pose=fallingPose(event,battleTime);
      const tx=Math.floor(pose.ax/P),ty=Math.floor(pose.ay/P);
      if(within(tx,ty))paint.push({kind:'fallen',event,pose,p:S.index(tx,ty),y:pose.ay});
    }
    visibleTrees.length=0;visibleMountains.length=0;visibleStructures=[];visibleRecruits.clear();visibleRaiders.clear();visiblePaintOrder={unit:new Map(),animal:new Map(),boat:new Map(),recruit:new Map(),raider:new Map()};
    // Real fields stay selectable as part of the world, but their opaque soil
    // is painted underneath feet, shadows, footprints, fire and projectiles.
    groundFields.sort((a,b)=>a.p-b.p);
    for(let i=0;i<groundFields.length;i++){
      const entry=groundFields[i],p=entry.p;
      if(entry.kind==='project')drawProject(ctx,entry.project,entry.worker,now,entry.delivered);
      else shapeBuilding(ctx,entry.building,entry.color,now,fieldTiles,false,null,entry.mark);
      visibleStructures.push({entry,order:i,now,fieldTiles,occupied:false,operation:null});
      if(selected?.kind==='building'&&selected.id===p){
        const xx=S.xOf(p)*P,yy=(S.yOf(p)+1)*P;
        // A selected field can be behind its own mill in an older town.
        // Reveal only this actual plot, using the same local aperture and
        // matching click masks as the tracked resident/fortification view.
        if(camera.scale>=11)followWindow={x:xx+4,y:yy-8};
        for(const side of [-1,1]){
          const edge=xx+4+side*5;
          pixel(ctx,edge-.25,yy-1,.5,2,'#f5d895');
          pixel(ctx,edge-(side<0?0:1.5),yy+.5,1.5,.5,'#f5d895');
        }
      }
    }
    // The selected intact tower may show its actual designed range as a
    // quiet observational guide. It is not an active field or a hit mask.
    if(selected?.kind==='building'&&camera.scale>=8){
      const site=root.ShanheObservation.structureAt(world,selected.id);
      if(site?.kind==='building'&&site.building.type==='frost'&&
          (site.building.hp??S.structures.frost.hp)>0){
        const r=S.structures.frost.aura.range*P,x=(S.xOf(site.p)+.5)*P,y=(S.yOf(site.p)+.5)*P;
        for(let i=0;i<96;i++){
          const a=i*Math.PI*2/96;
          pixel(ctx,half(x+Math.cos(a)*r-.5),half(y+Math.sin(a)*r-.5),1,1,'#a8d6c4a0');
        }
      }
    }
    settlementShadows(ctx,paint);
    // The only terrain bitmap contains ground. Draw all silhouettes back-to-front from their roots.
    const rain=collectRain(now);
    weatherFloor(ctx,rain,within);
    if(world.map.fire)for(const p of B.activeFires(world.map)){
      const x=S.xOf(p),y=S.yOf(p);
      if(!within(x,y))continue;
      fireFloor(ctx,p,S.settlementSim.neighbors);
      paint.push({kind:'wildfire',p,y:(y+1)*P+.125});
    }
    drawGroundArrows(ctx,effects,battleTime);
    drawBattleFootwork(ctx,battleView,effects,battleTime,alpha);
    const activePlots=new Set(paint.filter(e=>e.kind==='project').map(e=>e.p));
    const depth=e=>e.kind==='building'&&activePlots.has(e.p)?e.y-.96:e.y;
    paint.sort((a,b)=>depth(a)-depth(b) || a.p-b.p);
    for(let i=0;i<paint.length;i++){
      const entry=paint[i],order=i+groundFields.length;let structureRecord=null;
      if(entry.kind==='resident')visiblePaintOrder.unit.set(entry.unit.id,order);
      if(entry.kind==='animal')visiblePaintOrder.animal.set(entry.pose.a.id,order);
      if(entry.kind==='boat')visiblePaintOrder.boat.set(entry.boat.id,order);
      if(entry.kind==='building'&&!(entry.original?.ruin&&!entry.building.ruin)||entry.kind==='project'){
        structureRecord={entry,order,now,fieldTiles,occupied:indoors.has(entry.p),operation:industry.get(entry.p)};
        visibleStructures.push(structureRecord);
        if(selected?.kind==='building'&&selected.id===entry.p){
          const xx=S.xOf(entry.p)*P,yy=(S.yOf(entry.p)+1)*P;
          for(const sx of [-1,1]){
            const edge=xx+4+sx*5;
            pixel(ctx,edge-.25,yy-1,.5,2,'#f5d895');
            pixel(ctx,edge-(sx<0?0:1.5),yy+.5,1.5,.5,'#f5d895');
          }
        }
      }
      if(entry.kind==='mountain'){
        const peak=entry.peak;
        const focus=paintMountainPeak(ctx,peak,contactAperture((peak.left+peak.right)/2,peak.y-peak.h/2,(peak.right-peak.left)/2+3,peak.y-peak.h-2,peak.y+3));
        visibleMountains.push({peak:entry.peak,order,focus});
      }
      else if(entry.kind==='tree'){
        const tx=treeX(entry.p),ty=treeY(entry.p);
        const hit=tree(ctx,entry.p,entry.stage,liveChops.get(entry.p),0,true,contactAperture(tx,ty-7,10,ty-20,ty+2),true);
        if(hit)visibleTrees.push({...hit,order});
      }
      else if(entry.kind==='fell')drawFelledTrees(ctx,entry.entry,sceneVisualMs);
      else if(entry.kind==='wildfire')wildfire(ctx,entry.p,now);
      else if(entry.kind==='building'){
        const bx=S.xOf(entry.p)*P,by=S.yOf(entry.p)*P,bounds=foregroundBounds[entry.building.type];
        const focus=paintBuilding(entry.building,entry.color,entry.mark,bounds?contactAperture(bx+4,by+(bounds[1]+bounds[2])/2,bounds[0],by+bounds[1],by+bounds[2]):followWindow);
        if(structureRecord&&focus)structureRecord.focus=focus;
        if(selected?.kind==='building'&&selected.id===entry.p&&camera.scale>=11&&S.settlementSim.fortificationType(entry.building.type))
          followWindow={x:S.xOf(entry.p)*P+4,y:S.yOf(entry.p)*P-3};
      }
      else if(entry.kind==='project'){
        drawProject(ctx,entry.project,entry.worker,now,entry.delivered);
        // A specifically inspected wall site behind a tall roof reveals a
        // small stepped aperture in subsequent foreground objects only.
        if(selected?.kind==='building'&&selected.id===entry.p&&camera.scale>=11&&S.settlementSim.fortificationType(entry.project.type))
          followWindow={x:S.xOf(entry.p)*P+4,y:S.yOf(entry.p)*P-2};
      }
      else if(entry.kind==='boat')paintBoat(entry);
      else if(entry.kind==='boatBeforeSink')paintLostHull(ctx,entry.boat,entry.x*P,entry.sy*P,entry.origin,entry.count,now);
      else if(entry.kind==='resident')paintResident(entry);
      else if(entry.kind==='actorResident')paintActorResident(entry,order);
      else if(entry.kind==='fallen')paintFallen(ctx,entry);
      else if(entry.kind==='raider'){
        const {unit,x,py:y}=entry,color='#e29a7b',options={weapon:root.ShanheWorldConflict.weaponFor(unit),shield:false};
        drawResident(ctx,x,y,color,options);
        visibleRaiders.set(unit.key,{id:unit.key,at:unit.p,px:x,py:y,color,options});
        visiblePaintOrder.raider.set(unit.key,order);
        if(selected?.kind==='raider'&&selected.id===unit.key){
          ctx.lineWidth=.65;circle(ctx,half(x+4),half(y+5),5,'#f4d68f',true);
          queueCombatHealth(x,y,unit.hp,unit.maxHp,true,Infinity);
        }
      }
      else if(entry.kind==='animal'){
        const {a,gait,facing,moving,flash,down}=entry.pose;
        const y=entry.py;
        const focused=selected?.kind==='animal' && selected.id===a.id;
        if(focused){
          // Footprint brackets, kept below the body instead of circling through its coat.
          const cx=half(entry.x),fy=half(y+3);
          for(const sign of [-1,1]){
            pixel(ctx,cx+(sign<0?-4:2.5),fy,1.5,.5,'#ffe4a6');
            pixel(ctx,cx+(sign<0?-4:3.5),fy-1,.5,1.5,'#ffe4a6');
          }
        }
        drawAnimal(ctx,a,entry.x,y,now,facing,gait,moving,flash,down,entry.pose);
        // Wildlife is also an inspectable, followable living actor. Use its
        // actual painted coat, head/tail and legs, not the tile centre or a
        // generic person-sized cutout. Only later foreground objects receive
        // this window; untracked animals and the rest of the canopy stay opaque.
        if(focused&&following&&a.hp>0&&!down&&!grab&&camera.scale>=11&&entry.pose.hitRects?.length){
          let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
          for(const [left,top,right,bottom] of entry.pose.hitRects){
            l=Math.min(l,left);t=Math.min(t,top);r=Math.max(r,right);b=Math.max(b,bottom);
          }
          followWindow={x:half((l+r)/2),y:half((t+b)/2-4),
            extraX:Math.max(0,half((r-l)/2+.5-4))};
        }
        if(a.hp>0 && a.hp<a.maxHp && (focused||camera.scale>=8))
          drawWorldHpBar(ctx,entry.x-4,entry.pose.top-1,a.hp,a.maxHp);
      }
      else if(entry.kind==='goldTree')goldTree(ctx,entry.p,now,wonder.open);
    }
    for(const chip of masonryChips)drawMasonryChips(ctx,chip.x,chip.y,chip.phase,chip.dx,chip.dy);
    const wildlifeAnchor=(id,isAnimal)=>{
      if(isAnimal){
        const pose=visibleAnimals.get(id);
        return pose?{x:pose.x*P,y:pose.y*P-1}:null;
      }
      const visual=poses.get(id),sprite=visual?.sprite;
      if(sprite)return {x:sprite.px+4,y:sprite.py+3.5};
      return visual?{x:visual.x*P,y:visual.y*P-.5}:null;
    };
    for(const effect of wildlife){
      const age=effectsAt(effect);if(!Number.isFinite(age)||age<0||age>=1)continue;
      const bite=effect.type==='bite'||effect.type==='biteHuman';
      drawWildlifeEffect(ctx,effect,age,
        effect.sourceDetached?null:wildlifeAnchor(effect.source,bite),
        effect.targetDetached?null:wildlifeAnchor(effect.target,effect.type!=='biteHuman'));
    }
    for(const {event,age} of fireVisuals)
      if(within(S.xOf(event.from),S.yOf(event.from))||within(S.xOf(event.target),S.yOf(event.target)))
        drawFireAction(ctx,event,reducedMotion.matches?Math.min(380,age):age);
    for(const {event,age} of careVisuals){
      if(!within(S.xOf(event.target),S.yOf(event.target)))continue;
      const x=S.xOf(event.target)*P+4,y=S.yOf(event.target)*P+7;
      // A compact warm linen/green cross at the actual shelter threshold.
      // This is a receipt, not a travelling healing projectile or patient.
      ctx.save();ctx.globalAlpha=Math.min(1,(1550-age)/400);
      pixel(ctx,x-2,y-3,4,3.5,'#263d33');
      pixel(ctx,x-1.5,y-2.5,3,2.5,'#f2ecd4');
      pixel(ctx,x-.5,y-2.5,1,2.5,'#629d79');pixel(ctx,x-1.5,y-1.5,3,.5,'#629d79');
      ctx.restore();
      if(camera.scale>=8)expressions.push({x:S.xOf(event.target)+.5,y:S.yOf(event.target)+.5,
        kind:'shelterCare',age:age/1000,delta:event.delta});
    }
    drawThrownItems(ctx,now,reducedMotion.matches?1:alpha,within);
    worldBattleLayer(ctx,battleView,effects,battleTime);
    paintCombatHealth();
    weatherAir(ctx,now,within,rain);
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
    }
    // Short-lived pin brackets identify the actual paired bodies, even when a
    // roof is in front. They are not a new target order and don't follow a retarget.
    for(const pin of contactFocus??[]){
      const body=paintedCombat.get(pin.key);
      if(pin.caption&&!body&&!pin.historical)continue;
      const x=Math.round(xOffset+(body?.x??S.xOf(pin.p)+.5)*camera.scale);
      const y=Math.round(yOffset+(body?.y??S.yOf(pin.p)+.5)*camera.scale);
      const r=Math.max(7,Math.round(camera.scale*.61)),l=4;
      ctx.lineWidth=3;ctx.strokeStyle='#1b2526bb';
      const path=()=>{ctx.beginPath();for(const sx of [-1,1])for(const sy of [-1,1]){
        ctx.moveTo(x+sx*(r-l),y+sy*r);ctx.lineTo(x+sx*r,y+sy*r);ctx.lineTo(x+sx*r,y+sy*(r-l));
      }};
      path();ctx.stroke();ctx.lineWidth=1.5;ctx.strokeStyle=pin.ink;path();ctx.stroke();
    }
    const crownPins=crowns.map(pin=>({x:Math.round(xOffset+pin.x*camera.scale),
      y:Math.round(yOffset+pin.y*camera.scale-Math.max(7,camera.scale*.57)),king:pin.king,w:9,h:6}));
    for(const pin of crownPins)crown(ctx,pin.x,pin.y,pin.king);
    // Secondary annotations must leave the actors and their tools readable.
    const unitGuard=paint.flatMap(entry=>entry.kind!=='resident'?[]:[{
      x:xOffset+entry.visual.x*camera.scale,y:yOffset+entry.visual.y*camera.scale,
      w:Math.max(7,camera.scale*.93),h:Math.max(7,camera.scale*1.05)
    }]);
    const actorsAndCrowns=unitGuard.concat(crownPins);
    // Reserve the space between opponents, not just the resident's tiny standing rectangle.
    // Base it on sustained contact so a label does not flicker every time a spark appears.
    const contactGuard=[];
    if(camera.scale>=8 && battleView){
      const added=new Set(),guarded=new Set();
      const onScreen=(x,y)=>x>=-28 && x<=viewport.width+28 && y>=-28 && y<=viewport.height+28;
      function guardBody(body){
        if(!body || guarded.has(body.actor.key))return;
        const x=xOffset+body.x*camera.scale,y=yOffset+body.y*camera.scale;
        if(!onScreen(x,y))return;
        guarded.add(body.actor.key);
        contactGuard.push({x,y,w:camera.scale*1.13,h:camera.scale*1.2});
      }
      let pairs=0;
      for(const a of paintedCombat.values()){
        const actor=a.actor,foe=actor.contact,b=paintedCombat.get(foe?.key);
        if(!foe?.hp || actor.faction===foe.faction)continue;
        // Both sides, including raiders and summoned troops with no resident ID,
        // need room. For distant shots reserve only the actual bodies.
        guardBody(a);guardBody(b);
        if(!b || Math.hypot(a.x-b.x,a.y-b.y)>3.2 || pairs>=18)continue;
        const key=actor.key<foe.key?actor.key+'>'+foe.key:foe.key+'>'+actor.key;
        if(added.has(key))continue;
        added.add(key);
        const x=xOffset+(a.x+b.x)*camera.scale/2,y=yOffset+(a.y+b.y)*camera.scale/2;
        if(!onScreen(x,y))continue;
        contactGuard.push({x,y,w:Math.abs(a.x-b.x)*camera.scale+camera.scale*1.8,
          h:Math.abs(a.y-b.y)*camera.scale+camera.scale*1.7});
        pairs++;
      }
    }
    // All floating map annotations share screen-space rectangles, not tile-space centers.
    const used=claim?[claim]:[];
    // Troop and passenger counts should not sit on the roofs used to read a town.
    const landmarkSize={watchtower:[17,-23,8],capital:[34,-22,8],hall:[30,-20,8],dock:[17,-7,8]};
    const landmarks=(banners.length||plans.length)?paint.flatMap(entry=>{
      if(entry.kind!=='building'||entry.building.ruin||!Object.hasOwn(landmarkSize,entry.building.type))return [];
      const [w,top,bottom]=landmarkSize[entry.building.type],scale=camera.scale/P;
      return [{x:xOffset+(S.xOf(entry.p)+.5)*camera.scale,y:yOffset+S.yOf(entry.p)*camera.scale+(top+bottom)*scale/2,
        w:w*scale,h:(bottom-top)*scale}];
    }):[];
    const overlaps=(x,y,w,h,r,gap)=>Math.abs(x-r.x)<(w+r.w)/2+gap && Math.abs(y-r.y)<(h+r.h)/2+gap;
    const fits=(x,y,w,h,gap=3,avoid=[])=>x-w/2>=5 && y-h/2>=5 &&
      x+w/2<=viewport.width-5 && y+h/2<=viewport.height-5 &&
      !used.some(r=>overlaps(x,y,w,h,r,gap)) && !avoid.some(r=>overlaps(x,y,w,h,r,2));
    function place(x,y,w,h,offsets,clamp=false,gap=3,avoid){
      if(!Number.isFinite(x+y+w+h) || w>viewport.width-10 || h>viewport.height-10 ||
         x<0||x>viewport.width||y<0||y>viewport.height)return null;
      for(const [dx,dy] of offsets){
        const cx=clamp?Math.max(5+w/2,Math.min(viewport.width-5-w/2,Math.round(x+dx))):Math.round(x+dx);
        const cy=clamp?Math.max(5+h/2,Math.min(viewport.height-5-h/2,Math.round(y+dy))):Math.round(y+dy);
        if(!fits(cx,cy,w,h,gap,avoid))continue;
        const box={x:cx,y:cy,w,h};used.push(box);return box;
      }
      return null;
    }
    const nearby=[[0,0],[0,-25],[0,25],[18,-25],[-18,-25],[0,-50],[0,50]];
    const combatOffsets=contactGuard.length?nearby.concat([[44,0],[-44,0],[47,-27],[-47,-27],
      [0,-77],[0,77],[68,-50],[-68,-50],[68,50],[-68,50]]):nearby;
    const placeSiege=(x,y,w,h,offsets,clamp,gap,avoid)=>
      place(x,y,w,h,offsets,clamp,gap,avoid?avoid.concat(contactGuard):contactGuard);
    const localOnly=[[0,0],[0,-21],[0,21]];
    function leader(box,x,y,color){
      if(Math.abs(x-box.x)<11&&Math.abs(y-box.y)<19)return;
      ctx.beginPath();ctx.moveTo(Math.round(x)+.5,Math.round(y)+.5);
      ctx.lineTo(Math.round(Math.max(box.x-box.w/2,Math.min(box.x+box.w/2,x)))+.5,
        Math.round(y>=box.y?box.y+box.h/2:box.y-box.h/2)+.5);
      ctx.lineWidth=1;ctx.strokeStyle=color;ctx.stroke();
    }
    // A tracked person stays identifiable even in terrain-only view, with their sprite unobscured.
    const track=following && watched?.alive ? poses.get(watched.id) : null;
    // A real indoor resident has no painted body. Keep a distinct, selected
    // location pin at the actual surviving building, not a phantom person.
    const insideSite=watched?.alive&&!watched.embarked&&watched.insideBuilding===watched.p&&
      !poses.has(watched.id)&&indoors.get(watched.p)?.includes(watched)
      ? root.ShanheObservation.structureAt(world,watched.p):null;
    if(insideSite?.kind==='building'&&!insideSite.building.ruin){
      const p=insideSite.p,x=xOffset+(S.xOf(p)+.5)*camera.scale,y=yOffset+(S.yOf(p)+1)*camera.scale;
      if(x>=0&&x<=viewport.width&&y>=0&&y<=viewport.height){
        const wounded=watched.task?.type==='withdraw'&&S.settlementSim.shelteringFromBattle(world,watched,insideSite.camp);
        const label=watched.card.name+(wounded?' · 屋内休养':' · 建筑内');
        const ink=wounded?'#a5e5c4':'#e8cb83';
        ctx.font='600 12px "Microsoft YaHei UI",sans-serif';
        const width=Math.min(200,Math.ceil(ctx.measureText(label).width)+29),h=19;
        // Anchor to the threshold and reserve room below/beside the real roof.
        const rise=Math.max(24,Math.ceil(camera.scale*2.7)),side=Math.ceil(width/2+camera.scale*1.5);
        const box=place(x,y,width,h,[[0,15],[side,-12],[-side,-12],[0,-rise],[0,38],[side,20],[-side,20]],false,3,actorsAndCrowns.concat(contactGuard));
        const px=Math.round(x),py=Math.round(y);
        pixel(ctx,px-5,py-2,11,4,'#20352df0');
        pixel(ctx,px-4,py-1,9,2,ink);
        pixel(ctx,px-1,py-4,3,4,ink);
        if(box){
          leader(box,x,y,ink);
          const lx=Math.round(box.x-width/2),ly=Math.round(box.y-h/2);
          pixel(ctx,lx,ly,width,h,'#20332ff3');pixel(ctx,lx+1,ly,width-2,1,ink);
          lifeGlyph(ctx,wounded?lifeMarks.shelterCare:['00100','01110','11111','10101','11111'],lx+6,ly+6,ink);
          ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillStyle='#f6edda';
          ctx.fillText(label,lx+19,box.y+.5,width-22);
        }
      }
    }
    if(track){
      const x=xOffset+track.x*camera.scale,y=yOffset+track.y*camera.scale;
      const text=watched.card.name;
      ctx.font='600 12px "Microsoft YaHei UI", sans-serif';
      const width=Math.min(190,Math.ceil(ctx.measureText(text).width)+30);
      const box=place(x,y-Math.max(26,camera.scale*.90),width,19,[[0,0],[0,-23],[54,0],[-54,0]],true);
      if(box){
        const lx=Math.round(box.x-width/2),ly=Math.round(box.y-9.5);
        leader(box,x,y-7,'#decba387');
        pixel(ctx,lx,ly,width,19,'#1f2929f3');
        pixel(ctx,lx,ly,width,1,'#d8bd7c');
        pixel(ctx,lx+7,ly+9,8,1,'#e1bb72');
        pixel(ctx,lx+10,ly+6,1,7,'#e1bb72');
        pixel(ctx,lx+9,ly+8,3,3,'#fff0c2');
        ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillStyle='#f8e7be';
        ctx.fillText(text,lx+20,box.y+.5,width-24);
      }
    }

    ctx.textBaseline='middle';ctx.textAlign='center';
    // Siege status outranks names and ambient emotes, but shares placement with both.
    for(const bar of occupations){
      const px=xOffset+bar.x*camera.scale,py=yOffset+bar.y*camera.scale;
      if(px<0||px>viewport.width||py<0||py>viewport.height)continue;
      if(drawSelectedOccupation(ctx,bar,px,py,camera.scale,placeSiege,combatOffsets,leader)||bar.transfer)continue;
      const box=placeSiege(px,py-Math.max(30,camera.scale*1.9),33,33,combatOffsets,true);
      if(!box)continue;
      const {x,y}=box,r=14;
      leader(box,px,py-8,'#d5b88785');
      circle(ctx,x,y,r+2,'#101d25eb');
      ctx.lineWidth=3.2;circle(ctx,x,y,r-1.5,bar.color,true);
      ctx.beginPath();ctx.arc(x,y,r-1.5,-Math.PI/2,-Math.PI/2+Math.PI*2*(bar.progress/100));
      ctx.strokeStyle=bar.attacker;ctx.lineWidth=3.4;ctx.stroke();
      ctx.lineWidth=1;circle(ctx,x,y,r+2,'rgba(240,202,114,.55)',true);
      ctx.fillStyle='#fff0ba';ctx.font='bold 10px system-ui,sans-serif';
      const percent=occupationPercent(bar.progress);
      if(percent.length>3)ctx.font='bold 9px system-ui,sans-serif';
      ctx.fillText(percent,x,y+(bar.locked?-2:1),24);
      if(bar.locked){ctx.fillStyle='#a8ecff';ctx.font='bold 8px system-ui,sans-serif';ctx.fillText('塔锁',x,y+7);}
    }

    // Stored-fruit contention is located at its actual store, not the wonder.
    // Use the same screen-space label allocator as names and combat pins.
    if(camera.scale>=6)for(const fruit of world.fruits??[]){
      if(!fruit.raid||fruit.used||fruit.recipient!=null)continue;
      const px=xOffset+(S.xOf(fruit.p)+.5)*camera.scale,py=yOffset+(S.yOf(fruit.p)+.5)*camera.scale;
      if(px<0||px>viewport.width||py<0||py>viewport.height)continue;
      const r=S.fruitRaidReadout(world,fruit);if(!r||r.phase==='closing')continue;
      const caption='金果 · '+(r.phase==='fighting'?'交战 '+r.fighting+'人':r.label);
      ctx.font='600 12px "Microsoft YaHei UI", sans-serif';
      const width=Math.ceil(ctx.measureText(caption).width)+29,height=20;
      const box=placeSiege(px,Math.max(1,py-Math.max(31,camera.scale*1.6)),width,height,
        combatOffsets.concat([[75,-25],[-75,-25],[0,-105],[0,105]]),true,4,actorsAndCrowns.concat(landmarks));
      if(!box)continue;
      const lx=Math.round(box.x-width/2),ly=Math.round(box.y-height/2),ink=r.fighting?'#ffd58c':'#d0bf8d';
      leader(box,px,py,'#d7b56c80');
      pixel(ctx,lx,ly,width,height,'#232b27ef');pixel(ctx,lx,ly,width,1,ink);pixel(ctx,lx,ly+height-1,width,1,'#111b1b');
      fruitIcon(ctx,lx+12,box.y+.5);
      ctx.fillStyle=ink;ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillText(caption,lx+23,box.y+.5);
    }
    const priority=l=>l.active?4:l.flag?3:l.capital?2:l.keepPair?1:0;
    const far=camera.scale<10;
    for (const label of labels.sort((a,b)=>priority(b)-priority(a) || (b.pop??0)-(a.pop??0))) {
      const ax=xOffset+label.x*camera.scale;
      const raw=yOffset+label.y*camera.scale;
      const actual=label.placeY==null?raw:yOffset+label.placeY*camera.scale;
      if(ax<0||ax>viewport.width||actual<0||actual>viewport.height)continue;
      const useCount=!far||label.active;
      const text=label.text+(label.level&&!far?` · ${label.level}级`:'')+
        (useCount&&label.pop!=null?(label.fallbackCamp!=null?` · 城${label.pop}人`:` · ${label.pop}人`):useCount&&label.seats!=null?` · ${label.seats}人`:'');
      ctx.font=`600 ${far?11:13}px "Microsoft YaHei UI", sans-serif`;ctx.textBaseline='middle';
      const padLeft=label.flag?18:label.capital?16:8, height=18;
      const width=Math.min(216,Math.ceil(ctx.measureText(text).width)+padLeft+8);
      const anchorY=Math.max(1,Math.min(viewport.height-1,raw-8));
      const box=place(ax,anchorY,width,height,label.active||label.keepPair||label.flag?combatOffsets:localOnly,true,6,contactGuard);
      if(!box)continue;
      if(raw>=3)leader(box,ax,raw,'#d7c9a37b');
      const lx=Math.round(box.x-width/2), ly=Math.round(box.y-height/2);
      const base=label.active?'#463925':label.flag?'#1d2b2bea':'#222b25e5';
      pixel(ctx,lx+1,ly,width-2,height,base);
      pixel(ctx,lx,ly+1,1,height-2,base);pixel(ctx,lx+width-1,ly+1,1,height-2,base);
      pixel(ctx,lx+2,ly,width-4,1,label.active?'#f3ce84':'#a38b5d');
      pixel(ctx,lx+2,ly+height-1,width-4,1,'#0d1a19a0');
      pixel(ctx,lx+1,ly+3,2,12,label.color);
      if(label.flag){
        pixel(ctx,lx+6,ly+4,1,10,'#d7c598');
        pixel(ctx,lx+7,ly+4,6,4,label.color);
        paintRealmMark((x,y,w,h,c)=>pixel(ctx,x,y,w,h,c),realmMark(world,label.tribeId),lx+7,ly+4);
        pixel(ctx,lx+7,ly+3,6,1,'#e2c99a');
      }else if(label.capital){
        pixel(ctx,lx+6,ly+11,7,2,'#d99b32');
        pixel(ctx,lx+6,ly+8,7,3,'#ffdf6b');
        pixel(ctx,lx+6,ly+6,1.5,2,'#ffdf6b');
        pixel(ctx,lx+8.75,ly+5,1.5,3,'#fff0a8');
        pixel(ctx,lx+11.5,ly+6,1.5,2,'#ffdf6b');
      }
      ctx.fillStyle='#f6edd4';ctx.textAlign='left';ctx.fillText(text,lx+padLeft,ly+height/2,width-padLeft-6);
    }
    // Intent uses native pixels so a missing icon font cannot turn it into an empty badge.
    // War/peace are still legible when a town is selected; siege and names reserve their space first.
    const intentArt={
      war:{ink:'#ffbe91',rows:['1000001','1100011','0110110','0011100','0010100','1100011','1000001']},
      alliance:{ink:'#a9e4c6',rows:['0110110','1001001','1001001','0110110','0000000','0000000','0000000']},
      peace:{ink:'#acd9ed',rows:['1111100','1010100','1111100','1000000','1000000','1000000','1100000']},
      rebellion:{ink:'#ffd085',rows:['1111000','1011100','1111000','1000000','1010100','1001000','1100000']}
    };
    for(const plan of plans){
      if(far&&!plan.active)continue;
      const detail=plan.active||camera.scale>=22;
      const art=intentArt[plan.type];if(!art)continue;
      const ax=xOffset+plan.x*camera.scale,ay=yOffset+plan.y*camera.scale;
      ctx.font='600 11px "Microsoft YaHei UI", sans-serif';
      ctx.textBaseline='middle';ctx.textAlign='left';
      const w=detail?Math.max(39,Math.ceil(ctx.measureText(plan.title).width)+22):12;
      const h=detail?17:12,side=Math.max(w/2+7,Math.round(camera.scale*.9));
      const box=place(ax,ay-Math.max(17,camera.scale*1.05),w,h,
        [[-side,0],[side,0],[-side,-15],[side,-15],[0,-25],[-side-10,13],[side+10,13]],false,3,landmarks);
      if(!box)continue;
      const x=Math.round(box.x-w/2),y=Math.round(box.y-h/2);
      if(detail)leader(box,ax,ay-5,'#d8b98d92');
      pixel(ctx,x+1,y,w-2,h,detail?'#293130ed':'#28322ade');
      pixel(ctx,x,y+1,1,h-2,'#28322ade');
      pixel(ctx,x+w-1,y+1,1,h-2,'#28322ade');
      lifeGlyph(ctx,art.rows,x+(detail?5:3),y+(detail?4:2),art.ink);
      if(detail){ctx.fillStyle='#faeed4';ctx.fillText(plan.title,x+16,y+7.5,w-18);}
      pixel(ctx,x+2,y+h-2,w-4,1,'#52605a');
      if(plan.progress>0)pixel(ctx,x+2,y+h-2,Math.max(1,Math.round((w-4)*plan.progress)),1,art.ink);
    }
    const badgeAvoid=actorsAndCrowns.concat(landmarks,contactGuard);
    // Only the explicit, short-lived observation action adds tactical captions.
    // Reuse actual painted bodies and the shared collision-avoidance layout.
    if(camera.scale>=8)for(const pin of contactFocus??[]){
      if(!pin.caption)continue;
      const body=paintedCombat.get(pin.key);if(!body&&!pin.historical)continue;
      const x=xOffset+(body?.x??S.xOf(pin.p)+.5)*camera.scale,y=yOffset+(body?.y??S.yOf(pin.p)+.5)*camera.scale;
      ctx.font='600 11px "Microsoft YaHei UI",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      const w=Math.ceil(ctx.measureText(pin.caption).width)+12,h=15;
      const side=Math.ceil(w/2+camera.scale*.75),rise=Math.ceil(camera.scale*.85)+7;
      const box=place(x,y,w,h,[[side,-rise],[-side,-rise],[side,rise],[-side,rise],[0,-rise-12],[0,rise+12]],false,3,badgeAvoid);
      if(!box)continue;
      leader(box,x,y,pin.ink);
      const bx=Math.round(box.x-w/2),by=Math.round(box.y-h/2);
      pixel(ctx,bx,by,w,h,'#1d2b2cf2');pixel(ctx,bx+1,by,w-2,1,pin.ink);
      ctx.fillStyle=pin.ink;ctx.fillText(pin.caption,box.x,box.y+.5);
    }

    for(const unit of highlights){
      if(!unit.favorite || unit.active&&track)continue; // the tracking nameplate already identifies this person
      const x=xOffset+unit.x*camera.scale,y=yOffset+unit.y*camera.scale;
      const d=Math.max(10,Math.ceil(camera.scale*.60)),dy=-Math.max(8,Math.ceil(camera.scale*.43));
      const box=place(x,y,9,10,[[d,dy],[-d,dy],[0,dy-14],[d+5,dy-10],[-d-5,dy-10],[d,8],[-d,8]],false,2,badgeAvoid);
      if(!box)continue;
      const bx=box.x-3,by=box.y-3;
      pixel(ctx,bx-1,by-1,9,9,'#3e321eba');
      lifeGlyph(ctx,['0001000','0001000','1111111','0111110','0011100','0110110','0100010'],bx,by,'#f5d67d');
      pixel(ctx,bx+3,by+2,1,2,'#fff2ae');
    }
    ctx.textAlign='left';ctx.textBaseline='middle';
    let retreatCount=0;
    const retreatCamps=new Set();
    banners.push(...uncommandedMarks.values());
    const byBannerPriority=item=>item.kind==='wound-retreat'?0:item.kind==='uncommanded'?2:1;
    for(const banner of banners.sort((a,b)=>byBannerPriority(a)-byBannerPriority(b) || (a.hitAge??0)-(b.hitAge??0))){
      const retreat=banner.kind==='wound-retreat';
      if(retreat && (retreatCount>=3 || retreatCamps.has(banner.campId)))continue;
      const x=xOffset+banner.x*camera.scale,y=yOffset+banner.y*camera.scale;
      if(far && banner.kind==='boat')continue;
      const compact=banner.kind==='army'&&camera.scale<17;
      ctx.font=`bold ${compact?10:11}px system-ui,sans-serif`;
      const height=compact?13:17,padding=banner.mark?26:compact?13:19;
      let width=Math.max(compact?20:27,Math.ceil(ctx.measureText(banner.text).width)+padding);
      const rise=Math.max(16,Math.ceil(camera.scale*.78));
      const findBox=(w,extra=false)=>{
        const side=Math.ceil(w*.5+7+camera.scale*.34);
        const offsets=[[side,-rise],[-side,-rise],[side,1],[-side,1],[0,-rise-15],
          [side+14,-rise-4],[-side-14,-rise-4],[0,rise+5],[side+30,2],[-side-30,2]];
        if(extra)offsets.push([side,-rise-22],[-side,-rise-22],[0,-rise-34],[side+24,-rise-16],[-side-24,-rise-16]);
        return place(x,y,w,height,offsets,false,3,badgeAvoid);
      };
      let box=findBox(width,Boolean(banner.localCount));
      if(!box&&banner.localCount){
        // Keep both sides identifiable even in a packed gap. The exact count
        // remains available in the city detail instead of covering fighters.
        banner.text=banner.handover?'旗':'战';width=Math.max(27,Math.ceil(ctx.measureText(banner.text).width)+padding);
        box=findBox(width,true);
      }
      if(!box)continue;
      leader(box,x,y-5,retreat?'#c9e5ece0':'#d7c9a36e');
      const bx=Math.round(box.x-width/2),by=Math.round(box.y-height/2);
      if(retreat){
        retreatCamps.add(banner.campId);retreatCount++;
        pixel(ctx,bx,by,width,height,'#23333bf2');
        pixel(ctx,bx+1,by+1,2,height-2,banner.color);
        pixel(ctx,bx+5,by+8,7,1,'#c2e7ee');
        pixel(ctx,bx+6,by+7,1,3,'#c2e7ee');
        pixel(ctx,bx+7,by+6,1,1,'#c2e7ee');pixel(ctx,bx+7,by+10,1,1,'#c2e7ee');
        ctx.fillStyle='#eef7fa';ctx.fillText(banner.text,bx+15,box.y+.5);
        continue;
      }
      if(banner.kind==='uncommanded'){
        // A lowered, torn standard distinct from a live captain's flag.
        pixel(ctx,bx,by,width,height,'#293036f2');
        pixel(ctx,bx+1,by+1,2,height-2,banner.color);
        pixel(ctx,bx+5,by+4,1,9,'#c8b89d');
        pixel(ctx,bx+6,by+7,5,3,'#bd927d');
        pixel(ctx,bx+10,by+8,2,2,'#bd927d');
        pixel(ctx,bx+5,by+13,7,1,'#d3c0a1');
        ctx.fillStyle='#f3dcca';ctx.fillText(banner.text,bx+16,box.y+.5);
        continue;
      }
      if(compact){
        pixel(ctx,bx,by,width,height,banner.engaged?'#522f24f2':'#1e2b29e6');pixel(ctx,bx+1,by+1,2,height-2,banner.color);
        pixel(ctx,bx+5,by+3,1,7,'#edd6a2');pixel(ctx,bx+6,by+3,3,4,banner.color);
        ctx.fillStyle='#f6edd4';ctx.fillText(banner.text,bx+11,box.y+.5);
        continue;
      }
      pixel(ctx,bx,by,width,17,banner.handover?'#54462bed':banner.engaged?'#522f24f2':'#111e26ed');
      if(banner.handover)pixel(ctx,bx+2,by+1,width-4,1,'#f5d58b');
      ctx.strokeStyle='rgba(216,184,116,.38)';ctx.lineWidth=1;ctx.strokeRect(bx+.5,by+.5,width-1,16);
      pixel(ctx,bx+1,by+1,2.5,15,banner.color);
      if(banner.kind==='boat'){
        if(banner.mark){
          // One larger copy of the realm's existing flag, not a second map label.
          pixel(ctx,bx+6,by+4,1,10,'#e7cca0');
          pixel(ctx,bx+7,by+4,12,8,banner.color);
          paintRealmMark((x,y,w,h,c)=>pixel(ctx,bx+7+x*2,by+4+y*2,w*2,h*2,c),banner.mark,0,0);
          pixel(ctx,bx+7,by+3,12,1,'#e2c99a');
          pixel(ctx,bx+5,by+13,14,1,'#c2925e');
        }else{
          pixel(ctx,bx+6,by+11,7,2,'#c2925e');pixel(ctx,bx+9,by+4,1,7,'#e7cca0');pixel(ctx,bx+10,by+4,4,5,banner.color);
        }
      }else{
        const sway=reducedMotion.matches?0:Math.round(Math.sin(now/180+banner.x)*1.2);
        pixel(ctx,bx+6,by+3,1.2,11,'#e4cfa1');
        pixel(ctx,bx+7,by+3,4,5,banner.color);
        pixel(ctx,bx+10,by+3+sway,3,4,banner.color);
      }
      ctx.fillStyle='#f6edd4';ctx.fillText(banner.text,bx+(banner.mark?23:16),box.y);
      if(banner.moored!=null)visibleMooredBadges.push({p:banner.moored,count:banner.mooredCount,x:bx,y:by,w:width,h:height});
    }
    for(const emote of expressions){
      if(far && !['fire','fear','wound'].includes(emote.kind))continue;
      const x=xOffset+emote.x*camera.scale-(emote.officer?10:0);
      const y=yOffset+emote.y*camera.scale-Math.max(14,camera.scale*.75)-(reducedMotion.matches?0:emote.age*4);
      if(emote.kind==='shelterCare'){
        // A rare, real completion gets a legible small badge, not an aura
        // over the hidden patient's house. Give town labels first refusal.
        const w=76,h=15,side=Math.ceil(w/2+camera.scale*.65);
        const box=place(x,y,w,h,[[side,0],[-side,0],[0,-18],[side,18],[-side,18],[0,28]],false,2,badgeAvoid);
        if(box){
          leader(box,xOffset+emote.x*camera.scale,yOffset+emote.y*camera.scale,'#a5e5c4');
          const bx=Math.round(box.x-w/2),by=Math.round(box.y-h/2);
          pixel(ctx,bx,by,w,h,'#24382ff4');pixel(ctx,bx+1,by,w-2,1,'#a5e5c4');
          lifeGlyph(ctx,lifeMarks.shelterCare,bx+5,by+5,'#a5e5c4');
          ctx.font='600 11px "Microsoft YaHei UI",sans-serif';ctx.fillStyle='#d6f4df';ctx.textAlign='left';ctx.textBaseline='middle';
          ctx.fillText('休养 +'+Number(emote.delta).toFixed(1),bx+14,box.y+.5);
        }
        continue;
      }
      const box=place(x,y,8,8,[[0,0],[8,-5],[-8,-5]],false,2,actorsAndCrowns);
      if(!box)continue;
      ctx.globalAlpha=1-emote.age*.2;markLife(ctx,box.x,box.y,emote.kind);ctx.globalAlpha=1;
    }
    if (showMicroBubbles && !far) {
      for (const b of microBubbles) {
        const fade = b.age < .15 ? b.age/.15 : b.age > .78 ? (1-b.age)/.22 : 1;
        if(fade<=.05)continue;
        const x=xOffset+b.x*camera.scale+(b.officer?9:0);
        const y=yOffset+b.y*camera.scale-Math.max(12,camera.scale*.68)-(reducedMotion.matches?0:b.age*5);
        const scale=camera.scale>=28?2:1;
        const box=place(x,y-4.5*scale,12*scale,10*scale,[[0,0],[8*scale,-5*scale],[-8*scale,-5*scale]],false,2,actorsAndCrowns);
        if(box)drawMicroBubble(ctx,box.x,box.y+4.5*scale,b.kind,Math.min(1,fade),scale);
      }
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
    const flutter=Boolean(speed)&&!furl&&!reducedMotion.matches&&Math.floor(now/390+boat.id)%2===1;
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
  const boatHeadings=new WeakMap(),boatSideFaces=new WeakMap();
  function boatSideFace(boat,origin){
    const dx=S.xOf(boat.p)-S.xOf(origin);
    if(dx)boatSideFaces.set(boat,Math.sign(dx));
    // Real last horizontal movement remains independent of wake lifetime.
    // A stationary boat with no observed direction uses the original default.
    return boatSideFaces.get(boat)??(boatHeadings.get(boat)==='west'?-1:1);
  }
  function boatHeading(boat,origin){
    let from=origin,to=boat.p;
    if(from===to&&boat.path?.length){from=boat.p;to=boat.path[0];}
    const dx=S.xOf(to)-S.xOf(from),dy=S.yOf(to)-S.yOf(from);
    let heading=boatHeadings.get(boat)??'east';
    if(dx||dy){
      heading=Math.abs(dx)>=Math.abs(dy)?(dx>0?'east':'west'):(dy>0?'south':'north');
      boatHeadings.set(boat,heading);
    }
    return heading;
  }
  function drawWarTransportEnd(ctx,x,y,color,boat,now,crew,returning,heading){
    const south=heading==='south',animate=Boolean(speed)&&!reducedMotion.matches;
    const bob=animate&&Math.sin((now+boat.id*137)/310)>.55?-.5:0;
    const m=(a,b,w,h,c)=>pixel(ctx,half(x+a),half(y+b+bob),w,h,c);
    // Bow-on and stern-on hulls use an actual long keel, raised gunwale,
    // stepped bow and stern, with the mast and passengers rooted on deck.
    const widths=south?[5,8,10,11,11,11,11,10,9,7,5,3]:
                       [3,5,7,9,10,11,11,11,11,10,8,6];
    for(let row=0;row<widths.length;row++){
      const w=widths[row],yt=-5+row;
      m(-w/2+.5,yt+2,w,1,'#173e5166');
      m(-w/2,yt,w,1,'#50392f');
    }
    for(let row=0;row<widths.length;row++){
      const w=widths[row],yt=-5+row;
      if(w<4)continue;
      m(-w/2+.5,yt,w-1,1,'#8c6141');
      m(-w/2+.5,yt,1,1,'#e1b17a');
      m(-w/2+1.5,yt,w-3,1,row%3===0?'#a8754b':'#b68555');
      m(w/2-1.5,yt,1,1,'#aa7953');
    }
    // Stern crosspiece, prow cap, planking and two national-colour rail bands.
    const stern=south?-5:5,bow=south?5:-5;
    m(-3,stern,6,1,'#d0a171');m(-2.5,stern+.5,5,.5,'#6c4632');
    m(-1.5,bow,3,1,'#e2b680');m(-.5,bow+Math.sign(bow),1,1,'#563c30');
    for(const side of [-1,1])m(side<0?-4.5:3.5,-1.5,1,5,color);
    const deck=south?-2:2;
    for(let i=0;i<Math.min(3,crew);i++){
      const cx=(i===0?-3:i===1?1.5:-.5),cy=deck+(i===2?2:0);
      m(cx,cy-1,1.5,2,'#2c3640');m(cx+.5,cy-1.5,1,.5,'#d4b48e');m(cx,cy+.5,1.5,.5,color);
    }
    const mast=south?-1.5:1.5;
    m(-.5,mast-14,1,mast<0?15:14,'#624736');
    m(0,mast-14,.5,13,'#d1a06e');
    if(returning){
      m(-3,mast-10,6,1.5,'#b6b69e');m(-2.5,mast-10,5,.5,'#e3d8b0');
      m(-.5,mast-10,1,1.5,'#815b40');
    }else{
      const sailWidths=south?[4,6,8,9,9,9,8,7]:[4,6,8,9,9,8,7,5];
      for(let row=0;row<sailWidths.length;row++){
        const w=sailWidths[row],yt=mast-12+row;
        m(-w/2,yt,w,1,row>5?'#aa9b77':row>2?'#d8c7a1':'#f0e2bb');
        m(-w/2+.5,yt,.5,1,'#f8eccc');
        if(row===3||row===5)m(-w/2+.5,yt,w-1,.5,'#baaa86');
      }
      m(-3,mast-4,6,.5,'#7c6348');
    }
    const flag=returning?'#dab176':color,wag=animate&&Math.sin((now+boat.id*137)/185)>.1?.5:0;
    m(.5,mast-14,3,1.5,flag);m(3.5,mast-13.5+wag,1.5,1,flag);m(1,mast-14,1.5,.5,'#faf1cc');
  }
  function drawWarTransport(ctx,x,y,color,boat,origin,now,crew,returning){
    const heading=boatHeading(boat,origin);
    if(heading==='north'||heading==='south'){drawWarTransportEnd(ctx,x,y,color,boat,now,crew,returning,heading);return;}
    const face=heading==='west'?-1:1;
    const animate=Boolean(speed) && !reducedMotion.matches;
    const phase=(now+boat.id*137)/310, bob=animate && Math.sin(phase)>.55?-.5:0;
    const m=(dx,dy,w,h,ink)=>pixel(ctx,half(x+(face>0?dx:-dx-w)),half(y+dy+bob),w,h,ink);
    m(-8,3,15,1.5,'#163b526e');m(-7,4.5,13,.5,'#aacdc46b');
    // Raised prow and a flat, dark gunwale make this a different silhouette from a fishing skiff.
    m(-9,-2.5,2.5,3.5,'#392c2b');m(7,-3,2.5,4,'#392c2b');
    m(-8.5,-2.5,2,1,'#bc8557');m(8,-3,1.5,1,'#dfb879');
    m(-8.5,-1,17.5,2,'#53382d');m(-8,-1,16.5,.5,'#f1c485');
    m(-7.5,0,15,2.5,'#8e5b3e');m(-6,2.5,12,.5,'#4d3c33');
    m(-7,0,14.5,.5,'#b4794d');m(-6.5,1.5,13,1,'#664537');
    m(-6.5,1,13,.5,color);
    // Passengers are attached to the deck; the label still carries the actual count.
    for(let i=0;i<Math.min(3,crew);i++){
      const at=2+i*1.75;
      m(at,-3,1.5,2,'#2c3640');m(at+.5,-3.5,1,.5,'#d4b48e');
      m(at,-1.5,1.5,1,color);
    }
    m(-1,-13.5,1,13,'#624736');m(-.5,-13.5,.5,12.5,'#d1a06e');
    if(returning){
      m(-5,-8,5,.5,'#654d3c');m(-5,-7.5,5,1.5,'#b3b59d');
      m(-4.5,-7.5,3.5,.5,'#e3d8b0');
    }else{
      for(let row=0;row<8;row++){
        const width=[2.5,3.5,4.5,5.5,6,6.5,7,6][row];
        m(-width-.5,-11+row,width,1,row>=6?'#aa9b77':row>=3?'#d8c7a1':'#f0e2bb');
        if(row===3 || row===5)m(-width+.5,-11+row,width-1,.5,row===3?'#e5d5ad':'#b5a080');
      }
      m(-6.5,-3.5,6,.5,'#7c6348');
    }
    const wag=animate && Math.sin(phase*1.7)>.1?.5:0, flag=returning?'#dab176':color;
    m(.5,-13.5,3,1.5,flag);m(3.5,-13+wag,1.5,1,flag);
    m(1,-13.5,1.5,.5,'#faf1cc');
  }
  function drawFishingEnd(ctx,x,y,color,boat,now,heading){
    const south=heading==='south',animate=Boolean(speed)&&!reducedMotion.matches;
    const phase=(now+boat.id*119)/280,bob=animate&&Math.sin(phase)>.60?-.5:0;
    const m=(a,b,w,h,c)=>pixel(ctx,half(x+a),half(y+b+bob),w,h,c);
    // A small moving skiff has a distinct long-axis silhouette and a visible
    // stern creel. Actual catch controls the fish sprite; empty boats stay empty.
    const widths=south?[4,6,7,7,7,7,6,5,3]:[3,5,6,7,7,7,7,6,4];
    for(let i=0;i<widths.length;i++){
      const w=widths[i],dy=i-4;
      m(-w/2+.5,dy+1.5,w,1,'#234d626f');
      m(-w/2,dy,w,1,'#4c392f');
    }
    for(let i=0;i<widths.length;i++){
      const w=widths[i],dy=i-4;
      m(-w/2+.5,dy,w-1,1,'#a77a50');
      if(w>=5){m(-w/2+.5,dy,.5,1,'#dfb07b');m(w/2-1,dy,.5,1,'#c49765');m(-w/2+1,dy,w-2,.5,i%3===0?'#7b573b':'#bf8e5d');}
    }
    m(-2,south?-4:4,4,.5,'#e2b984');
    const rodY=south?1:-1,creelY=south?-2.5:2;
    m(-2,creelY,4,2,'#573f31');m(-1.5,creelY,3,1.5,'#af8459');
    m(-2,creelY,4,.5,'#e4ba7f');
    if(boat.catch>0){
      m(-1.5,creelY-.5,3,1,'#8fb9b6');m(-1,creelY-1,2,.5,'#e8e9cb');m(.5,creelY-.5,.5,.5,'#364c48');
      if(boat.catch>=8){m(-1.5,creelY-1.5,1.5,.5,'#abc8c1');m(-.5,creelY-2,.5,1,'#e4e7c8');}
    }
    // Rower and paired oars follow the current heading. Do not paint splashes
    // on dry shore, and freeze the stroke in a paused or reduced-motion view.
    m(-1,rodY-.5,2,2,color);m(-.5,rodY-2,1.5,1.5,'#6b5340');
    m(0,rodY-1.5,1,.5,'#e5bb8e');
    const rowing=animate&&boat.previous!==boat.p&&['sailing','returning'].includes(boat.stage);
    const lift=rowing?half(Math.sin(phase)*1.5):0;
    for(const side of [-1,1]){
      for(let i=0;i<4;i++)m(side*(2+i*.75)-(side<0?.5:0),rodY+i*lift/3,.75,.5,'#b28b60');
      const aw=side*5,t=rodY+lift;
      m(aw-.5,t,1,1.5,'#d6b17e');
      const tx=Math.floor((x+aw)/P),ty=Math.floor((y+t+1)/P);
      if(rowing&&Math.cos(phase*1.4)>.2&&tx>=0&&tx<WIDTH&&ty>=0&&ty<HEIGHT&&S.isWater(world.map.tiles[S.index(tx,ty)]))
        m(aw-1,t+1,2,.5,'#d3e8dcd0');
    }
  }
  // Shared body painter for rendering and on-demand high-zoom pixel picking.
  // No wake, labels, selection brackets or banner UI are included.
  function paintBoatBody(ctx,px,py,boat,origin,color,now,army,returning,count,merchantMode=true){
    const newMerchant=merchantMode&&boat.kind==='trade'&&paintMerchant(ctx,px,py,boat,origin,color,now);
      if(army)drawWarTransport(ctx,px,py,color,boat,origin,now,count,returning);
      else if(!newMerchant)drawBoat(ctx,px,py,color,boat,origin,now);
      if(!newMerchant && boat.kind==='trade' && boat.cargo?.amount>0){
        pixel(ctx,px+1.05,py-3.12,5.35,3.53,'#674628');
        pixel(ctx,px+1.38,py-3.1,4.67,2.71,'#d9a36b');
        pixel(ctx,px+2.0,py-3.1,.52,3.4,'#97633d');
        pixel(ctx,px+4.79,py-3.1,.55,3.4,'#9f6a42');
        pixel(ctx,px+1.6,py-2.92,4.12,.51,'#f1c98e');
      }
    return newMerchant;
  }
  function drawBoat(ctx,x,y,color,boat,origin,now){
    if(boat.kind==='fishing'&&boat.stage!=='fishing'&&boat.stage!=='idle'){
      const heading=boatHeading(boat,origin);
      if(heading==='north'||heading==='south'){drawFishingEnd(ctx,x,y,color,boat,now,heading);return;}
    }
    const face=boatSideFace(boat,origin), fishing=boat.kind==='fishing';
    const animate=Boolean(speed)&&!reducedMotion.matches;
    const bob=animate&&Math.sin((now+boat.id*119)/280)>.60?-.5:0;
    const m=(dx,dy,w,h,ink)=>pixel(ctx,half(x+(face>0?dx:-dx-w)),half(y+dy+bob),w,h,ink);
    const width=fishing?10:15,l=-width/2;
    m(l-1,3,width+2,1.5,'#234d626f');m(l,4,width,1,'#a9d2cc63');
    m(l-1,-.2,width+1,1,'#4c392f');m(l,0,width,.5,'#dfb07b');
    m(l,.5,width-1,2,'#8f6746');m(l+1,2,width-3,1,'#5d4637');
    m(l+1,.5,width-3,.5,'#bb895d');m(l+2,2.5,width-4,.5,'#785542');
    if(fishing){
      // One fixed stern creel, empty unless the actual catch is positive.
      m(-5,-1.5,4,2,'#423c34');m(-4.5,-1.5,3,1.5,'#af8459');m(-5,-2,4,.5,'#e4ba7f');
      m(.5,-4,1.5,1.5,'#6b5340');m(1,-3.5,1,.5,'#e5bb8e');
      m(.5,-2.5,2,2,color);m(1.75,-2,.75,.5,'#d7af83');
      if(boat.catch>0){
        // The fish stay in the stern creel, on the same mirrored and bobbing
        // sprite as the rower. No cargo icon floats over the water.
        m(-4.5,-3,3,1.5,'#8fb9b6');m(-4,-3.5,2,.5,'#e8e9cb');
        m(-4.5,-3.5,.5,1,'#aeced1');m(-2.5,-3,.5,.5,'#364c48');
        if(boat.catch>=8){m(-3.5,-4,1.5,.5,'#abc8c1');m(-2.5,-4.5,.5,1,'#e4e7c8');}
      }
      if(boat.stage==='fishing'){
        const age=animate?((now+boat.id*137)%1080)/1080:.35;
        const tipY=-4.5+half(Math.sin(age*Math.PI*2));
        for(let k=0;k<5;k++)m(2+k*.75,-2+half((tipY+2)*k/4),1,.5,k<3?'#c29d72':'#dfc799');
        const lineX=6+.5*(age>.6),waterY=3+half(Math.sin(age*Math.PI*2)*.5);
        const fX=half(x+face*(lineX+.25)),fY=half(y+waterY+bob);
        const tx=Math.floor(fX/P),ty=Math.floor(fY/P);
        if(tx>=0&&tx<WIDTH&&ty>=0&&ty<HEIGHT&&S.isWater(world.map.tiles[ty*WIDTH+tx])){
          for(let k=0;k<=5;k++)m(5+(lineX-5)*k/5,tipY+(waterY-tipY)*k/5,.5,1.5,'#e5dfbcad');
          m(lineX-1,waterY,2.5,.5,'#153f54a6');
          m(lineX,waterY-.5,1,1.5,'#b76542');
          m(lineX,waterY-.5,1,.5,'#ffe4ad');
          if(age>.60&&age<.9){
            const r=half(1+(age-.60)*8);
            m(lineX-r,waterY+.5,1,.5,'#c1e6dfad');m(lineX+r,waterY+.5,1,.5,'#c1e6dfad');
          }
        }
      }else if(['sailing','returning'].includes(boat.stage)){
        // Underway skiff rows, rather than holding a pretend fishing rod.
        // Actual movement and actual water are required for the stroke.
        const rowing=animate&&boat.previous!==boat.p;
        const stroke=rowing?half(Math.sin((now+boat.id*119)/220)*1.5):0;
        for(let k=0;k<5;k++)m(1.5-k*.75,-1.5+k*.75+stroke*k/4,.75,.5,'#c39c72');
        const ax=-1.5,ay=1.5+stroke;
        m(ax-.5,ay,1.5,1,'#dfba84');m(ax-.5,ay+.5,1.5,.5,'#956f49');
        const tx=Math.floor((x+face*ax)/P),ty=Math.floor((y+ay+1+bob)/P);
        if(rowing&&stroke>.25&&tx>=0&&tx<WIDTH&&ty>=0&&ty<HEIGHT&&S.isWater(world.map.tiles[S.index(tx,ty)]))
          m(ax-1,ay+1,2.5,.5,'#d2e8e0ad');
      }else{
        // Idle boat: the oar is stowed on deck, no fake fishing or rowing.
        m(-.5,-.5,4,.5,'#b89268');
      }
    }else{
      m(0,-10,.75,11,'#d5ab75');
      if(boat.stage==='idle'){m(-2.5,-8,2.5,5,'#d8ceaa');m(-2.5,-6,2.5,.5,'#9e9476');}
      else for(let j=0;j<8;j++){
        const row=1.5+Math.min(j,5)*.75;
        m(-row,-9+j,row,1,j>5?'#a89a78':j>2?'#ded2aa':'#eee1b9');
        if(j===4||j===6)m(-row,-9+j,row,.5,'#b9a881');
      }
      m(.5,-9.5,3,1,color);m(3,-9,1,.5,color);
      m(-5.5,-.5,10,.5,'#806045');
    }
  }

    function cloudLayer(ctx,now,shadow){
      if(!shadow&&camera.scale>19)return;
      const loop=WIDTH*P+240,time=reducedMotion.matches?0:now/1000;
      const bands=[[.24,0,.34],[.16,3,.57],[.09,6,.77],[.03,9,.92],[.06,12,.91],[.13,15,.73],[.28,18,.46]];
      for(let i=0;i<clouds.length;i++){
        const cloud=clouds[i],x=(cloud.x+time*cloud.rate)%loop-100+(shadow?24:0),y=cloud.y+(shadow?20:0);
        const w=Math.round(cloud.w*.74);
        ctx.globalAlpha=shadow?.060:camera.scale>11?.14:.25;
        for(const [shift,height,width] of bands){
          const left=Math.round((x+w*shift)/3)*3,top=Math.round((y+height)/3)*3;
          pixel(ctx,left,top,Math.round(w*width/3)*3,3,shadow?'#284862':height>11?'#b8d0d2':'#f3edda');
        }
        if(!shadow){
          ctx.globalAlpha=camera.scale>11?.075:.145;
          pixel(ctx,Math.round((x+w*.22)/3)*3,y+3,Math.round(w*.24),3,'#fffaf0');
        }
      }
      ctx.globalAlpha=1;
    }

    function fishLayer(ctx,now){
      if(!shallowFish.length)return;
      const time=reducedMotion.matches?0:now/1000,tiles=world.map.tiles;
      const left=(camera.x-viewport.width/(2*camera.scale))*P-4,
        right=(camera.x+viewport.width/(2*camera.scale))*P+4,
        top=(camera.y-viewport.height/(2*camera.scale))*P-4,
        bottom=(camera.y+viewport.height/(2*camera.scale))*P+4;
      // Split a small silhouette rectangle only at actual wet tile edges.
      // Its head and tail may be at different tiles; checking only the
      // centre caused shadows to leak ashore in real natural maps.
      const wetInk=(x,y,w,h,color)=>{
        const x1=x+w,y1=y+h;
        for(let ty=Math.floor(y/P);ty<=Math.floor((y1-.01)/P);ty++)
          for(let tx=Math.floor(x/P);tx<=Math.floor((x1-.01)/P);tx++){
            if(tx<0||ty<0||tx>=WIDTH||ty>=HEIGHT||!S.isWater(tiles[ty*WIDTH+tx]))continue;
            const a=Math.max(x,tx*P),b=Math.max(y,ty*P),c=Math.min(x1,(tx+1)*P),d=Math.min(y1,(ty+1)*P);
            if(c>a&&d>b)pixel(ctx,a,b,c-a,d-b,color);
          }
      };
      for(const f of shallowFish){
        const a=time*f.speed+f.phase;
        const fx=f.x+Math.cos(a)*f.rx,fy=f.y+Math.sin(a*1.4)*f.ry;
        if(fx<left||fx>right||fy<top||fy>bottom)continue;
        const tx=Math.floor(fx/P),ty=Math.floor(fy/P);
        if(tx<0||ty<0||tx>=WIDTH||ty>=HEIGHT||!S.isWater(tiles[ty*WIDTH+tx]))continue;
        const dir=Math.sin(a)>0?-1:1,wag=reducedMotion.matches?0:Math.sin(time*5.5+f.phase)>0?.5:-.5;
        const px=half(fx),py=half(fy),m=(x,y,w,h,c)=>wetInk(px+(dir>0?x:-x-w),py+y,w,h,c);
        // A tiny tapered underwater silhouette with a real mirrored forked
        // tail. These are ambient shadows, not mineable/catchable resources.
        m(-1.5,0,2.5,1,'#164e619c');
        m(-1,-.5,1.5,.5,'#2057659a');
        m(-1,1,1.5,.5,'#1c536588');
        m(1,0,.5,.5,'#2057659a');
        m(-2,-.5+wag,.5,1.5,'#123e5485');
        m(-2.5,-.5+wag,.5,.5,'#143e5280');
        m(-2.5,.5+wag,.5,.5,'#143e5280');
        m(-.5,-.5,1,.5,'#79a6a36a');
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

    // World-anchored ripples: one candidate per small patch, sampled only
    // within the view. The background retains its cached depth and shoreline.
    // A swell can cross a tile boundary only into the same actual water type.
    function waterSurface(ctx,now){
      if(camera.scale<8)return;
      const time=reducedMotion.matches?0:now/1000;
      const fade=Math.min(1,(camera.scale-8)/7),tiles=world.map.tiles;
      const detailed=camera.scale>=17;
      const density=Math.min(1,.18+(camera.scale-8)*.09);
      const left=Math.max(0,Math.floor(camera.x-viewport.width/(2*camera.scale)-2));
      const right=Math.min(WIDTH-1,Math.ceil(camera.x+viewport.width/(2*camera.scale)+2));
      const top=Math.max(0,Math.floor(camera.y-viewport.height/(2*camera.scale)-2));
      const bottom=Math.min(HEIGHT-1,Math.ceil(camera.y+viewport.height/(2*camera.scale)+2));
      for(let by=Math.floor(top/2)*2;by<=bottom;by+=2)
        for(let bx=Math.floor(left/3)*3;bx<=right;bx+=3){
          const seed=world.seed+(by*WIDTH+bx)*1879;
          if(S.hash(seed+691)>density)continue;
          const rx=S.hash(seed+117),ry=S.hash(seed+431),shape=S.hash(seed+233);
          const tx=bx+Math.floor(rx*3),ty=by+Math.floor(ry*2);
          if(tx>=WIDTH||ty>=HEIGHT)continue;
          const p=ty*WIDTH+tx,type=tiles[p],deep=type===T.sea;
          if((!deep&&type!==T.shallow)||world.map.burnt?.[p])continue;
          const t=time*(deep?.68:1.06)+rx*6.283+bx*.15+by*.10;
          const crest=(Math.sin(t)+1)*.5, drift=half(Math.sin(t*.74)*.5);
          const y=ty*P+half(2.5+shape*2)+drift;
          const long=deep&&shape>.32&&tx+1<WIDTH&&tiles[p+1]===T.sea&&!world.map.burnt?.[p+1];
          const x=tx*P+(long?3.5:1.5)+half(Math.sin(t*.8)*.5);
          const w=long?7:deep?4.5:3.5;
          // At a small screen scale the thin crest resolves to a single line.
          // Do not spend extra layer calls on sub-pixel tails and troughs.
          if(!detailed){
            ctx.globalAlpha=fade*(.13+.16*crest);
            pixel(ctx,x+.5,y,w-1,1,deep?'#86b5c3':'#a8c9be');
            continue;
          }
          // Tapered crest, its cooler trough and a short offset reflection.
          // Keeping the combined silhouette ≤ 1.5px high avoids noisy white grids.
          ctx.globalAlpha=fade*(.10+.11*crest);
          pixel(ctx,x+.5,y+1,w-1,.5,deep?'#16394e':'#315d63');
          ctx.globalAlpha=fade*(.12+.18*crest);
          pixel(ctx,x+.5,y,w-1,.5,deep?'#86b5c3':'#a8c9be');
          ctx.globalAlpha=fade*(.08+.12*crest);
          pixel(ctx,x,y+.5,.5,.5,deep?'#8fb9c8':'#bed9c2');
          if(shape>.47)pixel(ctx,x+w-.5,y+.5,.5,.5,deep?'#8fb9c8':'#bed9c2');
          else if(long)pixel(ctx,x+w-.5,y-.5,1,.5,'#8fb9c8');
        }
      ctx.globalAlpha=1;
    }

    function foam(ctx,now){
      if(camera.scale<9)return;
      const time=reducedMotion.matches?0:now/1700;
      const margin=4;
      const xmin=camera.x-viewport.width/(2*camera.scale)-margin,xmax=2*camera.x-xmin;
      const ymin=camera.y-viewport.height/(2*camera.scale)-margin,ymax=2*camera.y-ymin;
      // Static, 8x8 shore index is updated by tile painting, including brush
      // edits. A near camera visits only nearby buckets, not every coastline.
      const l=Math.max(0,Math.floor(xmin/8)),r=Math.min(Math.ceil(WIDTH/8)-1,Math.floor(xmax/8));
      const t=Math.max(0,Math.floor(ymin/8)),b=Math.min(Math.ceil(HEIGHT/8)-1,Math.floor(ymax/8));
      const visible=function*(){
        if((r-l+1)*(b-t+1)>=shoreBuckets.size){yield* shore;return;}
        for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
          const bucket=shoreBuckets.get(y*Math.ceil(WIDTH/8)+x);
          if(bucket)yield* bucket;
        }
      };
      for(const [p,edges] of visible()){
        const tx=S.xOf(p),ty=S.yOf(p);
        if(tx<xmin||tx>xmax||ty<ymin||ty>ymax)continue;
        const x=tx*P,y=ty*P;
        for(const edge of edges){
          const phase=(edge<2?ty:tx)*.43+(edge<2?tx:ty)*.17;
          const crest=(Math.sin(time*2.2+phase)+1)*.5;
          ctx.globalAlpha=.10+crest*.29;
          const lead=2+Math.floor(crest*2),width=2+(crest>.55?2:0), inset=crest<.38?1:0;
          if(edge<2)pixel(ctx,x+(edge===0?inset:7-inset),y+lead,1,width,'#e7eacb');
          else pixel(ctx,x+lead,y+(edge===2?inset:7-inset),width,1,'#e7eacb');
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

    const wakeWater=p=>p>=0&&p<WIDTH*HEIGHT&&(world.map.tiles[p]===T.sea||world.map.tiles[p]===T.shallow);
    function observeBoatWake(boat){
      const p=boat.p,previous=boat.previous??p,seen=wakeSeen.get(boat);
      if(!wakeWater(p)){
        wakes.delete(boat);wakeSeen.set(boat,{tick:world.tick,p,previous});return;
      }
      if(seen?.tick===world.tick&&seen.p===p&&seen.previous===previous)return;
      wakeSeen.set(boat,{tick:world.tick,p,previous});
      if(!seen)return;
      if(seen.p===p)return; // station keeping must never renew the old trail
      const dx=S.xOf(p)-S.xOf(previous),dy=S.yOf(p)-S.yOf(previous);
      // The simulation moves along cardinal navigable water tiles. A load,
      // same-tick terrain/creator edit or non-adjacent relocation is not rowing.
      if(seen.tick===world.tick||!speed||reducedMotion.matches||
         Math.abs(dx)+Math.abs(dy)!==1||!wakeWater(previous)){
        wakes.delete(boat);return;
      }
      wakes.set(boat,{at:sceneVisualMs,dx,dy});
    }
    function wake(ctx,boat,origin,x,y,now){
      if(reducedMotion.matches){wakes.delete(boat);return;}
      const trail=wakes.get(boat);
      if(!trail)return;
      if(now-trail.at>=1050){wakes.delete(boat);return;}
      const span=boat.kind==='fishing'?8:12,age=Math.max(0,(now-trail.at)/1050);
      ctx.save();
      for(let i=0;i<span;i++)for(const side of [-1,1]){
        const d=6+i*1.5+age*4,width=side*(1.4+i*.34+age);
        const ax=half(x-d*trail.dx-width*trail.dy),ay=half(y-d*trail.dy+width*trail.dx+1.5);
        ctx.globalAlpha=Math.max(0,(1-age)*(1-i/(span+1))*.55);
        // A stroke may straddle the shore. Clip its full half-pixel rectangle
        // against the same sea/shallow tiles the vessel can actually navigate.
        const endX=ax+2,endY=ay+.5,ink=i%4===0?'#e4f4e4':'#a8cec8';
        for(let ty=Math.floor(ay/P);ty<=Math.floor((endY-.01)/P);ty++)
          for(let tx=Math.floor(ax/P);tx<=Math.floor((endX-.01)/P);tx++){
            if(tx<0||tx>=WIDTH||ty<0||ty>=HEIGHT||!wakeWater(ty*WIDTH+tx))continue;
            const l=Math.max(ax,tx*P),t=Math.max(ay,ty*P),r=Math.min(endX,(tx+1)*P),b=Math.min(endY,(ty+1)*P);
            if(r>l&&b>t)pixel(ctx,l,t,r-l,b-t,ink);
          }
      }
      ctx.restore();
    }

    const palette={
      [T.sea]:['#25546e','#285a74','#2a5f7a','#2e637d'],
      [T.shallow]:['#417781','#447c84','#478188','#4c888b'],
      [T.ford]:['#80aa97','#84ac99','#87ad9b','#8aaf9c'],
      [T.sand]:['#bbae88','#c2b38b','#c7b78f','#ccbb92'],
      [T.grass]:['#778959','#7b8d5c','#7f925e','#849662'],
      [T.meadow]:['#919259','#97975d','#9d9c63','#a2a168'],
      [T.forest]:['#4e6b50','#526f54','#587557','#5c795b'],
      [T.rock]:['#58626b','#5d6770','#525c65','#626c75'],
      [T.hill]:['#888963','#8d8e66','#92926a','#98976e']
    };
    const softLand = new Set([T.grass,T.meadow,T.forest,T.hill,T.sand]);
    const groundColors=new Map();
    const landPaint={
      [T.grass]:[[119,139,84],[139,152,94]],
      [T.meadow]:[[143,151,87],[161,164,97]],
      [T.forest]:[[78,104,75],[98,122,86]],
      [T.hill]:[[128,134,97],[143,146,105]],
      [T.sand]:[[180,164,123],[198,180,139]]
    };
    // Continuous cold-to-warm slate ramps; use them for exposed bedrock
    // only, never for resource sprites or logical terrain.
    const rockRamps=Array.from({length:17},(_,i)=>{
      const cool=[[35,46,49],[47,59,61],[61,74,76],[77,91,91],[93,107,104],[111,122,117],[128,139,132],[149,158,147],[175,181,161]];
      const warm=[[45,46,42],[58,62,55],[74,79,69],[89,98,88],[107,114,101],[123,130,118],[139,146,132],[160,166,149],[181,184,161]];
      return cool.map((rgb,j)=>'#'+rgb.map((v,k)=>Math.round(v+(warm[j][k]-v)*i/16).toString(16).padStart(2,'0')).join(''));
    });
    const shadeSteps=8;
    function shadeHex(rgb){return '#'+rgb.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');}
    for(const [type,[lo,hi]] of Object.entries(landPaint)) {
      groundColors.set(Number(type),Array.from({length:shadeSteps+1},(_,i)=>
        shadeHex(lo.map((v,k)=>v+(hi[k]-v)*i/shadeSteps))));
    }
    // Interpolated seeded color regions, not independently bright/dark tiles.
    function regionNoise(x,y,step=5.5){
      const ix=Math.floor(x/step),iy=Math.floor(y/step),u=x/step-ix,v=y/step-iy;
      const sx=u*u*(3-2*u),sy=v*v*(3-2*v);
      const key=world.seed+ix*8309+iy*15997;
      const n=S.hash(key)*(1-sx)+S.hash(key+8309)*sx;
      const m=S.hash(key+15997)*(1-sx)+S.hash(key+24306)*sx;
      return n*(1-sy)+m*sy;
    }
    const landTone=(x,y,step=5.5)=>Math.min(3,Math.floor(4*regionNoise(x,y,step)));
    const seaColors=Array.from({length:14},(_,i)=>
      'rgb('+Math.round(37+i*.56)+','+(84+i)+','+Math.round(110+i*.89)+')');
    function deepWaterInk(x,y,rim){
      // The chart's edge matches the off-map ocean; avoid an artificial two-tile frame.
      const fade=Math.min(1,rim/13), eased=fade*fade*(3-2*fade);
      const a=regionNoise(x+y*.32,y-x*.40+47,23);
      const b=regionNoise(x-y*.28-18,y+x*.22,13);
      return seaColors[Math.round((4+6*a+3*b)*eased)];
    }

    function groundInk(type,x,y){
      const variation=regionNoise(x+y*.13,y-x*.08,16)*.74+regionNoise(x+13,y+27,6.5)*.26;
      return groundColors.get(type)?.[Math.round(variation*shadeSteps)]??palette[type][landTone(x,y)];
    }

    function terrainEcotone(ctx,x,y,type){
      // Sample four of nine nearby biome center colors. Smoothed piecewise
      // weights and a small world-space warp break the 8px boundary without
      // touching the tile classifications, plants or collision geometry.
      const types=[];
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const nx=x+dx,ny=y+dy,t=terrainAt(nx,ny);
        types.push(softLand.has(t)&&!world.map.burnt?.[ny*WIDTH+nx]?t:null);
      }
      if(!types.some(t=>t!==null&&t!==type)){
        // Ground light follows world-space samples even inside one biome;
        // do not make every logical tile a separate flat square.
        const x0=x*P,y0=y*P;
        for(let v=0;v<P;v+=2){
          let ink='',start=0;
          for(let u=0;u<=P;u+=2){
            const next=u<P?groundInk(type,x+(u+1)/P-.5,y+(v+1)/P-.5):'';
            if(next!==ink){
              if(ink)pixel(ctx,x0+start,y0+v,u-start,2,ink);
              ink=next;start=u;
            }
          }
        }
        return;
      }
      const patch=types.map((t,k)=>{
        if(t===null)return null;
        const n=parseInt(groundInk(t,x+k%3-1,y+Math.floor(k/3)-1).slice(1),16);
        return [n>>16,n>>8&255,n&255];
      });
      const ease=t=>{
        t=Math.min(1,Math.max(0,t));
        // The original blend spread across the entire tile and looked like
        // blurry stains at game zoom. Use four crisp feather steps confined
        // to a narrow world-space boundary; the center retains its biome.
        const feather=Math.min(1,Math.max(0,(t-.28)/.44));
        return Math.round(feather*4)/4;
      };
      const x0=x*P,y0=y*P;
      // One-pixel feathering keeps a natural boundary at zoom without
      // widening the logical biome. Merge contiguous equal-color samples.
      for(let v=0;v<P;v++){
        let ink='',start=0;
        for(let u=0;u<=P;u++){
          let next='';
          if(u<P){
            const px=x0+u+.5,py=y0+v+.5;
            const warpX=.16*Math.sin(py*.185+px*.091)+.055*Math.sin(py*.48-px*.22);
            const warpY=.16*Math.sin(px*.175-py*.075)+.055*Math.cos(px*.44+py*.22);
            const fx=(u+.5)/P-.5+warpX,fy=(v+.5)/P-.5+warpY;
            const i=Math.floor(fx),j=Math.floor(fy),tx=ease(fx-i),ty=ease(fy-j);
            const at=(j+1)*3+i+1;
            let r=0,g=0,b=0,sum=0;
            for(let k=0;k<4;k++){
              const c=patch[at+(k&1)+(k>>1)*3];if(!c)continue;
              const w=(k&1?tx:1-tx)*(k>>1?ty:1-ty);
              r+=c[0]*w;g+=c[1]*w;b+=c[2]*w;sum+=w;
            }
            if(sum>0)next=shadeHex([r/sum,g/sum,b/sum]);
          }
          if(next!==ink){
            if(ink)pixel(ctx,x0+start,y0+v,u-start,1,ink);
            ink=next;start=u;
          }
        }
      }
    }

    function groundGrain(ctx,p,x,y,type,adjacent){
      const map=world.map;
      if(![T.grass,T.meadow,T.forest,T.hill].includes(type)||map.road[p]||map.resource[p]||
         adjacent.some(t=>t!==type))return;
      const px=x*P,py=y*P;
      // Native pixel texture: sparse irregular woven strokes, seeded in
      // world coordinates (not at tile centers), with low-contrast inks.
      // They are bare-ground texture, not collectible plants or stones.
      const density=regionNoise(x+23,y-17,4.5);
      const colors=type===T.forest?['#263f2d24','#bac48d30']:
        type===T.hill?['#4f54401c','#ded0a32c']:
        type===T.meadow?['#605b3320','#d2cb8a2f']:['#455b3424','#b8cc8d30'];
      // Two-pixel sampling on a continuous skewed lattice. Only scatter a
      // few short strokes in each patch; empty patches remain restful.
      for(let v=0;v<P;v+=2)for(let u=0;u<P;u+=2){
        const gx=px+u,gy=py+v;
        const h=S.hash(world.seed+gx*6323+gy*1979+53);
        if(h>.18+.18*density)continue;
        const form=S.hash(world.seed+gx*1249+gy*8269+913);
        const dark=form<.45,ink=colors[dark?0:1];
        if(form>.82){
          pixel(ctx,gx,gy+1,2,1,ink);
          if(density>.69)pixel(ctx,gx+1,gy,1,1,colors[0]);
        }else pixel(ctx,gx+(form>.45?1:0),gy+(h>.15?1:0),1,1,ink);
      }
    }

    function roadTile(ctx,p,x,y){
      const map=world.map,kind=map.road[p],tile=map.tiles[p];
      if(!kind||S.isWater(tile)||tile===T.rock)return;
      const stone=kind===2;
      const waterless=q=>q>=0&&!S.isWater(map.tiles[q])&&map.tiles[q]!==T.rock;
      const [west,east,north,south]=S.settlementSim.neighbors(p);
      const directions=[[west,0,4],[east,8,4],[north,4,0],[south,4,8]];
      const segments=[];
      const halves=stone?2.4:1.7;
      const linked=q=>waterless(q)&&Boolean(map.road[q]);
      const paved=q=>linked(q)&&map.road[q]===2;
      const dx0=S.xOf(p),dy0=S.yOf(p);
      const joined=[[-1,-1,west,north],[1,-1,east,north],[-1,1,west,south],[1,1,east,south]]
        .map(([a,b,s,t])=>stone&&paved(s)&&paved(t)&&
          paved((dy0+b)*WIDTH+dx0+a));
      for(const [q,xx,yy] of directions){
        if(!linked(q))continue;
        const n=S.hash(world.seed+Math.min(p,q)*811+Math.max(p,q)*193);
        const bend=n<.3?-.5:n>.7?.5:0;
        const ex=xx===4?xx+bend:xx,ey=yy===4?yy+bend:yy;
        const vx=ex-4,vy=ey-4;
        const width=map.road[q]===kind?halves:1.8;
        segments.push([vx,vy,vx*vx+vy*vy,width]);
      }
      const color=tile===T.sand
        ? {soil:'#ad9060',soilEdge:'#a48e6775',rut:'#987a50',stone:['#9fa398','#aeb1a4','#c0c1ad'],joint:'#777b72',bevel:'#d0c9b2'}
        : tile===T.forest
        ? {soil:'#a18758',soilEdge:'#8673508c',rut:'#8b754c',stone:['#959d91','#a3ab9d','#b6baab'],joint:'#6e776c',bevel:'#c4cbb7'}
        : {soil:'#ad8e5e',soilEdge:'#927b5087',rut:'#94784d',stone:['#9ca397','#aab0a1','#bcbfae'],joint:'#727b70',bevel:'#c9cbb7'};
      for(let row=0;row<P;row++)for(let col=0;col<P;col++){
        const px=col+.5-4,py=row+.5-4;
        let dist=Math.hypot(px,py)-halves;
        for(const [vx,vy,len,width] of segments){
          const t=Math.max(0,Math.min(1,(px*vx+py*vy)/len));
          dist=Math.min(dist,Math.hypot(px-t*vx,py-t*vy)-(halves+(width-halves)*t));
        }
        // Only actual 2x2 paving fills a corner. A three-arm T stays a rounded junction.
        if(joined[(py>0?2:0)+(px>0?1:0)])dist=-2;
        if(dist>.68)continue;
        const gx=x+col,gy=y+row;
        const seed=S.hash(world.seed+gx*673+gy*919);
        if(dist>0){
          if(seed>.26)pixel(ctx,gx,gy,1,1,color.soilEdge);
          continue;
        }
        if(!stone){
          const rut=segments.length>0&&dist<-.6&&seed>.52;
          pixel(ctx,gx,gy,1,1,rut?color.rut:color.soil);
          continue;
        }
        // Staggered rectangular flagstones share world-space joints across
        // tile boundaries. Their cool stone tops and fine mortar separate
        // paving from warm packed earth without changing the path footprint.
        const band=Math.floor(gy/3),stagger=band%2?2:0;
        const cell=Math.floor((gx+stagger)/4), worn=S.hash(world.seed+cell*631+band*397);
        const side=(gx+stagger)%4, rowIn=gy%3;
        const face=color.stone[worn>.82?2:worn>.30?1:0];
        const joint=side===0||rowIn===2;
        const top=rowIn===0&&side!==0&&worn>.18;
        pixel(ctx,gx,gy,1,1,dist>-.55?color.soil:joint?color.joint:top?color.bevel:face);
      }
    }

    // Pixel-scale bevels use a 3x3 stencil. No simulation cell moves.
    const edgeCorners=[[0,2,-1,-1],[1,2,1,-1],[0,3,-1,1],[1,3,1,1]];
    const terrainAt=(x,y)=>x>=0&&x<WIDTH&&y>=0&&y<HEIGHT ? world.map.tiles[y*WIDTH+x] : T.sea;
    function coastCut(x,y,side){
      // Bank thickness varies with world position, not the tile index or a repeating stripe.
      return 1.9+1.1*Math.sin(x*.113+y*.087+side*.3)
        +.72*Math.sin(x*.37-y*.25+world.seed%29);
    }
    function liquidRank(type){return type===T.sea?0:type===T.shallow?1:2;}
    function waterDepthPaint(ctx,x,y,rank,adjacent){
      // Colors at neighboring wet tile centers are mixed in world space;
      // this changes neither the water types nor the water/land mask.
      const diagonals=edgeCorners.map(([, ,dx,dy])=>terrainAt(x+dx,y+dy));
      const toRank=t=>S.isWater(t)?liquidRank(t):null;
      const ranks=[diagonals[0],adjacent[2],diagonals[1],adjacent[0],null,adjacent[1],diagonals[2],adjacent[3],diagonals[3]].map(toRank);
      ranks[4]=rank;
      // Ford water and its immediate wet neighbours use a fine continuous
      // depth field, even when an interior tile has only same-depth neighbours.
      // Other ocean/shallows preserve their original cached 2px rendering.
      const fordBlend=rank===2||ranks.some(r=>r===2);
      if(!fordBlend&&!ranks.some(r=>r!==null&&r!==rank))return;
      const px=x*P,py=y*P;
      const shallowA=[65,119,129],shallowB=[76,136,139],fordA=[118,159,145],fordB=[137,175,156];
      const mix=(a,b,k)=>a.map((value,j)=>value+(b[j]-value)*k);
      const depthColor=ranks.map((r,k)=>{
        if(r===null)return null;
        const tx=x+k%3-1,ty=y+Math.floor(k/3)-1;
        if(r===0){
          const rim=Math.min(tx,ty,WIDTH-tx-1,HEIGHT-ty-1);
          if(rim<0)return [37,84,110];
          return deepWaterInk(tx,ty,rim).match(/\d+/g).map(Number);
        }
        if(r===2)return mix(fordA,fordB,regionNoise(tx,ty,8));
        return mix(shallowA,shallowB,regionNoise(tx,ty,9));
      });
      const step=fordBlend?1:2,halfStep=step/2;
      for(let v=0;v<P;v+=step)for(let u=0;u<P;u+=step){
        const gx=px+u+halfStep,gy=py+v+halfStep;
        const fx=(u+halfStep)/P-.5+.105*Math.sin(gy*.17-gx*.062)+.033*Math.sin(gy*.37+gx*.13);
        const fy=(v+halfStep)/P-.5+.105*Math.sin(gx*.16+gy*.083)+.033*Math.sin(gx*.37-gy*.19);
        const i=Math.floor(fx),j=Math.floor(fy),tx=fx-i,ty=fy-j;
        const at=(j+1)*3+i+1;
        const weights=[(1-tx)*(1-ty),tx*(1-ty),(1-tx)*ty,tx*ty],positions=[at,at+1,at+3,at+4];
        let red=0,green=0,blue=0,total=0;
        for(let n=0;n<4;n++){
          const c=depthColor[positions[n]],w=weights[n];
          if(!c)continue;
          red+=c[0]*w;green+=c[1]*w;blue+=c[2]*w;total+=w;
        }
        if(total>0)pixel(ctx,px+u,py+v,step,step,shadeHex([red/total,green/total,blue/total]));
      }
    }
    function waterShoulder(ctx,x,y,type,adjacent){
      const rank=liquidRank(type),px=x*P,py=y*P;
      const bankSides=adjacent.map(t=>!S.isWater(t));
      const bankCorners=edgeCorners.map(([, ,dx,dy])=>!S.isWater(terrainAt(x+dx,y+dy)));
      waterDepthPaint(ctx,x,y,rank,adjacent);
      if(!bankSides.some(Boolean)&&!bankCorners.some(Boolean))return;
      const ink=rank===2?['#aebb9e26','#bdc6a446','#c8c4a268']:['#8fac9a2b','#a4c0a946','#bac7aa66'];
      for(let v=0;v<P;v++)for(let u=0;u<P;u++){
        if(u>2&&u<5&&v>2&&v<5)continue;
        const gx=px+u,gy=py+v,dist=[u,7-u,v,7-v];
        let bank=0;
        for(let k=0;k<4;k++){
          if(bankSides[k])bank=Math.max(bank,coastCut(gx,gy,k)+.72-dist[k]);
          const [i,j]=edgeCorners[k];
          if(bankCorners[k]&&!bankSides[i]&&!bankSides[j])
            bank=Math.max(bank,coastCut(gx,gy,k)*.74+.25-(dist[i]+dist[j])*.82);
        }
        if(bank<=0)continue;
        const breaking=Math.sin(gx*.30+gy*.42)+Math.sin(gx*.17-gy*.28+world.seed%31);
        pixel(ctx,gx,gy,1,1,bank>2.3&&breaking>1.1?(rank===2?'#d4c8a462':'#e1d2a981'):ink[bank>1.9?2:bank>.9?1:0]);
        // Small submerged sediment tongues in real shallows, not a
        // uniform bright outline around each tile. Deep sea and the
        // deliberately readable gravel ford retain their previous paint.
        if(rank===1&&bank>1.1){
          const patch=Math.sin(gx*.17+gy*.11)+.7*Math.sin(gx*.36-gy*.31+world.seed%19);
          if(patch>.18&&bank+patch>2.1)
            pixel(ctx,gx,gy,1,1,bank>2.15?'#c7b78b73':'#b3ad8144');
        }
      }
    }

    function dryShoulder(ctx,x,y,type,adjacent){
      // A narrow irregular strip of actual exposed earth connects the
      // shoreline to the grass, rather than an abrupt green-to-blue grid.
      // All samples stay inside the real dry tile; no invented water or
      // changes to roads, resource cells, or passability.
      const wet=adjacent.map(t=>S.isWater(t));
      const diagonals=edgeCorners.map(([, ,dx,dy])=>S.isWater(terrainAt(x+dx,y+dy)));
      if(!wet.some(Boolean)&&!diagonals.some(Boolean))return;
      const px=x*P,py=y*P;
      const inks=type===T.sand?['#927b5692','#b8a17ab0','#d6c19770']:
        type===T.forest?['#6d7655b8','#998e63a8','#b9ad7880']:
        ['#8278518c','#ad9d6a94','#caba8275'];
      for(let v=0;v<P;v++)for(let u=0;u<P;u++){
        const gx=px+u,gy=py+v,dist=[u,7-u,v,7-v];
        let bank=-Infinity,edge=Infinity;
        for(let k=0;k<4;k++){
          // The bank's thickness is a shared world-space profile,
          // not a repeating hard border around the 8px logical cells.
          const width=Math.max(.7,Math.min(2.6,1.40+.68*Math.sin(gx*.19+gy*.13)+.49*Math.sin(gx*.41-gy*.34+world.seed%23)));
          if(wet[k]){bank=Math.max(bank,width-dist[k]);edge=Math.min(edge,dist[k]);}
          const [a,b]=edgeCorners[k];
          if(diagonals[k]&&!wet[a]&&!wet[b]){
            const diagonal=(dist[a]+dist[b])*.86;
            bank=Math.max(bank,width*.82-diagonal);
            edge=Math.min(edge,diagonal);
          }
        }
        if(bank<=0)continue;
        const grit=S.hash(world.seed+gx*1973+gy*8317);
        // Dark damp bank lip, warm exposed sediment, occasional small
        // pale grain. All colors keep the land side visibly terrestrial.
        if(edge<.5){
          const broken=Math.sin(gx*.21+gy*.29)+.47*Math.sin(gx*.48-gy*.41);
          if(broken>-.45||bank>1.8)pixel(ctx,gx,gy,1,1,grit>.82?inks[1]:inks[0]);
        }
        else if(bank>.55||grit>.38)pixel(ctx,gx,gy,1,1,grit>.82?inks[2]:inks[1]);
      }
    }

    // The cliff face and its immediate ground contact share a deterministic
    // contour. A narrow actual rock strip retains its body; only the broad
    // outside corners and fronts are recessed inside the logical footprint.
    // A real rock component also has raised silhouettes. The low relief
    // remains in the terrain bitmap; these cached peaks are painted at
    // actual rock feet in the same depth order as trees and residents.
    let mountainPeaks=[],mountainRevision=null;
    function refreshMountainPeaks(){
      const map=world.map,revision=map.revision??0;
      const previous=mountainRevision, sameMap=previous?.map===map&&previous.seed===world.seed;
      if(sameMap&&previous.revision===revision)return;
      // Resource/terrain editing can advance the map revision without changing
      // a single bedrock cell. Keep the already painted immutable silhouettes
      // (including their hit masks) unless the actual rock topology changes.
      const mask=new Uint8Array(map.tiles.length);
      let changed=!sameMap||previous.mask.length!==mask.length;
      for(let p=0;p<mask.length;p++){
        mask[p]=+(map.tiles[p]===T.rock);
        if(!changed&&mask[p]!==previous.mask[p])changed=true;
      }
      mountainRevision={map,revision,seed:world.seed,mask};
      if(!changed)return;
      mountainPeaks=[];
      const seen=new Uint8Array(mask.length);
      for(let p=0;p<map.tiles.length;p++){
        if(seen[p]||map.tiles[p]!==T.rock)continue;
        const group=[p];seen[p]=1;
        for(let i=0;i<group.length;i++){
          for(const n of S.settlementSim.neighbors(group[i])){
            if(n>=0&&!seen[n]&&map.tiles[n]===T.rock){seen[n]=1;group.push(n);}
          }
        }
        const groupSet=new Set(group),groupMinY=group.reduce((m,p)=>Math.min(m,S.yOf(p)),HEIGHT),candidates=group.map(p=>{
          const x=S.xOf(p),y=S.yOf(p);let n=0,l=x,r=x;
          for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)
            if((dx||dy)&&groupSet.has((y+dy)*WIDTH+x+dx)&&x+dx>=0&&x+dx<WIDTH)n++;
          while(l>0&&groupSet.has(y*WIDTH+l-1))l--;
          while(r<WIDTH-1&&groupSet.has(y*WIDTH+r+1))r++;
          const seed=world.seed+p*1823,score=n+.8*S.hash(seed)+.18*(y-groupMinY);
          return {p,x,y,l,r,n,seed,score};
        }).sort((a,b)=>b.score-a.score||a.p-b.p);
        const chosen=[],target=Math.min(group.length,Math.max(1,Math.ceil(group.length/6)));
        for(const c of candidates){
          if(chosen.some(a=>Math.hypot(a.x-c.x,a.y-c.y)<1.75))continue;
          chosen.push(c);if(chosen.length>=target)break;
        }
        // One dominant summit per real connected massif; its neighboring
        // supports step down into saddles instead of repeating equal towers.
        const summit=chosen[0];
        for(const c of chosen){
          // Centre the buttress within its real contiguous rock row, not
          // on the edge of an arbitrary tile. Broad ranges get broad feet;
          // narrow outcrops remain low spurs rather than needle-like towers.
          const rowCenter=(c.l+c.r+1)*P/2,center=half((c.x*P+4)*.65+rowCenter*.35);
          // The old minimum of eight pixels produced a series of standing
          // stone pillars even for shallow, one-row outcrops. Let both the
          // actual contiguous row and its connected depth govern relief.
          const radius=group.length>=12?14.5:group.length>=6?11.5:9.5;
          const left=Math.max(c.l*P+.5,center-radius),right=Math.min((c.r+1)*P-.5,center+radius);
          const width=right-left,profile=S.hash(c.seed+173);
          let north=c.y,south=c.y;
          while(north>0&&groupSet.has((north-1)*WIDTH+c.x))north--;
          while(south<HEIGHT-1&&groupSet.has((south+1)*WIDTH+c.x))south++;
          const depth=south-north+1;
          const outcrop=group.length<10||width<16||depth<2;
          const prominence=c===summit?1:(outcrop?.70:.58)+.16*profile;
          const relief=outcrop?Math.min(12,width*(.46+.10*profile),4+depth*2):
            Math.min(group.length>=24?27:24,width*(.90+.12*profile),9+depth*4+c.n*.55);
          // A real broad massif rises just above its northern rock shoulder,
          // rather than reading as an opaque block entirely within its base.
          const summitRise=c===summit&&!outcrop?Math.min(31,(c.y-north+1)*P+4):0;
          const h=Math.max(4,Math.round(Math.max(prominence*relief,summitRise)));
          const top=half(left+width*(.31+.32*S.hash(c.seed+997)));
          mountainPeaks.push({p:c.p,left,right,x:center,top,y:(c.y+1)*P-1,h,seed:c.seed,profile,outcrop});
        }
      }
    }
    function paintMountainPeak(ctx,m,focus=null){
      if(!m.art){
        const {left,right,y,h}=m;
        const l=Math.floor(left)-3,t=y-h-2;
        const canvas=document.createElement('canvas');
        canvas.width=Math.ceil(right)-l+4;canvas.height=h+5;
        const layer=canvas.getContext('2d');layer.setTransform(1,0,0,1,-l,-t);
        makeMountainPeak(layer,m);
        m.art={canvas,l,t};
      }
      // A followed real resident/animal can disappear behind the raised
      // summit although their actual ground tile is passable. Reuse the
      // same local stepped reveal as trees and roofs, only on the actual
      // foreground silhouette. Keep the logical bedrock completely intact.
      const {canvas,l,t}=m.art,extra=focus?.extraX??0;
      const aperture=focus&&focus.x+5+extra>l&&focus.x-5-extra<l+canvas.width&&
        focus.y+10>t&&focus.y-2<t+canvas.height;
      if(aperture)foregroundAperture(ctx,canvas,l,t,focus);
      else ctx.drawImage(canvas,l,t);
      return aperture?{...focus}:null;
    }
    function makeMountainPeak(ctx,m){
      const {left,right,top,x,y,h,seed,profile,outcrop}=m;
      const tint=regionNoise(x/P,y/P,13),stone=rockRamps[Math.round(16*tint)];
      // Slate-grey shadow and warmer sunlit mineral face, fading back to
      // the same bedrock palette at the foot. Keep the hue shift restrained.
      const mix=(hex,delta)=>shadeHex([0,1,2].map((k)=>Math.max(0,Math.min(255,
        parseInt(hex.slice(1+k*2,3+k*2),16)+delta[k]))));
      const sun=stone.map(v=>mix(v,[10,6,-3])),shadeSide=stone.map(v=>mix(v,[-5,1,9]));
      // Project a stepped, asymmetric ridgeline. Keep the flanks in the
      // real contiguous rock row; a low outcrop has a chipped flat crown,
      // while a massif has a pointed crest and legible broad faces.
      const curve=(t,knots)=>{
        for(let i=1;i<knots.length;i++)if(t<=knots[i][0]){
          const [a,b]=knots[i-1],[c,d]=knots[i];return b+(d-b)*(t-a)/(c-a);
        }
        return 1;
      };
      const spurShape=S.hash(seed+461),lean=S.hash(seed+877);
      const leftSlope=outcrop?[[0,.23],[.25,.53],[.54,.67],[.79,.88],[1,1]]:
        [[0,0],[.15,.10+.12*spurShape],[.31,.39+.14*spurShape],[.50,.47+.10*profile],[.69,.73],[.86,.88],[1,1]];
      const rightSlope=outcrop?[[0,.20],[.22,.45],[.49,.68],[.80,.90],[1,1]]:
        [[0,0],[.16,.08+.09*lean],[.32,.25+.16*lean],[.48,.49],[.65,.73-.10*profile],[.82,.80],[1,1]];
      for(let row=0;row<=h;row++){
        const t=row/h,u=Math.min(1,(row+.5)/h),span=right-left;
        const notch=Math.sin(t*Math.PI)*(Math.sin(row*.74+seed%17)*.42+
          Math.sin(row*.29+seed%11)*.66);
        const crown=outcrop?span*.12*(1-t):.75*(1-t);
        const l=Math.max(Math.ceil(left-.5),Math.round(top-crown+(left-top)*curve(u,leftSlope)+notch));
        const r=Math.min(Math.floor(right-.5),Math.round(top+crown+(right-top)*curve(u,rightSlope)-notch*.6));
        const crease=top+(x-top)*t+(1.4+profile)*Math.sin(t*Math.PI)-
          1.1*Math.sin(t*2*Math.PI);
        const ridge=Math.max(l,Math.min(r,Math.round(crease)));
        let last='',start=l;
        for(let px=l;px<=r+1;px++){
          let ink='';
          if(px<=r){
            const lit=px<=ridge,edge=px===l||px===r;
            const n=S.hash(seed+px*191+row*3121);
            const f=lit?(px-l)/Math.max(1,ridge-l):(px-ridge)/Math.max(1,r-ridge);
            // Connected polygon-like rock planes: upper left gets warm
            // light and one inclined pale face; the right slope is darker,
            // with a secondary angled face. Avoid fat charcoal outlines
            // and the old random-looking vertical highlight stripe.
            let shade;
            if(lit){
              const spur=.34+.24*t+.075*Math.sin(t*5+seed%7);
              shade=f<spur?5:6;
              if(f>.46&&f<.86&&t<.43)shade=7;
              // A diagonal cut follows the bedding, not a horizontal
              // screen-wide band that makes the slope look stacked.
              if(f>spur&&t+f*.25>.65&&t+f*.25<.83)shade=5;
            }else{
              const spur=.24+.30*t;
              shade=f<spur?4:3;
              if(f>spur&&f<.72&&t-f*.24>.19&&t-f*.24<.41)shade=4;
            }
            const bedding=row+Math.floor((px-top)*.36)+seed%7;
            if(t>.16&&t<.76&&Math.abs(bedding%7)<.1&&
               (lit?f>.10&&f<.72:f>.23&&f<.78))shade-=1;
            if(t>.75)shade-=1;
            if(t>.90)shade-=1;
            if(edge)shade=lit?Math.max(4,shade-1):Math.max(2,shade-1);
            if(row<2&&lit)shade=outcrop?6:7;
            if(n>.992&&t<.82)shade+=1;
            // Only the last 1–3 pixels break into an irregular foot; the
            // face above remains solid and crisp, not perforated noise.
            const foot=1.25+.9*Math.sin(px*.71+seed%17)+.7*Math.sin(px*.25+seed%9);
            if(row<=h-Math.max(0,foot)||t<.88){
              const ramp=t>.77?stone:(lit?sun:shadeSide);
              ink=ramp[Math.max(0,Math.min(stone.length-1,shade))];
            }
          }
          if(ink!==last){if(last)pixel(ctx,start,y-h+row,px-start,1,last);last=ink;start=px;}
        }
      }
    }

    function rockEdgeCut(gx,gy,axis,narrow=false){
      const profile=1.46+1.05*Math.sin(gx*.25+gy*.21+axis)
        +.77*Math.sin(gx*.53-gy*.42+world.seed%17)+.38*Math.sin(gx*.91+gy*.66+axis*2);
      return Math.max(.18,Math.min(narrow?1.55:3.05,profile));
    }

    // A real ford is a continuous submerged gravel bed. Sample the
    // sediment, irregular pebbles and tiny water glints in world coordinates
    // so the 8px logical crossing cells do not repeat rows of paving stones.
    // Every sample is clipped to the actual ford cell.
    function fordBed(ctx,x,y){
      const px=x*P,py=y*P,pebbles=[];
      for(let j=Math.floor((py-3)/5);j<=Math.floor((py+P+3)/5);j++)
        for(let i=Math.floor((px-3)/6);i<=Math.floor((px+P+3)/6);i++){
          const key=world.seed+i*1999+j*7907;
          if(S.hash(key)>.45)pebbles.push({x:i*6+1+Math.floor(S.hash(key+23)*4),
            y:j*5+1+Math.floor(S.hash(key+71)*3),rx:1.05+S.hash(key+131)*1.15,
            ry:.75+S.hash(key+319)*.72,shade:S.hash(key+53)});
        }
      for(let v=0;v<P;v++)for(let u=0;u<P;u++){
        const gx=px+u,gy=py+v;
        const bed=Math.sin(gx*.16+gy*.23)+.55*Math.sin(gx*.31-gy*.18+world.seed%19);
        if(bed>.58)pixel(ctx,gx,gy,1,1,'#c3b79528');
        else if(bed<-.8)pixel(ctx,gx,gy,1,1,'#5f8d8730');
        for(const pebble of pebbles){
          const dx=(gx+.5-pebble.x)/pebble.rx,dy=(gy+.5-pebble.y)/pebble.ry;
          if(dx*dx+dy*dy>1)continue;
          pixel(ctx,gx,gy,1,1,dy>.22?'#5f837c88':dy<-.25?'#b9b69b92':pebble.shade>.55?'#929f88a5':'#7d9890a0');
          break;
        }
        // Short, broken reflections travel in a common direction instead
        // of resetting at each tile centre.
        const stream=gy+Math.round(Math.sin(gx*.17+world.seed%11));
        const band=((stream%9)+9)%9,key=Math.floor(gx/5)*631+Math.floor(stream/9)*4729+world.seed;
        if(band===0&&S.hash(key)>.45&&((gx%5)+5)%5<3)
          pixel(ctx,gx,gy,1,1,'#d9e4bd55');
      }
    }

    function tile(ctx,p,details){
      const x=S.xOf(p),y=S.yOf(p),px=x*P,py=y*P, type=world.map.tiles[p];
      const roll=S.hash(world.seed+p*1193);
      const soft=softLand.has(type),wet=S.isWater(type);
      const rim=Math.min(x,y,WIDTH-x-1,HEIGHT-y-1);
      const tone=soft ? landTone(x,y) : wet ? landTone(x,y,13) : Math.floor(roll*4);
      const burnt=world.map.burnt?.[p];
      pixel(ctx,px,py,P,P,burnt?'#624b3c':type===T.sea?deepWaterInk(x,y,rim):soft?groundInk(type,x,y):palette[type][tone]);
      details.clearRect(px,py,P,P);
      if(shore.delete(p)){
        const key=Math.floor(y/8)*Math.ceil(WIDTH/8)+Math.floor(x/8),bucket=shoreBuckets.get(key);
        if(bucket){bucket.delete(p);if(!bucket.size)shoreBuckets.delete(key);}
      }
      if (burnt) { pixel(ctx,px+2,py+4,3,1,'#3d342d');pixel(ctx,px+6,py+1,1,2,'#9a6e4d');roadTile(ctx,p,px,py);return; }
      const adjacent=[x?world.map.tiles[p-1]:T.sea,x<WIDTH-1?world.map.tiles[p+1]:T.sea,y?world.map.tiles[p-WIDTH]:T.sea,
        y<HEIGHT-1?world.map.tiles[p+WIDTH]:T.sea];
      if(wet){
        waterShoulder(ctx,x,y,type,adjacent);
        const edges=[];
        for(let i=0;i<4;i++)if(!S.isWater(adjacent[i])){
          const gx=px+4,gy=py+4;
          if(coastCut(gx,gy,i)>1.35)edges.push(i);
        }
        if(edges.length){
          shore.set(p,edges);
          const key=Math.floor(y/8)*Math.ceil(WIDTH/8)+Math.floor(x/8);
          let bucket=shoreBuckets.get(key);
          if(!bucket){bucket=new Map();shoreBuckets.set(key,bucket);}
          bucket.set(p,edges);
        }
        const wave=S.hash(world.seed+p*587+13);
        if(type===T.ford)fordBed(ctx,x,y);
        if(type!==T.ford&&(type!==T.sea||rim>=2)&&roll>(type===T.sea?.86:.76)){
          const wx=px+1+Math.floor(wave*3),wy=py+1+Math.floor(roll*31)%6;
          pixel(ctx,wx,wy,2+Math.floor(wave*2),1,type===T.sea?'#99b9c01d':'#b6cfbb30');
        }
        return;
      }
      if(type===T.rock){
        // Use a crown and a directional face, not a beveled top with a dark grout line.
        // World-space bedding stays in phase where rock tiles touch.
        const [l,r,u,d]=adjacent.map(t=>t===T.rock);
        const corners=[regionNoise(x,y,13),regionNoise(x+1,y,13),regionNoise(x,y+1,13),regionNoise(x+1,y+1,13)];
        const rockInk=(sx,sy)=>{
          const u=sx/P,v=sy/P;
          return rockRamps[Math.round(16*((corners[0]*(1-u)+corners[1]*u)*(1-v)+(corners[2]*(1-u)+corners[3]*u)*v))];
        };
        // A continuous relief surface is shaped by the actual footprint.
        // Within one neighbouring tile the distance to exposed land or
        // water rises towards the interior, while world-anchored ridges
        // produce a connected mass instead of independent diamond slabs.
        // Sampling is confined to the same 3x3 terrain neighbourhood as
        // the existing brush refresh; no per-frame height map or simulation.
        const exposedCells=[];
        for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
          if(!i&&!j)continue;
          if(terrainAt(x+i,y+j)!==T.rock)exposedCells.push([i*P,j*P,(i+1)*P,(j+1)*P]);
        }
        const cap=7.5,relief=new Float32Array((P+2)*(P+2));
        function height(sx,sy){
          let d=cap;
          for(const [l,t,r,b] of exposedCells){
            const dx=Math.max(l-sx,0,sx-r),dy=Math.max(t-sy,0,sy-b);
            d=Math.min(d,Math.hypot(dx,dy));
          }
          const e=Math.pow(Math.max(0,d/cap),.82),wx=(px+sx)/P,wy=(py+sy)/P;
          const bent=regionNoise(wx+wy*.31,wy-wx*.18+18,2.25);
          const ridge=1-Math.abs(bent*2-1);
          const mass=regionNoise(wx-wy*.21+31,wy+wx*.15,4.6);
          const grain=regionNoise(wx+7,wy+29,1.05);
          return e*(2.4+ridge*5.6+mass*3.7+grain*1.45);
        }
        for(let j=-1;j<=P;j++)for(let i=-1;i<=P;i++)
          relief[(j+1)*(P+2)+i+1]=height(i+.5,j+.5);
        const faceColor=(stone,gx,gy,localX,localY,south,east,north,west)=>{
          const foot=Math.min(south,east,north,west);
          const at=(localY+1)*(P+2)+localX+1,h=relief[at];
          const dx=relief[at+1]-relief[at-1],dy=relief[at+P+2]-relief[at-P-2];
          // The same upper-left light falls on continuous slopes; high
          // crests receive gentle warmth and the southeast foot darkens.
          const chip=S.hash(world.seed+gx*1789+gy*6257);
          let shade=2.55+h*.21+dx*.68+dy*.55;
          if(foot<.38)shade=Math.min(shade,2.1);
          else if(south<1.25||east<.8)shade-=.55;
          // Sparse clustered talus texture on the actual low rocky skirt.
          // Its phase crosses tile seams; it does not put rocks on a path.
          if(h<5){
            const scatter=S.hash(world.seed+Math.floor((gx+gy*.25)/2.5)*8191+Math.floor(gy/2)*2357);
            if(scatter>.77&&chip>.28)shade+=.9;
            else if(scatter<.16)shade-=.55;
          }
          if(chip>.95)shade+=.65;else if(chip<.08)shade-=.5;
          return stone[Math.max(0,Math.min(stone.length-1,Math.round(shade)))];
        };

        for(let sy=0;sy<P;sy++){
          let run=0,last='';
          for(let sx=0;sx<=P;sx++){
            let ink='';
            if(sx<P){
              const wx=px+sx,wy=py+sy,stone=rockInk(sx,sy);
              // Exposed cliff fronts have a broken scree apron instead of four ruler-straight slabs.
              const narrowX=!l&&!r,narrowY=!u&&!d;
              const verticalCuts=[rockEdgeCut(px,wy,1,narrowX),rockEdgeCut(px+7,wy,1,narrowX),
                rockEdgeCut(wx,py,2,narrowY),rockEdgeCut(wx,py+7,2,narrowY)];
              const cuts=[sx,7-sx,sy,7-sy], exposed=[!l,!r,!u,!d];
              const distance=cuts.map((v,i)=>exposed[i]?v-verticalCuts[i]:Infinity);
              let score=Infinity,side=-1;
              for(let i=0;i<4;i++)if(distance[i]<score){score=distance[i];side=i;}
              for(const [i,j] of edgeCorners){
                if(!exposed[i]||!exposed[j])continue;
                const narrow=narrowX||narrowY;
                const corner=(cuts[i]+cuts[j])*.88-
                  ((narrow?1.95:3.05)+rockEdgeCut(wx,wy,i,narrow)*.60);
                if(corner<score){score=corner;side=cuts[i]<cuts[j]?i:j;}
              }
              // Never let visual erosion erase the solid core of a
              // logically blocked rock tile, even at a very thin peninsula.
              const solidCore=Math.abs(sx-3.5)+Math.abs(sy-3.5)<=3;
              if(score<0&&solidCore)ink=stone[2];
              else if(score<0 && side!==-1){
                const t=adjacent[side],nx=x+(side===0?-1:side===1?1:0),ny=y+(side===2?-1:side===3?1:0);
                ink=score>-.65&&!S.isWater(t)&&((wx+wy*3)%9<2)?stone[3]:groundInk(t,nx,ny);
              }else ink=faceColor(stone,wx,wy,sx,sy,distance[3],distance[1],distance[2],distance[0]);
            }
            if(ink!==last){if(last)pixel(ctx,px+run,py+sy,sx-run,1,last);last=ink;run=sx;}
          }
        }
        return;
      }
      if(soft)terrainEcotone(ctx,x,y,type);
      if(soft)groundGrain(ctx,p,x,y,type,adjacent);
      if(soft&&!world.map.road[p])dryShoulder(ctx,x,y,type,adjacent);
      // Soft broken contact shadow, never a full rectangular border around
      // the mountain. Only real dry ground adjacent to actual rock is shaded;
      // no rock/ore sprite is painted into the walkable valley.
      if(!world.map.road[p]&&(adjacent[2]===T.rock||adjacent[0]===T.rock)){
        if(adjacent[2]===T.rock){
          const narrow=false;
          for(let sx=0;sx<P;sx++){
            const cut=rockEdgeCut(px+sx,py-1,2,narrow);
            if(cut<2.55&&S.hash(world.seed+(px+sx)*1213+py*709)>.23)
              pixel(ctx,px+sx,py,1,1,cut<.85?'#273b323c':'#30443724');
            if(cut<1.25&&S.hash(world.seed+(px+sx)*987+py*193)>.25)
              pixel(ctx,px+sx,py+1,1,1,'#30443720');
          }
        }
        if(adjacent[0]===T.rock){
          const narrow=false;
          for(let sy=0;sy<P;sy++){
            const cut=rockEdgeCut(px-1,py+sy,1,narrow);
            if(cut<2.55&&S.hash(world.seed+px*1213+(py+sy)*709)>.23)
              pixel(ctx,px,py+sy,1,1,cut<.85?'#293b3138':'#30443722');
            if(cut<1.25&&S.hash(world.seed+px*773+(py+sy)*1193)>.25)
              pixel(ctx,px+1,py+sy,1,1,'#3044371c');
          }
        }
      }
      const resource=world.map.resource[p], stocked=world.map.stock[p]>=.65;
      const surface=world.map.road[p]?ctx:details;
      const decoRoll=S.hash(world.seed+p*2791+17), decoSub=S.hash(world.seed+p*4127+83);
      if(type===T.forest) {
        if(roll>.46){
          const fx=px+1+Math.floor(decoSub*4),fy=py+1+Math.floor(decoRoll*4);
          pixel(surface,fx,fy,3,1,'#9b996054');pixel(surface,fx+1,fy+1,2,1,'#4258415a');
        }
        if(!resource && !world.map.road[p]){
          if(decoRoll<.075){
            // Forest floor fern tuft
            const fx=half(px+1.5+decoSub*3.5), fy=half(py+3+roll*2.5);
            pixel(surface,fx+1,fy,.5,2.5,'#2c5937');
            pixel(surface,fx,fy+.5,1.5,.5,'#49834b');pixel(surface,fx+1.5,fy,1,.5,'#76a85d');
            pixel(surface,fx-.5,fy+1,1.5,.5,'#609b52');pixel(surface,fx+1.5,fy+1,1.5,.5,'#4f8348');
            pixel(surface,fx+1,fy+1.5,2,.5,'#326a43');pixel(surface,fx,fy+2,2,.5,'#3b7341');
          }else if(decoRoll>.945){
            // Tiny forest mushroom
            const mx=half(px+2+decoSub*3), my=half(py+3.5+roll*1.5);
            pixel(surface,mx+.5,my+1.5,.5,1.5,'#ded4b5');
            pixel(surface,mx-.5,my+.5,2.5,1,decoSub>.45?'#a94637':'#aa7645');
            pixel(surface,mx,my,1.5,.5,decoSub>.45?'#e87958':'#e0b67d');
            pixel(surface,mx-.5,my+1.5,2.5,.5,'#6b5136');
            pixel(surface,mx+.5,my+.5,.5,.5,'#fff0d0');
          }
        }
      }else if(type===T.sand){
        if(roll>.62)pixel(surface,px+1+Math.floor(decoSub*3),py+1+Math.floor(decoRoll*5),2,1,'#e4c79466');
      }else if(roll>.82){
        // Sparse, low-contrast grass blades at randomized tile-internal offsets (no pegboard grid)
        const gx=half(px+1+decoSub*5), gy=half(py+1+decoRoll*5);
        pixel(surface,gx,gy+.5,.5,1.5,'#386c3c80');
        pixel(surface,gx+.5,gy+1,1,.5,'#679d5480');
        pixel(surface,gx+1,gy,.5,1.5,'#82ae5f88');
        if(decoSub>.45)pixel(surface,gx+1.5,gy+.5,.5,1,'#4d854680');
      }
      if(!resource && !world.map.road[p]){
        const nearWater=adjacent.some(other=>S.isWater(other));
        if(nearWater && (type===T.grass||type===T.meadow||type===T.sand||type===T.forest) && decoRoll<.24){
          // Coastal/riverbank reeds & water grass
          const rx=half(px+1.5+decoSub*3.5), ry=half(py+2+roll*2);
          pixel(surface,rx+.5,ry+1,.5,3,'#2b5e3c');
          pixel(surface,rx+1.5,ry+.5,.5,3.5,'#498e52');
          pixel(surface,rx+2.5,ry+1.5,.5,2.5,'#77a95c');
          pixel(surface,rx,ry+2,1,.5,'#61934e');pixel(surface,rx+2,ry+2.5,1,.5,'#8fbf6a');
          pixel(surface,rx+.5,ry+.5,.5,1,'#9a6d40');
          if(decoSub>.55)pixel(surface,rx+1.5,ry,.5,1,'#80552d');
        }else if((type===T.meadow && decoRoll<.15) || (type===T.grass && decoRoll<.065)){
          // Wildflower clusters (red / warm yellow / white)
          const fx=half(px+1+decoSub*3.5), fy=half(py+1.5+roll*3.5);
          const petal=decoSub<.34?'#d96559':decoSub<.68?'#ebc861':'#eee5ce';
          const flower=(x,y)=>{
            pixel(surface,x+.5,y+1,.5,1.5,'#32663a');
            pixel(surface,x,y+1.5,1,.5,'#659a50');
            pixel(surface,x+.5,y,.5,1.5,petal);
            pixel(surface,x,y+.5,1.5,.5,petal);
            pixel(surface,x+.5,y+.5,.5,.5,decoSub<.68?'#fff0a9':'#bda256');
          };
          flower(fx,fy);flower(fx+2,fy+.5);
        }
      }
      if(resource===S.RESOURCE.food){
        // A real shrub, not a repeated red marker. All shapes are confined
        // to the tile so dirty-tile repaint cannot leave orphan pixels.
        const kind=Math.floor(S.hash(world.seed+p*5987+331)*3);
        const flip=decoSub>.5;
        const bx=px+half((decoSub-.5)*1.2),by=py+half((decoRoll-.5)*.8);
        const m=(x,y,w,h,ink)=>pixel(ctx,bx+(flip?8-x-w:x),by+y,w,h,ink);
        const fine=(x,y,w,h,ink)=>pixel(surface,bx+(flip?8-x-w:x),by+y,w,h,ink);
        const ratio=world.map.stock[p]/Math.max(1,world.map.capacity[p]||16);
        const leaf=kind===0?['#223e2c','#3b663d','#56894a','#94b86a']:
          kind===1?['#254334','#3e7150','#5e985f','#9cc580']:['#32452c','#597940','#82a557','#b8c97c'];
        // Rounded leaf masses drawn as half-pixel rows (runs, not individual
        // pixels) keep the static terrain cache efficient. Clusters have
        // visible stems, open contours, and berries separate from the leaves.
        const rows=berryMasks[kind],top=6.5-rows.length*.5;
        m(1,6.5,6,1,'#1c342b65');
        m(3,5.5,.5,1.5,'#76523a');m(4.5,5.5,.5,1.5,'#604432');
        for(let row=0;row<rows.length;row++){
          const r=rows[row];
          for(let col=0;col<r.length;){
            let end=col+1;while(end<r.length&&r[end]===r[col])end++;
            const slot=Number(r[col])-1;
            if(slot>=0)m(1+col*.5,top+row*.5,(end-col)*.5,.5,leaf[slot]);
            col=end;
          }
        }
        // A picked-out leaf catches light even on a harvested bush.
        fine(2,top+1,.5,.5,leaf[3]);fine(5,top+1.5,.5,.5,leaf[3]);
        const spots=kind===0?[[2,4],[3.5,3],[5,4],[4,5.5],[5.5,5]]:
          kind===1?[[2,3.5],[4,3.5],[5.5,4],[3,5],[5,5.5]]:
          [[2.5,4],[4,3],[5.5,4],[3.5,5],[5,5.5]];
        if(stocked){
          const count=Math.max(1,Math.min(5,Math.ceil(ratio*5)));
          const colors=kind===1?['#492b4c','#a04b9c','#e6a7cf']:kind===2?
            ['#773c27','#d88c38','#ffd079']:['#6b2b32','#d64b4d','#ffc09b'];
          for(let i=0;i<count;i++){
            const [x,y]=spots[i];
            m(x,y+.5,1.5,.5,colors[0]);m(x+.5,y, .5,1.5,colors[0]);
            m(x+.5,y+.5,.5,.5,colors[1]);
            fine(x+.5,y,.5,.5,colors[2]);fine(x+1,y+.5,.5,.5,colors[1]);
          }
        }else{
          // Real empty stock leaves a living berry shrub, with no fake fruit.
          m(3.5,5.5,.5,1,'#745638');m(4.5,5,.5,.5,leaf[2]);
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
        const ink=tribeColor(tribe,world);
        if(capital){
          ctx.beginPath();ctx.moveTo(x,y-2.8);ctx.lineTo(x+2.8,y);ctx.lineTo(x,y+2.8);ctx.lineTo(x-2.8,y);ctx.closePath();
          ctx.lineWidth=.9;ctx.strokeStyle='#172628';ctx.fillStyle='#f1daa8';ctx.stroke();ctx.fill();
          pixel(ctx,half(x-.55),half(y-.55),1,1,ink);
        }else{
          circle(ctx,x,y,1.65,'#172628');
          circle(ctx,x,y,1.05,ink);
        }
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
      if(right>left && bottom>top){
        ctx.lineWidth=2;ctx.strokeStyle='#142629d9';ctx.strokeRect(left,top,right-left,bottom-top);
        ctx.lineWidth=.8;ctx.strokeStyle='#f3e5be';ctx.strokeRect(left,top,right-left,bottom-top);
      }
      const tracked=following && selected?.kind==='unit' ? S.personAt(world,selected.id) : null;
      if(tracked?.alive){
        const x=S.xOf(tracked.p)+.5,y=S.yOf(tracked.p)+.5;
        ctx.lineWidth=1.85;circle(ctx,x,y,2.8,'#172629',true);
        ctx.lineWidth=.85;circle(ctx,x,y,2.8,'#fff3c9',true);
        pixel(ctx,x-.5,y-.5,1,1,'#fff3c9');
      }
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
      terrainDetails=document.createElement('canvas');terrainDetails.width=terrain.width;terrainDetails.height=terrain.height;
      shore.clear();shoreBuckets.clear();
      const ctx=terrain.getContext('2d',{ alpha:false }),details=terrainDetails.getContext('2d');
      const tiles=world.map.tiles;
      for(let p=0;p<WIDTH*HEIGHT;p++)tile(ctx,p,details);
      paintMinimapTerrain();
      world.map.dirty?.clear();
      refreshShallowFish(true);
    }

    // Decorative fish origins follow actual shallow terrain, including
    // edits made by the player. Rank only if the existing 24-cap is reached
    // so a large map never fills the budget exclusively from its top rows.
    function refreshShallowFish(force=false){
      const map=world.map,tiles=map.tiles;
      if(!force&&fishTerrainRevision===map.revision)return;
      fishTerrainRevision=map.revision;
      const candidates=[];
      for(let y=2;y<HEIGHT-2;y+=3)for(let x=2;x<WIDTH-2;x+=3){
        const p=y*WIDTH+x;
        if(tiles[p]!==T.shallow)continue;
        const h=S.hash(world.seed+p*1609+53);
        if(h>.14)continue;
        let waterN=0;
        if(S.isWater(tiles[p-1]))waterN++;
        if(S.isWater(tiles[p+1]))waterN++;
        if(S.isWater(tiles[p-WIDTH]))waterN++;
        if(S.isWater(tiles[p+WIDTH]))waterN++;
        if(waterN>=3)candidates.push({p,x,y,h});
      }
      if(candidates.length>24)candidates.sort((a,b)=>S.hash(world.seed+a.p*1637+809)-S.hash(world.seed+b.p*1637+809)||a.p-b.p);
      shallowFish=candidates.slice(0,24).map(({p,x,y,h})=>({
        x:(x+.5)*P,y:(y+.5)*P,rx:3+h*24,ry:2+(S.hash(world.seed+p*2113)*4),
        speed:.45+S.hash(world.seed+p*3187)*.45,phase:S.hash(world.seed+p*4159)*Math.PI*2
      }));
    }

    function terrainUpdates(){
      if(!world.map.dirty?.size)return;
      courtCache.clear();houseRegions.clear();
      if(castTerrainChanged(world.map,world.map.dirty))castKey=null;
      const ctx=terrain.getContext('2d'),details=terrainDetails.getContext('2d');
      const repaint=new Set(world.map.dirty);
      for(const p of world.map.dirty){
        const x=S.xOf(p),y=S.yOf(p);
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
          const nx=x+dx,ny=y+dy;
          if(nx>=0&&nx<WIDTH&&ny>=0&&ny<HEIGHT)repaint.add(ny*WIDTH+nx);
        }
      }
      for(const p of repaint)tile(ctx,p,details);
      paintMinimapTerrain(world.map.dirty);
      refreshShallowFish();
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
    function zoom(factor,point={x:viewport.width/2,y:viewport.height/2},anchor=point){
      const before=atScreen(anchor.x,anchor.y);
      camera.scale=Math.min(38,Math.max(camera.fit*.82,camera.scale*factor));
      const after=atScreen(point.x,point.y);
      camera.x+=before.x-after.x;camera.y+=before.y-after.y;clampCamera();
    }
    function focus(p,zoomIn=true){if(p<0)return;camera.x=S.xOf(p)+.5;camera.y=S.yOf(p)+.5;if(zoomIn)camera.scale=Math.max(camera.scale,Math.min(15,camera.fit*2.8));}
    // The inspected building must remain visible in the unobstructed part of
    // the map, including phone portrait layouts where the panel is below it.
    function clearInspectorAtCenter(){
      const panel=document.getElementById('inspector');
      if(!panel||panel.hidden)return;
      const rect=canvas.getBoundingClientRect(),side=panel.getBoundingClientRect();
      if(side.width>rect.width*.62&&side.top>rect.top+105&&side.top<rect.bottom-40){
        const free=side.top-rect.top,desired=Math.min(free-40,Math.max(100,free*.56));
        camera.y+=(rect.height/2-desired)/camera.scale;
      }else if(side.left>rect.left+105&&side.left<rect.right-40&&side.top<rect.top+rect.height/2&&side.bottom>rect.top+rect.height/2){
        const free=side.left-rect.left,desired=free*.52;
        camera.x+=(rect.width/2-desired)/camera.scale;
      }
      clampCamera();
    }
    function focusVisible(p){focus(p);clearInspectorAtCenter();}
    function setWorld(next){
      if(world!==next){granaryClock=0;granarySeen=new WeakMap();}
      granaryLast=null;
      spiritVisualClock=0;spiritVisualLast=null;lineBreakFx.clear();lineBreakSeen=new WeakSet();
      impactFx.clear();impactSeen=new WeakSet();contactImpactFx.clear();contactImpactSeen=new WeakSet();contactImpactCaptured=new WeakSet();footworkFx.clear();footworkSeen=new WeakSet();
      courtCache.clear();houseRegions.clear();castKey=null;castMap=null;castTerrain.clear();courtTick=-1;
      world=next;gateVisualStates.clear();regimentFlagSeen=world.eventSequence??0;regimentFlags.clear();B.updateZones(world);paintTerrain();borders=null;ownership=null;borderRevision='';visibleResidents={world:null,poses:new Map(),indoors:new Map()};
      deliveryVisuals.clear();deliveryClock=0;deliveryLast=null;deliverySeen=new WeakSet(S.settlementSim.recentDeliveryItems(world));
      // Saved previous/p is the last observed state, not a new departure.
      wakes=new WeakMap();wakeSeen=new WeakMap();
      for(const boat of world.boats)wakeSeen.set(boat,{tick:world.tick,p:boat.p,previous:boat.previous??boat.p});
      felling.clear();bubbles=new WeakMap();fireActionSeen=new WeakSet();fireActionFx.clear();careActionSeen=new WeakSet();careActionFx.clear();sceneVisualMs=0;sceneVisualLast=null;sceneVisualRunning=false;smoothPos.clear();visibleAnimals.clear();visibleBoats.clear();visibleMooredBadges.length=0;visibleRecruits.clear();visibleRaiders.clear();visibleTrees.length=0;visibleStructures=[];visiblePaintOrder={unit:new Map(),animal:new Map(),boat:new Map(),recruit:new Map(),raider:new Map()};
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
      // Near-view borders are a thin overlay, not a wall that covers the coast.
      // Keep a bounded two-style cache key; never rebuild merely for each zoom step.
      const close=camera.scale>=18 && layer!=='diplomacy';
      const revision=(world.zoneRevision??0)+':'+(world.map.revision??0)+':'+world.camps.length+':'+layer+':'+diploSig+':'+close;
      if(borders && borderRevision===revision)return;
      borderRevision=revision;
      borders=document.createElement('canvas');borders.width=WIDTH*P;borders.height=HEIGHT*P;
      const ctx=borders.getContext('2d'), sums=new Map();
      const cityLayer=layer==='city';
      const innerInk=close?'rgba(255,248,220,.6)':cityLayer?'rgba(255,248,220,.78)':'rgba(248,242,216,.52)';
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
          ctx.globalAlpha=layer==='diplomacy'?(id===focus?.24:.2):close?(cityLayer?.09:.075):cityLayer?.17:.14;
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
              if(close)pixel(ctx,px+P-1,py,1,P,innerInk);
              else{pixel(ctx,px+P-1,py,1,P,innerShadow);pixel(ctx,px+P-2,py,1,P,innerInk);}
            }
            if(y+1<HEIGHT && ownerRealm[p+WIDTH]===id && ownerCamp[p+WIDTH] && ownerCamp[p+WIDTH]!==campId && (x&1)===0){
              if(close)pixel(ctx,px,py+P-1,P,1,innerInk);
              else{pixel(ctx,px,py+P-1,P,1,innerShadow);pixel(ctx,px,py+P-2,P,1,innerInk);}
            }
          }
        }
      }
      // 3. Outer kingdom borders hugging exact land/coastline tile edges
      // 3a. Dark outer contour
      ctx.globalAlpha=close?.68:.96;
      for(let y=0;y<HEIGHT;y++){
        const row=y*WIDTH, py=y*P;
        for(let x=0;x<WIDTH;x++){
          const p=row+x, id=ownerRealm[p];
          if(!id)continue;
          const px=x*P;
          if(close){
            // Keep the dark keyline on owned land instead of concealing the neighbor's shore.
            if(x===0||ownerRealm[p-1]!==id)pixel(ctx,px,py,2,P,'#081620ae');
            if(x===WIDTH-1||ownerRealm[p+1]!==id)pixel(ctx,px+P-2,py,2,P,'#081620ae');
            if(y===0||ownerRealm[p-WIDTH]!==id)pixel(ctx,px,py,P,2,'#081620ae');
            if(y===HEIGHT-1||ownerRealm[p+WIDTH]!==id)pixel(ctx,px,py+P-2,P,2,'#081620ae');
          }else{
            if(x===0 || ownerRealm[p-1]!==id) pixel(ctx,px-1,py-1,3.5,P+2,'#081620e0');
            if(x===WIDTH-1 || ownerRealm[p+1]!==id) pixel(ctx,px+P-2.5,py-1,3.5,P+2,'#081620e0');
            if(y===0 || ownerRealm[p-WIDTH]!==id) pixel(ctx,px-1,py-1,P+2,3.5,'#081620e0');
            if(y===HEIGHT-1 || ownerRealm[p+WIDTH]!==id) pixel(ctx,px-1,py+P-2.5,P+2,3.5,'#081620e0');
          }
        }
      }
      // 3b. Vivid kingdom color solid line + inner highlight
      ctx.globalAlpha=close?.92:.96;
      for(let y=0;y<HEIGHT;y++){
        const row=y*WIDTH, py=y*P;
        for(let x=0;x<WIDTH;x++){
          const p=row+x, id=ownerRealm[p];
          if(!id)continue;
          const px=x*P, color=colorOf.get(id);
          if(x===0 || ownerRealm[p-1]!==id){
            pixel(ctx,px,py,close?1:2,P,color);
            if(!close)pixel(ctx,px+2,py,1,P,'rgba(255,255,255,.34)');
          }
          if(x===WIDTH-1 || ownerRealm[p+1]!==id){
            pixel(ctx,px+P-(close?1:2),py,close?1:2,P,color);
            if(!close)pixel(ctx,px+P-3,py,1,P,'rgba(255,255,255,.34)');
          }
          if(y===0 || ownerRealm[p-WIDTH]!==id){
            pixel(ctx,px,py,P,close?1:2,color);
            if(!close)pixel(ctx,px,py+2,P,1,'rgba(255,255,255,.34)');
          }
          if(y===HEIGHT-1 || ownerRealm[p+WIDTH]!==id){
            pixel(ctx,px,py+P-(close?1:2),P,close?1:2,color);
            if(!close)pixel(ctx,px,py+P-3,P,1,'rgba(255,255,255,.34)');
          }
        }
      }
      ctx.globalAlpha=1;
      const realmPops=new Map();
      for(const camp of world.camps)if(camp.formed){
        realmPops.set(camp.tribe,(realmPops.get(camp.tribe)??0)+S.members(world,camp).length);
      }
      // A territory's arithmetic center may be in the sea or another realm.
      // Only for those invalid centers, find the closest owned land, preferring
      // the capital district. Run on territory-cache rebuild, never each frame.
      const detached=new Map();
      for(const [id,group] of sums){
        const x=group.x/group.count,y=group.y/group.count;
        if(ownerRealm[Math.floor(y)*WIDTH+Math.floor(x)]!==id){
          detached.set(id,{x,y,seat:world.tribes[id]?.seat,any:-1,capital:-1,anyD:Infinity,capitalD:Infinity});
        }
      }
      if(detached.size)for(let p=0;p<ownerRealm.length;p++){
        const a=detached.get(ownerRealm[p]);if(!a)continue;
        const x=p%WIDTH+.5,y=Math.floor(p/WIDTH)+.5,d=(x-a.x)**2+(y-a.y)**2;
        if(d<a.anyD){a.any=p;a.anyD=d;}
        if(ownerCamp[p]===a.seat && d<a.capitalD){a.capital=p;a.capitalD=d;}
      }
      kingdomLabels=[];
      for(const [id,group] of sums){
        if((realmPops.get(id)??0)<=0) continue;
        const camp=S.reportCamp(world,world.tribes[id]?.seat)??world.camps.find(item=>item.tribe===id);
        const color=colorOf.get(id);
        const a=detached.get(id), anchor=a?(a.capital>=0?a.capital:a.any):-1;
        const x=anchor>=0?anchor%WIDTH+.5:group.x/group.count;
        const y=anchor>=0?Math.floor(anchor/WIDTH)+.5:group.y/group.count;
        kingdomLabels.push({ tribeId:id,x,y,text:camp ? root.ShanheKingdoms.name(world,id)+'国':'王国',pop:realmPops.get(id)??0,flag:true,color,camp });
      }
    }

    // Visual brush strokes share one rain sheet, including successive strokes of a drag.
    function collectRain(now){
      let rain=null;
      for(const e of skyEffects??[]){
        if(e.type!=='rain')continue;
        const age=(now-e.at)/760;
        if(age<0||age>=1)continue;
        const amount=Math.sin(Math.PI*age);
        if(!rain)rain=new Map();
        for(const p of e.cells){
          const old=rain.get(p);
          if(!old || amount>old.amount)rain.set(p,{age,amount});
        }
      }
      return rain;
    }
    function rainDrop(p,age,i){
      const still=reducedMotion.matches;
      const offset=S.hash(p*977+i*793+31);
      return {phase:still?offset:(offset+age*2.9)%1,
        x:2.5+half(S.hash(p*593+i*601+51)*3),
        y:2+half(S.hash(p*211+i*587+9)*4)};
    }
    function weatherFloor(ctx,rain,within){
      if(!rain)return;
      ctx.save();
      for(const [p,{age,amount}] of rain){
        const gx=S.xOf(p),gy=S.yOf(p);
        if(!within(gx,gy))continue;
        const x=gx*P,y=gy*P,water=S.isWater(world.map.tiles[p]);
        if(!water){
          const l=gx===0||!rain.has(p-1),r=gx===WIDTH-1||!rain.has(p+1);
          const u=gy===0||!rain.has(p-WIDTH),d=gy===HEIGHT-1||!rain.has(p+WIDTH);
          if(!(l||r||u||d)){
            ctx.globalAlpha=.18*amount;pixel(ctx,x,y,P,P,'#365b68');
          }else for(let j=0;j<P;j+=2)for(let i=0;i<P;i+=2){
            const dist=Math.min(l?i+1:P,r?P-i-1:P,u?j+1:P,d?P-j-1:P);
            ctx.globalAlpha=.18*amount*Math.min(1,dist/5)*(.85+.15*S.hash(p*23+i*71+j*89));
            pixel(ctx,x+i,y+j,2,2,'#365b68');
          }
        }
        const drop=rainDrop(p,age,0),hit=(drop.phase-.71)/.29;
        if(hit<0)continue;
        const atX=x+drop.x,atY=y+drop.y;
        ctx.globalAlpha=amount*(1-hit)*(water?.85:.66);
        if(water){
          const reach=half(.75+hit*1.65);
          pixel(ctx,half(atX-reach+.5),atY-.5,reach*2-1,.5,'#d1eee7');
          pixel(ctx,half(atX-reach),atY,.5,.5,'#99c9c7');
          pixel(ctx,half(atX+reach-.5),atY,.5,.5,'#9bd6d7');
          pixel(ctx,half(atX-reach+.5),atY+.5,reach*2-1,.5,'#88c0c9');
        }else{
          const reb=half(1.75*Math.sin(Math.PI*hit));
          pixel(ctx,atX,atY,.5,.5,'#b4d1bd');
          pixel(ctx,atX-.5-reb,atY-.5-reb,.5,.5,'#c3e7da');
          if(hit<.58)pixel(ctx,atX+1+reb,atY-.5-reb,.5,.5,'#8ebdb9');
        }
      }
      ctx.restore();
    }

    const fireTongues=[
      [[-3,0,6],[-3,-1,6],[-3,-2,7],[-2.5,-3,6],[-2,-4,5],[-1.5,-5,3.5],[-1,-6,2.5],[-1,-7,1.5],[-.5,-8,1]],
      [[-3,0,6],[-3.5,-1,7],[-3.5,-2,7],[-3,-3,6.5],[-3,-4,5.5],[-2.5,-5,5],[-2.5,-6,2],[-2,-7,1.5],[-2.5,-8,1]],
      [[-3,0,6],[-3,-1,6.5],[-3,-2,7],[-2,-3,6],[-2,-4,5.5],[0,-5,3],[.5,-6,2.5],[1,-7,2],[1.5,-8,1]]
    ];
    // A shared tiny ground atlas is indexed only by the real four-neighbour
    // fire mask and a stable texture variant. One composited draw per burning
    // cell; connected fires join on their true edges, dry tiles stay untouched.
    const fireGroundArt=new Map();
    function fireGroundSprite(mask,variant){
      const key=mask*3+variant;
      if(fireGroundArt.has(key))return fireGroundArt.get(key);
      const out=document.createElement('canvas');out.width=out.height=P;const g=out.getContext('2d');
      for(let sy=0;sy<P;sy++)for(let sx=0;sx<P;sx++){
        const edge=Math.min(mask&1?P:sx,mask&2?P:7-sx,mask&4?P:sy,mask&8?P:7-sy);
        const grain=S.hash(variant*419+sx*131+sy*271);
        if(edge===0&&grain<.66)continue;
        const ink=edge===0?'#ad543738':edge===1?(grain>.83?'#cf77456f':'#76432b59'):
          grain>.91?'#b4623973':grain>.54?'#71392580':'#4b30277b';
        pixel(g,sx,sy,1,1,ink);
      }
      fireGroundArt.set(key,out);return out;
    }
    function fireFloor(ctx,p,neighbors){
      const f=world.map.fire;if(!f?.[p])return;
      const [l,r,u,d]=neighbors(p),mask=Number(Boolean(f[l]))|Number(Boolean(f[r]))<<1|
        Number(Boolean(f[u]))<<2|Number(Boolean(f[d]))<<3;
      const variant=Math.floor(S.hash(world.seed+p*1973)*3);
      ctx.drawImage(fireGroundSprite(mask,variant),S.xOf(p)*P,S.yOf(p)*P,P,P);
    }

    function fireBody(m,shape,lift){
      // Paint continuous nested flame planes instead of a separate bright
      // stripe on every horizontal row. Low fuel compresses the same pointed
      // silhouette, so the dying fire does not become a flat-topped box.
      const shrink=1-lift*.16;
      for(const [a,b,w] of shape){
        const row=half(b*shrink),center=a+w/2;
        m(a,row,w,1,b<-4?'#d8492f':'#b8402a');
        if(w>=2.5)m(a+.5,row,w-1,1,'#f07d34');
        if(b>=-5&&b<=-1&&w>=3){
          const warm=half(Math.min(w-1.5,Math.max(.5,(b+6)*.6)));
          m(half(center-warm/2),row,warm,1,'#ffce53');
        }
        if(b>=-2&&b<=-1&&w>=4)m(half(center-.5),row,1,1,'#ffec99');
      }
      m(-3.5,.5,6.5,.5,'#57382b');
    }
    const distantFireArt=new Map();
    function distantFireSprite(shape,lift,mirror){
      const key=fireTongues.indexOf(shape)*4+lift+Number(mirror);
      if(distantFireArt.has(key))return distantFireArt.get(key);
      const sprite=document.createElement('canvas');
      sprite.width=16;sprite.height=20;
      const g=sprite.getContext('2d');
      // 2x atlas retains the existing half-pixel outlines; 12 variants maximum.
      g.scale(2,2);
      fireBody((a,b,w,h,c)=>pixel(g,4+(mirror?-a-w:a),9+b,w,h,c),shape,lift);
      distantFireArt.set(key,sprite);
      return sprite;
    }
    function wildfire(ctx,p,now){
      const x=S.xOf(p)*P+4,y=(S.yOf(p)+1)*P-1;
      const t=reducedMotion.matches?250:now;
      const shape=fireTongues[(Math.floor((t+p%17*31)/115)+p)%3];
      const mirror=S.hash(p*573)>.53;
      const fuel=world.map.fire[p];
      const lift=fuel<5?2:0;
      const m=(a,b,w,h,c)=>pixel(ctx,x+(mirror?-a-w:a),y+b,w,h,c);
      // At world overview scale the same flame frames can be composited in one draw.
      // Smoke, embers, ground, animation timing and close-up rendering stay unchanged.
      if(camera.scale<=4.5)ctx.drawImage(distantFireSprite(shape,lift,mirror),x-4,y-9,8,10);
      else fireBody(m,shape,lift);
      if(S.hash(p*217)>.38){
        // A restrained soot plume, not the pale thin smoke of a hearth.
        ctx.save();
        for(let i=0;i<3;i++){
          const life=((t+p%41*61+i*410)%1230)/1230;
          const px=half(1+life*7),py=half(-8-life*18),w=half(2+life*5);
          ctx.globalAlpha=(1-life)*.49;
          m(px,py,w,2.5,'#463b35');
          m(px+.5,py-.5,w-1,1.5,'#857568');
          m(px-1,py+.5,2,1.5,'#6d5950');
        }
        ctx.globalAlpha=.85;
        const ember=((t+p%29*39)%720)/720;
        m(half(1+ember*5),half(-4-10*ember),.5,.5,'#ffcf6e');
        ctx.restore();
      }
    }

    function weatherAir(ctx,now,within,rain){
      if(rain){
        ctx.save();
        for(const [p,{age,amount}] of rain){
          const gx=S.xOf(p),gy=S.yOf(p);
          if(!within(gx,gy))continue;
          for(let i=0,n=S.hash(p*513+209)>.54?2:1;i<n;i++){
            const drop=rainDrop(p,age,i);
            if(drop.phase>=.71)continue;
            const fall=drop.phase/.71;
            const x=half(gx*P+drop.x+2*(1-fall)),y=half(gy*P+drop.y-16*(1-fall));
            ctx.globalAlpha=amount*(.25+.5*fall);
            pixel(ctx,x,y-1.5,.5,2,'#8bb9c8');
            pixel(ctx,x-.5,y,.5,1.5,'#c4e7eb');
          }
        }
        ctx.restore();
      }
      for(const e of skyEffects??[]){
        if(e.type==='rain')continue;
        const age=(now-e.at)/520;
        if(age<0||age>=1)continue;
        ctx.save();
        {
          const x=(S.xOf(e.p)+.5)*P,y=(S.yOf(e.p)+.5)*P;
          const r=e.size*P*.55*(.58+age*.42);
          if(e.type==='thunder'){
            ctx.globalAlpha=(1-age)*.85;
            const jag=[[17,-65],[9,-48],[12,-46],[2,-25],[5,-24],[-3,-10],[0,0]];
            if(age<.64){
              ctx.lineJoin='miter';
              for(const [width,ink] of [[3.5,'#6079b185'],[1.5,'#d3f5ff'],[.5,'#ffffff']]){
                ctx.beginPath();jag.forEach(([u,v],i)=>i?ctx.lineTo(x+u,y+v):ctx.moveTo(x+u,y+v));
                ctx.lineWidth=width;ctx.strokeStyle=ink;ctx.stroke();
              }
            }
            for(let i=0;i<8;i++){
              const a=i*Math.PI/4,dist=r*(.5+(i%3)*.17);
              pixel(ctx,half(x+Math.cos(a)*dist),half(y+Math.sin(a)*dist*.58),1,.5,'#b6e5f4');
            }
          }else{
            ctx.globalAlpha=(1-age)*.62;
            ctx.lineWidth=1;circle(ctx,x,y,r,'#ffe484',true);
            ctx.lineWidth=.5;circle(ctx,x,y,r*.64,'#fff8cf',true);
          }
        }
        ctx.restore();
      }
    }

    // The same cached pixel sprite used by the depth-sorted renderer is
    // sampled lazily when clicked. Never read alpha during a normal frame.
    // The record includes actual strike-shake offset and transparent aperture.
    function treeHit(point,record=false){
      const x=point.x*P,y=point.y*P;
      const inside=(focus,r,bands)=>bands.some(([start,end,offset])=>
        y>=focus.y+start&&y<focus.y+end&&x>=focus.x-r-(focus.extraX??0)+offset&&x<focus.x+r+(focus.extraX??0)-offset);
      for(let i=visibleTrees.length-1;i>=0;i--){
        const hit=visibleTrees[i],{p,stage,sprite,focus}=hit;
        const ix=Math.floor(x-hit.x),iy=Math.floor(y-hit.y);
        if(ix<0||iy<0||ix>=sprite.width||iy>=sprite.height)continue;
        if(treeStage(p)!==stage||root.ShanheObservation.resourceAt(world,p)?.type!=='wood')continue;
        if(focus&&inside(focus,4,apertureInside))continue;
        let alpha=treeHitAlpha.get(sprite);
        if(!alpha){
          const rgba=sprite.getContext('2d').getImageData(0,0,sprite.width,sprite.height).data;
          alpha=new Uint8Array(sprite.width*sprite.height);
          for(let j=0;j<alpha.length;j++)alpha[j]=rgba[j*4+3];
          treeHitAlpha.set(sprite,alpha);
        }
        const opacity=focus&&inside(focus,5,apertureOutside)?.63:1;
        if(alpha[iy*sprite.width+ix]*opacity>=128)return record?{p,order:hit.order}:p;
      }
      return null;
    }

    // The frontmost actual tree sprite is considered before terrain resources.
    // Empty pixels, forest floor, detached shadows and decorations do not hit.
    function pickResource(px,py){
      if(camera.scale<8)return null;
      const hit=atScreen(px,py),tree=treeHit(hit);
      if(tree!=null)return tree;
      const cx=Math.floor(hit.x),cy=Math.floor(hit.y),x=hit.x*P,y=hit.y*P;
      const O=root.ShanheObservation, hits=[];
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const tx=cx+dx,ty=cy+dy;if(tx<0||ty<0||tx>=WIDTH||ty>=HEIGHT)continue;
        const p=S.index(tx,ty),d=O.resourceAt(world,p);
        if(!d)continue;
        const mineral=d.type;
        let picked=false;
        if(Object.hasOwn(oreVariants,mineral)){
          const g=oreGeometry(p,mineral),q=Math.floor((x-g.x)*2),r=Math.floor((y-g.y)*2);
          const col=g.flip?g.width-1-q:q;
          picked=q>=0&&q<g.width&&r>=0&&r<g.height&&col>=0&&col<g.rows[r].length&&g.rows[r][col]!=='.';
        }else if(mineral==='food'){
          const kind=Math.floor(S.hash(world.seed+p*5987+331)*3),r=S.hash(world.seed+p*2791+17),sub=S.hash(world.seed+p*4127+83),flip=sub>.5;
          const bx=tx*P+half((sub-.5)*1.2),by=ty*P+half((r-.5)*.8),rows=berryMasks[kind],top=6.5-rows.length*.5;
          const vx=flip?8-(x-bx):x-bx,co=Math.floor((vx-1)*2),row=Math.floor((y-by-top)*2);
          picked=row>=0&&row<rows.length&&co>=0&&co<12&&rows[row][co]!=='.';
        }
        if(picked)hits.push({p,d:Math.hypot(x-(tx+.5)*P,y-(ty+.6)*P)});
      }
      return hits.sort((a,b)=>a.d-b.d||a.p-b.p)[0]?.p??null;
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
      if(camera.scale>=8){
        const x=point.x*P,y=point.y*P;
        let target=null,best=Infinity;
        const precise=camera.scale>=18,living=new Set(world.animals);
        // Hit-test the actual painted silhouette, including a deer's antlers or a wolf's tail.
        // A precise hit beats a tiny accessibility margin; never select a corpse or its shadow.
        for(const pose of visibleAnimals.values()){
          if(!living.has(pose.a)||pose.a.hp<=0||!pose.hitRects?.length)continue;
          let gap=Infinity;
          for(const [l,t,r,b] of pose.hitRects)
            gap=Math.min(gap,Math.hypot(Math.max(l-x,0,x-r),Math.max(t-y,0,y-b)));
          const top=precise?(visiblePaintOrder.animal.get(pose.a.id)??-1):(pose.y);
          const old=target?(precise?(visiblePaintOrder.animal.get(target.a.id)??-1):target.y):-Infinity;
          if(gap<=(precise?0:.5) && (gap<best || gap===best && top>=old)){target=pose;best=gap;}
        }
        return target?.a??null;
      }
      let best=Math.max(.55,7/camera.scale),animal=null;
      for(const {a,x,y} of visibleAnimals.values()){
        const gap=Math.hypot(point.x-x,point.y-y+.16);
        if(world.animals.includes(a)&&a.hp>0 && gap<best){best=gap;animal=a;}
      }
      return animal;
    }

    function pickFrontTree(px,py){
      return camera.scale>=18?treeHit(atScreen(px,py),true):null;
    }
    function pickFrontMountain(px,py){
      if(camera.scale<18)return null;
      const point=atScreen(px,py),wx=point.x*P,wy=point.y*P;
      for(let i=visibleMountains.length-1;i>=0;i--){
        const {peak,order,focus}=visibleMountains[i],art=peak.art;
        if(world.map.tiles[peak.p]!==T.rock||!art)continue;
        const x=Math.floor(wx-art.l),y=Math.floor(wy-art.t),w=art.canvas.width,h=art.canvas.height;
        if(x<0||y<0||x>=w||y>=h)continue;
        if(!art.hit)art.hit=art.canvas.getContext('2d').getImageData(0,0,w,h).data;
        const inside=(radius,bands)=>focus&&bands.some(([start,end,offset])=>
          wy>=focus.y+start&&wy<focus.y+end&&
          wx>=focus.x-radius-(focus.extraX??0)+offset&&wx<focus.x+radius+(focus.extraX??0)-offset);
        if(inside(4,apertureInside))continue;
        const opacity=inside(5,apertureOutside)?.63:1;
        if(art.hit[(y*w+x)*4+3]*opacity>=(opacity<1?128:200))return {p:peak.p,order};
      }
      return null;
    }
    function pickFrontEntity(unit,animal,boat,tree=null,mountain=null,recruit=null,raider=null){
      // At near zoom all three entities already have real silhouette hits.
      // Respect actual sorted paint order instead of hard-wiring animals
      // above people or a vessel above a nearer swimmer.
      if(camera.scale<18)return null;
      let chosen=null,depth=-Infinity;
      for(const [kind,entity] of [['unit',unit],['animal',animal],['boat',boat],['recruit',recruit],['raider',raider]]){
        if(!entity)continue;
        const order=visiblePaintOrder[kind].get(entity.id)??-1;
        if(order>depth){depth=order;chosen={kind,id:entity.id};}
      }
      if(tree && tree.order>depth){depth=tree.order;chosen={kind:'resource',id:tree.p};}
      if(mountain&&mountain.order>depth)chosen={kind:'mountain',id:mountain.p};
      return chosen;
    }
    function pickStructure(px,py,unit=null,animal=null,boat=null,tree=null,mountain=null,recruit=null,raider=null){
      if(camera.scale<8)return null;
      const point=atScreen(px,py),x=point.x*P,y=point.y*P;
      const front=Math.max(visiblePaintOrder.unit.get(unit?.id)??-1,
        visiblePaintOrder.animal.get(animal?.id)??-1,visiblePaintOrder.boat.get(boat?.id)??-1,visiblePaintOrder.recruit.get(recruit?.id)??-1,visiblePaintOrder.raider.get(raider?.id)??-1,tree?.order??-1,mountain?.order??-1);
      // Sample a small alpha mask on demand, never at every frame or for every
      // map tile. The same sprite renderer supplies roofs, piers and scaffolds.
      for(let i=visibleStructures.length-1;i>=0;i--){
        const record=visibleStructures[i],{entry}=record,p=entry.p;
        if(record.order<front)break;
        const bx=S.xOf(p)*P,by=S.yOf(p)*P,dx=x-bx,dy=y-by;
        if(dx< -34||dx>42||dy< -38||dy>42)continue;
        const current=root.ShanheObservation.structureAt(world,p);
        if(!current)continue;
        // Match the aperture that was actually drawn for a followed actor,
        // not a freshly guessed focus. The inner 27%-opaque area passes clicks
        // through; outer 63% retains the same threshold as a tree aperture.
        const focus=record.focus;
        const inside=(r,bands)=>focus&&bands.some(([start,end,offset])=>
          y>=focus.y+start&&y<focus.y+end&&x>=focus.x-r-(focus.extraX??0)+offset&&x<focus.x+r+(focus.extraX??0)-offset);
        if(inside(4,apertureInside))continue;
        const outer=inside(5,apertureOutside);
        if(entry.kind==='project'&&current.building!==entry.project)continue;
        if(entry.kind==='building'&&current.kind!=='project'&&current.building!==entry.original)continue;
        if(!structureMask){
          structureMask=document.createElement('canvas');structureMask.width=160;structureMask.height=160;
        }
        const m=structureMask.getContext('2d',{willReadFrequently:true});
        m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,160,160);m.imageSmoothingEnabled=false;
        const ox=bx-36,oy=by-38;
        m.setTransform(2,0,0,2,-ox*2,-oy*2);
        if(entry.kind==='project')drawProject(m,entry.project,null,record.now,entry.delivered);
        else shapeBuilding(m,entry.building,entry.color,record.now,record.fieldTiles,record.occupied,record.operation,entry.mark,true);
        const ix=Math.floor((x-ox)*2),iy=Math.floor((y-oy)*2);
        if(ix>=0&&iy>=0&&ix<160&&iy<160){
          const alpha=m.getImageData(ix,iy,1,1).data[3];
          if(outer?alpha*.63>=128:alpha>=200)return p;
        }
      }
      return null;
    }

    function boatPixelAt(pose,wx,wy){
      // Build a small transparent sprite mask only on the first click/query
      // for this rendered pose. No canvas readbacks during normal animation.
      const {boat,x,y,origin,color,now,army,returning,count,newMerchant}=pose;
      const sx=x*P,sy=y*P,ox=Math.floor(sx)-24,oy=Math.floor(sy)-24;
      const ix=Math.floor((wx-ox)*2),iy=Math.floor((wy-oy)*2);
      if(ix<0||iy<0||ix>=96||iy>=96)return false;
      if(!pose.maskData){
        if(!boatMask){boatMask=document.createElement('canvas');boatMask.width=96;boatMask.height=96;}
        const m=boatMask.getContext('2d',{willReadFrequently:true});
        m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,96,96);m.imageSmoothingEnabled=false;
        m.setTransform(2,0,0,2,-ox*2,-oy*2);
        paintBoatBody(m,sx,sy,boat,origin,color,now,army,returning,count,newMerchant);
        pose.maskData=m.getImageData(0,0,96,96).data;
      }
      return pose.maskData[(iy*96+ix)*4+3]>=200;
    }
    function pickMooredBadge(px,py){
      const badge=visibleMooredBadges.find(b=>px>=b.x&&px<=b.x+b.w&&py>=b.y&&py<=b.y+b.h);
      if(!badge)return null;
      const group=world.boats.filter(b=>b.p===badge.p&&root.ShanheObservation.mooredBoat(world,b));
      if(group.length!==badge.count||group.length<2)return null;
      return group.filter(b=>visibleBoats.has(b.id)).sort((a,b)=>(visiblePaintOrder.boat.get(b.id)??-1)-(visiblePaintOrder.boat.get(a.id)??-1))[0]??null;
    }

    function pickBoat(px,py){
      const point=atScreen(px,py);
      let chosen=null,best=Infinity;
      const living=new Set(world.boats);
      if(camera.scale>=8){
        // Frontmost real opaque boat pixel wins, preserving depth order.
        let order=-1;
        for(const pose of visibleBoats.values()){
          const {boat}=pose;
          if(!living.has(boat)||boat.hp<=0||pose.stage!==boat.stage||pose.at!==boat.p||
             pose.previous!==boat.previous||pose.catch!==boat.catch||pose.cargo!==boat.cargo?.amount||
             pose.renderSpeed!==speed)continue;
          const dx=(point.x-pose.x)*P,dy=(point.y-pose.y)*P;
          if(dx< -18||dx>18||dy< -19||dy>9)continue;
          const front=visiblePaintOrder.boat.get(boat.id)??-1;
          if(front>=order&&boatPixelAt(pose,point.x*P,point.y*P)){chosen=pose;order=front;}
        }
        return chosen?.boat??null;
      }
      for(const pose of visibleBoats.values()){
        if(!living.has(pose.boat)||pose.boat.hp<=0)continue;
        const x=(point.x-pose.x)*P,y=(point.y-pose.y)*P;
        let gap=Infinity;
        for(const [l,t,r,b] of pose.rects)gap=Math.min(gap,Math.hypot(Math.max(l-x,0,x-r),Math.max(t-y,0,y-b)));
        const margin=camera.scale<8?Math.min(3,8/camera.scale):.6;
        if(gap<=margin&&(gap<best||gap===best&&(!chosen||pose.y>chosen.y||pose.y===chosen.y&&
          (visiblePaintOrder.boat.get(pose.boat.id)??-1)>=(visiblePaintOrder.boat.get(chosen.boat.id)??-1)))){best=gap;chosen=pose;}
      }
      return chosen?.boat??null;
    }

    function residentPixelAt(record,wx,wy){
      const {px,py,color,options}=record,ox=Math.floor(px)-16,oy=Math.floor(py)-16;
      const ix=Math.floor((wx-ox)*2),iy=Math.floor((wy-oy)*2);
      if(ix<0||iy<0||ix>=64||iy>=64)return false;
      if(!record.maskData){
        if(!residentMask){residentMask=document.createElement('canvas');residentMask.width=64;residentMask.height=64;}
        const m=residentMask.getContext('2d',{willReadFrequently:true});
        m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,64,64);m.imageSmoothingEnabled=false;
        m.setTransform(2,0,0,2,-ox*2,-oy*2);
        drawResident(m,px,py,color,{...options,shadow:false,pickMask:true});
        record.maskData=m.getImageData(0,0,64,64).data;
      }
      return record.maskData[(iy*64+ix)*4+3]>=200;
    }
    function pickRaider(px,py){
      const point=atScreen(px,py),wx=point.x*P,wy=point.y*P;
      let target=null,depth=-1,best=Math.max(.57,8/camera.scale);
      for(const [key,record] of visibleRaiders){
        const dx=wx-record.px,dy=wy-record.py;
        if(camera.scale>=8&&(dx< -9||dx>17||dy< -8||dy>13||!residentPixelAt(record,wx,wy)))continue;
        const gap=Math.hypot((record.px+4)/P-point.x,(record.py+4)/P-point.y),order=visiblePaintOrder.raider.get(key)??-1;
        if(camera.scale>=8?order<depth:gap>=best)continue;
        const info=root.ShanheWorldConflict.raiderReadout(world,key);
        if(!info||info.p!==record.at)continue;
        target=record;depth=order;best=gap;
      }
      return target?{id:target.id}:null;
    }
    function pickRecruit(px,py){
      const point=atScreen(px,py),wx=point.x*P,wy=point.y*P;
      let target=null,depth=-1,best=Math.max(.57,8/camera.scale);
      for(const [key,record] of visibleRecruits){
        const info=root.ShanheWorldConflict.recruitReadout(world,key);
        if(!info||info.p!==record.at)continue;
        const order=visiblePaintOrder.recruit.get(key)??-1;
        if(camera.scale>=8){
          const dx=wx-record.px,dy=wy-record.py;
          if(dx< -9||dx>17||dy< -8||dy>13)continue;
          if(order>=depth&&residentPixelAt(record,wx,wy)){target=record;depth=order;}
        }else{
          const gap=Math.hypot((record.px+4)/P-point.x,(record.py+4)/P-point.y);
          if(gap<best){target=record;best=gap;}
        }
      }
      return target?{id:target.id}:null;
    }
    function pick(px,py){
      const point=atScreen(px,py),threshold=Math.max(.57,8/camera.scale);let target=null,best=threshold;
      const home=tileAt(px,py);
      if(camera.scale>=18&&visibleResidents.world===world){
        // Near view: the frontmost real living sprite (including an actual
        // held weapon, tool or load) wins. Empty corners and particles do not.
        let depth=-1;
        for(const [id,pose] of visibleResidents.poses){
          const record=pose.sprite;if(!record)continue;
          const unit=S.personAt(world,id);
          if(unit!==record.unit||!unit.alive||unit.embarked||unit.p!==record.at||unit.previous!==record.previous||
             unit.insideBuilding!==record.inside)continue;
          const wx=point.x*P,wy=point.y*P,dx=wx-record.px,dy=wy-record.py;
          if(dx< -9||dx>17||dy< -8||dy>13)continue;
          const order=visiblePaintOrder.unit.get(id)??-1;
          if(order>=depth&&residentPixelAt(record,wx,wy)){target=unit;depth=order;}
        }
        const mountain=pickFrontMountain(px,py);
        if(target)return mountain&&mountain.order>depth?null:target;
        if(mountain)return null;
        // Preserve the old explicit indoor lookup on the building tile.
        if(home>=0){
          const indoors=visibleResidents.indoors.get(home)?.filter(unit=>unit.alive&&unit.insideBuilding===home);
          if(indoors?.length)return indoors.find(unit=>selected?.kind==='unit'&&selected.id===unit.id)??indoors[0];
        }
        return null;
      }
      if(home>=0){
        const residents=visibleResidents.indoors.get(home)?.filter(unit=>unit.alive && unit.insideBuilding===home);
        if(residents?.length)return residents.find(unit=>selected?.kind==='unit' && selected.id===unit.id) ?? residents[0];
      }
      for(const [id,pose] of visibleResidents.poses){
        const x=pose.combatPickX ?? pose.x+(pose.workSide??0)*3.35/P;
        const y=pose.combatPickY ?? pose.y+(pose.workSide ? .8/P : 0);
        const gap=Math.hypot(x-point.x,y-point.y);
        const unit=S.personAt(world,id);
        if(unit?.alive&&!unit.embarked&&gap<best){target=unit;best=gap;}
      }
      return target;
    }
  function folioFigure(canvas, card) {
    canvas.width = 24;
    canvas.height = 26;
    const ctx = canvas.getContext('2d');
    const style = Math.abs(Number(card.portrait) || 0);
    const skin = ['#edc69b','#d8a87b','#b98662','#dcb48a','#f3c8a1'][style%5];
    const fabrics = ['#657c62','#8b6652','#596f73','#a07c49','#7c6264'];
    const cloth = fabrics[style%5];
    const hair = ['#392e28','#3a2b25','#49352a','#332924'][style%4];
    ctx.fillStyle = '#35271865';
    ctx.fillRect(4,24,16,2);
    ctx.fillRect(6,23,12,1);
    const ink='#302923', light='#b7a073';
    const paint=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    paint(6,15,12,7,ink); paint(7,16,10,5,cloth);
    paint(8,21,8,3,ink); paint(8,22,3,2,'#725542'); paint(13,22,3,2,'#725542');
    paint(5,13,14,8,ink); paint(7,13,10,7,cloth);
    paint(6,15,2,4,skin); paint(16,15,2,4,skin);
    paint(9,16,7,1,light); paint(11,17,2,2,'#7d5a3e');
    paint(6,5,12,9,ink); paint(8,5,9,8,skin);
    paint(7,4,10,3,hair); paint(8,3,8,1,hair);
    paint(7,7,2,5,hair); paint(15,6,2,2,hair); paint(16,9,2,2,skin);
    paint(10,8,2,1,ink); paint(14,8,2,1,ink); paint(12,11,3,1,'#9a5f42');
    paint(10,7,4,1,'#fff1c846');
    if(card.sex==='女'){paint(6,8,2,6,hair);paint(17,8,2,6,hair);}
    if(card.tier>=2){paint(8,5,8,1,light);paint(11,3,2,2,rankColors[card.tier] ?? light);}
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

  // The tip is the real projectile coordinate. Keep the shaft shorter than a
  // resident so arrows read as arrows rather than floating six-pixel swords.
  function worldArrow(ctx,x,y,angle,critical=false) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    pixel(ctx,-3.5,-.25,3,.5,'#715039');
    pixel(ctx,-3.5,-.5,1,1,'#c4c7ba');
    pixel(ctx,-2.5,-.25,.5,.5,'#a5b3ac');
    ctx.fillStyle=critical?'#f6d48a':'#c1d3d6';
    ctx.beginPath();ctx.moveTo(-1,-.5);ctx.lineTo(0,0);ctx.lineTo(-1,.5);ctx.closePath();ctx.fill();
    pixel(ctx,-.75,-.25,.5,.5,critical?'#fff1b1':'#eef1e4');
    ctx.restore();
  }

  function arrowOverWater(x,y){
    const tx=Math.floor(x/P),ty=Math.floor(y/P);
    return tx>=0&&ty>=0&&tx<WIDTH&&ty<HEIGHT&&S.isWater(world.map.tiles[ty*WIDTH+tx]);
  }

  function drawGroundArrows(ctx,effects,clock) {
    for(const effect of effects){
      if(effect.type!=='arrowEnd'||effect.impact)continue;
      const age=clock-effect.time,bounce=effect.blocked?.18:0;
      const flight=bounce?Math.min(1,age/bounce):0;
      const hop=bounce?2.5*4*flight*(1-flight):0;
      const dx=Math.cos(effect.angle),dy=Math.sin(effect.angle);
      const gx=effect.x*P+(bounce?dx*2.5:0),gy=effect.y*P+(bounce?dy*2.5:0);
      const watery=arrowOverWater(gx,gy);
      const x=effect.x*P+dx*2.5*flight, y=effect.y*P+2+dy*2.5*flight;
      const settle=Math.atan2(Math.max(.35,.72+dy*.35),dx);
      const wobble=age<.18 ? .25*Math.exp(-age*25)*Math.sin(age*84) : 0;
      const angle=bounce?effect.angle+flight*Math.PI*2:settle+wobble;
      const settledAge=age-bounce;
      ctx.save();
      if(watery && settledAge>=0){
        // An actual water landing makes a short ripple, not dry dust or a
        // stationary arrow stuck upright in the sea. The event is unchanged.
        if(settledAge<.44){
          const part=settledAge/.44,fade=1-part;
          if(settledAge<.10){
            ctx.globalAlpha=.72*(1-settledAge/.10);
            worldArrow(ctx,gx,gy+2,settle,effect.critical);
          }
          ctx.globalAlpha=.8*fade;
          ctx.strokeStyle='#aed8d9';ctx.lineWidth=.5;
          ctx.beginPath();ctx.ellipse(gx,gy+2,1+2.8*part,.5+1.05*part,0,0,Math.PI*2);ctx.stroke();
          if(settledAge<.18){
            const rise=4*(settledAge/.18)*(1-settledAge/.18);
            pixel(ctx,half(gx-.5),half(gy+1-rise*2),.5,.5,'#d8efeb');
            pixel(ctx,half(gx+1+part*2),half(gy+1-rise),.5,.5,'#92ced3');
          }
        }
        ctx.restore();continue;
      }
      // Landings keep a short, subdued stuck shaft; after the bounce the tip
      // stays at the visual landing coordinate. Near/far terrain is unmodified.
      if(settledAge<1.9){
        ctx.globalAlpha=.85*(1-Math.max(0,(settledAge-1.05)/.85));
        worldArrow(ctx,x,y-hop,angle,effect.critical);
        if(settledAge>=0 && settledAge<.16){
          const part=settledAge/.16;
          ctx.globalAlpha=.6*(1-part);
          for(let i=0;i<3;i++){
            const sx=x+(i-1)*(1+part*2),sy=y-(2+i%2)*part+1.8*part*part;
            pixel(ctx,half(sx),half(sy),.5,.5,i===1?'#e2cfa4':'#ad9872');
          }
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
      // Runtime frames and paused v13 arrows use the same actual origin;
      // a reflected arrow starts at the resident, not at the old tower.
      const launchHeight=arrow.launchHeight??root.ShanheWorldConflict.arrowLaunchHeight(arrow.source,arrow.reflections);
      const height=t=>launchHeight*(1-t)+4*arcH*t*(1-t);
      const t=distance/len;
      const dhdt=-launchHeight+4*arcH*(1-2*t);
      const vx=arrow.dx*len*P,vy=arrow.dy*len*P-dhdt;
      const gx=(arrow.x+arrow.dx*(distance-arrow.traveled))*P;
      const gy=(arrow.y+arrow.dy*(distance-arrow.traveled))*P;
      if(!arrowOverWater(gx,gy))pixel(ctx,half(gx-.75),half(gy+2),1.5,.5,'#14261c4d');
      const tipY=gy+1.5-height(t);
      const trail=Math.min(distance,.60);
      if(trail>.05){
        ctx.save();
        const tailX=gx-arrow.dx*trail*P;
        const tailY=gy-arrow.dy*trail*P+1.5-height((distance-trail)/len);
        const ink=ctx.createLinearGradient(tailX,tailY,gx,tipY);
        ink.addColorStop(0,'#fff1be00');
        ink.addColorStop(.55,'#fff1be50');
        ink.addColorStop(1,'#f5f0daae');
        ctx.strokeStyle=ink;
        ctx.lineWidth=.5;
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

  function drawBattleFootwork(ctx,view,effects,time,alpha) {
    if(reducedMotion.matches)return;
    const moves=effects.filter(event=>['dodge','dash','backstep'].includes(event.type));
    if(!moves.length)return;
    const actors=new Map((view?.units??[]).map(unit=>[unit.key,unit]));
    for(const event of moves){
      const {unit,x,y}=event;
      const age=event.visualAge??time-event.time,part=Math.max(0,Math.min(1,age/event.life));
      const tile=world.map.tiles[S.index(Math.floor(x),Math.floor(y))];
      if(tile===T.rock||tile==null||tile===T.sea||tile===T.shallow)continue;
      const wet=tile===T.ford,ox=x*P,oy=y*P+2;
      const actor=actors.get(unit.key),live=actor?.hp>0&&view&&event.time>=view.start-1e-8&&
        time-event.time<=combatEffectLife[event.type]+1e-8;
      const end=live?combatTravel(actor,alpha):null;
      const dx=end?(end.x-x)*P:0,dy=end?(end.y-y)*P:0,len=Math.hypot(dx,dy);
      ctx.save();
      // Dust/water displaced at the real launch point, never a duplicate
      // resident. A brief real-time envelope remains readable at 20x.
      ctx.globalAlpha=.78*(1-part);
      const near=camera.scale>=10,count=near?5:2;
      for(let i=0;i<count;i++){
        const side=i%2?1:-1,spread=(.5+Math.floor(i/2))*side*(1+part*1.2);
        const px=half(ox+spread),py=half(oy+.5-(i%3)*.5-part*1.5);
        pixel(ctx,px,py,i<2&&near?1.5:1,.5,wet?(i%2?'#b9dde0':'#e1ece0'):(i%2?'#c7b18a':'#e1d0a2'));
      }
      // Short directional accents follow only the visible actual movement
      // in this update. Retained dust does not chase later actor positions.
      if(near&&len>=1.5){
        const ux=dx/len,uy=dy/len,ink=wet?'#cce4df':event.type==='dodge'?'#e5e6cc':'#dcc49a';
        ctx.globalAlpha=.62*(1-part);
        for(let i=0;i<(event.type==='dash'?3:2);i++){
          const along=Math.max(0,len-2-i*1.2),side=(i-1)*.75;
          const px=ox+ux*along-uy*side,py=oy+uy*along+ux*side;
          for(let j=0;j<Math.min(4,Math.floor(along)+1);j++){
            const sx=px-ux*j*.5,sy=py-uy*j*.5;
            const here=world.map.tiles[S.index(Math.floor(sx/P),Math.floor((sy-2)/P))];
            if(here==null||here===T.rock||here===T.sea||here===T.shallow)continue;
            pixel(ctx,half(sx),half(sy),.5,.5,ink);
          }
        }
      }
      ctx.restore();
    }
  }

  function drawSlashCrescent(ctx,x,y,angle,progress,distance) {
    if(!Number.isFinite(angle)||progress>=1)return;
    // Compact pixel blade trace. The arc reaches toward the committed game
    // target, but is never a hit marker; actual hits have their own sparks.
    const sign=Math.cos(angle)<0?-1:1,sweep=Math.min(1,progress/.46);
    const lead=angle+sign*(-1.15+2.05*sweep),span=.45+.95*sweep;
    const radius=Math.max(3,Math.min(5.5,Number.isFinite(distance)?distance*.53+1:4.5));
    const count=camera.scale>=10?14:9,fade=1-progress,ox=half(x),oy=half(y);
    // Deduplicate quantized cells so overlapped segments cannot whiten a
    // tiny sprite. A stepped narrow highlight remains distinct from armor,
    // cyan guard flashes and the actual damage impact.
    const cells=new Map();
    const add=(r,a,level)=>{
      const px=Math.round(Math.cos(a)*r*2),py=Math.round(Math.sin(a)*r*2);
      const key=(px+16)*33+py+16;
      if((cells.get(key)?.level??0)<level)cells.set(key,{px,py,level});
    };
    for(let i=0;i<=count;i++){
      const t=i/count,a=lead-sign*span*t;
      add(radius,a,t<.72?2:1);
      if(t>.13&&t<.72)add(radius-.5,a,1);
      if(camera.scale>=10&&t>.18&&t<.48)add(radius-1,a,1);
    }
    for(const {px,py,level} of cells.values()){
      ctx.globalAlpha=fade*(level===2?.83:.48);
      pixel(ctx,ox+px*.5,oy+py*.5,.5,.5,level===2?'#f9e3b0':'#d0a46d');
    }
  }

  function paintLostHull(ctx,boat,x,y,origin,count,now){
    const owner=boat.ownerTribe??S.reportCamp(world,boat.camp)?.tribe;
    paintBoatBody(ctx,x,y,boat,origin,tribeColor(owner,world),now,boat.kind==='transport'&&boat.mode==='army',Boolean(boat.armyReturning),count);
  }
  function drawBattleEffects(ctx,effects,clock) {
    for (const effect of effects) {
      const { type, unit, time, life } = effect;
      const age = effect.visualAge??(clock-time), progress = Math.max(0, Math.min(1, age / Math.max(.01, life))), fade = 1 - progress;
      const x = effect.x * P, y = effect.y * P;
      ctx.save();
      if(type==='lineBreak'){
        // Only the successful real breaker event draws these split rank
        // brackets and impact fragments. No extra explosion or damage number.
        ctx.globalAlpha=fade*.92;
        const ground=half(y+3),spread=3.5+progress*3;
        for(const side of [-1,1]){
          const px=half(x+side*spread);
          pixel(ctx,px,ground-2,.5,1.5,'#efb65b');
          pixel(ctx,px-side*.5,ground-2.5,1.5,.5,'#fce2a0');
          pixel(ctx,px-side*.5,ground+.5,1.5,.5,'#b98250');
          pixel(ctx,half(px+side*.5),half(ground-3.5-progress*2),.75,1,'#ffdf91');
        }
        if(Number.isFinite(effect.sourceX)&&Number.isFinite(effect.sourceY)&&progress<.6){
          ctx.globalAlpha=(1-progress/.6)*.85;
          const sx=effect.sourceX*P,sy=effect.sourceY*P;
          for(let i=1;i<=3;i++){const t=i/4;pixel(ctx,half(sx+(x-sx)*t),half(sy+(y-sy)*t-1),1,.5,'#dfa86d');}
        }
      }else if(type==='spiritChant'||type==='spiritCast'||type==='spiritFizzle'){
        ctx.globalAlpha=fade*.9;
        const spread=type==='spiritCast'?3+progress*6:2+progress*2;
        const gold=type==='spiritFizzle'?'#a3a49a':'#e5d39b';
        if(type!=='spiritFizzle'){
          const sy=half(y-9-progress*2);pixel(ctx,half(x-2),sy,4,3,'#4b6f65');
          pixel(ctx,half(x-1.5),sy+.5,3,2,'#d9ce98');pixel(ctx,half(x-.5),sy,.5,3,'#62857a');
        }
        for(const side of [-1,1]){
          const px=half(x+side*spread),py=half(y-5-progress*2);
          pixel(ctx,px,py,.5,2.5,'#73c8b6');pixel(ctx,px+side*.5,py+.5,1.5,.5,gold);
          pixel(ctx,px,py+2,1.5,.5,gold);
        }
      }else if(type==='spiritBirth'){
        const radius=3.5+progress*2,fy=half(y+3);
        if(Number.isFinite(effect.sourceX)&&Number.isFinite(effect.sourceY)&&progress<.62){
          const sx=effect.sourceX*P,sy=effect.sourceY*P+2;
          ctx.globalAlpha=(1-progress/.62)*.75;
          for(let i=1;i<=5;i++){
            const t=i/6;pixel(ctx,half(sx+(x-sx)*t),half(sy+(fy-sy)*t),1,.75,i%2?'#9bd9c2':'#f3e0a5');
          }
        }
        ctx.globalAlpha=fade*.9;
        for(const [dx,dy] of [[0,-radius],[radius,0],[0,radius],[-radius,0]])pixel(ctx,half(x+dx),half(fy+dy*.55),1.25,.75,'#d6f2d8');
        for(const side of [-1,1]){
          pixel(ctx,half(x+side*radius),fy-1,.5,2,'#7ed1bc');
          pixel(ctx,half(x+side*(radius-1)),fy+1,1,.5,'#eee2ad');
          pixel(ctx,half(x+side*(radius-1)),fy-1.5,1,.5,'#eee2ad');
          pixel(ctx,half(x+side*(2+progress*2)),half(y-1-progress*4),.75,1,'#b7e7ce');
        }
      }else if(type==='recruitDismiss'){
        // The actual temporary unit leaves, not a casualty explosion or
        // another phantom body. A few grounded motes mark the true spot.
        ctx.globalAlpha=fade*.8;
        for(let i=0;i<5;i++){
          const side=i-2,px=half(x+side*(1+progress*1.2)),py=half(y+2-progress*(2+i%2*2));
          pixel(ctx,px,py,i%2?1:.5,.75,i%2?'#a4d6d0':'#d9e4c6');
        }
      }else if(type==='spiritDismiss'){
        ctx.globalAlpha=fade*.95;
        for(let i=0;i<6;i++){
          const px=half(x+(i-2.5)*(1+progress*1.7)),py=half(y+2-progress*(6+i%2*4));
          pixel(ctx,px,py,i%2?1.5:1,1.5,i%2?'#f0e3ac':'#9de2ce');
          if(progress<.45)pixel(ctx,px+.5,py,.5,.5,'#ecfff4');
        }
        for(const side of [-1,1])pixel(ctx,half(x+side*(2+progress*3)),half(y+3),1.5,.5,'#a4dfc8');
      }else if(type==='bannerCast'){
        ctx.globalAlpha=fade*.9;
        const rise=half(progress*3);
        pixel(ctx,half(x-1),half(y-9-rise),.5,6,'#e5c784');
        pixel(ctx,half(x-.5),half(y-9-rise),4,3,'#376c61');
        pixel(ctx,half(x),half(y-8.5-rise),2,.5,'#f5d493');
        for(const side of [-1,1])pixel(ctx,half(x+side*(3+progress*5)),half(y+1),1.5,.5,'#d3ad6c');
      }else if(type==='bannerGuard'){
        ctx.globalAlpha=fade*.9;
        for(const side of [-1,1]){
          const px=half(x+side*(3+progress*2));
          pixel(ctx,px,half(y-3),.5,3,'#9ad6b7');
          pixel(ctx,px-side*.5,half(y-3.5),1.5,.5,'#e9d08b');
          pixel(ctx,px-side*.5,half(y+.5),1.5,.5,'#e9d08b');
        }
      }else if(type==='vesselHit'||type==='vesselSink'){
        const sinking=type==='vesselSink',pose=sinking?null:visibleBoats.get(effect.boatId);
        const bx=pose?pose.x*P:x,by=pose?pose.y*P:y;
        const angle=Math.atan2(effect.dy??0,effect.dx??1);
        if(sinking&&effect.beforeBoat&&!reducedMotion.matches&&fade>0){
          const boat=effect.beforeBoat;
          if(!sinkingSprite){sinkingSprite=document.createElement('canvas');sinkingSprite.width=64;sinkingSprite.height=64;}
          const layer=sinkingSprite.getContext('2d');
          layer.setTransform(1,0,0,1,0,0);layer.clearRect(0,0,64,64);
          layer.setTransform(1,0,0,1,32-bx,32-by);
          paintLostHull(layer,boat,bx,by,boat.previous??boat.p,effect.embarked?.length??0,0);
          ctx.globalAlpha=fade*.9;
          ctx.drawImage(sinkingSprite,half(bx-32),half(by-32+progress*5));
        }
        const hx=half(bx-Math.cos(angle)*(sinking?0:3)),hy=half(by-Math.sin(angle)+1.5);
        ctx.globalAlpha=fade*.8;
        ctx.strokeStyle='#b9e0dc';ctx.lineWidth=.5;
        ctx.beginPath();ctx.ellipse(hx,hy,1+progress*(sinking?7:3),.6+progress*(sinking?3:1.5),0,0,Math.PI*2);ctx.stroke();
        if(progress<.4){
          ctx.globalAlpha=(1-progress/.4)*.85;
          pixel(ctx,hx-.75,hy-1.5,1.5,.5,'#edf7e8');
          pixel(ctx,hx-.25,hy-2,.5,1.5,'#d6eada');
        }
        if(!reducedMotion.matches)for(let i=0;i<(sinking?7:4);i++){
          const a=angle+Math.PI+(i-2)*.45,reach=1+progress*(3+i%3);
          ctx.globalAlpha=fade*.8;
          pixel(ctx,half(hx+Math.cos(a)*reach),half(hy+Math.sin(a)*reach-5*progress*(1-progress)),i%2?1.5:.5,.5,i%2?'#c59b69':'#bde3df');
        }
      }else if(type==='structureHit'){
        // Real building contact: chips come off the struck side, never
        // from an unrelated resident or an artificial combat explosion.
        const angle=Math.atan2(effect.dy??0,effect.dx??1),ux=Math.cos(angle),uy=Math.sin(angle);
        const bx=half(x-ux*3.5),by=half(y-uy*2+1);
        const wood=effect.material==='wood',stone=effect.material==='stone';
        const chips=wood?['#8c633d','#e2b77d']:stone?['#68736e','#ccd0bb']:['#89755c','#d1bb91'];
        if(progress<.46){
          ctx.globalAlpha=(1-progress/.46)*.9;
          pixel(ctx,bx-1,by-.5,2,1,'#f7e3b4');
          pixel(ctx,bx-.5,by-1,1,2,'#ffeec5');
        }
        if(!reducedMotion.matches)for(let i=0;i<5;i++){
          const spread=angle+Math.PI+(i-2)*.38;
          const reach=.5+progress*(3+i%2*2);
          const px=half(bx+Math.cos(spread)*reach),py=half(by+Math.sin(spread)*reach-4*progress*(1-progress));
          ctx.globalAlpha=fade*.86;
          pixel(ctx,px,py,i%2?1.5:1,.5+(stone?.5:0),chips[i%2]);
        }
      }else if(type==='demolish' && effect.beforeBuilding){
        // A falling roof reads as material, not a magic ring. All time and
        // positions come from the actual destruction event.
        const tall=['watchtower','hall','capital','barracks'].includes(effect.beforeBuilding.type);
        const spread=tall?10:7;
        for(let i=0;i<7;i++){
          const side=(i%2?1:-1),dist=2+((i*7)%5),u=Math.min(1,progress*1.35);
          const px=x+side*(dist+spread*u*.55),py=y+2+(i%3)-Math.sin(u*Math.PI)*(2+i%3);
          ctx.globalAlpha=fade*.65;
          pixel(ctx,half(px),half(py),2+i%2,.75,i%3===0?'#968272':'#5f5346');
          if(progress<.52){ctx.globalAlpha=(1-progress/.52)*.9;pixel(ctx,half(px-1),half(py-.5),1,.5,'#c8b59b');}
        }
        for(let i=0;i<6;i++){
          const phase=progress*(.85+i%3*.12),side=i%2?1:-1;
          const px=x+side*(1.5+(i%3)*2+phase*spread*.65),py=y+2-phase*(6+i%2*3);
          const w=half(2+phase*4),hh=half(1.5+phase*2);
          ctx.globalAlpha=fade*(.24+.08*(i%2));
          pixel(ctx,half(px-w/2),half(py-hh/2),w,hh,'#bcac93');
          pixel(ctx,half(px-w/2+1),half(py-hh/2-.5),Math.max(.5,w-1.5),.5,'#d6c6ac');
        }
        if(progress<.16){
          ctx.globalAlpha=(1-progress/.16)*.64;
          pixel(ctx,half(x-2),half(y-1),4,1,'#ffe0a6');
          pixel(ctx,half(x-.5),half(y-2.5),1,3,'#fff3cd');
        }
      }else if (['sweep','explosion','summon','dismiss','reinforce','built','foundation','demolish','cannonFire'].includes(type)) {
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
          // Follow the committed thrust's actual aim tile, not a fixed
          // 11px flash which stops short at the real spear's attack range.
          // This is a swing trace, never an invented hit or damage number.
          const distance=Math.hypot((effect.targetX??effect.x)-effect.x,(effect.targetY??effect.y)-effect.y)*P;
          const reach=Math.max(3,Math.min(28,distance-1.5));
          const tip=reach-Math.min(3,reach*.35)*(1-Math.min(1,progress/.30));
          const ux=Math.cos(angle),uy=Math.sin(angle),tail=Math.min(6,tip);
          ctx.globalAlpha=fade*.90;
          for(let i=0;i<=Math.floor(tail*2);i++){
            const along=tip-i*.5,wide=i<4?1.0:i<8?.5:0;
            for(let side=-wide;side<=wide;side+=.5){
              const px=half(x+ux*along-uy*side),py=half(y+.5+uy*along+ux*side);
              pixel(ctx,px,py,.5,.5,side===0?'#ffffff':'#addce4');
            }
          }
        }else if(unit?.weapon==='hammer'){
          // A heavy swing travels from the wielder; the impact ring is
          // reserved for an actual hit below, including real sweep victims.
          const reach=Math.min(7,Math.max(3,Math.hypot((effect.targetX??effect.x)-effect.x,(effect.targetY??effect.y)-effect.y)*P*.58));
          const ux=Math.cos(angle),uy=Math.sin(angle);
          ctx.globalAlpha=fade*.68;
          for(let i=0;i<9;i++){
            const t=i/8,along=reach*(.4+.6*t),lift=-3.2*(1-t);
            const px=half(x+ux*along),py=half(y+uy*along+lift);
            pixel(ctx,px,py,1,.5,i%2?'#f3d895':'#c8a76d');
          }
        }else{
          drawSlashCrescent(ctx,x,y+.5,angle,progress,Math.hypot(
            (effect.targetX??effect.x)-effect.x,(effect.targetY??effect.y)-effect.y)*P);
        }
      }else if(type==='hit'){
        const angle=Math.atan2(effect.dy ?? 0,effect.dx ?? 1);
        const forwardX=Math.cos(angle),forwardY=Math.sin(angle);
        const cold=effect.source?.weapon==='bow';
        const gold=effect.critical;
        const spiritHit=unit?.person?.spiritDesign==='spirit-guard';
        const shade=spiritHit?'#6aafa8':cold?'#8baab3':gold?'#e89b4c':'#cd7951';
        const light=spiritHit?'#d6f5e5':cold?'#e7f2ee':gold?'#ffe293':'#ffd19a';
        // The bright contact sits on the struck edge, not on top of faces or armour.
        const bx=half(x-forwardX*2),by=half(y-forwardY*2-1);
        const burst=reducedMotion.matches?0:Math.min(1,progress/.66);
        if(effect.source?.weapon==='hammer'&&!effect.contactResidue&&progress<.65){
          // True hammer damage only. Dodged swings and spent strikes
          // have no hit event, so cannot draw a false impact shock ring.
          const part=progress/.65,r=1.4+part*3.2;
          ctx.globalAlpha=.58*(1-part);
          ctx.strokeStyle='#e9c484';ctx.lineWidth=.65;
          ctx.beginPath();ctx.ellipse(x,y+2.5,r,r*.5,0,0,Math.PI*2);ctx.stroke();
        }
        if(progress<.56&&!effect.contactResidue){
          const a=1-progress/.56;
          const l=gold?6:4, cx=half(bx+forwardX*burst),cy=half(by+forwardY*burst);
          ctx.globalAlpha=.88*a;
          pixel(ctx,cx-l*.5-.5,cy-.5,l+1,2,'#4d302a');
          pixel(ctx,cx-.5,cy-1.5,2,4,'#4d302a');
          ctx.globalAlpha=.94*a;
          pixel(ctx,cx-l*.5,cy,l,1,light);
          pixel(ctx,cx,cy-1.5,1,3.5,light);
          pixel(ctx,cx,cy,1,1,'#fff8df');
        }
        if(!reducedMotion.matches){
          ctx.globalAlpha=fade*.87;
          const count=gold?6:4;
          for(let i=0;i<count;i++){
            const spread=angle+(i/(count-1)-.5)*2.35;
            const reach=2.5+burst*(2.5+i%3*.75);
            const px=half(bx+Math.cos(spread)*reach),py=half(by+Math.sin(spread)*reach-2*burst*(1-burst));
            pixel(ctx,px,py,i%2?1:.5,.5,i%3===0?light:shade);
          }
        }
      }else if(type==='block'||type==='parry'){
        const a=Math.atan2(-(effect.dy ?? 0),-(effect.dx ?? 1));
        const sx=x+Math.cos(a)*2.2, sy=y+Math.sin(a)*2.2+.5;
        ctx.globalAlpha=fade;
        // Once the simulation has passed the guard action, leave only
        // small sparks at the original contact, never a floating shield.
        if(!effect.contactResidue){
          ctx.strokeStyle='#99eef7';ctx.lineWidth=1.35;
          ctx.beginPath();ctx.arc(x,y+.5,3.35+progress*1.7,a-1,a+1);ctx.stroke();
          ctx.strokeStyle='#ffffff';ctx.lineWidth=.65;
          ctx.beginPath();ctx.arc(x,y+.5,3.5+progress*1.7,a-.65,a+.65);ctx.stroke();
        }
        for(let i=0;i<4;i++){
          const spread=a+(i-1.5)*.61, dist=1.2+progress*(4+i%2);
          pixel(ctx,half(sx+Math.cos(spread)*dist),half(sy+Math.sin(spread)*dist),.75,.65,i%2?'#ffffff':'#a7eced');
        }
        if(type==='parry'&&!effect.contactResidue)arenaRing(ctx,sx,sy,1.65+progress*4.5,'#d4ffff',.7);
      }else if(type==='arrowEnd'&&effect.impact==='resident'){
        // A true body hit ends in a brief shaft contact, never an arrow
        // planted upright on the ground for the following two seconds.
        // Fixed contact coordinates; do not attach a ghost to a moving body.
        const contactLife=.18;
        if(age<contactLife&&Number.isFinite(effect.angle)){
          ctx.globalAlpha=.9*(1-age/contactLife);
          const tipY=half(y-1.5);
          worldArrow(ctx,half(x),tipY,effect.angle,effect.critical);
          pixel(ctx,half(x-.25),tipY-.25,.5,.5,'#eef1e4');
        }
      }else if(type==='shot'){
        const launchHeight=root.ShanheWorldConflict.arrowLaunchHeight(unit);
        ctx.translate(x,y-.65-(launchHeight-2.5));ctx.rotate(effect.angle);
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
      ({ selected,watchedSiege,watchedBoatId,watchedRaid,contactFocus,following,showBounds,mapLayer,hover,selectedCard,attackPicker,speed,accumulator,activeBrush,grab,skyEffects }=options);
      drawWorld(options.now);
    }
    function pauseRendering(now){
      sceneVisualLast=now;sceneVisualRunning=false;
      deliveryLast=granaryLast=spiritVisualLast=now;
    }
    return { setWorld,resize,fit,focus,focusVisible,zoom,atScreen,tileAt,clampCamera,camera,render,pauseRendering,pick,pickRecruit,pickRaider,pickAnimal,pickTree,pickBoat,pickMooredBadge,pickStructure,pickFrontEntity,pickFrontTree,pickFrontMountain,pickResource,face,folioFigure };
  }
  root.ShanheView={ create,tribeColor,rankColors,realmMark,markInk };
})(globalThis);
