import test from 'node:test'
import assert from 'node:assert/strict'
import {selectTests,groups} from '../tools/test.mjs'

const files=['vision','vision-spirit','match','audio','camera','store','timer','sky','hero','camp'].map(n=>n+'.test.js')

test('file filters preserve order, avoid duplicates and reject a miss even beside a valid filter',()=>{
  assert.deepEqual(selectTests(files,[]),files)
  assert.deepEqual(selectTests(files,['match','VISION','vision-spirit']),files.slice(0,3))
  assert.deepEqual(selectTests(files,['tests/vision.test.js']),[files[0]])
  assert.throws(()=>selectTests(files,['vision','misspelled']),/misspelled/)
})

test('local test groups schedule every file once and isolate global state and long matches',()=>{
  const sources={
    'timer.test.js':'mock.timers.enable()',
    'audio.test.js':'t.mock.method(audio,"play")',
    'store.test.js':'globalThis.localStorage={}'
  }
  const batches=groups(files,2,file=>sources[file]||'')
  assert.deepEqual(batches.flat().sort(),files.slice().sort())
  for(const file of ['match.test.js',...Object.keys(sources)])assert.deepEqual(batches.find(b=>b.includes(file)),[file])
  assert.ok(batches.some(b=>b.length>1))
  assert.deepEqual(groups(files.slice(0,2),4,()=>''),[[files[0]],[files[1]]])
})
