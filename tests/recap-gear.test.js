import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,items,purchase,preorder} from '../web/equipment.js'
import {recapGear} from '../web/recap-gear.js'

function player(...inventory){
  const {player:p}=new Match(heroes[0])
  p.gold=50000
  for(const id of inventory)assert.ok(purchase(p,indexOf(id)))
  return p
}
const fight=(physical,magic=0,pure=0)=>({
  hits:[{type:'physical',amount:physical},{type:'magic',amount:magic},{type:'true',amount:pure}],
  protection:[{layers:{shield:5000},lost:physical}]
})

test('the suggestion uses health lost in this fight, including ties and mixed damage',()=>{
  const p=player()
  assert.equal(recapGear(p,fight(0)),undefined)
  for(const [hits,id,kind] of [
    [[51,49],1333,'physical'],[[48,52],1335,'magic'],[[50,50],1331,'mixed'],
    [[40,33,27],1331,'mixed'],[[30,30,40],1332,'health'],[[0,0,100],1332,'health']
  ]){
    const offer=recapGear(p,fight(...hits))
    assert.equal(items[offer.i].id,id)
    assert.equal(offer.kind,kind)
  }
})

test('the recap shows net armor and component credit without changing orders or buying',()=>{
  const p=player(1325)
  assert.ok(preorder(p,1121))
  p.gold=5
  const bag=p.bag.slice(),log=structuredClone(p.buildLog)
  const offer=recapGear(p,fight(500))
  assert.equal(offer.cost,1220)
  assert.match(offer.reason,/\+150 armor/)
  assert.deepEqual(p.bag,bag)
  assert.deepEqual(p.buildLog,log)
  assert.equal(p.gold,5)
  assert.equal(p.preorder,1121)
})

test('a true damage recommendation matches the actual increase in maximum HP after upgrading',()=>{
  const p=player(1321)
  const hp=p.max,offer=recapGear(p,fight(0,0,850))
  assert.ok(purchase(p,offer.i))
  assert.ok(offer.reason.includes('+'+(p.max-hp).toLocaleString('en-US')+' HP'))
})

test('skip owned items and impossible upgrades, including a full bag without components',()=>{
  const p=player(1333)
  assert.notEqual(recapGear(p,fight(200)).i,indexOf(1333))
  const full=player(1111,1111,1111,1111,1111,1111)
  assert.equal(recapGear(full,fight(0,200)),undefined)
  const upgradable=player(1313,1111,1111,1111,1111,1111)
  const offer=recapGear(upgradable,fight(0,200))
  assert.equal(offer.i,indexOf(1335))
  assert.equal(offer.cost,1745)
  assert.match(offer.reason,/\+200 resist/)
})
