import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {purchase,indexOf,refreshGear} from '../web/equipment.js'
import {teamAid,utilityThreats,incomingFire,incomingHits,projectSequence,rescueForecast} from '../web/team-aid.js'
import {deployWave} from '../web/waves.js'
import {rescueShield} from '../web/roaming.js'
import {rescueTeam} from '../web/bot-common.js'
import {towerCharge,towerSpeed} from '../web/structures.js'
import {awaken,shieldDelay,stormCapacity} from '../web/awakening.js'
import {stormSpawn} from '../web/river-clock.js'
import {advanceTime,tickRate} from '../web/match-clock.js'
import {beginPractice} from '../web/practice.js'

function scene(team=0,gear=true){
  const g=new Match(heroes[0])
  g.time=90
  const [h,u,other]=g.heroes.filter(v=>v.team===team)
  const enemy=g.heroes.find(v=>v.team!==team&&v.hero.ranged)
  Object.assign(u,{x:50,y:50,common:'heal',gold:3000,nextShop:200})
  if(gear)assert.ok(purchase(u,indexOf(1724)))
  Object.assign(h,{x:51,y:50})
  const tower=g.defenses.find(d=>d.team!==team&&d.kind==='tower')
  Object.assign(tower,{x:57,y:50,atk:Math.round(h.max*.4)})
  const fire=()=>{g.attack(tower,h);return g.shots.at(-1)}
  return {g,h,u,other,enemy,tower,fire}
}

test('a tower bolt checks its lock next tick and damage immunity only on arrival',()=>{
  for(const key of ['untargetableUntil','invulnerable'])for(const ticks of [1,2]){
    const {g,h,fire}=scene()
    g.wave=Infinity
    g.bot=g.defend=()=>{}
    const bolt=fire(),hp=h.hp
    const at=incomingHits(g,h)[0].at
    const lands=key==='invulnerable'||ticks===1
    h[key]=advanceTime(g.time,ticks/tickRate)
    assert.equal(incomingHits(g,h)?.[0]?.at,lands?at:undefined)
    g.tick(1/tickRate)
    assert.equal(g.shots.includes(bolt),lands)
    while(g.time<at)g.tick(1/tickRate)
    assert.equal(h.hp<hp,lands)
  }
})

function rangedFight(defender,attacker){
  const hero=id=>heroes.find(h=>h.id===id)
  const g=new Match(hero(defender),{autoAttack:false},null,heroes,null,'Standard',null,hero(attacker))
  const [h,enemy]=g.heroes
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(h,{x:50,y:50,revealed:30,ranks:[1,1,1]})
  Object.assign(enemy,{x:43,y:50,revealed:30})
  if(attacker===169)Object.assign(enemy,{multi:4,chastise:3,chastiseUntil:4})
  g.attack(enemy,h)
  const bolt=g.shots[0]
  for(let i=0;bolt.launch&&i<30;i++)g.tick(1/tickRate)
  assert.ok(!bolt.launch&&!bolt.done)
  return {g,h,enemy,bolt}
}

test('released basic shots follow Blade Tempest through shield expiry, including all three Volley arrows',()=>{
  for(const id of [109,169])for(const x of [-1,1]){
    const {g,h,bolt}=rangedFight(193,id)
    const still=incomingHits(g,h)[0].at
    Object.assign(h,{shield:1000,shieldUntil:still})
    assert.ok(g.cast(h,1,{x,y:0}))
    const before=[h.x,h.y,h.shield,bolt.x,bolt.y,g.seed]
    const hits=incomingHits(g,h),at=hits[0].at
    assert.equal(hits.length,id===169?3:1)
    assert.ok(hits.every(hit=>hit.at===at&&hit.source===bolt))
    assert.ok(x<0?at<still:at>still)
    const expected=projectSequence(g,h,hits).at(-1).hp
    assert.equal(expected<h.hp,x>0)
    assert.deepEqual([h.x,h.y,h.shield,bolt.x,bolt.y,g.seed],before)
    for(let i=0;!bolt.done&&i<30;i++)g.tick(1/tickRate)
    assert.ok(bolt.done)
    assert.equal(g.time,at)
    assert.ok(Math.abs(h.hp-expected)<1e-6)
  }
})

test('only a magic hit through physical immunity slows Sprint before the pursuing Volley',()=>{
  for(const ice of [false,true]){
    const {g,h,enemy,bolt}=rangedFight(166,169)
    Object.assign(h,{sprintUntil:g.time+5,boots:1426,immune:g.time+.1})
    g.input.move.x=1
    const fast=incomingHits(g,h)[0].at
    g.shots.push({u:enemy,x:h.x-1.5,y:h.y,handX:0,speed:30,v:h,life:h.life,damage:100,ice})
    const hits=incomingHits(g,h).filter(hit=>hit.source===bolt)
    assert.equal(hits.length,3)
    assert.deepEqual(hits.map(hit=>hit.secondary),[false,true,true])
    assert.ok(ice?hits[0].at<fast:hits[0].at===fast)
    for(let i=0;!bolt.done&&i<30;i++)g.tick(1/tickRate)
    assert.ok(bolt.done)
    assert.ok(hits.every(hit=>hit.at===g.time))
  }
})

test('both teams shield a wounded ally against an incoming tower shot before retreating',()=>{
  for(const team of [0,1]){
    const {g,h,u,tower,fire}=scene(team)
    h.hp=h.max*.65
    const hp=h.hp
    assert.equal(teamAid(g,u),undefined)
    const s=fire()
    assert.equal(s.flyAt,90+towerCharge)
    assert.equal(s.speed,towerSpeed)
    tower.focus=null
    tower.hp=0
    u.hp=u.max*.15
    u.retreat=true
    assert.equal(teamAid(g,u)?.target,h)
    g.bot(u,1/30)
    assert.equal(h.rescuer,u)
    assert.equal(h.rescueUntil,94)
    assert.equal(u.commonReady,0)
    const shield=h.rescue
    const expected=incomingFire(g,h).remaining
    assert.ok(Math.abs(expected-(hp+shield-s.damage))<1e-6)
    g.landShot(s)
    assert.ok(Math.abs(h.hp-expected)<1e-6)
    assert.ok(h.hp>hp-s.damage)
  }
})

test('a hero can survive tower aggro after leaving range even if the next living bot only has Heal',()=>{
  const {g,h,u,tower,fire}=scene(0,false)
  h.hp=h.max*.35
  const before=h.hp
  const s=fire()
  tower.focus=null
  tower.x=80
  assert.ok(before<s.damage)
  assert.equal(teamAid(g,u)?.skill,'Heal')
  assert.ok(rescueTeam(g,u))
  g.landShot(s)
  assert.ok(h.hp>0)
  assert.ok(Math.abs(h.hp-(before+h.max*.15-s.damage))<1e-6)
})

function towerDuringTremor(gear,mode){
  const g=new Match(heroes[0],{autoAttack:false}),h=g.player,u=g.heroes[3]
  if(mode==='practice'||mode==='puppet'){
    beginPractice(g)
    if(mode==='puppet')g.practice.ai=u.puppet=true
  }
  g.time=90
  g.wave=Infinity
  g.defend=()=>{}
  g.bot=(a,dt)=>{if(a===u)Match.prototype.bot.call(g,a,dt)}
  const tower=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
  Object.assign(h,{x:tower.x-5,y:tower.y,hp:250})
  Object.assign(u,{x:tower.x-tower.range-.3,y:tower.y,level:4,ranks:[1,1,1],gold:3000,nextShop:200})
  if(gear)assert.ok(purchase(u,indexOf(1724)))
  if(mode==='human')g.player=u
  assert.ok(g.cast(u,2,{x:-1,y:0,distance:1}))
  g.attack(tower,h)
  assert.ok(g.shots.at(-1).damage>h.hp)
  return {g,u,h}
}

test('a bot saves a teammate from a tower shot with Rescue or Heal without interrupting Tremor Smash',()=>{
  for(const gear of [false,true]){
    const {g,u,h}=towerDuringTremor(gear)
    assert.equal(teamAid(g,u)?.skill,gear?'Rescue':'Heal')
    const cast=u.tremor
    for(let i=0;i<29;i++)g.tick(1/tickRate)
    assert.ok(h.hp>0)
    assert.ok(u.tremor===cast&&cast.stage>0)
    if(gear){
      assert.ok(h.rescuer===u&&h.rescue>0)
      assert.equal(u.commonReady,0)
    }else assert.ok(h.healSpeed>g.time&&u.commonReady>g.time)
  }
})

test('instant aid during a movement lock respects control, cooldowns, human input and practice AI',()=>{
  for(const mode of ['silence','cooldown','human','practice','puppet']){
    const {g,u,h}=towerDuringTremor(true,mode)
    if(mode==='silence')u.silence=g.time+1
    if(mode==='cooldown')u.commonReady=g.roaming[0].ready=g.time+1
    const before=u.commonReady
    g.tick(1/tickRate)
    assert.ok(!h.rescuer,mode)
    assert.equal(u.commonReady,before,mode)
  }
})

test('instant aid leaves channels, other support skills and roaming actives alone',()=>{
  for(const mode of ['beam','flux','mirror']){
    const {g,u,h,enemy,fire}=scene(0,mode==='beam')
    u.ranks=[1,1,1]
    if(mode==='beam'){
      h.hp=h.max*.3
      fire()
      assert.ok(g.cast(u,2,{x:1,y:0,distance:6}))
      assert.equal(teamAid(g,u).skill,'Rescue')
    }else if(mode==='flux'){
      u.hero=heroes.find(a=>a.id===118)
      fire()
      assert.equal(teamAid(g,u).skill,'Time Flux')
    }else{
      assert.ok(purchase(u,indexOf(1737)))
      Object.assign(enemy,{x:56,y:50,hero:heroes.find(a=>a.id===153),hiddenUntil:g.time+5})
      assert.equal(teamAid(g,u).skill,'Mirror Domain')
    }
    assert.equal(rescueTeam(g,u,undefined,true),false)
    assert.ok(!u.mirror&&!u.flux&&!h.rescuer)
  }
})

test('Rescue avoids wasting Heal, but a shot still lethal through its shield can justify both',()=>{
  const {g,h,u,other,fire,tower}=scene()
  Object.assign(other,{common:'heal',x:49,y:50})
  h.hp=h.max*.25
  tower.atk=h.hp+240+u.max*.1-10
  const shot=fire()
  assert.ok(rescueTeam(g,u))
  assert.equal(teamAid(g,u),undefined)
  assert.equal(teamAid(g,other),undefined)
  shot.damage+=20
  assert.equal(teamAid(g,other)?.skill,'Heal')
  assert.ok(rescueTeam(g,other))
  assert.equal(teamAid(g,u),undefined)
  g.landShot(shot)
  assert.ok(h.hp>0)
})

test('range, death, immunity, stale shots, cooldowns and channel locks constrain aid',()=>{
  for(const condition of ['dead','immune','untargetable','recall','teleport','portal','silence','stun',
    'cooldown','retired','old life','done','far','shield','expired','too early']){
    const {g,h,u,fire}=scene()
    h.hp=h.max*.65
    const s=fire()
    if(condition==='dead')h.hp=0
    if(condition==='immune')h.immune=91
    if(condition==='untargetable')h.untargetableUntil=91
    if(condition==='recall')u.recall=92
    if(condition==='teleport')u.teleport={}
    if(condition==='portal')g.portal.channel={u}
    if(condition==='silence')u.silence=91
    if(condition==='stun')u.stun=91
    if(condition==='cooldown')u.commonReady=g.roaming[0].ready=91
    if(condition==='old life')h.life++
    if(condition==='done')s.done=true
    if(condition==='retired')s.u.retired=true
    if(condition==='far')u.x=40
    if(condition==='shield')Object.assign(h,{shield:h.max,shieldUntil:91})
    if(condition==='expired')s.expires=90.1
    if(condition==='too early')s.flyAt=91
    assert.equal(teamAid(g,u)?.skill,undefined,condition)
  }
})

test('Heal and Rescue share their outer edge and check timed shields and immunity at impact',()=>{
  const {g,h,u,fire}=scene()
  h.hp=h.max*.65
  h.immune=90.5
  h.shield=h.max
  h.shieldUntil=90.6
  fire()
  assert.equal(teamAid(g,u)?.skill,'Rescue')
  u.x=43
  assert.equal(teamAid(g,u)?.skill,'Rescue')
  g.roaming[u.team].ready=120
  assert.equal(teamAid(g,u)?.skill,'Heal')
  u.x-=.001
  assert.equal(teamAid(g,u),undefined)
})

test('visible ranged fire counts only after release and only while the caster is visible',()=>{
  const {g,u,h,enemy}=scene()
  Object.assign(enemy,{x:55,y:50,revealed:0,nextBolt:91})
  h.hp=h.max*.68
  g.attack(enemy,h)
  const [s,first]=g.shots
  // Yu's two hands release independently. Only the first is airborne.
  assert.ok(s.launch&&!first.launch)
  s.damage=h.max*.5
  assert.equal(incomingFire(g,h).damage,first.damage)
  assert.equal(teamAid(g,u),undefined)
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  for(let i=0;i<30&&s.launch;i++)g.tick(1/30)
  assert.ok(!s.launch&&!s.done)
  assert.equal(teamAid(g,u)?.target,h)
  enemy.hiddenUntil=g.time+3
  enemy.revealed=0
  assert.equal(teamAid(g,u),undefined)
})

function waveVolley(){
  const g=new Match(heroes[0],{autoAttack:false}),h=g.player,u=g.heroes[3]
  g.time=91
  g.wave=Infinity
  Object.assign(h,{x:50,y:50,hp:100,vanguardAt:93})
  Object.assign(u,{x:46,y:50,cd:[100,100,100],nextShop:130,gold:3000})
  deployWave(g,1,1)
  // Stagger identical wizard draws and isolate the aid thresholds from growth.
  g.time-=.1
  for(const m of g.units)if(m.kind==='minion'&&m.range>4){
    Object.assign(m,{x:55,y:50,step:4,atk:93})
    g.attack(m,h)
    g.time=91
  }
  return {g,u,h}
}

test('a bot saves a teammate when two released wave shots become lethal together',()=>{
  for(const mode of ['Heal','Rescue','unavailable']){
    const {g,u,h}=waveVolley()
    if(mode==='Rescue')assert.ok(purchase(u,indexOf(1724)))
    if(mode==='unavailable')u.commonReady=120
    for(let i=0;i<11;i++)g.tick(1/tickRate)
    assert.equal(g.shots.filter(s=>s.v===h&&s.flightDistance).length,1)
    assert.equal(g.roaming[0].ready,0)
    assert.equal(u.commonReady,mode==='unavailable'?120:0)
    g.tick(1/tickRate)
    assert.equal(g.shots.filter(s=>s.v===h&&s.flightDistance).length,2)
    assert.equal(u.commonReady>120,mode==='Heal')
    assert.equal(g.roaming[0].ready>g.time,mode==='Rescue')
    for(let i=12;i<29;i++)g.tick(1/tickRate)
    assert.equal(h.hp>0,mode!=='unavailable')
    if(mode==='Heal')assert.ok(Math.abs(h.hp-(100+h.max*.15-186))<1e-6)
    if(mode==='Rescue')assert.equal(u.commonReady,0)
  }
})

test('a lethal Vanguard bolt warrants only aid that can save the target',()=>{
  for(const mode of ['overkill','heal','wounded','shield','both']){
    const g=new Match(heroes.find(h=>h.id===169),{autoAttack:false}),h=g.player
    const u=g.heroes.find(a=>!a.team&&a.hero.lane==='Roaming')
    const gear=mode==='shield'||mode==='both'
    g.time=gear?1201:901
    g.wave=Infinity
    g.vanguards[1]=1
    g.spawnWave()
    h.level=15
    refreshGear(h)
    Object.assign(h,{x:50,y:50,hp:mode==='heal'||mode==='wounded'?180:50})
    if(mode==='wounded')h.wounded=g.time+4
    Object.assign(u,{x:45,y:50,cd:[1300,1300,1300],gold:3000,nextShop:1300})
    if(gear)assert.ok(purchase(u,indexOf(1724)))
    if(mode==='shield')u.commonReady=1300
    const m=g.units.find(m=>m.team===1&&m.vanguard&&m.lane===1)
    // Fix incoming damage to straddle the Heal and Rescue thresholds.
    Object.assign(m,{x:56,y:50,step:4,atk:380+25*Math.floor(g.time/30)})
    g.attack(m,h)
    for(let i=0;i<19;i++){
      g.tick(1/tickRate)
      if(i===7&&mode==='shield')assert.ok(rescueForecast(g,h,rescueShield(u)).lethal)
    }
    const saved=mode==='heal'||mode==='both'
    assert.equal(h.hp>0,saved,mode)
    assert.equal(g.roaming[0].ready>g.time,mode==='both',mode)
    assert.equal(u.commonReady>g.time,saved||mode==='shield',mode)
  }
})

test('use one sufficient cast against a Vanguard and budget a second decision only when needed',()=>{
  for(const mode of ['heal','last tick','too late','both','shield']){
    const support=heroes.find(h=>h.id===184)
    const g=new Match(heroes[0],{autoAttack:false},null,[support,...heroes.filter(h=>h!==support)])
    const h=g.player,u=g.heroes.find(a=>a.hero===support)
    g.time=1321
    g.wave=Infinity
    g.vanguards[1]=1
    g.spawnWave()
    for(const hero of [h,u]){
      Object.assign(hero,{level:15,gold:6000})
      refreshGear(hero)
    }
    assert.ok(purchase(h,indexOf(1335)))
    assert.ok(purchase(h,indexOf(1328)))
    assert.ok(purchase(u,indexOf(1721)))
    Object.assign(h,{x:50,y:50,hp:mode==='shield'?250:50,vanguardAt:g.time+2})
    Object.assign(u,{x:45,y:50,cd:[1400,1400,1400],nextShop:1400})
    // Wounds halve Heal. The bolt lands on tick 19, before bots act.
    if(mode==='both'||mode==='too late')h.wounded=g.time+3
    if(mode==='last tick'||mode==='too late')u.stun=g.time+18/tickRate
    const m=g.units.find(m=>m.team===1&&m.vanguard&&m.lane===1)
    // Fix incoming damage to straddle the Heal and Rescue thresholds.
    Object.assign(m,{x:56,y:50,step:4,atk:380+25*Math.floor(g.time/30)})
    g.attack(m,h)
    for(let i=0;i<19;i++)g.tick(1/tickRate)
    assert.equal(g.roaming[0].ready>g.time,mode==='shield'||mode==='both',mode)
    assert.equal(u.commonReady>g.time,mode!=='shield'&&mode!=='too late',mode)
    assert.equal(h.hp>0,mode!=='too late',mode)
  }
})

test('wave protection respects release, team sight, target life and existing defenses',()=>{
  const {g,u,h}=waveVolley()
  g.bot=()=>{}
  assert.equal(teamAid(g,u),undefined)
  for(let i=0;i<12;i++)g.tick(1/tickRate)
  const [first,second]=g.shots
  assert.equal(teamAid(g,u)?.skill,'Heal')
  assert.ok(rescueForecast(g,h,rescueShield(u)).saves)
  h.shieldUntil=93
  for(const [unit,key,value] of [[h,'hp',200],[h,'shield',100],[h,'immune',93],[h,'vanguardAt',91.5],
    [h,'weapons',new Set([1127])],[h,'defenseItems',new Set([1337])],
    [first,'life',h.life+1],[first,'done',true],[first.u,'x',88]]){
    const before=unit[key]
    unit[key]=value
    assert.equal(teamAid(g,u),undefined,key)
    unit[key]=before
  }
  // Keep the impact inside the prediction window while moving only the
  // projectile outside team sight.
  Object.assign(second,{x:88,speed:80})
  assert.equal(teamAid(g,u),undefined)
})

test('each shield protects only the shots arriving before its own deadline',()=>{
  const {g,h,u,fire}=scene()
  const late=fire()
  // The later of the two shots was launched first from farther away.
  Object.assign(h,{hp:h.max*.68,shield:600,shieldUntil:90.7,rescue:140,rescueUntil:90.4})
  late.damage=300
  const early={...late,x:h.x+1,damage:400}
  g.shots.push(early)
  const preview=incomingFire(g,h)
  assert.equal(preview.last,90.7)
  assert.equal(preview.remaining,h.hp-300)
  assert.equal(teamAid(g,u),undefined)
  assert.deepEqual([h.rescue,h.shield],[140,600])
  assert.equal(g.shots[0],late)
  g.time=90.37
  g.landShot(early)
  assert.equal(h.shield,340)
  g.time=90.7
  h.shield=0
  g.landShot(late)
  assert.equal(h.hp,preview.remaining)
})

test('Storm Awakening forecasts match charged tower and crystal hits across refill and expiry ticks',()=>{
  for(const mode of ['before','tied','expires','crystal','immune','shared']){
    const g=new Match(heroes.find(h=>h.id===109),{autoAttack:false}),h=g.player
    g.wave=Infinity
    g.defend=g.bot=()=>{}
    const tower=g.defenses.find(d=>d.team&&d.kind==='tower')
    Object.assign(tower,{x:56,y:50,atk:500})
    Object.assign(h,{x:50,y:50})
    const launch=stormSpawn+29.9,impact=advanceTime(launch,towerCharge+6/towerSpeed)
    const refill=mode==='shared'?advanceTime(launch,.1):
      advanceTime(impact,mode==='tied'?0:-1/tickRate)
    g.time=advanceTime(refill,-shieldDelay)
    awaken(h,stormSpawn+1)
    g.hurt(tower,h,h.stormShield)
    if(mode==='expires')h.stormUntil=impact
    g.time=launch
    g.attack(tower,h)
    // The crystal launches second but reaches the hero first.
    if(mode==='crystal'||mode==='immune'||mode==='shared'){
      const base=Object.assign(g.bases[1],{x:56,y:50,atk:250})
      g.attack(base,h)
      if(mode==='immune')h.immune=launch+.6
    }
    const forecast=incomingFire(g,h)
    const events=projectSequence(g,h,incomingHits(g,h))
    assert.deepEqual([h.stormShield,h.refreshStorm],[0,refill])
    const hp=h.hp
    while(g.time<impact)g.tick(1/tickRate)
    const shield=['before','immune','shared'].includes(mode)?stormCapacity(h,refill):0
    const damage=mode==='crystal'||mode==='shared'?750:500
    assert.equal(h.stormShield,Math.max(0,shield-damage),mode)
    assert.equal(hp-h.hp,Math.max(0,damage-shield),mode)
    assert.equal(events.at(-1).hit.at,impact,mode)
    assert.equal(events.at(-1).hp,h.hp,mode)
    assert.equal(forecast.remaining,h.hp+h.stormShield,mode)
  }
})

test('magic protection is consumed once across an icicle volley and never absorbs a tower shot',()=>{
  const {g,h,enemy,fire}=scene()
  const shot=fire()
  shot.damage=200
  Object.assign(enemy,{x:54,y:50,revealed:95})
  Object.assign(h,{veil:300,veilReady:95,defenseItems:new Set([1335])})
  const ice={u:enemy,v:h,life:h.life,x:54,y:50,handX:0,speed:30,damage:220,ice:true}
  g.shots.push(ice,{...ice})
  const forecast=incomingFire(g,h)
  assert.equal(forecast.damage,340)
  assert.equal(h.veil,300)
  for(const s of [ice,ice,shot])g.landShot(s)
  assert.equal(h.hp,forecast.remaining)
})

test('only launched, visible minion shots warn of a utility interruption',()=>{
  const {g,h}=waveVolley()
  g.bot=()=>{}
  assert.equal(utilityThreats(g,h),undefined)
  for(let i=0;i<11;i++)g.tick(1/tickRate)
  const shot=g.shots.find(s=>s.v===h&&s.flightDistance)
  const danger=utilityThreats(g,h)
  assert.ok(danger.recall>g.time)
  assert.equal(danger.recovery,danger.recall)
  assert.equal(utilityThreats(g,h,danger.recall-1/tickRate),undefined)
  assert.deepEqual(utilityThreats(g,h,danger.recall),danger)
  shot.life++
  assert.equal(utilityThreats(g,h),undefined)
  shot.life--
  Object.assign(shot,{x:88,speed:80})
  assert.equal(utilityThreats(g,h),undefined)
})

test('a live fountain pulse restores HP after shots on its tick, unless the player has walked out',()=>{
  for(const moving of [false,true])for(const ticks of [8,9,15,16]){
    const g=new Match(heroes.find(h=>h.id===109),{autoAttack:false})
    g.bot=g.defend=()=>{}
    g.wave=Infinity
    g.time=10
    const h=g.player,d=g.bases[1]
    Object.assign(h,{x:3.7,y:96.3,hp:400,max:2000})
    g.tick(1/tickRate)
    assert.equal(h.hp,500)
    if(moving)g.input.move={x:Math.SQRT1_2,y:-Math.SQRT1_2}
    const at=advanceTime(g.time,ticks/tickRate)
    const hit={at,u:d,power:300,structure:true}
    const before=[h.x,h.y,h.hp,h.springPulseAt]
    const [forecast]=projectSequence(g,h,[hit])
    assert.deepEqual([h.x,h.y,h.hp,h.springPulseAt],before)
    for(let i=1;i<ticks;i++)g.tick(1/tickRate)
    assert.equal(h.hp,500+(moving||ticks<=8?0:ticks<=15?100:200))
    g.shots.push({u:d,v:h,life:h.life,x:h.x,y:h.y,speed:12,damage:300})
    g.tick(1/tickRate)
    assert.equal(forecast.hp,h.hp-(!moving&&(ticks===8||ticks===15)?100:0))
  }
})
