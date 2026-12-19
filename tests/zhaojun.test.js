import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {chill,frostPenalty,iceShield} from '../web/zhaojun.js'

function arena(){
  const g=new Match(heroes.find(h=>h.id===152)),u=g.player
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[6,6,3],level:15,magic:200})
  const e=g.add(1,'minion',{x:54,y:50},20000,10,5)
  return {g,u,e,step:n=>{for(let i=0;i<n;i++)g.tick(1/30)}}
}

test('chill fades over two seconds and slows both walking and attacking',()=>{
  const {g,u,e}=arena()
  chill(u,e,0)
  g.attack(e,u)
  assert.equal(e.next,2)
  g.walk(e,{x:-1,y:0},.1)
  assert.ok(Math.abs(54-e.x-e.speed*.05)<1e-6)
  assert.equal(frostPenalty(e,1),.25)
  assert.equal(frostPenalty(e,2),0)
  e.indomitable=5
  chill(u,e,3)
  assert.equal(frostPenalty(e,3),0)
})

test('high rank ice skills scale separately and only reward hits during the freeze',()=>{
  const {g,u,e,step}=arena()
  g.cast(u,1)
  step(27)
  assert.equal(e.max-e.hp,600)
  g.cast(u,0)
  assert.equal(e.max-e.hp,600+800+340)
  assert.ok(e.revealed>g.time)
  step(80)
  const hp=e.hp
  g.hurt(u,e,100,true)
  assert.equal(hp-e.hp,100)
})

test('Winter Is Here applies ten pulses to enemies inside and restores the scaled shield',()=>{
  const {g,u,e,step}=arena()
  u.shield=0
  g.cast(u,2)
  assert.equal(u.shield,1016)
  step(155)
  assert.equal(e.max-e.hp,4700)
  assert.ok(e.frostEnd>g.time)
  assert.ok(!g.fx.some(f=>f.kind==='winter'))
})

test('physical hits chill attackers and breaking the ice shield hits nearby units',()=>{
  const {g,u,e,step}=arena()
  e.x=53
  iceShield(u)
  g.hurt(e,u,100,true)
  assert.equal(frostPenalty(e,0),0)
  g.hurt(e,u,1000)
  assert.equal(frostPenalty(e,0),.5)
  step(2)
  assert.equal(e.max-e.hp,950)
})

test('the third attack sends three separate icicles with level and magic scaling',()=>{
  const {g,u,e,step}=arena()
  u.hits=2
  g.attack(u,e)
  assert.deepEqual(g.shots.map(s=>[s.ice,s.damage,s.offset]),[[true,144,-1],[true,144,0],[true,144,1]])
  step(8)
  assert.equal(e.max-e.hp,432)
  assert.ok(e.frostEnd>g.time)
})

test('ice impacts stay at the hit position and ignore late arrivals until the next pulse',()=>{
  const {g,u,e,step}=arena()
  const other=g.add(1,'minion',{x:70,y:50},20000,10,5)
  g.cast(u,2,{x:1,y:0,distance:4})
  const storm=g.fx.find(f=>f.kind==='winter')
  step(1)
  assert.equal(storm.pulse,0)
  assert.deepEqual(storm.impacts.map(hit=>hit.unit),[e])
  other.x=53
  e.x=70
  step(2)
  assert.equal(storm.impacts[0].x,54)
  assert.equal(storm.impacts.length,1)
  step(14)
  assert.equal(storm.pulse,1)
  assert.deepEqual(storm.impacts.map(hit=>hit.unit),[other])
})

test('falling icicles land with all ten pulses and stop before the storm ends',async()=>{
  const {fallPhase}=await import('../web/winter-effects.js')
  for(let i=0;i<10;i++){
    const at=i*.5
    assert.deepEqual(fallPhase(at),{height:0,scale:1,pulse:i})
    if(i)assert.ok(fallPhase(at-.1).height>0)
    assert.ok(fallPhase(at+.1).scale<1)
  }
  assert.equal(fallPhase(4.8),null)
})
