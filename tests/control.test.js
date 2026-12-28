import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {controlLock,castLockHint,markLaunch,launchPhase} from '../web/control.js'
import {actives,useActive} from '../web/active-items.js'
import {commonSkills,commonActionLock,canUseCommon} from '../web/common.js'
import {commonSummary} from '../web/skill-details.js'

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

test('common spell prompts match the cast rules during a channel or dash',()=>{
  const g=new Match(heroes.find(h=>h.id===142)),u=g.player
  g.time=10
  function check(key,reason){
    u.common=key
    assert.equal(commonActionLock(u,g.time),reason,key)
    assert.equal(canUseCommon(g,u),!reason,key)
    assert.ok(commonSummary(g).endsWith(' · '+(reason||'Ready')),commonSummary(g))
  }
  u.beam=11
  check('sprint','Channeling')
  u.commonReady=12
  assert.equal(commonSummary(g),'90s cooldown · 2s left')
  assert.equal(canUseCommon(g,u),false)
  Object.assign(u,{commonReady:0,silence:13,stun:12})
  check('sprint','Stunned')
  check('cleanse','')
  u.moonUntil=11
  check('cleanse','Moonguard')
  Object.assign(u,{moonUntil:0,beam:10,chargeDash:{}})
  check('cleanse','Skill in progress')
  Object.assign(u,{silence:0,stun:0,chargeDash:null,oak:{}})
  check('sprint','Skill in progress')
  check('flash','')
  Object.assign(u,{oak:null,leap:{}})
  check('flash','Skill in progress')
  check('sprint','')
  Object.assign(u,{leap:null,tremor:{landed:false}})
  check('flash','Skill in progress')
  u.tremor.landed=true
  check('flash','')
  u.common='teleport'
  assert.equal(canUseCommon(g,u),false)
  u.tremor=null
  assert.equal(canUseCommon(g,u),true)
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

test('held controls count down to the first usable tick under overlapping effects',()=>{
  const u={hero:{id:166},hp:500,stun:.4,silence:.7}
  assert.equal(castLockHint(u,.1,'attack'),'Stunned · Locked 0.3s')
  assert.equal(castLockHint(u,.4,'attack'),'')
  assert.equal(castLockHint(u,.1,'skill'),'Stunned · Locked 0.6s')
  u.silence=0
  assert.equal(castLockHint(u,.1,'skill'),'Stunned · Locked 0.3s')
  assert.equal(castLockHint(u,.099,'skill'),'Stunned · Locked 0.4s')
  assert.equal(castLockHint(u,.4,'skill'),'')
})

test('a short launch hands off to an existing stun on the exact landing tick',()=>{
  const u={hp:500,stun:3}
  markLaunch(u,50/30,.5)
  assert.equal(launchPhase(u,65/30),1)
  assert.equal(u.launchedUntil,65/30)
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

test('blocked controls name the active effect while the wait includes overlapping locks',()=>{
  const u={hero:{id:166},common:'cleanse',launchedUntil:1,petrifiedUntil:1.2,frozen:1.5,fearUntil:1.8,stun:2,silence:3}
  for(const [at,name] of [[0,'Airborne'],[1,'Petrified'],[1.2,'Frozen'],[1.5,'Dread'],[1.8,'Stunned'],[2,'Silenced']]){
    assert.equal(controlLock(u,at,'skill'),name)
    assert.equal(controlLock(u,at,'attack'),at<2?name:'')
    assert.equal(controlLock(u,at,'common'),'')
    assert.equal(castLockHint(u,at,'skill'),name+' · Locked '+(3-at).toFixed(1)+'s')
  }
})
