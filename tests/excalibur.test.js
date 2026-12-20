import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {excaliburFrame as frame} from '../web/excalibur.js'

const read=suffix=>JSON.parse(readFileSync(new URL('../web/assets/excalibur'+suffix+'.json',import.meta.url)))
const high=read(''),low=read('-low')
const close=(a,b)=>assert.ok(Math.abs(a-b)<.00001,`${a} vs ${b}`)

test('Spell03 and its secondary impact load only the selected renderer set',()=>{
  assert.deepEqual(Object.keys(high).sort(),['beam','burst','floor','rim','shaft'])
  assert.deepEqual(Object.keys(low).sort(),['burst','circle','column','floor'])
  assert.deepEqual(high.floor.mesh,low.floor.mesh)
  assert.equal(low.floor.mesh.name,'yuanxuanze_van_01')
  for(const layer of [high.rim,high.beam,high.shaft,low.column])
    assert.equal(layer.mesh.rgba.length,layer.mesh.position.length/3*4)
  for(const layer of [high.floor,low.floor]){
    assert.equal(frame(layer,.149),undefined)
    close(frame(layer,.25).width,2.88)
    assert.ok(frame(layer,4.99).alpha<.02)
    assert.equal(frame(layer,5),undefined)
  }
  close(frame(high.rim,.23).width,4.86)
  close(frame(high.rim,2).alpha,70/255)
  assert.ok(frame(low.column,.14).depth>frame(low.column,.23).depth)
})

test('independent bursts and falling rays use their own delays and velocities',()=>{
  close(frame(high.shaft,.1).drop,-6)
  assert.equal(frame(high.shaft,.2),undefined)
  assert.equal(frame(high.beam,.12),undefined)
  close(frame(high.beam,.23).drop,-6.5)
  assert.equal(frame(high.beam,.28),undefined)
  for(const burst of [high.burst,low.burst]){
    assert.equal(frame(burst,.099),undefined)
    assert.ok(frame(burst,.11).width>frame(burst,.45).width)
    assert.equal(frame(burst,.5),undefined)
  }
})

test('LOD4 samples the 60 Hz material clip from spawn even between frames and on rewind',()=>{
  const layer=low.column
  assert.equal(layer.scroll.rate,60)
  assert.equal(layer.scroll.frames.length,27)
  close(layer.scroll.repeat,.42)
  close(frame(layer,.2).offset,.1992)
  close(frame(layer,12.5/60).offset,.215)
  close(frame(layer,4).offset,.61)
  close(frame(layer,.2).offset,.1992)
})

test('reduced motion leaves a static warning on contact and skips short flashes',()=>{
  for(const layer of [high.shaft,high.beam,high.burst,low.burst])assert.equal(frame(layer,.17,true),undefined)
  for(const layer of [high.floor,high.rim,low.floor,low.column,low.circle]){
    assert.equal(frame(layer,-.01,true),undefined)
    assert.ok(frame(layer,0,true).alpha>0)
    assert.deepEqual(frame(layer,0,true),frame(layer,.35,true))
    assert.equal(frame(layer,5,true),undefined)
  }
})
