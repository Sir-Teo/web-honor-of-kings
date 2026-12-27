import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {incomingFire,incomingHits} from '../web/team-aid.js'
import {dashDanger,dashStrips} from '../web/dash-danger.js'
import {flashThreat} from '../web/flash-danger.js'
import {flashLanding} from '../web/common.js'
import {evadeProjectile} from '../web/bot-combat.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},south={x:0,y:1},dt=1/30
function scene(id,x,y,charge=false,target=166,origin={x:46,y:50}){
  const g=new Match(hero(target),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(id))
  const [h,u]=g.heroes
  Object.assign(h,{x:origin.x+x,y:origin.y+y,hp:4000,max:4000,nextShop:100,ranks:[1,1,1],common:'flash'})
  Object.assign(u,origin,{revealed:10,ranks:[1,1,1]})
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  if(charge)u.chargingAt=-1.5
  assert.ok(g.cast(u,id===538?1:0,east))
  function step(n=1){while(n-->0)g.tick(dt)}
  return {g,h,u,step,warning:()=>dashDanger(g,h)}
}

for(const [id,tick] of [[105,9],[537,4],[538,11]]){
  const name=hero(id).skills[id===538?1:0][0]
  test(name+' shows the same contact time and damage through every remaining step',()=>{
    const {g,h,step,warning}=scene(id,5.66,1.44,true)
    const damage=incomingFire(g,h).damage
    assert.ok(damage>0)
    for(let i=0;i<tick;i++){
      const seed=g.seed
      const {hits}=warning()
      assert.equal(hits.length,1)
      assert.equal(hits[0].at,tick/30)
      assert.equal(incomingHits(g,h)[0].at,hits[0].at)
      assert.equal(incomingFire(g,h).damage,damage)
      assert.equal(g.seed,seed)
      assert.equal(h.taken,0)
      step()
    }
    assert.equal(h.taken,damage)
    assert.equal(h.stun>g.time,id===105)
    assert.equal(h.featherSlow>g.time,id===538)
    assert.ok(!warning())
    assert.ok(!incomingHits(g,h))
    step(18)
    assert.equal(h.taken,damage)
  })

  test(name+' checks both Flash directions against live damage',()=>{
    for(const clear of [true,false]){
      const {g,h,step}=scene(id,5.66,clear?0:-4,true)
      const point=flashLanding(h,south)
      assert.deepEqual(flashThreat(g,point),{clear,at:tick/30,label:(clear?'Clears ':'In ')+name})
      assert.ok(g.useCommon(h,south))
      step(19)
      assert.equal(h.taken>0,!clear)
    }
  })

  test(name+' only suggests a walk with time and room to clear the last box',()=>{
    const {g,h,step,warning}=scene(id,5.66,1.44,true)
    const {exit}=warning()
    assert.ok(exit?.y>.9)
    h.stun=tick/30
    assert.ok(!warning().exit)
    h.stun=0
    const ring={x:h.x,y:h.y+1,team:1,hp:1,range:.999}
    g.defenses.push(ring)
    // Ram can also be outrun along the lane until the second tower covers it.
    if(id===105)assert.ok(warning().exit?.x>.9)
    else assert.ok(!warning().exit)
    g.defenses.push({...ring,x:h.x+1,y:h.y})
    assert.ok(!warning().exit)
    g.defenses.splice(-2)
    g.input.move=exit
    step(tick-1)
    assert.ok(!warning())
    g.input.move={x:0,y:0}
    step(19)
    assert.equal(h.taken,0)
  })

  test(name+' respects sight, interrupted movement, warning settings and Shroud',()=>{
    const {g,h,u,step,warning}=scene(id,5.66,0,true,167)
    const flash=()=>flashThreat(g,flashLanding(h,south))
    assert.ok(warning()&&flash())
    u.revealed=0
    u.hiddenUntil=1
    assert.ok(g.concealed(u,h.team))
    assert.ok(!warning()&&!flash()&&!incomingHits(g,h))
    u.hiddenUntil=0
    u.revealed=10
    u.stun=1
    assert.ok(!warning()&&!flash()&&!incomingHits(g,h))
    u.stun=0
    g.settings.shotWarnings=false
    assert.ok(!warning()&&!flash()&&incomingHits(g,h))
    g.settings.shotWarnings=true
    assert.ok(g.cast(h,0))
    assert.ok(!warning()&&!flash())
    step(tick+1)
    assert.equal(h.taken,0)
    assert.ok(h.shield>0)
  })
}

test('Burst Ram still catches a late arrival on its stationary final tick',()=>{
  const {h,step,warning}=scene(105,6.5,2)
  assert.ok(!warning())
  step(11)
  h.y=51.75
  const {hits,exit}=warning()
  assert.equal(hits[0].at,12/30)
  assert.ok(!exit)
  step()
  assert.ok(h.stun>.4)
  assert.ok(!warning())
})

test('Cloudchaser uses the released charge, rear trail and separate wider slash',()=>{
  assert.ok(!scene(538,9.5,1).warning())
  const {hits}=scene(538,9.5,1,true).warning()
  const strips=dashStrips(hits[0].path.frames)
  assert.deepEqual(strips.map(s=>s.width),[1.5,2.5])
  assert.equal(strips[0].lo,-3)
  assert.equal(strips[1].hi,10)
  const {h,step,warning}=scene(538,-2,1.5)
  assert.equal(warning().hits[0].at,dt)
  step()
  const damage=h.taken
  assert.ok(damage>0)
  h.x=53
  step(10)
  assert.ok(!warning())
  step(7)
  assert.equal(h.taken,damage)
})

test('Cloudchaser can still hit a new arrival after movement until the 600 ms cutoff',()=>{
  for(const n of [12,16,17]){
    const {h,u,step,warning}=scene(538,7,4)
    step(n)
    assert.ok(!u.sweepDash)
    h.y=52.5
    assert.equal(warning()?.hits[0].at,n<17?(n+1)/30:undefined)
    step()
    assert.equal(h.taken>0,n<17)
    step(6)
    assert.ok(!u.cloudStrike)
  }
})

test('an untargetable hero can be hit later in the same movement',()=>{
  const {h,step,warning}=scene(105,5,0)
  h.untargetableUntil=10/30
  assert.equal(warning().hits[0].at,10/30)
  step(9)
  assert.equal(h.taken,0)
  step()
  assert.ok(h.taken>0)
})

test('Standard bots wait for continuous sight before sidestepping a dash',()=>{
  const {g,h,step}=scene(105,5.66,1.44)
  for(let i=0;i<5;i++){
    assert.ok(!evadeProjectile(g,h,dt))
    step()
  }
  assert.ok(evadeProjectile(g,h,dt))
  assert.ok(h.y>51.44)
})

test('remaining movement near terrain matches actual contact and damage',()=>{
  for(const id of [105,537,538])for(const x of [3,5.66,7])for(const y of [0,1.5,2.5]){
    const {g,h,step,warning}=scene(id,x,y,true,166,{x:43.48,y:41})
    const time=warning()?.hits[0].at,damage=incomingFire(g,h).damage
    let first
    for(let i=1;i<=18;i++){
      step()
      if(h.taken)first??=g.time
    }
    assert.equal(first,time)
    assert.equal(h.taken,damage)
  }
})

test('dash damage uses the contact position after leaving a tower and entering protected jungle',()=>{
  for(const id of [105,537,538]){
    const lane=scene(id,5.66,1.44,true)
    const baseline=incomingFire(lane.g,lane.h).damage
    const {g,h,u,step}=scene(id,5.66,1.44,true,166,{x:46,y:61})
    const projected=incomingFire(g,h).damage
    assert.ok(Math.abs(projected-baseline*.85)<1e-8)
    assert.equal(u.x,46)
    step(18)
    assert.equal(h.taken,projected)
  }
})
