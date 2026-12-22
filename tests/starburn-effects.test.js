import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../web/lib/three.module.min.js'
import {starburnEffects} from '../web/starburn-effects.js'
import {previewRecast,weaponDuration} from '../web/weapon-stage.js'

const load=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const data=load('starburn'),parts=load('spears')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} vs ${b}`)

test('the Starburn group switches on three blades and one delayed flash',()=>{
  const sources=load('sources')
  for(const k of ['prefab','blade/controller','blade/clip','group/controller','group/clip',
    'blade/spin','blade/cut','flare/Material','flare/Texture2D','flare/Mesh'])
    assert.match(sources['ying/starburn/'+k].sha256,/^[\da-f]{64}$/)
  assert.equal(data.rate,60)
  assert.equal(data.bladeRate,30)
  assert.deepEqual(data.blades.map(b=>[b.style,b.frame]),[['cut',2],['spin',5],['spin',10]])
  assert.deepEqual(data.pulses.map(p=>[p.frame,p.delay,p.life]),[[0,0,.3],[20,.1,.5]])
  assert.equal(data.flash.rgba.length,4*data.flash.position.length/3)
  assert.equal(data.frames.length,20)
})

test('opposing Starburn casts animate their own maps, follow the spear and recycle cleanly',()=>{
  const scene=new T.Scene()
  const pool=starburnEffects(scene,data,parts,new T.Texture(),new T.Texture())
  const blades=()=>scene.children.filter(m=>m.visible&&m.name===parts.cut.name)
  pool.draw(.3,10,20,0)
  const [a]=blades()
  const offset=a.material.map.offset.x
  near(offset,.1791)
  near(a.material.map.repeat.x,.65821)
  near(a.material.color.r,.8)
  pool.draw(.4,30,40,Math.PI)
  pool.finish()
  const [,b]=blades()
  assert.notEqual(a.material.map,b.material.map)
  assert.notEqual(a.material.map.offset.x,b.material.map.offset.x)
  assert.equal(a.material.map.wrapS,T.RepeatWrapping)
  near(a.material.map.offset.x,offset)
  near(a.position.x+b.position.x,40)
  near(a.position.z+b.position.z,60)
  pool.draw(.3,12,18,Math.PI/2)
  pool.finish()
  const [same]=blades()
  assert.equal(same,a)
  assert.ok(!b.visible)
  pool.finish()
  assert.ok(scene.children.every(m=>!m.visible))
})

test('Roaring Sun uses the same lock and recast limits in the preview',()=>{
  assert.equal(previewRecast(538,.499),undefined)
  assert.equal(previewRecast(538,.5).spin,true)
  assert.equal(previewRecast(538,1.3).spin,false)
  assert.equal(weaponDuration(538,2,0),.55)
  assert.equal(weaponDuration(538,2,undefined,{spin:true}),.4)
})
