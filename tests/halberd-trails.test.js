import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../web/lib/three.module.min.js'
import {halberdTrails} from '../web/halberd-trails.js'
import {slashContact} from '../web/lu-bu.js'

const read=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const data=read('lu-bu')
const {layers,rgba}=data.trails

test('the two Lu Bu trail emitters share a vertex-colored APK mesh and use separate animated materials',()=>{
  const refs=read('sources')
  assert.equal(refs['lu-bu/trails/motion'].key,'bf0059910d61f57e')
  assert.equal(refs['lu-bu/trails/mesh'].key,refs['lu-bu/swing/Mesh'].key)
  assert.equal(rgba.length/4,data.swing.position.length/3)
  assert.deepEqual(layers.map(l=>l.name),['daoguang_01','daoguang_05'])
  for(const layer of layers){
    assert.equal(layer.delay,.42)
    assert.equal(layer.life,.8)
    assert.equal(layer.material.rate,30)
    assert.equal(layer.material.frames.length,79)
    assert.equal(refs[layer.texture].match,'visual')
    assert.ok(layer.material.frames.every(row=>row.length===8&&row.every(Number.isFinite)))
  }
})

test('Lu Bu trails spin on cast time and finish cleanly on a camera cut, reduced motion or expiry',()=>{
  const scene=new T.Scene()
  const trails=halberdTrails(scene,data,layers.map(()=>new T.Texture()))
  function draw(time,reduced=false){
    trails.draw(time,{x:50,y:40},{x:1,y:0},reduced)
    trails.finish()
    return layers.map(l=>scene.getObjectByName(l.name)).filter(m=>m?.visible)
  }
  assert.equal(draw(.4).length,0)
  const [a,b]=draw(slashContact)
  assert.deepEqual(a.parent.position.toArray(),[50,0,40])
  assert.equal(a.parent.rotation.y,Math.PI/2)
  assert.ok(a.material.vertexColors&&a.material.opacity>0&&b.material.opacity>0)
  assert.notEqual(a.material.map,b.material.map)
  for(const [i,mesh] of [a,b].entries()){
    const uv=layers[i].material.frames[17].slice(0,4)
    const actual=[...mesh.material.map.repeat,...mesh.material.map.offset]
    assert.ok(uv.every((v,i)=>Math.abs(v-actual[i])<1e-6))
  }
  const rotation=a.quaternion.clone(),size=a.scale.clone()
  assert.equal(draw(.79).length,2)
  assert.ok(rotation.angleTo(a.quaternion)>.2)
  assert.ok(!size.equals(a.scale))
  trails.finish()
  assert.ok(!a.visible&&!b.visible)
  assert.equal(draw(slashContact,true).length,0)
  assert.equal(draw(slashContact)[0],a)
  assert.ok(a.quaternion.equals(rotation))
  assert.equal(draw(1).length,0)
})

test('both mobile ultimate prefabs share the controller, mesh and textures with independently timed ribbons',()=>{
  const refs=read('sources')
  for(const tier of [3,4]){
    const root='lu-bu/sweep-lod'+tier
    assert.equal(refs[root+'/controller'].key,'74c14bb766823259')
    assert.equal(refs[root+'/clip'].key,refs['lu-bu/sweep/motion'].key)
    assert.equal(refs[root+'/mesh'].key,refs['lu-bu/trails/mesh'].key)
    for(const layer of layers){
      assert.equal(refs[root+'/'+layer.name+'/texture'].key,refs['lu-bu/trails/'+layer.name+'/texture'].key)
    }
  }
  assert.equal(data.sweep.transform.frames.length,56)
  assert.deepEqual(data.sweep.layers.map(l=>l.texture),layers.map(l=>l.texture))
  for(const layer of data.sweep.layers){
    assert.equal(layer.spin.length,3)
    assert.equal(layer.life,.74)
    assert.equal(layer.material.frames.length,56)
  }
})

test('seeking restarts the delayed sweep at the original size, angle and UVs',()=>{
  const scene=new T.Scene(),at={x:54,y:50}
  const trails=halberdTrails(scene,data,layers.map(()=>new T.Texture()),true)
  const draw=t=>{
    trails.draw(t,at,Math.PI/2)
    trails.finish()
    return data.sweep.layers.map(l=>scene.getObjectByName(l.name)).filter(m=>m?.visible)
  }
  assert.deepEqual(draw(-.03),[])
  const [a,b]=draw(.1)
  assert.deepEqual(a.parent.position.toArray(),[54,0,50])
  assert.equal(a.parent.rotation.y,Math.PI/2)
  assert.equal(a.material.blending,T.AdditiveBlending)
  assert.equal(b.material.blending,T.NormalBlending)
  assert.equal(a.material.depthTest,false)
  const sample=()=>[...a.position,...b.scale,...b.quaternion,...a.material.map.offset,...b.material.map.repeat]
  const initial=sample()
  assert.ok(Math.abs(a.position.y-1.49*.8*.3)<1e-6)
  assert.deepEqual([...b.material.map.offset],data.sweep.layers[1].material.frames[3].slice(2,4))
  assert.deepEqual(draw(.34),[b])
  assert.notDeepEqual(sample(),initial)
  assert.deepEqual(draw(.74),[])
  assert.deepEqual(draw(.1),[a,b])
  assert.deepEqual(sample(),initial)
})
