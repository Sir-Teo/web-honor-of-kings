import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {defenseLight} from '../web/structures.js'

test('defense charge follows the next release and cancels if the target leaves',()=>{
  const d={hp:1,x:0,y:0,range:10,next:2,focus:{hp:1,x:8,y:0}}
  assert.equal(defenseLight(d,1),0)
  assert.ok(defenseLight(d,1.95)>defenseLight(d,1.8))
  d.focus.x=11
  assert.equal(defenseLight(d,1.95),0)
  d.focus.x=8
  d.stun=2.2
  assert.equal(defenseLight(d,1.95),0)
  d.attackAt=2.3
  assert.equal(defenseLight(d,2.3),1)
  assert.equal(defenseLight(d,2.5),0)
  d.hp=0
  assert.equal(defenseLight(d,2.3),0)
})

for(const kind of ['tower','base'])test(kind+' flashes on contact only if a shot lands',()=>{
  for(const blocked of [true,false]){
    const g=new Match(heroes[0]),v=g.player,d=g.defenses.find(u=>u.kind===kind&&u.team===1)
    g.bot=g.defend=()=>{}
    Object.assign(v,{x:d.x-3,y:d.y,invulnerable:blocked?1:0})
    g.attack(d,v)
    assert.equal(defenseLight(d,g.time),1)
    const hits=()=>g.fx.filter(f=>f.kind==='defenseImpact')
    g.tick(.05)
    assert.equal(hits().length,0)
    g.tick(.07)
    assert.equal(hits().length,blocked?0:1)
    if(!blocked){
      assert.equal(hits()[0].team,1)
      assert.equal(hits()[0].p.x,v.x)
      v.x-=1
      assert.notEqual(hits()[0].p.x,v.x)
    }
    g.tick(.21)
    assert.equal(hits().length,0)
  }
})
