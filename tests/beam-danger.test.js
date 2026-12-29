import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {flashThreat} from '../web/flash-danger.js'
import {flashLanding} from '../web/common.js'
import {rideNimbus} from '../web/wukong.js'
import {beamGap,pulsesLeft} from '../web/beam.js'
import {evadeBeam} from '../web/bot-beam.js'
import {beamExit,beamWarning} from '../web/beam-danger.js'
import {incomingFire,incomingHits,teamAid} from '../web/team-aid.js'
import {shroudThreat,windsThreat} from '../web/defensive-skills.js'
import {startEnemyCast} from '../web/practice-cast.js'
import {purchase,indexOf} from '../web/equipment.js'
import {clearLine} from '../web/nav.js'

const hero=id=>heroes.find(h=>h.id===id)
function duel(id=167,cast=true){
  const g=new Match(hero(id),{auto:false},null,heroes,null,'Standard',null,hero(142))
  const [u,a]=g.heroes
  g.defend=()=>{}
  Object.assign(a,{x:46,y:50,revealed:30})
  Object.assign(u,{x:53,y:50,revealed:30})
  if(cast){
    assert.ok(g.cast(a,2,{x:1,y:0}))
    a.beamShot.fixed=true
  }
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  return {g,u,a,step}
}

test('the guide and forecast follow every real impact tick including the harmless end animation',()=>{
  const {g,u,a,step}=duel()
  const ticks=[9,17,24,32,39,47,54,62,69,77,84,92]
  for(let i=0;i<=99;i++){
    const left=ticks.filter(k=>k>i)
    assert.equal(pulsesLeft(a,g.time),left.length)
    assert.equal(beamWarning(g)?.count??0,left.length)
    const hits=incomingHits(g,u)??[]
    assert.deepEqual(hits.map(h=>h.at),left.filter(k=>k<=i+27).map(k=>k/30))
    assert.ok(hits.every(h=>h.source===a.beamShot&&h.magic&&h.slot===2))
    const hp=u.hp
    step()
    assert.equal(hp>u.hp,ticks.includes(i+1))
  }
})

test('projected HP matches Burning growth, the stack cap and spell power locked at cast time',()=>{
  const {g,u,a,step}=duel()
  a.magic=700
  a.level=15
  a.ranks[2]=3
  for(let i=0;i<4;i++){
    const hp=u.hp,fire=incomingFire(g,u)
    assert.equal(u.hp,hp)
    step(27)
    assert.equal(hp-u.hp,fire.hpLoss)
  }
  assert.equal(u.burning,10)
})

test('Shroud blocks one pulse and the following pulses consume the new shield',()=>{
  const {g,u,step}=duel()
  assert.equal(shroudThreat(g,u).at,.3)
  assert.ok(g.cast(u,0))
  const forecast=incomingFire(g,u)
  assert.ok(forecast.damage>0)
  assert.equal(forecast.hpLoss,0)
  step(9)
  const shield=u.shield
  assert.ok(shield>0)
  assert.ok(!u.burning)
  step(18)
  assert.equal(u.burning,2)
  assert.ok(Math.abs(shield-u.shield-forecast.damage)<1e-8)
  assert.equal(u.hp,u.max)
})

test('temporary shielding and immunity affect only the pulses covered at contact',()=>{
  for(const state of [{shield:600,shieldUntil:.45},{invulnerable:.5},{burning:7,burningUntil:.25}]){
    const {g,u,step}=duel()
    Object.assign(u,state)
    const hp=u.hp,fire=incomingFire(g,u)
    assert.ok(fire.hpLoss>0)
    step(27)
    assert.equal(hp-u.hp,fire.hpLoss)
  }
})

test('the reaction delay belongs to the channel, and physical immunity cannot block it',()=>{
  const {g,u,a,step}=duel()
  for(let i=0;i<5;i++){
    assert.equal(shroudThreat(g,u,1/30),undefined)
    step()
  }
  assert.equal(shroudThreat(g,u,1/30).source,a.beamShot)
  const yu=duel(174)
  assert.equal(windsThreat(yu.g,yu.u),undefined)
})

test('Time Flux, Heal and Rescue respond to the combined visible pulse damage',()=>{
  const {g,u}=duel(118)
  assert.equal(teamAid(g,u).skill,'Time Flux')
  u.cd[1]=100
  u.hp=u.max*.48
  assert.equal(teamAid(g,u).skill,'Heal')
  u.gold=3000
  assert.ok(purchase(u,indexOf(1724)))
  assert.equal(teamAid(g,u).skill,'Rescue')
  u.y+=2
  assert.equal(teamAid(g,u),undefined)
})

test('turning, losing sight and Stop immediately remove threats without clearing the barrier',()=>{
  const {g,u,a,step}=duel()
  step(16)
  const concealed=g.concealed
  for(const state of ['turned','hidden','stop']){
    if(state==='turned')a.face={x:0,y:1}
    if(state==='hidden')g.concealed=()=>true
    if(state==='stop')assert.ok(g.cast(a,2))
    assert.equal(beamWarning(g),undefined)
    assert.equal(incomingHits(g,u),undefined)
    assert.equal(shroudThreat(g,u),undefined)
    a.face={x:1,y:0}
    g.concealed=concealed
  }
  assert.ok(a.shield>0)
  const hp=u.hp
  step(80)
  assert.equal(u.hp,hp)
})

test('Recall escapes before first contact, including immunity, but damage on the arrival tick interrupts it',()=>{
  const {g,u,step}=duel()
  for(const [recall,invulnerable] of [[.29,0],[.4,.45]]){
    Object.assign(u,{recall,invulnerable})
    assert.equal(beamWarning(g),undefined)
    assert.equal(incomingHits(g,u),undefined)
  }
  Object.assign(u,{recall:.3,invulnerable:0})
  const hp=u.hp,fire=incomingFire(g,u)
  assert.equal(beamWarning(g).count,12)
  step(27)
  assert.equal(hp-u.hp,fire.hpLoss)
  assert.equal(u.recall,0)
})

test('warning settings hide the guide independently of skill assistance',()=>{
  const {g,u}=duel()
  g.settings.shotWarnings=false
  assert.equal(beamWarning(g),undefined)
  assert.ok(shroudThreat(g,u))
  g.settings.shotWarnings=true
  for(const [object,key,value] of [[u,'invulnerable',5],[u,'untargetableUntil',5],[u,'teleportGuards',1],
    [g,'winner',0],[g,'replay',true],[u,'hp',0]]){
    const saved=object[key]
    object[key]=value
    assert.equal(beamWarning(g),undefined,key)
    object[key]=saved
  }
  g.practice.guard.add(u)
  assert.equal(beamWarning(g),undefined)
})

test('walk out through the nearest safe edge or end, avoiding towers and walls',()=>{
  const {g,u,a}=duel()
  a.x=50
  g.defenses=[]
  const exit=()=>beamExit(g,u,a,3)
  for(const [x,y,key,sign] of [[53,50.8,'y',1],[53,49.2,'y',-1],[50,50,'x',-1],[62,50,'x',1]]){
    Object.assign(u,{x,y})
    const v=exit()
    assert.equal(v[key],sign)
    assert.ok(beamGap(a,{x:x+v.x*v.d,y:y+v.y*v.d})>.45)
  }
  Object.assign(u,{x:53,y:50.2})
  g.defenses.push({x:53,y:51.5,range:.55,hp:1,team:a.team})
  assert.equal(exit().y,-1)
  u.y=51.2
  assert.equal(exit(),undefined,'never double back into danger from outside')
  g.defenses=[]
  Object.assign(u,{x:56,y:49})
  a.y=48.8
  assert.equal(clearLine(u,{x:56,y:50.3}),false)
  assert.equal(exit().y,-1)
})

test('no walking cue during a stun or too late to sidestep the last pulse',()=>{
  const {g,u,step}=duel()
  u.y=50.6
  u.stun=.1
  assert.ok(!beamWarning(g).exit)
  step(84)
  assert.ok(beamWarning(g).exit)
  step(7)
  assert.equal(beamWarning(g).count,1)
  assert.ok(!beamWarning(g).exit)
  step()
  assert.equal(beamWarning(g),undefined)
})

test('Fix aim here holds the line after the practice order ends, tracking stays available by default',()=>{
  for(const fixed of [true,false]){
    const {g,u,a,step}=duel(167,false)
    assert.ok(startEnemyCast(g,2,false,fixed))
    step(30)
    assert.equal(g.practice.enemyCast,null)
    u.y+=3
    step(20)
    assert.equal(a.face.y===0,fixed)
    assert.equal(!!beamWarning(g),!fixed)
    assert.equal(u.hp===u.max,fixed)
  }
})

test('a bot saves Flash on the last pulse unless the impact would finish it',()=>{
  for(const lethal of [true,false]){
    const {g,u,a,step}=duel(106)
    step(84)
    u.hp=lethal?50:u.max*.3
    // Hold position to isolate the Flash decision from ordinary walking.
    g.walk=()=>{}
    for(let i=0;i<7;i++){
      evadeBeam(g,u,1/30)
      step()
    }
    assert.equal(u.commonReady>g.time,lethal)
    assert.equal(beamGap(a,u)>0,lethal)
    step()
    assert.ok(u.hp>0)
  }
})

function crossingBeam(id,side){
  const g=new Match(hero(id),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(142))
  const [u,a]=g.heroes
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(a,{x:43,y:50,revealed:30,nextShop:Infinity,ranks:[1,1,1]})
  Object.assign(u,{x:51,y:50+side,hp:14000,max:14000,ranks:[1,1,1],nextShop:Infinity})
  assert.ok(g.cast(a,2,{x:1,y:0}))
  a.beamShot.fixed=true
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const hits=()=>incomingHits(g,u)?.filter(hit=>hit.source===a.beamShot).map(hit=>Math.round(hit.at*30))??[]
  return {g,u,a,step,hits}
}

test('the warning counts only beam pulses that cross the committed route, including a re-entry',()=>{
  const pulses=[9,17,24,32,39,47,54,62,69,77,84,92]
  for(const [id,kind,side,age,expected] of [
    [193,'dash',2,0,[9]],[193,'dash',0,0,[]],[193,'turn',0,6,[9,47,54]],
    [193,'follow',3.5,0,pulses],[193,'sprint',3.5,0,[17,24]],[167,'walk',2,0,[9,17]],
    [167,'staff',3.5,0,pulses],[166,'charge',3.5,0,pulses],[537,'dash',3.5,0,pulses],
    [123,'leap',3.5,0,pulses.slice(5)],[167,'fly',3.5,0,pulses.slice(2)],[167,'cancel',3.5,0,[]]
  ]){
    const {g,u,a,step,hits}=crossingBeam(id,side)
    step(age)
    const dir={x:0,y:side?-1:1,distance:4}
    if(kind==='walk'||kind==='sprint'){
      if(kind==='sprint')u.sprintUntil=5
      g.input.move=dir
    }else if(kind==='staff'||kind==='charge'){
      const target=g.add(a.team,'minion',{x:u.x,y:u.y-4},5000,1,1)
      if(kind==='staff')u.empowered=g.time+4
      else u.charge=g.time+4
      g.attack(u,target)
    }else if(kind==='follow'){
      u.empowered=g.time+4
      g.attack(u,null,dir)
    }else if(kind==='fly'||kind==='cancel'){
      u.spawn={x:51,y:22}
      u.recall=g.time+6
      assert.ok(rideNimbus(u,g.time))
      if(kind==='cancel')g.input.move={x:0,y:1}
    }else{
      assert.ok(g.cast(u,id===193?1:id===123?2:0,dir))
      if(kind==='turn')g.input.move={x:0,y:-1}
    }
    const state=()=>[g.time,g.seed,u.x,u.y,u.hp,u.shield,u.recall,u.nimbus?.safe.x,u.nimbus?.safe.y,
      a.face.x,a.face.y,g.queue.length]
    const before=state()
    const warning=beamWarning(g),forecast=incomingFire(g,u)
    assert.deepEqual(hits(),expected.filter(n=>n<=age+27),kind)
    assert.equal(warning?.count??0,expected.length,kind)
    if(warning){
      assert.equal(warning.first,expected[0]/30)
      assert.equal(warning.last,expected.at(-1)/30)
      assert.equal(warning.entering,!!side)
      assert.ok(!warning.exit)
      if(kind==='walk')assert.equal(warning.label,'Beam · Entering · 0.3s')
    }
    assert.deepEqual(state(),before)
    const actual=[],hurt=g.hurt
    g.hurt=function(source,target,...args){
      if(source===a&&target===u)actual.push(Math.round(g.time*30))
      return hurt.call(this,source,target,...args)
    }
    step(27)
    assert.ok(Math.abs(forecast.hpLoss-u.taken)<1e-6,kind)
    step(94-age-27)
    assert.deepEqual(actual,expected,kind)
  }
})

test('the final queued pulse can beat a channel interruption, but later pulses cannot',()=>{
  for(const age of [7,8]){
    const {g,u,a,step,hits}=crossingBeam(167,0)
    step(age)
    a.shield=a.indomitable=0
    a.silence=3
    assert.deepEqual(hits(),age===8?[9]:[])
    assert.equal(beamWarning(g)?.count??0,age===8?1:0)
    step(20)
    assert.equal(u.burning||0,age===8?1:0)
    assert.ok(!a.beam)
  }
})

test('a fixed Flash landing can avoid the approaching beam even when the held stick crosses it',()=>{
  const {g,u,step}=crossingBeam(167,2)
  u.common='flash'
  g.input.move={x:0,y:-1}
  const dir={x:0,y:1},point=flashLanding(u,dir)
  const cue=flashThreat(g,point)
  assert.equal(cue.label,'Clears beam')
  assert.equal(cue.at,.3)
  assert.ok(g.useCommon(u,dir))
  step(9)
  assert.equal(u.taken,0)
})
