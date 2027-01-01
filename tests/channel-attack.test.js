import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {targetMarker} from '../web/target-rings.js'
import {rangePose} from '../web/attack-range.js'
import {requestSkill} from '../web/skill-buffer.js'
import {attackScene} from '../web/attack-landing.js'
import {hammerFrames} from '../web/hammer-farm.js'
import {attackTiming} from '../web/attack-timing.js'
import {basicDeadline,skillRecoveryStart} from '../web/attack-speed.js'
import {barAction} from '../web/bar-picker.js'
import {precisionHint} from '../web/precision.js'

const channels=[[117,96,8],[114,108,6],[142,99,12]]

function setup(id){
  const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false,advanced:true,tapHealthBars:true})
  const u=g.player,e=g.heroes[5]
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.sample=()=>false
  Object.assign(u,{x:50,y:50,level:15,ranks:[6,6,3]})
  Object.assign(e,{x:52,y:50,revealed:20,hp:100000,max:100000})
  const step=n=>{while(n-->0)g.tick(1/30)}
  const cast=i=>assert.ok(g.cast(u,i,{x:1,y:0}))
  function tap(target=e,mode='basic'){
    Object.assign(g.input,{attack:true,attackPressed:true,attackMode:mode,tapReleased:true,hover:target})
    step(1)
    Object.assign(g.input,{attack:false,attackMode:null,hover:null})
  }
  cast(2)
  return {g,u,e,step,tap,cast}
}

test('the first lit frame reserves one swing without stealing the last pulse',()=>{
  for(const [id,ticks,pulses] of channels){
    const baseline=setup(id)
    baseline.step(ticks)
    assert.ok(baseline.e.hp<baseline.e.max)
    for(const source of ['button','portrait','bar']){
      const key=id+'/'+source
      const {g,u,e,step,tap}=setup(id)
      const spin=u.hurricane||u.mechSpin,shot=u.beamShot
      if(shot)assert.equal(g.queue.filter(job=>job.fn.beamShot===shot).length,pulses)
      step(ticks-6)
      assert.equal(basicDeadline(u),ticks/30,key)
      assert.equal(skillRecoveryStart(u,g.time),0,key)
      assert.equal(g.canTapAttack(e),false,key)
      assert.notEqual(attackTiming(g)?.phase,'tap',key)
      step(1)
      assert.ok(g.canTapAttack(e),key)
      assert.equal(attackTiming(g)?.phase,'tap',key)
      assert.equal(barAction(g,e,true).text,'Queue attack',key)
      g.input.precision={target:e}
      assert.match(precisionHint(g),/Release to queue/,key)
      g.input.precision=null
      if(source==='button')tap()
      else{
        assert.ok(g.tapHero(e,source),key)
        step(1)
      }
      assert.equal(g.input.bufferedAttack?.target,e,key)
      assert.equal(attackTiming(g)?.phase,'queued',key)
      step(3)
      assert.equal(u.attackAt,undefined,key)
      step(1)
      if(spin)assert.equal(spin.count,pulses,key)
      else assert.ok(!g.queue.some(job=>job.fn.beamShot===shot))
      assert.equal(e.hp,baseline.e.hp,key)
      assert.equal(u.attackAt,ticks/30,key)
      assert.equal(u.lastStrike.target,e,key)
      assert.ok(!g.input.bufferedAttack,key)
      step(36)
      assert.equal(u.attackAt,ticks/30,key)
    }
  }
})

test('steering continues through a queued attack and never walks Angela during her beam',()=>{
  for(const [id,ticks] of channels){
    const {g,u,step,tap}=setup(id)
    step(ticks-5)
    g.input.move={x:0,y:1}
    tap()
    step(3)
    if(id===142){
      assert.equal(u.y,50)
      assert.ok(u.face.y>.3)
    }else assert.ok(u.y>50)
    step(1)
    assert.equal(u.attackAt,ticks/30)
  }
})

test('a released tap cannot switch targets, cross lives or survive Stop',()=>{
  for(const [id,ticks] of channels)for(const reason of ['range','life','stop','early']){
    const {g,u,e,step,tap}=setup(id)
    Object.assign(g.heroes[6],{x:51,y:50,revealed:20})
    step(ticks-6)
    if(reason!=='early')step(1)
    tap()
    if(reason==='range')e.x=78
    if(reason==='life')e.life++
    if(reason==='stop')g.stopAttacks()
    step(8)
    assert.equal(u.attackAt,undefined,id+'/'+reason)
  }
})

test('Stop and a broken beam discard a released shot before it can fire early',()=>{
  for(const reason of ['recast','late recast','silence','stun']){
    const {g,u,step,tap,cast}=setup(142)
    step(94)
    tap()
    assert.ok(g.input.bufferedAttack)
    if(reason.endsWith('recast')){
      if(reason==='late recast')step(3)
      cast(2)
      assert.notEqual(attackTiming(g)?.phase,'queued')
    }else u[reason]=g.time+.06
    step(1)
    assert.ok(!(u.beam>g.time))
    assert.ok(!g.input.bufferedAttack)
    step(6)
    assert.equal(u.attackAt,undefined,reason)
  }
})

test('Overcharge spends the slam immediately then returns to the spin timer',()=>{
  const {g,u,e,step,tap,cast}=setup(114)
  step(30)
  cast(0)
  assert.ok(g.canTapAttack(e))
  tap()
  assert.ok(u.mechSpin&&u.mechJump&&!u.slam)
  step(55)
  assert.equal(basicDeadline(u),3.6)
  assert.equal(skillRecoveryStart(u,g.time),0)
  assert.ok(!g.canTapAttack(e))
  step(17)
  tap()
  step(4)
  assert.equal(u.attackAt,3.6)
})

test('Storm and Stress waits for both the dash and Hurricane Hammer before spending the enhancement',()=>{
  for(const dash of [81,87]){
    const {g,u,e,step,cast,tap}=setup(117)
    const due=Math.max(96,dash+12)
    e.x=56
    step(dash)
    cast(0)
    step(due-dash-5)
    assert.ok(u.hammerDash&&u.hurricane)
    assert.ok(g.canTapAttack(e))
    tap()
    step(3)
    assert.ok(u.hammer>g.time)
    assert.equal(u.attackAt,undefined)
    step(1)
    assert.equal(u.attackAt,due/30)
    assert.equal(u.action,'Atk3')
    assert.equal(u.hammer,0)
  }
})

test('Last Hit warns when the final hammer pulse will kill the reserved minion',()=>{
  const {g,u,step,tap}=setup(117)
  step(91)
  const m=g.add(1,'minion',{x:52,y:50},1,0,1)
  m.reward={gold:49,xp:40}
  tap(m,'minion')
  assert.equal(attackTiming(g)?.owner,'minion')
  assert.equal(attackTiming(g)?.risk,'Target falls first')
  assert.ok(m.hp)
  step(4)
  assert.equal(m.hp,0)
  assert.equal(u.attackAt,undefined)
  assert.ok(!g.input.bufferedAttack)
})

test('the projected landing includes steering between a dash and the final hammer pulse',()=>{
  const {g,u,step,cast}=setup(117)
  step(81)
  cast(0)
  step(10)
  g.input.move={x:0,y:1}
  const scene=attackScene(g)
  let center
  hammerFrames(scene,u.team,.2,point=>{center=point})
  step(4)
  assert.ok(Math.abs(center.y-u.y)<1e-6)
  assert.ok(Math.abs(center.x-u.x)<1e-6)
})

test('Starburn reserves a spear strike from the return point without skipping the return',()=>{
  for(const [stacks,action] of [[1,'Spell4_Run'],[2,'Spell5'],[3,'Spell6']]){
    const {g,u,e,step,tap}=setup(538)
    u.stacks=stacks
    e.x=48
    step(36)
    assert.ok(!g.canTapAttack(e))
    step(1)
    assert.ok(u.star.returning&&u.x>51)
    assert.equal(attackTiming(g)?.phase,'tap')
    assert.ok(g.canTapAttack(e))
    g.input.precision={target:e}
    assert.deepEqual(rangePose(g).origin,{x:50,y:50})
    g.input.precision=null
    tap()
    assert.equal(g.input.bufferedAttack?.target,e)
    assert.equal(attackTiming(g)?.phase,'queued')
    const {plan}=targetMarker(g,g.lockedTarget()).sweep
    assert.equal(plan.kind,'spear')
    assert.equal(plan.origin.x,50)
    assert.equal(u.stacks,stacks)
    step(1)
    assert.equal(u.x,50)
    assert.equal(u.star.returnAt,1.3)
    assert.ok(!u.attackAt)
    step(3)
    assert.equal(u.attackAt,1.4)
    assert.equal(u.action,action)
    assert.equal(u.stacks,0)
    assert.ok(g.canRecast(u,2))
  }
})

test('a target outside the return range cannot be queued and Roaring Sun takes priority on landing',()=>{
  const {g,u,e,step,tap}=setup(538)
  step(37)
  e.x=u.x+g.attackReach()-.1
  assert.ok(!g.canTapAttack(e))
  e.x=49
  tap()
  assert.ok(g.input.bufferedAttack)
  assert.ok(requestSkill(g,2,{x:-1,y:0}))
  assert.ok(!g.input.bufferedAttack)
  step(4)
  assert.equal(u.attackAt,undefined)
  assert.equal(u.stacks,2)
})

test('Cloudchaser during the Starburn recast window keeps its own landing time',()=>{
  const {g,u,step,cast}=setup(538)
  step(43)
  cast(1)
  assert.ok(u.star&&u.sweepDash)
  const scene=attackScene(g)
  assert.equal(scene.player.x,u.sweepDash.to.x)
  assert.equal(scene.player.walkFrom,u.sweepDash.end)
  assert.ok(g.canRecast(u,2))
})
