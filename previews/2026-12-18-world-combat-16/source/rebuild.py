from pathlib import Path
import sys,re
base,out=map(Path,sys.argv[1:3]);s=base.read_text(encoding='utf-8')
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',s))
assert len(blocks)==19
b=blocks[15]
marker="(function(root){\n  'use strict';\n  const S=root.Shanhe,B=root.ShanheSandbox,combat=root.ShanheCombat;"
i=b[1].index(marker)
v=Path(__file__).with_name('sandbox-view.js').read_text(encoding='utf-8').rstrip()
# Selected city explains the actual attacking side and the tower cap.
occupation=Path(__file__).with_name('capture-readout.js').read_text(encoding='utf8').rstrip()
for before,after in [
 ('  function drawWorld(now) {',occupation+'\n\n  function drawWorld(now) {'),
 ('progress:camp.capture??0,locked:camp.captureLocked});',
  'progress:camp.capture??0,locked:camp.captureLocked,active:selectedCamp?.id===camp.id,attackerName:world.tribes[camp.captureBy]?.name,defenderName:world.tribes[camp.tribe]?.name});'),
 ('      const box=place(px,py-Math.max(30,camera.scale*1.9),33,33,nearby,true);',
  '      if(drawSelectedOccupation(ctx,bar,px,py,camera.scale,place,nearby,leader))continue;\n      const box=place(px,py-Math.max(30,camera.scale*1.9),33,33,nearby,true);'),
]:
    assert v.count(before)==1, before
    v=v.replace(before,after,1)
# Focus-only direction indicator for a live army's actual objective.
objective=Path(__file__).with_name('army-objective.js').read_text(encoding='utf8').rstrip()
key='  function drawWorld(now) {'
assert v.count(key)==1
v=v.replace(key,objective+'\n\n'+key,1)
key="    const observed = selected?.kind === 'unit' ? S.personAt(world,selected.id) : null;"
assert v.count(key)==1
v=v.replace(key,key+"\n    if(showOverlay && !attackPicker && (selected?.kind==='camp' || observed?.alive))\n      drawArmyObjective(ctx,poses,observed,S.reportCamp(world,observed?.camp ?? selected.id));",1)
inline=re.search(r'data:image/webp;base64,[A-Za-z0-9+/=]+',b[1][i:])
assert inline
v=v.replace("'assets/golden-tree.webp'","'"+inline[0]+"'",1)
assert "data-progress-scope=\"shanhe-art-life-in-motion-1\"" in s
out.write_bytes((s[:b.start(1)+i]+v+'\n'+s[b.end(1):]).replace('data-progress-scope="shanhe-art-life-in-motion-1"','data-progress-scope="shanhe-art-candidate-1"',1).encode('utf-8'))
s=out.read_text(encoding='utf-8')
css=Path(__file__).with_name('compact-observer.css').read_text(encoding='utf-8')
js=Path(__file__).with_name('compact-observer.js').read_text(encoding='utf-8').rstrip()
s=s.replace('</head>','<style>\n'+css+'</style>\n</head>',1)
s=s.replace('<nav class="quick" aria-label="世界快捷功能">','<button type="button" id="compact-menu" class="compact-toggle" aria-controls="compact-quick" aria-expanded="false">更多</button>\n      <nav id="compact-quick" class="quick" aria-label="世界快捷功能">',1)
s=s.replace('id="ticker" hidden><span>快报</span>','id="ticker" hidden><button type="button" class="compact-toggle" id="compact-news" aria-controls="compact-news-actions" aria-expanded="false">快报</button><span>快报</span>',1)
s=s.replace('<div class="ticker-actions">','<div id="compact-news-actions" class="ticker-actions">',1)
s=s.replace('</body>','<script>\n'+js+'\n</script>\n</body>',1)
# Insert the news camera detour in the live shell, outside the simulation.
anchor="  $('ticker-site').addEventListener('click',()=>{"
script=Path(__file__).with_name('news-return.js').read_text(encoding='utf-8').rstrip()
assert s.count(anchor)==1
s=s.replace(anchor,script+'\n'+anchor,1)
for target,replacement in [
 ("    clearTool();closeInspector();view.focus(site);","    rememberNewsOrigin();clearTool();closeInspector();view.focus(site);"),
 ("    clearTool();openInspector('unit',target.id);\n    following=target.alive;","    rememberNewsOrigin();clearTool();openInspector('unit',target.id);\n    following=target.alive;"),
 ("creatorOpen=false;justArrived=null;clearTool();closeInspector();tickerEvent=null;","creatorOpen=false;justArrived=null;clearTool();closeInspector();resetNewsOrigin();tickerEvent=null;"),
 ('<div id="compact-news-actions" class="ticker-actions">','<button id="ticker-return" type="button" title="恢复看快报前的镜头" hidden>回到原处</button><div id="compact-news-actions" class="ticker-actions">'),
]:
    assert s.count(target)==1, target
    s=s.replace(target,replacement,1)
# Preserve an existing routed withdrawal across consecutive combat ticks.
anchor='        if(ruler && kingCrisis){'
retreat=Path(__file__).with_name('battle-retreat.js').read_text(encoding='utf-8').rstrip()
assert s.count(anchor)==1
s=s.replace(anchor,retreat+'\n'+anchor,1)
# Separate temporary wartime refuge from civilian bed assignment.
refuge=Path(__file__).with_name('battle-shelter.js').read_text(encoding='utf8').rstrip()
for before,after in [
 ('  function hasWorkshopAt(world,camp,p) {',refuge+'\n\n  function hasWorkshopAt(world,camp,p) {'),
 ('return unit.home===unit.insideBuilding && task.target===unit.home && hasHome(world,unit,camp);','return insideTaskAt(world,unit,camp,task,unit.insideBuilding);'),
 ('unit.insideBuilding=unit.home;','unit.insideBuilding=task.target;'),
 ("unit.insideBuilding!==unit.home)interrupt(world,unit);","unit.insideBuilding!==unit.home && !(unit.task?.type==='withdraw' && validInside(world,unit,camp,unit.task)))interrupt(world,unit);"),
 ("task.cursor===task.path.length && unit.p===unit.home && homeTasks.has(task.type) && hasHome(world,unit,town)","task.cursor===task.path.length && homeTasks.has(task.type) && insideTaskAt(world,unit,town,task,unit.p)"),
 ("homeTasks.has(task.type) && unit.p===unit.home && task.target===unit.home && hasHome(world,unit,camp)","homeTasks.has(task.type) && insideTaskAt(world,unit,camp,task,unit.p)"),
 ('militaryCenter, orderAtCamp, hasHome,','militaryCenter, orderAtCamp, orderRetreat, retreatShelterAt, hasHome,'),
 ("W.orderAtCamp(world,person,'withdraw',camp,W.hasHome(world,person,camp)?person.home:null);","W.orderRetreat(world,person,camp);"),
]:
    assert s.count(before)==1, before
    s=s.replace(before,after,1)
# World-only contact spacing; Arena keeps the common steering.
anchor='    movement(unit) {'
spacing=Path(__file__).with_name('battle-spacing.js').read_text(encoding='utf8').rstrip()
assert s.count(anchor)==1
s=s.replace(anchor,spacing+'\n\n'+anchor,1)
# Close spent army orders and hand movement back to patrol after returning home.
patch=Path(__file__).with_name('army-return.js').read_text(encoding='utf8').rstrip()
for before,after in [
 ('  function onDeath(world,unit,killer) {',patch+'\n\n  function onDeath(world,unit,killer) {'),
 ("      army.soldiers = army.soldiers.filter(id=>id!==unit.id);","      army.soldiers = army.soldiers.filter(id=>id!==unit.id);\n      if(!army.soldiers.some(id=>S.personAt(world,id)?.alive))resetEmptyArmy(army);"),
 ('    const camps=world.camps.filter(camp=>camp.formed && camp.army?.captain);',"    const camps=world.camps.filter(camp=>{\n      if(!camp.formed || !camp.army)return false;\n      const army=camp.army;\n      if(!army.soldiers.some(id=>S.personAt(world,id)?.alive)){\n        if(army.soldiers.length || army.captain!=null || army.target!=null || army.stage!=='patrol')resetEmptyArmy(army);\n        return false;\n      }\n      return Boolean(army.captain);\n    });"),
 ("        army.stage=soldiers.some(unit=>!nearby(world,unit,camp.p,6))?'return':'patrol';","        army.stage=postwarArmyStage(world,camp,army,soldiers);"),
]:
    assert s.count(before)==1, before
    s=s.replace(before,after,1)
# City control uses people still on the field, not withdrawing or sheltered roster members.
contest=Path(__file__).with_name('capture-contestants.js').read_text(encoding='utf8').rstrip()
for before,after in [
 ('  function capture(world) {',contest+'\n\n  function capture(world) {'),
 ('    for(const unit of alive)if(!unit.embarked && (unit.militia||unit.inCombat) && adult(world,unit)){','    for(const unit of alive)if(canContestCity(world,unit)){'),
]:
    assert s.count(before)==1, before
    s=s.replace(before,after,1)
# An enemy still on a roster is not necessarily advancing on the city.
before='    const defending=hostiles.some(id=>troopByTribe.get(id)?.some(unit=>nearby(world,unit,camp.p,8)));'
# Match the complete indentation used by the generated kingdom module.
before='  '+before
after=before.replace('unit=>nearby(world,unit,camp.p,8)','unit=>canContestCity(world,unit) && nearby(world,unit,camp.p,8)')
assert s.count(before)==1
s=s.replace(before,after,1)
# Camp-less raiders have no barracks. Scope the default to the world actor.
old_speed='(1 + Number(barracks) * .06)*(person.titles'
new_speed='(1 + Number(Boolean(barracks)) * .06)*(person.titles'
assert s.count(old_speed)==1
s=s.replace(old_speed,new_speed,1)
old=Path(__file__).with_name('map-pointers.base.txt').read_text(encoding='utf-8')
new=Path(__file__).with_name('map-pointers.js').read_text(encoding='utf-8')
assert s.count(old)==1
out.write_bytes(s.replace(old,new,1).encode('utf-8'))

# World-only archer routing: choose a reachable firing tile with fewer steps.
before='  function firingPosition(map,from,target,search) {'
after='  function canEngageRanged(world,unit,p,radius) {'
s=out.read_text(encoding='utf8')
assert s.count(before)==s.count(after)==1
patch=Path(__file__).with_name('shore-shot-position.js').read_text(encoding='utf8').rstrip()
out.write_bytes((s[:s.index(before)]+patch+'\n\n'+s[s.index(after):]).encode('utf8'))

# Keep a valid shelter until the existing task ends or a player explicitly orders combat.
s=out.read_text(encoding='utf8')
for before,after in [
    ('orderAtCamp, orderRetreat, retreatShelterAt, hasHome,','orderAtCamp, orderRetreat, retreatShelterAt, shelteringFromBattle, hasHome,'),
    ('      if(person.insideBuilding!=null)W.interrupt(world,person);', '      if(!person.attackTarget && !orders.manuals.has(\x27p:\x27 + person.id) && W.shelteringFromBattle(world,person,camp))continue;\n      if(person.insideBuilding!=null)W.interrupt(world,person);'),
]:
    assert s.count(before)==1, before
    s=s.replace(before,after,1)
out.write_bytes(s.encode('utf8'))

# Surface actual local wolf alarms, not normal wildlife movement, in the live news.
s=out.read_text(encoding='utf8')
old="!['阵亡','逝世','黄金果','任职'].includes(e.type))continue;"
new="!(e.type==='野狼' && validTile(e.at)) && !['阵亡','逝世','黄金果','任职'].includes(e.type))continue;"
assert s.count(old)==1
out.write_bytes(s.replace(old,new,1).encode('utf8'))

# Session-local link between an actual warning event and its actual raid.
s=out.read_text(encoding='utf8')
raid_news=Path(__file__).with_name('raid-news.js').read_text(encoding='utf8').rstrip()
for before,after in [
 ('  function spawnRaid(world,p,target=raidTarget(world,p),count=4,manual=true) {',raid_news+'\n\n  function spawnRaid(world,p,target=raidTarget(world,p),count=4,manual=true) {'),
 ('    return raid;\n  }\n\n', '    warningRaid.set(world.events[0],raid);\n    return raid;\n  }\n\n'),
 ('{ tick, pressureDay, spawnRaid, manualBattle,','{ tick, pressureDay, spawnRaid, raidWarningTile, manualBattle,'),
 ('      site:validTile(event?.at)?event.at:null,','      site:validTile(event?.at)?event.at:null,\n      raid:event?.type===\'威胁\'?root.ShanheWorldConflict.raidWarningTile(world,event):null,'),
 ("      $('ticker-person').hidden=!target.person;", "      $('ticker-person').hidden=!target.person && target.raid===null;"),
 ("      if(target.person)$('ticker-person').textContent=", "      if(target.raid!==null)$('ticker-person').textContent='看流寇位置';\n      else if(target.person)$('ticker-person').textContent="),
 ('    const target=O.newsDestinations(world,tickerEvent).person;', '    const {person:target,raid}=O.newsDestinations(world,tickerEvent);\n    if(raid!==null){rememberNewsOrigin();clearTool();closeInspector();view.focus(raid);return;}'),
]:
    assert s.count(before)==1,before
    s=s.replace(before,after,1)
out.write_bytes(s.encode('utf8'))


# A retained objective must still be reachable, unless its voyage is underway.
s=out.read_text(encoding='utf8')
patch=Path(__file__).with_name('army-target-route.js').read_text(encoding='utf8').rstrip()
start='  function chooseTarget(world,camp,army,hostiles) {'
end='  function sideRoute(world,home,target) {'
assert s.count(start)==s.count(end)==1
out.write_bytes((s[:s.index(start)]+patch+'\n\n'+s[s.index(end):]).encode('utf8'))


# Report actual homebound transports without altering the military stage or voyage.
s=out.read_text(encoding='utf8')
readout=Path(__file__).with_name('army-voyage-readout.js').read_text(encoding='utf8').rstrip()
for before,after in [
 ("'接旗','登陆','码头'", "'接旗','登陆','归港','码头'"),
 ("      W.log(world,'登陆',camp.name+'的军团在海岸登陆，兵力 '+party.length+'。',landing.p,camp.army?.captain);",
  "      if(boat.armyReturning){\n        if(party.length)W.log(world,'归港',camp.name+'的军团返回本港，'+party.length+' 人上岸。',landing.p,camp.army?.captain);\n      }else W.log(world,'登陆',camp.name+'的军团在海岸登陆，兵力 '+party.length+'。',landing.p,camp.army?.captain);"),
 ('  function campDetails(camp){',readout+'\n\n  function campDetails(camp){'),
 ("({patrol:'巡逻',muster:'集结',march:'行军',defend:'回防',escort:'护卫施工',besiege:'攻城',boarding:'登船',sailing:'远征',return:'返营'}[army.stage]??'待命')",
  "armyStageText(world,camp)"),
]:
    assert s.count(before)==1,before
    s=s.replace(before,after,1)
out.write_bytes(s.encode('utf8'))


# The first intact tower can be across impassable water. Keep the lock, but
# issue orders only towards towers the army can actually reach from its side.
s=out.read_text(encoding='utf8')
helper=Path(__file__).with_name('siege-tower-route.js').read_text(encoding='utf8').rstrip()
for before,after in [
 ('  function armyOrders(world,missions,byCamp,warSides) {',helper+'\n\n  function armyOrders(world,missions,byCamp,warSides) {'),
 ('siege=siegeTowers(local)[0]?.p ?? null;', 'siege=reachableSiegeTower(local,shore.steps);'),
 ('siege=siegeTowers(target)[0]?.p ?? null;', 'siege=reachableSiegeTower(target,search(world,captain.p).steps);'),
]:
    assert s.count(before)==1,before
    s=s.replace(before,after,1)
out.write_bytes(s.encode('utf8'))


# Hostile co-besiegers dispute control rather than helping the lead claimant.
s=out.read_text(encoding='utf8')
contest=Path(__file__).with_name('capture-rival-pressure.js').read_text(encoding='utf8').rstrip()
for before,after in [
 ('  function capture(world) {',contest+'\n\n  function capture(world) {'),
 ('      const difference=(attack?.[1]??0)-defense;', '      const difference=(attack?.[1]??0)-defense-rivalOccupationPower(world,power,camp.tribe,attack);'),
]:
    assert s.count(before)==1,before
    s=s.replace(before,after,1)
out.write_bytes(s.encode('utf8'))


# Flag readout only: confirm local military contact from actual rendered-time hits.
s=out.read_text(encoding='utf8')
contact=Path(__file__).with_name('army-contact-flag.js').read_text(encoding='utf8').rstrip()
for before,after in [
 ('  function drawWorld(now) {',contact+'\n\n  function drawWorld(now) {'),
 ('    const battleActors = new Map(', '    const armyContact=localArmyContact(world,battleView,battleTime);\n    const battleActors = new Map('),
 ("text:leavingFront(unit)?'撤':String(camp.army.soldiers.length),color,kind:'army'", "text:leavingFront(unit)?'撤':armyContact.has(camp.id)?'战':String(camp.army.soldiers.length),color,kind:'army',engaged:!leavingFront(unit)&&armyContact.has(camp.id)"),
 ("pixel(ctx,bx,by,width,height,'#1e2b29e6');pixel", "pixel(ctx,bx,by,width,height,banner.engaged?'#522f24f2':'#1e2b29e6');pixel"),
 ("pixel(ctx,bx,by,width,17,'#111e26ed');", "pixel(ctx,bx,by,width,17,banner.engaged?'#522f24f2':'#111e26ed');"),
]:
    assert s.count(before)==1,before
    s=s.replace(before,after,1)
out.write_bytes(s.encode('utf8'))

# Validate snapshot hostility when showing current hotspots.
s=out.read_text(encoding='utf8')
helper=Path(__file__).with_name('live-battle-hotspots.js').read_text(encoding='utf8').rstrip()
for before,after in [["  function hotspots(world){","{helper}\n\n  function hotspots(world){"],["    for(const unit of world.units)if(unit.alive && (unit.inCombat || unit.fightSwing?.tick===world.tick ||","    const contact=hotspotActors(world,conflict);\n    for(const unit of world.units)if(unit.alive && (contact.has(unit.id) || unit.fightSwing?.tick===world.tick ||"],["    battleJump.title=battles?'查看交火点（'+battles+' 处），重复点击切换':'四海升平';","    battleJump.title=battles?'查看战区（'+battles+' 处），重复点击切换':'暂无战区';"],["camps: new Set() }; siegeByWorld.set","camps: new Map() }; siegeByWorld.set"],["if(kingCrisis) siegeEntry.camps.add(camp.id);","if(kingCrisis) siegeEntry.camps.set(camp.id,closeWar);"],["    return Boolean(entry && entry.tick === world.tick && entry.camps.has(campId));","    if(entry?.tick!==world.tick)return false;\n    const camp=S.reportCamp(world,campId);\n    return Boolean(camp && entry.camps.get(campId)?.some(({person})=>person.alive && !person.embarked &&\n      root.ShanheKingdoms.enemies(world,camp.tribe,S.reportCamp(world,person.camp)?.tribe)));"]]:
    assert s.count(before)==1,before
    s=s.replace(before,after.replace('{helper}',helper),1)
out.write_bytes(s.encode('utf8'))


# Finish a flanking route using a soldier who is still on the field.
s=out.read_text(encoding='utf8')
flank=Path(__file__).with_name('army-flank-withdrawal.js').read_text(encoding='utf8').rstrip()
for before,after in [["      const captain=unit.move?.anchor==null?null:this.index.get('p:'+unit.move.anchor);","      const leader=unit.move?.anchor==null?null:this.index.get('p:'+unit.move.anchor);\n      const captain=leader?.retreat?null:leader;"],["  function armyOrders(world,missions,byCamp,warSides) {","{MODULE}\n\n  function armyOrders(world,missions,byCamp,warSides) {"],["              if(army.flankPoint>=0 && S.distance(captain.p,army.flankPoint)>2 && S.distance(captain.p,target.p)>4){","              const front=army.flankPoint>=0?flankReference(world,captain,soldiers,army.flankPoint,target,search(world,target.p)):captain;\n              if(army.flankPoint>=0 && S.distance(front.p,army.flankPoint)>2 && S.distance(front.p,target.p)>4){"]]:
    assert s.count(before)==1,before
    s=s.replace(before,after.replace('{MODULE}',flank),1)
out.write_bytes(s.encode('utf8'))


# Keep the panel in sync with actual occupation and leave army orders unchanged.
s=out.read_text(encoding='utf8')
occupation_panel=Path(__file__).with_name('siege-panel-occupation.js').read_text(encoding='utf8').rstrip()
for before,after in [["  function capture(world) {","{MODULE}\n\n  function capture(world) {"],["      const district=byId.get(world.zoneCamps[z]);\n      const local=byId.get(centers[unit.p]) ?? district;","      const local=byId.get(occupationCampId(world,unit.p,centers));"],["    armyOrders,boatsTick,landContact,seaContact,maritimeDay,","    armyContestingTarget,armyOrders,boatsTick,landContact,seaContact,maritimeDay,"],["    const stage=camp.army?.stage;\n    if(stage===","    const stage=camp.army?.stage;\n    if(stage==='march' && K.armyContestingTarget(world,camp))return '攻城';\n    if(stage==="]]:
    assert s.count(before)==1,before
    s=s.replace(before,after.replace('{MODULE}',occupation_panel),1)
out.write_bytes(s.encode('utf8'))

# The engine's besiege stage starts at order proximity, not occupation.
s=out.read_text(encoding='utf8')
panel=Path(__file__).with_name('siege-panel-stage.js').read_text(encoding='utf8').rstrip()
before="  function armyStageText(world,camp){\n    const stage=camp.army?.stage;\n    if(stage==='march' && K.armyContestingTarget(world,camp))return '攻城';"
after=panel+"\n\n  function armyStageText(world,camp){\n    const stage=camp.army?.stage, assault=armyAssaultText(world,camp);\n    if(assault)return assault;"
assert s.count(before)==1,before
s=s.replace(before,after,1)
before="escort:'护卫施工',besiege:'攻城',boarding:"
assert s.count(before)==1,before
s=s.replace(before,"escort:'护卫施工',boarding:",1)
out.write_bytes(s.encode('utf8'))


# The selected army's arrow reads the actual combat movement order.
s=out.read_text(encoding='utf8')
helper=Path(__file__).with_name('army-objective-order.js').read_text(encoding='utf8').rstrip()
start=s.index('    function drawArmyObjective(ctx, poses, person, camp)')
end=s.index('      const len=Math.hypot(tx-x,ty-y);',start)
header="""    function drawArmyObjective(ctx, poses, person, camp, actors) {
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
"""
s=s[:start]+helper+'\n\n'+header+s[end:]
before='drawArmyObjective(ctx,poses,observed,S.reportCamp(world,observed?.camp ?? selected.id));'
assert s.count(before)==1
s=s.replace(before,'drawArmyObjective(ctx,poses,observed,S.reportCamp(world,observed?.camp ?? selected.id),battleActors);',1)
out.write_bytes(s.encode('utf8'))


s=out.read_text(encoding='utf8')
helper=Path(__file__).with_name('defender-withdrawal-news.js').read_text(encoding='utf8').rstrip()
edits=[
 ("'停战','破阵','自治'","'停战','破阵','迫退','自治'"),
 ("  function saveCombat(battle) {",helper+"\n\n  function saveCombat(battle) {"),
 ("            W.orderRetreat(world,person,camp);","            if(W.orderRetreat(world,person,camp))noteDefenseRetreat(battle,unit,battle.defenseCauses?.get(unit.key));"),
 ("      super.applyDamage(source,target,damage,dx,dy,force,critical);\n      if (wasAlive",
  """      const before=target.hp;
      super.applyDamage(source,target,damage,dx,dy,force,critical);
      const limit=target.maxHp*RETREAT_TRIGGER;
      const defending=source?.move?.intercept && !person?.attackTarget &&
        target.move?.army && target.move?.assault && target.move.camp?.army?.target===source.homeCamp;
      if(defending && before>=limit && target.hp>0 && target.hp<limit && target.person?.militia &&
         !target.retreat && target.person.task?.type!=='withdraw' && person?.id && source?.key==='p:'+person.id){
        (this.defenseCauses??=new Map()).set(target.key,{person,at:tileOf(target)});
      }
      if (wasAlive"""),
 ("  function warMark(world,pair,ending=null){",
  "  function defenseWarRecord(world,a,b){return warMark(world,world.relations[keyFor(a,b)] ?? {});}\n\n  function warMark(world,pair,ending=null){"),
 ("armyContestingTarget,armyOrders,boatsTick","defenseWarRecord,armyContestingTarget,armyOrders,boatsTick"),
 ("['继位',4],['登基',4],['开战',3]","['继位',4],['登基',4],['迫退',3],['开战',3]"),
 ("const warRecordTypes=new Set(['开战','占领','停战','灭国']);","const warRecordTypes=new Set(['开战','占领','停战','灭国','迫退']);"),
]
for before,after in edits:
    assert s.count(before)==1,before
    s=s.replace(before,after,1)
out.write_bytes(s.encode('utf8'))



text=out.read_text(encoding='utf8')
old='    if(book.rows.length>24){book.rows.splice(book.opening?1:0,1);book.omitted++;}'
new="""    if(book.rows.length>24){
      const minor=book.rows.findIndex(row=>row.type==='迫退');
      book.rows.splice(minor<0?(book.opening?1:0):minor,1);
      book.omitted++;
    }"""
assert text.count(old)==1
out.write_bytes(text.replace(old,new,1).encode('utf8'))

# Preserve the already-selected naval return party through peacetime recruitment.
s=out.read_text(encoding='utf8')
return_roster=Path(__file__).with_name('army-return-roster.js').read_text(encoding='utf8')
before='    const serving = new Set(army.soldiers);\n'
assert s.count(before)==1,before
out.write_bytes(s.replace(before,return_roster+before,1).encode('utf8'))

# Combine simultaneous, linked takeover and final-city loss in the headline only.
s=out.read_text(encoding='utf8')
headline=Path(__file__).with_name('war-ending-headline.js').read_text(encoding='utf8')
before='    return {story,rewards,hasHorn:fresh.some'
assert s.count(before)==1,before
out.write_bytes(s.replace(before,headline+before,1).encode('utf8'))

# Protected recovery for fed soldiers inside a valid shelter.
s=out.read_text()
anchor='  function stayHome(world,unit,task,camp) {'
helper=Path(__file__).with_name('sheltered-recovery.js').read_text()
edits=[
  (anchor,helper+'\n'+anchor),
  ("""    if(task.type==='withdraw' && (withdrawBlocked(world,unit,camp) || task.progress>=24)) return false;
    return task.progress<task.stayTicks || task.type==='withdraw' && unit.hp<unit.maxHp*.62;""",
  """    if(task.type!=='withdraw')return task.progress<task.stayTicks;
    const recovery=recoveryPlan(world,unit,task,camp);
    if(withdrawBlocked(world,unit,camp) || task.progress>=recovery.cap)return false;
    return task.progress<task.stayTicks || unit.hp<unit.maxHp*recovery.hp;"""),
  ('needsToForage(world,unit,town) || (current.progress ?? 0)>=24)',
   'needsToForage(world,unit,town) || (current.progress ?? 0)>=recoveryPlan(world,unit,current,town).cap)'),
]
for src,dst in edits:
    assert s.count(src)==1,src
    s=s.replace(src,dst,1)
out.write_bytes(s.encode('utf8'))

# Switch contextual detail when cycling through live battlefield markers.
s=out.read_text(encoding='utf8')
helper=Path(__file__).with_name('battle-jump-context.js').read_text(encoding='utf8')
before="""    lastHotspot=points[index].p;
    clearTool();following=false;view.focus(lastHotspot);
    if(points.length>1)toast('战区 '+(index+1)+'／'+points.length);
"""
assert s.count(before)==1
out.write_bytes(s.replace(before,helper,1).encode('utf8'))
