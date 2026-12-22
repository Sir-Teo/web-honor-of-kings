import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import cue from '../web/assets/skill-ready.js'
import {readyFrame} from '../web/skill-ready.js'

test('CD_End uses the 12.1.1.10 gate and the emitter caps, including the delayed burst',()=>{
  assert.equal(cue.rate,60)
  assert.equal(cue.stop,62)
  const {glow,rim,ring,sparks}=cue
  assert.deepEqual([glow.life,rim.life,ring.life,sparks.delay],[.5,.7,.5,.1])
  assert.deepEqual([glow.count,rim.count,ring.count,sparks.count],[1,1,2,12])
  const sheet=readFileSync(new URL('../web/assets/skill-ready.png',import.meta.url))
  assert.deepEqual([sheet.readUInt32BE(16),sheet.readUInt32BE(20)],[256,256])
  for(const key of ['984939f20afb2d63','5c550cc28ebb5789','abeb1e7299ca2edd'])
    assert.match(cue.sources[key],/^[0-9a-f]{64}$/)
  assert.equal(readyFrame(-1),undefined)
  assert.equal(readyFrame(5).length,3)
  assert.equal(readyFrame(6).filter(s=>s.cell===3).length,12)
  assert.deepEqual(readyFrame(30).filter(s=>s.cell!==3).map(s=>s.cell),[1])
  assert.ok(readyFrame(42).every(s=>s.cell===3))
  assert.ok(readyFrame(61).length)
  assert.equal(readyFrame(62),undefined)
})

test('ready cues retain the face under the glow, rotate the ring and reuse sampled poses',()=>{
  const start=readyFrame(0),peak=readyFrame(4)
  assert.ok(peak[0].width>2*start[0].width)
  assert.equal(peak[0].alpha,.5)
  assert.ok(readyFrame(15)[2].angle<start[2].angle)
  for(let i=0;i<cue.stop;i++){
    const parts=readyFrame(i)
    for(const {x,y,width,angle,alpha,rgb} of parts){
      assert.ok([x,y,width,angle,alpha].every(Number.isFinite))
      assert.ok(alpha>=0&&alpha<=1&&width>0)
      assert.ok(rgb.every(c=>c>=0&&c<=255))
    }
    assert.equal(readyFrame(i),parts)
  }
})
