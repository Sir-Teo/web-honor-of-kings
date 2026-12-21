import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beginCharge,spearCount} from '../web/ying.js'
const v={x:1,y:0}
function duel(){
  const sounds=[]
  const g=new Match(heroes.find(h=>h.id===538),{},k=>sounds.push(k))
  // Keep the dash corridor outside tower protection for base damage checks.
  g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3).hp=0
  g.bot=()=>{};g.wave=Infinity
  const p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50,hp:2000,ranks:[1,1,1]})
  Object.assign(e,{x:53,y:50,hp:10000,max:10000})
  const step=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,p,e,step,sounds}
}

test('Moonslash hits twice and the first enhanced attack shields, spins and refunds cooldowns',()=>{
  const {g,p,e,step,sounds}=duel()
  g.cast(p,0,v)
  assert.equal(e.stun,.5)
  step(21)
  assert.equal(e.hp,9640)
  g.attack(p,e)
  assert.ok(p.shield>0)
  assert.equal(p.cd[0],8.5)
  assert.equal(spearCount(p,g.time),0)
  assert.equal(p.action,'Spell4_Run')
  step(17)
  assert.equal(sounds.filter(k=>k==='538-spear1').length,1)
  assert.ok(Math.abs(e.hp-(9640-4*(50+.35*p.atk)))<.01)
})
test('Cloudchaser charge doubles damage and two marks yield a three-hit heal',()=>{
  const {g,p,e,step,sounds}=duel()
  beginCharge(g,p)
  step(46)
  assert.ok(g.cast(p,1,v))
  assert.equal(p.chargingAt,null)
  assert.equal(e.hp,10000)
  step(2)
  assert.equal(e.hp,10000)
  step(1)
  assert.equal(e.hp,9640)
  assert.equal(e.featherRate,.15)
  step(2)
  assert.ok(g.cast(p,0,{x:-1,y:0}))
  step(21)
  const hp=p.hp
  g.attack(p,e)
  step(12)
  assert.equal(p.action,'Spell5')
  assert.ok(Math.abs(p.hp-hp-3*(35+.12*p.atk))<.01)
  assert.ok(sounds.includes('538-spear2'))
})
test('early Starburn recast cancels the return and spends no additional mana',()=>{
  const {g,p,e,step,sounds}=duel()
  const x=p.x
  g.cast(p,2,v)
  assert.equal(p.x,x)
  step(2)
  assert.ok(p.x>x&&p.x<x+10)
  const cd=p.cd[2]
  g.hurt(e,p,100)
  assert.equal(p.hp,1930)
  step(4);p.mana=0
  const tip=p.x
  assert.equal(tip,x+10)
  assert.ok(g.cast(p,2,v))
  assert.equal(p.action,'Spell3_3')
  assert.equal(p.cd[2],cd)
  assert.equal(p.stacks,2)
  assert.ok(sounds.includes('538-3'))
  assert.equal(g.cast(p,2,v),false)
  step(29)
  assert.equal(p.x,tip)
})
test('Starburn returns before the sweep, burning the lane and enabling long range Wildfire',()=>{
  const {g,p,e,step,sounds}=duel()
  p.x=46 // Keep the full ten-unit dash on neutral ground.
  e.x=56
  g.cast(p,0,v)
  g.cast(p,2,v)
  step(23)
  assert.ok(p.x>46&&p.x<56)
  step(5)
  assert.equal(p.x,46)
  assert.equal(e.hp,9280)
  assert.ok(g.cast(p,2,v))
  assert.equal(p.action,'Spell3_2')
  step(16)
  assert.equal(p.stacks,3)
  assert.equal(e.hp,8950)
  g.input.attack=true
  step(1);g.input.attack=false
  assert.equal(p.action,'Spell6')
  assert.ok(sounds.includes('538-spear3'))
  assert.equal(p.stacks,0)
  step(14)
  assert.ok(e.hp<8500)
})
test('Ying loses unused Spear Will and Roaring Sun after their windows',()=>{
  const {g,p,step}=duel()
  g.cast(p,2,v)
  step(155)
  assert.equal(g.canRecast(p,2),false)
  assert.equal(spearCount(p,g.time),0)
})

test('Starburn keeps one stationary burn effect through all fifteen damage ticks',()=>{
  for(const early of [true,false]){
    const {g,p,step}=duel()
    g.cast(p,2,v)
    step(early?6:28)
    assert.ok(g.cast(p,2,v))
    const zones=()=>g.fx.filter(f=>f.kind==='spear'&&f.style==='burn')
    const [zone]=zones()
    assert.deepEqual(zone.p,{x:early?60:50,y:50})
    assert.deepEqual(zone.end,{x:early?60:61,y:50})
    assert.equal(zone.r,early?5:3)
    p.y=47
    for(let i=0;i<15;i++){
      step(i?6:1)
      assert.equal(zones().length,1)
      assert.equal(zones()[0],zone)
      assert.equal(zone.p.y,50)
    }
    step(7)
    assert.deepEqual(zones(),[])
  }
})
