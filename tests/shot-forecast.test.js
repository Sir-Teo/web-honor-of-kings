import {lateFlight} from './flight-fixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {globalGuide} from '../web/global-aim.js'
import {globalSplashes} from '../web/global-splash.js'
import {rideNimbus,nimbusPoint} from '../web/wukong.js'
import {shotCaption,shotArrival,shotForecast} from '../web/shot-forecast.js'
import {bloodFury} from '../web/defensive-actives.js'
import {advanceTime,tickRate} from '../web/match-clock.js'
import {sunRelease,sunSpeed} from '../web/hou-yi.js'
import {leadAim} from '../web/bot-combat.js'
import {travel} from '../web/nav.js'
import {sunBox,rocketBox} from '../web/projectiles.js'

const hero=id=>heroes.find(h=>h.id===id)
function setup(id,d=35,target=174,time=90){
  const g=new Match(hero(id)),u=g.player,v=g.heroes[5],i=id===112?1:2
  g.time=time
  g.wave=Infinity
  g.bot=g.defend=g.playerActions=()=>{}
  Object.assign(u,{x:15,y:50,level:4,ranks:[1,1,1]})
  Object.assign(v,{hero:hero(target),x:u.x+d,y:50,hp:2000,max:5000,revealed:200})
  Object.assign(g.input,{shape:shape(u.hero,i),preview:{x:1,y:0}})
  const hidden=new Set(g.heroes.slice(6))
  const preview=()=>globalGuide(g,hidden).hit.forecast
  function land(){
    const forecast=preview()
    const before=g.time,seed=g.seed,hp=v.hp
    assert.deepEqual(preview(),forecast)
    assert.equal(g.seed,seed)
    assert.equal(g.time,before)
    assert.equal(v.hp,hp)
    assert.ok(g.cast(u,i,g.input.preview))
    const shots=()=>id===112?g.rockets:g.sunArrows
    for(let n=0;n<200&&shots().length;n++)g.tick(1/tickRate)
    assert.equal(shots().length,0)
    assert.equal(g.time,forecast.at)
    assert.ok(Math.abs(v.hp-forecast.remaining)<1e-6,v.hp+' vs '+forecast.remaining)
    if(v.hp)assert.ok(Math.abs(Math.max(0,v.stun-g.time)-forecast.stun)<1e-6)
    return forecast
  }
  return {g,u,v,preview,land,hidden}
}

for(const id of [169,112]){
  test(id+' forecast lands on the same simulation tick at point blank and across the map',()=>{
    for(const distance of [2,8,24,42,64]){
      const {land,v}=setup(id,distance)
      const result=land()
      assert.ok(v.hp<2000)
      assert.match(shotCaption(result),/^Hit in .* HP/)
      assert.equal(!!result.stun,id===169)
    }
  })
  test(id+' defense and damage bonuses can expire during flight',()=>{
    for(const duration of [.25,5]){
      const {g,u,v,land}=setup(id)
      Object.assign(v,{guardUntil:g.time+duration,shield:700,shieldUntil:g.time+duration})
      u.rageUntil=g.time+duration
      const hit=land()
      if(duration===5)assert.ok(hit.remaining>1980)
      else assert.ok(hit.remaining<1500)
    }
  })
  test(id+' Shroud, Destiny and Sanctuary survive repeated inspection and resolve once',()=>{
    for(const protection of ['Shroud','Destiny','Revive']){
      const {g,v,preview,land}=setup(id)
      v.hp=20
      if(protection==='Shroud')v.shroud=g.time+4
      if(protection==='Destiny')v.weapons=new Set([1127])
      if(protection==='Revive')v.defenseItems=new Set([1337])
      assert.equal(preview().protection,protection)
      assert.ok(!preview().lethal&&!v.revives&&!v.curtainReady)
      assert.equal(land().protection,protection)
      if(protection==='Revive')assert.ok(v.sanctuary)
      if(protection==='Destiny')assert.equal(v.hp,1)
      if(protection==='Shroud')assert.equal(v.shroud,0)
    }
  })
  test(id+' does not show a forecast for an unseen opponent or a cancelled aim',()=>{
    const {g,v,hidden}=setup(id)
    const guide=()=>globalGuide(g,hidden)
    assert.ok(guide().hit.forecast)
    hidden.add(v)
    assert.equal(guide().hit,undefined)
    hidden.delete(v)
    g.input.cancel=true
    assert.equal(guide(),undefined)
  })
}

test('Sun Arrow uses the APK contact at the leading edge for aim, flight and stun',()=>{
  const durations=[.75,1,1.5,2,2.5,3,3.5]
  for(const [i,duration] of durations.entries()){
    const edge=sunSpeed*i/4
    for(const offset of i?[-.001,0,.001]:[.01]){
      const {land,preview}=setup(169,sunBox.front+edge+offset)
      const expected=offset<0?durations[i-1]:duration
      assert.equal(preview().stun,expected)
      assert.ok(shotCaption(land()).endsWith(expected+'s stun'))
    }
  }
})

test('a prior hit can break the beam shield before the arrow checks stun immunity',()=>{
  const {g,u,v}=setup(169,10,142)
  Object.assign(v,{shield:300,shieldUntil:94,indomitable:94})
  const hit=power=>shotForecast(g,u,v,8,91,false,[{at:90.5,u,power,spell:true}])
  assert.equal(hit(299).stun,0)
  assert.equal(hit(300).stun,1)
  v.purifyUntil=92
  assert.equal(hit(300).stun,0)
  assert.equal(v.shield,300)
})

test('stun applies Ice Armor before damage and Tough shortens the predicted control',()=>{
  const {v,land,preview}=setup(169)
  Object.assign(v,{iceArmor:true,boots:1422})
  assert.equal(preview().remaining,1700)
  assert.ok(!v.iceBarrier&&!v.iceReady)
  const hit=land()
  assert.ok(Math.abs(hit.stun-3.5*.9*.75)<1e-8)
})

test('a physical block still allows the stun or missing-health magic hit through',()=>{
  for(const id of [112,169]){
    const {g,v,land}=setup(id)
    v.immune=g.time+5
    const hit=land()
    if(id===169)assert.ok(hit.stun&&hit.remaining===2000)
    else assert.equal(hit.remaining,1850)
  }
})

test('the cannon prices the magic portion against Mist Veil using missing HP before contact',()=>{
  const {g,v,preview,land}=setup(112)
  Object.assign(v,{defenseItems:new Set([1335]),veil:110,veilReady:g.time+10})
  assert.equal(preview().remaining,1510)
  assert.equal(v.veil,110)
  land()
  assert.equal(v.veil,0)
})

test('Arthur can survive a distant arrow thanks to Holy Vanguard before contact',()=>{
  const {g,v,land}=setup(169,41,166)
  Object.assign(v,{hp:730,vanguardAt:g.time+1.5})
  const hit=land()
  assert.equal(hit.remaining,30)
  assert.ok(!hit.lethal)
})

test('the five-second heal counts only when the projectile arrives after its tick',()=>{
  const distance=sunBox.front+sunSpeed*(1-sunRelease)
  for(const extra of [0,.1]){
    const {v,preview}=setup(169,distance+extra,174,94)
    v.hp=799
    assert.equal(preview().lethal,!extra)
    if(extra)assert.equal(preview().remaining,v.hero.regen-1)
  }
})

test('close cannon checks Shroud and control immunity on release before predicting recoil',()=>{
  const {g,v,land,preview}=setup(112,2)
  v.indomitable=v.shroud=g.time+.1
  assert.ok(preview().delay>.2)
  assert.equal(v.x,17)
  land()
  assert.ok(v.x>17)
})

test('a visible recall must finish strictly before contact to escape',()=>{
  const {g,v,preview,land,hidden}=setup(169)
  const at=preview().at
  v.recall=at-1/tickRate
  const guide=globalGuide(g,hidden)
  assert.equal(guide.hit,undefined)
  assert.equal(guide.distance,guide.range)
  assert.equal(guide.recall.target,v)
  assert.equal(guide.recall.at,at)
  assert.match(shotCaption(guide.recall.forecast),/Recall before impact/)
  assert.ok(!guide.recall.forecast.lethal&&!guide.recall.forecast.stun)
  v.recall=at
  assert.ok(land().stun)
  assert.ok(!v.recall&&v.hp<v.max&&g.time===at)
})

function recallLine(id,lead,d=12,gap=6){
  const scene=setup(id,d),{g,u,v,hidden}=scene
  g.settings.leadAim=lead
  const back=Object.assign(g.heroes[6],{x:v.x+gap,y:v.y,hp:4000,max:5000,revealed:200})
  hidden.delete(back)
  const guide=()=>globalGuide(g,hidden)
  const step=n=>{while(n-->0)g.tick(1/tickRate)}
  function check(hit){
    assert.ok(g.cast(u,id===112?1:2,g.input.preview))
    step(Math.round((hit.at-g.time)*tickRate)-1)
    assert.equal(g.rockets.length+g.sunArrows.length,1)
    step(1)
    assert.equal(g.rockets.length+g.sunArrows.length,0)
    assert.equal(g.time,hit.at)
    assert.ok(Math.abs(hit.target.hp-hit.forecast.remaining)<1e-7)
  }
  return {...scene,back,guide,step,check}
}

for(const id of [112,169]){
  test(id+' retargets past a return one tick before contact but breaks a tied Recall',()=>{
    for(const lead of [false,true])for(const early of [true,false]){
      const {g,v,back,guide,check}=recallLine(id,lead)
      const initial=guide().hit
      v.recall=early?advanceTime(initial.at,-1/tickRate):initial.at
      // Stale steps from just before Recall must not carry the hero off the line.
      v.observed={x:v.x,y:v.y,dx:0,dy:1,speed:5,at:g.time,life:v.life}
      const ray=guide()
      assert.ok(ray.hit.target===(early?back:v))
      assert.equal(ray.hit.at>initial.at,early)
      assert.equal(ray.recall,undefined)
      assert.ok(!ray.trails?.length)
      check(ray.hit)
      assert.equal(v.x===v.spawn.x,early)
    }
  })

  test(id+' excludes a returned hero from splash and hides missed contacts in fog',()=>{
    const {g,v,back,hidden,guide,check}=recallLine(id,true,12,.7)
    v.recall=g.time+.1
    hidden.add(back)
    const miss=guide()
    assert.ok(miss.recall?.target===v)
    assert.equal(miss.distance,miss.range)
    hidden.add(v)
    assert.equal(guide().recall,undefined)
    hidden.delete(v)
    hidden.delete(back)
    const {hit}=guide()
    assert.ok(hit.target===back)
    assert.deepEqual(hit.victims.map(b=>b.target===back),[true])
    assert.ok(!hit.splash?.has(v))
    check(hit)
  })

  test(id+' resolves a lethal allied grenade on the contact tick in match order',()=>{
    const {g,v,back,guide,step,check}=recallLine(id,true,9)
    const ally=Object.assign(g.heroes[1],g.makeHero(hero(112),0,1),{x:v.x-6,y:50,ranks:[1,1,1]})
    assert.ok(g.cast(ally,0,{x:1,y:0,distance:6}))
    step(4)
    const at=guide().hit.at
    v.hp=20
    g.bombs[0].at=v.recall=at
    const {hit}=guide()
    assert.ok(hit.target===(id===112?v:back))
    check(hit)
    assert.equal(v.hp,0)
  })

  test(id+' respects friendly grenade interruptions, Shroud, absorption and physical immunity during Recall',()=>{
    for(const mode of ['early','tie','immune','shroud','shield','killed']){
      const {g,v,back,guide,step,check}=recallLine(id,false,15)
      const ally=Object.assign(g.heroes[1],g.makeHero(hero(112),0,1),{x:v.x-6,y:50,ranks:[1,1,1]})
      v.recall=g.time+(mode==='early'?.5:mode==='tie'?.6:.7)
      if(mode==='immune'||mode==='shroud')v[mode]=g.time+.65
      if(mode==='shield')Object.assign(v,{shield:640,shieldUntil:g.time+1})
      if(mode==='killed')v.hp=50
      assert.ok(g.cast(ally,0,{x:1,y:0,distance:6}))
      step(4)
      const state=()=>[g.time,g.seed,v.hp,v.x,v.recall,v.shield,v.shroud,back.hp,g.bombs[0].at]
      const before=state()
      const {hit}=guide()
      const interrupted=mode==='tie'||mode==='shield'
      assert.ok(hit.target===(interrupted?v:back),mode)
      assert.equal(!!hit.prior?.some(h=>h.ordnance==='grenade'),interrupted)
      assert.deepEqual(guide().hit.forecast,hit.forecast)
      assert.deepEqual(state(),before)
      check(hit)
    }
  })
}

test('a cross-map lead converges on the contact tick of a moving target',()=>{
  for(const id of [169,112]){
    const {g,u,v}=setup(id)
    const bearing={x:Math.SQRT1_2,y:-Math.SQRT1_2}
    const speed=4
    v.observed={life:v.life,at:g.time,speed,dx:bearing.x,dy:bearing.y,x:v.x,y:v.y}
    const aim=leadAim(g,u,v,id===169?2:1,35,30)
    const front=id===169?sunBox.front:rocketBox.front
    const duration=shotArrival(g.time,id===112,aim.distance-front)-g.time
    const point={x:v.x,y:v.y}
    travel(point,bearing,duration*speed)
    assert.ok(Math.hypot(u.x+aim.x*aim.distance-point.x,u.y+aim.y*aim.distance-point.y)<=speed/tickRate+1e-8)
  }
})

test('Blood Fury and passive healing advance before distant cannon and arrow hits',()=>{
  for(const id of [112,169])for(const phantom of [false,true]){
    const {g,v,land,preview}=setup(id,35,174,94)
    bloodFury(g,v,phantom)
    const state={...v.bloodConversion}
    assert.ok(preview().at>95)
    assert.deepEqual(v.bloodConversion,state)
    assert.equal(v.furyShield,0)
    land()
  }
})

test('Mana Shield clears the arrow stun and can absorb the magic part of Shark Cannon',()=>{
  for(const id of [112,169]){
    const {v,land,preview}=setup(id)
    Object.assign(v,{hp:1800,magicItems:new Set([1227]),bonus:{}})
    const hit=preview()
    assert.equal(hit.stun,0)
    assert.equal(hit.remaining,id===112?1350:1000)
    assert.ok(!v.manaShieldReady)
    land()
    assert.ok(v.manaShield>0)
  }
})

function cannonCombo({lead=false,d=5.8,phase=16,slot=2,patch={}}={}){
  const scene=setup(112,d),{g,u,v,hidden}=scene
  g.settings.leadAim=lead
  Object.assign(v,patch)
  assert.ok(g.cast(u,slot,{x:1,y:0,distance:d}))
  const step=n=>{while(n-->0)g.tick(1/tickRate)}
  step(phase)
  const guide=()=>globalGuide(g,hidden).hit
  return {...scene,step,guide}
}

test('Shark Cannon spends only earlier shells and uses missing HP immediately before the rocket',()=>{
  for(const lead of [false,true])for(const [patch,hp,protection] of [
    [{},854],[{hp:880},0],[{shield:650,shieldUntil:94},1530],[{immune:94},1850],
    [{shroud:94},2000,'Shielded'],[{recall:90.8},854]
  ]){
    const {g,v,land,guide}=cannonCombo({lead,patch})
    const state=()=>[v.hp,v.x,v.shroud,v.shield,v.recall,v.bombSlow,g.seed,g.bombs[0].at]
    const live=state()
    const hit=guide()
    assert.deepEqual(state(),live)
    assert.equal(hit.forecast.remaining,hp)
    assert.equal(hit.forecast.lethal,!hp)
    assert.equal(hit.forecast.protection,protection)
    assert.equal(hit.at,90+(patch.shroud?28:27)/tickRate)
    land()
  }
})

test('A tied rocket strikes first and a launch shove can move the enemy out of the marked circle',()=>{
  const {g,u,v,guide,step}=cannonCombo({phase:11})
  const hit=guide()
  assert.equal(hit.at,90+22/tickRate)
  assert.equal(hit.forecast.remaining,1400)
  assert.ok(g.cast(u,1,g.input.preview))
  step(11)
  assert.equal(g.time,hit.at)
  assert.equal(v.hp,880)
  for(const phase of [16,17]){
    const close=cannonCombo({d:2,phase,lead:true})
    const start=close.v.x
    assert.equal(close.land().remaining,phase===16?1400:854)
    assert.ok(close.v.x>start)
  }
})

test('A grenade changes each splash victim independently and a fallen blocker leaves a clear shot',()=>{
  for(const lead of [false,true])for(const fallen of [false,true]){
    const {g,u,v,hidden,guide,step}=cannonCombo({slot:0,phase:12,lead})
    const w=g.heroes[6]
    Object.assign(w,{x:fallen?29:v.x,y:fallen?50:51.1,hp:2000,max:5000,revealed:200})
    if(fallen)v.hp=300
    else Object.assign(w,{shield:650,shieldUntil:94})
    assert.equal(guide()?.target,fallen?undefined:v)
    assert.ok(!guide()?.splash?.has(w))
    hidden.delete(w)
    const hit=guide()
    assert.ok(hit.target===(fallen?w:v))
    const forecast=fallen?hit.forecast:hit.splash.get(w)
    assert.equal(forecast.remaining,fallen?1400:1530)
    assert.ok(g.cast(u,1,g.input.preview))
    step(Math.round((hit.at-g.time)*tickRate))
    assert.equal(g.rockets.length,0)
    assert.equal(w.hp,forecast.remaining)
    assert.equal(v.hp,fallen?0:854)
  }
})

test('A shell slows an observed bank slide before the launcher finishes drawing',()=>{
  const {g,u,v,land}=setup(112,5.8)
  Object.assign(u,{x:53,y:50})
  Object.assign(v,{x:58.8,y:50})
  g.settings.leadAim=true
  g.bot=(e,dt)=>{if(e===v&&g.time>90.4)g.walk(e,{x:-1,y:0},dt)}
  assert.ok(g.cast(u,2,g.input.preview))
  for(let i=0;i<21;i++)g.tick(1/tickRate)
  assert.ok(v.observed.slide)
  assert.equal(land().at,91+1/tickRate)
})

test('Holy Vanguard doubles only when the shell has slowed Arthur before his heal',()=>{
  for(const [tick,immune,hp] of [[21,false,959],[22,false,1064],[24,false,1064],[24,true,959]]){
    const {g,u,v,preview,land}=setup(112,5.8,166)
    v.vanguardAt=g.time+tick/tickRate
    if(immune)v.indomitable=92
    assert.ok(g.cast(u,2,g.input.preview))
    for(let i=0;i<16;i++)g.tick(1/tickRate)
    assert.equal(preview().remaining,hp)
    assert.ok(!v.bombSlow)
    land()
    assert.equal(v.bombSlow>g.time,!immune)
  }
})

function cloudLine(id,lead){
  const scene=setup(id,8,167),{g,u,v,hidden}=scene
  g.settings.leadAim=lead
  Object.assign(u,{x:45,y:50})
  Object.assign(v,{x:id===112?43:38,y:id===112?64:66,recall:g.time+5})
  lateFlight(v,g.time,id===112?9:21)
  const guide=()=>globalGuide(g,hidden)
  const step=n=>{while(n-->0)g.tick(1/tickRate)}
  function cast(){
    assert.ok(g.cast(u,id===112?1:2,g.input.preview))
    g.input.preview=null
  }
  return {...scene,guide,step,cast}
}

for(const id of [112,169]){
  test(id+' follows a visible Nimbus crossing through aim, draw and live splash with either lead setting',()=>{
    for(const lead of [false,true]){
      const {g,u,v,hidden,guide,step,cast}=cloudLine(id,lead)
      const state=()=>[v.x,v.y,v.recall,v.nimbus.safe.x,v.nimbus.safe.y,g.seed]
      const before=state(),ray=guide(),hit=ray.hit
      assert.ok(hit?.target===v)
      assert.equal(!!ray.trails?.some(e=>e.target===v&&e.inside),lead)
      hidden.add(v)
      assert.equal(guide().hit,undefined)
      hidden.delete(v)
      assert.deepEqual(state(),before)
      cast()
      step(1)
      if(lead)assert.equal(guide().hit.at,hit.at)
      step(id===112?5:8)
      const [blast]=globalSplashes(g,u.team,92,hidden)
      assert.equal(blast.at,hit.at)
      assert.ok(Math.hypot(blast.center.x-hit.center.x,blast.center.y-hit.center.y)<1e-8)
      step(Math.round((hit.at-g.time)*tickRate)-1)
      const victim=hit.victims.find(b=>b.target===v)
      assert.deepEqual([v.x,v.y],[victim.x,victim.y])
      step(1)
      assert.equal(v.hp,hit.forecast.remaining)
      assert.ok(!v.nimbus&&!v.recall)
    }
  })

  test(id+' drops the projected crossing if a marked grenade interrupts Nimbus first',()=>{
    const {g,u,v,guide,cast,step}=cloudLine(id,true)
    assert.ok(guide().hit)
    const center={}
    nimbusPoint(v,g.time+3/tickRate,center)
    g.bombs.push({kind:'grenade',u,center,rank:0,damage:520,at:g.time+4/tickRate,
      hit:(e,i,s,d,pure,power)=>g.hurt(u,e,power,false)})
    assert.equal(guide().hit,undefined)
    assert.ok(v.nimbus)
    cast()
    step(4)
    assert.ok(!v.nimbus)
    assert.equal(v.hp,1480)
    step(100)
    assert.equal(v.hp,1480)
  })
}

test('the last sweep can interrupt Nimbus when its flight ends between two ticks',()=>{
  const {g,u,v,hidden}=setup(169,8,167)
  Object.assign(u,{x:45,y:50})
  Object.assign(v,{x:47,y:60.5,spawn:{x:47,y:50},recall:g.time+9.75/tickRate,invulnerable:g.time+9.5/tickRate})
  assert.ok(rideNimbus(v,g.time))
  const hit=globalGuide(g,hidden).hit
  assert.ok(g.cast(u,2,g.input.preview))
  for(let i=0;i<9;i++)g.tick(1/tickRate)
  assert.ok(v.recall>g.time&&v.recall<g.time+1/tickRate)
  g.tick(1/tickRate)
  assert.ok(!v.nimbus&&!v.landedAt&&v.hp<2000)
  assert.equal(hit?.at,g.time)
  assert.equal(hit.forecast.remaining,v.hp)
})

for(const id of [169,112])test(id+' channel forecast distinguishes shields, Shroud and full physical immunity',()=>{
  for(const guard of ['shield','shroud','immune','wounded']){
    const {g,v,land}=setup(id,25)
    v.recall=g.time+5
    if(guard==='shield')Object.assign(v,{shield:2500,shieldUntil:g.time+5})
    else if(guard==='shroud')v.shroud=g.time+5
    else{
      v.immune=g.time+5
      if(guard==='immune'){v.hp=v.max;v.indomitable=g.time+5}
    }
    const shot=land(),stops=guard==='shield'||guard==='wounded'
    assert.equal(!!shot.breaksRecall,stops,guard)
    assert.equal(shotCaption(shot).includes('Stops Recall'),stops)
    assert.equal(!v.recall,stops,guard)
  }
})
