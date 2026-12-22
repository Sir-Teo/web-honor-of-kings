import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {disable} from '../web/rewards.js'
import {requestSkill} from '../web/skill-buffer.js'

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

test('Storm and Stress into Shock and Awe uses the landing position and original aim exactly once',()=>{
  const {g,u,input,step}=setup()
  const aim={x:0,y:1,distance:2}
  assert.ok(requestSkill(g,0,forward))
  const mana=u.mana
  assert.ok(u.hammerDash)
  assert.equal(g.cast(u,1,aim),false,'casting itself never stores attempts, including bot probes')
  assert.ok(!input.bufferedSkill)
  assert.ok(requestSkill(g,1,aim))
  aim.y=-1;aim.distance=1
  assert.equal(input.bufferedSkill.i,1)
  step(7)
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
  assert.ok(!requestSkill(g,0)&&!requestSkill(g,1))
  u.mana=0
  assert.ok(!requestSkill(g,2)&&!input.bufferedSkill)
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
  assert.ok(requestSkill(g,2,aim))
  aim.y=-1
  assert.ok(input.bufferedSkill.follow)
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
