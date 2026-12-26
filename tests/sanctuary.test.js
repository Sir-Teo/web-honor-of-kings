import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {purchase,indexOf,sell,refreshGear} from '../web/equipment.js'
import {sanctuaryReady,sanctuaryStatus} from '../web/sanctuary.js'
import {tickRate} from '../web/match-clock.js'
import {executeMarker} from '../web/common.js'
import {open} from '../web/nav.js'

function duel(level=1){
  const g=new Match(heroes.find(h=>h.id===169)),u=g.player,v=g.heroes[5]
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(u,{x:50,y:50,level,gold:20000})
  Object.assign(v,{x:52,y:50})
  assert.ok(purchase(u,indexOf(1337)))
  return {g,u,v}
}
test('a fatal hit consumes a revive, cancels pending abilities and gives no defeat rewards',()=>{
  const {g,u,v}=duel()
  u.mana=100;u.azure=35;u.cd[0]=9
  const before=v.gold
  let stale=false
  g.later(u,.5,()=>stale=true)
  g.hurt(v,u,50000,false,true)
  assert.ok(u.sanctuary)
  assert.equal(u.deadUntil,2)
  assert.equal(u.deaths+v.kills,0)
  assert.equal(v.gold,before)
  assert.equal(v.xp,0)
  assert.equal(g.firstBlood,false)
  assert.equal(g.combatLog.length,0)
  assert.deepEqual(g.score,[0,0])
  assert.ok(!g.enemies(v,5).includes(u))
  assert.equal(g.toggleRecall(u),false)
  g.tick(1.999)
  assert.equal(u.hp,0)
  assert.equal(stale,false)
  g.tick(.001)
  assert.equal(u.hp,2000)
  assert.equal(u.azure,35)
  assert.equal(u.cd[0],9)
  assert.ok(u.mana<u.maxMana)
  assert.equal(u.sanctuary,null)
  assert.deepEqual([u.x,u.y],[50,50])
  assert.equal(g.enemies(v,5).includes(u),true)
  g.hurt(v,u,50000,false,true)
  assert.equal(u.deaths,1)
  assert.equal(v.kills,1)
  assert.equal(g.combatLog.length,1)
  assert.equal(g.firstBlood,true)
  assert.equal(u.azure,0)
  g.tick(u.deadUntil-g.time+.01)
  assert.deepEqual([u.x,u.y],[u.spawn.x,u.spawn.y])
  assert.equal(u.hp,u.max)
})

test('the revive deadline matches the tick the hero returns to play',()=>{
  const {g,u,v}=duel()
  g.time=13/tickRate
  g.hurt(v,u,1e5,false,true)
  g.tick(59/tickRate)
  assert.equal(u.hp,0)
  g.tick(1/tickRate)
  assert.equal(g.time,73/tickRate)
  assert.ok(u.hp>0)
  assert.equal(u.deadUntil,g.time)
})

test('a lethal hit on the exact tick the 150s cooldown ends grants the second revive',()=>{
  const {g,u,v}=duel()
  g.time=487/tickRate
  g.hurt(v,u,1e5,false,true)
  g.tick(2)
  g.time=(487+150*tickRate-1)/tickRate
  assert.equal(sanctuaryReady(u,g.time),false)
  g.tick(1/tickRate)
  g.hurt(v,u,1e5,false,true)
  assert.equal(u.revives,2)
  assert.equal(u.deaths,0)
  assert.ok(u.sanctuary)
})

test('Sanctuary counts down whole seconds from a hit between clock seconds',()=>{
  const {g,u,v}=duel()
  g.time=8/tickRate
  g.hurt(v,u,1e5,false,true)
  g.tick(2)
  g.time=(8+127*tickRate-1)/tickRate
  assert.equal(sanctuaryStatus(u,g.time),'24s · 1/2')
  g.tick(1/tickRate)
  assert.equal(sanctuaryStatus(u,g.time),'23s · 1/2')
})

test('copies, resale and refreshing gear never reset the cooldown or two-use limit',()=>{
  const {g,u,v}=duel(15)
  assert.ok(purchase(u,indexOf(1337)))
  g.hurt(v,u,1e5,false,true)
  assert.equal(u.revives,1)
  assert.ok(sell(u,0)&&sell(u,0))
  g.tick(2)
  assert.equal(u.hp,3000)
  assert.ok(purchase(u,indexOf(1337)))
  refreshGear(u)
  assert.equal(sanctuaryReady(u,149.9),false)
  g.time=150
  assert.equal(sanctuaryReady(u,g.time),true)
  g.hurt(v,u,1e5,false,true)
  g.tick(2)
  assert.equal(u.revives,2)
  assert.equal(u.hp,3000)
  g.time=320
  assert.ok(sell(u,0)&&purchase(u,indexOf(1337)))
  assert.equal(sanctuaryStatus(u,g.time),'No revives left')
  g.hurt(v,u,1e5,false,true)
  assert.equal(u.deaths,1)
})

test('Execute cannot earn its kill refund by consuming Sanctuary',()=>{
  const {g,u,v}=duel()
  v.common='execute';v.commonReady=0;u.hp=10
  g.player=v
  assert.equal(executeMarker(g,u).lethal,false)
  assert.ok(g.useCommon(v))
  assert.equal(v.commonReady,60)
  assert.ok(u.sanctuary)
})

test('reviving from a blocked landing never traps the hero in terrain',()=>{
  const {g,u,v}=duel(8)
  u.x=56.75
  assert.equal(open(u.x,u.y),false)
  g.hurt(v,u,1e5,false,true)
  g.tick(2)
  assert.ok(open(u.x,u.y))
  assert.ok(Math.hypot(u.x-56.75,u.y-50)<3)
  assert.equal(u.hp,2500)
})
