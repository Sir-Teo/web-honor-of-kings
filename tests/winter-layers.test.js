import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,Texture} from '../web/lib/three.module.min.js'
import {windSchedule,winterLayers} from '../web/winter-layers.js'
import {winterInterval,winterPulses,crackDuration,frostDuration} from '../web/zhaojun.js'
import {particleFrame} from '../web/particle-frame.js'

const data=JSON.parse(readFileSync('web/assets/winter.json'))
const {wind,standard,eco}=data.tracks
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)

function stage(low=false){
  const scene=new Scene(),pools={}
  const maps=Object.fromEntries(['mist','wind','ground','flash','cracks','fracture'].map(k=>[k,new Texture()]))
  const layers=winterLayers(scene,pools,data,low,maps)
  function place(key,x,y,z,size,opacity,pitch){
    const mesh=pools[key].take(opacity)
    mesh.position.set(x,y,z)
    mesh.scale.setScalar(size)
    mesh.rotation.set(pitch,0,0)
    return mesh
  }
  function draw(...casts){
    for(const [name,age,reduced=false,x=43] of casts)layers[name](place,x,51,4,age,reduced)
    for(const p of Object.values(pools))p.finish()
    return key=>scene.children.filter(o=>o.name===key&&o.visible)
  }
  return draw
}

test('Wang emitters retain both mobile tiers and the five second emission cap',()=>{
  assert.equal(wind.duration,winterInterval*winterPulses)
  assert.equal(wind.rate,5)
  assert.equal(wind.limit,5)
  assert.equal(standard.impact.frames.length,62)
  assert.equal(standard.impact.rate,60)
  assert.equal(eco.impact.life,.35)
  for(const tier of [standard,eco]){
    assert.equal(tier.floor.life,frostDuration)
    assert.equal(tier.prison.cracks.life,crackDuration)
    assert.equal(tier.prison.wall.life,.8)
    assert.equal(tier.prison.fracture.life,.2)
  }
  const source=JSON.parse(readFileSync('web/assets/sources.json'))
  for(const key of ['ground','wind','mist','flash','fracture','cracks'])
    assert.equal(source['winter-'+key+'.png'].match,'visual')
  const schedule=windSchedule(wind)
  assert.deepEqual(schedule,windSchedule(wind))
  assert.deepEqual(schedule.slice(0,5).map(p=>p.start),[0,.2,.4,.6,.8])
  for(const p of schedule){
    for(const key of ['alpha','size','spin','angle','life']){
      assert.ok(p[key]>=Math.min(...wind[key])&&p[key]<=Math.max(...wind[key]))
    }
    assert.equal(particleFrame(p,0),undefined)
    assert.equal(particleFrame(p,p.life),undefined)
  }
  for(let i=0;i<600;i++){
    const age=i/120
    assert.ok(schedule.filter(p=>age>=p.start&&age<p.start+p.life).length<=5)
  }
})

test('overlapping Shattered Ice clips keep independent UVs and leave the storm untouched',()=>{
  const draw=stage()
  const visible=draw(['impact',.1],['impact',.2,false,46],['storm',.9])
  const [a,b]=visible(data.burst.name)
  assert.notEqual(a.material.map,b.material.map)
  close(a.material.map.offset.x,standard.impact.frames[6][3])
  close(b.material.map.offset.y,standard.impact.frames[12][4])
  close(a.scale.x,.4)
  close(b.scale.x,.8)
  close(visible(data.storm.name)[0].material.map.offset.y,0)
  assert.equal(visible(data.wind.name).length,5)
  assert.equal(new Set(visible(data.wind.name).map(o=>o.material.opacity)).size,5)
  const next=draw(['impact',.8],['storm',4.7])
  assert.equal(next(data.burst.name).length,1)
  close(next(data.burst.name)[0].material.map.offset.y,standard.impact.frames[48][4])
  assert.equal(draw(['impact',1.05])(data.burst.name).length,0)
  assert.equal(draw(['impact',1.31])('Ice_bo_02').length,1)
  assert.equal(draw(['impact',1.5])('Ice_bo_02').length,0)
})

test('shard, ground and impact visibility are independent of the storm and reduced motion',()=>{
  for(const low of [true,false]){
    const draw=stage(low)
    const simplified=draw(['impact',.1,true],['prison',.1,true],['storm',1,true])
    assert.equal(simplified(data.wind.name).length,0)
    assert.equal(simplified(data.storm.name).length,1)
    assert.equal(simplified(data.burst.name).length,0)
    assert.equal(simplified('Ice_bo_02').length,1)
    assert.equal(simplified(data.tracks.fracture.name).length,0)
    const normal=draw(['prison',.1],['impact',.1])
    assert.equal(normal('Glow_CPxs_kx_035').length,Number(!low))
    assert.equal(normal(data.tracks.fracture.name).length,1)
    const late=draw(['prison',.85],['impact',.4])
    assert.equal(late(data.cage.name).length,0)
    assert.equal(late('magic_CPxs_kx_018').length,1)
    assert.equal(late(data.burst.name).length,Number(!low))
    assert.equal(draw(['prison',1.7])('magic_CPxs_kx_018').length,0)
  }
})
