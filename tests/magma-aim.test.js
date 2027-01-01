import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {castAreas} from '../web/ground-aim.js'
import {skillRing} from '../web/skill-indicators.js'
import {requestSkill,cancelCastRequest} from '../web/skill-buffer.js'
import {magmaGuide,magmaPreview} from '../web/magma-aim.js'
import {lianPoActions} from '../web/assets/lian-po-actions.js'

const east={x:1,y:0},west={x:-1,y:0}
function setup(){
  const g=new Match(heroes.find(h=>h.id===105),{leadAim:true,autoAttack:false})
  const u=g.player,e=g.heroes[5]
  g.bot=g.defend=()=>{}
  g.time=30
  g.wave=Infinity
  Object.assign(u,{x:50,y:48,ranks:[1,1,1],nextShop:100})
  Object.assign(e,{x:57,y:50.2,hp:5000,max:5000,shield:0,revealed:100,hero:heroes[1],baseDefense:null,bonus:{}})
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const hold=()=>Object.assign(g.input,{shape:shape(u.hero,1),preview:east})
  const release=()=>{
    g.input.preview=null
    assert.ok(requestSkill(g,1))
  }
  const guide=(hidden=new Set())=>magmaGuide(g,hidden,magmaPreview(g))
  return {g,u,e,step,hold,release,guide}
}

test('the three exported radii follow the same landing through a hold, queue, wall and return dash',()=>{
  for(const [x,y] of [[50,48],[43,41],[46,41]]){
    const {g,u,step,hold,release,guide}=setup()
    Object.assign(u,{x,y})
    assert.ok(g.cast(u,0,east))
    const point={...u.sweepDash.to}
    hold()
    for(let i=0;i<12;i++){
      if(i===3)release()
      const ring=skillRing(g),areas=castAreas(g)
      assert.deepEqual([ring.radius,...areas.map(a=>a.radius).reverse()],lianPoActions.magma.radii.map(d=>d/1000))
      assert.deepEqual(ring.origin,point)
      for(const area of areas)assert.deepEqual(area.point,point)
      assert.equal(magmaPreview(g).ticks,12-i)
      step()
    }
    assert.equal(u.magma.x,point.x)
    assert.equal(u.magma.y,point.y)
    assert.equal(guide().hint,'Slam · 1.0s')
    assert.equal(castAreas(g),undefined)
    if(y===48){
      assert.equal(u.cd[0],0)
      assert.ok(g.cast(u,0,west))
      step(12)
      assert.equal(u.x,x)
      assert.equal(u.magma.x,55)
      assert.equal(guide().hint,'Slam · 0.6s')
      step(18)
      assert.equal(guide(),undefined)
    }
  }
})

test('the reset is checked at release, the multiplier at detonation',()=>{
  for(const [d,label,scale] of [[1.6,'Center · ≈2×',2],[1.61,'Middle · ≈1.5×',1.5],
    [3.3,'Middle · ≈1.5×',1.5],[3.31,'Edge · 1×',1],[5,'Edge · 1×',1],[5.01,undefined,0]]){
    const {g,u,e,hold,guide,release,step}=setup()
    Object.assign(e,{x:u.x+d,y:u.y})
    u.cd[0]=38
    hold()
    assert.equal(guide().hint,scale?'Ram resets':'No visible reset')
    assert.equal(guide().contacts[0]?.label,label)
    assert.equal(u.cd[0],38)
    release()
    assert.equal(u.cd[0],scale?0:38)
    step(29)
    assert.equal(e.hp,5000)
    assert.equal(guide().hint,'Slam · 0.03s')
    step()
    assert.equal(e.hp,5000-({0:0,1:325,1.5:487,2:649})[scale])
  }
})

test('only visible, surviving targets advertise a reset and a canceled queue leaves no rings',()=>{
  const {g,u,e,hold,guide,release,step}=setup()
  g.cast(u,0,east)
  hold()
  assert.equal(guide().hint,'Ram resets')
  const hidden=guide(new Set([e]))
  assert.equal(hidden.hint,'No visible reset')
  assert.equal(hidden.contacts.length,0)
  assert.ok(!hidden.description.includes(e.hero.name))
  e.x=75
  const m=Object.assign(g.add(1,'minion',{x:53,y:48},30,0,1),{speed:0,lane:1})
  assert.equal(guide().hint,'No visible reset')
  m.hp=m.max=1000
  assert.equal(guide().hint,'Ram resets')
  assert.equal(u.sweepDash.seen.size,0)
  assert.equal(m.hp,1000)
  release()
  assert.ok(cancelCastRequest(g,g.input.bufferedSkill))
  assert.equal(guide(),undefined)
  assert.equal(skillRing(g),undefined)
  assert.equal(castAreas(g),undefined)
  step(12)
  assert.ok(!u.magma&&u.cd[0]>g.time)
})

test('a moving target can leave after the reset or walk in after the reset check',()=>{
  for(const approaching of [false,true]){
    const {g,u,e,guide,hold,step,release}=setup()
    u.cd[0]=38
    const direction=approaching?west:east
    Object.assign(e,{x:approaching?56:54,y:48,speed:4})
    e.observed={at:g.time,x:e.x,y:e.y,life:e.life,dx:direction.x,dy:0,speed:4}
    g.bot=(v,dt)=>{if(v===e)g.walk(v,direction,dt)}
    hold()
    const predicted=guide()
    assert.equal(predicted.hint,approaching?'No visible reset':'Ram resets')
    assert.equal(predicted.contacts.length,Number(approaching))
    assert.equal(predicted.trails[0].inside,approaching)
    release()
    step(16)
    const later=guide()
    step(13)
    assert.ok(Math.abs(predicted.trails[0].p.x-e.x)<.001)
    if(approaching)assert.ok(Math.abs(later.trails[0].p.x-e.x)<.001)
    step()
    assert.equal(e.hp<5000,approaching)
    assert.equal(u.cd[0]===0,!approaching)
  }
})

test('a silence permits walking before the first legal skill tick',()=>{
  const {g,u,hold,release,step}=setup()
  u.silence=30.3
  g.input.move=east
  hold()
  const plan=magmaPreview(g)
  assert.equal(plan.ticks,9)
  assert.ok(plan.origin.x>u.x)
  release()
  step(9)
  assert.equal(u.magma.x,plan.origin.x)
})

if(process.env.MAGMA_SWEEP==='1')test('every release tick follows the landing across open ground and walls',()=>{
  for(const [x,y] of [[50,48],[43,41],[46,41],[51,43],[36,55]]){
    for(let i=0;i<8;i++)for(let frame=0;frame<12;frame++){
      const {g,u,e,step,hold,release}=setup()
      Object.assign(u,{x,y})
      e.x=80
      const heading={x:Math.cos(i*Math.PI/4),y:Math.sin(i*Math.PI/4)}
      assert.ok(g.cast(u,0,heading))
      step(frame)
      hold()
      const origin=skillRing(g).origin,zones=castAreas(g)
      release()
      assert.deepEqual(castAreas(g),zones)
      step(12-frame)
      assert.equal(u.magma.x,origin.x)
      assert.equal(u.magma.y,origin.y)
    }
  }
})
