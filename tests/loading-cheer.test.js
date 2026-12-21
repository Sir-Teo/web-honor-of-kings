import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cheerMotion as m} from '../web/assets/cheer-motion.js'
import {particleFrame} from '../web/particle-frame.js'

test('loading cheers use both button states, all five portrait bindings and the team controller',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  assert.deepEqual(m.slots,[20,63,106,149,192])
  for(const [name,w,h] of [['send',60,66],['sent',60,66],['banner',199,44],['light',128,128],['fist',128,128]]){
    const asset='cheer-'+name+'.png'
    const file=readFileSync('web/assets/'+asset)
    assert.deepEqual([file.readUInt32BE(16),file.readUInt32BE(20)],[w,h])
    if(w===128)assert.equal(sources[asset].match,'visual')
    else assert.equal(sources[asset].atlas,'loading/pixels')
  }
  for(let i=1;i<=5;i++)assert.ok(sources['loading/cheer/portrait-'+i].key)
  assert.equal(sources['loading/cheer/celebration'].key,'f0d648326229844c')
  assert.deepEqual([m.rate,m.opacity.length,m.opacity[10],m.opacity[20]],[60,22,.50001,1])
})

test('the two light strips converge before the team banner opens and the fist fades',()=>{
  const [left,right]=m.lines
  assert.ok(left[0][0]<-450&&right[0][0]>450)
  assert.ok(left[18][0]>left[0][0]&&right[18][0]<right[0][0])
  for(const track of m.lines){
    assert.equal(track.length,m.banner.length)
    assert.equal(track.at(-1)[3],0)
    assert.equal(Math.max(...track.map(f=>f[3])),.50196)
  }
  assert.equal(m.burst,17)
  assert.equal(m.banner.findIndex(a=>a>0),25)
  assert.equal(m.banner.findIndex(a=>a===1),29)
  const peak=particleFrame(m.fist,.2)
  assert.ok(peak.alpha>.58&&peak.width>26)
  assert.equal(particleFrame(m.fist,1),undefined)
})
