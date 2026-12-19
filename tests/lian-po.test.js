import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {contacts} from '../web/lian-po.js'

function setup(){
  const g=new Match(heroes.find(h=>h.id===105)),u=g.player,e=g.heroes[5]
  // Keep the dash corridor outside tower protection for base damage checks.
  g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3).hp=0
  g.bot=()=>{};g.wave=Infinity;g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(e,{x:52,y:50,max:5000,hp:5000,shield:0,hero:heroes[1]})
  return {g,u,e}
}
const east={x:1,y:0}
test('Burst Ram launches only units along the dash and uses the correct max health',()=>{
  const {g,u,e}=setup()
  const m=g.add(1,'minion',{x:54,y:50},1000,0,1)
  const outside=g.add(1,'minion',{x:54,y:53},1000,0,1)
  g.cast(u,0,east)
  assert.equal(e.hp,e.max-55-250)
  assert.equal(m.hp,1000-55-.05*u.max)
  assert.equal(e.stun,.5)
  assert.equal(m.launchedUntil,.5)
  assert.equal(outside.hp,1000)
})
test('Magma Slam checks range on cast, pulls minions and stays behind after another dash',()=>{
  const {g,u,e}=setup()
  const m=g.add(1,'minion',{x:55,y:50},1500,0,1)
  u.cd[0]=8
  g.cast(u,1)
  assert.equal(u.cd[0],0)
  assert.equal(u.shield,360)
  assert.equal(u.shieldUntil,5)
  g.tick(.25)
  assert.ok(m.x<55)
  assert.equal(e.x,52)
  assert.equal(e.slamRate,.15)
  assert.ok(g.cast(u,0,{x:-1,y:0}))
  assert.ok(u.x<45)
  const dash=g.fx.find(f=>f.slam==='ram')
  assert.deepEqual(dash.p,{x:50,y:50})
  assert.deepEqual(dash.end,{x:u.x,y:u.y})
  g.tick(.76)
  assert.equal(Math.round(e.hp),4458)
  const blast=g.fx.find(f=>f.slam==='magma')
  assert.deepEqual(blast.p,{x:50,y:50})
  assert.equal(blast.r,6)
  assert.ok(m.max-m.hp>e.max-e.hp)
  assert.ok(u.cd[0]>g.time)
})
test('entering Magma Slam late takes damage but does not reset Burst Ram',()=>{
  const {g,u,e}=setup()
  e.x=60;u.cd[0]=8
  g.cast(u,1)
  e.x=50
  g.tick(1)
  assert.equal(e.hp,4350)
  assert.equal(u.cd[0],8)
})
test('every third attack uses the heavy clip and bonus damage',()=>{
  const {g,u,e}=setup()
  for(let i=0;i<3;i++){
    g.attack(u,e)
    assert.equal(u.action,i===2?'Atk1_Suit':'Atk'+(i+1))
    g.tick(.9)
  }
  assert.equal(e.hp,5000-3*u.atk-250)
})
test('Tremor Smash strikes at the recorded wrist contacts, allows steering, and launches on the third hit',()=>{
  const {g,u,e}=setup()
  g.cast(u,2,{...east,distance:2})
  assert.equal(g.cast(u,1),false)
  assert.equal(g.toggleRecall(u),false)
  g.tick(contacts[0]-.01)
  assert.equal(e.hp,5000)
  g.tick(.02)
  assert.equal(e.hp,4800)
  assert.ok(g.fx.some(f=>f.slam==='first'))
  assert.equal(e.slamRate,.15)
  const before=u.y
  g.input.move={x:0,y:1}
  g.tick(.4)
  assert.ok(u.y>before)
  assert.equal(e.hp,4400)
  assert.ok(g.fx.some(f=>f.slam==='second'))
  assert.equal(e.slamRate,.3)
  g.input.move={x:0,y:0}
  g.tick(1.4)
  assert.equal(e.hp,3300)
  assert.ok(g.fx.some(f=>f.slam==='finish'))
  assert.equal(e.stun,g.time+1)
  assert.equal(u.tremor,null)
})
test('mid-combo Burst Ram redirects the remaining blows and death cancels queued attacks',()=>{
  const {g,u,e}=setup()
  g.cast(u,2,{...east,distance:2})
  g.tick(.81)
  assert.ok(g.cast(u,0,east))
  assert.ok(u.x>58)
  const hp=e.hp
  g.tick(.45)
  assert.equal(e.hp,hp)
  e.x=u.x
  e.level=15 // Keep the fixed 5000 HP target from leveling on the kill.
  g.hurt(e,u,30000)
  g.tick(1.5)
  assert.equal(e.max-e.hp,5000-hp)
  assert.equal(u.tremor,null)
})

test('Burst Ram lands when the target can act again with stacked control resistance',()=>{
  const {g,u,e}=setup()
  Object.assign(e,{boots:1422,iceArmor:true,rageUntil:2})
  assert.ok(g.cast(u,0,east))
  assert.equal(e.stun,.5*.9*.75*.85)
  assert.equal(e.launchDuration,e.stun)
  assert.equal(e.launchedUntil,e.stun)
})
