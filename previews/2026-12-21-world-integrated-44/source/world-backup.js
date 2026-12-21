(function(root){
  'use strict';
  const FORMAT='shanhe-full-backup', VERSION=1, ACH_KEY='shanhe-achievements-v1';
  const object=o=>!!o && typeof o==='object' && !Array.isArray(o);
  const validAchievements=value=>value===null || (object(value) && value.version===1 &&
    object(value.unlocked) && object(value.claimed) && object(value.stats));

  function decode(S, text){
    const input=JSON.parse(text);
    if(!object(input))throw Error('无效存档');
    if(!Object.hasOwn(input,'backupFormat'))return {world:S.restore(text),complete:false};
    if(input.backupFormat!==FORMAT || input.backupVersion!==VERSION || !validAchievements(input.achievements))
      throw Error('完整备份结构不兼容');
    return {world:S.restore(text),complete:true,achievements:input.achievements};
  }
  function encode(S, world, achievements){
    const plain=S.serialize(world);
    return plain.slice(0,-1)+',"backupFormat":'+JSON.stringify(FORMAT)+
      ',"backupVersion":'+VERSION+',"achievements":'+JSON.stringify(achievements)+'}';
  }
  function create(S, storage, key){
    let achievements=null;
    const adapter={
      getItem:k=>k===ACH_KEY && achievements!==null?JSON.stringify(achievements):null,
      setItem(k,value){if(k===ACH_KEY){const next=JSON.parse(value);if(validAchievements(next))achievements=next;}},
      removeItem(k){if(k===ACH_KEY)achievements=null;}
    };
    function replaceAchievements(next){
      achievements=next;
      S.setAchievementStorage(adapter);
    }
    function loadLegacyAchievements(){
      try{const raw=storage.getItem(ACH_KEY), value=raw ? JSON.parse(raw) : null;
        if(validAchievements(value))replaceAchievements(value);
      }catch{}
    }
    function load(text){
      const record=decode(S,text);
      if(record.complete)replaceAchievements(record.achievements);
      return record.world;
    }
    function save(world, profile=achievements){
      storage.setItem(key,encode(S,world,profile));
    }
    function install(record){
      save(record.world,record.complete?record.achievements:achievements);
      if(record.complete)replaceAchievements(record.achievements);
    }
    function claim(world, action){
      const before=achievements===null?null:structuredClone(achievements);
      const snapshot={
        economy:structuredClone(S.ensureEconomy(world)),tickets:world.tickets,
        events:world.events.slice(),history:world.history.slice(),eventSequence:world.eventSequence
      };
      try{
        const result=action();
        if(!(result.ok || result.count>0))return result;
        save(world);
        return result;
      }catch(error){
        Object.assign(world,snapshot);
        replaceAchievements(before);
        throw error;
      }
    }
    replaceAchievements(null);
    return {loadLegacyAchievements,load,save,install,claim,
      decode:text=>decode(S,text),exportFull:world=>encode(S,world,achievements)};
  }
  root.ShanheBackup={create,decode,encode};
  if(typeof module!=='undefined' && module.exports)module.exports=root.ShanheBackup;
})(globalThis);
