import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {globalImpact} from '../web/global-aim.js'

function setup(id){
  const g=new Match(heroes.find(h=>h.id===id)),p=g.player
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  const slot=id===112?1:2
  Object.assign(p,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(g.input,{shape:shape(p.hero,slot),preview:{x:1,y:0}})
  const [near,far]=g.heroes.slice(5)
  Object.assign(near,{x:57,y:50,hp:5000,max:5000})
  Object.assign(far,{x:80,y:50,hp:5000,max:5000})
  return {g,p,slot,near,far}
}

for(const id of [112,169]){
  test(id+' preview respects sight and cancellation while flight still hits a hidden interceptor',()=>{
    const {g,p,slot,near,far}=setup(id)
    const hidden=new Set([near])
    assert.equal(globalImpact(g,hidden).target,far)
    assert.equal(globalImpact(g,new Set()).target,near)
    near.invulnerable=1
    assert.equal(globalImpact(g,new Set()).target,far)
    near.invulnerable=0
    g.input.cancel=true
    assert.equal(globalImpact(g,hidden),undefined)
    g.input.cancel=false
    hidden.add(far)
    assert.equal(globalImpact(g,hidden),undefined)
    near.hiddenUntil=5
    assert.ok(g.cast(p,slot,g.input.preview))
    for(let i=0;i<8;i++)g.tick(.04)
    assert.ok(near.hp<5000)
    assert.equal(far.hp,5000)
  })
  test(id+' preview matches stationary blast location and radius',()=>{
    const {g,p,slot,near}=setup(id)
    near.x=52
    const hit=globalImpact(g,new Set())
    assert.equal(hit.target,near)
    assert.equal(near.x,52)
    if(id===112)assert.ok(hit.center.x>55)
    assert.ok(g.cast(p,slot,g.input.preview))
    for(let i=0;i<6;i++)g.tick(.04)
    const fx=g.fx.find(f=>f.cannon||f.solar==='sun')
    assert.deepEqual(hit.center,fx.p)
    assert.equal(hit.radius,fx.r)
  })
}
test('aiming through Shroud leaves the blocker untouched and shows the next target',()=>{
  const {g,near,far}=setup(112)
  Object.assign(near,{x:52,shroud:5})
  assert.equal(globalImpact(g,new Set()).target,far)
  assert.equal(near.shroud,5)
  assert.equal(near.x,52)
  near.indomitable=5
  assert.equal(globalImpact(g,new Set()).target,near)
})
