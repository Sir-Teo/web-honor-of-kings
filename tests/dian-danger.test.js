import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {incomingFire,incomingHits,utilityThreats} from '../web/team-aid.js'
import {dashDanger} from '../web/dash-danger.js'
import {flashThreat} from '../web/flash-danger.js'
import {flashLanding} from '../web/common.js'
import {shroudThreat,windsThreat} from '../web/defensive-skills.js'
import {evadeProjectile} from '../web/bot-combat.js'

const hero=id=>heroes.find(h=>h.id===id)
const south={x:0,y:1},north={x:0,y:-1},dt=1/30
function scene(slot,target=166,x=44){
  const g=new Match(hero(target),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(129))
  const [h,u]=g.heroes
  Object.assign(h,{x:x+(slot===2?6:4),y:50,hp:5000,max:5000,nextShop:100,ranks:[1,1,1],common:'flash'})
  Object.assign(u,{x,y:50,revealed:10,ranks:[1,1,1],nextShop:100})
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  assert.ok(g.cast(u,slot))
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  return {g,h,u,step,warning:()=>dashDanger(g,h),flash:v=>flashThreat(g,flashLanding(h,v))}
}

for(const [slot,tick] of [[1,8],[2,18]]){
  const name=hero(129).skills[slot][0]
  test(name+' keeps one forecast through windup, movement and contact, without advancing the queue',()=>{
    const {g,h,u,step,warning}=scene(slot)
    const damage=incomingFire(g,h).damage
    assert.ok(damage>0)
    const source=warning().hits[0].path.source
    // Rank changes during windup must not increase the committed damage.
    u.ranks[slot]++
    for(let i=0;i<tick;i++){
      const jobs=g.queue.slice(),seed=g.seed
      const {hits}=warning()
      assert.equal(hits.length,1)
      assert.equal(hits[0].path.source,source)
      assert.equal(hits[0].at,tick/30)
      assert.equal(incomingHits(g,h)[0].at,tick/30)
      assert.equal(utilityThreats(g,h).recall,tick/30)
      assert.equal(incomingFire(g,h).damage,damage)
      assert.equal(g.seed,seed)
      assert.deepEqual(g.queue,jobs)
      assert.equal(source.seen.size,0)
      assert.equal(h.taken,0)
      step()
    }
    assert.ok(source.seen.has(h))
    assert.ok(h.dianSlow>g.time)
    assert.equal(h.taken,damage)
    assert.ok(!warning()&&!incomingHits(g,h)&&!flashThreat(g,h))
    step(8)
    assert.equal(h.taken,damage)
  })

  test(name+' accepts late arrivals through the last scan and keeps its center fixed after impact',()=>{
    for(const late of [5,6]){
      const {g,h,u,step,warning}=scene(slot)
      h.y=56
      assert.ok(!warning())
      step(tick+late-1)
      u.x=35
      h.y=50
      const hit=warning()?.hits[0]
      assert.equal(hit?.at,late===5?(tick+late)/30:undefined)
      assert.ok(!warning()?.exit)
      step()
      assert.equal(h.taken>0,late===5)
    }
  })

  test(name+' checks Flash both ways, tests the full walking route and rejects a late start',()=>{
    for(const clear of [true,false]){
      const {g,h,step,flash}=scene(slot)
      if(!clear)h.y+=4
      const v=clear?south:north
      assert.deepEqual(flash(v),{clear,at:tick/30,label:(clear?'Clears ':'In ')+name})
      assert.ok(g.useCommon(h,v))
      step(24)
      assert.equal(h.taken>0,!clear)
    }
    const {g,h,step,warning}=scene(slot)
    const {exit}=warning()
    assert.ok(exit)
    h.stun=tick/30
    assert.ok(!warning().exit)
    h.stun=0
    g.input.move=exit
    step(tick-1)
    assert.ok(!warning())
    g.input.move={x:0,y:0}
    step(7)
    assert.equal(h.taken,0)
  })

  test(name+' respects sight, death, settings and the different ways protection consumes a hit',()=>{
    const {g,h,u,step,warning,flash}=scene(slot,167)
    u.revealed=0
    u.hiddenUntil=2
    assert.ok(!warning()&&!flash(south)&&!incomingHits(g,h))
    u.hiddenUntil=0
    u.revealed=10
    u.life++
    assert.ok(!warning()&&!incomingHits(g,h))
    u.life--
    g.settings.shotWarnings=false
    assert.ok(!warning()&&!flash(south)&&incomingHits(g,h))
    g.settings.shotWarnings=true
    h.untargetableUntil=(tick+2)/30
    assert.equal(warning().hits[0].at,(tick+2)/30)
    h.untargetableUntil=0
    h.invulnerable=(tick+1)/30
    assert.ok(!warning()&&!incomingHits(g,h))
    step(tick+1)
    assert.ok(!warning()&&!flash(south))
    step(7)
    assert.equal(h.taken,0)
    assert.ok(!h.dianSlow)
  })

  test(name+' can be blocked by Shroud, while Winds only stops the physical stomp',()=>{
    const {g,h,warning,step}=scene(slot,167)
    assert.equal(shroudThreat(g,h).at,tick/30)
    assert.ok(g.cast(h,0))
    assert.ok(!warning())
    step(tick)
    assert.equal(h.taken,0)
    assert.ok(h.shield>0)
    const yu=scene(slot,174)
    assert.equal(!!windsThreat(yu.g,yu.h),slot===1)
    assert.ok(yu.g.cast(yu.h,1))
    assert.equal(!!yu.warning(),slot===2)
    yu.step(24)
    assert.equal(yu.h.taken>0,slot===2)
  })
}

test('Outburst can still hit once physical immunity expires during the active window',()=>{
  const {g,h,warning,step}=scene(1)
  h.immune=12/30
  assert.equal(warning().hits[0].at,12/30)
  assert.equal(incomingHits(g,h)[0].at,12/30)
  step(11)
  assert.equal(h.taken,0)
  step()
  assert.ok(h.taken>0)
})

test('a stomp started before Fury follows the actual backstep and freezes there',()=>{
  for(const x of [44,46]){
    const {g,h,u,step,warning}=scene(1,166,x)
    const blocked=x===44
    assert.ok(g.cast(u,2))
    assert.deepEqual(warning().hits.map(hit=>hit.path.slot),blocked?[1,2]:[2])
    step(8)
    assert.equal(h.taken>0,blocked)
    assert.equal(u.x,blocked?x:x-1.5)
    if(!blocked){
      h.x=u.x+4.1
      assert.equal(warning().hits[0].path.slot,1)
      step()
      assert.ok(h.taken>0)
    }
  }
})

test('a queued stomp includes the true damage follow-up only if Fury connects',()=>{
  for(const start of [16,18])for(const block of [false,true]){
    const {g,h,u,step}=scene(2,167)
    if(block)assert.ok(g.cast(h,0))
    step(start)
    assert.ok(g.cast(u,1))
    const before=h.taken,forecast=incomingFire(g,h)
    assert.equal(!!u.fury,start===18&&!block)
    step(15)
    assert.equal(!!u.fury,!block)
    assert.ok(Math.abs(h.taken-before-forecast.hpLoss)<1e-6)
    if(!block)assert.ok(Math.abs(h.taken-before-forecast.damage)<1e-6)
    else assert.ok(Math.abs(h.hp+h.shield-forecast.remaining)<1e-6)
  }
})

test('a bot must see Fury continuously before committing to a sidestep',()=>{
  const {g,h,u,step}=scene(2)
  for(let i=0;i<4;i++){
    assert.ok(!evadeProjectile(g,h,dt))
    step()
  }
  u.hiddenUntil=2
  u.revealed=0
  assert.ok(!evadeProjectile(g,h,dt))
  step(2)
  u.hiddenUntil=0
  u.revealed=10
  for(let i=0;i<5;i++){
    assert.ok(!evadeProjectile(g,h,dt))
    step()
  }
  h.y+=1
  assert.ok(evadeProjectile(g,h,dt))
  assert.ok(h.y>51)
})

test('Cleave keeps the same one-hit circle after the charge ends and warns through its last scan',()=>{
  for(const d of [2,5])for(const late of [10,11]){
    const {g,h,u,step,warning,flash}=scene(0,166,48)
    h.x=u.x+d
    assert.ok(!warning())
    g.attack(u,h)
    const {center}=u.dianMotion.cleave
    const {source}=warning().hits[0].path
    const damage=incomingFire(g,h).damage
    assert.equal(utilityThreats(g,h).recall,.1)
    assert.equal(incomingHits(g,h).length,1)
    h.y+=5
    step(late)
    assert.ok(!u.dianMotion&&!warning()&&!incomingHits(g,h))
    assert.equal(source.seen.size,0)
    const landing=flashLanding(h,north)
    const risk=dashDanger(g,h,undefined,landing)
    if(late===10){
      assert.deepEqual(risk.hits,[])
      assert.equal(risk.landing.path.source,source)
      assert.deepEqual(risk.landing.frame.origin,center)
      assert.deepEqual(flash(north),{label:'In Cleave',clear:false,at:11/30})
    }else assert.ok(!risk&&!flash(north))
    assert.ok(g.useCommon(h,north))
    if(late===10){
      assert.equal(warning().hits[0].at,11/30)
      assert.equal(incomingFire(g,h).damage,damage)
    }
    step(3)
    assert.equal(h.taken,late===10?damage:0)
    assert.equal(source.seen.has(h),late===10)
    assert.ok(!warning()&&!flash(north))
  }
})

test('a lost primary cancels Cleave only before release, even when the marked unit is a soldier',()=>{
  for(const released of [false,true]){
    const {g,h,u,step,warning}=scene(0,166,48)
    const minion=Object.assign(g.add(0,'minion',{x:50,y:50},2000,0,1),{lane:0,stun:5})
    g.attack(u,minion)
    assert.ok(warning())
    h.y+=5
    step(released?3:2)
    minion.life++
    h.y-=5
    assert.equal(!!warning(),released)
    assert.equal(!!incomingHits(g,h),released)
    step(12)
    assert.equal(h.taken>0,released)
  }
})

test('Flash into brush breaks the primary lock but cannot hide a bystander from the axe',()=>{
  for(const primary of [false,true]){
    const {g,h,u,step,warning,flash}=scene(0,166,42)
    Object.assign(u,{y:46})
    Object.assign(h,{x:44,y:46,revealed:0})
    const target=primary?h:Object.assign(g.add(0,'minion',{x:44,y:46},2000,0,1),{lane:0,stun:5})
    g.attack(u,target)
    const west={x:-1,y:0}
    assert.equal(warning().hits[0].at,.1)
    assert.equal(flash(west).clear,primary)
    assert.ok(g.useCommon(h,west))
    assert.ok(g.concealed(h,u.team))
    assert.equal(!!warning(),!primary)
    step(12)
    assert.equal(h.taken>0,!primary)
  }
})

test('Cleave bypasses Shroud, spends a guarded contact and waits for untargetability to end',()=>{
  for(const defense of ['shroud','winds','immune','invulnerable','untargetableUntil']){
    const {g,h,u,step,warning}=scene(0,defense==='shroud'?167:174,48)
    g.attack(u,h)
    const damage=incomingFire(g,h).damage
    const {source}=warning().hits[0].path
    if(defense==='shroud'){
      assert.ok(!shroudThreat(g,h))
      assert.ok(g.cast(h,0))
    }else if(defense==='winds'){
      assert.equal(windsThreat(g,h).saved,Math.round(damage))
      assert.ok(g.cast(h,1))
    }else h[defense]=.2
    const at=defense==='shroud'?.1:defense==='untargetableUntil'?.2:undefined
    assert.equal(warning()?.hits[0].at,at,defense)
    assert.equal(incomingHits(g,h)?.[0]?.at,at,defense)
    step(3)
    assert.equal(source.seen.has(h),defense!=='untargetableUntil')
    step(4)
    assert.equal(h.taken,at?damage:0)
    assert.ok(source.seen.has(h)&&!warning()&&!incomingHits(g,h))
  }
})

test('a cleave preview follows visibility, first contact and the attacker life without rearming',()=>{
  const {g,h,u,step,warning,flash}=scene(0,166,48)
  g.attack(u,h)
  const first=warning().hits[0]
  assert.equal(first.path.name,'Cleave')
  assert.equal(first.at,.1)
  u.life++
  assert.ok(!warning()&&!incomingHits(g,h))
  u.life--
  u.hiddenUntil=1
  u.revealed=0
  assert.ok(!warning()&&!flash(north)&&!incomingHits(g,h))
  u.hiddenUntil=0
  const damage=incomingFire(g,h).damage
  step(3)
  assert.equal(h.taken,damage)
  h.y+=5
  assert.ok(!flash(north))
  h.y-=5
  assert.ok(!warning()&&!incomingHits(g,h))
  step(12)
  assert.equal(h.taken,damage)
})

test('a brief stun stops a pending cleave permanently but leaves a released circle active',()=>{
  for(const released of [false,true]){
    const {g,h,u,step,warning,flash}=scene(0,166,48)
    g.attack(u,h)
    h.y+=5
    if(released)step(3)
    u.stun=g.time+.05
    step(2)
    assert.ok(!u.dianMotion&&u.stun<g.time)
    assert.equal(!!flash(north),released)
    h.y-=5
    assert.equal(!!warning(),released)
    assert.equal(!!incomingHits(g,h),released)
    step(12)
    assert.equal(h.taken>0,released)
  }
})

test('Shroud blocks a simultaneous stomp before the last cleave scan resolves its basic hit',()=>{
  for(const block of [true,false]){
    const {g,h,u,step,warning}=scene(0,167,48)
    h.x=50
    g.attack(u,h)
    h.y=55
    step(3)
    assert.ok(g.cast(u,1))
    step(7)
    h.y=50
    if(block)assert.ok(g.cast(h,0))
    const pending=incomingHits(g,h)
    assert.deepEqual(pending.map(hit=>hit.at),[11/30,11/30])
    assert.ok(pending[0].spell&&pending[1].melee)
    assert.equal(!!warning(),!block)
    const predicted=incomingFire(g,h).hpLoss
    step()
    assert.equal(h.taken>0,!block)
    assert.ok(Math.abs(h.taken-predicted)<1e-6)
  }
})
