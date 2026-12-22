import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {open} from '../web/nav.js'
import {statusList} from '../web/status-list.js'
import {skillDetails} from '../web/skill-details.js'

const east={x:1,y:0}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)

function lane(){
  const g=new Match(heroes.find(h=>h.id===538)),u=g.player,e=g.heroes[5]
  g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3).hp=0
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(u,{x:50,y:48,ranks:[1,1,1],level:4,hp:2000})
  Object.assign(e,{x:55,y:48,hp:10000,max:10000})
  const until=(t,dt=1/30)=>{
    while(t-g.time>1e-9)g.tick(Math.min(dt,t-g.time))
  }
  return {g,u,e,until,cast:()=>g.cast(u,2,east)}
}

test('Starburn waits 500 ms, launches once per box and travels seven units in each direction',()=>{
  for(const dt of [1/30,1/60,1/120]){
    const {g,u,e,until,cast}=lane()
    e.x=52
    assert.ok(cast())
    until(.499,dt)
    near(u.x,50)
    assert.equal(e.hp,10000)
    assert.ok(!g.canRecast(u,2))
    until(.5,dt)
    near(e.hp,9820)
    near(e.launchedUntil,.9)
    assert.ok(g.canRecast(u,2))
    until(.575,dt)
    near(u.x,53.5)
    until(.65,dt)
    near(u.x,57)
    until(1.099,dt)
    near(e.hp,9820)
    assert.ok(e.launchedUntil<g.time)
    until(1.1,dt)
    assert.ok(g.canRecast(u,2))
    assert.equal(cast(),false) // The return still has to land.
    near(e.hp,9640)
    near(e.launchedUntil,1.5)
    until(1.2,dt)
    near(u.x,53.5)
    until(1.3,dt)
    near(e.hp,9640)
    near(u.x,50)
    assert.ok(g.canRecast(u,2))
    near(u.busy,1.4)
  }
})

test('each pass stays active for 200 ms and can catch an enemy entering from the side',()=>{
  const {e,until,cast}=lane()
  e.x=52
  e.y+=2.01
  assert.ok(cast())
  until(.7)
  assert.equal(e.hp,10000)
  until(1.2)
  e.y-=.01
  until(1.25)
  near(e.hp,9820)
  assert.ok(e.launchedUntil>1.25)
  until(1.4)
  near(e.hp,9820)
})

test('the tip deals four stabs independently of the two passes',()=>{
  const {u,e,until,cast}=lane()
  u.y=e.y=55
  e.x=58
  assert.ok(cast())
  for(const [i,t] of [.7,.767,.834,.901].entries()){
    until(t-.001)
    near(e.hp,10000-180-90*i)
    until(t)
    near(e.hp,10000-180-90*(i+1))
    near(u.x,57)
  }
  until(1.1)
  near(e.hp,9280)
  until(1.3)
  near(e.hp,9280)
  near(u.x,50)
})

test('an early spin stops the guard, flurry and return while retaining independent immunity',()=>{
  for(const immunity of [0,.5,1.4]){
    const {g,u,e,until,cast}=lane()
    u.indomitable=immunity
    e.x=52
    assert.ok(cast())
    until(.66)
    assert.ok(statusList(g).find(s=>s.key==='starGuard').label.includes('30%'))
    assert.ok(cast())
    assert.equal(u.indomitable,immunity)
    assert.ok(!statusList(g).some(s=>s.key==='starGuard'))
    g.hurt(e,u,100)
    near(u.hp,1900)
    until(1)
    near(e.hp,9820)
    near(u.x,57)
  }
})

test('a spin interrupted inside a wall moves the burn back to the last open point',()=>{
  const {g,u,until,cast}=lane()
  Object.assign(u,{x:43,y:41})
  assert.ok(cast())
  until(.625)
  assert.equal(open(u.x,u.y),false)
  const safe=u.star.safe
  assert.ok(cast())
  assert.ok(open(u.x,u.y))
  assert.deepEqual({x:u.x,y:u.y},safe)
  const fire=g.fx.find(f=>f.style==='burn')
  assert.deepEqual(fire.p,safe)
  assert.deepEqual(fire.end,safe)
})

test('Moonslash and Starburn respect control immunity when applying launch',()=>{
  for(const slot of [0,2])for(const immune of [true,false]){
    const {g,u,e,until}=lane()
    if(immune)e.indomitable=1
    assert.ok(g.cast(u,slot,east))
    until(slot===2?.51:.11)
    near(e.hp,9820)
    assert.equal(e.launchedUntil>g.time,!immune)
    if(!immune)near(e.launchDuration,slot===2?.4:.5)
  }
})

test('the rank table separates strikes, stabs, protection, spin and burn damage',()=>{
  const {u}=lane()
  u.ranks[2]=3
  u.bonus={attack:100}
  assert.deepEqual(skillDetails(u,2,0),['420 per dash','210 per stab','60% damage reduction','280 spin damage','116 per burn tick'])
})

test('a target entering on the closing tick of either pass escapes the launch',()=>{
  const {e,until,cast}=lane()
  e.x=51
  e.y=51
  cast()
  until(.699)
  e.y=48
  until(.7)
  e.y=51
  until(1.299)
  e.y=48
  until(1.3)
  assert.equal(e.hp,10000)
})
