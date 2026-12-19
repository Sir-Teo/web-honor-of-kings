import test from 'node:test'
import assert from 'node:assert/strict'
import {rankedHeroes} from '../web/match-ranks.js'
import {items} from '../web/equipment.js'

test('rank by displayed damage, holding equal places when the sort reverses',()=>{
  const heroes=[5.1,7.7,5.8,2].map(damage=>({damage,value:0,kills:0,deaths:0,assists:0}))
  const order=asc=>rankedHeroes(heroes,'damage',asc).map(r=>[r.index,r.rank])
  assert.deepEqual(order(false),[[1,1],[0,2],[2,2],[3,4]])
  assert.deepEqual(order(true),[[3,4],[0,2],[2,2],[1,1]])
  assert.deepEqual(heroes.map(u=>u.damage),[5.1,7.7,5.8,2])
})

test('gold includes held items and agrees with archived wealth, KDA includes assists and handles no deaths',()=>{
  const live={gold:250,bag:[0],kills:2,deaths:0,assists:3}
  const saved={value:250+items[0].price,kills:3,deaths:3,assists:1}
  const heroes=[saved,live]
  assert.deepEqual(rankedHeroes(heroes,'gold').map(r=>r.rank),[1,1])
  assert.deepEqual(rankedHeroes(heroes,'kda').map(r=>r.kda),[5,1.33])
})
