(function(root){
  'use strict';
  // Dedicated design registry for the free world. Never written into cards,
  // v13 saves or the shared Arena combat engine. No registrations by default.
  const definitions=new Map(),byCard=new Map();
  const kinds=new Set(['single','summon','aura','building']);
  const targets=new Set(['self','enemy','allies','area','tile','structure','camp','none']);
  const clocks=new Set(['battle-seconds','world-ticks']);
  const allowed=new Set(['id','kind','name','description','icon','trigger','target','clock','cooldown','radius','duration','visual','blueprint']);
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
    const def=Object.freeze({id,kind,name:requireText(spec.name,80,'name'),description:requireText(spec.description,1200,'description'),
      icon:optionalToken(spec.icon,'icon')??kind,trigger:optionalToken(spec.trigger,'trigger'),target,clock,cooldown,
      radius:optionalNumber(spec.radius,'radius'),duration,visual:optionalToken(spec.visual,'visual'),blueprint,
      cardKeys:keys,mode:'world',status:'metadata-only'});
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
