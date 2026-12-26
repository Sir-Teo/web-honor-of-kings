import {test} from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {activeCall,signalTarget,sendSignal} from '../web/signals.js'
import {quickOrders,issueOrder,availableOrder} from '../web/battle-chat.js'
import {rememberMessage} from '../web/team-messages.js'
import {shareSkill} from '../web/skill-report.js'
import {scoreSignal} from '../web/score-signals.js'
import {signalAim} from '../web/signal-aim.js'

function setup(){
  const g=new Match(heroes[0])
  for(const [i,u] of g.heroes.entries())Object.assign(u,{x:50+i,y:50})
  return g
}
test('Backup follows the player and sends two nearby allies to intercept a visible attacker',()=>{
  const g=setup(),[p,a,b,c,,enemy]=g.heroes
  g.concealed=()=>false
  Object.assign(g.defenses[0],{x:p.x,y:p.y})
  assert.ok(issueOrder(g,quickOrders(g)[0]))
  assert.equal(g.call.heroTarget,p)
  assert.equal(activeCall(g,a),g.call)
  assert.equal(activeCall(g,b),g.call)
  assert.equal(activeCall(g,c),null)
  assert.equal(signalTarget(g,a,g.call),enemy)
  assert.equal(g.teamMessages.length,1)
  assert.equal(g.teamMessages[0].text,'Protect Arthur')
  assert.equal(issueOrder(g,quickOrders(g)[1]),false)
  assert.equal(shareSkill(g,'q'),false)
  assert.equal(g.teamMessages.length,1)
  g.time+=1.1
  const previous=g.call
  assert.ok(issueOrder(g,quickOrders(g).find(c=>c.type==='missing')))
  assert.equal(g.call,previous)
  assert.equal(g.teamMessages.at(-1).text,'Enemy missing!')
})

test('Field signals track a new projection only while the original visible target and life match',()=>{
  const g=setup(),enemy=g.heroes[5],next=g.heroes[6]
  g.concealed=u=>u!==enemy&&u!==next
  Object.assign(enemy,{x:48,y:50})
  Object.assign(next,{x:52,y:50})
  const between={x:49.9,y:50}
  assert.equal(signalAim(g,'auto',between).read().heroTarget,enemy)
  assert.equal(signalAim(g,'field',between).read().heroTarget,undefined)
  const mark=signalAim(g,'field',{x:48,y:50})
  enemy.y=53
  assert.equal(mark.read({x:48,y:53}).heroTarget,enemy)
  assert.equal(mark.read(next),undefined)
  assert.equal(mark.read(enemy),undefined)
  const fresh=signalAim(g,'field',enemy)
  enemy.life++
  assert.equal(fresh.read(enemy),undefined)
})

test('Only visible enemy waves can appear and a stale quick row never selects its replacement',()=>{
  const g=setup()
  g.spawnWave()
  const [a,b]=g.units.filter(m=>m.kind==='minion'&&m.lane===1&&m.team===1)
  g.concealed=m=>!m.seen
  assert.equal(quickOrders(g).some(c=>c.type==='wave'),false)
  Object.assign(a,{x:55,y:50,seen:true})
  const wave=quickOrders(g).find(c=>c.type==='wave')
  assert.equal(wave.target,a)
  Object.assign(b,{x:51,y:50,seen:true})
  a.seen=false
  assert.equal(issueOrder(g,wave),false)
  assert.ok(!g.teamMessages)
  assert.ok(issueOrder(g,quickOrders(g).find(c=>c.type==='wave')))
  assert.equal(g.call.waveTarget,b)
})

test('Tower calls expire with the warning and pre-spawn calls cannot transfer to the next boss',()=>{
  const g=setup()
  const tower=g.defenses.find(d=>d.team===0&&d.tier===3)
  tower.underAttackUntil=5
  const defend=quickOrders(g).find(c=>c.type==='objective')
  assert.equal(defend.target,tower)
  assert.ok(issueOrder(g,defend))
  assert.equal(g.call.objective,tower)
  g.time=5
  assert.equal(availableOrder(g,defend),false)
  assert.equal(sendSignal(g,'objective',g.defenses.find(d=>d.team===1)),false)
  g.time=224
  assert.ok(!quickOrders(g).some(c=>c.target.boss))
  g.time=225
  const rally=quickOrders(g).find(c=>c.target.boss)
  assert.equal(rally.spawnAt,240)
  assert.ok(issueOrder(g,rally))
  assert.equal(g.call.spawnAt,240)
  assert.equal(g.call.objective,rally.target)
  rally.target.hp=200
  g.time=240
  assert.equal(issueOrder(g,rally),false)
  const attack=quickOrders(g).find(c=>c.target===rally.target)
  attack.target.life++
  assert.equal(issueOrder(g,attack),false)
})

test('History snapshots skill and score calls, excludes enemy speech and caps retained messages',()=>{
  const g=setup()
  g.time=9
  assert.ok(shareSkill(g,'q'))
  const original=g.scoreMessage.text
  g.time=11
  assert.ok(scoreSignal(g,g.player,'gold'))
  assert.equal(g.teamMessages[0].text,original)
  assert.equal(g.teamMessages[1].at,11)
  assert.equal(g.teamMessages[1].text,g.scoreMessage.text)
  rememberMessage(g,'secret','icon',g.heroes[5])
  assert.equal(g.teamMessages.length,2)
  for(let i=0;i<70;i++)rememberMessage(g,String(i),'icon',g.heroes[1])
  assert.equal(g.teamMessages.length,60)
  assert.equal(g.teamMessages[0].text,'10')
  assert.equal(g.teamMessages[0].sender,g.heroes[1].hero.name)
})

test('Backup gives priority to a healthy aura holder but keeps an immediate responder',()=>{
  for(const state of ['active','low','retreat','stun','far','inactive']){
    const g=setup(),[p,a,b,support]=g.heroes
    support.roam=state==='inactive'?{tier:1}:{tier:2,aura:'Guardian'}
    support.x=p.x+(state==='far'?12:9)
    if(state==='low')support.hp=support.max*.49
    if(state==='stun')support.stun=2
    if(state==='retreat')support.retreat=true
    assert.ok(issueOrder(g,quickOrders(g)[0]))
    assert.deepEqual([...g.call.responders.keys()],[a,state==='active'?support:b],state)
  }
})
