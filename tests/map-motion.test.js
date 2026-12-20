import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mapMotion} from '../web/assets/map-motion.js'
import {defeatFrame,signalFrame} from '../web/map-motion.js'

test('the red and blue X share their two-axis entrance, readable hold and exit',()=>{
  assert.equal(defeatFrame(-.01),undefined)
  assert.deepEqual(defeatFrame(0),[0,2,2])
  assert.deepEqual(defeatFrame(5/60),[.5,1.27402,1.25394])
  for(const t of [.2,.7,1,2,2.5])assert.deepEqual(defeatFrame(t),[1,1,1])
  assert.deepEqual(defeatFrame(2.75),[.5,1,1])
  assert.deepEqual(defeatFrame(2.99,true),[1,1,1])
  assert.equal(defeatFrame(3),undefined)
})

test('minimap calls follow the APK burst offsets and per-emitter size and tint',()=>{
  const sample=(type,t)=>signalFrame({type,at:0,until:3},t)
  for(const type of ['attack','retreat','gather']){
    const at=t=>sample(type,t).waves
    assert.deepEqual(mapMotion.calls[type].bursts,[.2,.58,1.7,2.08])
    assert.equal(at(.19).length,0)
    assert.equal(at(.4).length,1)
    assert.equal(at(.71).length,2)
    assert.ok(at(.71)[0].size>at(.71)[1].size)
    assert.equal(at(1.41).length,0)
    assert.equal(at(2.2).length,2)
    assert.equal(at(2.9).length,0)
  }
  assert.deepEqual(sample('gather',.4).waves[0].rgb,[48,255,32])
  const orange=.15+.48*mapMotion.calls.caution.wave.color[1][0]
  assert.deepEqual(sample('caution',orange).waves[0].rgb,[255,167,56])
  assert.deepEqual(mapMotion.calls.caution.bursts,[.15,.43,.71,.99])
  assert.deepEqual(mapMotion.calls.missing.bursts,[.2,.58])
  assert.equal(sample('missing',1.4).waves.length,0)
  assert.equal(sample('caution',1.4).waves.length,1)
  assert.equal(sample('attack',175/60).alpha,.5)
})

test('a long objective call holds its symbol without replaying waves or hiding the report',()=>{
  const order={type:'gather',at:92,until:111}
  const report={type:'missing',at:98,until:101}
  assert.equal(signalFrame(order,91),undefined)
  assert.deepEqual(signalFrame(order,98.8),{alpha:mapMotion.calls.gather.alpha[90],waves:[]})
  assert.equal(signalFrame(report,98.8).waves.length,2)
  assert.deepEqual(signalFrame(report,98.8,true),{alpha:1,waves:[]})
  assert.equal(signalFrame(report,101),undefined)
  assert.equal(signalFrame(order,111),undefined)
  const coming=signalFrame({...report,type:'coming'},98.5)
  assert.equal(coming.waves.length,1)
  assert.equal(mapMotion.calls.coming.image,mapMotion.calls.attack.image)
})
