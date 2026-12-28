import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {incomingFire,incomingHits} from '../web/team-aid.js'
import {dashDanger,dashStrips} from '../web/dash-danger.js'
import {flashThreat} from '../web/flash-danger.js'
import {flashLanding} from '../web/common.js'
import {shroudThreat} from '../web/defensive-skills.js'
import {evadeProjectile} from '../web/bot-combat.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},south={x:0,y:1},dt=1/30
function scene(id,x,y,charge=false,target=166,origin={x:46,y:50},slot=id===538?1:0){
  const g=new Match(hero(target),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(id))
  const [h,u]=g.heroes
  Object.assign(h,{x:origin.x+x,y:origin.y+y,hp:4000,max:4000,nextShop:100,ranks:[1,1,1],common:'flash'})
  Object.assign(u,origin,{revealed:10,ranks:[1,1,1]})
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  if(charge)u.chargingAt=-1.5
  assert.ok(g.cast(u,slot,east))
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

const starScene=(y=0,x=5.66)=>scene(538,x,y,false,167,undefined,2)
const starTicks=warning=>warning()?.hits.map(hit=>Math.round(hit.at*30))??[]

test('Starburn uses separate launch histories and counts the four live tip scans',()=>{
  for(const block of [false,true]){
    const {g,h,u,step,warning}=starScene()
    const ticks=[15,21,24,26,28,33]
    const seed=g.seed
    assert.equal(shroudThreat(g,h).at,.5)
    assert.deepEqual(incomingHits(g,h).map(hit=>hit.at),ticks.slice(0,4).map(n=>n/30))
    assert.equal(u.star.seen.size,0)
    assert.equal(g.seed,seed)
    if(block){
      assert.ok(g.cast(h,0))
      ticks.shift()
    }
    for(let n=1;n<=39;n++){
      assert.deepEqual(starTicks(warning),ticks)
      const before=h.taken-(h.shield||0)
      step()
      if(h.taken-(h.shield||0)>before)assert.equal(ticks.shift(),n)
      if(n===28&&!block)assert.equal(shroudThreat(g,h).at,1.1)
    }
    assert.equal(ticks.length,0)
    assert.ok(!warning()&&!incomingHits(g,h))
  }
})

test('Starburn forecasts late entry, a missed tip and withdrawal of the return on Spin',()=>{
  const {g,h,u,step,warning}=starScene(-3)
  step(18)
  assert.ok(!warning())
  h.y+=3
  assert.deepEqual(starTicks(warning),[19,21,24,26,28,33])
  step(2)
  assert.ok(h.taken>0)
  assert.deepEqual(starTicks(warning),[21,24,26,28,33])
  assert.ok(g.cast(u,2))
  assert.ok(!warning()?.hits.some(hit=>hit.path.star))
  const edge=starScene(0,2.99)
  assert.deepEqual(starTicks(edge.warning),[15,33])
  edge.h.untargetableUntil=.7
  assert.deepEqual(starTicks(edge.warning),[33])
  edge.step(32)
  assert.equal(edge.h.taken,0)
  edge.step()
  assert.ok(edge.h.taken>0)
})

test('Starburn checks Flash in both directions, visibility and brief physical immunity',()=>{
  for(const clear of [true,false]){
    const {g,h,u,step,warning}=starScene(clear?0:-4)
    const flash=()=>flashThreat(g,flashLanding(h,south))
    u.hiddenUntil=2
    u.revealed=0
    assert.ok(!warning()&&!flash()&&!shroudThreat(g,h)&&!incomingHits(g,h))
    u.revealed=10
    g.settings.shotWarnings=false
    assert.ok(!warning()&&!flash())
    g.settings.shotWarnings=true
    if(clear){
      h.immune=2
      assert.deepEqual(starTicks(warning),[15,33])
      h.indomitable=2
      assert.ok(!warning())
      h.immune=h.indomitable=0
    }
    assert.deepEqual(flash(),{clear,at:.5,label:clear?'Clears Starburn':'In Starburn'})
    assert.ok(g.useCommon(h,south))
    step(39)
    assert.equal(h.taken>0,!clear)
  }
})

test('a Starburn sidestep clears both passes and the tip, with a reaction delay for bots',()=>{
  for(const bot of [false,true]){
    const {g,h,step,warning}=starScene(1.9)
    if(bot){
      for(let i=0;i<5;i++){
        step()
        assert.ok(!evadeProjectile(g,h,dt))
      }
      step()
      assert.ok(evadeProjectile(g,h,dt))
    }else g.input.move=warning().exit
    step(39)
    assert.equal(h.taken,0)
  }
})

test('Starburn follows a held step, a single flick and a reversal without changing the match',()=>{
  const {g,h,u,warning,step}=starScene(1.7)
  g.input.move=south
  assert.equal(warning().clearing.path.name,'Starburn')
  assert.ok(!shroudThreat(g,h)&&!incomingHits(g,h))
  assert.ok(!flashThreat(g,flashLanding(h,south)))
  g.input.move={x:0,y:0}
  g.input.flick=south
  assert.deepEqual(starTicks(warning),[15,21,24,26,28,33])
  assert.equal(shroudThreat(g,h).at,.5)
  assert.equal(flashThreat(g,flashLanding(h,south)).label,'Clears Starburn')
  g.input.flick=undefined
  g.input.move=south
  step(4)
  assert.ok(!warning())
  g.input.move={x:0,y:-1}
  assert.ok(warning().entering)
  assert.equal(shroudThreat(g,h).at,.5)
  assert.equal(u.star.seen.size,0)
  assert.equal(h.taken,0)
  step(10)
  assert.equal(h.taken,0)
  step()
  assert.ok(h.taken>0)
})

test('the predicted launch pauses walking only if it lands, with the target’s control duration',()=>{
  for(const [buff,ticks] of [
    ['normal',[15,21,24,26,28]],['tough',[15,21,24,26]],['resist',[15]],['shroud',[]]
  ]){
    const {g,h,step,warning}=starScene()
    if(buff==='tough')h.boots=1422
    if(buff==='resist')h.indomitable=3
    if(buff==='shroud')g.cast(h,0)
    g.input.move=south
    const snapshot=()=>[h.x,h.y,h.stun,h.lastFight,h.shroud,h.invulnerable]
    const before=snapshot()
    assert.deepEqual(starTicks(warning),ticks)
    if(buff==='shroud')assert.equal(warning().clearing.path.name,'Stab')
    else assert.deepEqual(incomingHits(g,h).map(hit=>Math.round(hit.at*30)),ticks.filter(n=>n<=27))
    assert.deepEqual(snapshot(),before)
    const damage=[]
    for(let n=1;n<=39;n++){
      const prior=h.taken-(h.shield||0)
      step()
      if(h.taken-(h.shield||0)>prior)damage.push(n)
    }
    assert.deepEqual(damage,ticks,buff)
  }
})

test('Flash checks the landing separately from a moving Starburn contact',()=>{
  const {g,h,warning,step}=starScene(-2.1)
  assert.ok(g.cast(h,0))
  g.input.move=south
  assert.ok(warning().entering)
  assert.deepEqual(starTicks(warning),[21])
  const point=flashLanding(h,south)
  assert.equal(flashThreat(g,point).label,'In Stab')
  assert.equal(dashDanger(g,h,undefined,point).landing.at,.7)
  g.input.move={x:0,y:-1}
  assert.ok(!warning())
  assert.equal(flashThreat(g,point).label,'In Stab')
  g.input.move=south
  step(21)
  assert.ok(h.shield>0)
  const shield=h.shield
  step(18)
  assert.equal(h.shield,shield)
})

function recastScene(mode){
  const scene=starScene(0,4)
  const {g,h,u,step}=scene
  h.hp=h.max=40000
  h.indomitable=7
  const start=mode==='spin'?20:39
  step(start)
  assert.ok(g.cast(u,2,east))
  const outward={x:mode==='spin'?-1:1,y:0}
  return {...scene,at:t=>Math.round(t*30)-start,outward}
}

for(const [mode,name,strike,first,count] of [['spin','Spin',8,9,14],['sweep','Sweep',6,6,15]]){
  test(name+' forecasts a single weapon contact, then every remaining burn on its own tick',()=>{
    const {g,h,step,warning,at}=recastScene(mode)
    const ticks=Array.from({length:count},(_,i)=>first+6*i)
    const hits=warning().hits
    assert.equal(hits[0].path.name,name)
    assert.equal(at(shroudThreat(g,h).at),strike)
    assert.deepEqual(hits.map(hit=>at(hit.at)),[strike,...ticks])
    const projected=incomingFire(g,h).damage,before=h.taken
    step(strike)
    assert.ok(!shroudThreat(g,h))
    const left=warning().hits
    assert.ok(left.every(hit=>hit.path.name==='Burn'))
    assert.deepEqual(left.map(hit=>at(hit.at)),ticks.filter(n=>n>strike))
    step(27-strike)
    assert.ok(Math.abs(h.taken-before-projected)<1e-6)
    step(ticks.at(-1)-28)
    assert.equal(warning().hits.length,1)
    step()
    assert.ok(!warning()&&!incomingHits(g,h))
  })

  test(name+' resolves a late entry before a same-tick burn and never spends Shroud on fire alone',()=>{
    const {g,h,u,step,warning,at}=recastScene(mode)
    const initial=h.x,entry=mode==='spin'?9:12
    h.x=u.x+6
    step(entry-1)
    assert.ok(!warning())
    h.x=initial
    assert.deepEqual(incomingHits(g,h).slice(0,2).map(hit=>[at(hit.at),hit.spell]),[[entry,true],[entry,false]])
    assert.ok(g.cast(h,0))
    assert.equal(at(warning().hits[0].at),entry+6)
    step()
    assert.ok(!h.shroud&&h.shield>0)
    const shield=h.shield
    step(5)
    assert.equal(h.shield,shield)
    step()
    assert.ok(h.shield<shield)
    const other=recastScene(mode)
    other.step(strike)
    assert.ok(other.g.cast(other.h,0))
    const damage=other.h.taken
    other.step(6)
    assert.ok(other.h.shroud>other.g.time&&other.h.taken>damage)
  })

  test(name+' keeps the fire fixed, updates on steering and tests Flash independently',()=>{
    const {g,h,u,step,warning,at,outward}=recastScene(mode)
    h.x=u.x+outward.x*(mode==='spin'?3.51:5.51)
    assert.ok(!warning())
    g.input.move={x:-outward.x,y:0}
    assert.ok(warning().entering)
    assert.equal(at(shroudThreat(g,h).at),strike)
    assert.equal(flashThreat(g,flashLanding(h,outward)).label,'Clears '+name)
    h.x-=outward.x*.1
    g.input.move=outward
    assert.equal(warning().clearing.path.name,name)
    assert.ok(!incomingHits(g,h)&&!shroudThreat(g,h))
    const before=h.taken
    step(mode==='spin'?13:17)
    assert.equal(h.taken,before)
    g.input.move={x:0,y:0}
    h.x=u.x+outward.x*2
    u.x+=10
    assert.ok(warning().hits.every(hit=>hit.path.burn))
    u.life++
    assert.ok(!warning()&&!incomingHits(g,h))
  })
}

test('Sweep respects both sector edges, hides its windup and leaves visible fire after Ying hides',()=>{
  const {g,h,u,step,warning}=recastScene('sweep')
  for(const sign of [-1,1]){
    h.x=u.x+2
    h.y=u.y+sign*2*Math.sqrt(3)
    assert.equal(warning().hits.length,16)
    h.y+=sign*.001
    assert.ok(!warning())
  }
  h.x=u.x+4
  h.y=u.y
  u.hiddenUntil=10
  u.revealed=0
  assert.ok(!warning()&&!incomingHits(g,h))
  step(6)
  assert.equal(warning().hits.length,14)
  assert.ok(incomingHits(g,h).every(hit=>hit.magic&&!hit.spell))
})

test('the fire arrow predicts the burns left after walking out, including an airborne delay',()=>{
  for(const mode of ['spin','sweep'])for(const stunned of [false,true]){
    const {g,h,step,warning}=recastScene(mode)
    step(mode==='spin'?8:6)
    if(stunned)h.stun=g.time+.35
    const {exit,hits}=warning()
    assert.equal(hits.length,14)
    assert.ok(exit.partial)
    assert.equal(exit.left,stunned?3:mode==='spin'?1:2)
    g.input.move=exit
    assert.equal(warning().hits.length,exit.left)
    let burns=0
    const x=h.x,y=h.y
    for(let n=0;n<90;n++){
      const before=h.taken
      step()
      if(h.taken>before)burns++
      if(Math.hypot(h.x-x,h.y-y)>=exit.d)g.input.move={x:0,y:0}
    }
    assert.equal(burns,exit.left)
  }
})

test('a short safe walk can clear fire, but an unavoidable last pulse gets no arrow',()=>{
  const {h,u,step,warning}=recastScene('spin')
  step(9)
  h.x=u.x-3.45
  const {exit}=warning()
  assert.ok(!exit.partial&&exit.d<.5)
  step(77)
  assert.equal(warning().hits.length,1)
  assert.ok(!warning().exit)
})

test('fire refreshes combat speed only on the private forecast and follows the real Sprint slowdown',()=>{
  const {g,h,u,step,warning,at}=recastScene('spin')
  Object.assign(h,{x:u.x-6,lastFight:-30,boots:1426,sprintUntil:5})
  g.input.move=east
  const forecast=warning().hits.map(hit=>at(hit.at))
  assert.equal(h.lastFight,-30)
  assert.equal(forecast.at(-1),75)
  const burns=[]
  for(let n=1;n<=90;n++){
    const before=h.taken
    step()
    if(h.taken>before)burns.push(n)
  }
  assert.deepEqual(forecast,burns)
})

test('bots can reduce fire damage after a reaction delay even with no perfect dodge',()=>{
  const {g,h,step}=recastScene('sweep')
  step(6)
  let first,burns=0
  for(let n=1;n<=84;n++){
    const before=h.taken
    step()
    if(h.taken>before)burns++
    if(evadeProjectile(g,h,dt))first??=n
  }
  assert.equal(first,6)
  assert.equal(burns,2)
})

const moonScene=(x=3,y=0)=>scene(538,x,y,false,167,undefined,0)

test('Moonslash scans two independent windows and launches only on the first',()=>{
  for(const entry of [1,8,9,11,16,17]){
    const {g,h,u,step,warning}=moonScene(5.5,1.51)
    step(entry-1)
    assert.ok(!warning())
    h.y=u.y+1.5
    const ticks=[...(entry<=8?[Math.max(3,entry)]:[]),...(entry<=16?[Math.max(11,entry)]:[])]
    const projected=incomingFire(g,h)?.damage??0
    assert.deepEqual(incomingHits(g,h)?.map(hit=>Math.round(hit.at*30))??[],ticks)
    assert.equal(shroudThreat(g,h)?.at,ticks.length?ticks[0]/30:undefined)
    for(let n=entry;n<=17;n++){
      assert.deepEqual(starTicks(warning),ticks)
      const before=h.taken
      step()
      if(h.taken>before)assert.equal(n,ticks.shift())
    }
    assert.equal(ticks.length,0)
    assert.equal(h.stun>g.time,entry<=8)
    assert.equal(h.taken,projected)
  }
})

test('Shroud can guard both Moonslash cuts on late entry but leaves time to escape after an early block',()=>{
  for(const entry of [3,5,6,8]){
    const {g,h,u,step,warning}=moonScene(3,2)
    assert.ok(g.cast(h,0))
    step(entry-1)
    h.y=u.y+1
    const second=entry<=5
    assert.deepEqual(starTicks(warning),second?[11]:[])
    if(second)assert.ok(warning().exit)
    step()
    const shield=h.shield
    assert.ok(shield>0&&!(h.stun>g.time))
    step(11-entry)
    assert.equal(h.shield<shield,second)
    assert.ok(!warning())
  }
})

test('following the arrow before Shroud triggers clears the follow-up without spending shield health',()=>{
  const {g,h,step,warning}=moonScene()
  assert.ok(!warning().exit)
  g.cast(h,0)
  g.input.move=warning().exit
  assert.equal(warning().clearing.path.name,'Moonslash')
  step(3)
  const shield=h.shield
  assert.ok(shield>0)
  step(14)
  assert.equal(h.shield,shield)
  assert.ok(!warning())
})

test('Moonslash respects vision, Flash, physical immunity and control immunity',()=>{
  for(const clear of [true,false]){
    const {g,h,u,step,warning}=moonScene(3,clear?0:-4)
    const flash=()=>flashThreat(g,flashLanding(h,south))
    Object.assign(u,{hiddenUntil:2,revealed:0})
    assert.ok(!warning()&&!flash()&&!shroudThreat(g,h)&&!incomingHits(g,h))
    u.revealed=10
    assert.deepEqual(flash(),{clear,at:.1,label:(clear?'Clears ':'In ')+'Moonslash'})
    h.immune=2
    assert.deepEqual(starTicks(warning),clear?[3]:[])
    h.indomitable=2
    assert.ok(!warning())
    step(17)
    assert.equal(h.taken,0)
    assert.ok(!(h.stun>g.time))
  }
})

test('walking into a late cut and reversing the stick update the forecast between ticks',()=>{
  const {g,h,step,warning}=moonScene(3,-2)
  step(8)
  g.input.move=south
  assert.ok(warning().entering)
  const [hit]=warning().hits
  assert.ok(!hit.path.stun)
  assert.equal(shroudThreat(g,h).at,hit.at)
  g.input.move=east
  assert.ok(!warning()&&!shroudThreat(g,h))
  g.input.move=south
  step(hit.frame.n-1)
  assert.equal(h.taken,0)
  step()
  assert.equal(g.time,hit.at)
  assert.ok(h.taken>0&&!(h.stun>g.time))
  assert.ok(!warning())
})

test('a bot can react to the second Moonslash after blocking the first',()=>{
  const {g,h,step}=moonScene(3,1)
  assert.ok(g.cast(h,0))
  let first,shield
  for(let n=1;n<=17;n++){
    step()
    if(n===3)shield=h.shield
    if(evadeProjectile(g,h,dt))first??=n
  }
  assert.equal(first,6)
  assert.ok(shield>0)
  assert.equal(h.shield,shield)
})

for(const [id,tick,edge,outside] of [[105,9,1.5,1.8],[537,4,1.5,1.74],[538,11,1.8,2.51]]){
  const name=hero(id).skills[id===538?1:0][0]
  test(name+' distinguishes steering clear from entering on the same simulation tick',()=>{
    for(const entering of [false,true]){
      const {g,h,step,warning}=scene(id,5.66,entering?outside:edge,false,167)
      const snapshot=()=>[g.seed,h.x,h.y,h.stun,h.lastFight,h.taken]
      const initial=snapshot()
      g.input.move=south
      if(entering)assert.ok(!warning())
      else{
        assert.equal(warning().clearing.path.name,name)
        assert.equal(warning().clearing.frame.n,tick)
      }
      assert.ok(!incomingHits(g,h)&&!shroudThreat(g,h))
      g.input.move={x:0,y:-1}
      const w=warning()
      assert.equal(!!w.entering,entering)
      assert.equal(w.hits[0].at,tick/30)
      assert.equal(shroudThreat(g,h).at,tick/30)
      assert.equal(incomingHits(g,h)[0].at,tick/30)
      assert.deepEqual(snapshot(),initial)
      if(!entering)g.input.move=south
      step(tick-1)
      assert.equal(h.taken,0)
      step()
      assert.equal(h.taken>0,entering)
      step(18)
      assert.equal(h.taken>0,entering)
    }
  })
  test(name+' compares a Flash landing with the current walk and respects a one-step flick',()=>{
    const {g,h,warning,step}=scene(id,5.66,edge,false,167)
    g.input.move=south
    assert.ok(warning().clearing)
    const v={x:-Math.sqrt(1-(edge/4)**2),y:-edge/4}
    const point=flashLanding(h,v)
    const landing=dashDanger(g,h,undefined,point)?.landing
    assert.equal(landing.path.name,name)
    assert.equal(flashThreat(g,point).at,landing.at)
    const blink=scene(id,5.66,edge,false,167)
    assert.ok(blink.g.useCommon(blink.h,v))
    blink.step(landing.frame.n-1)
    assert.equal(blink.h.taken,0)
    blink.step()
    assert.ok(blink.h.taken>0)
    g.input.move={x:0,y:0}
    g.input.flick=south
    const predicted=warning()?.hits[0]?.frame.n
    g.input.move=south
    step()
    g.input.move={x:0,y:0}
    step(tick-1)
    assert.equal(h.taken>0,!!predicted)
  })
}
