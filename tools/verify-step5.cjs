'use strict';
const path=require('node:path');
require(path.resolve(process.argv[2] || '.', 'world.js'));
const {Shanhe:S,ShanheLiving:L,ShanheSandbox:B}=globalThis;
const mode=process.argv[3] || 'continent', natural=mode==='natural', off=mode==='off';
const w=S.create(71283,natural||off?'continent':mode);
if(natural){
  const sites=[];
  for(let p=0;p<w.map.tiles.length;p++){
    if(!S.isWater(w.map.tiles[p]) && S.isWalkable(w.map,p) && w.map.resource[p]===S.RESOURCE.food)sites.push(p);
  }
  const cards=S.cardCatalog().filter(c=>c.tier===0);
  for(let i=0;i<10;i++){const c={...cards.find(c=>c.sex===(i%2?'女':'男')),id:w.nextCard++};w.cards.push(c);S.deploy(w,c.id,sites[Math.floor(sites.length/3)]);}
}else L.quickStart(w);
if(off)for(const law of ['diplomacy','rebellion','borderStealing'])B.setLaw(w,law,false);
const frames=natural?3000:mode==='islands'?6000:8000;
const end={}, scale={}, counts={}, politics=[];
let hungry=0,idle=0,total=0,sea=0,peak=0,last=0;
for(let i=1;i<=frames;i++){
  const t=performance.now();S.advance(w);const elapsed=performance.now()-t;
  const phase=i%S.DAY, cls=!phase?'Day':[2,4,6].includes(phase)?'Ph246':'Normal';
  const alive=w.units.filter(u=>u.alive);peak=Math.max(peak,alive.length);
  if(i>frames-1000)(end[cls]??=[]).push(elapsed);
  if(alive.length>=250&&alive.length<=320)(scale[cls]??=[]).push(elapsed);
  for(const e of w.events){if(e.sequence<=last)break;counts[e.type]=(counts[e.type]??0)+1;
    if(['开战','停战','结盟','独立','占领','通航'].includes(e.type))politics.push([e.tick,e.type,e.message]);}
  last=w.eventSequence??last;
  if(w.boats.some(b=>b.stage==='sailing'))sea++;
  if(i>frames-500)for(const u of alive){total++;if(u.hungry>=1)hungry++;
    if((!u.task||u.task.type==='awaitWork')&&!u.embarked&&!u.inCombat&&!u.marching&&!u.quarrel&&!u.attackTarget)idle++;}
}
const pct=group=>Object.fromEntries(Object.entries(group).map(([k,a])=>[k,[+a.sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1].toFixed(3),a.length]]));
const land=z=>Array.from({length:64},(_,i)=>S.index(z%B.COLS*8+i%8,Math.floor(z/B.COLS)*8+Math.floor(i/8))).filter(p=>!S.isWater(w.map.tiles[p])).length;
const saved=S.serialize(w), restored=S.serialize(S.restore(saved));
console.log(JSON.stringify({mode,frames,last1000:pct(end),atScale:pct(scale),pop:w.units.filter(u=>u.alive).length,peak,sea,counts,politics,
history:w.history.reduce((out,e)=>(out[e.type]=(out[e.type]??0)+1,out),{}),hungry:100*hungry/total,idle:100*idle/total,roundTrip:saved===restored,
zeroPopCamps:w.camps.filter(c=>!S.members(w,c).length).length,zeroPopTribes:Object.keys(w.tribes).filter(id=>!w.camps.some(c=>c.tribe===+id&&S.members(w,c).length)).length,
zeroZoneCamps:w.camps.filter(c=>c.formed&&!w.zoneCamps.includes(c.id)).length,waterHeavy:w.zones.filter((id,z)=>id&&land(z)<18).length,
badNames:w.camps.filter(c=>/\d/.test(c.name)).length,camps:w.camps.map(c=>[c.name,c.tribe,c.loyalty,S.members(w,c).length]),tribes:w.tribes}));
