import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,items,preorder,purchase,quickStatus} from '../web/equipment.js'
import {savingOffer} from '../web/quick-buy.js'
import {offerDetails,offerHint} from '../web/quick-inspect.js'
import {restoreSettings} from '../web/settings.js'

function player(gold=0){
  const p=new Match(heroes[0]).player
  p.gold=gold
  return p
}

test('hiding the next item survives a reload independently of auto-buy',()=>{
  assert.equal(restoreSettings().showNextItem,true)
  const profile=restoreSettings({showNextItem:false,autoBuy:true})
  assert.equal(restoreSettings(profile).showNextItem,false)
  assert.equal(profile.autoBuy,true)
  assert.equal(restoreSettings({showNextItem:'off'}).showNextItem,true)
})

test('a saving offer is exactly what Quick Buy sells at the next gold threshold',()=>{
  const p=player()
  p.common='smite'
  p.roamClock=1200
  for(const item of items){
    p.gold=0
    const plan=[item.id]
    const status=quickStatus(p,plan)
    const next=savingOffer(p,status)
    assert.ok(next?.cost>0,item.name)
    p.gold=next.cost-.01
    assert.deepEqual(quickStatus(p,plan).offers,[],item.name)
    p.gold=next.cost
    const ready=quickStatus(p,plan)
    assert.deepEqual(ready.offers[0],next,item.name)
    assert.equal(savingOffer(p,ready),undefined,item.name)
    assert.deepEqual(p.bag,[])
  }
})

test('the remaining component or discounted upgrade replaces a bought part, even for duplicate swords',()=>{
  const p=player()
  const plan=[1121],sword=indexOf(1111)
  const next=()=>savingOffer(p,quickStatus(p,plan))
  for(let i=0;i<2;i++){
    assert.deepEqual(next(),{i:sword,cost:275})
    p.gold=275
    assert.ok(purchase(p,sword))
  }
  assert.deepEqual(next(),{i:indexOf(1121),cost:300})
  p.gold=300
  assert.ok(purchase(p,indexOf(1121)))
  assert.equal(next(),undefined)
})

test('a preorder takes priority and only a fresh purchase can complete it',()=>{
  const p=player(275)
  assert.ok(purchase(p,indexOf(1111)))
  assert.ok(preorder(p,1124))
  const plan=[1411]
  const next=()=>savingOffer(p,quickStatus(p,plan))
  assert.deepEqual(next(),{i:indexOf(1218),cost:300})
  p.gold=300
  assert.ok(purchase(p,indexOf(1218)))
  assert.deepEqual(next(),{i:indexOf(1124),cost:185})
  assert.equal(p.preorder,1124)
  assert.ok(preorder(p,null))
  assert.deepEqual(next(),{i:indexOf(1411),cost:250})
})

test('a full bag shows a blocked recipe, and saving for an upgrade that fits still works',()=>{
  const p=player(6000)
  for(const id of [1111,1111,1212,1212,1212,1212])assert.ok(purchase(p,indexOf(id)))
  const plan=[1311,1121]
  p.gold=299
  assert.deepEqual(savingOffer(p,quickStatus(p,plan)),{i:indexOf(1121),cost:300})
  p.gold=300
  assert.equal(savingOffer(p,quickStatus(p,plan)),undefined)
  assert.deepEqual(savingOffer(p,quickStatus(p,[1311])),{i:indexOf(1311),full:true})
  assert.equal(savingOffer(p,quickStatus(p,[1511])),undefined)
})

test('a blocked item becoming affordable does not hide progress on an upgrade that still fits',()=>{
  const p=player(6000),plan=[1311,1121]
  for(const id of [1111,1212,1212,1212,1212,1212])assert.ok(purchase(p,indexOf(id)))
  for(const gold of [299,300,574]){
    p.gold=gold
    const status=quickStatus(p,plan)
    assert.equal(status.blocked,gold<300?null:indexOf(1311))
    assert.deepEqual(savingOffer(p,status),{i:indexOf(1121),cost:575})
  }
  p.gold=575
  assert.deepEqual(quickStatus(p,plan).offers,[{i:indexOf(1121),cost:575}])
})

test('a held price previews the same credit, net stats and whole balance as the actual upgrade',()=>{
  const p=player(800.75)
  assert.ok(purchase(p,indexOf(1111)))
  assert.ok(preorder(p,1124))
  const {offers:[offer],target}=quickStatus(p,[])
  const before={gold:p.gold,bag:p.bag,attack:p.atk,log:p.buildLog.length}
  assert.deepEqual(offerHint(offer,'3s'),{title:'Meteor',hint:'485 gold · Auto-buy in 3s'})
  assert.equal(offerHint(offer).hint,'485 gold · Hold to inspect')
  const info=offerDetails(p,offer,target,'3s')
  assert.match(info,/Meteor/)
  assert.match(info,/Preordered/)
  assert.match(info,/485 gold/)
  assert.match(info,/275 credit · 40 gold left/)
  assert.match(info,/Attack <b>\+15/)
  assert.match(info,/Auto-buy in 3s/)
  assert.equal(p.gold,before.gold)
  assert.equal(p.bag,before.bag)
  assert.equal(p.buildLog.length,before.log)
  assert.ok(purchase(p,offer.i))
  assert.equal(p.atk-before.attack,15)
  assert.equal(p.gold,40.75)
})

test('inspect an opening knife or a free exchange without treating it as a normal stat purchase',()=>{
  const p=player(250)
  p.common='smite'
  const describe=ids=>{
    const {offers:[offer],target}=quickStatus(p,ids)
    return offerDetails(p,offer,target)
  }
  assert.match(describe([1531]),/Builds into Runeblade/)
  assert.match(describe([1531]),/Smite Aura/)
  p.gold=700
  assert.ok(purchase(p,indexOf(1421)))
  p.roamClock=300
  assert.ok(preorder(p,1422))
  assert.equal(offerHint(quickStatus(p,[]).offers[0]).hint,'Free exchange · Hold to inspect')
  const info=describe([])
  assert.match(info,/Free exchange/)
  assert.match(info,/Armor <b>−50/)
  assert.match(info,/Magic defense <b>\+50/)
  assert.doesNotMatch(info,/credit/)
  assert.equal(p.boots,1421)
})
