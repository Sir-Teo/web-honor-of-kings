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

test('Starburn launches each crossed target once per leg, even between ticks',()=>{
  for(const dt of [1/30,1/60,1/120]){
    const {g,u,e,until,cast}=lane()
    assert.ok(cast())
    assert.equal(e.hp,10000)
    until(.075,dt)
    assert.equal(e.hp,10000)
    until(.08,dt)
    near(e.hp,9820)
    near(e.launchedUntil,g.time+.4)
    e.x=56
    until(.72,dt)
    near(e.hp,9820)
    assert.ok(e.launchedUntil<g.time)
    until(.73,dt)
    near(e.hp,9640)
    near(e.launchedUntil,g.time+.4)
    e.x=53
    until(1,dt)
    near(e.hp,9640)
    near(u.x,50)
  }
})

test('dodging the outward spear still leaves the return dangerous',()=>{
  const {e,until,cast}=lane()
  assert.ok(cast())
  until(.05)
  e.y+=3.1
  until(.65)
  assert.equal(e.hp,10000)
  e.y-=.2
  until(.77)
  near(e.hp,9820)
  assert.ok(e.launchedUntil>.77)
})

test('the tip deals four stabs independently of the two passes',()=>{
  const {u,e,until,cast}=lane()
  u.y=e.y=55 // Keep the tip clear of the enemy jungle.
  e.x=61
  assert.ok(cast())
  for(const [i,t] of [.16,.31,.46,.61].entries()){
    until(t)
    near(e.hp,10000-180-90*(i+1))
    near(u.x,60)
  }
  until(.69)
  near(e.hp,9280)
  until(.9)
  near(e.hp,9280)
  near(u.x,50)
})

test('an early spin stops the guard, flurry and return while retaining independent immunity',()=>{
  for(const immunity of [0,.5,1.4]){
    const {g,u,e,until,cast}=lane()
    u.indomitable=immunity
    e.x=52
    assert.ok(cast())
    until(.2)
    assert.ok(statusList(g).find(s=>s.key==='starGuard').label.includes('30%'))
    assert.ok(cast())
    assert.equal(u.indomitable,immunity)
    assert.ok(!statusList(g).some(s=>s.key==='starGuard'))
    g.hurt(e,u,100)
    near(u.hp,1900)
    until(1)
    near(e.hp,9820)
    near(u.x,60)
  }
})

test('a spin interrupted inside a wall moves the burn back to the last open point',()=>{
  const {g,u,until,cast}=lane()
  Object.assign(u,{x:41,y:41})
  assert.ok(cast())
  until(.73)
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
    until(.11)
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
