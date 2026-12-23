(function(root){
  'use strict';
  // Metadata only: future mode launcher can discover these descriptors.
  // No localStorage writes, reward issuance, multiplayer claims or entry points.
  const registry=new Map(),validModes=new Set(['solo','pve','pvp']);
  const allowed=new Set(['id','name','description','icon','modes']);
  const nonempty=(s,n,field)=>{
    if(typeof s!=='string'||!s.trim()||s.length>n)throw new TypeError('Invalid '+field);
    return s.trim();
  };
  function register(spec){
    if(!spec||typeof spec!=='object'||Array.isArray(spec)||Object.keys(spec).some(k=>!allowed.has(k)))
      throw new TypeError('Invalid minigame schema');
    const id=spec.id;
    if(typeof id!=='string'||!/^mini:[a-z][a-z0-9_-]{0,63}$/.test(id)||registry.has(id))throw new TypeError('Invalid or duplicate minigame id');
    if(!Array.isArray(spec.modes)||!spec.modes.length||spec.modes.some(mode=>!validModes.has(mode)))throw new TypeError('Invalid modes');
    const icon=spec.icon??'game';
    if(typeof icon!=='string'||!(/^[a-z][a-z0-9_-]{0,63}$/).test(icon))throw new TypeError('Invalid icon');
    const info=Object.freeze({id,name:nonempty(spec.name,80,'name'),description:nonempty(spec.description,1200,'description'),
      icon,modes:Object.freeze([...new Set(spec.modes)]),saveNamespace:'minigames.'+id.slice(5)+'.v1',
      status:'metadata-only',rewardStatus:'unconfigured'});
    registry.set(id,info);return info;
  }
  const api=Object.freeze({schemaVersion:1,register,get:id=>registry.get(id)??null,list:()=>Object.freeze([...registry.values()])});
  root.ShanheMiniGames=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
