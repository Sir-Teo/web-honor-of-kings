import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {pursuit} from '../web/traits.js'

function scene(id){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player,e=g.heroes[5]
  g.wave=Infinity;g.bot=()=>{};g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(e,{x:54,y:50,shield:0})
  return {g,u,e}
}

test('the extra bolt scales with total physical attack and locks its power on attack',()=>{
  for(const attack of [170,350,620]){
    const {g,u,e}=scene(174)
    Object.assign(u,{level:1,atk:attack,nextBolt:5})
    g.attack(u,e)
    const bolt=g.shots.find(s=>s.dryad)
    u.atk+=100
    assert.equal(bolt.damage,90+.12*attack)
  }
})

test('Protecting Winds clears slows and guarantees the next extra bolt even on a missed roll',()=>{
  const {g,u,e}=scene(174)
  u.dryadSlow=u.slamSlow=u.chill=u.featherSlow=3
  g.sample=()=>false
  g.cast(u,1)
  assert.equal(u.dryadSlow+u.slamSlow+u.chill+u.featherSlow,0)
  g.tick(.7)
  g.attack(u,e)
  assert.ok(u.next-g.time<u.interval)
  assert.equal(u.nextBolt,0)
  assert.equal(u.action,'Atk4')
  const bolt=g.shots.find(s=>s.dryad),first=g.shots.find(s=>!s.dryad)
  assert.equal(first.launch,null)
  assert.equal(first.speed,20)
  assert.equal(first.y,49.65)
  assert.ok(bolt.launch.origin[3]<0)
  assert.ok(Math.abs(bolt.launch.at-g.time-.132)<1e-8)
  assert.ok(Math.abs(bolt.launch.origin[2]-1.12369304)<1e-6)
  g.tick(.132)
  assert.equal(bolt.launch,null)
  assert.equal(bolt.y,50.35)
  assert.equal(bolt.travel,0)
  g.tick(.011)
  assert.ok(bolt.travel<1e-8)
  const flight=(Math.hypot(2,.35)-1)/20
  g.tick(flight-.001)
  assert.ok(!e.dryadStacks)
  g.tick(.002)
  assert.equal(e.dryadStacks,1)
  assert.equal(e.dryadRate,.1)
  g.tick(.6);g.attack(u,e);g.tick(.2)
  assert.equal(e.dryadStacks,1)
})
test('Dryad slow stacks at most twice, expires and respects physical immunity',()=>{
  const {g,u,e}=scene(174)
  g.sample=()=>true
  u.level=15
  for(let i=0;i<3;i++){
    g.attack(u,e);g.tick(u.next-g.time)
    assert.equal(e.dryadRate,i?.4016:.2008)
  }
  g.tick(2.1)
  g.attack(u,e);g.tick(u.next-g.time)
  assert.equal(e.dryadRate,.2008)
  const end=e.dryadSlow
  e.immune=g.time+2
  g.attack(u,e);g.tick(.8)
  assert.equal(e.dryadSlow,end)
})
test('Gao gains speed toward visible heroes only and gains attack speed when Shadow breaks',()=>{
  const {g,u,e}=scene(153)
  assert.equal(pursuit(g,u,{x:1,y:0}),1.15)
  assert.equal(pursuit(g,u,{x:0,y:1}),1)
  e.hiddenUntil=5
  assert.equal(pursuit(g,u,{x:1,y:0}),1)
  e.hiddenUntil=0
  u.level=15
  assert.equal(pursuit(g,u,{x:1,y:0}),1.3)
  u.hiddenUntil=30
  g.attack(u,e)
  assert.ok(Math.abs(u.next-1/(1.05+.6))<1e-8)
  assert.equal(u.shadowSpeed,5)
})
