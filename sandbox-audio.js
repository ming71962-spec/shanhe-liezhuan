(function(root){
  'use strict';

  const intervals={ click:.095,brush:.16,land:.16,draw:.21,rare:.55,thunder:.8,rain:.35,blade:.29,cannon:.7,horn:1.8,buildTap:1.35,buildDone:.85,treeFall:.8,huntKill:.75,wolfBite:.9,treeContest:3 };
  const presets={
    click:[[370,520,.075,.20,'sine']],
    brush:[[155,260,.10,.17,'triangle']],
    land:[[240,430,.13,.22,'triangle']],
    draw:[[390,610,.12,.21,'sine'],[650,820,.13,.15,'sine',.075]],
    rare:[[523,548,.20,.22,'triangle'],[659,691,.21,.19,'sine',.07],[784,823,.28,.19,'sine',.14],[1047,1095,.27,.11,'sine',.22]],
    thunder:[[67,37,.42,.25,'sine']],
    rain:[],
    buildTap:[[475,310,.062,.085,'triangle']],
    buildDone:[[415,438,.12,.10,'sine'],[550,610,.15,.09,'sine',.06]],
    treeFall:[[130,69,.19,.14,'triangle']],
    huntKill:[[340,250,.11,.085,'sine']],
    wolfBite:[[215,104,.11,.11,'triangle']],
    treeContest:[[392,410,.22,.12,'sine'],[587,620,.27,.10,'sine',.09]],
    blade:[[830,420,.075,.09,'triangle']],
    cannon:[[94,43,.22,.19,'sine']],
    horn:[[147,154,.32,.25,'triangle'],[196,199,.31,.16,'sine',.12],[220,214,.38,.15,'triangle',.23]]
  };
  const noisePresets={thunder:[.52,255,.40,'lowpass'],rain:[.26,1370,.15,'lowpass'],
    treeFall:[.22,570,.15,'lowpass'],wolfBite:[.13,920,.13,'bandpass'],
    blade:[.08,1240,.12,'bandpass'],cannon:[.29,385,.24,'lowpass'],brush:[.06,760,.10,'lowpass']};

  function create(){
    let context=null, master=null, air=null, enabled=true, last=-Infinity, pending=null;
    const played=new Map();

    function unlock(){
      if(!enabled || pending)return pending;
      if(context?.state==='running')return Promise.resolve();
      const Audio=root.AudioContext??root.webkitAudioContext;
      if(!Audio)return undefined;
      try{
        if(!context){
          context=new Audio();
          master=context.createGain();master.gain.value=.24;master.connect(context.destination);
        }
        pending=Promise.resolve(context.resume()).catch(()=>{}).finally(()=>{pending=null;});
        return pending;
      }catch{return undefined;}
    }

    function setEnabled(value){
      enabled=Boolean(value);
      if(context&&master)master.gain.setTargetAtTime(enabled ? .24 : 0,context.currentTime,.035);
    }

    function envelope(node,at,length,peak){
      node.gain.setValueAtTime(.001,at);
      node.gain.exponentialRampToValueAtTime(peak,at+Math.min(.025,length/4));
      node.gain.exponentialRampToValueAtTime(.001,at+length);
      node.connect(master);
    }

    function airBuffer(){
      if(air)return air;
      const n=Math.floor(context.sampleRate*.65);
      air=context.createBuffer(1,n,context.sampleRate);
      const data=air.getChannelData(0);
      let seed=45231;
      for(let i=0;i<n;i++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        data[i]=seed/2147483648-1;
      }
      return air;
    }

    function play(kind){
      if(!enabled || !Object.hasOwn(presets,kind))return false;
      if(context?.state!=='running'){
        if(pending)pending.then(()=>{if(context?.state==='running')play(kind);});
        return false;
      }
      const now=context.currentTime;
      const scenic=['buildTap','buildDone','treeFall','huntKill','wolfBite','treeContest'].includes(kind);
      if(now-last<(scenic?.24:.041) || now-(played.get(kind)??-Infinity)<intervals[kind])return false;
      last=now;played.set(kind,now);
      for(const [from,to,length,peak,shape,delay=0] of presets[kind]){
        const osc=context.createOscillator(), env=context.createGain(), at=now+.008+delay;
        osc.type=shape;osc.frequency.setValueAtTime(from,at);
        osc.frequency.exponentialRampToValueAtTime(to,at+length);
        osc.connect(env);envelope(env,at,length,peak);osc.start(at);osc.stop(at+length+.015);
      }
      const config=noisePresets[kind];
      if(config){
        const [length,frequency,peak,type]=config, source=context.createBufferSource(), filter=context.createBiquadFilter(), env=context.createGain();
        source.buffer=airBuffer();filter.type=type;filter.frequency.value=frequency;filter.Q.value=.6;
        source.connect(filter);filter.connect(env);envelope(env,now+.008,length,peak);source.start(now+.008);source.stop(now+length+.025);
      }
      return true;
    }

    return {unlock,setEnabled,play};
  }

  root.ShanheAudio={create};
})(globalThis);
