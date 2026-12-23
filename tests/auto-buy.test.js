import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {advancePurchase,indexOf,purchase,sell,preorder,recommend,items,quickStatus,liveQuickStatus} from '../web/equipment.js'
import {matchBuild} from '../web/loadouts.js'
import {purchaseFrame} from '../web/auto-purchase.js'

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
  assert.equal(p.autoPurchase,undefined)
  tick(1)
  assert.deepEqual(p.bag,[offer.i])
  assert.equal(p.buildLog[0].gold,-offer.cost)
  assert.equal(p.autoOrder,null)
  assert.equal(p.gold,300-offer.cost)
  assert.deepEqual(p.autoPurchase,{start:g.time,icon:items[offer.i].icon})
  tick(31)
  assert.equal(p.autoPurchase,null)
})

test('the APK auto-buy icon follows the health strip and samples subframes',()=>{
  const clip=JSON.parse(readFileSync(new URL('../web/assets/auto-purchase.json',import.meta.url)))
  assert.equal(clip.frames.length,clip.rate+1)
  const bar={width:93,x:420,y:150}
  const frame=(age,reduced=false,occupied=[],shop=0)=>purchaseFrame(clip,age,bar,occupied,800,400,reduced,shop,200)
  const still=frame(.5)
  assert.equal(still.right-still.left,32)
  assert.ok(still.right<bar.x-149/2)
  assert.equal(still.top,140)
  assert.equal(frame(0).alpha,0)
  assert.ok(frame(.075).top>still.top)
  assert.ok(Math.abs(frame(.075).alpha-.426)<1e-6)
  assert.equal(still.alpha,1)
  assert.ok(frame(.95).alpha<.2)
  assert.deepEqual(frame(.99,true),still)
  assert.deepEqual(frame(0,true),still)
  assert.equal(frame(1),undefined)
  assert.equal(frame(-1),undefined)
  const right=frame(.5,false,[still])
  assert.ok(right.left>bar.x+97/2)
  assert.deepEqual(frame(.5,false,[],still.right),right)
  assert.equal(frame(.5,false,[still,right]),undefined)
  const across=options=>purchaseFrame(clip,.5,bar,[],800,400,false,0,0,options)
  assert.deepEqual(across({controls:[still]}),right)
  assert.deepEqual(across({heroes:[{body:still}]}),right)
  assert.deepEqual(across({side:right.rightSide}),right)
  assert.equal(across({controls:[right],side:right.rightSide}),undefined)
  assert.equal(across({heroes:[{body:still}],side:still.rightSide}),undefined)
  bar.x=77
  assert.ok(frame(.5).left>bar.x)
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
  assert.equal(p.autoPurchase,undefined)
  advancePurchase(p,[1111,1111],8)
  assert.equal(p.autoOrder.at,13)
  assert.ok(sell(p,0))
  advancePurchase(p,[1111,1111],12)
  advancePurchase(p,[1111,1111],13)
  assert.deepEqual(p.bag,[])
  advancePurchase(p,[1111,1111],17)
  assert.deepEqual(p.bag,[indexOf(1111)])
})

test('live offers survive unchanged ticks and follow income, saved edits, preorders and sales',()=>{
  const p=match().player,plan=[1124]
  const check=()=>{
    const status=liveQuickStatus(p,plan)
    assert.deepEqual(status,quickStatus(p,plan))
    return status
  }
  p.gold=299
  const first=check()
  assert.deepEqual(first.offers,[{i:indexOf(1111),cost:275}])
  p.gold=299.99
  p.roamClock=32
  assert.equal(liveQuickStatus(p,plan.slice()),first)
  p.gold=300
  assert.equal(check().offers.length,2)
  plan[0]=1218
  assert.equal(check().target,indexOf(1218))
  assert.ok(preorder(p,1124))
  assert.equal(check().target,indexOf(1124))
  assert.ok(purchase(p,indexOf(1111)))
  p.gold=300
  assert.deepEqual(check().offers,[{i:indexOf(1218),cost:300}])
  assert.ok(sell(p,0))
  p.gold=300
  assert.equal(check().offers.length,2)
  assert.ok(preorder(p,null))
  assert.equal(check().target,indexOf(1218))
})

test('live offers unlock free exchanges and the Pearl on the same tick as the shop',()=>{
  for(const [held,requested] of [[1426,1423],[1724,1753]]){
    const p=match().player
    p.gold=5000
    assert.ok(purchase(p,indexOf(held)))
    p.preorder=requested
    p.gold=0
    if(held===1724)p.swapReady=300
    p.roamClock=300-1/30
    assert.deepEqual(liveQuickStatus(p,[]).offers,[])
    p.roamClock=300-1e-10
    assert.deepEqual(liveQuickStatus(p,[]).offers,[{i:indexOf(requested),cost:0}])
  }
  const p=match().player
  p.gold=800
  p.roamClock=1200-1/30
  advancePurchase(p,[1349],p.roamClock)
  assert.ok(!p.autoOrder)
  p.roamClock=1200
  advancePurchase(p,[1349],p.roamClock)
  assert.equal(p.autoOrder.at,1205)
  advancePurchase(p,[1349],1205)
  assert.deepEqual(p.bag,[indexOf(1349)])
})

test('every hero can finish their quick-buy plan without extra purchases',()=>{
  for(const h of heroes){
    const p=new Match(h).player
    p.gold=50000
    const ids=matchBuild(p,{})
    for(let i=0;i<40;i++)advancePurchase(p,ids,5*i)
    const [role,boots,core1,core2,...rest]=ids
    const expected=h.lane==='Jungle'?[boots,core1,core2,role,...rest]:ids
    assert.deepEqual(p.bag,expected.map(indexOf),h.name)
    assert.equal(p.gold,50000-ids.reduce((n,id)=>n+items[indexOf(id)].price,0),h.name)
    assert.equal(p.autoOrder,null)
  }
})
