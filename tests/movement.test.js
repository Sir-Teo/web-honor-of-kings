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

test('level one Kaizer leaves combat on the 150th step with Blade Tempest and Divine Wind together',()=>{
  const g=new Match(heroes.find(h=>h.id===193),{arcana:{}}),p=g.player
  g.bot=g.defend=()=>{}
  Object.assign(p,{x:48,y:50,gold:700,mana:p.maxMana-120})
  assert.ok(purchase(p,indexOf(1426)))
  // 385 base, boots +70, Blade Tempest +10 and Divine Wind +35.
  // Apply Hunt after flat stats, then attenuate the part over 500.
  near(g.walkSpeed(p),5.4)
  const rows=Object.fromEntries(reportAttributes(p).map(([key,...pair])=>[key,pair]))
  assert.deepEqual(rows['Move speed'],['385','500.4'])
  assert.deepEqual(rows['Speed out of combat'],['395','540'])
  g.hurt(g.heroes[5],p,500,false,true)
  for(let i=1;i<150;i++)g.tick(1/30)
  near(g.walkSpeed(p),5.004)
  const mana=p.mana,hp=p.hp
  g.tick(1/30)
  near(g.walkSpeed(p),5.4)
  assert.ok(p.mana>mana&&p.hp>hp)
  g.input.move={x:1,y:0}
  for(let i=0;i<30;i++)g.tick(1/30)
  near(p.x-48,5.4)
})

test('rank previews and movement reports apply each learned Blade Tempest speed with or without boots',async()=>{
  const {previewRanks}=await import('../web/skill-preview.js')
  const {completeOrder}=await import('../web/skill-order.js')
  const h=heroes.find(h=>h.id===193)
  const g=new Match(h,{orders:{193:completeOrder()}}),p=g.player
  Object.assign(p,{x:50,y:50})
  assert.equal(reportAttributes(p).some(([k])=>k==='Speed out of combat'),false)
  const rows=previewRanks(h,{},false)[1]
  for(const [i,bonus] of [10,12,14,16,18,20].entries()){
    p.ranks[1]=i+1
    near(100*g.walkSpeed(p),385+bonus)
    assert.ok(rows[i].details.includes('+'+bonus+' move speed out of combat'))
    const [,base,build]=reportAttributes(p).find(([k])=>k==='Speed out of combat')
    assert.deepEqual([+base,+build],[385+bonus,385+bonus])
  }
})

test('Sprint, Divine Wind and Dark Tyrant change speed together on the five-second boundary',async()=>{
  const {statusList}=await import('../web/status-list.js')
  for(const hz of [20,30,60]){
    const g=new Match(heroes.find(h=>h.id===109)),u=g.player
    g.wave=Infinity
    g.bot=g.defend=()=>{}
    Object.assign(u,{x:48,y:50,gold:900,common:'sprint',lastFight:0,darkReign:true,reign:10})
    assert.ok(purchase(u,indexOf(1426)))
    assert.ok(g.useCommon(u))
    const flat=u.speed*100
    const effect=key=>statusList(g).find(e=>e.key===key)
    for(let i=1;i<5*hz;i++)g.tick(1/hz)
    near(g.walkSpeed(u)*100,movementPoints(flat*1.4))
    g.tick(1/hz)
    near(g.walkSpeed(u)*100,movementPoints((flat+35)*1.65))
    assert.match(effect('sprintUntil').detail,/\+50%/)
    assert.equal(effect('sprintUntil').label,'Sprint 5s')
    assert.match(effect('reign').detail,/\+15%/)
    for(let i=1;i<5*hz;i++)g.tick(1/hz)
    near(g.walkSpeed(u)*100,movementPoints((flat+35)*1.65))
    u.slow=11
    near(g.walkSpeed(u)*100,movementPoints((flat+35)*1.65*.775))
    g.tick(1/hz)
    near(g.walkSpeed(u)*100,movementPoints((flat+35)*.55))
    assert.equal(effect('sprintUntil'),undefined)
    assert.equal(effect('reign'),undefined)
  }
})
