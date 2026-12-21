import {test} from 'node:test'
import assert from 'node:assert/strict'
import {selectMip,sampleLinear,encode} from '../web/canvas-texture.js'

function sampler(map,du,dv=0,eu=0,ev=0){
  const out={}
  selectMip(map,[0,0,1,0,0,1],0,1,2,du,dv,eu,ev,out)
  return (x,y)=>{
    const rgb=new Float32Array(3)
    sampleLinear(out,x,y,rgb)
    return [...rgb].map(encode)
  }
}

test('hero textures clamp to texel centers and interpolate in linear light',()=>{
  const map={w:2,h:2,rgba:[255,0,0,255, 0,255,0,255, 0,0,255,255, 255,255,255,255]}
  const sample=sampler(map,.5)
  assert.deepEqual(sample(.25,.25),[255,0,0])
  assert.deepEqual(sample(1.1,-.2),[0,255,0])
  assert.deepEqual(sample(-1,.75),[0,0,255])
  assert.deepEqual(sample(.5,.5),[188,188,188])
  assert.equal(map.next,undefined)
})

test('rotated triangles blend adjacent mip levels without sharing their blend weight',()=>{
  const map={w:2,h:1,rgba:[0,0,0,255, 255,255,255,255]}
  const half=sampler(map,0,.5,Math.SQRT1_2,0)
  const next=map.next
  const full=sampler(map,.25)
  assert.deepEqual(half(.25,.5),[137,137,137])
  assert.deepEqual(full(.25,.5),[0,0,0])
  assert.deepEqual(sampler(map,32)(.25,.5),[188,188,188])
  assert.equal(map.next,next)
  assert.equal(next.next,undefined)
})

test('narrow maps average the remaining axis through the last mip level',()=>{
  const map={w:1,h:4,rgba:[0,0,0,255, 0,0,0,255, 255,0,0,255, 255,0,0,255]}
  assert.deepEqual(sampler(map,0,-.5)(0,0),[0,0,0])
  assert.deepEqual(sampler(map,0,-1)(0,0),[188,0,0])
})
