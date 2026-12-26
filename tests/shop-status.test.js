import test from 'node:test'
import assert from 'node:assert/strict'
import {shopState} from '../web/shop-status.js'
import {reviveDelay} from '../web/sanctuary.js'

function setup(){
  return {time:10,player:{hp:1000,max:1000,level:4},input:{move:{x:0,y:0}}}
}

test('shop distinguishes incoming damage from a change in maximum HP',()=>{
  const g=setup(),u=g.player
  assert.deepEqual(shopState(g),{kind:'alive',health:'100% HP',activity:'Level 4',ratio:1})
  Object.assign(u,{hp:100,max:500})
  assert.equal(shopState(g).kind,'alive')
  u.hp=99
  assert.deepEqual(shopState(g),{kind:'low',health:'20% HP',activity:'Low HP',ratio:.198})
  g.incoming=[{at:8.5,amount:100},{at:9,amount:1.15}]
  assert.deepEqual(shopState(g),{kind:'hit',health:'20% HP',activity:'Hit −2',ratio:.198})
  g.time=11
  u.hp=.2
  assert.equal(shopState(g).kind,'low')
  assert.equal(shopState(g).health,'1% HP')
})

test('shop follows manual steering, queued paths and only the player’s channel',()=>{
  const g=setup(),u=g.player
  g.input.order={goal:{x:24,y:21}}
  assert.equal(shopState(g).activity,'On route')
  g.input.order.attackMove=true
  assert.equal(shopState(g).activity,'Attack-move')
  g.input.move.x=1
  assert.equal(shopState(g).activity,'Steering')
  g.input.move.x=0
  g.input.order=null
  g.portal={channel:{u:{},end:11.05}}
  assert.equal(shopState(g).activity,'Level 4')
  g.portal.channel.u=u
  assert.equal(shopState(g).activity,'Teleport 1.1s')
  g.portal.channel=null
  u.teleport={end:12.2}
  assert.equal(shopState(g).activity,'Teleport 2.2s')
  u.teleport=null
  u.recall=15
  assert.equal(shopState(g).activity,'Recall 5.0s')
  u.nimbus=true
  assert.equal(shopState(g).activity,'Flying 5.0s')
  g.incoming=[{at:10,amount:71}]
  assert.equal(shopState(g).kind,'hit')
  assert.equal(shopState(g).activity,'Flying 5.0s')
})

test('shop switches to the same respawn and revival clocks as the field',()=>{
  const g=setup()
  g.incoming=[{at:10,amount:9999}]
  Object.assign(g.player,{defeat:{at:6},hp:0,deadUntil:14})
  assert.deepEqual(shopState(g),{kind:'down',health:'4s',activity:'Respawn',ratio:.5})
  g.time=11.5
  assert.deepEqual(shopState(g),{kind:'down',health:'2.5s',activity:'Respawn',ratio:.3125})
  Object.assign(g.player,{sanctuary:{},deadUntil:g.time+reviveDelay/2})
  assert.deepEqual(shopState(g),{kind:'down',health:'1.0s',activity:'Reviving',ratio:.5})
})
