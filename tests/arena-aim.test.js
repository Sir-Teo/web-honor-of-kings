import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {arenaGuide} from '../web/arena-aim.js'
import {castAreas} from '../web/ground-aim.js'
import {flashLanding} from '../web/common.js'
import {rideNimbus} from '../web/wukong.js'
import {shape} from '../web/aim.js'

const east={x:1,y:0},west={x:-1,y:0}
const close=(a,b)=>assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-7)
function scene(x=50,y=50){
  const g=new Match(heroes.find(h=>h.id===123),{leadAim:true,autoAttack:false})
  const u=g.player,e=g.heroes.find(h=>h.hero.id===167)
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.time=30
  Object.assign(u,{x:45,y:50,ranks:[1,1,1],nextShop:99,common:'flash'})
  Object.assign(e,{x,y,hp:5000,max:5000,revealed:99,nextShop:99})
  const guide=(hidden=new Set(),blink)=>arenaGuide(g,hidden,blink)
  const step=n=>{while(n-->0)g.tick(1/30)}
  function launch(){
    assert.ok(g.cast(u,2,{...east,distance:5}))
    assert.equal(guide(),undefined)
    step(45)
  }
  function run(dir=west){
    e.observed={x:e.x,y:e.y,at:g.time,speed:g.walkSpeed(e,dir),life:e.life,dx:dir.x,dy:dir.y}
    g.bot=(h,dt)=>{if(h===e)g.walk(e,dir,dt)}
  }
  return {g,u,e,guide,step,launch,run}
}

test('the sweep countdown starts on landing and preserves the cast bonus and visible shield',()=>{
  const {u,e,guide,step,launch}=scene()
  u.bonus={attack:100}
  launch()
  assert.ok(e.launchedUntil>32.1)
  u.bonus.attack=0
  Object.assign(e,{shield:300,shieldUntil:33,immune:33})
  const initial=guide(),hit=initial.contacts.get(e)
  assert.equal(initial.hint,'Sweep in 0.6s')
  assert.equal(hit.at,32.1)
  assert.equal(hit.absorbed,300)
  assert.equal(hit.label,'−590 HP')
  assert.equal(e.shield,300)
  step(17)
  assert.equal(guide().hint,'Sweep in 0.03s')
  step(1)
  assert.equal(e.hp,hit.remaining)
  assert.equal(e.shield,0)
  assert.ok(u.enchant>32.1)
  assert.equal(guide(),undefined)
})

test('an earlier rim hit spends a shield and slows the crossing before the moving sweep',()=>{
  const {e,guide,launch,run,step}=scene(55.4)
  launch()
  Object.assign(e,{shield:200,shieldUntil:33})
  run()
  const view=guide(),hit=view.contacts.get(e)
  assert.deepEqual(hit.events.map(v=>v.hit.at),[31.6,32.1])
  assert.equal(hit.label,'2 hits · −600 HP')
  assert.equal(hit.absorbed,200)
  assert.equal(e.shield,200)
  assert.ok(!e.halberdSlow)
  step(3)
  assert.equal(e.shield,50)
  assert.equal(guide().contacts.get(e).label,'−600 HP')
  step(14)
  close(e,view.trails[0].p)
  step(1)
  assert.equal(e.hp,hit.remaining)
})

test('on a tie, the sweep enchants both hits before the arena scan',()=>{
  const {e,guide,launch,run,step}=scene(44.8,55.2)
  launch()
  e.immune=33
  run({x:Math.SQRT1_2,y:-Math.SQRT1_2})
  const hit=guide().contacts.get(e)
  assert.deepEqual(hit.events.map(v=>[v.hit.at,v.damage]),[[32.1,650],[32.1,150]])
  step(17)
  assert.equal(e.hp,5000)
  step(1)
  assert.equal(e.hp,hit.remaining)
})

test('an incoming Nimbus stops at rim contact even with walking lead off',()=>{
  const {g,e,guide,launch,step}=scene(43,57)
  g.settings.leadAim=false
  launch()
  e.recall=g.time+6
  assert.ok(rideNimbus(e,g.time-.65))
  const flight=structuredClone(e.nimbus)
  const hidden=guide(new Set([e]))
  assert.equal(hidden.contacts.size,0)
  assert.equal(hidden.trails.length,0)
  assert.ok(!hidden.description.includes(e.hero.name))
  const view=guide(),hit=view.contacts.get(e)
  assert.equal(hit.count,2)
  assert.deepEqual(e.nimbus,flight)
  step(17)
  assert.ok(!e.nimbus)
  close(e,view.trails[0].p)
  step(1)
  assert.equal(e.hp,hit.remaining)
})

test('Flash and walk use one shared sweep center and leave the arena in place',()=>{
  const {g,u,e,guide,step,launch}=scene(59.45)
  launch()
  assert.equal(guide().contacts.size,0)
  Object.assign(g.input,{shape:shape(u.hero,3,'flash'),preview:east})
  const landing=flashLanding(u,east)
  assert.equal(guide(new Set(),landing).contacts.size,0)
  g.input.move=east
  const view=guide(new Set(),landing)
  const [circle]=castAreas(g,undefined,null,null,null,null,null,view.plan)
  assert.equal(view.plan.slot,3)
  assert.equal(view.plan.point,circle.point)
  g.input.preview=null
  assert.ok(g.useCommon(u,east))
  assert.equal(guide().plan.slot,2)
  step(17)
  close(u,circle.point)
  step(1)
  assert.equal(e.hp,view.contacts.get(e).remaining)
  assert.deepEqual(u.arena.center,{x:50,y:50})
})

test('Shroud, recall, competing gestures and defeat clear the sweep projection',()=>{
  for(const mode of ['shroud','recall','invulnerable','cancel','aiming','bufferedSkill','replay','botPlayer','defeat']){
    const {g,u,e,guide,launch}=scene()
    launch()
    if(['shroud','recall','invulnerable'].includes(mode)){
      e[mode]=mode==='recall'?31.8:33
      assert.equal(guide().contacts.size,0,mode)
      if(mode==='shroud')assert.equal(e.shroud,33)
    }else{
      if(mode==='defeat')g.hurt(e,u,1e6,false,true)
      else if(mode==='botPlayer'||mode==='replay')g[mode]=true
      else g.input[mode]=true
      assert.equal(guide(),undefined,mode)
    }
  }
})

test('a moving target blocked by Shroud has no false hit trail and a second visible target keeps its label',()=>{
  const {g,e,guide,launch,run,step}=scene(44.8,55.2)
  const other=g.heroes.find(v=>v.team&&v!==e)
  Object.assign(other,{x:49,y:50,hp:5000,max:5000,nextShop:99,revealed:99})
  launch()
  run({x:Math.SQRT1_2,y:-Math.SQRT1_2})
  const both=guide()
  assert.match(both.hint,/2 heroes/)
  e.shroud=33
  const one=guide()
  assert.equal(one.contacts.size,1)
  assert.equal(one.trails.length,0)
  assert.equal(e.shroud,33)
  step(18)
  assert.equal(other.hp,one.contacts.get(other).remaining)
  assert.equal(e.hp,e.max)
})

test('an early rim can consume Shroud before the sweep spends the new shield',()=>{
  const {e,guide,launch,run,step}=scene(55.4)
  launch()
  run()
  e.shroud=33
  const hit=guide().contacts.get(e)
  assert.equal(hit.events[0].blocked,'Shroud')
  assert.equal(hit.count,1)
  assert.equal(e.shroud,33)
  step(18)
  assert.equal(e.hp,hit.remaining)
})

test('a released flick shifts the sweep by one step only when it precedes contact',()=>{
  for(const [x,left,hit] of [[55.4,9,true],[55.45,9,false],[55.4,2,true],[55.4,1,false]]){
    const {g,u,e,guide,step,launch}=scene(x)
    launch()
    step(18-left)
    assert.ok(!guide().contacts.has(e))
    const before=[u.x,u.y,u.runDistance,g.seed]
    g.input.flick=east
    const preview=guide()
    assert.equal(preview.contacts.has(e),hit)
    assert.deepEqual(guide().plan.point,preview.plan.point)
    const [zone]=castAreas(g)??[]
    if(left>1)close(zone.point,preview.plan.point)
    else assert.ok(!zone)
    assert.deepEqual([u.x,u.y,u.runDistance,g.seed],before)
    g.input.flick=undefined
    g.input.move=east
    step(1)
    g.input.move={x:0,y:0}
    if(left>1)close(u,preview.plan.point)
    step(left-1)
    assert.equal(e.hp,hit?preview.contacts.get(e).remaining:5000)
  }
})

test('a visible Tempest crossing the arena rim contributes both damage and its final sweep position',()=>{
  for(const lead of [false,true]){
    const {g,e,guide,launch,step}=scene(56.6,50)
    g.settings.leadAim=lead
    Object.assign(e,g.makeHero(heroes.find(h=>h.id===193),1,0),
      {x:56.6,y:50,ranks:[1,1,1],hp:5000,max:5000,nextShop:99,revealed:99})
    launch()
    assert.ok(g.cast(e,1,west))
    const view=guide(),hit=view.contacts.get(e)
    assert.equal(hit.count,2)
    assert.equal(guide(new Set([e])).trails.length,0)
    step(18)
    close(e,view.trails[0].p)
    assert.equal(e.hp,hit.remaining)
  }
})

test('a visible opposing leap can dodge the arena sweep or land on its final rim scan',()=>{
  for(const airborne of [false,true]){
    const {g,u,e,guide,step}=scene()
    Object.assign(e,g.makeHero(heroes.find(h=>h.id===123),1,0),
      {x:airborne?53:60,y:50,ranks:[1,1,1],hp:5000,max:5000,revealed:99,nextShop:99})
    assert.ok(g.cast(u,2,{...east,distance:5}))
    const age=airborne?44:18
    step(age)
    assert.ok(g.cast(e,2,{...west,distance:airborne?2:7}))
    step(45-age)
    const view=guide(),hit=view.contacts.get(e)
    assert.equal(!!hit,!airborne)
    if(hit){
      assert.match(hit.label,/^Landing · /)
      assert.equal(hit.count,2)
      assert.deepEqual(hit.landing,e.halberd.to)
    }else assert.equal(view.hint,'Lu Bu dodges')
    assert.ok(!guide(new Set([e])).description.includes('Lu Bu'))
    step(18)
    assert.equal(e.hp,hit?.remaining??e.max)
  }
})
