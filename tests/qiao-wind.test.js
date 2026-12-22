import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../web/lib/three.module.min.js'
import {breezeLayers} from '../web/qiao-wind.js'
import {windWarning,windHit,windBloom,windEnd} from '../web/qiao-timing.js'

const data=JSON.parse(readFileSync(new URL('../web/assets/xiao-qiao.json',import.meta.url)))
const {breeze:b}=data
const rim=data.wind.name,red=data.warning.name,funnel=data.spiral.name
const flower='dishang_fazhen',petal='dishang_huaban',light='guangshu01'

function setup(low=false,stage=false,missing=false){
  const pools={},scene=new T.Scene()
  const maps={wind:new T.Texture(),spiral:new T.Texture(),flower:new T.Texture()}
  if(!missing)Object.assign(maps,{warning:new T.Texture(),petals:new T.Texture(),light:new T.Texture()})
  const plane=new T.PlaneGeometry()
  breezeLayers(scene,pools,{position:plane.attributes.position.array,
    uv:plane.attributes.uv.array,index:Array.from(plane.index.array)},data,maps,stage,low)
  const draw=(time,enemy=false,reduced=false)=>{
    pools.wind.draw(time,3,7,1,enemy,reduced)
    for(const pool of Object.values(pools))pool.finish()
    return scene.children.filter(m=>m.visible)
  }
  const names=(...args)=>draw(...args).map(m=>m.name)
  return {draw,names,scene,maps}
}

test('Breeze meshes, warning and delayed bloom line up with the two launch tracks',()=>{
  assert.ok(Math.abs(windWarning+b.rim.life-windHit)<1e-8)
  assert.ok(Math.abs(windBloom+b.spiral.delay-windHit)<1e-8)
  assert.equal(windBloom+b.flower.life,windEnd)
  assert.equal(data.spiral.rgba.length,230*4)
  assert.ok(new Set(data.spiral.rgba.filter((_,i)=>i%4===3)).size>2)
  for(const stage of [false,true]){
    const {names}=setup(false,stage)
    assert.deepEqual(names(.065,true),[])
    assert.ok(names(.066,true).includes(red))
    assert.deepEqual(names(.07),[rim])
    assert.ok(!names(.365).includes(flower))
    assert.ok(names(.4).includes(flower))
    assert.ok(names(.565).includes(rim))
    assert.ok(!names(.565).includes(funnel))
    assert.ok(!names(.566).includes(rim))
    assert.ok(names(.566).includes(funnel))
    assert.ok(names(1.365).includes(funnel))
    assert.ok(!names(1.366).includes(funnel))
    assert.deepEqual(names(2.365),[flower])
    assert.deepEqual(names(2.366),[])
    assert.deepEqual(names(.01),[])
  }
})

test('hostile warnings survive reduced motion while lights, petal drift and spin stop',()=>{
  const {draw,names}=setup()
  assert.ok(!names(.47).includes(red))
  assert.ok(names(.47,true).includes(red))
  assert.ok(names(.47,true).includes(light))
  const still=draw(.47,true,true)
  assert.deepEqual(new Set(still.map(m=>m.name)),new Set([rim,red,flower]))
  const angle=still.find(m=>m.name===rim).rotation.y
  assert.equal(draw(.25,true,true).find(m=>m.name===rim).rotation.y,angle)
  assert.notEqual(draw(.25,true).find(m=>m.name===rim).rotation.y,angle)
  assert.ok(names(.7,true,true).includes(funnel))
  assert.ok(!names(1.166,true,true).includes(red))
  assert.ok(!names(.47).includes(red))
})

test('low detail uses its own opacity curves and missing optional textures preserve the main effect',()=>{
  const normal=setup(),low=setup(true),fallback=setup(false,false,true)
  for(const v of [low,fallback]){
    assert.deepEqual(v.names(.2,true),[rim])
    assert.deepEqual(new Set(v.names(.7,true)),new Set([funnel,flower]))
  }
  const alpha=v=>v.draw(1).find(m=>m.name===flower).material.opacity
  assert.notEqual(alpha(low),alpha(normal))
  assert.equal(alpha(fallback),alpha(normal))
})

test('the two petal emitters stay bounded, share pixels and rewind to the same sheet cells',()=>{
  assert.deepEqual([b.petals.rate,b.petals.limit,b.redPetals.rate,b.redPetals.limit],[6,3,10,4])
  for(const enemy of [false,true]){
    const {draw,scene,maps}=setup()
    const particles=t=>draw(t,enemy).filter(m=>m.name===petal)
    const sample=t=>particles(t).map(m=>[...m.position,...m.material.map.offset])
    const first=sample(.75)
    assert.ok(first.length>=2)
    assert.ok(new Set(first.map(p=>p.slice(3).join())).size>=2)
    for(let i=0;i<144;i++){
      const active=particles(i/60)
      assert.ok(active.length<=(enemy?4:3))
      for(const m of active){
        assert.notEqual(m.material.map,maps.petals)
        assert.equal(m.material.map.source,maps.petals.source)
      }
    }
    assert.ok(scene.children.filter(m=>m.name===petal).length<=(enemy?4:3))
    assert.deepEqual(sample(.75),first)
    assert.deepEqual(sample(.12),[])
  }
})
