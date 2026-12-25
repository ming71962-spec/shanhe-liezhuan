
(function(root){
  'use strict';
  const pi=Math.PI, TWO=pi*2, clamp=(x)=>Math.max(0,Math.min(1,x));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
  const mix=(a,b,t)=>a+(b-a)*t;
  const span=(x,a,b)=>ease((x-a)/(b-a));
  const duration=Object.freeze({open:3120,forward:980,backward:900});
  const imageWindow={x:36,y:136,w:264,h:110};
  const wave=(seed)=>{const n=Math.sin(seed*127.1+31.7)*43758.5453;return n-Math.floor(n);};
  function weighted(t, a, b, impulse=0){
    const u=clamp((t-a)/(b-a));
    return ease(u)+impulse*u*(1-u)*(1-u);
  }
  function pose(mode,time,from=0){
    const t=clamp(time);
    const open=mode==='open';
    const cover=open?mix(Math.min(.39,clamp(from)),1,weighted(t,0,.46,from>0?.70:0)):1;
    const pages=open?[[.19,.56],[.255,.637],[.342,.714]].map(([a,b],i)=>({progress:weighted(t,a,b,.27),index:i}))
      :[{progress:weighted(t,0,.74,.38),index:0}];
    return {cover,leaves:pages,ink:open?span(t,.685,.955):span(t,.716,.98),
      landscape:open?span(t,.015,.72):1,direction:mode==='backward'?-1:1};
  }

  // Arc-length-preserving centreline. The outer corner twists a little later
  // than the gutter; all rows meet at x=z=0 at the hinge.
  function mesh(u,v,p,stiff=false){
    const lift=Math.sin(pi*p);
    const free=u*u*(3-2*u);
    const q=stiff?p:clamp(p + free*lift*((.47-v)*.255 + .024*Math.sin(p*2*pi+v*2.2)));
    const curl=stiff?0:(1.73+(v-.5)*.52)*lift;
    const travelling=.27+.39*(1-p);
    const curve=curl;
    const angle=pi*q-curve*travelling;
    const end=angle+curve*u;
    const x=Math.abs(curve)<.0001?u*Math.cos(angle):(Math.sin(end)-Math.sin(angle))/curve;
    const z=Math.abs(curve)<.0001?u*Math.sin(angle):(Math.cos(angle)-Math.cos(end))/curve;
    const roll=stiff?0:.074*Math.sin(pi*u)*lift*Math.sin(p*pi*1.6+v*2.1);
    const inertia=stiff?0:.028*free*Math.sin(4*pi*p)*lift*lift;
    return [x || 0,(v-.5)*1.43+roll,Math.max(0,z+inertia)];
  }

  function texture(w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;return c;
  }
  function ready(image){return image?.complete&&image.naturalWidth>0;}
  function mapTri(ctx,img,a,b,c,p,q,r){
    const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1], det=ux*vy-uy*vx;
    if(Math.abs(det)<.001)return;
    const ax=((q[0]-p[0])*vy-(r[0]-p[0])*uy)/det;
    const cx=((r[0]-p[0])*ux-(q[0]-p[0])*vx)/det;
    const ay=((q[1]-p[1])*vy-(r[1]-p[1])*uy)/det;
    const cy=((r[1]-p[1])*ux-(q[1]-p[1])*vx)/det;
    if(Math.abs(ax*cy-ay*cx)<.00008)return;
    const mid=[(p[0]+q[0]+r[0])/3,(p[1]+q[1]+r[1])/3];
    ctx.save();
    ctx.beginPath();
    for(const v of [p,q,r]){
      const dx=v[0]-mid[0],dy=v[1]-mid[1],l=Math.max(1,Math.hypot(dx,dy));
      ctx.lineTo(v[0]+dx*.48/l,v[1]+dy*.48/l);
    }
    ctx.closePath(); ctx.clip();
    ctx.transform(ax,ay,cx,cy,p[0]-ax*a[0]-cx*a[1],p[1]-ay*a[0]-cy*a[1]);
    const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
    const x0=Math.max(0,Math.min(a[0],b[0],c[0])-2),x1=Math.min(iw,Math.max(a[0],b[0],c[0])+2);
    const y0=Math.max(0,Math.min(a[1],b[1],c[1])-2),y1=Math.min(ih,Math.max(a[1],b[1],c[1])+2);
    if(x1>x0&&y1>y0)ctx.drawImage(img,x0,y0,x1-x0,y1-y0,x0,y0,x1-x0,y1-y0);
    ctx.restore();
  }
  function polygon(g,pts,fill){
    g.beginPath();pts.forEach(p=>g.lineTo(...p));g.closePath();g.fillStyle=fill;g.fill();
  }

  function artFor(images,card,drawFigure,label,oldCard){
    const w=336,h=452, paper=texture(w,h),p=paper.getContext('2d');
    p.fillStyle='#d0aa77';p.fillRect(0,0,w,h);
    if(ready(images.paper)){
      const sheet=p.createPattern(images.paper,'repeat');
      if(sheet){sheet.setTransform(new DOMMatrix().scale(.72,.72));p.save();p.globalAlpha=.86;p.fillStyle=sheet;p.fillRect(0,0,w,h);p.restore();}
    }
    const shade=p.createLinearGradient(0,0,w,0);shade.addColorStop(0,'#542c1870');shade.addColorStop(.14,'#663e2010');
    shade.addColorStop(.68,'#ffe2a80f');shade.addColorStop(1,'#744c356a');p.fillStyle=shade;p.fillRect(0,0,w,h);
    const border=texture(w,h),b=border.getContext('2d');
    b.drawImage(paper,0,0);b.strokeStyle='#77513577';b.strokeRect(12.5,12.5,w-25,h-25);b.strokeStyle='#ffdfa987';b.strokeRect(15.5,15.5,w-31,h-31);
    const leather=texture(w,h),l=leather.getContext('2d');
    l.drawImage(paper,0,0);l.globalCompositeOperation='multiply';l.fillStyle='#655743';l.fillRect(0,0,w,h);l.globalCompositeOperation='source-over';l.strokeStyle='#b9965e';l.strokeRect(5.5,5.5,w-11,h-11);
    const cover=texture(w,h),c=cover.getContext('2d');
    c.drawImage(leather,0,0);
    if(ready(images.cover)){
      const img=images.cover;
      const at=(x,y)=>[x*img.naturalWidth/505,y*img.naturalHeight/526];
      const a=at(95,19),b=at(401,43),d=at(15,418),e=at(330,452);
      mapTri(c,img,a,b,e,[0,0],[w,0],[w,h]);
      mapTri(c,img,a,e,d,[0,0],[w,h],[0,h]);
    }
    c.save();c.translate(w*.23,h*.245);
    c.fillStyle='#d9bf8b';c.fillRect(-14,-16,28,Math.min(146,(label||'基础卷').length*17+14));
    c.strokeStyle='#805a35';c.strokeRect(-13.5,-15.5,27,Math.min(145,(label||'基础卷').length*17+13));
    c.fillStyle='#42261b';c.textAlign='center';c.font='bold 16px KaiTi, SimSun, serif';
    for(const [i,ch] of Array.from(label||'基础卷').slice(0,8).entries()) c.fillText(ch,0,i*17);
    c.restore();
    function portrait(person){
      const image=texture(w,h),g=image.getContext('2d');
      if(!person)return image;
      g.save();g.imageSmoothingEnabled=false;
      if(ready(images.scene)){
        g.drawImage(images.scene,0,0,images.scene.naturalWidth,images.scene.naturalHeight,
          imageWindow.x,imageWindow.y,imageWindow.w,imageWindow.h);
      }
      const avatar=texture(24,26);
      if(typeof drawFigure==='function')drawFigure(avatar,person);
      g.drawImage(avatar,147,195,42,46);
      g.restore();
      g.strokeStyle='#997144';g.strokeRect(imageWindow.x-.5,imageWindow.y-.5,imageWindow.w+1,imageWindow.h+1);
      g.font='bold 27px KaiTi, SimSun, serif';g.textAlign='center';g.fillStyle='#332217';
      g.fillText(person.name||'',w*.5,278,268);
      g.strokeStyle='#74503380';g.beginPath();g.moveTo(78,294);g.lineTo(w-78,294);g.stroke();
      return image;
    }
    const left=texture(w,h),lg=left.getContext('2d');
    lg.drawImage(border,0,0);
    const falloff=lg.createLinearGradient(0,0,w,h*.45);
    falloff.addColorStop(0,'#1e170b43');falloff.addColorStop(.53,'#37220c1c');falloff.addColorStop(1,'#33231540');
    lg.fillStyle=falloff;lg.fillRect(0,0,w,h);
    return {paper,border,left,cover,leather,portrait:portrait(card),old:portrait(oldCard),ink: texture(w,h),stageBackdrop:images.desk};
  }
  function composeInk(art,t){
    const canvas=art.ink,g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h);g.drawImage(art.portrait,0,0);
    if(t<.996){
      g.globalCompositeOperation='destination-in';
      const masked=art.mask??(art.mask=texture(w,h)),m=masked.getContext('2d');
      m.clearRect(0,0,w,h);
      for(let i=0;i<13;i++){
        const start=i===0?0:.10+wave(i+32)*.39;
        const strength=clamp((t-start)/(1-start));
        if(strength===0)continue;
        const x=i===0?w*.53:45+wave(i+51)*(w-90);
        const y=i===0?h*.52:120+wave(i+15)*(h-229);
        const r=3+Math.pow(strength,.82)*(i===0?230:83);
        const brush=m.createRadialGradient(x,y,Math.max(0,r-28),x,y,r);
        brush.addColorStop(0,'#fff');brush.addColorStop(.63,'#fff');brush.addColorStop(1,'#ffffff00');
        m.fillStyle=brush;m.fillRect(x-r,y-r,2*r,2*r);
      }
      g.drawImage(masked,0,0);g.globalCompositeOperation='source-over';
    }
  }

  function frame(canvas,art,mode,t,from=0){
    const w=canvas.width,h=canvas.height,g=canvas.getContext('2d');
    const s=pose(mode,t,from),open=mode==='open', moved=s.landscape;
    const approach=open?span(t,.56,1):0;
    const scale=Math.min(w/2.49,h/2.04)*(open?mix(mix(1.045,.96,moved),1.15,approach):.99);
    const camX=open?mix(mix(.47,.065,moved),.40,approach):.09;
    const tilt=open?mix(.19,-.075,span(t,0,.87)):-.09+.06*Math.sin(pi*t);
    const side=s.direction;
    const clearance=open?.065*Math.sin(pi*span(t,.035,.58)):0;
    const ox=w*.50,oy=h*(mix(.51,.58,moved)+clearance+(open?.048*Math.sin(pi*moved):0));
    function project(x,y,z){
      const d=x-camX, persp=1/(1+.13*y-.105*z);
      const x0=ox+scale*(d+tilt*y)*persp;
      const y0=oy+scale*(.68*y-.60*z+.115*d)*persp;
      if(!art.target||!open)return [x0,y0];
      const tw=art.portrait.width,th=art.portrait.height;
      const s=span(t,.82,.958);
      const x1=art.target.x+(x-imageWindow.x/tw)*art.target.w/(imageWindow.w/tw);
      const y1=art.target.y+((y/1.43+.5)-imageWindow.y/th)*art.target.h/(imageWindow.h/th)-z*scale*.34;
      return [mix(x0,x1,s),mix(y0,y1,s)];
    }
    function point(u,v,progress,stiff,offset=0){
      const [x,y,z]=mesh(u,v,progress,stiff);
      return project(side*x,y,z+offset);
    }
    function sheet(progress,top,bottom,{stiff=false, offset=0, flat=false, shadow=false}={}){
      const count=flat?2:19;
      const strips=[];
      for(let i=0;i<count;i++){
        const u=i/count,v=(i+1)/count;
        const corners=[point(u,0,progress,stiff,offset),point(v,0,progress,stiff,offset),
          point(v,1,progress,stiff,offset),point(u,1,progress,stiff,offset)];
        const front=(corners[1][0]-corners[0][0])*(corners[3][1]-corners[0][1])-
          (corners[1][1]-corners[0][1])*(corners[3][0]-corners[0][0]);
        strips.push({u,v,corners,front});
      }
      if(shadow&&!flat){
        const shadowPoints=[];
        for(const row of [0,1])for(let k=0;k<=12;k++){
          const u=(row?12-k:k)/12,[x,y,z]=mesh(u,row,progress,stiff);
          shadowPoints.push(project(x*side+.18*z,y+.15*z,.001));
        }
        const cx=shadowPoints.reduce((sum,p)=>sum+p[0],0)/shadowPoints.length;
        const cy=shadowPoints.reduce((sum,p)=>sum+p[1],0)/shadowPoints.length;
        for(const k of [1.12,1.068,1.022]){
          polygon(g,shadowPoints.map(([x,y])=>[cx+(x-cx)*k,cy+(y-cy)*k]),'rgba(25,12,6,.12)');
        }
      }
      if(progress<.49)strips.reverse();
      for(const {u,v,corners:[a,b,c,d],front} of strips){
        const source=front*side>=0?top:bottom;
        if(!source)continue;
        const tw=source.width,th=source.height;
        const aX=front>=0?u:1-u,bX=front>=0?v:1-v;
        mapTri(g,source,[aX*tw,0],[bX*tw,0],[bX*tw,th],a,b,c);
        mapTri(g,source,[aX*tw,0],[bX*tw,th],[aX*tw,th],a,c,d);
        if(!flat&&!stiff){
          const bend=Math.sin(progress*pi);
          const l=Math.sin((progress-.46)*pi+(u-.45)*1.7*bend);
          polygon(g,[a,b,c,d],l<0?'rgba(44,21,11,'+(-l*bend*.42)+')':'rgba(255,222,155,'+(l*bend*.31)+')');
        }
      }
      if(!flat&&!stiff){
        const a=point(1,0,progress,false,offset),b=point(1,1,progress,false,offset);
        g.beginPath();g.moveTo(...a);g.lineTo(...b);
        g.strokeStyle='rgba(252,224,175,'+(.23+.53*Math.sin(progress*pi))+')';g.lineWidth=Math.max(1,w/460);g.stroke();
      }
    }
    function base(n,left){
      const p=left?1:0, sign=(left?-1:1)*side, edge=.025;
      const v1=-.751,v2=.752,wall=.024+n*.007;
      const caseTop=[project(0,v1,-wall),project(sign*1.055,v1,-wall),
        project(sign*1.055,v2,-wall),project(0,v2,-wall)];
      polygon(g,caseTop,'#1d2b28');
      polygon(g,[caseTop[2],caseTop[3],project(0,v2,-wall-.039),project(sign*1.055,v2,-wall-.039)],'#0b1716');
      g.beginPath();g.moveTo(...caseTop[2]);g.lineTo(...caseTop[3]);g.strokeStyle='#ac855b9c';
      g.lineWidth=Math.max(.6,w/620);g.stroke();
      polygon(g,[project(0,.715,-wall+edge),project(sign,.715,-wall+edge),project(sign,.715,.002),project(0,.715,.002)],'#b08b61');
      for(let i=0;i<7;i++){
        const z=mix(-wall+edge,-.006,i/6);
        g.beginPath();g.moveTo(...project(0,.716,z));g.lineTo(...project(sign,.716,z));
        g.strokeStyle=i%3===0?'#63432791':'#f7d4a191';g.lineWidth=Math.max(.35,w/920);g.stroke();
      }
      const tex=left?art.left:art.border;
      sheet(p,tex,tex,{stiff:true,flat:true,offset:-.008});
    }

    g.clearRect(0,0,w,h);
    if(!art.room||art.room.width!==w||art.room.height!==h){
      art.room=texture(w,h);
      const bg=art.room.getContext('2d');
      bg.fillStyle='#192422';bg.fillRect(0,0,w,h);
      if(ready(art.stageBackdrop)){
        const d=art.stageBackdrop, ratio=Math.max(w/d.naturalWidth,h/d.naturalHeight);
        const dw=d.naturalWidth*ratio,dh=d.naturalHeight*ratio;
        bg.globalAlpha=.71;bg.drawImage(d,(w-dw)/2,(h-dh)/2,dw,dh);bg.globalAlpha=1;
      }
      const room=bg.createRadialGradient(w*.71,h*.50,w*.015,w*.52,h*.58,w*.63);
      room.addColorStop(0,'#c7883b51');room.addColorStop(.45,'#1517140a');room.addColorStop(1,'#071211c7');
      bg.fillStyle=room;bg.fillRect(0,0,w,h);
      const mx=bg.createLinearGradient(0,0,w,0);
      mx.addColorStop(0,'#0000');mx.addColorStop(.085,'#000e');mx.addColorStop(.23,'#000');
      mx.addColorStop(.77,'#000');mx.addColorStop(.915,'#000e');mx.addColorStop(1,'#0000');
      const my=bg.createLinearGradient(0,0,0,h);
      my.addColorStop(0,'#0000');my.addColorStop(.11,'#000e');my.addColorStop(.27,'#000');
      my.addColorStop(.76,'#000');my.addColorStop(.89,'#000b');my.addColorStop(1,'#0000');
      bg.globalCompositeOperation='destination-in';bg.fillStyle=mx;bg.fillRect(0,0,w,h);
      bg.fillStyle=my;bg.fillRect(0,0,w,h);
    }
    g.drawImage(art.room,0,0);
    const shade=g.createRadialGradient(ox,h*.66,w*.10,ox,h*.66,w*.51);
    shade.addColorStop(0,'#050909e5');shade.addColorStop(1,'#05090900');g.fillStyle=shade;
    g.save();g.translate(0,h*.32);g.scale(1,.62);g.fillRect(0,0,w,h*1.1);g.restore();

    if(!open||s.cover>.40){
      g.save();g.globalAlpha=open?span(s.cover,.40,.75):1;
      base(Math.max(1,Math.round(moved*2)+1),true);g.restore();
    }
    base(open?Math.round(3.8-moved*1.9):3,false);
    sheet(0,art.border,art.border,{flat:true,offset:.004});
    if(s.ink>0){
      composeInk(art,s.ink);
      sheet(0,art.ink,art.ink,{flat:true,offset:.011});
    }
    if(open){
      for(const l of [...s.leaves].reverse()) {
        if(l.progress>=1)continue;
        sheet(l.progress,art.border,art.paper,{offset:.014+l.index*.007,shadow:l.progress>0&&l.progress<1});
      }
      if(s.cover<.999)sheet(s.cover,art.cover,art.leather,{stiff:true,offset:.048,shadow:s.cover>.01});
    }else if(s.leaves[0].progress<.998){
      sheet(s.leaves[0].progress,art.border,art.paper,{offset:.025,shadow:true});
      sheet(s.leaves[0].progress,art.old,art.paper,{offset:.026});
    }
    const glow=open?span(t,.705,.77)*(1-span(t,.865,.985)):span(t,.715,.80)*(1-span(t,.88,1));
    if(glow>.01){
      const spread=clamp(s.ink),intensity=glow*(open?.92:.61);
      g.save();g.globalCompositeOperation='screen';
      g.globalAlpha=intensity;
      for(const [i,[u,v]] of [[.43,.50],[.59,.44],[.54,.59]].entries()){
        const [lx,ly]=point(u+spread*.055,v,0,true,.013);
        const rad=w*(.045+.015*spread)/ (1+i*.19);
        const halo=g.createRadialGradient(lx,ly,0,lx,ly,rad);
        halo.addColorStop(0,'#fff2b5ed');halo.addColorStop(.21,'#f5ce6ca6');
        halo.addColorStop(.58,'#d98d394c');halo.addColorStop(1,'#e3851400');
        g.fillStyle=halo;g.fillRect(lx-rad,ly-rad,rad*2,rad*2);
      }
      for(let i=0;i<(open?100:30);i++){
        const a=wave(i+10)*TWO,band=(.10+.39*spread)*(0.80+wave(i+57)*.30);
        const u=clamp(.51+band*Math.cos(a)),v=clamp(.48+band*Math.sin(a)*.73);
        const [x,y]=point(u,v,0,true,.012), weight=.7+wave(i+21)*1.8;
        g.globalAlpha=intensity*(.36+.64*wave(i+s.ink*.28+81));
        g.fillStyle= i%5===0?'#fff5c8':'#efaf58';
        g.beginPath();g.arc(x,y,Math.max(.52,weight*w/660),0,TWO);g.fill();
      }
      g.restore();
    }

  }

  // Monotonic Hermite continuation. t=0 is the last displayed drag pose.
  function releasePath(origin, velocity, target, ms) {
    const delta=target-origin;
    const tangent=Math.max(0,Math.min(2.65*delta, velocity*ms));
    return time=>{
      const u=clamp(time/ms);
      return origin+delta*ease(u)+tangent*u*(1-u)*(1-u);
    };
  }
  // One lightweight sheet, in cover coordinates. The masked, existing book
  // artwork and desk never leave the scene. Its hinge is shared with the cover.
  function paperGeometry(u,v,t) {
    const phase=clamp(t),lift=Math.sin(pi*phase),crossing=Math.cos(pi*phase);
    // A single left-to-right crossing. The far corner lead is expressed
    // in lift/foreshortening, not as different portions crossing back over.
    const x=crossing*u*(1+lift*(.86*(.5-v)+.17*(1-u)));
    const rowLift=Math.sin(pi*clamp(phase+(.5-v)*.19*lift));
    const z=rowLift*u*(.66+.34*u);
    return [.66-.607*x,.13+.695*v+u*(-.003+.007*v)-z*(.176-.033*v)];
  }
  function hardbackPoint(u,v,angle) {
    const swing=Math.max(0,-Math.cos(pi*clamp(angle/180)));
    const [edgeX,edgeY]=paperGeometry(u,v,1);
    const [hingeX,hingeY]=paperGeometry(0,v,1);
    // Same coordinate system as the paper. Only a narrow foot/fore edge
    // can protrude when the hardback is settled; the head is recessed.
    return [hingeX+(edgeX-hingeX)*swing+u*.006*swing,
      hingeY+(edgeY-hingeY)*swing+mix(.008,.014,v)*swing];
  }
  const openingTimes={opened:640,reveal:2110,bridge:370};
  const rifflingLeaves=[[640,1030],[862,1285],[1108,1625],[1400,2110]];
  function openingTimeline(t) {
    const {opened,reveal}=openingTimes;
    const phase=t<opened?'open':t<reveal?'pages':'reveal';
    const leaves=rifflingLeaves.map(([from,to],leaf)=>({leaf,p:span(t,from,to)}))
      .filter(x=>x.p>0&&x.p<1);
    return {phase,open:span(t,95,opened),leaves,reveal:t>=reveal};
  }
  function livePaper(button,grain,archive) {
    const r=button.getBoundingClientRect();
    const canvas=document.createElement('canvas');
    canvas.className='live-book-paper';
    canvas.setAttribute('aria-hidden','true');
    const g=canvas.getContext('2d');
    if(!g||!r.width||!r.height)return null;
    const d=Math.min(2.8,Math.max(1.7,(root.devicePixelRatio||1)*1.45));
    canvas.width=Math.ceil(r.width*1.74*d);
    canvas.height=Math.ceil(r.height*1.24*d);
    button.prepend(canvas);
    const scaleX=canvas.width/1.74, scaleY=canvas.height/1.24;
    const fibers=ready(grain)?g.createPattern(grain,'repeat'):null;
    fibers?.setTransform(new DOMMatrix().scale(.004,.0037));
    const warm=g.createLinearGradient(.10,0,1.34,.1);
    warm.addColorStop(0,'#dfc79a');warm.addColorStop(.39,'#d3b585');
    warm.addColorStop(.485,'#9b784f');warm.addColorStop(.56,'#c5a474');
    warm.addColorStop(.75,'#e3c99d');warm.addColorStop(1,'#d1b180');
    function grainFill(amount) {
      if(!fibers)return;
      g.save();g.globalAlpha*=amount;g.globalCompositeOperation='multiply';
      g.fillStyle=fibers;g.fillRect(0,0,1.74,1.24);g.restore();
    }
    const hasArchive=ready(archive);
    const lamplight=g.createLinearGradient(.23,1.04,1.29,.34);
    lamplight.addColorStop(0,'rgba(82,46,25,.44)');
    lamplight.addColorStop(.54,'rgba(110,69,37,.24)');
    lamplight.addColorStop(1,'rgba(138,100,52,.11)');
    const gutterTone=g.createLinearGradient(.57,0,.91,0);
    gutterTone.addColorStop(0,'rgba(61,38,21,0)');
    gutterTone.addColorStop(.34,'rgba(81,50,27,.22)');
    gutterTone.addColorStop(.49,'rgba(44,26,14,.49)');
    gutterTone.addColorStop(.63,'rgba(79,51,28,.18)');
    gutterTone.addColorStop(1,'rgba(61,38,21,0)');
    function archivalFlat(side) {
      if(!hasArchive){grainFill(.64);return;}
      const cw=archive.naturalWidth/3,ch=archive.naturalHeight;
      const opacity=g.globalAlpha;g.globalAlpha=opacity*.93;
      const bounds=side===0?[.133,.309,.607,.706]:[.74,.309,.607,.706];
      g.drawImage(archive,side*cw,0,cw,ch,...bounds);
      g.globalAlpha=opacity;
      g.fillStyle=lamplight;g.fillRect(0,0,1.74,1.24);
      g.fillStyle=gutterTone;g.fillRect(0,0,1.74,1.24);
    }
    const project=(u,v,t)=>{
      const [x,y]=paperGeometry(u,v,t);
      return [x+.08,y+.19];
    };
    function edge(t,dx=0,dy=0) {
      g.beginPath();
      for(let i=0;i<=18;i++){const [x,y]=project(i/18,0,t);g.lineTo(x+dx,y+dy);}
      for(let i=1;i<=7;i++){const [x,y]=project(1,i/7,t);g.lineTo(x+dx,y+dy);}
      for(let i=17;i>=0;i--){const [x,y]=project(i/18,1,t);g.lineTo(x+dx,y+dy);}
      g.closePath();
    }
    function surface(t,slot) {
      if(!hasArchive){grainFill(.65);return;}
      const tw=archive.naturalWidth/3,th=archive.naturalHeight;
      const margin=12+slot*5, face=t<.5?slot%2:1-slot%2;
      const uf=u=>face*tw+margin+(tw-2*margin)*(t<.5?1-u:u);
      const vf=v=>11+(th-22)*v;
      const screen=(u,v)=>{const [x,y]=project(u,v,t);return [x*scaleX,y*scaleY];};
      g.save();g.setTransform(1,0,0,1,0,0);
      for(let i=0;i<9;i++){
        const a=i/9,b=(i+1)/9;
        const A=[uf(a),vf(0)],B=[uf(b),vf(0)],C=[uf(b),vf(1)],D=[uf(a),vf(1)];
        const pa=screen(a,0),pb=screen(b,0),pc=screen(b,1),pd=screen(a,1);
        mapTri(g,archive,A,B,C,pa,pb,pc);
        mapTri(g,archive,A,C,D,pa,pc,pd);
      }
      g.restore();
    }
    function drawHardback(angle) {
      if(angle<=90)return;
      const board=(u,v)=>{
        const [x,y]=hardbackPoint(u,v,angle);
        return [x+.08,y+.19];
      };
      const top=board(1,0), bottom=board(1,1),hinge=board(0,1);
      const pts=[board(0,0),top,bottom,hinge];
      const finish=g.createLinearGradient(.74,0,Math.max(.75,top[0]),.03);
      finish.addColorStop(0,'#433222');finish.addColorStop(.73,'#6c5234');finish.addColorStop(1,'#473420');
      g.save();
      polygon(g,pts.map(([x,y])=>[x,y+.006]),'#342417');
      polygon(g,pts,finish);
      g.beginPath();g.moveTo(...top);g.lineTo(...bottom);g.lineTo(...hinge);
      g.strokeStyle='#ac9061';g.lineWidth=.003;g.stroke();
      g.restore();
    }
    function paint(t, reveal, spread=null, bookAngle=0) {
      g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);
      if(reveal<=0)return;
      g.setTransform(scaleX,0,0,scaleY,0,0);
      g.globalAlpha=reveal;
      drawHardback(bookAngle);
      // Three paper edges, not a thick dark slab. The right stack uses
      // the same page perimeter, offset only down into the bound block.
      if(bookAngle>99)for(let i=4;i>=1;i--){
        edge(1,0,i*.0034);
        g.fillStyle=i%2?'#b49973':'#70573a';
        g.fill();
      }
      g.save();
      for(let i=3;i>=0;i--){
        edge(0,-.012-i*.003,.023+i*.007);g.fillStyle='#26180c';g.globalAlpha=reveal*(.08+i*.032);g.fill();
      }
      g.restore();
      for(let i=4;i>=1;i--){
        edge(0,-i*.002,i*.005);
        g.fillStyle=i%2?'#bb9d73':'#816649';g.fill();
      }
      edge(0);g.save();g.clip();
      g.fillStyle=warm;g.fillRect(0,0,1.74,1.24);archivalFlat(0);
      g.restore();
      if(spread){
        edge(1);g.save();g.clip();
        g.fillStyle=warm;g.fillRect(0,0,1.74,1.24);archivalFlat(1);
        g.restore();
        for(const leaf of spread)turnSheet(leaf.p,leaf.leaf);
        return;
      }
      turnSheet(t);
      function turnSheet(t,slot=0){
      const bend=Math.sin(pi*t);
      if(bend>.01){
        const [fx,fy]=project(.88,.96,t);
        const r=.26+.21*bend;
        const shadow=g.createRadialGradient(fx,fy-.08,.02,fx,fy-.08,r);
        shadow.addColorStop(0,'rgba(55,31,15,'+(.36*bend)+')');
        shadow.addColorStop(1,'#39200d00');
        g.save();edge(0);g.clip();g.fillStyle=shadow;g.fillRect(0,0,1.74,1.24);g.restore();
        if(spread){g.save();edge(1);g.clip();g.fillStyle=shadow;g.fillRect(0,0,1.74,1.24);g.restore();}
      }
      edge(t);g.save();g.clip();
      const left=mix(.13,.71,span(t,.34,.69)), right=left+.63;
      const shade=g.createLinearGradient(left,0,right,.095);
      shade.addColorStop(0,'#b39161');shade.addColorStop(.24,'#dcc394');
      shade.addColorStop(.62,'#f0dcad');shade.addColorStop(1,'#c9a97c');
      g.fillStyle=shade;g.fillRect(0,0,1.74,1.24);
      surface(t,slot);
      const faceTone=.61*Math.sin(pi*t);
      const side=project(.99,.95,t), fold=project(.42,.51,t);
      const roll=g.createLinearGradient(.74,.68,side[0]+(t<.5?-.018:.018),side[1]);
      roll.addColorStop(0,'rgba(43,25,14,'+(.25+faceTone*.57)+')');
      roll.addColorStop(.26,'rgba(70,42,20,'+(.25+faceTone*.32)+')');
      roll.addColorStop(.73,'rgba(147,94,42,'+(.10+faceTone*.17)+')');
      roll.addColorStop(1,'rgba(181,131,70,.08)');
      g.fillStyle=roll;g.fillRect(0,0,1.74,1.24);
      const grainShade=g.createLinearGradient(fold[0]-.12,fold[1]+.085,fold[0]+.13,fold[1]-.055);
      grainShade.addColorStop(0,'rgba(67,38,18,0)');
      grainShade.addColorStop(.46,'rgba(75,43,17,'+(.24*faceTone)+')');
      grainShade.addColorStop(1,'rgba(67,38,18,0)');
      g.fillStyle=grainShade;g.fillRect(0,0,1.74,1.24);
      if(bend>.04){
        const [foldX,foldY]=project(.57,.5,t);
        const glint=g.createLinearGradient(foldX-.16,foldY-.03,foldX+.12,foldY+.025);
        glint.addColorStop(0,'#6b452300');
        glint.addColorStop(.33,'rgba(77,43,17,'+(.26*bend)+')');
        glint.addColorStop(.6,'rgba(255,229,174,'+(.18*bend)+')');
        glint.addColorStop(1,'#ffe5ae00');
        g.fillStyle=glint;g.fillRect(0,0,1.74,1.24);
      }
      g.restore();
      g.globalAlpha=reveal*.53;
      edge(t);g.lineWidth=.004;g.strokeStyle='#825d38';g.stroke();
      g.globalAlpha=reveal;
      }
      g.globalAlpha=1;
    }
    return {canvas,paint,rect:()=>canvas.getBoundingClientRect()};
  }
  const floating = Object.freeze(/*FLIGHT_PROFILE*/{"open":495,"from":680,"duration":1050,"arc":13,"lean":-4.1,"skew":2.05,"rise":36,"peel":0.12,"glow":0.66,"ink":0.625,"fadeStart":0.54,"shade":0.39,"texture":0.2,"hold":0.11,"drive":0.54,"finishEdge":0.13,"chromeLead":140,"floatLift":26,"bloom":0.43});
  function floatingTimeline(t){
    const phase=t<floating.open?'open':t<floating.from?'glow': t<floating.from+floating.duration*.93?'flight':'reveal';
    return {phase,leaves:0};
  }
  function floatingPose(u, src, dst, p=floating){
    if(u>=1)return {x:0,y:0,sx:1,sy:1,angle:0,skew:0};
    const v=clamp(u), k=clamp((v-p.hold)/(1-p.hold)), travel=ease(k)*(.57+p.drive*.26)+(1-Math.pow(1-k,2.1))*(.43-p.drive*.26);
    const peel=span(v,0,p.peel), sweep=Math.sin(pi*v), release=Math.pow(1-v,1.3);
    return {x:(src.left-dst.left)*(1-travel)+p.arc*sweep,
      y:(src.top-dst.top)*(1-travel)-p.rise*peel*release-(p.floatLift??0)*Math.pow(sweep,1.55),
      sx:mix(src.width/dst.width,1,travel)*(1-.125*peel*release),
      sy:mix(src.height/dst.height,1,travel),
      angle:p.lean*sweep*(.78+.22*travel),skew:p.skew*sweep};
  }
  function mount(dialog,drawFigure){
    const images={};
    for(const el of dialog.querySelectorAll('[data-motion-source]'))images[el.dataset.motionSource]=el;
    images.scene=dialog.querySelector('.folio-pixel-view');
    const stages={open:dialog.querySelector('.book-motion-intro'),leaf:dialog.querySelector('.book-motion-leaf')};
    let tick=0, resize=null, active=null, watchdog=0, moved=null;
    function detach(canvas){
      const r=canvas.getBoundingClientRect();
      moved={p:canvas.parentNode,next:canvas.nextSibling};
      Object.assign(canvas.style,{position:'fixed',inset:'auto',transform:'none',
        left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',zIndex:'20'});
      dialog.append(canvas);
    }
    let continuous=null, preview=null, recoil=0;
    function clearPreview(){cancelAnimationFrame(recoil);recoil=0;preview?.canvas.remove();preview=null;}
    function cancelPreview(button,angle){
      if(!preview||!angle){clearPreview();return;}
      cancelAnimationFrame(recoil);
      const start=performance.now();
      const retract=now=>{
        const t=clamp((now-start)/210);
        preview?.paint(0,span(angle*(1-ease(t)),24,70));
        if(t<1)recoil=requestAnimationFrame(retract);else clearPreview();
      };
      recoil=requestAnimationFrame(retract);
    }
    function previewContinuous(button,angle){
      if(angle<2&&!preview)return;
      if(root.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
      preview??=livePaper(button,images.paper,images.archivalPaper);
      preview?.paint(0,span(angle,24,70));
    }
    function stageBridge(state,handoff) {
      const study=state.button.closest('.history-room');
      const studyRect=state.studyRect;
      const ghost=study.cloneNode(false);
      for(const el of study.querySelectorAll(':scope > .book-topbar, :scope > .book-cover-stage, :scope > .book-dock'))ghost.append(el.cloneNode(true));
      ghost.classList.add('live-study-ghost');
      ghost.setAttribute('aria-hidden','true');ghost.inert=true;
      for(const el of ghost.querySelectorAll('[id]'))el.removeAttribute('id');
      const paint=ghost.querySelector('.live-book-paper');
      if(paint&&state.paper)paint.getContext('2d').drawImage(state.paper.canvas,0,0);
      Object.assign(ghost.style,{left:studyRect.left+'px',top:studyRect.top+'px',width:studyRect.width+'px',height:studyRect.height+'px'});
      ghost.style.transformOrigin='0 0';
      ghost.style.transform=study.style.transform;
      state.ghost=ghost;
      dialog.append(ghost);
      state.study.style.removeProperty('transform');
      dialog.dataset.liveOpening='bridge';
      if(state.fixedTurn)state.fixedTurn.el.hidden=true;
      handoff();
      const folio=dialog.querySelector('.history-folio');
      const section=folio.closest('.book-result-stage');
      const bar=study.querySelector('.book-topbar');
      for(const part of [section,bar])if(part&&!part.inert){part.inert=true;state.blocks.push(part);}
      state.bar=bar;
      state.folio=folio;
      const paper=folio.querySelector('.history-paper');
      const target=folio.getBoundingClientRect();
      const canvasRect=paint.getBoundingClientRect();
      const point=(u,v)=>{const g=paperGeometry(u,v,0);return [canvasRect.left+g[0]*canvasRect.width/1.74,canvasRect.top+g[1]*canvasRect.height/1.24];};
      const a=point(1,0),b=point(0,1);
      const source={left:a[0]+2,top:a[1]+2,width:b[0]-a[0]-4,height:b[1]-a[1]-4};
      if(!(source.width>3&&target.width>3))throw Error('folio geometry');
      folio.classList.add('archive-flight-paper');
      folio.style.setProperty('--flight-texture',floating.texture);
      state.flightPaper=folio;
      const mountGlow=state.glow;
      return () => {
        const time={duration:floating.duration,fill:'both',easing:'linear'};
        const keys=Array.from({length:19},(_,i)=>{
          const offset=i/18,{x,y,sx,sy,angle,skew}=floatingPose(offset,source,target);
          return {offset,transform:'translate('+x+'px,'+y+'px) rotate('+angle+'deg) skewX('+skew+'deg) scale('+sx+','+sy+')',
            filter:'drop-shadow(0 '+(Math.sin(pi*offset)*9)+'px '+(Math.sin(pi*offset)*8)+'px rgb(19 11 4 / '+(floating.shade*Math.sin(pi*offset))+'))'};
        });
        const mk=(el,k)=>el.animate(k,time);
        const move=mk(folio,keys);
        const shell=folio.querySelector(".folio-continuous-shell");
        const ink=[...paper.children].filter(e=>!e.matches('.folio-binding,.folio-leaf-stack'));
        state.animations=[move, mk(shell,[{"--flight-binding":floating.finishEdge??1},{"--flight-binding":floating.finishEdge??1,offset:.62},{"--flight-binding":1}]), ...ink.map(e=>mk(e,[{opacity:0},{opacity:0,offset:floating.ink},{opacity:1,offset:.96},{opacity:1}])),
          mk(folio,[{'--flight-texture':floating.texture},{'--flight-texture':floating.texture,offset:.53},{'--flight-texture':0}]),
          mk(ghost,[{opacity:1},{opacity:1,offset:floating.fadeStart},{opacity:.42,offset:.79},{opacity:0}]),
          mk(bar,[{opacity:0},{opacity:0,offset:.75},{opacity:1}])];
        for(const el of [folio.querySelector('.book-tabs'), ...section.querySelectorAll(':scope > :not(.history-folio)')]){
          if(el)state.animations.push(mk(el,[{opacity:0},{opacity:0,offset:.86},{opacity:1}]));
        }
        if(mountGlow)state.animations.push(mountGlow.animate([{opacity:state.glowPower??floating.glow},{opacity:0}],{duration:floating.duration*.36,fill:'both'}));
        return move.finished;
      };
    }

    function clearContinuous() {
      if(!continuous)return;
      const {button,blocks,paper,ghost,animations,folio,bar,onResize,study,chrome,fixedTurn}=continuous;
      if(fixedTurn){fixedTurn.el.hidden=true;fixedTurn.el.classList.remove('book-live-fixed-skip');study.insertBefore(fixedTurn.el,fixedTurn.next);}
      study?.style.removeProperty('transform');
      for(const el of chrome??[])el.style.removeProperty('opacity');
      if(onResize)root.removeEventListener('resize',onResize);
      folio?.style.removeProperty('opacity');bar?.style.removeProperty('opacity');
      for(const a of animations??[])a.cancel();
      continuous.flightPaper?.classList.remove('archive-flight-paper');
      continuous.flightPaper?.style.removeProperty('--flight-texture');
      continuous.glow?.remove();
      ghost?.remove();
      paper?.canvas.remove();
      button.style.removeProperty('--cover-back');
      button.style.removeProperty('--paper-layer');
      for(const el of blocks)el.inert=false;
      button.classList.remove('live-open');
      button.style.removeProperty('--book-turn');
      delete dialog.dataset.liveOpening;
      delete dialog.dataset.openingStep;
      delete dialog.dataset.activeBookLeaves;
      continuous=null;
    }
    function playContinuous(button, {angle=0,velocity=0,handoff,done}={}) {
      const prepared=preview;
      preview=null;
      cancelAnimationFrame(recoil);recoil=0;
      stop();
      const blocks=[button.closest('.book-cover-stage'),dialog.querySelector('.book-topbar'),dialog.querySelector('.book-dock')].filter(el=>el&&!el.inert);
      for(const el of blocks)el.inert=true;
      const paper=prepared??livePaper(button,images.paper,images.archivalPaper);
      const study=button.closest('.history-room');
      const studyRect=study.getBoundingClientRect();
      const chrome=[...study.querySelectorAll('.book-topbar,.book-cover-heading,.book-open-hint,.book-draw-options,.book-count-bar,.book-tray,.book-cover-cta,.book-dock,.book-volume-badge')];
      const turn=study.querySelector('.book-turn-stage');
      const fixedTurn=turn?{el:turn,next:turn.nextSibling}:null;
      if(fixedTurn){turn.classList.add('book-live-fixed-skip');dialog.append(turn);}
      continuous={button,blocks,paper,study,studyRect,chrome,fixedTurn};
      dialog.dataset.liveOpening='turn';
      button.classList.add('live-open');
      const length=floating.from+floating.duration;
      const path=releasePath(angle,velocity,174,floating.open);
      const state=continuous;
      if(paper){
        const stronger=dialog.querySelector(".history-paper")?.matches(".rank-ssr,.rank-ur")?1.12:1;
        state.glowPower=floating.glow*stronger;
        const glow=document.createElement('div');glow.className='archive-gutter-glow';glow.setAttribute('aria-hidden','true');
        const r=paper.canvas.getBoundingClientRect();
        Object.assign(glow.style,{left:(r.left+.66*r.width/1.74)+'px',top:(r.top+.41*r.height/1.24)+'px',
          width:Math.max(48,r.width*(floating.bloom??.38))+'px',height:Math.max(36,r.height*.23)+'px',opacity:0});
        dialog.append(glow);state.glow=glow;
      }
      function draw(t) {
        const rotate=path(t);
        dialog.dataset.openingStep=floatingTimeline(t).phase;
        if(t<=floating.open||!state.coverSettled){
          button.style.setProperty('--book-turn',rotate+'deg');
          button.style.setProperty('--cover-back',rotate>=90?'1':'0');
          button.style.setProperty('--paper-layer',rotate>=93?'4':'2');
          paper?.paint(0,span(rotate,24,70),rotate>=90?[]:null,rotate);
          if(t>=floating.open)state.coverSettled=true;
        }
        const v=span(t,floating.open-15,floating.from);
        if(state.glow)state.glow.style.opacity=String(v*(state.glowPower??floating.glow));
        for(const el of chrome)el.style.opacity=String(1-span(t,Math.max(30,floating.open-(floating.chromeLead??44)),floating.from-30));
      }
      const started=performance.now();
      function finish() {if(!continuous)return;stop();done?.();}
      function step(now) {
        if (!continuous || !dialog.open) {stop();return;}
        const t=now-started;
        draw(t);
        if(t>=floating.from) {
          try{
            const animate=stageBridge(continuous,handoff);
            const completion=animate();
            const follow=()=>{if(continuous!==state)return;const progress=state.animations[0]?.effect?.getComputedTiming().progress??0;if(progress>=.86){dialog.dataset.openingStep='reveal';return;}tick=requestAnimationFrame(follow);};
            tick=requestAnimationFrame(follow);
            completion.then(finish,()=>{if(continuous===state)finish();});
          }catch{finish();}
        } else tick=requestAnimationFrame(step);
      }
      draw(0);
      continuous.onResize=finish;
      root.addEventListener('resize',finish,{once:true});
      watchdog=setTimeout(finish,length+500);
      tick=requestAnimationFrame(step);
    }
    function stop(){
      clearContinuous();
      for(const a of dialog.querySelector('.history-paper')?.getAnimations()??[])if(a.id==='folio-advance')a.cancel();
      clearPreview();
      cancelAnimationFrame(tick);tick=0;
      clearTimeout(watchdog);watchdog=0;
      resize?.disconnect();resize=null;
      dialog.removeAttribute('data-book-bridge');
      dialog.style.removeProperty('--result-bridge-opacity');
      if(active){
        active.hidden=true;delete active.dataset.motion;active.removeAttribute('style');
        if(moved){moved.p.insertBefore(active,moved.next);moved=null;}
        active=null;
      }
    }
    function size(canvas){
      const rect=canvas.getBoundingClientRect(),ratio=Math.min(1.55,root.devicePixelRatio||1);
      const width=Math.max(1,Math.round(rect.width*ratio)),height=Math.max(1,Math.round(rect.height*ratio));
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
      return canvas.width>=80&&canvas.height>=80;
    }
    function play(mode,{card,oldCard,label,from=0,handoff,done}={}){
      stop();
      const canvas=mode==='open'?stages.open:stages.leaf;
      if(!canvas||!canvas.getContext('2d')||!ready(images.paper)||root.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return false;
      canvas.hidden=false;active=canvas;canvas.dataset.motion=mode;
      if(!size(canvas)){stop();return false;}
      let art;
      try{art=artFor(images,card,drawFigure,label,oldCard);frame(canvas,art,mode,0,from);}
      catch{stop();return false;}
      const start=performance.now();
      let blended=false;
      function finish(){if(canvas!==active)return;stop();done?.();}
      watchdog=setTimeout(finish,duration[mode]+260);
      if(typeof ResizeObserver!=='undefined'){resize=new ResizeObserver(()=>size(canvas));resize.observe(canvas);}
      function step(now){
        if(canvas!==active||!dialog.open){stop();return;}
        const raw=clamp((now-start)/duration[mode]);
        try{
          frame(canvas,art,mode,raw,from);
          if(mode==='open'&&raw>=.82&&handoff&&!blended){
            blended=true;
            detach(canvas);
            dialog.setAttribute('data-book-bridge','');
            dialog.style.setProperty('--result-bridge-opacity','0');
            handoff();
            const rect=canvas.getBoundingClientRect();
            const scene=dialog.querySelector('.folio-scene')?.getBoundingClientRect();
            if(scene&&scene.width>0&&rect.width>0){
              const sx=canvas.width/rect.width,sy=canvas.height/rect.height;
              art.target={x:(scene.left-rect.left)*sx,y:(scene.top-rect.top)*sy,w:scene.width*sx,h:scene.height*sy};
            }
          }
        }catch{finish();return;}
        if(blended){
          const amount=span(raw,art.target?.894:.82,1);
          canvas.style.opacity=String(1-amount);
          dialog.style.setProperty('--result-bridge-opacity',String(amount));
        }else if(mode!=='open')canvas.style.opacity=String(1-span(raw,.69,1));
        if(raw<1)tick=requestAnimationFrame(step);
        else finish();
      }
      tick=requestAnimationFrame(step);
      return true;
    }
    function advance(){
      if(root.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
      const paper=dialog.querySelector('.history-paper');
      if(!paper)return;
      paper.getAnimations().forEach(a=>{if(a.id==='folio-advance')a.cancel();});
      const a=paper.animate([{opacity:.42,transform:'translate(-10px,12px) scale(.987) rotate(-1.3deg)'},{opacity:1,transform:'none'}],{duration:410,easing:'cubic-bezier(.16,.66,.32,1)'});
      a.id='folio-advance';
    }
    return {play,stop,playContinuous,previewContinuous,clearPreview,cancelPreview,advance};
  }
  root.ShanheBookMotion={pose,mesh,duration,mount,artFor,frame,releasePath,paperGeometry,hardbackPoint,openingTimeline,floatingTimeline,floatingPose};
})(globalThis);
