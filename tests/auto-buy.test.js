import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {advancePurchase,indexOf,purchase,sell,preorder,recommend} from '../web/equipment.js'
import {matchBuild} from '../web/loadouts.js'

const hero=heroes.find(h=>h.id===166)
function match(settings={}){
  const g=new Match(hero,settings)
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  return g
}

test('automatic purchases are opt-in, use match time and honor cancellation',()=>{
  const g=match(),p=g.player
  const tick=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  tick(160)
  assert.deepEqual(p.bag,[])
  const offer=recommend(p,matchBuild(p,g.settings))
  g.settings.autoBuy=true
  tick(145)
  assert.equal(p.autoOrder.i,offer.i)
  g.settings.autoBuy=false
  tick(20)
  assert.deepEqual(p.bag,[])
  assert.equal(p.autoOrder,null)
  g.settings.autoBuy=true
  tick(150)
  assert.deepEqual(p.bag,[])
  tick(1)
  assert.deepEqual(p.bag,[offer.i])
  assert.equal(p.buildLog[0].gold,-offer.cost)
  assert.equal(p.autoOrder,null)
  assert.ok(Math.abs(p.gold-(300+g.time*3-offer.cost))<1e-6)
})

test('preorder replaces the timer and unaffordable offers cannot spend gold',()=>{
  const p=match().player,plan=[1111]
  advancePurchase(p,plan,0)
  assert.equal(p.autoOrder.i,indexOf(1111))
  assert.ok(preorder(p,1211))
  advancePurchase(p,plan,4.9)
  assert.equal(p.autoOrder.i,indexOf(1211))
  advancePurchase(p,plan,5)
  assert.deepEqual(p.bag,[])
  p.gold=270
  advancePurchase(p,plan,10)
  assert.equal(p.autoOrder,null)
  p.gold=300
  advancePurchase(p,plan,11)
  advancePurchase(p,plan,16)
  assert.equal(p.gold,25)
  assert.equal(p.preorder,null)
  assert.deepEqual(p.bag,[indexOf(1211)])
})

test('manual purchases, sales and changes to the plan restart even identical offers',()=>{
  const p=match().player
  p.gold=2000
  advancePurchase(p,[1111,1211],0)
  advancePurchase(p,[1111,1111],4)
  assert.equal(p.autoOrder.at,9)
  assert.ok(purchase(p,indexOf(1111)))
  advancePurchase(p,[1111,1111],8)
  assert.equal(p.autoOrder.at,13)
  assert.ok(sell(p,0))
  advancePurchase(p,[1111,1111],12)
  advancePurchase(p,[1111,1111],13)
  assert.deepEqual(p.bag,[])
  advancePurchase(p,[1111,1111],17)
  assert.deepEqual(p.bag,[indexOf(1111)])
})

test('every hero can finish their quick-buy plan without extra purchases',()=>{
  for(const h of heroes){
    const p=new Match(h).player
    p.gold=50000
    const ids=matchBuild(p,{})
    for(let i=0;i<40;i++)advancePurchase(p,ids,5*i)
    assert.deepEqual(p.bag,ids.map(indexOf),h.name)
    assert.equal(p.autoOrder,null)
  }
})
