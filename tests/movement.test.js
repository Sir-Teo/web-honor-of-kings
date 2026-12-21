import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {movementPoints} from '../web/movement.js'
import {indexOf,purchase} from '../web/equipment.js'

import {reportAttributes} from '../web/report-attributes.js'
import {passiveDetails} from '../web/passive-details.js'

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
  Object.assign(u,{x:50,y:50,armorUntil:5,brand:4,brandRate:.15,ranks:[1,1,1],combatUntil:3})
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

test('report movement agrees with ground travel through both speed brackets and learned Wing ranks',()=>{
  for(const id of [110,106]){
    const g=new Match(heroes.find(h=>h.id===id)),u=g.player
    Object.assign(u,{level:15,ranks:[6,6,3],gold:20000,x:46,y:50})
    for(const item of [1425,1131,1136,1115,1123,1224])assert.ok(purchase(u,indexOf(item)))
    assert.ok(u.speed>5)
    const [,base,build]=reportAttributes(u).find(([key])=>key==='Move speed')
    const flat=id===110?400:365
    near(+base,flat)
    near(+build,+movementPoints((flat+50)*1.375).toFixed(2))
    for(let i=0;i<30;i++)g.walk(u,{x:1,y:0},1/30)
    near((u.x-46)*100,movementPoints((flat+50)*1.375))
    if(id===106){
      u.breeze=2
      near(parseFloat(passiveDetails(u)),Math.round(g.walkSpeed(u)*100))
    }
  }
})
