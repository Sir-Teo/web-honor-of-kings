import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {activeCall,farmWave,liveCall,sendSignal,signalCooling,signalTarget,trackCall,waitingForFarm} from '../web/signals.js'
import {quickOrders,issueOrder,availableOrder} from '../web/battle-chat.js'
import {laneShareRadius} from '../web/farming.js'
import {signalRecorder,signalsAt} from '../web/signal-recording.js'

function lane(index=0){
  const g=new Match(heroes[index]),p=g.player
  g.time=90
  g.wave=Infinity
  g.spawnWave()
  g.spawnWave()
  const [a,b,c,later]=g.units.filter(m=>m.kind==='minion'&&m.team===1&&m.lane===p.lane)
  const helper=g.heroes.find(h=>!h.team&&h!==p&&h.hero.lane==='Roaming')||g.heroes[1]
  Object.assign(p,{x:30,y:50})
  Object.assign(helper,{x:51,y:50})
  for(const m of [a,b,c,later])Object.assign(m,{x:50,y:50})
  return {g,p,a,b,c,later,helper,order:()=>quickOrders(g).find(o=>o.type==='holdWave')}
}

test('only the three laners can request a visible wave outside sharing range with a teammate there',()=>{
  for(const i of [0,1,2,3,4]){
    const {g,p,a,order,helper}=lane(i)
    assert.equal(!!order(),i<3)
    if(i>=3)continue
    const choice=order()
    assert.equal(choice.target,a)
    assert.equal(farmWave(g,{x:50,y:58}),undefined)
    assert.equal(farmWave(g,{x:50,y:54}),a)
    assert.match(choice.text,new RegExp(p.hero.lane))
    p.x=a.x-laneShareRadius
    assert.equal(availableOrder(g,choice),false)
    p.x-=.01
    assert.equal(availableOrder(g,choice),true)
    helper.recall=99
    assert.equal(issueOrder(g,choice),false)
    helper.recall=0
    g.concealed=m=>m===a
    assert.equal(issueOrder(g,choice),false)
    assert.equal(g.call,undefined)
    assert.notEqual(order().target,a)
    g.practice=true
    assert.equal(order(),undefined)
  }
})

test('a wait call stays on the original visible wave, records movement and expires on arrival',()=>{
  const {g,p,a,b,c,helper,later,order}=lane()
  g.concealed=m=>!!m.unseen
  c.unseen=true
  const rec=signalRecorder(g)
  assert.ok(issueOrder(g,order()))
  assert.ok(signalCooling(g))
  assert.equal(g.teamMessages.at(-1).text,'Wait for me · Clash Lane')
  assert.equal(g.call.type,'coming')
  assert.ok(g.call.responders.has(helper))
  assert.equal(activeCall(g,helper),null)
  assert.equal(signalTarget(g,helper,g.call),null)
  assert.ok(waitingForFarm(g,helper,b))
  assert.equal(waitingForFarm(g,helper,later),false)
  a.hp=0
  c.unseen=false
  b.x=49
  g.time++
  trackCall(g)
  rec.capture()
  assert.equal(g.call.waveTarget,b)
  assert.equal(waitingForFarm(g,helper,c),false)
  g.time++
  p.x=b.x-laneShareRadius
  trackCall(g)
  rec.capture()
  assert.equal(liveCall(g),false)
  assert.equal(waitingForFarm(g,helper,b),false)
  p.x=30
  assert.equal(liveCall(g),false)
  const tape=rec.finish()
  assert.equal(signalsAt(tape,91,g.heroes)[0].x,49)
  assert.equal(signalsAt(tape,90,g.heroes)[0].icon,'coming')
  assert.deepEqual(signalsAt(tape,92,g.heroes),[])
})

test('a teammate holds fire and resumes the moment the laner reaches the reward radius',()=>{
  const {g,p,helper,a,later,order}=lane()
  later.hp=0
  helper.cd.fill(100)
  assert.ok(issueOrder(g,order()))
  for(let i=0;i<30;i++){
    g.time+=1/30
    g.bot(helper,1/30)
  }
  assert.equal(g.call.waiting.get(helper),g.time)
  assert.ok(!helper.attackAt)
  assert.equal(helper.x,51)
  p.x=40
  trackCall(g)
  g.bot(helper,1/30)
  assert.equal(helper.attackAt,g.time)
  const before=p.gold,xp=p.xp
  g.hurt(helper,a,99999)
  assert.ok(p.gold>before&&p.xp>xp)
})

test('a visible threat, tower, new life, different order or timeout releases the helper',()=>{
  for(const cause of ['tower','enemy','helper','player','timeout','attack','fog']){
    const {g,p,helper,a,order}=lane()
    assert.ok(issueOrder(g,order()))
    assert.ok(waitingForFarm(g,helper,a))
    g.time+=1.1
    if(cause==='tower')Object.assign(g.defenses[0],{x:a.x,y:a.y})
    if(cause==='enemy'){
      const enemy=g.heroes[5]
      Object.assign(enemy,{x:52,y:50})
      g.concealed=h=>h===enemy
      assert.ok(waitingForFarm(g,helper,a))
      g.concealed=()=>false
    }
    if(cause==='helper')helper.life++
    if(cause==='player')p.life++
    if(cause==='timeout')g.time=g.call.until
    if(cause==='attack')assert.ok(sendSignal(g,'wave',a))
    if(cause==='fog')g.concealed=()=>true
    trackCall(g)
    assert.equal(waitingForFarm(g,helper,a),false,cause)
    if(cause==='fog'){
      g.concealed=()=>false
      assert.equal(liveCall(g),false)
    }
  }
})

test('returning for a held last hit pays the same soldier through the ordinary sharing rules',()=>{
  function simulate(wait){
    const {g,p,a,b,c,later,helper,order}=lane()
    b.hp=c.hp=later.hp=0
    a.hp=1
    helper.cd.fill(100)
    const bot=g.bot.bind(g)
    g.bot=(u,dt)=>{if(u===helper)bot(u,dt)}
    g.playerActions=g.defend=()=>{}
    if(wait)assert.ok(issueOrder(g,order()))
    for(let i=0;i<90;i++){
      if(i===30)p.x=41
      g.tick(1/30)
    }
    assert.equal(a.hp,0)
    return {gold:p.gold,xp:p.xp,reward:a.reward}
  }
  const early=simulate(false),held=simulate(true)
  assert.equal(held.gold-early.gold,Math.floor(held.reward.gold*1.5))
  assert.equal(held.xp-early.xp,Math.round(held.reward.xp*1.2))
})
