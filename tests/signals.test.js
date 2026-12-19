import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {activeCall,sendSignal,signalTarget} from '../web/signals.js'

function setup(){
  const g=new Match(heroes[0])
  const [p,a,b,c,d,e]=g.heroes
  for(const [i,u] of [a,b,c,d].entries())Object.assign(u,{x:40+i*2,y:60})
  return {g,p,a,b,c,d,e}
}

test('Signals select nearby teammates for one life only and rate limit replacements',()=>{
  const {g,p,a,b,c,d,e}=setup()
  assert.equal(sendSignal(g,'gather',a),true)
  assert.deepEqual([...g.call.responders.keys()],[a,b])
  for(const u of [p,c,d,e])assert.equal(activeCall(g,u),null)
  assert.equal(sendSignal(g,'attack',b),false)
  g.hurt(e,a,1e6)
  assert.equal(activeCall(g,a),null)
  g.time=7
  assert.equal(activeCall(g,b),null)
  assert.equal(sendSignal(g,'retreat',c),true)
  assert.deepEqual([...g.call.responders.keys()],[c,b,d])
})

test('Attack focuses only visible targets near the marker and never reveals them',()=>{
  const {g,a,e}=setup()
  Object.assign(e,{x:43,y:60})
  sendSignal(g,'attack',e)
  assert.equal(signalTarget(g,a,g.call),e)
  e.hiddenUntil=9
  e.x=53
  g.call.x=53
  assert.notEqual(signalTarget(g,a,g.call),e)
  assert.equal(e.hiddenUntil,9)
})

test('Assemble moves an ally, retreat reverses movement and low health overrides calls',()=>{
  const {g,a,b,c,d}=setup()
  for(const ally of [b,c,d])Object.assign(ally,ally.spawn)
  const goal={x:48,y:52},base=g.bases[0]
  g.time=100
  sendSignal(g,'gather',goal)
  const start=dist(a,goal)
  g.bot(a,.1)
  assert.ok(dist(a,goal)<start)
  g.time++
  sendSignal(g,'retreat',a)
  const before=dist(a,base)
  g.bot(a,.1)
  assert.ok(dist(a,base)<before)
  g.time++
  a.hp=1;a.lastFight=g.time
  sendSignal(g,'attack',goal)
  g.bot(a,.1)
  assert.equal(a.retreat,true)
  assert.ok(dist(a,base)<before)
})

test('Direct tower pings rally defenders, stop after destruction and respect protected structures',()=>{
  const {g,a,e}=setup()
  const tower=g.defenses.find(d=>d.team===0&&d.lane===1&&d.tier===3)
  assert.ok(sendSignal(g,'auto',{x:tower.x+2,y:tower.y-1}))
  assert.equal(g.call.type,'gather')
  assert.equal(g.call.objective,tower)
  assert.match(g.message,/Defend Mid Lane outer tower/)
  Object.assign(e,{x:tower.x+2,y:tower.y})
  assert.equal(signalTarget(g,a,g.call),e)
  tower.hp=0
  assert.equal(activeCall(g,a),null)
  g.time++
  assert.equal(sendSignal(g,'auto',g.bases[1]),false)
  assert.match(g.message,/Protected/)
  const enemy=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
  assert.ok(sendSignal(g,'auto',enemy))
  assert.equal(g.call.type,'attack')
  Object.assign(a,{x:53,y:48})
  assert.equal(signalTarget(g,a,g.call),enemy)
  g.time++
  assert.ok(sendSignal(g,'auto',{x:50,y:50}))
  assert.equal(g.call.type,'caution')
})

test('Objective calls prioritize live bosses while explicit signals stay at the chosen coordinates',()=>{
  const {g,a}=setup(),boss=g.bosses[0]
  Object.assign(boss,{hp:boss.max})
  Object.assign(a,{x:boss.x+3,y:boss.y})
  assert.ok(sendSignal(g,'auto',boss))
  assert.equal(g.message,'Attack Overlord')
  assert.equal(signalTarget(g,a,g.call),boss)
  boss.hp=0
  assert.equal(activeCall(g,a),null)
  g.time++
  assert.ok(sendSignal(g,'retreat',{x:boss.x+1,y:boss.y}))
  assert.equal(g.call.x,boss.x+1)
  assert.equal(g.call.type,'retreat')
})

test('Assemble gestures never reserve a cast or resume after interruption',async()=>{
  const {hasFollowMe,signalPose}=await import('../web/locomotion.js')
  const {readFileSync}=await import('node:fs')
  for(const hero of heroes.filter(h=>hasFollowMe(h.id))){
    const g=new Match(hero),u=g.player
    const clip=JSON.parse(readFileSync('web/assets/'+hero.id+'-followme.json'))
    const m={clips:{FollowMe:clip}}
    const pose=(action='Idle',reduced=false)=>signalPose(g,m,action,reduced)
    assert.equal(sendSignal(g,'gather',u),true)
    g.time=.1
    assert.equal(pose().name,'FollowMe')
    assert.equal(pose().weight,1)
    assert.equal(u.busy,0)
    assert.equal(pose('Run'),undefined)
    assert.equal(pose(),undefined)
    g.time=2
    sendSignal(g,'gather',u)
    assert.equal(pose('Atk1'),undefined)
    assert.equal(pose(),undefined)
    g.time=4
    sendSignal(g,'gather',u)
    assert.equal(pose('Idle',true),undefined)
    g.time=6
    sendSignal(g,'gather',u)
    assert.ok(pose())
    g.time+=clip.rows.length/clip.rate
    assert.equal(pose(),undefined)
  }
})
