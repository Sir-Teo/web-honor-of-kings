import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {controlLock,castLockHint,markLaunch,launchPhase} from '../web/control.js'
import {actives,useActive} from '../web/active-items.js'
import {commonSkills,canUseCommon} from '../web/common.js'

test('control feedback matches available common skills, items and Dian Wei casts',()=>{
  const g=new Match(heroes.find(h=>h.id===129)),u=g.player
  Object.assign(u,{stun:2,silence:3})
  for(const key in commonSkills){
    u.common=key
    assert.equal(!controlLock(u,0,'common'),canUseCommon(g,u),key)
    assert.equal(canUseCommon(g,u),key==='cleanse')
  }
  for(const id of Object.keys(actives).map(Number)){
    u.activeItem=id
    u.skyReady=0
    const available=!controlLock(u,0,'item')
    assert.equal(available,id===1157||id===11311)
    assert.equal(useActive(g,u),available)
    Object.assign(u,{stun:2,silence:3})
  }
  assert.equal(controlLock(u,0,'skill'),'')
  assert.ok(g.cast(u,1))
  assert.equal(controlLock(u,0,'attack'),'')
})

test('Moonguard blocks even control breaks until its stasis ends',()=>{
  const g=new Match(heroes.find(h=>h.id===129)),u=g.player
  Object.assign(u,{moonUntil:1.5,common:'cleanse',activeItem:1157})
  for(const action of ['skill','item','common','attack']){
    assert.equal(controlLock(u,1,action),'Moonguard')
    assert.equal(controlLock(u,1.5,action),'')
  }
  assert.equal(g.cast(u,0),false)
  assert.equal(useActive(g,u),false)
  assert.equal(canUseCommon(g,u),false)
})

test('held casts count the full overlapping control interval and respect escapes',()=>{
  const u={hero:{id:166},common:'cleanse',stun:12,silence:14}
  assert.equal(castLockHint(u,11,'skill'),'Stunned · Locked 3.0s')
  assert.equal(castLockHint(u,12.01,'skill'),'Silenced · Locked 2.0s')
  assert.equal(castLockHint(u,14,'skill'),'')
  assert.equal(castLockHint(u,11,'common'),'')
  u.moonUntil=11.5
  assert.equal(castLockHint(u,11,'common'),'Moonguard · Locked 0.5s')
  u.hero.id=129
  assert.equal(castLockHint(u,11.5,'skill'),'')
})

test('an overlapping knock-up respects resistance without inheriting a longer ground stun',()=>{
  const u={hp:500,boots:1422,stun:4}
  markLaunch(u,1,1)
  assert.equal(u.launchedUntil,1.75)
  assert.equal(launchPhase(u,1.375),.5)
  markLaunch(u,1.1,.5)
  assert.equal(u.launchedUntil,1.75)
  assert.equal(u.launchDuration,.75)
  assert.equal(launchPhase(u,1.75),1)
  for(const state of [{stun:0},{hp:0},{indomitable:3}]){
    const target={hp:500,stun:4,...state}
    markLaunch(target,1,1)
    assert.equal(target.launchedUntil,undefined)
  }
})
