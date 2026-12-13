'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
require('../historical-cards.js');
require('../world.js');
require('../history-book-data.js');
require('../card-provider.js');
require('../history-book.js');
require('../rewards.js');
require('../arena-abilities.js');
require('../arena-maps.js');
require('../arena-sim.js');
require('../pve.js');
const {Shanhe:S, ShanheCardProvider:C}=globalThis;

test('Excel roster produces unique legal sandbox templates and preserves card identity',()=>{
  const catalog=S.cardCatalog();
  assert.equal(catalog.filter(card=>card.key.startsWith('hist:')).length,2000);
  assert.equal(new Set(catalog.map(card=>card.key)).size,catalog.length);
  assert.ok(catalog.every(S.validCardTemplate));
  const cao=catalog.find(card=>card.name==='曹操');
  assert.equal(cao.rank,'SR+');
  assert.equal(C.record(cao.key).attributes.might,78);
  assert.ok(catalog.some(card=>card.tier===4));
  assert.ok(catalog.filter(card=>card.tier===2).length>=20);
});

test('public roster excludes the workbook’s legacy game write-ups, wishes and talent entries',()=>{
  const records=C.records();
  assert.equal(records.length,2000);
  assert.equal(records.filter(card=>card.appearanceEstimated).length,1797);
  assert.equal(records.filter(card=>card.controversy).length,37);
  assert.equal(records.filter(card=>card.biography!==null).length,0);
  assert.equal(records.filter(card=>card.wish!==null).length,0);
  assert.equal(records.filter(card=>card.talents.length).length,0);
  assert.equal(records.filter(card=>card.sourceLead!==null).length,0);
});

test('scoped draws use host tickets and persist valid residents in an old-format save',()=>{
  const legacy=S.create(1234);
  legacy.tickets=1;
  const world=S.restore(S.serialize(legacy));
  const [card]=S.draw(world,1,0,template=>template.key.startsWith('hist:'));
  assert.equal(world.tickets,0);
  assert.equal(world.cards.length,1);
  assert.deepEqual(S.draw(world,1),[]);
  assert.equal(S.deploy(world,card.id,-1),null);
  assert.equal(world.cards.length,1);
  const pos=world.map.tiles.findIndex((_,p)=>S.isWalkable(world.map,p));
  const unit=S.deploy(world,card.id,pos);
  const restored=S.restore(S.serialize(world));
  assert.equal(restored.units.find(person=>person.id===unit.id).card.key,card.key);
  assert.ok(unit.attrs.every(Number.isFinite));
});

test('book reveal restores an already saved hand without charging again and rolls back failed writes',()=>{
  const book=globalThis.ShanheHistoryBook;
  const world=S.create(37);
  const original=S.serialize(world);
  const values=new Map();
  const storage={setItem:(key,value)=>values.set(key,value),getItem:key=>values.get(key)??null};
  assert.throws(()=>book.settle(world,1,null,storage,()=>false),/存档/);
  assert.equal(S.serialize(world),original);
  assert.equal(book.recovered(world,storage),null);
  let saved;
  const cards=book.settle(world,5,null,storage,()=>{saved=S.serialize(world);return true;},3);
  const restored=S.restore(saved);
  assert.deepEqual(book.recovered(restored,storage).cards.map(card=>card.id),cards.map(card=>card.id));
  assert.equal(book.recovered(restored,storage).volume,3);
  assert.equal(restored.tickets,45);
  assert.equal(restored.cards.length,5);
  restored.tickets=0;
  assert.deepEqual(book.settle(restored,1,null,storage,()=>{throw Error('unexpected save');}),[]);
});

test('upstream daily and timed rewards retain their original rule',()=>{
  const rewards=globalThis.ShanheRewards;
  const p=rewards.create(), now=Date.UTC(2026,11,11);
  assert.equal(rewards.claim(p,now),10);
  assert.equal(rewards.claim(p,now),0);
  p.onlineMs=rewards.STEP-100;
  p.owner='tab';
  assert.equal(rewards.activity(p,'tab',now,100).awarded,5);
});

test('the real Excel catalog drafts and starts an arena without mutating the career save',()=>{
  const P=globalThis.ShanhePve;
  const world=S.create(275);
  const saved=S.serialize(world);
  let seed=68;
  const match=P.create(S.cardCatalog(),()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32));
  while(match.offer.length) assert.ok(P.choose(match,match.offer[0].key));
  const drafted=[...match.player,...match.computer];
  assert.ok(drafted.some(card=>card.key.startsWith('hist:') && card.tier===4));
  assert.ok(drafted.every(card=>card.base.every(Number.isFinite)));
  assert.ok(P.begin(match));
  for(let i=0;i<40;i++) match.battle.step();
  assert.ok(match.battle.units.every(unit=>Number.isFinite(unit.hp)));
  assert.equal(S.serialize(world),saved);
});

test('dual currency, 25/50 pity packs, and 10:1 ratios work cleanly across normal and jade tracks',()=>{
  const world=S.create(9001);
  assert.equal(world.economy.coins,5000);
  assert.equal(world.economy.jade,0);

  // 50 normal draws -> 25th grants srPlus, 50th grants ssr
  const norm=S.pullGacha(world,{mode:'normal',count:50,volumeMeta:{eraPool:'远古'}});
  assert.equal(norm.draws.length,50);
  assert.equal(world.economy.coins,0);
  assert.deepEqual(norm.pityEarned,['srPlus','ssr']);
  assert.equal(world.economy.pityPacks.srPlus,1);
  assert.equal(world.economy.pityPacks.ssr,1);

  // Open guaranteed random SSR pity pack
  const ssrPack=S.pullGacha(world,{pityPack:'ssr'});
  assert.equal(ssrPack.draws.length,1);
  assert.equal(S.cardRank(ssrPack.draws[0].card),'SSR');
  assert.equal(world.economy.pityPacks.ssr,0);

  // Grant 500 jade (= 50 jade draws) -> 25th grants ssrPlus, 50th grants ur
  S.grantCurrency(world,{jade:500});
  const jadePull=S.pullGacha(world,{mode:'jade',count:50});
  assert.equal(jadePull.draws.length,50);
  assert.ok(jadePull.draws.every(d=>d.card.tier>=1)); // Jade pack excludes N cards
  assert.deepEqual(jadePull.pityEarned,['ssrPlus','ur']);
  assert.equal(world.economy.pityPacks.ssrPlus,1);
  assert.equal(world.economy.pityPacks.ur,1);

  // Open guaranteed random UR pity pack
  const urPack=S.pullGacha(world,{pityPack:'ur'});
  assert.equal(urPack.draws.length,1);
  assert.equal(S.cardRank(urPack.draws[0].card),'UR');
  assert.equal(world.economy.pityPacks.ur,0);
});

test('duplicate historical figure refunds 50 jade when in hand or alive, and reincarnates after death',()=>{
  const world=S.create(777);
  const targetRec=C.records().find(r=>r.tier==='UR');
  const onlyTarget=card=>card.key==='hist:'+targetRec.id;

  // 1st pull via UR pity pack -> acquired in hand (reincarnation 1)
  world.economy.pityPacks.ur=4;
  const first=S.pullGacha(world,{pityPack:'ur',prefer:onlyTarget});
  assert.equal(first.draws[0].duplicate,false);
  assert.equal(first.draws[0].card.reincarnation,1);
  assert.equal(S.cardRank(first.draws[0].card),'UR');
  assert.equal(world.cards.length,1);

  // 2nd pull while still in hand -> duplicate, +50 jade refund, no extra card in hand
  const dupHand=S.pullGacha(world,{pityPack:'ur',prefer:onlyTarget});
  assert.equal(dupHand.draws[0].duplicate,true);
  assert.equal(dupHand.draws[0].jadeRefund,50);
  assert.equal(world.economy.jade,50);
  assert.equal(world.cards.length,1);

  // Deploy to map -> still alive -> 3rd pull also refunds +50 jade
  const land=world.map.tiles.findIndex((_,p)=>S.isWalkable(world.map,p));
  const unit=S.deploy(world,first.draws[0].card.id,land);
  assert.ok(unit && unit.alive);
  const dupAlive=S.pullGacha(world,{pityPack:'ur',prefer:onlyTarget});
  assert.equal(dupAlive.draws[0].duplicate,true);
  assert.equal(dupAlive.draws[0].jadeRefund,50);
  assert.equal(world.economy.jade,100);
  assert.equal(world.cards.length,0);

  // Kill unit & simulate pruning -> 4th pull succeeds as 第 2 轮回!
  S.settlementSim.killUnit(world,unit,'逝世','安详离世。');
  unit.favorite=false; unit.legend=null; unit.diedDay=-999;
  S.pruneDeadUnits(world);
  assert.equal(world.units.some(u=>u.id===unit.id),false);

  const reinc=S.pullGacha(world,{pityPack:'ur',prefer:onlyTarget});
  assert.equal(reinc.draws[0].duplicate,false);
  assert.equal(reinc.draws[0].reincarnation,2);
  assert.equal(reinc.draws[0].card.reincarnation,2);
  assert.equal(world.cards.length,1);
});

test('historical stat ordering and independent ancient-prime volume work without leaking eras',()=>{
  const cat=S.cardCatalog();
  const avg=rank=>{
    const list=cat.filter(c=>S.cardRank(c)===rank);
    return list.reduce((s,c)=>s+c.base.reduce((a,b)=>a+b,0),0)/list.length;
  };
  assert.ok(avg('UR')>avg('SSR'));
  assert.ok(avg('SSR')>avg('SR+'));
  assert.ok(avg('SR+')>avg('SR'));
  assert.ok(avg('SR')>avg('R'));
  assert.ok(avg('R')>avg('N'));

  // Regional volumes all share normal mode; ancient-prime stays independent with 9 historical records
  const book=globalThis.ShanheHistoryBook;
  const regional=book.volumes.filter(v=>v.category==='地方志卷');
  assert.equal(regional.length,6);
  assert.ok(regional.every(v=>v.mode==='normal'));
  const ancientPrime=book.volumes.find(v=>v.id==='ancient-prime');
  assert.ok(ancientPrime);
  assert.equal(C.records().filter(ancientPrime.filter).length,9);

  // Pulling in ancient-prime produces ancient civilians or ancient historical figures only
  const world=S.create(321);
  const res=S.pullGacha(world,{mode:'normal',count:20,volumeMeta:{eraPool:ancientPrime.eraPool,regionPool:null},prefer:c=>{
    const rec=C.record(c.key);
    return rec ? ancientPrime.filter(rec) : false;
  }});
  assert.equal(res.draws.length,20);
  for(const d of res.draws){
    if(d.card.historical){
      const rec=C.record(d.card.key);
      assert.ok(rec.birth<-1000);
    }else{
      assert.equal(d.card.era,'远古');
    }
  }
});

test('historical and civilian skills/tempers strictly match active sandbox logic and map fame/happiness on deploy',()=>{
  const ACTIVE_SKILLS=new Set(['千古一帝','治水营田','渠田传习','营造法度','百工巧作','纺具改良','巧作','熟悉物产','善猎','耐劳','巧手','巧居','识果']);
  const ACTIVE_TEMPERS=new Set(['勇敢','好战','冒险','勤勉','谨慎','宽厚','随和','忠诚','沉着','坚忍','独处']);
  const hist=S.cardCatalog().filter(c=>c.key.startsWith('hist:'));
  assert.equal(hist.length,2000);
  const skillCounts={};
  for(const card of hist){
    assert.ok(card.skills.length>=1 && card.skills.length<=3);
    assert.ok(card.temper.length>=1 && card.temper.length<=3);
    for(const s of card.skills){
      assert.ok(ACTIVE_SKILLS.has(s),`inactive historical skill: ${s} on ${card.name}`);
      skillCounts[s]=(skillCounts[s]??0)+1;
    }
    for(const t of card.temper){
      assert.ok(ACTIVE_TEMPERS.has(t),`inactive historical temper: ${t} on ${card.name}`);
    }
  }
  assert.ok((skillCounts['千古一帝']??0)>=10,'UR rulers should receive 千古一帝');
  assert.ok((skillCounts['百工巧作']??0)>=50,'high-tier craftsmen/scientists should receive 百工巧作');
  assert.ok((skillCounts['治水营田']??0)>=5,'agricultural/hydraulic figures should receive 治水营田');

  // Verify generated civilians (with volumeMeta as used by history-book) only emit active skills/tempers
  const world=S.create(2026);
  const pulled=S.pullGacha(world,{mode:'normal',count:40,volumeMeta:{eraPool:null,regionPool:null}});
  for(const item of pulled.draws){
    for(const s of item.card.skills) assert.ok(ACTIVE_SKILLS.has(s),`inactive civilian skill: ${s}`);
    for(const t of item.card.temper) assert.ok(ACTIVE_TEMPERS.has(t),`inactive civilian temper: ${t}`);
  }

  // Verify fame -> initial renown and happiness -> initial mood on deploy
  world.economy.pityPacks.ur=1;
  const urPull=S.pullGacha(world,{pityPack:'ur'});
  const urCard=urPull.draws[0].card;
  const civCard=pulled.draws.find(d=>!d.card.historical && d.card.tier===0)?.card;
  const tiles=[];
  for(let p=0;p<world.map.tiles.length && tiles.length<2;p++){
    if(S.isWalkable(world.map,p) && !S.isWater(world.map.tiles[p])) tiles.push(p);
  }
  const urUnit=S.deploy(world,urCard.id,tiles[0]);
  assert.ok(urUnit.renown>=80 && urUnit.renown<=160,`UR initial renown expected 80..160, got ${urUnit.renown}`);
  assert.ok(urUnit.mood>=5 && urUnit.mood<=45,`initial mood expected 5..45, got ${urUnit.mood}`);
  if(civCard){
    const civUnit=S.deploy(world,civCard.id,tiles[1]);
    assert.ok(civUnit.renown>=1 && civUnit.renown<=8,`N civilian renown expected 1..8, got ${civUnit.renown}`);
    assert.ok(urUnit.renown>civUnit.renown);
  }
});

test('80-item account-wide achievement system, cross-save persistence, anti-double-claim, and ultra-rare breeding odds',()=>{
  const S=globalThis.Shanhe;
  assert.equal(S.ACHIEVEMENTS.length,80);
  const ids=new Set(S.ACHIEVEMENTS.map(a=>a.id));
  assert.equal(ids.size,80,'all 80 achievement IDs must be unique');
  const totalReward=S.ACHIEVEMENTS.reduce((sum,a)=>sum+a.reward,0);
  assert.equal(totalReward,840,'total achievement jade reward should equal 840');
  for(const cat of ['gacha','collection','civilization','lineage','world']){
    assert.ok(S.ACHIEVEMENTS.filter(a=>a.cat===cat).length>=14,`category ${cat} should have >=14 achievements`);
  }

  // Ultra-rare natural birth SSR odds & UR strictly 0%
  const worldA=S.create(7777);
  const lowOdds=S.birthRarity(worldA,0,0,false);
  const highOdds=S.birthRarity(worldA,4,4,true);
  assert.equal(lowOdds[3],5,'base natural SSR chance should be 0.05% (5/10000)');
  assert.equal(lowOdds[4],0,'natural UR chance must stay 0%');
  assert.equal(highOdds[3],30,'capped natural SSR chance should be 0.30% (30/10000)');
  assert.equal(highOdds[4],0,'natural UR chance must stay 0% even for UR+UR bloodline parents');
  assert.ok(Math.abs(lowOdds.reduce((a,b)=>a+b,0)-10000)<1e-6);
  assert.ok(Math.abs(highOdds.reduce((a,b)=>a+b,0)-10000)<1e-6);

  // Verify natural birth rare skill awakening stays ultra-rare and valid
  let rareAwakenedCount=0;
  const rareSet=new Set(S.RARE_AWAKEN_SKILLS);
  for(let i=0;i<3000;i++){
    const c=S.settlementSim.makeCard(worldA,1,{parentTierSum:6,hasLineage:true});
    if(c.rareAwakened){
      rareAwakenedCount++;
      assert.ok(c.skills.some(sk=>rareSet.has(sk)),'awakened rare skill must be in RARE_AWAKEN_SKILLS');
    }
  }
  assert.ok(rareAwakenedCount>=1 && rareAwakenedCount<=35,`expected ultra-rare awakening count in 1..35 over 3000 births, got ${rareAwakenedCount}`);

  // Account-wide localStorage persistence & one-time claim across worlds
  const store=new Map();
  const mockStorage={
    getItem:k=>store.has(k)?store.get(k):null,
    setItem:(k,v)=>store.set(k,String(v)),
    removeItem:k=>store.delete(k),
  };
  S.setAchievementStorage(mockStorage);
  S.resetAchievements();
  try{
    S.drainAchievementNotices();
    for(let i=0;i<5;i++) S.pullGacha(worldA,{mode:'normal',count:10,volumeMeta:{eraPool:null,regionPool:null}});
    assert.equal(worldA.economy.pityPacks.ssr,1);
    S.pullGacha(worldA,{pityPack:'ssr'});

    const notices=S.drainAchievementNotices();
    assert.ok(notices.some(n=>n.id==='gacha_draws_50'),'50 draws should queue achievement notice');
    assert.ok(notices.some(n=>n.id==='gacha_pity_ssr'),'opening SSR pity pack should queue achievement notice');

    const reportA=S.getAchievements();
    assert.ok(reportA.unlockedCount>=5);
    assert.equal(reportA.claimedCount,0);
    assert.equal(reportA.claimableCount,reportA.unlockedCount);

    // Single claim + anti-double-claim
    const jadeBefore=worldA.economy.jade;
    const c1=S.claimAchievement(worldA,'gacha_draws_10');
    assert.equal(c1.ok,true);
    assert.equal(c1.jade,3);
    assert.equal(worldA.economy.jade,jadeBefore+3);
    const c2=S.claimAchievement(worldA,'gacha_draws_10');
    assert.equal(c2.ok,false);
    assert.equal(worldA.economy.jade,jadeBefore+3,'claiming same achievement twice must not grant jade');

    // Simulate reload into a fresh World B with the same persisted account storage
    S.setAchievementStorage(mockStorage);
    const worldB=S.create(8888);
    const reportB=S.getAchievements();
    assert.equal(reportB.unlockedCount,reportA.unlockedCount,'unlocked achievements persist across saves');
    assert.equal(reportB.claimedCount,1,'claimed flag persists across saves');
    const claimAll=S.claimAllAchievements(worldB);
    assert.equal(claimAll.count,reportB.claimableCount);
    assert.ok(claimAll.totalJade>0);
    assert.equal(worldB.economy.jade,claimAll.totalJade);
    assert.equal(S.getAchievements().claimableCount,0);
    assert.equal(S.claimAllAchievements(worldB).count,0);
  }finally{
    S.resetAchievements();
    S.setAchievementStorage(null);
  }
});
