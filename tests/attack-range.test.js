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
    assert.equal(radius,10)
  }
  g.input.aiming=true
  assert.equal(rangePose(g),undefined)
  g.input.aiming=false
  g.player.hp=0
  assert.equal(rangePose(g),undefined)
})

test('attack and attack-move previews track hero-specific reach, including expiry',()=>{
  for(const [id,buff,reach] of [
    [169,{daybreakUntil:21},11.25],[166,{charge:21},7],[167,{empowered:21},7],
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
