import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lobbyMotion as clip} from '../web/assets/lobby-motion.js'
import {sweepFrames} from '../web/lobby-effects.js'

test('lobby art matches the atlas rectangles and the two entry clips are distinct',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  assert.equal(sources['lobby/atlas'].key,'f148cb6003c5d841')
  assert.equal(sources['lobby/pixels'].match,'visual')
  for(const name of ['title','line','feature','caption']){
    const file='lobby-'+name+'.png'
    const {atlas,rect:[x,y,right,bottom]}=sources[file]
    const png=readFileSync('web/assets/'+file)
    assert.equal(atlas,'lobby/pixels')
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[right-x,bottom-y])
  }
  assert.equal(clip.rate,60)
  assert.equal(clip.profile.length,25)
  assert.ok(clip.profile[0]>clip.profile.at(-1)&&clip.nav[0]<clip.nav.at(-1))
  assert.equal(clip.start.length,52)
  assert.equal(clip.feature.length,84)
  for(const curve of [clip.panel,clip.alpha,clip.start,clip.feature]){
    assert.equal(curve[0],0)
    assert.equal(curve.at(-1),1)
    assert.ok(curve.every((n,i)=>i===0||n>=curve[i-1]))
  }
})

test('the mirrored START light follows the clamped UV curve on its own four-second loop',()=>{
  const {quad,image,motion}=sweepFrames()
  assert.equal(motion.length-1,clip.rate*4)
  assert.equal(clip.glow.length,motion.length)
  assert.equal(clip.glow[0],clip.glow.at(-1))
  assert.equal(Math.max(...clip.glow),1)
  assert.equal(parseFloat(image.width),50)
  assert.ok(Math.abs(parseFloat(quad.width)*2.8-255)<1e-4)
  assert.ok(Math.abs(parseFloat(quad.top)*.88+clip.quad[3]/2-78.5)<.001)
  for(const [i,css] of motion.entries()){
    const offset=parseFloat(css.split('(')[1])/100
    assert.match(css,/scaleX\(-1\)/)
    // Pixel u=0.5 in the sprite should sample the texture centre.
    const x=(offset+.5)*parseFloat(image.width)/100
    assert.ok(Math.abs(clip.uv[0]*x+clip.sweep[i]-.5)<1e-6)
  }
})
