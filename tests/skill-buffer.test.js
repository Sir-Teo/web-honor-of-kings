import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {disable} from '../web/rewards.js'
import {requestSkill,pendingCast,cancelCastRequest,skillWait,skillDelay} from '../web/skill-buffer.js'

function setup(id=117){
  const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false})
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  const {player:u,input}=g,e=g.heroes[5]
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],level:4})
  const step=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,u,input,e,step}
}
const forward={x:1,y:0}

test('holding through overlapping locks predicts the first legal release without reserving a skill',()=>{
  const {g,u,input,step}=setup()
  Object.assign(u,{stun:.21,silence:.53333333333334})
  const mana=u.mana
  assert.deepEqual(skillDelay(g,1),{reason:'Stunned',ticks:16,wait:'0.6s',queue:false})
  assert.equal(requestSkill(g,1),false)
  step(1)
  assert.deepEqual(skillDelay(g,1),{reason:'Stunned',ticks:15,wait:'0.5s',queue:true})
  assert.ok(!input.bufferedSkill&&u.cd[1]===0&&u.mana>=mana)
  step(7)
  assert.deepEqual(skillDelay(g,1),{reason:'Silenced',ticks:8,wait:'0.3s',queue:true})
  assert.ok(requestSkill(g,1,forward))
  assert.equal(skillWait(g).wait,skillDelay(g,1).wait)
  step(8)
  assert.equal(skillDelay(g,1)?.reason,'Recovering')
  assert.ok(u.cd[1]>0)
})

test('control breaks, beam stop and stasis have distinct release rules',()=>{
  const {g,u}=setup(129)
  u.stun=.4
  assert.equal(skillDelay(g,1),undefined)
  u.moonUntil=.2
  assert.equal(skillDelay(g,1).queue,false)
  const {g:beam,u:caster}=setup(142)
  assert.ok(requestSkill(beam,2,forward))
  beam.time=caster.beam-.2
  assert.deepEqual(skillDelay(beam,0),{reason:'Channeling',queue:false})
  caster.stun=caster.beam
  assert.equal(skillDelay(beam,2),undefined)
  assert.ok(requestSkill(beam,2))
})

test('a target entering range after an empty tap cannot inherit a rejected skill',()=>{
  for(const [id,slot] of [[109,1],[109,2],[166,2],[174,2],[105,2],[123,2]]){
    const {g,u,input,e,step}=setup(id)
    if(id===105||id===123)g.settings.noTarget='cancel'
    const {error}=g.resolveCast(u,slot)
    assert.ok(error)
    const mana=u.mana
    u.stun=.3
    assert.equal(requestSkill(g,slot),false)
    assert.equal(g.message,error)
    assert.ok(!input.bufferedSkill)
    Object.assign(e,{x:52,y:50,revealed:10})
    step(10)
    assert.equal(u.cd[slot],0)
    assert.equal(u.mana,mana)
    assert.ok(requestSkill(g,slot))
  }
})

test('a valid smart tap still checks range at recovery without reserving a victim',()=>{
  const {g,u,e,step}=setup(109)
  u.stun=.2
  Object.assign(e,{x:53,y:50,revealed:10})
  assert.ok(requestSkill(g,1))
  e.x=75
  const other=Object.assign(g.heroes[6],{x:52,y:50,revealed:10})
  step(6)
  assert.ok(g.dajiShots[0]?.target===other)
})

test('queue timing follows both control effects and clears on the actual release tick',()=>{
  const {g,u,step}=setup()
  Object.assign(u,{stun:.14,silence:.4})
  assert.ok(requestSkill(g,1,forward))
  assert.deepEqual(skillWait(g),{wait:'0.4s',reason:'Stunned',fraction:0})
  step(6)
  assert.deepEqual(skillWait(g),{wait:'0.2s',reason:'Silenced',fraction:.5})
  step(5)
  assert.equal(skillWait(g).wait,'0.1s')
  assert.equal(u.cd[1],0)
  step(1)
  assert.ok(u.cd[1]>g.time)
  assert.equal(skillWait(g),undefined)
})

test('a queue replacement restarts progress and a changing lock updates the release estimate',()=>{
  const {g,u,input,step}=setup()
  u.silence=.5
  assert.ok(requestSkill(g,1,forward))
  step(6)
  assert.equal(skillWait(g).wait,'0.3s')
  assert.ok(requestSkill(g,0,forward))
  assert.equal(skillWait(g).fraction,0)
  u.silence=.201
  assert.equal(skillWait(g).wait,'0.1s')
  assert.ok(cancelCastRequest(g,pendingCast(input)))
  assert.equal(skillWait(g),undefined)
  input.order={skill:1,target:g.heroes[5]}
  assert.equal(skillWait(g),undefined)
})

test('a queued movement dash keeps the stick heading at release through a stop or reversal',()=>{
  for(const next of [0,1]){
    const {g,u,input,e,step}=setup()
    g.settings.dashAim='move'
    Object.assign(e,{x:54,y:50})
    u.stun=.1
    input.move={x:-1,y:0}
    assert.ok(requestSkill(g,0))
    input.move.x=next
    step(4)
    assert.equal(u.hammerDash?.dir.x,-1)
    assert.equal(input.move.x,next)
    assert.equal(input.bufferedSkill,null)
  }
})

test('queued ground jumps use the released heading if no target is available when they fire',()=>{
  for(const enters of [false,true]){
    const {g,u,input,e,step}=setup(105)
    u.silence=.1
    input.move={x:-1,y:0}
    assert.ok(requestSkill(g,2))
    input.move={x:0,y:-1}
    if(enters)Object.assign(e,{x:54,y:50,revealed:1})
    step(4)
    assert.equal(Math.sign(u.tremor.goal.x-50),enters?1:-1)
    assert.equal(input.bufferedSkill,null)
  }
})

test('Storm and Stress into Shock and Awe uses the landing position and original aim exactly once',()=>{
  const {g,u,input,step}=setup()
  const aim={x:0,y:1,distance:2}
  assert.ok(requestSkill(g,0,forward))
  const mana=u.mana
  assert.ok(u.hammerDash)
  assert.deepEqual(skillDelay(g,1),{reason:'Recovering',ticks:8,wait:'0.3s',queue:true})
  assert.equal(g.cast(u,1,aim),false,'casting itself never stores attempts, including bot probes')
  assert.ok(!input.bufferedSkill)
  assert.ok(requestSkill(g,1,aim))
  aim.y=-1;aim.distance=1
  assert.deepEqual(skillWait(g),{wait:'0.3s',reason:'Recovering',fraction:0})
  assert.equal(input.bufferedSkill.i,1)
  step(7)
  assert.equal(skillWait(g).wait,'0.1s')
  // Ordinary mana regeneration continues while dashing.
  assert.ok(u.mana>=mana)
  const regeneration=(u.mana-mana)/7
  assert.equal(u.cd[1],0)
  step(1)
  assert.equal(u.hammerDash,null)
  assert.equal(u.quake.start,g.time)
  assert.equal(u.quake.center.x,u.x)
  assert.equal(u.quake.center.y,u.y+2.5)
  assert.ok(Math.abs(u.mana-(mana+8*regeneration-u.hero.cost[1]))<1e-6)
  assert.equal(input.bufferedSkill,null)
  const next=u.cd[1]
  step(12)
  assert.equal(u.cd[1],next)
})

test('No queue before the final half second of a long cast, but first skill can reposition a spin',()=>{
  for(const id of [117,105]){
    const {g,u,input,step}=setup(id)
    assert.ok(requestSkill(g,2,forward))
    assert.equal(skillDelay(g,1).queue,false)
    assert.equal(skillDelay(g,0),undefined)
    assert.equal(requestSkill(g,1),false)
    assert.ok(!input.bufferedSkill)
    assert.ok(requestSkill(g,0,forward))
    assert.ok(!input.bufferedSkill&&u.cd[0]>0)
    step(id===117?85:67)
    assert.ok(requestSkill(g,1))
    assert.equal(input.bufferedSkill.i,1)
    step(14)
    assert.ok(!input.bufferedSkill&&u.cd[1]>0)
  }
})

test('A short disable preserves an available skill and a longer disable drops it',()=>{
  for(const [seconds,accepted] of [[.1,true],[.5,true],[.51,false],[2,false]]){
    const {g,u,input,e,step}=setup(166)
    disable(g,e,u,seconds)
    assert.equal(requestSkill(g,1),accepted)
    assert.equal(!!input.bufferedSkill,accepted)
    step(62)
    assert.equal(u.cd[1]>0,accepted,seconds+'s')
  }
})

test('a beam queued during Robo Smash survives the tick that ends the stun',()=>{
  // On tick 14, adding a second without snapping to the match clock puts
  // the deadline a fraction past tick 44. Tick 9 is an aligned control.
  for(const start of [0,5]){
    const {g,u,input,step}=setup(142)
    const foe=g.heroes.find(h=>h.team!==u.team&&h.hero.id===114)
    Object.assign(foe,{x:52,y:50,level:4,ranks:[1,1,1]})
    step(start)
    assert.ok(g.cast(foe,1,{x:-1,y:0}))
    step(9)
    assert.ok(u.stun>g.time)
    step(15)
    const mana=u.mana
    assert.ok(requestSkill(g,2,forward))
    assert.equal(skillWait(g).wait,'0.5s')
    step(14)
    assert.ok(input.bufferedSkill&&!u.cd[2])
    step(1)
    assert.equal(input.bufferedSkill,null)
    assert.equal(u.beamStart,g.time)
    assert.ok(u.beam>g.time)
    assert.ok(Math.abs(u.mana-(mana-u.hero.cost[2]))<1) // One tick of regeneration.
    const ready=u.cd[2],hp=foe.hp
    assert.ok(ready>g.time)
    step(28)
    assert.ok(foe.hp<hp)
    assert.equal(u.cd[2],ready)
  }
})

test('A longer follow-up stun or silence cancels the request, even after an early cleanse',()=>{
  for(const key of ['stun','silence']){
    const {g,u,input,e,step}=setup(166)
    disable(g,e,u,.1)
    assert.ok(requestSkill(g,1))
    disable(g,e,u,1,key)
    step(1)
    assert.ok(!input.bufferedSkill)
    u.silence=u.stun=0
    step(5)
    assert.equal(u.cd[1],0)
  }
})

test('Newer requests replace older ones without spending mana or starting both cooldowns',()=>{
  const {g,u,step}=setup()
  u.stun=.15
  assert.ok(requestSkill(g,1))
  assert.ok(requestSkill(g,2))
  step(6)
  assert.ok(u.hurricane)
  assert.equal(u.cd[1],0)
})

test('No stale casts on a new life, recall, stop, mana loss, cooldown change or immunity stasis',()=>{
  for(const cancel of [
    (g,u)=>u.life++, (g,u)=>u.recall=3, g=>g.stopAttacks(),
    (g,u)=>u.mana=0, (g,u)=>u.cd[1]=.1, (g,u)=>u.moonUntil=.1
  ]){
    const {g,u,input,step}=setup()
    u.stun=.2
    assert.ok(requestSkill(g,1))
    cancel(g,u)
    step(1)
    assert.ok(!input.bufferedSkill)
    step(12)
    assert.ok(!u.quake)
  }
})

test('Unlearned and cooling skills cannot be reserved during a lock',()=>{
  const {g,u,input}=setup()
  u.stun=.2
  u.ranks[0]=0;u.cd[1]=.1
  assert.ok(!skillDelay(g,0).queue&&!skillDelay(g,1).queue)
  assert.ok(!requestSkill(g,0)&&!requestSkill(g,1))
  u.mana=0
  assert.equal(skillDelay(g,2).queue,false)
  assert.ok(!requestSkill(g,2)&&!input.bufferedSkill)
})

test('a quick Arthur drag through a stun keeps the chosen enemy even over a different portrait lock',()=>{
  for(const change of ['cross','life','death','range','hidden','immune','empty']){
    const {g,u,input,e,step}=setup(166)
    const other=g.heroes[6]
    Object.assign(e,{x:54,y:50})
    Object.assign(other,{x:48,y:50})
    if(change==='empty')e.x=other.x=75
    else assert.ok(g.lockHero(other))
    u.stun=.1
    assert.equal(requestSkill(g,2,{...forward,distance:4}),change!=='empty')
    if(change!=='empty')assert.equal(input.bufferedSkill.selection.target,e)
    else assert.equal(g.message,g.resolveCast(u,2,{...forward,distance:4}).error)
    if(change==='cross')e.x=47
    if(change==='life')e.life++
    if(change==='death')e.hp=0
    if(change==='range')e.x=62
    if(change==='hidden')e.hiddenUntil=1
    if(change==='immune')e.invulnerable=1
    other.x=54
    step(4)
    assert.equal(u.cd[2]>0,change==='cross',change)
    if(change==='cross')assert.equal(u.excalibur.target,e)
    assert.ok(!input.bufferedSkill)
  }
})

for(const [id,slot,mode] of [[109,1,'precise'],[174,2,'fan'],[166,2,'leap']]){
  test('a queued '+mode+' cast stays canceled if the marked enemy returns before the stun ends',()=>{
    const {g,u,input,e,step}=setup(id)
    if(mode!=='leap')g.settings.skillIndicator=mode
    Object.assign(e,{x:54,y:50,revealed:10})
    const mana=u.mana
    u.stun=.15
    assert.ok(requestSkill(g,slot,{...forward,distance:4}))
    assert.equal(input.bufferedSkill.selection.target,e)
    if(mode==='leap')e.x=61
    else e.y=55
    Object.assign(g.heroes[6],{x:54,y:50})
    step(1)
    assert.ok(!pendingCast(input))
    Object.assign(e,{x:54,y:50})
    step(5)
    assert.equal(u.cd[slot],0)
    assert.equal(u.mana,mana)
    assert.ok(!pendingCast(input))
  })
}

test('a precise cast can still approach the marked enemy if it backs away within the strip',()=>{
  const {g,u,input,e,step}=setup(109)
  Object.assign(e,{x:54,y:50,revealed:10})
  u.stun=.15
  g.order({x:47,y:50})
  assert.ok(requestSkill(g,1,{...forward,distance:4}))
  e.x=65
  Object.assign(g.heroes[6],{x:54,y:50})
  step(6)
  assert.equal(input.order?.target,e)
  assert.equal(input.order.skill,1)
  assert.equal(u.cd[1],0)
})

test('a queued cast cannot replace a newer walk, attack-move, appended stop or chase',()=>{
  for(const command of ['walk','attack-move','append','chase']){
    const {g,u,input,e,step}=setup(109)
    Object.assign(e,{x:35,y:50,revealed:10})
    u.stun=.3
    const mana=u.mana
    if(command==='append')g.order({x:55,y:50})
    assert.ok(requestSkill(g,1,{x:-1,y:0,fraction:1}))
    step(2)
    if(command==='chase'){
      const next=Object.assign(g.heroes[6],{x:62,y:50,revealed:10})
      g.order(null,next)
    }else{
      if(command!=='append')g.order({x:55,y:50},null,false,command==='attack-move')
      g.order({x:54,y:50},null,true)
    }
    const route=input.order
    step(14)
    assert.ok(input.order===route,command)
    assert.ok(u.x>50,command)
    if(command!=='chase')assert.equal(route.queue[0].goal.x,54)
    assert.equal(pendingCast(input),null)
    assert.equal(u.cd[1],0)
    assert.equal(u.mana,mana)
  }
})

test('a brief steering or attack input during control prevents a delayed approach',()=>{
  for(const command of ['move','attack']){
    const {g,u,input,e,step}=setup(174)
    g.settings.skillIndicator='precise'
    Object.assign(e,{x:65,y:50,revealed:10})
    u.stun=.3
    assert.ok(requestSkill(g,2,{...forward,fraction:1}))
    if(command==='move')input.move.x=-1
    else input.attack=true
    step(2)
    input.move.x=0
    input.attack=false
    step(14)
    assert.equal(pendingCast(input),null)
    assert.equal(u.x,50)
    assert.equal(u.cd[2],0)
  }
})

test('a newer walk still allows the marked skill if the enemy comes into reach by recovery',()=>{
  const {g,u,input,e,step}=setup(109)
  Object.assign(e,{x:35,y:50,revealed:10})
  u.stun=.3
  assert.ok(requestSkill(g,1,{x:-1,y:0,fraction:1}))
  g.order({x:55,y:50})
  const route=input.order
  step(4)
  e.x=46
  step(6)
  assert.ok(u.cd[1]>g.time)
  assert.ok(input.order===route)
  assert.equal(pendingCast(input),null)
})

test('Dian Wei keeps the marked minion when cleansing control and loses it on respawn',()=>{
  for(const expired of [false,true]){
    const {g,u,e,input}=setup(129)
    const m=g.add(1,'minion',{x:54,y:50},500,10,2)
    const aim={...forward,distance:4}
    const target=g.resolveCast(u,2,aim).target
    assert.equal(target,m)
    const selection={skill:2,target,life:m.life}
    Object.assign(e,{x:54,y:50})
    m.x=47
    if(expired)m.life++
    const mana=u.mana
    u.stun=2
    assert.equal(requestSkill(g,2,aim,null,selection),!expired)
    assert.ok(!input.bufferedSkill)
    assert.equal(u.mana,mana-(expired?0:u.hero.cost[2]))
    if(expired)assert.ok(u.stun>0&&!u.dianMotion&&!u.cd[2])
    else assert.ok(!u.stun&&u.dianMotion.end.x<50)
  }
})

test('A portrait release follows the chosen hero, never redirects to a replacement',()=>{
  for(const lost of ['hidden','life','range','no']){
    const {g,u,input,e,step}=setup(166)
    Object.assign(e,{x:53,y:50})
    Object.assign(g.heroes[6],{x:50,y:52})
    u.stun=.1
    assert.ok(requestSkill(g,2,null,e))
    if(lost==='hidden')Object.assign(e,{x:80,y:90})
    if(lost==='life')e.life++
    if(lost==='range')e.x=61
    if(lost==='no')e.x=54
    step(4)
    assert.equal(!!u.excalibur,lost==='no',lost)
    if(u.excalibur)assert.equal(u.excalibur.target,e)
    assert.ok(!input.bufferedSkill)
  }
})

test('a lock lost on the release tick cannot redirect a queued skill or hit a new life',()=>{
  for(const [id,slot] of [[109,1],[174,2],[166,2]])for(const cause of ['hidden','life','defeat']){
    const {g,u,input,e,step}=setup(id)
    Object.assign(e,{x:54,y:50})
    Object.assign(g.heroes[6],{x:50,y:54})
    assert.ok(g.lockHero(e))
    const mana=u.mana
    u.stun=.1
    assert.ok(requestSkill(g,slot))
    // Callbacks and projectile contacts run after the tick's first lock check.
    g.later(e,.1,()=>{
      if(cause==='hidden')e.hiddenUntil=1
      if(cause==='life')e.life++
      if(cause==='defeat')e.hp=0
    })
    step(3)
    assert.equal(u.cd[slot],0,cause)
    assert.equal(u.mana,mana,cause)
    assert.equal(pendingCast(input),null)
    assert.equal(g.pursuitHint?.text,'Target lost · Cast canceled')
  }
})

test('a brief late loss of the marked target cancels before drawing, without leaking fog details',()=>{
  for(const [cause,reason] of [
    ['hidden','Target lost'],['immune','Target immune'],['range','Out of range'],['strip','Target lost']
  ]){
    const {g,u,input,e,step}=setup(109)
    Object.assign(e,{x:54,y:50})
    const mana=u.mana
    u.stun=.15
    assert.ok(requestSkill(g,1,{...forward,distance:4}))
    g.bot=v=>{
      if(v!==e)return
      g.bot=()=>{}
      if(cause==='hidden')Object.assign(e,{hiddenUntil:g.time+.02,invulnerable:g.time+.02})
      if(cause==='immune')e.invulnerable=g.time+.02
      if(cause==='range')Object.assign(e,{x:67,revealed:1})
      if(cause==='strip')e.y=54
      g.later(e,0,()=>Object.assign(e,{x:54,y:50}))
    }
    step(1)
    assert.equal(pendingCast(input),null,cause)
    assert.equal(g.pursuitHint?.text,reason+' · Cast canceled',cause)
    step(5)
    assert.equal(u.cd[1],0,cause)
    assert.equal(u.mana,mana,cause)
    assert.ok(requestSkill(g,1,{...forward,distance:4}))
    assert.equal(g.pursuitHint,null)
  }
})

test('a marked portrait or locked leap cannot leave reach briefly and reacquire',()=>{
  for(const lock of [true,false]){
    const {g,u,input,e,step}=setup(166)
    Object.assign(e,{x:53,y:50,revealed:1})
    if(lock)assert.ok(g.lockHero(e))
    u.stun=.15
    assert.ok(requestSkill(g,2,null,lock?null:e))
    e.x=61
    step(1)
    assert.equal(pendingCast(input),null)
    assert.equal(g.pursuitHint?.text,'Out of range · Cast canceled')
    e.x=53
    step(5)
    assert.equal(u.cd[2],0)
  }
})

test('late defeat or long control and deliberate changes cancel a skill quietly',()=>{
  for(const cause of ['defeat','stun','unlock','replace']){
    const {g,u,input,e,step}=setup(109)
    Object.assign(e,{x:54,y:50})
    const other=Object.assign(g.heroes[6],{x:52,y:50})
    u.stun=.15
    assert.ok(g.lockHero(e))
    assert.ok(requestSkill(g,1))
    g.bot=v=>{
      if(v!==e)return
      g.bot=()=>{}
      if(cause==='defeat')g.hurt(e,u,100000)
      if(cause==='stun')disable(g,e,u,1)
      if(cause==='unlock')g.lockHero(null)
      if(cause==='replace')g.lockHero(other)
    }
    step(1)
    assert.equal(pendingCast(input),null,cause)
    assert.ok(!g.pursuitHint,cause)
    u.stun=0
    step(6)
    assert.equal(u.cd[1],0,cause)
  }
})

test('Dian Wei can still cleanse immediately and Angela can stop her beam',()=>{
  {
    const {g,u,input}=setup(129)
    u.stun=2
    assert.ok(requestSkill(g,0))
    assert.ok(!(u.stun>0)&&!input.bufferedSkill)
  }
  {
    const {g,u,input}=setup(142)
    u.beam=1;u.stun=.2
    assert.ok(requestSkill(g,2))
    assert.ok(!u.beam&&!input.bufferedSkill)
  }
})

test('Lu Bu queues the next skill against sweep contact, preserving the post-landing Flash',()=>{
  const {g,u,input,step}=setup(123)
  Object.assign(u,{x:45,y:50})
  assert.ok(requestSkill(g,2,{...forward,distance:5}))
  step(38)
  assert.equal(requestSkill(g,1,forward),false)
  step(9)
  assert.equal(requestSkill(g,1,forward),false)
  step(1)
  assert.ok(requestSkill(g,1,forward))
  assert.equal(input.bufferedSkill.i,1)
  assert.ok(g.useCommon(u,forward))
  step(14)
  assert.equal(u.cd[1],0)
  step(1)
  assert.equal(input.bufferedSkill,null)
  assert.equal(u.castMotion.slot,1)
  assert.equal(u.castMotion.start,2.1)
  assert.deepEqual(g.fx.filter(f=>f.halberd).map(f=>[f.halberd,f.p.x]),[['sweep',54],['soul',54]])
  assert.equal(u.arena.center.x,50)
})

test('Roaring Sun queues a free sweep on the return and starts at the landing once',()=>{
  const {g,u,input,step}=setup(538)
  u.y=48
  assert.ok(requestSkill(g,2,forward))
  const cooldown=u.cd[2]
  u.mana=0
  step(33)
  const aim={x:0,y:1}
  assert.ok(u.star.returning)
  assert.deepEqual(skillDelay(g,2),{reason:'Recovering',ticks:6,wait:'0.2s',queue:true})
  assert.ok(requestSkill(g,2,aim))
  aim.y=-1
  assert.ok(input.bufferedSkill.follow)
  assert.equal(skillWait(g).wait,'0.2s')
  step(5)
  assert.equal(u.action,'Spell3_1')
  assert.equal(u.stacks,1)
  step(1)
  assert.equal(input.bufferedSkill,null)
  assert.equal(u.action,'Spell3_2')
  assert.equal(u.cd[2],cooldown)
  assert.equal(u.stacks,2)
  assert.equal(u.star,null)
  step(6)
  const fires=g.fx.filter(f=>f.style==='burn')
  assert.equal(fires.length,1)
  assert.deepEqual(fires[0].p,{x:50,y:48})
  assert.deepEqual(fires[0].end,{x:50,y:53.5})
})

test('Burst queues through a brief silence at zero MP and spends only the remaining arrows',()=>{
  const {g,u,input,step}=setup(110)
  assert.ok(requestSkill(g,2,forward))
  const end=u.cd[2]
  step(36)
  u.mana=0
  u.silence=g.time+.09
  assert.ok(requestSkill(g,2,forward))
  assert.equal(input.bufferedSkill.follow,'burst')
  const volley=u.volley
  step(2)
  assert.ok(u.volley)
  step(1)
  assert.equal(u.volley,null)
  assert.equal(input.bufferedSkill,null)
  assert.equal(u.action,'Spell3_4')
  assert.equal(u.cd[2],end)
  step(22)
  assert.equal(volley.left,0)
  assert.ok(u.mana>=0&&u.mana<u.hero.cost[2])
})

test('a buffered Spin cannot turn into a directional Sweep when the return starts',()=>{
  const {g,u,input,step}=setup(538)
  assert.ok(requestSkill(g,2,forward))
  step(31)
  u.silence=g.time+.12
  assert.ok(requestSkill(g,2,forward))
  assert.equal(input.bufferedSkill.follow,'circle')
  step(2)
  assert.equal(input.bufferedSkill,null)
  step(7)
  assert.ok(g.canRecast(u,2))
  assert.equal(u.stacks,1)
  assert.ok(!g.fx.some(f=>f.style==='burn'))
})

test('Cancel clears only the displayed cast, leaving a replacement, movement, route and lock intact',()=>{
  const {g,u,input,e,step}=setup(166)
  Object.assign(e,{x:52,y:50,revealed:15})
  assert.ok(g.lockTarget(e))
  const lock=input.lock,move=input.move={x:1,y:0}
  u.stun=.2
  assert.ok(requestSkill(g,1))
  const old=pendingCast(input)
  assert.ok(requestSkill(g,1))
  const fresh=pendingCast(input)
  const route=input.order={goal:{x:58,y:50},queue:[]}
  assert.equal(cancelCastRequest(g,old),false)
  assert.equal(pendingCast(input),fresh)
  assert.ok(cancelCastRequest(g,fresh))
  assert.equal(cancelCastRequest(g,fresh),false)
  assert.equal(pendingCast(input),null)
  assert.equal(input.order,route)
  assert.equal(input.lock,lock)
  assert.equal(input.move,move)
  step(10)
  assert.equal(u.cd[1],0)
})

test('Cancel follows a delayed cast into its approach but cannot cancel a second approach to the same enemy',()=>{
  const {g,u,input,e,step}=setup(109)
  Object.assign(e,{x:35,y:50,revealed:15})
  u.stun=.1
  const aim={x:-1,y:0,fraction:1}
  assert.ok(requestSkill(g,1,aim))
  const held=pendingCast(input)
  step(4)
  const chase=pendingCast(input)
  assert.equal(chase.target,e)
  assert.equal(chase.skill,1)
  assert.ok(cancelCastRequest(g,held))
  assert.equal(u.route,null)
  assert.equal(input.order,null)
  assert.ok(requestSkill(g,1,aim))
  const fresh=pendingCast(input)
  assert.equal(fresh.target,e)
  assert.equal(cancelCastRequest(g,held),false)
  assert.equal(cancelCastRequest(g,chase),false)
  assert.equal(pendingCast(input),fresh)
  assert.ok(cancelCastRequest(g,fresh))
  step(45)
  assert.equal(u.cd[1],0)
})

test('Practice cooldown resets cannot replace an opening ultimate or queue its replacement',()=>{
  for(const id of [538,110,142]){
    const {g,u,input,step}=setup(id)
    assert.ok(requestSkill(g,2,forward))
    const original=u.star||u.volley||u.beam
    step(1)
    u.cd[2]=0
    const mana=u.mana
    assert.equal(requestSkill(g,2,forward),false)
    u.silence=g.time+.1
    assert.equal(requestSkill(g,2,forward),false)
    assert.ok(!input.bufferedSkill)
    assert.equal(u.star||u.volley||u.beam,original)
    assert.equal(u.mana,mana)
  }
})

test('a follow-up expiring on the unlock tick warns before lift, then clears on a timely cleanse',()=>{
  for(const [id,stepCount] of [[538,30],[538,117],[110,156]]){
    for(const cleanse of [false,true]){
      const {g,u,input,step}=setup(id)
      assert.ok(requestSkill(g,2,forward))
      step(stepCount)
      u.mana=0
      u.silence=g.time+.065
      assert.ok(!skillDelay(g,2).expires)
      u.silence=g.time+.1
      assert.equal(skillDelay(g,2).expires,true)
      assert.ok(requestSkill(g,2,forward))
      assert.equal(skillWait(g).expires,true)
      step(1)
      if(cleanse)u.silence=0
      step(2)
      assert.equal(input.bufferedSkill,null)
      if(cleanse){
        assert.equal(g.pursuitHint,null)
        assert.equal(id===538?u.stacks:u.volley,id===538?2:null)
      }else{
        assert.equal(g.pursuitHint.text,'Recast ended · Cast canceled')
        assert.equal(id===538?u.stacks:u.volley.left,id===538?1:0)
      }
    }
  }
})

test('a stun that interrupts movement releases the next input on its first legal tick',()=>{
  // Include short dashes and actions longer than the reservation window.
  for(const [id,first,next,distance] of [
    [166,2,1,3],[166,0,1,12],[174,0,1,5],[153,2,1,5],[193,1,0,5],
    [167,1,0,12],[105,0,1,6],[538,1,0,7],[117,0,1,5],[537,0,1,5]
  ]){
    const {g,u,e,input,step}=setup(id)
    Object.assign(e,{x:u.x+distance,y:u.y,revealed:10})
    assert.ok(g.cast(u,first,forward),u.hero.name)
    disable(g,e,u,.1)
    const mana=u.mana
    assert.deepEqual(skillDelay(g,next),{reason:'Stunned',ticks:3,wait:'0.1s',queue:true},u.hero.name)
    assert.ok(requestSkill(g,next,forward),u.hero.name)
    assert.equal(skillWait(g).wait,'0.1s')
    assert.equal(u.mana,mana)
    step(2)
    assert.ok(input.bufferedSkill)
    assert.equal(u.cd[next],0)
    assert.ok(u.mana>=mana)
    assert.equal(skillDelay(g,next).ticks,1)
    step(1)
    assert.equal(input.bufferedSkill,null)
    assert.ok(u.cd[next]>g.time,u.hero.name)
    assert.equal(g.time,.1)
  }
})

test('Oak Bolt is interrupted by silence but a dash continues through silence',()=>{
  for(const id of [174,166]){
    const {g,u,e,input,step}=setup(id)
    assert.ok(g.cast(u,0,forward))
    const ticks=id===174?3:6
    disable(g,e,u,.1,'silence')
    assert.equal(skillDelay(g,1).ticks,ticks)
    assert.ok(requestSkill(g,1))
    step(ticks-1)
    assert.ok(input.bufferedSkill)
    step(1)
    assert.ok(!input.bufferedSkill&&u.cd[1]>g.time)
    assert.equal(g.oakBolts.length,0)
    if(id===166)assert.ok(u.x>53)
  }
})

test('a disable expiring on the very next tick does not interrupt the pending action',()=>{
  for(const id of [174,193,153]){
    const {g,u,e,step}=setup(id)
    g.time=30+2/30
    const first=id===174?0:id===193?1:2,next=first===0?1:0
    assert.ok(g.cast(u,first,forward))
    const original=skillDelay(g,next)
    disable(g,e,u,g.time+1/30)
    assert.equal(skillDelay(g,next).ticks,original.ticks)
    assert.equal(requestSkill(g,next,forward),false)
    step(1)
    assert.equal(skillDelay(g,next).ticks,original.ticks-1)
  }
})

test('interruptible draws give up the remaining windup when silenced before launch',()=>{
  for(const [id,first,next] of [
    [109,0,1],[109,1,0],[112,0,1],[112,1,0],[169,1,0],[169,2,0],[153,1,0],
    [152,0,1],[152,1,0],[152,2,0],[537,1,0],[184,1,0],[118,0,1],[118,2,1],[142,1,0]
  ]){
    const {g,u,e,input,step}=setup(id)
    Object.assign(e,{x:54,y:50,revealed:10})
    assert.ok(g.cast(u,first,forward))
    assert.ok(u.shotReady>2/30)
    disable(g,e,u,2/30,'silence')
    assert.equal(skillDelay(g,next).ticks,2,u.hero.name)
    assert.ok(requestSkill(g,next,forward))
    step(1)
    assert.equal(u.shotReady,0)
    assert.ok(input.bufferedSkill)
    assert.equal(u.cd[next],0)
    step(1)
    assert.ok(u.cd[next]>g.time&&!input.bufferedSkill)
  }
})

test('a launched Divine Judgment and a landed Millennium Echo retain their recovery under silence',()=>{
  for(const slot of [1,2]){
    const {g,u,e,step}=setup(537)
    assert.ok(g.cast(u,slot,forward))
    if(slot===1)step(1)
    else step(Math.ceil(u.rising*30))
    assert.ok(u.shotReady>g.time+.1)
    const delay=skillDelay(g,0)
    disable(g,e,u,g.time+.1,'silence')
    assert.equal(skillDelay(g,0).ticks,delay.ticks)
    assert.ok(requestSkill(g,0,forward))
    step(delay.ticks-1)
    assert.equal(u.cd[0],0)
    step(1)
    assert.ok(u.cd[0]>g.time)
  }
})
