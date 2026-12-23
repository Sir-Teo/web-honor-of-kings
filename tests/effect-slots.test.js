import test from 'node:test'
import assert from 'node:assert/strict'
import {keepEffectSlots} from '../web/status-ui.js'

const effects=keys=>keys.map(key=>({key}))
const keys=page=>page.map(e=>e.key)

test('a changing mobile page keeps every surviving slot that still fits, with live data',()=>{
  // Vary both the previous page and its replacement, including empty
  // pages and a previous order that differs from list priority.
  const choices=['azure','crimson','reign','wounded','guardUntil']
  const subset=mask=>choices.filter((_,i)=>mask&(1<<i))
  for(let from=0;from<32;from++)for(let to=0;to<32;to++){
    const before=subset(from).reverse(),after=subset(to)
    const previous=effects(before),fresh=effects(after),page=fresh.slice()
    keepEffectSlots(previous,page,6)
    assert.deepEqual(keys(previous),before)
    assert.deepEqual(keys(page).sort(),after.slice().sort())
    for(const [i,e] of page.entries()){
      assert.ok(fresh.includes(e))
      if(after.includes(before[i]))assert.equal(e.key,before[i])
    }
  }
})

test('pursuit opens in priority order, then vacates its full width when it ends',()=>{
  const page=effects(['approach','azure','crimson','reign'])
  keepEffectSlots(effects(['crimson','reign','azure']),page,6)
  assert.deepEqual(keys(page),['approach','azure','crimson','reign'])
  const live=effects(['approach','aura','azure','crimson'])
  keepEffectSlots(page,live,6)
  assert.deepEqual(keys(live),['approach','azure','crimson','aura'])
  const ended=effects(['aura','azure','crimson','guard','dew'])
  keepEffectSlots(live,ended,6)
  assert.deepEqual(keys(ended).slice(2),['azure','crimson','aura'])
  const tiny=effects(['azure','crimson'])
  keepEffectSlots(effects(['approach','azure']),tiny,2)
  assert.deepEqual(keys(tiny),['crimson','azure'])
})

test('a tablet caption gives up space without displacing surviving icons',()=>{
  const choices=['azure','crimson','reign','wounded','guardUntil','dewUntil','breeze','bloodUntil','stormUntil']
  const previous=effects(choices.slice(0,6))
  const crowded=effects(choices.slice().reverse())
  keepEffectSlots(previous,crowded,9,4,1)
  assert.equal(crowded[0].key,'azure')
  assert.deepEqual(keys(crowded.slice(4)),keys(previous.slice(1)))
  const reduced=effects(choices.slice(0,6).reverse())
  keepEffectSlots(crowded,reduced,9,1,4)
  assert.deepEqual(keys(reduced),keys(previous))
  // If the first effect ends, the next one in priority can take the
  // caption. All remaining icons that still fit keep their positions.
  const replaced=effects(choices.slice(1,8))
  keepEffectSlots(crowded,replaced,9,1,3)
  assert.deepEqual(keys(replaced.slice(2)),keys(previous.slice(1)))
  assert.deepEqual(keys(replaced).sort(),choices.slice(1,8).sort())
})
