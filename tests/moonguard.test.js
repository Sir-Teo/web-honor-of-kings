import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {moonguard,moonTick,moonSpeed} from '../web/moonguard.js'
import {quote,purchase,indexOf,sell,buildFor,autoBuy} from '../web/equipment.js'
import {activateRoam} from '../web/roaming.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
function duel(id=142){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player,v=g.heroes[5]
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(u,{x:50,y:50,gold:50000})
  Object.assign(v,{x:52,y:50})
  return {g,u,v}
}

test('Moonguard cancels recall and blocks damage and player actions even for cleanse heroes',()=>{
  const {g,u,v}=duel(129)
  u.common='cleanse'
  assert.ok(purchase(u,indexOf(1239)))
  assert.ok(purchase(u,indexOf(1724)))
  u.hp-=500
  assert.ok(g.toggleRecall(u))
  assert.ok(moonguard(g,u))
  assert.equal(u.recall,0)
  const before=u.hp
  for(const args of [[],[true],[false,true]])g.hurt(v,u,100,...args)
  assert.equal(u.hp,before)
  assert.ok(!g.useCommon(u))
  assert.ok(!g.cast(u,0))
  assert.ok(!activateRoam(g,u))
  assert.ok(!g.toggleRecall(u))
  assert.ok(!g.recover(u))
  g.input.move={x:1,y:0};g.input.attack=true
  g.tick(.5)
  assert.equal(u.x,50)
  assert.equal(u.next,0)
  g.time=1.5
  assert.ok(g.hurt(v,u,100,false,true)>0)
  assert.ok(activateRoam(g,u))
})

test('Splendor cannot bypass crowd control and shares cooldown across sale and upgrade',()=>{
  const {g,u}=duel()
  assert.ok(!moonguard(g,u))
  purchase(u,indexOf(1239))
  for(const key of ['stun','silence','beam']){
    u[key]=1;assert.ok(!moonguard(g,u));u[key]=0
  }
  assert.ok(moonguard(g,u))
  sell(u,0);purchase(u,indexOf(1239))
  u.roamClock=1200
  assert.ok(purchase(u,indexOf(1242)))
  g.time=74.99
  assert.ok(!moonguard(g,u))
  g.time=75
  assert.ok(moonguard(g,u))
})

test('Pearl gates direct upgrade until 20:00 and credits both components',()=>{
  const {u}=duel()
  u.roamClock=1199.99
  purchase(u,indexOf(1239))
  assert.ok(!purchase(u,indexOf(1349)))
  assert.ok(!purchase(u,indexOf(1242)))
  u.roamClock=1200
  assert.equal(quote(u,indexOf(1242)).cost,1260)
  assert.ok(purchase(u,indexOf(1349)))
  assert.equal(quote(u,indexOf(1242)).cost,460)
  assert.ok(purchase(u,indexOf(1242)))
  assert.deepEqual(u.bag,[indexOf(1242)])
})

test('second Sanctuary revival yields an early Pearl without preventing revival',()=>{
  const {g,u,v}=duel()
  u.revives=1
  purchase(u,indexOf(1337))
  g.hurt(v,u,50000,false,true)
  assert.equal(u.hp,0)
  assert.deepEqual(u.bag,[indexOf(1349)])
  g.tick(2)
  assert.equal(u.hp,2000)
  assert.ok(purchase(u,indexOf(1242)))
})

test('Moon Goddess recovery handles partial time steps and fading movement',()=>{
  const {g,u}=duel()
  u.roamClock=1200
  purchase(u,indexOf(1242))
  u.hp=500
  moonguard(g,u)
  g.time=1.25
  moonTick(g,u,1.25)
  assert.equal(u.hp,500)
  near(moonSpeed(u,1),0)
  near(moonSpeed(u,1.5),.6)
  g.time=2.5
  moonTick(g,u,1.25)
  near(u.hp,500+(1000+u.magic)/2)
  near(moonSpeed(u,2.5),.3)
  g.time=4
  moonTick(g,u,1.5)
  near(u.hp,1500+u.magic)
  near(moonSpeed(u,4),0)
})

for(const id of [152,142])test((id===152?'Wang Zhaojun':'Angela with saved Splendor')+' protects herself at low health in combat',()=>{
  const {g,u,v}=duel(id)
  if(id===142)v.botBuild=[1423,1226,1233,1232,1231,1239]
  v.hero=u.hero;v.gold=50000;v.common='flash'
  for(let i=0;i<12;i++)autoBuy(v)
  assert.deepEqual(v.bag.slice().sort(),(v.botBuild||buildFor(v.hero)).map(indexOf).sort())
  v.hp=v.max*.15;v.heroCombat=g.time
  g.tick(.03)
  assert.ok(v.moonUntil>g.time)
})
