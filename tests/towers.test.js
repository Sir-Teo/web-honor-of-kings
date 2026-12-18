import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

function push(){
  const g=new Match(heroes[0]),p=g.player
  const tower=g.defenses.find(u=>u.team&&u.tier===3&&u.lane===1)
  const minion=g.add(0,'minion',tower,2000,0,2)
  Object.assign(p,{x:tower.x-2,y:tower.y})
  return {g,p,tower,minion}
}
test('outer tower gains a decaying shield once per quarter during early protection',()=>{
  const {g,p,tower}=push()
  g.hurt(p,tower,2200)
  assert.equal(tower.hp,tower.max-1650)
  assert.equal(tower.shield,tower.max*.25)
  g.hurt(p,tower,100)
  assert.equal(tower.hp,tower.max-1650)
  g.time=1;g.defend(tower)
  assert.equal(tower.shield,tower.max*.2-75)
  g.time=241;tower.shield=0
  g.hurt(p,tower,2100)
  assert.equal(tower.shield,0)
  assert.equal(tower.hp,tower.max-3540)
})
test('tower switches from minions to an aggressor and resets consecutive fire on exit',()=>{
  const {g,p,tower,minion}=push()
  g.defend(tower)
  assert.equal(tower.focus,minion)
  const ally=g.heroes[5]
  Object.assign(ally,{x:tower.x-1,y:tower.y})
  g.hurt(p,ally,100)
  assert.equal(tower.focus,p)
  for(const factor of [1,1.6,2.2,2.8,3]){
    g.time++;g.defend(tower)
    assert.ok(Math.abs(g.shots.at(-1).damage-tower.atk*factor)<.001)
  }
  p.x+=20;g.time++;g.defend(tower)
  assert.equal(tower.focus,minion)
  assert.equal(tower.chain,0)
})
test('unsupported siege gets reduced damage and tower destruction slows the wave',()=>{
  const {g,p,tower,minion}=push()
  minion.hp=0;g.time=610;g.hurt(p,tower,200)
  assert.equal(tower.hp,tower.max-200*.95*.45)
  minion.hp=100
  g.hurt(p,tower,1e6)
  assert.equal(minion.siegeSpeed,.7)
  assert.equal(minion.siegeSlow,613)
})
