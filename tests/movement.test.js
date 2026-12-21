import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {movementPoints} from '../web/movement.js'
import {indexOf,purchase} from '../web/equipment.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)
test('hero speed attenuates only the portion past each threshold and tops out at 800',()=>{
  for(const [raw,actual] of [[0,125],[100,175],[249,249.5],[250,250],[385,385],[500,500],
    [501,500.8],[575,560],[576,560.5],[800,672.5],[1055,800],[1200,800]])
    near(movementPoints(raw),actual)
})

test('flat skill speed comes before additive equipment and skill boosts, then slows and one curve',()=>{
  const g=new Match(heroes.find(h=>h.id===193)),u=g.player
  u.gold=5000
  assert.ok(purchase(u,indexOf(1141)))
  Object.assign(u,{armorUntil:5,brand:4,brandRate:.15,ranks:[1,1,1],combatUntil:3})
  near(g.walkSpeed(u),5.263) // (385 + 50) × 1.225 = 532.875
  u.slow=2
  near(g.walkSpeed(u),5.32875*.55)
  g.time=4
  near(g.walkSpeed(u),4.45*1.075) // rested and armored
  g.time=5
  near(g.walkSpeed(u),3.95*1.075)
})

test('a 90% slow still permits walking, while the same debuff on a minion keeps its full effect',()=>{
  const g=new Match(heroes.find(h=>h.id===109)),p=g.player
  Object.assign(p,{x:50,y:50,vaultSlow:2})
  const m=g.add(1,'minion',{x:55,y:50},1000,10,5)
  m.vaultSlow=2
  near(g.walkSpeed(m),.1*m.speed)
  near(g.walkSpeed(p),1.43)
  for(let i=0;i<30;i++)g.walk(p,{x:1,y:0},1/30)
  near(p.x,51.43)
})
