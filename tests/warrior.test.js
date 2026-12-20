import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {particleFrame,particleAngle} from '../web/particle-frame.js'

const parts=JSON.parse(readFileSync('web/assets/kaizer.json'))
const {coil,rise,aura,rate,wind}=parts.warrior

test('Invincible Warrior uses the two Mokai controllers and original vertex transparency',()=>{
  assert.equal(rate,30)
  for(const [part,start,end,frames] of [[coil,0,43,46],[rise,29,43,46],[aura,2,15,16]]){
    assert.equal(part.frames.length,frames)
    for(const [i,row] of part.frames.entries()){
      if(i<start||i>end)assert.equal(row,null)
      else assert.ok(row.length===15&&row.every(Number.isFinite))
    }
  }
  assert.deepEqual(coil.frames[0].slice(3,11),[.23529,.31379,.5,0,3,.3,0,8.74558])
  assert.ok(rise.frames[30][0]>5&&rise.frames[43][0]>7)
  assert.deepEqual(aura.frames.at(-1).slice(3,7),[.11029,.26369,1,.45014])
  assert.deepEqual(aura.scroll,[0,-7,3,-10])
  for(const part of [parts.coil,parts.rise,parts.pulse,parts.wind]){
    assert.equal(part.rgba.length*3,part.position.length*4)
    const alpha=part.rgba.filter((_,i)=>i%4===3)
    assert.equal(Math.min(...alpha),0)
    assert.equal(Math.max(...alpha),1)
  }
})

test('the single vortex appears on transformation and decelerates during its half-second life',()=>{
  assert.equal(wind.delay,1)
  assert.equal(wind.life,.5)
  assert.ok(particleFrame(wind,.1).width>7.5)
  assert.equal(particleFrame(wind,.5),undefined)
  assert.ok(particleAngle(wind,.1)<-1.5)
  assert.ok(Math.abs(particleAngle(wind,.5)+4.57174)<.0001)
})
