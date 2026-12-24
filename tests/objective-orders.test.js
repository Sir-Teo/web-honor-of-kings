import {test} from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {availableOrder,issueOrder,objectiveOrders,objectiveDetail} from '../web/battle-chat.js'
import {objectiveOrder,sendSignal,trackCall,activeCall} from '../web/signals.js'
import {shadowSpawn} from '../web/river-clock.js'

function setup(time=260){
  const g=new Match(heroes[0])
  const camp=g.camps[0],j=g.heroes.find(u=>!u.team&&u.common==='smite')
  g.time=time
  return {g,camp,j}
}

test('Only the last 15 seconds of known timers are callable, with both sides identified',()=>{
  const {g,camp,j}=setup(14)
  assert.deepEqual(objectiveOrders(g),[])
  g.time=15
  const choices=objectiveOrders(g)
  assert.deepEqual(choices.map(c=>c.text),['Fire Falcon','Allied Azure Golem','Allied Crimson Golem',
    'Enemy Azure Golem','Enemy Crimson Golem'])
  const order=choices[1]
  assert.equal(objectiveDetail(g,order).text,'Assemble · 15s')
  Object.assign(j,camp.spawn)
  g.time=29.97
  assert.equal(objectiveDetail(g,order).text,'Assemble · 1s')
  assert.ok(issueOrder(g,order))
  assert.equal(g.call.spawnAt,30)
  g.time=30
  g.golem(camp,0)
  trackCall(g)
  assert.equal(g.call.type,'attack')
  assert.equal(g.call.objective,camp)
  assert.equal(activeCall(g,j),g.call)
  assert.equal(availableOrder(g,order),false)
})

test('Hidden clears and ordinary camps never appear, even when another unit shares the coordinates',()=>{
  const {g,camp}=setup()
  camp.deadUntil=g.time+10
  camp.defeat={visible:false}
  assert.equal(objectiveOrder(g,camp),null)
  assert.equal(sendSignal(g,'objective',camp),false)
  camp.defeat.visible=true
  const order=objectiveOrder(g,camp)
  assert.equal(order.spawnAt,270)
  camp.deadUntil++
  assert.equal(issueOrder(g,order),false)
  const wild=g.camps.find(c=>c.kind==='wild')
  g.golem(wild,0)
  Object.assign(g.player,wild.spawn)
  assert.equal(sendSignal(g,'objective',wild),false)
  assert.ok(!g.teamMessages)
})

test('Orders survive overlap without transferring to the closer boss or an allied hero',()=>{
  for(const key of ['sprite','falcon','golem']){
    const {g,camp,j}=setup()
    const target=key==='golem'?camp:g[key]
    const boss=g.bosses[0]
    Object.assign(target,{hp:1300})
    Object.assign(boss,{hp:5000,x:target.x,y:target.y})
    Object.assign(j,{x:target.x,y:target.y})
    const choice=objectiveOrders(g).find(c=>c.target===target)
    assert.match(objectiveDetail(g,choice).text,/1,300 HP · Smite lethal/)
    g.settings.monsterHealth='hide'
    assert.equal(objectiveDetail(g,choice).text,'Attack · Smite lethal')
    assert.ok(issueOrder(g,choice))
    assert.equal(g.call.objective,target)
    assert.equal(g.call.type,'attack')
    assert.ok(g.call.responders.has(j))
    assert.equal(issueOrder(g,choice),false)
  }
})

test('Fog, reset, death and detached targets invalidate named attacks without a marker or cooldown',()=>{
  for(const reason of ['fog','reset','death','replacement']){
    const {g,camp,j}=setup()
    g.golem(camp,0)
    Object.assign(j,camp.spawn)
    const choice=objectiveOrder(g,camp)
    assert.ok(choice)
    if(reason==='fog')Object.assign(j,j.spawn)
    if(reason==='reset')camp.returning=true
    if(reason==='death')camp.life++
    if(reason==='replacement')g.camps[0]={...camp}
    assert.equal(objectiveDetail(g,choice),null)
    assert.equal(issueOrder(g,choice),false)
    assert.ok(!g.call&&!g.teamMessages)
    assert.ok(issueOrder(g,{target:g.player,type:'protect'}))
  }
})

test('Public bosses can be called in fog without exposing health, Smite, or a future dragon pit',()=>{
  const {g}=setup()
  const b=g.bosses[0]
  b.hp=50
  g.concealed=()=>true
  const choice=objectiveOrders(g)[0]
  assert.equal(objectiveDetail(g,choice).text,'Attack · Out of sight')
  assert.ok(issueOrder(g,choice))
  g.time++
  g.bosses=[g.storm]
  g.storm.deadUntil=g.time+4
  assert.equal(issueOrder(g,choice),false)
  assert.deepEqual(objectiveOrders(g),[])
})

test('A pending shadow spawn stays bound to the predicted life through the phase change',()=>{
  const {g}=setup(shadowSpawn-10)
  const b=g.bosses[0]
  b.deadUntil=shadowSpawn
  const [choice]=objectiveOrders(g)
  assert.equal(choice.text,'Shadow Overlord')
  assert.equal(choice.icon,'notify-overlord-dark')
  b.dark=true
  b.life++
  assert.equal(availableOrder(g,choice),true)
  assert.ok(issueOrder(g,choice))
  assert.equal(g.call.life,b.life)
  b.life++
  assert.equal(availableOrder(g,choice),false)
})
