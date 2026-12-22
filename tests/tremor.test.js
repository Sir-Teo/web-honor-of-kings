import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../web/lib/three.module.min.js'
import {tremorPool} from '../web/tremor.js'
import {contacts,tremorEnd} from '../web/lian-po.js'

const parts=JSON.parse(readFileSync('web/assets/lian-po.json'))
const data=parts.tremorMotion
const point={x:30,y:28}

function setup(low=false){
  const scene=new T.Scene()
  const images=Object.fromEntries(['flash','crater','band','tide','light','halo','cloud','vortex','spiral','cracks']
    .map(name=>[name,new T.Texture({name})]))
  const pool=tremorPool(scene,parts,low,images)
  function visible(){
    pool.finish()
    return scene.children.filter(m=>m.visible)
  }
  return {pool,visible}
}

test('team-specific warning UVs scroll independently and center on the gameplay radius',()=>{
  const {pool,visible}=setup()
  pool.warning(.4,point,false,false)
  pool.warning(contacts[2]-.4,point,true,false)
  const [gold,red]=visible()
  assert.equal(gold.name,'xuan_van_03_2')
  assert.ok(Math.abs(gold.scale.x*.4-5)<1e-6)
  assert.ok(gold.material.color.g>0)
  assert.equal(red.material.color.g,0)
  for(const [key,mesh] of [['ally',gold],['enemy',red]]){
    const {map,alphaMap}=mesh.material
    const [u,v]=data[key+'Scroll'].frames[24]
    assert.ok(Math.abs(map.offset.x-u)<1e-7)
    assert.ok(Math.abs(alphaMap.offset.x-v)<1e-7)
  }
  pool.warning(.85,point,false,false)
  pool.warning(contacts[2],point,true,false)
  assert.equal(visible().length,0)
  pool.warning(.5,point,false,true)
  const [steady]=visible()
  assert.equal(steady.material.map.offset.x,0)
})

test('an earlier landing stays at contact through the second punch and both pulls keep their own UVs',()=>{
  const {pool,visible}=setup()
  const hit=(age)=>pool.impact('first',age,point,false)
  hit(.14)
  pool.impact('second',.2,{x:41,y:30},false)
  const layers=visible()
  const find=key=>layers.filter(m=>m.userData.tremor===key)
  assert.equal(find('crater')[0].name,'yuanxuanze_van_01')
  assert.equal(find('flash')[0].name,'dimian_CPxs_rmx_003')
  const [a,b]=find('pull')
  assert.notEqual(a.material.map,b.material.map)
  assert.notEqual(a.material.map.offset.y,b.material.map.offset.y)
  assert.equal(a.scale.x,data.sizes.Apull*(5/6))
  assert.equal(b.scale.x,data.sizes.Bpull*(5/6))
  assert.equal(find('lava')[0].scale.x,data.sizes.Blava*(5/6))
  assert.equal(find('cracks')[0].material.map.image.name,'cracks')
  assert.ok(!find('cracks')[0].material.alphaMap)
  hit(.55)
  assert.deepEqual(visible().map(m=>[m.userData.tremor,m.position.x]),[['crater',30]])
  hit(1.5)
  assert.deepEqual(visible(),[])
})

test('low detail substitutes two delayed particles and retains the separate finishing burst',()=>{
  const {pool,visible}=setup(true)
  for(const [stage,key] of [['first','burst'],['second','surge']]){
    pool.impact(stage,.03,point,false)
    assert.ok(!visible().some(m=>m.userData.tremor===key))
    pool.impact(stage,.14,point,false)
    const hits=visible()
    assert.ok(hits.some(m=>m.userData.tremor===key))
    assert.ok(!hits.some(m=>['lava','pull','crater'].includes(m.userData.tremor)))
  }
  pool.impact('finish',.2,point,false)
  assert.deepEqual(visible().map(m=>m.userData.tremor).sort(),['fracture','halo','ray'])
  pool.preview(tremorEnd,false)
  assert.deepEqual(visible(),[])
})
