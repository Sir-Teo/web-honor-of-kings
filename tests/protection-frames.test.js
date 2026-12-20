import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {protectionFrame,placeBars} from '../web/health.js'
import {indexOf,items,refreshGear} from '../web/equipment.js'
import {executeMarker,smitePreview} from '../web/common.js'
import {itemTimer} from '../web/live-score.js'
import {finishSanctuary} from '../web/sanctuary.js'
import {refreshVeil} from '../web/defense-items.js'

function duel(...ids){
  const g=new Match(heroes.find(h=>h.id===166)),u=g.player,v=g.heroes[5]
  Object.assign(u,{x:50,y:50,common:'execute'})
  Object.assign(v,{x:52,y:50,bag:ids.map(indexOf),shield:0})
  refreshGear(v)
  v.hp=v.max
  return {g,u,v}
}

test('the APK level frames and shield strips fit their sockets',()=>{
  const bars=JSON.parse(readFileSync('web/assets/bars.json'))
  for(const name of ['Mingdao','Fuhuojia','ChiRe'])
    assert.deepEqual(bars['Battle_SoulFore_'+name].slice(2),[80,80])
  for(const key of ['bl_base_shield_1','bl_base_shield_2'])
    assert.deepEqual(bars[key].slice(2),bars.Battle_greenHp_v44.slice(2))
})

test('Destiny precedes Sanctuary on a lethal hit, and each cooldown belongs only to the allied live board',()=>{
  const {g,u,v}=duel(1337,1127)
  const own={player:v,time:0}
  const timer=id=>itemTimer(own,v,items[indexOf(id)])
  v.hp=40
  assert.equal(protectionFrame(v,0),'Battle_SoulFore_Mingdao')
  assert.equal(executeMarker(g,v).lethal,false)
  g.hurt(u,v,200,false,true)
  assert.equal(v.hp,1)
  assert.equal(timer(1127),120)
  assert.equal(itemTimer(g,v,items[indexOf(1127)]),'')
  assert.equal(protectionFrame(v,0),'Battle_SoulFore_Fuhuojia')
  own.time=g.time=2
  assert.equal(executeMarker(g,v).lethal,false)
  g.hurt(u,v,200,false,true)
  assert.ok(v.sanctuary)
  assert.equal(protectionFrame(v,2),undefined)
  assert.equal(timer(1337),150)
  assert.equal(itemTimer(g,v,items[indexOf(1337)]),'')
  own.time=g.time=4
  finishSanctuary(v,g.time)
  assert.equal(protectionFrame(v,4),undefined)
  v.hp=40
  assert.equal(executeMarker(g,v).lethal,true)
  assert.equal(protectionFrame(v,120),'Battle_SoulFore_Mingdao')
  v.bag=[indexOf(1337)]
  refreshGear(v)
  assert.equal(protectionFrame(v,120),undefined)
  assert.equal(protectionFrame(v,152),'Battle_SoulFore_Fuhuojia')
  v.revives=2
  assert.equal(protectionFrame(v,152),undefined)
})

test('Ardent Dominion is spent only by a surviving hit and never blocks an execute preview',()=>{
  const {g,u,v}=duel(1227)
  assert.equal(protectionFrame(v,0),'Battle_SoulFore_ChiRe')
  v.hp=10
  assert.equal(executeMarker(g,v).lethal,true)
  g.hurt(u,v,1,false,true)
  assert.ok(v.manaShield>0)
  assert.equal(protectionFrame(v,0),undefined)
  assert.equal(protectionFrame(v,89.9),undefined)
  assert.equal(protectionFrame(v,90),'Battle_SoulFore_ChiRe')
  assert.equal(itemTimer({player:v,time:1.2},v,items[indexOf(1227)]),89)
  assert.equal(itemTimer(g,v,items[indexOf(1227)]),'')
  v.bag=[]
  refreshGear(v)
  assert.equal(protectionFrame(v,91),undefined)
})

test('a magic veil preserves general shields on spell impact and cannot stop Execute or Smite Aura',()=>{
  const {g,u,v}=duel(1335)
  refreshVeil(v,0)
  v.hp=20
  v.shield=50
  const before=v.veil
  g.hurt(u,v,40,true)
  assert.ok(v.veil<before&&v.veil>0)
  assert.equal(v.shield,50)
  const remaining=v.veil
  g.hurt(u,v,49,false,true)
  assert.equal(v.shield,1)
  assert.equal(v.veil,remaining)
  assert.equal(executeMarker(g,v).lethal,true)
  u.common='smite'
  u.bag=[indexOf(1533)]
  refreshGear(u)
  assert.equal(smitePreview(g,u,{x:1,y:0,distance:2})?.lethal,true)
})

test('the health layout reserves the crest during crowding and restores the regular level bounds on cooldown',()=>{
  const {u,v}=duel(1337)
  const top=t=>{
    const boxes=[]
    placeBars([{u:v,x:220,y:120,width:93}],u,t,boxes)
    return boxes[0].top
  }
  v.reviveReady=5
  assert.equal(top(4),109)
  assert.equal(top(5),104)
})
