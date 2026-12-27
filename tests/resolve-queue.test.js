import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {requestSkill,cancelCastRequest,skillWait,skillDelay,castOrigin} from '../web/skill-buffer.js'
import {resolveTiming} from '../web/skill-form.js'
import {skillSummary} from '../web/skill-details.js'
import {skillReport} from '../web/skill-report.js'
import {dashGuide,landingWarning} from '../web/dash.js'

const east={x:1,y:0},west={x:-1,y:0}
function scene(){
  const g=new Match(heroes.find(h=>h.id===537),{autoAttack:false})
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  const {player:u,input}=g
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],level:4,resolve:6})
  const step=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,u,input,step}
}

test('each basic skill can repeat once on its first playable tick with the original cooldown',()=>{
  for(const [slot,ticks,wait,key] of [[0,6,'0.2s','q'],[1,15,'0.5s','e']]){
    const {g,u,input,step}=scene()
    assert.ok(g.cast(u,slot,east))
    const end=u.cd[slot],hint='Free cast in '+wait
    assert.ok(!g.canRecast(u,slot)&&!g.cast(u,slot,west))
    assert.equal(resolveTiming(g,slot).hint,hint)
    assert.equal(skillReport(g,key).state,hint)
    assert.ok(skillSummary(g,slot).includes(hint+' · 6 Resolve'))
    assert.ok(requestSkill(g,slot,west))
    assert.equal(input.bufferedSkill.follow,'free')
    assert.equal(skillWait(g).wait,wait)
    step(ticks-1)
    assert.equal(u.resolve,6)
    assert.equal(skillWait(g).wait,'0.1s')
    step(1)
    assert.equal(u.resolve,0)
    assert.equal(input.bufferedSkill,null)
    assert.equal(u.thunderCast.at,g.time)
    assert.equal(u.cd[slot],end)
    assert.ok(!requestSkill(g,slot,east))
    step(ticks)
    assert.ok(dist(u,{x:50,y:50})<1e-7)
  }
})

test('the fifth Echo bolt opens a free cast before landing and Legacy keeps the queue until recovery',()=>{
  const {g,u,input,step}=scene()
  u.resolve=1
  u.cd[0]=8
  Object.assign(g.heroes[5],{x:54,y:50,hp:20000,max:20000})
  assert.ok(g.cast(u,2))
  step(36)
  assert.equal(u.resolve,6)
  assert.equal(resolveTiming(g,0).wait,'0.6s')
  step(2)
  assert.equal(requestSkill(g,0,east),false)
  step(1)
  assert.equal(skillDelay(g,0).ticks,15)
  assert.ok(requestSkill(g,0,east))
  step(6)
  assert.match(skillReport(g,'q').name,/Legacy/)
  assert.equal(skillWait(g).wait,'0.3s')
  step(8)
  assert.ok(input.bufferedSkill&&u.resolve===6&&!u.lightningDash)
  step(1)
  assert.ok(!input.bufferedSkill&&u.resolve===0&&u.lightningDash&&u.thunderCast.legacy)
  assert.equal(u.cd[0],8)
})

test('canceling and replacing a free cast share one pool and spend it only at release',()=>{
  const {g,u,input,step}=scene()
  u.cd[1]=9
  assert.ok(g.cast(u,0,east))
  assert.ok(requestSkill(g,1,west))
  assert.ok(cancelCastRequest(g,input.bufferedSkill))
  assert.ok(requestSkill(g,0,east))
  const old=input.bufferedSkill
  assert.ok(requestSkill(g,1,west))
  assert.ok(!cancelCastRequest(g,old))
  assert.equal(u.resolve,6)
  step(6)
  assert.equal(u.resolve,0)
  assert.equal(u.cd[1],9)
  assert.ok(!u.lightningDash&&u.shotReady>g.time)
})

test('a free cast that would become a fresh cast warns and cancels without spending Resolve',()=>{
  const {g,u,step,input}=scene()
  u.silence=.7
  u.cd[0]=.7
  assert.equal(resolveTiming(g,0).wait,'At risk')
  step(6)
  assert.ok(skillDelay(g,0).expires)
  assert.ok(requestSkill(g,0,east))
  assert.ok(skillWait(g).expires)
  step(15)
  assert.equal(g.pursuitHint.text,'Recast ended · Cast canceled')
  assert.ok(!input.bufferedSkill&&!u.lightningDash&&u.resolve===6)
  assert.ok(requestSkill(g,0,east))
  assert.equal(u.resolve,6)
})

test('the next Thunderblaze measures wall clearance from the first landing',()=>{
  const {g,u,step}=scene()
  Object.assign(u,{x:39.96,y:41})
  assert.ok(g.cast(u,0,east))
  const dashPath=dashGuide(g,u,0,east,true)
  assert.ok(dist(dashPath.origin,{x:43.48,y:41})<1e-7)
  const warning=landingWarning(u,0,{preview:east,dashPath,shape:{}},true)
  assert.ok(dist(warning.point,{x:47,y:41})<1e-7)
  assert.ok(requestSkill(g,0,east))
  step(12)
  assert.ok(dist(u,dashPath.end)<1e-7)
})

test('an impending stun updates the free dash origin to the interrupted position',()=>{
  const {g,u,step}=scene()
  assert.ok(g.cast(u,0,east))
  step(2)
  u.stun=g.time+.2
  const path=dashGuide(g,u,0,west,true)
  assert.equal(castOrigin(u,0,g.time),u)
  assert.ok(requestSkill(g,0,west))
  step(12)
  assert.ok(dist(u,path.end)<1e-7)
})

test('releasing over a wall during Echo previews the safe landing used by both basic skills',()=>{
  const {g,u,step,input}=scene()
  Object.assign(u,{x:46,y:41})
  u.cd[0]=8
  assert.ok(g.cast(u,2))
  step(31)
  input.move=east
  step(10)
  input.move={x:0,y:0}
  assert.ok(dist(u,u.landing)>.5)
  for(const slot of [0,1])assert.equal(castOrigin(u,slot,g.time),u.landing)
  const path=dashGuide(g,u,0,west,true)
  assert.ok(requestSkill(g,0,west))
  step(4)
  assert.ok(dist(u,path.origin)<1e-7)
  step(15)
  assert.ok(dist(u,path.end)<1e-7)
})
