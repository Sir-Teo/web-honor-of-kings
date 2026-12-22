import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shieldTotal} from '../web/kits.js'
import {blockSkill,staffShield} from '../web/wukong.js'

function lane(id){
  const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false}),u=g.player,v=g.heroes[5]
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(v,{x:53,y:50})
  return {g,u,v}
}

test('a Shroud shield expires before damage at the four-second boundary, leaving other layers intact',()=>{
  const {g,u,v}=lane(167)
  const hp=u.hp
  g.cast(u,0)
  assert.ok(blockSkill(g,u))
  assert.equal(u.shield,staffShield(u))
  g.tick(3.9)
  g.hurt(v,u,60,false,true)
  assert.equal(u.hp,hp)
  assert.equal(u.shield,staffShield(u)-60)
  u.lightShield=25
  u.lightUntil=5
  let before
  g.later(v,.1,()=>{
    before=shieldTotal(u,g.time)
    g.hurt(v,u,100,false,true)
  })
  g.tick(.1)
  assert.equal(before,25)
  assert.equal(u.hp,hp-75)
  assert.equal(shieldTotal(u,g.time),0)
})

test('a late update cannot give an expired hero shield another hit or a free refresh',()=>{
  for(const id of [105,110,114,123,167,537,538]){
    const {g,u,v}=lane(id)
    const hp=u.hp
    u.shield=140
    u.shieldUntil=.95
    g.later(v,.96,()=>{
      g.hurt(v,u,100,false,true)
      u.shield+=40
      u.shieldUntil=3
    })
    g.tick(1)
    assert.equal(u.hp,hp-100,u.hero.name)
    assert.equal(u.shield,40,u.hero.name)
    assert.equal(u.shieldUntil,3)
  }
})

test('Wang Zhaojun’s permanent ice and Wuyan’s repeating barrier keep their own clocks',()=>{
  const ice=lane(152),earth=lane(117)
  ice.g.tick(.1)
  const amount=ice.u.shield
  assert.ok(amount>0)
  ice.g.tick(4)
  assert.equal(ice.u.shield,amount)
  earth.g.tick(.1)
  const barrier=earth.u.shield
  assert.ok(barrier>0)
  earth.u.shield=0
  earth.g.tick(3)
  assert.equal(earth.u.shield,barrier)
})
