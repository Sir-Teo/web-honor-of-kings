import test from 'node:test'
import assert from 'node:assert/strict'
import {groundWarning,spellLanding} from '../web/ground-danger.js'
import {fieldWarning} from '../web/field-danger.js'
import {incomingFire,incomingHits,utilityThreats} from '../web/team-aid.js'
import {shroudThreat} from '../web/defensive-skills.js'
import {fieldContact,remainingPulses} from '../web/pulse-fields.js'
import {flashThreat,landingGuide} from '../web/flash-danger.js'
import {flashLanding} from '../web/common.js'
import {brush} from '../web/vision.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
const hero=id=>heroes.find(h=>h.id===id)
function scene(id=167,rank=1){
  const g=new Match(hero(id),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(166))
  const [h,u]=g.heroes
  Object.assign(h,{x:50,y:50,hp:5000,max:5000,nextShop:100,ranks:[1,1,1],common:'flash'})
  Object.assign(u,{x:44,y:50,revealed:10,ranks:[1,1,rank],nextShop:100})
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  function step(n=1){while(n-->0)g.tick(1/30)}
  assert.ok(g.cast(u,2))
  return {g,h,u,step}
}

const south={x:0,y:1},west={x:-1,y:0}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)

for(const [rank,marked] of [[1,false],[2,true],[3,false]]){
  test('rank '+rank+' Excalibur tracks its target through impact and five burns'+(marked?' with Holy Mark':''),()=>{
    const {g,h,u,step}=scene(167,rank)
    if(marked)h.holyMark={owner:u,until:5}
    const times=[11,38,65,92,119]
    const {seed}=g
    for(let i=0;i<11;i++){
      const danger=groundWarning(g)
      assert.equal(danger.at,11/30)
      assert.ok(danger.locked&&!danger.exit)
      assert.equal(danger.zone.radius,3.5)
      assert.equal(shroudThreat(g,h).at,danger.at)
      assert.deepEqual(utilityThreats(g,h),{recall:danger.at,recovery:danger.at})
      assert.equal(g.seed,seed)
      const damage=incomingFire(g,h).damage
      assert.equal(h.taken,0)
      step()
      if(i===10)close(h.taken,damage)
    }
    assert.ok(!groundWarning(g))
    assert.ok(h.launchedUntil>g.time)
    const [field]=g.pulseFields
    assert.ok(!fieldWarning(g).exit)
    for(let i=11;i<119;i++){
      const left=times.filter(t=>t>i)
      assert.equal(remainingPulses(h,field),left.length)
      assert.equal(fieldContact(h,field),left[0]/30)
      assert.equal(incomingHits(g,h)[0].at,left[0]/30)
      const damage=incomingFire(g,h).damage,before=h.taken
      step()
      close(h.taken-before,left[0]===i+1?damage:0)
    }
    assert.equal(remainingPulses(h,field),0)
    assert.ok(!fieldWarning(g)&&!incomingHits(g,h))
    assert.ok(!spellLanding(g,flashLanding(h,south)))
    const taken=h.taken
    step(45)
    assert.equal(h.taken,taken)
    assert.equal(g.pulseFields.length,0)
  })
}

test('Flash stays locked on open ground and leaves the landing circle at the new point',()=>{
  const {g,h,u,step}=scene()
  const dest=flashLanding(h,south)
  assert.deepEqual(landingGuide(g,dest),{point:dest,state:'danger',labels:['Still targeted']})
  assert.deepEqual(u.excalibur.center,{x:50,y:50})
  assert.equal(h.y,50)
  step(10)
  assert.ok(g.useCommon(h,south))
  const damage=incomingFire(g,h).damage
  step()
  close(h.taken,damage)
  assert.ok(h.stun>g.time)
  assert.equal(g.pulseFields[0].y,dest.y)
})

test('a Flash into unseen brush freezes the landing at the last tracked position',()=>{
  const {g,h,step}=scene()
  Object.assign(h,{x:49,y:47})
  step()
  Object.assign(h,{x:47,y:43})
  step()
  const dest=flashLanding(h,west)
  assert.ok(brush(dest))
  assert.equal(flashThreat(g,dest).label,'Clears Excalibur')
  assert.ok(g.useCommon(h,west))
  assert.ok(!groundWarning(g)&&!incomingHits(g,h))
  step(9)
  assert.equal(h.taken,0)
  assert.equal(g.pulseFields[0].x,47)
  assert.equal(g.pulseFields[0].y,43)
})

test('a broken lock keeps the launch and burn at the old center without the sword damage',()=>{
  const {g,h,u,step}=scene()
  h.hiddenUntil=1
  step()
  h.hiddenUntil=0
  h.x=53.5
  const warning=groundWarning(g)
  assert.ok(u.excalibur.lost&&!warning.locked&&warning.exit)
  assert.deepEqual(incomingHits(g,h).map(v=>v.power),[0,85])
  const damage=incomingFire(g,h).damage
  step(10)
  close(h.taken,damage)
  assert.ok(h.launchedUntil>g.time)
})

test('Shroud consumes the first visit and Flash clears only the remaining seal',()=>{
  const {g,h,step}=scene()
  assert.ok(g.cast(h,0))
  assert.equal(incomingFire(g,h).damage,0)
  assert.ok(!groundWarning(g)&&!flashThreat(g,flashLanding(h,south)))
  step(11)
  const f=g.pulseFields[0]
  assert.equal(h.taken,0)
  assert.ok(h.shield>0&&fieldWarning(g).exit)
  assert.equal(remainingPulses(h,f),4)
  assert.deepEqual(spellLanding(g,flashLanding(h,south)),{clear:true,label:'Clears Excalibur seal'})
  assert.ok(g.useCommon(h,south))
  step(5)
  assert.ok(!fieldWarning(g))
  assert.equal(spellLanding(g,flashLanding(h,{x:0,y:-1})).label,'In Excalibur seal')
  h.y=50
  assert.equal(fieldContact(h,f),38/30)
  assert.equal(remainingPulses(h,f),4)
})

for(const [until,tick,launch] of [[.5,17,true],[.85,26,false],[1,32,false]]){
  test('invulnerability until '+until+'s skips scans without spending a visit',()=>{
    const {g,h,step}=scene()
    h.invulnerable=until
    assert.equal(groundWarning(g).at,tick/30)
    if(tick<=27)assert.equal(incomingHits(g,h)[0].at,tick/30)
    step(11)
    const f=g.pulseFields[0]
    assert.equal(remainingPulses(h,f),5)
    assert.equal(fieldContact(h,f),tick/30)
    step(tick-12)
    assert.equal(h.taken,0)
    const damage=incomingFire(g,h).damage
    assert.equal(!!incomingHits(g,h)[0].stun,launch)
    step()
    assert.ok(h.taken>0)
    close(h.taken,damage)
    assert.equal(h.launchedUntil>g.time,launch)
    assert.equal(remainingPulses(h,f),4)
  })
}

test('a new life starts a fresh timer and a hidden caster gives away only the visible ground ring',()=>{
  const {g,h,u,step}=scene()
  step(11)
  const f=g.pulseFields[0]
  h.life++
  assert.equal(remainingPulses(h,f),5)
  assert.equal(fieldContact(h,f),14/30)
  u.hiddenUntil=10
  u.revealed=0
  assert.ok(g.concealed(u,h.team))
  assert.ok(fieldWarning(g))
  assert.ok(!incomingHits(g,h))
  u.life++
  assert.ok(!fieldWarning(g))
  step()
  assert.equal(g.pulseFields.length,0)
})

test('interruption, sight and warning settings apply to the leap and Flash guide',()=>{
  const {g,h,u,step}=scene()
  const dest=flashLanding(h,south)
  for(const [object,key,value] of [[g,'replay',true],[g.settings,'shotWarnings',false],[h,'teleportGuards',1],
    [g,'winner',0],[u,'retired',true],[u,'hp',0],[h,'hp',0]]){
    const old=object[key]
    object[key]=value
    assert.ok(!groundWarning(g)&&!landingGuide(g,dest),key)
    object[key]=old
  }
  u.hiddenUntil=10
  u.revealed=0
  assert.ok(!groundWarning(g)&&!flashThreat(g,dest)&&!incomingHits(g,h))
  u.revealed=10
  u.stun=1
  assert.ok(!groundWarning(g)&&!flashThreat(g,dest)&&!incomingHits(g,h))
  step(20)
  assert.ok(!u.excalibur&&!g.pulseFields.length)
  assert.equal(h.taken,0)
})

test('landing in tower range counts the leaping attacker exactly once for every contact',()=>{
  const {g,h,u,step}=scene()
  h.holyMark={owner:u,until:5}
  const outside=incomingFire(g,h).damage
  Object.assign(h,{x:48,y:52})
  step(6)
  assert.ok(g.useCommon(h,west))
  const projected=incomingFire(g,h).damage
  close(projected,outside*.75)
  step(5)
  close(h.taken,projected)
})

test('a long Flash can briefly put Arthur beyond team sight before the leap catches up',()=>{
  const {g,h,step}=scene()
  Object.assign(h,{x:52,y:47})
  step()
  Object.assign(h,{x:54,y:45})
  step(5)
  const east={x:1,y:0}
  assert.equal(flashThreat(g,flashLanding(h,east)).locked,true)
  assert.ok(g.useCommon(h,east))
  assert.ok(!incomingHits(g,h)&&!groundWarning(g))
  step()
  assert.ok(groundWarning(g).locked)
  const projected=incomingFire(g,h).damage
  assert.ok(projected>0)
  step(4)
  close(h.taken,projected)
})
