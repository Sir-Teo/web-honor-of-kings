import test from 'node:test'
import assert from 'node:assert/strict'
import {mobileResolution} from '../web/mobile-resolution.js'

function display(quality){
  const resolution=mobileResolution(quality)
  let now=0
  resolution.sample(now)
  return (frames,dt)=>{
    const changes=[]
    for(let i=0;i<frames;i++){
      const scale=resolution.sample(now+=dt)
      if(scale!=null)changes.push(scale)
    }
    return changes
  }
}

test('mobile rendering tolerates isolated stalls, a suspended tab and normal 60–120 Hz frames',()=>{
  const run=display('standard')
  for(const dt of [8,11,16.67]){
    assert.deepEqual(run(120,dt),[])
    assert.deepEqual(run(1,170),[])
    assert.deepEqual(run(20,34),[])
    assert.deepEqual(run(1,8000),[])
  }
})

test('sustained slow frames reduce resolution in bounded steps and restore it gradually',()=>{
  for(const quality of ['standard','high','eco']){
    const run=display(quality)
    const scales=quality==='high'?[.875,.75]:[.8,2/3]
    assert.deepEqual(run(30,33),[])
    assert.deepEqual(run(200,33),scales)
    assert.deepEqual(run(240,16),[])
    assert.deepEqual(run(400,16),[scales[0],1])
    assert.deepEqual(run(500,16),[])
  }
})

test('severe sustained misses step down early without counting stalls across recovery or suspension',()=>{
  const run=display('standard')
  for(const gap of [16,8000]){
    assert.deepEqual(run(7,50),[])
    assert.deepEqual(run(1,gap),[])
  }
  assert.deepEqual(run(7,50),[])
  assert.deepEqual(run(1,50),[.8])
  // The first frame after resizing establishes a new baseline.
  assert.deepEqual(run(8,50),[])
  assert.deepEqual(run(1,50),[2/3])
  assert.deepEqual(run(200,50),[])
  assert.deepEqual(run(600,16),[.8,1])
})
