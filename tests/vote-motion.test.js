import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {voteMotion as m} from '../web/assets/vote-motion.js'

test('the live vote uses the 30 second panel, atlas buttons and source ballot colors',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  assert.equal(sources['surrender/Form_Surrender'].key,'d2e3e51040ef8081')
  assert.equal(m.seconds,30)
  assert.deepEqual(m.colors,{yes:'#8de071ff',no:'#b13a3cff',empty:'#0000004c',timer:'#dadadaff'})
  for(const [name,w,h] of [['button',12,12],['compact',12,12],['panel',20,20],['arrow',11,20],['cheer',34,34]]){
    const file='vote-'+name+'.png'
    assert.equal(sources[file].atlas,'surrender/pixels')
    const image=readFileSync('web/assets/'+file)
    assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[w,h])
  }
})

test('both 60 Hz button transitions reach their intended side and the panel shrinks to the result strip',()=>{
  assert.equal(m.rate,60)
  for(const key of ['yes','no','more','auto']){
    assert.equal(m.open[key].length,17)
    assert.equal(m.close[key].length,17)
    assert.equal(m.open[key].at(-1),m.close[key][0])
    assert.ok(m.open[key][0]>m.open[key].at(-1))
  }
  assert.deepEqual([m.shrink.width.length,m.shrink.width[0],m.shrink.width.at(-1)],[21,216,142])
  assert.deepEqual([m.shrink.height[0],m.shrink.height.at(-1)],[70,26])
  assert.deepEqual([m.shrink.actions[0],m.shrink.actions.at(-1)],[1,0])
})
