import test from 'node:test'
import assert from 'node:assert/strict'
import {shopState,shopRoute,sameShopRoute} from '../web/shop-status.js'
import {reviveDelay} from '../web/sanctuary.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {planStops,routeTimes} from '../web/map-route.js'
import {indexOf,purchase} from '../web/equipment.js'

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

function down(){
  const g=new Match(heroes[0],{autoAttack:false,autoBuy:false})
  g.bot=g.defend=()=>{}
  g.time=240
  g.wave=Infinity
  Object.assign(g.player,{x:50,y:50,gold:5000})
  g.hurt(g.heroes[5],g.player,1e6)
  return g
}

test('shop route shows first and total times from base, including respawn and a boot purchase',()=>{
  const g=down(),plan=shopRoute(g)
  assert.ok(!plan.order&&sameShopRoute(g,plan))
  g.mapOrder(planStops(g,[{x:28,y:48},{x:50,y:50}],false,true,true).stops,false)
  assert.ok(!sameShopRoute(g,plan))
  const read=()=>{
    const {first,total}=routeTimes(g,null,true)
    const shown=shopRoute(g)
    assert.ok(total>first&&first>g.player.deadUntil-g.time)
    assert.equal(shown.next,'~'+Math.ceil(first)+'s')
    assert.equal(shown.eta,'~'+Math.ceil(total)+'s')
    assert.match(shown.label,/Stop attack-move .*2 stops/)
    return shown
  }
  const held=read()
  assert.ok(purchase(g.player,indexOf(1411)))
  assert.notEqual(read().eta,held.eta)
  assert.ok(sameShopRoute(g,held))
  g.time=g.player.deadUntil
  g.respawn(g.player)
  const started=read()
  assert.equal(started.life,held.life)
  assert.equal(started.order.goal,held.order.goal)
  assert.ok(!sameShopRoute(g,held))
  assert.ok(sameShopRoute(g,started))
})

test('Stop follows the original walk across stops but cannot cancel a replacement',()=>{
  const g=down()
  g.time=g.player.deadUntil
  g.respawn(g.player)
  assert.equal(shopRoute(g),undefined)
  g.order({x:30,y:55})
  const held=shopRoute(g)
  g.order({x:50,y:50},null,true)
  assert.ok(sameShopRoute(g,held))
  for(let i=0;i<800&&g.input.order?.queue.length;i++)g.tick(1/30)
  assert.equal(g.input.order.queue.length,0)
  assert.ok(sameShopRoute(g,held))
  g.order({x:50,y:50})
  assert.ok(!sameShopRoute(g,held))
  g.stopAttacks()
  assert.equal(shopRoute(g),undefined)
})

test('no shop command can survive a changed spawn point, in-place revival or ended match',()=>{
  const g=down()
  g.mapOrder(planStops(g,[{x:50,y:50}],false,false,true).stops,false)
  const held=shopRoute(g)
  g.player.spawn.x++
  assert.ok(!sameShopRoute(g,held))
  const plan=shopRoute(g)
  assert.ok(plan&&!plan.order)
  g.player.sanctuary={}
  assert.equal(shopRoute(g),undefined)
  assert.ok(!sameShopRoute(g,plan))
  delete g.player.sanctuary
  g.winner=1
  assert.equal(shopRoute(g),undefined)
  assert.ok(!sameShopRoute(g,plan))
})
