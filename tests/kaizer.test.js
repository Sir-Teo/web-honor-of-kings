import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

function arena(){
  const g=new Match(heroes.find(h=>h.id===193)),u=g.player,[a,b]=g.heroes.slice(5)
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[6,6,3],combatUntil:20})
  Object.assign(a,{x:56,y:50})
  Object.assign(b,{x:58,y:50})
  const advance=n=>{for(let i=0;i<n;i++)g.tick(1/60)}
  return {g,u,a,b,advance}
}
const east={x:1,y:0}

test('Vortex Brand bounces once per enemy and rewards only a completed return',()=>{
  const {g,u,a,b,advance}=arena(),hits=[]
  g.hurt=(owner,target,n)=>hits.push([target.x,n])
  u.hp-=1000;u.bonus={attack:100,health:500}
  const hp=u.hp
  g.cast(u,0,east)
  const full=u.cd[0]
  advance(13)
  assert.deepEqual(hits,[])
  advance(15)
  assert.deepEqual(hits,[[56,685],[58,685]])
  assert.equal(a.brandPenalty,.8)
  assert.equal(b.brandPenalty,.3)
  assert.equal(u.hp,hp)
  assert.equal(u.cd[0],full)
  u.x=45
  advance(11)
  assert.equal(u.blade.target,u)
  advance(17)
  assert.equal(u.blade,null)
  assert.equal(u.hp,hp+725)
  assert.ok(Math.abs(u.cd[0]-full*.7)<1e-6)
  assert.equal(u.brandRate,.3)
  assert.equal(hits.length,2)
})
test('A missed Vortex Brand grants no refund, heal or speed',()=>{
  const {g,u,advance}=arena()
  u.hp-=1000
  const hp=u.hp
  g.cast(u,0,{x:-1,y:0})
  const cd=u.cd[0]
  advance(60)
  assert.equal(u.blade,null)
  assert.equal(u.hp,hp)
  assert.equal(u.cd[0],cd)
  assert.ok(!u.brand)
})
test('Blade Tempest checks isolation for each slash and launches on the second',()=>{
  const {g,u,a,b,advance}=arena()
  const hits=[]
  a.x=53
  g.hurt=(_,e,n)=>hits.push(n)
  g.cast(u,1,east)
  advance(10);assert.deepEqual(hits,[480]);assert.ok(!a.launchedUntil)
  b.x=54
  advance(15);assert.deepEqual(hits,[480,320,320])
  assert.ok(a.launchedUntil>g.time&&b.launchedUntil>g.time)
  advance(18)
  g.attack(u,a)
  assert.equal(u.action,'Spell2_1')
  assert.equal(u.tempestDash.shot.damage,u.atk+290)
  assert.equal(g.shots.length,0)
  assert.equal(u.x,50)
  advance(4);assert.ok(u.x>50&&u.x<51.5)
  advance(7);assert.equal(u.x,51.5)
  assert.equal(hits.at(-1),u.atk+290)
})
test('Max rank armor blocks 120 per hit and adds 200 attack',()=>{
  const {g,u,a,advance}=arena()
  g.cast(u,2)
  advance(61)
  const hp=u.hp
  g.hurt(a,u,200)
  assert.equal(hp-u.hp,80)
  a.x=53
  g.attack(u,a)
  assert.equal(g.shots.at(-1).damage,(u.atk+200)*1.5)
})

test('Blade Tempest tracks both impacts and Invincible Warrior pulses follow Kaizer',()=>{
  const {g,u,advance}=arena()
  const effects=[]
  const effect=g.effect.bind(g)
  g.effect=(...args)=>{
    const f=effect(...args)
    effects.push(f)
    return f
  }
  g.cast(u,1,east)
  advance(10)
  u.y=51
  advance(32)
  const swings=effects.filter(f=>f.kaizer)
  assert.deepEqual(swings.map(f=>f.kaizer),['slash','launch'])
  assert.deepEqual(swings.map(f=>f.end),[{x:55,y:50},{x:55,y:51}])
  g.cast(u,2)
  advance(55)
  assert.ok(u.summoning>g.time)
  advance(10)
  u.y=52
  advance(480)
  const pulses=effects.filter(f=>f.kaizer==='pulse')
  assert.equal(effects.find(f=>f.kaizer==='transform').p.y,51)
  assert.equal(pulses.length,16)
  assert.ok(pulses.every(f=>f.p.y===52&&f.r===4))
})
