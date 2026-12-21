import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {rangePose} from '../web/attack-range.js'

function setup(id){
  const g=new Match(heroes.find(h=>h.id===id))
  g.time=20
  g.input.attack=true
  return g
}

test('the facing highlight points along the hero, even while dragging toward another target',()=>{
  const g=setup(169)
  g.input.attack=false
  assert.equal(rangePose(g),undefined)
  g.input.precision={pending:true}
  assert.equal(rangePose(g),undefined)
  g.input.precision={x:12,y:0}
  for(const [x,y] of [[1,0],[0,1],[-1,0],[0,-1],[.6,-.8]]){
    g.player.face={x,y}
    const {angle,radius}=rangePose(g)
    assert.ok(Math.abs(Math.sin(angle)-x)<1e-6&&Math.abs(-Math.cos(angle)-y)<1e-6)
    assert.equal(radius,8.25)
  }
  g.input.aiming=true
  assert.equal(rangePose(g),undefined)
  g.input.aiming=false
  g.player.hp=0
  assert.equal(rangePose(g),undefined)
})

test('attack and attack-move previews track hero-specific reach, including expiry',()=>{
  for(const [id,buff,reach] of [
    [169,{daybreakUntil:21},9.5],[166,{charge:21},7],[167,{empowered:21},7],
    [193,{empowered:21},7],[538,{stacks:3,willUntil:21},12],[112,{hits:4},undefined]
  ]){
    const g=setup(id),u=g.player
    Object.assign(u,buff)
    const radius=rangePose(g).radius
    assert.ok(radius>u.range)
    if(reach)assert.equal(radius,reach)
    g.input.attack=false
    g.input.movePreview=g.attackMoveScan()
    assert.equal(rangePose(g).radius,radius)
    g.time=22
    u.hits=0
    g.input.movePreview=g.attackMoveScan()
    assert.equal(rangePose(g).radius,u.range)
  }
})

test('basic attack, held attack preview and attack-move share the published ranged boundaries',()=>{
  for(const [range,ids] of [[6.5,[106,109,110,142,152,184,118]],[8.25,[112,169,174]]]){
    for(const id of ids){
      const g=setup(id),u=g.player,e=g.heroes[5]
      Object.assign(u,{x:50,y:50})
      Object.assign(e,{x:50+range+.01,y:50,revealed:30})
      g.input.hover=e
      assert.equal(rangePose(g).radius,range,u.hero.name)
      assert.equal(g.attackTarget(),null,u.hero.name)
      assert.equal(g.attackMoveScan().target,null,u.hero.name)
      e.x=50+range
      assert.ok(g.attackTarget()===e,u.hero.name)
      assert.ok(g.attackMoveScan().target===e,u.hero.name)
      g.playerActions(1/30)
      assert.equal(u.attackAt,g.time,u.hero.name)
    }
  }
})

test('a marksman can attack an outer tower from safety only with extra reach',()=>{
  const g=setup(169),u=g.player
  const tower=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
  assert.ok(g.defenses.filter(d=>d.kind==='tower').every(d=>d.range===8.9))
  Object.assign(u,{x:tower.x-9,y:tower.y})
  assert.equal(g.auxiliaryTarget('tower'),null)
  g.defend(tower)
  assert.ok(!tower.focus)
  u.daybreakUntil=g.time+5
  assert.ok(g.auxiliaryTarget('tower')===tower)
  u.daybreakUntil=g.time
  u.x=tower.x-8.89
  g.defend(tower)
  assert.ok(tower.focus===u)
  assert.equal(g.auxiliaryTarget('tower'),null)
  u.x=tower.x-8.25
  assert.ok(g.auxiliaryTarget('tower')===tower)
  u.x=tower.x-8.91
  g.defend(tower)
  assert.equal(tower.focus,null)
})
