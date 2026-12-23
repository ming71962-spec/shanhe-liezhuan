(function(root){
  'use strict';
  // Dedicated design registry for the free world. Never written into cards,
  // card data or the shared Arena combat engine. Only runtime timers use existing
  // v13 actor fields. No registrations by default.
  const definitions=new Map(),byCard=new Map();
  const kinds=new Set(['single','summon','aura','building']);
  const targets=new Set(['self','enemy','allies','area','tile','structure','camp','none']);
  const clocks=new Set(['battle-seconds','world-ticks']);
  const allowed=new Set(['id','kind','name','description','icon','trigger','target','clock','cooldown','radius','duration','visual','blueprint','implementation']);
  const token=/^[a-z][a-z0-9_-]{0,63}$/;
  const requireText=(value,max,field)=>{
    if(typeof value!=='string'||!value.trim()||value.length>max)throw new TypeError('Invalid '+field);
    return value.trim();
  };
  const optionalToken=(value,field)=>{
    if(value==null)return null;
    if(typeof value!=='string'||!token.test(value))throw new TypeError('Invalid '+field);
    return value;
  };
  const optionalNumber=(value,field)=>{
    if(value==null)return null;
    if(!Number.isFinite(value)||value<0)throw new TypeError('Invalid '+field);
    return value;
  };
  function register(spec,cardKeys=[]){
    if(!spec||typeof spec!=='object'||Array.isArray(spec)||Object.keys(spec).some(k=>!allowed.has(k)))
      throw new TypeError('Invalid ability schema');
    const {id,kind}=spec;
    if(typeof id!=='string'||!/^world:[a-z][a-z0-9_-]{0,63}$/.test(id)||definitions.has(id))throw new TypeError('Invalid or duplicate world ability id');
    if(!kinds.has(kind)||!Array.isArray(cardKeys))throw new TypeError('Invalid ability kind or card keys');
    const keys=Object.freeze([...new Set(cardKeys.map(key=>requireText(key,160,'card key')))]);
    const clock=spec.clock??null,target=spec.target??null;
    if(clock!=null&&!clocks.has(clock)||target!=null&&!targets.has(target))throw new TypeError('Invalid clock or target');
    const cooldown=optionalNumber(spec.cooldown,'cooldown'),duration=optionalNumber(spec.duration,'duration');
    if((cooldown!=null||duration!=null)&&clock==null)throw new TypeError('Time values require an explicit clock');
    const blueprint=optionalToken(spec.blueprint,'blueprint');
    if(blueprint!=null&&kind!=='building')throw new TypeError('Blueprint requires building kind');
    const implementation=spec.implementation??null;
    // Explicit, whitelisted world-only implementation; arbitrary executable
    // callbacks and mismatched metadata can never grant combat powers.
    const banner=implementation==='banner-guard'&&kind==='aura'&&target==='allies'&&
      clock==='battle-seconds'&&cooldown===8&&duration===3&&spec.radius===4&&blueprint===null;
    const repair=implementation==='urgent-repair'&&kind==='building'&&target==='structure'&&
      clock==='world-ticks'&&cooldown===8&&duration===null&&spec.radius==null&&blueprint===null;
    const rescue=implementation==='well-rescue'&&kind==='aura'&&target==='area'&&
      clock==='world-ticks'&&cooldown===12&&duration===null&&spec.radius===2&&blueprint===null;
    const mentor=implementation==='wood-mentor'&&kind==='aura'&&target==='allies'&&
      clock==='world-ticks'&&cooldown===24&&duration===null&&spec.radius===8&&blueprint===null;
    const medic=implementation==='shelter-medic'&&kind==='single'&&target==='allies'&&
      clock==='world-ticks'&&cooldown===24&&duration===null&&spec.radius===8&&blueprint===null;
    const relief=implementation==='grain-relief'&&kind==='single'&&target==='camp'&&
      clock==='world-ticks'&&cooldown===80&&duration===null&&spec.radius==null&&blueprint===null;
    const granary=implementation==='relief-granary'&&kind==='building'&&target==='structure'&&
      clock===null&&cooldown===null&&duration===null&&spec.radius==null&&blueprint==='granary';
    const spirit=implementation==='spirit-guard'&&kind==='summon'&&target==='allies'&&
      clock==='battle-seconds'&&cooldown===18&&duration===8&&spec.radius===3.5&&blueprint===null;
    const breaker=implementation==='line-breaker'&&kind==='single'&&target==='enemy'&&
      clock==='battle-seconds'&&cooldown===9&&duration===.6&&spec.radius==null&&blueprint===null;
    if(implementation!==null&&!banner&&!repair&&!rescue&&!mentor&&!medic&&!relief&&!granary&&!spirit&&!breaker)throw new TypeError('Invalid world implementation');
    if(implementation&&keys.some(key=>(byCard.get(key)??[]).some(id=>definitions.get(id).implementation===implementation)))
      throw new TypeError('Duplicate implementation for card');
    const def=Object.freeze({id,kind,name:requireText(spec.name,80,'name'),description:requireText(spec.description,1200,'description'),
      icon:optionalToken(spec.icon,'icon')??kind,trigger:optionalToken(spec.trigger,'trigger'),target,clock,cooldown,
      radius:optionalNumber(spec.radius,'radius'),duration,visual:optionalToken(spec.visual,'visual'),blueprint,
      cardKeys:keys,mode:'world',implementation,status:implementation?'implemented':'metadata-only'});
    definitions.set(id,def);
    for(const key of keys){
      const ids=byCard.get(key)??[];
      byCard.set(key,[...ids,id]);
    }
    return def;
  }
  const resolve=card=>Object.freeze((byCard.get(card?.key)??[]).map(id=>definitions.get(id)));
  const api=Object.freeze({schemaVersion:1,register,resolve,get:id=>definitions.get(id)??null,
    list:()=>Object.freeze([...definitions.values()])});
  root.ShanheWorldAbilities=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
