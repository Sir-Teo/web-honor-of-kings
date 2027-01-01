import test from 'node:test'
import assert from 'node:assert/strict'
import {barAction} from '../web/bar-picker.js'
import {precisionHint} from '../web/precision.js'
import {attackTiming} from '../web/attack-timing.js'
import {targetMarker} from '../web/target-rings.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {tempestGuide} from '../web/kaizer.js'
import {rangePose} from '../web/attack-range.js'
import {staffGuide} from '../web/wukong.js'
import {attackScene,bufferedCast} from '../web/attack-landing.js'

function dash(id,x,init={}){
  const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false,advanced:true,tapHealthBars:true})
  const u=g.player,e=g.heroes[5]
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[6,6,3]},init)
  Object.assign(e,{x,y:50,max:20000,hp:20000,revealed:5})
  assert.ok(g.cast(u,id===193?1:0,{x:1,y:0}))
  const ticks=id===193?18:6
  function step(n){while(n-->0)g.tick(1/30)}
  function tap(mode='basic',hover=e){
    Object.assign(g.input,{attack:true,attackPressed:true,attackMode:mode,tapReleased:true,hover})
    step(1)
    Object.assign(g.input,{attack:false,attackMode:null,hover:null})
  }
  step(ticks-6)
  return {g,u,e,step,tap,ticks}
}

for(const [id,x,landing] of [[193,57.65,54],[537,59.9,53.52],[537,56.8,53.52]]){
  const kind=id===193?'arc':x>58?'thunder':'punch'
  test(kind+' targeting, range and queue agree on the dash endpoint',()=>{
    for(const source of ['button','portrait','bar']){
      const {g,u,e,step,tap,ticks}=dash(id,x)
      assert.equal(g.canTapAttack(e),false)
      step(1)
      assert.equal(attackTiming(g)?.phase,'tap')
      assert.ok(g.canTapAttack(e))
      assert.match(barAction(g,e,true).text,/Queue/)
      g.input.precision={target:e}
      assert.match(precisionHint(g),/Release to queue/)
      assert.deepEqual(rangePose(g).origin,{x:landing,y:50})
      g.input.precision=null
      if(source==='button')tap()
      else{
        assert.ok(g.tapHero(e,source))
        step(1)
      }
      assert.equal(g.input.bufferedAttack?.target,e)
      assert.equal(attackTiming(g).phase,'queued')
      const {plan}=targetMarker(g,g.lockedTarget()).sweep
      assert.equal(plan.kind,kind)
      const guide=id===193&&tempestGuide(g)
      if(guide){
        assert.equal(guide.target,e)
        assert.equal(guide.origin.x,landing)
        assert.deepEqual(guide.landing,plan.origin)
      }else assert.equal(plan.origin.x,landing)
      step(3)
      assert.equal(u.attackAt,undefined)
      step(1)
      assert.equal(u.attackAt,ticks/30)
      assert.equal(attackTiming(g).phase,'windup')
      assert.ok(!g.input.bufferedAttack&&!bufferedCast(u))
      assert.equal(u.lastStrike.target,e)
      if(id===193){
        assert.deepEqual(u.tempestDash.to,guide.landing)
        tap()
        assert.ok(!g.input.bufferedAttack)
      }else{
        assert.equal(u.thunderWindup.melee,kind==='punch')
        assert.ok(u.thunderWindup.enhanced)
      }
      step(24)
      assert.ok(e.hp<e.max)
      assert.equal(u.attackAt,ticks/30)
    }
  })
}

test('the armored stop distance and Legacy reach use the buff at windup',()=>{
  for(const active of [false,true]){
    const {g,u,e,step,tap}=dash(193,56.5,{armorUntil:active?2:.6})
    step(1)
    tap()
    const guide=tempestGuide(g)
    assert.equal(guide.target,e)
    assert.equal(guide.landing.x===e.x-1,!active)
    step(4)
    assert.deepEqual(u.tempestDash.to,guide.landing)
    const d=dash(537,61,{legacyUntil:active?2:.2})
    d.step(1)
    d.g.input.attack=true
    assert.equal(rangePose(d.g).radius,active?8:6.5)
    assert.equal(d.u.range,8)
    d.g.input.attack=false
    assert.equal(d.g.canTapAttack(d.e),active)
    d.tap()
    assert.equal(!!d.g.input.bufferedAttack,active)
    d.step(4)
    assert.equal(!!d.u.thunderWindup,active)
  }
})

test('Blade Tempest saves an empty tap direction even if another target enters range',()=>{
  const {g,u,e,step,tap}=dash(193,68)
  step(1)
  g.input.move={x:0,y:1}
  tap('basic',null)
  assert.deepEqual(g.input.bufferedAttack?.dash,{x:0,y:1})
  g.input.move={x:-1,y:0}
  e.x=55
  const guide=tempestGuide(g)
  assert.ok(!guide.target)
  assert.equal(guide.landing.x,54)
  assert.ok(guide.landing.y>53)
  step(4)
  assert.equal(u.action,'Spell2_1')
  assert.ok(!u.tempestDash.shot)
  assert.deepEqual(u.tempestDash.to,guide.landing)
})

test('a lost dash tap cannot resume, switch targets or become an empty lunge',()=>{
  for(const id of [193,537])for(const reason of ['stun','life','range','hidden','unlock']){
    const {g,u,e,step,tap}=dash(id,id===537?59.9:57.65)
    step(1)
    if(reason==='unlock')assert.ok(g.lockHero(e))
    tap()
    assert.equal(g.input.bufferedAttack?.target,e)
    if(reason==='stun')u.stun=g.time+.1
    if(reason==='life')e.life++
    if(reason==='range')e.x=66
    if(reason==='hidden')Object.assign(e,{revealed:0,hiddenUntil:1})
    if(reason==='unlock')g.lockHero(null)
    step(1)
    assert.ok(!g.input.bufferedAttack,reason)
    Object.assign(e,{x:55,hiddenUntil:0})
    Object.assign(g.heroes[6],{x:56,y:50})
    step(8)
    assert.equal(u.attackAt,undefined,reason)
  }
})

test('a lock behind the dash cannot be cleared early by the projected endpoint',()=>{
  for(const id of [193,537]){
    const {g,u,e,step,tap}=dash(id,id===193?37.6:36.9)
    step(1)
    assert.ok(g.lockHero(e))
    assert.ok(!g.canTapAttack(e))
    tap()
    assert.equal(g.lockedTarget(),e)
    assert.ok(!g.input.bufferedAttack)
    step(4)
    assert.equal(u.attackAt,undefined)
  }
})

function advance(block){
  const g=new Match(heroes.find(h=>h.id===167),{advanced:true,tapHealthBars:true,autoAttack:false})
  const u=g.player,e=g.heroes[5]
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50,ranks:[6,6,3]})
  Object.assign(e,{x:57.2,y:50,revealed:5,max:30000,hp:30000})
  const soldier=block&&g.add(1,'minion',{x:block,y:50},10000,0,0)
  assert.ok(g.cast(u,1,{x:1,y:0}))
  function step(n){while(n-->0)g.tick(1/30)}
  function press(){
    Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'basic',tapReleased:true,hover:e})
    step(1)
    Object.assign(g.input,{attack:false,attackMode:null,hover:null})
  }
  return {g,u,e,soldier,step,press}
}

test('Furious Advance uses the free landing or first airborne step to reserve the empowered staff',()=>{
  for(const [block,ticks] of [[0,8],[55,7],[54.5,6]])for(const source of ['button','bar','portrait']){
    const {g,u,e,step,press}=advance(block)
    const key=block+'/'+source
    step(ticks-6)
    assert.ok(!g.canTapAttack(e),key)
    step(1)
    assert.ok(e.x-u.x>5)
    assert.ok(g.canTapAttack(e),key)
    assert.equal(attackTiming(g)?.phase,'tap',key)
    assert.match(barAction(g,e,true).text,/Queue/)
    g.input.hover=e
    const guide=staffGuide(g),origin=guide.origin
    assert.equal(guide.target,e,key)
    assert.equal(origin.x,attackScene(g).player.x,key)
    if(!block)assert.equal(origin.x,54)
    g.input.precision={target:e}
    assert.deepEqual(rangePose(g).origin,origin)
    assert.match(precisionHint(g),/Release to queue/)
    g.input.precision=null
    if(source==='button')press()
    else{
      assert.ok(g.tapHero(e,source))
      step(1)
    }
    assert.equal(g.input.bufferedAttack?.target,e,key)
    assert.equal(attackTiming(g)?.phase,'queued',key)
    step(3)
    assert.equal(u.attackAt,undefined)
    step(1)
    assert.equal(u.attackAt,ticks/30,key)
    assert.equal(u.lastStrike.target,e,key)
    assert.equal(!!u.double,!!block)
    assert.ok(!u.leap&&!u.empowered)
    assert.equal(attackTiming(g)?.phase,'windup')
    assert.ok(!g.canTapAttack(e))
    assert.ok(Math.abs(u.staffDash.from.x-origin.x)<1e-7,key)
    assert.deepEqual(u.staffDash.to,guide.landing)
    step(22)
    assert.ok(e.hp<e.max)
    assert.equal(u.attackAt,ticks/30)
  }
})

test('a new interception cancels a released staff tap outside reach without switching targets',()=>{
  const {g,u,e,step,press}=advance()
  e.x=58.8
  step(3)
  press()
  assert.equal(g.input.bufferedAttack?.target,e)
  const soldier=g.add(1,'minion',{x:54,y:50},10000,0,0)
  step(1)
  assert.ok(!g.input.bufferedAttack)
  step(7)
  assert.equal(u.attackAt,undefined)
  assert.ok(soldier.hp<soldier.max&&u.leap&&u.empowered>g.time)
})

test('a hidden blocker cannot change the staff guide before contact',()=>{
  const {g,u,e,soldier,step,press}=advance(54.5)
  e.x=58.8
  const visible=g.concealed.bind(g)
  g.concealed=(v,...args)=>v===soldier||visible(v,...args)
  step(3)
  const guide=staffGuide(g)
  assert.equal(guide.target,e)
  assert.equal(guide.origin.x,54)
  press()
  assert.equal(g.input.bufferedAttack?.target,e)
  step(2)
  assert.ok(u.leap&&!g.input.bufferedAttack)
  assert.equal(u.attackAt,undefined)
})
