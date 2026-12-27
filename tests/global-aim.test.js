import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {globalImpact,globalGuide,aimWindow} from '../web/global-aim.js'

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
  test(id+' checks immunity on the contact tick even with movement prediction disabled',()=>{
    for(const phase of ['before','edge','inside','after','hidden']){
      const {g,p,slot,near,far}=setup(id)
      g.settings.leadAim=false
      const hidden=new Set(g.heroes.slice(7))
      const guide=()=>globalGuide(g,hidden)
      p.stun=.3
      const front=guide().hit.at
      near.invulnerable=phase==='after'?front+.5:phase==='inside'?front+1/30:phase==='edge'?front:front-.12
      if(phase==='hidden')hidden.add(near)
      const {hit,trails}=guide()
      assert.equal(trails,undefined)
      const bypass=phase==='after'||phase==='hidden'
      assert.ok(hit.target===(bypass?far:near),phase)
      if(phase==='hidden')continue
      const hp=hit.target.hp
      assert.ok(requestSkill(g,slot,g.input.preview))
      for(let n=0;n<100&&hit.target.hp===hp;n++)g.tick(1/30)
      assert.equal(g.time,hit.at,phase)
      assert.ok(Math.abs(hit.target.hp-hit.forecast.remaining)<1e-6)
    }
  })

  test(id+' aim camera follows the ray, respects the first contact and closes on loss of vision',()=>{
    const {g,near,far}=setup(id)
    const hidden=new Set(g.heroes.slice(7))
    const view=()=>aimWindow(g,hidden,globalImpact(g,hidden),e=>e.x<70)
    assert.equal(view(),undefined)
    hidden.add(near)
    assert.equal(view().target,far)
    far.y+=4
    assert.equal(globalImpact(g,hidden),undefined)
    assert.deepEqual([view().x,view().y],[80,50])
    hidden.add(far)
    assert.equal(view(),undefined)
    hidden.delete(far)
    far.y+=3
    assert.equal(view(),undefined)
    Object.assign(far,{x:80,y:20})
    g.input.preview={x:9,y:-9}
    assert.equal(view().target,far)
    const offset=id===112?1.5/Math.sqrt(2):0
    assert.ok(Math.abs(view().x-80+offset)+Math.abs(view().y-20-offset)<.001)
    g.input.preview={x:-1,y:1}
    assert.equal(view(),undefined)
  })
  test(id+' aim camera requires an active, valid global shot',()=>{
    const {g,p,near}=setup(id)
    const hidden=new Set([near])
    const view=()=>aimWindow(g,hidden,globalImpact(g,hidden),()=>false)
    assert.ok(view())
    for(const [obj,key,value] of [[p,'hp',0],[g,'winner',0],[g.settings,'aimInset',false],
      [g.input,'shape',shape(p.hero,0)],[g.input,'cancel',true],[g.input,'castError','Blocked'],
      [g.input,'preview',null],[g.input,'preview',{x:0,y:0}]]){
      const old=obj[key]
      obj[key]=value
      assert.equal(view(),undefined,key)
      obj[key]=old
    }
  })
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
    for(let i=0;i<(id===169?9:6);i++)g.tick(1/30)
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
    if(id===112)assert.ok(hit.center.x>54&&hit.center.x<=54.5)
    assert.ok(g.cast(p,slot,g.input.preview))
    for(let i=0;i<(id===169?9:6);i++)g.tick(1/30)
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

test('phoenix preview and flight share the square front and the splash boundary',()=>{
  const {g,p,slot,near,far}=setup(169)
  near.y=51.7501
  assert.equal(globalImpact(g,new Set()).target,far)
  near.y=51.75
  const spec=globalImpact(g,new Set())
  assert.equal(spec.target,near)
  assert.equal(spec.distance,5.25)
  assert.equal(spec.radius,3.5)
  assert.equal(g.input.shape.width,1.75)
  const edge=g.add(1,'minion',{x:near.x,y:near.y+3.5},2000,0,0)
  const miss=g.add(1,'minion',{x:near.x,y:near.y+3.501},2000,0,0)
  g.cast(p,slot,g.input.preview)
  for(let i=0;i<17;i++)g.tick(1/30)
  assert.equal(near.hp,5000)
  g.tick(1/30)
  assert.equal(near.hp,4200)
  assert.equal(edge.hp,1200)
  assert.equal(miss.hp,2000)
})

test('the field and minimap share a full path to a visible interception or terrain edge',()=>{
  for(const id of [169,112]){
    const {g,p,near,far}=setup(id)
    const hidden=new Set([near,...g.heroes.slice(7)])
    p.x=20
    const hit=globalGuide(g,hidden)
    assert.equal(hit.hit.target,far)
    assert.equal(hit.distance,id===169?58.25:57.5)
    assert.equal(hit.distance,hit.hit.distance)
    hidden.add(far)
    const miss=globalGuide(g,hidden)
    assert.equal(miss.hit,undefined)
    assert.equal(miss.distance,80)
    g.input.preview={x:-9,y:0}
    assert.equal(globalGuide(g,hidden).distance,20)
    g.input.preview={x:3,y:-4}
    const ray=globalGuide(g,hidden)
    assert.deepEqual([ray.dx,ray.dy,ray.distance],[.6,-.8,62.5])
    g.input.cancel=true
    assert.equal(globalGuide(g,hidden),undefined)
  }
})
