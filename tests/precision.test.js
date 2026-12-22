import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {attackControls} from '../web/assets/attack-controls.js'
import {attackButtons} from '../web/assets/attack-buttons.js'
import {restoreSettings} from '../web/settings.js'
import {precisionControl} from '../web/precision.js'
import {lockRange} from '../web/targeting.js'
import {castAreas} from '../web/ground-aim.js'

function setup(cast='lift',extra={}){
  const g=new Match(heroes.find(h=>h.id===169)),p=g.player
  Object.assign(g.settings,{preciseAttack:'precise',precisionCast:cast},extra)
  Object.assign(p,{x:50,y:50})
  const hero=Object.assign(g.heroes[5],{x:54,y:50})
  const minion=g.add(1,'minion',{x:43,y:50},4000,10,2)
  const classList={add(){},remove(){},toggle(){}}
  const button={clientWidth:attackButtons.basic.size,classList,setPointerCapture(){}}
  const wheel={hidden:true,classList,style:{},firstChild:{style:{}}}
  const control=precisionControl(g,{groundDelta:(x,y)=>({x,y})},button,wheel,()=>true)
  const event=(timeStamp,clientX=0,clientY=0,pointerId=1)=>({pointerId,clientX,clientY,timeStamp})
  const down=(t=0)=>control.start(event(t))
  const move=(x,t=40)=>button.onpointermove(event(t,x))
  const up=(x,t=50)=>control.release(event(t,x))
  function sample(t){
    const i=g.input
    i.attack=i.attackPressed=false
    i.attackMode=null
    control.sample(t)
    const result=i.attack&&!i.precision?g.attackTarget():null
    control.afterStep()
    return result
  }
  return {g,p,hero,minion,wheel,control,event,down,move,up,sample}
}

test('attack settings keep old profiles and validate the serialized continuous slider limits',()=>{
  const {buffer,modes,casting}=attackControls
  assert.deepEqual([buffer.min,buffer.preset,buffer.max],[3,5,8])
  assert.deepEqual(Object.values(modes),['Off','Precise','Fan-shaped'])
  assert.deepEqual(Object.values(casting),['Lift to Cast','Tap to Cast','Adaptive Cast'])
  for(const [saved,mode] of [[true,'precise'],[false,'off'],['fan','fan'],['unknown','off']]){
    assert.equal(restoreSettings({preciseAttack:saved}).preciseAttack,mode)
  }
  for(const [saved,expected] of [[-1,3],[4.51,4.5],[7.86,7.9],[90,8],[NaN,5],['8',5]]){
    assert.equal(restoreSettings({precisionBuffer:saved}).precisionBuffer,expected)
  }
  assert.equal(restoreSettings({precisionCast:'unknown'}).precisionCast,'adaptive')
})

test('Lift waits indefinitely and uses the last flick even without a move event',()=>{
  const {g,minion,down,up,sample,control,wheel}=setup()
  down()
  assert.equal(sample(1000),null)
  assert.equal(up(-39,1001),true)
  assert.equal(g.lockedTarget(),minion)
  assert.ok(!control.active&&wheel.hidden&&!g.input.precision)
})

test('returning inside the buffer uses smart targeting, preserves the lock and hides the preview',()=>{
  const {down,move,up,wheel,g,hero}=setup()
  g.lockHero(hero)
  down()
  move(-39)
  assert.equal(g.input.precision.target.kind,'minion')
  move(0)
  assert.ok(g.input.precision.pending&&!g.input.precision.target)
  assert.equal(up(0),true)
  assert.ok(wheel.hidden)
  assert.equal(g.lockedTarget(),hero)
  down()
  move(-39)
  assert.equal(up(0),true)
  assert.equal(g.lockedTarget(),hero)
})

test('buffer radius scales with the touch button and the release side wins at its boundary',()=>{
  for(const value of [3,5,8]){
    const {down,move,up,g}=setup('lift',{precisionBuffer:value})
    const edge=attackButtons.basic.size*value/attackControls.buffer.button
    down()
    move(-edge)
    assert.equal(g.input.precision.pending,true)
    move(-edge-.1)
    assert.equal(g.input.precision.pending,false)
    assert.equal(up(-edge),true)
  }
})

test('a rounded lift never switches to a replacement, a respawn or an invisible target',()=>{
  for(const change of ['move','life','hidden']){
    const {down,move,up,g,hero,minion}=setup()
    down();move(-39)
    assert.equal(g.input.precision.target,minion)
    hero.x=minion.x
    if(change==='move')minion.x-=3
    if(change==='life')minion.life++
    if(change==='hidden')minion.untargetableUntil=10
    assert.equal(up(-39.3),change==='move')
    assert.equal(g.lockedTarget(),change==='move'?minion:null)
  }
})

test('Tap hits the default target before a sub-tick flick changes the lock',()=>{
  const {down,up,g,hero,minion,sample}=setup('tap')
  down()
  assert.equal(up(-39,12),false)
  assert.equal(g.lockedTarget(),null)
  assert.equal(sample(33),hero)
  assert.ok(g.input.attackPressed)
  assert.equal(g.lockedTarget(),minion)
  assert.equal(sample(66),null)
})

test('Tap executes once even if aiming starts before its first tick, then resumes normal holds',()=>{
  const {down,move,up,g,hero,minion,sample}=setup('tap')
  down();move(-39,20)
  assert.equal(sample(33),hero)
  assert.equal(g.input.precision.target,minion)
  assert.equal(sample(66),null)
  assert.equal(up(-39,80),true)
  down(100)
  assert.equal(sample(133),minion)
  assert.equal(sample(166),minion)
  assert.ok(!g.input.attackPressed)
  assert.equal(up(0,175),false)
})

test('Adaptive starts only on a due tick and learns from completed swipes within this match',()=>{
  const {down,move,up,sample,hero,control,event}=setup('adaptive')
  down();move(-39,12);control.lost(event(15))
  down(100)
  assert.equal(sample(239),null)
  assert.equal(sample(240),hero)
  assert.equal(up(0,260),false)
  down(300);move(-39,310);up(-80,320)
  down(400)
  assert.equal(sample(510),null)
  assert.equal(sample(530),hero)
  assert.equal(up(0,550),false)
  const slow=setup('adaptive')
  slow.down();slow.move(-39,130);slow.up(-80,160)
  slow.down(200)
  assert.equal(slow.sample(341),null)
  assert.equal(slow.sample(360),slow.hero)
})

test('an interrupted lift never becomes a repeated attack or survives a player respawn',()=>{
  const {down,move,up,g,p,control,wheel,event}=setup()
  down()
  assert.equal(control.yieldToSkill(),null)
  down();move(-39)
  control.lost(event(42,0,0,2))
  assert.ok(control.active)
  p.life++
  assert.equal(up(-39),false)
  assert.ok(!g.input.precision&&!control.active&&wheel.hidden&&!g.input.lock)
})

test('fan selection and the projected 90 degree sector share their direction and reach',()=>{
  const {down,move,up,g,p,hero,minion,control}=setup('lift',{preciseAttack:'fan'})
  hero.x=47;hero.y=50.5
  down();move(-18)
  assert.equal(g.input.precision.target,minion)
  const [area]=castAreas(g)
  assert.equal(area.name,'sector90')
  assert.equal(area.radius,lockRange)
  assert.equal(area.point,p)
  assert.equal(Math.abs(area.angle),Math.PI)
  hero.y=50
  control.refresh()
  assert.equal(g.input.precision.target,hero)
  minion.x=p.x-lockRange-.01
  hero.y=53.01
  control.refresh()
  assert.equal(g.input.precision.target,null)
  hero.y=53
  control.refresh()
  assert.equal(g.input.precision.target,hero)
  hero.untargetableUntil=10
  control.refresh()
  assert.equal(g.input.precision.target,null)
  assert.equal(up(-18),false)
  assert.equal(castAreas(g),undefined)
})
