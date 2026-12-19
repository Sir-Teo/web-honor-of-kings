import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {particleFrame} from '../web/particle-frame.js'
import {crystalStart} from '../web/crystal-break.js'
import {sample} from '../web/effect-pool.js'

const asset=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
test('the crystal beam retains its fixed depth while the Cudgel wave grows vertically',()=>{
  for(const team of asset('crystal-break').teams){
    const beam=team.beam
    assert.equal(typeof beam.depth,'number')
    assert.equal(particleFrame(beam,crystalStart).depth,beam.depth)
  }
  const {wave}=asset('wukong').slam
  const early=particleFrame(wave,.01),middle=particleFrame(wave,.15)
  assert.ok(early.depth>0&&middle.depth>early.depth)
  assert.ok(middle.depth>middle.width)
  assert.equal(particleFrame(wave,wave.life),undefined)
})

test('the authored staff drops along emitter Z, then rests at the prefab offset',()=>{
  const {slam}=asset('wukong')
  assert.equal(slam.rate,60)
  assert.equal(slam.frames.length,12)
  assert.equal(sample(slam,0)[2],6)
  assert.equal(Math.abs(sample(slam,8/60)[2]),0)
  assert.equal(sample(slam,10/60)[2],slam.staff.offset[2])
  assert.equal(sample(slam,.5)[2],slam.staff.offset[2])
})
