import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {open} from '../web/nav.js'

const east={x:1,y:0}
function setup(){
  const g=new Match(heroes.find(h=>h.id===167)),u=g.player,v=g.heroes[5]
  g.wave=Infinity;g.bot=()=>{};g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(v,{x:54,y:50,hero:heroes[1],mana:640,max:9000,hp:9000,shield:0})
  return {g,u,v}
}
test('Body double strikes the nearest enemy once without lifesteal and leaves a moving leap',()=>{
  const {g,u,v}=setup()
  const first=g.add(1,'minion',{x:52,y:50},2000,0,1)
  Object.assign(u,{drain:.5,hp:2000,bonus:{attack:45}})
  g.cast(u,1,east)
  assert.equal(first.hp,1635)
  assert.equal(v.hp,9000)
  assert.equal(u.hp,2000)
  const x=u.x
  assert.equal(u.double.x,x)
  g.tick(.25)
  assert.ok(u.x>x&&u.leap)
  g.tick(.31)
  assert.ok(!u.leap&&open(u.x,u.y))
  assert.equal(u.double.x,x)
})
test('Furious Advance executes a low health minion but only boosts damage against a boss',()=>{
  for(const boss of [false,true]){
    const {g,u}=setup()
    const target=boss?g.bosses[0]:g.add(1,'minion',{x:52,y:50},10000,0,1)
    Object.assign(target,{x:52,y:50,max:10000,hp:1400})
    g.cast(u,1,east)
    assert.equal(target.hp,boss?1000:0)
  }
})
test('A staff attack or a skill interrupts a vault, an unavailable skill does not',()=>{
  for(const attack of [false,true]){
    const {g,u,v}=setup()
    g.cast(u,1,east)
    assert.equal(g.cast(u,1,east),false)
    assert.ok(u.leap)
    if(attack)g.attack(u,v)
    else g.cast(u,0)
    const x=u.x
    assert.equal(u.leap,null)
    g.tick(.25)
    assert.equal(u.x,x)
  }
})
test('Critical rate stacks with equipment while Cudgel marks stay outside critical damage',()=>{
  const {g,u,v}=setup()
  u.bonus={attack:50,crit:20}
  u.atk+=50
  g.cast(u,2)
  assert.equal(v.hp,8710)
  assert.equal(v.launchedUntil,1)
  assert.equal(v.mark.until,6)
  for(let i=1;i<=4;i++){
    g.time=i
    g.attack(u,v)
    const shot=g.shots.at(-1)
    assert.equal(shot.critical,i===3)
    assert.equal(shot.damage,(u.atk+(i===1?475:0))*(i===3?1.5:1)+(i<=3?272.5:0))
  }
  assert.equal(v.mark.left,0)
})
test('Shroud shield scales with skill rank, physical attack and health from gear',()=>{
  const {g,u,v}=setup()
  u.ranks[0]=3;u.bonus={health:300}
  g.cast(u,0)
  v.ranks[1]=1;g.cast(v,1,{x:-1,y:0})
  assert.equal(u.invulnerable,.2)
  assert.equal(u.shield,700+1.5*u.atk+45)
  assert.equal(u.shieldUntil,4)
  assert.equal(u.shroud,0)
})
